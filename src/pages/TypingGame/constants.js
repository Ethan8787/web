export const MAX_EXTRA_CHARS = 19;
export const WORDS_AHEAD = 40;
export const WORDS_CHUNK = 60;
export const CUSTOM_TEXT_LIMIT = 20000;
export const ANIM_MIN = 0;
export const ANIM_MAX = 1000;
export const FONT_SIZE_MIN = 18;
export const FONT_SIZE_MAX = 48;

export const STORAGE_KEYS = {
  settings: "typing-game-settings-v1",
  config: "offline-typing-test-mode-v1",
  records: "offline-typing-test-pb-v1",
};

export const DEFAULT_SETTINGS = {
  anim: 200, fontSize: 30, bg: "#0a0d13", text: "#777",
  active: "#ffffff", accent: "#82a0d2", error: "#ff4455",
};

export const COLOR_FIELDS = [
  ["bg", "Background"], ["text", "Text (untyped)"], ["active", "Active text"],
  ["accent", "Caret / Accent"], ["error", "Error"],
];
