// วัสดุและลวดลายสถาปัตยกรรมแบบสร้างด้วย Canvas + Shader แสงไหลตามทิศท่อ/สายไฟ และหน้าตัดสถาปัตย์
import * as THREE from 'three';
import { rng } from './kit.js';

export const U = {
  time: { value: 0 },
  flow: { value: 0 },
  night: { value: 0 },
  fat: { value: 0 },
  poche: { value: new THREE.Color('#b45334') },
};

const makePlanes = () => [
  new THREE.Plane(new THREE.Vector3(0, -1, 0), 999),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), 999),
];
export const planes = makePlanes();
export const planesM = makePlanes(); // ตัดงานระบบสูงกว่าผนังเล็กน้อยเพื่อให้เห็นท่อเหนือฝ้า

const C = (w, h, fn) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  return c;
};

export const tex = (c, m, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / m, 1 / m);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const noise = (x, w, h, n, a, r) => {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    x.fillStyle = `rgba(${v},${v},${v},${r() * a})`;
    const s = 1 + r() * 2.5;
    x.fillRect(r() * w, r() * h, s, s);
  }
};

const wrapStroke = (x, w, h, fn) => {
  for (const a of [-w, 0, w]) {
    for (const b of [-h, 0, h]) {
      x.save();
      x.translate(a, b);
      fn();
      x.restore();
    }
  }
};

function buildTextures() {
  const r = rng(19);
  const o = {};

  // ปูนฉาบเรียบโทนอุ่น (Modern Tropical Stucco)
  o.stucco = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#f2eee7';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const g = 20 + r() * 55, q = r() * w, y = r() * h;
      const G = x.createRadialGradient(q, y, 0, q, y, g);
      const v = r() < 0.5 ? 210 : 252;
      G.addColorStop(0, `rgba(${v},${v - 3},${v - 8},.07)`);
      G.addColorStop(1, `rgba(${v},${v},${v},0)`);
      x.fillStyle = G;
      x.fillRect(q - g, y - g, g * 2, g * 2);
    }
    noise(x, w, h, 4200, 0.04, r);
  }), 3.2);

  // หินทราเวอร์ทีนสีทรายธรรมชาติ (Accent Wall)
  o.trav = tex(C(1024, 1024, (x, w, h) => {
    x.fillStyle = '#cbb08c';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 460; i++) {
      const y = r() * h, l = 80 + r() * 480, q = r() * w;
      const c = r() < 0.5 ? '146,112,76' : '238,220,192';
      x.fillStyle = `rgba(${c},${0.06 + r() * 0.13})`;
      for (const d of [0, -w]) x.fillRect(q + d, y, l, 1 + r() * 6);
    }
    noise(x, w, h, 5000, 0.055, r);
    x.strokeStyle = 'rgba(78,58,38,.45)';
    x.lineWidth = 3;
    for (let j = 0; j < 4; j++) {
      x.strokeRect(-4, j * 256, w + 8, 256);
      for (let i = 0; i < 2; i++) {
        x.beginPath();
        x.moveTo(i * 512 + (j % 2) * 256, j * 256);
        x.lineTo(i * 512 + (j % 2) * 256, j * 256 + 256);
        x.stroke();
      }
    }
  }), 3.2);

  // กระเบื้องหลังคาคอนกรีตแผ่นเรียบสีเทาเข้ม (SCG Prestige / Modern Slate)
  o.rooftile = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#383e46';
    x.fillRect(0, 0, w, h);
    const rows = 8, cols = 6, rh = h / rows, cw = w / cols;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const shade = 48 + Math.floor(r() * 14);
        x.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
        x.fillRect(i * cw + 1, j * rh + 1, cw - 2, rh - 3);
        x.fillStyle = 'rgba(0,0,0,.35)';
        x.fillRect(i * cw, j * rh + rh - 4, cw, 4);
        x.fillStyle = 'rgba(255,255,255,.06)';
        x.fillRect(i * cw, j * rh + 1, cw, 2);
      }
    }
    noise(x, w, h, 3500, 0.06, r);
  }), 2.0);

  // แผงโซลาร์เซลล์ Monocrystalline
  o.solar = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#132442';
    x.fillRect(0, 0, w, h);
    const cols = 6, rows = 10, cw = w / cols, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const v = 18 + Math.floor(r() * 10);
        x.fillStyle = `rgb(${v},${v + 20},${v + 56})`;
        x.fillRect(i * cw + 2, j * rh + 2, cw - 4, rh - 4);
      }
    }
    x.strokeStyle = 'rgba(180,210,255,.32)';
    x.lineWidth = 1.5;
    for (let i = 1; i < cols; i++) {
      x.beginPath(); x.moveTo(i * cw, 0); x.lineTo(i * cw, h); x.stroke();
    }
    for (let j = 1; j < rows; j++) {
      x.beginPath(); x.moveTo(0, j * rh); x.lineTo(w, j * rh); x.stroke();
    }
    x.strokeStyle = '#c8d1da';
    x.lineWidth = 10;
    x.strokeRect(0, 0, w, h);
  }), 1.05);

  // คอนกรีตโครงสร้าง
  o.conc = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#a8a59f';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const g = r() * 65, q = r() * w, y = r() * h;
      wrapStroke(x, w, h, () => {
        const G = x.createRadialGradient(q, y, 0, q, y, g + 4);
        const v = r() < 0.5 ? 92 : 206;
        G.addColorStop(0, `rgba(${v},${v},${v},.07)`);
        G.addColorStop(1, `rgba(${v},${v},${v},0)`);
        x.fillStyle = G;
        x.fillRect(q - g - 4, y - g - 4, g * 2 + 8, g * 2 + 8);
      });
    }
    noise(x, w, h, 4200, 0.07, r);
  }), 2.6);

  // พื้นไม้โอ๊ค/สัก ลายก้างปลาภายใน
  o.wood = tex(C(512, 512, (x, w, h) => {
    const P = ['#9c6f46', '#8d613b', '#a87a50', '#946740', '#7e5432'];
    x.fillStyle = '#684528';
    x.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * 128;
      for (let i = -1; i < 3; i++) {
        x.fillStyle = P[(i + j * 3 + 10) % P.length];
        x.fillRect(i * 256 + off + 1, j * rh + 1, 254, rh - 2);
        x.fillStyle = 'rgba(40,20,8,.11)';
        for (let k = 0; k < 10; k++) {
          x.fillRect(i * 256 + off + 2, j * rh + r() * (rh - 2), 252, 1.2);
        }
      }
    }
  }), 1.8);

  // ไม้ระแนง / ฝ้าไม้เทียมสักสีอุ่น
  o.timber = tex(C(512, 512, (x, w, h) => {
    for (let i = 0; i < 8; i++) {
      x.fillStyle = ['#9e6f45', '#92643d', '#a9794e', '#895c36'][i % 4];
      x.fillRect(0, i * 64, w, 60);
      x.fillStyle = 'rgba(45,25,12,.14)';
      for (let q = 0; q < 14; q++) x.fillRect(0, i * 64 + r() * 58, w, 1.2);
      x.fillStyle = '#472e1b';
      x.fillRect(0, i * 64 + 60, w, 4);
    }
  }), 1.1);

  // หินอ่อนเคาน์เตอร์และห้องน้ำ
  o.marble = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#efece6';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      let q = r() * w, y = r() * h;
      const p = [[q, y]];
      for (let j = 0; j < 20; j++) {
        q += 10 + r() * 20;
        y += (r() - 0.35) * 32;
        p.push([q, y]);
      }
      wrapStroke(x, w, h, () => {
        x.strokeStyle = `rgba(125,112,96,${0.12 + r() * 0.22})`;
        x.lineWidth = r() < 0.25 ? 4 : 1.3;
        x.beginPath();
        p.forEach((a, k) => (k ? x.lineTo(...a) : x.moveTo(...a)));
        x.stroke();
      });
    }
  }), 2.4);

  // กระเบื้องห้องน้ำและชานพัก
  o.tile = tex(C(256, 256, (x, w, h) => {
    x.fillStyle = '#d4cec4';
    x.fillRect(0, 0, w, h);
    noise(x, w, h, 800, 0.06, r);
    x.strokeStyle = 'rgba(85,78,68,.42)';
    x.lineWidth = 2;
    x.strokeRect(0, 0, w, h);
  }), 0.6);

  // สนามหญ้า
  o.green = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#3b5e2a';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const q = r() * w, y = r() * h, l = 3 + r() * 10;
      x.fillStyle = ['#487132', '#57843d', '#679447', '#355625', '#76a453'][Math.floor(r() * 5)];
      x.beginPath();
      x.ellipse(q, y, l, l * 0.38, r() * 6, 0, Math.PI * 2);
      x.fill();
    }
  }), 2.8);

  // คอนกรีตแสตมป์ลานจอดรถ
  o.pave = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#9c968d';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const v = 148 + Math.floor(r() * 26);
        x.fillStyle = `rgb(${v},${Math.floor(v * 0.97)},${Math.floor(v * 0.92)})`;
        x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
      }
    }
    noise(x, w, h, 4000, 0.07, r);
  }), 2.4);

  // ถนนหน้าบ้าน
  o.asphalt = tex(C(512, 512, (x, w, h) => {
    x.fillStyle = '#4a4b4e';
    x.fillRect(0, 0, w, h);
    noise(x, w, h, 12000, 0.12, r);
  }), 4.0);

  return o;
}

let tx;

// [สี, roughness, metalness, textureKey, extra]
const DEF = {
  // สถาปัตยกรรม
  stucco:    ['#ffffff', 0.88, 0.0, 'stucco', { solid: 1 }],
  stuccoDark:['#c9c3b8', 0.88, 0.0, 'stucco', { solid: 1 }],
  accentWall:['#484d52', 0.82, 0.05, 'stucco', { solid: 1 }],
  trav:      ['#ffffff', 0.72, 0.0, 'trav', { solid: 1 }],
  rooftile:  ['#ffffff', 0.62, 0.12, 'rooftile', { solid: 1 }],
  fascia:    ['#34383d', 0.48, 0.35],
  soffit:    ['#ffffff', 0.7, 0.0, 'timber'],
  timber:    ['#ffffff', 0.68, 0.0, 'timber'],
  frame:     ['#2a2d31', 0.36, 0.75],
  glass:     ['#8aa7b8', 0.06, 0.85, 0, { opacity: 0.46, transparent: true, envMapIntensity: 1.4 }],
  clear:     ['#bfd6dc', 0.05, 0.25, 0, { opacity: 0.26, transparent: true, depthWrite: false, envMapIntensity: 1.45 }],
  steel:     ['#9da4aa', 0.32, 0.88],
  dark:      ['#1e2024', 0.42, 0.35],
  doorWood:  ['#6f472b', 0.52, 0.05],
  poolWater: ['#1dbad0', 0.06, 0.25, 0, { opacity: 0.76, transparent: true, envMapIntensity: 1.5, emissive: '#10a8c0', emissiveIntensity: 0.14 }],
  poolTile:  ['#146978', 0.35, 0.1],
  poolShell: ['#58626b', 0.85, 0.05, 'conc', { solid: 1 }],
  nordicRoof:['#8c96a4', 0.52, 0.28, 'rooftile', { solid: 1 }],
  nordicWood:['#dfc7a3', 0.62, 0.0, 'timber'],
  gravel:    ['#e5e2db', 0.96, 0.0, 'pave'],
  steelBeam: ['#262b31', 0.34, 0.82, 0, { solid: 1 }],

  // โครงสร้าง
  conc:      ['#ffffff', 0.9, 0.0, 'conc', { solid: 1 }],
  concL:     ['#e3dfd8', 0.88, 0.0, 'conc', { solid: 1 }],
  rebar:     ['#5e646b', 0.38, 0.85],

  // ภายใน & เฟอร์นิเจอร์
  wood:      ['#ffffff', 0.45, 0.0, 'wood'],
  marble:    ['#ffffff', 0.22, 0.0, 'marble'],
  tile:      ['#ffffff', 0.75, 0.0, 'tile'],
  wallInt:   ['#f0ece4', 0.92, 0.0, 0, { solid: 1 }],
  walnut:    ['#5d3b24', 0.48, 0.0],
  cab:       ['#b5a898', 0.52, 0.0],
  white:     ['#f5f4f0', 0.32, 0.05],
  mirror:    ['#dce5e8', 0.04, 0.95],
  sofa:      ['#d6ccbc', 0.92, 0.0],
  bedlinen:  ['#e8e5df', 0.9, 0.0],
  pillow:    ['#927b64', 0.88, 0.0],
  rug:       ['#c8bcab', 0.96, 0.0],

  // ประปา (water)
  cold:      ['#1f86e8', 0.38, 0.12, 0, { flow: 1.1 }],
  hot:       ['#ff6a33', 0.38, 0.12, 0, { flow: 1.1 }],
  valve:     ['#e2b830', 0.32, 0.65],
  meter:     ['#1e3a5f', 0.38, 0.35],
  bluePump:  ['#1c5fae', 0.38, 0.38],
  tank:      ['#3ba3f5', 0.28, 0.15, 0, { opacity: 0.62, transparent: true, depthWrite: false }],
  chrome:    ['#d8dee2', 0.15, 0.92],

  // ระบายน้ำ & บำบัด (drain)
  soil:      ['#915c34', 0.52, 0.0, 0, { flow: 0.95 }],
  waste:     ['#28a07a', 0.48, 0.0, 0, { flow: 1.0 }],
  vent:      ['#c9c5bc', 0.58, 0.0, 0, { flow: 0.55 }],
  rain:      ['#36bfd6', 0.42, 0.05, 0, { flow: 1.15 }],
  septic:    ['#2d333b', 0.55, 0.1, 0, { opacity: 0.78, transparent: true }],
  grease:    ['#4f8f6a', 0.45, 0.1, 0, { opacity: 0.78, transparent: true }],
  manhole:   ['#6e6b65', 0.85, 0.05],

  // ไฟฟ้า & โซลาร์ (elec)
  power:     ['#f5a800', 0.4, 0.12, 0, { flow: 1.45 }],
  solarDc:   ['#ff5722', 0.4, 0.15, 0, { flow: 1.3 }],
  comm:      ['#8b5cf6', 0.46, 0.05, 0, { flow: 1.1 }],
  earth:     ['#3eb449', 0.4, 0.35, 0, { flow: 0 }],
  grayBox:   ['#d6dade', 0.42, 0.35],
  evBox:     ['#1e293b', 0.32, 0.45],
  evGlow:    ['#22d3ee', 0.3, 0.1, 0, { emissive: '#06b6d4', emissiveIntensity: 1.6 }],
  lamp:      ['#fff1cc', 0.35, 0.0, 0, { emissive: '#ffcf70', emissiveIntensity: 1.8 }],
  solar:     ['#ffffff', 0.18, 0.45, 'solar'],
  inverter:  ['#f4f6f8', 0.35, 0.3],

  // ปรับอากาศ & ระบายอากาศ (hvac)
  acUnit:    ['#f7f7f5', 0.32, 0.08],
  oduBody:   ['#dedcd6', 0.45, 0.25],
  duct:      ['#b5bec4', 0.34, 0.75],
  refrig:    ['#d47a38', 0.34, 0.72, 0, { flow: 0.9 }],
};

const MEP = new Set(['water', 'drain', 'elec', 'hvac']);

export function material(layer, name, fk = 1) {
  tx ??= buildTextures();
  const d = DEF[name];
  if (!d) throw new Error('ไม่มีวัสดุ: ' + name);
  const extra = { ...(d[4] || {}) };
  const flow = extra.flow;
  const solid = extra.solid;
  delete extra.flow;
  delete extra.solid;

  const m = new THREE.MeshStandardMaterial({
    color: d[0],
    roughness: d[1],
    metalness: d[2],
    side: solid ? THREE.DoubleSide : THREE.FrontSide,
    clippingPlanes: MEP.has(layer) ? planesM : planes,
    clipShadows: true,
    ...extra,
  });

  if (solid) m.shadowSide = THREE.FrontSide;
  if (d[3]) {
    m.map = tx[d[3]];
    if (['trav', 'conc', 'timber', 'rooftile', 'stucco'].includes(d[3])) {
      m.bumpMap = tx[d[3]];
      m.bumpScale = d[3] === 'rooftile' ? 0.08 : d[3] === 'trav' ? 0.05 : 0.025;
    }
  }

  if (MEP.has(layer) && !extra.transparent && name !== 'solar' && name !== 'acUnit' && name !== 'oduBody' && name !== 'inverter' && name !== 'grayBox' && name !== 'evBox') {
    m.emissive = new THREE.Color(extra.emissive || d[0]);
    m.emissiveIntensity = extra.emissiveIntensity ?? 0.22;
  }

  if (flow !== undefined || solid) {
    m.defines = { ...(m.defines || {}), USE_UV: '' };
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = U.time;
      s.uniforms.uF = U.flow;
      s.uniforms.uP = U.poche;
      s.uniforms.uK = U.fat;
      if (flow !== undefined) {
        s.vertexShader =
          'uniform float uK;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>\ntransformed += normal * uK * ${fk.toFixed(2)};`
          );
      }
      s.fragmentShader =
        'uniform float uT, uF; uniform vec3 uP;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          (flow
            ? `float fl = fract(vUv.x / 1.8 - uT * ${(flow * 0.65).toFixed(2)});\noutgoingLight += (diffuse * 1.15 + 0.4) * uF * smoothstep(0.68, 0.94, fl) * (1.0 - smoothstep(0.94, 1.0, fl));\n`
            : '') +
            (solid ? 'if (!gl_FrontFacing) outgoingLight = uP * 0.6;\n' : '') +
            '#include <opaque_fragment>'
        );
    };
    m.customProgramCacheKey = () => `ht_${fk}_${flow ?? 'n'}_${solid ?? 'n'}`;
  }

  m.userData = {
    name,
    layer,
    color: m.color.clone(),
    map: m.map,
    rough: m.roughness,
    metal: m.metalness,
    op: m.opacity,
    tr: m.transparent,
    dw: m.depthWrite,
    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0),
    emissiveI: m.emissiveIntensity || 0,
  };
  return m;
}

export const textures = () => (tx ??= buildTextures());