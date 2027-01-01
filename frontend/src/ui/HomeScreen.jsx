import { useEffect, useState } from 'react';
import { canPack } from '../engine/move.js';
import { asked } from '../engine/session.js';
import { Icon } from './bits.jsx';
import { add, wayToAdd } from './install.js';

const TITLE = 'Add this to your Home Screen';
const WHY = 'It opens like an app, even offline.';

/** Someone who has looked around, come back or kept something. Anyone else is still finding out what this is. */
const interested = ({ state, turn }) => turn > 2 || state.days.length > 1 || state.made > 0 || state.saved.length > 0;

/** Comes up once, and stays gone after a tap on any part of it. Saved has the same thing for later. */
export function AddCard({ session, act, ready = interested(session) }) {
  const { state, mine } = session;
  const [way] = useState(() => (ready && !state.asked && !mine ? wayToAdd() : null));
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);
  if (gone || !way || way === 'menu') return null;

  const close = () => {
    act.go(asked);
    setGone(true);
  };
  const go = () => {
    if (way === 'button') {
      close();
      add();
    } else {
      act.go(asked);
      setOpen(!open);
    }
  };
  return (
    <section className="to-home" aria-label="Keep this app">
      <button type="button" className="to-home-open next-text" aria-expanded={way === 'steps' ? open : undefined} onClick={go}>
        <b>{TITLE}</b>
        <span>{WHY} {!open && <u>{way === 'steps' ? 'Show me how' : 'Add it'}</u>}</span>
      </button>
      <button type="button" className="to-home-close" aria-label="Don’t show this again" onClick={close}><Icon name="close" size={18} /></button>
      {open && <Steps carry={act.carry} />}
    </section>
  );
}

export function AddPanel({ act }) {
  const [way] = useState(wayToAdd);
  const [open, setOpen] = useState(false);
  const [gone, setGone] = useState(false);
  if (gone || !way) return null;
  return (
    <section className="panel">
      <h2>{TITLE}</h2>
      <p>{way === 'steps' ? 'Safari clears a site’s data after 7 days without a visit. The Home Screen version isn’t affected.' : WHY}</p>
      {way === 'steps' && <button type="button" className="quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide the steps' : 'Show me how'}</button>}
      {open && <Steps carry={act.carry} />}
      {way === 'button' && <button type="button" className="quiet" onClick={() => { setGone(true); add(); }}>Add it</button>}
      {way === 'menu' && <p>Open your browser’s menu, then tap Install or Add to Home screen.</p>}
    </section>
  );
}

/**
 * From Apple's guides for iOS 26 (three dots) and 27 (three lines). The Home Screen version starts with
 * storage of its own (webkit.org/tracking-prevention) at the address it was added from, so while these
 * are on screen, and only then, the address carries what's saved. That part is from the manifest standard,
 * and one real phone has confirmed it so far, hence "should".
 */
function Steps({ carry }) {
  useEffect(() => {
    carry(true);
    return () => carry(false);
  }, [carry]);
  return (
    <>
      <ol className="steps">
        <li><span>Tap <Icon name="share" /> <b>Share</b>. Not showing? It’s behind the button with three lines or three dots.</span></li>
        <li><span>Scroll down and tap <b>Add to Home Screen</b>.</span></li>
        <li><span>Tap <b>Add</b>. If you see <b>Open as Web App</b>, leave it on.</span></li>
      </ol>
      <p>From then on, open it from there. {canPack() ? 'What you’ve saved should come along.' : 'What you’ve saved or checked off here stays here.'}</p>
      <p className="small">No Add to Home Screen? Open this page in Safari, or tap Edit Actions at the bottom of that list.</p>
    </>
  );
}
