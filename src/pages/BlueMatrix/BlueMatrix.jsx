import {useEffect, useRef} from 'react';
import './BlueMatrix.css';

const CFG = {
    minWidth: 20,     // thinnest streak (sprite width in px)
    spacing: 24,      // px between columns (smaller = denser)
    speed: 1,         // overall speed multiplier
    dust: 2,          // dust amount multiplier
    grains: 50,       // moving particles per streak
    drift: 2,         // how far particles wander
    hueShift: 24,     // how far the colour changes (0 = same hue)
    shiftSpeed: 1.2,  // how fast it changes
    background: '#020620',
};

const SW = 24;
const SH = 512; // sprite size

const rand = (a, b) => a + Math.random() * (b - a);

// Colour keys from tail to head: [position, hue, saturation, lightness, alpha]
function smoothGradient(g, hue, shift) {
    const keys = [
        [0, 232, 100, 35, 0],
        [0.3 + shift, 222, 92, 46, 0.6],
        [0.64 + shift, 204, 100, 52, 0.9],
        [0.86, 190, 100, 72, 1],
        [0.96, 190, 100, 97, 1],
        [1, 190, 100, 100, 1],
    ];
    const grad = g.createLinearGradient(0, 0, 0, SH);
    let k = 0;
    for (let i = 0; i <= 48; i++) { // many eased stops = no visible bands
        const t = i / 48;
        while (t > keys[k + 1][0]) k++;
        const a = keys[k];
        const b = keys[k + 1];
        let f = (t - a[0]) / (b[0] - a[0]);
        f = f * f * (3 - 2 * f) * 0.5 + f * 0.5; // soften the joins
        const m = n => a[n] + (b[n] - a[n]) * f;
        grad.addColorStop(t, `hsla(${m(1) + hue},${m(2)}%,${m(3)}%,${m(4)})`);
    }
    return grad;
}

// Draw each streak once, then reuse it
function makeSprite(width, len, hue, shift, shape) {
    const c = document.createElement('canvas');
    c.width = SW;
    c.height = SH;
    const g = c.getContext('2d');
    const mid = SW / 2;
    const {bend, bendF, bendP, thickF, thickP, taper, rough} = shape;

    g.fillStyle = smoothGradient(g, hue, shift);

    // the sprite gets stretched to width x len, so pre-squash the tip to stay round
    const ry = 4 * (width / SW) * (SH / len);
    const end = SH - ry - 1; // where the straight part stops
    let x = mid;
    let w = 8;

    for (let y = 0; y < end; y += 3) {
        const t = y / SH;
        const h = Math.min(3, end - y);
        x = mid + Math.sin(t * bendF + bendP) * bend * (1 - t) + Math.sin(y * 1.7 + bendP) * rough;
        w = Math.max(3.5, 8 * (1 - taper + taper * t) * (1 + 0.08 * Math.sin(t * thickF + thickP)));
        g.fillRect(x - w / 2, y, w, h);
    }

    // rounded end, same colour as the body
    g.beginPath();
    g.ellipse(x, end, w / 2, ry * w / 8, 0, 0, Math.PI);
    g.fill();
    return c;
}

// life 0 = born near the bright head, 1 = faded out at the tail end
function newGrain(life) {
    return {
        life,
        rate: rand(0.25, 0.8),
        side: rand(-1, 1),
        freq: rand(2, 7),
        phase: rand(0, 6.28),
        size: rand(0.8, 2.4),
    };
}

// One lane per column: same x, speed and depth, so its two beams never meet
function newStreak(lane, y, H) {
    const len = H * rand(0.25, 0.7);
    const w = CFG.minWidth + lane.depth * 10;
    const shape = {
        bend: rand(0, 0.5),
        bendF: rand(4, 16),
        bendP: rand(0, 6.28),
        thickF: rand(8, 40),
        thickP: rand(0, 6.28),
        rough: rand(0, 0.12),
        taper: rand(0.3, 1), // how much the tail narrows
    };
    const hue = rand(-14, 10); // some bluer, some more cyan
    return {
        lane,
        x: lane.x,
        y,
        len,
        w,
        v: lane.v,
        a: 0.35 + lane.depth * 0.65,
        // two colour versions of the same beam, cross-faded while it falls
        img: makeSprite(w, len, hue, -0.08, shape),
        alt: makeSprite(w, len, hue + CFG.hueShift, 0.1, shape),
        phase: rand(0, 6.28),
        grains: Array.from({length: CFG.grains * CFG.dust | 0}, () => newGrain(Math.random())),
    };
}

function makeGlow() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.2, 'rgba(255,255,255,.75)');
    r.addColorStop(0.5, 'rgba(190,235,255,.2)');
    r.addColorStop(1, 'rgba(120,200,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return c;
}

// Starts the animation and returns a function that stops it
function startRain(canvas) {
    const ctx = canvas.getContext('2d');
    const glow = makeGlow();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const calm = motion.matches ? 0.25 : 1;

    let W = 0;
    let H = 0;
    let streaks = [];
    let motes = [];
    let last = performance.now();
    let frameId;

    const newMote = () => ({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.3, 1.4),
        v: rand(10, 60),
        phase: rand(0, 6.28),
    });

    function resize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height || (width === W && height === H)) return;

        W = width;
        H = height;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        streaks = [];
        for (let x = CFG.spacing / 2; x < W; x += CFG.spacing) {
            const depth = Math.random(); // 0 = far, 1 = near
            const lane = {x, depth, v: (70 + depth * 230) * rand(0.8, 1.2)};
            const offset = rand(0, H * 1.8);
            for (let k = 0; k < 2; k++) {
                const y = H - (offset + k * H * 0.9) % (H * 1.8); // half a cycle apart
                streaks.push(newStreak(lane, y, H));
            }
        }
        motes = Array.from({length: W * H / 3500 * CFG.dust | 0}, newMote);
    }

    function drawGrains(s, dt, time) {
        ctx.fillStyle = '#4fc3ff';
        for (const p of s.grains) {
            p.life += p.rate * dt;
            if (p.life > 1) Object.assign(p, newGrain(0));
            const y = s.y + s.len * (0.92 - p.life * 0.92);
            if (y < 0 || y > H) continue;
            const spread = Math.min((2 + p.life * 9) * CFG.drift, CFG.spacing / 3); // stay in lane
            const x = s.x + p.side * spread + Math.sin(time * p.freq + p.phase) * spread * 0.5;
            const twinkle = 0.6 + 0.4 * Math.sin(time * p.freq * 3 + p.phase);
            ctx.globalAlpha = s.a * twinkle * Math.min(1, (1 - p.life) * 2);
            ctx.fillRect(x, y, p.size, p.size);
        }
    }

    function frame(now) {
        const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)) * CFG.speed * calm;
        last = now;

        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.fillStyle = CFG.background;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';

        streaks.forEach((s, i) => {
            s.y += s.v * dt;
            if (s.y > H) {
                s = streaks[i] = newStreak(s.lane, s.y - H * 1.8, H);
            }
            // additive blending makes these two draws an exact colour mix
            const mix = 0.5 + 0.5 * Math.sin(now / 1000 * CFG.shiftSpeed * calm + s.phase);
            ctx.globalAlpha = s.a * (1 - mix);
            ctx.drawImage(s.img, s.x - s.w / 2, s.y, s.w, s.len);
            ctx.globalAlpha = s.a * mix;
            ctx.drawImage(s.alt, s.x - s.w / 2, s.y, s.w, s.len);

            // soft white glow so even the far heads read as white
            const r = s.w * 0.45;
            ctx.globalAlpha = 0.35 + s.a * 0.5;
            ctx.drawImage(glow, s.x - r, s.y + s.len - r * 1.2, r * 2, r * 2);
            drawGrains(s, dt, now / 1000);
        });

        ctx.fillStyle = '#6cd8ff';
        for (const m of motes) {
            m.y += m.v * dt;
            m.x += Math.sin(now / 700 + m.phase) * 25 * dt;
            if (m.y > H) {
                m.y = 0;
                m.x = rand(0, W);
            }
            ctx.globalAlpha = 0.25 + 0.25 * Math.sin(now / 300 + m.phase);
            ctx.fillRect(m.x, m.y, m.r, m.r);
        }

        frameId = requestAnimationFrame(frame);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    frameId = requestAnimationFrame(frame);

    return () => {
        cancelAnimationFrame(frameId);
        observer.disconnect();
    };
}

export default function BlueMatrix() {
    const canvasRef = useRef(null);

    useEffect(() => startRain(canvasRef.current), []);

    return <canvas ref={canvasRef} className="blue-matrix" aria-hidden="true"/>;
}