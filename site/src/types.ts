export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UIElement {
  class: string;
  bbox: BBox;
  confidence: number;
  x: number;
  y: number;
}

export interface SampleMeta {
  id: string;
  title: string;
  platform: "android" | "ios";
  library: string;
  theme: "light" | "dark";
  width: number;
  height: number;
  image: string;
  metaFile: string;
  elementCount: number;
}

export interface SampleDetail {
  id: string;
  title: string;
  platform: "android" | "ios";
  library: string;
  theme: "light" | "dark";
  width: number;
  height: number;
  image: string;
  groundTruth: UIElement[];
  rawDetections: UIElement[];
  mergedDetections: UIElement[];
  compactLines: string[];
}

export interface LLMBaseline {
  id: string;
  name: string;
  provider: string;
  input_per_1m_usd: number;
  output_per_1m_usd: number;
  image_tokens_per_screen: number;
  prompt_tokens: number;
  output_tokens: number;
  latency_p50_ms: number;
  raw_cost_per_1k_usd: number;
  hybrid_cost_per_1k_usd: number;
  pure_local_cost_per_1k_usd: number;
  token_reduction_pct: number;
  speedup_vs_coreml: number;
  speedup_vs_cpu_int8: number;
}

export interface LatencyConfig {
  name: string;
  decode: number;
  letterbox: number;
  tensorize: number;
  infer: number;
  nms: number;
  total: number;
}

export interface ShowcaseData {
  generatedAt: number;
  status: "seed_reference" | "verified_run";
  license: string;
  taxonomy: string[];
  model: {
    name: string;
    version: string;
    inputShape: [number, number];
    paramsM: number;
    gflops384x640: number;
    gflops640x640: number;
    onnxFp32Mb: number;
    onnxInt8Mb: number;
  };
  latencyWaterfall: {
    configs: LatencyConfig[];
  };
  tokens: {
    baseline_image_tokens: { resized: { p50: number }; native: { p50: number } };
    tokens: Record<string, { p50: number; p95: number }>;
    reduction_vs_image_pct_p50: Record<string, number>;
  };
  accuracy: {
    map50: number;
    by_platform_map50: Record<string, number>;
    per_class: Record<string, { ap50: number; precision: number; recall: number }>;
    size_recall: Record<string, number>;
  };
  llmComparison: {
    local_runtime: {
      model: string;
      coreml_p50_ms: number;
      cpu_int8_p50_ms: number;
      compact_tokens_p50: number;
      tap_only_tokens_p50: number;
      cost_per_1k_usd: number;
    };
    models: LLMBaseline[];
    caveat: string;
  };
  samples: SampleMeta[];
}

export const CLASS_COLORS: Record<string, string> = {
  button: "#38bdf8",
  text_input: "#a78bfa",
  checkbox: "#34d399",
  radio: "#fb923c",
  toggle: "#22d3ee",
  icon: "#6ea8fe",
  text_label: "#94a3b8",
  image: "#f472b6",
  tab: "#fbbf24",
  list_item: "#818cf8",
  card: "#2dd4bf",
  dropdown: "#c084fc",
  spinner: "#f87171",
};
