import { StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../constants/colors";

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Totsy</Text>
      <Text style={styles.subtitle}>Bu ekran şu anda kullanılmıyor.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: TotsyColors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: TotsyColors.text,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: TotsyColors.textLight,
    textAlign: "center",
  },
});