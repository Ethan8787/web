import { useEffect, useRef, useState } from "react";
import CustomTextModal from "./components/CustomTextModal.jsx";
import ModeBar from "./components/ModeBar.jsx";
import ResultView from "./components/ResultView.jsx";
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
  const { settings, style, settingsRef, setAnim, setColor, reset: resetSettings } = useSettings();
  const t = useTypingTest(settingsRef, inputRef, modalRef);

  const openModal = (name) => { modalRef.current = name; setModal(name); };
  const closeModal = () => {
    openModal(null);
    if (t.viewRef.current === "test") t.focusInput();
  };

  useKeyboard({ test: t, inputRef, modalRef, closeModal });
  useEffect(() => { t.focusInput(); }, []);

  const setMode = (mode) => {
    if (t.config.mode === mode) return;
    t.updateConfig({ mode });
    if (mode === "custom") openModal("custom");
  };

  const viewClass = (name) =>
      "view" + (t.screen.visible === name ? " visible" + (t.screen.shown ? " show" : "") : "");

  return (
      <div className="typing-game" style={style}>
        <button type="button" className="ctrl-btn settings-btn" aria-label="Settings" title="Settings"
                onClick={() => openModal("settings")}>
          <SettingsIcon />
        </button>
        <div className="container page-enter">
          <header className="topbar">
            <ModeBar config={t.config} dim={t.running && t.view === "test"} onMode={setMode}
                     onAmount={t.setAmount} onEditText={() => openModal("custom")} onDone={t.focusInput} />
          </header>
          <div className="stage">
            <section id="test-view" className={viewClass("test")} aria-label="Typing test">
              <div id="live-stats" className={t.running && !t.fading ? "active" : ""} aria-live="off">
                <span className="live-progress">{t.live.progress}</span>{" "}
                <span className="live-wpm">{t.live.wpm}</span>
              </div>
              <TypingArea test={t.test} fading={t.fading} visible={t.screen.visible}
                          inputRef={inputRef} onFocusRequest={t.focusInput} />
            </section>
            <section id="result-view" className={viewClass("result")} aria-label="Results">
              <ResultView result={t.result} onNext={() => t.reset()} onRepeat={() => t.reset(true)} />
            </section>
          </div>
        </div>

        <SettingsModal open={modal === "settings"} onClose={closeModal} settings={settings}
                       setAnim={setAnim} setColor={setColor} reset={resetSettings} />
        <CustomTextModal open={modal === "custom"} initialText={t.config.customText} onClose={closeModal}
                         onSave={(customText) => { closeModal(); t.updateConfig({ customText }); }} />
      </div>
  );
}
