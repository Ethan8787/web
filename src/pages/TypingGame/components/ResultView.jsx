const delay = (i) => ({ "--i": i });

export default function ResultView({ result, onNext, onRepeat }) {
  const { empty, wpm, acc, isPb, title, sub } = result;
  const stats = [
    ["test", result.label], ["raw wpm", result.raw],
    ["characters", result.chars, "correct / incorrect characters"], ["time", result.time],
  ];
  const ids = ["res-mode", "res-raw", "res-chars", "res-time"];
  return (
    <>
      <div className={`res-banner reveal${isPb ? " pb" : ""}${title ? "" : " hidden"}`} style={delay(0)}>
        <strong>{title}</strong>
        <span>{sub}</span>
      </div>
      <div className="res-hero">
        <div className={"hero-stat reveal" + (isPb ? " is-pb" : "")} style={delay(1)}>
          <div className="result-label">wpm</div>
          <div id="res-wpm" className="hero-value" title={empty ? undefined : wpm + " wpm"}>{Math.round(wpm)}</div>
        </div>
        <div className="hero-stat reveal" style={delay(2)}>
          <div className="result-label">accuracy</div>
          <div id="res-acc" className="hero-value" title={empty ? undefined : acc + "%"}>{Math.round(acc)}%</div>
        </div>
      </div>
      <div className="res-stats reveal" style={delay(3)}>
        {stats.map(([name, value, hint], i) => (
          <div key={name} title={hint}>
            <div className="stat-label">{name}</div>
            <div id={ids[i]} className="stat-value">{value}</div>
          </div>
        ))}
      </div>
      <div className="res-actions reveal" style={delay(4)}>
        <button type="button" className="primary-btn" onClick={onNext}>Next test<kbd>enter</kbd></button>
        <button type="button" className="ghost-btn" onClick={onRepeat}>Repeat this test<kbd>r</kbd></button>
      </div>
    </>
  );
}
