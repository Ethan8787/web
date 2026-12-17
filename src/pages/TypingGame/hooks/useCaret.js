import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export default function useCaret(test, visible) {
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
