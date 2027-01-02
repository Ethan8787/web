import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import "./TypingGame.css";

// ---- constants.js ----
const MAX_EXTRA_CHARS = 19;
const WORDS_AHEAD = 40;
const WORDS_CHUNK = 60;
const CUSTOM_TEXT_LIMIT = 20000;
const ANIM_MIN = 0;
const ANIM_MAX = 1000;
const FONT_SIZE_MIN = 18;
const FONT_SIZE_MAX = 48;

const STORAGE_KEYS = {
    settings: "typing-game-settings-v1",
    config: "offline-typing-test-mode-v1",
    records: "offline-typing-test-pb-v1",
};

const DEFAULT_SETTINGS = {
    anim: 200, fontSize: 30, text: "#777",
    active: "#ffffff", error: "#ff4455",
};

const COLOR_FIELDS = [
    ["text", "Text (untyped)"], ["active", "Active text"],
    ["error", "Error"],
];

// ---- words.js ----
const WORDS = [
    "the", "be", "of", "and", "a", "to", "in", "he", "have", "it",
    "that", "for", "they", "with", "as", "not", "on", "she", "at", "by",
    "this", "we", "you", "do", "but", "from", "or", "which", "one", "would",
    "all", "will", "there", "say", "who", "make", "when", "can", "more", "if",
    "no", "man", "out", "other", "so", "what", "time", "up", "go", "about",
    "than", "into", "could", "state", "only", "new", "year", "some", "take", "come",
    "these", "know", "see", "use", "get", "like", "then", "first", "any", "work",
    "now", "may", "such", "give", "over", "think", "most", "even", "find", "day",
    "also", "after", "way", "many", "must", "look", "before", "great", "back", "through",
    "long", "where", "much", "should", "well", "people", "down", "own", "just", "because",
    "good", "each", "those", "feel", "seem", "how", "high", "too", "place", "little",
    "world", "very", "still", "nation", "hand", "old", "life", "tell", "write", "become",
    "here", "show", "house", "both", "between", "need", "mean", "call", "develop", "under",
    "last", "right", "move", "thing", "general", "school", "never", "same", "another", "begin",
    "while", "number", "part", "turn", "real", "leave", "might", "want", "point", "form",
    "off", "child", "few", "small", "since", "against", "ask", "late", "home", "interest",
    "large", "person", "end", "open", "public", "follow", "during", "present", "without", "again",
    "hold", "govern", "around", "possible", "head", "consider", "word", "program", "problem", "however",
    "lead", "system", "set", "order", "eye", "plan", "run", "keep", "face", "fact",
    "group", "play", "stand", "increase", "early", "course", "change", "help", "line"
];

// ---- utils/text.js ----
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// ---- utils/generate.js ----
function randomWords(count, previous = "") {
    const out = [];
    let last = previous;
    for (let i = 0; i < count; i++) {
        let w;
        do {
            w = WORDS[Math.floor(Math.random() * WORDS.length)];
        } while (w === last);
        out.push(w);
        last = w;
    }
    return out;
}

// ---- utils/stats.js ----
function computeStats({ words, typed, idx }, elapsedMs) {
    let correct = 0, attempted = 0, incorrect = 0;
    for (let i = 0; i <= idx && i < words.length; i++) {
        const t = typed[i], w = words[i];
        for (let k = 0; k < t.length; k++) {
            attempted++;
            if (k < w.length && t[k] === w[k]) correct++;
            else incorrect++;
        }
        if (i < idx) {
            attempted++;
            if (t === w) correct++;
        }
    }
    const wpm = attempted / 5 / (Math.max(elapsedMs, 1) / 60000);
    const accuracy = attempted ? (correct / attempted) * 100 : 100;
    return { correct, incorrect, raw: wpm, wpm, accuracy };
}

// ---- utils/storage.js ----
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function read(key) {
    try {
        const value = JSON.parse(window.localStorage.getItem(key));
        return value && typeof value === "object" ? value : null;
    } catch {
        return null;
    }
}

function save(key, value) {
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
    }
}

function loadSettings() {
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

// ---- utils/typing.js ----
let nextId = 0;

function createTest(reuseWords) {
    const words = reuseWords || randomWords(WORDS_CHUNK + WORDS_AHEAD);
    return { id: ++nextId, initialWords: words.slice(), words, typed: words.map(() => ""), idx: 0, edits: 0 };
}

function setTyped(test, value) {
    const typed = test.typed.slice();
    typed[test.idx] = value;
    return { ...test, typed, edits: test.edits + 1 };
}

function typeChar(test, ch) {
    const current = test.typed[test.idx];
    if (current.length >= test.words[test.idx].length + MAX_EXTRA_CHARS) return null;
    return setTyped(test, current + ch);
}

function backspace(test) {
    const { idx, typed, words } = test;
    if (typed[idx].length) return setTyped(test, typed[idx].slice(0, -1));
    if (idx > 0 && typed[idx - 1] !== words[idx - 1]) {
        return { ...test, idx: idx - 1, edits: test.edits + 1 };
    }
    return null;
}

function nextWord(test) {
    let { words, typed } = test;
    const idx = test.idx + 1;
    if (words.length - idx < WORDS_AHEAD) {
        const more = randomWords(WORDS_CHUNK, words[words.length - 1]);
        words = words.concat(more);
        typed = typed.concat(more.map(() => ""));
    }
    return { ...test, words, typed, idx, edits: test.edits + 1 };
}

// ---- hooks/useSettings.js ----
function useSettings() {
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
            "--tg-font-size": settings.fontSize + "px",
        },
        settingsRef: ref,
        setColor: (key, value) => update({ ...ref.current, [key]: value }),
        setAnim: (value) => {
            const n = Math.round(Number(value));
            if (Number.isFinite(n)) update({ ...ref.current, anim: clamp(n, ANIM_MIN, ANIM_MAX) });
        },
        setFontSize: (value) => {
            const n = Math.round(Number(value));
            if (Number.isFinite(n)) update({ ...ref.current, fontSize: clamp(n, FONT_SIZE_MIN, FONT_SIZE_MAX) });
        },
        reset: () => update({ ...DEFAULT_SETTINGS }),
    };
}

// ---- hooks/useTypingTest.js ----
function useStateRef(initial) {
    const [state, setState] = useState(initial);
    const ref = useRef(state);
    const set = (next) => { ref.current = next; setState(next); };
    return [state, set, ref];
}

const liveStart = () => ({
    wpm: 0,
    progress: 0,
});

function useTypingTest(settingsRef, inputRef, modalRef) {
    const [test, setTest, testRef] = useStateRef(() => createTest());
    const [live, setLive] = useState(liveStart);
    const [running, setRunning] = useState(false);
    const [fading, setFading] = useState(false);

    const timer = useRef({ start: 0, tick: null, delay: null, retry: null });
    const busy = useRef(false);
    const finished = useRef(false);

    const focusInput = () => {
        if (!modalRef.current) inputRef.current?.focus({ preventScroll: true });
    };

    const stopTimer = () => {
        clearInterval(timer.current.tick);
        timer.current.start = 0;
    };

    useEffect(() => () => {
        clearInterval(timer.current.tick);
        clearTimeout(timer.current.delay);
        clearTimeout(timer.current.retry);
    }, []);

    function newTest(reuse) {
        stopTimer();
        finished.current = false;
        const next = createTest(reuse ? testRef.current.initialWords.slice() : null);
        setTest(next);
        setLive(liveStart());
        setRunning(false);
    }

    function reset(reuse = false) {
        if (busy.current) return;
        busy.current = true;
        stopTimer();
        finished.current = false;
        setFading(true);

        timer.current.delay = setTimeout(() => {
            flushSync(() => { newTest(reuse); setFading(false); });
            busy.current = false;
            focusInput();
        }, settingsRef.current.anim);
    }

    function tick() {
        const current = testRef.current;
        const elapsed = performance.now() - timer.current.start;
        setLive({
            wpm: Math.round(computeStats(current, Math.max(elapsed, 1000)).wpm),
            progress: current.idx,
        });
    }

    function handleTypingKey(e) {
        if (busy.current || finished.current) {
            if (e.key.length === 1) e.preventDefault();
            return;
        }
        const isChar = e.key.length === 1 && e.key !== " ";
        if (!isChar && e.key !== " " && e.key !== "Backspace") return;
        e.preventDefault();

        if (!timer.current.start) {
            if (!isChar) return;
            timer.current.start = performance.now();
            timer.current.tick = setInterval(tick, 1000);
            setRunning(true);
        }

        const current = testRef.current;
        let next = null;
        if (e.key === "Backspace") next = backspace(current);
        else if (e.key === " ") {
            if (!current.typed[current.idx]) return;
            next = nextWord(current);
        } else next = typeChar(current, e.key);

        if (!next) return;
        setTest(next);
    }

    return { test, live, running, fading, reset, handleTypingKey, focusInput };
}

// ---- hooks/useKeyboard.js ----
function useKeyboard(options) {
    const latest = useRef(options);
    latest.current = options;

    useEffect(() => {
        function onKeyDown(e) {
            const { test, inputRef, modalRef, closeModal } = latest.current;
            if (modalRef.current) {
                if (e.key === "Escape") closeModal();
                return;
            }
            const tag = e.target?.tagName ?? "";
            if ((tag === "INPUT" && e.target !== inputRef.current) || tag === "SELECT" || tag === "TEXTAREA") return;
            if (e.key === "Tab") {
                e.preventDefault();
                test.reset();
                return;
            }
            if (e.ctrlKey || e.metaKey || e.altKey) return;

            test.handleTypingKey(e);
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, []);
}

// ---- hooks/useCaret.js ----
function useCaret(test, visible) {
    const wordsRef = useRef(null);
    const innerRef = useRef(null);
    const caretRef = useRef(null);
    const scroll = useRef({ id: 0, rows: 0 });
    const latest = useRef(test);
    const [typing, setTyping] = useState(false);

    const update = useCallback(() => {
        const { id, idx, typed } = latest.current;
        const el = innerRef.current.children[idx];
        if (!el) return;
        if (scroll.current.id !== id) {
            scroll.current = { id, rows: 0 };
            innerRef.current.style.transform = "translateY(0px)";
        }
        const rowH = el.offsetHeight;
        if (rowH > 0) {
            const row = Math.round(el.offsetTop / rowH);
            const visibleRow = row - scroll.current.rows;
            if (visibleRow >= 2) scroll.current.rows = row - 1;
            else if (visibleRow < 0) scroll.current.rows = row;
            wordsRef.current.style.height = rowH * 3 + "px";
            innerRef.current.style.transform = `translateY(${-scroll.current.rows * rowH}px)`;
        }
        const letters = el.children;
        const length = typed[idx].length;
        const atEnd = length >= letters.length;
        const target = letters[atEnd ? letters.length - 1 : length];
        const x = target.offsetLeft + (atEnd ? target.offsetWidth : 0);
        const caretHeight = Math.round(target.offsetHeight * 0.8);
        const y = target.offsetTop - scroll.current.rows * rowH + (target.offsetHeight - caretHeight) / 2;
        caretRef.current.style.height = caretHeight + "px";
        caretRef.current.style.transform = `translate(${x}px, ${y}px)`;
    }, []);

    useLayoutEffect(() => {
        latest.current = test;
        update();
    }, [test, visible, update]);

    useEffect(() => {
        window.addEventListener("resize", update);
        document.fonts?.ready.then(() => innerRef.current && update());
        const ro = new ResizeObserver(() => update());
        ro.observe(innerRef.current);
        return () => {
            window.removeEventListener("resize", update);
            ro.disconnect();
        };
    }, [update]);

    useEffect(() => {
        if (!test.edits) return;
        setTyping(true);
        const t = setTimeout(() => setTyping(false), 600);
        return () => clearTimeout(t);
    }, [test.edits]);

    return { wordsRef, innerRef, caretRef, typing };
}

// ---- components/Word.jsx ----
function Word({ word, typed, past }) {
    const letters = (word + typed.slice(word.length)).split("");
    return (
        <div className={"word" + (past && typed !== word ? " error" : "")}>
            {letters.map((ch, k) => {
                let state = "";
                if (k >= word.length) state = " extra";
                else if (k < typed.length) state = typed[k] === word[k] ? " correct" : " incorrect";
                return <span key={k} className={"letter" + state}>{ch}</span>;
            })}
        </div>
    );
}

const MemoWord = memo(Word);

// ---- components/TypingArea.jsx ----
function TypingArea({ test, fading, visible, inputRef, onFocusRequest }) {
    const { wordsRef, innerRef, caretRef, typing } = useCaret(test, visible);
    return (
        <div id="typing-area" onClick={onFocusRequest}>
            <div id="words" ref={wordsRef} className={fading ? "fading" : ""}>
                <div id="caret" ref={caretRef} className={typing ? "typing" : ""} />
                <div id="words-inner" ref={innerRef}>
                    {test.words.map((word, i) => (
                        <MemoWord key={`${test.id}-${i}`} word={word} typed={test.typed[i]} past={i < test.idx} />
                    ))}
                </div>
            </div>
            <input id="hidden-input" ref={inputRef} type="text" autoComplete="off" autoCapitalize="off"
                   autoCorrect="off" spellCheck={false} aria-label="Typing input"
                   onInput={(e) => { e.target.value = ""; }} />
        </div>
    );
}

// ---- components/Modal.jsx ----
function Modal({ id, titleId, title, open, onClose, children }) {
    return (
        <div id={id} className={"modal" + (open ? " open" : "")} role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <div className="modal-backdrop" onClick={onClose} />
            <div className="modal-panel">
                <h2 id={titleId}>{title}</h2>
                {children}
            </div>
        </div>
    );
}

// ---- components/SettingsIcon.jsx ----
function SettingsIcon() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
    );
}

// ---- components/SettingsModal.jsx ----
function SettingsModal({ open, onClose, settings, setAnim, setFontSize, setColor, reset }) {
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

// ---- TypingGame.jsx ----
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