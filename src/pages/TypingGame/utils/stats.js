export function computeStats({ words, typed, idx }, elapsedMs) {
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
