import { router, useLocalSearchParams } from "expo-router";
import { Clock3, Mars, Venus } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import Svg, { Circle } from "react-native-svg";
import TotsyCard from "../components/TotsyCard";
import TotsyScreen from "../components/TotsyScreen";
import TotsySectionHeader from "../components/TotsySectionHeader";
import Pill from "../components/ui/Pill";
import PremiumAlertSheet from "../components/ui/PremiumAlertSheet";
import { TotsyColors } from "../constants/colors";
import {
  ActiveSessionRecord,
  ChildRecord,
  formatChildName,
  getAppSafetySettings,
  getCurrentCustomer,
  getCustomerActiveSessions,
  getCustomerChildren,
  getProfileImage,
  getStoredCustomerPhone,
} from "../lib/customer";
import {
  notifySessionEnded,
  notifySessionWarning,
} from "../lib/localNotifications";

const RING_SIZE = 236;
const STROKE_WIDTH = 16;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatCountdown(ms: number) {
  if (ms <= 0) return "00:00:00";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((item) => String(item).padStart(2, "0"))
    .join(":");
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("tr-TR");
}

function formatShortTime(value?: string | null) {
  if (!value) return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getRemainingMs(session: ActiveSessionRecord | null, now: number) {
  if (!session) return 0;
  if (session.status === "paused") {
    if (typeof session.remaining_ms_when_paused === "number") {
      return Math.max(session.remaining_ms_when_paused, 0);
    }
    if (session.end_time && session.paused_at) {
      return Math.max(
        new Date(session.end_time).getTime() -
          new Date(session.paused_at).getTime(),
        0
      );
    }
  }
  if (!session.end_time) return 0;
  return Math.max(new Date(session.end_time).getTime() - now, 0);
}

function getTotalDurationMs(session: ActiveSessionRecord | null) {
  if (!session?.start_time || !session?.end_time) return 0;
  const start = new Date(session.start_time).getTime();
  const end = new Date(session.end_time).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return end - start;
}

function getStatusLabel(status?: string | null) {
  if (status === "active") return "Aktif";
  if (status === "paused") return "Duraklatıldı";
  if (status === "completed") return "Tamamlandı";
  if (status === "cancelled") return "İptal";
  return status || "-";
}

function getProgressColor(status?: string | null, isFinished?: boolean) {
  if (isFinished) return "#ED6A6A";
  if (status === "paused") return "#E7B34C";
  return "#64D145";
}

function getChildVisual(child?: ChildRecord | null) {
  const gender = (child?.gender || "").toLocaleLowerCase("tr-TR");
  if (gender.includes("kad") || gender.includes("kız") || gender === "female") {
    return { icon: Venus, iconColor: "#D76B96", tone: "#FFE5EF" };
  }
  if (gender.includes("erk") || gender === "male") {
    return { icon: Mars, iconColor: "#4E93D8", tone: "#E0F0FF" };
  }
  return { icon: Clock3, iconColor: TotsyColors.primary, tone: "#F4EBDD" };
}

export default function ActiveSession() {
  const params = useLocalSearchParams<{ childId?: string }>();
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [sessions, setSessions] = useState<ActiveSessionRecord[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sessionAlertCopy, setSessionAlertCopy] = useState({
    warningTitle: "Seans bitmek üzere",
    warningBody: "{{child_name}} için ayrılan sürenin bitmesine 5 dakika kaldı.",
    endTitle: "Seans süresi tamamlandı",
    endBody: "{{child_name}} için ayrılan süre sona erdi.",
  });
  const [inAppAlert, setInAppAlert] = useState<{
    visible: boolean;
    title: string;
    message: string;
    tone: "warning" | "danger" | "success";
  }>({
    visible: false,
    title: "",
    message: "",
    tone: "warning",
  });
  const runtimeAlertKeyRef = useRef<string | null>(null);

  const showPremiumAlert = (
    title: string,
    message: string,
    tone: "warning" | "danger" | "success"
  ) => {
    setInAppAlert({ visible: true, title, message, tone });
  };

  const closePremiumAlert = () => {
    setInAppAlert((current) => ({ ...current, visible: false }));
  };

  const selectedSession = useMemo(() => {
    if (selectedChildId) {
      return sessions.find((item) => item.child_id === selectedChildId) ?? null;
    }
    return sessions[0] ?? null;
  }, [selectedChildId, sessions]);

  const selectedChild = useMemo(() => {
    return children.find((item) => item.id === selectedChildId) ?? null;
  }, [children, selectedChildId]);

  const selectedChildName = useMemo(() => {
    return (
      formatChildName(selectedChild) ||
      selectedSession?.child_name ||
      "Seçili çocuk yok"
    );
  }, [selectedChild, selectedSession?.child_name]);

  const childVisual = useMemo(() => getChildVisual(selectedChild), [selectedChild]);

  const loadSessions = async (phoneValue?: string) => {
    setLoading(true);
    try {
      const [safety, customer] = await Promise.all([
        getAppSafetySettings().catch(() => null),
        getCurrentCustomer(phoneValue),
      ]);

      setSessionAlertCopy({
        warningTitle: safety?.session_warning_title || "Seans bitmek üzere",
        warningBody:
          safety?.session_warning_body ||
          "{{child_name}} için ayrılan sürenin bitmesine 5 dakika kaldı.",
        endTitle: safety?.session_end_title || "Seans süresi tamamlandı",
        endBody:
          safety?.session_end_body ||
          "{{child_name}} için ayrılan süre sona erdi.",
      });

      if (!customer) {
        setChildren([]);
        setSessions([]);
        setSelectedChildId(null);
        closePremiumAlert();
        Alert.alert(
          "Hata",
          "Bu telefon numarasıyla kayıtlı müşteri bulunamadı."
        );
        return;
      }

      const [childRows, sessionRows] = await Promise.all([
        getCustomerChildren(customer.id),
        getCustomerActiveSessions(customer.id),
      ]);

      setChildren(childRows);
      setSessions(sessionRows);

      const requestedChildId =
        typeof params.childId === "string" ? params.childId : null;
      const nextChildId =
        requestedChildId && childRows.some((item) => item.id === requestedChildId)
          ? requestedChildId
          : selectedChildId && childRows.some((item) => item.id === selectedChildId)
            ? selectedChildId
            : sessionRows[0]?.child_id || childRows[0]?.id || null;
      setSelectedChildId(nextChildId);
    } catch (error: any) {
      Alert.alert("Hata", error?.message ?? "Seans bilgileri alınamadı.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      const currentCustomer = await getCurrentCustomer();
      const storedPhone = await getStoredCustomerPhone();

      if (!mounted) return;

      if (!currentCustomer && !storedPhone) {
        router.replace("/auth");
        return;
      }

      const phoneValue = storedPhone || currentCustomer?.phone || "";
      if (phoneValue) {
        loadSessions(phoneValue);
      }
    };

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const update = () => setRemainingMs(getRemainingMs(selectedSession, Date.now()));
    update();
    if (selectedSession?.status === "paused") return;
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [selectedSession]);

  useEffect(() => {
    if (!selectedSession?.id || !selectedSession.end_time) {
      runtimeAlertKeyRef.current = null;
      closePremiumAlert();
      return;
    }

    const activeAlertKey = `${selectedSession.id}:${selectedSession.end_time}`;
    if (
      runtimeAlertKeyRef.current &&
      !runtimeAlertKeyRef.current.startsWith(activeAlertKey)
    ) {
      runtimeAlertKeyRef.current = null;
      closePremiumAlert();
    }

    if (remainingMs > 300000 || selectedSession.status === "paused") {
      return;
    }

    if (remainingMs > 0) {
      if (runtimeAlertKeyRef.current === `${activeAlertKey}:warning`) return;
      runtimeAlertKeyRef.current = `${activeAlertKey}:warning`;

      (async () => {
        const didNotify = await notifySessionWarning(selectedSession, sessionAlertCopy);
        if (!didNotify) return;

        const message = (
          sessionAlertCopy.warningBody ||
          "{{child_name}} için ayrılan sürenin bitmesine 5 dakika kaldı."
        ).replaceAll(
          "{{child_name}}",
          selectedSession.child_name || "Çocuğun"
        );

        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning
        ).catch(() => undefined);
        showPremiumAlert(
          sessionAlertCopy.warningTitle || "Seans bitmek üzere",
          message,
          "warning"
        );
      })();
      return;
    }

    if (runtimeAlertKeyRef.current === `${activeAlertKey}:ended`) return;
    runtimeAlertKeyRef.current = `${activeAlertKey}:ended`;

    (async () => {
      const didNotify = await notifySessionEnded(selectedSession, sessionAlertCopy);
      if (!didNotify) return;

      const message = (
        sessionAlertCopy.endBody ||
        "{{child_name}} için ayrılan süre sona erdi."
      ).replaceAll(
        "{{child_name}}",
        selectedSession.child_name || "Çocuğun"
      );

      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error
      ).catch(() => undefined);
      showPremiumAlert(
        sessionAlertCopy.endTitle || "Seans süresi tamamlandı",
        message,
        "danger"
      );
    })();
  }, [remainingMs, selectedSession, sessionAlertCopy]);

  const countdownText = useMemo(() => formatCountdown(remainingMs), [remainingMs]);
  const isFinished = remainingMs <= 0 && !!selectedSession?.end_time;
  const totalDurationMs = useMemo(
    () => getTotalDurationMs(selectedSession),
    [selectedSession]
  );
  const progress = useMemo(() => {
    if (!selectedSession) return 0;
    if (selectedSession.status === "paused") return 1;
    if (!totalDurationMs || totalDurationMs <= 0) return isFinished ? 1 : 0;
    return Math.min(Math.max(1 - remainingMs / totalDurationMs, 0), 1);
  }, [isFinished, remainingMs, selectedSession, totalDurationMs]);
  const strokeDashoffset = useMemo(
    () => CIRCUMFERENCE * (1 - progress),
    [progress]
  );
  const progressColor = useMemo(
    () => getProgressColor(selectedSession?.status, isFinished),
    [isFinished, selectedSession?.status]
  );

  const renderChildAvatar = () => {
    const Icon = childVisual.icon;
    const childImage = getProfileImage(selectedChild);

    if (childImage) {
      return (
        <Image
          source={{ uri: childImage }}
          style={styles.avatarImage}
          resizeMode="cover"
        />
      );
    }

    return (
      <View style={[styles.avatarFallback, { backgroundColor: childVisual.tone }]}> 
        <Icon size={34} color={childVisual.iconColor} strokeWidth={2.4} />
      </View>
    );
  };

  return (
    <TotsyScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => loadSessions()}
            tintColor={TotsyColors.primary}
            colors={[TotsyColors.primary]}
          />
        }
      >
        <TotsySectionHeader
          title="Aktif Seans"
          subtitle="Kasadaki zaman akışıyla aynı ilerleyen seans sayacı"
          hideLogo
        />

        {children.length > 0 ? (
          <TotsyCard style={styles.childCard}>
            <Text style={styles.cardTitle}>Çocuk seçimi</Text>
            <View style={styles.childChipRow}>
              {children.map((child) => {
                const active = child.id === selectedChildId;
                return (
                  <Pressable
                    key={child.id}
                    style={[styles.childChip, active && styles.childChipActive]}
                    onPress={() => setSelectedChildId(child.id)}
                  >
                    <View
                      style={[
                        styles.childMiniAvatar,
                        active && styles.childMiniAvatarActive,
                      ]}
                    >
                      {getProfileImage(child) ? (
                        <Image
                          source={{ uri: getProfileImage(child)! }}
                          style={styles.childMiniAvatarImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text
                          style={[
                            styles.childMiniAvatarText,
                            active && styles.childMiniAvatarTextActive,
                          ]}
                        >
                          {(formatChildName(child) || "?")
                            .slice(0, 1)
                            .toLocaleUpperCase("tr-TR")}
                        </Text>
                      )}
                    </View>
                    <View style={styles.childChipContent}>
                      <Text
                        style={[
                          styles.childChipText,
                          active && styles.childChipTextActive,
                        ]}
                      >
                        {formatChildName(child) || "İsimsiz çocuk"}
                      </Text>
                      {child.member_code ? (
                        <Text
                          style={[
                            styles.childChipCode,
                            active && styles.childChipCodeActive,
                          ]}
                        >
                          {child.member_code}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </TotsyCard>
        ) : null}

        {selectedSession ? (
          <>
            <TotsyCard style={styles.sessionHeroCard}>
              <Text style={styles.sessionHeading}>Aktif Seans</Text>
              <View style={styles.ringWrap}>
                <Svg width={RING_SIZE} height={RING_SIZE} style={styles.ringSvg}>
                  <Circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RADIUS}
                    stroke="#ECECEC"
                    strokeWidth={STROKE_WIDTH}
                    fill="none"
                  />
                  <Circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RADIUS}
                    stroke={progressColor}
                    strokeWidth={STROKE_WIDTH}
                    fill="none"
                    strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    rotation={-90}
                    origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
                  />
                </Svg>

                <View style={styles.ringCenter}>
                  <View style={styles.avatarShell}>{renderChildAvatar()}</View>
                </View>
              </View>

              <Text
                style={[styles.countdownValue, isFinished && styles.countdownDanger]}
              >
                {countdownText}
              </Text>
              <Text style={styles.countdownLabel}>{selectedChildName}</Text>
              <Text style={styles.countdownSubtext}>
                {selectedSession.status === "paused"
                  ? "Seans duraklatılmış durumda"
                  : isFinished
                    ? "Seans süresi tamamlandı"
                    : "Kalan süre kasadaki sayaçla eş zamanlı ilerler"}
              </Text>

              <View style={styles.heroPillRow}>
                <Pill
                  text={
                    selectedSession.status === "paused"
                      ? "Duraklatıldı"
                      : isFinished
                        ? "Tamamlandı"
                        : "Canlı"
                  }
                  variant={
                    selectedSession.status === "paused"
                      ? "warning"
                      : isFinished
                        ? "danger"
                        : "success"
                  }
                />
              </View>
            </TotsyCard>

            <TotsyCard>
              <Text style={styles.cardTitle}>Seans Bilgileri</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Durum</Text>
                <Text style={styles.infoValue}>
                  {getStatusLabel(selectedSession.status)}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Başlangıç</Text>
                <Text style={styles.infoValue}>
                  {formatShortTime(selectedSession.start_time)}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Bitiş</Text>
                <Text style={styles.infoValue}>
                  {formatShortTime(selectedSession.end_time)}
                </Text>
              </View>
              <View style={styles.infoRowLast}>
                <Text style={styles.infoLabel}>Detay</Text>
                <Text style={styles.infoValue}>
                  {formatDateTime(selectedSession.start_time)}
                </Text>
              </View>
            </TotsyCard>
          </>
        ) : (
          <TotsyCard>
            <Text style={styles.cardTitle}>Aktif seans bulunamadı</Text>
            <Text style={styles.emptyText}>
              Bu müşteriye ait aktif veya duraklatılmış bir seans görünmüyor.
              Kasada yeni seans başlatıldığında burada otomatik olarak görünür.
            </Text>
          </TotsyCard>
        )}

        <PremiumAlertSheet
          visible={inAppAlert.visible}
          title={inAppAlert.title}
          message={inAppAlert.message}
          tone={inAppAlert.tone}
          onClose={closePremiumAlert}
        />
      </ScrollView>
    </TotsyScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },
  childCard: { marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: "900", color: TotsyColors.text, marginBottom: 12 },
  childChipRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  childChip: {
    minWidth: 150,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: "#FFFDFB",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  childChipActive: { backgroundColor: "#F7EFE6", borderColor: TotsyColors.primary },
  childMiniAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F4EBDD",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  childMiniAvatarActive: { backgroundColor: "#F0DCC6" },
  childMiniAvatarImage: { width: "100%", height: "100%" },
  childMiniAvatarText: { fontSize: 16, fontWeight: "900", color: TotsyColors.primary },
  childMiniAvatarTextActive: { color: TotsyColors.primary },
  childChipContent: { flex: 1 },
  childChipText: { fontSize: 14, fontWeight: "900", color: TotsyColors.text, marginBottom: 2 },
  childChipTextActive: { color: TotsyColors.text },
  childChipCode: { fontSize: 11, fontWeight: "800", color: TotsyColors.textMuted },
  childChipCodeActive: { color: TotsyColors.textMuted },
  sessionHeroCard: {
    marginBottom: 16,
    alignItems: "center",
    paddingVertical: 28,
    backgroundColor: "#FFFDFC",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  sessionHeading: {
    fontSize: 20,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 18,
  },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  ringSvg: {
    position: "absolute",
  },
  ringCenter: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  avatarShell: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "#FFF9F2",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarFallback: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  countdownValue: {
    fontSize: 42,
    fontWeight: "900",
    color: "#15183F",
    letterSpacing: 1,
    marginBottom: 8,
  },
  countdownDanger: {
    color: TotsyColors.danger,
  },
  countdownLabel: {
    fontSize: 22,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 6,
    textAlign: "center",
  },
  countdownSubtext: {
    fontSize: 14,
    color: TotsyColors.textMuted,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 250,
  },
  heroPillRow: {
    marginTop: 16,
  },
  infoRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: TotsyColors.border,
  },
  infoRowLast: {
    paddingTop: 12,
  },
  infoLabel: {
    fontSize: 13,
    color: TotsyColors.textMuted,
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "800",
    color: TotsyColors.text,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    color: TotsyColors.textMuted,
  },
});