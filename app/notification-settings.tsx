import { router } from "expo-router";
import { ArrowLeft, Bell, CalendarClock, Gift, Megaphone } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { TotsyColors } from "../constants/colors";
import { DEFAULT_NOTIFICATION_PREFERENCES, getStoredNotificationPreferences, saveNotificationPreferences } from "../lib/pushNotifications";

const DEFAULTS = DEFAULT_NOTIFICATION_PREFERENCES;
const items = [
  { key: "announcements", title: "Duyurular", icon: Megaphone, color: "#B89AF6" },
  { key: "campaigns", title: "Kampanyalar", icon: Gift, color: "#E3C45C" },
  { key: "reminders", title: "Hatırlatmalar", icon: Bell, color: "#A5C89C" },
  { key: "eventStatus", title: "Etkinlik Durumu", icon: CalendarClock, color: "#95D7C5" }
] as const;

export default function NotificationSettingsScreen() {
  const [preferences, setPreferences] = useState(DEFAULTS);
  useEffect(() => { const load = async () => { const prefs = await getStoredNotificationPreferences(); setPreferences({ ...DEFAULTS, ...prefs }); }; load(); }, []);
  const updatePreference = async (key: keyof typeof DEFAULTS, value: boolean) => { const next = { ...preferences, [key]: value }; setPreferences(next); await saveNotificationPreferences(next); };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}><ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.3} /></Pressable>
          <Text style={styles.title}>Bildirim Tercihleri</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.panel}>
          {items.map((item) => { const Icon = item.icon; return <View key={item.key} style={styles.preferenceRow}><View style={styles.preferenceLeft}><View style={[styles.preferenceIcon, { backgroundColor: `${item.color}22` }]}><Icon size={18} color={item.color} strokeWidth={2.2} /></View><Text style={styles.preferenceTitle}>{item.title}</Text></View><Switch value={preferences[item.key]} onValueChange={(value) => updatePreference(item.key, value)} trackColor={{ false: "#DDD4CA", true: "#BCD4B4" }} thumbColor={preferences[item.key] ? "#7AA56D" : "#FFFFFF"} /></View>; })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: TotsyColors.background },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 132 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  iconButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.82)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: TotsyColors.border },
  title: { fontSize: 22, fontWeight: "800", color: TotsyColors.text },
  placeholder: { width: 38, height: 38 },
  panel: { backgroundColor: "rgba(255,255,255,0.72)", borderRadius: 22, borderWidth: 1, borderColor: "#F1E6DF", padding: 12, shadowColor: "#967EA8", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  preferenceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 14, borderRadius: 16, backgroundColor: "rgba(255,251,245,0.9)", borderWidth: 1, borderColor: TotsyColors.border, marginBottom: 10 },
  preferenceLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  preferenceIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  preferenceTitle: { fontSize: 17, fontWeight: "700", color: TotsyColors.text }
});
