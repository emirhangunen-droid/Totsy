import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { TotsyColors } from "../constants/colors";

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function TotsyCard({ children, style }: Props) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(255,253,248,0.96)",
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    shadowColor: "#5D3C31",
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
});
