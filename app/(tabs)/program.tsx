import {
  ArrowLeft,
  Clock3,
  Search,
  Sparkles,
} from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AppChromeHeader from "../../components/ui/AppChromeHeader";
import IconBadge from "../../components/ui/IconBadge";
import SectionCard from "../../components/ui/SectionCard";
import { useTabBarScrollHandler } from "../../components/ui/TabBarVisibility";
import { screenHeroTitleTypography, TotsyColors } from "../../constants/colors";
import {
  ChildRecord,
  formatChildName,
  getCurrentCustomer,
  getCustomerChildren,
} from "../../lib/customer";
import { supabase } from "../../lib/supabase";

type ProgramItem = {
  id: string;
  title: string;
  weekday_key: string;
  starts_at: string;
  ends_at: string;
  week_start: string;
  week_end: string;
};

type EventItem = {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  image_url?: string | null;
  starts_at: string | null;
  ends_at?: string | null;
  location_name?: string | null;
};

type DetailItem =
  | { type: "event"; data: EventItem }
  | { type: "program"; data: ProgramItem };

const dayLabels = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cts", "Paz"];

const cardThemes = [
  {
    bg: "#F6C46A",
    glow: "#F2A83A",
    text: "#FFFFFF",
  },
  {
    bg: "#C49AF4",
    glow: "#9C73EA",
    text: "#FFFFFF",
  },
  {
    bg: "#8ACBDA",
    glow: "#5FAFC3",
    text: "#FFFFFF",
  },
  {
    bg: "#E8A7C5",
    glow: "#CF7FA9",
    text: "#FFFFFF",
  },
];

function startOfWeek(date: Date) {
  const next = new Date(date);
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + diff);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function sameDay(dateA: Date, dateB: Date) {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

function formatClock(value?: string | null) {
  if (!value) return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isPastEventDate(value?: string | null) {
  if (!value) return false;
  const eventDate = new Date(value);
  if (Number.isNaN(eventDate.getTime())) return false;
  return eventDate.getTime() < Date.now();
}

function formatLongDate(date: Date) {
  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "long",
  });
}

function getProgramDescription(item: ProgramItem) {
  return `${item.title} etkinliği haftalık program akışından otomatik olarak gelir. Bu içerik seçilen gün için planlanan akış bilgisini gösterir.`;
}

export default function ProgramScreen() {
  const handleTabBarScroll = useTabBarScrollHandler();

  const [loading, setLoading] = useState(true);
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [registeringEventId, setRegisteringEventId] = useState<string | null>(null);
  const [selectedWeekStart] = useState(startOfWeek(new Date()));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDetail, setSelectedDetail] = useState<DetailItem | null>(null);

  const loadPrograms = async () => {
    setLoading(true);

    const [programsResult, eventsResult, customer] = await Promise.all([
      supabase
        .from("weekly_programs")
        .select("*")
        .eq("is_active", true)
        .order("week_start", { ascending: false })
        .order("starts_at", { ascending: true }),
      supabase
        .from("events")
        .select("id, title, subtitle, description, image_url, starts_at, ends_at, location_name")
        .eq("is_active", true)
        .order("starts_at", { ascending: true }),
      getCurrentCustomer(),
    ]);

    setPrograms((programsResult.data as ProgramItem[]) ?? []);
    setEvents((eventsResult.data as EventItem[]) ?? []);

    if (customer) {
      const childRows = await getCustomerChildren(customer.id);
      setChildren(childRows);
    } else {
      setChildren([]);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadPrograms();
  }, []);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(selectedWeekStart, index)),
    [selectedWeekStart]
  );

  useEffect(() => {
    if (!weekDays.some((item) => sameDay(item, selectedDate))) {
      setSelectedDate(weekDays[0]);
    }
  }, [selectedDate, weekDays]);

  const selectedDayPrograms = useMemo(() => {
    const isoDate = selectedDate.toISOString().slice(0, 10);
    return programs.filter(
      (item) => item.week_start <= isoDate && item.week_end >= isoDate
    );
  }, [programs, selectedDate]);

  const selectedDayEvents = useMemo(() => {
    return events.filter((item) => {
      if (!item.starts_at) return false;
      return sameDay(new Date(item.starts_at), selectedDate);
    });
  }, [events, selectedDate]);

  const weekSummaryCount = selectedDayPrograms.length + selectedDayEvents.length;

  const registerEvent = async (eventItem: EventItem, child: ChildRecord) => {
    if (isPastEventDate(eventItem.starts_at)) {
      Alert.alert("Kayıt Kapandı", "Geçmiş etkinlikler görüntülenebilir ancak artık kayıt alınmaz.");
      return;
    }

    const customer = await getCurrentCustomer();

    if (!customer) {
      Alert.alert("Giriş gerekli", "Etkinlik kaydı için önce giriş yapmalısın.");
      return;
    }

    setRegisteringEventId(eventItem.id);

    const { data: existing, error: existingError } = await supabase
      .from("event_registrations")
      .select("id")
      .eq("event_id", eventItem.id)
      .eq("customer_id", customer.id)
      .eq("child_id", child.id)
      .maybeSingle();

    if (existingError) {
      setRegisteringEventId(null);
      Alert.alert("Hata", existingError.message);
      return;
    }

    if (existing) {
      setRegisteringEventId(null);
      Alert.alert("Bilgi", `${formatChildName(child)} için bu etkinliğe zaten kayıt var.`);
      return;
    }

    const { error } = await supabase.from("event_registrations").insert({
      event_id: eventItem.id,
      customer_id: customer.id,
      child_id: child.id,
      status: "registered",
    });

    setRegisteringEventId(null);

    if (error) {
      Alert.alert("Hata", error.message);
      return;
    }

    Alert.alert("Başarılı", `${formatChildName(child)} için etkinlik kaydı oluşturuldu.`);
  };

  const handleEventRegistration = async (eventItem: EventItem) => {
    if (children.length === 0) {
      Alert.alert("Çocuk gerekli", "Etkinliğe kayıt için önce bir çocuk profili eklemelisin.");
      return;
    }

    if (children.length === 1) {
      await registerEvent(eventItem, children[0]);
      return;
    }

    Alert.alert(
      "Çocuk seç",
      `${eventItem.title} için hangi çocuk adına kayıt oluşturulsun?`,
      [
        ...children.map((child) => ({
          text: formatChildName(child) || "İsimsiz çocuk",
          onPress: () => {
            registerEvent(eventItem, child);
          },
        })),
        { text: "Vazgeç", style: "cancel" },
      ]
    );
  };

  const renderMainList = () => (
    <>
      <AppChromeHeader />

      <View style={[styles.sideMargin, styles.headlineWrap]}>
        <Text style={styles.screenTitle}>Etkinlik Programı</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.daysRow}
      >
        {weekDays.map((day, index) => {
          const active = sameDay(day, selectedDate);
          const count = events.filter(
            (item) => item.starts_at && sameDay(new Date(item.starts_at), day)
          ).length;

          return (
            <Pressable
              key={day.toISOString()}
              style={[styles.dayChip, active && styles.dayChipActive]}
              onPress={() => setSelectedDate(day)}
            >
              <Text style={[styles.dayChipTop, active && styles.dayChipTopActive]}>
                {dayLabels[index]}
              </Text>
              <Text style={[styles.dayChipNumber, active && styles.dayChipNumberActive]}>
                {day.getDate()}
              </Text>
              <Text style={[styles.dayChipBottom, active && styles.dayChipBottomActive]}>
                {count > 0 ? count : ""}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionCard style={[styles.sideMargin, styles.dateCard]}>
        <Text style={styles.dateCardText}>
          {selectedDate.toLocaleDateString("tr-TR", {
            day: "numeric",
            month: "long",
            year: "numeric",
            weekday: "long",
          })}
        </Text>
      </SectionCard>

      {loading ? (
        <SectionCard style={[styles.sideMargin, styles.emptyCard]}>
          <ActivityIndicator size="large" color={TotsyColors.primary} />
          <Text style={styles.emptyTitle}>Program yükleniyor</Text>
        </SectionCard>
      ) : null}

      {!loading && selectedDayEvents.length === 0 && selectedDayPrograms.length === 0 ? (
        <SectionCard style={[styles.sideMargin, styles.emptyCard]}>
          <Text style={styles.emptyTitle}>Bu günde etkinlik yok</Text>
          <Text style={styles.emptyText}>
            Farklı bir gün seçerek diğer etkinlikleri inceleyebilirsin.
          </Text>
        </SectionCard>
      ) : null}

      {!loading &&
        selectedDayEvents.map((event, index) => {
          const theme = cardThemes[index % cardThemes.length];
          const isPast = isPastEventDate(event.starts_at);

          return (
            <Pressable
              key={event.id}
              style={[styles.sideMargin, styles.cardWrap]}
              onPress={() => setSelectedDetail({ type: "event", data: event })}
            >
              <View style={[styles.eventCard, { backgroundColor: theme.bg }]}>
                <View style={[styles.eventGlow, { backgroundColor: theme.glow }]} />
                {isPast ? (
                  <View style={styles.closedBadge}>
                    <Text style={styles.closedBadgeText}>Kayıt Kapandı</Text>
                  </View>
                ) : null}
                <View style={styles.eventInner}>
                  <View style={styles.eventTextArea}>
                    <Text style={styles.eventHour}>{formatClock(event.starts_at)}</Text>
                    <Text style={styles.eventName}>{event.title}</Text>
                    <Text style={styles.eventSub}>
                      {event.subtitle || event.location_name || "Etkinlik"}
                    </Text>
                  </View>

                  <View style={styles.eventImageArea}>
                    {event.image_url ? (
                      <Image
                        source={{ uri: event.image_url }}
                        style={styles.eventImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={[styles.eventImage, styles.fallbackImage]}>
                        <Sparkles size={24} color="#fff" strokeWidth={2.2} />
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}

      {!loading &&
        selectedDayPrograms.map((item, index) => {
          const theme = cardThemes[(index + selectedDayEvents.length) % cardThemes.length];

          return (
            <Pressable
              key={item.id}
              style={[styles.sideMargin, styles.cardWrap]}
              onPress={() => setSelectedDetail({ type: "program", data: item })}
            >
              <View style={[styles.eventCard, { backgroundColor: theme.bg }]}>
                <View style={[styles.eventGlow, { backgroundColor: theme.glow }]} />
                <View style={styles.eventInner}>
                  <View style={styles.eventTextArea}>
                    <Text style={styles.eventHour}>{item.starts_at}</Text>
                    <Text style={styles.eventName}>{item.title}</Text>
                    <Text style={styles.eventSub}>Haftalık program akışı</Text>
                  </View>

                  <View style={styles.eventImageArea}>
                    <View style={[styles.eventImage, styles.fallbackImage]}>
                      <Text style={styles.fallbackText}>PR</Text>
                    </View>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}

      {!loading ? (
        <SectionCard style={[styles.sideMargin, styles.infoCard]}>
          <View style={styles.infoTop}>
            <IconBadge size={36}>
              <Sparkles size={18} color={TotsyColors.primary} strokeWidth={2.2} />
            </IconBadge>
            <Text style={styles.infoTitle}>Totsy Notu</Text>
          </View>
          <Text style={styles.infoText}>
            Bu gün için {weekSummaryCount} içerik bulundu. Kartlara dokunarak detay ekranını açabilirsin.
          </Text>
        </SectionCard>
      ) : null}
    </>
  );

  const renderDetail = () => {
    if (!selectedDetail) return null;

    if (selectedDetail.type === "event") {
      const event = selectedDetail.data;
      const detailDate = event.starts_at ? new Date(event.starts_at) : selectedDate;

      return (
        <>
          <View style={[styles.sideMargin, styles.detailHeader]}>
            <Pressable style={styles.detailButton} onPress={() => setSelectedDetail(null)}>
              <ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.2} />
            </Pressable>
            <View style={styles.detailGap} />
            <Pressable style={styles.detailButton}>
              <Search size={20} color={TotsyColors.text} strokeWidth={2.2} />
            </Pressable>
          </View>

          <SectionCard style={[styles.sideMargin, styles.detailCard]}>
            <Text style={styles.detailTitle}>{event.title}</Text>
            <Text style={styles.detailDate}>{formatLongDate(detailDate)}</Text>

            {event.image_url ? (
              <Image source={{ uri: event.image_url }} style={styles.detailImage} resizeMode="cover" />
            ) : (
              <View style={[styles.detailImage, styles.detailFallback]}>
                <Sparkles size={30} color="#fff" strokeWidth={2.2} />
              </View>
            )}

            <Text style={styles.detailMainMeta}>
              {formatClock(event.starts_at)}
              {event.ends_at ? ` - ${formatClock(event.ends_at)}` : ""}
              {event.subtitle ? `   ${event.subtitle}` : ""}
            </Text>

            <View style={styles.detailDivider} />

            <View style={styles.detailRow}>
              <Clock3 size={18} color={TotsyColors.textLight} strokeWidth={2.2} />
              <Text style={styles.detailRowText}>
                {formatClock(event.starts_at)}
                {event.ends_at ? ` - ${formatClock(event.ends_at)}` : ""}
              </Text>
            </View>

            {!!event.description || !!event.subtitle ? (
              <Text style={styles.detailDescription}>
                {event.description || event.subtitle}
              </Text>
            ) : null}

            {event.location_name ? (
              <Text style={styles.detailLocation}>Alan: {event.location_name}</Text>
            ) : null}

            <Pressable
              style={styles.registerButton}
              onPress={() => handleEventRegistration(event)}
              disabled={registeringEventId === event.id}
            >
              <Text style={styles.registerButtonText}>
                {registeringEventId === event.id ? "Kaydediliyor..." : "Etkinliğe Kayıt Ol"}
              </Text>
            </Pressable>
          </SectionCard>
        </>
      );
    }

    const item = selectedDetail.data;

    return (
      <>
        <View style={[styles.sideMargin, styles.detailHeader]}>
          <Pressable style={styles.detailButton} onPress={() => setSelectedDetail(null)}>
            <ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.2} />
          </Pressable>
          <View style={styles.detailGap} />
          <Pressable style={styles.detailButton}>
            <Search size={20} color={TotsyColors.text} strokeWidth={2.2} />
          </Pressable>
        </View>

        <SectionCard style={[styles.sideMargin, styles.detailCard]}>
          <Text style={styles.detailTitle}>{item.title}</Text>
          <Text style={styles.detailDate}>
            {selectedDate.toLocaleDateString("tr-TR", {
              day: "numeric",
              month: "long",
              weekday: "long",
            })}
          </Text>

          <View style={[styles.detailImage, styles.detailFallback]}>
            <Text style={styles.fallbackText}>PR</Text>
          </View>

          <Text style={styles.detailMainMeta}>
            {item.starts_at} - {item.ends_at}
          </Text>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Clock3 size={18} color={TotsyColors.textLight} strokeWidth={2.2} />
            <Text style={styles.detailRowText}>
              {item.starts_at} - {item.ends_at}
            </Text>
          </View>

          <Text style={styles.detailDescription}>
            {getProgramDescription(item)}
          </Text>
        </SectionCard>
      </>
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        onScroll={handleTabBarScroll}
        scrollEventThrottle={16}
      >
        {selectedDetail ? renderDetail() : renderMainList()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: TotsyColors.background,
  },

  content: {
    paddingTop: 12,
    paddingBottom: 132,
  },

  sideMargin: {
    marginHorizontal: 20,
  },

  headlineWrap: {
    marginTop: -2,
    marginBottom: 10,
  },

  screenTitle: {
    ...screenHeroTitleTypography,
  },

  daysRow: {
    paddingLeft: 20,
    paddingRight: 10,
    paddingBottom: 8,
    marginBottom: 14,
  },

  dayChip: {
    width: 60,
    minHeight: 78,
    borderRadius: 18,
    backgroundColor: "#FBF6FD",
    borderWidth: 1,
    borderColor: "#EADCF3",
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 6,
  },

  dayChipActive: {
    backgroundColor: "#2F205A",
    borderColor: "#2F205A",
  },

  dayChipTop: {
    fontSize: 12,
    fontWeight: "800",
    color: "#45335F",
    marginBottom: 4,
  },

  dayChipTopActive: {
    color: "#FFFFFF",
  },

  dayChipNumber: {
    fontSize: 17,
    fontWeight: "900",
    color: "#2E2440",
    marginBottom: 2,
  },

  dayChipNumberActive: {
    color: "#FFFFFF",
  },

  dayChipBottom: {
    minHeight: 12,
    fontSize: 10,
    fontWeight: "700",
    color: "#8B7D9E",
  },

  dayChipBottomActive: {
    color: "#F4EEFF",
  },

  dateCard: {
    marginBottom: 16,
    backgroundColor: "#FEFAFF",
  },

  dateCardText: {
    fontSize: 16,
    lineHeight: 22,
    color: "#7B6A90",
    fontWeight: "700",
  },

  cardWrap: {
    marginBottom: 12,
  },

  eventCard: {
    borderRadius: 24,
    overflow: "hidden",
    minHeight: 138,
    position: "relative",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },

  eventGlow: {
    position: "absolute",
    right: -16,
    top: -12,
    width: 180,
    height: 180,
    borderRadius: 999,
    opacity: 0.22,
  },

  eventInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 14,
  },

  eventTextArea: {
    flex: 1,
    paddingRight: 10,
  },

  eventHour: {
    fontSize: 21,
    lineHeight: 24,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 6,
  },

  eventName: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 4,
  },

  eventSub: {
    fontSize: 14,
    lineHeight: 18,
    color: "rgba(255,255,255,0.95)",
    fontWeight: "700",
  },

  eventImageArea: {
    width: 136,
    alignItems: "flex-end",
    justifyContent: "center",
  },

  eventImage: {
    width: 124,
    height: 92,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.20)",
  },

  fallbackImage: {
    alignItems: "center",
    justifyContent: "center",
  },

  fallbackText: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  emptyCard: {
    alignItems: "center",
    marginBottom: 14,
    gap: 10,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: TotsyColors.text,
    marginBottom: 4,
  },

  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    color: TotsyColors.textLight,
    textAlign: "center",
  },

  infoCard: {
    backgroundColor: "#FAF4FD",
    marginTop: 4,
  },

  infoTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 10,
  },

  infoTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#3D2B59",
  },

  infoText: {
    fontSize: 14,
    lineHeight: 22,
    color: "#7B6A90",
  },

  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    marginTop: 2,
  },

  detailButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FBF6FD",
    borderWidth: 1,
    borderColor: "#EADCF3",
    alignItems: "center",
    justifyContent: "center",
  },

  detailGap: {
    flex: 1,
  },

  detailCard: {
    backgroundColor: "#FFF9FD",
  },

  detailTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    color: "#3D2B59",
    marginBottom: 4,
  },

  detailDate: {
    fontSize: 14,
    lineHeight: 20,
    color: "#7B6A90",
    marginBottom: 16,
    fontWeight: "700",
  },

  detailImage: {
    width: "100%",
    height: 220,
    borderRadius: 22,
    backgroundColor: "#EADCF3",
    marginBottom: 16,
  },

  detailFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#B993EA",
  },

  detailMainMeta: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "800",
    color: "#2F2640",
    marginBottom: 14,
  },

  detailDivider: {
    height: 1,
    backgroundColor: "#EEE2F5",
    marginBottom: 14,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },

  detailRowText: {
    fontSize: 15,
    lineHeight: 22,
    color: "#2F2640",
    fontWeight: "700",
  },

  detailDescription: {
    fontSize: 16,
    lineHeight: 26,
    color: "#3E3350",
    marginBottom: 16,
  },

  detailLocation: {
    fontSize: 14,
    lineHeight: 20,
    color: "#7B6A90",
    fontWeight: "700",
    marginBottom: 18,
  },

  closedBadge: {
    position: "absolute",
    top: 14,
    right: 14,
    zIndex: 3,
    backgroundColor: "rgba(61,43,89,0.92)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  closedBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
  },

  registerButton: {
    backgroundColor: "#A27AE8",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  registerButtonDisabled: {
    backgroundColor: "#C8BDD9",
  },

  registerButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
});
