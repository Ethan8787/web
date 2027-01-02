import {useEffect, useRef} from 'react';
import './Background.css';
import {mix, skyNow} from './sky';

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

            const {top, low, tint} = skyNow();
            document.documentElement.style.setProperty('--accent', tint);
            const sky = ctx.createLinearGradient(0, 0, 0, h);
            // 亮度壓低到六成
            sky.addColorStop(0, mix('#000000', top, 0.6));
            sky.addColorStop(1, mix('#000000', low, 0.6));
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, w, h);
        };

        const observer = new ResizeObserver(draw);
        observer.observe(canvas);
        draw();
        const timer = setInterval(draw, 60000);

        return () => {
            observer.disconnect();
            clearInterval(timer);
        };
    }, []);

    return <canvas ref={canvasRef} className="background" aria-hidden="true"/>;
}