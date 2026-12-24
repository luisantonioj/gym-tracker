import { useState } from 'react';
import { deleteSession, editSession } from '../actions';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { fmtDur, parseDay, sessionVolume, setCount, showDay, sortedSessions, summary } from '../lib';
import { exercise, useApp } from '../store';

const month = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const FEEL = ['', 'Easy', 'Good', 'Hard'];

export function History({ go }: { go: (v: string) => void }) {
  const s = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const list = sortedSessions(s);
  const groups = new Map<string, typeof list>();
  list.forEach((x) => { const m = month.format(parseDay(x.date)); groups.set(m, [...(groups.get(m) ?? []), x]); });
  const sel = list.find((x) => x.id === open);
  return (
    <div className="view">
      <header className="top"><h1>History</h1><span className="pill">{list.length} workouts</span></header>
      {list.length === 0 && <p className="empty">Your finished workouts show up here.</p>}
      {[...groups].map(([m, items]) => (
        <section key={m}>
          <h2 className="group">{m}</h2>
          {items.map((x) => (
            <button className="card hist" key={x.id} onClick={() => setOpen(x.id)}>
              <div className="date"><b>{parseDay(x.date).getDate()}</b><small>{showDay(x.date, true).split(',')[0]}</small></div>
              <div className="hist-body">
                <b>{x.name}</b>
                <small>{x.items.length} exercises · {setCount(x)} sets · {Math.round(sessionVolume(x, s.settings.unit)).toLocaleString()} {s.settings.unit}{x.est ? ' · date estimated' : ''}</small>
                <small className="muted">{x.items.map((i) => exercise(i.ex, s).name).join(', ')}</small>
              </div>
            </button>
          ))}
        </section>
      ))}
      {sel && (
        <Sheet title={`${sel.name} · ${showDay(sel.date, true)}`} onClose={() => setOpen(null)}
          actions={<>
            <button className="btn ghost danger" onClick={() => { try { if (!confirm('Delete this workout?')) return; } catch { /* sandboxed */ } deleteSession(sel.id); setOpen(null); }}><Icon n="trash" s={18} /> Delete</button>
            <button className="btn primary" disabled={!!s.active} title={s.active ? 'Finish your current workout first' : ''} onClick={() => { editSession(sel.id); setOpen(null); go('workout'); }}><Icon n="edit" s={18} /> Edit</button>
          </>}>
          <p className="muted">
            {sel.start && sel.end ? `${fmtDur(sel.end - sel.start)} · ` : ''}{setCount(sel)} sets{sel.feel ? ` · felt ${FEEL[sel.feel].toLowerCase()}` : ''}{sel.est ? ' · date estimated from your sheet' : ''}
          </p>
          {sel.note && <p className="cue">{sel.note}</p>}
          <ul className="detail">
            {sel.items.map((i, k) => (
              <li key={k}>
                <b>{exercise(i.ex, s).name}</b>
                <span>{summary(i) || (i.sets.length ? 'Warm-up only' : 'No sets')}</span>
                {i.note && <small>{i.note}</small>}
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
