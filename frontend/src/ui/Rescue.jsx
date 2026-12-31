import { Component } from 'react';
import { erase } from '../engine/store.js';

/** If a page ever crashes, says so and offers a way out. What's saved could crash it again on every visit. */
export default class Rescue extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  leave = (startOver) => {
    try {
      if (startOver) erase(window.localStorage);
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
      </main>
    );
  }
}
