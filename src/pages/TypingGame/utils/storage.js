import { ANIM_MAX, ANIM_MIN, COLOR_FIELDS, DEFAULT_SETTINGS, FONT_SIZE_MAX, FONT_SIZE_MIN,
  STORAGE_KEYS } from "../constants.js";
import { clamp } from "./text.js";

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
  const fontSize = Number(saved.fontSize);
  if (Number.isFinite(fontSize)) result.fontSize = clamp(Math.round(fontSize), FONT_SIZE_MIN, FONT_SIZE_MAX);
  return result;
}
