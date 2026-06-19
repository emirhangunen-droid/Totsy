import { router } from "expo-router";
import { Bell, Trash2 } from "lucide-react-native";
import React, { useCallback, useMemo, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { useFocusEffect } from "@react-navigation/native";
import { screenHeroTitleTypography, TotsyColors } from "../../constants/colors";
import { getCurrentCustomer } from "../../lib/customer";
import { clearNotificationsLocally, deleteNotificationLocally, getNotificationState, markNotificationRead, markNotificationsRead } from "../../lib/notificationCenter";
import { supabase } from "../../lib/supabase";

/** Unread indicator on bell (campaign / reference UI). */
const NOTIFICATION_DOT = "#FF7A2E";

type Props = {
  /** Boş bırakılırsa yalnızca bildirim zili gösterilir (ör. etkinlik programı). */
  title?: string;
  subtitle?: string;
  /** `hero`: program ekranındaki ana başlık ile aynı mor tipografi (kampanyalar vb.). */
  titleVariant?: "default" | "hero";
  /** @deprecated Kept for call-site compatibility; logo is not shown in the chrome header. */
  logoSource?: unknown;
};

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  created_at?: string | null;
  scheduled_at?: string | null;
  redirect_target?: string | null;
};

function formatTime(value?: string | null) {
  if (!value) return "Şimdi";
  return new Date(value).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function resolveNotificationRoute(target?: string | null) {
  switch ((target || "home").toLowerCase()) {
    case "events":
    case "program":
      return "/(tabs)/program";
    case "campaigns":
    case "campaign":
      return "/campaigns";
    case "notifications":
      return "/(tabs)";
    case "profile":
      return "/(tabs)/profile";
    case "home":
    default:
      return "/(tabs)";
  }
}

export default function AppChromeHeader({ title = "", titleVariant = "default" }: Props) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);

  const load = useCallback(async () => {
    const [customer, notificationsResult, notificationState] = await Promise.all([
      getCurrentCustomer(),
      supabase
        .from("notifications")
        .select("id, title, message, created_at, scheduled_at, redirect_target")
        .in("status", ["scheduled", "sent", "test_sent"])
        .order("created_at", { ascending: false })
        .limit(10),
      getNotificationState(),
    ]);

    const rows = (notificationsResult.data as NotificationItem[]) ?? [];
    const visibleRows = rows.filter((item) => !notificationState.deletedIds.includes(item.id));

    setReadIds(notificationState.readIds);
    setNotifications(visibleRows);
    setIsAuthenticated(Boolean(customer));
  }, []);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      const run = async () => {
        await load();
        if (!mounted) return;
      };
      run();
      return () => {
        mounted = false;
      };
    }, [load])
  );

  const unreadNotifications = useMemo(() => notifications.filter((item) => !readIds.includes(item.id)), [notifications, readIds]);
  const notificationCount = unreadNotifications.length;

  const openNotificationPanel = async () => {
    if (!isAuthenticated) {
      router.push("/auth");
      return;
    }
    setNotificationPanelOpen(true);
  };

  const handleNotificationPress = async (item: NotificationItem) => {
    const next = await markNotificationRead(item.id);
    setReadIds(next);
    setNotificationPanelOpen(false);
    router.push(resolveNotificationRoute(item.redirect_target));
  };

  const handleDeleteNotification = async (id: string) => {
    await deleteNotificationLocally(id);
    setNotifications((current) => current.filter((item) => item.id !== id));
    setReadIds((current) => current.filter((item) => item !== id));
  };

  const handleClearAll = async () => {
    await clearNotificationsLocally(notifications.map((item) => item.id));
    setNotifications([]);
    setReadIds([]);
  };

  const handleMarkAllRead = async () => {
    const next = await markNotificationsRead(notifications.map((item) => item.id));
    setReadIds(next);
  };

  const showTitle = Boolean(title.trim());
  const bellOnly = !showTitle;
  const modalTopPad = (bellOnly ? HEADER_BELL_ONLY : HEADER_HEIGHT) + 36;

  return (
    <>
      <View style={[styles.topHeader, bellOnly && styles.topHeaderBellOnly]}>
        {showTitle ? (
          <View
            style={[
              styles.titleColumn,
              titleVariant === "hero" ? styles.titleColumnHero : styles.titleColumnCentered,
            ]}
            pointerEvents="none"
          >
            <Text
              style={[titleVariant === "hero" ? styles.headerTitleHero : styles.headerTitleDefault]}
              numberOfLines={1}
            >
              {title.trim()}
            </Text>
          </View>
        ) : null}
        <Pressable
          style={({ pressed }) => [
            styles.bellButton,
            bellOnly && styles.bellButtonBellOnly,
            pressed && styles.bellButtonPressed,
          ]}
          onPress={openNotificationPanel}
          accessibilityLabel="Bildirimler"
          accessibilityHint={isAuthenticated ? "Bildirim listesini açar" : "Giriş sayfasına gider"}
        >
          <Bell size={22} color={TotsyColors.text} strokeWidth={2.2} />
          {notificationCount > 0 ? <View style={styles.unreadDot} /> : null}
        </Pressable>
      </View>

      <Modal visible={notificationPanelOpen} transparent animationType="fade" onRequestClose={() => setNotificationPanelOpen(false)}>
        <Pressable style={[styles.modalBackdrop, { paddingTop: modalTopPad }]} onPress={() => setNotificationPanelOpen(false)}>
          <View style={styles.panelWrap}>
            <Pressable style={styles.dropdownCard} onPress={() => {}}>
              <View style={styles.dropdownHeader}>
                <Text style={styles.dropdownTitle}>Bildirimler</Text>
                <View style={styles.dropdownHeaderActions}>
                  <Pressable onPress={handleMarkAllRead}>
                    <Text style={styles.dropdownLink}>Okundu yap</Text>
                  </Pressable>
                  <Pressable onPress={handleClearAll}>
                    <Text style={styles.dropdownLink}>Tümünü temizle</Text>
                  </Pressable>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.dropdownList}>
                {notifications.length > 0 ? (
                  notifications.map((item) => {
                    const unread = unreadNotifications.some((row) => row.id === item.id);
                    return (
                      <Swipeable key={item.id} renderRightActions={() => (<Pressable style={styles.swipeDeleteAction} onPress={() => handleDeleteNotification(item.id)}><Trash2 size={16} color={TotsyColors.white} strokeWidth={2.3} /></Pressable>)}><View style={[styles.dropdownItem, unread && styles.dropdownItemUnread]}>
                        <Pressable style={styles.dropdownItemMain} onPress={() => handleNotificationPress(item)}>
                          <View style={styles.dropdownItemIcon}>
                            <Bell size={16} color={TotsyColors.primary} strokeWidth={2.3} />
                          </View>
                          <View style={styles.dropdownItemTextWrap}>
                            <View style={styles.dropdownItemTop}>
                              <Text style={styles.dropdownItemTitle} numberOfLines={1}>{item.title}</Text>
                              <Text style={styles.dropdownItemTime}>{formatTime(item.created_at || item.scheduled_at)}</Text>
                            </View>
                            <Text style={styles.dropdownItemMessage} numberOfLines={2}>{item.message}</Text>
                          </View>
                        </Pressable>
                        <Pressable style={styles.dropdownDeleteButton} onPress={() => handleDeleteNotification(item.id)}>
                          <Trash2 size={14} color={TotsyColors.danger} strokeWidth={2.3} />
                        </Pressable>
                      </View></Swipeable>
                    );
                  })
                ) : (
                  <View style={styles.dropdownEmpty}>
                    <Text style={styles.dropdownEmptyTitle}>Yeni bildirim yok</Text>
                    <Text style={styles.dropdownEmptyText}>Yeni içerikler geldiğinde burada görünecek.</Text>
                  </View>
                )}
              </ScrollView>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const HEADER_HEIGHT = 56;
const HEADER_BELL_ONLY = 48;

const styles = StyleSheet.create({
  topHeader: {
    position: "relative",
    minHeight: HEADER_HEIGHT,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
    marginBottom: 0,
    marginTop: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  topHeaderBellOnly: {
    minHeight: HEADER_BELL_ONLY,
    paddingTop: 4,
    paddingBottom: 4,
  },
  titleColumn: {
    width: "100%",
    minHeight: 44,
    justifyContent: "center",
  },
  titleColumnCentered: {
    alignItems: "center",
    paddingHorizontal: 52,
  },
  titleColumnHero: {
    alignItems: "flex-start",
    paddingLeft: 0,
    paddingRight: 52,
  },
  headerTitleDefault: {
    fontSize: 24,
    fontWeight: Platform.OS === "ios" ? "600" : "700",
    letterSpacing: -0.75,
    lineHeight: 30,
    color: "#1F1B18",
    textAlign: "center",
  },
  headerTitleHero: {
    ...screenHeroTitleTypography,
    textAlign: "left",
    alignSelf: "stretch",
  },
  bellButton: {
    position: "absolute",
    top: 6,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.65)",
    borderWidth: 1,
    borderColor: "rgba(52, 40, 34, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  bellButtonBellOnly: {
    top: 4,
  },
  bellButtonPressed: { opacity: 0.88, transform: [{ scale: 0.97 }] },
  unreadDot: {
    position: "absolute",
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: NOTIFICATION_DOT,
    borderWidth: 1.5,
    borderColor: TotsyColors.white,
  },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(61, 43, 36, 0.16)", justifyContent: "flex-start", paddingHorizontal: 20 },
  panelWrap: { alignItems: "flex-end" },
  dropdownCard: { width: 330, maxHeight: 430, borderRadius: 24, backgroundColor: "rgba(255,252,248,0.98)", borderWidth: 1, borderColor: TotsyColors.border, padding: 16, shadowColor: "#5D3C31", shadowOpacity: 0.14, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 9 },
  dropdownHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 12 },
  dropdownTitle: { fontSize: 18, fontWeight: "900", color: TotsyColors.text },
  dropdownHeaderActions: { flexDirection: "row", gap: 12 },
  dropdownLink: { fontSize: 12, fontWeight: "800", color: TotsyColors.primary },
  dropdownList: { gap: 10, paddingBottom: 6 },
  dropdownItem: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 18, backgroundColor: "#FFF9F3", borderWidth: 1, borderColor: "#F1E5DB", alignItems: "center" },
  dropdownItemUnread: { borderColor: TotsyColors.primary },
  dropdownItemMain: { flex: 1, flexDirection: "row", gap: 10, alignItems: "center" },
  dropdownItemIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: TotsyColors.primarySoft, alignItems: "center", justifyContent: "center" },
  dropdownItemTextWrap: { flex: 1 },
  dropdownItemTop: { flexDirection: "row", justifyContent: "space-between", gap: 10, marginBottom: 4 },
  dropdownItemTitle: { flex: 1, fontSize: 13, fontWeight: "900", color: TotsyColors.text },
  dropdownItemTime: { fontSize: 11, fontWeight: "700", color: TotsyColors.textMuted },
  dropdownItemMessage: { fontSize: 12, lineHeight: 18, color: TotsyColors.textMuted },
  dropdownDeleteButton: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#FFF1F1" },
  swipeDeleteAction: { width: 56, marginLeft: 8, borderRadius: 16, backgroundColor: TotsyColors.danger, alignItems: "center", justifyContent: "center" },
  dropdownEmpty: { paddingVertical: 22, alignItems: "center" },
  dropdownEmptyTitle: { fontSize: 15, fontWeight: "900", color: TotsyColors.text, marginBottom: 6 },
  dropdownEmptyText: { fontSize: 13, color: TotsyColors.textMuted, textAlign: "center", lineHeight: 20 },
});



