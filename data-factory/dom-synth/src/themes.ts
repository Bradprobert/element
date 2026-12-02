import type { CSSProperties } from "react";

export type Platform = "android" | "ios";
export type ThemeMode = "light" | "dark";
export type DensityPreset = "compact" | "normal" | "comfortable";
export type StyleTreatmentId =
  | "flat-bordered"
  | "elevated-shadow"
  | "glass-frosted"
  | "neubrutal-offset"
  | "borderless-tonal"
  | "neon-glow";

export interface StyleTreatment {
  id: StyleTreatmentId;
  backdropCss: string;
  cardStyle: CSSProperties;
  rowStyle: CSSProperties;
  primaryButtonStyle: CSSProperties;
  secondaryButtonStyle: CSSProperties;
  inputStyle: CSSProperties;
  borderWidth: string;
  shadow: string;
}

export interface DesignSystem {
  id: string;
  label: string;
  platform: Platform;
  license: string;
  defaultStyle?: StyleTreatmentId;
  radiusCard: string;
  radiusBtn: string;
  radiusInput: string;
  light: ThemeTokens;
  dark: ThemeTokens;
}

export interface ThemeTokens {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  success: string;
}

export interface AccentPalette {
  id: string;
  light: Pick<ThemeTokens, "accent" | "accentInk" | "accentSoft">;
  dark: Pick<ThemeTokens, "accent" | "accentInk" | "accentSoft">;
}

export interface TypographyStack {
  id: string;
  label: string;
  fontFamily: string;
  headingWeight: number;
  letterSpacing: string;
}

export interface DensityMetrics {
  preset: DensityPreset;
  pagePaddingX: number;
  sectionGap: number;
  cardPadding: number;
  rowPaddingX: number;
  rowPaddingY: number;
  controlGap: number;
  fontScale: number;
  badgeSize: number;
}

export interface ResolvedTheme {
  tokens: ThemeTokens;
  accentId: string;
  typography: TypographyStack;
  density: DensityMetrics;
  style: StyleTreatment;
  radiusScale: number;
  radiusCard: string;
  radiusBtn: string;
  radiusInput: string;
  radiusChip: string;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DESIGN_SYSTEMS: DesignSystem[] = [
  {
    id: "material3-android",
    label: "Material 3 (Android)",
    platform: "android",
    license: "Apache-2.0",
    radiusCard: "20px",
    radiusBtn: "999px",
    radiusInput: "14px",
    light: {
      bg: "#f7f9fc",
      surface: "#ffffff",
      surfaceAlt: "#edf2fa",
      border: "#d8e0ee",
      ink: "#111827",
      muted: "#5b657a",
      accent: "#2563eb",
      accentInk: "#ffffff",
      accentSoft: "#dbeafe",
      success: "#059669",
    },
    dark: {
      bg: "#0b0f19",
      surface: "#141b2d",
      surfaceAlt: "#1c2640",
      border: "#283554",
      ink: "#f1f5f9",
      muted: "#94a3b8",
      accent: "#60a5fa",
      accentInk: "#071124",
      accentSoft: "#1e3a5f",
      success: "#34d399",
    },
  },
  {
    id: "cupertino-ios",
    label: "Cupertino iOS 18",
    platform: "ios",
    license: "Apache-2.0",
    radiusCard: "16px",
    radiusBtn: "12px",
    radiusInput: "10px",
    light: {
      bg: "#f2f2f7",
      surface: "#ffffff",
      surfaceAlt: "#e5e5ea",
      border: "#d1d1d6",
      ink: "#000000",
      muted: "#6c6c70",
      accent: "#007aff",
      accentInk: "#ffffff",
      accentSoft: "#dceeff",
      success: "#34c759",
    },
    dark: {
      bg: "#000000",
      surface: "#1c1c1e",
      surfaceAlt: "#2c2c2e",
      border: "#38383a",
      ink: "#ffffff",
      muted: "#98989f",
      accent: "#0a84ff",
      accentInk: "#ffffff",
      accentSoft: "#123458",
      success: "#30d158",
    },
  },
  {
    id: "ionic-md",
    label: "Ionic Material",
    platform: "android",
    license: "MIT",
    radiusCard: "14px",
    radiusBtn: "8px",
    radiusInput: "8px",
    light: {
      bg: "#f4f5f8",
      surface: "#ffffff",
      surfaceAlt: "#ebedf3",
      border: "#d7d8da",
      ink: "#1a1c20",
      muted: "#666b75",
      accent: "#3880ff",
      accentInk: "#ffffff",
      accentSoft: "#e0ecff",
      success: "#2dd36f",
    },
    dark: {
      bg: "#0d111a",
      surface: "#171d2b",
      surfaceAlt: "#222b3e",
      border: "#2e3952",
      ink: "#f4f5f8",
      muted: "#9aa4b8",
      accent: "#4c8dff",
      accentInk: "#ffffff",
      accentSoft: "#1b2e52",
      success: "#2fdf75",
    },
  },
  {
    id: "ionic-ios",
    label: "Ionic iOS",
    platform: "ios",
    license: "MIT",
    radiusCard: "14px",
    radiusBtn: "12px",
    radiusInput: "10px",
    light: {
      bg: "#f6f6fb",
      surface: "#ffffff",
      surfaceAlt: "#ededf5",
      border: "#dcdce6",
      ink: "#12131a",
      muted: "#6d7080",
      accent: "#5260ff",
      accentInk: "#ffffff",
      accentSoft: "#e5e7ff",
      success: "#2dd36f",
    },
    dark: {
      bg: "#090a14",
      surface: "#131526",
      surfaceAlt: "#1c2038",
      border: "#2a2f4f",
      ink: "#f8f9fc",
      muted: "#959ab5",
      accent: "#6a76ff",
      accentInk: "#ffffff",
      accentSoft: "#212654",
      success: "#34d399",
    },
  },
  {
    id: "shadcn-mobile",
    label: "shadcn Mobile",
    platform: "android",
    license: "MIT",
    radiusCard: "12px",
    radiusBtn: "8px",
    radiusInput: "8px",
    light: {
      bg: "#fafafa",
      surface: "#ffffff",
      surfaceAlt: "#f4f4f5",
      border: "#e4e4e7",
      ink: "#09090b",
      muted: "#71717a",
      accent: "#18181b",
      accentInk: "#fafafa",
      accentSoft: "#f4f4f5",
      success: "#10b981",
    },
    dark: {
      bg: "#09090b",
      surface: "#111114",
      surfaceAlt: "#1c1c21",
      border: "#27272a",
      ink: "#fafafa",
      muted: "#a1a1aa",
      accent: "#f4f4f5",
      accentInk: "#09090b",
      accentSoft: "#27272a",
      success: "#34d399",
    },
  },
  {
    id: "antd-mobile",
    label: "Ant Design Mobile",
    platform: "ios",
    license: "MIT",
    radiusCard: "12px",
    radiusBtn: "8px",
    radiusInput: "8px",
    light: {
      bg: "#f5f7fa",
      surface: "#ffffff",
      surfaceAlt: "#eef2f8",
      border: "#e5e7eb",
      ink: "#1f2937",
      muted: "#6b7280",
      accent: "#1677ff",
      accentInk: "#ffffff",
      accentSoft: "#e6f4ff",
      success: "#00b578",
    },
    dark: {
      bg: "#070b14",
      surface: "#101829",
      surfaceAlt: "#182338",
      border: "#24324f",
      ink: "#f3f4f6",
      muted: "#9ca3af",
      accent: "#3b82f6",
      accentInk: "#ffffff",
      accentSoft: "#172b4d",
      success: "#10b981",
    },
  },
  {
    id: "mui-material3",
    label: "MUI Material 3",
    platform: "android",
    license: "MIT",
    radiusCard: "18px",
    radiusBtn: "20px",
    radiusInput: "12px",
    light: {
      bg: "#f8f9fd",
      surface: "#ffffff",
      surfaceAlt: "#eef2f9",
      border: "#d9e1ef",
      ink: "#111827",
      muted: "#5c6475",
      accent: "#1976d2",
      accentInk: "#ffffff",
      accentSoft: "#e3f2fd",
      success: "#2e7d32",
    },
    dark: {
      bg: "#0b0f18",
      surface: "#131a29",
      surfaceAlt: "#1c263b",
      border: "#2a3652",
      ink: "#f8fafc",
      muted: "#94a3b8",
      accent: "#90caf9",
      accentInk: "#071426",
      accentSoft: "#172e4d",
      success: "#66bb6a",
    },
  },
  {
    id: "antd-mobile-real",
    label: "AntD Mobile Real",
    platform: "ios",
    license: "MIT",
    radiusCard: "14px",
    radiusBtn: "8px",
    radiusInput: "8px",
    light: {
      bg: "#f5f7fa",
      surface: "#ffffff",
      surfaceAlt: "#edf1f7",
      border: "#e2e8f0",
      ink: "#1e293b",
      muted: "#64748b",
      accent: "#1677ff",
      accentInk: "#ffffff",
      accentSoft: "#e6f4ff",
      success: "#00b578",
    },
    dark: {
      bg: "#080c14",
      surface: "#111827",
      surfaceAlt: "#1b2436",
      border: "#29354d",
      ink: "#f1f5f9",
      muted: "#94a3b8",
      accent: "#4096ff",
      accentInk: "#ffffff",
      accentSoft: "#152b4f",
      success: "#10b981",
    },
  },
  {
    id: "glass-aurora",
    label: "Glass Aurora",
    platform: "ios",
    license: "Apache-2.0",
    defaultStyle: "glass-frosted",
    radiusCard: "22px",
    radiusBtn: "16px",
    radiusInput: "14px",
    light: {
      bg: "#e6f0ff",
      surface: "rgba(255, 255, 255, 0.72)",
      surfaceAlt: "rgba(241, 246, 255, 0.78)",
      border: "rgba(255, 255, 255, 0.85)",
      ink: "#0f172a",
      muted: "#475569",
      accent: "#6366f1",
      accentInk: "#ffffff",
      accentSoft: "rgba(99, 102, 241, 0.16)",
      success: "#059669",
    },
    dark: {
      bg: "#090d1f",
      surface: "rgba(18, 25, 48, 0.72)",
      surfaceAlt: "rgba(28, 38, 72, 0.75)",
      border: "rgba(148, 163, 184, 0.28)",
      ink: "#f8fafc",
      muted: "#cbd5e1",
      accent: "#38bdf8",
      accentInk: "#082f49",
      accentSoft: "rgba(56, 189, 248, 0.18)",
      success: "#34d399",
    },
  },
  {
    id: "neubrutal-pop",
    label: "Neubrutal Pop",
    platform: "android",
    license: "Apache-2.0",
    defaultStyle: "neubrutal-offset",
    radiusCard: "8px",
    radiusBtn: "6px",
    radiusInput: "6px",
    light: {
      bg: "#fff7dc",
      surface: "#ffffff",
      surfaceAlt: "#fef08a",
      border: "#111827",
      ink: "#111827",
      muted: "#374151",
      accent: "#ff5a36",
      accentInk: "#ffffff",
      accentSoft: "#fed7aa",
      success: "#16a34a",
    },
    dark: {
      bg: "#12131a",
      surface: "#1e202c",
      surfaceAlt: "#2b2e3f",
      border: "#fde047",
      ink: "#fefce8",
      muted: "#d4d4d8",
      accent: "#fde047",
      accentInk: "#111827",
      accentSoft: "#423a12",
      success: "#4ade80",
    },
  },
  {
    id: "warm-editorial",
    label: "Warm Editorial",
    platform: "ios",
    license: "Apache-2.0",
    defaultStyle: "borderless-tonal",
    radiusCard: "12px",
    radiusBtn: "8px",
    radiusInput: "8px",
    light: {
      bg: "#f7f3eb",
      surface: "#fffdf9",
      surfaceAlt: "#ede5d7",
      border: "#dfd4c1",
      ink: "#231c15",
      muted: "#6b5e50",
      accent: "#9f3e2a",
      accentInk: "#fffaf5",
      accentSoft: "#f3dfd8",
      success: "#3f6212",
    },
    dark: {
      bg: "#171310",
      surface: "#221c17",
      surfaceAlt: "#2e261f",
      border: "#44382e",
      ink: "#f5efe6",
      muted: "#b8aa99",
      accent: "#e07a5f",
      accentInk: "#1b110d",
      accentSoft: "#3d241c",
      success: "#a3e635",
    },
  },
  {
    id: "cyber-neon",
    label: "Cyber Neon",
    platform: "android",
    license: "Apache-2.0",
    defaultStyle: "neon-glow",
    radiusCard: "10px",
    radiusBtn: "8px",
    radiusInput: "8px",
    light: {
      bg: "#eef6ff",
      surface: "#ffffff",
      surfaceAlt: "#e0efff",
      border: "#38bdf8",
      ink: "#09152b",
      muted: "#3b5278",
      accent: "#0284c7",
      accentInk: "#ffffff",
      accentSoft: "#dbeafe",
      success: "#059669",
    },
    dark: {
      bg: "#050712",
      surface: "#0c1224",
      surfaceAlt: "#131c36",
      border: "#22d3ee",
      ink: "#ecfeff",
      muted: "#94a3b8",
      accent: "#06b6d4",
      accentInk: "#041e27",
      accentSoft: "#113245",
      success: "#2dd4bf",
    },
  },
  {
    id: "pastel-wellness",
    label: "Pastel Wellness",
    platform: "ios",
    license: "Apache-2.0",
    defaultStyle: "elevated-shadow",
    radiusCard: "24px",
    radiusBtn: "999px",
    radiusInput: "16px",
    light: {
      bg: "#f3f7f4",
      surface: "#ffffff",
      surfaceAlt: "#e7f0ea",
      border: "#d5e4da",
      ink: "#1c2b24",
      muted: "#587064",
      accent: "#2f855a",
      accentInk: "#ffffff",
      accentSoft: "#d8f3dc",
      success: "#2b6cb0",
    },
    dark: {
      bg: "#0f1714",
      surface: "#17231e",
      surfaceAlt: "#203029",
      border: "#2e443b",
      ink: "#ecf5ef",
      muted: "#9bb3a5",
      accent: "#68d391",
      accentInk: "#0d2217",
      accentSoft: "#1d3b2c",
      success: "#63b3ed",
    },
  },
  {
    id: "high-contrast-mono",
    label: "High-Contrast Mono",
    platform: "android",
    license: "Apache-2.0",
    defaultStyle: "flat-bordered",
    radiusCard: "0px",
    radiusBtn: "0px",
    radiusInput: "0px",
    light: {
      bg: "#ffffff",
      surface: "#ffffff",
      surfaceAlt: "#f2f2f2",
      border: "#000000",
      ink: "#000000",
      muted: "#333333",
      accent: "#000000",
      accentInk: "#ffffff",
      accentSoft: "#e5e5e5",
      success: "#14532d",
    },
    dark: {
      bg: "#000000",
      surface: "#0a0a0a",
      surfaceAlt: "#1a1a1a",
      border: "#ffffff",
      ink: "#ffffff",
      muted: "#d4d4d4",
      accent: "#ffffff",
      accentInk: "#000000",
      accentSoft: "#262626",
      success: "#86efac",
    },
  },
];

export const ACCENT_PALETTES: AccentPalette[] = [
  {
    id: "cobalt",
    light: { accent: "#2563eb", accentInk: "#ffffff", accentSoft: "#dbeafe" },
    dark: { accent: "#60a5fa", accentInk: "#08142b", accentSoft: "#1d365c" },
  },
  {
    id: "emerald",
    light: { accent: "#059669", accentInk: "#ffffff", accentSoft: "#d1fae5" },
    dark: { accent: "#34d399", accentInk: "#04261a", accentSoft: "#123c2f" },
  },
  {
    id: "violet",
    light: { accent: "#7c3aed", accentInk: "#ffffff", accentSoft: "#ede9fe" },
    dark: { accent: "#a78bfa", accentInk: "#170b33", accentSoft: "#2e1f5e" },
  },
  {
    id: "rose",
    light: { accent: "#e11d48", accentInk: "#ffffff", accentSoft: "#ffe4e6" },
    dark: { accent: "#fb7185", accentInk: "#2b0711", accentSoft: "#4d1726" },
  },
  {
    id: "amber",
    light: { accent: "#d97706", accentInk: "#ffffff", accentSoft: "#fef3c7" },
    dark: { accent: "#fbbf24", accentInk: "#261603", accentSoft: "#4a310b" },
  },
  {
    id: "teal",
    light: { accent: "#0d9488", accentInk: "#ffffff", accentSoft: "#ccfbf1" },
    dark: { accent: "#2dd4bf", accentInk: "#052623", accentSoft: "#133f3b" },
  },
  {
    id: "indigo",
    light: { accent: "#4f46e5", accentInk: "#ffffff", accentSoft: "#e0e7ff" },
    dark: { accent: "#818cf8", accentInk: "#0d0f36", accentSoft: "#232863" },
  },
  {
    id: "orange",
    light: { accent: "#ea580c", accentInk: "#ffffff", accentSoft: "#ffedd5" },
    dark: { accent: "#fb923c", accentInk: "#291003", accentSoft: "#4f250e" },
  },
];

export const TYPOGRAPHY_STACKS: TypographyStack[] = [
  {
    id: "sf-system",
    label: "System UI",
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif',
    headingWeight: 700,
    letterSpacing: "-0.015em",
  },
  {
    id: "geometric-sans",
    label: "Geometric Sans",
    fontFamily: '"Avenir Next", "Plus Jakarta Sans", "Montserrat", "Helvetica Neue", sans-serif',
    headingWeight: 700,
    letterSpacing: "-0.01em",
  },
  {
    id: "humanist-sans",
    label: "Humanist Sans",
    fontFamily: '"Roboto", "Segoe UI", "Noto Sans", "Liberation Sans", sans-serif',
    headingWeight: 600,
    letterSpacing: "0em",
  },
  {
    id: "rounded-ui",
    label: "Rounded UI",
    fontFamily: '"SF Pro Rounded", "Hiragino Maru Gothic ProN", "Quicksand", system-ui, sans-serif',
    headingWeight: 700,
    letterSpacing: "-0.005em",
  },
  {
    id: "tech-grotesque",
    label: "Tech Grotesque",
    fontFamily: '"Helvetica Neue", "Inter", "Arial", sans-serif',
    headingWeight: 800,
    letterSpacing: "-0.02em",
  },
  {
    id: "editorial-serif",
    label: "Editorial Serif",
    fontFamily: '"Georgia", "Iowan Old Style", "Times New Roman", serif',
    headingWeight: 700,
    letterSpacing: "-0.01em",
  },
  {
    id: "mono-hud",
    label: "Mono HUD",
    fontFamily: '"JetBrains Mono", "SF Mono", "Menlo", monospace',
    headingWeight: 700,
    letterSpacing: "0.01em",
  },
];

export const DENSITY_PRESETS: Record<DensityPreset, DensityMetrics> = {
  compact: {
    preset: "compact",
    pagePaddingX: 12,
    sectionGap: 8,
    cardPadding: 10,
    rowPaddingX: 10,
    rowPaddingY: 7,
    controlGap: 6,
    fontScale: 0.93,
    badgeSize: 28,
  },
  normal: {
    preset: "normal",
    pagePaddingX: 16,
    sectionGap: 12,
    cardPadding: 13,
    rowPaddingX: 12,
    rowPaddingY: 9,
    controlGap: 8,
    fontScale: 1.0,
    badgeSize: 32,
  },
  comfortable: {
    preset: "comfortable",
    pagePaddingX: 18,
    sectionGap: 14,
    cardPadding: 15,
    rowPaddingX: 14,
    rowPaddingY: 11,
    controlGap: 10,
    fontScale: 1.04,
    badgeSize: 36,
  },
};

export const RADIUS_MULTIPLIERS = [0.5, 0.75, 1.0, 1.25, 1.5] as const;

function scaleRadius(pxStr: string, multiplier: number): string {
  const num = Number.parseFloat(pxStr);
  if (Number.isNaN(num)) return pxStr;
  if (num === 0) return "0px";
  if (num >= 900) return pxStr; // preserve pill radii
  const scaled = Math.max(2, Math.round(num * multiplier));
  return `${scaled}px`;
}

const STYLE_TREATMENTS: readonly StyleTreatmentId[] = [
  "flat-bordered",
  "elevated-shadow",
  "glass-frosted",
  "neubrutal-offset",
  "borderless-tonal",
  "neon-glow",
] as const;

const CUSTOM_THEME_IDS = new Set([
  "glass-aurora",
  "neubrutal-pop",
  "warm-editorial",
  "cyber-neon",
  "pastel-wellness",
  "high-contrast-mono",
]);

function buildStyleTreatment(
  ds: DesignSystem,
  mode: ThemeMode,
  tokens: ThemeTokens,
  rng: () => number,
): StyleTreatment {
  const pickRandom = () => STYLE_TREATMENTS[Math.floor(rng() * STYLE_TREATMENTS.length)];
  const id: StyleTreatmentId = ds.defaultStyle
    ? rng() < 0.78
      ? ds.defaultStyle
      : pickRandom()
    : rng() < 0.28
      ? pickRandom()
      : ds.id === "cupertino-ios" || ds.id === "shadcn-mobile"
        ? "flat-bordered"
        : "elevated-shadow";

  const isDark = mode === "dark";
  const borderColor = id === "neubrutal-offset" || ds.id === "high-contrast-mono" ? tokens.ink : tokens.border;

  switch (id) {
    case "glass-frosted": {
      const backdropCss = isDark
        ? `radial-gradient(circle at 15% 12%, ${tokens.accentSoft}, transparent 45%), radial-gradient(circle at 88% 82%, rgba(168, 85, 247, 0.28), transparent 48%), linear-gradient(160deg, #070b19 0%, #111936 55%, #091326 100%)`
        : `radial-gradient(circle at 15% 10%, ${tokens.accentSoft}, transparent 46%), radial-gradient(circle at 85% 80%, rgba(236, 72, 153, 0.16), transparent 48%), linear-gradient(155deg, #e0ecff 0%, #f5f3ff 52%, #e6fffa 100%)`;
      const glassSurface = isDark ? "rgba(18, 25, 48, 0.70)" : "rgba(255, 255, 255, 0.74)";
      const glassAlt = isDark ? "rgba(30, 41, 74, 0.74)" : "rgba(248, 250, 255, 0.80)";
      const glassBorder = isDark ? "1px solid rgba(255, 255, 255, 0.18)" : "1px solid rgba(255, 255, 255, 0.90)";
      const glassShadow = isDark
        ? "0 8px 24px rgba(0, 0, 0, 0.36)"
        : "0 8px 24px rgba(31, 41, 55, 0.08)";
      return {
        id,
        backdropCss,
        borderWidth: "1px",
        shadow: glassShadow,
        cardStyle: {
          backgroundColor: glassSurface,
          border: glassBorder,
          boxShadow: glassShadow,
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
        },
        rowStyle: {
          backgroundColor: glassAlt,
          border: glassBorder,
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
        },
        primaryButtonStyle: {
          backgroundColor: tokens.accent,
          color: tokens.accentInk,
          border: "1px solid rgba(255, 255, 255, 0.28)",
          boxShadow: `0 6px 16px ${tokens.accentSoft}`,
        },
        secondaryButtonStyle: {
          backgroundColor: glassAlt,
          color: tokens.ink,
          border: glassBorder,
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
        },
        inputStyle: {
          backgroundColor: glassAlt,
          color: tokens.ink,
          border: glassBorder,
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
        },
      };
    }

    case "neubrutal-offset": {
      const shadow = `3px 3px 0px ${tokens.ink}`;
      const rowShadow = `2px 2px 0px ${tokens.ink}`;
      return {
        id,
        backdropCss: tokens.bg,
        borderWidth: "2px",
        shadow,
        cardStyle: {
          backgroundColor: tokens.surface,
          border: `2px solid ${tokens.ink}`,
          boxShadow: shadow,
        },
        rowStyle: {
          backgroundColor: tokens.surfaceAlt,
          border: `1.5px solid ${tokens.ink}`,
          boxShadow: rowShadow,
        },
        primaryButtonStyle: {
          backgroundColor: tokens.accent,
          color: tokens.accentInk,
          border: `2px solid ${tokens.ink}`,
          boxShadow: rowShadow,
        },
        secondaryButtonStyle: {
          backgroundColor: tokens.surface,
          color: tokens.ink,
          border: `2px solid ${tokens.ink}`,
          boxShadow: rowShadow,
        },
        inputStyle: {
          backgroundColor: tokens.surface,
          color: tokens.ink,
          border: `2px solid ${tokens.ink}`,
          boxShadow: rowShadow,
        },
      };
    }

    case "borderless-tonal": {
      return {
        id,
        backdropCss: tokens.bg,
        borderWidth: "0px",
        shadow: "none",
        cardStyle: {
          backgroundColor: tokens.surface,
          border: "1px solid transparent",
          boxShadow: isDark
            ? "0 2px 8px rgba(0, 0, 0, 0.25)"
            : "0 2px 10px rgba(35, 28, 21, 0.04)",
        },
        rowStyle: {
          backgroundColor: tokens.surfaceAlt,
          border: "1px solid transparent",
        },
        primaryButtonStyle: {
          backgroundColor: tokens.accent,
          color: tokens.accentInk,
          border: "1px solid transparent",
          boxShadow: "none",
        },
        secondaryButtonStyle: {
          backgroundColor: tokens.surfaceAlt,
          color: tokens.ink,
          border: "1px solid transparent",
        },
        inputStyle: {
          backgroundColor: tokens.surfaceAlt,
          color: tokens.ink,
          border: "1px solid transparent",
        },
      };
    }

    case "neon-glow": {
      const glow = isDark
        ? `0 0 14px ${tokens.accentSoft}, 0 0 1px ${tokens.accent}`
        : `0 4px 14px ${tokens.accentSoft}`;
      const backdropCss = isDark
        ? `radial-gradient(circle at 80% 10%, ${tokens.accentSoft}, transparent 42%), linear-gradient(180deg, ${tokens.bg} 0%, #090e20 100%)`
        : `linear-gradient(180deg, ${tokens.bg} 0%, ${tokens.surfaceAlt} 100%)`;
      return {
        id,
        backdropCss,
        borderWidth: "1px",
        shadow: glow,
        cardStyle: {
          backgroundColor: tokens.surface,
          border: `1px solid ${tokens.accent}`,
          boxShadow: glow,
        },
        rowStyle: {
          backgroundColor: tokens.surfaceAlt,
          border: `1px solid ${tokens.border}`,
        },
        primaryButtonStyle: {
          backgroundColor: tokens.accent,
          color: tokens.accentInk,
          border: `1px solid ${tokens.accent}`,
          boxShadow: glow,
        },
        secondaryButtonStyle: {
          backgroundColor: tokens.surfaceAlt,
          color: tokens.accent,
          border: `1px solid ${tokens.accent}`,
        },
        inputStyle: {
          backgroundColor: tokens.surfaceAlt,
          color: tokens.ink,
          border: `1px solid ${tokens.accent}`,
        },
      };
    }

    case "elevated-shadow": {
      const shadow = isDark
        ? "0 8px 22px rgba(0, 0, 0, 0.42)"
        : "0 6px 18px rgba(15, 23, 42, 0.08)";
      const backdropCss = isDark
        ? `linear-gradient(180deg, ${tokens.bg} 0%, ${tokens.surfaceAlt} 100%)`
        : `linear-gradient(180deg, ${tokens.bg} 0%, ${tokens.surfaceAlt} 100%)`;
      return {
        id,
        backdropCss,
        borderWidth: "1px",
        shadow,
        cardStyle: {
          backgroundColor: tokens.surface,
          border: `1px solid ${tokens.border}`,
          boxShadow: shadow,
        },
        rowStyle: {
          backgroundColor: tokens.surfaceAlt,
          border: `1px solid ${tokens.border}`,
        },
        primaryButtonStyle: {
          backgroundColor: tokens.accent,
          color: tokens.accentInk,
          border: "1px solid transparent",
          boxShadow: isDark
            ? "0 4px 12px rgba(0, 0, 0, 0.35)"
            : "0 4px 12px rgba(15, 23, 42, 0.12)",
        },
        secondaryButtonStyle: {
          backgroundColor: tokens.surface,
          color: tokens.ink,
          border: `1px solid ${tokens.border}`,
          boxShadow: isDark
            ? "0 2px 6px rgba(0, 0, 0, 0.25)"
            : "0 2px 6px rgba(15, 23, 42, 0.05)",
        },
        inputStyle: {
          backgroundColor: tokens.surface,
          color: tokens.ink,
          border: `1px solid ${tokens.border}`,
        },
      };
    }

    case "flat-bordered":
    default: {
      const bw = ds.id === "high-contrast-mono" ? "2px" : "1px";
      return {
        id: "flat-bordered",
        backdropCss: tokens.bg,
        borderWidth: bw,
        shadow: "none",
        cardStyle: {
          backgroundColor: tokens.surface,
          border: `${bw} solid ${borderColor}`,
          boxShadow: "none",
        },
        rowStyle: {
          backgroundColor: tokens.surfaceAlt,
          border: `${bw} solid ${borderColor}`,
        },
        primaryButtonStyle: {
          backgroundColor: tokens.accent,
          color: tokens.accentInk,
          border: `${bw} solid ${borderColor}`,
          boxShadow: "none",
        },
        secondaryButtonStyle: {
          backgroundColor: tokens.surfaceAlt,
          color: tokens.ink,
          border: `${bw} solid ${borderColor}`,
        },
        inputStyle: {
          backgroundColor: tokens.surfaceAlt,
          color: tokens.ink,
          border: `${bw} solid ${borderColor}`,
        },
      };
    }
  }
}

/**
 * Deterministically derives a varied theme configuration (accent palette,
 * typography stack, border-radius scale multiplier, density preset, and style treatment)
 * from the base DesignSystem, ThemeMode, and numeric seed.
 */
export function resolveTheme(ds: DesignSystem, mode: ThemeMode, seed: number): ResolvedTheme {
  const rng = mulberry32(seed * 2654435761 + ds.id.length * 97 + (mode === "dark" ? 13 : 7));
  const baseTokens = mode === "dark" ? ds.dark : ds.light;

  // Preserve native palette more often for signature custom themes and shadcn monochrome
  const keepNativeChance = CUSTOM_THEME_IDS.has(ds.id)
    ? ds.id === "high-contrast-mono"
      ? 0.85
      : 0.65
    : ds.id === "shadcn-mobile"
      ? 0.35
      : 0.22;
  let tokens: ThemeTokens;
  let accentId: string;
  if (rng() < keepNativeChance) {
    tokens = { ...baseTokens };
    accentId = "native";
  } else {
    const palette = ACCENT_PALETTES[Math.floor(rng() * ACCENT_PALETTES.length)];
    const accentSet = mode === "dark" ? palette.dark : palette.light;
    tokens = {
      ...baseTokens,
      accent: accentSet.accent,
      accentInk: accentSet.accentInk,
      accentSoft: accentSet.accentSoft,
    };
    accentId = palette.id;
  }

  let typography = TYPOGRAPHY_STACKS[Math.floor(rng() * TYPOGRAPHY_STACKS.length)];
  if (ds.id === "warm-editorial" && rng() < 0.6) {
    typography = TYPOGRAPHY_STACKS.find((t) => t.id === "editorial-serif") ?? typography;
  } else if ((ds.id === "cyber-neon" || ds.id === "high-contrast-mono") && rng() < 0.5) {
    typography = TYPOGRAPHY_STACKS.find((t) => t.id === "mono-hud") ?? typography;
  }

  const densityKeys: DensityPreset[] = ["compact", "normal", "comfortable"];
  const densityKey = densityKeys[Math.floor(rng() * densityKeys.length)];
  const density = DENSITY_PRESETS[densityKey];
  const radiusScale = RADIUS_MULTIPLIERS[Math.floor(rng() * RADIUS_MULTIPLIERS.length)];
  const style = buildStyleTreatment(ds, mode, tokens, rng);

  return {
    tokens,
    accentId,
    typography,
    density,
    style,
    radiusScale,
    radiusCard: scaleRadius(ds.radiusCard, radiusScale),
    radiusBtn: scaleRadius(ds.radiusBtn, radiusScale),
    radiusInput: scaleRadius(ds.radiusInput, radiusScale),
    radiusChip: ds.id === "high-contrast-mono"
      ? "0px"
      : ds.platform === "ios"
        ? scaleRadius("10px", radiusScale)
        : "999px",
  };
}

export const ARCHETYPES = [
  "fintech_dashboard",
  "settings_toggles",
  "auth_otp",
  "ecommerce_checkout",
  "search_filters",
  "survey_controls",
  "social_feed",
  "loading_queue",
  "hard_negative_photo",
  "hard_negative_map",
  "hard_negative_article",
  "hard_negative_splash",
] as const;

export type Archetype = (typeof ARCHETYPES)[number];
