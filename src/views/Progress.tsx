import { useEffect, useMemo, useRef, useState } from 'react';
import { Art } from '../components/Art';
import { Icon } from '../components/Icon';
import { addDays, dayKey, showDay, toUnit, topSet, weekStart } from '../lib';
import { exercise, useApp } from '../store';

type Pt = { date: string; w: number; r: number };

function LineChart({ pts, unit }: { pts: Pt[]; unit: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const h = 180, pad = { l: 36, r: 12, t: 14, b: 24 };
  const max = Math.max(...pts.map((p) => p.w), 1), min = Math.min(...pts.map((p) => p.w));
  const lo = Math.max(0, min - (max - min) * 0.2 - 1), hi = max + (max - min) * 0.1 + 1;
  const x = (k: number) => pad.l + (pts.length < 2 ? (w - pad.l - pad.r) / 2 : (k / (pts.length - 1)) * (w - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (h - pad.t - pad.b);
  const ticks = [lo, (lo + hi) / 2, hi].map((v) => Math.round(v));
  return (
    <div ref={ref} className="chart">
      <svg width={w} height={h} role="img" aria-label={`Heaviest set per workout in ${unit}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="axis">{t}</text>
          </g>
        ))}
        <polyline fill="none" className="line" points={pts.map((p, k) => `${x(k)},${y(p.w)}`).join(' ')} />
        {pts.map((p, k) => <circle key={k} cx={x(k)} cy={y(p.w)} r={k === pts.length - 1 ? 5 : 3.5} className="pt"><title>{`${showDay(p.date)}: ${+p.w.toFixed(1)} ${unit} × ${p.r}`}</title></circle>)}
        <text x={pad.l} y={h - 6} className="axis">{showDay(pts[0].date)}</text>
        {pts.length > 1 && <text x={w - pad.r} y={h - 6} textAnchor="end" className="axis">{showDay(pts.at(-1)!.date)}</text>}
      </svg>
    </div>
  );
}

export function Progress() {
  const s = useApp();
  const unit = s.settings.unit;
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    s.sessions.forEach((x) => x.items.forEach((i) => i.sets.some((y) => y.done) && m.set(i.ex, (m.get(i.ex) ?? 0) + 1)));
    return [...m].sort((a, b) => b[1] - a[1]);
  }, [s.sessions]);
  const [sel, setSel] = useState<string | null>(null);
  const weighted = (id: string) => s.sessions.some((x) => x.items.some((i) => i.ex === id && i.sets.some((y) => y.done && (y.w ?? 0) > 0)));
  const ex = sel ?? counts.find(([id]) => weighted(id))?.[0] ?? counts[0]?.[0];
  const byReps = !!ex && !weighted(ex);
  const lbl = byReps ? 'reps' : unit;

  const pts: Pt[] = useMemo(() => {
    if (!ex) return [];
    return [...s.sessions].sort((a, b) => (a.date < b.date ? -1 : 1)).flatMap((x) => {
      const i = x.items.find((y) => y.ex === ex);
      const t = i && topSet(i);
      if (!t) return [];
      const r = Math.max(...i.sets.filter((y) => y.done).map((y) => y.r ?? 0));
      return [{ date: x.date, w: byReps ? r : toUnit(t.w ?? 0, t.u, unit), r: byReps ? r : t.r ?? 0 }];
    });
  }, [s.sessions, ex, unit, byReps]);
  const best = pts.reduce<Pt | null>((b, p) => (!b || p.w > b.w || (p.w === b.w && p.r > b.r) ? p : b), null);

  // Days trained per week, last 12 weeks.
  const trained = new Set(s.sessions.map((x) => x.date));
  const mon = weekStart(new Date());
  const weeks = Array.from({ length: 12 }, (_, k) => {
    const m = addDays(mon, -7 * (11 - k));
    return { label: showDay(dayKey(m)), n: Array.from({ length: 7 }, (_, d) => dayKey(addDays(m, d))).filter((d) => trained.has(d)).length };
  });
  const goal = s.settings.weeklyGoal;

  return (
    <div className="view">
      <header className="top"><h1>Progress</h1></header>

      <section className="card">
        <div className="row-between"><h2>Gym days per week</h2><small className="muted">goal {goal}</small></div>
        <div className="bars">
          {weeks.map((w, k) => (
            <div key={k} className="bar-col" title={`Week of ${w.label}: ${w.n} days`}>
              <div className="bar-track"><div className={w.n >= goal ? 'bar hit' : 'bar'} style={{ height: `${Math.min(100, (w.n / Math.max(goal, 4)) * 100)}%` }} /></div>
              <small>{w.n}</small>
            </div>
          ))}
        </div>
        <small className="muted">Last 12 weeks, oldest on the left</small>
      </section>

      {ex ? (
        <section className="card">
          <div className="chips scroll">
            {counts.map(([id]) => <button key={id} className={id === ex ? 'chip on' : 'chip'} onClick={() => setSel(id)}>{exercise(id, s).name}</button>)}
          </div>
          <div className="prog-head">
            <Art ex={ex} size={64} />
            <div>
              <h2>{exercise(ex, s).name}</h2>
              {best && <p className="pr"><Icon n="trophy" s={16} /> Best: {byReps ? `${best.r} reps` : `${+best.w.toFixed(1)} ${unit} × ${best.r}`} <small className="muted">({showDay(best.date)})</small></p>}
              {pts.length > 1 && <p className="muted">From {+pts[0].w.toFixed(1)} to {+pts.at(-1)!.w.toFixed(1)} {lbl} over {pts.length} workouts</p>}
            </div>
          </div>
          {pts.length > 0 && <LineChart pts={pts} unit={lbl} />}
          <small className="muted">{byReps ? 'Most reps in a set each workout' : `Heaviest set each workout, shown in ${unit}`}</small>
        </section>
      ) : <p className="empty">Log a workout to see your progress.</p>}
    </div>
  );
}
