import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MODE_LIMITS, STORAGE_KEYS } from "../constants.js";
import { buildResult, EMPTY_RESULT } from "../utils/result.js";
import { computeStats } from "../utils/stats.js";
import { loadConfig, loadRecords, save } from "../utils/storage.js";
import { clamp } from "../utils/text.js";
import { backspace, createTest, isLastWord, nextWord, typeChar } from "../utils/typing.js";

function useStateRef(initial) {
  const [state, setState] = useState(initial);
  const ref = useRef(state);
  const set = (next) => { ref.current = next; setState(next); };
  return [state, set, ref];
}

const liveStart = (config, test) => ({
  wpm: 0,
  progress: config.mode === "time" ? String(config.time) : "0/" + test.words.length,
});

export default function useTypingTest(settingsRef, inputRef, modalRef) {
  const [config, setConfig, configRef] = useStateRef(loadConfig);
  const [test, setTest, testRef] = useStateRef(() => createTest(configRef.current));
  const [live, setLive] = useState(() => liveStart(configRef.current, testRef.current));
  const [result, setResult] = useState(EMPTY_RESULT);
  const [screen, setScreen] = useState({ visible: "test", shown: true });
  const [view, setView, viewRef] = useStateRef("test");
  const [running, setRunning] = useState(false);
  const [fading, setFading] = useState(false);

  const records = useRef(null);
  records.current ??= loadRecords();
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
    const next = createTest(configRef.current, reuse ? testRef.current.initialWords.slice() : null);
    setTest(next);
    setLive(liveStart(configRef.current, next));
    setRunning(false);
  }

  function showView(name) {
    flushSync(() => setScreen({ visible: name, shown: false }));
    void document.getElementById(name + "-view")?.offsetWidth;
    flushSync(() => setScreen({ visible: name, shown: true }));
  }

  function reset(reuse = false) {
    if (busy.current) return;
    busy.current = true;
    const fromResult = viewRef.current === "result";

    if (fromResult) {
      setView("test");
      setScreen((s) => ({ ...s, shown: false }));
    } else {
      stopTimer();
      finished.current = false;
      setFading(true);
    }

    timer.current.delay = setTimeout(() => {
      flushSync(() => { newTest(reuse); setFading(false); });
      if (fromResult) showView("test");
      busy.current = false;
      focusInput();
    }, settingsRef.current.anim);
  }

  function finish() {
    if (finished.current) return;
    finished.current = true;
    busy.current = true;
    const { mode, time } = configRef.current;
    const current = testRef.current;
    const elapsed = mode === "time" ? time * 1000 : Math.max(performance.now() - timer.current.start, 1);
    stopTimer();
    const stats = computeStats(current, elapsed);
    const total = current.words.length;

    setLive({ wpm: Math.round(stats.wpm), progress: mode === "time" ? "0" : `${total}/${total}` });
    setResult(buildResult(stats, elapsed, configRef.current, total, records.current));
    setView("result");
    setScreen((s) => ({ ...s, shown: false }));

    timer.current.delay = setTimeout(() => {
      showView("result");
      busy.current = false;
      focusInput();
    }, settingsRef.current.anim);
  }

  function tick() {
    const { mode, time } = configRef.current;
    const current = testRef.current;
    const elapsed = performance.now() - timer.current.start;
    if (mode === "time" && elapsed >= time * 1000) return finish();
    setLive({
      wpm: Math.round(computeStats(current, Math.max(elapsed, 1000)).wpm),
      progress: mode === "time"
        ? String(Math.max(0, Math.ceil(time - elapsed / 1000)))
        : `${Math.min(current.idx, current.words.length)}/${current.words.length}`,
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
      if (isLastWord(current, configRef.current)) return finish();
      next = nextWord(current, configRef.current);
    } else next = typeChar(current, e.key);

    if (!next) return;
    setTest(next);
    if (isChar && isLastWord(next, configRef.current) && next.typed[next.idx] === next.words[next.idx]) {
      finish();
    }
  }

  function restart() {
    clearTimeout(timer.current.retry);
    if (busy.current) timer.current.retry = setTimeout(restart, 30);
    else reset();
  }

  function updateConfig(patch) {
    const next = { ...configRef.current, ...patch };
    setConfig(next);
    save(STORAGE_KEYS.config, next);
    restart();
  }

  function setAmount(value) {
    const { mode } = configRef.current;
    const { min, max } = MODE_LIMITS[mode];
    updateConfig({ [mode]: clamp(Math.round(value), min, max) });
  }

  return { config, test, live, result, screen, view, viewRef, running, fading,
    reset, handleTypingKey, updateConfig, setAmount, focusInput };
}
