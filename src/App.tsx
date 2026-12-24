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
import { Start } from './views/Start';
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

  const tabs: [string, string, string][] = [
    ['home', 'home', 'Home'],
    ['workout', 'timer', 'Workout'],
    ['history', 'history', 'History'],
    ['progress', 'chart', 'Progress'],
    ['library', 'book', 'Exercises'],
  ];
  return (
    <div className="app">
      <nav className="tabs" aria-label="Main">
        <span className="brand">Gym Log</span>
        {tabs.map(([id, icon, label]) => (
          <button key={id} className={view === id ? 'tab on' : 'tab'} onClick={() => go(id)} aria-current={view === id ? 'page' : undefined}>
            <Icon n={icon} /><span>{label}</span>{id === 'workout' && s.active && <i className="live" role="img" aria-label="In progress" />}
          </button>
        ))}
      </nav>
      <main>
        {view === 'home' && <Home go={go} />}
        {view === 'workout' && (s.active ? <Workout go={go} /> : <Start go={go} />)}
        {view === 'history' && <History go={go} />}
        {view === 'progress' && <Progress />}
        {view === 'library' && <Library />}
        {view === 'settings' && <Settings go={go} />}
        {view === 'routines' && <Routines go={go} />}
      </main>
      {s.active && s.rest && <RestTimer endAt={s.rest.endAt} total={s.rest.total} onChange={(endAt, total) => setRest(endAt ? { endAt, total: total ?? endAt - Date.now() } : null)} />}
    </div>
  );
}
