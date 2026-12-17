import { WORDS } from "../words.js";

export function randomWords(count, previous = "") {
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