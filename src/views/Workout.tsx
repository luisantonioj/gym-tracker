import { useEffect, useState } from 'react';
import { addExercise, addWarmup, discardWorkout, finishWorkout, moveItem, patchActive, removeItem, setCue, setRest, setRestFor, toggleWarm, updateItem, updateSet } from '../actions';
import { Art } from '../components/Art';
import { Icon } from '../components/Icon';
import { NumInput } from '../components/NumInput';
import { Picker } from '../components/Picker';
import { primeAudio } from '../components/RestTimer';
import { Sheet } from '../components/Sheet';
import { allDone, fmtDur, fmtRest, fmtW, hint, lastItem, nextSet, ordinal, prefill, restFor, sameKind, step, summary, topSet, toUnit } from '../lib';
import { exercise, useApp } from '../store';
import type { Item, Session } from '../types';

export function Workout({ go }: { go: (v: string) => void }) {
  const s = useApp();
  const a = s.active;
  const [picker, setPicker] = useState(false);
  const [finish, setFinish] = useState(false);
  // Exercise being worked on: the one already started, or the first.
  const [cur, setCur] = useState(() => Math.max(0, a?.items.findIndex((i) => i.sets.some((x) => x.done) && !allDone(i)) ?? 0));
  const [info, setInfo] = useState<string | null>(null);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);

  // Keep the screen awake while logging, where the browser allows it.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const get = () => navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => undefined);
    void get();
    const vis = () => document.visibilityState === 'visible' && void get();
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); void lock?.release(); };
  }, []);

  if (!a) return null;
  const editing = !!a.end;

  const next = editing ? null : nextSet(a.items, cur);
  const total = a.items.reduce((n, i) => n + i.sets.length, 0);
  const ticked = a.items.reduce((n, i) => n + i.sets.filter((x) => x.done).length, 0);

  const onCheck = (idx: number, si: number, prev?: Item) => {
    const it = a.items[idx];
    const x = it.sets[si];
    if (x.done) { updateSet(idx, si, { done: false }); return; }
    primeAudio();
    const pre = prefill(it, si, prev);
    const sets = it.sets.map((y, k) => (k === si ? { ...y, done: true, w: y.w ?? pre.w, r: y.r ?? pre.r } : y));
    updateItem(idx, (i) => ({ ...i, sets, open: false }));
    setCur(idx);
    if (editing) return;
    const rest = restFor(s, it.ex);
    setRest(rest > 0 ? { endAt: Date.now() + rest * 1000, total: rest } : null);
    // The finished card folds away, so bring the next exercise into view.
    const to = nextSet(a.items.map((i, k) => (k === idx ? { ...i, sets } : i)), idx);
    if (to && to.idx !== idx) requestAnimationFrame(() => document.getElementById(`ex-${to.idx}`)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }));
  };

  return (
    <div className="view workout">
      <header className="w-head">
        <div>
          <input className="title-input" value={a.name ?? ''} onChange={(e) => patchActive({ name: e.target.value })} aria-label="Workout name" />
          <small>{editing ? 'Editing saved workout' : `${fmtDur(Date.now() - (a.start ?? Date.now()))} · ${ticked} of ${total} sets done`}</small>
        </div>
        <button className="btn primary" onClick={() => setFinish(true)}>{editing ? 'Save' : 'Finish'}</button>
      </header>

      {a.items.length === 0 && <p className="empty">No exercises yet. Add one below.</p>}

      {a.items.map((it, idx) => (
        <ExerciseCard key={`${it.ex}-${idx}`} it={it} idx={idx} last={idx === a.items.length - 1} sessionId={a.id} editing={editing}
          next={next?.idx === idx ? next.si : null} onCheck={onCheck} onInfo={() => setInfo(it.ex)} />
      ))}

      <button className="btn wide add" onClick={() => setPicker(true)}><Icon n="plus" /> Add exercise</button>
      <button className="btn ghost wide danger" onClick={() => { if (confirmDiscard(editing)) { discardWorkout(); go('home'); } }}>{editing ? 'Cancel edit (deletes this workout)' : 'Discard workout'}</button>

      {picker && <Picker onClose={() => setPicker(false)} onPick={(id) => { addExercise(id); setPicker(false); }} />}
      {info && <HowTo ex={info} onClose={() => setInfo(null)} />}
      {finish && <Finish a={a} onClose={() => setFinish(false)} onDone={() => { setFinish(false); go(editing ? 'history' : 'home'); }} />}
    </div>
  );
}

function confirmDiscard(editing: boolean) {
  try { return window.confirm(editing ? 'Delete this saved workout?' : 'Discard this workout? Logged sets will be lost.'); } catch { return true; }
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function ExerciseCard({ it, idx, last, sessionId, editing, next, onCheck, onInfo }: {
  it: Item; idx: number; last: boolean; sessionId: string; editing: boolean; next: number | null;
  onCheck: (idx: number, si: number, prev?: Item) => void; onInfo: () => void;
}) {
  const s = useApp();
  const [menu, setMenu] = useState(false);
  const [note, setNote] = useState(false);
  const e = exercise(it.ex, s);
  const prevHit = lastItem(s, it.ex, sessionId);
  const prev = prevHit?.item;
  const unit = it.sets[0]?.u ?? s.settings.unit;
  const finished = !editing && allDone(it);

  if (finished && !it.open) {
    return (
      <button className="card ex-done" id={`ex-${idx}`} aria-expanded={false} onClick={() => updateItem(idx, (i) => ({ ...i, open: true }))}>
        <span className="tick"><Icon n="check" s={18} /></span>
        <span className="ex-title"><b>{e.name}</b><small>{summary(it) || 'Warm-up only'}</small></span>
        <Icon n="down" s={20} />
      </button>
    );
  }

  return (
    <section className={next !== null ? 'card ex current' : 'card ex'} id={`ex-${idx}`}>
      <div className="ex-head">
        <button className="ex-art" onClick={onInfo} aria-label={`How to do ${e.name}`}><Art ex={it.ex} size={56} /></button>
        <div className="ex-title">
          <h3>{e.name}</h3>
          {prev ? <small>Last ({prevHit!.session.date.slice(5).replace('-', '/')}): {summary(prev)}</small> : <small>First time logging this</small>}
        </div>
        {finished && <button className="icon-btn" onClick={() => updateItem(idx, (i) => ({ ...i, open: false }))} aria-label="Collapse"><Icon n="up" /></button>}
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Exercise options"><Icon n="dots" /></button>
      </div>
      {s.cues[it.ex] && <p className="cue">{s.cues[it.ex]}</p>}
      <Suggestion it={it} idx={idx} prev={prev} />
      {prev?.note && <p className="prev-note">Last note: {prev.note}</p>}

      <div className="sets">
        <div className="set-row head"><span>Set</span><span>Previous</span><span>{unit}</span><span>Reps</span><span /></div>
        {it.sets.map((x, si) => {
          const n = ordinal(it, si);
          const p = sameKind(x, prev)[n];
          const pre = prefill(it, si, prev);
          return (
            <div className={`set-row${x.done ? ' done' : ''}${next === si ? ' next' : ''}`} key={si}>
              <button className={x.warm ? 'set-n warm' : 'set-n'} onClick={() => toggleWarm(idx, si)} aria-label={x.warm ? 'Warm-up set. Change to working set' : `Set ${n + 1}. Change to warm-up`}>{x.warm ? 'W' : n + 1}</button>
              <span className="set-prev">{p ? `${fmtW(p.w, p.u)} × ${p.r}` : '—'}</span>
              <NumInput decimal label={`Set ${si + 1} weight`} placeholder={String(pre.w)} value={x.w} onValue={(w) => updateSet(idx, si, { w })} />
              <NumInput label={`Set ${si + 1} reps`} placeholder={String(pre.r)} value={x.r} onValue={(r) => updateSet(idx, si, { r })} />
              <button className="check" onClick={() => onCheck(idx, si, prev)} aria-label={x.done ? 'Mark set not done' : 'Mark set done'} aria-pressed={x.done}><Icon n="check" s={20} /></button>
            </div>
          );
        })}
      </div>
      <div className="ex-foot">
        <button className="btn ghost sm" onClick={() => updateItem(idx, (i) => ({ ...i, sets: [...i.sets, { ...(i.sets.at(-1) ?? { w: null, r: null, u: unit }), done: false, warm: false }] }))}><Icon n="plus" s={16} /> Set</button>
        <WeightStep it={it} idx={idx} prev={prev} />
      </div>
      {(note || it.note) && <textarea className="note" rows={2} autoFocus={note} aria-label="Note" placeholder="Form, machine setting, how it felt…" value={it.note} onChange={(ev) => updateItem(idx, (i) => ({ ...i, note: ev.target.value }))} />}
      {menu && <Options it={it} idx={idx} last={last} onNote={() => setNote(true)} onClose={() => setMenu(false)} />}
    </section>
  );
}

/** Progression hint. One tap puts the suggested weight on every set still to do. */
function Suggestion({ it, idx, prev }: { it: Item; idx: number; prev?: Item }) {
  const h = hint(prev);
  if (!h) return null;
  if (!h.w || !h.u) return <p className="hint"><Icon n="up" s={16} /> {h.text}</p>;
  const u = it.sets[0]?.u ?? h.u;
  const w = +toUnit(h.w, h.u, u).toFixed(1);
  const todo = it.sets.filter((x) => !x.done && !x.warm);
  if (!todo.length || todo.every((x) => x.w !== null && x.w >= w)) return null;
  return (
    <div className="suggest">
      <p className="hint"><Icon n="up" s={16} /> {h.text}</p>
      <button className="btn sm" onClick={() => updateItem(idx, (i) => ({ ...i, sets: i.sets.map((y) => (y.done || y.warm ? y : { ...y, w })) }))}>Use {fmtW(w, u)}</button>
    </div>
  );
}

/** Nudges all not-yet-done working sets by one plate step. */
function WeightStep({ it, idx, prev }: { it: Item; idx: number; prev?: Item }) {
  const u = it.sets[0]?.u ?? 'lbs';
  const bump = (d: number) => updateItem(idx, (i) => ({ ...i, sets: i.sets.map((y, k) => (y.done || y.warm ? y : { ...y, w: Math.max(0, (y.w ?? prefill(i, k, prev).w) + d) })) }));
  return (
    <span className="stepper">
      <button className="btn ghost sm" onClick={() => bump(-step(u))} aria-label="Lower weight">−{step(u)}</button>
      <button className="btn ghost sm" onClick={() => bump(step(u))} aria-label="Raise weight">+{step(u)}</button>
    </span>
  );
}

const TARGETS = [6, 8, 10, 12, 15, 20];
const RESTS = [0, 30, 60, 90, 120, 180];

/** Everything about an exercise you need less often than ticking sets. */
function Options({ it, idx, last, onNote, onClose }: { it: Item; idx: number; last: boolean; onNote: () => void; onClose: () => void }) {
  const s = useApp();
  const unit = it.sets[0]?.u ?? s.settings.unit;
  const rest = restFor(s, it.ex);
  const act = (fn: () => void) => () => { fn(); onClose(); };
  return (
    <Sheet title={exercise(it.ex, s).name} onClose={onClose}>
      <div className="field">
        <span>Weight unit</span>
        <div className="seg">
          {(['lbs', 'kg'] as const).map((u) => <button key={u} className={unit === u ? 'on' : ''} aria-pressed={unit === u} onClick={() => updateItem(idx, (i) => ({ ...i, sets: i.sets.map((y) => ({ ...y, u })) }))}>{u}</button>)}
        </div>
      </div>
      <div className="field">
        <span>Target reps</span>
        <div className="seg">
          {TARGETS.map((t) => <button key={t} className={it.target === t ? 'on' : ''} aria-pressed={it.target === t} onClick={() => updateItem(idx, (i) => ({ ...i, target: t }))}>{t}</button>)}
        </div>
      </div>
      <div className="field">
        <span>Rest after each set</span>
        <div className="seg">
          {[...new Set([...RESTS, s.settings.rest, rest])].sort((x, y) => x - y).map((r) => <button key={r} className={rest === r ? 'on' : ''} aria-pressed={rest === r} onClick={() => setRestFor(it.ex, r)}>{fmtRest(r)}</button>)}
        </div>
      </div>
      <div className="opt-list">
        <button onClick={act(onNote)}><Icon n="edit" s={18} /> {it.note ? 'Edit note' : 'Add note'}</button>
        <button onClick={act(() => addWarmup(idx))}><Icon n="plus" s={18} /> Add warm-up set</button>
        {it.sets.length > 1 && <button onClick={act(() => updateItem(idx, (i) => ({ ...i, sets: i.sets.slice(0, -1) })))}><Icon n="minus" s={18} /> Remove last set</button>}
        {idx > 0 && <button onClick={act(() => moveItem(idx, -1))}><Icon n="up" s={18} /> Move up</button>}
        {!last && <button onClick={act(() => moveItem(idx, 1))}><Icon n="down" s={18} /> Move down</button>}
        <button className="danger" onClick={act(() => removeItem(idx))}><Icon n="trash" s={18} /> Remove exercise</button>
      </div>
    </Sheet>
  );
}

export function HowTo({ ex, onClose }: { ex: string; onClose: () => void }) {
  const s = useApp();
  const e = exercise(ex, s);
  const [cue, setCueText] = useState(s.cues[ex] ?? '');
  const hist = s.sessions.filter((x) => x.items.some((i) => i.ex === ex)).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  return (
    <Sheet title={e.name} onClose={() => { setCue(ex, cue); onClose(); }}>
      <div className="howto">
        <Art ex={ex} animate />
        <p className="meta">{e.muscle}{e.equip ? ` · ${e.equip}` : ''}</p>
      </div>
      <label className="field">
        <span>My form cues</span>
        <textarea rows={2} value={cue} onChange={(ev) => setCueText(ev.target.value)} onBlur={() => setCue(ex, cue)} placeholder="e.g. seat at 4, elbows tucked" />
      </label>
      {hist.length > 0 && (
        <>
          <h4>Recent</h4>
          <ul className="mini-hist">
            {hist.map((h) => {
              const i = h.items.find((x) => x.ex === ex)!;
              const t = topSet(i);
              return <li key={h.id}><span>{h.date}</span><b>{t ? summary(i) : '—'}</b></li>;
            })}
          </ul>
        </>
      )}
    </Sheet>
  );
}

function Finish({ a, onClose, onDone }: { a: Session; onClose: () => void; onDone: () => void }) {
  const [feel, setFeel] = useState<Session['feel']>(a.feel);
  const [note, setNote] = useState(a.note);
  const [date, setDate] = useState(a.date);
  const sets = a.items.reduce((n, i) => n + i.sets.filter((x) => x.done).length, 0);
  return (
    <Sheet title={a.end ? 'Save changes' : 'Finish workout'} onClose={onClose}
      actions={<button className="btn primary wide" onClick={() => { finishWorkout({ feel, note, date, est: a.est && date === a.date }); onDone(); }}>Save workout</button>}>
      <p>{sets} sets logged across {a.items.filter((i) => i.sets.some((x) => x.done)).length} exercises.{sets === 0 && ' Nothing ticked yet, so nothing will be saved.'}</p>
      <div className="field">
        <span>How did it feel?</span>
        <div className="seg">
          {(['Easy', 'Good', 'Hard'] as const).map((l, k) => (
            <button key={l} className={feel === k + 1 ? 'on' : ''} onClick={() => setFeel((k + 1) as 1 | 2 | 3)}>{l}</button>
          ))}
        </div>
      </div>
      <label className="field"><span>Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="field"><span>Workout note</span><textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Energy, sleep, soreness…" /></label>
    </Sheet>
  );
}
