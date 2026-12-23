// The instrument panel behind the page: numbers that change every frame.
// React never re-renders because of these. The Director (scene/Director.jsx) reads and writes them.
import { clamp } from './geo.js';

export const rig = {
  w: 1280, h: 720, scrollY: 0,
  reduced: false, coarse: false,
  px: 0, py: 0, // smoothed pointer, -1..1
  pxTo: 0, pyTo: 0,

  // 0 → 1 as each stage takes over from the one before it (driven by scroll)
  mission: 0, craft: 0, dest: 0, belt: 0, deep: 0,
  sunrise: 0, // progress while the mission text is being read
  flight: 0, // progress along the timeline

  intro: 0, // opening move
  dossier: 0, // 0 = headline, 1 = a site is open
  zoom: 1, zoomTo: 1,
  atmosphere: 1, orbits: 1, data: 1, // eased copies of the switches

  hover: null, // { x, y } while a mouse is over the disc
  dragging: false,
  part: 3, // eased index of the selected ship part

  worlds: {
    earth: { stage: 1, lon: 0, lat: 0, vLon: 0, vLat: 0, bearing: 0, phase: 0, turnTo: null },
    mars: { stage: 0, lon: 0, lat: 0, vLon: 0, vLat: 0, bearing: 0, phase: 0, turnTo: null },
    aubade: { stage: 0, lon: 0, lat: 0, vLon: 0, vLat: 0, bearing: 0, phase: 0, turnTo: null },
  },

  hero: null, // result of heroLayout()
  columns: null, // centre of each destination column in px, measured from the page
  dom: {}, // elements the Director moves directly
  obj: {}, // three.js objects the Director moves directly
};

// Widths of the headline fragments in em (Jost 300, tracking .02em), measured once in the browser.
export const TYPE = { BEY: 1.79, ND: 1.42, UR: 1.21, RBIT: 1.83, ring: 0.37, gap: 0.07 };

/**
 * Places the planet, the graduated ring and the three O's.
 * On wide screens the three O's sit on one circle around the planet, so the headline is an orbit.
 */
export function heroLayout(w, h) {
  const stacked = w < 900 || w / h < 1.2;
  const { BEY, ND, UR, RBIT, ring: ro, gap } = TYPE;

  if (stacked) {
    const m = w < 480 ? 20 : 40;
    const nav = 60;
    const r = Math.min(w * 0.36, h * 0.185);
    const ring = r * 1.13;
    const cx = w * 0.5;
    const cy = nav + ring + h * 0.02;
    const font = Math.min((w - 2 * m) / (BEY + 2 * ro + 2 * gap + RBIT + 0.02), h * 0.115);
    const lh = font * 0.98;
    const top = cy + ring + h * 0.035 + font * 0.36;
    const x1 = m + font * (BEY + gap + ro);
    const sag = font * 0.13;
    const y = [top, top + lh, top + 2 * lh];
    const R = (lh * lh + sag * sag) / (2 * sag);
    return {
      stacked, m, cx, cy, r, ring, font, lh,
      slots: [{ x: x1, y: y[0] }, { x: x1 - sag, y: y[1] }, { x: x1, y: y[2] }],
      slotR: font * ro,
      arc: { x: x1 - sag + R, y: y[1], r: R },
      textBottom: y[2] + font * 0.42,
    };
  }

  const m = clamp(w * 0.04, 28, 76);
  const r = Math.min(h * 0.352, w * 0.222);
  const ring = r * 1.13;
  const cx = w * 0.662;
  const cy = h * 0.492;
  let font = Math.min(h * 0.168, w * 0.105);
  let x1, x2, R, lh;
  for (let i = 0; i < 60; i++) {
    lh = font * 1.16;
    x1 = m + font * (BEY + gap + ro);
    R = Math.hypot(cx - x1, lh);
    x2 = cx - R;
    const half = Math.sqrt(Math.max(ring * ring - Math.pow(lh - font * 0.35, 2), 0));
    const right = Math.max(
      x1 + font * (ro + gap + RBIT) - (cx - half),
      x1 + font * (ro + gap + ND) - (cx - half),
      x2 + font * (ro + gap + UR) - (cx - ring),
    );
    if (right < -w * 0.012) break;
    font *= 0.98;
  }
  return {
    stacked, m, cx, cy, r, ring, font, lh,
    slots: [{ x: x1, y: cy - lh }, { x: x2, y: cy }, { x: x1, y: cy + lh }],
    slotR: font * ro,
    arc: { x: cx, y: cy, r: R },
    textBottom: cy + lh + font * 0.42,
  };
}
