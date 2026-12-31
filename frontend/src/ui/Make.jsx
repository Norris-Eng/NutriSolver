import { useEffect, useState } from 'react';
import { fieldOf } from '../art/fields.js';
import { PREVIEW } from '../config.js';
import { linkTo, plateHash } from '../engine/link.js';
import { batch, ingredientsFor, labelChecks, minutesFor, recipeText, stepsFor } from '../engine/recipe.js';
import { keep, made, plateOf, rate } from '../engine/session.js';
import { isSaved } from '../engine/store.js';
import { kcal } from '../engine/talk.js';
import { cap, plateLine, plateName } from '../engine/words.js';
import { CopyButton, Icon, Page, PlateArt } from './bits.jsx';

const MOST = 6;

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
  const { state, usual } = session;
  const { avoid, hideNumbers } = state.settings;
  const plate = plateOf(session);
  const name = plateName(plate, avoid);
  const checks = labelChecks(plate, avoid);
  const saved = isSaved(state, plate);
  const [count, setCount] = useState(1);
  const all = batch(plate, count);
  return (
    <Page title={name} className="make">
      <p className="lead">{cap(plateLine(plate, avoid))}. About {minutesFor(plate, avoid)} minutes{!hideNumbers && `, ${Math.round(plate.total.p)} g protein, ${kcal(plate.total.kcal)} calories`}.</p>
      <div className="thumb wide" data-field={fieldOf(plate.dish)}><PlateArt plate={plate} avoid={avoid} /></div>

      <div className="recipe">
        <section>
          <div className="count" role="group" aria-label="How many plates to make">
            <h2 aria-live="polite">For {count === 1 ? 'one plate' : `${count} plates`}</h2>
            <button type="button" className="step" aria-label="One plate fewer" disabled={count === 1} onClick={() => setCount(count - 1)}><Icon name="minus" /></button>
            <button type="button" className="step" aria-label="One more plate" disabled={count === MOST} onClick={() => setCount(count + 1)}><Icon name="plus" /></button>
          </div>
          <ul className="list">
            {ingredientsFor(all, avoid).map((r, i) => <li key={i}><b>{r.amount}</b><span>{r.name}</span>{!hideNumbers && <small>{r.grams} g</small>}</li>)}
          </ul>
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

      <Finish key={session.turn} act={act} />
      <div className="actions">
        <button type="button" className="quiet" aria-pressed={saved} onClick={() => act.go(keep)}>{saved && <Icon name="check" size={18} />}{saved ? 'Saved' : 'Save for later'}</button>
        <Share name={name} url={linkTo(plateHash(usual, plate))} />
        <CopyButton text={recipeText(plate, name, avoid, count)}>Copy recipe</CopyButton>
      </div>
    </Page>
  );
}

/** "I made this", then the one question that teaches the app anything. */
function Finish({ act }) {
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
      {step === 'no' && <p>Noted. You’ll see less like it.</p>}
    </div>
  );
}

function Share({ name, url }) {
  const [note, setNote] = useState('');
  if (PREVIEW) return <button type="button" className="quiet" onClick={() => setNote('Sharing works once the app has its own address.')}>{note || 'Share'}</button>;
  if (!navigator.share) return <CopyButton text={url} done="Link copied">Copy link</CopyButton>;
  return <button type="button" className="quiet" onClick={() => navigator.share({ title: name, url }).catch(() => {})}>Share</button>;
}
