import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.js';
import { setSound } from '../lib/sound.js';
import { Icon } from './Icon.jsx';

const LINKS = [
  ['mission', 'Mission'],
  ['spacecraft', 'Spacecraft'],
  ['destinations', 'Destinations'],
  ['timeline', 'Timeline'],
];

export function Nav() {
  const section = useStore((s) => s.section);
  const sound = useStore((s) => s.sound);
  const zoomed = useStore((s) => s.zoomed); // the planet then reaches behind the links
  const [open, setOpen] = useState(false);
  const [lifted, setLifted] = useState(false);
  const bar = useRef(null), button = useRef(null), mark = useRef(null);

  // The wordmark's O keeps count: its dot goes once round while you read the page once through.
  useEffect(() => {
    const onScroll = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      mark.current?.style.setProperty('--turn', `${((window.scrollY / Math.max(room, 1)) * 360).toFixed(1)}deg`);
      setLifted(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);

  // While the menu is open it is the only thing on screen: keep Tab inside it and let Escape close it.
  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    root.dataset.menu = 'open';
    bar.current.querySelector('.nav-menu a')?.focus();
    const close = () => { setOpen(false); button.current?.focus(); };
    const onKey = (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      const stops = [...bar.current.querySelectorAll('a, button')].filter((el) => el.offsetParent !== null);
      const first = stops[0], end = stops[stops.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
      else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
    };
    const wide = window.matchMedia('(min-width: 900px)');
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      delete root.dataset.menu;
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  const toggleSound = () => {
    const on = !sound;
    useStore.getState().set({ sound: on });
    setSound(on);
  };

  return (
    <header className="nav" ref={bar} data-lifted={lifted || zoomed || undefined} data-open={open || undefined}>
      {__WEBSITE__ && <a className="nav-back" href="../about.html#others" aria-label="Back to About" title="Back to About"><Icon name="previous" /></a>}
      <a className="wordmark" href="#top" aria-label="Orbital, back to the top" onClick={() => setOpen(false)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" ref={mark}>
          <circle cx="12" cy="12" r="8.6" />
          <circle className="wordmark-dot" cx="12" cy="3.4" r="3" />
        </svg>
        <span aria-hidden="true">rbital</span>
      </a>
      <button type="button" className="nav-sound" role="switch" aria-checked={sound} aria-label="Ambient sound" onClick={toggleSound}>
        <Icon name={sound ? 'soundOn' : 'soundOff'} />
        <span aria-hidden="true">{sound ? 'Sound on' : 'Sound off'}</span>
      </button>
      <nav id="menu" className="nav-menu" aria-label="Sections">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={section === id ? 'true' : undefined} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <a className="button nav-register" href="#register" onClick={() => setOpen(false)}>Register</a>
      </nav>
      <button
        type="button" className="nav-toggle" ref={button}
        aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}
      >
        <Icon name={open ? 'close' : 'menu'} />
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
      </button>
    </header>
  );
}
