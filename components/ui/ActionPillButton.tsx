import { ChevronRight } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../../constants/colors";

type ActionPillButtonProps = {
  text: string;
  onPress?: () => void;
};

export default function ActionPillButton({
  text,
  onPress,
}: ActionPillButtonProps) {
  return (
    <Pressable style={styles.button} onPress={onPress}>
      <Text style={styles.text}>{text}</Text>
      <View style={styles.iconWrap}>
        <ChevronRight
          size={15}
          color={TotsyColors.primary}
          strokeWidth={2.5}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    backgroundColor: "#F3E4D8",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  text: {
    fontSize: 13,
    fontWeight: "800",
    color: TotsyColors.primary,
  },
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
});