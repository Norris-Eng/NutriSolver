import { useMemo, useRef, useState } from 'react';
import { fieldOf } from '../art/fields.js';
import { FOODS } from '../data/foods.js';
import { MEALS } from '../data/usuals.js';
import { isAllowed } from '../engine/nutrition.js';
import { MOST_EACH } from '../engine/plate.js';
import { minutesFor } from '../engine/recipe.js';
import { USUAL } from '../engine/suggest.js';
import { addMeal, addPlate, change, cookOnce, count, measure, MOST, needsOf, remove, swapIn } from '../engine/week.js';
import { frac, list, lower, plateLine, plateName, totals } from '../engine/words.js';
import { Icon, PlateArt, Stepper } from './bits.jsx';
import MealSheet from './MealSheet.jsx';
import Rows from './Rows.jsx';

const plates = (n) => (n === 1 ? '1 plate' : `${n} plates`);
/** "2 plates, 45 g protein, 20 min", breaking only between the three. */
const facts = (items) => items.filter(Boolean).map((x) => x.replaceAll(' ', '\u00a0')).join(', ');

/**
 * The plates in a week, and everything that can be done to them. Used for someone's own week and
 * for the one a coach puts together.
 *
 * edit    (change, name) => {}, where change is (week, ctx, seed) => week and a name makes it undoable
 * whose   'your' or 'their', for "for your chicken and rice"
 * onCook  (index) => {}. Without it, tapping a plate opens its details
 * onRuleOut  (kind of food) => {}, for one's own week
 * saved   plates kept earlier, offered next to the list of meals
 */
export default function WeekPlates({ week, ctx, edit, whose = 'your', onCook, onRuleOut, saved }) {
  const { settings } = ctx;
  const [open, setOpen] = useState(null);
  const [instead, setInstead] = useState(null);
  const sheet = useRef();
  const measured = useMemo(() => measure(week.plates, { settings }), [week.plates, settings]);
  const listed = useMemo(() => Object.keys(needsOf(measured.filter(Boolean)).need), [measured]);
  const shared = useMemo(() => cookOnce(measured.filter(Boolean), settings.avoid), [measured, settings.avoid]);
  const each = week.plates.map((p) => p.n);
  const [least, most] = [Math.min(...each), Math.max(...each)];

  const ask = (at) => {
    setInstead(at);
    sheet.current.showModal();
  };
  const pick = (usual) => {
    if (instead === null) edit((w, c, seed) => addMeal(w, usual, c, seed));
    else edit((w, c, seed) => change(w, instead, c, seed, usual));
  };

  // Someone may have saved a plate before deciding to leave part of it out.
  const kept = saved.filter((x) => Object.values(x.pick).every((id) => !id || isAllowed(id, settings.avoid))).slice(0, 12);
  const groups = MEALS.map(([id, name]) => ({ id, name, at: measured.flatMap((p, i) => (p && USUAL[p.usual].meals[0] === id ? [i] : [])) })).filter((g) => g.at.length);
  return (
    <div className="plan">
      {groups.map((g) => (
        <section key={g.id} aria-label={g.name}>
          {groups.length > 1 && <h2>{g.name}</h2>}
          <ul className="saved">
            {g.at.map((i) => (
              <Card
                key={i} plate={measured[i]} settings={settings} whose={whose} mixed={least !== most} open={open === i} onToggle={() => setOpen(open === i ? null : i)}
                onOpen={onCook ? () => onCook(i) : () => setOpen(open === i ? null : i)}
              >
                <Rows key={measured[i].dish} plate={measured[i]} ctx={{ ...ctx, usual: measured[i].usual }} listed={listed} onSwap={(_, o) => edit((w) => swapIn(w, i, o.plate))} onRuleOut={onRuleOut} />
                <Stepper label="How many plates of this one" less={measured[i].n > 1 && (() => edit((w) => count(w, -1, i)))} more={measured[i].n < MOST_EACH && (() => edit((w) => count(w, 1, i)))}><p aria-live="polite">Make {plates(measured[i].n)}</p></Stepper>
                <div className="actions">
                  <button type="button" className="quiet" onClick={() => edit((w, c, seed) => change(w, i, c, seed))}>Something else</button>
                  <button type="button" className="quiet" onClick={() => ask(i)}>A different meal</button>
                  <button type="button" className="quiet" onClick={() => { setOpen(null); edit((w) => remove(w, i), 'removed'); }}>Remove</button>
                </div>
              </Card>
            ))}
          </ul>
        </section>
      ))}
      {week.plates.length < MOST && <button type="button" className="quiet add" onClick={() => ask(null)}><Icon name="plus" size={18} />Add a meal</button>}
      {each.length > 0 && (
        <div className="each">
          <Stepper label="How many plates of each meal" less={most > 1 && (() => edit((w) => count(w, -1)))} more={least < MOST_EACH && (() => edit((w) => count(w, 1)))}><h2 aria-live="polite">{least === most ? plates(least) : `${least} to ${most} plates`} of each</h2></Stepper>
          {least === 2 && most === 2 && <p>One now and one for tomorrow, or one each for two people.</p>}
          {shared.map((x) => <p key={x.id}><b>Cook the {lower(FOODS[x.id].s)} once.</b> {frac(x.cups)} cups cooked, from {frac(x.cups * FOODS[x.id].dryCups)} dry, covers {list(x.plates.map((name) => `the ${lower(name)}`))}. It keeps 3 to 4 days in the fridge.</p>)}
        </div>
      )}
      <MealSheet sheet={sheet} usual={week.plates[instead]?.usual} onPick={pick} avoid={settings.avoid} saved={instead === null ? kept : []} onSaved={(x) => edit((w) => addPlate(w, x.usual, x))} />
    </div>
  );
}

function Card({ plate, settings, whose, mixed, open, onToggle, onOpen, children }) {
  const { avoid, numbers } = settings;
  const name = plateName(plate, avoid);
  return (
    <li className="planned" data-open={open || undefined}>
      <div className="planned-top">
        <button type="button" className="saved-open" onClick={onOpen}>
          <span className="thumb" data-field={fieldOf(plate.dish)}><PlateArt plate={plate} avoid={avoid} /></span>
          <span className="saved-text">
            <b>{name}</b>
            <span>{open ? plateLine(plate, avoid) : `for ${whose} ${USUAL[plate.usual].s}`}</span>
            <small>{plate.done && <span className="made"><Icon name="check" size={16} />Made</span>}{facts([mixed && plates(plate.n), ...totals(plate.total, numbers).slice(0, numbers === 'all' ? 4 : 1), `${minutesFor(plate, avoid)} min`])}</small>
          </span>
        </button>
        <button type="button" className="do" aria-expanded={open} aria-label={`${open ? 'Done changing' : 'Change'} ${name}`} onClick={onToggle}>{open ? 'Done' : 'Change'}</button>
      </div>
      {open && <div className="planned-more">{children}</div>}
    </li>
  );
}
