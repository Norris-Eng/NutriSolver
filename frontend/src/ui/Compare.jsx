import { totalsFor, USUAL } from '../engine/suggest.js';
import { compareLine } from '../engine/talk.js';
import { kcal } from '../engine/words.js';

const grams = (n) => `${Math.round(n)} g`;
const milligrams = (n) => `${(Math.round(n / 10) * 10).toLocaleString('en-US')} mg`;

/**
 * This plate next to the meal it stands in for. Two bars per measure, each measure on its own scale,
 * every value written out. The rest of the numbers are one tap further.
 */
export default function Compare({ plate, usual, all, onAll }) {
  const was = totalsFor(usual), now = plate.total;
  const { s, of } = USUAL[usual];
  const bars = [
    ['Protein', now.p, was.p, grams],
    ['Calories', now.kcal, was.kcal, (n) => String(kcal(n))],
    ['Fiber', now.fib, was.fib, grams],
    was.co2 !== null && ['Emissions', now.co2, was.co2, (n) => `${n.toFixed(1)} kg`],
  ].filter(Boolean);
  const more = [
    ['Carbs', 'c', grams], ['Fat', 'f', grams], ['Saturated fat', 'sat', grams],
    ['Sodium', 'na', milligrams], ['Iron', 'fe', (n) => `${n.toFixed(1)} mg`], ['Calcium', 'ca', milligrams],
  ];
  return (
    <section className="compare">
      <h2>Next to your {s}</h2>
      <p>{compareLine(plate, usual)}</p>
      <div className="key" aria-hidden="true"><span><i className="now" />This plate</span><span><i className="was" />Your {s}</span></div>
      <div role="table" aria-label={`This plate next to your ${s}`} className="bars">
        <div role="row" className="sr"><span role="columnheader">Measure</span><span role="columnheader">This plate</span><span role="columnheader">Your {s}</span></div>
        {bars.map(([name, a, b, say]) => (
          <div role="row" key={name}>
            <span role="rowheader">{name}</span>
            <span role="cell"><i className="now" style={{ '--share': a / Math.max(a, b) }} />{say(a)}</span>
            <span role="cell"><i className="was" style={{ '--share': b / Math.max(a, b) }} />{say(b)}</span>
          </div>
        ))}
      </div>
      {all && (
        <>
          <table className="facts">
            <thead><tr><th scope="col">Also</th><th scope="col">This plate</th><th scope="col">Your usual</th></tr></thead>
            <tbody>{more.map(([name, k, say]) => <tr key={k}><th scope="row">{name}</th><td>{say(now[k])}</td><td>{say(was[k])}</td></tr>)}</tbody>
          </table>
          <p className="small">On U.S. labels, a full day is 20 g of saturated fat, 2,300 mg of sodium, 18 mg of iron and 1,300 mg of calcium. Salt you add yourself isn’t counted on either side, and your body takes in less of the iron from plants. <a href="#about">More about that</a></p>
        </>
      )}
      <button type="button" className="quiet" aria-expanded={all} onClick={() => onAll(!all)}>{all ? 'Fewer numbers' : 'All the numbers'}</button>
      <p className="small">Counted as {of}. Emissions are rough world averages, in kg of CO₂ equivalent.</p>
    </section>
  );
}
