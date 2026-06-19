import React from "react";
import { StyleSheet, View } from "react-native";
import { TotsyColors } from "../../constants/colors";

type IconBadgeProps = {
  children: React.ReactNode;
  size?: number;
  tone?: "default" | "warm" | "sage" | "light";
};

export default function IconBadge({
  children,
  size = 42,
  tone = "default",
}: IconBadgeProps) {
  const backgroundColor =
    tone === "warm"
      ? TotsyColors.blush
      : tone === "sage"
      ? TotsyColors.sage
      : tone === "light"
      ? "rgba(255,255,255,0.72)"
      : "#F7E9DE";

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.38),
          backgroundColor,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(190,81,57,0.08)",
  },
});
