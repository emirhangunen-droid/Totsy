import { router } from "expo-router";
import { ArrowLeft, ChevronRight, CircleHelp } from "lucide-react-native";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { TotsyColors } from "../constants/colors";
import { supabase } from "../lib/supabase";

type FaqItem = {
  id: string;
  question: string;
  answer: string;
  category?: string | null;
  sort_order?: number | null;
  is_active?: boolean | null;
};

export default function FaqScreen() {
  const [loading, setLoading] = useState(true);
  const [faqItems, setFaqItems] = useState<FaqItem[]>([]);

  const loadFaqItems = useCallback(async () => {
    const { data, error } = await supabase
      .from("faq_items")
      .select("id, question, answer, category, sort_order, is_active")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      Alert.alert("Hata", error.message);
      setFaqItems([]);
      return;
    }

    setFaqItems((data as FaqItem[]) ?? []);
  }, []);

  useEffect(() => {
    loadFaqItems().finally(() => setLoading(false));
  }, [loadFaqItems]);

  const items = useMemo(() => faqItems, [faqItems]);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.3} />
          </Pressable>
          <Text style={styles.title}>Sıkça Sorulan Sorular</Text>
          <View style={styles.placeholder} />
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={TotsyColors.primary} />
            <Text style={styles.loadingText}>Sorular yükleniyor...</Text>
          </View>
        ) : (
          <View style={styles.panel}>
            {items.length ? (
              items.map((item, index) => (
                <Pressable
                  key={item.id}
                  style={[styles.itemRow, index === items.length - 1 && styles.itemRowLast]}
                  onPress={() => Alert.alert(item.question, item.answer)}
                >
                  <View style={styles.itemLeft}>
                    <View style={styles.itemIcon}>
                      <CircleHelp size={18} color="#7FC9A0" strokeWidth={2.2} />
                    </View>
                    <View style={styles.itemTextWrap}>
                      <Text style={styles.itemTitle}>{item.question}</Text>
                      {item.category ? <Text style={styles.itemCategory}>{item.category}</Text> : null}
                    </View>
                  </View>
                  <ChevronRight size={18} color={TotsyColors.textLight} strokeWidth={2.3} />
                </Pressable>
              ))
            ) : (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Henüz soru eklenmedi</Text>
                <Text style={styles.emptyText}>
                  Admin panelinden soru eklendiğinde burada otomatik görünecek.
                </Text>
              </View>
            )}
          </View>
        )}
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
  loadingBox: { backgroundColor: "rgba(255,255,255,0.72)", borderRadius: 22, borderWidth: 1, borderColor: "#F1E6DF", padding: 20, alignItems: "center", gap: 12, shadowColor: "#967EA8", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  loadingText: { fontSize: 14, fontWeight: "700", color: TotsyColors.textMuted },
  panel: { backgroundColor: "rgba(255,255,255,0.72)", borderRadius: 22, borderWidth: 1, borderColor: "#F1E6DF", padding: 12, shadowColor: "#967EA8", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  itemRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 12, paddingVertical: 14, borderRadius: 16, backgroundColor: "rgba(255,251,245,0.9)", borderWidth: 1, borderColor: TotsyColors.border, marginBottom: 10 },
  itemRowLast: { marginBottom: 0 },
  itemLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  itemIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#E6F7EC" },
  itemTextWrap: { flex: 1 },
  itemTitle: { fontSize: 16, fontWeight: "700", color: TotsyColors.text, lineHeight: 22 },
  itemCategory: { marginTop: 4, fontSize: 12, fontWeight: "700", color: TotsyColors.textLight },
  emptyBox: { padding: 18 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: TotsyColors.text, marginBottom: 8 },
  emptyText: { fontSize: 14, lineHeight: 22, color: TotsyColors.textMuted },
});
