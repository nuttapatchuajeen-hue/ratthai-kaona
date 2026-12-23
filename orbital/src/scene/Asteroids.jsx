import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rig } from '../lib/rig.js';
import { seeded } from '../lib/geo.js';
import { flightPoint } from './poses.js';

// Cheap smooth noise for shaping the rocks
function makeNoise(rnd) {
  const waves = Array.from({ length: 22 }, (_, i) => {
    const f = 0.9 + i * 0.42;
    return { x: (rnd() - 0.5) * 2 * f, y: (rnd() - 0.5) * 2 * f, z: (rnd() - 0.5) * 2 * f, p: rnd() * 6.28, a: 0.30 / Math.pow(f, 1.25) };
  });
  return (v) => waves.reduce((s, w) => s + w.a * Math.sin(v.x * w.x * 2 + v.y * w.y * 2 + v.z * w.z * 2 + w.p), 0);
}

function rock(seed, detail) {
  const rnd = seeded(seed);
  const noise = makeNoise(rnd);
  const pits = Array.from({ length: 15 }, () => {
    const y = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - y * y);
    return { d: new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)), r: 0.12 + Math.pow(rnd(), 2.2) * 0.55 };
  });
  const stretch = new THREE.Vector3(1, 0.62 + rnd() * 0.24, 0.66 + rnd() * 0.24);
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 1 + noise(v) * 0.42;
    for (const c of pits) {
      const x = Math.acos(Math.min(1, v.dot(c.d))) / c.r;
      if (x < 1.35) h -= c.r * 0.30 * (x < 1 ? (1 - x * x) : -0.32 * (1.35 - x)); // bowl with a raised lip
    }
    v.multiplyScalar(h).multiply(stretch);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3();

export function Asteroids({ small }) {
  const { sets, material } = useMemo(() => {
    const rnd = seeded(47);
    const material = new THREE.MeshStandardMaterial({ color: 0x9a8f86, roughness: 1, metalness: 0 });
    material.onBeforeCompile = (s) => {
      s.uniforms.tRock = rig.obj.rockUniform ??= { value: null };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON; uniform sampler2D tRock;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 w = pow(abs(normalize(vON)), vec3(4.0)); w /= w.x + w.y + w.z;
          float r1 = texture2D(tRock, vO.yz * 0.36).r * w.x + texture2D(tRock, vO.xz * 0.36).r * w.y + texture2D(tRock, vO.xy * 0.36).r * w.z;
          float r2 = texture2D(tRock, vO.zy * 1.3 + 0.3).r * w.x + texture2D(tRock, vO.zx * 1.3 + 0.3).r * w.y + texture2D(tRock, vO.yx * 1.3 + 0.3).r * w.z;
          diffuseColor.rgb *= 0.34 + r1 * 0.75 + r2 * 0.65;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float hgt = (r1 + r2 * 0.6) * 0.05;
            vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
            vec3 rx = cross(py, normal), ry = cross(normal, px);
            float det = dot(px, rx);
            vec3 gr = sign(det) * (dFdx(hgt) * rx + dFdy(hgt) * ry);
            normal = normalize(abs(det) * normal - gr * length(px) * 26.0); }`);
    };

    const sets = [];
    const groups = small
      ? [[11, 12, 10], [23, 12, 10], [5, 5, 60], [71, 5, 60]]
      : [[11, 18, 18], [23, 18, 18], [37, 18, 16], [5, 6, 95], [71, 6, 95], [90, 6, 90]];
    for (const [seed, detail, count] of groups) {
      const near = detail > 8;
      const items = [];
      while (items.length < count) {
        // densest in the middle of the flight, thinning out at both ends
        const g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
        const u = 0.52 + g * 0.15;
        if (u < 0.12 || u > 0.86) continue;
        flightPoint(u, P);
        const a = rnd() * Math.PI * 2;
        const scale = near ? 0.16 + Math.pow(rnd(), 2.6) * 0.85 : 0.03 + Math.pow(rnd(), 3) * 0.26;
        const r = (near ? 1.0 : 0.9) + scale * 1.5 + Math.pow(rnd(), near ? 1.5 : 0.8) * (near ? 7 : 17);
        items.push({
          p: new THREE.Vector3(P.x + Math.cos(a) * r * 1.25, P.y + Math.sin(a) * r * 0.72, P.z),
          scale,
          e: new THREE.Euler(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28),
          w: new THREE.Vector3((rnd() - 0.5) * 0.24, (rnd() - 0.5) * 0.24, (rnd() - 0.5) * 0.1).divideScalar(0.5 + scale * 2),
          tint: 0.7 + rnd() * 0.6, warm: rnd(),
        });
      }
      const mesh = new THREE.InstancedMesh(rock(seed, detail), material, count);
      mesh.frustumCulled = false;
      const c = new THREE.Color();
      items.forEach((it, i) => mesh.setColorAt(i, c.setRGB(it.tint, it.tint * (0.94 + it.warm * 0.05), it.tint * (0.86 + it.warm * 0.14))));
      sets.push({ mesh, items });
    }
    return { sets, material };
  }, [small]);

  const spin = (t) => {
    for (const { mesh, items } of sets) {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        E.set(it.e.x + it.w.x * t, it.e.y + it.w.y * t, it.e.z + it.w.z * t);
        M.compose(it.p, Q.setFromEuler(E), S.setScalar(it.scale));
        mesh.setMatrixAt(i, M);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };

  return (
    <group visible={false} ref={(g) => { rig.obj.belt = g ? { group: g, spin, material } : null; }}>
      {sets.map((s, i) => <primitive key={i} object={s.mesh} />)}
    </group>
  );
}
