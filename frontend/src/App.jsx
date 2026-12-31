import { useEffect, useRef, useState } from 'react';
import { coachHash } from './engine/link.js';
import { begin, follow, setUp } from './engine/session.js';
import { clean, load, save } from './engine/store.js';
import About from './ui/About.jsx';
import Coach from './ui/Coach.jsx';
import Home from './ui/Home.jsx';
import Kitchen from './ui/Kitchen.jsx';
import Make from './ui/Make.jsx';
import Saved from './ui/Saved.jsx';
import Setup from './ui/Setup.jsx';

const VIEWS = { make: Make, kitchen: Kitchen, plates: Saved, setup: Setup, coach: Coach, about: About };

/** Reading window.localStorage can itself throw where storage is blocked. */
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * On the first page the address carries the coach's setup and nothing else. That way the setup comes
 * along when someone adds the app to a Home Screen, where it starts with empty storage. A shared
 * plate is taken out, or it would come back on every reload.
 */
function tidyAddress(coach) {
  const want = coach ? `#${coachHash(coach)}` : '';
  if (window.location.hash === want) return;
  try {
    window.history.replaceState(null, '', window.location.pathname + window.location.search + want);
  } catch { /* some embedded pages forbid it, and nothing depends on it there */ }
}

export default function App({ storage = browserStorage(), hash = window.location.hash }) {
  const [session, setSession] = useState(() => begin(load(storage), hash));
  const [place, setPlace] = useState({ name: hash.slice(1) });
  const [remembers, setRemembers] = useState(true);
  const arrived = useRef(false);
  const { state } = session;

  useEffect(() => {
    setRemembers(save(storage, state));
  }, [storage, state]);

  useEffect(() => {
    const onHash = () => {
      const next = window.location.hash;
      setSession((s) => follow(s, next));
      setPlace({ name: next.slice(1) });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (arrived.current) window.scrollTo(0, 0);
    arrived.current = true;
  }, [place]);

  useEffect(() => {
    if (!VIEWS[place.name]) tidyAddress(state.coach);
  }, [place, state.coach]);

  // The browser's own bar takes the colour of whatever is at the top of the page.
  useEffect(() => {
    const home = document.querySelector('.home');
    const color = getComputedStyle(home ?? document.body).getPropertyValue(home ? '--field' : '--paper').trim();
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = color;
  });

  const act = {
    /** Runs a session function: act.go(another), act.go(choose, 'pizza'). It is handed the time. */
    go: (fn, ...args) => setSession((s) => fn(s, ...args, Date.now())),
    /** Changes what is remembered, and re-measures the plate to match. */
    set: (change) => setSession((s) => setUp(s, change, Date.now())),
    reset: () => setSession(begin(clean(null))),
  };
  const View = VIEWS[place.name] ?? Home;
  return <View session={session} act={act} remembers={remembers} />;
}
