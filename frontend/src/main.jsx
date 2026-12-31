import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/gabarito';
import './styles.css';
import App from './App.jsx';
import { PREVIEW } from './config.js';
import Rescue from './ui/Rescue.jsx';

createRoot(document.getElementById('root')).render(<StrictMode><Rescue><App /></Rescue></StrictMode>);

// Works offline after the first visit. sw.js is written by the build (see vite.config.js).
if (import.meta.env.PROD && !PREVIEW && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
