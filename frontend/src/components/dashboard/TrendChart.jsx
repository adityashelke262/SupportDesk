import { useState } from 'react';
import { formatDay } from '../../utils/format.js';
import Panel from '../common/Panel.jsx';

const SERIES = [
  { key: 'created', label: 'Created', color: 'var(--color-series-created)' },
  { key: 'resolved', label: 'Resolved', color: 'var(--color-series-resolved)' },
];
const GRID_STEPS = 4;

// The smallest multiple of 4 that fits, so every grid line is a whole number.
const roundUp = (value) => Math.max(GRID_STEPS, Math.ceil(value / GRID_STEPS) * GRID_STEPS);

function DataTable({ days }) {
  return (
    <details className="chart__data">
      <summary>Show data</summary>
      <div className="chart__table">
        <table className="table table--compact">
          <thead>
            <tr>
              <th>Day</th>
              {SERIES.map(({ key, label }) => (
                <th key={key}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <td data-label="Day">{formatDay(day.date)}</td>
                {SERIES.map(({ key, label }) => (
                  <td key={key} data-label={label}>
                    {day[key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// Two lines on one scale. The SVG stretches with the page; its text is HTML, so it never distorts.
// Move over the chart, or focus it and use the arrow keys, to read one day.
export default function TrendChart({ title, days }) {
  const [active, setActive] = useState(null);
  const max = roundUp(Math.max(...days.flatMap((day) => SERIES.map(({ key }) => day[key]))));
  const last = days.length - 1;
  const toX = (index) => (index / last) * 100;
  const toY = (value) => 100 - (value / max) * 100;
  const day = days[active];

  function handlePointer(event) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.round(((event.clientX - left) / width) * last);
    setActive(Math.min(last, Math.max(0, index)));
  }

  function handleKey(event) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((index) => Math.min(last, Math.max(0, (index ?? last) + step)));
  }

  return (
    <Panel
      title={title}
      action={
        <ul className="legend">
          {SERIES.map(({ key, label, color }) => (
            <li key={key}>
              <span className="swatch swatch--line" style={{ background: color }} />
              {label}
            </li>
          ))}
        </ul>
      }
    >
      <div className="chart">
        <div className="chart__axis" aria-hidden="true">
          {Array.from({ length: GRID_STEPS + 1 }, (_, i) => (
            <span key={i}>{max - (i * max) / GRID_STEPS}</span>
          ))}
        </div>
        <div
          className="chart__plot"
          role="group"
          tabIndex={0}
          aria-label={`${title}. Use the left and right arrow keys to read each day.`}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={handleKey}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: GRID_STEPS + 1 }, (_, i) => (
              <line
                key={i}
                className="chart__grid"
                x1="0"
                x2="100"
                y1={i * (100 / GRID_STEPS)}
                y2={i * (100 / GRID_STEPS)}
              />
            ))}
            {SERIES.map(({ key, color }) => (
              <polyline
                key={key}
                className="chart__line"
                stroke={color}
                points={days.map((entry, i) => `${toX(i)},${toY(entry[key])}`).join(' ')}
              />
            ))}
          </svg>
          {day && (
            <>
              <span className="chart__crosshair" style={{ left: `${toX(active)}%` }} />
              {SERIES.map(({ key, color }) => (
                <span
                  key={key}
                  className="chart__dot"
                  style={{ left: `${toX(active)}%`, top: `${toY(day[key])}%`, background: color }}
                />
              ))}
            </>
          )}
          <div
            className="chart__tooltip"
            role="status"
            hidden={!day}
            style={{ left: `clamp(70px, ${toX(active ?? 0)}%, calc(100% - 70px))` }}
          >
            {day && (
              <>
                <strong>{formatDay(day.date)}</strong>
                {SERIES.map(({ key, label, color }) => (
                  <span key={key}>
                    <span className="swatch swatch--line" style={{ background: color }} />
                    {label} {day[key]}
                  </span>
                ))}
              </>
            )}
          </div>
        </div>
        <div className="chart__days" aria-hidden="true">
          {[0, Math.round(last / 2), last].map((i) => (
            <span key={i}>{formatDay(days[i].date)}</span>
          ))}
        </div>
      </div>
      <DataTable days={days} />
    </Panel>
  );
}
