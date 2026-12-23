/* ═══════════════════════════════════════════════════════════════════════════
   fat-layer.js — ชั้นไขมัน (แบบจำลอง): ไขมันใต้ผิวหนัง ชาย/หญิง + ไขมันรอบอวัยวะ
   รูปทรงสร้างด้วย Blender โดยหุ้มรอบกล้ามเนื้อ กระดูก ไต และหลอดเลือดของโมเดลจริง
   ความหนาแต่ละส่วนเป็นค่าประมาณ ไม่ใช่ข้อมูลสแกน
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';

const TILE = 0.16; // metres covered by one texture tile: 20 x 20 lobules of ~8 mm

/* mesh name -> [label, kind, sex, body system, part it belongs to, texture zoom] */
const SPEC = {
  fat_subcutaneous_male: ['Subcutaneous fat, male (schematic)', 'sub', 'male', 'integumentary', null, 1],
  fat_subcutaneous_female: ['Subcutaneous fat, female (schematic)', 'sub', 'female', 'integumentary', null, 1],
  fat_perirenal_l: ['Perirenal fat.l (schematic)', 'organ', 'both', 'urinary', 'Kidney.l', 1.6],
  fat_perirenal_r: ['Perirenal fat.r (schematic)', 'organ', 'both', 'urinary', 'Kidney.r', 1.6],
  fat_epicardial: ['Epicardial fat (schematic)', 'organ', 'both', 'heart', 'Left ventricle', 2.6],
  fat_mesenteric: ['Mesenteric fat (schematic)', 'organ', 'both', 'digestive', 'Jejunum', 2]
};

/* Tileable lobule pattern: rounded yellow cells separated by pale fibrous septa */
let textures = null;
function lobuleTextures() {
  if (textures) return textures;
  const S = 512, N = 20, cell = S / N;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pts = Array.from({ length: N * N }, () => [0.15 + rnd() * 0.7, 0.15 + rnd() * 0.7, rnd()]);
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const colC = make(), bmpC = make();
  const col = colC.getContext('2d').createImageData(S, S), bmp = bmpC.getContext('2d').createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const w = Math.PI * 2 / S; // wavy borders (whole periods, so the tile still repeats)
    const u = (x + 5 * Math.sin(y * w * 9) + 3 * Math.sin((x + y) * w * 17) + S) / cell;
    const v = (y + 5 * Math.sin(x * w * 8) + 3 * Math.sin((x - y) * w * 15) + S) / cell, cu = Math.floor(u), cv = Math.floor(v);
    let d1 = 9, d2 = 9, tone = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const p = pts[((cv + j + 2 * N) % N) * N + (cu + i + 2 * N) % N];
      const d = Math.hypot(cu + i + p[0] - u, cv + j + p[1] - v);
      if (d < d1) { d2 = d1; d1 = d; tone = p[2]; } else if (d < d2) d2 = d;
    }
    const e = Math.min(1, (d2 - d1) / 0.75), dome = Math.sqrt(1 - (1 - e) * (1 - e)), k = y * S + x << 2;
    const sept = Math.pow(1 - Math.min(1, (d2 - d1) / 0.30), 2), sh = 0.80 + 0.20 * dome;
    const mix = (a, b) => (a * (1 - sept * 0.35) + b * sept * 0.35) * sh;
    col.data[k] = mix(240 + tone * 10, 246); col.data[k + 1] = mix(192 + tone * 18, 206); col.data[k + 2] = mix(84 + tone * 26, 140); col.data[k + 3] = 255;
    bmp.data[k] = bmp.data[k + 1] = bmp.data[k + 2] = dome * 255; bmp.data[k + 3] = 255;
  }
  colC.getContext('2d').putImageData(col, 0, 0); bmpC.getContext('2d').putImageData(bmp, 0, 0);
  const tex = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  textures = { map: tex(colC), bumpMap: tex(bmpC) };
  textures.map.colorSpace = THREE.SRGBColorSpace;
  return textures;
}

/* Box projection: each triangle takes its UVs from the plane it faces; vertices are split only where planes meet */
function withLobuleUVs(src, yOffset, zoom) {
  const P = src.attributes.position, N = src.attributes.normal, ix = src.index;
  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  const v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3();
  const count = ix ? ix.count : P.count;
  for (let i = 0; i < count; i += 3) {
    const t = [0, 1, 2].map(k => ix ? ix.getX(i + k) : i + k);
    t.forEach((q, k) => v[k].fromBufferAttribute(P, q));
    n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0]));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), plane = ax > ay && ax > az ? 0 : ay > az ? 1 : 2;
    t.forEach((q, k) => {
      const key = q * 3 + plane;
      let id = seen.get(key);
      if (id === undefined) {
        id = pos.length / 3; seen.set(key, id);
        const p = v[k];
        pos.push(p.x, p.y + yOffset, p.z);
        nor.push(N.getX(q), N.getY(q), N.getZ(q));
        const a = plane === 0 ? p.z : p.x, b = plane === 1 ? p.z : p.y;
        uv.push(a / TILE * zoom, b / TILE * zoom);
      }
      idx.push(id);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* ctx: { find(zaName) -> part, yOffset, clip } -> entries for registerProceduralEntry */
export function buildFatEntries(gltf, ctx) {
  const out = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    const spec = o.isMesh && (SPEC[o.name] || SPEC[o.parent && o.parent.name]);
    if (!spec) return;
    const [zaName, kind, sex, sys15, hostName, zoom] = spec;
    const mesh = new THREE.Mesh(withLobuleUVs(o.geometry.clone().applyMatrix4(o.matrixWorld), ctx.yOffset, zoom),
      new THREE.MeshStandardMaterial({ ...lobuleTextures(), bumpScale: 1.6, roughness: 0.42, metalness: 0, clippingPlanes: ctx.clip || [] }));
    Object.assign(mesh.userData, { zaName, structId: 'adipose_tissue', system: sys15 });
    const group = new THREE.Group();
    group.name = zaName;
    group.add(mesh);
    const host = hostName ? ctx.find(hostName) : null;
    out.push({
      zaName, canonId: 'adipose_tissue', sys15, group, meshes: [mesh], source: 'model', sex, host, fat: kind,
      isCardiacCap: sys15 === 'heart', explodeVec: host ? host.explodeVec.clone() : new THREE.Vector3()
    });
  });
  return out;
}
