import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { computeStats } from "../utils/stats.js";
import { backspace, createTest, nextWord, typeChar } from "../utils/typing.js";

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

export default function useTypingTest(settingsRef, inputRef, modalRef) {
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
