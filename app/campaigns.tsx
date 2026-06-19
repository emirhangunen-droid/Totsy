import { useEffect, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import TotsyScreen from "../components/TotsyScreen";
import AppChromeHeader from "../components/ui/AppChromeHeader";
import SectionCard from "../components/ui/SectionCard";
import { useTabBarScrollHandler } from "../components/ui/TabBarVisibility";
import { TotsyColors } from "../constants/colors";
import { supabase } from "../lib/supabase";

type CampaignItem = {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
};

const campaignThemes = [
  {
    background: ["#FF8A3D", "#FF6B3D"],
    glow: "#FFD2A8",
    badge: "#FFF0D8",
    badgeText: "#B85A18",
    accent: "#FFE6B8",
  },
  {
    background: ["#7C4DFF", "#A855F7"],
    glow: "#D8C3FF",
    badge: "#F5EEFF",
    badgeText: "#5A3BB2",
    accent: "#E7D9FF",
  },
  {
    background: ["#465CFF", "#3543C7"],
    glow: "#BFC9FF",
    badge: "#EEF1FF",
    badgeText: "#2F3DA2",
    accent: "#DCE2FF",
  },
  {
    background: ["#2CA46D", "#187A4F"],
    glow: "#BDEDCF",
    badge: "#EAFBF1",
    badgeText: "#196043",
    accent: "#D8F7E6",
  },
];

export default function CampaignsScreen() {
  const handleTabBarScroll = useTabBarScrollHandler();
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const loadCampaigns = async () => {
      try {
        const { data, error } = await supabase
          .from("campaigns")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setCampaigns((data as CampaignItem[]) ?? []);
      } catch {
        setCampaigns([]);
      } finally {
        setLoading(false);
      }
    };

    loadCampaigns();
  }, []);

  const toggleExpanded = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <TotsyScreen scroll={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.screenContent}
        onScroll={handleTabBarScroll}
        scrollEventThrottle={16}
      >
        <AppChromeHeader title="Kampanyalar" titleVariant="hero" />

        {loading ? (
          <SectionCard style={styles.stateCard}>
            <Text style={styles.emptyText}>Kampanyalar yükleniyor...</Text>
          </SectionCard>
        ) : campaigns.length > 0 ? (
          <View style={styles.list}>
            {campaigns.map((item, index) => {
              const theme = campaignThemes[index % campaignThemes.length];
              const isExpanded = expandedId === item.id;
              const topLabel = item.subtitle?.trim() || "Özel fırsat";
              const descriptionText =
                item.description?.trim() ||
                item.subtitle?.trim() ||
                "Bu kampanyanın detayları için işletme ile iletişime geçebilirsin.";

              return (
                <Pressable
                  key={item.id}
                  onPress={() => toggleExpanded(item.id)}
                  style={({ pressed }) => [
                    styles.pressableWrap,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View
                    style={[
                      styles.campaignCard,
                      {
                        backgroundColor: theme.background[0],
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.gradientOverlayOne,
                        { backgroundColor: theme.background[1] },
                      ]}
                    />
                    <View
                      style={[
                        styles.gradientOverlayTwo,
                        { backgroundColor: theme.glow },
                      ]}
                    />

                    <View style={styles.topRow}>
                      <Text style={styles.topLabel}>{topLabel}</Text>
                    </View>

                    <View style={styles.contentRow}>
                      <View style={styles.leftContent}>
                        <Text numberOfLines={2} style={styles.title}>
                          {item.title}
                        </Text>

                        {!!item.subtitle && item.subtitle !== item.title ? (
                          <Text numberOfLines={2} style={styles.subtitle}>
                            {item.subtitle}
                          </Text>
                        ) : null}

                        <View
                          style={[
                            styles.codeBadge,
                            { backgroundColor: theme.badge },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.codeText,
                              { color: theme.badgeText },
                            ]}
                          >
                            Kampanyayı Gör
                          </Text>
                        </View>
                      </View>

                      <View style={styles.rightVisual}>
                        {item.image_url ? (
                          <Image
                            source={{ uri: item.image_url }}
                            style={styles.visualImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <View
                            style={[
                              styles.visualPlaceholder,
                              { borderColor: `${theme.accent}CC` },
                            ]}
                          >
                            <Text style={styles.percentIcon}>%</Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={styles.bottomBar}>
                      <View style={styles.bottomDivider} />
                      <Text style={styles.bottomText}>
                        {isExpanded ? "Detay açık" : "Detayı görmek için dokun"}
                      </Text>
                    </View>

                    {isExpanded ? (
                      <View style={styles.descriptionBox}>
                        <Text style={styles.descriptionTitle}>
                          Kampanya Açıklaması
                        </Text>
                        <Text style={styles.descriptionText}>
                          {descriptionText}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <SectionCard style={styles.stateCard}>
            <Text style={styles.emptyTitle}>Henüz kampanya yok</Text>
            <Text style={styles.emptyText}>
              Yeni kampanyalar admin panelden yayınlandığında burada otomatik
              görünür.
            </Text>
          </SectionCard>
        )}
      </ScrollView>
    </TotsyScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingBottom: 132,
  },
  list: {
    gap: 14,
  },
  pressableWrap: {
    borderRadius: 24,
  },
  cardPressed: {
    opacity: 0.96,
    transform: [{ scale: 0.99 }],
  },
  campaignCard: {
    overflow: "hidden",
    borderRadius: 24,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 14,
    minHeight: 158,
    position: "relative",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  gradientOverlayOne: {
    position: "absolute",
    right: -36,
    top: 18,
    width: 172,
    height: 172,
    borderRadius: 999,
    opacity: 0.24,
  },
  gradientOverlayTwo: {
    position: "absolute",
    right: 20,
    bottom: -30,
    width: 150,
    height: 150,
    borderRadius: 999,
    opacity: 0.16,
  },
  topRow: {
    marginBottom: 8,
  },
  topLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    color: "#FFF7EF",
    opacity: 0.96,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  leftContent: {
    flex: 1,
    paddingRight: 4,
  },
  title: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
    marginBottom: 6,
    textTransform: "uppercase",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: "#FFF7EF",
    marginBottom: 12,
    opacity: 0.96,
  },
  codeBadge: {
    alignSelf: "flex-start",
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  codeText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "900",
  },
  rightVisual: {
    width: 92,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  visualImage: {
    width: 86,
    height: 86,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  visualPlaceholder: {
    width: 86,
    height: 86,
    borderRadius: 22,
    borderWidth: 2,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  percentIcon: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: "900",
    color: "#FFFFFF",
    opacity: 0.95,
  },
  bottomBar: {
    marginTop: 12,
    paddingTop: 10,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomDivider: {
    position: "absolute",
    top: 0,
    left: -16,
    right: -16,
    borderTopWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.48)",
  },
  bottomText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "800",
    color: "#FFFFFF",
    opacity: 0.96,
  },
  descriptionBox: {
    marginTop: 12,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  descriptionTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 6,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 21,
    color: "#FFF8F2",
    fontWeight: "600",
  },
  stateCard: {
    borderRadius: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    color: TotsyColors.textMuted,
  },
});