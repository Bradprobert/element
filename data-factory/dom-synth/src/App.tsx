import React from "react";
import { AllSystemsGallery } from "./components/AllSystemsGallery";
import { AntdScreen } from "./components/AntdScreen";
import { LiveBoxOverlay } from "./components/LiveBoxOverlay";
import { MuiScreen } from "./components/MuiScreen";
import { ScreenRenderer } from "./components/ScreenRenderer";
import { ARCHETYPES, DESIGN_SYSTEMS, type Archetype, type ThemeMode } from "./themes";

export function App() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("gallery") === "1" || !params.has("theme")) {
    return <AllSystemsGallery />;
  }

  const themeId = params.get("theme") || DESIGN_SYSTEMS[0].id;
  const mode = (params.get("mode") === "light" ? "light" : "dark") as ThemeMode;
  const archetype = (ARCHETYPES.includes(params.get("archetype") as Archetype)
    ? params.get("archetype")
    : ARCHETYPES[0]) as Archetype;
  const seed = Number(params.get("seed") || 1);
  const showBoxes = params.get("boxes") === "1";

  const ds = DESIGN_SYSTEMS.find((d) => d.id === themeId) || DESIGN_SYSTEMS[0];
  let screen: React.ReactElement;
  if (ds.id === "mui-material3") {
    screen = <MuiScreen ds={ds} mode={mode} archetype={archetype} seed={seed} />;
  } else if (ds.id === "antd-mobile-real") {
    screen = <AntdScreen ds={ds} mode={mode} archetype={archetype} seed={seed} />;
  } else {
    screen = <ScreenRenderer ds={ds} mode={mode} archetype={archetype} seed={seed} />;
  }

  return (
    <>
      {screen}
      {showBoxes && <LiveBoxOverlay />}
    </>
  );
}

export default App;
