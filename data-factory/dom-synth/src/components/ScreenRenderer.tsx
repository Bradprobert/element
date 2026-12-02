import React from "react";
import { mulberry32, resolveTheme, type Archetype, type DesignSystem, type ThemeMode } from "../themes";
import { pickIconPack } from "./MultiIcon";
import { SoftKeyboard } from "./RichMedia";
import {
  BottomTabsBlock,
  ChatThreadBlock,
  FabBlock,
  FilterChipRowBlock,
  FormBlock,
  HardNegativeScreen,
  HeroMediaCardBlock,
  LoadingOverlayBlock,
  LoadingQueueBlock,
  MediaGridBlock,
  NotificationBannerBlock,
  OverlaySheetBlock,
  QuickActionGridBlock,
  SearchFilterBarBlock,
  SegmentedTabsBlock,
  SettingsListBlock,
  TopAppBarBlock,
  type BlockCtx,
  type UiClass,
} from "./ScreenBlocks";

type BlockId =
  | "segmented_tabs"
  | "search_filter"
  | "filter_chips"
  | "notification_banner"
  | "quick_actions"
  | "hero_card"
  | "media_grid"
  | "settings_list"
  | "settings_compact"
  | "form"
  | "chat_thread"
  | "loading_queue";

interface BlockSpec {
  id: BlockId;
  tier: number; // 0 = top chrome, 1 = upper-mid, 2 = core body, 3 = lower body
  estHeight: number;
  provides: readonly UiClass[];
  render: (ctx: BlockCtx) => React.ReactNode;
}

const BLOCK_CATALOG: Record<BlockId, BlockSpec> = {
  segmented_tabs: {
    id: "segmented_tabs",
    tier: 0,
    estHeight: 42,
    provides: ["tab"],
    render: (ctx) => <SegmentedTabsBlock ctx={ctx} />,
  },
  search_filter: {
    id: "search_filter",
    tier: 0,
    estHeight: 44,
    provides: ["text_input", "dropdown", "icon", "text_label"],
    render: (ctx) => <SearchFilterBarBlock ctx={ctx} />,
  },
  filter_chips: {
    id: "filter_chips",
    tier: 1,
    estHeight: 36,
    provides: ["tab", "dropdown", "icon"],
    render: (ctx) => <FilterChipRowBlock ctx={ctx} />,
  },
  notification_banner: {
    id: "notification_banner",
    tier: 1,
    estHeight: 62,
    provides: ["card", "spinner", "icon", "button", "text_label"],
    render: (ctx) => <NotificationBannerBlock ctx={ctx} />,
  },
  quick_actions: {
    id: "quick_actions",
    tier: 1,
    estHeight: 74,
    provides: ["card", "icon", "text_label"],
    render: (ctx) => <QuickActionGridBlock ctx={ctx} />,
  },
  hero_card: {
    id: "hero_card",
    tier: 2,
    estHeight: 132,
    provides: ["card", "image", "button", "text_label"],
    render: (ctx) => <HeroMediaCardBlock ctx={ctx} />,
  },
  media_grid: {
    id: "media_grid",
    tier: 2,
    estHeight: 162,
    provides: ["card", "image", "checkbox", "button", "text_label"],
    render: (ctx) => <MediaGridBlock ctx={ctx} />,
  },
  settings_list: {
    id: "settings_list",
    tier: 2,
    estHeight: 186,
    provides: ["list_item", "toggle", "dropdown", "checkbox", "radio", "icon", "text_label"],
    render: (ctx) => <SettingsListBlock ctx={ctx} compactRows={false} />,
  },
  settings_compact: {
    id: "settings_compact",
    tier: 2,
    estHeight: 136,
    provides: ["list_item", "toggle", "dropdown", "checkbox", "radio", "icon", "text_label"],
    render: (ctx) => <SettingsListBlock ctx={ctx} compactRows={true} />,
  },
  form: {
    id: "form",
    tier: 2,
    estHeight: 224,
    provides: ["card", "text_input", "dropdown", "radio", "checkbox", "toggle", "button", "icon", "text_label"],
    render: (ctx) => <FormBlock ctx={ctx} />,
  },
  chat_thread: {
    id: "chat_thread",
    tier: 2,
    estHeight: 198,
    provides: ["card", "list_item", "image", "spinner", "text_input", "button", "icon", "text_label"],
    render: (ctx) => <ChatThreadBlock ctx={ctx} />,
  },
  loading_queue: {
    id: "loading_queue",
    tier: 3,
    estHeight: 62,
    provides: ["list_item", "spinner", "button", "text_label"],
    render: (ctx) => <LoadingQueueBlock ctx={ctx} />,
  },
};

const ARCHETYPE_PRIMARY: Record<string, readonly BlockId[]> = {
  fintech_dashboard: ["hero_card", "quick_actions"],
  settings_toggles: ["settings_list", "notification_banner"],
  auth_otp: ["form", "notification_banner"],
  ecommerce_checkout: ["media_grid", "form"],
  search_filters: ["search_filter", "filter_chips", "media_grid"],
  survey_controls: ["segmented_tabs", "form"],
  social_feed: ["chat_thread", "hero_card"],
  loading_queue: ["loading_queue", "settings_compact"],
};

const PRIORITY_RARE_CLASSES: readonly UiClass[] = [
  "spinner",
  "radio",
  "checkbox",
  "toggle",
  "dropdown",
  "text_input",
  "image",
  "tab",
  "list_item",
  "card",
];

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ScreenRenderer: React.FC<{
  ds: DesignSystem;
  mode: ThemeMode;
  archetype: Archetype;
  seed: number;
}> = ({ ds, mode, archetype, seed }) => {
  const theme = resolveTheme(ds, mode, seed);
  const t = theme.tokens;
  const rng = mulberry32(seed * 48271 + archetype.length * 131 + (mode === "dark" ? 31 : 17));
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
  const iconPack = pickIconPack(ds.id, seed);

  const ctx: BlockCtx = { ds, mode, theme, iconPack, seed, rng, pick };

  if (
    archetype === "hard_negative_photo" ||
    archetype === "hard_negative_map" ||
    archetype === "hard_negative_article" ||
    archetype === "hard_negative_splash"
  ) {
    return (
      <div
        data-screen-ready="true"
        className="relative w-full h-screen flex flex-col justify-between select-none overflow-hidden"
        style={{
          background: theme.style.backdropCss,
          color: t.ink,
          fontFamily: theme.typography.fontFamily,
        }}
      >
        <div className="px-5 pt-2.5 pb-0.5 flex items-center justify-between text-[11px] font-semibold opacity-80 shrink-0">
          <span>9:41</span>
          <span>5G · 92%</span>
        </div>
        {archetype === "hard_negative_article" && <TopAppBarBlock ctx={ctx} title="Engineering Journal" />}
        <HardNegativeScreen ctx={ctx} kind={archetype} />
      </div>
    );
  }

  const showKeyboard =
    (archetype === "auth_otp" || archetype === "search_filters" || archetype === "social_feed") && rng() < 0.28;

  // Bottom tabs + overlays
  const showBottomTabs = !showKeyboard && (archetype === "auth_otp" ? rng() > 0.45 : rng() > 0.12);
  const overlayRoll = rng();
  const overlayMode: "none" | "sheet_modal" | "loading_hud" =
    showKeyboard
      ? "none"
      : archetype === "loading_queue" && overlayRoll < 0.42
        ? "loading_hud"
        : overlayRoll < 0.2
          ? "sheet_modal"
          : overlayRoll < 0.34
            ? "loading_hud"
            : "none";
  const showFab = !showKeyboard && overlayMode === "none" && rng() < 0.4;

  // Height budget tailored for smallest viewport (800px) so blocks never clip off bottom
  const densityFactor =
    theme.density.preset === "compact" ? 0.92 : theme.density.preset === "comfortable" ? 1.08 : 1.0;
  const mainBudget = (showKeyboard ? 375 : showBottomTabs ? 580 : 636) / densityFactor;

  const selectedIds: BlockId[] = [];
  const used = new Set<BlockId>();
  const covered = new Set<UiClass>(["icon", "text_label", "image"]); // Header always provides these
  if (showBottomTabs) covered.add("tab");

  let usedHeight = 0;

  const tryAdd = (id: BlockId): boolean => {
    if (used.has(id)) return false;
    // Prevent placing both full and compact settings lists on the same screen
    if (id === "settings_list" && used.has("settings_compact")) return false;
    if (id === "settings_compact" && used.has("settings_list")) return false;

    const spec = BLOCK_CATALOG[id];
    const nextHeight = usedHeight + spec.estHeight + (selectedIds.length > 0 ? theme.density.sectionGap : 0);
    if (nextHeight > mainBudget) return false;

    used.add(id);
    selectedIds.push(id);
    usedHeight = nextHeight;
    for (const c of spec.provides) covered.add(c);
    return true;
  };

  // 1. Optional top chrome shuffle (segmented tabs or search bar)
  if (rng() < 0.65) tryAdd("segmented_tabs");
  if (rng() < 0.55) tryAdd("search_filter");

  // 2. Archetype signature blocks
  const primaries = shuffleInPlace([...ARCHETYPE_PRIMARY[archetype]], rng);
  for (const id of primaries) {
    tryAdd(id);
  }

  // 3. Coverage-aware fill from remaining blocks to keep all 13 classes balanced
  const remainingPool = shuffleInPlace(
    (Object.keys(BLOCK_CATALOG) as BlockId[]).filter((id) => !used.has(id)),
    rng
  );

  // Score each candidate by how many missing rare classes it introduces + small seeded noise
  while (remainingPool.length > 0) {
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < remainingPool.length; i++) {
      const id = remainingPool[i];
      const spec = BLOCK_CATALOG[id];
      if (usedHeight + spec.estHeight + theme.density.sectionGap > mainBudget) continue;
      let missingBonus = 0;
      for (const c of PRIORITY_RARE_CLASSES) {
        if (!covered.has(c) && spec.provides.includes(c)) {
          missingBonus += c === "spinner" || c === "radio" || c === "checkbox" || c === "toggle" ? 3 : 2;
        }
      }
      const score = missingBonus + rng() * 1.4;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;
    const [chosen] = remainingPool.splice(bestIdx, 1);
    tryAdd(chosen);
  }

  // Sort loosely by tier while allowing seeded variation within tiers
  selectedIds.sort((a, b) => {
    const tierDiff = BLOCK_CATALOG[a].tier - BLOCK_CATALOG[b].tier;
    if (tierDiff !== 0) return tierDiff;
    return rng() - 0.5;
  });

  return (
    <div
      data-screen-ready="true"
      className="relative w-full h-screen flex flex-col justify-between select-none overflow-hidden"
      style={{
        background: theme.style.backdropCss,
        color: t.ink,
        fontFamily: theme.typography.fontFamily,
      }}
    >
      {/* OS Status Bar (untagged non-target chrome) */}
      <div className="px-5 pt-2.5 pb-0.5 flex items-center justify-between text-[11px] font-semibold opacity-80 shrink-0">
        <span>9:41</span>
        <div className="flex items-center gap-1.5">
          <span>5G</span>
          <div className="w-5 h-2.5 rounded-sm border border-current flex items-center p-[1px]">
            <div className="h-full w-3.5 bg-current rounded-[1px]" />
          </div>
        </div>
      </div>

      {/* Top App Bar */}
      <TopAppBarBlock ctx={ctx} />

      {/* Main Composed Layout Body */}
      <main
        className="flex-1 flex flex-col overflow-hidden"
        style={{
          padding: `4px ${theme.density.pagePaddingX}px 8px`,
          gap: `${theme.density.sectionGap}px`,
        }}
      >
        {selectedIds.map((id) => (
          <React.Fragment key={id}>{BLOCK_CATALOG[id].render(ctx)}</React.Fragment>
        ))}
      </main>

      {/* Bottom Tab Bar or OS Soft Keyboard */}
      {showKeyboard ? <SoftKeyboard platform={ds.platform} mode={mode} /> : showBottomTabs && <BottomTabsBlock ctx={ctx} />}

      {/* Optional Floating Action Button */}
      {showFab && <FabBlock ctx={ctx} hasBottomTabs={showBottomTabs} />}

      {/* Optional Overlays (marked data-overlay-surface="true" inside component for occlusion filtering) */}
      {overlayMode === "sheet_modal" && <OverlaySheetBlock ctx={ctx} />}
      {overlayMode === "loading_hud" && <LoadingOverlayBlock ctx={ctx} />}
    </div>
  );
};
