import { useState, useEffect, useRef } from 'react';
import './Timer.css';

export default function Timer({ seconds, onExpire, running = true }) {
  const [remaining, setRemaining] = useState(seconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    setRemaining(seconds);
  }, [seconds]);

  useEffect(() => {
    if (!running) { clearInterval(intervalRef.current); return; }
    intervalRef.current = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) { clearInterval(intervalRef.current); onExpire?.(); return 0; }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running, onExpire]);

  const pct = Math.round((remaining / seconds) * 100);
  const urgency = remaining < 30 ? 'danger' : remaining < 60 ? 'warning' : 'normal';

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  // SVG ring
  const r = 26; const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;

  return (
    <div className={`timer timer-${urgency}`}>
      <svg viewBox="0 0 64 64" className="timer-ring">
        <circle cx="32" cy="32" r={r} className="timer-track" />
        <circle
          cx="32" cy="32" r={r}
          className="timer-fill"
          strokeDasharray={`${dash} ${circ}`}
          strokeDashoffset="0"
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span className="timer-text">{mm}:{ss}</span>
      {urgency === 'danger' && <div className="timer-pulse" />}
    </div>
  );
}
