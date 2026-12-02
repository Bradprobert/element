import type { ElementClass } from "./taxonomy";

export type Platform = "android" | "ios";
export type ThemeMode = "light" | "dark";

export interface DevicePreset {
  id: string;
  label: string;
  platform: Platform;
  width: number;
  height: number;
}

export const DEVICE_PRESETS: DevicePreset[] = [
  { id: "iphone15", label: "iPhone 15 (390x844)", platform: "ios", width: 390, height: 844 },
  { id: "iphone16pm", label: "iPhone 16 Pro Max (430x932)", platform: "ios", width: 430, height: 932 },
  { id: "pixel8", label: "Pixel 8 (412x915)", platform: "android", width: 412, height: 915 },
  { id: "android_compact", label: "Android Compact (360x800)", platform: "android", width: 360, height: 800 },
];

export const ARCHETYPES = [
  "auth_otp",
  "settings_toggles",
  "feed_cards",
  "checkout_form",
  "search_filters",
  "tabbed_analytics",
  "dropdown_survey",
  "loading_overlay",
] as const;

export type Archetype = (typeof ARCHETYPES)[number];

export interface Palette {
  bg: RGB;
  surface: RGB;
  surface2: RGB;
  border: RGB;
  ink: RGB;
  muted: RGB;
  accent: RGB;
  accentInk: RGB;
  ok: RGB;
}

export function getPalette(theme: ThemeMode, platform: Platform, variant: number): Palette {
  const accents: RGB[] =
    platform === "ios"
      ? [
          { r: 0.0, g: 0.48, b: 1.0 },
          { r: 0.35, g: 0.34, b: 0.84 },
          { r: 0.19, g: 0.82, b: 0.35 },
        ]
      : [
          { r: 0.24, g: 0.51, b: 0.96 },
          { r: 0.49, g: 0.36, b: 0.94 },
          { r: 0.06, g: 0.72, b: 0.51 },
        ];
  const accent = accents[variant % accents.length];
  if (theme === "dark") {
    return {
      bg: { r: 0.04, g: 0.06, b: 0.12 },
      surface: { r: 0.08, g: 0.11, b: 0.2 },
      surface2: { r: 0.12, g: 0.16, b: 0.28 },
      border: { r: 0.2, g: 0.26, b: 0.42 },
      ink: { r: 0.93, g: 0.95, b: 1.0 },
      muted: { r: 0.58, g: 0.64, b: 0.78 },
      accent,
      accentInk: { r: 1, g: 1, b: 1 },
      ok: { r: 0.2, g: 0.83, b: 0.6 },
    };
  }
  return {
    bg: { r: 0.96, g: 0.97, b: 0.99 },
    surface: { r: 1, g: 1, b: 1 },
    surface2: { r: 0.92, g: 0.94, b: 0.98 },
    border: { r: 0.84, g: 0.87, b: 0.93 },
    ink: { r: 0.07, g: 0.09, b: 0.16 },
    muted: { r: 0.42, g: 0.47, b: 0.58 },
    accent,
    accentInk: { r: 1, g: 1, b: 1 },
    ok: { r: 0.06, g: 0.68, b: 0.45 },
  };
}

export function tagNode(node: SceneNode, cls: ElementClass): void {
  node.setSharedPluginData("element", "class", cls);
}
