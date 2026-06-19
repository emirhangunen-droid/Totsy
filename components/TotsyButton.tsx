import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { TotsyColors } from "../constants/colors";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export default function TotsyButton({
  title,
  onPress,
  variant = "primary",
  style,
  disabled = false,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === "primary" ? styles.primary : styles.secondary,
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          variant === "primary" ? styles.primaryText : styles.secondaryText,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  primary: {
    backgroundColor: TotsyColors.primary,
    shadowColor: TotsyColors.primary,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  secondary: {
    backgroundColor: "rgba(255,253,248,0.92)",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  text: {
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  primaryText: {
    color: TotsyColors.white,
  },
  secondaryText: {
    color: TotsyColors.text,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.55,
  },
});
