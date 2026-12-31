import { useId, useRef, useState } from 'react';
import { DISH } from '../data/dishes.js';
import { kindName, kindOf } from '../engine/nutrition.js';
import { missingFrom, swapsFor } from '../engine/suggest.js';
import { amount, label, lower, part, partsOf, title, totals } from '../engine/words.js';
import { Icon } from './bits.jsx';

/** Protein first, because that's what people scan for. Breakfast bowls and shakes keep their own order. */
function slotsOf(dish) {
  const slots = Object.keys(dish.slots);
  return ['oats', 'glass'].includes(dish.art) ? slots : ['protein', ...slots.filter((s) => s !== 'protein')];
}

/**
 * What's on a plate, each part one tap from its alternatives.
 *
 * ctx      { usual, settings, have, taste, made }, as for suggest()
 * changed  parts whose amount the last swap moved
 * onSwap   (slot, option) => {}, where option is one entry of swapsFor()
 * onRuleOut  (kind) => {}, for "don't suggest tofu again". Leave it out where that makes no sense
 * listed   shelf ids on the week's list, so options that need no more shopping can say so
 */
export default function Rows({ plate, ctx, changed = [], onSwap, onRuleOut, listed }) {
  const [open, setOpen] = useState(null);
  const dish = DISH[plate.dish];
  const parts = partsOf(plate, ctx.settings.avoid);
  const rows = useRef();
  const never = onRuleOut && ((kind) => {
    rows.current.querySelector('[aria-expanded="true"]')?.focus(); // before the button that has it goes away
    setOpen(null);
    onRuleOut(kind);
  });
  return (
    <ul className="rows" ref={rows} aria-label="What’s on the plate">
      {slotsOf(dish).map((slot) => (
        <Row key={slot} slot={slot} part={parts[slot]} n={plate.amounts[slot]} dish={dish} moved={changed.includes(slot)} open={open === slot} onToggle={() => setOpen(open === slot ? null : slot)}>
          {(id) => <Tray id={id} slot={slot} dish={dish} plate={plate} ctx={ctx} onSwap={onSwap} onRuleOut={never} listed={listed} />}
        </Row>
      ))}
    </ul>
  );
}

function Row({ slot, part: p, n, dish, moved, open, onToggle, children }) {
  const id = useId();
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
      {open && children(id)}
    </li>
  );
}

function Tray({ id, slot, dish, plate, ctx, onSwap, onRuleOut, listed }) {
  const { avoid, numbers } = ctx.settings;
  const kind = plate.pick[slot] && kindOf(plate.pick[slot]);
  const covers = (shelf, id) => !missingFrom({ [slot]: id }, shelf).length;
  const near = (id) => (!listed || !id ? '' : covers(ctx.have, id) ? 'at home' : covers([...ctx.have, ...listed], id) ? 'on the list' : '');
  return (
    <div className="tray" id={id} role="group" aria-label={`Options for ${label(dish, slot).toLowerCase()}`}>
      <p>Tap one. The rest of the plate re-measures itself.{numbers === 'all' && ' Protein and calories are for the whole plate.'}</p>
      <div className="options">
        {swapsFor(plate, slot, ctx).map((o) => {
          const p = part(dish, slot, o.id, avoid);
          const n = o.plate.amounts[slot];
          const short = Math.round(o.plate.target.p - o.plate.total.p);
          const [protein, , , calories] = totals(o.plate.total, 'all');
          const notes = [p && amount(p, n), near(o.id), ...(numbers === 'all' ? [protein, calories] : [])].filter(Boolean).join(', ');
          return (
            <button key={o.id ?? 'none'} type="button" className="option" aria-pressed={(plate.pick[slot] ?? null) === o.id} onClick={() => onSwap(slot, o)}>
              <span className="option-name">{p ? title(p, n) : 'Nothing extra'}</span>
              <span className="option-note">{notes}{numbers !== 'none' && short > 5 && <em>{notes && ', '}{short} g short</em>}</span>
            </button>
          );
        })}
      </div>
      {onRuleOut && kind && !avoid.includes(kind) && <button type="button" className="never" onClick={() => onRuleOut(kind)}>Don’t suggest {lower(kindName(kind))} again</button>}
    </div>
  );
}
