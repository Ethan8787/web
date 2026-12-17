import { useEffect, useRef } from "react";

export default function useKeyboard(options) {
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

      if (test.viewRef.current === "result") {
        if ((tag === "BUTTON" || tag === "A") && (e.key === "Enter" || e.key === " ")) return;
        if (e.key === "Enter" || e.key === "r" || e.key === "R") {
          e.preventDefault();
          test.reset(e.key !== "Enter");
        }
        return;
      }
      test.handleTypingKey(e);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
}
