import { useState } from 'react';
import { leaveCoach, setSettings } from '../engine/store.js';
import { Choice, LeaveOut, Page, Toggle } from './bits.jsx';
import { proteins, SIZES } from './choices.js';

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
      <Toggle on={settings.hideNumbers} onChange={(on) => set({ hideNumbers: on })} note="Plates without grams, calories or comparisons.">Hide the numbers</Toggle>

      {coach && (
        <section className="panel">
          <h2>Set up by {coach.name}</h2>
          {coach.note && <p>“{coach.note}”</p>}
          <button type="button" className="quiet" onClick={() => act.set(leaveCoach)}>Remove {coach.name}</button>
        </section>
      )}

      <section className="panel">
        <h2>Do you train people?</h2>
        <p>Make a link that opens this under your name, with their protein target set and a week of meals if you like.</p>
        <a className="quiet" href="#coach">Make a client link</a>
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
