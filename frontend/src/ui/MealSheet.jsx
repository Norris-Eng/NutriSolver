import { MEALS, USUALS } from '../data/usuals.js';
import { plateName } from '../engine/words.js';
import { Icon, Write } from './bits.jsx';

/** Every meal to start from, in a sheet over the page. Open it with sheet.current.showModal(). */
export default function MealSheet({ sheet, usual, onPick, saved = [], onSaved, avoid }) {
  const close = () => sheet.current?.close();
  const choose = (fn, x) => {
    close();
    fn(x);
  };
  return (
    <dialog ref={sheet} aria-label="All meals" onClick={(e) => e.target === sheet.current && close()}>
      <div className="all">
        <button type="button" className="square" aria-label="Close" onClick={close}><Icon name="close" /></button>
        {saved.length > 0 && (
          <section>
            <h2>Plates you’ve saved</h2>
            <div className="pills">{saved.map((x) => <button key={`${x.dish}${Object.values(x.pick)}`} type="button" className="pill-button" onClick={() => choose(onSaved, x)}>{plateName(x, avoid)}</button>)}</div>
          </section>
        )}
        {MEALS.map(([id, text]) => (
          <section key={id}>
            <h2>{text}</h2>
            <div className="pills">
              {USUALS.filter((u) => u.meals[0] === id).map((u) => <button key={u.id} type="button" className="pill-button" aria-pressed={u.id === usual} onClick={() => choose(onPick, u.id)}>{u.n}</button>)}
            </div>
          </section>
        ))}
        <p>Don’t see yours? Pick the closest, or <Write about="a meal to add" start="I’d normally eat: ">ask for it</Write>. It’s only somewhere to start: the plate you get back is always made from plants.</p>
      </div>
    </dialog>
  );
}
