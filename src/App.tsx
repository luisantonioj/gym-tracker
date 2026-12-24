import { useEffect, useState } from 'react';
import { setRest } from './actions';
import { Icon } from './components/Icon';
import { RestTimer } from './components/RestTimer';
import { useApp } from './store';
import { History } from './views/History';
import { Home } from './views/Home';
import { Library } from './views/Library';
import { Progress } from './views/Progress';
import { Routines } from './views/Routines';
import { Settings } from './views/Settings';
import { Workout } from './views/Workout';

const VIEWS = ['home', 'workout', 'history', 'progress', 'library', 'settings', 'routines'];
const read = () => { const h = location.hash.slice(1); return VIEWS.includes(h) ? h : 'home'; };

export function App() {
  const s = useApp();
  const [view, setView] = useState(read);
  useEffect(() => {
    const f = () => setView(read());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  const go = (v: string) => { if (location.hash !== '#' + v) location.hash = v; setView(v); scrollTo(0, 0); };
  const v = view === 'workout' && !s.active ? 'home' : view;

  const tabs: [string, string, string][] = [
    ['home', 'home', 'Home'],
    ...(s.active ? [['workout', 'timer', 'Workout'] as [string, string, string]] : []),
    ['history', 'history', 'History'],
    ['progress', 'chart', 'Progress'],
    ['library', 'book', 'Exercises'],
  ];
  return (
    <div className="app">
      <nav className="tabs" aria-label="Main">
        <span className="brand">Gym Log</span>
        {tabs.map(([id, icon, label]) => (
          <button key={id} className={v === id ? 'tab on' : 'tab'} onClick={() => go(id)} aria-current={v === id ? 'page' : undefined}>
            <Icon n={icon} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <main>
        {v === 'home' && <Home go={go} />}
        {v === 'workout' && <Workout go={go} />}
        {v === 'history' && <History go={go} />}
        {v === 'progress' && <Progress />}
        {v === 'library' && <Library />}
        {v === 'settings' && <Settings go={go} />}
        {v === 'routines' && <Routines go={go} />}
      </main>
      {s.active && s.rest && <RestTimer endAt={s.rest.endAt} total={s.rest.total} onChange={(endAt, total) => setRest(endAt ? { endAt, total: total ?? endAt - Date.now() } : null)} />}
    </div>
  );
}
