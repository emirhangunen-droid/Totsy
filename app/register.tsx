import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import TotsyButton from "../components/TotsyButton";
import TotsyCard from "../components/TotsyCard";
import TotsyInput from "../components/TotsyInput";
import TotsyScreen from "../components/TotsyScreen";
import TotsySectionHeader from "../components/TotsySectionHeader";
import { supabase } from "../lib/supabase";

export default function Register() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const createCustomer = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert("Eksik bilgi", "Ad soyad ve telefon zorunlu.");
      return;
    }

    const { error } = await supabase.from("customers").insert([
      {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
      },
    ]);

    if (error) {
      Alert.alert("Hata", error.message);
      return;
    }

    setName("");
    setPhone("");
    setEmail("");
    Alert.alert("Başarılı", "Müşteri oluşturuldu.");
  };

  return (
    <TotsyScreen>
      <TotsySectionHeader
        title="Müşteri Kaydı"
        subtitle="Yeni müşteri bilgilerini girerek Totsy deneyimini başlatın."
      />

      <TotsyCard>
        <TotsyInput
          label="Ad Soyad"
          placeholder="Ad Soyad"
          value={name}
          onChangeText={setName}
        />

        <View style={styles.spacer} />

        <TotsyInput
          label="Telefon"
          placeholder="05..."
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <View style={styles.spacer} />

        <TotsyInput
          label="Email"
          placeholder="ornek@mail.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <View style={styles.spacerLarge} />

        <TotsyButton title="Müşteri Oluştur" onPress={createCustomer} />
      </TotsyCard>
    </TotsyScreen>
  );
}

const styles = StyleSheet.create({
  spacer: {
    height: 14,
  },
  spacerLarge: {
    height: 18,
  },
});