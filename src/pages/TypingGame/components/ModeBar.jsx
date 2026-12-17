import { useRef, useState } from "react";
import { MODES, MODE_LABELS, MODE_LIMITS, MODE_PRESETS } from "../constants.js";
import { countLabel, parseCustomText } from "../utils/text.js";
import { MODE_ICONS } from "./ModeIcons.jsx";

function SegButton({ active, children, onClick }) {
    return (
        <button type="button" className={"seg-btn" + (active ? " active" : "")}
                aria-pressed={active} onClick={onClick}>{children}</button>
    );
}

function AmountInput({ mode, current, onCommit, onDone }) {
    const [draft, setDraft] = useState(null);
    const draftRef = useRef(null);
    const edit = (value) => { draftRef.current = value; setDraft(value); };
    const isPreset = MODE_PRESETS[mode].includes(current);

    const commit = () => {
        const value = draftRef.current;
        edit(null);
        if (value !== null && value !== "" && Number.isFinite(Number(value))) onCommit(Number(value));
    };

    return (
        <input type="number" className={"amount-input" + (isPreset ? "" : " active")} placeholder="custom"
               min={MODE_LIMITS[mode].min} max={MODE_LIMITS[mode].max} step="1" inputMode="numeric"
               title={MODE_LABELS[mode]} aria-label={MODE_LABELS[mode]}
               value={draft ?? (isPreset ? "" : current)}
               onChange={(e) => edit(e.target.value)} onBlur={commit}
               onKeyDown={(e) => {
                   if (e.key !== "Enter" && e.key !== "Escape") return;
                   e.preventDefault();
                   if (e.key === "Escape") edit(null);
                   else commit();
                   onDone();
               }} />
    );
}

export default function ModeBar({ config, dim, onMode, onAmount, onEditText, onDone }) {
    const { mode } = config;
    return (
        <div id="mode-bar" className={"mode-bar" + (dim ? " dim" : "")} role="toolbar" aria-label="Test mode">
            <div className="seg" id="mode-tabs">
                {MODES.map((m) => <SegButton key={m} active={m === mode} onClick={() => onMode(m)}>{MODE_ICONS[m]}{m}</SegButton>)}
            </div>
            <span className="mode-divider" aria-hidden="true" />
            <div className="seg" id="mode-options">
                {mode === "custom" ? (
                    <>
                        <button type="button" className="seg-btn" onClick={onEditText}>edit text</button>
                        <span className="mode-note">{countLabel(parseCustomText(config.customText).length)}</span>
                    </>
                ) : (
                    <>
                        {MODE_PRESETS[mode].map((v) => (
                            <SegButton key={v} active={config[mode] === v} onClick={() => onAmount(v)}>{v}</SegButton>
                        ))}
                        <AmountInput key={mode} mode={mode} current={config[mode]} onCommit={onAmount} onDone={onDone} />
                    </>
                )}
            </div>
        </div>
    );
}
