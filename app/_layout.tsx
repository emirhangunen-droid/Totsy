import React, { useEffect } from "react";
import { router, Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { configureLocalNotifications } from "../lib/localNotifications";
import { registerDeviceForPushNotifications } from "../lib/pushNotifications";

export default function Layout() {
  useEffect(() => {
    configureLocalNotifications().catch(() => undefined);
    registerDeviceForPushNotifications().catch(() => undefined);

    let responseSubscription: { remove: () => void } | null = null;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Notifications = require("expo-notifications") as typeof import("expo-notifications");
      responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data as { redirectTarget?: string; childId?: string } | undefined;
        const target = data?.redirectTarget;
        if (target === "events") router.push("/(tabs)/program");
        else if (target === "campaigns") router.push("/campaigns");
        else if (target === "notifications") router.push("/(tabs)/notifications");
        else if (target === "profile") router.push("/(tabs)/profile");
        else if (target === "active-session") {
          const childId = typeof data?.childId === "string" ? data.childId : undefined;
          router.push({ pathname: "/active-session", params: childId ? { childId } : undefined } as never);
        }
        else router.push("/(tabs)");
      });
    } catch {}

    return () => {
      responseSubscription?.remove();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="splash" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="verify-phone" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="campaigns" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: true, title: "Müşteri Kayıt" }} />
        <Stack.Screen name="link-session" options={{ headerShown: true, title: "Seans Bağla" }} />
        <Stack.Screen name="active-session" options={{ headerShown: true, title: "Aktif Seansım" }} />
        <Stack.Screen name="personal-info" options={{ headerShown: false }} />
        <Stack.Screen name="children-info" options={{ headerShown: false }} />
        <Stack.Screen name="child-editor" options={{ headerShown: false }} />
        <Stack.Screen name="support" options={{ headerShown: false }} />
        <Stack.Screen name="support-email" options={{ headerShown: false }} />
        <Stack.Screen name="faq" options={{ headerShown: false }} />
        <Stack.Screen name="notification-settings" options={{ headerShown: false }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

