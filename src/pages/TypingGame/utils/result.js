import { STORAGE_KEYS } from "../constants.js";
import { save } from "./storage.js";
import { parseCustomText } from "./text.js";

export const EMPTY_RESULT = { wpm: 0, acc: 0, raw: 0, chars: "0 / 0", time: "0.0s",
  label: "-", isPb: false, title: "", sub: "", empty: true };

function recordKey(config) {
  if (config.mode !== "custom") return config.mode + ":" + config[config.mode];
  const s = parseCustomText(config.customText).join(" ");
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return "custom:" + h;
}

function modeLabel(config, wordCount) {
  if (config.mode === "time") return "time " + config.time + "s";
  if (config.mode === "words") return "words " + config.words;
  return "custom, " + wordCount + " words";
}

export function buildResult(stats, elapsed, config, wordCount, records) {
  const wpm = Math.round(stats.wpm * 100) / 100;
  const acc = Math.round(stats.accuracy * 100) / 100;
  const key = recordKey(config);
  const prev = records[key];
  const isPb = wpm > 0 && (!prev || wpm > prev.wpm || (wpm === prev.wpm && acc > prev.acc));
  const label = modeLabel(config, wordCount);

  if (isPb) {
    records[key] = { wpm, acc, date: Date.now() };
    save(STORAGE_KEYS.records, records);
  }

  let title = "", sub = "";
  if (isPb && !prev) {
    title = "first record set";
    sub = "your starting point for " + label;
  } else if (isPb) {
    title = "new personal best";
    sub = `+${(wpm - prev.wpm).toFixed(1)} wpm, previous best ${Math.round(prev.wpm)}`;
  } else if (prev && wpm > 0) {
    title = `${(prev.wpm - wpm).toFixed(1)} wpm from your best`;
    sub = `personal best ${Math.round(prev.wpm)} wpm, ${Math.round(prev.acc)}% accuracy`;
  }

  return { wpm, acc, raw: Math.round(stats.raw), chars: `${stats.correct} / ${stats.incorrect}`,
    time: (elapsed / 1000).toFixed(1) + "s", label, isPb, title, sub };
}
