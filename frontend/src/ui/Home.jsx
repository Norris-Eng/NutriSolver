import { useEffect, useId, useRef, useState } from 'react';
import { fieldOf } from '../art/fields.js';
import { NAME, PREVIEW } from '../config.js';
import { DISH } from '../data/dishes.js';
import { FOODS } from '../data/foods.js';
import { MEALS, USUALS } from '../data/usuals.js';
import { minutesFor } from '../engine/recipe.js';
import { another, canGoBack, choose, contextOf, dismiss, plateOf, previous, swap } from '../engine/session.js';
import { missingFrom, swapsFor, totalsFor, USUAL } from '../engine/suggest.js';
import { compareLine, kcal, proteinLine } from '../engine/talk.js';
import { amount, label, list, lower, part, partsOf, plateLine, plateName, title } from '../engine/words.js';
import { Icon, PlateArt } from './bits.jsx';

export default function Home({ session, act, remembers }) {
  const { state, usual } = session;
  const plate = plateOf(session);
  const { avoid } = state.settings;
  const name = plateName(plate, avoid);
  return (
    <main className="home" data-field={fieldOf(plate.dish)}>
      <section className="hero">
        <header className="top">
          <a className="mark" href="#home">{NAME}</a>
          <nav aria-label="Pages"><a href="#kitchen">Kitchen</a><a href="#plates">Saved</a><a href="#setup">Setup</a></nav>
        </header>
        <Notice session={session} act={act} remembers={remembers} />
        <Ask session={session} act={act} />
        <div className="stage"><PlateArt key={session.turn} className="art" plate={plate} avoid={avoid} /></div>
        <div className="said" aria-live="polite" aria-atomic="true">
          <h2>{name}</h2>
          <p className="line">{plateLine(plate, avoid)}</p>
          <p className="fact">{proteinLine(plate, usual, state.settings)}</p>
          <p className="meta">{!state.settings.hideNumbers && `${kcal(plate.total.kcal)} calories, `}about {minutesFor(plate, avoid)} minutes</p>
        </div>
      </section>
      <section className="sheet" aria-label="This plate in detail">
        <Rows key={session.turn} session={session} act={act} />
        <Needs session={session} />
        {!state.settings.hideNumbers && <Compare plate={plate} usual={usual} />}
        <p className="foot">Every plate here is made from plants, on purpose. <a href="#about">Why, and where the numbers come from</a></p>
        <div className="bar">
          {canGoBack(session) && <button type="button" className="square" aria-label="Previous plate" onClick={() => act.go(previous)}><Icon name="undo" /></button>}
          <button type="button" className="second" onClick={() => act.go(another)}>Something else</button>
          <a className="first" href="#make">Make this</a>
        </div>
      </section>
    </main>
  );
}

function Notice({ session, act, remembers }) {
  const { notice, state } = session;
  const texts = {
    coach: state.coach && `Set up by ${state.coach.name}.${state.coach.protein ? ` Aiming for ${state.coach.protein} g of protein a plate.` : ''}`,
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
    sheet.current?.close();
    act.go(choose, id);
  };
  return (
    <div className="ask">
      <h1>What would you normally eat?</h1>
      <div className="chips" role="group" aria-label="Meals to start from" ref={row}>
        {shown.map((id) => <button key={id} type="button" aria-pressed={id === usual} onClick={() => pick(id)}>{USUAL[id].n}</button>)}
        <button type="button" className="more" onClick={() => sheet.current?.showModal()}>All {USUALS.length} meals</button>
      </div>
      <dialog ref={sheet} aria-label="All meals" onClick={(e) => e.target === sheet.current && sheet.current.close()}>
        <div className="all">
          <button type="button" className="square" aria-label="Close" onClick={() => sheet.current.close()}><Icon name="close" /></button>
          {MEALS.map(([id, text]) => (
            <section key={id}>
              <h2>{text}</h2>
              <div className="pills">
                {USUALS.filter((u) => u.meals[0] === id).map((u) => <button key={u.id} type="button" className="pill-button" aria-pressed={u.id === usual} onClick={() => pick(u.id)}>{u.n}</button>)}
              </div>
            </section>
          ))}
          <p>These are only somewhere to start. The plate you get back is always made from plants.</p>
        </div>
      </dialog>
    </div>
  );
}

/** Protein first, because that's what people scan for. Breakfast bowls and shakes keep their own order. */
function slotsOf(dish) {
  const slots = Object.keys(dish.slots);
  return ['oats', 'glass'].includes(dish.art) ? slots : ['protein', ...slots.filter((s) => s !== 'protein')];
}

function Rows({ session, act }) {
  const [open, setOpen] = useState(null);
  const plate = plateOf(session);
  const dish = DISH[plate.dish];
  const parts = partsOf(plate, session.state.settings.avoid);
  return (
    <ul className="rows" aria-label="What’s on the plate">
      {slotsOf(dish).map((slot) => (
        <Row key={slot} slot={slot} part={parts[slot]} dish={dish} session={session} act={act} open={open === slot} onToggle={() => setOpen(open === slot ? null : slot)} />
      ))}
    </ul>
  );
}

function Row({ slot, part: p, dish, session, act, open, onToggle }) {
  const id = useId();
  const plate = plateOf(session);
  const n = plate.amounts[slot];
  const moved = session.changed.includes(slot);
  const fixed = slot !== 'boost' && dish.slots[slot].length < 2;
  const text = p
    ? <><span className="amount" data-moved={moved || undefined} key={`${p.id}${n}`}>{amount(p, n)}</span><span className="what">{title(p, n)}</span></>
    : <><span className="amount"><Icon name="plus" size={18} /></span><span className="what faint">{label(dish, slot)}</span></>;
  if (fixed) return <li className="row"><div className="line-item">{text}</div></li>;
  return (
    <li className="row" data-open={open || undefined}>
      <button type="button" className="line-item" aria-expanded={open} aria-controls={open ? id : undefined} onClick={onToggle}>
        {text}<span className="do">{!p ? 'Add' : open ? 'Done' : 'Swap'}</span>
      </button>
      {open && <Tray id={id} slot={slot} dish={dish} session={session} act={act} />}
    </li>
  );
}

function Tray({ id, slot, dish, session, act }) {
  const { settings } = session.state;
  const plate = plateOf(session);
  const options = swapsFor(plate, slot, contextOf(session));
  return (
    <div className="tray" id={id} role="group" aria-label={`Options for ${label(dish, slot).toLowerCase()}`}>
      <p>Tap one. The rest of the plate re-measures itself.</p>
      <div className="options">
        {options.map((o) => {
          const p = part(dish, slot, o.id, settings.avoid);
          const n = o.plate.amounts[slot];
          const short = Math.round(o.plate.target.p - o.plate.total.p);
          return (
            <button key={o.id ?? 'none'} type="button" className="option" aria-pressed={(plate.pick[slot] ?? null) === o.id} onClick={() => act.go(swap, slot, o)}>
              <span className="option-name">{p ? title(p, n) : 'Nothing extra'}</span>
              <span className="option-note">{p && amount(p, n)}{!settings.hideNumbers && short > 5 && <em>{p ? ', ' : ''}{short} g short</em>}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Only for people who filled in their kitchen: what this plate still needs. */
function Needs({ session }) {
  const { have, settings } = session.state;
  const plate = plateOf(session);
  const short = Math.round(plate.target.p - plate.total.p);
  const missing = have.length ? missingFrom(plate.pick, have).map((id) => lower(FOODS[id].list ?? FOODS[id].n)) : [];
  return (
    <>
      {short > 5 && !settings.hideNumbers && <p className="aside">This one is {short} g short on protein. Swapping the main protein usually fixes it.</p>}
      {missing.length > 0 && <p className="aside">Not in your kitchen yet: {list(missing)}.</p>}
    </>
  );
}

/** Two bars per measure, each measure on its own scale, every value written out. */
function Compare({ plate, usual }) {
  const was = totalsFor(usual), now = plate.total;
  const { s, of } = USUAL[usual];
  const rows = [
    ['Protein', now.p, was.p, (n) => `${Math.round(n)} g`],
    ['Calories', now.kcal, was.kcal, (n) => String(kcal(n))],
    ['Fiber', now.fib, was.fib, (n) => `${Math.round(n)} g`],
    was.co2 !== null && ['Emissions', now.co2, was.co2, (n) => `${n.toFixed(1)} kg`],
  ].filter(Boolean);
  return (
    <section className="compare">
      <h2>Next to your {s}</h2>
      <p>{compareLine(plate, usual)}</p>
      <div className="key" aria-hidden="true"><span><i className="now" />This plate</span><span><i className="was" />Your {s}</span></div>
      <div role="table" aria-label={`This plate next to your ${s}`} className="bars">
        <div role="row" className="sr"><span role="columnheader">Measure</span><span role="columnheader">This plate</span><span role="columnheader">Your {s}</span></div>
        {rows.map(([name, a, b, say]) => (
          <div role="row" key={name}>
            <span role="rowheader">{name}</span>
            <span role="cell"><i className="now" style={{ '--share': a / Math.max(a, b) }} />{say(a)}</span>
            <span role="cell"><i className="was" style={{ '--share': b / Math.max(a, b) }} />{say(b)}</span>
          </div>
        ))}
      </div>
      <p className="small">Counted as {of}. Emissions are rough world averages, in kg of CO₂ equivalent.</p>
    </section>
  );
}
