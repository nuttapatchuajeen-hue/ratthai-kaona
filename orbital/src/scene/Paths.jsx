import { useMemo } from 'react';
import * as THREE from 'three';
import { WORLDS, EVENTS } from '../lib/data.js';
import { rig } from '../lib/rig.js';
import { DEG } from '../lib/geo.js';
import { lineGeometry, lineMaterial, dotsMaterial } from './lines.js';
import { flightPoint } from './poses.js';

function orbitPoints({ a, inc, node }, n = 220) {
  const q = new THREE.Quaternion()
    .setFromAxisAngle(new THREE.Vector3(0, 1, 0), node * DEG)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), inc * DEG));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(t) * a, 0, -Math.sin(t) * a).applyQuaternion(q);
  });
}

/** Paths around one world, plus a light for whatever is flying along each. */
export function OrbitPaths({ id }) {
  const set = useMemo(() => {
    const w = WORLDS[id];
    const items = w.orbits.map((o) => {
      const points = orbitPoints(o);
      const R = w.radiusKm;
      return {
        points,
        period: (2 * Math.PI * Math.sqrt(Math.pow(o.a * R, 3) / w.gm)) / 120, // seconds on the page
        phase: o.phase, loop: true,
        geometry: lineGeometry(points, true),
        material: lineMaterial({ base: 0.2, glow: 0.8, tail: 8, width: 1.1 }),
      };
    });
    for (const f of w.flybys ?? []) {
      const a = new THREE.Vector3(...f.from), b = new THREE.Vector3(...f.to);
      const points = Array.from({ length: 61 }, (_, i) => a.clone().lerp(b, i / 60));
      items.push({
        points, period: 7.5, phase: f.phase, loop: false,
        geometry: lineGeometry(points),
        material: lineMaterial({ base: 0.1, glow: 0.95, tail: 5, width: 1.1, loop: false }),
      });
    }
    const dots = new THREE.BufferGeometry();
    dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(items.length * 3), 3));
    return { items, dots, dotMat: dotsMaterial(8) };
  }, [id]);

  return (
    <group visible={false} ref={(g) => { rig.obj[`${id}Paths`] = g ? { group: g, ...set } : null; }}>
      {set.items.map((it, i) => (
        <mesh key={i} geometry={it.geometry} material={it.material} frustumCulled={false} renderOrder={5} />
      ))}
      <points geometry={set.dots} material={set.dotMat} frustumCulled={false} renderOrder={6} />
    </group>
  );
}

/** Kittiwake's route through the belt, with a ring at every stop on the timeline. */
export function Route() {
  const { line, lineMat, gates, gateMat } = useMemo(() => {
    const drop = new THREE.Vector3(0, -0.62, 0);
    const pts = Array.from({ length: 321 }, (_, i) => flightPoint(-0.12 + (i / 320) * 1.74, new THREE.Vector3()).add(drop));
    const lineMat = lineMaterial({ base: 0.34, glow: 0, loop: false, width: 1.3 });
    lineMat.uniforms.uFade.value.set(5, 42);
    const gateMat = lineMaterial({ base: 0.5, glow: 0, width: 1.1 });
    gateMat.uniforms.uFade.value.set(7, 26);
    const circle = Array.from({ length: 73 }, (_, i) => new THREE.Vector3(Math.cos((i / 72) * Math.PI * 2), Math.sin((i / 72) * Math.PI * 2), 0));
    const gates = EVENTS.map((_, i) => {
      const u = i / (EVENTS.length - 1);
      const p = flightPoint(u, new THREE.Vector3()).add(drop);
      const ahead = flightPoint(u + 0.01, new THREE.Vector3()).add(drop);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ahead.sub(p).normalize());
      return { p, q, geometry: lineGeometry(circle, true) };
    });
    return { line: lineGeometry(pts), lineMat, gates, gateMat };
  }, []);
  return (
    <group visible={false} ref={(g) => { rig.obj.route = g ? { group: g, lineMat, gateMat, gates } : null; }}>
      <mesh geometry={line} material={lineMat} frustumCulled={false} renderOrder={5} />
      {gates.map((g, i) => (
        <mesh key={i} geometry={g.geometry} material={gateMat} position={g.p} quaternion={g.q} scale={0.16} renderOrder={5} frustumCulled={false} />
      ))}
    </group>
  );
}
