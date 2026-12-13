import {useEffect, useRef} from 'react';
import './Background.css';

const SPACING = 48;
const BASE = '#0a0d13';
const LINE = 'rgba(130, 160, 210, 0)';

export default function Background() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        const draw = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = canvas.clientWidth;
            const h = canvas.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            ctx.fillStyle = BASE;
            ctx.fillRect(0, 0, w, h);

            // Grid lines are aligned so that one line always passes through the center
            const startX = (w / 2) % SPACING;
            const startY = (h / 2) % SPACING;

            ctx.strokeStyle = LINE;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = startX; x <= w; x += SPACING) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
            }
            for (let y = startY; y <= h; y += SPACING) {
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
            }
            ctx.stroke();
        };

        const observer = new ResizeObserver(draw);
        observer.observe(canvas);
        draw();

        return () => observer.disconnect();
    }, []);

    return <canvas ref={canvasRef} className="background" aria-hidden="true"/>;
}
