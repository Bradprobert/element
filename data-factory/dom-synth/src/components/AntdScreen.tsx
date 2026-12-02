import React, { useEffect, useRef } from "react";
import {
  Button,
  Card,
  Checkbox,
  ConfigProvider,
  Input,
  List,
  NavBar,
  Radio,
  SearchBar,
  Selector,
  SpinLoading,
  Switch,
  TabBar,
  Tabs,
  Tag,
} from "antd-mobile";
import enUS from "antd-mobile/es/locales/en-US";
import { mulberry32, resolveTheme, type Archetype, type DesignSystem, type ThemeMode } from "../themes";
import { MultiIcon, pickIconPack } from "./MultiIcon";
import { RichMedia, SoftKeyboard } from "./RichMedia";

export const AntdScreen: React.FC<{
  ds: DesignSystem;
  mode: ThemeMode;
  archetype: Archetype;
  seed: number;
}> = ({ ds, mode, archetype, seed }) => {
  const resolved = resolveTheme(ds, mode, seed);
  const t = resolved.tokens;
  const rng = mulberry32(seed * 19391 + archetype.length * 59 + (mode === "dark" ? 29 : 11));
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
  const iconPack = pickIconPack("antd-mobile-real", seed);
  const dark = mode === "dark";
  const showKeyboard = (archetype === "auth_otp" || archetype === "search_filters") && rng() < 0.42;

  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    el.querySelectorAll(".adm-tab-bar-item, .adm-tabs-tab").forEach((n) => {
      n.setAttribute("data-ui-class", "tab");
    });
  });

  const antdCssVars = {
    "--adm-color-primary": t.accent,
    "--adm-color-background": t.surface,
    "--adm-color-box": t.surfaceAlt,
    "--adm-color-text": t.ink,
    "--adm-color-weak": t.muted,
    "--adm-border-color": t.border,
  } as React.CSSProperties;

  return (
    <ConfigProvider locale={enUS}>
      <div
        ref={rootRef}
        data-screen-ready="true"
        className="w-full h-screen flex flex-col justify-between overflow-hidden select-none"
        style={{
          ...antdCssVars,
          background: t.bg,
          color: t.ink,
          fontFamily: resolved.typography.fontFamily,
        }}
      >
        {/* Untagged OS Status Bar */}
        <div className="px-5 pt-2.5 pb-0.5 flex items-center justify-between text-[11px] font-semibold opacity-80 shrink-0">
          <span>9:41</span>
          <span>5G · 88%</span>
        </div>

        {/* AntD Mobile NavBar */}
        <div style={{ background: t.surface, borderBottom: `1px solid ${t.border}` }}>
          <NavBar
            backIcon={
              <span data-ui-class="icon" className="inline-flex">
                <MultiIcon name="back" pack={iconPack} size={18} />
              </span>
            }
            right={
              <span data-ui-class="icon" className="inline-flex">
                <MultiIcon name="settings" pack={iconPack} size={18} />
              </span>
            }
          >
            <span data-ui-class="text_label" className="font-bold text-[15px]">
              {pick(["Alipay Mini", "Atlas Commerce", "QuantPay", "FlightDeck", "AntCloud"])}
            </span>
          </NavBar>
        </div>

        {/* Main Scroll Content */}
        <div className="flex-1 overflow-hidden px-3 py-2 flex flex-col gap-2.5">
          {/* AntD Tabs */}
          <div style={{ background: t.surface, borderRadius: "10px", border: `1px solid ${t.border}` }}>
            <Tabs defaultActiveKey={String(seed % 3)}>
              <Tabs.Tab title="Overview" key="0" />
              <Tabs.Tab title="Orders" key="1" />
              <Tabs.Tab title="Assets" key="2" />
            </Tabs>
          </div>

          {/* AntD SearchBar */}
          <div data-ui-class="text_input" style={{ "--background": t.surfaceAlt } as React.CSSProperties}>
            <SearchBar
              placeholder="Search merchants, SKU, or ID"
              style={{ "--background": t.surfaceAlt, "--border-radius": "10px" }}
            />
          </div>

          {/* Product / Media Card */}
          <Card
            data-ui-class="card"
            style={{
              background: t.surface,
              border: `1px solid ${t.border}`,
              borderRadius: "12px",
            }}
          >
            <div className="flex gap-3 items-center">
              <div data-ui-class="image" className="w-24 h-20 rounded-xl overflow-hidden shrink-0">
                <RichMedia
                  seed={seed + 23}
                  accent={t.accent}
                  dark={dark}
                  kind={archetype === "ecommerce_checkout" ? "product_shot" : "candlestick"}
                  width={192}
                  height={160}
                />
              </div>
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span data-ui-class="text_label" className="font-bold text-[14px] truncate">
                    {pick(["Pro Compute Node", "Global FX Balance", "Smart Checkout"])}
                  </span>
                  <Tag data-ui-class="button" color="primary" fill="outline">
                    Live
                  </Tag>
                </div>
                <span data-ui-class="text_label" className="text-[12px]" style={{ color: t.muted }}>
                  Instant settlement · Zero fee
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <Button data-ui-class="button" color="primary" size="mini">
                    Confirm
                  </Button>
                  <Button data-ui-class="button" size="mini" fill="outline">
                    Inspect
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Selector + Input */}
          {archetype === "auth_otp" || archetype === "survey_controls" ? (
            <div
              data-ui-class="card"
              className="p-2.5 flex flex-col gap-2"
              style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: "12px" }}
            >
              <div data-ui-class="text_input" className="px-2 py-1 rounded-lg" style={{ background: t.surfaceAlt }}>
                <Input value="operator@antd-mobile.dev" readOnly />
              </div>
              <div data-ui-class="dropdown">
                <Selector
                  options={[
                    { label: "USD ($)", value: "usd" },
                    { label: "EUR (€)", value: "eur" },
                    { label: "JPY (¥)", value: "jpy" },
                  ]}
                  defaultValue={["usd"]}
                />
              </div>
            </div>
          ) : null}

          {/* AntD List with Switch, Checkbox, Radio, SpinLoading */}
          {!showKeyboard && (
            <div
              className="rounded-xl overflow-hidden"
              style={{ background: t.surface, border: `1px solid ${t.border}` }}
            >
              <List mode="default">
                <List.Item
                  data-ui-class="list_item"
                  prefix={
                    <span data-ui-class="icon" className="inline-flex">
                      <MultiIcon name="shield" pack={iconPack} size={17} />
                    </span>
                  }
                  extra={<Switch data-ui-class="toggle" defaultChecked={seed % 2 === 0} />}
                >
                  <span data-ui-class="text_label">Risk Protection</span>
                </List.Item>

                <List.Item
                  data-ui-class="list_item"
                  prefix={
                    <span data-ui-class="checkbox" className="inline-flex">
                      <Checkbox defaultChecked />
                    </span>
                  }
                  extra={
                    <span data-ui-class="radio" className="inline-flex">
                      <Radio checked={seed % 2 === 1} />
                    </span>
                  }
                >
                  <span data-ui-class="text_label">Auto-Confirm Order</span>
                </List.Item>

                <List.Item
                  data-ui-class="list_item"
                  prefix={
                    <span data-ui-class="spinner" className="inline-flex">
                      <SpinLoading style={{ "--size": "18px" }} />
                    </span>
                  }
                  extra={
                    <div
                      data-ui-class="dropdown"
                      className="px-2 py-0.5 rounded text-[11px] flex items-center gap-1"
                      style={{ background: t.surfaceAlt, border: `1px solid ${t.border}` }}
                    >
                      <span>15s</span>
                      <MultiIcon name="chevronDown" pack={iconPack} size={12} />
                    </div>
                  }
                >
                  <span data-ui-class="text_label">Syncing Ledger</span>
                </List.Item>
              </List>
            </div>
          )}
        </div>

        {/* Bottom TabBar or SoftKeyboard */}
        {showKeyboard ? (
          <SoftKeyboard platform={ds.platform} mode={mode} />
        ) : (
          <div style={{ background: t.surface, borderTop: `1px solid ${t.border}` }}>
            <TabBar activeKey={String(seed % 4)}>
              {[
                { key: "0", title: "Home", icon: "home" as const },
                { key: "1", title: "Discover", icon: "compass" as const },
                { key: "2", title: "Wallet", icon: "card" as const },
                { key: "3", title: "Me", icon: "user" as const },
              ].map((item) => (
                <TabBar.Item
                  key={item.key}
                  data-ui-class="tab"
                  icon={<MultiIcon name={item.icon} pack={iconPack} size={17} />}
                  title={item.title}
                />
              ))}
            </TabBar>
          </div>
        )}
      </div>
    </ConfigProvider>
  );
};
