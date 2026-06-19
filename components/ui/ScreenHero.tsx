import React from "react";
import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../../constants/colors";
import Pill from "./Pill";

type ScreenHeroProps = {
  icon: React.ReactNode;
  eyebrow: string;
  topBarText: string;
  badgeText: string;
  title: string;
  subtitle: string;
  imageUrl?: string | null;
};

const pattern = require("../../assets/images/brand/pattern-wordmark.png");
const fallbackPhoto = require("../../assets/images/brand/space-cafe.jpeg");

export default function ScreenHero({
  eyebrow,
  badgeText,
  title,
  subtitle,
  imageUrl,
}: ScreenHeroProps) {
  return (
    <View style={styles.wrapper}>
      <ImageBackground source={pattern} style={styles.heroFrame} imageStyle={styles.heroPattern}>
        <ImageBackground source={imageUrl ? { uri: imageUrl } : fallbackPhoto} style={styles.heroImage} imageStyle={styles.heroImageInner}>
          <View style={styles.heroOverlay}>
            <View style={styles.heroBadgeRow}>
              <Text style={styles.eyebrow}>{eyebrow}</Text>
              <Pill text={badgeText} variant="neutral" />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
        </ImageBackground>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  heroFrame: {
    borderRadius: 34,
    overflow: "hidden",
    backgroundColor: TotsyColors.paper,
  },
  heroPattern: {
    opacity: 0.18,
  },
  heroImage: {
    minHeight: 258,
    justifyContent: "flex-end",
  },
  heroImageInner: {
    borderRadius: 34,
  },
  heroOverlay: {
    paddingHorizontal: 22,
    paddingVertical: 24,
    backgroundColor: "rgba(66, 39, 29, 0.2)",
  },
  heroBadgeRow: {
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 3,
    textTransform: "uppercase",
    color: TotsyColors.white,
    flex: 1,
  },
  title: {
    color: TotsyColors.white,
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "900",
    marginBottom: 10,
  },
  subtitle: {
    color: "rgba(255,255,255,0.94)",
    fontSize: 15,
    lineHeight: 24,
    fontWeight: "600",
    maxWidth: "88%",
  },
});
