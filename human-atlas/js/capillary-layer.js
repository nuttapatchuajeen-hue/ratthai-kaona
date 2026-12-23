/* ═══════════════════════════════════════════════════════════════════════════
   capillary-layer.js — เลเยอร์เส้นเลือดฝอยทั่วร่างกาย (แบบจำลอง ขยายใหญ่กว่าจริง ~50-100 เท่า)
   • อวัยวะ  = เส้นเดินไปตามผิวของโมเดลจริง
   • แขน ขา ศีรษะ ลำตัว = เส้นเชื่อมจากหลอดเลือดแดงจริงไปหาหลอดเลือดดำจริงที่อยู่ใกล้กัน
   สีแดง → ม่วง → น้ำเงิน ตามทิศการไหล
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';

const RED = [1.0, 0.13, 0.20], MID = [0.62, 0.16, 0.50], BLUE = [0.12, 0.32, 1.0];

/* [label, source part names, strands, strand length (m)] */
const ORGANS = [
  ['Capillaries of small intestine', /^(jejunum|ileum|duodenum)$/i, 340, 0.030],
  ['Capillaries of large intestine', /^(ascending|transverse|descending) colon$/i, 260, 0.034],
  ['Capillaries of rectum', /^rectum & anal canal$/i, 40, 0.030],
  ['Capillaries of stomach', /^stomach$/i, 110, 0.040],
  ['Capillaries of liver surface', /^liver$/i, 150, 0.045],
  ['Capillaries of kidneys', /^kidney\.[lr]$/i, 90, 0.030],
  ['Capillaries of pancreas', /^pancreas$/i, 40, 0.022],
  ['Capillaries of thyroid', /^thyroid gland$/i, 34, 0.016],
  ['Capillaries of uterus', /^(fundus|body|anterior wall|posterior wall|isthmus|cornua) of uterus$/i, 150, 0.018],
  ['Capillaries of ovaries', /^ovary\.[lr]$/i, 34, 0.014]
];
const REGIONS = [
  ['Capillaries of lower limbs', 1100], ['Capillaries of upper limbs', 850],
  ['Capillaries of head & neck', 520], ['Capillaries of trunk wall', 280]
];

/* Hands control back to the page whenever ~40 ms of work has been done, so building never freezes it */
let sliceStart = 0;
async function breathe() {
  if (performance.now() - sliceStart < 40) return;
  await new Promise(r => setTimeout(r, 0));
  sliceStart = performance.now();
}

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Collects many thin three-sided tubes into one geometry (one draw call per bed) */
class Strands {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; }
  add(points, radius, seg, u0 = 0, u1 = 1) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const p = new THREE.Vector3(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
    const base = this.pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const f = i / seg;
      curve.getPoint(f, p); curve.getTangent(f, t);
      if (i === 0) a.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0);
      a.addScaledVector(t, -a.dot(t));
      if (a.lengthSq() < 1e-8) a.set(t.y, t.z, t.x).addScaledVector(t, -(t.x * t.y + t.y * t.z + t.z * t.x));
      a.normalize(); b.crossVectors(t, a);
      const u = u0 + (u1 - u0) * f, c0 = u < 0.5 ? RED : MID, c1 = u < 0.5 ? MID : BLUE, k = u < 0.5 ? u * 2 : u * 2 - 1;
      const r = radius * (1.25 - 0.5 * Math.sin(Math.PI * u)); // finest in the middle, where exchange happens
      for (let j = 0; j < 3; j++) {
        const q = j * Math.PI * 2 / 3;
        n.copy(a).multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q));
        this.pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
        this.nor.push(n.x, n.y, n.z);
        this.col.push(c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k);
      }
      if (i < seg) for (let j = 0; j < 3; j++) {
        const A = base + i * 3 + j, B = base + i * 3 + (j + 1) % 3;
        this.idx.push(A, B, A + 3, B, B + 3, A + 3);
      }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

/* Vertices of a part in body coordinates (floor at y = 0), independent of the current explode state */
function eachVertex(part, isProc, yOffset, fn) {
  part.meshes.forEach(m => {
    m.updateMatrix();
    const mat = m.matrix.clone();
    if (!isProc(part)) mat.premultiply(new THREE.Matrix4().makeTranslation(0, yOffset, 0));
    fn(m.userData.sexGeo ? m.userData.sexGeo.male : m.geometry, mat);
  });
}

/* Strands that crawl along the edges of the organ's own mesh */
async function organStrands(parts, ctx, count, length, rnd) {
  const P = [], N = [], near = [], ids = new Map();
  for (const part of parts) { await breathe(); eachVertex(part, ctx.isProc, ctx.yOffset, (geo, mat) => {
    const a = geo.attributes.position, map = new Uint32Array(a.count), v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(mat);
      const key = `${Math.round(v.x * 5e3)},${Math.round(v.y * 5e3)},${Math.round(v.z * 5e3)}`; // weld seams
      let id = ids.get(key);
      if (id === undefined) { id = P.length; ids.set(key, id); P.push(v.clone()); N.push(new THREE.Vector3()); near.push([]); }
      map[i] = id;
    }
    const n = geo.index ? geo.index.count : a.count, at = i => map[geo.index ? geo.index.getX(i) : i];
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), flip = mat.determinant() < 0 ? -1 : 1;
    for (let i = 0; i < n; i += 3) {
      const t = [at(i), at(i + 1), at(i + 2)];
      e1.subVectors(P[t[1]], P[t[0]]); e2.subVectors(P[t[2]], P[t[0]]); e1.cross(e2).multiplyScalar(flip);
      for (let k = 0; k < 3; k++) { N[t[k]].add(e1); near[t[k]].push(t[(k + 1) % 3], t[(k + 2) % 3]); }
    }
  }); }
  const out = new Strands();
  if (!P.length) return out;
  N.forEach(n => n.normalize());

  const step = new THREE.Vector3(), dir = new THREE.Vector3();
  const walk = (start, len) => {
    const path = [start], seen = new Set(path);
    dir.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    for (let done = 0, cur = start; done < len && path.length < 40;) {
      let best = -1, score = -9;
      for (const c of near[cur]) {
        if (seen.has(c)) continue;
        const s = step.subVectors(P[c], P[cur]).normalize().dot(dir) + (rnd() - 0.5) * 1.1; // keeps heading, but wanders
        if (s > score) { score = s; best = c; }
      }
      if (best < 0) break;
      step.subVectors(P[best], P[cur]);
      done += step.length();
      dir.multiplyScalar(0.65).add(step.normalize().multiplyScalar(0.35)).normalize();
      seen.add(best); path.push(best); cur = best;
    }
    return path;
  };
  // Lifted 1.1 mm so the strands stay above the gut wall while peristalsis moves it
  const draw = (path, u0, u1) => {
    if (path.length < 3) return;
    const stride = Math.max(1, Math.floor(path.length / 8));
    const pts = path.filter((_, i) => i % stride === 0 || i === path.length - 1).map(i => P[i].clone().addScaledVector(N[i], 0.0011));
    out.add(pts, 0.00034, Math.min(14, pts.length * 2), u0, u1);
  };
  for (let i = 0; i < count; i++) {
    await breathe();
    const main = walk(Math.floor(rnd() * P.length), length * (0.6 + rnd() * 0.8));
    draw(main, 0, 1);
    draw(walk(main[Math.floor(main.length * 0.4)], length * 0.45), 0.4, 0.9); // side branch
  }
  return out;
}

const regionOf = v => {
  const x = Math.abs(v.x);
  if (v.y > 1.45) return 2;
  if (x > 0.17) return 1;
  if (v.y < 0.86) return 0;
  return x > 0.09 ? 3 : -1; // skip the crowded centre of the trunk
};

/* Strands bridging nearby arteries and veins */
async function vesselStrands(arteries, veins, ctx, density, rnd) {
  const CELL = 0.02;
  const thin = async parts => { // one point per 4 mm cube, so long and short vessels are covered evenly
    const cells = new Map();
    for (const p of parts) { await breathe(); eachVertex(p, ctx.isProc, ctx.yOffset, (geo, mat) => {
      const a = geo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < a.count; i++) {
        v.fromBufferAttribute(a, i).applyMatrix4(mat);
        const key = `${Math.floor(v.x * 250)},${Math.floor(v.y * 250)},${Math.floor(v.z * 250)}`;
        if (!cells.has(key)) cells.set(key, v.clone());
      }
    }); }
    return [...cells.values()];
  };
  const cell = (x, y, z) => `${x},${y},${z}`, grid = new Map();
  (await thin(veins)).forEach(v => {
    const k = cell(Math.floor(v.x / CELL), Math.floor(v.y / CELL), Math.floor(v.z / CELL));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(v);
  });
  const starts = REGIONS.map(() => []);
  (await thin(arteries)).forEach(v => { const r = regionOf(v); if (r >= 0) starts[r].push(v); });

  const beds = [];
  for (const [r, [label, count]] of REGIONS.entries()) {
    const out = new Strands(), from = starts[r];
    for (let i = 0; from.length && i < count * density; i++) {
      await breathe();
      const s = from[Math.floor(rnd() * from.length)], near = [];
      const cx = Math.floor(s.x / CELL), cy = Math.floor(s.y / CELL), cz = Math.floor(s.z / CELL);
      for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
        for (const v of grid.get(cell(cx + x, cy + y, cz + z)) || []) {
          const d = v.distanceTo(s);
          // never bridge the gap between the legs or between arm and trunk
          if (d > 0.007 && d < 0.042 && regionOf(v) === r && (r > 1 || v.x * s.x > 0)) near.push(v);
        }
      }
      if (!near.length) continue;
      const e = near[Math.floor(rnd() * near.length)], d = e.distanceTo(s);
      const wob = () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(d * 0.42);
      const pts = [s, ...[0.22, 0.42, 0.62, 0.82].map(f => s.clone().lerp(e, f).add(wob())), e];
      out.add(pts, 0.00030, 12);
      out.add([pts[1], pts[2].clone().add(wob()), pts[3].clone().add(wob()), pts[4]], 0.00024, 7, 0.22, 0.82); // parallel loop
    }
    beds.push([label, out]);
  }
  return beds;
}

/* ctx: { parts, isProc(part), yOffset, clip, density } -> entries for registerProceduralEntry */
export async function buildCapillaryLayer(ctx) {
  sliceStart = performance.now();
  const rnd = random(20261223), entries = [];
  const push = (label, strands, sys15, host) => {
    if (!strands.idx.length) return;
    const mesh = new THREE.Mesh(strands.geometry(), new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.35, metalness: 0.05, clippingPlanes: ctx.clip || []
    }));
    const zaName = `${label} (schematic)`, group = new THREE.Group();
    group.name = zaName;
    Object.assign(mesh.userData, { zaName, structId: 'capillary_beds', system: sys15 });
    group.add(mesh);
    entries.push({
      zaName, canonId: 'capillary_beds', sys15, group, meshes: [mesh], source: 'model',
      sex: host ? host.sex : 'both', host: host || null, isFineCapillary: true,
      explodeVec: host ? host.explodeVec.clone() : new THREE.Vector3()
    });
  };
  const base = ctx.parts.filter(p => !p.isCapillaryBed);
  for (const [label, re, count, length] of ORGANS) {
    const parts = base.filter(p => re.test(p.zaName));
    if (!parts.length) continue;
    // one bed per differently exploding host, so each bed stays on its organ when the body is pulled apart
    const groups = new Map();
    parts.forEach(p => {
      const k = p.explodeVec.toArray().map(x => x.toFixed(4)).join();
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    });
    const all = [...groups.values()];
    for (const [i, g] of all.entries()) {
      const strands = await organStrands(g, ctx, Math.round(count * ctx.density * g.length / parts.length), length, rnd);
      push(all.length > 1 ? `${label} ${i + 1}` : label, strands, g[0].sys15, g[0]);
    }
  }
  const vessels = sys => base.filter(p => p.sys15 === sys && p.sex === 'both');
  (await vesselStrands(vessels('arteries'), vessels('veins'), ctx, ctx.density, rnd)).forEach(([label, s]) => push(label, s, 'arteries', null));
  return entries;
}
