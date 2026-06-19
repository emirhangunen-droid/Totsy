import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { ChevronRight, LogOut, User, UserCircle2, Bell, CalendarClock, CircleHelp, Users, Venus, Mars, Search } from "lucide-react-native";
import React, { useCallback, useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTabBarScrollHandler } from "../../components/ui/TabBarVisibility";
import { TotsyColors } from "../../constants/colors";
import { clearStoredCustomerPhone, formatCustomerName, getCurrentCustomer, getProfileImage, requestCustomerDeletion } from "../../lib/customer";
import { supabase } from "../../lib/supabase";

const menuItems = [
  { key: "personal", title: "Kişisel Bilgiler", icon: UserCircle2, route: "/personal-info", tone: "#EACF74" },
  { key: "children", title: "Çocuklarım", icon: Users, route: "/children-info", tone: "#F2B7B7" },
  { key: "notifications", title: "Bildirim Tercihleri", icon: Bell, route: "/notification-settings", tone: "#B89AF6" },
  { key: "history", title: "Etkinlik Geçmişi", icon: CalendarClock, route: "/(tabs)/program", tone: "#B8AFE8" },
  { key: "support", title: "Destek", icon: CircleHelp, route: "/support", tone: "#A8DDB6" }
];

function AvatarFallback({ gender }: { gender?: string | null }) {
  const normalizedGender = (gender || "").toLocaleLowerCase("tr-TR");
  if (normalizedGender.includes("kad")) return <View style={[styles.avatarFallback, styles.avatarFemale]}><Venus size={24} color="#C45E8C" strokeWidth={2.3} /></View>;
  if (normalizedGender.includes("erk")) return <View style={[styles.avatarFallback, styles.avatarMale]}><Mars size={24} color="#5F84B8" strokeWidth={2.3} /></View>;
  return <View style={styles.avatarFallback}><User size={24} color={TotsyColors.textMuted} strokeWidth={2.3} /></View>;
}

export default function ProfileScreen() {
  const handleTabBarScroll = useTabBarScrollHandler();
  const [profileName, setProfileName] = useState("Totsy Üyesi");
  const [phone, setPhone] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [profileGender, setProfileGender] = useState<string | null>(null);
  const [memberCode, setMemberCode] = useState("");
  const [customerId, setCustomerId] = useState<string | null>(null);

  const loadProfile = async () => {
    const customer = await getCurrentCustomer();
    if (!customer) {
      setProfileName("Totsy Üyesi");
      setPhone("");
      setProfileImage(null);
      setMemberCode("");
      setCustomerId(null);
      return;
    }
    setCustomerId(customer.id);
    setProfileName(formatCustomerName(customer));
    setMemberCode(customer.member_code || "");
    setPhone(customer.phone || "");
    setProfileImage(getProfileImage(customer));
    setProfileGender(customer.gender || null);
  };

  useFocusEffect(useCallback(() => { loadProfile(); }, []));

  const handleLogout = async () => {
    await supabase.auth.signOut();
    await AsyncStorage.removeItem("customerPhone");
    router.replace("/auth");
  };

  const handleDeletionRequest = () => {
    Alert.alert("Hesabı sil", "Hesap silme talebi oluşturduğunda kayıtların incelenmek üzere işaretlenir ve güvenli çıkış yapılır. Devam etmek istiyor musun?", [
      { text: "Vazgeç", style: "cancel" },
      {
        text: "Talep Oluştur",
        style: "destructive",
        onPress: async () => {
          try {
            if (!customerId) {
              Alert.alert("Hesap bulunamadı", "Silme talebi için önce hesabına giriş yapmalısın.");
              return;
            }
            await requestCustomerDeletion(customerId);
            await supabase.auth.signOut();
            await clearStoredCustomerPhone();
            Alert.alert("Talep alındı", "Hesap silme talebin alındı. Güvenli şekilde çıkış yapıldı.", [{ text: "Tamam", onPress: () => router.replace("/auth") }]);
          } catch (error: any) {
            Alert.alert("Talep oluşturulamadı", error?.message || "Lütfen daha sonra tekrar dene.");
          }
        }
      }
    ]);
  };

  const maskedPhone = phone ? `${phone.slice(0, 4)} ${phone.slice(4, 5)}** *** ** **` : "+90 5** *** ** **";

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} onScroll={handleTabBarScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Text style={styles.brand}>Totsy</Text>
          <Pressable style={styles.searchButton}><Search size={18} color={TotsyColors.textMuted} strokeWidth={2.2} /></Pressable>
        </View>

        <Text style={styles.screenTitle}>Profil</Text>

        <View style={styles.profileCard}>
          <View style={styles.profileAvatarWrap}>
            {profileImage ? <Image source={{ uri: profileImage }} style={styles.profileAvatar} /> : <AvatarFallback gender={profileGender} />}
          </View>
          <Text style={styles.profileName}>{profileName}</Text>
          <Text style={styles.profilePhone}>{maskedPhone}</Text>
          {memberCode ? <View style={styles.memberCodePill}><Text style={styles.memberCodeText}>Totsy Kodu: {memberCode}</Text></View> : null}
        </View>

        <View style={styles.menuList}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Pressable key={item.key} style={styles.menuItem} onPress={() => router.push(item.route as never)}>
                <View style={[styles.menuIconWrap, { backgroundColor: `${item.tone}33` }]}><Icon size={18} color={item.tone} strokeWidth={2.2} /></View>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <ChevronRight size={18} color={TotsyColors.textLight} strokeWidth={2.4} />
              </Pressable>
            );
          })}
          <Pressable style={styles.menuItem} onPress={handleLogout}>
            <View style={[styles.menuIconWrap, { backgroundColor: "#FBE1E1" }]}><LogOut size={18} color={TotsyColors.danger} strokeWidth={2.2} /></View>
            <Text style={styles.menuTitle}>Çıkış Yap</Text>
            <ChevronRight size={18} color={TotsyColors.textLight} strokeWidth={2.4} />
          </Pressable>
        </View>

        <Pressable style={styles.deleteRow} onPress={handleDeletionRequest}><Text style={styles.deleteText}>Hesabımı Sil</Text></Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: TotsyColors.background },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 132 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  brand: { fontSize: 28, fontWeight: "900", color: TotsyColors.primary },
  searchButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.8)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: TotsyColors.border },
  screenTitle: { fontSize: 24, fontWeight: "900", color: TotsyColors.text, marginBottom: 14 },
  profileCard: { backgroundColor: "rgba(255,255,255,0.72)", borderRadius: 22, borderWidth: 1, borderColor: "#F1E6DF", paddingVertical: 18, paddingHorizontal: 18, alignItems: "center", shadowColor: "#967EA8", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6, marginBottom: 16 },
  profileAvatarWrap: { marginBottom: 12 },
  profileAvatar: { width: 86, height: 86, borderRadius: 43, backgroundColor: "#F3E4D8" },
  avatarFallback: { width: 86, height: 86, borderRadius: 43, backgroundColor: "#FFF8F2", borderWidth: 1, borderColor: TotsyColors.border, alignItems: "center", justifyContent: "center" },
  avatarFemale: { backgroundColor: "#FFF0F5" },
  avatarMale: { backgroundColor: "#EEF6FF" },
  profileName: { fontSize: 24, fontWeight: "800", color: TotsyColors.text, marginBottom: 6 },
  profilePhone: { fontSize: 15, fontWeight: "600", color: TotsyColors.textMuted },
  memberCodePill: { marginTop: 10, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: "#F7F0E6", borderWidth: 1, borderColor: TotsyColors.border },
  memberCodeText: { fontSize: 12, fontWeight: "800", color: TotsyColors.primary, letterSpacing: 0.3 },
  menuList: { gap: 10 },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(255,255,255,0.82)", borderRadius: 18, borderWidth: 1, borderColor: "#EFE3DC", paddingHorizontal: 14, paddingVertical: 16, shadowColor: "#967EA8", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  menuIconWrap: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  menuTitle: { flex: 1, fontSize: 17, fontWeight: "700", color: TotsyColors.text },
  deleteRow: { alignSelf: "center", marginTop: 18, paddingVertical: 10, paddingHorizontal: 14 },
  deleteText: { fontSize: 13, fontWeight: "700", color: TotsyColors.danger },
});



