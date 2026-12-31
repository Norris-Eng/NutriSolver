import { useMemo, useState } from 'react';
import { encode } from 'uqr';
import { PREVIEW } from '../config.js';
import { cleanUrl, coachHash, LIMITS, linkTo } from '../engine/link.js';
import { tryCoach } from '../engine/session.js';
import { Choice, CopyButton, Page } from './bits.jsx';
import { proteins, SIZES } from './choices.js';

/** Always dark on white, whatever the theme: phone cameras need the contrast. */
function QR({ text }) {
  const { path, size } = useMemo(() => {
    const { data, size: n } = encode(text, { border: 3 });
    return { size: n, path: data.map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('') };
  }, [text]);
  return <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR code for this link" shapeRendering="crispEdges"><rect width={size} height={size} fill="#fff" /><path d={path} fill="#111" /></svg>;
}

export default function Coach({ act }) {
  const [coach, setCoach] = useState({ name: '', protein: 35, size: 'match', note: '', url: '' });
  const set = (change) => setCoach((c) => ({ ...c, ...change }));
  const named = coach.name.trim().length > 0;
  const badUrl = coach.url.trim() && !cleanUrl(coach.url);
  const tryIt = () => {
    act.go(tryCoach, coach);
    window.location.assign('#home');
  };
  const link = linkTo(coachHash(coach));
  return (
    <Page title="For trainers and coaches" back="#setup" backText="Back to setup">
      <p className="lead">Clients open your link and get plates that hit your protein target, under your name. No accounts on either side.</p>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <label>Your name, as clients know you<input value={coach.name} maxLength={LIMITS.name} autoComplete="name" onChange={(e) => set({ name: e.target.value })} /></label>
        <Choice legend="Protein on each plate" options={proteins()} value={coach.protein} onChange={(protein) => set({ protein })} />
        <Choice legend="Calories on each plate" options={SIZES} value={coach.size} onChange={(size) => set({ size })} />
        <label><span>A line for them to read <small>(optional)</small></span><input value={coach.note} maxLength={LIMITS.note} placeholder="Two of these a week is a great start" onChange={(e) => set({ note: e.target.value })} /></label>
        <label><span>Your booking or social page <small>(optional)</small></span><input value={coach.url} maxLength={LIMITS.url} inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="yourname.com" aria-invalid={Boolean(badUrl)} aria-describedby="url-note" onChange={(e) => set({ url: e.target.value })} /></label>
        <p id="url-note" className="field-note">{badUrl ? 'That doesn’t look like a secure (https) web address, so it’s left out of the link.' : ''}</p>
      </form>

      <section className="panel link" aria-live="polite">
        <h2>Your link</h2>
        {!named && <p>Add your name and it appears here.</p>}
        {named && PREVIEW && <p>Once the app has its own address, a link and a QR code for {coach.name.trim()} appear here. Until then you can still see what a client would see.</p>}
        {named && !PREVIEW && <><QR text={link} /><p className="url">{link}</p><CopyButton text={link} className="first" done="Link copied">Copy link</CopyButton></>}
        {named && <button type="button" className="quiet" onClick={tryIt}>See what clients see</button>}
      </section>
      <p className="small">These are meal ideas, not prescriptions, and what you’re allowed to advise depends on your certification and where you work. Anyone with the link can read what’s in it, so leave client names and health details out.</p>
    </Page>
  );
}
