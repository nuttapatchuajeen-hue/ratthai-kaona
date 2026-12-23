import { create } from 'zustand';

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
  webgl: true,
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
  set,
}));
