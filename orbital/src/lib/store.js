import { create } from 'zustand';

/** Asks the browser for a WebGL 2 drawing surface and hands it straight back. */
export function canDraw() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}

/** Anything that changes what is written on the page. Per-frame numbers live in rig.js instead. */
export const useStore = create((set, get) => ({
  world: 'earth',
  site: null, // id of the open site on the current world
  system: 'ring', // selected part of the ship
  event: 0, // timeline stop
  section: 'top',
  show: { atmosphere: true, orbits: true, data: true, spin: true },
  sound: false,
  ready: false, // first world is on screen
  progress: 0,
  zoomed: false,
  webgl: canDraw(), // false when the browser cannot draw the scene, or stopped drawing it
  attempt: 0, // counts restarts of the scene
  refused: false, // a restart was tried and there is still no WebGL
  offline: false, // the scene stopped because its maps did not download
  stacked: false,
  hello: null, // time the hello was sent, ms
  setWorld: (world) => {
    if (world === get().world) return;
    set({ world, site: null });
  },
  setSite: (site) => set({ site }),
  setSystem: (system) => set({ system }),
  setEvent: (event) => { if (event !== get().event) set({ event }); },
  setSection: (section) => { if (section !== get().section) set({ section }); },
  toggle: (key) => set((s) => ({ show: { ...s.show, [key]: !s.show[key] } })),
  retry: () => set((s) => (canDraw()
    ? { webgl: true, refused: false, offline: false, ready: false, progress: 0, attempt: s.attempt + 1 }
    : { refused: true })),
  set,
}));
