import { router } from "expo-router";
import { CheckCheck, Megaphone, Sparkles, Trash2 } from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import IconBadge from "../../components/ui/IconBadge";
import Pill from "../../components/ui/Pill";
import AppChromeHeader from "../../components/ui/AppChromeHeader";
import SectionCard from "../../components/ui/SectionCard";
import { TotsyColors } from "../../constants/colors";
import { getCurrentCustomer } from "../../lib/customer";
import { deleteNotificationLocally, getNotificationState, markNotificationRead, markNotificationsRead } from "../../lib/notificationCenter";
import { supabase } from "../../lib/supabase";
import { useTabBarScrollHandler } from "../../components/ui/TabBarVisibility";

type FilterType = "all" | "announcement" | "campaign" | "reminder" | "event";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  audience_type: string;
  status: string;
  scheduled_at: string | null;
  created_at?: string | null;
  image_url?: string | null;
  category?: FilterType | null;
  channel?: string | null;
  redirect_target?: string | null;
};

const filters: { key: FilterType; label: string }[] = [
  { key: "all", label: "Tüm Bildirimler" },
  { key: "announcement", label: "Duyurular" },
  { key: "campaign", label: "Kampanyalar" },
  { key: "reminder", label: "Hatırlatmalar" },
  { key: "event", label: "Etkinlikler" },
];

function getTypeLabel(type: FilterType) {
  if (type === "announcement") return "Duyuru";
  if (type === "campaign") return "Kampanya";
  if (type === "reminder") return "Hatırlatma";
  if (type === "event") return "Etkinlik";
  return "Genel";
}

function getTypeAccent(type: FilterType) {
  if (type === "campaign") return "#D67B95";
  if (type === "announcement") return "#D7A046";
  if (type === "reminder") return "#D27A58";
  if (type === "event") return "#7D97C9";
  return TotsyColors.primary;
}

function formatTimestamp(value?: string | null) {
  if (!value) return "Şimdi";
  return new Date(value).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationsScreen() {
  const handleTabBarScroll = useTabBarScrollHandler();
  const [selectedFilter, setSelectedFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  const loadNotifications = async () => {
    const customer = await getCurrentCustomer();
    if (!customer) {
      router.replace("/auth");
      return;
    }

    const [notificationResult, notificationState] = await Promise.all([
      supabase
        .from("notifications")
        .select("id, title, message, audience_type, status, scheduled_at, created_at, image_url, category, channel, redirect_target")
        .in("status", ["scheduled", "sent", "test_sent"])
        .order("created_at", { ascending: false }),
      getNotificationState(),
    ]);

    setNotifications((notificationResult.data as NotificationItem[]) ?? []);
    setReadIds(notificationState.readIds);
    setDeletedIds(notificationState.deletedIds);
    setLoading(false);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const visibleNotifications = useMemo(() => notifications.filter((item) => !deletedIds.includes(item.id)), [notifications, deletedIds]);

  const filteredNotifications = useMemo(() => {
    if (selectedFilter === "all") return visibleNotifications;
    return visibleNotifications.filter((item) => (item.category ?? "announcement") === selectedFilter);
  }, [selectedFilter, visibleNotifications]);

  const unreadCount = useMemo(() => filteredNotifications.filter((item) => !readIds.includes(item.id)).length, [filteredNotifications, readIds]);

  const handleMarkRead = async (id: string) => {
    const next = await markNotificationRead(id);
    setReadIds(next);
  };

  const handleDelete = async (id: string) => {
    const next = await deleteNotificationLocally(id);
    setDeletedIds(next);
  };

  const handleMarkAllRead = async () => {
    const next = await markNotificationsRead(filteredNotifications.map((item) => item.id));
    setReadIds(next);
  };

  const handleDeleteConfirm = (id: string) => {
    Alert.alert("Bildirimi sil", "Bu bildirimi bu cihazdan kaldırmak istiyor musun?", [
      { text: "Vazgeç", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => handleDelete(id) },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content} onScroll={handleTabBarScroll} scrollEventThrottle={16}>
        <AppChromeHeader title="Bildirimler" subtitle="Kampanya, duyuru ve seans haberleri" />

        <SectionCard style={[styles.sideMargin, styles.summaryCard]}>
          <View>
            <Text style={styles.summaryTitle}>Yeni bildirimler</Text>
            <Text style={styles.summaryValue}>{unreadCount}</Text>
          </View>
          <View style={styles.summaryRight}>
            <Pill text="Canlı Akış" />
            <IconBadge size={40} tone="warm">
              <Megaphone size={18} color={TotsyColors.primary} strokeWidth={2.2} />
            </IconBadge>
          </View>
        </SectionCard>

        <View style={[styles.sideMargin, styles.actionRow]}>
          <Pressable style={styles.topAction} onPress={handleMarkAllRead}>
            <CheckCheck size={16} color={TotsyColors.primary} strokeWidth={2.3} />
            <Text style={styles.topActionText}>Tümünü okundu yap</Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {filters.map((filter) => {
            const active = filter.key === selectedFilter;
            return (
              <Pressable key={filter.key} style={[styles.filterChip, active && styles.filterChipActive]} onPress={() => setSelectedFilter(filter.key)}>
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{filter.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <SectionCard style={[styles.sideMargin, styles.emptyCard]}>
            <ActivityIndicator size="large" color={TotsyColors.primary} />
            <Text style={styles.emptyTitle}>Bildirimler yükleniyor</Text>
          </SectionCard>
        ) : filteredNotifications.length > 0 ? (
          filteredNotifications.map((item) => {
            const type = (item.category ?? "announcement") as FilterType;
            const unread = !readIds.includes(item.id);
            return (
              <SectionCard key={item.id} style={[styles.sideMargin, styles.notificationCard, unread ? styles.notificationCardUnread : undefined]}>
                {item.image_url ? <Image source={{ uri: item.image_url }} style={styles.notificationImage} /> : null}
                <View style={styles.notificationTop}>
                  <IconBadge size={52} tone="warm">
                    <Text style={[styles.notificationIcon, { color: getTypeAccent(type) }]}>{type === "event" ? "E" : type === "campaign" ? "K" : type === "reminder" ? "H" : "D"}</Text>
                  </IconBadge>
                  <View style={styles.notificationMeta}>
                    <Pill text={getTypeLabel(type)} />
                    {unread ? <View style={styles.unreadDot} /> : null}
                  </View>
                </View>
                <Text style={styles.notificationTitle}>{item.title}</Text>
                <Text style={styles.notificationMessage}>{item.message}</Text>
                <View style={styles.notificationFooter}>
                  <Text style={styles.notificationTime}>{formatTimestamp(item.scheduled_at ?? item.created_at)}</Text>
                  <View style={styles.footerActions}>
                    {unread ? (
                      <Pressable style={styles.inlineAction} onPress={() => handleMarkRead(item.id)}>
                        <Text style={styles.inlineActionText}>Okundu</Text>
                      </Pressable>
                    ) : null}
                    <Pressable style={styles.inlineAction} onPress={() => handleDeleteConfirm(item.id)}>
                      <Trash2 size={14} color={TotsyColors.danger} strokeWidth={2.2} />
                      <Text style={[styles.inlineActionText, styles.inlineActionTextDanger]}>Sil</Text>
                    </Pressable>
                  </View>
                </View>
                {unread ? (
                  <View style={styles.newPill}>
                    <Sparkles size={13} color={TotsyColors.primary} strokeWidth={2.5} />
                    <Text style={styles.newPillText}>Yeni</Text>
                  </View>
                ) : null}
              </SectionCard>
            );
          })
        ) : (
          <SectionCard style={[styles.sideMargin, styles.emptyCard]}>
            <Text style={styles.emptyTitle}>Bu filtrede bildirim yok</Text>
            <Text style={styles.emptyText}>Farklı bir filtre seçerek diğer bildirimleri görüntüleyebilirsin.</Text>
          </SectionCard>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: TotsyColors.background },
  content: { paddingTop: 12, paddingBottom: 132 },
  sideMargin: { marginHorizontal: 20 },
  summaryCard: { marginBottom: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryTitle: { fontSize: 15, fontWeight: "800", color: TotsyColors.textMuted, marginBottom: 6 },
  summaryValue: { fontSize: 34, fontWeight: "900", color: TotsyColors.text },
  summaryRight: { alignItems: "center", gap: 10 },
  actionRow: { marginBottom: 12, flexDirection: "row", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" },
  topAction: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: TotsyColors.primarySoft, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  topActionText: { fontSize: 12, fontWeight: "800", color: TotsyColors.primary },
  topActionTextDanger: { color: TotsyColors.danger },
  filterRow: { paddingLeft: 20, paddingRight: 10, paddingBottom: 6, marginBottom: 16 },
  filterChip: { backgroundColor: "rgba(255,251,246,0.96)", borderWidth: 1, borderColor: TotsyColors.border, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, marginRight: 10 },
  filterChipActive: { backgroundColor: TotsyColors.primary, borderColor: TotsyColors.primary },
  filterChipText: { color: TotsyColors.text, fontSize: 14, fontWeight: "800" },
  filterChipTextActive: { color: TotsyColors.white },
  notificationCard: { marginBottom: 14, position: "relative" },
  notificationCardUnread: { borderColor: TotsyColors.primary },
  notificationImage: { width: "100%", height: 156, borderRadius: 18, marginBottom: 14 },
  notificationTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  notificationIcon: { fontSize: 20, fontWeight: "800" },
  notificationMeta: { flexDirection: "row", alignItems: "center", gap: 10 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: TotsyColors.primary },
  notificationTitle: { fontSize: 19, lineHeight: 26, fontWeight: "900", color: TotsyColors.text, marginBottom: 8 },
  notificationMessage: { fontSize: 15, lineHeight: 24, color: TotsyColors.textMuted, marginBottom: 14 },
  notificationFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  notificationTime: { flex: 1, fontSize: 13, fontWeight: "700", color: TotsyColors.textLight },
  footerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  inlineAction: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,247,239,0.96)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  inlineActionText: { fontSize: 12, fontWeight: "800", color: TotsyColors.primary },
  inlineActionTextDanger: { color: TotsyColors.danger },
  newPill: { position: "absolute", top: 18, right: 18, backgroundColor: TotsyColors.primarySoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 5 },
  newPillText: { fontSize: 12, fontWeight: "800", color: TotsyColors.primary },
  emptyCard: { alignItems: "center", marginTop: 6, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: "900", color: TotsyColors.text, marginBottom: 8 },
  emptyText: { fontSize: 14, lineHeight: 22, color: TotsyColors.textMuted, textAlign: "center" },
});



