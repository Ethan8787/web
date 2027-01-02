const STOPS = [
    [0, '#01020c', '#0a1146', '#7c9cfe'],
    [5, '#01020c', '#0a1146', '#7c9cfe'],
    [7, '#070518', '#2a1c5c', '#b08cff'],
    [10, '#020516', '#0b1c5c', '#55b4ff'],
    [16, '#020516', '#0b1c5c', '#55b4ff'],
    [17, '#0e0720', '#3d2058', '#d392e8'],
    [18, '#1a0a14', '#703422', '#ffa257'],
    [19, '#0e0720', '#3d2058', '#d392e8'],
    [20, '#01020c', '#0a1146', '#7c9cfe'],
    [24, '#01020c', '#0a1146', '#7c9cfe'],
];

export const mix = (a, b, f) => '#' + [1, 3, 5].map(i => {
    const from = parseInt(a.slice(i, i + 2), 16), to = parseInt(b.slice(i, i + 2), 16);
    return Math.round(from + (to - from) * f).toString(16).padStart(2, '0');
}).join('');

export function skyNow() {
    const d = new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    const i = STOPS.findIndex(k => k[0] > h);
    const [h0, ...a] = STOPS[i - 1], [h1, ...b] = STOPS[i];
    const [top, low, tint] = a.map((c, n) => mix(c, b[n], (h - h0) / (h1 - h0)));
    return {top, low, tint};
}