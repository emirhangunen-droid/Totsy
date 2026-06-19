import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import {
  ArrowLeft,
  Mars,
  Pencil,
  Plus,
  Trash2,
  User,
  Venus,
} from "lucide-react-native";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import PremiumConfirmSheet from "../components/ui/PremiumConfirmSheet";
import { useTabBarScrollHandler } from "../components/ui/TabBarVisibility";
import { TotsyColors } from "../constants/colors";
import {
  ChildRecord,
  formatChildName,
  getCurrentCustomer,
  getCustomerChildren,
  getProfileImage,
} from "../lib/customer";
import { supabase } from "../lib/supabase";

function ChildAvatar({ child }: { child: ChildRecord }) {
  const image = getProfileImage(child);
  if (image) {
    return <Image source={{ uri: image }} style={styles.childAvatar} />;
  }

  const normalizedGender = (child.gender || "").toLocaleLowerCase("tr-TR");
  if (
    normalizedGender.includes("kad") ||
    normalizedGender.includes("kız") ||
    normalizedGender === "female"
  ) {
    return (
      <View style={[styles.childAvatarFallback, styles.childFemale]}>
        <Venus size={20} color="#C45E8C" strokeWidth={2.2} />
      </View>
    );
  }

  if (normalizedGender.includes("erk") || normalizedGender === "male") {
    return (
      <View style={[styles.childAvatarFallback, styles.childMale]}>
        <Mars size={20} color="#5F84B8" strokeWidth={2.2} />
      </View>
    );
  }

  return (
    <View style={styles.childAvatarFallback}>
      <User size={20} color={TotsyColors.textMuted} strokeWidth={2.2} />
    </View>
  );
}

function formatBirthDate(value?: string | null) {
  if (!value) return "Doğum tarihi eklenmedi";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function ChildrenInfoScreen() {
  const handleTabBarScroll = useTabBarScrollHandler();
  const [childrenData, setChildrenData] = useState<ChildRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [pendingDeleteChild, setPendingDeleteChild] =
    useState<ChildRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadChildren = useCallback(async () => {
    setLoading(true);
    try {
      const customer = await getCurrentCustomer();
      if (!customer) {
        setChildrenData([]);
        return;
      }

      const rows = await getCustomerChildren(customer.id);
      setChildrenData(rows);
    } catch (error: any) {
      Alert.alert("Hata", error?.message || "Çocuk listesi alınamadı.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadChildren();
    }, [loadChildren])
  );

  const handleDeleteChild = (child: ChildRecord) => {
    setPendingDeleteChild(child);
  };

  const confirmDeleteChild = async () => {
    if (!pendingDeleteChild) return;

    setDeletingId(pendingDeleteChild.id);
    try {
      let error = (
        await supabase
          .from("children")
          .update({ status: "inactive" })
          .eq("id", pendingDeleteChild.id)
      ).error;

      if (error) {
        const deleteResult = await supabase
          .from("children")
          .delete()
          .eq("id", pendingDeleteChild.id);
        error = deleteResult.error;
      }

      if (error) throw error;

      setPendingDeleteChild(null);
      await loadChildren();
      Alert.alert("Başarılı", "Çocuk profili hesabından kaldırıldı.");
    } catch (error: any) {
      Alert.alert(
        "Hata",
        error?.message || "Çocuk profili kaldırılamadı."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        onScroll={handleTabBarScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.3} />
          </Pressable>
          <Text style={styles.title}>Çocuklarım</Text>
          <Pressable
            onPress={() => router.push("/child-editor" as never)}
            style={[styles.iconButton, styles.addButton]}
          >
            <Plus size={20} color={TotsyColors.primary} strokeWidth={2.4} />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={TotsyColors.primary} />
          </View>
        ) : null}

        {childrenData.map((child) => (
          <View key={child.id} style={styles.childCard}>
            <ChildAvatar child={child} />
            <View style={styles.childTextWrap}>
              <Text style={styles.childName}>
                {formatChildName(child) || "İsimsiz çocuk"}
              </Text>
              <Text style={styles.childMeta}>{formatBirthDate(child.birth_date)}</Text>
              <Text style={styles.childMeta}>
                {child.age_label || "Yaş bilgisi eklenmedi"}
              </Text>
              {child.member_code ? (
                <View style={styles.codePill}>
                  <Text style={styles.codePillText}>{child.member_code}</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.childActions}>
              <Pressable
                style={[styles.actionIcon, styles.editIcon]}
                onPress={() =>
                  router.push({
                    pathname: "/child-editor",
                    params: { childId: child.id },
                  } as never)
                }
              >
                <Pencil size={15} color="#8D72D6" strokeWidth={2.4} />
              </Pressable>
              <Pressable
                style={[styles.actionIcon, styles.deleteIcon]}
                onPress={() => handleDeleteChild(child)}
              >
                <Trash2 size={15} color={TotsyColors.danger} strokeWidth={2.4} />
              </Pressable>
            </View>
          </View>
        ))}

        {!loading && childrenData.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Henüz çocuk profili yok</Text>
            <Text style={styles.emptyText}>
              Sağ üstteki artı butonuyla ilk çocuk profilini ekleyebilirsin.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <PremiumConfirmSheet
        visible={!!pendingDeleteChild}
        title="Çocuk profilini kaldır"
        message={`${formatChildName(pendingDeleteChild) || "Bu çocuk"} profilini hesabından kaldırmak üzeresin. Onayladıktan sonra listede görünmez.`}
        confirmText={deletingId ? "Kaldırılıyor..." : "Profili Kaldır"}
        cancelText="Vazgeç"
        tone="danger"
        loading={!!deletingId}
        onCancel={() => setPendingDeleteChild(null)}
        onConfirm={confirmDeleteChild}
      />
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
    marginBottom: 16,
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
  addButton: { backgroundColor: "#FFF4E7" },
  title: { fontSize: 24, fontWeight: "800", color: TotsyColors.text },
  loadingCard: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  childCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "rgba(255,255,255,0.82)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EFE3DC",
    padding: 14,
    marginBottom: 12,
    shadowColor: "#967EA8",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  childAvatar: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: "#F3E4D8",
  },
  childAvatarFallback: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: "#FFF8F2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  childFemale: { backgroundColor: "#FFF0F5" },
  childMale: { backgroundColor: "#EEF6FF" },
  childTextWrap: { flex: 1 },
  childName: {
    fontSize: 20,
    fontWeight: "800",
    color: TotsyColors.text,
    marginBottom: 4,
  },
  childMeta: { fontSize: 14, color: TotsyColors.textMuted, marginBottom: 2 },
  codePill: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#F7F0E6",
    borderWidth: 1,
    borderColor: TotsyColors.border,
  },
  codePillText: {
    fontSize: 11,
    fontWeight: "800",
    color: TotsyColors.primary,
    letterSpacing: 0.4,
  },
  childActions: { gap: 8 },
  actionIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  editIcon: { backgroundColor: "#F1EAFE" },
  deleteIcon: { backgroundColor: "#FDECEC" },
  emptyCard: {
    backgroundColor: "rgba(255,255,255,0.8)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: TotsyColors.border,
    padding: 18,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: TotsyColors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    color: TotsyColors.textMuted,
  },
});