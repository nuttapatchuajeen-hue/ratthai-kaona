// The drawn instruments. They stay put while the page scrolls; overlay.js moves them every frame.
import { useRef } from 'react';
import { rig } from '../lib/rig.js';
import { useStore } from '../lib/store.js';
import { WORLDS } from '../lib/data.js';
import { DEG, wrap360 } from '../lib/geo.js';
import { blip } from '../lib/sound.js';
import { Icon } from './Icon.jsx';

/** Ref that registers an element under a name the overlay knows. */
const kept = {};
export const dom = (name) => (kept[name] ??= (el) => { rig.dom[name] = el; });

const LABELS = Array.from({ length: 12 }, (_, i) => i * 30);

export function Instruments() {
  return (
    <div className="instruments">
      <svg className="overlay" aria-hidden="true">
        <g className="ring" ref={dom('ring')}>
          <circle ref={dom('ringCircle')} pathLength="1" />
          <g ref={dom('ringTicks')}>
            <path className="ring-minor" ref={dom('ringMinor')} />
            <path className="ring-major" ref={dom('ringMajor')} />
            <g className="ring-labels" ref={dom('ringLabels')}>
              {LABELS.map((a) => <text key={a} data-a={a}>{a}</text>)}
            </g>
          </g>
        </g>
        <g className="leader" ref={dom('leader')}>
          <path ref={dom('leaderPath')} />
          <circle ref={dom('leaderDot')} r="2.5" />
        </g>
      </svg>
      <Markers />
      <SunHandle />
      <span className="gate" ref={dom('gate')} aria-hidden="true" />
      <span className="home" ref={dom('home')} aria-hidden="true">
        <span className="home-name">Home</span>
        <span>11.4 years by radio</span>
      </span>
    </div>
  );
}

/** Dots on the surface. The list of places under the headline does the same job for the keyboard. */
function Markers() {
  const world = useStore((s) => s.world), open = useStore((s) => s.site), setSite = useStore((s) => s.setSite);
  return WORLDS[world].sites.map((site) => (
    <button
      key={site.id} type="button" className="marker" tabIndex={-1} aria-hidden="true"
      data-open={open === site.id || undefined}
      ref={(el) => { (rig.dom.markers ??= {})[site.id] = el; }}
      onClick={() => { setSite(open === site.id ? null : site.id); blip('open'); }}
    >
      <span className="marker-dot" />
      <span className="marker-name">{site.name}</span>
    </button>
  ));
}

/** Slider bent round the ring: moves the sun, and with it the line between day and night. */
function SunHandle() {
  const world = useStore((s) => s.world);
  const held = useRef(false);
  const { locked, sunBearing } = WORLDS[world];
  const state = rig.worlds[world];

  const aimAt = (e) => { state.bearing = wrap360(Math.atan2(e.clientX - rig.disc.x, rig.disc.y - e.clientY) / DEG); };
  const onKeyDown = (e) => {
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 }[e.key];
    if (!step && e.key !== 'Home') return;
    e.preventDefault();
    if (!locked) state.bearing = e.key === 'Home' ? sunBearing : wrap360(state.bearing + step);
  };

  // The ring stands clear of the nav only at the very top of the page, and the browser cannot scroll a fixed layer there itself.
  const onFocus = (e) => { if (e.currentTarget.matches(':focus-visible')) window.scrollTo({ top: 0 }); };

  return (
    <div
      className="sun" ref={dom('sunHandle')} data-locked={locked || undefined}
      role="slider" tabIndex={0}
      aria-label={locked ? 'Sun direction, locked: Aubade always keeps the same face to its star' : 'Sun direction'}
      aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(sunBearing)} aria-disabled={locked || undefined}
      title={locked ? 'Aubade always keeps the same face to its star, so its sun cannot be moved' : 'Drag to move the sun'}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => { if (locked) return; held.current = true; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (held.current) aimAt(e); }}
      onPointerUp={() => { held.current = false; }}
      onPointerCancel={() => { held.current = false; }}
    >
      <span className="sun-disc">{locked && <Icon name="lock" />}</span>
      <span className="sun-text" ref={dom('sunText')} aria-hidden="true">Sun</span>
    </div>
  );
}
