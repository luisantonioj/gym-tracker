import { useMemo, useState } from 'react';
import { Art } from '../components/Art';
import { allExercises, useApp } from '../store';
import { HowTo } from './Workout';

export function Library() {
  const s = useApp();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState('Mine');
  const [open, setOpen] = useState<string | null>(null);
  const all = allExercises(s);
  const muscles = useMemo(() => [...new Set(all.map((e) => e.muscle))].sort(), [all]);
  const t = q.trim().toLowerCase();
  const list = all.filter((e) =>
    (muscle === 'Mine' ? e.mine || e.custom : !muscle || e.muscle === muscle) &&
    (!t || e.name.toLowerCase().includes(t) || e.equip.toLowerCase().includes(t)));
  return (
    <div className="view">
      <header className="top"><h1>Exercises</h1></header>
      <input className="search" type="search" placeholder="Search exercises" value={q} onChange={(e) => { setQ(e.target.value); if (e.target.value && muscle === 'Mine') setMuscle(''); }} />
      <div className="chips scroll">
        {['Mine', '', ...muscles].map((m) => <button key={m || 'all'} className={muscle === m ? 'chip on' : 'chip'} onClick={() => setMuscle(m)}>{m || 'All'}</button>)}
      </div>
      <div className="grid">
        {list.slice(0, 120).map((e) => (
          <button key={e.id} className="tile" onClick={() => setOpen(e.id)}>
            <Art ex={e.id} />
            <b>{e.name}</b>
            <small>{e.muscle}</small>
          </button>
        ))}
      </div>
      {list.length > 120 && <p className="muted center">Showing 120 of {list.length}. Search to narrow down.</p>}
      {open && <HowTo ex={open} onClose={() => setOpen(null)} />}
      <p className="credit">Illustrations: <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noreferrer">Workout Guide</a> by Bryl Lim, based on Everkinetic, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>
    </div>
  );
}
