import { startWorkout } from '../actions';
import { Icon } from '../components/Icon';
import { lastDone, relDay, routinesByDue } from '../lib';
import { exercise, useApp } from '../store';

/** The Workout tab while nothing is in progress: pick what to train. */
export function Start({ go }: { go: (v: string) => void }) {
  const s = useApp();
  const start = (id?: string) => { startWorkout(id); go('workout'); };
  return (
    <div className="view">
      <header className="top">
        <h1>Start a workout</h1>
        <button className="btn ghost sm" onClick={() => go('routines')}><Icon n="edit" s={16} /> Edit routines</button>
      </header>
      {routinesByDue(s).map((r, k) => {
        const last = lastDone(s, r.id);
        return (
          <button key={r.id} className="card start" onClick={() => start(r.id)}>
            <span className="ex-title">
              <b>{r.name}</b>
              <small>{k === 0 ? 'Up next · ' : ''}{last ? `Last done: ${relDay(last)}` : 'Not done yet'} · {r.items.reduce((n, i) => n + i.sets, 0)} sets</small>
              <small>{r.items.map((i) => exercise(i.ex, s).name).join(', ')}</small>
            </span>
            <span className={k === 0 ? 'go first' : 'go'}><Icon n="play" s={20} /></span>
          </button>
        );
      })}
      <button className="btn wide add" onClick={() => start()}><Icon n="plus" /> Empty workout</button>
    </div>
  );
}
