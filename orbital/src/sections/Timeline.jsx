import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { rig } from '../lib/rig.js';
import { useStore } from '../lib/store.js';
import { EVENTS, RULER } from '../lib/data.js';
import { clamp, lerp } from '../lib/geo.js';
import { delayParts, distance } from '../lib/format.js';
import { flightScroll, goTo } from '../lib/story.js';
import { Decode } from '../hud/Decode.jsx';
import { Icon } from '../hud/Icon.jsx';

const LAST = EVENTS.length - 1;

// ───────────────────────── the ruler: equal steps mean ten times further
const FROM = Math.log10(200), TO = Math.log10(2.2e14);
const place = (km) => (Math.log10(km) - FROM) / (TO - FROM);
const STOPS = EVENTS.map((e) => place(e.km));

/** Distance from Earth at a point of the flight, moving evenly along the ruler between two stops. */
function kmAt(u) {
  const f = clamp(u, 0, 1) * LAST, i = Math.min(Math.floor(f), LAST - 1);
  return 10 ** lerp(Math.log10(EVENTS[i].km), Math.log10(EVENTS[i + 1].km), f - i);
}
/** The reverse: where on the flight a point of the ruler is. */
function flightAt(p) {
  if (p <= STOPS[0]) return 0;
  for (let i = 0; i < LAST; i++) if (p <= STOPS[i + 1]) return (i + (p - STOPS[i]) / (STOPS[i + 1] - STOPS[i])) / LAST;
  return 1;
}

const ticks = (() => {
  const major = [], minor = [];
  for (let d = Math.floor(FROM); d <= TO; d++) {
    for (let n = 1; n < 10; n++) {
      const p = place(n * 10 ** d);
      if (p < 0 || p > 1) continue;
      (n === 1 ? major : minor).push(p);
    }
  }
  return { major, minor };
})();
const comb = (list, y0, y1) => list.map((p) => `M${(p * 1000).toFixed(2)} ${y0}V${y1}`).join('');

function Ruler() {
  const event = useStore((s) => s.event);
  const track = useRef(null), held = useRef(false);
  const paths = useMemo(() => ({ major: comb(ticks.major, 0, 14), minor: comb(ticks.minor, 0, 7) }), []);
  const now = EVENTS[event];

  const slide = (e) => {
    const box = track.current.getBoundingClientRect();
    goTo(flightScroll(flightAt(clamp((e.clientX - box.left) / box.width, 0, 1))), true);
  };
  const onKeyDown = (e) => {
    const to = { ArrowRight: event + 1, ArrowUp: event + 1, PageUp: event + 1, ArrowLeft: event - 1, ArrowDown: event - 1, PageDown: event - 1, Home: 0, End: LAST }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    goTo(flightScroll(clamp(to, 0, LAST) / LAST));
  };

  return (
    <div className="ruler">
      <div
        className="ruler-track" ref={track} role="slider" tabIndex={0} aria-label="Distance from Earth"
        aria-valuemin={1} aria-valuemax={EVENTS.length} aria-valuenow={event + 1}
        aria-valuetext={`${now.title}, ${now.date}. ${distance(now.km)} from Earth, a message takes ${delayParts(now.km).join(' ')}`}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => { if (e.button !== 0) return; held.current = true; e.currentTarget.setPointerCapture(e.pointerId); slide(e); }}
        onPointerMove={(e) => { if (held.current) slide(e); }}
        onPointerUp={() => { held.current = false; }}
        onPointerCancel={() => { held.current = false; }}
      >
        <svg className="ruler-ticks" viewBox="0 0 1000 14" preserveAspectRatio="none" aria-hidden="true">
          <path className="ruler-minor" d={paths.minor} />
          <path className="ruler-major" d={paths.major} />
        </svg>
        {RULER.map((m, i) => (
          <span key={m.label} className="ruler-mark" data-wide={m.wide || undefined} data-edge={i === 0 ? 'start' : i === RULER.length - 1 ? 'end' : undefined} style={{ left: `${place(m.km) * 100}%` }}>{m.label}</span>
        ))}
        {EVENTS.map((e, i) => (
          <span key={e.title} className="ruler-stop" data-on={i === event || undefined} data-past={i < event || undefined} style={{ left: `${STOPS[i] * 100}%` }} />
        ))}
        <span className="ruler-hand" ref={(el) => { rig.dom.hand = el; }} aria-hidden="true" />
      </div>
    </div>
  );
}

export function Timeline() {
  const event = useStore((s) => s.event);
  const active = useStore((s) => s.section === 'timeline' || s.section === 'destinations' || s.section === 'register');
  const number = useRef(null), unit = useRef(null), far = useRef(null);
  const e = EVENTS[event];

  // The big number follows the scroll, not the stop, so you can watch the wait grow.
  useEffect(() => {
    let seen = -1;
    const draw = () => {
      if (rig.flight === seen) return;
      seen = rig.flight;
      const km = kmAt(seen), [n, u] = delayParts(km);
      number.current.textContent = n;
      unit.current.textContent = u;
      far.current.textContent = `${distance(km)} from Earth`;
      if (rig.dom.hand) rig.dom.hand.style.left = `${place(km) * 100}%`;
      useStore.getState().setEvent(Math.round(seen * LAST));
    };
    draw();
    if (!active) return undefined;
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, [active]);

  const step = (d) => goTo(flightScroll(clamp(event + d, 0, LAST) / LAST));

  return (
    <section id="timeline" className="time" style={{ '--stops': LAST }}>
      <div className="time-hold">
        <h2 className="time-title">The further they go, the longer we wait</h2>

        <div className="wait" aria-hidden="true">
          <p className="wait-label">A message home takes</p>
          <p className="wait-number"><span ref={number}>0</span><small ref={(el) => { unit.current = rig.dom.unit = el; }}>seconds</small></p>
          <p className="wait-far data" ref={far} />
        </div>

        <article className="stop" aria-live="polite">
          <p className="data soft"><Decode text={e.date} /></p>
          <h3 key={e.title}>{e.title}</h3>
          <p key={e.date} className="stop-text">{e.text}</p>
        </article>

        <div className="time-steps">
          <button type="button" className="button quiet square" onClick={() => step(-1)} disabled={event === 0} aria-label="Previous stop"><Icon name="previous" /></button>
          <span className="data soft" aria-hidden="true">{event + 1} of {EVENTS.length}</span>
          <button type="button" className="button quiet square" onClick={() => step(1)} disabled={event === LAST} aria-label="Next stop"><Icon name="next" /></button>
        </div>

        <Ruler />
      </div>
    </section>
  );
}
