import { Bell, Coffee, MapPinned, User, Venus, Mars } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  ImageBackground,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { TotsyColors } from "../../constants/colors";

const dessertImage = require("../../assets/images/brand/wordmark.png");
const MAPS_URL = "https://maps.app.goo.gl/z6pAXXKhStLsWbau7";
const MAP_PREVIEW_IMAGE = "https://maps.googleapis.com/maps/api/staticmap?center=Totsy%20-cafe.play.shop%20Altinordu&zoom=16&size=900x500&scale=2&markers=color:0xC4573F%7CTotsy%20-cafe.play.shop%20Altinordu";

type ProductItem = {
  id: string;
  title: string;
  price: string;
  imageUrl?: string | null;
};

export type HomeHeroSlide = {
  id: string;
  title?: string | null;
  subtitle?: string | null;
  description?: string | null;
  image_url?: string | null;
  cta_target?: string | null;
};

type GuestHomeScreenProps = {
  title?: string;
  subtitle?: string;
  description?: string;
  primaryLabel?: string;
  heroImageUrl?: string | null;
  onPressHero?: () => void;
  /** Çoklu banner: yatay kaydırma + noktalar + otomatik geçiş (parent state). */
  heroSlides?: HomeHeroSlide[];
  heroIndex?: number;
  onHeroIndexChange?: (index: number) => void;
  onHeroCarouselUserInteract?: () => void;
  onPressHeroSlide?: (slide: HomeHeroSlide) => void;
  onPressNotifications: () => void;
  onPressProfile: () => void;
  onPressPrimary: () => void;
  onPressStores?: () => void;
  onPressMenu: () => void;
  onPressProduct?: (productId: string) => void;
  profileImageUrl?: string | null;
  profileGender?: string | null;
  refreshing?: boolean;
  onRefresh?: () => void;
  products?: ProductItem[];
  onScroll?: ((event: any) => void) | undefined;
};

function HeaderIcon({ onPress, children }: { onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable style={styles.headerIconButton} onPress={onPress}>
      {children}
    </Pressable>
  );
}

function ProfileAvatar({ profileImageUrl, profileGender }: { profileImageUrl?: string | null; profileGender?: string | null }) {
  if (profileImageUrl) {
    return <Image source={{ uri: profileImageUrl }} style={styles.avatarImage} resizeMode="cover" />;
  }

  const normalizedGender = (profileGender || "").toLocaleLowerCase("tr-TR");
  if (normalizedGender.includes("kad")) {
    return (
      <View style={[styles.avatarFallback, styles.avatarFallbackFemale]}>
        <Venus size={17} color="#B45B6C" strokeWidth={2.3} />
      </View>
    );
  }

  if (normalizedGender.includes("erk")) {
    return (
      <View style={[styles.avatarFallback, styles.avatarFallbackMale]}>
        <Mars size={17} color="#4C7089" strokeWidth={2.3} />
      </View>
    );
  }

  return (
    <View style={styles.avatarFallback}>
      <User size={17} color={TotsyColors.textMuted} strokeWidth={2.3} />
    </View>
  );
}

const HERO_MIN_HEIGHT = 348;

function HomeHeroCarousel({
  slides,
  activeIndex,
  onActiveIndexChange,
  onUserInteract,
  onPressSlide,
  onPressNotifications,
  onPressProfile,
  profileImageUrl,
  profileGender,
}: {
  slides: HomeHeroSlide[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onUserInteract: () => void;
  onPressSlide: (slide: HomeHeroSlide) => void;
  onPressNotifications: () => void;
  onPressProfile: () => void;
  profileImageUrl?: string | null;
  profileGender?: string | null;
}) {
  const scrollRef = useRef<ScrollView | null>(null);
  const { width: windowWidth } = useWindowDimensions();
  const [pageWidth, setPageWidth] = useState(windowWidth);
  const scrollAnimated = useRef(false);

  const w = pageWidth > 0 ? pageWidth : windowWidth;

  useEffect(() => {
    if (w <= 0 || !scrollRef.current || slides.length === 0) return;
    scrollRef.current.scrollTo({
      x: Math.min(activeIndex, slides.length - 1) * w,
      animated: scrollAnimated.current,
    });
    scrollAnimated.current = true;
  }, [activeIndex, w, slides.length]);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (w <= 0 || slides.length === 0) return;
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / w);
    const clamped = Math.max(0, Math.min(idx, slides.length - 1));
    if (clamped !== activeIndex) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      onActiveIndexChange(clamped);
    }
  };

  const goTo = (index: number) => {
    Haptics.selectionAsync().catch(() => undefined);
    onActiveIndexChange(index);
  };

  const renderSlide = (slide: HomeHeroSlide) => {
    return (
      <Pressable key={slide.id} style={[styles.heroPage, { width: w }]} onPress={() => onPressSlide(slide)}>
        {slide.image_url ? (
          <ImageBackground
            source={{ uri: slide.image_url }}
            style={styles.heroPageImage}
            imageStyle={styles.heroBannerImageStyle}
            resizeMode="cover"
          >
            <LinearGradient
              colors={["rgba(22,16,12,0.15)", "rgba(22,16,12,0.5)", "rgba(10,6,4,0.82)"]}
              locations={[0, 0.4, 1]}
              style={[styles.heroPageOverlay, slides.length > 1 && styles.heroPageOverlayWithDots]}
            >
              <View style={styles.heroCopyPremium}>
                {slide.title ? <Text style={styles.heroEyebrowPremium}>{slide.title}</Text> : null}
                {slide.subtitle ? (
                  <Text style={styles.heroTitlePremium} numberOfLines={3}>
                    {slide.subtitle}
                  </Text>
                ) : null}
                {slide.description ? (
                  <Text style={styles.heroDescriptionPremium} numberOfLines={3}>
                    {slide.description}
                  </Text>
                ) : null}
              </View>
            </LinearGradient>
          </ImageBackground>
        ) : (
          <LinearGradient colors={["#E8A090", "#D4786A", "#C45A4A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroPageImage}>
            <LinearGradient colors={["transparent", "rgba(0,0,0,0.28)"]} style={[styles.heroPageOverlay, slides.length > 1 && styles.heroPageOverlayWithDots]}>
              <View style={styles.heroCopyPremium}>
                {slide.title ? <Text style={styles.heroEyebrowPremium}>{slide.title}</Text> : null}
                {slide.subtitle ? (
                  <Text style={styles.heroTitlePremium} numberOfLines={3}>
                    {slide.subtitle}
                  </Text>
                ) : null}
              </View>
            </LinearGradient>
          </LinearGradient>
        )}
      </Pressable>
    );
  };

  if (slides.length === 0) {
    return (
      <View style={styles.heroCarouselShell}>
        <LinearGradient colors={["#E8A090", "#D4A08E", "#F2EBE6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroPageImage}>
          <View style={[styles.heroPageOverlay, styles.heroBannerEmpty]}>
            <Text style={styles.heroBannerEmptyTextPremium}>Yeni banner içerikleri admin panelden eklendiğinde burada görünecek.</Text>
          </View>
        </LinearGradient>
        <View style={styles.heroCarouselHeader} pointerEvents="box-none">
          <HeaderIcon onPress={onPressNotifications}>
            <Bell size={20} color="#3D2E28" strokeWidth={2.1} />
          </HeaderIcon>
          <Pressable style={styles.avatarButtonPremium} onPress={onPressProfile}>
            <ProfileAvatar profileImageUrl={profileImageUrl} profileGender={profileGender} />
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View
      style={styles.heroCarouselShell}
      onLayout={(e) => {
        const nw = e.nativeEvent.layout.width;
        if (nw > 0 && Math.abs(nw - pageWidth) > 1) setPageWidth(nw);
      }}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        keyboardShouldPersistTaps="handled"
        style={styles.heroCarouselScroll}
        onScrollBeginDrag={() => onUserInteract()}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
      >
        {slides.map((slide) => renderSlide(slide))}
      </ScrollView>

      <View style={styles.heroCarouselHeader} pointerEvents="box-none">
        <HeaderIcon onPress={onPressNotifications}>
          <Bell size={20} color="#FFFFFF" strokeWidth={2.1} />
        </HeaderIcon>
        <Pressable style={styles.avatarButtonPremium} onPress={onPressProfile}>
          <ProfileAvatar profileImageUrl={profileImageUrl} profileGender={profileGender} />
        </Pressable>
      </View>

      {slides.length > 1 ? (
        <View style={styles.heroDotsWrap} pointerEvents="box-none">
          <View style={styles.heroDotsPill}>
            {slides.map((s, i) => (
              <Pressable
                key={s.id}
                onPress={() => goTo(i)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Banner ${i + 1}`}
                accessibilityState={{ selected: i === activeIndex }}
              >
                <View style={[styles.heroDot, i === activeIndex && styles.heroDotActive]} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function GuestHomeScreen({
  title = "",
  subtitle = "",
  description = "",
  primaryLabel = "Giriş Yap / Kayıt Ol",
  heroImageUrl,
  onPressHero,
  heroSlides,
  heroIndex = 0,
  onHeroIndexChange,
  onHeroCarouselUserInteract,
  onPressHeroSlide,
  onPressNotifications,
  onPressProfile,
  onPressPrimary,
  onPressStores,
  onPressMenu,
  onPressProduct,
  profileImageUrl,
  profileGender,
  refreshing = false,
  onRefresh,
  products = [],
  onScroll,
}: GuestHomeScreenProps) {
  const scrollRef = useRef<ScrollView | null>(null);
  const mapSectionY = useRef(0);
  const displayProducts = products.slice(0, 2);
  const useHeroCarousel = heroSlides !== undefined;

  const handleStorePress = () => {
    onPressStores?.();
    scrollRef.current?.scrollTo({ y: Math.max(mapSectionY.current - 22, 0), animated: true });
  };

  const openMaps = async () => {
    const url = MAPS_URL.startsWith("http") ? MAPS_URL : `https://${MAPS_URL}`;
    await Linking.openURL(url);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        scrollEventThrottle={16}
        onScroll={onScroll}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={TotsyColors.primary}
              colors={[TotsyColors.primary, TotsyColors.secondary]}
              progressBackgroundColor="#FFF8F1"
            />
          ) : undefined
        }
      >
        <View style={styles.heroShell}>
          {useHeroCarousel ? (
            <HomeHeroCarousel
              slides={heroSlides ?? []}
              activeIndex={Math.min(heroIndex, Math.max((heroSlides?.length ?? 1) - 1, 0))}
              onActiveIndexChange={onHeroIndexChange ?? (() => undefined)}
              onUserInteract={onHeroCarouselUserInteract ?? (() => undefined)}
              onPressSlide={onPressHeroSlide ?? (() => undefined)}
              onPressNotifications={onPressNotifications}
              onPressProfile={onPressProfile}
              profileImageUrl={profileImageUrl}
              profileGender={profileGender}
            />
          ) : (
            <Pressable style={styles.heroBanner} onPress={onPressHero} disabled={!onPressHero}>
              {heroImageUrl ? (
                <ImageBackground source={{ uri: heroImageUrl }} style={styles.heroBannerImage} imageStyle={styles.heroBannerImageStyle} resizeMode="cover">
                  <LinearGradient colors={["rgba(35,25,18,0.14)", "rgba(35,25,18,0.42)"]} style={styles.heroBannerOverlay}>
                    <View style={styles.headerActions}>
                      <HeaderIcon onPress={onPressNotifications}>
                        <Bell size={20} color="#6E4F46" strokeWidth={2.1} />
                      </HeaderIcon>
                      <Pressable style={styles.avatarButton} onPress={onPressProfile}>
                        <ProfileAvatar profileImageUrl={profileImageUrl} profileGender={profileGender} />
                      </Pressable>
                    </View>

                    <View style={styles.heroCopy}>
                      {title ? <Text style={styles.heroEyebrow}>{title}</Text> : null}
                      {subtitle ? <Text style={styles.heroTitle}>{subtitle}</Text> : null}
                      {description ? <Text style={styles.heroDescription}>{description}</Text> : null}
                    </View>
                  </LinearGradient>
                </ImageBackground>
              ) : (
                <LinearGradient colors={["#F59A63", "#EDB08D", "#F6EDE4"]} style={styles.heroBannerImage}>
                  <View style={styles.headerActions}>
                    <HeaderIcon onPress={onPressNotifications}>
                      <Bell size={20} color="#6E4F46" strokeWidth={2.1} />
                    </HeaderIcon>
                    <Pressable style={styles.avatarButton} onPress={onPressProfile}>
                      <ProfileAvatar profileImageUrl={profileImageUrl} profileGender={profileGender} />
                    </Pressable>
                  </View>
                  <View style={[styles.heroBannerOverlay, styles.heroBannerEmpty]}>
                    <Text style={styles.heroBannerEmptyText}>Yeni banner içerikleri admin panelden eklendiğinde burada görünecek.</Text>
                  </View>
                </LinearGradient>
              )}
            </Pressable>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [styles.loginButton, pressed && styles.loginButtonPressed]}
          onPress={onPressPrimary}
          android_ripple={{ color: "rgba(0,0,0,0.12)" }}
        >
          <LinearGradient
            colors={[TotsyColors.brandTileGradientStart, TotsyColors.brandTileGradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.loginButtonGradient}
          >
            <Text style={styles.loginButtonText}>{primaryLabel}</Text>
          </LinearGradient>
        </Pressable>

        <View style={styles.tilesRow}>
          <Pressable
            style={({ pressed }) => [styles.utilityCard, styles.brandTilePressable, pressed && styles.utilityCardPressed]}
            onPress={handleStorePress}
            android_ripple={{ color: "rgba(0,0,0,0.12)" }}
          >
            <LinearGradient
              colors={[TotsyColors.brandTileGradientStart, TotsyColors.brandTileGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.brandTileGradientFill}
            >
              <View style={styles.brandTileIconSlot}>
                <MapPinned size={24} color={TotsyColors.white} strokeWidth={2.2} />
              </View>
              <Text style={styles.brandTileTitle}>Mağaza</Text>
              <Text style={styles.brandTileSubtitle}>Konumu gör</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.utilityCard, styles.brandTilePressable, pressed && styles.utilityCardPressed]}
            onPress={onPressMenu}
            android_ripple={{ color: "rgba(0,0,0,0.12)" }}
          >
            <LinearGradient
              colors={[TotsyColors.brandTileGradientStart, TotsyColors.brandTileGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.brandTileGradientFill}
            >
              <View style={styles.brandTileIconSlot}>
                <Coffee size={24} color={TotsyColors.white} strokeWidth={2.2} />
              </View>
              <Text style={styles.brandTileTitle}>Menü</Text>
              <Text style={styles.brandTileSubtitle}>Tümünü gör</Text>
            </LinearGradient>
          </Pressable>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Önerilen Ürünler</Text>
        </View>

        {displayProducts.length > 0 ? (
          <View style={styles.productsRow}>
            {displayProducts.map((product, index) => (
              <Pressable key={product.id} style={({ pressed }) => [styles.productCard, pressed && styles.productCardPressed]} onPress={() => (onPressProduct ? onPressProduct(product.id) : onPressMenu())}>
                {product.imageUrl ? (
                  <Image source={{ uri: product.imageUrl }} style={styles.productImage} resizeMode="cover" />
                ) : index === 1 ? (
                  <Image source={dessertImage} style={styles.productImage} resizeMode="contain" />
                ) : null}
                <Text style={styles.productName}>{product.title.toUpperCase()}</Text>
                <Text style={styles.productPrice}>{product.price}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.emptyProductsCard}>
            <Text style={styles.emptyProductsTitle}>Menü ürünleri henüz eklenmedi</Text>
            <Text style={styles.emptyProductsText}>Admin panelinden ürün eklendiğinde burada otomatik olarak görünür.</Text>
          </View>
        )}


        <View
          style={styles.mapSection}
          onLayout={(event) => {
            mapSectionY.current = event.nativeEvent.layout.y;
          }}
        >
          <Text style={styles.mapTitle}>Mağaza Konumu</Text>
          <Pressable style={({ pressed }) => [styles.mapCard, pressed && styles.mapCardPressed]} onPress={openMaps}>
            <View><Image source={{ uri: MAP_PREVIEW_IMAGE }} style={styles.mapPreviewImage} resizeMode="cover" /><View style={styles.mapBadge}><MapPinned size={14} color={TotsyColors.primary} strokeWidth={2.2} /><Text style={styles.mapBadgeText}>Konuma dokun</Text></View></View>
            <View style={styles.mapContent}>
              <Text style={styles.mapEyebrow}>Totsy Konumu</Text><Text style={styles.mapAddress}>Totsy - cafe.play.shop Altınordu</Text>
              <Text style={styles.mapAddressSub}>Konum uygulama içinde görünür. Karta dokunduğunda Google Haritalar açılır.</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: TotsyColors.background },
  content: { paddingBottom: 140 },
  heroShell: {
    marginBottom: 18,
  },
  heroCarouselScroll: {
    minHeight: HERO_MIN_HEIGHT,
  },
  heroCarouselShell: {
    minHeight: HERO_MIN_HEIGHT,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: "hidden",
    backgroundColor: "#1C1410",
    shadowColor: "#1A0F0A",
    shadowOpacity: 0.22,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 14,
  },
  heroPage: {
    minHeight: HERO_MIN_HEIGHT,
  },
  heroPageImage: {
    minHeight: HERO_MIN_HEIGHT,
    width: "100%",
    justifyContent: "flex-end",
  },
  heroPageOverlay: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 72,
    paddingBottom: 28,
    justifyContent: "flex-end",
  },
  heroPageOverlayWithDots: {
    paddingBottom: 58,
  },
  heroCopyPremium: {
    alignItems: "flex-start",
    maxWidth: 300,
  },
  heroEyebrowPremium: {
    color: "rgba(255,252,248,0.92)",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    letterSpacing: 1.6,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  heroTitlePremium: {
    color: "#FFFFFF",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginBottom: 8,
    textShadowColor: "rgba(0,0,0,0.35)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 12,
  },
  heroDescriptionPremium: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  heroCarouselHeader: {
    position: "absolute",
    top: 10,
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
    zIndex: 20,
  },
  avatarButtonPremium: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.88)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
  heroDotsWrap: {
    position: "absolute",
    bottom: 18,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 15,
  },
  heroDotsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 100,
    backgroundColor: "rgba(12,8,6,0.45)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  heroDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  heroDotActive: {
    width: 26,
    backgroundColor: "rgba(255,255,255,0.95)",
  },
  heroBannerEmptyTextPremium: {
    color: "rgba(255,255,255,0.95)",
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
    textAlign: "center",
    paddingHorizontal: 28,
  },
  heroBanner: {
    minHeight: 338,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
  },
  heroBannerImage: { minHeight: 338, justifyContent: "space-between" },
  heroBannerImageStyle: { borderBottomLeftRadius: 34, borderBottomRightRadius: 34 },
  heroBannerOverlay: { flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 26, justifyContent: "space-between" },
  heroBannerEmpty: { justifyContent: "center" },
  heroBannerEmptyText: { color: "rgba(255,255,255,0.94)", fontSize: 15, lineHeight: 24, fontWeight: "600", textAlign: "center" },
  headerActions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 12 },
  headerIconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.74)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6A4638",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  avatarButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.72)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6A4638",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarFallback: { width: "100%", height: "100%", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,249,244,0.86)" },
  avatarFallbackFemale: { backgroundColor: "rgba(255,240,242,0.86)" },
  avatarFallbackMale: { backgroundColor: "rgba(238,247,253,0.86)" },
  heroCopy: { alignItems: "flex-start", maxWidth: 286 },
  heroEyebrow: { color: TotsyColors.white, fontSize: 18, lineHeight: 22, fontWeight: "900", marginBottom: 8 },
  heroTitle: { color: TotsyColors.white, fontSize: 30, lineHeight: 36, fontWeight: "800", marginBottom: 10 },
  heroDescription: { color: "rgba(255,255,255,0.92)", fontSize: 16, lineHeight: 24, fontWeight: "500" },
  loginButton: {
    marginHorizontal: 18,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: TotsyColors.brandTileGradientStart,
    borderWidth: 1.2,
    borderColor: "rgba(90, 42, 32, 0.22)",
    shadowColor: "#6A4638",
    shadowOpacity: 0.08,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
    marginBottom: 20,
  },
  loginButtonPressed: {
    transform: [{ scale: 0.985 }],
  },
  loginButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  loginButtonText: {
    color: TotsyColors.white,
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  tilesRow: { flexDirection: "row", gap: 14, paddingHorizontal: 18, marginBottom: 26 },
  utilityCard: {
    flex: 1,
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingVertical: 22,
    borderWidth: 1.2,
    shadowColor: "#6A4638",
    shadowOpacity: 0.1,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  utilityCardPressed: {
    transform: [{ scale: 0.985 }],
  },
  brandTilePressable: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    overflow: "hidden",
    backgroundColor: TotsyColors.brandTileGradientStart,
    borderColor: "rgba(90, 42, 32, 0.22)",
    shadowOpacity: 0.08,
  },
  /** Opak gradient renkleri — alt zeminden süzülme yok. */
  brandTileGradientFill: {
    width: "100%",
    paddingHorizontal: 16,
    paddingVertical: 22,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 132,
    backgroundColor: "transparent",
  },
  brandTileIconSlot: {
    marginBottom: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTileTitle: {
    color: TotsyColors.white,
    backgroundColor: "transparent",
    fontSize: 23,
    lineHeight: 28,
    fontWeight: Platform.OS === "ios" ? "700" : "800",
    marginBottom: 6,
    letterSpacing: -0.4,
    textAlign: "center",
    width: "100%",
  },
  brandTileSubtitle: {
    color: "rgba(255,255,255,0.88)",
    backgroundColor: "transparent",
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    letterSpacing: 0.35,
    textAlign: "center",
    width: "100%",
  },
  sectionRow: { paddingHorizontal: 24, marginBottom: 16 },
  sectionTitle: { color: "#DAB092", fontSize: 22, fontWeight: "700" },
  productsRow: { flexDirection: "row", gap: 12, paddingHorizontal: 18 },
  productCard: {
    flex: 1,
    minHeight: 148,
    backgroundColor: "#FFF9F2",
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: "#EFD7C1",
    paddingHorizontal: 14,
    paddingVertical: 14,
    justifyContent: "space-between",
    shadowColor: "#6A4638",
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  productCardPressed: {
    transform: [{ scale: 0.985 }],
  },
  productImage: { width: "100%", height: 54, borderRadius: 16, marginBottom: 8 },
  productName: { color: TotsyColors.text, fontSize: 16, lineHeight: 20, fontWeight: "900" },
  productPrice: { color: "#B96F4B", backgroundColor: "#FFF0E6", alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, fontSize: 17, fontWeight: "900", marginTop: 10 },
  emptyProductsCard: {
    marginHorizontal: 18,
    backgroundColor: TotsyColors.paper,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: "#E9D3BD",
    padding: 22,
  },
  emptyProductsTitle: { fontSize: 18, fontWeight: "900", color: TotsyColors.text, marginBottom: 8 },
  emptyProductsText: { fontSize: 14, lineHeight: 22, color: TotsyColors.textMuted },
  mapSection: { paddingHorizontal: 18, marginTop: 28 },
  mapTitle: { color: TotsyColors.text, fontSize: 22, fontWeight: "800", marginBottom: 14 },
  mapCard: {
    backgroundColor: TotsyColors.paper,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: "#E9D3BD",
    overflow: "hidden",
    shadowColor: "#6A4638",
    shadowOpacity: 0.11,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  mapCardPressed: {
    transform: [{ scale: 0.985 }],
  },
  mapPreviewImage: {
    width: "100%",
    height: 194,
    backgroundColor: "#F5EEE6",
  },
  mapBadge: {
    position: "absolute",
    top: 14,
    left: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,250,245,0.92)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(228,183,148,0.55)",
  },
  mapBadgeText: {
    color: TotsyColors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  mapContent: { paddingHorizontal: 20, paddingVertical: 18 },
  mapEyebrow: { color: TotsyColors.primary, fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 },
  mapAddress: { color: TotsyColors.text, fontSize: 20, lineHeight: 27, fontWeight: "900", marginBottom: 8 },
  mapAddressSub: { color: TotsyColors.textMuted, fontSize: 14, lineHeight: 23, fontWeight: "500" },
  bottomSpacer: { height: 30 },
});







