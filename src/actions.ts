import { dayKey, lastItem, uid } from './lib';
import { getState, setState } from './store';
import type { Item, Session, SetEntry, State } from './types';

const mapActive = (fn: (a: Session) => Session) =>
  setState((s) => (s.active ? { ...s, active: fn(s.active) } : s));

export function newItem(s: State, ex: string, sets = 3, reps = 12): Item {
  const prev = lastItem(s, ex)?.item;
  const unit = prev?.sets.find((x) => x.done)?.u ?? s.settings.unit;
  const n = prev ? Math.max(sets, 1) : sets;
  const blank = (warm?: true): SetEntry => ({ w: null, u: unit, r: null, done: false, ...(warm && { warm }) });
  const warmups = prev?.sets.filter((x) => x.done && x.warm).length ?? 0;
  const out = [...Array.from({ length: warmups }, () => blank(true)), ...Array.from({ length: n }, () => blank())];
  return { ex, note: '', target: prev?.target ?? reps, sets: out };
}

export function startWorkout(routineId?: string) {
  setState((s) => {
    const r = s.routines.find((x) => x.id === routineId);
    const active: Session = {
      id: uid(), date: dayKey(), start: Date.now(), routine: r?.id, name: r?.name ?? 'Workout', note: '',
      items: r ? r.items.map((i) => newItem(s, i.ex, i.sets, i.reps)) : [],
    };
    return { ...s, active };
  });
}

/** Re-open a saved session in the editor. */
export function editSession(id: string) {
  setState((s) => {
    const sess = s.sessions.find((x) => x.id === id);
    if (!sess || s.active) return s;
    return { ...s, active: structuredClone(sess), sessions: s.sessions.filter((x) => x.id !== id) };
  });
}

export function finishWorkout(extra: Partial<Session>) {
  setState((s) => {
    if (!s.active) return s;
    const items = s.active.items
      .map(({ open: _, ...i }) => ({ ...i, sets: i.sets.filter((x) => x.done) }))
      .filter((i) => i.sets.length || i.note);
    const done: Session = { ...s.active, ...extra, items, end: s.active.end ?? Date.now() };
    return { ...s, active: null, rest: null, sessions: items.length ? [...s.sessions, done] : s.sessions };
  });
}
export const discardWorkout = () => setState((s) => ({ ...s, active: null, rest: null }));
export const setRest = (rest: State['rest']) => setState((s) => ({ ...s, rest }));

export const patchActive = (p: Partial<Session>) => mapActive((a) => ({ ...a, ...p }));
export const updateItem = (idx: number, fn: (i: Item) => Item) =>
  mapActive((a) => ({ ...a, items: a.items.map((it, k) => (k === idx ? fn(it) : it)) }));
export const updateSet = (idx: number, si: number, p: Partial<SetEntry>) =>
  updateItem(idx, (it) => ({ ...it, sets: it.sets.map((x, k) => (k === si ? { ...x, ...p } : x)) }));
export const toggleWarm = (idx: number, si: number) =>
  updateItem(idx, (it) => ({ ...it, sets: it.sets.map((x, k) => (k === si ? { ...x, warm: !x.warm } : x)) }));
/** Adds a warm-up after the ones already at the top. */
export const addWarmup = (idx: number) =>
  updateItem(idx, (it) => {
    const at = it.sets.findIndex((x) => !x.warm);
    const k = at < 0 ? it.sets.length : at;
    const x: SetEntry = { w: null, r: null, u: it.sets[0]?.u ?? getState().settings.unit, done: false, warm: true };
    return { ...it, sets: [...it.sets.slice(0, k), x, ...it.sets.slice(k)] };
  });
export const addExercise = (ex: string) => mapActive((a) => ({ ...a, items: [...a.items, newItem(getState(), ex)] }));
export const removeItem = (idx: number) => mapActive((a) => ({ ...a, items: a.items.filter((_, k) => k !== idx) }));
export const moveItem = (idx: number, d: -1 | 1) =>
  mapActive((a) => {
    const items = [...a.items];
    const j = idx + d;
    if (j < 0 || j >= items.length) return a;
    [items[idx], items[j]] = [items[j], items[idx]];
    return { ...a, items };
  });

export const deleteSession = (id: string) => setState((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== id) }));
export const toggleCreatine = (day = dayKey()) =>
  setState((s) => {
    const c = { ...s.creatine };
    if (c[day]) delete c[day]; else c[day] = true;
    return { ...s, creatine: c };
  });
export const setRestFor = (ex: string, sec: number) =>
  setState((s) => {
    const rests = { ...s.rests };
    if (sec === s.settings.rest) delete rests[ex]; else rests[ex] = sec;
    return { ...s, rests };
  });
export const setCue = (ex: string, text: string) =>
  setState((s) => {
    const cues = { ...s.cues };
    if (text.trim()) cues[ex] = text.trim(); else delete cues[ex];
    return { ...s, cues };
  });
