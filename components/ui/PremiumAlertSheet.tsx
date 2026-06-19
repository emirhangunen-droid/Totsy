import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { BellRing, Clock3, TriangleAlert } from "lucide-react-native";
import { TotsyColors } from "../../constants/colors";

type PremiumAlertSheetProps = {
  visible: boolean;
  title: string;
  message: string;
  tone?: "warning" | "danger" | "success";
  onClose: () => void;
};

export default function PremiumAlertSheet({
  visible,
  title,
  message,
  tone = "warning",
  onClose,
}: PremiumAlertSheetProps) {
  const palette =
    tone === "danger"
      ? {
          bg: TotsyColors.dangerSoft,
          fg: TotsyColors.danger,
          border: "rgba(215, 112, 103, 0.28)",
          icon: <TriangleAlert size={22} color={TotsyColors.danger} strokeWidth={2.2} />,
        }
      : tone === "success"
      ? {
          bg: TotsyColors.successSoft,
          fg: TotsyColors.success,
          border: "rgba(111, 154, 99, 0.28)",
          icon: <BellRing size={22} color={TotsyColors.success} strokeWidth={2.2} />,
        }
      : {
          bg: TotsyColors.warningSoft,
          fg: TotsyColors.warning,
          border: "rgba(210, 154, 76, 0.26)",
          icon: <Clock3 size={22} color={TotsyColors.warning} strokeWidth={2.2} />,
        };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheetWrap}>
          <View style={[styles.sheet, { borderColor: palette.border }]}> 
            <View style={[styles.iconWrap, { backgroundColor: palette.bg }]}>{palette.icon}</View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            <Pressable style={[styles.button, { backgroundColor: palette.fg }]} onPress={onClose}>
              <Text style={styles.buttonText}>Tamam</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: TotsyColors.overlay,
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  sheetWrap: {
    borderRadius: 28,
    overflow: "hidden",
    shadowColor: "#4A2B22",
    shadowOpacity: 0.2,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 18 },
    elevation: 10,
  },
  sheet: {
    backgroundColor: "rgba(255,252,247,0.98)",
    borderWidth: 1,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 10,
  },
  message: {
    fontSize: 15,
    lineHeight: 24,
    color: TotsyColors.textMuted,
    marginBottom: 18,
  },
  button: {
    alignSelf: "flex-start",
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  buttonText: {
    color: TotsyColors.white,
    fontSize: 14,
    fontWeight: "900",
  },
});
