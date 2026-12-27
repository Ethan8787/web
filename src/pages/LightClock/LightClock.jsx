import {useCallback, useEffect, useRef, useState} from 'react';
import './LightClock.css';

const STORAGE_KEY = 'water-clock';

const defaults = {
    theme: 'auto', transition: 'random', rain: 5, speed: 2, scale: 0.75, size: 1, bright: 1, vary: 2, mirror: 2,
};

const effects = ['morph', 'rain', 'burst', 'vortex', 'gather', 'mist'];

const themeOptions = [
    {value: 'auto', label: '自動', color: '#cfd8ff'},
    {value: 'dawn', label: '清晨淡紫', color: '#b08cff'},
    {value: 'day', label: '白天藍', color: '#55b4ff'},
    {value: 'dusk', label: '傍晚暖橘', color: '#ff9f46'},
    {value: 'night', label: '深夜靛藍', color: '#4a5cff'},
];

const transitionOptions = [
    {value: 'random', label: '隨機'},
    {value: 'cycle', label: '循環'},
    {value: 'morph', label: '水珠重組'},
    {value: 'rain', label: '落雨重生'},
    {value: 'burst', label: '煙花綻放'},
    {value: 'vortex', label: '漩渦'},
    {value: 'gather', label: '聚星'},
    {value: 'mist', label: '化霧上升'},
];

const sliders = [
    {key: 'rain', label: '雨量', min: 0, max: 10},
    {key: 'speed', label: '雨速', min: 0, max: 4},
    {key: 'scale', label: '時間大小', min: 0, max: 1.5},
    {key: 'size', label: '粒子大小', min: 0, max: 2},
    {key: 'bright', label: '粒子亮度', min: 0, max: 2},
    {key: 'vary', label: '亮度差異', min: 0, max: 4},
    {key: 'mirror', label: '倒影濃度', min: 0, max: 4},
];

const night = ['#4a5cff', '#0a1146', '#01020c', '#7f8cff'];
const dawn = ['#b08cff', '#2a1c5c', '#070518', '#c3a8ff'];
const day = ['#55b4ff', '#0b1c5c', '#020516', '#7fb8ff'];
const dusk = ['#ff9f46', '#4f2430', '#170813', '#ffb97c'];
const keys = [[0, night], [5, night], [7, dawn], [10, day], [16, day], [18, dusk], [20, night], [24, night]];
const themeHour = {auto: null, dawn: 7, day: 12, dusk: 18, night: 23};
const mix = (a, b, f) => '#' + [1, 3, 5].map(i => {
    const u = parseInt(a.slice(i, i + 2), 16), v = parseInt(b.slice(i, i + 2), 16);
    return Math.round(u + (v - u) * f).toString(16).padStart(2, '0');
}).join('');

function paletteAt(theme) {
    const d = new Date();
    const h = themeHour[theme] ?? d.getHours() + d.getMinutes() / 60;
    const i = keys.findIndex(k => k[0] > h);
    const [h0, a] = keys[i - 1], [h1, b] = keys[i];
    return a.map((c, n) => mix(c, b[n], (h - h0) / (h1 - h0)));
}

function makeSprite(color) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const g = sprite.getContext('2d');
    g.scale(2, 2);
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, color);
    r.addColorStop(0.26, color);
    r.addColorStop(0.44, color + '38');
    r.addColorStop(1, color + '00');
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
    return sprite;
}

function attachInput(canvas, signal, clock) {
    let cut = null, sliced = false, inside = false, holdTimer = 0;
    const on = (target, type, fn) => target.addEventListener(type, fn, {signal});

    const move = e => {
        if (cut) {
            if (Math.hypot(e.clientX - cut.x, e.clientY - cut.y) > 6) {
                clock.slice(cut.x, cut.y, e.clientX, e.clientY);
                cut = {x: e.clientX, y: e.clientY};
                sliced = true;
            }
            return;
        }
        const over = clock.isOverClock(e);
        if (over && !inside) clock.ripple(e.clientX, e.clientY, false);
        inside = over;
    };
    const leave = () => {
        if (!cut) inside = false;
    };

    on(canvas, 'pointermove', move);
    on(canvas, 'pointerdown', e => {
        canvas.setPointerCapture(e.pointerId);
        cut = {x: e.clientX, y: e.clientY};
        sliced = false;
    });
    on(canvas, 'pointerup', e => {

        if (cut && !sliced) clock.ripple(e.clientX, e.clientY, true);
        cut = null;
        inside = clock.isOverClock(e);
        if (e.pointerType !== 'mouse') leave();
    });
    on(canvas, 'pointerleave', leave);
    on(canvas, 'pointercancel', () => {
        cut = null;
        inside = false;
    });

    function releaseKey() {
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = 0;
            clock.replay();
        } else if (clock.isCharging()) clock.burst();
    }

    on(window, 'keydown', e => {
        if (e.key.toLowerCase() !== 'r' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        holdTimer = setTimeout(() => {
            holdTimer = 0;
            clock.startCharge();
        }, 200);
    });
    on(window, 'keyup', e => {
        if (e.key.toLowerCase() === 'r') releaseKey();
    });

    on(window, 'blur', () => {
        if (holdTimer || clock.isCharging()) releaseKey();
    });

    return {
        reset() {
            clearTimeout(holdTimer);
            holdTimer = 0;
            cut = null;
            inside = false;
        },
    };
}

function createClock(canvas, initial) {
    const ctx = canvas.getContext('2d', {alpha: false});
    const rand = (a, b) => a + Math.random() * (b - a);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cfg = {...initial};
    let W, H, cy, water, dots = [], rings = [], rain = [], sparks = [], shown = '', bg;
    let pal, sprite, light = false;

    function updatePalette() {
        pal = paletteAt(cfg.theme);
        light = [1, 3, 5].reduce((sum, i) => sum + parseInt(pal[1].slice(i, i + 2), 16), 0) / 3 > 90;
        sprite = makeSprite(pal[0]);
        bg = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, Math.max(W, H) * 0.7);
        bg.addColorStop(0, pal[1]);
        bg.addColorStop(1, pal[2]);
        paintBackdrop();
    }

    function writeTime(force) {
        const d = new Date();
        const text = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        if (text === shown && !force) return;
        shown = text;
        updatePalette();

        const fx = force || calm || charge ? 'morph' : pickTransition();
        if (fx === 'rain' || fx === 'mist') {
            leaving = dots.map(p => ({
                ...p, vy: 0, mist: fx === 'mist', life: 1,
                wait: rand(0, 0.7), floor: water + rand(6, (H - water) * 0.6)
            }));
            dots = [];
        }


        const g = mask.getContext('2d', {willReadFrequently: true});
        g.font = '800 100px system-ui, sans-serif';
        const size = Math.min(W * 0.68 / g.measureText(text).width * 100, H * 0.3) * cfg.scale;
        g.font = `800 ${size}px system-ui, sans-serif`;
        const mw = Math.ceil(g.measureText(text).width + 20), mh = Math.ceil(size * 1.4);
        const left = Math.floor(W / 2 - mw / 2), top = Math.floor(cy - mh / 2);
        mask.width = mw;
        mask.height = mh;
        g.font = `800 ${size}px system-ui, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, W / 2 - left, cy - top);
        const px = g.getImageData(0, 0, mw, mh).data;

        const step = Math.max(3, Math.round(size / 34));
        const targets = [];
        for (let y = 0; y < mh; y += step)
            for (let x = 0; x < mw; x += step)
                if (px[(y * mw + x) * 4 + 3] > 128) targets.push({x: x + left, y: y + top});
        const xs = targets.map(p => p.x), ys = targets.map(p => p.y);
        box = {l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys)};
        for (let i = targets.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [targets[i], targets[j]] = [targets[j], targets[i]];
        }

        if (fx === 'vortex') {
            targets.sort((a, b) => a.x - b.x);
            dots.sort((a, b) => a.x - b.x);
        }
        dirty = true;

        dots = targets.map((t, i) => {
            const p = dots[i] || (fx === 'rain' || fx === 'mist'
                ? {x: t.x + rand(-8, 8), y: water + rand(6, (H - water) * 0.6), vx: 0, vy: 0, wait: rand(0.4, 1.5)}
                : {x: rand(0, W), y: rand(-H, 0), vx: 0, vy: 0, wait: 0});
            p.tx = t.x;
            p.ty = t.y;
            p.size = step * rand(2, 2.8);
            p.r = rand(-1, 1);
            p.wait = fx === 'rain' || fx === 'mist' ? p.wait : 0;
            p.tw = null;
            p.hold = p.ox = p.oy = 0;
            const dx = p.x - W / 2, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
            if (fx === 'burst') {
                const v = rand(350, 850);
                p.vx = dx / d * v;
                p.vy = dy / d * v - 80;
            } else if (fx === 'vortex' || fx === 'gather') {
                p.tw = {fx, k: -rand(0, 0.25), x: p.x, y: p.y};
            }
            return p;
        });
    }

    let lastEffect = '';

    function pickTransition() {

        if (cfg.transition === 'cycle')
            return lastEffect = effects[(effects.indexOf(lastEffect) + 1) % effects.length];
        if (cfg.transition !== 'random') return cfg.transition;
        const pool = effects.filter(e => e !== lastEffect);
        return lastEffect = pool[Math.floor(Math.random() * pool.length)];
    }

    function tween(p, dt) {
        const w = p.tw;
        w.k += dt / 1.4;
        const k = Math.min(1, Math.max(0, w.k));
        const e = k * k * k * (k * (k * 6 - 15) + 10);
        let x = w.x + (p.tx - w.x) * e - W / 2, y = w.y + (p.ty - w.y) * e - cy;
        if (w.fx === 'vortex') {
            const a = e * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), z = 1 - Math.sin(e * Math.PI) * 0.35;
            [x, y] = [(x * c - y * n) * z, (x * n + y * c) * z];
        } else {
            const z = 1 - Math.sin(e * Math.PI) * 0.94;
            x *= z;
            y *= z;
        }
        p.x = W / 2 + x;
        p.y = cy + y;
        p.vx = p.vy = 0;
        if (w.k >= 1) p.tw = null;
    }


    function newRain(y) {
        const d = Math.random();
        return {
            x: rand(0, W), y, d, floor: water + 8 + d * (H - water - 16),
            len: 14 + d * 28, v: 280 + d * 260
        };
    }

    function makeRain() {
        const count = Math.round(W / 14 * cfg.rain);
        while (rain.length < count) rain.push(newRain(rand(0, water)));
        rain.length = count;
    }

    function resize() {
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        W = innerWidth;
        H = innerHeight;
        cy = H * 0.44;
        water = H * 0.68;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        makeRidge();
        dots = [];
        leaving = [];
        rings = [];
        sparks = [];
        rain = [];
        makeRain();
        writeTime(true);
    }

    const glow = p => 0.98 + p.r * 0.21 * cfg.vary;

    function bead(x, y, size, alpha, g = ctx) {
        g.globalAlpha = Math.min(1, alpha * cfg.bright * (light ? 1.5 : 1));
        size *= cfg.size;
        g.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    }

    function reflect(x, y, size, alpha, t) {
        const ry = water + Math.abs(water - y) * 0.55;
        const sway = Math.sin(ry / 7 + t * 2.4) * (ry - water) * 0.07;
        bead(x + sway, ry, size * 0.9, alpha * cfg.mirror * (light ? 1.4 : 1));
    }

    let ridge = [], leaving = [];
    let box = {l: 0, r: 0, t: 0, b: 0};

    function makeRidge() {
        ridge = Array.from({length: 41}, (_, i) =>
            water - H * (0.045 + 0.04 * Math.abs(Math.sin(i * 0.47 + 1)) + rand(0, 0.025)));
    }

    function paintBackdrop() {
        backdrop.width = canvas.width;
        backdrop.height = canvas.height;
        const g = backdrop.getContext('2d', {alpha: false});
        g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
        g.fillStyle = bg;
        g.fillRect(0, 0, W, H);
        g.globalAlpha = 0.35;
        g.fillStyle = light ? '#3f587a' : pal[2];
        g.beginPath();
        g.moveTo(0, water);
        ridge.forEach((y, i) => g.lineTo(i / 40 * W, y));
        g.lineTo(W, water);
        g.fill();
        dirty = true;
    }

    function paintDigits() {
        const dpr = canvas.width / W, pad = 40;
        const x = Math.floor(box.l - pad), y = Math.floor(box.t - pad);
        digits.width = Math.ceil((box.r - x + pad) * dpr);
        digits.height = Math.ceil((box.b - y + pad) * dpr);
        const g = digits.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
        g.globalCompositeOperation = light ? 'source-over' : 'lighter';
        for (const p of dots) bead(p.tx, p.ty, p.size * 0.85, 0.62 * glow(p), g);
        mirrored.width = digits.width;
        mirrored.height = Math.ceil(digits.height * 0.55);
        const m = mirrored.getContext('2d');
        const top = water + (water - y - digits.height / dpr) * 0.55;
        m.setTransform(dpr, 0, 0, dpr, -x * dpr, -top * dpr);
        m.globalCompositeOperation = g.globalCompositeOperation;
        for (const p of dots) bead(p.tx, water + (water - p.ty) * 0.55, p.size * 0.9,
            0.11 * glow(p) * cfg.mirror * (light ? 1.4 : 1), m);
        mirrorAt = {top, h: mirrored.height / dpr};
        digitsAt = {x, y, w: digits.width / dpr, h: digits.height / dpr};
        dirty = false;
    }

    const resting = p => !p.tw && !(p.free > 0) && !(p.wait > 0) && !(p.hold > 0) &&
        Math.abs(p.x - p.tx) < 0.3 && Math.abs(p.y - p.ty) < 0.3 &&
        Math.abs(p.vx) < 2 && Math.abs(p.vy) < 2;

    const backdrop = document.createElement('canvas'), digits = document.createElement('canvas');
    const mirrored = document.createElement('canvas'), mask = document.createElement('canvas');
    let charge = null, mirrorAt, raf = 0, timer = 0, busy = false;
    let dirty = true, digitsAt, due = 0, waves = [], trail = [];
    let last = performance.now();

    function frame(now) {
        raf = requestAnimationFrame(frame);
        if (!busy) {
            if (now < due - 1) return;
            due = Math.max(due + 1000 / 60, now);
        }
        const dt = Math.min((now - last) / 1000, 0.033);
        last = now;
        const t = calm ? 0 : now / 1000;
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.drawImage(backdrop, 0, 0, W, H);
        ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
        ctx.strokeStyle = pal[3];
        ctx.lineWidth = 1;
        ctx.globalAlpha = light ? 0.4 : 0.18;
        ctx.beginPath();
        for (const r of rain) {
            r.y += r.v * dt * cfg.speed * (calm ? 0.25 : 1);
            if (r.y >= r.floor) {

                rings.push({x: r.x, y: r.floor, age: 0, size: 10 + r.d * 30});
                for (let i = 0; i < 3; i++)
                    sparks.push({
                        x: r.x,
                        y: r.floor,
                        floor: r.floor,
                        vx: rand(-45, 45),
                        vy: rand(-130, -40) * (0.5 + r.d)
                    });
                Object.assign(r, newRain(rand(-H * 0.5, 0)));
            }
            ctx.moveTo(r.x, r.y - r.len);
            ctx.lineTo(r.x, r.y);
        }
        ctx.stroke();

        ctx.fillStyle = pal[3];
        ctx.globalAlpha = 0.45;
        sparks = sparks.filter(s => {
            s.vy += 520 * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            ctx.fillRect(s.x, s.y, 1.4, 1.4);
            return s.y < s.floor;
        });

        waves = waves.filter(w => (w.age += dt) < 1.9);

        leaving = leaving.filter(p => {
            if ((p.wait -= dt) <= 0) {
                if (p.mist) {
                    p.life -= dt * 0.8;
                    p.y -= (40 + p.size * 6) * dt;
                    p.x += Math.sin(p.y / 18 + p.r * 6) * 22 * dt;
                } else {
                    p.vy += 900 * dt;
                    p.y += p.vy * dt;
                }
            }
            if (p.mist ? p.life > 0 : p.y < p.floor) {
                const a = p.mist ? p.life : 1;
                bead(p.x, p.y, p.size * (p.mist ? 1.7 - a * 0.85 : 0.85), 0.62 * glow(p) * a);
                reflect(p.x, p.y, p.size, 0.11 * a, t);
                return true;
            }
            if (!p.mist && Math.random() < 0.08) rings.push({x: p.x, y: p.floor, age: 0, size: rand(14, 34)});
            return false;
        });


        const still = !charge && !waves.length && !leaving.length && dots.every(resting);
        if (still) {
            if (dirty) paintDigits();
            ctx.globalAlpha = 1;
            ctx.drawImage(digits, digitsAt.x, digitsAt.y, digitsAt.w, digitsAt.h);

            const k = mirrored.width / digitsAt.w;
            for (let y = 0; y < mirrorAt.h; y += 3) {
                const h = Math.min(3, mirrorAt.h - y), ry = mirrorAt.top + y;
                const sway = Math.sin(ry / 7 + t * 2.4) * (ry - water) * 0.07;
                ctx.drawImage(mirrored, 0, y * k, mirrored.width, h * k, digitsAt.x + sway, ry, digitsAt.w, h);
            }
        }
        if (charge) charge.t += dt;
        let n = -1;
        for (const p of still ? [] : dots) {
            n++;
            if (p.wait > 0) {
                p.wait -= dt;
                if (p.wait <= 0) {
                    if (Math.random() < 0.08) rings.push({x: p.x, y: p.y, age: 0, size: rand(14, 30)});
                }
                continue;
            }
            if (p.hold > 0 && (p.hold -= dt) <= 0) p.ox = p.oy = 0;
            let ax = (p.tx + (p.ox || 0) - p.x) * 30, ay = (p.ty + (p.oy || 0) - p.y) * 30;
            if (charge) {

                const a = n * 2.39996 + charge.t * (2 + Math.min(charge.t, 3) * 2);
                const d = Math.sqrt(n / dots.length) * (34 - Math.min(charge.t, 2) * 10);
                const damp = Math.exp(-10 * dt);
                p.vx = (p.vx + (W / 2 + Math.cos(a) * d - p.x) * 45 * dt) * damp;
                p.vy = (p.vy + (cy + Math.sin(a) * d - p.y) * 45 * dt) * damp;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            } else if (p.free > 0) {

                p.free -= dt;
                p.vx = (p.vx + (p.fx - p.x) * 40 * dt) * Math.exp(-10 * dt);
                p.vy = (p.vy + (p.fy + Math.sin(t * 2 + p.r * 9) * 5 - p.y) * 40 * dt) * Math.exp(-10 * dt);
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            } else if (p.tw) tween(p, dt);
            else {
                p.vx = (p.vx + ax * dt) * Math.exp(-7 * dt);
                p.vy = (p.vy + ay * dt) * Math.exp(-7 * dt);
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            }


            let x = p.x, y = p.y, zoom = 1, shine = 0;
            for (const w of waves) {
                const dx = p.x - w.x, dy = p.y - w.y, dist = Math.hypot(dx, dy) || 1;
                const diff = dist - w.age * 220;
                if (Math.abs(diff) > 28) continue;
                const lift = Math.cos(diff / 28 * Math.PI / 2) * (1 - w.age / 1.9) * (calm ? 0.3 : 1);
                x += dx / dist * lift * 7;
                y += dy / dist * lift * 7;
                zoom = Math.min(1.35, zoom + lift * 0.25);
                shine = Math.max(shine, lift * (w.click ? 0.75 : 0.8));
            }
            bead(x, y, p.size * 0.85 * zoom, 0.62 * glow(p) + shine * 0.38);
            if (shine > 0.05) bead(x, y, p.size * 0.7, shine * 0.3);

            if (y < water) reflect(x, y, p.size * zoom, 0.11 * glow(p), t);
        }


        trail = trail.filter(k => (k.age += dt) < 0.3);
        ctx.strokeStyle = '#eaf6ff';


        trail.forEach((k, i) => {
            const prev = trail[i - 1], next = trail[i + 1];
            const joined = prev && prev.x2 === k.x1 && prev.y2 === k.y1;
            const continues = next && next.x1 === k.x2 && next.y1 === k.y2;
            const fade = 1 - k.age / 0.3;
            ctx.globalAlpha = fade * 0.7;
            ctx.lineWidth = fade * 3;
            ctx.beginPath();
            if (joined) {
                ctx.moveTo((prev.x1 + prev.x2) / 2, (prev.y1 + prev.y2) / 2);
                ctx.quadraticCurveTo(k.x1, k.y1, (k.x1 + k.x2) / 2, (k.y1 + k.y2) / 2);
            } else {
                ctx.moveTo(k.x1, k.y1);
                ctx.lineTo((k.x1 + k.x2) / 2, (k.y1 + k.y2) / 2);
            }
            if (!continues) ctx.lineTo(k.x2, k.y2);
            ctx.stroke();
        });


        rings = rings.filter(r => (r.age += dt) < 1.4);
        ctx.strokeStyle = pal[3];
        ctx.lineWidth = 1;
        for (const r of rings) {
            if (r.age < 0) continue;
            const k = r.age / 1.4, radius = r.size * (1 - (1 - k) * (1 - k));
            ctx.globalAlpha = 0.4 * (1 - k);
            ctx.beginPath();
            ctx.ellipse(r.x, r.y, radius, radius * 0.24, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        busy = !still || trail.length > 0;
    }

    function ripple(x, y, click) {
        waves.push({x, y, age: 0, click});
        if (waves.length > 12) waves.shift();
    }

    const overClock = e => e.clientX > box.l - 12 && e.clientX < box.r + 12 &&
        e.clientY > box.t - 12 && e.clientY < box.b + 12;

    function slice(x1, y1, x2, y2) {
        trail.push({x1, y1, x2, y2, age: 0});
        const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
        for (const p of dots) {
            const along = (p.tx - x1) * ux + (p.ty - y1) * uy;
            const side = (p.ty - y1) * ux - (p.tx - x1) * uy;
            const d = Math.abs(side);
            if (along < -6 || along > len + 6 || d > 70) continue;
            const gap = 20 * Math.min(1, (70 - d) / 40) * (side < 0 ? -1 : 1);
            p.ox = -uy * gap;
            p.oy = ux * gap;
            p.hold = 0.3;
        }
    }

    function startCharge() {
        charge = {t: 0};
        leaving = [];
        for (const p of dots) {
            p.tw = null;
            p.wait = p.free = p.hold = p.ox = p.oy = 0;
        }
    }

    function burst() {
        const power = (0.7 + Math.min(charge.t, 2) * 0.3) * (calm ? 0.3 : 1);
        charge = null;

        const reach = calm ? 0.3 : 1;
        for (const p of dots) {

            p.fx = p.tx + (rand(8, W - 8) - p.tx) * reach;
            p.fy = p.ty + (rand(8, H - 8) - p.ty) * reach;
            p.vx = (p.fx - p.x) * rand(5, 8) * power;
            p.vy = (p.fy - p.y) * rand(5, 8) * power;
            p.free = 1;
        }
        waves.push({x: W / 2, y: cy, age: 0, click: true});
        for (let i = 0; i < 3; i++) rings.push({x: W / 2, y: water + 20, age: -i * 0.15, size: 60 + i * 55});
    }

    const replay = () => {
        shown = '';
        writeTime();
    };

    function update(patch) {
        const changed = Object.keys(patch).filter(k => cfg[k] !== patch[k]);
        if (!changed.length) return;
        Object.assign(cfg, patch);
        dirty = true;
        if (changed.includes('theme')) updatePalette();
        if (changed.includes('rain')) makeRain();
        if (changed.includes('scale')) writeTime(true);
    }

    const events = new AbortController();
    const {signal} = events;
    const input = attachInput(canvas, signal, {
        replay, ripple, slice, startCharge, burst,
        isCharging: () => !!charge,
        isOverClock: overClock,
    });

    function pause() {
        input.reset();
        charge = null;
        cancelAnimationFrame(raf);
        clearInterval(timer);
    }

    function resume(back) {
        pause();
        last = due = performance.now();
        rings = [];
        sparks = [];
        waves = [];
        trail = [];
        leaving = [];
        writeTime(true);
        if (back) for (const p of dots) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = p.vy = 0;
        }
        timer = setInterval(writeTime, 500);
        raf = requestAnimationFrame(frame);
    }

    let resizing;
    addEventListener('resize', () => {
        clearTimeout(resizing);
        resizing = setTimeout(resize, 120);
    }, {signal});
    document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume(true), {signal});
    resize();
    if (!document.hidden) resume();

    return {
        update,
        replay,
        destroy() {
            events.abort();
            clearTimeout(resizing);
            pause();
        },
    };
}

function load() {
    const cfg = {...defaults};
    try {
        Object.assign(cfg, JSON.parse(localStorage.getItem(STORAGE_KEY)));
    } catch { /* ignore */
    }
    if (['flip', 'wave'].includes(cfg.transition)) cfg.transition = 'random';
    return cfg;
}

function useSettings(clockRef) {
    const [settings, setSettings] = useState(load);

    const [preview, setPreview] = useState({});
    const current = useRef({...settings});
    const frames = useRef({});

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch { /* ignore */
        }
    }, [settings]);

    useEffect(() => {
        const running = frames.current;
        return () => Object.values(running).forEach(cancelAnimationFrame);
    }, []);

    const apply = useCallback((key, value) => {
        current.current[key] = value;
        setSettings(s => ({...s, [key]: value}));
        setPreview(({[key]: _, ...rest}) => rest);
        clockRef.current?.update({[key]: value});
    }, [clockRef]);

    const set = useCallback((key, value) => {
        cancelAnimationFrame(frames.current[key]);
        apply(key, value);
    }, [apply]);

    const glide = useCallback((key, to) => {
        cancelAnimationFrame(frames.current[key]);
        const from = current.current[key], start = performance.now();
        const step = now => {
            const k = Math.min(1, Math.max(0, (now - start) / 320));
            const v = from + (to - from) * (1 - Math.pow(1 - k, 3));

            if (key === 'scale' && k < 1) setPreview(p => ({...p, [key]: v}));
            else apply(key, v);
            if (k < 1) frames.current[key] = requestAnimationFrame(step);
        };
        frames.current[key] = requestAnimationFrame(step);
    }, [apply]);

    const reset = useCallback(() => {
        set('theme', defaults.theme);
        set('transition', defaults.transition);
        sliders.forEach(({key}) => glide(key, defaults[key]));
    }, [set, glide]);

    return {settings, shown: {...settings, ...preview}, set, glide, reset};
}

function Dropdown({label, options, value, open, onToggle, onChoose}) {
    const selected = options.find(o => o.value === value);
    return (
        <>
            <div className="wc-row">
                {label}
                <button type="button" className="wc-select" aria-haspopup="listbox" aria-expanded={open}
                        onClick={onToggle}>
                    {selected?.label}
                </button>
            </div>
            <div className={open ? 'wc-list open' : 'wc-list'}>
                <div role="listbox">
                    {options.map(o => (
                        <button type="button" role="option" key={o.value} aria-selected={o.value === value}
                                style={o.color && {'--c': o.color}} onClick={() => onChoose(o.value)}>
                            {o.color && <i/>}
                            {o.label}
                        </button>
                    ))}
                </div>
            </div>
        </>
    );
}

function RangeSlider({label, min, max, value, onChange, onGlide}) {
    const drag = useRef(null);

    const valueAt = e => {
        const r = e.currentTarget.getBoundingClientRect();
        const k = Math.min(1, Math.max(0, (e.clientX - r.left - 7) / (r.width - 14)));
        return min + k * (max - min);
    };
    const down = e => {
        e.preventDefault();
        e.currentTarget.focus();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {x: e.clientX, moved: false};
        onGlide(valueAt(e));
    };
    const move = e => {
        const d = drag.current;
        if (!d || (!d.moved && Math.abs(e.clientX - d.x) < 4)) return;
        d.moved = true;
        onChange(valueAt(e));
    };
    const up = () => {
        drag.current = null;
    };

    return (
        <label>
            {label}
            <input type="range" min={min} max={max} step="any" value={value}
                   style={{'--p': `${(value - min) / (max - min) * 100}%`}}
                   onChange={e => onChange(Number(e.target.value))}
                   onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}/>
        </label>
    );
}

function SettingsPanel({values, onSet, onGlide, onReset, onTransition}) {
    const [open, setOpen] = useState(false);
    const [list, setList] = useState(null);

    const togglePanel = () => {
        if (open) setList(null);
        setOpen(!open);
    };
    const toggleList = name => setList(list === name ? null : name);
    return (
        <>
            <button type="button" className="wc-gear" aria-label="設定" title="設定" aria-expanded={open}
                    onClick={togglePanel}>
                <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor"
                     strokeWidth="1.7" strokeLinecap="round">
                    <path d="M4 7h9M19 7h1M4 17h1M11 17h9"/>
                    <circle cx="16" cy="7" r="3"/>
                    <circle cx="8" cy="17" r="3"/>
                </svg>
            </button>

            <div className={open ? 'wc-panel open' : 'wc-panel'}>
                <Dropdown label="時間色調" options={themeOptions} value={values.theme} open={list === 'theme'}
                          onToggle={() => toggleList('theme')}
                          onChoose={v => {
                              onSet('theme', v);
                              setList(null);
                          }}/>
                <Dropdown label="時間轉場" options={transitionOptions} value={values.transition} open={list === 'fx'}
                          onToggle={() => toggleList('fx')}
                          onChoose={v => {
                              onTransition(v);
                              setList(null);
                          }}/>
                {sliders.map(({key, ...s}) => (
                    <RangeSlider key={key} {...s} value={values[key]}
                                 onChange={v => onSet(key, v)} onGlide={v => onGlide(key, v)}/>
                ))}
                <button type="button" className="wc-reset" onClick={onReset}>恢復預設</button>
            </div>
        </>
    );
}

export default function LightClock() {
    const canvasRef = useRef(null);
    const clockRef = useRef(null);
    const {settings, shown, set, glide, reset} = useSettings(clockRef);
    const latest = useRef(settings);
    latest.current = settings;

    useEffect(() => {
        const clock = createClock(canvasRef.current, latest.current);
        clockRef.current = clock;
        return () => {
            clock.destroy();
            clockRef.current = null;
        };
    }, []);

    const chooseTransition = value => {
        set('transition', value);
        clockRef.current?.replay();
    };

    return (
        <div className="water-clock">
            <canvas ref={canvasRef} aria-label="Clock made of glowing droplets above dark water"/>
            <SettingsPanel values={shown} onSet={set} onGlide={glide} onReset={reset}
                           onTransition={chooseTransition}/>
        </div>
    );
}