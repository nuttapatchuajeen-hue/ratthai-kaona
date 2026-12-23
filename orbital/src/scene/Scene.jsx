// The canvas behind the page: puts the set together, loads it in order of importance,
// and keeps the resolution at something the visitor's graphics card can hold.
import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { rig } from '../lib/rig.js';
import { useStore } from '../lib/store.js';
import { ORDER } from '../lib/data.js';
import { Planet } from './Planet.jsx';
import { Backdrop, Sun } from './Backdrop.jsx';
import { OrbitPaths, Route } from './Paths.jsx';
import { Asteroids } from './Asteroids.jsx';
import { Ship } from './Ship.jsx';
import { Director } from './Director.jsx';
import { bakeAubade, bakeGalaxy } from './bake.js';

const MAX_DPR = 1.5;
const MIN_DPR = 0.75;
const CRAWL_DPR = 0.5; // under about twelve frames a second, any picture that moves beats a sharp one

// Decoding happens off the main thread, so the page keeps answering while the maps arrive.
const bitmaps = new THREE.ImageBitmapLoader().setOptions({
  imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none',
});

async function loadMap(gl, name, { wrapS = THREE.RepeatWrapping, wrapT = THREE.ClampToEdgeWrapping } = {}) {
  const image = await bitmaps.loadAsync(`${import.meta.env.BASE_URL}textures/${name}.jpg`);
  const map = new THREE.Texture(image);
  map.flipY = false; // already turned over while decoding
  map.wrapS = wrapS; map.wrapT = wrapT;
  map.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
  map.needsUpdate = true;
  gl.initTexture(map); // send it to the card now, not in the middle of a camera move
  return map;
}

/** Loads what the first view needs, plays the opening move, then fetches the rest. */
function Loader({ small }) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let gone = false, opening;
    const set = useStore.getState().set;
    const step = (progress) => { if (!gone) set({ progress }); };
    const lost = () => { if (!gone) set({ webgl: false }); }; // the canvas also drops its context when it is taken away
    gl.domElement.addEventListener('webglcontextlost', lost);

    (async () => {
      const galaxy = bakeGalaxy(gl);
      rig.obj.galaxy.uniforms.tMap.value = galaxy.texture;
      step(0.1);

      const size = small || gl.capabilities.maxTextureSize < 4096 ? '-2k' : '';
      let done = 0;
      const [day, pack, night] = await Promise.all(['day', 'pack', 'night'].map((kind) =>
        loadMap(gl, `earth-${kind}${size}`).then((map) => { step(0.1 + 0.2 * ++done); return map; })))
        .catch((error) => { if (!gone) set({ offline: true }); throw error; });
      if (gone) return;
      const earth = rig.obj.earth.uniforms;
      earth.tDay.value = day; earth.tPack.value = pack; earth.tNight.value = night;
      earth.uTexel.value = 1 / day.image.width;

      const map = bakeAubade(gl, small ? 1024 : 2048);
      const aubade = rig.obj.aubade.uniforms;
      aubade.tDay.value = map.day; aubade.tPack.value = map.pack; aubade.tNight.value = map.night;
      aubade.uTexel.value = 1 / map.target.width;
      step(0.85);

      // the three worlds and the sky first; ship and rocks follow once the page is open
      await Promise.all(ORDER.map((id) => gl.compileAsync(rig.obj[id].group, camera, scene)));
      if (gone) return;
      step(1);
      set({ ready: true });

      const settled = rig.reduced || window.scrollY > window.innerHeight * 0.4;
      if (settled) rig.intro = 1;
      else opening = gsap.to(rig, { intro: 1, duration: 3.4, ease: 'power2.inOut' });

      loadMap(gl, 'mars').then((m) => { if (!gone) rig.obj.mars.uniforms.tDay.value = m; }).catch(report);
      rig.obj.rockUniform ??= { value: null };
      loadMap(gl, 'rock', { wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping })
        .then((m) => { rig.obj.rockUniform.value = m; }).catch(report);

      // Lit materials are built for the lights that are on, so match what each will meet.
      const { sun } = rig.obj.lights;
      sun.castShadow = true;
      gl.compileAsync(rig.obj.ship.group, camera, scene);
      sun.castShadow = false;
      gl.compileAsync(rig.obj.belt.group, camera, scene);
      gl.compileAsync(rig.obj.route.group, camera, scene);
    })().catch((error) => { report(error); if (!gone) set({ webgl: false }); });

    return () => { gone = true; opening?.kill(); };
  }, [gl, scene, camera, small]);

  return null;
}

const report = (error) => console.error('ORBITAL could not load part of the scene:', error);

function Lights({ small }) {
  const sun = useRef(), bounce = useRef(), fill = useRef();
  useEffect(() => {
    rig.obj.lights = { sun: sun.current, bounce: bounce.current, fill: fill.current };
    const cam = sun.current.shadow.camera;
    cam.left = cam.bottom = -0.66; cam.right = cam.top = 0.66;
    cam.near = 1.6; cam.far = 4.4;
    cam.updateProjectionMatrix();
    return () => { rig.obj.lights = null; };
  }, []);
  const map = small ? 1024 : 2048;
  return (
    <>
      <directionalLight ref={sun} intensity={3.4} color={0xfff3e2} shadow-mapSize={[map, map]} shadow-bias={-0.0006} shadow-normalBias={0.0012} />
      <directionalLight ref={bounce} intensity={0.5} />
      <ambientLight ref={fill} intensity={0.1} color={0x9fc4e8} />
    </>
  );
}

/** Watches the frame time and trades sharpness for smoothness when the card cannot keep up. */
function Governor({ dpr, setDpr }) {
  const seen = useRef({ times: [], sum: 0, wait: 1, gaps: 0 });
  const restart = () => Object.assign(seen.current, { times: [], sum: 0, wait: 0.6 });
  useEffect(() => { restart(); }, [dpr]);
  useFrame((_, delta) => {
    const s = seen.current;
    s.gaps = delta > 0.5 ? s.gaps + 1 : 0; // one long gap: the tab was away. Several in a row: a very slow machine
    if (s.gaps === 1 || !useStore.getState().ready) { restart(); return; }
    if (s.wait > 0) { s.wait -= delta; return; }
    s.times.push(delta); s.sum += delta;
    if (s.sum < 0.9) return;
    // The slowest frames do not count: a single hitch, such as a map reaching the card, is not a slow card.
    const kept = s.times.sort((a, b) => a - b).slice(0, Math.ceil(s.times.length * 0.85));
    const ms = (kept.reduce((a, b) => a + b, 0) / kept.length) * 1000;
    s.times = []; s.sum = 0;
    const least = ms > 80 ? CRAWL_DPR : MIN_DPR;
    if (ms > 21 && dpr > least) setDpr(Math.max(least, dpr * (ms > 34 ? 0.72 : 0.86)));
  });
  return null;
}

/** If the scene breaks, the page carries on without its picture. */
class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error) { report(error); useStore.getState().set({ webgl: false }); }
  render() { return this.state.broken ? null : this.props.children; }
}

export const Scene = () => <Guard><Picture /></Guard>;

function Picture() {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, MAX_DPR));
  const small = useMemo(() => Math.min(window.innerWidth, window.innerHeight) < 700 && window.innerWidth < 1000, []);

  return (
    <Canvas
      className="stage"
      aria-hidden="true"
      dpr={dpr}
      shadows="percentage"
      gl={{ alpha: false, antialias: true, stencil: false, powerPreference: 'high-performance' }}
      camera={{ fov: 28, near: 0.02, far: 600, position: [0, 0, 6] }}
      resize={{ scroll: false, debounce: { scroll: 0, resize: 60 } }}
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false;
        gl.setClearColor(0x020611, 1);
      }}
    >
      <Backdrop small={small} />
      {ORDER.map((id) => <Planet key={id} id={id} />)}
      {ORDER.map((id) => <OrbitPaths key={id} id={id} />)}
      <Lights small={small} />
      <Ship />
      <Asteroids small={small} />
      <Route />
      <Sun />
      <Director />
      <Governor dpr={dpr} setDpr={setDpr} />
      <Loader small={small} />
    </Canvas>
  );
}
