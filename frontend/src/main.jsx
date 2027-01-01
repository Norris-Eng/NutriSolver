import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/gabarito';
import './styles.css';
import App from './App.jsx';
import { PREVIEW } from './config.js';
import { arrive } from './engine/move.js';
import { browserStorage } from './engine/store.js';
import Rescue from './ui/Rescue.jsx';
import { isInstalled, watch } from './ui/install.js';

watch(window);

async function start() {
  const came = await arrive({ location: window.location, history: window.history, storage: browserStorage(), installed: isInstalled() }).catch(() => ({}));
  if (!came.leaving) createRoot(document.getElementById('root')).render(<StrictMode><Rescue><App came={came} /></Rescue></StrictMode>);
}
start();

// Works offline after the first visit. The build writes sw.js and the second manifest (see vite.config.js).
if (import.meta.env.PROD && !PREVIEW) {
  if (!('standalone' in navigator)) document.querySelector('link[rel="manifest"]').href = './installable.webmanifest';
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
