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

export function pickWords(count) {
  if (count > WORDS.length) return randomWords(count);
  const pool = WORDS.slice();
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
