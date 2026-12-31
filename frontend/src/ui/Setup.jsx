import { useState } from 'react';
import { FOODS, SHELVES } from '../data/foods.js';
import { isAllowed, kindName, kindOf } from '../engine/nutrition.js';
import { leaveCoach, setSettings, toggle } from '../engine/store.js';
import { Choice, LeaveOut, Page } from './bits.jsx';
import { proteins, SIZES } from './choices.js';

const NUMBERS = [['none', 'None'], ['main', 'Protein and calories'], ['all', 'Everything']];
const TASTELESS = ['baking-powder', 'cornstarch'];
const KIND_LISTS = SHELVES.map(([id, text]) => [text, [...new Set(Object.keys(FOODS).filter((x) => FOODS[x].k === id && !TASTELESS.includes(x)).map(kindOf))]]);
const listed = KIND_LISTS.flatMap(([, kinds]) => kinds);

/** Foods to stop suggesting. Folded away, because most people do this from a plate, one food at a time. */
function Dislikes({ no, avoid, onChange }) {
  // Allergens already take care of some of these. A sauce ruled out from a plate has no shelf of its own.
  const groups = [...KIND_LISTS.map(([text, kinds]) => [text, kinds.filter((x) => no.includes(x) || !FOODS[x] || isAllowed(x, avoid))]), ['From your plates', no.filter((x) => !listed.includes(x))]];
  return (
    <details className="choice fold">
      <summary>Foods you don’t like{no.length > 0 && <small> {no.length} left out</small>}</summary>
      <p>Tap anything you’d rather not see. You can also do this from a plate, under Swap.</p>
      {groups.filter(([, kinds]) => kinds.length).map(([text, kinds]) => (
        <fieldset key={text}>
          <legend>{text}</legend>
          <div className="pills">
            {kinds.map((x) => <label key={x} className="pill"><input type="checkbox" checked={no.includes(x)} onChange={() => onChange(toggle(no, x))} /><span>{kindName(x)}</span></label>)}
          </div>
        </fieldset>
      ))}
    </details>
  );
}

export default function Setup({ session, act }) {
  const { settings, coach } = session.state;
  const [sure, setSure] = useState(false);
  const set = (change) => act.set((s) => setSettings(s, change));
  return (
    <Page title="Setup">
      <p className="lead">None of this is needed. The app matches whatever you’d normally eat unless you tell it otherwise.</p>
      <Choice legend="Protein on each plate" options={proteins(settings.protein)} value={settings.protein} onChange={(protein) => set({ protein })} note="Snacks stay snack-sized." />
      <Choice legend="Calories on each plate" options={SIZES} value={settings.size} onChange={(size) => set({ size })} />
      <LeaveOut avoid={settings.avoid} onChange={(avoid) => set({ avoid })} note="These go by typical ingredients, and brands change. If an allergy is serious, the label decides, not this app." />
      <Dislikes no={settings.no} avoid={settings.avoid} onChange={(no) => set({ no })} />
      <Choice legend="Numbers to show" options={NUMBERS} value={settings.numbers} onChange={(numbers) => set({ numbers })} note="“None” leaves out grams, calories and comparisons. “Everything” adds carbs, fat, sodium, iron and calcium, and what each swap would do to the plate." />

      {coach && (
        <section className="panel">
          <h2>Set up by {coach.name}</h2>
          {coach.note && <p>“{coach.note}”</p>}
          <button type="button" className="quiet" onClick={() => act.set(leaveCoach)}>Remove {coach.name}</button>
        </section>
      )}

      <section className="panel">
        <h2>Do you train people?</h2>
        <p>Make one link that opens this under your name for all of them, with a week of meals if you like.</p>
        <a className="quiet" href="#coach">Make your link</a>
      </section>

      <div className="actions">
        <a className="quiet" href="#kitchen">Your kitchen</a>
        <a className="quiet" href="#about">How this works</a>
        {sure
          ? <button type="button" className="quiet danger" onClick={() => { act.reset(); setSure(false); window.location.assign('#home'); }}>Yes, erase my plates and settings</button>
          : <button type="button" className="quiet" onClick={() => setSure(true)}>Start over</button>}
      </div>
    </Page>
  );
}
