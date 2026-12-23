// Ties the page to the scene. Scrolling, choices and the window size all end up here as numbers in rig.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { rig, heroLayout, isStacked, lower, TYPE } from './rig.js';
import { useStore } from './store.js';
import { WORLDS, ORDER, SHIP, EVENTS } from './data.js';
import { setSoundDepth } from './sound.js';
import { clamp } from './geo.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const calmly = window.matchMedia('(prefers-reduced-motion: reduce)');
rig.reduced = calmly.matches;
rig.coarse = window.matchMedia('(pointer: coarse)').matches;

export const SECTIONS = ['top', 'mission', 'spacecraft', 'destinations', 'timeline', 'register'];

// ───────────────────────── layout

/** Works out where the planet and the headline go, and hands the same numbers to the stylesheet. */
export function relayout(w = rig.w, h = rig.h) {
  rig.w = w; rig.h = h;
  const root = document.documentElement, room = h - rig.banner;
  root.dataset.layout = isStacked(w, room) ? 'stacked' : 'wide'; // first, because the paragraph is measured in its own layout
  root.toggleAttribute('data-low', room < (w < 900 ? 660 : 701)); // little height left; a media query would not see the banner
  const L = rig.hero = lower(heroLayout(w, room, document.querySelector('.lede')?.offsetHeight), rig.banner);
  const px = {
    m: L.m, cx: L.cx, cy: L.cy, r: L.r, ring: L.ring, f: L.font, o: L.slotR, end: L.textBottom,
    x1: L.slots[0].x, y1: L.slots[0].y, x2: L.slots[1].x, y2: L.slots[1].y, x3: L.slots[2].x, y3: L.slots[2].y,
  };
  for (const k in px) root.style.setProperty(`--h-${k}`, `${px[k].toFixed(1)}px`);
  useStore.getState().set({ stacked: L.stacked });
  window.dispatchEvent(new Event('orbital:layout'));
}

/** Makes room at the top of the window, or takes it back. */
export function setBanner(px) {
  if (px === rig.banner) return;
  rig.banner = px;
  const root = document.documentElement;
  root.style.setProperty('--banner', `${px}px`);
  root.toggleAttribute('data-banner', px > 0);
  relayout();
}

/** The headline is set piece by piece around the O's, so the pieces have to be measured in the real font. */
async function measureType() {
  await document.fonts.load('300 100px "Jost Variable"', 'BEYOND OUR ORBIT').catch(() => {});
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = '300 200px "Jost Variable"';
  for (const piece of ['BEY', 'ND', 'UR', 'RBIT']) TYPE[piece] = pen.measureText(piece).width / 200 + 0.02 * piece.length;
}

// ───────────────────────── places

/** Turns the chosen world so an open place sits a little left of centre, facing its notes. */
function faceSite({ world, site }) {
  const place = WORLDS[world].sites.find((p) => p.id === site);
  if (place) rig.worlds[world].turnTo = { lon: place.lon + (rig.hero?.stacked ? 0 : 14), lat: place.lat * 0.8 };
}

// ───────────────────────── scroll

let flight; // the ScrollTrigger that spans the timeline

/** Page position of a point on the timeline, 0..1. */
export const flightScroll = (u) => (flight ? flight.start + clamp(u, 0, 1) * (flight.end - flight.start) : 0);
export const goTo = (top, now = false) => window.scrollTo({ top, behavior: now || rig.reduced ? 'instant' : 'smooth' });

/** One dip of the picture where the camera would otherwise have travelled. */
function cut() {
  document.querySelector('.stage')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
}

function scrollStory(calm) {
  // [number in rig, section, where it starts, where it is complete]
  const stages = [
    ['mission', '#mission', 'top 80%', 'top 8%'],
    ['sunrise', '#mission', 'top 34%', 'bottom 72%'],
    ['craft', '#spacecraft', 'top 88%', 'top 6%'],
    ['dest', '#destinations', 'top 92%', 'top 8%'],
    ['belt', '#timeline', 'top 92%', 'top top'],
    ['flight', '#timeline', 'top top', 'bottom bottom'],
    ['deep', '#register', 'top 94%', 'top 6%'],
  ];
  const stops = EVENTS.length - 1;
  for (const [key, trigger, start, end] of stages) {
    let st;
    if (calm) {
      st = ScrollTrigger.create({
        trigger, start, end,
        onUpdate: ({ progress }) => {
          const to = key === 'flight' ? Math.round(progress * stops) / stops : key === 'sunrise' ? progress : progress > 0.5 ? 1 : 0;
          if (to === rig[key]) return;
          rig[key] = to;
          if (key !== 'sunrise') cut();
        },
      });
    } else {
      st = gsap.fromTo(rig, { [key]: 0 }, {
        [key]: 1, ease: 'none', immediateRender: false, scrollTrigger: { trigger, start, end, scrub: 0.45 },
      }).scrollTrigger;
    }
    if (key === 'flight') flight = st;
  }

  for (const id of SECTIONS) {
    ScrollTrigger.create({
      trigger: `#${id}`, start: 'top 55%', end: 'bottom 55%',
      onToggle: ({ isActive }) => isActive && useStore.getState().setSection(id),
    });
  }
  ScrollTrigger.create({
    trigger: '#top', start: 'top top', end: 'bottom 45%',
    onLeave: () => { rig.zoomTo = 1; rig.hover = null; },
  });
  ScrollTrigger.create({ trigger: '#register', start: 'top top', end: 'max', onUpdate: (st) => { rig.past = Math.max(0, st.scroll() - st.start); } });
  ScrollTrigger.create({
    trigger: '#timeline', start: 'top bottom', endTrigger: '#register', end: 'top top',
    onUpdate: ({ progress }) => setSoundDepth(progress),
  });
}

// ───────────────────────── start

export function startStory() {
  const { subscribe, getState } = useStore;
  const long = (seconds) => (rig.reduced ? 0.01 : seconds);

  const unsubscribe = subscribe((s, before) => {
    if (s.world !== before.world) {
      if (rig.reduced) cut();
      for (const id of ORDER) {
        gsap.to(rig.worlds[id], { stage: id === s.world ? 1 : 0, duration: long(1.7), ease: 'power2.inOut', overwrite: 'auto' });
      }
      rig.zoomTo = 1;
    }
    if (s.site !== before.site && s.site) faceSite(s);
    if (s.system !== before.system) {
      rig.partTo = SHIP.systems.findIndex((p) => p.id === s.system);
      gsap.to(rig, { part: rig.partTo, duration: long(1.3), ease: 'power2.inOut', overwrite: 'auto' });
    }
  });

  const media = gsap.matchMedia();
  media.add({ calm: '(prefers-reduced-motion: reduce)', free: '(prefers-reduced-motion: no-preference)' }, ({ conditions }) => {
    rig.reduced = conditions.calm;
    scrollStory(conditions.calm);
  });

  const point = (e) => {
    if (e.pointerType !== 'mouse') return;
    rig.pxTo = (e.clientX / window.innerWidth) * 2 - 1;
    rig.pyTo = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', point, { passive: true });

  // Without WebGL nobody else measures the window.
  const flat = () => { if (!getState().webgl) relayout(document.documentElement.clientWidth, window.innerHeight); };
  window.addEventListener('resize', flat);

  // Sections change height when fonts arrive or a card opens; scroll positions have to follow.
  // Not while the page is gliding somewhere, though: a refresh would stop it half-way.
  let queued;
  const tidy = () => { if (ScrollTrigger.isScrolling()) queued = setTimeout(tidy, 160); else ScrollTrigger.refresh(); };
  const grow = new ResizeObserver(() => { clearTimeout(queued); queued = setTimeout(tidy, 120); });
  grow.observe(document.querySelector('main'));

  let over = false;
  measureType().then(() => { if (!over && rig.hero) relayout(); });

  return () => {
    over = true;
    unsubscribe(); media.revert(); grow.disconnect(); clearTimeout(queued);
    window.removeEventListener('pointermove', point);
    window.removeEventListener('resize', flat);
  };
}
