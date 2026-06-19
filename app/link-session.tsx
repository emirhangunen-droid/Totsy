import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { ArrowLeft, QrCode, ScanLine, X } from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import TotsyCard from "../components/TotsyCard";
import TotsyScreen from "../components/TotsyScreen";
import AppChromeHeader from "../components/ui/AppChromeHeader";
import IconBadge from "../components/ui/IconBadge";
import SoftEntrance from "../components/ui/SoftEntrance";
import { TotsyColors } from "../constants/colors";
import {
  ChildRecord,
  CustomerRecord,
  formatChildName,
  formatCustomerName,
  getCurrentCustomer,
  getCustomerChildren,
} from "../lib/customer";
import { supabase } from "../lib/supabase";

function parseSessionPayload(input: string) {
  const value = input.trim();
  if (!value) return null;

  try {
    const parsed = JSON.parse(value);
    if (parsed?.sessionId) return String(parsed.sessionId);
    if (parsed?.session_id) return String(parsed.session_id);
    if (parsed?.childCode) return String(parsed.childCode);
    if (parsed?.child_code) return String(parsed.child_code);
  } catch {}

  const normalized = value.replace(/^totsy:/i, "").replace(/^session:/i, "").replace(/^qr:/i, "");
  return normalized.trim() || null;
}

export default function LinkSession() {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [children, setChildren] = useState<ChildRecord[]>([]);
  const [childCode, setChildCode] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [matching, setMatching] = useState(false);

  const loadProfile = async () => {
    const currentCustomer = await getCurrentCustomer();
    if (!currentCustomer) {
      router.replace("/auth");
      return;
    }

    setCustomer(currentCustomer);
    const childRows = await getCustomerChildren(currentCustomer.id);
    setChildren(childRows);
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const childCodeHint = useMemo(() => {
    const firstChild = children[0];
    if (!firstChild?.member_code) return "Çocuk kodunu gir";
    return `Örnek: ${firstChild.member_code}`;
  }, [children]);

  const goToActiveSession = (childId?: string | null) => {
    router.push({
      pathname: "/active-session",
      params: childId ? { childId } : undefined,
    } as never);
  };

  const findChildByCode = (code: string) => {
    const normalizedCode = code.trim().toLocaleUpperCase("tr-TR");
    if (!normalizedCode) return null;
    return (
      children.find((item) => (item.member_code || "").toLocaleUpperCase("tr-TR") === normalizedCode) ?? null
    );
  };

  const findActiveSessionForChild = async (customerId: string, childId: string) => {
    const { data, error } = await supabase
      .from("sessions")
      .select("id, child_id, child_name, status, customer_id")
      .eq("child_id", childId)
      .in("status", ["active", "paused"])
      .order("start_time", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    if (!data.customer_id) {
      const { error: updateError } = await supabase
        .from("sessions")
        .update({ customer_id: customerId })
        .eq("id", data.id);
      if (updateError) throw updateError;
    }

    return data;
  };

  const handleUnmatched = (message?: string) => {
    Alert.alert(
      "Eşleşme bulunamadı",
      message || "Aktif seans bulunamadı. Çocuk kodunu girebilir veya QR'ı tekrar okutabilirsin."
    );
  };

  const matchByChildCode = async (overrideCode?: string) => {
    const normalizedCode = (overrideCode || childCode).trim().toLocaleUpperCase("tr-TR");
    if (!normalizedCode) {
      Alert.alert("Eksik bilgi", "Lütfen çocuk kodunu gir veya QR okut.");
      return;
    }

    const currentCustomer = await getCurrentCustomer();
    if (!currentCustomer) {
      Alert.alert("Giriş gerekli", "Devam etmek için önce hesabınla giriş yapmalısın.");
      router.replace("/auth");
      return;
    }

    setMatching(true);

    try {
      const child = findChildByCode(normalizedCode);
      if (!child) {
        handleUnmatched("Bu çocuk kodu hesabındaki çocuklarla eşleşmedi. QR okutabilir veya kodu tekrar kontrol edebilirsin.");
        return;
      }

      const sessionRow = await findActiveSessionForChild(currentCustomer.id, child.id);
      if (!sessionRow) {
        handleUnmatched(`${formatChildName(child) || "Seçili çocuk"} için aktif seans bulunamadı. Çocuk kodunu tekrar kontrol edebilir veya QR okutabilirsin.`);
        return;
      }

      setChildCode(child.member_code || normalizedCode);
      goToActiveSession(child.id);
    } catch (error: any) {
      Alert.alert("Hata", error?.message || "Çocuk kodu ile eşleştirme yapılamadı.");
    } finally {
      setMatching(false);
    }
  };

  const matchByQr = async (rawValue?: string) => {
    const parsedValue = parseSessionPayload(rawValue || "");
    if (!parsedValue) {
      handleUnmatched("QR okunamadı. Tekrar okutabilir veya çocuk kodunu girebilirsin.");
      return;
    }

    const currentCustomer = await getCurrentCustomer();
    if (!currentCustomer) {
      Alert.alert("Giriş gerekli", "Devam etmek için önce hesabınla giriş yapmalısın.");
      router.replace("/auth");
      return;
    }

    setMatching(true);

    try {
      const child = findChildByCode(parsedValue);
      if (child) {
        const sessionForChild = await findActiveSessionForChild(currentCustomer.id, child.id);
        if (!sessionForChild) {
          handleUnmatched(`${formatChildName(child) || "Seçili çocuk"} için aktif seans bulunamadı. Çocuk kodunu girebilir veya QR'ı tekrar okutabilirsin.`);
          return;
        }

        setScannerOpen(false);
        setChildCode(child.member_code || parsedValue);
        goToActiveSession(child.id);
        return;
      }

      const { data: sessionRow, error: sessionError } = await supabase
        .from("sessions")
        .select("id, child_id, child_name, status, customer_id")
        .eq("id", parsedValue)
        .in("status", ["active", "paused"])
        .maybeSingle();

      if (sessionError) throw sessionError;
      if (!sessionRow) {
        handleUnmatched();
        return;
      }

      const updatePayload: Record<string, any> = {};
      if (!sessionRow.customer_id) updatePayload.customer_id = currentCustomer.id;
      if (Object.keys(updatePayload).length > 0) {
        const { error: updateError } = await supabase.from("sessions").update(updatePayload).eq("id", sessionRow.id);
        if (updateError) throw updateError;
      }

      setScannerOpen(false);
      goToActiveSession(sessionRow.child_id || null);
    } catch (error: any) {
      Alert.alert("Hata", error?.message || "QR eşleştirme yapılamadı.");
    } finally {
      setMatching(false);
    }
  };

  const openScanner = async () => {
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        Alert.alert("İzin gerekli", "QR okutmak için kamera izni vermelisin.");
        return;
      }
    }

    setScannerOpen(true);
  };

  return (
    <TotsyScreen>
      <AppChromeHeader title="QR ve Kod" subtitle="Çocuk kodunu gir veya QR okut, eşleşirse sadece aktif seansı gör" />

      <SoftEntrance delay={40}>
        <View style={styles.navRow}>
          <Pressable onPress={() => router.back()} style={styles.backChip}>
            <ArrowLeft size={18} color={TotsyColors.primary} strokeWidth={2.4} />
            <Text style={styles.backChipText}>Geri Dön</Text>
          </Pressable>
        </View>
      </SoftEntrance>

      <SoftEntrance delay={80}>
        <TotsyCard style={styles.heroCard}>
          <View style={styles.heroHead}>
            <IconBadge size={56} tone="warm">
              <QrCode size={24} color={TotsyColors.primary} strokeWidth={2.2} />
            </IconBadge>
            <View style={styles.heroTextWrap}>
              <Text style={styles.heroTitle}>{formatCustomerName(customer)}</Text>
              <Text style={styles.heroSubtitle}>
                QR veya çocuk kodu eşleşirse doğrudan aktif seans ekranına yönlendirilirsin. Eşleşme yoksa çocuk kodunu girip tekrar deneyebilirsin.
              </Text>
            </View>
          </View>
        </TotsyCard>
      </SoftEntrance>

      <SoftEntrance delay={120}>
        <TotsyCard style={styles.codeCard}>
          <Text style={styles.sectionTitle}>Çocuk kodu ile devam et</Text>
          <Text style={styles.sectionSubtitle}>Sadece hesabındaki çocukların kodu geçerlidir.</Text>

          <View style={styles.inputShell}>
            <Text style={styles.inputLabel}>Çocuk Kodu</Text>
            <TextInput
              style={styles.input}
              value={childCode}
              onChangeText={setChildCode}
              placeholder={childCodeHint}
              placeholderTextColor={TotsyColors.textLight}
              autoCapitalize="characters"
            />
          </View>

          <Pressable style={[styles.primaryButton, matching && styles.buttonDisabled]} onPress={() => matchByChildCode()} disabled={matching}>
            <Text style={styles.primaryButtonText}>{matching ? "Eşleştiriliyor..." : "Aktif Seansı Aç"}</Text>
          </Pressable>
        </TotsyCard>
      </SoftEntrance>

      <SoftEntrance delay={160}>
        <TotsyCard style={styles.scanCard}>
          <Text style={styles.sectionTitle}>QR okut</Text>
          <Text style={styles.sectionSubtitle}>
            {"Kasadaki QR veya çocuk QR'ına okutulursa aktif seans doğrudan açılır."}
          </Text>

          <View style={styles.scanPlaceholder}>
            <IconBadge size={64} tone="sage">
              <ScanLine size={26} color={TotsyColors.primary} strokeWidth={2.2} />
            </IconBadge>
            <Text style={styles.scanTitle}>Tam ekran kamera</Text>
            <Text style={styles.scanText}>Eşleşme olmazsa çocuk kodunu girerek tekrar deneyebilirsin.</Text>
          </View>

          <Pressable style={[styles.secondaryButton, matching && styles.buttonDisabled]} onPress={openScanner} disabled={matching}>
            <Text style={styles.secondaryButtonText}>QR Okut</Text>
          </Pressable>
        </TotsyCard>
      </SoftEntrance>

      <Modal visible={scannerOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setScannerOpen(false)}>
        <View style={styles.fullscreenScanner}>
          <CameraView
            style={styles.fullscreenCamera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={matching ? undefined : (result: any) => matchByQr(result?.data)}
          />
          <View style={styles.fullscreenOverlay}>
            <View style={styles.scannerTopBar}>
              <Text style={styles.scannerTitle}>QR Kodunu Tara</Text>
              <Pressable style={styles.closeScannerButton} onPress={() => setScannerOpen(false)}>
                <X size={22} color={TotsyColors.white} strokeWidth={2.4} />
              </Pressable>
            </View>
            <View style={styles.scanFrame} />
            <Text style={styles.scanTextBig}>QR kodunu çerçevenin içine hizala</Text>
            <Text style={styles.scanHint}>
              {
                "Eşleşme olursa sadece aktif seans ekranı açılır. Olmazsa çocuk kodunu girebilir veya QR'ı tekrar okutabilirsin."
              }
            </Text>
          </View>
        </View>
      </Modal>
    </TotsyScreen>
  );
}

const styles = StyleSheet.create({
  navRow: { marginBottom: 14 },
  backChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,252,248,0.95)",
    borderColor: TotsyColors.border,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  backChipText: { fontSize: 13, fontWeight: "800", color: TotsyColors.primary },
  heroCard: { marginBottom: 16 },
  heroHead: { flexDirection: "row", gap: 14, alignItems: "center" },
  heroTextWrap: { flex: 1 },
  heroTitle: { fontSize: 20, fontWeight: "900", color: TotsyColors.text, marginBottom: 6 },
  heroSubtitle: { fontSize: 14, lineHeight: 22, color: TotsyColors.textLight },
  codeCard: { marginBottom: 16 },
  scanCard: { marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "900", color: TotsyColors.text, marginBottom: 6 },
  sectionSubtitle: { fontSize: 14, lineHeight: 22, color: TotsyColors.textLight, marginBottom: 14 },
  inputShell: { marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: "800", color: TotsyColors.text, marginBottom: 8 },
  input: {
    minHeight: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    backgroundColor: "rgba(255,251,245,0.98)",
    paddingHorizontal: 14,
    fontSize: 16,
    color: TotsyColors.text,
  },
  primaryButton: {
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: TotsyColors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: { color: TotsyColors.white, fontSize: 16, fontWeight: "900" },
  secondaryButton: {
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: "#F7F0E6",
    borderWidth: 1,
    borderColor: TotsyColors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: { color: TotsyColors.primary, fontSize: 16, fontWeight: "900" },
  buttonDisabled: { opacity: 0.6 },
  scanPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    borderRadius: 22,
    backgroundColor: "rgba(247,240,231,0.7)",
    borderWidth: 1,
    borderColor: TotsyColors.border,
    marginBottom: 16,
  },
  scanTitle: { marginTop: 14, fontSize: 16, fontWeight: "900", color: TotsyColors.text },
  scanText: { marginTop: 8, fontSize: 13, lineHeight: 21, color: TotsyColors.textLight, textAlign: "center", maxWidth: 260 },
  fullscreenScanner: { flex: 1, backgroundColor: "#120D0B" },
  fullscreenCamera: { flex: 1 },
  fullscreenOverlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
  scannerTopBar: { position: "absolute", top: 58, left: 24, right: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  scannerTitle: { color: TotsyColors.white, fontSize: 24, fontWeight: "900" },
  closeScannerButton: { width: 48, height: 48, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.26)" },
  scanFrame: { width: 260, height: 260, borderRadius: 34, borderWidth: 3, borderColor: "rgba(255,255,255,0.96)", backgroundColor: "rgba(255,255,255,0.04)" },
  scanTextBig: { marginTop: 18, color: TotsyColors.white, fontSize: 18, fontWeight: "900" },
  scanHint: { marginTop: 10, color: "rgba(255,255,255,0.82)", fontSize: 14, lineHeight: 22, textAlign: "center", maxWidth: 280 },
});
