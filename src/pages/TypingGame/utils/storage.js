import { ANIM_MAX, ANIM_MIN, COLOR_FIELDS, CUSTOM_TEXT_LIMIT, DEFAULT_CONFIG,
  DEFAULT_SETTINGS, MODES, MODE_LIMITS, STORAGE_KEYS } from "../constants.js";
import { clamp, parseCustomText } from "./text.js";

export const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function read(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key));
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
  }
}

export function loadSettings() {
  const result = { ...DEFAULT_SETTINGS };
  const saved = read(STORAGE_KEYS.settings);
  if (!saved) return result;
  for (const [key] of COLOR_FIELDS) {
    if (typeof saved[key] === "string" && HEX_RE.test(saved[key])) result[key] = saved[key];
  }
  const anim = Number(saved.anim);
  if (Number.isFinite(anim)) result.anim = clamp(Math.round(anim), ANIM_MIN, ANIM_MAX);
  return result;
}

export function loadConfig() {
  const result = { ...DEFAULT_CONFIG };
  const saved = read(STORAGE_KEYS.config);
  if (!saved) return result;
  if (MODES.includes(saved.mode)) result.mode = saved.mode;
  for (const key of ["time", "words"]) {
    const n = Math.round(Number(saved[key]));
    if (Number.isFinite(n)) result[key] = clamp(n, MODE_LIMITS[key].min, MODE_LIMITS[key].max);
  }
  if (typeof saved.customText === "string" && parseCustomText(saved.customText).length) {
    result.customText = saved.customText.slice(0, CUSTOM_TEXT_LIMIT);
  }
  return result;
}

export function loadRecords() {
  const out = {};
  for (const [key, r] of Object.entries(read(STORAGE_KEYS.records) || {})) {
    if (r && isFinite(r.wpm) && isFinite(r.acc)) {
      out[key] = { wpm: Number(r.wpm), acc: Number(r.acc), date: Number(r.date) || 0 };
    }
  }
  return out;
}
