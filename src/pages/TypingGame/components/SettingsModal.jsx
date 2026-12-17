import { useEffect, useRef, useState } from "react";
import { ANIM_MAX, ANIM_MIN, COLOR_FIELDS, FONT_SIZE_MAX, FONT_SIZE_MIN } from "../constants.js";
import Modal from "./Modal.jsx";

export default function SettingsModal({ open, onClose, settings, setAnim, setFontSize, setColor, reset }) {
  const [draft, setDraft] = useState(null);
  const [fontDraft, setFontDraft] = useState(null);
  const doneRef = useRef(null);
  const pct = ((settings.anim - ANIM_MIN) / (ANIM_MAX - ANIM_MIN)) * 100;
  const fontPct = ((settings.fontSize - FONT_SIZE_MIN) / (FONT_SIZE_MAX - FONT_SIZE_MIN)) * 100;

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
      </div>

      <div className="setting-block">
        <div className="setting-head">
          <label htmlFor="s-font-size">Font size</label>
          <div className="num-field">
            <input type="number" id="s-font-size-num" min={FONT_SIZE_MIN} max={FONT_SIZE_MAX} step="1" inputMode="numeric"
              aria-label="Font size in pixels" value={fontDraft ?? settings.fontSize}
              onChange={(e) => {
                setFontDraft(e.target.value);
                if (e.target.value !== "") setFontSize(e.target.value);
              }}
              onBlur={() => setFontDraft(null)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } }} />
            <span className="num-unit">px</span>
          </div>
        </div>
        <input type="range" id="s-font-size" min={FONT_SIZE_MIN} max={FONT_SIZE_MAX} step="1"
          value={settings.fontSize} style={{ "--pct": fontPct + "%" }} aria-valuetext={settings.fontSize + " pixels"}
          onChange={(e) => setFontSize(e.target.value)} />
        <div className="range-scale" aria-hidden="true"><span>Small</span><span>Large</span></div>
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
