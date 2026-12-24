export type Unit = 'kg' | 'lbs';
export type SetEntry = { w: number | null; u: Unit; r: number | null; done: boolean; warm?: boolean /* warm-up: kept out of stats and hints */ };
export type Item = { ex: string; note: string; target: number; sets: SetEntry[]; open?: boolean /* finished, but kept expanded */ };
export type Session = {
  id: string;
  date: string; // YYYY-MM-DD, local
  start?: number;
  end?: number;
  routine?: string;
  name?: string;
  items: Item[];
  note: string;
  feel?: 1 | 2 | 3;
  est?: boolean; // date estimated during import
  imported?: boolean;
};
export type RoutineItem = { ex: string; sets: number; reps: number };
export type Routine = { id: string; name: string; items: RoutineItem[] };
export type Exercise = {
  id: string;
  name: string;
  img?: string;
  muscle: string;
  equip: string;
  type: string;
  mine?: boolean;
  custom?: boolean;
};
export type Settings = { unit: Unit; weeklyGoal: number; rest: number; dose: number; lastBackup?: number };
export type State = {
  v: 1;
  settings: Settings;
  routines: Routine[];
  sessions: Session[];
  creatine: Record<string, boolean>;
  cues: Record<string, string>;
  rests: Record<string, number>; // rest in seconds per exercise, where it differs from settings.rest
  custom: Exercise[];
  active: Session | null;
  rest: { endAt: number; total: number } | null; // running rest timer
};
