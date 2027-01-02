import {useEffect, useRef} from 'react';
import './ParticleField.css';
import {skyNow} from '../../components/Background/sky.js';

const rand = (a, b) => a + Math.random() * (b - a);

function makeSprite(color) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const g = sprite.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, color);
    r.addColorStop(0.26, color);
    r.addColorStop(0.44, color + '38');
    r.addColorStop(1, color + '00');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return sprite;
}

export default function ParticleField({targetRef, avatarRef}) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const target = targetRef.current;
        const ctx = canvas.getContext('2d');
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let sprite = makeSprite(skyNow().tint);
        const tintTimer = setInterval(() => sprite = makeSprite(skyNow().tint), 60000);
        const graySprite = makeSprite('#8a8f99');
        const events = new AbortController();
        const {signal} = events;
        const pointer = {x: -999, y: -999};
        let W, H, raf, last = performance.now(), alive = true, ready = false;
        let dots = [];
        const avatar = avatarRef.current;
        let halo = null; // 頭像的灰色粒子

        function startAvatar() {
            if (calm) {
                avatar.classList.add('is-ready');
                halo = {age: 0, list: []};
                return;
            }
            const box = avatar.getBoundingClientRect();
            const size = avatar.offsetWidth, r = size / 2;
            const step = Math.max(3, Math.round(size / 26));
            const list = [];
            for (let y = step / 2; y < size; y += step)
                for (let x = step / 2; x < size; x += step)
                    if (Math.hypot(x - r, y - r) <= r)
                        list.push({tx: x, ty: y, sx: rand(0, W) - box.left, sy: rand(0, H) - box.top, size: step * 2.2});
            halo = {age: 0, list};
        }

        function drawAvatar(dt) {
            if (!halo) return;
            halo.age += dt; // 也是整段進場的時鐘
            if (!halo.list.length) return;
            const k = Math.min(1, halo.age / 0.8);
            const e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
            // 灰色聚好後，照片由左到右掃出來
            if (halo.age >= 0.7) avatar.classList.add('is-ready');
            const reveal = (halo.age - 1) / 0.5;
            const box = avatar.getBoundingClientRect();
            for (const p of halo.list) {
                ctx.globalAlpha = 0.3 * (1 - Math.min(1, Math.max(0, (reveal - p.tx / avatar.offsetWidth) * 3)));
                const x = box.left + p.sx + (p.tx - p.sx) * e, y = box.top + p.sy + (p.ty - p.sy) * e;
                ctx.drawImage(graySprite, x - p.size / 2, y - p.size / 2, p.size, p.size);
            }
            if (halo.age > 2.2) halo.list = [];
        }

        function resize() {
            const dpr = Math.min(devicePixelRatio || 1, 1.5);
            W = canvas.clientWidth;
            H = canvas.clientHeight;
            canvas.width = W * dpr;
            canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        // 把標題畫到離屏 canvas，再取樣成粒子座標（相對於標題左上角）
        function build() {
            if (!alive || !ready) return;
            const {offsetWidth: w, offsetHeight: h} = target;
            if (!w || !h) return;
            const style = getComputedStyle(target);
            const size = parseFloat(style.fontSize);
            const pad = Math.ceil(size * 0.4);
            const mask = document.createElement('canvas');
            mask.width = w + pad * 2;
            mask.height = h + pad * 2;
            const g = mask.getContext('2d', {willReadFrequently: true});
            g.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
            if ('letterSpacing' in g) g.letterSpacing = style.letterSpacing;
            const name = target.textContent.trim();
            // 以實際字形高度置中，讓名字和頭像對齊
            const m = g.measureText(name);
            const baseline = pad + (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
            g.fillText(name, pad, baseline);

            const px = g.getImageData(0, 0, mask.width, mask.height).data;
            const step = Math.max(2, Math.round(size / 30));
            const next = [];
            const origin = target.getBoundingClientRect();
            for (let y = 0; y < mask.height; y += step)
                for (let x = 0; x < mask.width; x += step) {
                    if (px[(y * mask.width + x) * 4 + 3] <= 128) continue;
                    let p = dots[next.length];
                    if (!p) {
                        // 從整個螢幕的隨機位置出發
                        const sx = rand(0, W) - origin.left, sy = rand(0, H) - origin.top;
                        p = {x: sx, y: sy, sx, sy, vx: 0, vy: 0, k: 0, lit: 0};
                    }
                    Object.assign(p, {tx: x - pad, ty: y - pad, size: step * rand(2, 2.8)});
                    // 越右邊飛越久，形成由左到右點亮
                    p.dur = 0.5 + 0.5 * Math.min(1, Math.max(0, p.tx / w));
                    if (calm) Object.assign(p, {x: p.tx, y: p.ty, k: 1, lit: 1, done: true});
                    next.push(p);
                }
            dots = next;
            if (!halo) startAvatar();
            target.classList.add('is-particle');
        }

        function frame(now) {
            raf = requestAnimationFrame(frame);
            const dt = Math.min((now - last) / 1000, 0.033);
            last = now;
            ctx.clearRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'lighter';

            // 文字粒子：慢慢滑回定位，游標靠近時放大
            const box = target.getBoundingClientRect();
            const mx = pointer.x - box.left, my = pointer.y - box.top;
            const zoomDamp = Math.exp(-20 * dt);
            drawAvatar(dt);
            for (const p of dots) {
                let near = 0;
                if (p.k < 0) {
                    // 點擊後：先散到螢幕各處
                    p.k += dt * 2.5;
                    const f = 1 - Math.exp(-7 * dt);
                    p.x += (p.sx - p.x) * f;
                    p.y += (p.sy - p.y) * f;
                    if (p.k >= 0) Object.assign(p, {sx: p.x, sy: p.y});
                } else if (p.k < 1) {
                    // 飛行時間只看目標的左右位置
                    p.k = Math.min(1, p.k + dt / p.dur);
                    const e = p.k < 0.5 ? 4 * p.k ** 3 : 1 - (2 - 2 * p.k) ** 3 / 2;
                    p.x = p.sx + (p.tx - p.sx) * e;
                    p.y = p.sy + (p.ty - p.sy) * e;
                } else if (!calm) {
                    // 放大鏡：游標附近的粒子向外撐開，最多約 1.52 倍
                    const dx = p.tx - mx, dy = p.ty - my;
                    near = Math.max(0, 1 - Math.hypot(dx, dy) / 70) ** 2;
                    p.vx = (p.vx + (p.tx + dx * 0.52 * near - p.x) * 100 * dt) * zoomDamp;
                    p.vy = (p.vy + (p.ty + dy * 0.52 * near - p.y) * 100 * dt) * zoomDamp;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                }
                // 未到位是淡灰色，到位後點亮
                // 記錄到位多久
                p.since = p.k >= 1 ? (p.since || 0) + dt : 0;
                // 點亮後保持亮色，滑鼠互動不會變回灰色
                // 照片快掃完時，名字接著由左到右上色
                if (p.since > 0.1 && halo.age >= 1.3 + 0.8 * (p.dur - 0.5)) p.done = true;
                p.lit += ((p.done ? 1 : 0) - p.lit) * Math.min(1, dt * 7);
                const size = p.size * (1 + 0.52 * near);
                const x = box.left + p.x - size / 2, y = box.top + p.y - size / 2;
                ctx.globalAlpha = 0.22 * (1 - p.lit);
                ctx.drawImage(graySprite, x, y, size, size);
                ctx.globalAlpha = 0.7 * p.lit;
                ctx.drawImage(sprite, x, y, size, size);
            }
        }

        addEventListener('pointermove', e => Object.assign(pointer, {x: e.clientX, y: e.clientY}), {signal});
        const away = () => Object.assign(pointer, {x: -999, y: -999});
        addEventListener('pointerup', e => e.pointerType !== 'mouse' && away(), {signal});
        addEventListener('pointercancel', away, {signal});
        document.documentElement.addEventListener('pointerleave', away, {signal});

        // 點到名字：散到整個螢幕再聚回
        addEventListener('pointerdown', e => {
            if (calm) return;
            const box = target.getBoundingClientRect();
            if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) return;
            for (const p of dots)
                Object.assign(p, {sx: rand(0, W) - box.left, sy: rand(0, H) - box.top, vx: 0, vy: 0, k: -1, since: 0, done: false});
        }, {signal});

        addEventListener('resize', () => {
            resize();
            build();
        }, {signal});
        const observer = new ResizeObserver(build);
        observer.observe(target);

        resize();
        // 等標題字體載入完才產生粒子
        const {fontWeight, fontSize, fontFamily} = getComputedStyle(target);
        document.fonts.load(`${fontWeight} ${fontSize} ${fontFamily}`, target.textContent)
            .catch(() => {})
            .finally(() => {
                ready = true;
                build();
            });
        document.fonts.addEventListener('loadingdone', build, {signal});
        raf = requestAnimationFrame(frame);

        return () => {
            alive = false;
            events.abort();
            clearInterval(tintTimer);
            observer.disconnect();
            cancelAnimationFrame(raf);
            target.classList.remove('is-particle');
            avatar.classList.remove('is-ready');
        };
    }, [targetRef, avatarRef]);

    return <canvas ref={canvasRef} className="particle-field" aria-hidden="true"/>;
}