import React from "react";
import * as RadixCheckbox from "@radix-ui/react-checkbox";
import * as RadixSwitch from "@radix-ui/react-switch";
import {
  ArrowLeft,
  Bell,
  Camera,
  Check,
  ChevronDown,
  Compass,
  CreditCard,
  Download,
  Globe,
  Home,
  Lock,
  Mail,
  Menu,
  Mic,
  Paperclip,
  Plus,
  Search,
  Send,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  User,
  Wallet,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import type { DesignSystem, ResolvedTheme, ThemeMode } from "../themes";
import { MultiIcon, type IconPack, type SemanticIcon } from "./MultiIcon";
import { RichMedia, type MediaKind } from "./RichMedia";

export type UiClass =
  | "button"
  | "text_input"
  | "checkbox"
  | "radio"
  | "toggle"
  | "icon"
  | "text_label"
  | "image"
  | "tab"
  | "list_item"
  | "card"
  | "dropdown"
  | "spinner";

export interface BlockCtx {
  ds: DesignSystem;
  mode: ThemeMode;
  theme: ResolvedTheme;
  iconPack: IconPack;
  seed: number;
  rng: () => number;
  pick: <T>(arr: readonly T[]) => T;
}

const MEDIA_KINDS: MediaKind[] = ["photo_bokeh", "street_map", "candlestick", "product_shot", "landscape"];

export function SvgArt({
  accent,
  seed,
  variant,
}: {
  accent: string;
  accentSoft: string;
  seed: number;
  variant?: number;
}) {
  const kind = MEDIA_KINDS[Math.abs((variant ?? seed)) % MEDIA_KINDS.length];
  return <RichMedia seed={seed} accent={accent} dark={seed % 2 === 0} kind={kind} width={280} height={160} />;
}

export function AvatarArt({ seed, accent }: { seed: number; accent: string }) {
  return <RichMedia seed={seed} accent={accent} dark={seed % 2 === 0} kind="avatar" width={72} height={72} />;
}

/* -------------------------------------------------------------------------- */
/* Reusable Atomic UI Primitives                                              */
/* -------------------------------------------------------------------------- */

function CheckboxControl({ checked, ctx }: { checked: boolean; ctx: BlockCtx }) {
  const t = ctx.theme.tokens;
  if (ctx.ds.id === "shadcn-mobile") {
    return (
      <RadixCheckbox.Root
        data-ui-class="checkbox"
        checked={checked}
        className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
        style={{
          background: checked ? t.accent : t.surfaceAlt,
          border: `1.5px solid ${checked ? t.accent : t.border}`,
          color: t.accentInk,
        }}
      >
        <RadixCheckbox.Indicator>
          <MultiIcon name="check" pack={ctx.iconPack} size={13} />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
    );
  }
  return (
    <div
      data-ui-class="checkbox"
      role="checkbox"
      aria-checked={checked}
      className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
      style={{
        background: checked ? t.accent : t.surfaceAlt,
        border: `1.5px solid ${checked ? t.accent : t.border}`,
        color: t.accentInk,
      }}
    >
      {checked && <MultiIcon name="check" pack={ctx.iconPack} size={13} />}
    </div>
  );
}

function RadioControl({ selected, ctx }: { selected: boolean; ctx: BlockCtx }) {
  const t = ctx.theme.tokens;
  return (
    <div
      data-ui-class="radio"
      role="radio"
      aria-checked={selected}
      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
      style={{
        border: `2px solid ${selected ? t.accent : t.border}`,
        background: t.surface,
      }}
    >
      {selected && <div className="w-2.5 h-2.5 rounded-full" style={{ background: t.accent }} />}
    </div>
  );
}

function ToggleControl({ on, ctx }: { on: boolean; ctx: BlockCtx }) {
  const t = ctx.theme.tokens;
  const trackBg = on ? (ctx.rng() > 0.4 ? t.success : t.accent) : t.border;
  if (ctx.ds.id === "shadcn-mobile") {
    return (
      <RadixSwitch.Root
        data-ui-class="toggle"
        checked={on}
        className="w-11 h-6 rounded-full p-0.5 flex items-center shrink-0"
        style={{ background: trackBg, justifyContent: on ? "flex-end" : "flex-start" }}
      >
        <RadixSwitch.Thumb className="w-5 h-5 rounded-full bg-white shadow block" />
      </RadixSwitch.Root>
    );
  }
  return (
    <div
      data-ui-class="toggle"
      role="switch"
      aria-checked={on}
      className="w-11 h-6 rounded-full p-0.5 flex items-center shrink-0"
      style={{
        background: trackBg,
        justifyContent: on ? "flex-end" : "flex-start",
      }}
    >
      <div className="w-5 h-5 rounded-full bg-white shadow" />
    </div>
  );
}

function SpinnerControl({ ctx, size = 22 }: { ctx: BlockCtx; size?: number }) {
  const t = ctx.theme.tokens;
  return (
    <div
      data-ui-class="spinner"
      role="progressbar"
      className="rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        border: `2.5px solid ${t.border}`,
        borderTopColor: t.accent,
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 15 Distinct Mobile UI Blocks                                               */
/* -------------------------------------------------------------------------- */

const APP_TITLES = [
  "Nova Wallet",
  "Pulse Health",
  "Orbit Cloud",
  "Atlas Transit",
  "Kinetix Store",
  "Veloce Pay",
  "Threadly Chat",
  "Privacy Guard",
];

// 1. Top App Bar
export function TopAppBarBlock({ ctx, title }: { ctx: BlockCtx; title?: string }) {
  const { theme, ds, mode, seed, pick } = ctx;
  const t = theme.tokens;
  const variant = seed % 3;
  const displayTitle = title ?? pick(APP_TITLES);
  const badgeSz = theme.density.badgeSize;

  return (
    <header
      className="flex items-center justify-between gap-2 shrink-0"
      style={{ padding: `6px ${theme.density.pagePaddingX}px` }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          data-ui-class="icon"
          className="flex items-center justify-center rounded-full shrink-0"
          style={{
            width: badgeSz + 2,
            height: badgeSz + 2,
            background: t.surfaceAlt,
            border: `1px solid ${t.border}`,
          }}
        >
          <MultiIcon name={variant === 0 ? "back" : variant === 1 ? "menu" : "compass"} pack={ctx.iconPack} size={16} />
        </div>
        <div className="min-w-0">
          <div
            data-ui-class="text_label"
            className="truncate leading-tight"
            style={{
              fontSize: `${Math.round(16 * theme.density.fontScale)}px`,
              fontWeight: theme.typography.headingWeight,
              letterSpacing: theme.typography.letterSpacing,
            }}
          >
            {displayTitle}
          </div>
          {variant !== 2 && (
            <div data-ui-class="text_label" className="text-[11px] truncate" style={{ color: t.muted }}>
              {ds.label} · {mode}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {variant === 2 ? (
          <div
            data-ui-class="button"
            className="px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
            style={{ background: t.accentSoft, color: t.accent, borderRadius: theme.radiusBtn }}
          >
            <Zap className="w-3 h-3" />
            <span>Sync</span>
          </div>
        ) : (
          <div
            data-ui-class="icon"
            className="flex items-center justify-center rounded-full"
            style={{
              width: badgeSz + 2,
              height: badgeSz + 2,
              background: t.surfaceAlt,
              border: `1px solid ${t.border}`,
            }}
          >
            <Bell className="w-4 h-4" />
          </div>
        )}
        <div
          data-ui-class="image"
          className="rounded-full overflow-hidden shrink-0"
          style={{
            width: badgeSz + 2,
            height: badgeSz + 2,
            border: `1.5px solid ${t.accent}`,
          }}
        >
          <AvatarArt seed={seed + 3} accent={t.accent} />
        </div>
      </div>
    </header>
  );
}

// 2. Segmented Tabs
export function SegmentedTabsBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, ds, seed } = ctx;
  const t = theme.tokens;
  const sets = [
    ["Overview", "Activity", "Controls"],
    ["All Items", "Saved", "Shared"],
    ["Daily", "Weekly", "Monthly"],
    ["For You", "Following", "Trending"],
  ];
  const labels = sets[seed % sets.length];
  const activeIdx = seed % labels.length;
  const isUnderline = ds.platform === "android" && seed % 2 === 1;

  if (isUnderline) {
    return (
      <div
        className="grid grid-cols-3 gap-1 shrink-0"
        style={{ borderBottom: `1px solid ${t.border}` }}
      >
        {labels.map((tab, idx) => (
          <div
            key={tab}
            data-ui-class="tab"
            role="tab"
            className="py-2 text-center text-[12px] font-semibold"
            style={{
              color: idx === activeIdx ? t.accent : t.muted,
              borderBottom: idx === activeIdx ? `2.5px solid ${t.accent}` : "2.5px solid transparent",
            }}
          >
            {tab}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-3 gap-1 p-1 shrink-0"
      style={{
        background: t.surfaceAlt,
        borderRadius: theme.radiusInput,
        border: `1px solid ${t.border}`,
      }}
    >
      {labels.map((tab, idx) => (
        <div
          key={tab}
          data-ui-class="tab"
          role="tab"
          className="py-1.5 px-2 text-center text-[12px] font-semibold"
          style={{
            background: idx === activeIdx ? t.surface : "transparent",
            color: idx === activeIdx ? t.accent : t.muted,
            borderRadius: theme.radiusBtn === "999px" ? "999px" : theme.radiusInput,
          }}
        >
          {tab}
        </div>
      ))}
    </div>
  );
}

// 3. Search + Filter Bar
export function SearchFilterBarBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, pick } = ctx;
  const t = theme.tokens;
  const placeholders = [
    "Search workspace, flows...",
    "Find products or SKUs...",
    "Search contacts & threads...",
    "Filter metrics & logs...",
  ];
  const sortOptions = ["Top Rated", "Newest", "Price Low", "Active"];

  return (
    <div className="flex items-center gap-2 shrink-0">
      <div
        data-ui-class="text_input"
        className="flex-1 flex items-center gap-2 px-3 py-2 min-w-0"
        style={{
          ...theme.style.inputStyle,
          borderRadius: theme.radiusInput,
        }}
      >
        <span data-ui-class="icon" className="inline-flex shrink-0">
          <Search className="w-4 h-4" style={{ color: t.muted }} />
        </span>
        <span data-ui-class="text_label" className="text-[12px] truncate flex-1" style={{ color: t.muted }}>
          {pick(placeholders)}
        </span>
        <span data-ui-class="icon" className="inline-flex shrink-0">
          <Mic className="w-3.5 h-3.5" style={{ color: t.muted }} />
        </span>
      </div>
      <div
        data-ui-class="dropdown"
        className="px-2.5 py-2 flex items-center gap-1 text-[11px] font-semibold shrink-0"
        style={{
          ...theme.style.inputStyle,
          borderRadius: theme.radiusInput,
          color: t.ink,
        }}
      >
        <span>{pick(sortOptions)}</span>
        <ChevronDown className="w-3.5 h-3.5" style={{ color: t.muted }} />
      </div>
    </div>
  );
}

// 4. Filter Chip Row
export function FilterChipRowBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed } = ctx;
  const t = theme.tokens;
  const chips = [
    ["In Stock", "Express", "Verified"],
    ["Production", "Staging", "Alerts"],
    ["Unread", "Starred", "Mentions"],
  ][seed % 3];
  const activeIdx = seed % chips.length;

  return (
    <div className="flex items-center gap-1.5 overflow-hidden shrink-0">
      <div
        data-ui-class="icon"
        className="w-7 h-7 flex items-center justify-center shrink-0"
        style={{
          background: t.surface,
          border: `1px solid ${t.border}`,
          borderRadius: theme.radiusChip,
        }}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" style={{ color: t.accent }} />
      </div>
      {chips.map((chip, idx) => {
        const active = idx === activeIdx;
        return (
          <div
            key={chip}
            data-ui-class="tab"
            className="px-2.5 py-1 text-[11px] font-semibold shrink-0"
            style={{
              background: active ? t.accentSoft : t.surface,
              color: active ? t.accent : t.muted,
              border: `1px solid ${active ? t.accent : t.border}`,
              borderRadius: theme.radiusChip,
            }}
          >
            {chip}
          </div>
        );
      })}
      <div
        data-ui-class="dropdown"
        className="ml-auto px-2 py-1 text-[11px] font-medium flex items-center gap-1 shrink-0"
        style={{
          ...theme.style.inputStyle,
          borderRadius: theme.radiusChip,
          color: t.ink,
        }}
      >
        <span>Filter</span>
        <ChevronDown className="w-3 h-3" style={{ color: t.muted }} />
      </div>
    </div>
  );
}

// 5. Notification Banner
export function NotificationBannerBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed } = ctx;
  const t = theme.tokens;
  const isSyncVariant = seed % 2 === 0;

  return (
    <div
      data-ui-class="card"
      className="flex items-center justify-between gap-2.5 shrink-0"
      style={{
        background: t.accentSoft,
        border: `1px solid ${t.accent}`,
        borderRadius: theme.radiusCard,
        padding: `${theme.density.rowPaddingY}px ${theme.density.rowPaddingX}px`,
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isSyncVariant ? (
          <SpinnerControl ctx={ctx} size={20} />
        ) : (
          <div
            data-ui-class="icon"
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: t.accent, color: t.accentInk }}
          >
            <Sparkles className="w-3.5 h-3.5" />
          </div>
        )}
        <div className="min-w-0">
          <div data-ui-class="text_label" className="text-[12px] font-bold truncate" style={{ color: t.ink }}>
            {isSyncVariant ? "Background Sync Active" : "Passkey Protection Ready"}
          </div>
          <div data-ui-class="text_label" className="text-[11px] truncate" style={{ color: t.muted }}>
            {isSyncVariant ? "Uploading 4 encrypted checkpoints" : "2FA hardware token verified"}
          </div>
        </div>
      </div>
      <div
        data-ui-class="button"
        className="px-2.5 py-1 text-[11px] font-semibold shrink-0"
        style={{ ...theme.style.primaryButtonStyle, borderRadius: theme.radiusBtn }}
      >
        {isSyncVariant ? "Pause" : "Review"}
      </div>
    </div>
  );
}

// 6. Quick-Action Icon Grid (4 columns)
export function QuickActionGridBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed } = ctx;
  const t = theme.tokens;
  const actionSets: Array<Array<{ label: string; icon: SemanticIcon }>> = [
    [
      { label: "Send", icon: "send" },
      { label: "Pay", icon: "card" },
      { label: "Scan", icon: "camera" },
      { label: "More", icon: "sparkles" },
    ],
    [
      { label: "Camera", icon: "camera" },
      { label: "Export", icon: "download" },
      { label: "Share", icon: "share" },
      { label: "Shield", icon: "shield" },
    ],
  ];
  const items = actionSets[seed % actionSets.length];

  return (
    <div className="grid grid-cols-4 gap-2 shrink-0">
      {items.map(({ label, icon }) => (
        <div
          key={label}
          data-ui-class="card"
          className="flex flex-col items-center justify-center gap-1"
          style={{
            ...theme.style.cardStyle,
            borderRadius: theme.radiusCard,
            padding: `${theme.density.rowPaddingY}px 4px`,
          }}
        >
          <div
            data-ui-class="icon"
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: t.accentSoft, color: t.accent }}
          >
            <MultiIcon name={icon} pack={ctx.iconPack} size={16} />
          </div>
          <div data-ui-class="text_label" className="text-[11px] font-semibold truncate">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

// 7. Hero Media Card (alternates split card and busy photo-overlay card)
export function HeroMediaCardBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed, pick } = ctx;
  const t = theme.tokens;
  const titles = [
    "Portfolio · $48,290.40",
    "Titanium Dev Kit Pro",
    "Edge Vision Engine v2.4",
    "Q4 Revenue Forecast",
    "Alpine Trail Route 14km",
    "Resumen Mensual · +14%",
  ];
  const subtitles = [
    "+14.2% this quarter · Instant settlement",
    "Free express delivery · 2-year warranty",
    "99.98% uptime across 12 regions",
  ];

  if (seed % 3 === 1) {
    return (
      <div
        data-ui-class="card"
        className="relative overflow-hidden shrink-0 h-[126px]"
        style={{
          border: `1px solid ${t.border}`,
          borderRadius: theme.radiusCard,
        }}
      >
        <div data-ui-class="image" className="absolute inset-0">
          <RichMedia seed={seed + 11} accent={t.accent} dark={ctx.mode === "dark"} kind="photo_bokeh" width={360} height={160} />
        </div>
        <div
          className="relative z-10 h-full p-3.5 flex flex-col justify-between"
          style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.18), rgba(0,0,0,0.72))" }}
        >
          <div>
            <div data-ui-class="text_label" className="text-[14px] font-bold text-white truncate">
              {pick(titles)}
            </div>
            <div data-ui-class="text_label" className="text-[11px] text-white/80 truncate">
              {pick(subtitles)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div
              data-ui-class="button"
              className="px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1"
              style={{ ...theme.style.primaryButtonStyle, borderRadius: theme.radiusBtn }}
            >
              <MultiIcon name="sparkles" pack={ctx.iconPack} size={12} />
              <span>Explore</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-ui-class="card"
      className="flex flex-col gap-2.5 shrink-0"
      style={{
        ...theme.style.cardStyle,
        borderRadius: theme.radiusCard,
        padding: `${theme.density.cardPadding}px`,
      }}
    >
      <div className="flex gap-3 items-center">
        <div
          data-ui-class="image"
          className="w-24 h-20 overflow-hidden shrink-0"
          style={{ borderRadius: theme.radiusInput }}
        >
          <SvgArt accent={t.accent} accentSoft={t.accentSoft} seed={seed + 11} variant={seed % 5} />
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div
            data-ui-class="text_label"
            className="truncate"
            style={{
              fontSize: `${Math.round(14 * theme.density.fontScale)}px`,
              fontWeight: theme.typography.headingWeight,
            }}
          >
            {pick(titles)}
          </div>
          <div data-ui-class="text_label" className="text-[11px] line-clamp-2" style={{ color: t.muted }}>
            {pick(subtitles)}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div
              data-ui-class="button"
              className="px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1"
              style={{ ...theme.style.primaryButtonStyle, borderRadius: theme.radiusBtn }}
            >
              <Zap className="w-3 h-3" />
              <span>Launch</span>
            </div>
            <div
              data-ui-class="button"
              className="px-3 py-1.5 text-[11px] font-semibold"
              style={{
                ...theme.style.secondaryButtonStyle,
                borderRadius: theme.radiusBtn,
              }}
            >
              Details
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 8. 2-Column Product / Media Grid
export function MediaGridBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed } = ctx;
  const t = theme.tokens;
  const catalog = [
    [
      { title: "Studio Headphones", price: "$249", checked: true },
      { title: "USB-C Dock Hub", price: "$89", checked: false },
    ],
    [
      { title: "Nordic Trail Pack", price: "$134", checked: false },
      { title: "Smart Thermo Mug", price: "$68", checked: true },
    ],
    [
      { title: "Cluster GPU Node", price: "$1.80/h", checked: true },
      { title: "Vector DB Tier", price: "$49/mo", checked: false },
    ],
  ][seed % 3];

  return (
    <div className="grid grid-cols-2 gap-2.5 shrink-0">
      {catalog.map((item, idx) => (
        <div
          key={item.title}
          data-ui-class="card"
          className="flex flex-col gap-1.5 overflow-hidden"
          style={{
            ...theme.style.cardStyle,
            borderRadius: theme.radiusCard,
            padding: `${Math.max(8, theme.density.cardPadding - 3)}px`,
          }}
        >
          <div
            data-ui-class="image"
            className="w-full h-16 overflow-hidden"
            style={{ borderRadius: theme.radiusInput }}
          >
            <SvgArt accent={t.accent} accentSoft={t.accentSoft} seed={seed + idx * 7 + 3} variant={(seed + idx + 2) % 5} />
          </div>
          <div className="flex items-center justify-between gap-1">
            <div className="min-w-0">
              <div data-ui-class="text_label" className="text-[12px] font-bold truncate">
                {item.title}
              </div>
              <div data-ui-class="text_label" className="text-[11px] font-semibold" style={{ color: t.accent }}>
                {item.price}
              </div>
            </div>
            <CheckboxControl checked={item.checked} ctx={ctx} />
          </div>
          <div
            data-ui-class="button"
            className="py-1 text-center text-[11px] font-semibold"
            style={{
              ...(idx === 0 ? theme.style.primaryButtonStyle : theme.style.secondaryButtonStyle),
              borderRadius: theme.radiusBtn,
            }}
          >
            {idx === 0 ? "Add to Cart" : "Compare"}
          </div>
        </div>
      ))}
    </div>
  );
}

// 9. Grouped Settings List with Toggles, Dropdowns, Radios & Checkboxes
export function SettingsListBlock({ ctx, compactRows = false }: { ctx: BlockCtx; compactRows?: boolean }) {
  const { theme, seed, pick } = ctx;
  const t = theme.tokens;
  const currencies = ["USD ($)", "EUR (€)", "GBP (£)", "JPY (¥)"];
  const regions = ["US-East", "EU-Central", "AP-Tokyo"];
  const padStyle = { padding: `${theme.density.rowPaddingY}px ${theme.density.rowPaddingX}px` };

  const rowDivider =
    theme.style.borderWidth === "0px"
      ? `1px solid ${t.surfaceAlt}`
      : `${theme.style.borderWidth} solid ${theme.style.id === "neubrutal-offset" ? t.ink : t.border}`;

  return (
    <div
      className="flex flex-col overflow-hidden shrink-0"
      style={{
        ...theme.style.cardStyle,
        borderRadius: theme.radiusCard,
      }}
    >
      {/* Row 1: Toggle */}
      <div
        data-ui-class="list_item"
        className="flex items-center justify-between gap-2"
        style={{ ...padStyle, borderBottom: rowDivider }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            data-ui-class="icon"
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: t.accentSoft, color: t.accent }}
          >
            <Shield className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div data-ui-class="text_label" className="text-[12px] font-semibold truncate">
              Biometric Enclave Lock
            </div>
            {!compactRows && (
              <div data-ui-class="text_label" className="text-[10px] truncate" style={{ color: t.muted }}>
                Require FaceID on transfers
              </div>
            )}
          </div>
        </div>
        <ToggleControl on={seed % 3 !== 0} ctx={ctx} />
      </div>

      {/* Row 2: Dropdown */}
      <div
        data-ui-class="list_item"
        className="flex items-center justify-between gap-2"
        style={{ ...padStyle, borderBottom: rowDivider }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            data-ui-class="icon"
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: t.accentSoft, color: t.accent }}
          >
            <Globe className="w-3.5 h-3.5" />
          </div>
          <div data-ui-class="text_label" className="text-[12px] font-semibold truncate">
            {seed % 2 === 0 ? "Settlement Currency" : "Inference Region"}
          </div>
        </div>
        <div
          data-ui-class="dropdown"
          className="px-2 py-1 flex items-center gap-1 text-[11px] font-medium shrink-0"
          style={{ ...theme.style.inputStyle, borderRadius: theme.radiusInput }}
        >
          <span>{seed % 2 === 0 ? pick(currencies) : pick(regions)}</span>
          <ChevronDown className="w-3 h-3" style={{ color: t.muted }} />
        </div>
      </div>

      {/* Row 3: Checkbox + Radio */}
      <div
        data-ui-class="list_item"
        className="flex items-center justify-between gap-2"
        style={{ ...padStyle, borderBottom: compactRows ? "none" : rowDivider }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <CheckboxControl checked={seed % 2 === 0} ctx={ctx} />
          <div data-ui-class="text_label" className="text-[12px] font-medium truncate">
            Auto-backup snapshots
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <RadioControl selected={seed % 2 === 1} ctx={ctx} />
          <span data-ui-class="text_label" className="text-[11px]" style={{ color: t.muted }}>
            Priority
          </span>
        </div>
      </div>

      {/* Row 4: Toggle (when not compact) */}
      {!compactRows && (
        <div
          data-ui-class="list_item"
          className="flex items-center justify-between gap-2"
          style={padStyle}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              data-ui-class="icon"
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: t.accentSoft, color: t.accent }}
            >
              <Wifi className="w-3.5 h-3.5" />
            </div>
            <div data-ui-class="text_label" className="text-[12px] font-semibold truncate">
              Low-Latency Telemetry
            </div>
          </div>
          <ToggleControl on={seed % 2 === 0} ctx={ctx} />
        </div>
      )}
    </div>
  );
}

// 10. Multi-Field Auth / Checkout / Survey Form with Checkboxes & Radios
export function FormBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed, pick } = ctx;
  const t = theme.tokens;
  const isCheckout = seed % 3 === 1;
  const isSurvey = seed % 3 === 2;
  const radioChoice = seed % 2;

  return (
    <div
      data-ui-class="card"
      className="flex flex-col gap-2 shrink-0"
      style={{
        ...theme.style.cardStyle,
        borderRadius: theme.radiusCard,
        padding: `${theme.density.cardPadding}px`,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          data-ui-class="text_label"
          style={{
            fontSize: `${Math.round(14 * theme.density.fontScale)}px`,
            fontWeight: theme.typography.headingWeight,
          }}
        >
          {isCheckout ? "Express Checkout" : isSurvey ? "Runtime Preferences" : "Workspace Sign-In"}
        </div>
        <ToggleControl on={seed % 2 === 0} ctx={ctx} />
      </div>

      <div
        data-ui-class="text_input"
        className="px-3 py-2 flex items-center gap-2"
        style={{ ...theme.style.inputStyle, borderRadius: theme.radiusInput }}
      >
        <span data-ui-class="icon" className="inline-flex shrink-0">
          {isCheckout ? (
            <CreditCard className="w-3.5 h-3.5" style={{ color: t.muted }} />
          ) : (
            <Mail className="w-3.5 h-3.5" style={{ color: t.muted }} />
          )}
        </span>
        <span data-ui-class="text_label" className="text-[12px] truncate">
          {isCheckout ? "•••• •••• •••• 4242" : "alex.chen@element.dev"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div
          data-ui-class="text_input"
          className="px-2.5 py-2 flex items-center gap-1.5 min-w-0"
          style={{ ...theme.style.inputStyle, borderRadius: theme.radiusInput }}
        >
          <span data-ui-class="icon" className="inline-flex shrink-0">
            <Lock className="w-3.5 h-3.5" style={{ color: t.muted }} />
          </span>
          <span data-ui-class="text_label" className="text-[12px] truncate" style={{ color: t.muted }}>
            {isCheckout ? "12 / 28" : "OTP: 482 910"}
          </span>
        </div>

        <div
          data-ui-class="dropdown"
          className="px-2.5 py-2 flex items-center justify-between gap-1 text-[12px] min-w-0"
          style={{ ...theme.style.inputStyle, borderRadius: theme.radiusInput }}
        >
          <span className="truncate">{pick(["US-East", "EU-West", "AP-South"])}</span>
          <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: t.muted }} />
        </div>
      </div>

      {/* Radio group */}
      <div className="grid grid-cols-2 gap-2 pt-0.5">
        {[isCheckout ? "Standard Free" : "INT8 Fast", isCheckout ? "Same-Day" : "FP16 Exact"].map((opt, idx) => (
          <div key={opt} className="flex items-center gap-1.5 min-w-0">
            <RadioControl selected={radioChoice === idx} ctx={ctx} />
            <span data-ui-class="text_label" className="text-[11px] truncate">
              {opt}
            </span>
          </div>
        ))}
      </div>

      {/* Checkboxes */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <CheckboxControl checked={seed % 2 === 0} ctx={ctx} />
          <span data-ui-class="text_label" className="text-[11px] truncate">
            {isCheckout ? "Save card" : "Trust device"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <CheckboxControl checked={seed % 3 !== 1} ctx={ctx} />
          <span data-ui-class="text_label" className="text-[11px] truncate">
            Email receipt
          </span>
        </div>
      </div>

      <div
        data-ui-class="button"
        className="mt-0.5 py-2 text-center text-[12px] font-semibold"
        style={{ ...theme.style.primaryButtonStyle, borderRadius: theme.radiusBtn }}
      >
        {isCheckout ? "Pay $189.00 Now" : isSurvey ? "Apply Configuration" : "Continue with Passkey"}
      </div>
    </div>
  );
}

// 11. Chat / Activity Thread
export function ChatThreadBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed } = ctx;
  const t = theme.tokens;

  return (
    <div
      data-ui-class="card"
      className="flex flex-col gap-2 shrink-0"
      style={{
        ...theme.style.cardStyle,
        borderRadius: theme.radiusCard,
        padding: `${theme.density.cardPadding}px`,
      }}
    >
      <div className="flex items-center justify-between">
        <div data-ui-class="text_label" className="text-[13px] font-bold">
          Design Ops Thread
        </div>
        <div className="flex items-center gap-1.5">
          <SpinnerControl ctx={ctx} size={14} />
          <span data-ui-class="text_label" className="text-[10px]" style={{ color: t.muted }}>
            2 active
          </span>
        </div>
      </div>

      <div
        data-ui-class="list_item"
        className="flex items-start gap-2 p-2"
        style={{ ...theme.style.rowStyle, borderRadius: theme.radiusInput }}
      >
        <div data-ui-class="image" className="w-7 h-7 rounded-full overflow-hidden shrink-0">
          <AvatarArt seed={seed + 19} accent={t.accent} />
        </div>
        <div className="min-w-0 flex-1">
          <div data-ui-class="text_label" className="text-[11px] font-bold">
            Maya · Design Lead
          </div>
          <div data-ui-class="text_label" className="text-[11px] truncate" style={{ color: t.muted }}>
            Updated Cupertino tab bar & token radii.
          </div>
        </div>
      </div>

      <div
        data-ui-class="list_item"
        className="flex items-start gap-2 p-2"
        style={{ ...theme.style.rowStyle, backgroundColor: t.accentSoft, borderRadius: theme.radiusInput }}
      >
        <div data-ui-class="image" className="w-7 h-7 rounded-full overflow-hidden shrink-0">
          <AvatarArt seed={seed + 41} accent={t.success} />
        </div>
        <div className="min-w-0 flex-1">
          <div data-ui-class="text_label" className="text-[11px] font-bold">
            Sam · ML Eng
          </div>
          <div data-ui-class="text_label" className="text-[11px] truncate" style={{ color: t.ink }}>
            mAP@50 climbed to 0.84 after DOM batch!
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 pt-0.5">
        <div
          data-ui-class="icon"
          className="w-8 h-8 flex items-center justify-center shrink-0"
          style={{ ...theme.style.inputStyle, borderRadius: theme.radiusInput }}
        >
          <Paperclip className="w-3.5 h-3.5" style={{ color: t.muted }} />
        </div>
        <div
          data-ui-class="text_input"
          className="flex-1 px-2.5 py-1.5 flex items-center min-w-0"
          style={{ ...theme.style.inputStyle, borderRadius: theme.radiusInput }}
        >
          <span data-ui-class="text_label" className="text-[11px] truncate" style={{ color: t.muted }}>
            Reply to thread...
          </span>
        </div>
        <div
          data-ui-class="button"
          className="px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
          style={{ ...theme.style.primaryButtonStyle, borderRadius: theme.radiusBtn }}
        >
          <Send className="w-3 h-3" />
          <span>Send</span>
        </div>
      </div>
    </div>
  );
}

// 12. Inline Loading Queue Row / Card
export function LoadingQueueBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, pick } = ctx;
  const t = theme.tokens;
  const tasks = [
    "Exporting INT8 ONNX graph...",
    "Compiling CoreML weights...",
    "Syncing Figma component cache...",
  ];

  return (
    <div
      data-ui-class="list_item"
      className="flex items-center justify-between gap-2 shrink-0"
      style={{
        ...theme.style.rowStyle,
        borderRadius: theme.radiusInput,
        padding: `${theme.density.rowPaddingY}px ${theme.density.rowPaddingX}px`,
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <SpinnerControl ctx={ctx} size={22} />
        <div className="min-w-0">
          <div data-ui-class="text_label" className="text-[12px] font-semibold truncate">
            {pick(tasks)}
          </div>
          <div data-ui-class="text_label" className="text-[10px]" style={{ color: t.muted }}>
            72% · 4s remaining
          </div>
        </div>
      </div>
      <div
        data-ui-class="button"
        className="px-2.5 py-1 text-[11px] font-semibold shrink-0"
        style={{ ...theme.style.secondaryButtonStyle, borderRadius: theme.radiusBtn }}
      >
        Cancel
      </div>
    </div>
  );
}

// 13. Bottom Tabs Bar
export function BottomTabsBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, ds, seed } = ctx;
  const t = theme.tokens;
  const isFloating = ds.id === "cupertino-ios" && seed % 2 === 1;
  const activeIdx = (seed + 1) % 4;
  const tabs: Array<{ label: string; icon: SemanticIcon }> = [
    { label: "Home", icon: "home" },
    { label: "Explore", icon: "compass" },
    { label: "Models", icon: "sparkles" },
    { label: "Profile", icon: "user" },
  ];

  return (
    <nav
      className={isFloating ? "mx-3 mb-2.5 px-2 py-1.5 grid grid-cols-4 gap-1 shrink-0 shadow-lg" : "px-3 py-1.5 grid grid-cols-4 gap-1 shrink-0"}
      style={{
        backgroundColor: theme.style.cardStyle.backgroundColor,
        backdropFilter: theme.style.cardStyle.backdropFilter,
        WebkitBackdropFilter: theme.style.cardStyle.WebkitBackdropFilter,
        borderTop: isFloating ? undefined : theme.style.cardStyle.border,
        border: isFloating ? theme.style.cardStyle.border : undefined,
        boxShadow: isFloating ? theme.style.shadow : undefined,
        borderRadius: isFloating ? "999px" : undefined,
      }}
    >
      {tabs.map(({ label, icon }, i) => (
        <div
          key={label}
          data-ui-class="tab"
          role="tab"
          className="py-1 flex flex-col items-center gap-0.5 rounded-lg"
          style={{ color: i === activeIdx ? t.accent : t.muted }}
        >
          <MultiIcon name={icon} pack={ctx.iconPack} size={16} />
          <span className="text-[10px] font-semibold">{label}</span>
        </div>
      ))}
    </nav>
  );
}

// 14. Floating Action Button (FAB)
export function FabBlock({ ctx, hasBottomTabs }: { ctx: BlockCtx; hasBottomTabs: boolean }) {
  const { theme, seed } = ctx;
  const t = theme.tokens;
  const extended = seed % 2 === 0;

  return (
    <div
      data-ui-class="button"
      className="absolute right-4 z-10 inline-flex items-center gap-1.5 font-semibold"
      style={{
        bottom: hasBottomTabs ? "70px" : "20px",
        ...theme.style.primaryButtonStyle,
        borderRadius: extended ? theme.radiusBtn : "999px",
        padding: extended ? "10px 14px" : "12px",
      }}
    >
      <Plus className="w-4 h-4" />
      {extended && <span className="text-[12px]">New Flow</span>}
    </div>
  );
}

// 15A. Modal / Bottom-Sheet Dialog Overlay
export function OverlaySheetBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme, seed } = ctx;
  const t = theme.tokens;
  const isBottomSheet = seed % 2 === 0;

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col justify-end p-3"
      style={{
        background: "rgba(0, 0, 0, 0.44)",
        justifyContent: isBottomSheet ? "flex-end" : "center",
      }}
    >
      <div
        data-overlay-surface="true"
        data-ui-class="card"
        className="w-full flex flex-col gap-2.5 shadow-2xl"
        style={{
          ...theme.style.cardStyle,
          borderRadius: theme.radiusCard,
          padding: `${theme.density.cardPadding + 2}px`,
        }}
      >
        {isBottomSheet && (
          <div className="w-10 h-1 rounded-full mx-auto opacity-40" style={{ background: t.muted }} />
        )}
        <div className="flex items-center justify-between gap-2">
          <div data-ui-class="text_label" className="text-[14px] font-bold">
            {isBottomSheet ? "Select Export Target" : "Confirm Deployment"}
          </div>
          <div
            data-ui-class="icon"
            className="w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: t.surfaceAlt }}
          >
            <X className="w-3.5 h-3.5" />
          </div>
        </div>

        <div
          data-ui-class="dropdown"
          className="px-3 py-2 flex items-center justify-between text-[12px]"
          style={{ ...theme.style.inputStyle, borderRadius: theme.radiusInput }}
        >
          <span>CoreML · Apple Neural Engine</span>
          <ChevronDown className="w-3.5 h-3.5" style={{ color: t.muted }} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RadioControl selected={true} ctx={ctx} />
              <span data-ui-class="text_label" className="text-[12px]">
                Quantize INT8 (4.2 MB)
              </span>
            </div>
            <SpinnerControl ctx={ctx} size={16} />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckboxControl checked={true} ctx={ctx} />
              <span data-ui-class="text_label" className="text-[12px]">
                Include calibration metadata
              </span>
            </div>
            <ToggleControl on={true} ctx={ctx} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div
            data-ui-class="button"
            className="py-2 text-center text-[12px] font-semibold"
            style={{
              ...theme.style.secondaryButtonStyle,
              borderRadius: theme.radiusBtn,
            }}
          >
            Cancel
          </div>
          <div
            data-ui-class="button"
            className="py-2 text-center text-[12px] font-semibold"
            style={{ ...theme.style.primaryButtonStyle, borderRadius: theme.radiusBtn }}
          >
            Confirm
          </div>
        </div>
      </div>
    </div>
  );
}

// 15B. Loading / Spinner Overlay HUD
export function LoadingOverlayBlock({ ctx }: { ctx: BlockCtx }) {
  const { theme } = ctx;
  const t = theme.tokens;

  return (
    <div
      className="absolute inset-x-0 bottom-20 z-20 flex justify-center px-6 pointer-events-none"
    >
      <div
        data-overlay-surface="true"
        data-ui-class="card"
        className="w-full max-w-[290px] flex items-center justify-between gap-3 shadow-2xl"
        style={{
          ...theme.style.cardStyle,
          borderColor: t.accent,
          borderRadius: theme.radiusCard,
          padding: `${theme.density.cardPadding}px`,
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <SpinnerControl ctx={ctx} size={26} />
          <div className="min-w-0">
            <div data-ui-class="text_label" className="text-[12px] font-bold truncate">
              Syncing Workspace...
            </div>
            <div data-ui-class="text_label" className="text-[10px] truncate" style={{ color: t.muted }}>
              Validating 13 UI classes
            </div>
          </div>
        </div>
        <div
          data-ui-class="button"
          className="px-2.5 py-1 text-[11px] font-semibold shrink-0"
          style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, borderRadius: theme.radiusBtn }}
        >
          Hide
        </div>
      </div>
    </div>
  );
}

export {
  type BlockCtx as ScreenBlockContext,
};

export function HardNegativeScreen({
  ctx,
  kind,
}: {
  ctx: BlockCtx;
  kind: "hard_negative_photo" | "hard_negative_map" | "hard_negative_article" | "hard_negative_splash";
}) {
  const { theme, mode, seed, ds } = ctx;
  const t = theme.tokens;
  const dark = mode === "dark";

  if (kind === "hard_negative_photo") {
    return (
      <div className="relative flex-1 flex flex-col justify-between overflow-hidden">
        <div data-ui-class="image" className="absolute inset-0">
          <RichMedia seed={seed + 5} accent={t.accent} dark={dark} kind="landscape" width={420} height={820} />
        </div>
        <div className="relative z-10 p-4 flex items-center justify-between">
          <div data-ui-class="icon" className="w-9 h-9 rounded-full flex items-center justify-center bg-black/50 text-white">
            <MultiIcon name="back" pack={ctx.iconPack} size={18} />
          </div>
          <div data-ui-class="icon" className="w-9 h-9 rounded-full flex items-center justify-center bg-black/50 text-white">
            <MultiIcon name="share" pack={ctx.iconPack} size={17} />
          </div>
        </div>
        <div className="relative z-10 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
          <div data-ui-class="text_label" className="text-[16px] font-bold">
            Alpine Ridge · Morning Light
          </div>
          <div data-ui-class="text_label" className="text-[12px] opacity-80">
            RAW 12MP · f/1.8 · 24mm
          </div>
        </div>
      </div>
    );
  }

  if (kind === "hard_negative_map") {
    return (
      <div className="relative flex-1 flex flex-col justify-between overflow-hidden">
        <div data-ui-class="image" className="absolute inset-0">
          <RichMedia seed={seed + 9} accent={t.accent} dark={dark} kind="street_map" width={420} height={820} />
        </div>
        <div className="relative z-10 p-3">
          <div
            data-ui-class="text_input"
            className="px-3.5 py-2.5 flex items-center gap-2 shadow-lg"
            style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: theme.radiusInput }}
          >
            <span data-ui-class="icon" className="inline-flex">
              <MultiIcon name="search" pack={ctx.iconPack} size={16} />
            </span>
            <span data-ui-class="text_label" className="text-[13px]" style={{ color: t.muted }}>
              Search destination...
            </span>
          </div>
        </div>
        <div className="relative z-10 p-3">
          <div
            data-ui-class="card"
            className="p-3.5 shadow-xl flex items-center justify-between gap-3"
            style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: theme.radiusCard }}
          >
            <div>
              <div data-ui-class="text_label" className="text-[14px] font-bold">
                18 min · 6.4 km
              </div>
              <div data-ui-class="text_label" className="text-[12px]" style={{ color: t.muted }}>
                Fastest route via Market St
              </div>
            </div>
            <div
              data-ui-class="button"
              className="px-4 py-2 text-[12px] font-semibold"
              style={{ background: t.accent, color: t.accentInk, borderRadius: theme.radiusBtn }}
            >
              Start
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "hard_negative_splash") {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center">
        <div
          data-ui-class="icon"
          className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg"
          style={{ background: t.accent, color: t.accentInk }}
        >
          <MultiIcon name="sparkles" pack={ctx.iconPack} size={30} />
        </div>
        <div data-ui-class="text_label" className="text-[20px] font-extrabold">
          {ds.label}
        </div>
        <SpinnerControl ctx={ctx} size={28} />
      </div>
    );
  }

  // hard_negative_article: clean long-form reading view
  return (
    <div className="flex-1 px-5 py-3 flex flex-col gap-3 overflow-hidden">
      <div data-ui-class="text_label" className="text-[20px] font-extrabold leading-snug">
        Designing Sub-20ms Mobile Vision Pipelines Without Cloud Latency
      </div>
      <div data-ui-class="text_label" className="text-[12px]" style={{ color: t.muted }}>
        Engineering Notes · 4 min read
      </div>
      <div data-ui-class="image" className="w-full h-36 rounded-2xl overflow-hidden shrink-0">
        <RichMedia seed={seed + 29} accent={t.accent} dark={dark} kind="candlestick" width={360} height={150} />
      </div>
      <div data-ui-class="text_label" className="text-[13px] leading-relaxed" style={{ color: t.ink }}>
        Local edge detectors convert raw phone framebuffers directly into compact coordinate lists without transmitting
        multi-megabyte screenshots over mobile networks.
      </div>
      <div data-ui-class="text_label" className="text-[13px] leading-relaxed" style={{ color: t.muted }}>
        By aligning static portrait tensors to 384×640, models preserve full vertical resolution while cutting 40% of
        wasted padding FLOPs.
      </div>
    </div>
  );
}
