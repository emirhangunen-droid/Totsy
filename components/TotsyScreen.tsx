import { ReactNode } from "react";
import { ImageBackground, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TotsyColors } from "../constants/colors";

const pattern = require("../assets/images/brand/pattern-berries.png");

type Props = {
  children: ReactNode;
  scroll?: boolean;
};

export default function TotsyScreen({ children, scroll = true }: Props) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.content}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top", "right", "bottom", "left"]}>
      <ImageBackground source={pattern} style={styles.background} imageStyle={styles.pattern}>
        <View style={styles.tint}>{body}</View>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: TotsyColors.background,
  },
  background: {
    flex: 1,
    backgroundColor: TotsyColors.background,
  },
  pattern: {
    opacity: 0.22,
  },
  tint: {
    flex: 1,
    /* Üst üste #F5F6FA ile uyumlu; pattern hafif görünsün diye hafif saydam */
    backgroundColor: "rgba(245,246,250,0.92)",
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
});
