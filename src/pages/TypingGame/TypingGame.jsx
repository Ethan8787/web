import { useEffect, useRef, useState } from "react";
import SettingsIcon from "./components/SettingsIcon.jsx";
import SettingsModal from "./components/SettingsModal.jsx";
import TypingArea from "./components/TypingArea.jsx";
import useKeyboard from "./hooks/useKeyboard.js";
import useSettings from "./hooks/useSettings.js";
import useTypingTest from "./hooks/useTypingTest.js";
import "./TypingGame.css";

export default function TypingGame() {
  const inputRef = useRef(null);
  const modalRef = useRef(null);
  const [modal, setModal] = useState(null);
  const { settings, style, settingsRef, setAnim, setFontSize, setColor, reset: resetSettings } = useSettings();
  const t = useTypingTest(settingsRef, inputRef, modalRef);

  const openModal = (name) => { modalRef.current = name; setModal(name); };
  const closeModal = () => {
    openModal(null);
    t.focusInput();
  };

  useKeyboard({ test: t, inputRef, modalRef, closeModal });
  useEffect(() => { t.focusInput(); }, []);

  return (
      <div className="typing-game" style={style}>
        <button type="button" className="ctrl-btn settings-btn" aria-label="Settings" title="Settings"
                onClick={() => openModal("settings")}>
          <SettingsIcon />
        </button>
        <div className="container page-enter">
          <div className="stage">
            <section id="test-view" className="view visible show" aria-label="Infinite typing test">
                <div id="live-stats" className={t.running && !t.fading ? "active" : ""} aria-live="polite">
                  <span className="live-stat"><strong className="live-wpm">{t.live.wpm}</strong></span>
              </div>
              <TypingArea test={t.test} fading={t.fading} visible
                          inputRef={inputRef} onFocusRequest={t.focusInput} />
            </section>
          </div>
        </div>

        <SettingsModal open={modal === "settings"} onClose={closeModal} settings={settings}
                       setAnim={setAnim} setFontSize={setFontSize} setColor={setColor} reset={resetSettings} />
      </div>
  );
}
