import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import GuestHomeScreen, { type HomeHeroSlide } from "../../components/guest/GuestHomeScreen";
import PremiumAlertSheet from "../../components/ui/PremiumAlertSheet";
import { useTabBarScrollHandler } from "../../components/ui/TabBarVisibility";
import {
  ActiveSessionRecord,
  CustomerRecord,
  getAppSafetySettings,
  getCurrentCustomer,
  getCustomerActiveSessions,
} from "../../lib/customer";
import { notifySessionEnded, notifySessionWarning, resetSessionAlerts } from "../../lib/localNotifications";
import { supabase } from "../../lib/supabase";

type BannerItem = {
  id: string;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
  cta_target?: string | null;
};

type MenuItem = {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  price: number | null;
};

type SessionAlertTone = "warning" | "danger" | "success";

function getRemainingMs(session?: ActiveSessionRecord | null) {
  if (!session) return 0;
  if (session.status === "paused" && typeof session.remaining_ms_when_paused === "number") {
    return Math.max(session.remaining_ms_when_paused, 0);
  }
  if (!session.end_time) return 0;
  return Math.max(new Date(session.end_time).getTime() - Date.now(), 0);
}

function normalizeBannerTarget(target?: string | null) {
  const value = (target || "").trim().toLowerCase();
  if (!value) return null;
  if (["events", "event", "program", "etkinlik", "/program", "/(tabs)/program"].includes(value)) return "/(tabs)/program" as const;
  if (["notifications", "notification", "bildirim", "/notifications", "/(tabs)/notifications"].includes(value)) return "/(tabs)/notifications" as const;
  if (["profile", "profil", "/profile", "/(tabs)/profile"].includes(value)) return "/(tabs)/profile" as const;
  if (["campaigns", "campaign", "kampanya", "/campaigns"].includes(value)) return "/campaigns" as const;
  if (["menu", "menü", "/menu"].includes(value)) return "/menu" as const;
  if (["home", "anasayfa", "/", "/(tabs)", "/home"].includes(value)) return "/(tabs)" as const;
  return target as never;
}

function applyTemplate(template: string, childName: string) {
  return template.replace(/{{child_name}}/g, childName || "Çocuğunuz");
}

export default function HomeTabScreen() {
  const runtimeAlertKeyRef = useRef<string | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSessionRecord | null>(null);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [sessionAlertCopy, setSessionAlertCopy] = useState({
    warningTitle: "Seans bitmek üzere",
    warningBody: "{{child_name}} için ayrılan sürenin bitmesine 5 dakika kaldı.",
    endTitle: "Seans süresi tamamlandı",
    endBody: "{{child_name}} için ayrılan süre sona erdi.",
  });
  const [inAppAlert, setInAppAlert] = useState<{ visible: boolean; title: string; message: string; tone: SessionAlertTone }>({
    visible: false,
    title: "",
    message: "",
    tone: "warning",
  });

  const handleTabBarScroll = useTabBarScrollHandler();

  const closePremiumAlert = useCallback(() => {
    setInAppAlert((current) => ({ ...current, visible: false }));
  }, []);

  const showPremiumAlert = useCallback((title: string, message: string, tone: SessionAlertTone) => {
    setInAppAlert({ visible: true, title, message, tone });
  }, []);

  const refreshCustomerState = useCallback(async (targetCustomer?: CustomerRecord | null) => {
    const resolvedCustomer = typeof targetCustomer === "undefined" ? await getCurrentCustomer() : targetCustomer;
    setCustomer(resolvedCustomer ?? null);

    if (!resolvedCustomer) {
      setActiveSession(null);
      return;
    }

    const sessions = await getCustomerActiveSessions(resolvedCustomer.id);
    setActiveSession(sessions[0] ?? null);
  }, []);

  const loadHome = useCallback(async () => {
    setLoading(true);

    const [bannerResult, menuResult, safetySettings, currentCustomer] = await Promise.all([
      supabase.from("banners").select("*").eq("is_active", true).order("sort_order", { ascending: true }).limit(5),
      supabase.from("menu_items").select("*").eq("is_active", true).order("sort_order", { ascending: true }).order("created_at", { ascending: false }).limit(8),
      getAppSafetySettings(),
      getCurrentCustomer(),
    ]);

    setBanners((bannerResult.data as BannerItem[]) ?? []);
    setMenuItems((menuResult.data as MenuItem[]) ?? []);
    setSessionAlertCopy({
      warningTitle: safetySettings?.session_warning_title || "Seans bitmek üzere",
      warningBody: safetySettings?.session_warning_body || "{{child_name}} için ayrılan sürenin bitmesine 5 dakika kaldı.",
      endTitle: safetySettings?.session_end_title || "Seans süresi tamamlandı",
      endBody: safetySettings?.session_end_body || "{{child_name}} için ayrılan süre sona erdi.",
    });

    await refreshCustomerState(currentCustomer);
    setLoading(false);
  }, [refreshCustomerState]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  useFocusEffect(
    useCallback(() => {
      refreshCustomerState();
    }, [refreshCustomerState])
  );

  useEffect(() => {
    if (!customer?.id) return;

    const channel = supabase.channel(`home-active-session-${customer.id}-${Math.random().toString(36).slice(2)}`);
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "sessions", filter: `customer_id=eq.${customer.id}` },
      () => {
        refreshCustomerState(customer);
      }
    );
    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [customer, customer?.id, refreshCustomerState]);

  const bannersLenRef = useRef(0);
  bannersLenRef.current = banners.length;

  const restartBannerTimer = useCallback(() => {
    if (bannerTimerRef.current) clearInterval(bannerTimerRef.current);
    bannerTimerRef.current = null;
    if (bannersLenRef.current <= 1) return;
    bannerTimerRef.current = setInterval(() => {
      setBannerIndex((current) => (current + 1) % bannersLenRef.current);
    }, 8500);
  }, []);

  useEffect(() => {
    setBannerIndex(0);
  }, [banners.length]);

  useEffect(() => {
    restartBannerTimer();
    return () => {
      if (bannerTimerRef.current) clearInterval(bannerTimerRef.current);
    };
  }, [banners.length, restartBannerTimer]);

  useEffect(() => {
    if (!activeSession) {
      runtimeAlertKeyRef.current = null;
      return;
    }

    const childName = activeSession.child_name || "Çocuğunuz";
    const remainingMs = getRemainingMs(activeSession);
    const warningKey = `${activeSession.id}:warning`;
    const endKey = `${activeSession.id}:end`;

    if (remainingMs <= 0 && runtimeAlertKeyRef.current !== endKey) {
      runtimeAlertKeyRef.current = endKey;
      const title = applyTemplate(sessionAlertCopy.endTitle, childName);
      const message = applyTemplate(sessionAlertCopy.endBody, childName);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      notifySessionEnded(activeSession, { endTitle: title, endBody: message }).catch(() => {});
      showPremiumAlert(title, message, "danger");
      return;
    }

    if (remainingMs > 0 && remainingMs <= 5 * 60 * 1000 && runtimeAlertKeyRef.current !== warningKey) {
      runtimeAlertKeyRef.current = warningKey;
      const title = applyTemplate(sessionAlertCopy.warningTitle, childName);
      const message = applyTemplate(sessionAlertCopy.warningBody, childName);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      notifySessionWarning(activeSession, { warningTitle: title, warningBody: message }).catch(() => {});
      showPremiumAlert(title, message, "warning");
      return;
    }

    if (remainingMs > 5 * 60 * 1000) {
      runtimeAlertKeyRef.current = null;
      resetSessionAlerts(activeSession).catch(() => {});
    }
  }, [activeSession, sessionAlertCopy, showPremiumAlert]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadHome();
    } finally {
      setRefreshing(false);
    }
  }, [loadHome]);

  const productCards = useMemo(
    () =>
      menuItems.slice(0, 2).map((item) => ({
        id: item.id,
        title: item.title,
        price: item.price ? `${item.price} ₺` : "",
        imageUrl: item.image_url,
      })),
    [menuItems]
  );

  const handleHeroIndexChange = useCallback(
    (index: number) => {
      setBannerIndex(index);
      restartBannerTimer();
    },
    [restartBannerTimer]
  );

  const handlePressHeroSlide = useCallback((slide: HomeHeroSlide) => {
    const target = normalizeBannerTarget(slide.cta_target);
    if (target) router.push(target);
  }, []);

  return (
    <>
      <GuestHomeScreen
        heroSlides={banners}
        heroIndex={bannerIndex}
        onHeroIndexChange={handleHeroIndexChange}
        onHeroCarouselUserInteract={restartBannerTimer}
        onPressHeroSlide={handlePressHeroSlide}
        primaryLabel={customer ? (activeSession ? "Aktif Seansı Gör" : "Profili Aç") : "Giriş Yap / Kayıt Ol"}
        profileImageUrl={customer?.profile_image_url || customer?.avatar_url || customer?.photo_url || customer?.image_url || null}
        profileGender={customer?.gender || null}
        refreshing={refreshing || loading}
        onRefresh={handleRefresh}
        onPressNotifications={() => router.push(customer ? "/(tabs)/notifications" : "/auth")}
        onPressProfile={() => router.push(customer ? "/(tabs)/profile" : "/auth")}
        onPressPrimary={() => router.push(customer ? (activeSession ? "/active-session" : "/(tabs)/profile") : "/auth")}
        onPressStores={() => {}}
        onPressMenu={() => router.push("/menu" as never)}
        onPressProduct={() => router.push("/menu" as never)}
        products={productCards}
        onScroll={handleTabBarScroll}
      />

      <PremiumAlertSheet
        visible={inAppAlert.visible}
        title={inAppAlert.title}
        message={inAppAlert.message}
        tone={inAppAlert.tone}
        onClose={closePremiumAlert}
      />
    </>
  );
}

