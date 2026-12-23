import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import '@fontsource-variable/jost/wght.css';
import '@fontsource/b612/latin-400.css';
import '@fontsource/b612/latin-700.css';
import '@fontsource/b612-mono/latin-400.css';
import './styles.css';
import { App } from './App.jsx';
import { rig } from './lib/rig.js';
import { useStore } from './lib/store.js';
import { makeRoomForBanner } from './website.js';

// `vite build --mode test` (or site-test) leaves handles for the browser checks; the other builds drop this line.
if (import.meta.env.MODE === 'test' || import.meta.env.MODE === 'site-test') Object.assign(window, { __rig: rig, __store: useStore, __gsap: gsap });

// At once rather than when React gets round to it: the browser puts a reloaded page back where it was,
// and finds #sections in the address, only if the page is already there when it has finished loading.
flushSync(() => createRoot(document.getElementById('root')).render(<App />));
if (__WEBSITE__) makeRoomForBanner();
