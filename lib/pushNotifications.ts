import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { getCurrentCustomer } from "./customer";
import { supabase } from "./supabase";

const PREFS_KEY = "totsy_notification_preferences";

type NotificationsModule = typeof import("expo-notifications");

type Preferences = {
  announcements: boolean;
  campaigns: boolean;
  reminders: boolean;
  eventStatus: boolean;
};

export const DEFAULT_NOTIFICATION_PREFERENCES: Preferences = {
  announcements: true,
  campaigns: true,
  reminders: true,
  eventStatus: true,
};

function isExpoGo() {
  return Constants.appOwnership === "expo";
}

function getNotificationsModule(): NotificationsModule | null {
  if (isExpoGo()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-notifications") as NotificationsModule;
  } catch {
    return null;
  }
}

export async function getStoredNotificationPreferences() {
  const raw = await AsyncStorage.getItem(PREFS_KEY);
  if (!raw) return DEFAULT_NOTIFICATION_PREFERENCES;
  try {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...JSON.parse(raw) } as Preferences;
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
}

export async function saveNotificationPreferences(preferences: Preferences) {
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
  const customer = await getCurrentCustomer();
  if (!customer) return;

  const payload = {
    customer_id: customer.id,
    announcements: preferences.announcements,
    campaigns: preferences.campaigns,
    reminders: preferences.reminders,
    event_status: preferences.eventStatus,
    push_enabled: Object.values(preferences).some(Boolean),
    in_app_enabled: true,
    updated_at: new Date().toISOString(),
  };

  await supabase.from("customer_notification_preferences").upsert(payload, { onConflict: "customer_id" });
}

export async function registerDeviceForPushNotifications() {
  const Notifications = getNotificationsModule();
  if (!Notifications) return null;

  const customer = await getCurrentCustomer();
  if (!customer) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 180, 250],
      lightColor: "#C4573F",
      sound: "default",
    });
  }

  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) return null;

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  const prefs = await getStoredNotificationPreferences();

  await supabase.from("push_tokens").upsert({
    customer_id: customer.id,
    token,
    platform: Platform.OS,
    is_active: true,
    app_version: Constants.expoConfig?.version || null,
    updated_at: new Date().toISOString(),
    last_seen_at: new Date().toISOString(),
  }, { onConflict: "token" });

  await supabase.from("customer_notification_preferences").upsert({
    customer_id: customer.id,
    announcements: prefs.announcements,
    campaigns: prefs.campaigns,
    reminders: prefs.reminders,
    event_status: prefs.eventStatus,
    push_enabled: Object.values(prefs).some(Boolean),
    in_app_enabled: true,
    updated_at: new Date().toISOString(),
  }, { onConflict: "customer_id" });

  return token;
}

export async function markPushTokenInactive() {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;
  const customer = await getCurrentCustomer();
  if (!customer) return;
  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) return;

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await supabase.from("push_tokens").update({ is_active: false, updated_at: new Date().toISOString() }).eq("token", token);
  } catch {}
}
