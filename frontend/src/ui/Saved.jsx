import { useState } from 'react';
import { fieldOf } from '../art/fields.js';
import { contextOf, forget, reopen } from '../engine/session.js';
import { myNumbers } from '../engine/store.js';
import { refitAnyway } from '../engine/suggest.js';
import { plateLine, plateName } from '../engine/words.js';
import { CopyButton, Icon, Page, PlateArt, Write } from './bits.jsx';
import { AddPanel } from './HomeScreen.jsx';

export default function Saved({ session, act }) {
  const { state } = session;
  const { avoid } = state.settings;
  const [note, setNote] = useState('');
  const open = (saved) => {
    if (!refitAnyway(saved, contextOf({ ...session, usual: saved.usual }))) {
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
          const plate = refitAnyway(x, contextOf({ ...session, usual: x.usual })) ?? { ...x, amounts: null };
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
      <AddPanel act={act} />
      {state.days.length > 0 && (
        <section className="panel">
          <h2>Want to help make this better?</h2>
          <p>The app doesn’t report anything about you, so nobody knows how it’s going unless you say. You can send these few numbers, and whatever you’d change.</p>
          <pre>{myNumbers(state)}</pre>
          <div className="actions">
            <Write className="quiet" about="how it’s going" start={`${myNumbers(state)}\n\nWhat I’d change: `}>Email them</Write>
            <CopyButton text={myNumbers(state)}>Copy</CopyButton>
          </div>
        </section>
      )}
    </Page>
  );
}
