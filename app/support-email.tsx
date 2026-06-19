import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { TotsyColors } from "../constants/colors";
import { getAppSafetySettings, getCurrentCustomer } from "../lib/customer";

export default function SupportEmailScreen() {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Yardım talebi");
  const [message, setMessage] = useState("Lütfen bize sorununuzu bildirin, size en kısa sürede geri dönüş sağlayalım.");
  const [supportEmail, setSupportEmail] = useState("destek@totsyapp.com");

  useEffect(() => {
    const load = async () => {
      const [customer, settings] = await Promise.all([getCurrentCustomer(), getAppSafetySettings()]);
      setEmail(customer?.email || "");
      setSupportEmail(settings.support_email || "destek@totsyapp.com");
    };
    load();
  }, []);

  const handleSend = async () => {
    if (!email.trim() || !subject.trim() || !message.trim()) {
      Alert.alert("Eksik bilgi", "Lütfen tüm alanları doldur.");
      return;
    }
    const url = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`Gönderen: ${email}\n\n${message}`)}`;
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert("E-posta açılamadı", "Bu cihazda e-posta uygulaması açılamadı.");
      return;
    }
    await Linking.openURL(url);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}><ArrowLeft size={20} color={TotsyColors.text} strokeWidth={2.3} /></Pressable>
          <Text style={styles.title}>Bize E-posta Gönder</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.panel}>
          <Text style={styles.fieldLabel}>E-posta Adresiniz</Text>
          <TextInput value={email} onChangeText={setEmail} style={styles.input} placeholder="eposta@example.com" placeholderTextColor={TotsyColors.textLight} keyboardType="email-address" autoCapitalize="none" />
          <Text style={styles.fieldLabel}>Konu</Text>
          <TextInput value={subject} onChangeText={setSubject} style={styles.input} placeholder="Konu" placeholderTextColor={TotsyColors.textLight} />
          <Text style={styles.fieldLabel}>Mesaj</Text>
          <TextInput value={message} onChangeText={setMessage} style={[styles.input, styles.textarea]} placeholder="Mesajınızı yazın" placeholderTextColor={TotsyColors.textLight} multiline textAlignVertical="top" />
          <Pressable style={styles.sendButton} onPress={handleSend}><Text style={styles.sendButtonText}>Gönder</Text></Pressable>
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
  panel: { backgroundColor: "rgba(255,255,255,0.72)", borderRadius: 22, borderWidth: 1, borderColor: "#F1E6DF", padding: 16, shadowColor: "#967EA8", shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  fieldLabel: { fontSize: 14, fontWeight: "700", color: TotsyColors.text, marginBottom: 8, marginTop: 4 },
  input: { minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: TotsyColors.border, backgroundColor: "rgba(255,251,245,0.98)", paddingHorizontal: 14, fontSize: 16, color: TotsyColors.text, marginBottom: 10 },
  textarea: { minHeight: 130, paddingTop: 14 },
  sendButton: { marginTop: 8, minHeight: 50, borderRadius: 14, backgroundColor: "#9B7AF2", alignItems: "center", justifyContent: "center" },
  sendButtonText: { color: "#fff", fontSize: 17, fontWeight: "800" }
});
