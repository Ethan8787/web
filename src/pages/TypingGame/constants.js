export const MAX_EXTRA_CHARS = 19;
export const WORDS_AHEAD = 40;
export const WORDS_CHUNK = 60;
export const CUSTOM_TEXT_LIMIT = 20000;
export const ANIM_MIN = 0;
export const ANIM_MAX = 1000;

export const STORAGE_KEYS = {
  settings: "typing-game-settings-v1",
  config: "offline-typing-test-mode-v1",
  records: "offline-typing-test-pb-v1",
};

export const DEFAULT_SETTINGS = {
  anim: 200, bg: "#0a0d13", text: "#777",
  active: "#ffffff", accent: "#82a0d2", error: "#ca4754",
};

export const COLOR_FIELDS = [
  ["bg", "Background"], ["text", "Text (untyped)"], ["active", "Active text"],
  ["accent", "Caret / Accent"], ["error", "Error"],
];

export const ANIM_PRESETS = [
  { label: "Off", value: 0 }, { label: "Snappy", value: 100 },
  { label: "Default", value: 200 }, { label: "Smooth", value: 400 },
];

export const MODES = ["time", "words", "custom"];
export const MODE_PRESETS = { time: [15, 30, 60, 120], words: [10, 25, 50, 100] };
export const MODE_LIMITS = { time: { min: 1, max: 600 }, words: { min: 1, max: 500 } };
export const MODE_LABELS = { time: "Custom time in seconds", words: "Custom word count" };

export const DEFAULT_CONFIG = {
  mode: "words", time: 30, words: 10,
  customText: "the quick brown fox jumps over the lazy dog",
};
