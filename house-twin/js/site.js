// สภาพแวดล้อมหมู่บ้านจัดสรร: ท้องฟ้า แสง 3 ช่วงเวลา ต้นไม้เขตร้อน ถนน เสาไฟฟ้า และรถจอดในโรงรถ
import * as THREE from 'three';
import { Kit, rng } from './kit.js';
import { textures, planes } from './materials.js';

export const MOODS = {
  day:    { sun: [22, 26, 24],  sc: '#fff3e0', si: 3.1, top: '#4d88c4', mid: '#b7d0e2', hor: '#eae6de', glow: '#ffe1b0', env: 0.85, exp: 0.96, fog: '#e6e2da', n: 0.0 },
  dusk:   { sun: [34, 8, 16],   sc: '#ffb47a', si: 2.3, top: '#3c507d', mid: '#9e8e9e', hor: '#dfbba2', glow: '#d98a55', env: 0.8,  exp: 1.02, fog: '#d9b9a3', n: 0.65 },
  night:  { sun: [-18, 28, 20], sc: '#99b4ff', si: 0.95, top: '#070d1e', mid: '#131f3a', hor: '#232a45', glow: '#1e2742', env: 0.9,  exp: 1.12, fog: '#1c233a', n: 1.0 },
  studio: { sun: [24, 30, 22],  sc: '#ffffff', si: 2.9, top: '#d6d6d4', mid: '#dcdcd9', hor: '#e3e2df', glow: '#ecebe8', env: 0.6,  exp: 0.92, fog: '#dfdedb', n: 0.0 },
};

export function sky() {
  const u = {
    top: { value: new THREE.Color() },
    mid: { value: new THREE.Color() },
    hor: { value: new THREE.Color() },
    glow: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3() },
  };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: u,
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:
      'varying vec3 d; uniform vec3 top, mid, hor, glow, sun; void main() { vec3 n = normalize(d); float h = max(n.y, 0.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.28, h)); c = mix(c, top, smoothstep(0.2, 0.95, h)); float s = max(dot(n, normalize(sun)), 0.0); c += glow * (pow(s, 6.0) * 0.35 + pow(s, 80.0) * 1.15); gl_FragColor = vec4(c, 1.0); }',
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 20), m);
  s.renderOrder = -10;
  s.userData.noAO = true;
  return s;
}

function leafTex(palm) {
  const r = rng(palm ? 14 : 13);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  if (palm) {
    x.translate(128, 0);
    for (let i = 0; i < 44; i++) {
      const y = 6 + i * 5.4;
      const l = i < 6 ? i * 12 : Math.min(116, 116 - (i - 28) * 4);
      for (const s of [-1, 1]) {
        x.strokeStyle = ['#5a8636', '#46702b', '#749d46'][i % 3];
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(0, y);
        x.quadraticCurveTo(s * l * 0.6, y + 4, s * Math.max(l, 14), y + 19);
        x.stroke();
      }
    }
    x.strokeStyle = '#8b9954';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(0, 256);
    x.stroke();
  } else {
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 106, l = 10 + r() * 9;
      x.save();
      x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
      x.rotate(r() * 6.28);
      x.fillStyle = ['#3b6125', '#4e7930', '#63913d', '#31521f', '#7aa44c'][Math.floor(r() * 5)];
      x.beginPath();
      x.ellipse(0, 0, l, l * 0.42, 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function quads(list) {
  const p = [], n = [], u = [], ix = [];
  for (const q of list) {
    const o = p.length / 3;
    q.c.forEach((v, i) => {
      p.push(...v);
      n.push(...q.n);
      u.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][i]);
    });
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  return g;
}

function foliage(blobs, n, size, seed) {
  const r = rng(seed), L = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const b = blobs[i % blobs.length];
    const t = r() * 6.28, ph = Math.acos(2 * r() - 1), q = 0.55 + 0.45 * Math.sqrt(r());
    N.set(Math.sin(ph) * Math.cos(t), Math.cos(ph), Math.sin(ph) * Math.sin(t));
    const c = [b[0] + N.x * b[3] * q, b[1] + N.y * b[3] * q * 0.8, b[2] + N.z * b[3] * q];
    A.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    B.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(A).normalize();
    const s = (size * (0.7 + r() * 0.6)) / 2;
    const v = (a, d) => [c[0] + A.x * a * s + B.x * d * s, c[1] + A.y * a * s + B.y * d * s, c[2] + A.z * a * s + B.z * d * s];
    const nn = N.clone().add(new THREE.Vector3(0, 0.35, 0)).normalize();
    L.push({ c: [v(-1, -1), v(1, -1), v(1, 1), v(-1, 1)], n: [nn.x, nn.y, nn.z] });
  }
  return quads(L);
}

function palmGeo() {
  const L = [], r = rng(18);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, up = 0.5 + r() * 0.7, len = 1.9 + r() * 0.45;
    let p = [0, 3.8, 0], pit = up;
    const w = 0.44, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
    for (let k = 0; k < 4; k++) {
      const q = [p[0] + Math.cos(a) * Math.cos(pit) * (len / 4), p[1] + Math.sin(pit) * (len / 4), p[2] + Math.sin(a) * Math.cos(pit) * (len / 4)];
      L.push({ c: [[p[0] - sx, p[1], p[2] - sz], [p[0] + sx, p[1], p[2] + sz], [q[0] + sx, q[1], q[2] + sz], [q[0] - sx, q[1], q[2] - sz]], n: [Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4], v: k });
      p = q;
      pit -= 0.58;
    }
  }
  const g = quads(L), u = g.attributes.uv;
  L.forEach((q, i) => {
    for (let j = 0; j < 4; j++) u.setY(i * 4 + j, 1 - (q.v + (j > 1 ? 1 : 0)) / 4);
  });
  return g;
}

export function plants(list, clip = false) {
  const G = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: '#695340', roughness: 0.95, clippingPlanes: clip ? planes : null });
  const lm = (t) => new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85, clippingPlanes: clip ? planes : null });
  const tk = (f) => {
    const k = new Kit();
    f(k);
    return k.geo([...k.b.values()][0]);
  };
  const kinds = {
    tree: [
      foliage([[0, 3.6, 0, 1.35], [1.1, 3.0, 0.3, 1.0], [-1.0, 3.1, 0.5, 1.05], [0.1, 3.0, -1.1, 1.0], [-0.4, 4.4, -0.2, 0.9]], 220, 0.95, 5),
      tk((k) => {
        k.cyl('b', [0, 0, 0], [0.08, 2.1, 0], 0.13, 8, 0, 0.085);
        for (const q of [[0.9, 3.0, 0.3], [-0.85, 3.0, 0.45], [0.1, 2.9, -0.95], [0, 3.8, 0]]) k.cyl('b', [0.08, 1.9, 0], q, 0.06, 6, 0, 0.025);
      }),
      lm(leafTex(false)),
    ],
    shrub: [foliage([[0, 0.35, 0, 0.52]], 28, 0.58, 6), null, lm(leafTex(false))],
    palm: [
      palmGeo(),
      tk((k) => {
        k.cyl('b', [0, 0, 0], [0.08, 2.0, 0], 0.12, 8, 0, 0.09);
        k.cyl('b', [0.08, 2.0, 0], [0, 3.9, 0], 0.09, 8, 0, 0.07);
      }),
      lm(leafTex(true)),
    ],
  };

  const r = rng(71), o = new THREE.Object3D(), col = new THREE.Color();
  for (const kd in kinds) {
    const it = list.filter((q) => q[0] === kd);
    if (!it.length) continue;
    const [lg, tg, m] = kinds[kd];
    const a = new THREE.InstancedMesh(lg, m, it.length);
    const b = tg && new THREE.InstancedMesh(tg, bark, it.length);
    it.forEach((q, i) => {
      o.position.set(q[1], q[2], q[3]);
      o.rotation.y = r() * 6.28;
      o.scale.setScalar(q[4]);
      o.updateMatrix();
      a.setMatrixAt(i, o.matrix);
      if (b) b.setMatrixAt(i, o.matrix);
      const v = 0.84 + r() * 0.32;
      a.setColorAt(i, col.setRGB(v * (0.95 + r() * 0.12), v, v * 0.92));
    });
    a.castShadow = true;
    a.receiveShadow = true;
    a.userData.noAO = true;
    a.userData.plant = true;
    G.add(a);
    if (b) {
      b.castShadow = true;
      b.userData.plant = true;
      G.add(b);
    }
  }
  return G;
}

// รถ EV จอดในโรงรถเพื่อให้เห็นสเกลบ้านและตู้ชาร์จ EV ชัดเจน
function parkedCar(x, y, z, yaw = Math.PI / 2, color = '#dce1e6') {
  const G = new THREE.Group();
  const k = new Kit();
  const pr = (m, a, w0, w1) =>
    k.hex(m, [
      [a[0], a[4], -w0], [a[1], a[4], -w0], [a[1], a[4], w0], [a[0], a[4], w0],
      [a[2], a[5], -w1], [a[3], a[5], -w1], [a[3], a[5], w1], [a[2], a[5], w1],
    ]);
  pr('paint', [-2.2, 2.2, -2.24, 2.16, 0.28, 0.66], 0.88, 0.9);
  pr('paint', [-2.24, 2.16, -2.05, 1.98, 0.66, 0.96], 0.9, 0.82);
  pr('glass', [-1.65, 1.05, -1.1, 0.38, 0.96, 1.46], 0.8, 0.64);
  pr('paint', [-1.14, 0.42, -1.08, 0.36, 1.46, 1.52], 0.66, 0.62);
  for (const wx of [-1.36, 1.36]) {
    for (const wz of [-0.82, 0.82]) {
      k.cyl('tyre', [wx, 0.34, wz - 0.11], [wx, 0.34, wz + 0.11], 0.34, 16);
      k.cyl('rim', [wx, 0.34, wz - 0.125], [wx, 0.34, wz + 0.125], 0.21, 12);
    }
  }
  k.box('tail', -2.25, 0.68, -0.78, -2.18, 0.8, 0.78);
  k.box('head', 2.08, 0.64, -0.78, 2.19, 0.76, -0.4);
  k.box('head', 2.08, 0.64, 0.4, 2.19, 0.76, 0.78);

  const M = {
    paint: new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, clippingPlanes: planes }),
    glass: new THREE.MeshStandardMaterial({ color: '#1b2229', roughness: 0.08, metalness: 0.6, clippingPlanes: planes }),
    tyre: new THREE.MeshStandardMaterial({ color: '#191a1c', roughness: 0.9, clippingPlanes: planes }),
    rim: new THREE.MeshStandardMaterial({ color: '#b4bcc2', roughness: 0.28, metalness: 0.9, clippingPlanes: planes }),
    tail: new THREE.MeshStandardMaterial({ color: '#a81c18', emissive: '#ff3022', emissiveIntensity: 0.2, clippingPlanes: planes }),
    head: new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4d6', emissiveIntensity: 0.25, clippingPlanes: planes }),
  };

  for (const [q, b] of k.b) {
    const n = q.split('|')[2];
    const m = new THREE.Mesh(k.geo(b), M[n]);
    m.castShadow = n === 'paint' || n === 'tyre';
    m.receiveShadow = true;
    G.add(m);
  }
  G.position.set(x, y, z);
  G.rotation.y = yaw;
  G.userData = { mats: M };
  return G;
}

export function buildResidentialSite(cfg = {}) {
  const G = new THREE.Group();
  const t = textures();
  const r = rng(31);
  const mats = {};
  const gm = (n, o) => (mats[n] = new THREE.MeshStandardMaterial({ roughness: 0.92, ...o }));

  gm('land', { color: '#c4c0b6' });
  gm('grass', { map: t.green, color: '#ffffff', roughness: 0.95 });
  gm('pave', { map: t.pave, color: '#ffffff', roughness: 0.88 });
  gm('asphalt', { map: t.asphalt, color: '#ffffff', roughness: 0.86 });
  gm('kerb', { color: '#d4cfc6', roughness: 0.85 });
  gm('line', { color: '#ebe7dc', roughness: 0.8 });
  gm('step', { color: '#dfd9ce', roughness: 0.8 });
  gm('pole', { color: '#a8a299', roughness: 0.82 });
  gm('wire', { color: '#242426', roughness: 0.7 });
  gm('neighbor', { color: '#dbd6cd', roughness: 0.9 });
  gm('neighborRoof', { color: '#6b6f75', roughness: 0.85 });
  mats.lampS = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#ffcf7d', emissiveIntensity: 0 });

  const k = new Kit();
  const b = (...a) => k.box(...a);

  // พื้นดินรอบหมู่บ้าน (ปรับโปร่งใสอัตโนมัติในโหมด X-Ray เพื่อดูเสาเข็มและถังบำบัดใต้ดิน)
  b('land', -260, -0.32, -260, 260, -0.06, 260);
  // สนามหญ้าในแปลงบ้าน (19 x 22 ม.)
  b('grass', -9.5, -0.05, -9.0, 9.5, 0.02, 13.0);
  // พื้นคอนกรีตลานจอดรถหน้าบ้านและถนนเชื่อมประตูรั้ว
  b('pave', -6.3, 0.02, 5.0, -0.3, 0.08, 13.2);
  // พื้นซักล้างและทางเดินรอบบ้าน
  b('pave', -6.5, 0.02, -7.2, 6.5, 0.1, -5.0);
  b('pave', -7.2, 0.02, -5.0, -5.6, 0.08, 5.2);
  b('pave', 5.6, 0.02, -5.0, 7.0, 0.08, 5.2);
  // แผ่นทางเดินหินในสวนหน้าบ้าน
  for (let i = 0; i < 7; i++) {
    const z = 6.9 + i * 0.92;
    b('step', 1.25, 0.02, z, 2.35, 0.07, z + 0.52);
  }
  // ถนนหมู่บ้านด้านหน้า + ฟุตปาธ + ขอบทาง
  b('kerb', -260, -0.05, 13.0, 260, 0.09, 13.8);
  b('asphalt', -260, -0.06, 13.8, 260, 0.01, 20.0);
  b('kerb', -260, -0.05, 20.0, 260, 0.1, 21.2);
  for (let x = -120; x <= 120; x += 6) {
    b('line', x, 0.012, 16.84, x + 2.6, 0.02, 16.96);
  }

  // โคมไฟถนนโครงการระบบสายไฟลงดิน (ไม่บังมุมมองหน้าบ้าน)
  for (const px of [-24, -9.2, 13.5, 30]) {
    k.cyl('pole', [px, 0, 13.35], [px, 4.9, 13.35], 0.075, 8, 0, 0.055);
    k.cyl('pole', [px, 4.85, 13.35], [px, 5.0, 14.25], 0.032, 6);
    b('lampS', px - 0.12, 4.94, 14.08, px + 0.12, 5.02, 14.42);
  }

  for (const [q, bf] of k.b) {
    const n = q.split('|')[2];
    const m = new THREE.Mesh(k.geo(bf), mats[n]);
    m.receiveShadow = true;
    m.castShadow = n === 'pole';
    m.name = n;
    G.add(m);
  }

  // มวลบ้านเพื่อนบ้านรอบ ๆ แบบเรียบ (ให้บริบทหมู่บ้านแต่ไม่แย่งสายตา)
  const nk = new Kit();
  const neighbors = [
    [-22, -1], [22, -1], [-22, -23], [0, -24], [22, -23],
    [-22, 30], [0, 31], [22, 30], [-44, 0], [44, 0],
  ];
  for (const [nx, nz] of neighbors) {
    const w = 5.2 + r() * 1.4, d = 4.6 + r() * 1.2, h = 5.4 + r() * 1.4;
    nk.box('neighbor', nx - w, 0, nz - d, nx + w, h, nz + d);
    nk.slopeZ('neighborRoof', nx - w - 0.6, nx + w + 0.6, nz - d - 0.5, nz, h - 0.1, h + 1.5, 0.14);
    nk.slopeZ('neighborRoof', nx - w - 0.6, nx + w + 0.6, nz + d + 0.5, nz, h - 0.1, h + 1.5, 0.14);
  }
  const nGroup = new THREE.Group();
  for (const [q, bf] of nk.b) {
    const n = q.split('|')[2];
    const m = new THREE.Mesh(nk.geo(bf), mats[n]);
    m.receiveShadow = true;
    m.castShadow = true;
    m.userData.noAO = true;
    nGroup.add(m);
  }
  G.add(nGroup);

  // ต้นไม้ในสวนและริมถนน
  const treeList = cfg.trees || [
    ['tree', 8.4, 0.02, 11.4, 0.85],
    ['palm', 8.2, 0.02, -2.0, 0.95],
    ['tree', -7.8, 0.02, -6.4, 1.1],
    ['tree', 7.6, 0.02, -6.8, 1.0],
    ['palm', -8.0, 0.02, 10.6, 0.95],
    ['shrub', 3.4, 0.02, 12.1, 0.9],
    ['shrub', 4.6, 0.02, 12.1, 0.85],
    ['shrub', 5.8, 0.02, 12.1, 0.95],
    ['shrub', 7.0, 0.02, 12.1, 0.9],
    ['shrub', 8.4, 0.02, 7.2, 0.85],
    ['shrub', 8.4, 0.02, 1.8, 0.85],
    ['shrub', 8.4, 0.02, -2.4, 0.85],
    ['shrub', -8.3, 0.02, 2.0, 0.85],
    ['shrub', -8.3, 0.02, -1.8, 0.85],
    ['shrub', 0.4, 0.02, 7.6, 0.72],
    ['shrub', 0.4, 0.02, 9.2, 0.72],
    ['tree', -17, 0, 12.4, 1.2],
    ['tree', 18, 0, 12.4, 1.25],
    ['tree', -14, 0, 22.5, 1.15],
    ['tree', 10, 0, 22.5, 1.2],
  ];
  const pl = plants(treeList, false);
  G.add(pl);

  const car = parkedCar(-4.35, 0.08, 7.35, -Math.PI / 2, '#d9dfe6');
  G.add(car);

  G.userData = { mats, neighbors: nGroup, plants: pl, car };
  return G;
}