import { useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { download, dayKey, sortedSessions } from '../lib';
import { exercise, getState, replaceState, resetState, setState, useApp } from '../store';
import type { Settings as S, State } from '../types';

export function Settings({ go }: { go: (v: string) => void }) {
  const s = useApp();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const set = (p: Partial<S>) => setState((st) => ({ ...st, settings: { ...st.settings, ...p } }));

  const backup = () => {
    download(`gym-log-backup-${dayKey()}.json`, JSON.stringify(getState(), null, 1), 'application/json');
    set({ lastBackup: Date.now() });
  };
  const csv = () => {
    const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Weight', 'Unit', 'Reps', 'Note', 'Type'].join(',')];
    sortedSessions(s).reverse().forEach((x) => x.items.forEach((i) => i.sets.forEach((y, k) =>
      rows.push([x.date, x.name, exercise(i.ex, s).name, k + 1, y.w ?? 0, y.u, y.r ?? '', k === 0 ? i.note : '', y.warm ? 'Warm-up' : 'Working'].map(q).join(',')))));
    download(`gym-log-${dayKey()}.csv`, rows.join('\n'), 'text/csv');
  };
  const restore = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as State;
      if (!Array.isArray(data.sessions)) throw new Error('bad file');
      replaceState(data);
      setMsg(`Restored ${data.sessions.length} workouts.`);
    } catch { setMsg('That file is not a Gym Log backup.'); }
  };
  const since = s.settings.lastBackup ? Math.floor((Date.now() - s.settings.lastBackup) / 864e5) : null;

  return (
    <div className="view">
      <header className="top">
        <button className="icon-btn" onClick={() => go('home')} aria-label="Back"><Icon n="back" /></button>
        <h1>Settings</h1><span />
      </header>
      <section className="card form">
        <div className="field">
          <span>Default unit for new exercises</span>
          <div className="seg">{(['lbs', 'kg'] as const).map((u) => <button key={u} className={s.settings.unit === u ? 'on' : ''} onClick={() => set({ unit: u })}>{u}</button>)}</div>
        </div>
        <label className="field"><span>Gym days per week goal</span>
          <input type="number" inputMode="numeric" min={1} max={7} value={s.settings.weeklyGoal} onChange={(e) => set({ weeklyGoal: Math.min(7, Math.max(1, +e.target.value || 1)) })} /></label>
        <label className="field"><span>Default rest after each set (seconds, 0 = off)</span>
          <input type="number" inputMode="numeric" min={0} step={15} value={s.settings.rest} onChange={(e) => set({ rest: Math.max(0, +e.target.value || 0) })} /></label>
        <label className="field"><span>Creatine dose (g)</span>
          <input type="number" inputMode="decimal" min={0} value={s.settings.dose} onChange={(e) => set({ dose: Math.max(0, +e.target.value || 0) })} /></label>
      </section>

      <section className="card">
        <h2>Routines</h2>
        <p className="muted">{s.routines.map((r) => r.name).join(', ')}</p>
        <button className="btn" onClick={() => go('routines')}><Icon n="edit" s={18} /> Edit routines</button>
      </section>

      <section className="card">
        <h2>Your data</h2>
        <p className="muted">Everything is saved on this device only, and works offline. Download a backup now and then, and use it to move your log to another phone or browser.
          {since === null ? ' No backup yet.' : ` Last backup ${since === 0 ? 'today' : `${since} days ago`}.`}</p>
        <div className="btn-row">
          <button className="btn primary" onClick={backup}>Download backup</button>
          <button className="btn" onClick={() => file.current?.click()}>Restore backup</button>
          <button className="btn" onClick={csv}>Export CSV (for Sheets/Excel)</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ''; }} />
        {msg && <p className="hint">{msg}</p>}
        <button className="btn ghost danger" onClick={() => { try { if (!confirm('Erase everything and go back to the imported sheet history?')) return; } catch { /* sandboxed */ } resetState(); setMsg('Reset done.'); }}>Reset to imported history</button>
      </section>

      <p className="credit">Exercise illustrations from <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noreferrer">Workout Guide</a> by Bryl Lim, adapted from <a href="https://github.com/everkinetic/data" target="_blank" rel="noreferrer">Everkinetic</a>, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>
    </div>
  );
}
