import { useEffect, useRef, useState } from 'react';
import { coachHash } from './engine/link.js';
import { begin, follow, setUp, stopTrying } from './engine/session.js';
import { clean, load, save } from './engine/store.js';
import About from './ui/About.jsx';
import Coach from './ui/Coach.jsx';
import Home from './ui/Home.jsx';
import Kitchen from './ui/Kitchen.jsx';
import Make from './ui/Make.jsx';
import Saved from './ui/Saved.jsx';
import Setup from './ui/Setup.jsx';
import Week from './ui/Week.jsx';
import { wayToAdd } from './ui/install.js';

const VIEWS = { home: Home, make: Make, week: Week, kitchen: Kitchen, plates: Saved, setup: Setup, coach: Coach, about: About };

/** A link that carries a week opens on it. Any other link opens on the first page. */
const viewOf = ({ name }, { notice }) => (Object.hasOwn(VIEWS, name) ? name : /^(w|c-[a-z2-7]+)-/.test(name) && notice !== 'broken' ? 'week' : 'home');

/** Reading window.localStorage can itself throw where storage is blocked. */
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * On the first page, and on a week that came in a link, the address carries that link or the coach's
 * setup, and nothing else. That way it all comes along when someone adds the app to a Home Screen,
 * where it starts with empty storage. A shared plate is taken out, or it would come back on every reload.
 * Saved does the same on an iPhone, because it explains how, and an icon opens where it was added.
 *
 * Two pages can then have the same address, so the history entry says which one it is.
 */
function tidyAddress(view, { coach, week }) {
  const want = week?.link ? `#${week.link}` : coach ? `#${coachHash(coach)}` : '';
  if (window.location.hash === want && window.history.state?.view === view) return;
  try {
    window.history.replaceState({ view }, '', window.location.pathname + window.location.search + want);
  } catch { /* some embedded pages forbid it, and nothing depends on it there */ }
}

const placeAt = (hash) => ({ name: globalThis.history?.state?.view ?? hash.slice(1) });

export default function App({ storage = browserStorage(), hash = window.location.hash }) {
  const [session, setSession] = useState(() => begin(load(storage), hash));
  const [place, setPlace] = useState(() => placeAt(hash));
  const [remembers] = useState(() => save(storage, load(storage)));
  const arrived = useRef(false);
  const { state, mine } = session;
  const view = viewOf(place, session);
  const View = VIEWS[view];

  // A coach looking at what a client sees hasn't become that client, so none of it is kept.
  useEffect(() => {
    if (!mine) save(storage, state);
  }, [storage, state, mine]);

  useEffect(() => {
    const onMove = () => {
      const next = window.location.hash;
      setSession((s) => follow(s, next));
      setPlace(placeAt(next));
    };
    // Going back between two pages with the same address only fires the second of these.
    const events = ['hashchange', 'popstate'];
    for (const name of events) window.addEventListener(name, onMove);
    return () => events.forEach((name) => window.removeEventListener(name, onMove));
  }, []);

  useEffect(() => {
    if (arrived.current) window.scrollTo(0, 0);
    arrived.current = true;
  }, [place]);

  useEffect(() => {
    if (!mine && (view === 'home' || (view === 'week' && state.week?.link) || (view === 'plates' && wayToAdd() === 'steps'))) tidyAddress(view, state);
  }, [view, state, mine]);

  // The browser's own bar takes the color of whatever is at the top of the page.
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
  const back = () => {
    act.go(stopTrying);
    window.location.assign('#coach');
  };
  return (
    <>
      {mine && <aside className="trying" aria-label="Preview">This is what your client sees. <button type="button" onClick={back}>Back to yours</button></aside>}
      <View session={session} act={act} remembers={remembers} />
    </>
  );
}
