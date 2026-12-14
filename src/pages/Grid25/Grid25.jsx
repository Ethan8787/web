import {useCallback, useEffect, useRef, useState} from 'react';
import './Grid25.css';

const DEFAULT_SIZE = 5;
const MIN_SIZE = 2;
const MAX_SIZE = 10;
const STORAGE_PREFIX = 'schulte-best-';
const SUMMARY_DELAY_MS = 350;

function formatTime(ms) {
    return (ms / 1000).toFixed(2).padStart(5, '0');
}

function clampSize(n) {
    return Math.min(MAX_SIZE, Math.max(MIN_SIZE, n));
}

function createShuffledNumbers(total) {
    const numbers = Array.from({length: total}, (_, i) => i + 1);

    for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }

    return numbers;
}

function loadBestTime(size) {
    try {
        return Number(localStorage.getItem(STORAGE_PREFIX + size)) || null;
    } catch {
        return null;
    }
}

function saveBestTime(size, ms) {
    try {
        localStorage.setItem(STORAGE_PREFIX + size, ms);
    } catch {
    }
}

function getEntranceDelay(index, size) {
    const row = Math.floor(index / size);
    const col = index % size;
    const center = (size - 1) / 2;

    return `${Math.hypot(row - center, col - center) * (0.6 / size)}s`;
}

export default function Grid25() {
    const [size, setSize] = useState(DEFAULT_SIZE);
    const [numbers, setNumbers] = useState(() => createShuffledNumbers(DEFAULT_SIZE * DEFAULT_SIZE));
    const [round, setRound] = useState(0);
    const [nextNumber, setNextNumber] = useState(1);
    const [mistakes, setMistakes] = useState(0);
    const [wrongHits, setWrongHits] = useState({});
    const [elapsed, setElapsed] = useState(0);
    const [running, setRunning] = useState(false);
    const [bestTime, setBestTime] = useState(() => loadBestTime(DEFAULT_SIZE));
    const [isNewBest, setIsNewBest] = useState(false);
    const [showSummary, setShowSummary] = useState(false);

    const startTimeRef = useRef(0);
    const nextNumberRef = useRef(1);
    const finishedRef = useRef(false);

    const total = size * size;
    const isFinished = nextNumber > total;
    const shownTarget = Math.min(nextNumber, total);

    useEffect(() => {
        if (!running) return;

        let frame;

        const tick = () => {
            setElapsed(performance.now() - startTimeRef.current);
            frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(frame);
    }, [running]);

    useEffect(() => {
        if (!isFinished) return;

        const timeout = setTimeout(() => setShowSummary(true), SUMMARY_DELAY_MS);

        return () => clearTimeout(timeout);
    }, [isFinished]);

    const startGame = useCallback((gridSize) => {
        nextNumberRef.current = 1;
        finishedRef.current = false;

        setNumbers(createShuffledNumbers(gridSize * gridSize));
        setBestTime(loadBestTime(gridSize));
        setRound(r => r + 1);
        setNextNumber(1);
        setMistakes(0);
        setWrongHits({});
        setElapsed(0);
        setRunning(false);
        setIsNewBest(false);
        setShowSummary(false);
    }, []);

    const resetGame = useCallback(() => startGame(size), [startGame, size]);

    function changeSize(next) {
        const clamped = clampSize(next);

        if (clamped === size) return;

        setSize(clamped);
        startGame(clamped);
    }

    function finishGame() {
        if (finishedRef.current) return;

        finishedRef.current = true;

        const finalTime = performance.now() - startTimeRef.current;
        const beatBest = !bestTime || finalTime < bestTime;

        setRunning(false);
        setElapsed(finalTime);
        setIsNewBest(beatBest);

        if (beatBest) {
            setBestTime(finalTime);
            saveBestTime(size, finalTime);
        }
    }

    function handlePress(number) {
        const target = nextNumberRef.current;

        if (number < target || finishedRef.current) return;

        if (number !== target) {
            setMistakes(count => count + 1);
            setWrongHits(hits => ({
                ...hits, [number]: (hits[number] || 0) + 1
            }));
            return;
        }

        nextNumberRef.current = target + 1;

        if (number === 1) {
            startTimeRef.current = performance.now();
            setRunning(true);
        }

        setNextNumber(target + 1);

        if (number === total) {
            finishGame();
        }
    }

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.target instanceof HTMLInputElement) return;

            const isRestartKey = ['Space', 'Tab'].includes(event.code) || event.key.toLowerCase() === 'r';

            if (!isRestartKey) return;

            event.preventDefault();
            resetGame();
        }

        document.addEventListener('keydown', handleKeyDown);

        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [resetGame]);

    const mistakeText = mistakes === 0 ? 'No mistakes' : `${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}`;

    return (<main className="grid25">
        <div className="grid25-inner">
            <div className="grid25-stats">
                <div className="grid25-stat">
                    <b
                        key={shownTarget}
                        className={`grid25-target${nextNumber > 1 ? ' pop' : ''}`}
                    >
                        {shownTarget}
                    </b>
                    <span>Next</span>
                </div>

                <div className="grid25-stat">
                    <b>{formatTime(elapsed)}</b>
                    <span>Time</span>
                </div>

                <div className="grid25-stat">
                    <b>{mistakes}</b>
                    <span>Mistakes</span>
                </div>

                <div className="grid25-stat">
                    <b>{bestTime ? formatTime(bestTime) : '--'}</b>
                    <span>Best</span>
                </div>
            </div>

            <div className="grid25-grid" style={{'--size': size}}>
                {numbers.map((number, index) => {
                    const wrongCount = wrongHits[number] || 0;
                    const isDone = number < nextNumber;

                    return (<div
                        key={`${round}-${number}`}
                        className={`grid25-cell${isDone ? ' done' : ''}`}
                        style={{'--delay': getEntranceDelay(index, size)}}
                        onClick={() => handlePress(number)}
                    >
                        {wrongCount > 0 && (<span
                            key={`flash-${wrongCount}`}
                            className="grid25-wrong-flash"
                        />)}

                        <span
                            key={`number-${wrongCount}`}
                            className={`grid25-number${wrongCount > 0 ? ' wrong' : ''}`}
                        >
                                    {number}
                                </span>
                    </div>);
                })}
            </div>

            <div className="grid25-controls">
                <button
                    className="grid25-button"
                    onClick={resetGame}
                >
                    Restart
                </button>

                <div className="grid25-size">
                    <button
                        type="button"
                        className="grid25-size-step"
                        aria-label="Decrease grid size"
                        disabled={size <= MIN_SIZE}
                        onClick={() => changeSize(size - 1)}
                    >
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M3 8h10"/>
                        </svg>
                    </button>

                    <button
                        type="button"
                        className="grid25-size-step"
                        aria-label="Increase grid size"
                        disabled={size >= MAX_SIZE}
                        onClick={() => changeSize(size + 1)}
                    >
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M3 8h10M8 3v10"/>
                        </svg>
                    </button>
                </div>
            </div>
        </div>

        <div className={`grid25-summary${showSummary ? ' show' : ''}`}>
            <p>Finished · {size}×{size}</p>
            <div className="grid25-final-time">{formatTime(elapsed)}</div>
            <p>
                {isNewBest ? `${mistakeText} · New best` : mistakeText}
            </p>
            <button className="grid25-button" onClick={resetGame}>
                Play again
            </button>
        </div>
    </main>);
}