import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { TotsyColors } from "../constants/colors";
import { getAppSafetySettings, normalizePhoneNumber } from "../lib/customer";
import { supabase } from "../lib/supabase";

const pattern = require("../assets/images/brand/pattern-berries.png");
const cover = require("../assets/images/brand/space-entry.jpeg");
const wordmark = require("../assets/images/brand/wordmark.png");

type SafetyState = {
  privacyPolicyUrl?: string | null;
  termsUrl?: string | null;
  consentVersion?: string | null;
  consentText?: string | null;
};

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 10);
  const p1 = digits.slice(0, 3);
  const p2 = digits.slice(3, 6);
  const p3 = digits.slice(6, 8);
  const p4 = digits.slice(8, 10);

  if (digits.length <= 3) return p1;
  if (digits.length <= 6) return `${p1} ${p2}`;
  if (digits.length <= 8) return `${p1} ${p2} ${p3}`;
  return `${p1} ${p2} ${p3} ${p4}`;
}

export default function AuthScreen() {
  const sheetTranslate = useRef(new Animated.Value(36)).current;
  const sheetOpacity = useRef(new Animated.Value(0)).current;

  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentVisible, setConsentVisible] = useState(false);
  const [safety, setSafety] = useState<SafetyState>({});

  useEffect(() => {
    Animated.parallel([
      Animated.timing(sheetTranslate, {
        toValue: 0,
        duration: 620,
        useNativeDriver: true,
      }),
      Animated.timing(sheetOpacity, {
        toValue: 1,
        duration: 620,
        useNativeDriver: true,
      }),
    ]).start();
  }, [sheetOpacity, sheetTranslate]);

  useEffect(() => {
    const loadSafety = async () => {
      try {
        const data = await getAppSafetySettings();
        setSafety({
          privacyPolicyUrl: data.privacy_policy_url,
          termsUrl: data.terms_url,
          consentVersion: data.consent_version,
          consentText: data.consent_text,
        });
      } catch {
        setSafety({});
      }
    };

    loadSafety();
  }, []);

  const formatted = formatPhone(phone);
  const isValid = phone.length === 10;
  const canContinue = isValid && consentAccepted && !sending;

  const consentPreview = useMemo(() => {
    if (safety.consentText?.trim()) {
      return safety.consentText.trim().slice(0, 120) + (safety.consentText.trim().length > 120 ? "..." : "");
    }
    return "Totsy uygulamasını kullanmadan önce bilgilendirme metnini okuyup onaylaman gerekiyor.";
  }, [safety.consentText]);

  const handlePhoneChange = (text: string) => {
    setPhone(text.replace(/\D/g, "").slice(0, 10));
  };

  const openExternal = async (url?: string | null, label?: string) => {
    if (!url) {
      Alert.alert("Bilgi", `${label || "Bağlantı"} henüz eklenmedi.`);
      return;
    }

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert("Açılamadı", `${label || "Bağlantı"} şu anda açılamıyor.`);
      return;
    }

    await Linking.openURL(url);
  };

  const handleContinue = async () => {
    const fullPhone = normalizePhoneNumber(phone);
    if (!fullPhone || !isValid) return;
    if (!consentAccepted) {
      Alert.alert("Onay gerekli", "Devam etmeden önce bilgilendirme metnini okuyup onaylamalısın.");
      return;
    }

    setSending(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone: fullPhone });
      if (error) throw error;

      router.push({
        pathname: "/verify-phone",
        params: {
          phone: fullPhone,
          consentVersion: safety.consentVersion || "v1",
        },
      });
    } catch (error: any) {
      const message = error?.message || "Kod gönderilemedi. Supabase telefon doğrulama ayarlarını kontrol et.";
      Alert.alert("Kod gönderilemedi", message);
    } finally {
      setSending(false);
    }
  };

  const handleGuest = () => {
    router.replace("/(tabs)");
  };

  return (
    <>
      <ImageBackground source={pattern} style={styles.container} imageStyle={styles.pattern}>
        <ImageBackground source={cover} style={styles.cover} imageStyle={styles.coverImage}>
          <View style={styles.coverShade}>
            <View style={styles.heroTop}>
              <Text style={styles.heroEyebrow}>Totsy Kulübü</Text>
              <Image source={wordmark} style={styles.wordmark} resizeMode="contain" />
              <Text style={styles.heroTitle}>Telefon numaranla devam et, mevcut kaydın varsa otomatik eşleşsin.</Text>
            </View>
          </View>
        </ImageBackground>

        <KeyboardAvoidingView style={styles.keyboardWrap} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Animated.View
            style={[
              styles.sheet,
              {
                opacity: sheetOpacity,
                transform: [{ translateY: sheetTranslate }],
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.title}>Hoş geldin</Text>
              <Text style={styles.subtitle}>
                Kayıtlıysan bilgilerinin ve çocuklarının profili otomatik gelir. Yeniysen birkaç adımda hesabını oluştururuz.
              </Text>
            </View>

            <Text style={styles.section}>Telefon numarası</Text>
            <View style={styles.phoneRow}>
              <View style={styles.codeBox}>
                <Text style={styles.codeText}>+90</Text>
              </View>
              <View style={styles.inputBox}>
                <TextInput
                  value={formatted}
                  onChangeText={handlePhoneChange}
                  keyboardType="phone-pad"
                  placeholder="5XX XXX XX XX"
                  placeholderTextColor="#A79084"
                  style={styles.textInput}
                  maxLength={13}
                  selectionColor={TotsyColors.primary}
                />
              </View>
            </View>

            <Pressable style={styles.consentCard} onPress={() => setConsentVisible(true)}>
              <View style={styles.consentRow}>
                <Pressable onPress={() => setConsentAccepted((prev) => !prev)} style={[styles.checkbox, consentAccepted && styles.checkboxActive]}>
                  {consentAccepted ? <Text style={styles.checkboxTick}>✓</Text> : null}
                </Pressable>
                <View style={styles.consentTextWrap}>
                  <Text style={styles.consentTitle}>Okudum, anladım ve kabul ediyorum</Text>
                  <Text style={styles.consentSubtitle}>{consentPreview}</Text>
                </View>
              </View>
            </Pressable>

            <View style={styles.linkRow}>
              <Pressable onPress={() => setConsentVisible(true)} style={styles.linkPill}>
                <Text style={styles.linkPillText}>Metni Oku</Text>
              </Pressable>
              <Pressable onPress={() => openExternal(safety.privacyPolicyUrl, "Gizlilik Politikası")} style={styles.linkPill}>
                <Text style={styles.linkPillText}>Gizlilik</Text>
              </Pressable>
              <Pressable onPress={() => openExternal(safety.termsUrl, "Kullanım Koşulları")} style={styles.linkPill}>
                <Text style={styles.linkPillText}>Koşullar</Text>
              </Pressable>
            </View>

            <Pressable style={[styles.primaryButton, !canContinue && styles.primaryButtonDisabled]} onPress={handleContinue} disabled={!canContinue}>
              {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryButtonText}>Doğrulama kodu gönder</Text>}
            </Pressable>

            <Pressable onPress={handleGuest} style={styles.secondaryAction}>
              <Text style={styles.secondaryActionText}>Şimdilik üye olmadan devam et</Text>
            </Pressable>
          </Animated.View>
        </KeyboardAvoidingView>
      </ImageBackground>

      <Modal visible={consentVisible} transparent animationType="fade" onRequestClose={() => setConsentVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Bilgilendirme ve Onay Metni</Text>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalText}>
                {safety.consentText?.trim() || "Totsy uygulamasını kullanmadan önce üyelik, iletişim ve çocuk bilgileriyle ilgili bilgilendirme metnini onaylaman gerekir. Metin yönetici panelinden güncellendiğinde burada otomatik gösterilir."}
              </Text>
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable style={styles.modalGhostButton} onPress={() => setConsentVisible(false)}>
                <Text style={styles.modalGhostText}>Kapat</Text>
              </Pressable>
              <Pressable
                style={styles.modalPrimaryButton}
                onPress={() => {
                  setConsentAccepted(true);
                  setConsentVisible(false);
                }}
              >
                <Text style={styles.modalPrimaryText}>Onayla</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: TotsyColors.background,
  },
  pattern: {
    opacity: 0.18,
  },
  cover: {
    flex: 1,
  },
  coverImage: {
    opacity: 0.98,
  },
  coverShade: {
    flex: 1,
    backgroundColor: "rgba(58, 37, 29, 0.14)",
    justifyContent: "space-between",
  },
  heroTop: {
    paddingTop: 92,
    paddingHorizontal: 24,
  },
  heroEyebrow: {
    color: "rgba(255,255,255,0.94)",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 3.2,
    textTransform: "uppercase",
    marginBottom: 14,
  },
  wordmark: {
    width: 180,
    height: 72,
    marginBottom: 18,
  },
  heroTitle: {
    maxWidth: 280,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: "900",
    color: TotsyColors.white,
  },
  keyboardWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheet: {
    backgroundColor: "rgba(255,251,246,0.84)",
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 30,
    shadowColor: "#5D3C31",
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -10 },
    elevation: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.38)",
  },
  sheetHeader: {
    marginBottom: 18,
  },
  title: {
    fontSize: 30,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 24,
    color: TotsyColors.textMuted,
    fontWeight: "600",
  },
  section: {
    fontWeight: "800",
    color: TotsyColors.textMuted,
    marginBottom: 10,
  },
  phoneRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  codeBox: {
    backgroundColor: "rgba(255,247,239,0.96)",
    paddingHorizontal: 16,
    borderRadius: 18,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: TotsyColors.borderStrong,
    minHeight: 58,
  },
  codeText: {
    fontWeight: "800",
    color: TotsyColors.text,
  },
  inputBox: {
    flex: 1,
    backgroundColor: "rgba(255,247,239,0.98)",
    borderRadius: 18,
    justifyContent: "center",
    borderWidth: 1.2,
    borderColor: TotsyColors.borderStrong,
    minHeight: 58,
  },
  textInput: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: TotsyColors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  consentCard: {
    backgroundColor: "rgba(255,248,241,0.95)",
    borderWidth: 1,
    borderColor: TotsyColors.border,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
  },
  consentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.4,
    borderColor: TotsyColors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
    backgroundColor: "rgba(255,255,255,0.75)",
  },
  checkboxActive: {
    backgroundColor: TotsyColors.primary,
    borderColor: TotsyColors.primary,
  },
  checkboxTick: {
    color: TotsyColors.white,
    fontSize: 14,
    fontWeight: "900",
  },
  consentTextWrap: {
    flex: 1,
  },
  consentTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 6,
  },
  consentSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: TotsyColors.textLight,
    fontWeight: "600",
  },
  linkRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 18,
  },
  linkPill: {
    backgroundColor: "rgba(243,228,216,0.72)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  linkPillText: {
    color: TotsyColors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  primaryButton: {
    backgroundColor: TotsyColors.primary,
    paddingVertical: 17,
    borderRadius: 18,
    alignItems: "center",
  },
  primaryButtonDisabled: {
    opacity: 0.55,
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 16,
  },
  secondaryAction: {
    alignItems: "center",
    paddingTop: 16,
  },
  secondaryActionText: {
    color: TotsyColors.primary,
    fontWeight: "800",
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(43, 29, 23, 0.35)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#FFF9F4",
    borderRadius: 28,
    padding: 22,
    maxHeight: "76%",
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 14,
  },
  modalScroll: {
    maxHeight: 320,
  },
  modalText: {
    fontSize: 15,
    lineHeight: 24,
    color: TotsyColors.textLight,
    fontWeight: "600",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 18,
  },
  modalGhostButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "rgba(243,228,216,0.62)",
  },
  modalGhostText: {
    color: TotsyColors.text,
    fontWeight: "800",
  },
  modalPrimaryButton: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: TotsyColors.primary,
  },
  modalPrimaryText: {
    color: TotsyColors.white,
    fontWeight: "900",
  },
});
