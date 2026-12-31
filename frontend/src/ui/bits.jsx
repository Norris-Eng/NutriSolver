import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { plateArt, VIEW } from '../art/plate.js';
import { CONTACT, NAME, PREVIEW } from '../config.js';
import { ALLERGENS } from '../data/foods.js';
import { kindName } from '../engine/nutrition.js';
import { toggle } from '../engine/store.js';
import { lower } from '../engine/words.js';

const ICONS = {
  swap: 'M4 8h13m0 0-4-4m4 4-4 4M20 16H7m0 0 4-4m-4 4 4 4',
  back: 'M15 5l-7 7 7 7',
  forward: 'M9 5l7 7-7 7',
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
  again: 'M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7',
  check: 'M5 12.5 10 17.5 19.5 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  share: 'M12 15V3m0 0L8 7m4-4 4 4M8 11H5v10h14V11h-3',
};
export function Icon({ name, size = 20 }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** The drawing of a plate. Pass a label when nothing nearby names the plate. */
export function PlateArt({ plate, avoid, label, className }) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const html = useMemo(() => plateArt(plate, `p${id}`, avoid), [plate, id, avoid]);
  const name = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return <svg className={className} viewBox={VIEW} {...name} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Copies text, and shows it to be copied by hand where the browser won't allow it. */
export function CopyButton({ text, children, className = 'quiet', done = 'Copied' }) {
  const [state, setState] = useState('idle');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('done');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState('idle'), 2200);
    } catch {
      setState('manual');
    }
  };
  return (
    <>
      <button type="button" className={className} onClick={copy}><span aria-live="polite">{state === 'done' ? done : children}</span></button>
      {state === 'manual' && (
        <label className="manual">Your browser won’t let the app copy. Select this and copy it yourself:
          <textarea readOnly rows={Math.min(10, text.split('\n').length + 1)} value={text} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  );
}

/** The phone's own share sheet. Without one, a link can still be copied, and text has its own Copy. */
export function ShareButton({ title, text, url, copy = 'Copy link', children }) {
  if (PREVIEW || typeof navigator === 'undefined' || !navigator.share) return url && !PREVIEW ? <CopyButton text={url} done="Link copied">{copy}</CopyButton> : null;
  return <button type="button" className="quiet" onClick={() => navigator.share({ title, text, url }).catch(() => {})}>{children}</button>;
}

/** Opens the reader's own email app with a note started. Nothing goes anywhere until they send it. */
export function Write({ about, start = '', className, children }) {
  const lines = start.replace(/\n/g, '\r\n');
  return <a className={className} href={`mailto:${CONTACT}?subject=${encodeURIComponent(`${NAME}: ${about}`)}${lines && `&body=${encodeURIComponent(lines)}`}`}>{children}</a>;
}

const CHANGES = {
  link: ['This replaced the week you had.', 'Put mine back'],
  new: ['Here’s a new week.', 'Bring the old one back'],
  removed: ['Removed.', 'Undo'],
  added: ['Added to your week.', 'Undo'],
};

/** What just changed and a way to take it back. Stays in reach at the bottom of the screen until something else changes. */
export function Undo({ last, onUndo }) {
  const [text, button] = last?.kind ? [`No more ${lower(kindName(last.kind))}.`, 'Undo'] : CHANGES[last?.after] ?? [];
  return <div className="toast" role="status">{text && <p>{text} <button type="button" onClick={onUndo}>{button}</button></p>}</div>;
}

/** Something with a button for fewer and a button for more. Leave one out and it's switched off. */
export function Stepper({ label, less, more, children }) {
  return (
    <div className="count" role="group" aria-label={label}>
      {children}
      <button type="button" className="step" aria-label="One plate fewer" disabled={!less} onClick={less || undefined}><Icon name="minus" /></button>
      <button type="button" className="step" aria-label="One more plate" disabled={!more} onClick={more || undefined}><Icon name="plus" /></button>
    </div>
  );
}

/** What to leave off every plate. */
export function LeaveOut({ avoid, onChange, note }) {
  return (
    <fieldset className="choice">
      <legend>Leave out</legend>
      <div className="pills">
        {ALLERGENS.map(([id, text]) => (
          <label key={id} className="pill"><input type="checkbox" checked={avoid.includes(id)} onChange={() => onChange(toggle(avoid, id))} /><span>{text}</span></label>
        ))}
      </div>
      <p>{note}</p>
    </fieldset>
  );
}

export function Toggle({ on, onChange, children, note }) {
  const id = useId();
  return (
    <div className="toggle">
      <button type="button" role="switch" aria-checked={on} aria-describedby={note ? id : undefined} onClick={() => onChange(!on)}>
        <span className="toggle-text">{children}</span><span className="track" aria-hidden="true"><i /></span>
      </button>
      {note && <p id={id}>{note}</p>}
    </div>
  );
}

/** One choice out of a few, as a row of buttons. */
export function Choice({ legend, options, value, onChange, note }) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div className="pills">
        {options.map(([id, text]) => (
          <label key={String(id)} className="pill"><input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} /><span>{text}</span></label>
        ))}
      </div>
      {note && <p>{note}</p>}
    </fieldset>
  );
}

/** Heading for every page but the first. Takes focus on arrival, so screen readers start here. */
export function Page({ title, children, back = '#home', backText = 'Back to your plate', className = '' }) {
  const heading = useRef();
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <main className={`page ${className}`}>
      <a className="back" href={back}><Icon name="back" />{backText}</a>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {children}
    </main>
  );
}
