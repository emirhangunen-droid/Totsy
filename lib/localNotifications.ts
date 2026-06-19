import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type { ActiveSessionRecord } from "./customer";

const SESSION_ALERTS_KEY = "totsy-session-alerts";
let configured = false;

type SessionAlertCopy = {
  warningTitle?: string | null;
  warningBody?: string | null;
  endTitle?: string | null;
  endBody?: string | null;
};

type NotificationsModule = typeof import("expo-notifications");

function isExpoGo() {
  return Constants.appOwnership === "expo";
}

function getNotificationsModule(): NotificationsModule | null {
  if (isExpoGo()) return null;

  try {
    // Lazy require keeps Expo Go from crashing while still allowing dev build support.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Notifications = require("expo-notifications") as NotificationsModule;
    return Notifications;
  } catch {
    return null;
  }
}

function ensureNotificationHandler(Notifications: NotificationsModule) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function getSessionAlertKey(
  session: ActiveSessionRecord,
  type: "warning" | "ended"
) {
  return `${type}:${session.id}:${session.end_time || session.start_time || "session"}`;
}

async function getStoredAlertKeys() {
  const raw = await AsyncStorage.getItem(SESSION_ALERTS_KEY);
  if (!raw) return [] as string[];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function setStoredAlertKeys(keys: string[]) {
  await AsyncStorage.setItem(SESSION_ALERTS_KEY, JSON.stringify(keys.slice(-60)));
}

function applyTemplate(
  template: string | null | undefined,
  session: ActiveSessionRecord,
  fallback: string
) {
  const childName = session.child_name || "Çocuğun";
  return (template || fallback).replaceAll("{{child_name}}", childName);
}

async function scheduleSessionNotification(
  type: "warning" | "ended",
  session: ActiveSessionRecord,
  copy?: SessionAlertCopy
) {
  const alertKey = getSessionAlertKey(session, type);
  const storedKeys = await getStoredAlertKeys();
  if (storedKeys.includes(alertKey)) return false;

  const Notifications = getNotificationsModule();
  if (!Notifications) {
    storedKeys.push(alertKey);
    await setStoredAlertKeys(storedKeys);
    return true;
  }

  await configureLocalNotifications();
  if (!configured) {
    storedKeys.push(alertKey);
    await setStoredAlertKeys(storedKeys);
    return true;
  }

  const title =
    type === "warning"
      ? applyTemplate(copy?.warningTitle, session, "Seans bitmek üzere")
      : applyTemplate(copy?.endTitle, session, "Seans süresi tamamlandı");

  const body =
    type === "warning"
      ? applyTemplate(
          copy?.warningBody,
          session,
          "{{child_name}} için ayrılan sürenin bitmesine 5 dakika kaldı."
        )
      : applyTemplate(
          copy?.endBody,
          session,
          "{{child_name}} için ayrılan süre sona erdi."
        );

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: "default",
      data: {
        sessionId: session.id,
        childName: session.child_name || null,
        type: type === "warning" ? "session-warning" : "session-ended",
      },
    },
    trigger: null,
  });

  storedKeys.push(alertKey);
  await setStoredAlertKeys(storedKeys);
  return true;
}

export async function configureLocalNotifications() {
  if (configured) return;

  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  ensureNotificationHandler(Notifications);

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("session-alerts", {
      name: "Seans Uyarıları",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 180, 250],
      lightColor: "#C4573F",
      sound: "default",
      enableVibrate: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }

  configured = finalStatus === "granted";
}

export async function notifySessionWarning(
  session: ActiveSessionRecord,
  copy?: SessionAlertCopy
) {
  return scheduleSessionNotification("warning", session, copy);
}

export async function notifySessionEnded(
  session: ActiveSessionRecord,
  copy?: SessionAlertCopy
) {
  return scheduleSessionNotification("ended", session, copy);
}

export async function resetSessionAlerts(session: ActiveSessionRecord) {
  const warningKey = getSessionAlertKey(session, "warning");
  const endKey = getSessionAlertKey(session, "ended");
  const storedKeys = await getStoredAlertKeys();
  await setStoredAlertKeys(
    storedKeys.filter((item) => item !== warningKey && item !== endKey)
  );
}