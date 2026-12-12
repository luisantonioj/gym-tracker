import { useMemo, useState } from 'react';
import { allExercises, useApp } from '../store';
import { setState } from '../store';
import { uid } from '../lib';
import { Art } from './Art';
import { Sheet } from './Sheet';

/** Search the library; your own exercises come first. */
export function Picker({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const s = useApp();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState('');
  const list = useMemo(() => {
    const used = new Map<string, number>();
    s.sessions.forEach((x) => x.items.forEach((i) => used.set(i.ex, (used.get(i.ex) ?? 0) + 1)));
    const t = q.trim().toLowerCase();
    return allExercises(s)
      .filter((e) => (!t || e.name.toLowerCase().includes(t) || e.muscle.toLowerCase().includes(t) || e.equip.toLowerCase().includes(t)) && (!muscle || e.muscle === muscle))
      .sort((a, b) => (used.get(b.id) ?? (b.mine ? 0.5 : 0)) - (used.get(a.id) ?? (a.mine ? 0.5 : 0)));
  }, [s, q, muscle]);
  const muscles = useMemo(() => [...new Set(allExercises(s).map((e) => e.muscle))].sort(), [s]);
  const addCustom = () => {
    const name = q.trim();
    if (!name) return;
    const id = 'c-' + uid();
    setState((st) => ({ ...st, custom: [...st.custom, { id, name, muscle: muscle || 'Other', equip: '', type: 'weight_reps', custom: true }] }));
    onPick(id);
  };
  return (
    <Sheet title="Add exercise" onClose={onClose}>
      <input className="search" type="search" placeholder="Search 300+ exercises" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <div className="chips scroll">
        <button className={!muscle ? 'chip on' : 'chip'} onClick={() => setMuscle('')}>All</button>
        {muscles.map((m) => <button key={m} className={muscle === m ? 'chip on' : 'chip'} onClick={() => setMuscle(m)}>{m}</button>)}
      </div>
      <ul className="pick-list">
        {list.slice(0, 80).map((e) => (
          <li key={e.id}>
            <button onClick={() => onPick(e.id)}>
              <Art ex={e.id} size={48} />
              <span><b>{e.name}</b><small>{e.muscle}{e.equip ? ` · ${e.equip}` : ''}</small></span>
            </button>
          </li>
        ))}
      </ul>
      {q.trim() && <button className="btn ghost wide" onClick={addCustom}>Create “{q.trim()}” as my own exercise</button>}
    </Sheet>
  );
}
