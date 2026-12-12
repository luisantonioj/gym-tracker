import { startWorkout, toggleCreatine } from '../actions';
import { Icon } from '../components/Icon';
import { addDays, creatineStreak, dayKey, fmtDur, relDay, setCount, sortedSessions, summary, weekStart } from '../lib';
import { exercise, useApp } from '../store';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function Home({ go }: { go: (v: string) => void }) {
  const s = useApp();
  const today = dayKey();
  const sessions = sortedSessions(s);
  const trained = new Set(s.sessions.map((x) => x.date));
  const mon = weekStart(new Date());
  const week = DAYS.map((_, k) => dayKey(addDays(mon, k)));
  const doneThisWeek = week.filter((d) => trained.has(d)).length;

  // Weeks in a row meeting the goal (current week counts once it is met).
  let streak = 0;
  for (let w = doneThisWeek >= s.settings.weeklyGoal ? 0 : 1; ; w++) {
    const m = addDays(mon, -7 * w);
    const n = Array.from({ length: 7 }, (_, k) => dayKey(addDays(m, k))).filter((d) => trained.has(d)).length;
    if (n >= s.settings.weeklyGoal) streak++; else break;
  }

  // Suggest the routine done longest ago.
  const lastDone = (id: string) => sessions.find((x) => x.routine === id)?.date ?? '';
  const next = [...s.routines].sort((a, b) => (lastDone(a.id) < lastDone(b.id) ? -1 : 1))[0];
  const last = sessions[0];
  const took = !!s.creatine[today];
  const cStreak = creatineStreak(s.creatine);
  const last14 = Array.from({ length: 14 }, (_, k) => dayKey(addDays(new Date(), k - 13)));

  return (
    <div className="view home">
      <header className="top">
        <h1>Gym Log</h1>
        <button className="icon-btn" onClick={() => go('settings')} aria-label="Settings"><Icon n="gear" /></button>
      </header>

      {s.active ? (
        <button className="hero resume" onClick={() => go('workout')}>
          <small>Workout in progress · {fmtDur(Date.now() - (s.active.start ?? Date.now()))}</small>
          <b>Resume {s.active.name}</b>
          <Icon n="play" s={28} />
        </button>
      ) : next ? (
        <button className="hero" onClick={() => { startWorkout(next.id); go('workout'); }}>
          <small>Up next{lastDone(next.id) ? ` · last done ${relDay(lastDone(next.id)).toLowerCase()}` : ''}</small>
          <b>{next.name}</b>
          <span className="hero-sub">{next.items.map((i) => exercise(i.ex, s).name).slice(0, 4).join(', ')}{next.items.length > 4 ? '…' : ''}</span>
          <Icon n="play" s={28} />
        </button>
      ) : null}

      {!s.active && (
        <div className="chips">
          {s.routines.filter((r) => r.id !== next?.id).map((r) => (
            <button key={r.id} className="chip big" onClick={() => { startWorkout(r.id); go('workout'); }}>{r.name}</button>
          ))}
          <button className="chip big" onClick={() => { startWorkout(); go('workout'); }}><Icon n="plus" s={16} /> Empty workout</button>
          <button className="chip big ghost" onClick={() => go('routines')}><Icon n="edit" s={16} /> Edit routines</button>
        </div>
      )}

      <section className="card">
        <div className="row-between">
          <h2>This week</h2>
          <span className="pill">{doneThisWeek}/{s.settings.weeklyGoal} days{streak > 0 ? ` · ${streak} wk streak` : ''}</span>
        </div>
        <div className="week">
          {week.map((d, k) => (
            <div key={d} className={`wd${trained.has(d) ? ' on' : ''}${d === today ? ' today' : ''}`}><span>{DAYS[k]}</span><i /></div>
          ))}
        </div>
      </section>

      <section className="card creatine">
        <div className="row-between">
          <div>
            <h2>Creatine</h2>
            <small>{s.settings.dose} g daily{cStreak ? ` · ${cStreak}-day streak` : ''}</small>
          </div>
          <button className={took ? 'btn primary' : 'btn'} onClick={() => toggleCreatine()} aria-pressed={took}>
            <Icon n={took ? 'check' : 'pill'} s={18} /> {took ? 'Taken today' : 'Mark taken'}
          </button>
        </div>
        <div className="dots" aria-label="Last 14 days">
          {last14.map((d) => <button key={d} className={s.creatine[d] ? 'dot on' : 'dot'} title={d} aria-label={`${d}${s.creatine[d] ? ' taken' : ''}`} onClick={() => toggleCreatine(d)} />)}
        </div>
      </section>

      {last && (
        <section className="card">
          <div className="row-between">
            <h2>Last workout</h2>
            <button className="link" onClick={() => go('history')}>All history</button>
          </div>
          <p className="muted">{relDay(last.date)} · {last.name} · {setCount(last)} sets</p>
          <ul className="mini-hist">
            {last.items.slice(0, 5).map((i, k) => <li key={k}><span>{exercise(i.ex, s).name}</span><b>{summary(i)}</b></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
