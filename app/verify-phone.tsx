import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Check } from "lucide-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  getAppSafetySettings,
  getOrCreateCustomerByPhone,
  hasCompletedCustomerProfile,
  normalizePhoneNumber,
  updateCustomerConsent,
} from "../lib/customer";
import { supabase } from "../lib/supabase";
import { TotsyColors } from "../constants/colors";

const pattern = require("../assets/images/brand/pattern-dots.png");

function formatMaskedPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 12) return phone;
  return `+${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
}

function formatCountdown(seconds: number) {
  return String(Math.max(seconds, 0)).padStart(2, "0");
}

export default function VerifyPhoneScreen() {
  const params = useLocalSearchParams<{ phone?: string; consentVersion?: string }>();
  const phone = normalizePhoneNumber(params.phone || "") || "";
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(55);
  const [isSuccess, setIsSuccess] = useState(false);
  const inputRef = useRef<TextInput | null>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.92)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  const maskedPhone = useMemo(() => formatMaskedPhone(phone), [phone]);
  const digits = useMemo(() => code.padEnd(6, " ").split("").slice(0, 6), [code]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) return 0;
        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const runErrorAnimation = () => {
    Animated.sequence([
      Animated.timing(shake, { toValue: 10, duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 8, duration: 40, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -8, duration: 40, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  };

  const runSuccessAnimation = () => {
    setIsSuccess(true);
    Animated.parallel([
      Animated.spring(successScale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 7,
        tension: 90,
      }),
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleVerify = async () => {
    if (!phone) {
      Alert.alert("Hata", "Telefon numarası bulunamadı.");
      return;
    }

    if (code.trim().length < 6) {
      runErrorAnimation();
      Alert.alert("Kod eksik", "Lütfen 6 haneli doğrulama kodunu gir.");
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone,
        token: code.trim(),
        type: "sms",
      });
      if (verifyError) throw verifyError;

      const customer = await getOrCreateCustomerByPhone(phone);
      const safety = await getAppSafetySettings().catch(() => null);
      await updateCustomerConsent(customer.id, params.consentVersion || safety?.consent_version || "v1");

      runSuccessAnimation();

      setTimeout(() => {
        if (hasCompletedCustomerProfile(customer)) {
          router.replace("/(tabs)");
          return;
        }

        router.replace({
          pathname: "/personal-info",
          params: { onboarding: "1" },
        });
      }, 520);
    } catch (error: any) {
      runErrorAnimation();
      Alert.alert("Hata", error?.message || "Doğrulama başarısız oldu.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!phone || resending || secondsLeft > 0) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone });
      if (error) throw error;
      setSecondsLeft(55);
      setCode("");
      Alert.alert("Kod gönderildi", "Yeni doğrulama kodu telefonuna gönderildi.");
    } catch (error: any) {
      Alert.alert("Hata", error?.message || "Kod tekrar gönderilemedi.");
    } finally {
      setResending(false);
    }
  };

  const handleCodeChange = (value: string) => {
    setCode(value.replace(/\D/g, "").slice(0, 6));
  };

  return (
    <ImageBackground source={pattern} style={styles.container} imageStyle={styles.pattern}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.headerBar}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.headerTitle}>Güvenlik Onayı</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.sheetWrap}>
          <View style={styles.sheet}>
            <Text style={styles.title}>Onay Kodu</Text>
            <Text style={styles.subtitle}>{maskedPhone} numaralı telefonunuza gönderilen 6 haneli kodu girin.</Text>

            <Animated.View style={[styles.codeRow, { transform: [{ translateX: shake }] }]}>
              <Pressable style={styles.codeRowPressable} onPress={() => inputRef.current?.focus()}>
                {digits.map((digit, index) => {
                  const active = index === Math.min(code.length, 5);
                  const filled = Boolean(digit.trim());
                  return (
                    <View key={`${index}-${digit}`} style={[styles.codeBox, active && styles.codeBoxActive, filled && styles.codeBoxFilled]}>
                      <Text style={styles.codeDigit}>{digit.trim() ? digit : "-"}</Text>
                    </View>
                  );
                })}
              </Pressable>
            </Animated.View>

            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={handleCodeChange}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.hiddenInput}
              autoFocus
            />

            <Text style={styles.countdownText}>Kodu girmen için kalan süre: {formatCountdown(secondsLeft)}</Text>

            <Pressable style={[styles.primaryButton, code.length < 6 && styles.primaryButtonDisabled]} onPress={handleVerify} disabled={loading || code.length < 6 || isSuccess}>
              {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{isSuccess ? "Doğrulandı" : "Onayla"}</Text>}
            </Pressable>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Kod gelmedi mi?</Text>
          <Pressable onPress={handleResend} disabled={resending || secondsLeft > 0}>
            {resending ? (
              <ActivityIndicator color={TotsyColors.primary} size="small" />
            ) : (
              <Text style={[styles.resendText, secondsLeft > 0 && styles.resendDisabled]}>Yeniden gönder</Text>
            )}
          </Pressable>
        </View>

        <Animated.View pointerEvents="none" style={[styles.successOverlay, { opacity: successOpacity }]}> 
          <Animated.View style={[styles.successCard, { transform: [{ scale: successScale }] }]}>
            <View style={styles.successIconWrap}>
              <Check size={28} color="#FFFFFF" strokeWidth={3} />
            </View>
            <Text style={styles.successTitle}>Kod doğrulandı</Text>
            <Text style={styles.successSubtitle}>Hesabın hazırlanıyor, seni içeri alıyoruz.</Text>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: TotsyColors.primary,
  },
  pattern: {
    opacity: 0.08,
  },
  headerBar: {
    paddingTop: 62,
    paddingHorizontal: 18,
    paddingBottom: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  sheetWrap: {
    flex: 1,
    justifyContent: "flex-start",
  },
  sheet: {
    flex: 1,
    backgroundColor: "rgba(255,253,250,0.98)",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 24,
    paddingTop: 34,
    alignItems: "center",
  },
  title: {
    fontSize: 34,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 10,
  },
  subtitle: {
    textAlign: "center",
    color: TotsyColors.textMuted,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
    maxWidth: 280,
    marginBottom: 28,
  },
  codeRow: {
    width: "100%",
    marginBottom: 18,
  },
  codeRowPressable: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  codeBox: {
    width: 46,
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E9DFD5",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  codeBoxActive: {
    borderColor: TotsyColors.primary,
    shadowColor: TotsyColors.primary,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  codeBoxFilled: {
    backgroundColor: "#FFF7EF",
  },
  codeDigit: {
    fontSize: 24,
    fontWeight: "900",
    color: TotsyColors.text,
  },
  hiddenInput: {
    position: "absolute",
    opacity: 0,
    width: 1,
    height: 1,
  },
  countdownText: {
    fontSize: 14,
    color: TotsyColors.textMuted,
    fontWeight: "700",
    marginBottom: 28,
  },
  primaryButton: {
    width: "100%",
    backgroundColor: TotsyColors.primary,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonDisabled: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,253,250,0.98)",
  },
  footerText: {
    color: TotsyColors.textMuted,
    fontSize: 14,
    fontWeight: "700",
  },
  resendText: {
    color: TotsyColors.primary,
    fontSize: 14,
    fontWeight: "900",
  },
  resendDisabled: {
    color: "#C9B8AC",
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(95, 36, 57, 0.18)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  successCard: {
    width: "100%",
    maxWidth: 280,
    backgroundColor: "rgba(255,252,248,0.98)",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: "center",
  },
  successIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: TotsyColors.primary,
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: TotsyColors.text,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: TotsyColors.textMuted,
    fontWeight: "600",
  },
});
