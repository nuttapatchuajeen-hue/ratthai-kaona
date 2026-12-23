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
        .replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON; varying mat3 vTurn;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vO = position; vON = normal;
          vTurn = mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix) / length(instanceMatrix[0].xyz);`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vO; varying vec3 vON; varying mat3 vTurn; uniform sampler2D tRock;
          float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          // Slope of smooth noise at a point, worked out exactly so the relief stays clean at any resolution.
          vec3 slope(vec3 x){
            vec3 i = floor(x), f = fract(x);
            vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
            float a = h31(i), b = h31(i + vec3(1,0,0)), c = h31(i + vec3(0,1,0)), d = h31(i + vec3(1,1,0));
            float e = h31(i + vec3(0,0,1)), g = h31(i + vec3(1,0,1)), h = h31(i + vec3(0,1,1)), k = h31(i + vec3(1,1,1));
            float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = b + c + e - a - d - g - h + k;
            return du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y);
          }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 w = pow(abs(normalize(vON)), vec3(4.0)); w /= w.x + w.y + w.z;
          float r1 = texture2D(tRock, vO.yz * 0.36).r * w.x + texture2D(tRock, vO.xz * 0.36).r * w.y + texture2D(tRock, vO.xy * 0.36).r * w.z;
          float r2 = texture2D(tRock, vO.zy * 1.3 + 0.3).r * w.x + texture2D(tRock, vO.zx * 1.3 + 0.3).r * w.y + texture2D(tRock, vO.yx * 1.3 + 0.3).r * w.z;
          diffuseColor.rgb *= clamp(0.80 + (r1 - 0.33) * 3.0 + (r2 - 0.33) * 2.6, 0.18, 1.5); // the map is dark and flat, centred on 0.33`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { // small relief the mesh is too coarse for; each layer goes before it gets finer than a pixel
            float px = length(fwidth(vO));
            vec3 g = slope(vO * 6.0) * 0.30 + slope(vO * 15.0 + 7.0) * 0.34 * clamp(1.6 - 15.0 * px * 2.0, 0.0, 1.0);
            if (px < 0.024) g += slope(vO * 34.0 + 3.0) * 0.30 * clamp(1.6 - 34.0 * px * 2.0, 0.0, 1.0);
            vec3 nO = normalize(vON);
            normal = normalize(normal - vTurn * (g - dot(g, nO) * nO)); }`);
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
        // the big ones keep to the right of the route, because the text is on the left
        const a = near ? (rnd() - 0.5) * 2.7 : rnd() * Math.PI * 2;
        const scale = near ? 0.16 + Math.pow(rnd(), 2.6) * 0.85 : 0.03 + Math.pow(rnd(), 3) * 0.26;
        const r = (near ? 1.0 : Math.cos(a) < 0.15 ? 3.4 : 0.9) + scale * 1.5 + Math.pow(rnd(), near ? 1.5 : 0.8) * (near ? 7 : 17);
        items.push({
          p: new THREE.Vector3(P.x + Math.cos(a) * r * 1.25, P.y + Math.sin(a) * r * 0.72, P.z),
          scale,
          e: new THREE.Euler(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28),
          w: new THREE.Vector3((rnd() - 0.5) * 0.24, (rnd() - 0.5) * 0.24, (rnd() - 0.5) * 0.1).divideScalar(0.5 + scale * 2),
          tint: 0.7 + rnd() * 0.6, warm: rnd(),
        });
      }
      items.sort((a, b) => a.p.z - b.p.z); // the flight goes towards -z, so the last in the list are passed first
      const mesh = new THREE.InstancedMesh(rock(seed, detail), material, count);
      mesh.frustumCulled = false;
      const c = new THREE.Color();
      items.forEach((it, i) => mesh.setColorAt(i, c.setRGB(it.tint, it.tint * (0.94 + it.warm * 0.05), it.tint * (0.86 + it.warm * 0.14))));
      sets.push({ mesh, items });
    }
    return { sets, material };
  }, [small]);

  const spin = (t, z) => {
    for (const { mesh, items } of sets) {
      let ahead = items.length;
      while (ahead && items[ahead - 1].p.z - items[ahead - 1].scale * 1.5 > z) ahead--;
      mesh.count = ahead; // nothing to draw once the camera has gone past
      for (let i = 0; i < ahead; i++) {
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
