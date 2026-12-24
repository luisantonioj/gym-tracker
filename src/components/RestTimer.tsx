import { useEffect, useRef, useState } from 'react';

let beepCtx: AudioContext | null = null;
function beep() {
  try {
    beepCtx ??= new AudioContext();
    const o = beepCtx.createOscillator(), g = beepCtx.createGain();
    o.frequency.value = 880; g.gain.value = 0.15;
    o.connect(g).connect(beepCtx.destination);
    o.start(); o.stop(beepCtx.currentTime + 0.35);
  } catch { /* no audio */ }
  navigator.vibrate?.([200, 100, 200]);
}
/** Unlocks audio on iOS; call from a tap. */
export function primeAudio() { try { beepCtx ??= new AudioContext(); void beepCtx.resume(); } catch { /* ignore */ } }

/** How long "Go!" stays up before the timer closes itself. */
const LINGER = 30_000;

export function RestTimer({ endAt, total, onChange }: { endAt: number; total: number; onChange: (endAt: number | null, total?: number) => void }) {
  const [now, setNow] = useState(Date.now());
  const fired = useRef(false);
  useEffect(() => { fired.current = false; }, [endAt]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((endAt - now) / 1000));
  useEffect(() => {
    if (left === 0 && !fired.current && Date.now() - endAt < LINGER) { fired.current = true; beep(); }
  }, [left]);
  const stale = now - endAt > LINGER;
  useEffect(() => { if (stale) onChange(null); }, [stale]);
  const pct = total ? Math.min(100, (left / total) * 100) : 0;
  return (
    <div className={left ? 'rest' : 'rest over'} role="timer" aria-live="off">
      <div className="rest-bar" style={{ width: `${pct}%` }} />
      <span className="rest-label">{left ? 'Rest' : 'Go!'}</span>
      <b className="rest-time">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>
      <button className="chip" onClick={() => onChange(Math.max(Date.now(), endAt - 15000), total)}>−15s</button>
      <button className="chip" onClick={() => onChange(Math.max(Date.now(), endAt) + 15000, total + 15)}>+15s</button>
      <button className="chip" onClick={() => onChange(null)}>{left ? 'Skip' : 'Close'}</button>
    </div>
  );
}
