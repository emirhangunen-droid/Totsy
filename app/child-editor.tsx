import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  Mars,
  Venus,
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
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
  ChildRecord,
  createUniqueChildMemberCode,
  formatChildName,
  getCurrentCustomer,
  getCustomerChildren,
  getProfileImage,
} from "../lib/customer";
import {
  pickSingleImage,
  uploadProfileImage,
  type PickedImageAsset,
} from "../lib/media";
import { supabase } from "../lib/supabase";

const GENDER_OPTIONS = [
  { label: "Kız", value: "female" },
  { label: "Erkek", value: "male" },
] as const;

type GenderValue = (typeof GENDER_OPTIONS)[number]["value"];

function toIsoDate(value: string) {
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

function toDisplayDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("tr-TR");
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

function buildAgeLabel(birthDateIso: string) {
  const birthDate = new Date(birthDateIso);
  if (Number.isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const hasBirthdayPassed =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() >= birthDate.getDate());

  if (!hasBirthdayPassed) {
    age -= 1;
  }

  return `${Math.max(age, 0)} yaş`;
}

function GenderIcon({ gender }: { gender: GenderValue }) {
  if (gender === "female") {
    return <Venus size={16} color="#C45E8C" strokeWidth={2.4} />;
  }

  return <Mars size={16} color="#5F84B8" strokeWidth={2.4} />;
}

export default function ChildEditorScreen() {
  const params = useLocalSearchParams<{ childId?: string }>();
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [editingChild, setEditingChild] = useState<ChildRecord | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<GenderValue>("female");
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<PickedImageAsset | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const customer = await getCurrentCustomer();
      if (!customer) {
        router.replace("/auth");
        return;
      }

      setCustomerId(customer.id);
      if (!params.childId) return;

      const children = await getCustomerChildren(customer.id);
      const child = children.find((item) => item.id === params.childId) || null;
      if (!child) return;

      setEditingChild(child);
      setFirstName(child.first_name || "");
      setLastName(child.last_name || "");
      setBirthDate(toDisplayDate(child.birth_date));
      setGender(normalizeGender(child.gender));
      setPreviewUri(getProfileImage(child));
      setSelectedAsset(null);
    };

    load();
  }, [params.childId]);

  const title = editingChild ? "Çocuğu Düzenle" : "Yeni Çocuk";
  const fullName =
    `${firstName} ${lastName}`.trim() || formatChildName(editingChild) || "Çocuk";

  const handlePickImage = async () => {
    const asset = await pickSingleImage();
    if (!asset) return;

    setSelectedAsset(asset);
    setPreviewUri(asset.uri);
  };

  const handleSave = async () => {
    if (!customerId) {
      Alert.alert("Hata", "Önce hesabına giriş yapmalısın.");
      return;
    }

    if (!firstName.trim()) {
      Alert.alert("Eksik bilgi", "Çocuğun adı zorunlu.");
      return;
    }

    const birthDateIso = toIsoDate(birthDate);
    if (!birthDateIso) {
      Alert.alert("Eksik bilgi", "Doğum tarihini GG.AA.YYYY formatında gir.");
      return;
    }

    setSaving(true);

    try {
      const cleanFirstName = firstName.trim();
      const cleanLastName = lastName.trim();
      const payload = {
        customer_id: customerId,
        first_name: cleanFirstName,
        last_name: cleanLastName || null,
        birth_date: birthDateIso,
        age_label: buildAgeLabel(birthDateIso),
        gender,
        status: "active",
        created_by_type: "customer_app",
      };

      let childId = editingChild?.id || null;
      if (editingChild?.id) {
        const { error } = await supabase
          .from("children")
          .update(payload)
          .eq("id", editingChild.id);

        if (error) throw error;
      } else {
        const memberCode = await createUniqueChildMemberCode();
        const { data, error } = await supabase
          .from("children")
          .insert({ ...payload, member_code: memberCode })
          .select("id")
          .single();

        if (error) throw error;
        childId = data.id;
      }

      let photoNotice = "";
      if (selectedAsset && childId) {
        try {
          const profileImageUrl = await uploadProfileImage({
            folder: "children",
            entityId: childId,
            asset: selectedAsset,
          });

          const { error: imageError } = await supabase
            .from("children")
            .update({ profile_image_url: profileImageUrl })
            .eq("id", childId);

          if (imageError) throw imageError;
        } catch {
          photoNotice =
            "Fotoğraf yüklenemedi ama çocuk bilgileri kaydedildi.";
        }
      }

      Alert.alert(
        "Başarılı",
        photoNotice ||
          (editingChild
            ? "Çocuk bilgileri güncellendi."
            : "Çocuk profili oluşturuldu."),
        [{ text: "Tamam", onPress: () => router.back() }]
      );
    } catch (error: any) {
      Alert.alert(
        "Hata",
        error?.message || "Çocuk profili kaydedilemedi."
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
          <Text style={styles.title}>{title}</Text>
          <Pressable
            onPress={handleSave}
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            disabled={saving}
          >
            <Text style={styles.saveText}>
              {saving ? "Kaydediliyor" : "Kaydet"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.panel}>
          <View style={styles.avatarShell}>
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarLetter}>
                  {fullName.charAt(0).toLocaleUpperCase("tr-TR")}
                </Text>
              </View>
            )}

            <Pressable style={styles.photoChangeButton} onPress={handlePickImage}>
              <Camera size={15} color={TotsyColors.textMuted} strokeWidth={2.2} />
              <Text style={styles.photoChangeText}>Fotoğrafı değiştir</Text>
            </Pressable>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>Ad Soyad</Text>
            <TextInput
              value={fullName}
              onChangeText={(value) => {
                const nextName = splitFullName(value);
                setFirstName(nextName.firstName);
                setLastName(nextName.lastName);
              }}
              style={styles.input}
              placeholder="Çocuğun adı soyadı"
              placeholderTextColor={TotsyColors.textLight}
            />

            <Text style={styles.fieldLabel}>Doğum Tarihi</Text>
            <View style={styles.rowField}>
              <TextInput
                value={birthDate}
                onChangeText={setBirthDate}
                style={[styles.input, styles.rowInput]}
                placeholder="10.04.2018"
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
        </View>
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
  saveButton: {
    minWidth: 92,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 18,
    backgroundColor: "#A7C7A8",
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveText: { color: "#fff", fontSize: 14, fontWeight: "800" },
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
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "#F3E4D8",
  },
  avatarFallback: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "#FFF8F2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  avatarLetter: { fontSize: 36, fontWeight: "900", color: TotsyColors.primary },
  photoChangeButton: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#F7F0E6",
  },
  photoChangeText: {
    color: TotsyColors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  formCard: {
    backgroundColor: "rgba(255,255,255,0.65)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    padding: 14,
    gap: 10,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: TotsyColors.text,
    marginTop: 2,
  },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    backgroundColor: "rgba(255,251,245,0.98)",
    paddingHorizontal: 14,
    fontSize: 16,
    color: TotsyColors.text,
  },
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
});