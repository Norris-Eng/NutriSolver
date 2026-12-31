import { useDeferredValue, useMemo } from 'react';
import { FOODS, SHELVES, STARTER } from '../data/foods.js';
import { isAllowed } from '../engine/nutrition.js';
import { weekContext } from '../engine/session.js';
import { setSettings, toggle } from '../engine/store.js';
import { mealsFrom, worthAdding } from '../engine/suggest.js';
import { list, lower } from '../engine/words.js';
import { CopyButton, Page, Toggle } from './bits.jsx';

const nameOf = (id) => FOODS[id].list ?? FOODS[id].n;

/** What the shelf can make, and what to buy next. Waits its turn, so checking a box stays instant. */
function Tally({ have, avoid }) {
  const later = useDeferredValue(have);
  const [count, next] = useMemo(() => [mealsFrom(later, avoid), worthAdding(later, avoid)], [later, avoid]);
  return (
    <p className="tally" aria-live="polite">
      {count > 0 && <><b>{count}</b> different {count === 1 ? 'meal' : 'meals'} from what you have.</>}
      {count === 0 && 'Not a whole meal yet. It takes a protein, something filling, a vegetable or fruit, and a sauce.'}
      {next.length > 0 && ` Worth adding next: ${list(next.map((x) => `${lower(nameOf(x.id))} (${x.more} more)`))}.`}
    </p>
  );
}

export default function Kitchen({ session, act }) {
  const { have, settings } = session.state;
  const { avoid } = weekContext(session).settings;
  const shelf = Object.keys(FOODS).filter((id) => FOODS[id].k && isAllowed(id, avoid));
  const starter = STARTER.filter((id) => isAllowed(id, avoid));
  const shopping = starter.filter((id) => !have.includes(id));
  return (
    <Page title="Your kitchen">
      <p className="lead">Check off what you have, and suggestions lean on it. Oil, vinegar, low-sodium broth, sugar, salt and dried spices are taken as given.</p>
      {have.length > 0 && <Tally have={have} avoid={avoid} />}
      <Toggle on={settings.kitchenOnly} onChange={(on) => act.set((s) => setSettings(s, { kitchenOnly: on }))} note="When nothing fits, you get the closest and what’s missing.">Only suggest what I can make now</Toggle>

      <section className="panel">
        <h2>Starting from an empty kitchen?</h2>
        <p>{starter.length} things, most of them cheap and long-lasting, make {mealsFrom(starter, avoid)} different meals.</p>
        <div className="actions">
          <CopyButton text={(shopping.length ? shopping : starter).map((id) => FOODS[id].buy).join('\n')} done="List copied">Copy shopping list</CopyButton>
          {shopping.length > 0 && <button type="button" className="quiet" onClick={() => act.set((s) => ({ ...s, have: [...new Set([...s.have, ...starter])] }))}>Check all {starter.length}</button>}
        </div>
      </section>

      {SHELVES.map(([id, text]) => (
        <fieldset key={id} className="choice">
          <legend>{text}</legend>
          <div className="pills">
            {shelf.filter((x) => FOODS[x].k === id).map((x) => (
              <label key={x} className="pill"><input type="checkbox" checked={have.includes(x)} onChange={() => act.set((s) => ({ ...s, have: toggle(s.have, x) }))} /><span>{nameOf(x)}</span></label>
            ))}
          </div>
        </fieldset>
      ))}
      {have.length > 0 && <div className="actions"><button type="button" className="quiet" onClick={() => act.set((s) => ({ ...s, have: [] }))}>Clear everything</button></div>}
    </Page>
  );
}
