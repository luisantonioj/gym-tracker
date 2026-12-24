import type { Item, Session, SetEntry, State, Unit } from './types';

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

/** Local YYYY-MM-DD (never UTC). */
export const dayKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Monday of the week containing d. */
export const weekStart = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

const fmtShort = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const fmtLong = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const showDay = (k: string, long = false) => (long ? fmtLong : fmtShort).format(parseDay(k));
export function relDay(k: string) {
  const diff = Math.round((parseDay(dayKey()).getTime() - parseDay(k).getTime()) / 864e5);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff} days ago`;
  return showDay(k);
}

export const toUnit = (w: number, from: Unit, to: Unit) =>
  from === to ? w : to === 'kg' ? w / 2.20462 : w * 2.20462;
export const fmtW = (w: number | null, u: Unit) => (!w ? 'BW' : `${+w.toFixed(1)} ${u}`);
export const step = (u: Unit) => (u === 'kg' ? 2.5 : 5);

export const sortedSessions = (s: State) => [...s.sessions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.start ?? 0) - (a.start ?? 0)));

/** Date a routine was last done, or '' if never. */
export const lastDone = (s: State, id: string) => sortedSessions(s).find((x) => x.routine === id)?.date ?? '';
/** Routines with the one done longest ago first. */
export const routinesByDue = (s: State) => [...s.routines].sort((a, b) => lastDone(s, a.id).localeCompare(lastDone(s, b.id)));

/** Most recent logged item for an exercise, excluding the given session. */
export function lastItem(s: State, ex: string, excludeId?: string): { item: Item; session: Session } | null {
  for (const sess of sortedSessions(s)) {
    if (sess.id === excludeId) continue;
    const item = sess.items.find((i) => i.ex === ex && doneSets(i).length > 0);
    if (item) return { item, session: sess };
  }
  return null;
}

/** Working sets you ticked. Warm-ups never count towards volume, bests or hints. */
export const doneSets = (i: Item) => i.sets.filter((x) => x.done && !x.warm);
/** Position of a set among the warm-ups or among the working sets, whichever it is. */
export const ordinal = (i: Item, si: number) => i.sets.slice(0, si).filter((x) => !x.warm === !i.sets[si].warm).length;
/** The ticked sets of the same kind (warm-up or working) from last time. */
export const sameKind = (x: SetEntry, prev?: Item) => prev?.sets.filter((y) => y.done && !y.warm === !x.warm) ?? [];
export const topSet = (i: Item): SetEntry | null =>
  doneSets(i).reduce<SetEntry | null>((best, x) => {
    if (!best) return x;
    const a = toUnit(x.w ?? 0, x.u, 'kg'), b = toUnit(best.w ?? 0, best.u, 'kg');
    return a > b || (a === b && (x.r ?? 0) > (best.r ?? 0)) ? x : best;
  }, null);

/**
 * What a set will be logged as if you tick it without typing: last time's numbers for that set,
 * unless you already changed the weight or reps on an earlier set today, which then carries down.
 */
export function prefill(it: Item, si: number, prev?: Item): { w: number; r: number } {
  const x = it.sets[si];
  const unit = x.u;
  const old = sameKind(x, prev);
  const last = (k: number) => {
    const p = old[Math.min(ordinal(it, k), old.length - 1)];
    return p && { w: +toUnit(p.w ?? 0, p.u, unit).toFixed(1), r: p.r ?? it.target };
  };
  const pick = (f: 'w' | 'r', fallback: number) => {
    for (let k = si - 1; k >= 0; k--) {
      const v = it.sets[k][f];
      if (v === null || !it.sets[k].warm !== !x.warm) continue;
      if (v !== last(k)?.[f]) return v;
      break;
    }
    return last(si)?.[f] ?? fallback;
  };
  // A first warm-up starts at half the working weight.
  const work = x.warm ? it.sets.findIndex((y) => !y.warm) : -1;
  const half = work < 0 ? 0 : Math.round((it.sets[work].w ?? prefill(it, work, prev).w) / 2 / step(unit)) * step(unit);
  return { w: pick('w', half), r: pick('r', it.target) };
}

export const restFor = (s: State, ex: string) => s.rests[ex] ?? s.settings.rest;
export const fmtRest = (sec: number) => (sec ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : 'Off');

export const allDone = (i: Item) => i.sets.length > 0 && i.sets.every((x) => x.done);

/** The set to do next: stay on the current exercise, then move down the list, then wrap to anything skipped. */
export function nextSet(items: Item[], cur: number): { idx: number; si: number } | null {
  const order = [...items.keys()];
  for (const idx of [...order.slice(cur), ...order.slice(0, cur)]) {
    const si = items[idx].sets.findIndex((x) => !x.done);
    if (si >= 0) return { idx, si };
  }
  return null;
}

export const repsLine = (i: Item) => doneSets(i).map((x) => x.r ?? 0).join(' · ');
export function summary(i: Item) {
  const t = topSet(i);
  if (!t) return '';
  const ws = new Set(doneSets(i).map((x) => `${x.w ?? 0}${x.u}`));
  return ws.size === 1 ? `${fmtW(t.w, t.u)} × ${repsLine(i)}` : doneSets(i).map((x) => `${fmtW(x.w, x.u)}×${x.r ?? 0}`).join(', ');
}

/** Simple double-progression hint: hit target reps on every set → go up one step. */
export function hint(prev: Item | undefined): { text: string; w?: number; u?: Unit } | null {
  if (!prev) return null;
  const d = doneSets(prev);
  if (d.length < 2) return null;
  const t = topSet(prev)!;
  const allHit = d.every((x) => (x.r ?? 0) >= prev.target && x.w === t.w);
  if (allHit && t.w) return { text: `You hit ${prev.target} reps on every set.`, w: t.w + step(t.u), u: t.u };
  if (allHit && !t.w) return { text: `All sets at ${prev.target}+ reps. Add reps or slow the tempo.` };
  return null;
}

export const sessionVolume = (s: Session, unit: Unit) =>
  s.items.reduce((v, i) => v + doneSets(i).reduce((a, x) => a + toUnit(x.w ?? 0, x.u, unit) * (x.r ?? 0), 0), 0);
export const setCount = (s: Session) => s.items.reduce((n, i) => n + doneSets(i).length, 0);

export function creatineStreak(c: Record<string, boolean>) {
  let d = new Date();
  if (!c[dayKey(d)]) d = addDays(d, -1);
  let n = 0;
  while (c[dayKey(d)]) { n++; d = addDays(d, -1); }
  return n;
}

export function fmtDur(ms: number) {
  const m = Math.floor(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`;
}

export function download(name: string, text: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
