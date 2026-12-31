import { useMemo } from 'react';
import { encode } from 'uqr';
import { PREVIEW } from '../config.js';
import { cleanUrl, coachHash, LIMITS, linkTo } from '../engine/link.js';
import { editDesk, tryLink } from '../engine/session.js';
import { weekText } from '../engine/talk.js';
import { emptyWeek, measure, mend, plan, shoppingList, usualDinners } from '../engine/week.js';
import { Choice, CopyButton, LeaveOut, Page } from './bits.jsx';
import { proteins, SIZES } from './choices.js';
import WeekPlates from './WeekPlates.jsx';

/** Always dark on white, whatever the theme: phone cameras need the contrast. */
function QR({ text }) {
  const { path, size } = useMemo(() => {
    const { data, size: n } = encode(text, { border: 3 });
    return { size: n, path: data.map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('') };
  }, [text]);
  return <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR code for this link" shapeRendering="crispEdges"><rect width={size} height={size} fill="#fff" /><path d={path} fill="#111" /></svg>;
}

/** The client's plates are measured to what the coach has set, on an empty kitchen. */
const contextFor = ({ protein, size, avoid, numbers }) => ({ settings: { protein, size, avoid, numbers }, have: [], taste: {}, made: 0 });

export default function Coach({ session, act }) {
  const { desk, settings: { numbers } } = session.state; // how many numbers is the coach's own choice, and doesn't travel in the link
  const { week } = desk;
  const ctx = useMemo(() => contextFor({ protein: desk.protein, size: desk.size, avoid: desk.avoid, numbers }), [desk.protein, desk.size, desk.avoid, numbers]);
  const plates = useMemo(() => measure(week?.plates ?? [], ctx).filter(Boolean), [week, ctx]);
  const { rows } = useMemo(() => shoppingList(plates, { avoid: desk.avoid }), [plates, desk.avoid]);

  const set = (change) => act.go(editDesk, (d) => ({ ...d, ...change }));
  // What's left out can rule plates out, so the week is mended to match.
  const leaveOut = (avoid) => act.go(editDesk, (d, now) => ({ ...d, avoid, week: d.week && mend(d.week, contextFor({ ...d, avoid }), now) }));
  const edit = (change) => act.go(editDesk, (d, now) => ({ ...d, week: change(d.week ?? emptyWeek(), contextFor(d), now) }));
  const start = () => edit((w, c, seed) => ({ ...w, plates: plan(usualDinners({}), c, { seed }) }));

  const name = desk.name.trim();
  const badUrl = desk.url.trim() && !cleanUrl(desk.url);
  const hash = coachHash(desk, week?.plates);
  const tryIt = () => {
    act.go(tryLink, hash);
    window.location.assign(plates.length ? '#week' : '#home');
  };
  return (
    <Page title="For trainers and coaches" back="#setup" backText="Back to setup">
      <p className="lead">One link for all your clients. It opens on plates under your name, and they swap whatever they like. Add a week of meals and they get the shopping list too. No accounts on either side.</p>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <label>Your name, as clients know you<input value={desk.name} maxLength={LIMITS.name} autoComplete="name" onChange={(e) => set({ name: e.target.value })} /></label>
        <label><span>Your booking or social page <small>(optional)</small></span><input value={desk.url} maxLength={LIMITS.url} inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="yourname.com" aria-invalid={Boolean(badUrl)} aria-describedby="url-note" onChange={(e) => set({ url: e.target.value })} /></label>
        <p id="url-note" className="field-note">{badUrl ? 'That doesn’t look like a secure (https) web address, so it’s left out of the link.' : ''}</p>
        <Choice legend="Protein on each plate" options={proteins(desk.protein)} value={desk.protein} onChange={(protein) => set({ protein })} note="“Match the meal” goes by what each person normally eats. Clients can change this for themselves." />
        <Choice legend="Calories on each plate" options={SIZES} value={desk.size} onChange={(size) => set({ size })} />
        <LeaveOut avoid={desk.avoid} onChange={leaveOut} note="For everyone who opens the link. Clients add their own in Setup." />
        <label><span>A line for them to read <small>(optional)</small></span><input value={desk.note} maxLength={LIMITS.note} placeholder="Two of these a week is a great start" onChange={(e) => set({ note: e.target.value })} /></label>
      </form>

      <section className="their-week">
        <h2>A week of meals <small>(optional)</small></h2>
        {!week && <p>Four dinners picked to share ingredients, for everyone who opens your link. Change whatever you like now, and they can do the same later.</p>}
        {!week && <button type="button" className="quiet" onClick={start}>Plan a week to share</button>}
        {week && (
          <>
            <WeekPlates week={week} ctx={ctx} edit={edit} whose="their" saved={session.state.saved} />
            <div className="actions">
              {plates.length > 0 && <CopyButton text={weekText(plates, rows, desk)}>Copy it as text</CopyButton>}
              <button type="button" className="quiet" onClick={() => set({ week: null })}>Send without a week</button>
            </div>
          </>
        )}
      </section>

      <section className="panel">
        <h2>Before you send it</h2>
        <p>Share one week of ideas with everyone, rather than a plan for each client. What you’re allowed to advise depends on your certification and your state. The American Council on Exercise, for one, <a href="https://www.acefitness.org/resources/pros/expert-articles/6248/nutrition-scope-of-practice-what-you-can-do-as-a-personal-trainer/" target="_blank" rel="noopener noreferrer">tells trainers not to</a> make individual recommendations or give clients specific meal plans.</p>
        <p>Anyone with the link can read what’s in it, so leave client names and health details out.</p>
      </section>

      <section className="panel link">
        <h2>Your link</h2>
        {plates.length > 0 && <p>{plates.length === 1 ? 'One meal' : `${plates.length} meals`} and a shopping list of {rows.length} things go with it.</p>}
        {!name && <p>Add your name and it appears here.</p>}
        {name && PREVIEW && <p>Once the app has its own address, a link and a QR code for {name} appear here. Until then you can still see what a client would see.</p>}
        {name && !PREVIEW && <><QR text={linkTo(hash)} /><CopyButton text={linkTo(hash)} className="first" done="Link copied">Copy link</CopyButton></>}
        {name && <button type="button" className="quiet" onClick={tryIt}>See what clients see</button>}
      </section>
      <p className="small">Everything above stays on this device, except what you send.</p>
    </Page>
  );
}
