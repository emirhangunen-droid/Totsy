import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { TotsyColors } from "../../constants/colors";

type SectionCardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function SectionCard({ children, style }: SectionCardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: TotsyColors.card,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    padding: 18,
    shadowColor: "#5D3C31",
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
});
