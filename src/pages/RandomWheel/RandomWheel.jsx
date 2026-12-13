import {useEffect, useRef, useState} from 'react';
import './RandomWheel.css';

const SPIN_MS = 4000;
const MIN_ITEMS = 2;
const COLORS = [
    '#5865F2', '#0098ee', '#10b981', '#f59e0b', '#ef4444',
    '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#06b6d4',
];

function getColor(index, total) {
    let i = index % COLORS.length;
    if (total > 1 && total % COLORS.length === 1 && index === total - 1) {
        i = (i + 1) % COLORS.length;
    }
    return COLORS[i];
}

function getWheelBackground(total) {
    if (total === 0) return '#1a1a1a';
    if (total === 1) return COLORS[0];
    const slice = 100 / total;
    const parts = Array.from({length: total}, (_, i) =>
        `${getColor(i, total)} ${i * slice}% ${(i + 1) * slice}%`
    );
    return `conic-gradient(${parts.join(', ')})`;
}

export default function RandomWheel() {
    const [items, setItems] = useState(['1', '2', '3', '4', '5']);
    const [draft, setDraft] = useState('');
    const [spinning, setSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);
    const [winner, setWinner] = useState(null);
    const timer = useRef(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    const total = items.length;
    const sliceDeg = total ? 360 / total : 360;
    const canSpin = !spinning && total >= MIN_ITEMS;

    const spin = () => {
        if (!canSpin) return;
        const next = rotation + 1800 + Math.floor(Math.random() * 360);
        setSpinning(true);
        setWinner(null);
        setRotation(next);

        timer.current = setTimeout(() => {
            // Pointer sits at the bottom (180deg); find which slice is under it
            const index = Math.floor(((180 - (next % 360) + 360) % 360) / sliceDeg);
            setWinner(index);
            setSpinning(false);
        }, SPIN_MS);
    };

    const addItem = () => {
        const text = draft.trim();
        if (!text) return;
        setItems([...items, text]);
        setDraft('');
        setWinner(null);
    };

    const removeItem = (index) => {
        setItems(items.filter((_, i) => i !== index));
        setWinner(null);
    };

    return (
        <main className="wheel-page page-enter">
            <div className="wheel-inner">
                <section className="wheel-box">
                    <div
                        className="wheel"
                        style={{
                            background: getWheelBackground(total),
                            transform: `rotate(${rotation}deg)`,
                            transitionDuration: `${SPIN_MS}ms`,
                        }}
                    >
                        {items.map((item, i) => (
                            <div
                                key={i}
                                className="wheel-label"
                                style={{transform: `translateX(-50%) rotate(${i * sliceDeg + sliceDeg / 2}deg)`}}
                            >
                                <span>{item}</span>
                            </div>
                        ))}
                    </div>

                    <div className="wheel-pointer"/>
                    <button className="spin-btn" onClick={spin} disabled={!canSpin}>SPIN</button>
                </section>

                <p className="winner">{winner !== null && items[winner]}</p>

                <section className="editor">
                    <div className="editor-input">
                        <input
                            type="text"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addItem()}
                            placeholder="Add option..."
                        />
                        <button className="add-btn" onClick={addItem} disabled={!draft.trim()}>Add</button>
                    </div>

                    <div className="editor-meta">
                        <span>{total} items added</span>
                        {total < MIN_ITEMS && <span className="editor-hint">At least {MIN_ITEMS} options required</span>}
                    </div>

                    <ul className="item-list">
                        {total === 0 && <li className="item-empty">No options added yet</li>}
                        {items.map((item, i) => (
                            <li key={i} className="item">
                                <span className="item-dot" style={{background: getColor(i, total)}}/>
                                <span className="item-name">{item}</span>
                                <button className="item-delete" onClick={() => removeItem(i)} aria-label="刪除選項">
                                    ✕
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </main>
    );
}