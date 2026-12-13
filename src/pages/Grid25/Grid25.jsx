import {useCallback, useEffect, useRef, useState} from 'react';
import './Grid25.css';

const GRID_SIZE = 5;
const TOTAL = GRID_SIZE * GRID_SIZE;
const STORAGE_KEY = 'schulte25-best';
const SUMMARY_DELAY_MS = 350;

function formatTime(ms) {
    return (ms / 1000).toFixed(2).padStart(5, '0');
}

function createShuffledNumbers() {
    const numbers = Array.from({length: TOTAL}, (_, i) => i + 1);

    for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }

    return numbers;
}

function loadBestTime() {
    try {
        return Number(localStorage.getItem(STORAGE_KEY)) || null;
    } catch {
        return null;
    }
}

function saveBestTime(ms) {
    try {
        localStorage.setItem(STORAGE_KEY, ms);
    } catch {
    }
}

function getEntranceDelay(index) {
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;
    const center = (GRID_SIZE - 1) / 2;

    return `${Math.hypot(row - center, col - center) * 0.12}s`;
}

export default function Grid25() {
    const [numbers, setNumbers] = useState(createShuffledNumbers);
    const [round, setRound] = useState(0);
    const [nextNumber, setNextNumber] = useState(1);
    const [mistakes, setMistakes] = useState(0);
    const [wrongHits, setWrongHits] = useState({});
    const [elapsed, setElapsed] = useState(0);
    const [running, setRunning] = useState(false);
    const [bestTime, setBestTime] = useState(loadBestTime);
    const [isNewBest, setIsNewBest] = useState(false);
    const [showSummary, setShowSummary] = useState(false);

    const startTimeRef = useRef(0);
    const nextNumberRef = useRef(1);
    const finishedRef = useRef(false);

    const isFinished = nextNumber > TOTAL;
    const shownTarget = Math.min(nextNumber, TOTAL);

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

    const resetGame = useCallback(() => {
        nextNumberRef.current = 1;
        finishedRef.current = false;

        setNumbers(createShuffledNumbers());
        setRound(r => r + 1);
        setNextNumber(1);
        setMistakes(0);
        setWrongHits({});
        setElapsed(0);
        setRunning(false);
        setIsNewBest(false);
        setShowSummary(false);
    }, []);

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
            saveBestTime(finalTime);
        }
    }

    function handlePress(number) {
        const target = nextNumberRef.current;

        if (number < target || finishedRef.current) return;

        if (number !== target) {
            setMistakes(count => count + 1);
            setWrongHits(hits => ({
                ...hits,
                [number]: (hits[number] || 0) + 1
            }));
            return;
        }

        nextNumberRef.current = target + 1;

        if (number === 1) {
            startTimeRef.current = performance.now();
            setRunning(true);
        }

        setNextNumber(target + 1);

        if (number === TOTAL) {
            finishGame();
        }
    }

    useEffect(() => {
        function handleKeyDown(event) {
            const isRestartKey =
                ['Space', 'Tab'].includes(event.code) ||
                event.key.toLowerCase() === 'r';

            if (!isRestartKey) return;

            event.preventDefault();
            resetGame();
        }

        document.addEventListener('keydown', handleKeyDown);

        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [resetGame]);

    const mistakeText = mistakes === 0
        ? 'No mistakes'
        : `${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}`;

    return (
        <main className="grid25">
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

                <div className="grid25-grid">
                    {numbers.map((number, index) => {
                        const wrongCount = wrongHits[number] || 0;
                        const isDone = number < nextNumber;

                        return (
                            <div
                                key={`${round}-${number}`}
                                className={`grid25-cell${isDone ? ' done' : ''}`}
                                style={{
                                    '--delay': getEntranceDelay(index)
                                }}
                                onClick={() => handlePress(number)}
                            >
                                {wrongCount > 0 && (
                                    <span
                                        key={`flash-${wrongCount}`}
                                        className="grid25-wrong-flash"
                                    />
                                )}

                                <span
                                    key={`number-${wrongCount}`}
                                    className={`grid25-number${wrongCount > 0 ? ' wrong' : ''}`}
                                >
                                    {number}
                                </span>
                            </div>
                        );
                    })}
                </div>

                <button
                    className="grid25-button grid25-restart"
                    onClick={resetGame}
                >
                    Restart
                </button>
            </div>

            <div className={`grid25-summary${showSummary ? ' show' : ''}`}>
                <p>Finished</p>
                <div className="grid25-final-time">{formatTime(elapsed)}</div>
                <p>
                    {isNewBest
                        ? `${mistakeText} · New best`
                        : mistakeText}
                </p>
                <button className="grid25-button" onClick={resetGame}>
                    Play again
                </button>
            </div>
        </main>
    );
}
