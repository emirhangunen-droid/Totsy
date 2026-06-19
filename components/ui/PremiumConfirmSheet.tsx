import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { TriangleAlert } from "lucide-react-native";
import { TotsyColors } from "../../constants/colors";

type PremiumConfirmSheetProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: "danger" | "warning";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function PremiumConfirmSheet({
  visible,
  title,
  message,
  confirmText = "Onayla",
  cancelText = "Vazgeç",
  tone = "warning",
  loading = false,
  onConfirm,
  onCancel,
}: PremiumConfirmSheetProps) {
  const palette =
    tone === "danger"
      ? {
          bg: TotsyColors.dangerSoft,
          fg: TotsyColors.danger,
          border: "rgba(215, 112, 103, 0.28)",
        }
      : {
          bg: TotsyColors.warningSoft,
          fg: TotsyColors.warning,
          border: "rgba(210, 154, 76, 0.26)",
        };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={loading ? undefined : onCancel}
        />
        <View style={styles.sheetWrap}>
          <View style={[styles.sheet, { borderColor: palette.border }]}>
            <View style={[styles.iconWrap, { backgroundColor: palette.bg }]}>
              <TriangleAlert size={22} color={palette.fg} strokeWidth={2.2} />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>

            <View style={styles.actions}>
              <Pressable
                style={[styles.secondaryButton, loading && styles.buttonDisabled]}
                onPress={onCancel}
                disabled={loading}
              >
                <Text style={styles.secondaryButtonText}>{cancelText}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.primaryButton,
                  { backgroundColor: palette.fg },
                  loading && styles.buttonDisabled,
                ]}
                onPress={onConfirm}
                disabled={loading}
              >
                <Text style={styles.primaryButtonText}>{confirmText}</Text>
              </Pressable>
            </View>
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
    shadowOpacity: 0.22,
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
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7F0E6",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  secondaryButtonText: {
    color: TotsyColors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  primaryButton: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: TotsyColors.white,
    fontSize: 14,
    fontWeight: "900",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});