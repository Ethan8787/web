import {useEffect, useMemo, useState} from 'react';

const CHARSET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/_-+*#%&';
const randomChar = () => CHARSET[Math.floor(Math.random() * CHARSET.length)];

const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function ScrambleText({
                                         parts,
                                         className,
                                         delay = 500,
                                         interval = 10,
                                         charsPerTick = 0.7,
                                         scrambleWindow = 3,
                                     }) {
    const chars = useMemo(
        () => parts.flatMap(({text, strong}) =>
            [...text].map(ch => ({ch, strong: !!strong}))),
        [parts]
    );

    const fullText = useMemo(() => parts.map(p => p.text).join(''), [parts]);
    const [progress, setProgress] = useState(() => (prefersReducedMotion() ? Infinity : 0));

    useEffect(() => {
        if (progress === Infinity) return;

        let current = 0;
        let timer;
        const start = setTimeout(() => {
            timer = setInterval(() => {
                current += charsPerTick;
                setProgress(current);
                if (current >= chars.length + scrambleWindow) clearInterval(timer);
            }, interval);
        }, delay);

        return () => {
            clearTimeout(start);
            clearInterval(timer);
        };
    }, []);

    const revealed = Math.floor(progress);

    return (
        <p className={className} aria-label={fullText}>
            <span aria-hidden="true">
                {chars.map(({ch, strong}, i) => {
                    const done = i < revealed;
                    const scrambling = !done && i < revealed + scrambleWindow && ch !== ' ';
                    const Tag = strong ? 'strong' : 'span';

                    return (
                        <Tag key={i} className="scramble-char">
                            <span style={{visibility: done ? 'visible' : 'hidden'}}>{ch}</span>
                            {scrambling && (
                                <span className="scramble-glyph">{randomChar()}</span>
                            )}
                        </Tag>
                    );
                })}
            </span>
        </p>
    );
}