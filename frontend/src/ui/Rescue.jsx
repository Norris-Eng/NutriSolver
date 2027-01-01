import { Component } from 'react';
import { save, startOver } from '../engine/store.js';
import { Write } from './bits.jsx';

/** If a page ever crashes, says so and offers a way out. What's saved could crash it again on every visit. */
export default class Rescue extends Component {
  state = { broken: null };

  static getDerivedStateFromError(error) {
    return { broken: String(error?.message ?? error) || 'No reason given' };
  }

  leave = (erase) => {
    try {
      if (erase) save(window.localStorage, startOver());
      window.history.replaceState(null, '', window.location.pathname);
    } catch { /* storage or history is blocked, so there is nothing to clear */ }
    window.location.reload();
  };

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="page">
        <h1>Something broke</h1>
        <p className="lead">That’s a fault in the app, not something you did. Opening it again usually clears it. If it keeps coming back, start over: that erases the plates and settings saved on this device.</p>
        <div className="actions">
          <button type="button" className="first" onClick={() => this.leave(false)}>Open it again</button>
          <button type="button" className="second" onClick={() => this.leave(true)}>Start over</button>
        </div>
        <p className="small">It said “{this.state.broken}”. <Write about="something broke" start={`It said: ${this.state.broken}\n\nWhat I was doing: `}>Email that</Write> and it can be fixed for everyone.</p>
      </main>
    );
  }
}
