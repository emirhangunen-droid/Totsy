import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { TotsyColors } from "../constants/colors";

type Props = TextInputProps & {
  label?: string;
};

export default function TotsyInput({ label, ...props }: Props) {
  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={TotsyColors.textLight}
        {...props}
        style={[styles.input, props.style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "800",
    color: TotsyColors.textMuted,
  },
  input: {
    minHeight: 54,
    backgroundColor: "rgba(255,251,245,0.98)",
    borderWidth: 1,
    borderColor: TotsyColors.border,
    borderRadius: 18,
    paddingHorizontal: 16,
    fontSize: 16,
    color: TotsyColors.text,
  },
});
