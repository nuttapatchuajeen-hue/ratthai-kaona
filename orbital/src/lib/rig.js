// The instrument panel behind the page: numbers that change every frame.
// React never re-renders because of these. The Director (scene/Director.jsx) reads and writes them.
import { clamp } from './geo.js';

export const rig = {
  w: 1280, h: 720, scrollY: 0,
  banner: 0, // px at the top of the window that belong to somebody else (see src/website.js)
  reduced: false, coarse: false,
  px: 0, py: 0, // smoothed pointer, -1..1
  pxTo: 0, pyTo: 0,

  // 0 → 1 as each stage takes over from the one before it (driven by scroll)
  mission: 0, craft: 0, dest: 0, belt: 0, deep: 0,
  sunrise: 0, // progress while the mission text is being read
  flight: 0, // progress along the timeline
  past: 0, // px scrolled beyond the top of the last section

  intro: 0, // opening move
  dossier: 0, // 0 = headline, 1 = a site is open
  zoom: 1, zoomTo: 1,
  atmosphere: 1, orbits: 1, data: 1, // eased copies of the switches

  hover: null, // { x, y } while a mouse is over the disc
  disc: { x: 0, y: 0, r: 1 }, // where the hero planet is drawn, in px
  dragging: false,
  part: 3, partTo: 3, // index of the selected ship part, eased and wanted

  worlds: {
    earth: { stage: 1, lon: 0, lat: 0, vLon: 0, vLat: 0, bearing: 0, phase: 0, turnTo: null },
    mars: { stage: 0, lon: 0, lat: 0, vLon: 0, vLat: 0, bearing: 0, phase: 0, turnTo: null },
    aubade: { stage: 0, lon: 0, lat: 0, vLon: 0, vLat: 0, bearing: 0, phase: 0, turnTo: null },
  },

  hero: null, // result of heroLayout()
  columns: null, // { x: [3], y, px }: centres of the destination columns in page px, and Earth's radius there
  join: null, // { left, top }: where the registration text starts, in px from the window's edge and the section's top
  dom: {}, // elements the Director moves directly
  obj: {}, // three.js objects the Director moves directly
};

// Widths of the headline fragments in em (Jost 300, tracking .02em), measured once in the browser.
export const TYPE = { BEY: 1.79, ND: 1.42, UR: 1.21, RBIT: 1.83, ring: 0.37, gap: 0.07 };

/** On narrow or upright screens the planet goes above the text instead of beside it. */
export const isStacked = (w, h) => w < 900 || w / h < 1.2;

/** Moves a finished layout down, to start below something that lies across the top of the window. */
export const lower = (L, by) => ({
  ...L, cy: L.cy + by, textBottom: L.textBottom + by,
  slots: L.slots.map(({ x, y }) => ({ x, y: y + by })), arc: { ...L.arc, y: L.arc.y + by },
});

/**
 * Places the planet, the graduated ring and the three O's.
 * On wide screens the three O's sit on one circle around the planet, so the headline is an orbit.
 * `above` is the height of the paragraph over the headline there.
 */
export function heroLayout(w, h, above = 72) {
  const stacked = isStacked(w, h);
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
      stacked, m, cx, cy, r, ring, font,
      slots: [{ x: x1, y: y[0] }, { x: x1 - sag, y: y[1] }, { x: x1, y: y[2] }],
      slotR: font * ro,
      arc: { x: x1 - sag + R, y: y[1], r: R },
      textBottom: y[2] + font * 0.42,
    };
  }

  const m = clamp(w * 0.04, 28, 76);
  const cx = w * 0.662;
  const cy = h * 0.492;
  const corner = Math.hypot(w - m - 165 - cx, cy - 136) - 8; // the read-outs at the top right stay outside the ring
  const ring = Math.min(h * 0.352 * 1.13, w * 0.222 * 1.13, corner);
  const r = ring / 1.13;

  // Room for the headline: below the paragraph and the name over the first O, above the places and the bottom strip.
  const ceiling = 60 + 16 + above + 28;
  const floor = Math.max(h, 560) - 68 - (w < 1240 ? 132 : 66) - 14; // on narrower screens the places take two rows
  const rise = 0.40, drop = 0.42, step = 1.16; // of the first O above its centre, of the last line below it, and between lines, in em
  let font = Math.max(40, Math.min(h * 0.168, w * 0.105, (floor - ceiling) / (rise + 2 * step + drop)));
  const widths = [ND, UR, RBIT];
  let x, y, right, R;
  for (let i = 0; i < 60; i++) {
    // level with the planet if there is room, otherwise a little further along the circle
    const middle = clamp(cy, ceiling + font * (rise + step), floor - font * (drop + step));
    y = [middle - font * step, middle, middle + font * step];
    R = Math.hypot(cx - m - font * (BEY + gap + ro), cy - y[0]);
    x = y.map((v) => cx - Math.sqrt(R * R - (v - cy) * (v - cy)));
    right = x.map((v, k) => v + font * (ro + gap + widths[k]));
    const over = Math.max(...right.map((v, k) => {
      const off = Math.max(0, Math.abs(y[k] - cy) - font * 0.35);
      return v - (cx - Math.sqrt(Math.max(ring * ring - off * off, 0)));
    }));
    if (over < -w * 0.012) break;
    font *= 0.98;
  }
  return {
    stacked, m, cx, cy, r, ring, font,
    slots: x.map((v, k) => ({ x: v, y: y[k] })),
    slotR: font * ro,
    arc: { x: cx, y: cy, r: R },
    right, // where each line of the headline ends
    column: m + Math.min(w * 0.33, 440), // where the notes on a place end (same width as .dossier)
    textBottom: y[2] + font * drop,
  };
}
