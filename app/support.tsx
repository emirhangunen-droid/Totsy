import { router } from "expo-router";
import { ArrowLeft, ChevronRight, CircleHelp, Mail } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../constants/colors";

const items = [
  { key: "email", title: "Bize E-posta Gönder", subtitle: "destek@totsyapp.com", icon: Mail, route: "/support-email", color: "#D3B0E8" },
  { key: "faq", title: "Sıkça Sorulan Sorular", subtitle: "Merak edilen sorular ve cevapları", icon: CircleHelp, route: "/faq", color: "#9FD7B2" }
];

export default function SupportScreen() {
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}><ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.3} /></Pressable>
          <Text style={styles.title}>Destek</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.panel}>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Pressable key={item.key} style={styles.itemRow} onPress={() => router.push(item.route as never)}>
                <View style={[styles.itemIcon, { backgroundColor: `${item.color}22` }]}><Icon size={18} color={item.color} strokeWidth={2.2} /></View>
                <View style={styles.itemTextWrap}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemSubtitle}>{item.subtitle}</Text>
                </View>
                <ChevronRight size={18} color={TotsyColors.textLight} strokeWidth={2.3} />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: TotsyColors.background },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 132 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  iconButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.82)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: TotsyColors.border },
  title: { fontSize: 22, fontWeight: "800", color: TotsyColors.text },
  placeholder: { width: 38, height: 38 },
  panel: { backgroundColor: "rgba(255,255,255,0.72)", borderRadius: 22, borderWidth: 1, borderColor: "#F1E6DF", padding: 12, shadowColor: "#967EA8", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 14, borderRadius: 16, backgroundColor: "rgba(255,251,245,0.9)", borderWidth: 1, borderColor: TotsyColors.border, marginBottom: 10 },
  itemIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  itemTextWrap: { flex: 1 },
  itemTitle: { fontSize: 17, fontWeight: "700", color: TotsyColors.text, marginBottom: 3 },
  itemSubtitle: { fontSize: 13, color: TotsyColors.textMuted }
});
