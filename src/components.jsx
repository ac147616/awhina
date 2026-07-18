import { useEffect, useRef, useState } from 'react';

/* ---- Progress ring (SVG) ---- */
export function Ring({ size = 120, stroke = 12, value = 0.7, color = 'var(--rose)', track = 'var(--blush)', children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(Math.max(value, 0), 1))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

/* ---- Bottom sheet ---- */
export function Sheet({ open, title, onClose, children }) {
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---- Cycle calendar ---- */
const DAY = 864e5;
export function CycleCalendar({ lastPeriod, cycleLength = 28, periodLength = 5 }) {
  const [view, setView] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const start = lastPeriod ? new Date(lastPeriod + 'T00:00:00') : null;

  function dayType(date) {
    if (!start) return '';
    const diff = Math.round((date - start) / DAY);
    const d = ((diff % cycleLength) + cycleLength) % cycleLength;
    if (d < periodLength) return 'period';
    if (d >= 11 && d <= 16) return 'fertile';
    return '';
  }

  const first = new Date(view.y, view.m, 1);
  const offset = (first.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monthName = first.toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' });

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(view.y, view.m, d));

  return (
    <div className="cal">
      <div className="cal-head">
        <button className="icon-btn" onClick={() => setView((v) => ({ y: v.m === 0 ? v.y - 1 : v.y, m: (v.m + 11) % 12 }))} aria-label="Previous month">‹</button>
        <strong>{monthName}</strong>
        <button className="icon-btn" onClick={() => setView((v) => ({ y: v.m === 11 ? v.y + 1 : v.y, m: (v.m + 1) % 12 }))} aria-label="Next month">›</button>
      </div>
      <div className="cal-grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <span key={d} className="cal-dow">{d}</span>)}
        {cells.map((date, i) => {
          if (!date) return <span key={i} />;
          const type = dayType(date);
          const isToday = date.getTime() === today.getTime();
          return (
            <span key={i} className={`cal-day ${type} ${isToday ? 'today' : ''}`}>{date.getDate()}</span>
          );
        })}
      </div>
      <div className="cal-legend">
        <span><i className="dot period" /> Period</span>
        <span><i className="dot fertile" /> Fertile</span>
        <span><i className="dot today" /> Today</span>
      </div>
    </div>
  );
}

/* ---- Breathing player ---- */
const PHASES = ['Inhale', 'Hold', 'Exhale', 'Hold'];
export function BreathingPlayer({ pattern, onClose }) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [count, setCount] = useState(pattern.seq[0]);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    let pi = 0;
    let c = pattern.seq[0];
    // skip zero-length phases at start
    while (pattern.seq[pi] === 0) { pi = (pi + 1) % 4; c = pattern.seq[pi]; }
    setPhaseIdx(pi); setCount(c);
    timer.current = setInterval(() => {
      setElapsed((e) => e + 1);
      c -= 1;
      if (c <= 0) {
        do { pi = (pi + 1) % 4; } while (pattern.seq[pi] === 0);
        c = pattern.seq[pi];
        setPhaseIdx(pi);
      }
      setCount(c);
    }, 1000);
    return () => clearInterval(timer.current);
  }, [pattern]);

  const phase = PHASES[phaseIdx];
  const scale = phase === 'Inhale' ? 1 : phase === 'Exhale' ? 0.62 : phaseIdx === 1 ? 1 : 0.62;
  const dur = pattern.seq[phaseIdx] || 1;

  return (
    <div className="breath-overlay">
      <button className="icon-btn breath-close" onClick={onClose} aria-label="Close">✕</button>
      <p className="breath-name">{pattern.name}</p>
      <div className="breath-stage">
        <div className="breath-circle" style={{ transform: `scale(${scale})`, transitionDuration: `${dur}s` }} />
        <div className="breath-label">
          <strong>{phase}</strong>
          <span>{count}</span>
        </div>
      </div>
      <p className="breath-elapsed">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</p>
      <button className="btn-secondary" onClick={onClose}>End session</button>
    </div>
  );
}
