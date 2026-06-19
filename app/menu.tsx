import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import TotsyScreen from "../components/TotsyScreen";
import TotsySectionHeader from "../components/TotsySectionHeader";
import SectionCard from "../components/ui/SectionCard";
import Pill from "../components/ui/Pill";
import { TotsyColors } from "../constants/colors";
import { supabase } from "../lib/supabase";

type MenuItem = {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  price: number | null;
  category: string | null;
};

const categoryOrder = ["Tümü", "Favoriler", "İçecek", "Tatlı", "Kahvaltı", "Atıştırmalık"];

const categoryIconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
  Tümü: "grid-outline",
  Favoriler: "heart-outline",
  "İçecek": "cafe-outline",
  Tatlı: "ice-cream-outline",
  Kahvaltı: "sunny-outline",
  "Atıştırmalık": "restaurant-outline",
};

function getCategoryIcon(category: string) {
  return categoryIconMap[category] || "sparkles-outline";
}

export default function MenuScreen() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("Tümü");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const loadMenu = async () => {
      const { data } = await supabase
        .from("menu_items")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      setItems((data as MenuItem[]) ?? []);
      setLoading(false);
    };

    loadMenu();
  }, []);

  const categories = useMemo(() => {
    const dbCategories = Array.from(new Set(items.map((item) => item.category).filter(Boolean))) as string[];
    const known = categoryOrder.filter((item) => item === "Tümü" || item === "Favoriler" || dbCategories.includes(item));
    const extras = dbCategories.filter((item) => !known.includes(item));
    return [...known, ...extras];
  }, [items]);

  const filteredItems = useMemo(() => {
    const byCategory =
      activeCategory === "Tümü"
        ? items
        : activeCategory === "Favoriler"
          ? items.filter((item) => favorites.includes(item.id))
          : items.filter((item) => (item.category || "Menü") === activeCategory);

    const query = search.trim().toLocaleLowerCase("tr-TR");
    if (!query) return byCategory;

    return byCategory.filter((item) => {
      const haystack = `${item.title} ${item.description || ""} ${item.category || ""}`.toLocaleLowerCase("tr-TR");
      return haystack.includes(query);
    });
  }, [activeCategory, favorites, items, search]);

  const toggleFavorite = (itemId: string) => {
    setFavorites((current) => (current.includes(itemId) ? current.filter((id) => id !== itemId) : [...current, itemId]));
  };

  return (
    <TotsyScreen>
      <View style={styles.topRow}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={16} color={TotsyColors.primary} />
          <Text style={styles.backText}>Geri</Text>
        </Pressable>
      </View>

      <TotsySectionHeader title="Menü" subtitle="Totsy'de öne çıkan içecekler ve lezzetler burada." />

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={TotsyColors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Menüde ara"
          placeholderTextColor={TotsyColors.textMuted}
          style={styles.searchInput}
        />
      </View>

      <View style={styles.categoryRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContent}>
          {categories.map((category) => {
            const active = category === activeCategory;
            return (
              <Pressable key={category} style={[styles.categoryChip, active && styles.categoryChipActive]} onPress={() => setActiveCategory(category)}>
                <Ionicons name={getCategoryIcon(category)} size={16} color={active ? TotsyColors.white : TotsyColors.textMuted} />
                <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>{category}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <SectionCard>
          <Text style={styles.emptyText}>Menü yükleniyor...</Text>
        </SectionCard>
      ) : filteredItems.length > 0 ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
          {filteredItems.map((item) => {
            const favorite = favorites.includes(item.id);
            return (
              <Pressable key={item.id} onPress={() => setSelectedItem(item)}>
                <SectionCard style={styles.card}>
                  <View style={styles.cardTopRow}>
                    <Pill text={item.category || "Menü"} />
                    <Pressable style={styles.favoriteButton} onPress={() => toggleFavorite(item.id)}>
                      <Ionicons name={favorite ? "heart" : "heart-outline"} size={18} color={favorite ? TotsyColors.primary : TotsyColors.textMuted} />
                    </Pressable>
                  </View>
                  {item.image_url ? <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="cover" /> : null}
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.subtitle}>{item.description || "Bu ürün için açıklama yakında eklenecek."}</Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.price}>{item.price ? `${item.price} ₺` : ""}</Text>
                    <View style={styles.detailPill}>
                      <Text style={styles.detailPillText}>Detay</Text>
                      <Ionicons name="chevron-forward" size={14} color={TotsyColors.primary} />
                    </View>
                  </View>
                </SectionCard>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <SectionCard>
          <Text style={styles.emptyTitle}>{activeCategory === "Favoriler" ? "Henüz favori ürün yok" : "Bu filtreye uygun ürün yok"}</Text>
          <Text style={styles.emptyText}>Aramanı ya da kategori seçimini değiştirerek tekrar deneyebilirsin.</Text>
        </SectionCard>
      )}

      <Modal visible={Boolean(selectedItem)} transparent animationType="slide" onRequestClose={() => setSelectedItem(null)}>
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setSelectedItem(null)} />
          <View style={styles.modalSheet}>
            {selectedItem ? (
              <>
                <View style={styles.modalHandle} />
                <View style={styles.modalHeaderRow}>
                  <View>
                    <Text style={styles.modalEyebrow}>{selectedItem.category || "Menü"}</Text>
                    <Text style={styles.modalTitle}>{selectedItem.title}</Text>
                  </View>
                  <Pressable style={styles.modalClose} onPress={() => setSelectedItem(null)}>
                    <Ionicons name="close" size={18} color={TotsyColors.text} />
                  </Pressable>
                </View>
                {selectedItem.image_url ? <Image source={{ uri: selectedItem.image_url }} style={styles.modalImage} resizeMode="cover" /> : null}
                <Text style={styles.modalDescription}>{selectedItem.description || "Bu ürün için detay açıklaması yakında eklenecek."}</Text>
                <View style={styles.modalFooter}>
                  <Text style={styles.modalPrice}>{selectedItem.price ? `${selectedItem.price} ₺` : ""}</Text>
                  <Pressable style={styles.modalFavoriteButton} onPress={() => toggleFavorite(selectedItem.id)}>
                    <Ionicons name={favorites.includes(selectedItem.id) ? "heart" : "heart-outline"} size={18} color={TotsyColors.white} />
                    <Text style={styles.modalFavoriteText}>{favorites.includes(selectedItem.id) ? "Favorilerden çıkar" : "Favorilere ekle"}</Text>
                  </Pressable>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </TotsyScreen>
  );
}

const styles = StyleSheet.create({
  topRow: { marginBottom: 8 },
  backButton: {
    alignSelf: "flex-start",
    backgroundColor: TotsyColors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  backText: { color: TotsyColors.primary, fontWeight: "800" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFF9F4",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E9D8CA",
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: TotsyColors.text,
    fontWeight: "600",
  },
  categoryRow: { marginBottom: 14 },
  categoryContent: { gap: 10, paddingRight: 16 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#FFF7F0",
    borderWidth: 1,
    borderColor: "#E9D8CA",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryChipActive: {
    backgroundColor: TotsyColors.primary,
    borderColor: TotsyColors.primary,
  },
  categoryChipText: { color: TotsyColors.textMuted, fontSize: 13, fontWeight: "800" },
  categoryChipTextActive: { color: TotsyColors.white },
  list: { gap: 14, paddingBottom: 24 },
  card: { marginBottom: 14 },
  cardTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  favoriteButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF7F1",
    borderWidth: 1,
    borderColor: "#F0DDD7",
  },
  image: { width: "100%", height: 176, borderRadius: 20, marginBottom: 14, marginTop: 12, backgroundColor: "#F1E5D8" },
  title: { fontSize: 21, lineHeight: 28, fontWeight: "900", color: TotsyColors.text, marginBottom: 8 },
  subtitle: { fontSize: 14, lineHeight: 22, color: TotsyColors.textMuted, marginBottom: 12 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  price: { fontSize: 22, fontWeight: "900", color: TotsyColors.primary },
  detailPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: TotsyColors.primarySoft,
  },
  detailPillText: { fontSize: 13, fontWeight: "800", color: TotsyColors.primary },
  emptyTitle: { fontSize: 18, fontWeight: "900", color: TotsyColors.text, marginBottom: 8 },
  emptyText: { fontSize: 14, lineHeight: 22, color: TotsyColors.textMuted },
  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(52,36,28,0.24)" },
  modalBackdrop: { flex: 1 },
  modalSheet: {
    backgroundColor: "#FFFDF9",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  modalHandle: {
    alignSelf: "center",
    width: 52,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#E7D9CD",
    marginBottom: 16,
  },
  modalHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  modalEyebrow: { fontSize: 12, fontWeight: "900", letterSpacing: 1.5, textTransform: "uppercase", color: TotsyColors.primary, marginBottom: 4 },
  modalTitle: { fontSize: 24, lineHeight: 30, fontWeight: "900", color: TotsyColors.text, maxWidth: 250 },
  modalClose: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF7F1",
    borderWidth: 1,
    borderColor: "#F0DDD7",
  },
  modalImage: { width: "100%", height: 220, borderRadius: 22, backgroundColor: "#F1E5D8", marginBottom: 16 },
  modalDescription: { fontSize: 15, lineHeight: 24, color: TotsyColors.textMuted, marginBottom: 18 },
  modalFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  modalPrice: { fontSize: 26, fontWeight: "900", color: TotsyColors.primary },
  modalFavoriteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: TotsyColors.primary,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  modalFavoriteText: { color: TotsyColors.white, fontSize: 13, fontWeight: "800" },
});
