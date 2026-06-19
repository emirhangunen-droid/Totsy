import { router } from "expo-router";
import {
  ArrowLeft,
  ChevronRight,
  Mail,
  Mars,
  Phone,
  User2,
  Venus,
} from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { TotsyColors } from "../constants/colors";
import {
  CustomerRecord,
  getCurrentCustomer,
  getProfileImage,
  normalizePhoneNumber,
} from "../lib/customer";
import {
  pickSingleImage,
  uploadProfileImage,
  type PickedImageAsset,
} from "../lib/media";
import { supabase } from "../lib/supabase";

const GENDER_OPTIONS = [
  { label: "Kadın", value: "female" },
  { label: "Erkek", value: "male" },
] as const;

type GenderValue = (typeof GENDER_OPTIONS)[number]["value"];

function toDisplayBirthDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("tr-TR");
}

function toIsoBirthDate(value: string) {
  const normalized = value.replaceAll("/", ".").trim();
  const parts = normalized.split(".");
  if (parts.length !== 3) return null;

  const [day, month, year] = parts.map((item) => Number(item));
  if (!day || !month || !year) return null;

  const date = new Date(year, month - 1, day);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function splitFullName(value: string) {
  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized) return { firstName: "", lastName: "" };

  const parts = normalized.split(" ");
  return {
    firstName: parts.shift() || "",
    lastName: parts.join(" "),
  };
}

function normalizeGender(value?: string | null): GenderValue {
  return value === "male" ? "male" : "female";
}

function GenderIcon({ gender }: { gender: GenderValue }) {
  if (gender === "female") {
    return <Venus size={16} color="#C45E8C" strokeWidth={2.3} />;
  }

  return <Mars size={16} color="#5F84B8" strokeWidth={2.3} />;
}

export default function PersonalInfoScreen() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<GenderValue>("female");
  const [selectedAsset, setSelectedAsset] = useState<PickedImageAsset | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const loadCustomer = async () => {
    setLoading(true);
    try {
      const current = await getCurrentCustomer();
      setCustomer(current);
      setFirstName(current?.first_name || "");
      setLastName(current?.last_name || "");
      setEmail(current?.email || "");
      setPhone(current?.phone || "");
      setBirthDate(toDisplayBirthDate(current?.birth_date || null));
      setGender(normalizeGender(current?.gender));
      setPreviewUri(getProfileImage(current));
      setSelectedAsset(null);
    } catch (error: any) {
      Alert.alert("Hata", error?.message || "Profil bilgileri alınamadı.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomer();
  }, []);

  const fullName = `${firstName} ${lastName}`.trim() || "Totsy Üyesi";
  const avatarText = useMemo(
    () => fullName.charAt(0).toLocaleUpperCase("tr-TR"),
    [fullName]
  );

  const handlePickImage = async () => {
    const asset = await pickSingleImage();
    if (!asset) return;

    setSelectedAsset(asset);
    setPreviewUri(asset.uri);
  };

  const handleSave = async () => {
    if (!customer?.id) {
      Alert.alert("Hata", "Müşteri kaydı bulunamadı.");
      return;
    }

    if (!firstName.trim()) {
      Alert.alert("Eksik bilgi", "Ad alanı zorunlu.");
      return;
    }

    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
      Alert.alert("Eksik bilgi", "Geçerli bir telefon numarası gir.");
      return;
    }

    const isoBirthDate = birthDate ? toIsoBirthDate(birthDate) : null;
    if (birthDate && !isoBirthDate) {
      Alert.alert("Eksik bilgi", "Doğum tarihini GG.AA.YYYY formatında gir.");
      return;
    }

    setSaving(true);

    try {
      const cleanFirstName = firstName.trim();
      const cleanLastName = lastName.trim();
      const payload = {
        first_name: cleanFirstName,
        last_name: cleanLastName || null,
        name: `${cleanFirstName} ${cleanLastName}`.trim() || cleanFirstName,
        phone: normalizedPhone,
        email: email.trim() || null,
        gender,
        birth_date: isoBirthDate,
      };

      const { error } = await supabase
        .from("customers")
        .update(payload)
        .eq("id", customer.id);

      if (error) throw error;

      let photoNotice = "";
      if (selectedAsset) {
        try {
          const profileImageUrl = await uploadProfileImage({
            folder: "customers",
            entityId: customer.id,
            asset: selectedAsset,
          });

          const { error: imageError } = await supabase
            .from("customers")
            .update({ profile_image_url: profileImageUrl })
            .eq("id", customer.id);

          if (imageError) throw imageError;
        } catch {
          photoNotice =
            "Profil fotoğrafı yüklenemedi ama diğer bilgiler kaydedildi.";
        }
      }

      await loadCustomer();
      Alert.alert(
        "Başarılı",
        photoNotice || "Profil bilgileri güncellendi."
      );
    } catch (error: any) {
      Alert.alert(
        "Hata",
        error?.message || "Profil bilgileri kaydedilemedi."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.3} />
          </Pressable>
          <Text style={styles.title}>Kişisel Bilgiler</Text>
          <View style={styles.placeholder} />
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={TotsyColors.primary} />
          </View>
        ) : (
          <View style={styles.panel}>
            <View style={styles.avatarShell}>
              {previewUri ? (
                <Image source={{ uri: previewUri }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarLetter}>{avatarText}</Text>
                </View>
              )}

              <Pressable
                style={styles.photoChangeButton}
                onPress={handlePickImage}
              >
                <Text style={styles.photoChangeText}>Profil fotoğrafını değiştir</Text>
              </Pressable>
            </View>

            <View style={styles.formBlock}>
              <Text style={styles.fieldLabel}>Ad Soyad</Text>
              <View style={styles.inputWrap}>
                <User2 size={16} color="#D6BE73" strokeWidth={2.2} />
                <TextInput
                  value={fullName}
                  onChangeText={(value) => {
                    const nextName = splitFullName(value);
                    setFirstName(nextName.firstName);
                    setLastName(nextName.lastName);
                  }}
                  style={styles.input}
                  placeholder="Ad soyad"
                  placeholderTextColor={TotsyColors.textLight}
                />
              </View>

              <Text style={styles.fieldLabel}>E-Posta</Text>
              <View style={styles.inputWrap}>
                <Mail size={16} color="#D9A6C6" strokeWidth={2.2} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  style={styles.input}
                  placeholder="eposta@example.com"
                  placeholderTextColor={TotsyColors.textLight}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <Text style={styles.fieldLabel}>Telefon</Text>
              <View style={styles.inputWrap}>
                <Phone size={16} color="#99D3B3" strokeWidth={2.2} />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  style={styles.input}
                  placeholder="+90 5** *** ** **"
                  placeholderTextColor={TotsyColors.textLight}
                  keyboardType="phone-pad"
                />
              </View>

              <Text style={styles.fieldLabel}>Doğum Tarihi</Text>
              <View style={styles.rowField}>
                <TextInput
                  value={birthDate}
                  onChangeText={setBirthDate}
                  style={[styles.input, styles.rowInput]}
                  placeholder="15.05.1995"
                  placeholderTextColor={TotsyColors.textLight}
                />
                <ChevronRight
                  size={18}
                  color={TotsyColors.textLight}
                  strokeWidth={2.3}
                />
              </View>

              <Text style={styles.fieldLabel}>Cinsiyet</Text>
              <View style={styles.genderList}>
                {GENDER_OPTIONS.map((option) => {
                  const active = gender === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      style={[styles.genderRow, active && styles.genderRowActive]}
                      onPress={() => setGender(option.value)}
                    >
                      <View style={styles.genderLeft}>
                        <GenderIcon gender={option.value} />
                        <Text
                          style={[
                            styles.genderText,
                            active && styles.genderTextActive,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </View>
                      <ChevronRight
                        size={18}
                        color={active ? TotsyColors.primary : TotsyColors.textLight}
                        strokeWidth={2.3}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={saving}
            >
              <Text style={styles.saveButtonText}>
                {saving ? "Kaydediliyor..." : "Kaydet"}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: TotsyColors.background },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 132 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.82)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  title: { fontSize: 22, fontWeight: "800", color: TotsyColors.text },
  placeholder: { width: 38, height: 38 },
  loadingCard: { minHeight: 320, alignItems: "center", justifyContent: "center" },
  panel: {
    backgroundColor: "rgba(255,255,255,0.72)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#F1E6DF",
    padding: 16,
    shadowColor: "#967EA8",
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  avatarShell: { alignItems: "center", marginBottom: 18 },
  avatarImage: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: "#F3E4D8",
  },
  avatarFallback: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: "#FFF8F2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  avatarLetter: { fontSize: 38, fontWeight: "900", color: TotsyColors.primary },
  photoChangeButton: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: "#F7F0E6",
  },
  photoChangeText: {
    color: TotsyColors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  formBlock: { gap: 10 },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: TotsyColors.text,
    marginTop: 2,
  },
  inputWrap: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    backgroundColor: "rgba(255,251,245,0.98)",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: { flex: 1, fontSize: 16, color: TotsyColors.text, minHeight: 46 },
  rowField: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    backgroundColor: "rgba(255,251,245,0.98)",
    paddingRight: 12,
  },
  rowInput: {
    flex: 1,
    borderWidth: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 14,
    minHeight: 48,
  },
  genderList: { gap: 8 },
  genderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    backgroundColor: "rgba(255,251,245,0.98)",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  genderRowActive: { borderColor: "#C9DDBD", backgroundColor: "#F5FBF1" },
  genderLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  genderText: { fontSize: 15, fontWeight: "700", color: TotsyColors.text },
  genderTextActive: { color: TotsyColors.primary },
  saveButton: {
    marginTop: 16,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: "#A7C7A8",
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { color: "#fff", fontSize: 17, fontWeight: "800" },
});