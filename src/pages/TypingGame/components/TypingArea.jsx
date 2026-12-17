import useCaret from "../hooks/useCaret.js";
import Word from "./Word.jsx";

export default function TypingArea({ test, fading, visible, inputRef, onFocusRequest }) {
  const { wordsRef, innerRef, caretRef, typing } = useCaret(test, visible);
  return (
    <div id="typing-area" onClick={onFocusRequest}>
      <div id="words" ref={wordsRef} className={fading ? "fading" : ""}>
        <div id="caret" ref={caretRef} className={typing ? "typing" : ""} />
        <div id="words-inner" ref={innerRef}>
          {test.words.map((word, i) => (
            <Word key={`${test.id}-${i}`} word={word} typed={test.typed[i]} past={i < test.idx} />
          ))}
        </div>
      </div>
      <input id="hidden-input" ref={inputRef} type="text" autoComplete="off" autoCapitalize="off"
        autoCorrect="off" spellCheck={false} aria-label="Typing input"
        onInput={(e) => { e.target.value = ""; }} />
    </div>
  );
}
