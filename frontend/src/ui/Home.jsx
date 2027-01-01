import { useEffect, useRef, useState } from 'react';
import { fieldOf } from '../art/fields.js';
import { NAME, PREVIEW } from '../config.js';
import { ALLERGENS, FOODS } from '../data/foods.js';
import { USUALS } from '../data/usuals.js';
import { isAllowed, kindName, kindOf } from '../engine/nutrition.js';
import { minutesFor } from '../engine/recipe.js';
import { another, canGoBack, choose, contextOf, dismiss, lastChange, plateOf, previous, ruleOut, setNumbers, stillShown, swap, takeBack } from '../engine/session.js';
import { anythingFits, missingFrom, USUAL } from '../engine/suggest.js';
import { proteinLine } from '../engine/talk.js';
import { list, lower, plateLine, plateName, totals } from '../engine/words.js';
import { Icon, PlateArt, Undo } from './bits.jsx';
import Compare from './Compare.jsx';
import { AddCard } from './HomeScreen.jsx';
import MealSheet from './MealSheet.jsx';
import Rows from './Rows.jsx';

export default function Home({ session, act, remembers }) {
  const { state, usual } = session;
  const plate = plateOf(session);
  const { avoid, numbers } = state.settings;
  const name = plateName(plate, avoid);
  return (
    <main className="home" data-field={fieldOf(plate.dish)}>
      <section className="hero">
        <header className="top">
          <a className="mark" href="#home">{NAME}</a>
          <nav aria-label="Pages"><a href="#week">Week</a><a href="#plates">Saved</a><a href="#setup">Setup</a></nav>
        </header>
        <Notice session={session} act={act} remembers={remembers} />
        <Ask session={session} act={act} />
        <div className="stage"><PlateArt key={session.turn} className="art" plate={plate} avoid={avoid} /></div>
        <div className="said" aria-live="polite" aria-atomic="true">
          <h2>{name}</h2>
          <p className="line">{plateLine(plate, avoid)}</p>
          <p className="fact">{proteinLine(plate, usual, state.settings)}</p>
          <p className="meta">{[...totals(plate.total, numbers).slice(1), `about ${minutesFor(plate, avoid)} minutes`].join(', ')}</p>
        </div>
      </section>
      <section className="sheet" aria-label="This plate in detail">
        <AddCard key={`add${session.turn}`} session={session} act={act} />
        <Rows key={session.turn} plate={plate} ctx={contextOf(session)} changed={session.changed} onSwap={(slot, option) => act.go(swap, slot, option)} onRuleOut={(kind) => act.go(ruleOut, kind)} />
        <Needs session={session} />
        <NextUp week={state.week} avoid={avoid} />
        {numbers !== 'none' && <Compare plate={plate} usual={usual} all={numbers === 'all'} onAll={(all) => act.go(setNumbers, all ? 'all' : 'main')} />}
        <p className="foot">Every plate here is made from plants, on purpose. <a href="#about">Why, and where the numbers come from</a></p>
        <div className="bar">
          {canGoBack(session) && <button type="button" className="square" aria-label="Previous plate" onClick={() => act.go(previous)}><Icon name="undo" /></button>}
          <button type="button" className="second" onClick={() => act.go(another)}>Something else</button>
          <a className="first" href="#make">Make this</a>
        </div>
      </section>
      <Undo last={stillShown(session) ? lastChange(session) : null} onUndo={() => act.go(takeBack)} />
    </main>
  );
}

function Notice({ session, act, remembers }) {
  const { notice, state } = session;
  const texts = {
    coach: state.coach && [
      `Set up by ${state.coach.name}.`, state.coach.protein && `Aiming for ${state.coach.protein} g of protein a plate.`,
      state.coach.avoid.length > 0 && `Leaving out ${list(ALLERGENS.filter(([id]) => state.coach.avoid.includes(id)).map(([, text]) => text.toLowerCase()))}.`,
    ].filter(Boolean).join(' '),
    moved: `NutriSolver is now ${NAME}. Anything you saved came along.`,
    broken: 'That link was cut short or changed, so it couldn’t be read. Ask for it again, or carry on from here.',
    shared: 'Someone sent you this plate. Swap anything you like.',
    blocked: 'The plate you were sent has something you leave out, so here’s one without it.',
  };
  if (texts[notice]) {
    return (
      <div className="notice" role="status">
        <p>{texts[notice]}{notice === 'coach' && state.coach.note && <><br />“{state.coach.note}”</>}</p>
        <button type="button" aria-label="Dismiss" onClick={() => act.go(dismiss)}><Icon name="close" size={18} /></button>
      </div>
    );
  }
  return (
    <>
      {!remembers && <p className="strip">{PREVIEW ? 'This is a preview' : 'Your browser is blocking storage'}, so nothing here will be remembered.</p>}
      {state.coach && <p className="strip">With {state.coach.name}{state.coach.url && <> · <a href={state.coach.url} target="_blank" rel="noopener noreferrer">Their page</a></>}</p>}
    </>
  );
}

/** The one question, and the only thing the app needs to know. */
function Ask({ session, act }) {
  const { usual, meal } = session;
  const sheet = useRef(), row = useRef();
  const [chips, setChips] = useState(() => [usual, ...USUALS.filter((u) => u.meals.includes(meal) && u.id !== usual).map((u) => u.id)].slice(0, 8));
  const shown = chips.includes(usual) ? chips : [usual, ...chips];

  // After choosing from the full list, the chosen meal may sit at the far end of the row.
  useEffect(() => {
    row.current.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [usual]);

  const pick = (id) => {
    if (!chips.includes(id)) setChips([id, ...chips]);
    act.go(choose, id);
  };
  return (
    <div className="ask">
      <h1>What would you normally eat?</h1>
      <div className="chips" role="group" aria-label="Meals to start from" ref={row}>
        {shown.map((id) => <button key={id} type="button" aria-pressed={id === usual} onClick={() => pick(id)}>{USUAL[id].n}</button>)}
        <button type="button" className="more" onClick={() => sheet.current?.showModal()}>All {USUALS.length} meals</button>
      </div>
      <MealSheet sheet={sheet} usual={usual} onPick={pick} />
    </div>
  );
}

/** Where this plate falls short of what someone asked for, if it does. */
function Needs({ session }) {
  const { have, settings } = session.state;
  const { avoid } = contextOf(session).settings;
  const plate = plateOf(session);
  const short = Math.round(plate.target.p - plate.total.p);
  const missing = have.length ? missingFrom(plate.pick, have).map((id) => lower(FOODS[id].list ?? FOODS[id].n)) : [];
  const unwanted = [...new Set(Object.values(plate.pick).filter((id) => id && !isAllowed(id, avoid)).map((id) => lower(kindName(kindOf(id)))))];
  return (
    <>
      {unwanted.length > 0 && !anythingFits(contextOf(session)) && <p className="aside">Nothing for this meal leaves out everything you don’t like, so this one has {list(unwanted)}.</p>}
      {short > 5 && settings.numbers !== 'none' && <p className="aside">This one is {short} g short on protein. Swapping the main protein usually fixes it.</p>}
      {missing.length > 0 && <p className="aside">Not in your kitchen yet: {list(missing)}.</p>}
    </>
  );
}

/** The way into the week: what's next in it, or what it would be. */
function NextUp({ week, avoid }) {
  const all = week?.plates ?? [];
  const next = all.find((p) => !p.done);
  const made = all.filter((p) => p.done).length;
  const text = !week ? 'Four dinners and one shopping list'
    : !all.length ? 'Nothing planned yet'
      : !next ? 'All made. Time for a new one?'
        : `Next: ${lower(plateName(next, avoid))}${made ? `. ${made} of ${all.length} made` : ''}`;
  return (
    <a className="next" href="#week">
      <span className="next-text"><b>{week ? 'Your week' : 'Plan a week'}</b><span>{text}</span></span>
      <Icon name="forward" />
    </a>
  );
}
