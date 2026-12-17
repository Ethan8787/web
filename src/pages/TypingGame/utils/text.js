export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const parseCustomText = (text) => String(text).split(/\s+/).filter(Boolean);
export const countLabel = (n) => n + (n === 1 ? " word" : " words");
