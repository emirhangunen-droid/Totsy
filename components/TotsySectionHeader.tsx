import { Image, StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../constants/colors";

const wordmark = require("../assets/images/brand/wordmark.png");

type Props = {
  title: string;
  subtitle?: string;
  hideLogo?: boolean;
};

export default function TotsySectionHeader({ title, subtitle, hideLogo = false }: Props) {
  return (
    <View style={styles.container}>
      {!hideLogo ? <Image source={wordmark} style={styles.wordmark} resizeMode="contain" /> : null}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 18,
  },
  wordmark: {
    width: 108,
    height: 30,
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: TotsyColors.text,
    letterSpacing: 0.2,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 23,
    color: TotsyColors.textMuted,
    fontWeight: "600",
  },
});
