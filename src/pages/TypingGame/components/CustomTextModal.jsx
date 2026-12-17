import { useEffect, useRef, useState } from "react";
import { CUSTOM_TEXT_LIMIT } from "../constants.js";
import { countLabel, parseCustomText } from "../utils/text.js";
import Modal from "./Modal.jsx";

export default function CustomTextModal({ open, initialText, onClose, onSave }) {
  const [text, setText] = useState(initialText);
  const ref = useRef(null);
  const count = parseCustomText(text).length;

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    el.value = initialText;
    setText(initialText);
    el.focus();
    el.select();
  }, [open]);

  const submit = () => { if (count) onSave(text.slice(0, CUSTOM_TEXT_LIMIT)); };

  return (
    <Modal id="custom-modal" titleId="custom-title" title="Custom text" open={open} onClose={onClose}>
      <p className="modal-hint">Paste or write the text you want to practice. Words are split on spaces and line breaks.</p>
      <textarea id="custom-text" ref={ref} rows={7} spellCheck={false} aria-label="Custom text" value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); }
        }} />
      <div className="modal-actions">
        <span className="modal-hint">{countLabel(count)}</span>
        <div className="action-group">
          <button type="button" className="ctrl-btn" onClick={onClose}>Cancel</button>
          <button type="button" className="primary-btn" disabled={!count} onClick={submit}>Start test</button>
        </div>
      </div>
    </Modal>
  );
}
