import { useState } from 'react';
import { Art } from '../components/Art';
import { Icon } from '../components/Icon';
import { Picker } from '../components/Picker';
import { uid } from '../lib';
import { exercise, setState, useApp } from '../store';
import type { Routine } from '../types';

export function Routines({ go }: { go: (v: string) => void }) {
  const s = useApp();
  const [pick, setPick] = useState<string | null>(null);
  const upd = (id: string, fn: (r: Routine) => Routine) => setState((st) => ({ ...st, routines: st.routines.map((r) => (r.id === id ? fn(r) : r)) }));
  const move = (r: Routine, k: number, d: number) => {
    const items = [...r.items]; const j = k + d;
    if (j < 0 || j >= items.length) return r;
    [items[k], items[j]] = [items[j], items[k]];
    return { ...r, items };
  };
  return (
    <div className="view">
      <header className="top">
        <button className="icon-btn" onClick={() => go('home')} aria-label="Back"><Icon n="back" /></button>
        <h1>Routines</h1><span />
      </header>
      {s.routines.map((r) => (
        <section className="card" key={r.id}>
          <input className="title-input" value={r.name} onChange={(e) => upd(r.id, (x) => ({ ...x, name: e.target.value }))} aria-label="Routine name" />
          <ul className="r-list">
            {r.items.map((i, k) => (
              <li key={k}>
                <Art ex={i.ex} size={40} />
                <span className="r-name">{exercise(i.ex, s).name}</span>
                <input inputMode="numeric" aria-label="Sets" value={i.sets} onChange={(e) => upd(r.id, (x) => ({ ...x, items: x.items.map((y, n) => (n === k ? { ...y, sets: Math.max(1, +e.target.value || 1) } : y)) }))} />
                <span className="muted">×</span>
                <input inputMode="numeric" aria-label="Reps" value={i.reps} onChange={(e) => upd(r.id, (x) => ({ ...x, items: x.items.map((y, n) => (n === k ? { ...y, reps: Math.max(1, +e.target.value || 1) } : y)) }))} />
                <button className="icon-btn" aria-label="Move up" onClick={() => upd(r.id, (x) => move(x, k, -1))}><Icon n="up" s={18} /></button>
                <button className="icon-btn" aria-label="Remove" onClick={() => upd(r.id, (x) => ({ ...x, items: x.items.filter((_, n) => n !== k) }))}><Icon n="x" s={18} /></button>
              </li>
            ))}
          </ul>
          <div className="btn-row">
            <button className="btn ghost sm" onClick={() => setPick(r.id)}><Icon n="plus" s={16} /> Exercise</button>
            <button className="btn ghost sm danger" onClick={() => { try { if (!confirm(`Delete routine "${r.name}"?`)) return; } catch { /* sandboxed */ } setState((st) => ({ ...st, routines: st.routines.filter((x) => x.id !== r.id) })); }}>Delete routine</button>
          </div>
        </section>
      ))}
      <button className="btn wide add" onClick={() => setState((st) => ({ ...st, routines: [...st.routines, { id: uid(), name: 'New routine', items: [] }] }))}><Icon n="plus" /> New routine</button>
      {pick && <Picker onClose={() => setPick(null)} onPick={(ex) => { upd(pick, (x) => ({ ...x, items: [...x.items, { ex, sets: 3, reps: 12 }] })); setPick(null); }} />}
    </div>
  );
}
