import { useEffect, useState } from 'react';
import { fieldOf } from '../art/fields.js';
import { PREVIEW } from '../config.js';
import { linkTo, plateHash } from '../engine/link.js';
import { kindName, kindOf } from '../engine/nutrition.js';
import { MOST_EACH, samePlate } from '../engine/plate.js';
import { alsoText, batch, ingredientsFor, labelChecks, minutesFor, recipeText, stepsFor } from '../engine/recipe.js';
import { addToWeek, keep, made, plateOf, rate, ruleOut } from '../engine/session.js';
import { isSaved } from '../engine/store.js';
import { MOST } from '../engine/week.js';
import { cap, plateLine, plateName, totals } from '../engine/words.js';
import { CopyButton, Icon, Page, PlateArt, ShareButton, Stepper, Write } from './bits.jsx';

/** Keeps the screen on while someone is cooking, where the browser allows it. */
function useScreenOn() {
  useEffect(() => {
    if (PREVIEW) return undefined; // an embedded page isn't allowed to
    let lock = null, gone = false;
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock?.request('screen');
        if (gone) lock?.release();
      } catch { /* not allowed here, which is fine */ }
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  }, []);
}

export default function Make({ session, act }) {
  useScreenOn();
  const { state, usual, cooking } = session;
  const { avoid, numbers } = state.settings;
  const plate = plateOf(session);
  const name = plateName(plate, avoid);
  const checks = labelChecks(plate, avoid);
  const saved = isSaved(state, plate);
  const planned = state.week?.plates.some((p) => samePlate(p, plate));
  const also = alsoText(plate);
  const [count, setCount] = useState(cooking ?? 1);
  const never = (kind) => {
    act.go(ruleOut, kind);
    window.location.assign(cooking ? '#week' : '#home'); // which says so, and offers to undo it
  };
  const all = batch(plate, count);
  return (
    <Page title={name} className="make" {...(cooking && { back: '#week', backText: 'Back to your week' })}>
      <p className="lead">{cap(plateLine(plate, avoid))}. {[`About ${minutesFor(plate, avoid)} minutes`, ...totals(plate.total, numbers)].join(', ')}.</p>
      <div className="thumb wide" data-field={fieldOf(plate.dish)}><PlateArt plate={plate} avoid={avoid} /></div>

      <div className="recipe">
        <section>
          <Stepper label="How many plates to make" less={count > 1 && (() => setCount(count - 1))} more={count < MOST_EACH && (() => setCount(count + 1))}>
            <h2 aria-live="polite">For {count === 1 ? 'one plate' : `${count} plates`}</h2>
          </Stepper>
          <ul className="list">
            {ingredientsFor(all, avoid).map((r, i) => <li key={i}><b>{r.amount}</b><span>{r.name}</span>{numbers !== 'none' && <small>{r.grams} g</small>}</li>)}
          </ul>
          {also && <p className="small">Also: {also}.</p>}
        </section>
        <section>
          <h2>What to do</h2>
          <ol className="steps">{stepsFor(all, avoid).map((s, i) => <li key={i}><span>{s}</span></li>)}</ol>
          {count > 1 && <p className="aside">More food takes a little longer, so go by look and not the clock. Cooked parts keep 3 to 4 days in the fridge. Add sauce, avocado and anything raw when you eat.</p>}
        </section>
        {checks.length > 0 && (
          <section>
            <h2>Worth a look at the label</h2>
            <ul className="checks">{checks.map((c) => <li key={c.name}><b>{c.name}.</b> {c.text}</li>)}</ul>
          </section>
        )}
      </div>

      <Finish key={session.turn} act={act} name={name} kinds={[...new Set(Object.values(plate.pick).filter(Boolean).map(kindOf))].filter((kind) => !state.settings.no.includes(kind))} onRuleOut={never} />
      <div className="actions">
        <button type="button" className="quiet" aria-pressed={saved} onClick={() => act.go(keep)}>{saved && <Icon name="check" size={18} />}{saved ? 'Saved' : 'Save for later'}</button>
        {!planned && (state.week?.plates.length ?? 0) < MOST && <button type="button" className="quiet" onClick={() => act.go(addToWeek)}>Add to your week</button>}
        {planned && !cooking && <a className="quiet" href="#week"><Icon name="check" size={18} />In your week</a>}
        <Share name={name} url={linkTo(plateHash(usual, plate))} />
        <CopyButton text={recipeText(plate, name, avoid, count, numbers)}>Copy recipe</CopyButton>
      </div>
    </Page>
  );
}

/** "I made this", then the one question that teaches the app anything. */
function Finish({ act, name, kinds, onRuleOut }) {
  const [step, setStep] = useState('cook');
  const answer = (again) => {
    act.go(rate, again);
    setStep(again ? 'yes' : 'no');
  };
  return (
    <div className="finish" aria-live="polite">
      {step === 'cook' && <button type="button" className="first" onClick={() => { act.go(made); setStep('ask'); }}>I made this</button>}
      {step === 'ask' && (
        <>
          <p>Nice. Would you have it again?</p>
          <div className="pair"><button type="button" className="first" onClick={() => answer(true)}>Yes</button><button type="button" className="second" onClick={() => answer(false)}>Not really</button></div>
        </>
      )}
      {step === 'yes' && <p>Good. It’s in Saved, and you’ll see more like it.</p>}
      {step === 'no' && (
        <>
          <p>Noted. You’ll see less like it.</p>
          <div className="why">
            {kinds.length > 0 && <p>If it was one food, tap it and it won’t be suggested again.</p>}
            <div className="pills">{kinds.map((kind) => <button key={kind} type="button" className="pill-button" onClick={() => onRuleOut(kind)}>{kindName(kind)}</button>)}</div>
            <p>Something else? <Write about={name} start="What didn’t work: ">Say what went wrong</Write></p>
          </div>
        </>
      )}
    </div>
  );
}

function Share({ name, url }) {
  const [note, setNote] = useState('');
  if (PREVIEW) return <button type="button" className="quiet" onClick={() => setNote('Sharing works once the app has its own address.')}>{note || 'Share'}</button>;
  return <ShareButton title={name} url={url}>Share</ShareButton>;
}
