import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../../constants/colors";

type PillVariant = "primary" | "success" | "warning" | "neutral" | "danger";

type PillProps = {
  text: string;
  variant?: PillVariant;
};

export default function Pill({ text, variant = "primary" }: PillProps) {
  const palette =
    variant === "success"
      ? { bg: TotsyColors.successSoft, text: TotsyColors.success }
      : variant === "warning"
      ? { bg: TotsyColors.warningSoft, text: TotsyColors.warning }
      : variant === "neutral"
      ? { bg: "#F4EDE5", text: TotsyColors.textMuted }
      : variant === "danger"
      ? { bg: TotsyColors.dangerSoft, text: TotsyColors.danger }
      : { bg: TotsyColors.primarySoft, text: TotsyColors.primary };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}> 
      <Text style={[styles.text, { color: palette.text }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  text: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
});
