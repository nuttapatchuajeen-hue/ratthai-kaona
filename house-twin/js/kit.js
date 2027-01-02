// เครื่องมือประกอบรูปทรง 3 มิติแบบรวม Buffer ตามวัสดุ (วาด 60fps ลื่นมาก)
// แต่เก็บดัชนีชิ้นส่วนทุกชิ้นไว้ครบ ทำให้คลิกดูสเปก/แจ้งซ่อม และไฮไลต์เป็นรายชิ้นได้แม่นยำ
import * as THREE from 'three';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export class Kit {
  constructor() {
    this.b = new Map();
    this.set = 'st';
    this.layer = 'arch';
    this.t = null;
    this.hold = false;
  }

  use(set, layer) {
    this.set = set;
    this.layer = layer;
    this.t = null;
    return this;
  }

  tag(t) {
    this.t = t;
    return this;
  }

  buf(mat) {
    const k = `${this.set}|${this.layer}|${mat}`;
    let b = this.b.get(k);
    if (!b) {
      b = { p: [], n: [], u: [], i: [], r: [] };
      this.b.set(k, b);
    }
    if (!this.hold) {
      const last = b.r[b.r.length - 1];
      if (!last || last[1] !== this.t) {
        b.r.push([b.i.length, this.t]);
      }
    }
    return b;
  }

  // ปริซึม 8 มุม: ล่าง 0-3 (ทวนเข็มเมื่อมองจากด้านล่าง), บน 4-7
  hex(mat, c) {
    const b = this.buf(mat);
    const faces = [
      [0, 1, 2, 3],
      [7, 6, 5, 4],
      [3, 2, 6, 7],
      [1, 0, 4, 5],
      [2, 1, 5, 6],
      [0, 3, 7, 4],
    ];
    for (const f of faces) {
      const A = c[f[0]], B = c[f[1]], C = c[f[2]];
      const x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2];
      const X = C[0] - A[0], Y = C[1] - A[1], Z = C[2] - A[2];
      let nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const o = b.p.length / 3;
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      for (const j of f) {
        const q = c[j];
        b.p.push(q[0], q[1], q[2]);
        b.n.push(nx, ny, nz);
        if (ay >= ax && ay >= az) b.u.push(q[0], q[2]);
        else if (ax > az) b.u.push(q[2], q[1]);
        else b.u.push(q[0], q[1]);
      }
      b.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    return this;
  }

  box(mat, x0, y0, z0, x1, y1, z1) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    if (x1 - x0 < 1e-5 || y1 - y0 < 1e-5 || z1 - z0 < 1e-5) return this;
    return this.hex(mat, [
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
    ]);
  }

  // แผ่นหลังคาลาดเอียงตามแนวแกน z (เรียง z0 < z1 เสมอเพื่อให้ทิศ normal หันออกด้านนอกถูกต้อง)
  slopeZ(mat, x0, x1, z0, z1, y0, y1, thick = 0.14) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) { [z0, z1] = [z1, z0]; [y0, y1] = [y1, y0]; }
    const dz = z1 - z0, dy = y1 - y0;
    const len = Math.hypot(dz, dy) || 1;
    const ny = dz / len;
    const nz = -dy / len;
    const oy = ny * thick, oz = nz * thick;
    return this.hex(mat, [
      [x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1],
      [x0, y0 + oy, z0 + oz], [x1, y0 + oy, z0 + oz],
      [x1, y1 + oy, z1 + oz], [x0, y1 + oy, z1 + oz],
    ]);
  }

  // หน้าจั่วสามเหลี่ยม (ผนังปิดใต้หลังคาจั่วด้านข้างที่ตำแหน่ง x คงที่)
  gableX(mat, x0, x1, z0, zMid, z1, yBase, yPeak) {
    // แบ่งเป็น 2 ชิ้น hex ประกบกันที่สันจั่ว (ปลายแหลมความสูงเล็กน้อย 0.01)
    this.hex(mat, [
      [x0, yBase, z0], [x1, yBase, z0], [x1, yBase, zMid], [x0, yBase, zMid],
      [x0, yBase + 0.01, z0], [x1, yBase + 0.01, z0], [x1, yPeak, zMid], [x0, yPeak, zMid],
    ]);
    this.hex(mat, [
      [x0, yBase, zMid], [x1, yBase, zMid], [x1, yBase, z1], [x0, yBase, z1],
      [x0, yPeak, zMid], [x1, yPeak, zMid], [x1, yBase + 0.01, z1], [x0, yBase + 0.01, z1],
    ]);
    return this;
  }

  // แผ่นหลังคาลาดเอียงตามแนวแกน x (เรียง x0 < x1 และ z0 < z1 เสมอเพื่อให้ normal หันออกถูกต้อง)
  slopeX(mat, x0, x1, z0, z1, y0, y1, thick = 0.14) {
    if (z0 > z1) [z0, z1] = [z1, z0];
    if (x0 > x1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const ox = nx * thick, oy = ny * thick;
    return this.hex(mat, [
      [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1],
      [x0 + ox, y0 + oy, z0], [x1 + ox, y1 + oy, z0],
      [x1 + ox, y1 + oy, z1], [x0 + ox, y0 + oy, z1],
    ]);
  }

  // หน้าจั่วสามเหลี่ยมด้านหน้า/หลัง (ผนังปิดใต้จั่วที่ตำแหน่ง z0..z1 พาดแนว x0..xMid..x1)
  gableZ(mat, z0, z1, x0, xMid, x1, yBase, yPeak) {
    if (z0 > z1) [z0, z1] = [z1, z0];
    if (x0 > x1) [x0, x1] = [x1, x0];
    this.hex(mat, [
      [x0, yBase, z0], [xMid, yBase, z0], [xMid, yBase, z1], [x0, yBase, z1],
      [x0, yBase + 0.01, z0], [xMid, yPeak, z0], [xMid, yPeak, z1], [x0, yBase + 0.01, z1],
    ]);
    this.hex(mat, [
      [xMid, yBase, z0], [x1, yBase, z0], [x1, yBase, z1], [xMid, yBase, z1],
      [xMid, yPeak, z0], [x1, yBase + 0.01, z0], [x1, yBase + 0.01, z1], [xMid, yPeak, z1],
    ]);
    return this;
  }

  // ผนังเจาะช่องประตู/หน้าต่างจริง: axis='x' (วางตามแกน X ที่ค่า z คงที่) หรือ axis='z' (วางตามแกน Z ที่ค่า x คงที่)
  // openings = [[aStart, aEnd, oy0, oy1], ...]
  wall(mat, axis, fixed, a0, a1, y0, y1, thick, openings = []) {
    if (a0 > a1) [a0, a1] = [a1, a0];
    const h = thick / 2;
    const put = (u0, u1, v0, v1) => {
      if (u1 - u0 < 1e-4 || v1 - v0 < 1e-4) return;
      if (axis === 'x') this.box(mat, u0, v0, fixed - h, u1, v1, fixed + h);
      else this.box(mat, fixed - h, v0, u0, fixed + h, v1, u1);
    };
    const ops = openings
      .map(([s, e, oy0, oy1]) => [Math.max(a0, Math.min(s, e)), Math.min(a1, Math.max(s, e)), Math.max(y0, oy0), Math.min(y1, oy1)])
      .filter((o) => o[1] - o[0] > 1e-3 && o[3] - o[2] > 1e-3);
    if (!ops.length) {
      put(a0, a1, y0, y1);
      return this;
    }
    const as = [...new Set([a0, a1, ...ops.flatMap((o) => [o[0], o[1]])])].sort((a, b) => a - b);
    const ys = [...new Set([y0, y1, ...ops.flatMap((o) => [o[2], o[3]])])].sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) {
      let start = null;
      const yc = (ys[j] + ys[j + 1]) / 2;
      for (let i = 0; i < as.length - 1; i++) {
        const ac = (as[i] + as[i + 1]) / 2;
        const inOp = ops.some((o) => ac > o[0] && ac < o[1] && yc > o[2] && yc < o[3]);
        if (!inOp && start === null) start = as[i];
        if (inOp && start !== null) {
          put(start, as[i], ys[j], ys[j + 1]);
          start = null;
        }
      }
      if (start !== null) put(start, a1, ys[j], ys[j + 1]);
    }
    return this;
  }

  cyl(mat, a, c, r, seg = 10, len = 0, r2 = r, caps = true) {
    const b = this.buf(mat);
    const A = V(a), D = V(c).sub(A), L = D.length();
    if (L < 1e-5) return this;
    D.normalize();
    const P = Math.abs(D.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const U = new THREE.Vector3().crossVectors(P, D).normalize();
    const W = new THREE.Vector3().crossVectors(D, U);
    const o = b.p.length / 3;
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * Math.PI * 2;
      const cx = Math.cos(t), s = Math.sin(t);
      const n = [U.x * cx + W.x * s, U.y * cx + W.y * s, U.z * cx + W.z * s];
      for (const e of [0, 1]) {
        const R = e ? r2 : r;
        b.p.push(a[0] + D.x * L * e + n[0] * R, a[1] + D.y * L * e + n[1] * R, a[2] + D.z * L * e + n[2] * R);
        b.n.push(...n);
        b.u.push(len + L * e, i / seg);
      }
      if (i < seg) {
        const q = o + i * 2;
        b.i.push(q, q + 2, q + 3, q, q + 3, q + 1);
      }
    }
    if (caps) {
      for (const e of [0, 1]) {
        const R = e ? r2 : r, m = b.p.length / 3, s = e ? 1 : -1;
        b.p.push(a[0] + D.x * L * e, a[1] + D.y * L * e, a[2] + D.z * L * e);
        b.n.push(D.x * s, D.y * s, D.z * s);
        b.u.push(len + L * e, 0);
        for (let i = 0; i <= seg; i++) {
          const t = (i / seg) * Math.PI * 2;
          const cx = Math.cos(t), q = Math.sin(t);
          b.p.push(a[0] + D.x * L * e + (U.x * cx + W.x * q) * R, a[1] + D.y * L * e + (U.y * cx + W.y * q) * R, a[2] + D.z * L * e + (U.z * cx + W.z * q) * R);
          b.n.push(D.x * s, D.y * s, D.z * s);
          b.u.push(len + L * e, 0);
          if (i < seg) e ? b.i.push(m, m + 1 + i, m + 2 + i) : b.i.push(m, m + 2 + i, m + 1 + i);
        }
      }
    }
    return this;
  }

  ball(mat, c, r, len = 0) {
    const b = this.buf(mat);
    const o = b.p.length / 3, S = 10, H = 6;
    for (let j = 0; j <= H; j++) {
      for (let i = 0; i <= S; i++) {
        const v = (j / H) * Math.PI, u = (i / S) * Math.PI * 2;
        const n = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
        b.p.push(c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r);
        b.n.push(...n);
        b.u.push(len, 0);
        if (i < S && j < H) {
          const q = o + j * (S + 1) + i;
          b.i.push(q, q + 1, q + S + 2, q, q + S + 2, q + S + 1);
        }
      }
    }
    return this;
  }

  // ท่อเดินต่อเนื่องตามจุด pts โดย UV.x เก็บระยะสะสมสำหรับเอฟเฟกต์ทิศทางการไหล
  pipe(mat, pts, r, seg = 8) {
    this.buf(mat);
    this.hold = true;
    let L = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], c = pts[i];
      const d = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      if (d < 1e-4) continue;
      this.cyl(mat, a, c, r, seg, L, r, i === 1 || i === pts.length - 1);
      L += d;
      if (i < pts.length - 1) this.ball(mat, c, r * 1.18, L);
    }
    this.hold = false;
    return this;
  }

  // พื้นที่มีช่องเปิด (เช่น โถงบันได) holes=[[x0,z0,x1,z1]]
  slab(mat, x0, z0, x1, z1, y0, y1, holes = []) {
    const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[2]])])].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b);
    const zs = [...new Set([z0, z1, ...holes.flatMap((h) => [h[1], h[3]])])].filter((v) => v >= z0 && v <= z1).sort((a, b) => a - b);
    for (let j = 0; j < zs.length - 1; j++) {
      let s = null;
      const zc = (zs[j] + zs[j + 1]) / 2;
      for (let i = 0; i < xs.length - 1; i++) {
        const xc = (xs[i] + xs[i + 1]) / 2;
        const h = holes.some((q) => xc > q[0] && xc < q[2] && zc > q[1] && zc < q[3]);
        if (!h && s === null) s = xs[i];
        if (h && s !== null) {
          this.box(mat, s, y0, zs[j], xs[i], y1, zs[j + 1]);
          s = null;
        }
      }
      if (s !== null) this.box(mat, s, y0, zs[j], x1, y1, zs[j + 1]);
    }
    return this;
  }

  geo(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    g.setIndex(b.i);
    g.userData.r = b.r;
    return g;
  }
}

// หาชิ้นส่วนจาก faceIndex ที่คลิกโดน
export function part(g, face) {
  const r = g.userData.r;
  if (!r || !r.length) return { tag: null, from: 0, to: 0 };
  const k = face * 3;
  let a = 0, b = r.length - 1;
  while (a < b) {
    const m = (a + b + 1) >> 1;
    if (r[m][0] <= k) a = m;
    else b = m - 1;
  }
  return { tag: r[a][1], from: r[a][0], to: a + 1 < r.length ? r[a + 1][0] : g.index.count };
}

// รวมรูปทรงสามเหลี่ยมทั้งหมดของชิ้นส่วน (tag เดียวกันอาจมีหลายวัสดุ เช่น แอร์ = ตัวเครื่อง + บานเกล็ด)
export function collectPartGeometry(meshes, tag) {
  if (!tag) return null;
  const pos = [];
  for (const mesh of meshes) {
    const g = mesh.geometry;
    const r = g.userData.r;
    if (!r || !g.index) continue;
    const pAttr = g.attributes.position.array;
    const idx = g.index.array;
    for (let i = 0; i < r.length; i++) {
      if (r[i][1] !== tag) continue;
      const from = r[i][0];
      const to = i + 1 < r.length ? r[i + 1][0] : idx.length;
      for (let k = from; k < to; k++) {
        const vi = idx[k] * 3;
        pos.push(pAttr[vi], pAttr[vi + 1], pAttr[vi + 2]);
      }
    }
  }
  if (!pos.length) return null;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return out;
}

export const rng = (s) => () => {
  s |= 0;
  s = (s + 0x6D2B79F5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};