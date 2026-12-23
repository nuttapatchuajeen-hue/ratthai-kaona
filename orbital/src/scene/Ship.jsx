import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rig } from '../lib/rig.js';
import { seeded } from '../lib/geo.js';

// Kittiwake, modelled in metres. +X is forward.
// Back to front: thrusters, reactor and shield, radiators, truss with tanks, habitat ring, antenna, bridge.

const TAU = Math.PI * 2;

/** Collects geometry per material so the finished ship is a handful of draw calls. */
class Kit {
  constructor() { this.bins = {}; }
  add(bin, geometry, matrix) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (matrix) g.applyMatrix4(matrix);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    (this.bins[bin] ??= []).push(g);
    return this;
  }
  build() { return Object.fromEntries(Object.entries(this.bins).map(([k, v]) => [k, mergeGeometries(v)])); }
}

const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** Cylinder or cone along X, from radius r0 (aft) to r1 (forward). */
const tube = (r0, r1, len, seg = 28, open = false) => new THREE.CylinderGeometry(r1, r0, len, seg, 1, open).rotateZ(-Math.PI / 2);
const lathe = (profile, seg = 40) => new THREE.LatheGeometry(profile.map(([r, x]) => new THREE.Vector2(r, x)), seg).rotateZ(-Math.PI / 2);

const X = new THREE.Vector3(0, 1, 0);
function strut(kit, bin, a, b, r, seg = 5) {
  const d = b.clone().sub(a), len = d.length();
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(X, d.normalize()), new THREE.Vector3(1, 1, 1));
  kit.add(bin, new THREE.CylinderGeometry(r, r, len, seg, 1, true), m);
}

function buildHull() {
  const kit = new Kit();
  const rnd = seeded(908);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ── truss
  const x0 = -42, x1 = 34, bay = 4, s = 1.5;
  const corners = [[s, s], [-s, s], [-s, -s], [s, -s]];
  for (const [y, z] of corners) kit.add('truss', tube(0.13, 0.13, x1 - x0, 6), at((x0 + x1) / 2, y, z));
  for (let x = x0; x <= x1; x += bay) {
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      strut(kit, 'truss', V(x, a[0], a[1]), V(x, b[0], b[1]), 0.08);
      if (x < x1) {
        const odd = (x / bay) % 2 !== 0;
        strut(kit, 'truss', V(x, ...(odd ? a : b)), V(Math.min(x + bay, x1), ...(odd ? b : a)), 0.06);
      }
    }
  }
  // cable runs and small equipment along the truss
  for (const [y, z, r] of [[0.5, 0, 0.16], [-0.35, 0.4, 0.12], [-0.3, -0.45, 0.2]]) kit.add('dark', tube(r, r, x1 - x0, 7), at((x0 + x1) / 2, y, z));
  for (let i = 0; i < 46; i++) {
    const side = Math.floor(rnd() * 4), x = -40 + rnd() * 70;
    if (x > -14.5 && x < 11) continue;
    const w = 0.5 + rnd() * 1.4, h = 0.3 + rnd() * 0.6, d = 0.5 + rnd() * 1.0;
    kit.add(rnd() > 0.35 ? 'hull' : 'foil', box(w, h, d), at(0, s + h / 2, (rnd() - 0.5) * 1.6).premultiply(new THREE.Matrix4().makeRotationX((side * Math.PI) / 2)).premultiply(at(x, 0, 0)));
  }

  // ── drive
  kit.add('hull', lathe([[0, -43.2], [2.6, -43.2], [3.1, -44], [3.4, -45.4], [3.4, -45.9], [0, -45.9]].map(([r, x]) => [r, x]), 40)); // shadow shield
  kit.add('dark', tube(1.7, 1.7, 5.2, 32), at(-48.6, 0, 0)); // reactor
  for (let i = 0; i < 10; i++) kit.add('hull', box(4.6, 0.12, 0.5), at(0, 0, 0).multiply(new THREE.Matrix4().makeRotationX((i / 10) * TAU)).multiply(at(-48.6, 1.95, 0)));
  for (const x of [-46.4, -48.6, -50.8]) kit.add('hull', new THREE.TorusGeometry(1.78, 0.14, 8, 40).rotateY(Math.PI / 2), at(x, 0, 0));
  kit.add('hull', tube(3.5, 3.1, 0.7, 40), at(-51.7, 0, 0)); // thruster plate
  const nozzles = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * TAU) * 2.25, Math.sin((i / 6) * TAU) * 2.25])];
  for (const [y, z] of nozzles) {
    kit.add('dark', new THREE.CylinderGeometry(0.62, 0.92, 1.7, 26, 1, true).rotateZ(-Math.PI / 2), at(-52.9, y, z));
    kit.add('dark', new THREE.CylinderGeometry(0.9, 0.6, 1.66, 26, 1, true).rotateZ(Math.PI / 2), at(-52.9, y, z));
    kit.add('hull', new THREE.TorusGeometry(0.92, 0.07, 8, 28).rotateY(Math.PI / 2), at(-53.75, y, z));
    kit.add('ion', new THREE.CircleGeometry(0.74, 26).rotateY(-Math.PI / 2), at(-53.2, y, z));
  }

  // ── radiators: four blades that widen towards the front, inside the shield's shadow
  const blade = new THREE.Shape([new THREE.Vector2(-41, 2.3), new THREE.Vector2(-41, 5.4), new THREE.Vector2(-17, 14.2), new THREE.Vector2(-17, 2.3)]);
  const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06);
  for (let i = 0; i < 4; i++) {
    const turn = new THREE.Matrix4().makeRotationX(Math.PI / 4 + (i * Math.PI) / 2);
    kit.add('radiator', bladeGeo.clone(), turn);
    const edge = (a, b, r) => strut(kit, 'truss', V(a[0], a[1], 0).applyMatrix4(turn), V(b[0], b[1], 0).applyMatrix4(turn), r, 6);
    edge([-41, 5.4], [-17, 14.2], 0.13); edge([-41, 2.3], [-41, 5.4], 0.13); edge([-17, 2.3], [-17, 14.2], 0.13); edge([-41, 2.3], [-17, 2.3], 0.2);
    for (let k = 1; k < 8; k++) { const x = -41 + k * 3; edge([x, 2.3], [x, 5.4 + (8.8 * k) / 8], 0.05); }
  }

  // ── tanks: two rings of four
  const cap = 2.2, mid = 2.0;
  for (const x of [-9.6, -1.6 + 4]) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4 * (x > 0 ? 0 : 0);
      const y = Math.cos(a) * 4.35, z = Math.sin(a) * 4.35;
      kit.add('hull', new THREE.CapsuleGeometry(cap, mid + 3.4, 14, 32).rotateZ(Math.PI / 2), at(x, y, z));
      for (const o of [-2.4, 0, 2.4]) kit.add('foil', tube(cap + 0.06, cap + 0.06, 0.5, 34), at(x + o, y, z));
      for (const o of [-2.4, 2.4]) strut(kit, 'truss', V(x + o, y * 0.62, z * 0.62), V(x + o, Math.cos(a) * 1.5, Math.sin(a) * 1.5), 0.14);
      strut(kit, 'dark', V(x - 5.4, y * 0.98, z * 0.98), V(x - 6.2, Math.cos(a) * 1.3, Math.sin(a) * 1.3), 0.11);
    }
  }

  // ── bearing housing for the ring
  kit.add('hull', tube(3.0, 3.0, 2.2, 44), at(16.6, 0, 0));
  kit.add('foil', tube(2.5, 2.5, 1.2, 40), at(14.9, 0, 0));
  kit.add('hull', tube(3.0, 2.4, 2.2, 44), at(27.2, 0, 0));

  // ── bridge and docking port
  kit.add('hull', tube(2.3, 2.3, 9.5, 44), at(37.4, 0, 0));
  kit.add('foil', tube(2.36, 2.36, 0.9, 44), at(33.4, 0, 0));
  kit.add('foil', tube(2.36, 2.36, 0.35, 44), at(38.6, 0, 0));
  kit.add('hull', tube(2.3, 1.55, 1.9, 44), at(43.1, 0, 0));
  kit.add('dark', tube(1.2, 1.2, 1.2, 36), at(44.4, 0, 0));
  kit.add('hull', new THREE.TorusGeometry(1.24, 0.13, 10, 40).rotateY(Math.PI / 2), at(45, 0, 0));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    kit.add('window', box(0.55, 0.05, 0.34), new THREE.Matrix4().makeRotationX(a).multiply(at(41.4, 2.31, 0)));
    if (i % 2) kit.add('window', box(0.3, 0.05, 0.3), new THREE.Matrix4().makeRotationX(a).multiply(at(36.2, 2.31, 0)));
  }
  for (let i = 0; i < 4; i++) { // attitude jets
    const turn = new THREE.Matrix4().makeRotationX(Math.PI / 4 + (i * Math.PI) / 2);
    kit.add('hull', box(1.1, 0.6, 0.9), turn.clone().multiply(at(35, 2.55, 0)));
    kit.add('dark', new THREE.ConeGeometry(0.2, 0.45, 12, 1, true).rotateZ(Math.PI / 2), turn.clone().multiply(at(35.7, 2.7, 0)));
    kit.add('dark', new THREE.ConeGeometry(0.2, 0.45, 12, 1, true).rotateZ(-Math.PI / 2), turn.clone().multiply(at(34.3, 2.7, 0)));
  }
  return kit.build();
}

function buildRing() {
  const kit = new Kit();
  const R = 26, r = 2.35; // floor sits 28 m out
  const rings = 96;
  const pts = Array.from({ length: rings }, (_, i) => i);
  kit.add('hull', new THREE.TorusGeometry(R, r, 20, 168).rotateY(Math.PI / 2));
  for (let i = 0; i < 24; i++) { // module joints
    const a = (i / 24) * TAU;
    const m = new THREE.Matrix4().makeRotationX(a);
    kit.add(i % 6 === 0 ? 'foil' : 'hull', new THREE.TorusGeometry(r + 0.05, 0.13, 6, 30).rotateX(Math.PI / 2), m.clone().multiply(at(0, 0, R)));
    kit.add('hull', box(1.5, 1.3, 0.5), m.clone().multiply(at(0, R * Math.sin(0.13), R * Math.cos(0.13) - r - 0.1, -0.13)));
  }
  for (const i of pts) { // windows on both faces
    const a = ((i + 0.5) / rings) * TAU;
    if (i % 12 === 0 || i % 12 === 11) continue;
    const m = new THREE.Matrix4().makeRotationX(a);
    for (const side of [-1, 1]) {
      kit.add('window', box(0.06, 0.62, 0.34), m.clone().multiply(at(side * (r * 0.985), 0, R + 0.35)));
    }
  }
  kit.add('hull', tube(3.35, 3.35, 5.2, 48)); // hub
  kit.add('foil', tube(3.42, 3.42, 0.7, 48), at(1.6, 0, 0));
  kit.add('foil', tube(3.42, 3.42, 0.7, 48), at(-1.6, 0, 0));
  for (let i = 0; i < 4; i++) { // spokes, with cables bracing them
    const m = new THREE.Matrix4().makeRotationX((i / 4) * TAU);
    kit.add('hull', new THREE.CylinderGeometry(0.95, 0.95, R - r - 3, 22).translate(0, (R - r + 3) / 2, 0), m);
    kit.add('foil', new THREE.CylinderGeometry(1.25, 1.25, 1.2, 22).translate(0, 4.4, 0), m);
    kit.add('hull', new THREE.CylinderGeometry(1.7, 1.1, 2.0, 22).translate(0, R - r - 0.6, 0), m);
    const tip = new THREE.Vector3(0, R - r, 0).applyMatrix4(m);
    const mid = new THREE.Vector3(0, Math.cos(Math.PI / 4) * (R - r), Math.sin(Math.PI / 4) * (R - r)).applyMatrix4(m);
    for (const x of [-2.2, 2.2]) {
      strut(kit, 'truss', new THREE.Vector3(x, 0, 0).add(mid.clone().normalize().multiplyScalar(3.2)), mid, 0.05, 4);
      strut(kit, 'truss', new THREE.Vector3(x, 0, 0).add(tip.clone().normalize().multiplyScalar(3.2)), tip.clone().setX(x * 0.4), 0.05, 4);
    }
  }
  return kit.build();
}

function buildDish() {
  const kit = new Kit();
  const D = 3.5, f = 0.12;
  const curve = Array.from({ length: 15 }, (_, i) => { const r = (i / 14) * D; return [r, f * r * r]; });
  kit.add('hull', lathe(curve, 52));
  kit.add('hull', lathe([...curve].reverse().map(([r, x]) => [r, x - 0.09]), 52));
  kit.add('hull', new THREE.TorusGeometry(D, 0.07, 8, 60).rotateY(Math.PI / 2), at(f * D * D, 0, 0));
  kit.add('dark', tube(0.34, 0.2, 0.7, 18), at(2.1, 0, 0));
  kit.add('foil', tube(0.8, 0.6, 1.0, 20), at(-0.5, 0, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    strut(kit, 'truss', new THREE.Vector3(f * 2.6 * 2.6, Math.cos(a) * 2.6, Math.sin(a) * 2.6), new THREE.Vector3(2.2, Math.cos(a) * 0.2, Math.sin(a) * 0.2), 0.05);
  }
  return kit.build();
}

function panelled(params, { lines = 0.2, grain = 0.12, crinkle = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial(params);
  // three.js tells shaders apart by the text of onBeforeCompile, which is the same for every panelled material
  m.customProgramCacheKey = () => `panelled ${lines} ${grain} ${crinkle}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vO;
        float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        { float fw = max(length(fwidth(vO)), 1e-3);
          float ang = atan(vO.z, vO.y) * 8.0 / 3.14159;
          vec2 g = abs(fract(vec2(vO.x * 0.5, ang)) - 0.5);
          float ln = max(smoothstep(0.5 - 0.035 - fw * 0.5, 0.5, g.x), smoothstep(0.5 - 0.02 - fw * 0.4, 0.5, g.y));
          float plate = h31(vec3(floor(vO.x * 0.5), floor(ang), 3.0));
          diffuseColor.rgb *= 1.0 - ${lines.toFixed(3)} * ln * exp(-fw * 1.5) - ${grain.toFixed(3)} * (plate * 0.8 + vn(vO * 1.7) * 0.6 - 0.4); }`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        ${crinkle ? `normal = normalize(normal + (vec3(vn(vO * 4.0), vn(vO * 4.0 + 9.0), vn(vO * 4.0 + 21.0)) - 0.5) * ${crinkle.toFixed(2)});` : ''}`);
  };
  return m;
}

function radiatorMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.62, metalness: 0.2 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vO;')
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        { float r = length(vO.yz);
          float hot = exp(-(r - 2.3) * 0.26) * smoothstep(-15.0, -40.0, vO.x);
          float pipe = 0.55 + 0.45 * smoothstep(0.32, 0.5, abs(fract(r * 1.15) - 0.5));
          totalEmissiveRadiance += vec3(1.0, 0.17, 0.035) * hot * pipe * 0.85; }`);
  };
  return m;
}

export function Ship() {
  const kit = useMemo(() => {
    const mats = {
      hull: panelled({ color: 0xd4d7d9, roughness: 0.6, metalness: 0.06 }, { lines: 0.24, grain: 0.05 }),
      foil: panelled({ color: 0xb98a3c, roughness: 0.36, metalness: 0.55 }, { lines: 0.05, grain: 0.18, crinkle: 0.55 }),
      truss: new THREE.MeshStandardMaterial({ color: 0x8d949b, roughness: 0.5, metalness: 0.35 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.55, metalness: 0.4 }),
      radiator: radiatorMaterial(),
      window: new THREE.MeshStandardMaterial({ color: 0x0a0c10, emissive: 0xffd9a0, emissiveIntensity: 1.25, roughness: 0.3 }),
      ion: new THREE.MeshBasicMaterial({ color: 0x8fdcff, toneMapped: false }),
    };
    return { mats, hull: buildHull(), ring: buildRing(), dish: buildDish() };
  }, []);

  const meshes = (geos) => Object.entries(geos).map(([bin, g]) => (
    <mesh key={bin} geometry={g} material={kit.mats[bin]} castShadow={bin !== 'ion' && bin !== 'window'} receiveShadow={bin !== 'ion' && bin !== 'window'} />
  ));

  return (
    <group visible={false} ref={(g) => { rig.obj.ship = g ? { ...rig.obj.ship, group: g } : null; }}>
      {meshes(kit.hull)}
      <group position={[22, 0, 0]} ref={(g) => { if (g) rig.obj.shipRing = g; }}>{meshes(kit.ring)}</group>
      {/* antenna on its boom */}
      <group position={[31.5, 0, 0]}>
        <mesh material={kit.mats.truss} position={[0, 4.4, 0]} castShadow><cylinderGeometry args={[0.16, 0.16, 6, 8]} /></mesh>
        <mesh material={kit.mats.dark} position={[0, 7.3, 0]} castShadow><sphereGeometry args={[0.55, 20, 14]} /></mesh>
        <group position={[0, 8.1, 0]} rotation={[0.35, 0.5, 0.85]} ref={(g) => { if (g) rig.obj.shipDish = g; }}>{meshes(kit.dish)}</group>
      </group>
    </group>
  );
}

// Points the callout line attaches to, in metres
export const SHIP_ANCHORS = {
  drive: [-49, 1.9, 0],
  radiators: [-24, 8.2, 8.2],
  tanks: [2.4, 6.3, 0],
  ring: [22, 26, 0],
  antenna: [32.5, 9.8, 0.6],
};
