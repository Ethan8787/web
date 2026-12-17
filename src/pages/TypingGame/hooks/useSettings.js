import { useRef, useState } from "react";
import { ANIM_MAX, ANIM_MIN, COLOR_FIELDS, DEFAULT_SETTINGS, STORAGE_KEYS } from "../constants.js";
import { loadSettings, save } from "../utils/storage.js";
import { clamp } from "../utils/text.js";

export default function useSettings() {
  const [settings, setSettings] = useState(loadSettings);
  const ref = useRef(settings);

  const update = (next) => {
    ref.current = next;
    setSettings(next);
    save(STORAGE_KEYS.settings, next);
  };

  return {
    settings,
    style: {
      ...Object.fromEntries(COLOR_FIELDS.map(([key]) => ["--tg-" + key, settings[key]])),
      "--tg-anim": settings.anim + "ms",
    },
    settingsRef: ref,
    setColor: (key, value) => update({ ...ref.current, [key]: value }),
    setAnim: (value) => {
      const n = Math.round(Number(value));
      if (Number.isFinite(n)) update({ ...ref.current, anim: clamp(n, ANIM_MIN, ANIM_MAX) });
    },
    reset: () => update({ ...DEFAULT_SETTINGS }),
  };
}
