import React, { useMemo } from "react";
import {
  Alert,
  AppBar,
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Fab,
  IconButton,
  List,
  ListItem,
  MenuItem,
  Paper,
  Radio,
  Select,
  Switch,
  Tab,
  Tabs,
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
  createTheme,
} from "@mui/material";
import { mulberry32, resolveTheme, type Archetype, type DesignSystem, type ThemeMode } from "../themes";
import { MultiIcon, pickIconPack } from "./MultiIcon";
import { RichMedia, SoftKeyboard } from "./RichMedia";

export const MuiScreen: React.FC<{
  ds: DesignSystem;
  mode: ThemeMode;
  archetype: Archetype;
  seed: number;
}> = ({ ds, mode, archetype, seed }) => {
  const resolved = resolveTheme(ds, mode, seed);
  const t = resolved.tokens;
  const rng = mulberry32(seed * 31337 + archetype.length * 73 + (mode === "dark" ? 19 : 5));
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
  const iconPack = pickIconPack("mui-material3", seed);

  const muiTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: { main: t.accent },
          background: { default: t.bg, paper: t.surface },
          text: { primary: t.ink, secondary: t.muted },
        },
        shape: { borderRadius: Math.round(12 * resolved.radiusScale) },
        typography: { fontFamily: resolved.typography.fontFamily },
      }),
    [mode, t.accent, t.bg, t.surface, t.ink, t.muted, resolved.radiusScale, resolved.typography.fontFamily]
  );

  const tabIdx = seed % 3;
  const navIdx = (seed + 1) % 4;
  const showKeyboard = (archetype === "auth_otp" || archetype === "search_filters") && rng() < 0.45;
  const appTitle = pick(["Pixel Wallet", "Drive Sync", "Nest Home", "Tasks Pro", "Meet Notes", "Cloud Console"]);
  const regions = ["US-East (Virginia)", "EU-West (Dublin)", "AP-East (Tokyo)"];

  return (
    <ThemeProvider theme={muiTheme}>
      <Box
        data-screen-ready="true"
        sx={{
          width: "100%",
          height: "100vh",
          bgcolor: "background.default",
          color: "text.primary",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          overflow: "hidden",
          position: "relative",
          userSelect: "none",
        }}
      >
        {/* Untagged Android Status Bar */}
        <Box sx={{ px: 2.5, pt: 1, pb: 0.25, display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 600, opacity: 0.8 }}>
          <span>9:41</span>
          <span>5G · 94%</span>
        </Box>

        {/* Real MUI AppBar */}
        <AppBar position="static" elevation={0} color="transparent" sx={{ borderBottom: `1px solid ${t.border}` }}>
          <Toolbar variant="dense" sx={{ justifyContent: "space-between", minHeight: 48 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <IconButton data-ui-class="icon" size="small" color="inherit">
                <MultiIcon name="menu" pack={iconPack} size={18} />
              </IconButton>
              <Typography data-ui-class="text_label" variant="subtitle1" sx={{ fontWeight: 700, fontSize: 16 }}>
                {appTitle}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <IconButton data-ui-class="icon" size="small" color="inherit">
                <MultiIcon name="bell" pack={iconPack} size={18} />
              </IconButton>
              <Avatar data-ui-class="image" sx={{ width: 28, height: 28, overflow: "hidden" }}>
                <RichMedia seed={seed + 3} accent={t.accent} dark={mode === "dark"} kind="avatar" width={64} height={64} />
              </Avatar>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Main Content */}
        <Box sx={{ flex: 1, overflow: "hidden", p: 1.5, display: "flex", flexDirection: "column", gap: 1.25 }}>
          {/* Real MUI Tabs */}
          <Paper elevation={0} sx={{ bgcolor: t.surfaceAlt, borderRadius: 2 }}>
            <Tabs value={tabIdx} variant="fullWidth" sx={{ minHeight: 36 }}>
              {["Overview", "Activity", "Controls"].map((lbl) => (
                <Tab
                  key={lbl}
                  data-ui-class="tab"
                  label={lbl}
                  sx={{ minHeight: 36, py: 0.5, fontSize: 12, textTransform: "none", fontWeight: 600 }}
                />
              ))}
            </Tabs>
          </Paper>

          {/* Search / Input */}
          <TextField
            data-ui-class="text_input"
            size="small"
            fullWidth
            value={archetype === "auth_otp" ? "alex.rivera@android.dev" : "Search Material components..."}
            InputProps={{
              readOnly: true,
              startAdornment: (
                <Box data-ui-class="icon" sx={{ mr: 1, display: "inline-flex" }}>
                  <MultiIcon name="search" pack={iconPack} size={16} />
                </Box>
              ),
            }}
          />

          {/* Hero Card or Form Card */}
          {archetype === "auth_otp" || archetype === "survey_controls" ? (
            <Card data-ui-class="card" variant="outlined" sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 }, display: "flex", flexDirection: "column", gap: 1.1 }}>
                <Typography data-ui-class="text_label" variant="subtitle2" fontWeight={700}>
                  Cloud Cluster Region
                </Typography>
                <Select data-ui-class="dropdown" size="small" value={regions[seed % regions.length]} fullWidth>
                  {regions.map((r) => (
                    <MenuItem key={r} value={r}>
                      {r}
                    </MenuItem>
                  ))}
                </Select>
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <Box data-ui-class="checkbox" role="checkbox" sx={{ display: "inline-flex" }}>
                      <Checkbox size="small" checked={seed % 2 === 0} />
                    </Box>
                    <Typography data-ui-class="text_label" variant="caption">
                      Trust device
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <Box data-ui-class="radio" role="radio" sx={{ display: "inline-flex" }}>
                      <Radio size="small" checked={seed % 2 === 1} />
                    </Box>
                    <Typography data-ui-class="text_label" variant="caption">
                      Fast INT8
                    </Typography>
                  </Box>
                </Box>
                <Button data-ui-class="button" variant="contained" size="small" fullWidth disableElevation>
                  Verify &amp; Continue
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card data-ui-class="card" variant="outlined" sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 1.25, "&:last-child": { pb: 1.25 }, display: "flex", gap: 1.25, alignItems: "center" }}>
                <Box data-ui-class="image" sx={{ width: 92, height: 78, borderRadius: 2, overflow: "hidden", flexShrink: 0 }}>
                  <RichMedia
                    seed={seed + 17}
                    accent={t.accent}
                    dark={mode === "dark"}
                    kind={archetype === "fintech_dashboard" ? "candlestick" : "product_shot"}
                    width={184}
                    height={156}
                  />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 0.6 }}>
                  <Typography data-ui-class="text_label" variant="subtitle2" noWrap fontWeight={700}>
                    {pick(["Material You Telemetry", "Portfolio +12.4%", "Edge Vision Bundle"])}
                  </Typography>
                  <Typography data-ui-class="text_label" variant="caption" color="text.secondary" noWrap>
                    On-device ONNX runtime · 14ms
                  </Typography>
                  <Box sx={{ display: "flex", gap: 0.75, mt: 0.25 }}>
                    <Button data-ui-class="button" variant="contained" size="small" disableElevation sx={{ fontSize: 11, py: 0.35 }}>
                      Deploy
                    </Button>
                    <Chip data-ui-class="button" label="Details" size="small" variant="outlined" />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* Real MUI List with Switch, Dropdown, Checkbox, Radio & CircularProgress */}
          {!showKeyboard && (
            <List dense disablePadding sx={{ display: "flex", flexDirection: "column", gap: 0.85 }}>
              <ListItem
                data-ui-class="list_item"
                sx={{ bgcolor: "background.paper", border: `1px solid ${t.border}`, borderRadius: 2.5, px: 1.25, py: 0.7 }}
              >
                <Box data-ui-class="icon" sx={{ mr: 1.25, display: "inline-flex", color: t.accent }}>
                  <MultiIcon name="shield" pack={iconPack} size={18} />
                </Box>
                <Typography data-ui-class="text_label" variant="body2" sx={{ flex: 1, fontWeight: 600, fontSize: 13 }}>
                  Biometric Enclave
                </Typography>
                <Box data-ui-class="toggle" role="switch" sx={{ display: "inline-flex" }}>
                  <Switch size="small" checked={seed % 2 === 0} />
                </Box>
              </ListItem>

              <ListItem
                data-ui-class="list_item"
                sx={{ bgcolor: "background.paper", border: `1px solid ${t.border}`, borderRadius: 2.5, px: 1.25, py: 0.7 }}
              >
                <Box data-ui-class="icon" sx={{ mr: 1.25, display: "inline-flex", color: t.accent }}>
                  <MultiIcon name="card" pack={iconPack} size={18} />
                </Box>
                <Typography data-ui-class="text_label" variant="body2" sx={{ flex: 1, fontWeight: 600, fontSize: 13 }}>
                  Inference Mode
                </Typography>
                <Select data-ui-class="dropdown" size="small" value="CoreML" sx={{ fontSize: 12, height: 28 }}>
                  <MenuItem value="CoreML">CoreML</MenuItem>
                  <MenuItem value="CPU INT8">CPU INT8</MenuItem>
                </Select>
              </ListItem>

              <ListItem
                data-ui-class="list_item"
                sx={{ bgcolor: "background.paper", border: `1px solid ${t.border}`, borderRadius: 2.5, px: 1.25, py: 0.7 }}
              >
                <Box data-ui-class="checkbox" role="checkbox" sx={{ display: "inline-flex", mr: 1 }}>
                  <Checkbox size="small" checked sx={{ p: 0.25 }} />
                </Box>
                <Typography data-ui-class="text_label" variant="body2" sx={{ flex: 1, fontSize: 13 }}>
                  Quantized Calibration
                </Typography>
                <Box data-ui-class="radio" role="radio" sx={{ display: "inline-flex" }}>
                  <Radio size="small" checked={seed % 3 !== 0} sx={{ p: 0.25 }} />
                </Box>
              </ListItem>

              <ListItem
                data-ui-class="list_item"
                sx={{ bgcolor: "background.paper", border: `1px solid ${t.border}`, borderRadius: 2.5, px: 1.25, py: 0.7 }}
              >
                <Box data-ui-class="spinner" sx={{ mr: 1.25, display: "inline-flex" }}>
                  <CircularProgress size={18} thickness={4.5} />
                </Box>
                <Typography data-ui-class="text_label" variant="body2" sx={{ flex: 1, fontSize: 12.5 }}>
                  Exporting static ONNX graph...
                </Typography>
                <Button data-ui-class="button" size="small" variant="text" sx={{ minWidth: 0, fontSize: 11 }}>
                  Logs
                </Button>
              </ListItem>
            </List>
          )}

          {archetype === "loading_queue" && !showKeyboard && (
            <Alert data-ui-class="card" severity="info" icon={false} sx={{ py: 0.5, borderRadius: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Box data-ui-class="spinner" sx={{ display: "inline-flex" }}>
                  <CircularProgress size={15} />
                </Box>
                <Typography data-ui-class="text_label" variant="caption">
                  Calibration batch queued (500 screens)
                </Typography>
              </Box>
            </Alert>
          )}
        </Box>

        {/* FAB */}
        {!showKeyboard && rng() < 0.65 && (
          <Fab
            data-ui-class="button"
            color="primary"
            size="small"
            sx={{ position: "absolute", right: 16, bottom: 68 }}
          >
            <MultiIcon name="plus" pack={iconPack} size={18} />
          </Fab>
        )}

        {/* Bottom Navigation or Soft Keyboard */}
        {showKeyboard ? (
          <SoftKeyboard platform="android" mode={mode} />
        ) : (
          <Paper elevation={0} sx={{ borderTop: `1px solid ${t.border}` }}>
            <BottomNavigation value={navIdx} showLabels sx={{ height: 54 }}>
              {[
                { label: "Home", icon: "home" as const },
                { label: "Explore", icon: "compass" as const },
                { label: "Alerts", icon: "bell" as const },
                { label: "Profile", icon: "user" as const },
              ].map((item) => (
                <BottomNavigationAction
                  key={item.label}
                  data-ui-class="tab"
                  label={item.label}
                  icon={<MultiIcon name={item.icon} pack={iconPack} size={17} />}
                  sx={{ minWidth: 0, py: 0.5 }}
                />
              ))}
            </BottomNavigation>
          </Paper>
        )}
      </Box>
    </ThemeProvider>
  );
};
