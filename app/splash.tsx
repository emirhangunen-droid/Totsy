import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import * as ExpoSplashScreen from "expo-splash-screen";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Easing,
  Image,
  ImageBackground,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const cafeBackground = require("../assets/images/brand/totsygoruntu.jpeg");
const totsyLogo = require("../assets/images/brand/totsylogo.png");

ExpoSplashScreen.preventAutoHideAsync().catch(() => {});

export default function SplashScreenPage() {
  const { width, height } = useWindowDimensions();
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.95)).current;
  const backgroundScale = useRef(new Animated.Value(1.12)).current;
  const blurOpacity = useRef(new Animated.Value(0.48)).current;

  const logoSize = useMemo(() => {
    const shortestSide = Math.min(width, height);
    return Math.max(280, Math.min(shortestSide * 0.7, 390));
  }, [height, width]);

  useEffect(() => {
    let isMounted = true;

    const start = async () => {
      await ExpoSplashScreen.hideAsync().catch(() => {});

      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 1450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backgroundScale, {
          toValue: 1,
          duration: 1900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(blurOpacity, {
          toValue: 0.82,
          duration: 1700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();

      const nextRoute = (await AsyncStorage.getItem("customerPhone")) ? "/(tabs)" : "/auth";

      setTimeout(() => {
        if (!isMounted) return;
        router.replace(nextRoute as never);
      }, 2650);
    };

    start();

    return () => {
      isMounted = false;
    };
  }, [backgroundScale, blurOpacity, logoOpacity, logoScale]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "right", "bottom", "left"]}>
      <Animated.View style={[styles.backgroundWrap, { transform: [{ scale: backgroundScale }] }]}>
        <ImageBackground source={cafeBackground} resizeMode="cover" style={styles.background}>
          <Animated.Image source={cafeBackground} resizeMode="cover" blurRadius={18} style={[styles.blurLayer, { opacity: blurOpacity }]} />
          <View style={styles.overlay} />
        </ImageBackground>
      </Animated.View>

      <View style={styles.logoLayer} pointerEvents="none">
        <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
          <Image source={totsyLogo} resizeMode="contain" style={[styles.logo, { width: logoSize, height: logoSize }]} />
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#15110E",
  },
  backgroundWrap: {
    ...StyleSheet.absoluteFillObject,
  },
  background: {
    flex: 1,
  },
  blurLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.22)",
  },
  logoLayer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  logoWrap: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    maxWidth: "94%",
  },
});

