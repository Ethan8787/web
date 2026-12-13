import { useCallback, useEffect, useRef, useState } from 'react';
import './Grid25.css';

const GRID_SIZE = 5;
const TOTAL = GRID_SIZE * GRID_SIZE;
const STORAGE_KEY = 'schulte25-best';
const SUMMARY_DELAY_MS = 350;

function formatTime(ms) {
    return (ms / 1000).toFixed(2).padStart(5, '0');
}

function createShuffledNumbers() {
    const numbers = Array.from({ length: TOTAL }, (_, i) => i + 1);

    for (let i = numbers.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }

    return numbers;
}

function loadBestTime() {
    try {
        return Number(localStorage.getItem(STORAGE_KEY)) || null;
    } catch (e) {
        return null;
    }
}

function saveBestTime(ms) {
    try {
        localStorage.setItem(STORAGE_KEY, ms);
    } catch (e) {
    }
}

function getEntranceDelay(index) {
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;
    const center = (GRID_SIZE - 1) / 2;
    const distance = Math.hypot(row - center, col - center);
    return `${distance * 0.12}s`;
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
        const alreadyDone = number < nextNumber;
        if (alreadyDone || isFinished) return;

        if (number !== nextNumber) {
            setMistakes(count => count + 1);
            setWrongHits(hits => ({ ...hits, [number]: (hits[number] || 0) + 1 }));
            return;
        }

        if (number === 1) {
            startTimeRef.current = performance.now();
            setRunning(true);
        }

        setNextNumber(number + 1);

        if (number === TOTAL) finishGame();
    }

    useEffect(() => {
        function handleKeyDown(event) {
            const isRestartKey = ['Space', 'Tab'].includes(event.code) || event.key.toLowerCase() === 'r';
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
        <div className="grid25">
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
                    const classNames = ['grid25-cell'];

                    if (wrongCount > 0) classNames.push('wrong');
                    if (number < nextNumber) classNames.push('done');

                    return (
                        <div
                            key={`${round}-${number}-${wrongCount}`}
                            className={classNames.join(' ')}
                            style={{ '--delay': getEntranceDelay(index) }}
                            onPointerDown={() => handlePress(number)}
                        >
                            {number}
                        </div>
                    );
                })}
            </div>

            <div className="grid25-controls">
                <button className="grid25-button grid25-restart" onClick={resetGame}>
                    Restart
                </button>
            </div>

            <div className={`grid25-summary${showSummary ? ' show' : ''}`}>
                <p>Finished</p>
                <div className="grid25-final-time">{formatTime(elapsed)}</div>
                <p>{isNewBest ? `${mistakeText} · New best` : mistakeText}</p>
                <button className="grid25-button" onClick={resetGame}>
                    Play again
                </button>
            </div>
        </div>
    );
}