import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { rig } from '../lib/rig.js';
import { useStore } from '../lib/store.js';
import { WORLDS, ORDER } from '../lib/data.js';
import { DEG, clamp, lerp, wrap180 } from '../lib/geo.js';
import { latLon } from '../lib/format.js';
import { goTo } from '../lib/story.js';
import { blip } from '../lib/sound.js';
import { turnWorld } from '../scene/Director.jsx';
import { dom } from '../hud/Instruments.jsx';
import { Decode } from '../hud/Decode.jsx';
import { Icon } from '../hud/Icon.jsx';

export const MAX_ZOOM = 3;
const zoomBy = (factor) => { rig.zoomTo = clamp(rig.zoomTo * factor, 1, MAX_ZOOM); };

// ───────────────────────── turning the planet by hand

/** The surface you drag. It covers the first screen, under the instruments and the text. */
export function Grab() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current, fingers = new Map();
    let speed = { lon: 0, lat: 0 }, at = 0, pinch = null;
    const world = () => rig.worlds[useStore.getState().world];
    const onDisc = (e) => Math.hypot(e.clientX - rig.disc.x, e.clientY - rig.disc.y) < rig.disc.r;
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };

    const down = (e) => {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) pinch = { spread: spread(), zoom: rig.zoomTo };
      const w = world();
      w.turnTo = null; w.vLon = w.vLat = 0;
      speed = { lon: 0, lat: 0 }; at = e.timeStamp;
      rig.dragging = true; rig.hover = null;
      el.dataset.held = '';
    };
    const move = (e) => {
      const was = fingers.get(e.pointerId);
      if (!was) {
        const over = e.pointerType === 'mouse' && onDisc(e);
        rig.hover = over ? { x: e.clientX, y: e.clientY } : null;
        el.style.cursor = over ? 'grab' : '';
        return;
      }
      const dx = e.clientX - was.x, dy = e.clientY - was.y;
      was.x = e.clientX; was.y = e.clientY;
      if (fingers.size === 2) {
        if (pinch) rig.zoomTo = clamp(pinch.zoom * (spread() / pinch.spread), 1, MAX_ZOOM);
        return;
      }
      // one radius of drag is one radian of turn, so the ground stays under the finger
      const w = world(), k = 1 / DEG / rig.disc.r;
      const dLon = (-dx * k) / Math.max(Math.cos(w.lat * DEG), 0.4), dLat = dy * k;
      turnWorld(w, dLon, dLat);
      const dt = Math.max((e.timeStamp - at) / 1000, 0.004);
      at = e.timeStamp;
      speed.lon = lerp(speed.lon, dLon / dt, 0.35); speed.lat = lerp(speed.lat, dLat / dt, 0.35);
    };
    const up = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      pinch = null;
      if (fingers.size) return;
      rig.dragging = false;
      delete el.dataset.held;
      if (e.type === 'pointerup' && !rig.reduced && e.timeStamp - at < 70) {
        const w = world();
        w.vLon = clamp(speed.lon, -240, 240); w.vLat = clamp(speed.lat, -160, 160);
      }
    };
    const leave = () => { rig.hover = null; };
    // A plain wheel belongs to the page. With Ctrl, or a trackpad pinch, it zooms.
    const wheel = (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoomBy(Math.exp(-clamp(e.deltaY, -60, 60) * 0.006)); };

    const on = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', leave], ['wheel', wheel]];
    for (const [type, fn] of on) el.addEventListener(type, fn, { passive: type !== 'wheel' });
    const glass = document.querySelector('.instruments'); // place names and the sun lie over the planet and should zoom it too
    glass?.addEventListener('wheel', wheel, { passive: false });
    return () => {
      for (const [type, fn] of on) el.removeEventListener(type, fn);
      glass?.removeEventListener('wheel', wheel);
    };
  }, []);

  const onKeyDown = (e) => {
    const turn = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    const zoom = { '+': 1.25, '=': 1.25, '-': 0.8, _: 0.8 }[e.key];
    if ((!turn && !zoom) || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (zoom) { zoomBy(zoom); return; }
    const w = rig.worlds[useStore.getState().world], from = w.turnTo ?? w;
    w.turnTo = { lon: from.lon + turn[0], lat: clamp(from.lat + turn[1], -84, 84) };
  };

  return (
    <div
      className="grab" ref={ref} tabIndex={0} role="group" onKeyDown={onKeyDown}
      aria-label="Planet. Arrow keys turn it, plus and minus zoom."
    />
  );
}

// ───────────────────────── the headline is the switch

const LINES = [
  { before: 'BEY', after: 'ND' },
  { after: 'UR' },
  { after: 'RBIT' },
];

function Headline() {
  const { world, setWorld, away } = useStore(useShallow((s) => ({ world: s.world, setWorld: s.setWorld, away: !!s.site || s.zoomed })));
  const [arc, setArc] = useState([]);

  // The circle the three O's sit on, drawn only where there is no letter in the way.
  useEffect(() => {
    const draw = () => {
      const { slots, slotR, arc: c, stacked } = rig.hero;
      const angle = slots.map((s) => { const a = Math.atan2(s.y - c.y, s.x - c.x); return a < 0 ? a + 2 * Math.PI : a; });
      const clear = (slotR + (stacked ? 3 : 9)) / c.r;
      const at = (a) => `${(c.x + Math.cos(a) * c.r).toFixed(1)} ${(c.y + Math.sin(a) * c.r).toFixed(1)}`;
      const piece = (from, to) => `M${at(from)}A${c.r.toFixed(1)} ${c.r.toFixed(1)} 0 0 0 ${at(to)}`;
      setArc([piece(angle[0] - clear, angle[1] + clear), piece(angle[1] - clear, angle[2] + clear)]);
    };
    if (rig.hero) draw();
    window.addEventListener('orbital:layout', draw);
    return () => window.removeEventListener('orbital:layout', draw);
  }, []);

  return (
    <div className="headline" data-away={away || undefined} inert={away}>
      <h1 className="sr-only">Beyond our orbit</h1>
      <svg className="headline-arc" aria-hidden="true">
        {arc.map((d, i) => <path key={i} d={d} />)}
      </svg>
      <div aria-hidden="true">
        {LINES.map((line, i) => (
          <div key={line.after} className={`line line-${i + 1}`}>
            {line.before && <span className="piece piece-before"><span>{line.before}</span></span>}
            <span className="piece piece-after"><span>{line.after}</span></span>
          </div>
        ))}
      </div>
      <div role="group" aria-label="Choose a world">
        {ORDER.map((id, i) => (
          <button
            key={id} type="button" className={`slot slot-${i + 1}`} aria-pressed={world === id}
            onClick={() => { setWorld(id); blip(); }}
          >
            <svg viewBox="-50 -50 100 100" aria-hidden="true">
              <circle className="slot-o" r="46.2" pathLength="1" />
              <path className="slot-cross" d="M0-50V-30M0 50V30M-50 0H-30M50 0H30" />
            </svg>
            <span className="slot-name">{WORLDS[id].name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ───────────────────────── notes on one place

function Dossier({ world, site }) {
  const setSite = useStore((s) => s.setSite);
  const heading = useRef(null);
  const { sites } = WORLDS[world];
  const next = sites[(sites.indexOf(site) + 1) % sites.length];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (window.scrollY > 40) goTo(0); // on a phone the list of places sits below the planet it points at
  }, [site]);

  const close = () => {
    setSite(null);
    document.getElementById(`place-${site.id}`)?.focus({ preventScroll: true });
  };

  return (
    <article className="dossier" aria-labelledby="dossier-name" onKeyDown={(e) => e.key === 'Escape' && close()}>
      <Decode as="p" className="data soft" text={site.role} />
      <h2 id="dossier-name" ref={heading} tabIndex={-1}>
        <span ref={dom('siteAnchor')}>{site.name}</span>
      </h2>
      <p className="data dim">{site.place}<span className="dossier-spot">{latLon(site.lat, wrap180(site.lon))}</span></p>
      <p className="dossier-text">{site.text}</p>
      <dl className="facts">
        {site.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="row">
        <button type="button" className="button quiet" onClick={() => { setSite(next.id); blip('open'); }}>Next: {next.name}</button>
        <button type="button" className="button quiet" onClick={close}><Icon name="close" />Close</button>
      </div>
    </article>
  );
}

// ───────────────────────── switches and read-outs

const SWITCHES = [
  ['atmosphere', 'Atmosphere'],
  ['orbits', 'Orbit paths'],
  ['data', 'Data overlay'],
  ['spin', 'Rotation'],
];

function Switches({ locked }) {
  const show = useStore((s) => s.show), toggle = useStore((s) => s.toggle);
  return (
    <div className="switches" role="group" aria-label="View">
      {SWITCHES.map(([key, label]) => {
        const stuck = key === 'spin' && locked; // a locked world never turns
        return (
          <button
            key={key} type="button" className="switch" role="switch" aria-checked={show[key] && !stuck}
            aria-disabled={stuck || undefined} title={stuck ? 'Aubade never turns: one side always faces its star' : undefined}
            onClick={() => !stuck && toggle(key)}
          >
            <span className="switch-lamp" aria-hidden="true" />{label}
          </button>
        );
      })}
    </div>
  );
}

function Readouts({ shown }) {
  return (
    <dl className="readouts data" data-off={!shown || undefined} aria-hidden="true">
      <div><dt ref={dom('aimLabel')}>Centre</dt><dd ref={dom('aimLL')}>16.0°N 074.0°E</dd></div>
      <div><dt>Local time</dt><dd ref={dom('aimTime')}>12:00 day</dd></div>
      <div><dt>Camera range</dt><dd ref={dom('range')}>0 km</dd></div>
      <div><dt>Phase angle</dt><dd ref={dom('phase')}>0°</dd></div>
    </dl>
  );
}

function Telemetry({ world }) {
  const { craft, name } = WORLDS[world];
  if (!craft) {
    return (
      <p className="telemetry telemetry-none">
        No telemetry here. Nothing orbits {name}: the sails fly past once, in January 2109.
      </p>
    );
  }
  return (
    <div className="telemetry" role="group" aria-label={`Simulated telemetry, ${craft.name}`}>
      <p className="telemetry-name">{craft.name}<span className="tag">Simulated</span></p>
      <dl className="data">
        <div><dt>Altitude</dt><dd ref={dom('alt')}>{craft.alt.toFixed(1)} km</dd></div>
        <div><dt>Speed</dt><dd ref={dom('vel')}>…</dd></div>
        <div><dt>One lap</dt><dd ref={dom('lap')}>…</dd></div>
      </dl>
      <svg className="spark" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path ref={dom('spark')} d="M0 10H100" /></svg>
    </div>
  );
}

function Status() {
  const { ready, progress, webgl, refused, offline } = useStore(useShallow((s) => ({
    ready: s.ready, progress: s.progress, webgl: s.webgl, refused: s.refused, offline: s.offline,
  })));
  if (webgl && ready) return null;
  if (webgl) return <p className="status data" role="status">Loading the maps, {Math.round(progress * 100)}%</p>;
  return (
    <div className="status status-flat" role="status">
      <p>
        The 3D view is not running. {offline
          ? 'The planet maps did not download. Check your connection, then try again.'
          : 'Either WebGL is switched off in this browser, or the graphics card stopped answering.'}
      </p>
      <p>
        {refused
          ? 'There is still no WebGL. Turn on hardware acceleration in the browser settings, then load the page again.'
          : 'You can still read everything on the page.'}
      </p>
      <button type="button" className="button quiet" onClick={() => useStore.getState().retry()}>Try the 3D view again</button>
    </div>
  );
}

// ─────────────────────────

export function Hero() {
  const { world, site, zoomed, show, setSite, webgl } = useStore(useShallow((s) => ({
    world: s.world, site: s.site, zoomed: s.zoomed, show: s.show, setSite: s.setSite, webgl: s.webgl,
  })));
  const w = WORLDS[world];
  const open = w.sites.find((p) => p.id === site);

  return (
    <section id="top" className="hero" aria-label="Three worlds" data-open={open ? '' : undefined} data-zoomed={zoomed || undefined}>
      <Headline />
      <Status />
      {open && <Dossier key={open.id} world={world} site={open} />}

      <p className="lede">
        ORBITAL is sending six people to Mars and four hundred sails to a planet called Aubade.
        Each O is one of the worlds. {webgl ? 'Choose it, then drag to turn it.' : 'Choose it to read about it.'}
      </p>

      <div className="world">
        <p className="world-note"><Decode text={w.note} speed={1.4} /></p>
        <ul className="places" aria-label={`Places on ${w.name}`}>
          {w.sites.map((p) => (
            <li key={p.id}>
              <button
                id={`place-${p.id}`} type="button" className="place" aria-expanded={site === p.id}
                onClick={() => { setSite(site === p.id ? null : p.id); blip('open'); }}
              >
                <span className="place-dot" aria-hidden="true" />{p.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {webgl && (
        <>
          <Readouts shown={show.data} />
          <div className="zoom" role="group" aria-label="Zoom">
            <button type="button" onClick={() => zoomBy(1.35)} title="Zoom in (Ctrl and scroll, or pinch)"><Icon name="plus" /><span className="sr-only">Zoom in</span></button>
            <button type="button" onClick={() => zoomBy(1 / 1.35)} title="Zoom out (Ctrl and scroll, or pinch)"><Icon name="minus" /><span className="sr-only">Zoom out</span></button>
          </div>
          <div className="strip">
            <Telemetry world={world} key={world} />
            <Switches locked={w.locked} />
          </div>
        </>
      )}
    </section>
  );
}
