export const TotsyColors = {
  primary: "#BE5139",
  /** Mağaza / menü kutuları — görsel marka kırmızısı (terracotta). */
  brandTerracotta: "#B3432D",
  /** Terracotta üzeri krem metin / ikon. */
  brandCream: "#F2EBE1",
  /**
   * Mağaza / menü — tam opak hex (yarı saydam rgba yok: alttaki gri zeminden “beyaz kare” oluşmaz).
   */
  brandTileGradientStart: "#B87868",
  brandTileGradientEnd: "#CF9E90",
  primaryDeep: "#9F3E2D",
  primarySoft: "#F3D7C9",
  secondary: "#E6C968",
  secondarySoft: "#F7E8A7",
  blush: "#F5D9D3",
  sage: "#D7E1C3",
  /** Ana ekran / safe area arka planı (soğuk açık gri). Kartlar `card` / `paper` ile ayrı tutulur. */
  background: "#F5F6FA",
  backgroundAlt: "#FFF9F3",
  paper: "#FFFDF8",
  card: "#FFFDF8",
  text: "#342822",
  textMuted: "#7A6A61",
  textLight: "#9B8A81",
  border: "#E8DBCF",
  borderStrong: "#D7C4B7",
  success: "#6F9A63",
  successSoft: "#E4F0DF",
  warning: "#D29A4C",
  warningSoft: "#FFF1D9",
  danger: "#D77067",
  dangerSoft: "#FDE8E4",
  info: "#8EA8D8",
  infoSoft: "#E6ECFA",
  white: "#FFFFFF",
  shadow: "rgba(85, 51, 39, 0.12)",
  overlay: "rgba(76, 45, 35, 0.22)",
};

/** Etkinlik programı / kampanya gibi hero başlıklar (marka kırmızısı, kalın). */
export const screenHeroTitleTypography = {
  fontSize: 24,
  lineHeight: 30,
  fontWeight: "900" as const,
  color: TotsyColors.primary,
};
