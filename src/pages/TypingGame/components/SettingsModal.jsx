import { useEffect, useRef, useState } from "react";
import { ANIM_MAX, ANIM_MIN, ANIM_PRESETS, COLOR_FIELDS } from "../constants.js";
import Modal from "./Modal.jsx";

export default function SettingsModal({ open, onClose, settings, setAnim, setColor, reset }) {
  const [draft, setDraft] = useState(null);
  const doneRef = useRef(null);
  const pct = ((settings.anim - ANIM_MIN) / (ANIM_MAX - ANIM_MIN)) * 100;

  useEffect(() => { if (open) doneRef.current.focus(); }, [open]);

  return (
    <Modal id="modal" titleId="modal-title" title="Settings" open={open} onClose={onClose}>
      <div className="setting-block">
        <div className="setting-head">
          <label htmlFor="s-anim">Animation speed</label>
          <div className="num-field">
            <input type="number" id="s-anim-num" min={ANIM_MIN} max={ANIM_MAX} step="10" inputMode="numeric"
              aria-label="Animation duration in milliseconds" value={draft ?? settings.anim}
              onChange={(e) => {
                setDraft(e.target.value);
                if (e.target.value !== "") setAnim(e.target.value);
              }}
              onBlur={() => setDraft(null)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } }} />
            <span className="num-unit">ms</span>
          </div>
        </div>
        <input type="range" id="s-anim" min={ANIM_MIN} max={ANIM_MAX} step="10" value={settings.anim}
          style={{ "--pct": pct + "%" }} aria-valuetext={settings.anim + " milliseconds"}
          onChange={(e) => setAnim(e.target.value)} />
        <div className="range-scale" aria-hidden="true"><span>Instant</span><span>Slow</span></div>
        <div className="preset-row" role="group" aria-label="Animation speed presets">
          {ANIM_PRESETS.map(({ label, value }) => (
            <button key={value} type="button" title={value + " ms"} aria-pressed={settings.anim === value}
              className={"chip" + (settings.anim === value ? " active" : "")}
              onClick={() => setAnim(value)}>{label} {value}</button>
          ))}
        </div>
      </div>

      {COLOR_FIELDS.map(([key, label]) => (
        <div className="setting-row" key={key}>
          <label htmlFor={"c-" + key}>{label}</label>
          <input type="color" id={"c-" + key} value={settings[key]} onChange={(e) => setColor(key, e.target.value)} />
        </div>
      ))}

      <div className="modal-actions">
        <button type="button" className="ctrl-btn" onClick={reset}>Reset to defaults</button>
        <button type="button" className="primary-btn" ref={doneRef} onClick={onClose}>Done</button>
      </div>
    </Modal>
  );
}
