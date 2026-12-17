import { MAX_EXTRA_CHARS, WORDS_AHEAD, WORDS_CHUNK } from "../constants.js";
import { randomWords } from "./generate.js";

let nextId = 0;

export function createTest(reuseWords) {
  const words = reuseWords || randomWords(WORDS_CHUNK + WORDS_AHEAD);
  return { id: ++nextId, initialWords: words.slice(), words, typed: words.map(() => ""), idx: 0, edits: 0 };
}

function setTyped(test, value) {
  const typed = test.typed.slice();
  typed[test.idx] = value;
  return { ...test, typed, edits: test.edits + 1 };
}

export function typeChar(test, ch) {
  const current = test.typed[test.idx];
  if (current.length >= test.words[test.idx].length + MAX_EXTRA_CHARS) return null;
  return setTyped(test, current + ch);
}

export function backspace(test) {
  const { idx, typed, words } = test;
  if (typed[idx].length) return setTyped(test, typed[idx].slice(0, -1));
  if (idx > 0 && typed[idx - 1] !== words[idx - 1]) {
    return { ...test, idx: idx - 1, edits: test.edits + 1 };
  }
  return null;
}

export function nextWord(test) {
  let { words, typed } = test;
  const idx = test.idx + 1;
  if (words.length - idx < WORDS_AHEAD) {
    const more = randomWords(WORDS_CHUNK, words[words.length - 1]);
    words = words.concat(more);
    typed = typed.concat(more.map(() => ""));
  }
  return { ...test, words, typed, idx, edits: test.edits + 1 };
}
