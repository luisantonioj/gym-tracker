import { useEffect, useState } from 'react';
import { exercise } from '../store';

const SEQ = [1, 2, 3, 2];
/** Exercise illustration from the Workout Guide library (white line art on a dark tile). */
export function Art({ ex, animate = false, size }: { ex: string; animate?: boolean; size?: number }) {
  const e = exercise(ex);
  const [k, setK] = useState(0);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setK((x) => (x + 1) % SEQ.length), 650);
    return () => clearInterval(t);
  }, [animate]);
  const style = size ? { width: size, height: size } : undefined;
  if (!e.img || broken) return <div className="art art-empty" style={style}>{e.name.slice(0, 1)}</div>;
  return (
    <div className="art" style={style}>
      <img src={`/exercises/${e.img}/frame-${animate ? SEQ[k] : 1}.svg`} alt="" loading="lazy" onError={() => setBroken(true)} />
    </div>
  );
}
