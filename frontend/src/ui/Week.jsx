import { useMemo, useState } from 'react';
import { linkTo, weekHash } from '../engine/link.js';
import { check, cook, editWeek, lastChange, nextWeek, undoWeek, weekContext } from '../engine/session.js';
import { reportText } from '../engine/talk.js';
import { emptyWeek, listText, measure, shoppingList } from '../engine/week.js';
import { list } from '../engine/words.js';
import { CopyButton, Page, ShareButton } from './bits.jsx';
import { AddCard } from './HomeScreen.jsx';
import WeekPlates from './WeekPlates.jsx';

export default function Week({ session, act }) {
  const { state, notice } = session;
  const [round, setRound] = useState(0);
  const week = state.week ?? emptyWeek();
  const ctx = weekContext(session);
  const { settings, coach } = state;
  const plates = useMemo(() => measure(week.plates, { settings }).filter(Boolean), [week.plates, settings]);
  const made = plates.filter((p) => p.done).length;
  const arrived = notice === 'week' || (notice === 'coach' && week.from);
  const sender = coach?.name === week.from ? coach : null;
  const startOver = () => {
    act.go(nextWeek);
    setRound(round + 1);
    window.scrollTo(0, 0);
  };
  const start = (at) => {
    act.go(cook, at);
    window.location.assign('#make');
  };
  return (
    <Page title="Your week">
      {week.from
        ? <p className="lead">From {week.from}. Swap anything you like: it stays on target.</p>
        : <p className="lead">{notice === 'week' ? 'Someone sent you this week. Swap anything you like.' : 'Meals picked to share ingredients, so there’s less to buy and less to throw away. Swap anything.'}</p>}
      {(sender?.note || sender?.url) && <p className="quote">{sender.note && `“${sender.note}” `}{sender.url && <a href={sender.url} target="_blank" rel="noopener noreferrer">{sender.name}’s page</a>}</p>}
      {arrived && week.passed.length > 0 && <p className="aside" role="status">{week.passed.length === 1 ? 'One plate had something you leave out, so it’s been changed.' : `${week.passed.length} plates had something you leave out, so they’ve been changed.`}</p>}
      <WeekPlates key={round} week={week} ctx={ctx} edit={(change, name = '') => act.go(editWeek, change, name)} onCook={start} saved={state.saved} />
      {plates.length > 0 && <Shopping plates={plates} week={week} state={state} act={act} />}
      {week.link && <AddCard session={session} act={act} ready />}
      {week.from && made > 0 && <Report week={week} plates={plates} settings={settings} />}
      <div className="actions">
        {plates.length > 0 && <ShareButton title="A week of meals" url={linkTo(weekHash(week.plates))} copy="Copy a link to this week">Share this week</ShareButton>}
        <button type="button" className="quiet" onClick={startOver}>Start a new week</button>
        <a className="quiet" href="#kitchen">Your kitchen</a>
      </div>
      <Undo last={lastChange(session)} onUndo={() => act.go(undoWeek)} />
    </Page>
  );
}

const CHANGES = {
  link: ['This replaced the week you had.', 'Put mine back'],
  new: ['Here’s a new week.', 'Bring the old one back'],
  removed: ['Removed.', 'Undo'],
  added: ['Added to your week.', 'Undo'],
};

/** Stays in reach at the bottom of the screen until something else changes. */
function Undo({ last, onUndo }) {
  const [text, button] = CHANGES[last?.after] ?? [];
  return <div className="toast" role="status">{text && <p>{text} <button type="button" onClick={onUndo}>{button}</button></p>}</div>;
}

const BASICS = { oil: 'cooking oil', vinegar: 'vinegar', broth: 'vegetable broth or bouillon', 'chili-powder': 'chili powder', sugar: 'sugar' };

function Shopping({ plates, week, state, act }) {
  const { have, settings } = state;
  const { rows, given } = useMemo(() => shoppingList(plates, { have, got: week.got, avoid: settings.avoid }), [plates, have, week.got, settings.avoid]);
  const left = rows.filter((r) => !r.home && !r.got).length;
  const text = listText(rows);
  const groups = [
    ['Fresh', rows.filter((r) => !r.home && r.days !== null)],
    ['Keeps for weeks or months', rows.filter((r) => !r.home && r.days === null)],
    ['Already in your kitchen', rows.filter((r) => r.home)],
  ].filter(([, items]) => items.length);
  return (
    <section className="shop" aria-label="Shopping list">
      <h2 aria-live="polite">{left === 0 ? 'Nothing left to buy' : left === 1 ? '1 thing to buy' : `${left} things to buy`}</h2>
      <p>Check off what you already have, then take the rest to the store.</p>
      {groups.map(([name, items]) => (
        <fieldset key={name}>
          <legend>{name}</legend>
          {items.map((r) => (
            <label key={r.id} className="buy">
              <input type="checkbox" checked={r.got || r.home} onChange={() => act.go(check, r.id)} />
              <span className="buy-name">{r.name}{r.check && !r.got && !r.home && <small>{r.check}</small>}</span>
              <span className="buy-amount">{r.amount}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <div className="actions">
        <CopyButton text={text || 'Nothing to buy'} className="first" done="List copied">Copy the list</CopyButton>
        <ShareButton title="Shopping list" text={text}>Send it</ShareButton>
      </div>
      <p className="small">Assumed at home: {list(['salt', 'dried spices', ...given.map((id) => BASICS[id])])}. Packs are typical sizes, so check yours.</p>
    </section>
  );
}

/** What a client can send back. They see every word of it first, and they do the sending. */
function Report({ week, plates, settings }) {
  const text = reportText(week.from, plates, settings);
  return (
    <section className="panel">
      <h2>Tell {week.from} how it went</h2>
      <p>Nothing is sent unless you send it. This is all it says:</p>
      <pre>{text}</pre>
      <div className="actions"><CopyButton text={text}>Copy</CopyButton><ShareButton title="How my week went" text={text}>Send it</ShareButton></div>
    </section>
  );
}
