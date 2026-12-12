import { useEffect, useState } from 'react';
import { addExercise, discardWorkout, finishWorkout, moveItem, patchActive, removeItem, setCue, updateItem, updateSet } from '../actions';
import { Art } from '../components/Art';
import { Icon } from '../components/Icon';
import { Picker } from '../components/Picker';
import { primeAudio, RestTimer } from '../components/RestTimer';
import { Sheet } from '../components/Sheet';
import { fmtDur, fmtW, hint, lastItem, step, summary, toUnit, topSet } from '../lib';
import { exercise, useApp } from '../store';
import type { Item, Session } from '../types';

export function Workout({ go }: { go: (v: string) => void }) {
  const s = useApp();
  const a = s.active;
  const [picker, setPicker] = useState(false);
  const [finish, setFinish] = useState(false);
  const [rest, setRest] = useState<{ endAt: number; total: number } | null>(null);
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

  const onCheck = (idx: number, si: number, it: Item, prev?: Item) => {
    const x = it.sets[si];
    if (x.done) { updateSet(idx, si, { done: false }); return; }
    primeAudio();
    const p = prev?.sets[Math.min(si, prev.sets.length - 1)];
    const before = it.sets.slice(0, si).reverse().find((y) => y.w !== null || y.r !== null);
    updateSet(idx, si, {
      done: true,
      w: x.w ?? before?.w ?? (p ? toUnit(p.w ?? 0, p.u, x.u) : 0),
      r: x.r ?? before?.r ?? p?.r ?? it.target,
    });
    if (!editing && s.settings.rest > 0) setRest({ endAt: Date.now() + s.settings.rest * 1000, total: s.settings.rest });
  };

  return (
    <div className="view workout">
      <header className="w-head">
        <div>
          <input className="title-input" value={a.name ?? ''} onChange={(e) => patchActive({ name: e.target.value })} aria-label="Workout name" />
          <small>{editing ? 'Editing saved workout' : `Started ${fmtDur(Date.now() - (a.start ?? Date.now()))} ago`}</small>
        </div>
        <button className="btn primary" onClick={() => setFinish(true)}>{editing ? 'Save' : 'Finish'}</button>
      </header>

      {a.items.length === 0 && <p className="empty">No exercises yet. Add one below.</p>}

      {a.items.map((it, idx) => {
        const e = exercise(it.ex, s);
        const prevHit = lastItem(s, it.ex, a.id);
        const prev = prevHit?.item;
        const h = hint(prev);
        const unit = it.sets[0]?.u ?? s.settings.unit;
        return (
          <section className="card ex" key={idx}>
            <div className="ex-head">
              <button className="ex-art" onClick={() => setInfo(it.ex)} aria-label={`How to do ${e.name}`}><Art ex={it.ex} size={56} /></button>
              <div className="ex-title">
                <h3>{e.name}</h3>
                {prev ? <small>Last ({prevHit!.session.date.slice(5).replace('-', '/')}): {summary(prev)}</small> : <small>First time logging this</small>}
              </div>
              <ItemMenu idx={idx} last={idx === a.items.length - 1} it={it} />
            </div>
            {s.cues[it.ex] && <p className="cue">{s.cues[it.ex]}</p>}
            {h && <p className="hint"><Icon n="up" s={16} /> {h}</p>}
            {prev?.note && <p className="prev-note">Last note: {prev.note}</p>}

            <div className="sets">
              <div className="set-row head"><span>Set</span><span>Previous</span><span>{unit}</span><span>Reps</span><span /></div>
              {it.sets.map((x, si) => {
                const p = prev?.sets[si];
                return (
                  <div className={x.done ? 'set-row done' : 'set-row'} key={si}>
                    <span className="set-n">{si + 1}</span>
                    <span className="set-prev">{p ? `${fmtW(p.w, p.u)} × ${p.r}` : '—'}</span>
                    <input inputMode="decimal" aria-label={`Set ${si + 1} weight`} placeholder={p ? String(+toUnit(p.w ?? 0, p.u, x.u).toFixed(1)) : '0'}
                      value={x.w ?? ''} onChange={(ev) => updateSet(idx, si, { w: ev.target.value === '' ? null : Number(ev.target.value.replace(',', '.')) || 0 })} />
                    <input inputMode="numeric" aria-label={`Set ${si + 1} reps`} placeholder={String(p?.r ?? it.target)}
                      value={x.r ?? ''} onChange={(ev) => updateSet(idx, si, { r: ev.target.value === '' ? null : parseInt(ev.target.value) || 0 })} />
                    <button className="check" onClick={() => onCheck(idx, si, it, prev)} aria-label={x.done ? 'Mark set not done' : 'Mark set done'} aria-pressed={x.done}><Icon n="check" s={20} /></button>
                  </div>
                );
              })}
            </div>
            <div className="ex-foot">
              <button className="btn ghost sm" onClick={() => updateItem(idx, (i) => ({ ...i, sets: [...i.sets, { ...(i.sets.at(-1) ?? { w: null, r: null, u: unit }), done: false }] }))}><Icon n="plus" s={16} /> Set</button>
              {it.sets.length > 1 && <button className="btn ghost sm" onClick={() => updateItem(idx, (i) => ({ ...i, sets: i.sets.slice(0, -1) }))}>− Set</button>}
              <button className="btn ghost sm" onClick={() => updateItem(idx, (i) => ({ ...i, sets: i.sets.map((y) => ({ ...y, u: unit === 'kg' ? 'lbs' : 'kg', w: y.w })) }))} title="Switch unit">{unit === 'kg' ? 'kg → lbs' : 'lbs → kg'}</button>
              <WeightStep it={it} idx={idx} />
            </div>
            <textarea className="note" rows={1} placeholder="Note (form, machine setting, how it felt…)" value={it.note} onChange={(ev) => updateItem(idx, (i) => ({ ...i, note: ev.target.value }))} />
          </section>
        );
      })}

      <button className="btn wide add" onClick={() => setPicker(true)}><Icon n="plus" /> Add exercise</button>
      <button className="btn ghost wide danger" onClick={() => { if (confirmDiscard(editing)) { discardWorkout(); go('home'); } }}>{editing ? 'Cancel edit (deletes this workout)' : 'Discard workout'}</button>

      {rest && <RestTimer endAt={rest.endAt} total={rest.total} onChange={(endAt, total) => setRest(endAt ? { endAt, total: total ?? rest.total } : null)} />}
      {picker && <Picker onClose={() => setPicker(false)} onPick={(id) => { addExercise(id); setPicker(false); }} />}
      {info && <HowTo ex={info} onClose={() => setInfo(null)} />}
      {finish && <Finish a={a} onClose={() => setFinish(false)} onDone={() => { setFinish(false); go(editing ? 'history' : 'home'); }} />}
    </div>
  );
}

function confirmDiscard(editing: boolean) {
  try { return window.confirm(editing ? 'Delete this saved workout?' : 'Discard this workout? Logged sets will be lost.'); } catch { return true; }
}

/** Nudges all not-yet-done sets by one plate step. */
function WeightStep({ it, idx }: { it: Item; idx: number }) {
  const u = it.sets[0]?.u ?? 'lbs';
  const bump = (d: number) => updateItem(idx, (i) => ({ ...i, sets: i.sets.map((y) => (y.done ? y : { ...y, w: Math.max(0, (y.w ?? 0) + d) })) }));
  return (
    <span className="stepper">
      <button className="btn ghost sm" onClick={() => bump(-step(u))} aria-label="Lower weight">−{step(u)}</button>
      <button className="btn ghost sm" onClick={() => bump(step(u))} aria-label="Raise weight">+{step(u)}</button>
    </span>
  );
}

function ItemMenu({ idx, last, it }: { idx: number; last: boolean; it: Item }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="menu-wrap">
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Exercise options" aria-expanded={open}><Icon n="dots" /></button>
      {open && (
        <div className="menu" onMouseLeave={() => setOpen(false)}>
          {idx > 0 && <button onClick={() => { moveItem(idx, -1); setOpen(false); }}><Icon n="up" s={18} /> Move up</button>}
          {!last && <button onClick={() => { moveItem(idx, 1); setOpen(false); }}><Icon n="down" s={18} /> Move down</button>}
          <button onClick={() => { updateItem(idx, (i) => ({ ...i, target: i.target === 12 ? 10 : i.target === 10 ? 8 : i.target === 8 ? 15 : 12 })); }}>Target reps: {it.target}</button>
          <button className="danger" onClick={() => { removeItem(idx); setOpen(false); }}><Icon n="trash" s={18} /> Remove</button>
        </div>
      )}
    </div>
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
