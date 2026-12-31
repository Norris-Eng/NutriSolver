import { useState } from 'react';
import { fieldOf } from '../art/fields.js';
import { HOME_SCREEN } from '../config.js';
import { contextOf, forget, reopen } from '../engine/session.js';
import { myNumbers } from '../engine/store.js';
import { refit } from '../engine/suggest.js';
import { plateLine, plateName } from '../engine/words.js';
import { CopyButton, Icon, Page, PlateArt } from './bits.jsx';

/**
 * Safari clears a site's storage after 7 days without a visit. Home Screen apps are exempt, but start
 * with storage of their own (webkit.org/tracking-prevention), so the time to move is early.
 */
const iphoneTab = () => typeof navigator !== 'undefined' && navigator.standalone === false;

export default function Saved({ session, act }) {
  const { state } = session;
  const { avoid } = state.settings;
  const [note, setNote] = useState('');
  const open = (saved) => {
    if (!refit(saved, contextOf({ ...session, usual: saved.usual }))) {
      setNote(`${plateName(saved)} has something you now leave out.`);
      return;
    }
    act.go((s, now) => reopen(s, saved, now) ?? s);
    window.location.assign('#home');
  };
  return (
    <Page title="Saved">
      {!state.saved.length && <p className="lead">Nothing here yet. Plates you make or save show up here, ready to make again.</p>}
      {state.saved.length > 0 && <p className="lead">Kept on this device only.</p>}
      <p className="aside" role="status">{note}</p>
      <ul className="saved">
        {state.saved.map((x) => {
          const plate = refit(x, contextOf({ ...session, usual: x.usual })) ?? { ...x, amounts: null };
          return (
            <li key={`${x.dish}${Object.values(x.pick)}`}>
              <button type="button" className="saved-open" onClick={() => open(x)}>
                <span className="thumb" data-field={fieldOf(x.dish)}>{plate.amounts && <PlateArt plate={plate} avoid={avoid} />}</span>
                <span className="saved-text"><b>{plateName(x, avoid)}</b><span>{plateLine(x, avoid)}</span><small>{x.made ? `Made ${x.made === 1 ? 'once' : `${x.made} times`}` : 'Not made yet'}</small></span>
              </button>
              <button type="button" className="square" aria-label={`Remove ${plateName(x, avoid)}`} onClick={() => act.go((s) => forget(s, x))}><Icon name="close" size={18} /></button>
            </li>
          );
        })}
      </ul>
      {iphoneTab() && (
        <section className="panel">
          <h2>Add this to your Home Screen</h2>
          <p>{HOME_SCREEN}</p>
        </section>
      )}
      {state.days.length > 0 && (
        <section className="panel">
          <h2>Helping test this?</h2>
          <p>The app doesn’t report anything about you. If someone asked you to try it, you can copy these few numbers and send them yourself.</p>
          <pre>{myNumbers(state)}</pre>
          <CopyButton text={myNumbers(state)}>Copy my numbers</CopyButton>
        </section>
      )}
    </Page>
  );
}
