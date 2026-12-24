import { useSyncExternalStore } from 'react';
import seed from './data/seed.json';
import catalog from './data/exercises.json';
import type { Exercise, Routine, Session, State } from './types';

const KEY = 'gymlog.v1';

const defaultRoutines: Routine[] = [
  {
    id: 'push', name: 'Push (chest & triceps)', items: [
      'dumbbell-chest-press', 'incline-dumbbell-chest-press', 'chest-fly', 'triceps-pushdown', 'overhead-dumbbell-triceps-extension',
    ].map((ex) => ({ ex, sets: 3, reps: 12 })),
  },
  {
    id: 'pull', name: 'Pull & shoulders', items: [
      'lat-pulldown', 'seated-cable-row', 'triangle-seated-cable-row', 'shoulder-press', 'lateral-raise', 'reverse-fly', 'abs',
    ].map((ex) => ({ ex, sets: 3, reps: 12 })),
  },
  {
    id: 'legs', name: 'Legs & biceps', items: [
      'dumbbell-squat', 'leg-curl', 'leg-extension', 'calf-raise', 'bicep-curl', 'bicep-curl-vertical', 'abs',
    ].map((ex) => ({ ex, sets: 3, reps: 12 })),
  },
];

function guessRoutine(s: Session) {
  const first = s.items[0]?.ex;
  if (s.items.length === 7 && s.items.some((i) => i.ex === 'decline-crunch')) return undefined;
  return defaultRoutines.find((r) => r.items.some((i) => i.ex === first))?.id;
}

function initial(): State {
  const sessions = (seed.sessions as unknown as Session[]).map((s) => {
    const routine = guessRoutine(s);
    return { ...s, routine, name: routine ? defaultRoutines.find((r) => r.id === routine)!.name : 'Full body' };
  });
  return {
    v: 1,
    settings: { unit: 'lbs', weeklyGoal: 3, rest: 90, dose: 5 },
    routines: defaultRoutines,
    sessions,
    creatine: {},
    cues: { ...(seed.cues as Record<string, string>) },
    rests: {},
    custom: [],
    active: null,
    rest: null,
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) } as State;
  } catch { /* fall through */ }
  return initial();
}

let state: State = load();
const subs = new Set<() => void>();

export function getState() { return state; }
export function setState(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  subs.forEach((f) => f());
}
export function replaceState(next: State) { setState(() => ({ ...initial(), ...next })); }
export function resetState() { setState(() => initial()); }

const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
/** Whole app state; re-renders on every change (the data is small). */
export function useApp(): State { return useSyncExternalStore(subscribe, getState); }

// Ask the browser not to evict our data when the phone is low on space.
try { navigator.storage?.persist?.(); } catch { /* ignore */ }

const builtIn = catalog as Exercise[];
export function allExercises(s: State = state): Exercise[] { return [...s.custom, ...builtIn]; }
const byId = new Map(builtIn.map((e) => [e.id, e]));
export function exercise(id: string, s: State = state): Exercise {
  return byId.get(id) ?? s.custom.find((e) => e.id === id) ?? { id, name: id, muscle: 'Other', equip: '', type: 'weight_reps' };
}
