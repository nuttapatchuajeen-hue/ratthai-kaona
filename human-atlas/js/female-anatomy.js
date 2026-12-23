/* ═══════════════════════════════════════════════════════════════════════════
   female-anatomy.js — อวัยวะเพศหญิงสำหรับ Bio-Atlas 3D
   • source 'hra'   = โมเดลจริงจาก Human Reference Atlas (Visible Human Female) CC BY 4.0
   • source 'model' = แบบจำลองที่ปั้นตามตำรากายวิภาค (ชุด HRA ไม่มีส่วนนี้)
   พิกัดเป็นเมตร พื้น y = 0 เหมือนชิ้นที่สร้างเองใน realistic-engine.js
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';

const COL = {
  uterus: '#CF7F86', cervix: '#D9949A', endo: '#B8545F', tube: '#DB949A', ovary: '#E8CDB0',
  vagina: '#D4838C', mucosa: '#D9938F', skin: '#DDAE9C', erectile: '#B65A6B', glans: '#D98A94',
  fat: '#EFCF86', lobe: '#E3A08F', duct: '#F0DCC4', ligament: '#E9E4DA', areola: '#B9786A',
  urethra: '#E0B48A', artery: '#DE6A66', vein: '#7C7FD0'
};

/* HRA node name -> [display name, dossier id, colour, opacity] */
const HRA = {
  VH_F_fundus_of_uterus: ['Fundus of uterus', 'uterus', COL.uterus],
  VH_F_body_of_uterus: ['Body of uterus', 'uterus', COL.uterus],
  VH_F_anterior_wall_of_uterus: ['Anterior wall of uterus', 'uterus', COL.uterus],
  VH_F_posterior_wall_of_uterus: ['Posterior wall of uterus', 'uterus', COL.uterus],
  VH_F_cornua: ['Cornua of uterus', 'uterus', COL.uterus],
  VH_F_lower_uterine_segment: ['Isthmus of uterus', 'uterus', COL.uterus],
  VH_F_cervix: ['Cervix of uterus', 'uterus', COL.cervix],
  VH_F_internal_cervical_os: ['Internal os of cervix', 'uterus', COL.endo],
  VH_F_external_cervical_os: ['External os of cervix', 'uterus', COL.endo],
  VH_F_cervicovaginal_junction: ['Cervicovaginal junction', 'vagina_vulva', COL.vagina],
  VH_F_abdominal_ostium_of_uterine_tube: ['Ostium of uterine tube', 'ovaries_tubes', COL.endo],
  VH_F_left_ovary: ['Ovary.l', 'ovaries_tubes', COL.ovary],
  VH_F_right_ovary: ['Ovary.r', 'ovaries_tubes', COL.ovary],
  VH_F_isthmus_of_fallopian_tube: ['Isthmus of uterine tube', 'ovaries_tubes', COL.tube],
  VH_F_ampulla_of_uterine_tube: ['Ampulla of uterine tube', 'ovaries_tubes', COL.tube],
  VH_F_uterine_tube_infundibulum: ['Infundibulum of uterine tube', 'ovaries_tubes', COL.tube],
  VH_F_fibria_of_uterine_tube: ['Fimbriae of uterine tube', 'ovaries_tubes', COL.endo],
  VH_F_mammary_lobes: ['Lobes of mammary gland', 'mammary_glands', COL.lobe],
  VH_F_main_lactiferous_ducts: ['Lactiferous ducts', 'mammary_glands', COL.duct],
  VH_F_main_lactiferous_sinuses: ['Lactiferous sinuses', 'mammary_glands', COL.duct],
  VH_F_suspensory_ligaments: ['Suspensory ligaments of breast', 'mammary_glands', COL.ligament],
  VH_F_fat: ['Adipose tissue of breast', 'mammary_glands', COL.fat, 0.26],
  VH_F_areola: ['Areola', 'mammary_glands', COL.areola],
  VH_F_areolar_tubercles: ['Areolar glands', 'mammary_glands', COL.areola],
  VH_F_nipple: ['Nipple', 'mammary_glands', COL.areola]
};

/* Pelvic organs keep their true HRA size and mutual position; only shifted into this pelvis. */
const PELVIC = new THREE.Matrix4().makeTranslation(0.0125, 0.8555, 0.063);
/* Breast: scaled about the nipple to this rib cage. The left side mirrors the right one. */
const BREAST = { nipple: [-0.1155, 0.393, 0.086], target: [-0.088, 1.300, 0.141], scale: 0.78 };

function mat(color, clip, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color), roughness: 0.38, metalness: 0.03,
    transparent: opacity < 1, opacity, depthWrite: opacity >= 0.85,
    side: THREE.FrontSide, clippingPlanes: clip || []
  });
}

function entry(zaName, canonId, sys15, meshes, source, baseOpacity) {
  const group = new THREE.Group();
  group.name = zaName;
  meshes.forEach(m => {
    m.userData.zaName = zaName;
    m.userData.structId = canonId;
    m.userData.system = sys15;
    group.add(m);
  });
  const ex = canonId === 'mammary_glands' ? [0, 0, 0.16] : canonId === 'vagina_vulva' ? [0, -0.07, 0.10] : [0, -0.02, 0.14];
  return { zaName, canonId, sys15, group, meshes, source, baseOpacity, sex: 'female', explodeVec: new THREE.Vector3(...ex) };
}

/* Real HRA meshes */
export function buildHraFemaleEntries(gltf, clip) {
  gltf.scene.updateMatrixWorld(true);
  const s = BREAST.scale, n = BREAST.nipple, t = BREAST.target;
  const breastR = new THREE.Matrix4().makeTranslation(...t)
    .multiply(new THREE.Matrix4().makeScale(s, s, s))
    .multiply(new THREE.Matrix4().makeTranslation(-n[0], -n[1], -n[2]));
  const breastL = new THREE.Matrix4().makeScale(-1, 1, 1).multiply(breastR);

  const out = [];
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    let node = o, raw = '';
    while (node && !raw) { raw = (node.userData && node.userData.za_name) || ''; node = node.parent; }
    const sideM = /_([LR])$/.exec(raw);
    const spec = HRA[raw] || HRA[raw.replace(/_[LR]$/, '')];
    if (!spec) return;
    const [label, canonId, color, opacity] = spec;
    const add = (xf, suffix) => {
      const m = new THREE.Mesh(o.geometry, mat(color, clip, opacity));
      new THREE.Matrix4().multiplyMatrices(xf, o.matrixWorld).decompose(m.position, m.quaternion, m.scale);
      out.push(entry(label + suffix, canonId, 'reproductive', [m], 'hra', opacity));
    };
    if (canonId === 'mammary_glands') { add(breastR, '.r'); add(breastL, '.l'); }
    else add(PELVIC, sideM ? '.' + sideM[1].toLowerCase() : '');
  });
  return out;
}

/* Closed elliptical tube along a curve. radii: [[lateral, normal], ...] spread evenly over the length. */
function sweep(points, radii, seg = 40, ring = 20) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const pos = [], idx = [], X = new THREE.Vector3(1, 0, 0);
  const at = u => {
    const f = u * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)), k = f - i;
    const e = k * k * (3 - 2 * k);
    return [0, 1].map(c => radii[i][c] + (radii[i + 1][c] - radii[i][c]) * e);
  };
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPoint(u), tan = curve.getTangent(u);
    const side = X.clone().addScaledVector(tan, -X.dot(tan)).normalize();
    const nor = new THREE.Vector3().crossVectors(tan, side);
    const cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - Math.min(u, 1 - u) / 0.07), 2)));
    const [a, b] = at(u);
    for (let j = 0; j < ring; j++) {
      const q = (j / ring) * Math.PI * 2;
      const v = p.clone().addScaledVector(side, Math.cos(q) * a * cap).addScaledVector(nor, Math.sin(q) * b * cap);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) {
    const A = i * ring + j, B = i * ring + (j + 1) % ring, C = A + ring, D = B + ring;
    idx.push(A, B, C, B, D, C);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* Textbook-proportioned schematic parts: vagina, vulva, erectile tissue, short urethra, ovarian vessels */
export function buildSchematicFemaleEntries(clip) {
  const both = (pts, radii, color, opacity) => {
    const m = mat(color, clip, opacity);
    return [-1, 1].map(s => new THREE.Mesh(sweep(pts.map(p => [p[0] * s, p[1], p[2]]), radii), m));
  };
  const one = (pts, radii, color) => [new THREE.Mesh(sweep(pts, radii), mat(color, clip))];
  const V = 'vagina_vulva', R = 'reproductive';

  const list = [
    // ~7.5 cm, flattened front to back, between bladder/urethra and rectum
    entry('Vagina (schematic)', V, R, one(
      [[0, 0.866, -0.019], [0, 0.855, -0.026], [0, 0.838, -0.029], [0, 0.820, -0.0215], [0, 0.804, -0.008], [0, 0.793, 0.003]],
      [[0.016, 0.007], [0.016, 0.0055], [0.014, 0.0045], [0.012, 0.0045], [0.009, 0.004]], COL.vagina), 'model'),
    // ~4 cm
    entry('Female urethra (schematic)', 'urinary_bladder', 'urinary', one(
      [[0, 0.823, -0.010], [0, 0.811, -0.001], [0, 0.803, 0.009], [0, 0.797, 0.018]],
      [[0.0036, 0.0036], [0.003, 0.003], [0.003, 0.003]], COL.urethra), 'model'),
    entry('Labia majora (schematic)', V, R, both(
      [[0.010, 0.826, 0.060], [0.017, 0.808, 0.050], [0.019, 0.794, 0.030], [0.017, 0.787, 0.006], [0.009, 0.786, -0.018]],
      [[0.007, 0.006], [0.0095, 0.008], [0.0095, 0.008], [0.008, 0.007], [0.005, 0.004]], COL.skin, 0.55), 'model', 0.55),
    entry('Labia minora (schematic)', V, R, both(
      [[0.0012, 0.812, 0.047], [0.0040, 0.803, 0.041], [0.0062, 0.794, 0.026], [0.0062, 0.790, 0.008], [0.0040, 0.789, -0.004], [0.0008, 0.790, -0.011]],
      [[0.0012, 0.002], [0.0015, 0.005], [0.0016, 0.0075], [0.0016, 0.0065], [0.0014, 0.0035], [0.001, 0.0012]], COL.mucosa), 'model'),
    entry('Clitoris: glans & body (schematic)', V, R, one(
      [[0, 0.811, 0.026], [0, 0.817, 0.036], [0, 0.813, 0.044], [0, 0.806, 0.045]],
      [[0.0045, 0.004], [0.0045, 0.004], [0.0035, 0.0035], [0.004, 0.004]], COL.glans), 'model'),
    entry('Clitoris: crura (schematic)', V, R, both(
      [[0.001, 0.811, 0.027], [0.011, 0.806, 0.018], [0.022, 0.797, 0.000], [0.032, 0.789, -0.018]],
      [[0.004, 0.004], [0.004, 0.004], [0.0035, 0.0035], [0.002, 0.002]], COL.erectile), 'model'),
    entry('Bulbs of vestibule (schematic)', V, R, both(
      [[0.004, 0.807, 0.026], [0.011, 0.801, 0.014], [0.014, 0.797, 0.001], [0.012, 0.795, -0.008]],
      [[0.0025, 0.003], [0.0045, 0.0055], [0.005, 0.007], [0.003, 0.004]], COL.erectile), 'model')
  ];

  // Ovarian vessels follow the upper course of the gonadal vessels, then turn medially to the ovary
  const vessel = (s, a, end) => [[s * end[0], end[1], end[2]], [s * 0.036, 1.036, 0.021 + a], [s * 0.045, 1.006, 0.014 + a],
    [s * 0.049, 0.976, 0.007 + a], [s * 0.057, 0.945, 0.004 + a], [s * 0.056, 0.924, 0.014 + a]];
  [[1, 'l'], [-1, 'r']].forEach(([s, k]) => {
    list.push(entry(`Ovarian artery.${k} (schematic)`, 'thoracic_abdominal_aorta', 'arteries',
      one(vessel(s, 0, [s > 0 ? 0.020 : 0.004, 1.064, 0.029]), [[0.0014, 0.0014], [0.0011, 0.0011]], COL.artery), 'model'));
    list.push(entry(`Ovarian vein.${k} (schematic)`, 'inferior_vena_cava', 'veins',
      one(vessel(s, 0.003, [s > 0 ? 0.014 : 0.015, 1.084, 0.029]), [[0.0018, 0.0018], [0.0014, 0.0014]], COL.vein), 'model'));
  });
  list.push(...pelvicVessels(clip));
  return list;
}

/* Uterine, vaginal and terminal internal pudendal vessels, in mm, left side (mirrored for the right).
   Trunks start inside the real internal iliac / internal pudendal meshes; tips end inside the organ supplied. */
function pelvicVessels(clip) {
  const UTERINE_A = [[32, 921, -14], [33, 910, -10], [34, 895, -13], [28, 883, -19], [20, 880, -14], [17, 882, -7], [19, 885, -2],
    [16, 887, 3], [22, 889, 7], [21, 892, 12], [26, 894, 16], [28, 898, 21], [38, 903, 23], [48, 911, 19], [56, 923, 14.3]];
  const UTERINE_V = [[27, 934, -12], [31, 918, -18], [32, 904, -19], [31, 892, -20], [26, 880, -23], [19, 877, -17], [18, 879, -9],
    [18, 882, -3], [19, 884, 3], [23, 886, 8], [23, 889, 13], [28, 891, 17], [29, 895, 22], [24, 899, 23]];
  const VAGINAL_A = [[33, 919, -15], [36, 911, -9], [43, 898, -11], [45, 883, -15], [42, 862, -14], [31, 845, -18], [18, 836, -27], [15, 826, -24], [13, 815, -17], [11, 803, -7]];
  const VAGINAL_V = [[28, 933, -12], [34, 921, -7], [42, 906, -8], [47, 893, -12], [47, 880, -16], [45, 858, -14], [33, 841, -20], [18, 832, -29], [15, 822, -25], [13, 811, -18], [11, 800, -8]];
  const TRUNK = [[38, 807, -37], [34, 803, -29], [30, 802, -20]];
  const v3 = (p, k) => new THREE.Vector3(p[0] * k, p[1] / 1000, p[2] / 1000);
  const tube = (pts, r, k, m) => new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(p, k / 1000))), pts.length * 10, r / 1000, 10, false), m);

  const out = [];
  const vessel = (name, canonId, vein, side, paths, r) => {
    const m = mat(vein ? COL.vein : COL.artery, clip), k = side === 'r' ? -1 : 1;
    out.push(entry(`${name}${side ? '.' + side : ''} (schematic)`, canonId, vein ? 'veins' : 'arteries', paths.map(p => tube(p, r, k, m)), 'model'));
  };
  const V = 'vagina_vulva';
  ['l', 'r'].forEach(side => {
    vessel('Uterine artery', 'uterus', false, side, [UTERINE_A], 1.2);
    vessel('Uterine vein', 'uterus', true, side, [UTERINE_V], 1.4);
    vessel('Vaginal artery', V, false, side, [VAGINAL_A], 0.9);
    vessel('Vaginal vein', V, true, side, [VAGINAL_V], 1.1);
    vessel('Perineal artery & posterior labial branches', V, false, side, [
      [...TRUNK, [23, 795, -8], [19, 791, 4], [18, 791, 16]], [[23, 795, -8], [15, 791, 0], [8, 790, 8]]], 0.7);
    vessel('Artery of bulb of vestibule', V, false, side, [[[30, 802, -20], [22, 800, -10], [14, 797, 0]]], 0.7);
    vessel('Deep artery of clitoris', V, false, side, [[[30, 802, -20], [26, 802, -7], [16, 806, 11], [7, 810, 22], [2, 813, 29]]], 0.6);
    vessel('Dorsal artery of clitoris', V, false, side, [[[30, 802, -20], [27, 805, -7], [17, 811, 11], [8, 817, 24], [2.5, 821.5, 33], [2, 820, 41], [1.8, 811, 48]]], 0.6);
  });
  vessel('Deep dorsal vein of clitoris', V, true, '', [
    [[2.6, 817.6, 33.2], [1.4, 820.5, 34.5], [0, 822.6, 37], [0, 819.5, 44], [0, 811, 49]], [[-2.6, 817.6, 33.2], [-1.4, 820.5, 34.5], [0, 822.6, 37]]], 0.8);
  return out;
}

/* These run down to the scrotum in the (male) source body; in the female they end in the labia majora. */
export const LABIAL_BRANCHES = /^(superficial external pudendal artery|external pudendal veins|genital branch of genitofemoral nerve)/i;

/* Tail below y = 0.80 redirected into the labium majus of its side. */
export const labialBranchGeometry = (mesh, yOffset) => rerouteTail(mesh, yOffset, 0.80, (x0, z0, side) =>
  new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(x0, 0.80, z0),
    new THREE.Vector3(side * 0.019, 0.792, z0 - 0.010),
    new THREE.Vector3(x0 + side * 0.001, 0.791, z0 - 0.034)));

/* Both sexes: the source mesh of this thigh nerve stops in mid-air medial to the thigh.
   Its tail is laid down to the great saphenous vein, with the tip tucked against the vein. */
export const THIGH_CUTANEOUS_BRANCH = /^medial crural cutaneous branches of saphenous nerve/i;
export const thighBranchGeometry = (mesh, yOffset) => rerouteTail(mesh, yOffset, 0.815, (x0, z0, side) =>
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(x0, 0.815, z0),
    new THREE.Vector3(side * 0.0415, 0.785, 0.0485),
    new THREE.Vector3(side * 0.0395, 0.745, 0.0425),
    new THREE.Vector3(side * 0.0375, 0.700, 0.0345)]));

/* Copy of a mesh's geometry with everything below Y0 moved onto a new centre line.
   Tube slices are moved, not rescaled, so the calibre stays the same. */
function rerouteTail(mesh, yOffset, Y0, makePath) {
  const BINS = 24;
  mesh.updateMatrix();
  const toBody = new THREE.Matrix4().makeTranslation(0, yOffset, 0).multiply(mesh.matrix);
  const fromBody = toBody.clone().invert();
  const g = mesh.geometry.clone();
  const src = mesh.geometry.attributes.position;
  const v = [];
  let yMin = Infinity;
  for (let i = 0; i < src.count; i++) {
    v.push(new THREE.Vector3().fromBufferAttribute(src, i).applyMatrix4(toBody));
    yMin = Math.min(yMin, v[i].y);
  }
  if (yMin > Y0 - 0.01) return g;

  // Centre line of the original tail, by height
  const span = Y0 - yMin, sum = Array.from({ length: BINS + 1 }, () => [0, 0, 0]);
  v.forEach(p => {
    if (p.y > Y0) return;
    const b = sum[Math.round((Y0 - p.y) / span * BINS)];
    b[0] += p.x; b[1] += p.z; b[2]++;
  });
  const known = sum.map((b, i) => b[2] ? [i, b[0] / b[2], b[1] / b[2]] : null).filter(Boolean);
  const centre = f => {
    let k = known.findIndex(q => q[0] >= f);
    if (k <= 0) return k === 0 ? known[0] : known[known.length - 1];
    const a = known[k - 1], c = known[k], u = (f - a[0]) / (c[0] - a[0]);
    return [f, a[1] + (c[1] - a[1]) * u, a[2] + (c[2] - a[2]) * u];
  };
  const [, x0, z0] = centre(0), side = Math.sign(x0) || 1;
  const path = makePath(x0, z0, side);

  const pos = new Float32Array(src.count * 3), X = new THREE.Vector3(1, 0, 0);
  v.forEach((p, i) => {
    if (p.y < Y0) {
      const t = (Y0 - p.y) / span, c = centre(t * BINS), k = Math.min(1, t * 6);
      const q = path.getPoint(t), tan = path.getTangent(t);
      const up = new THREE.Vector3().crossVectors(X, tan).normalize(); // slice plane turns with the new direction
      const flat = new THREE.Vector3(0, 0, 1), dz = p.z - c[2];
      if (up.z < 0) up.negate();
      p.set(q.x + p.x - c[1], q.y, q.z).addScaledVector(flat.lerp(up, k).normalize(), dz);
    }
    p.applyMatrix4(fromBody).toArray(pos, i * 3);
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/* Female mode: the bladder is smaller than the source (male) one, so the last ~4 cm of each ureter is
   replaced by a new tail that passes under the uterine artery and enters the back of the bladder. */
export const URETER = /^ureter\.[lr]$/i;
export function femaleUreterGeometry(mesh, yOffset) {
  const CUT = 0.890, left = /l$/i.test(mesh.userData.zaName);
  const tail = left
    ? [[40, 893, -32], [39.5, 884, -33.5], [36, 872, -28], [29, 860, -19], [21, 849, -11]]
    : [[-39, 893, -23], [-36.5, 883, -26.5], [-33, 871, -25], [-28, 860, -19], [-21, 849, -11]];
  mesh.updateMatrix();
  const toBody = new THREE.Matrix4().makeTranslation(0, yOffset, 0).multiply(mesh.matrix);
  const src = mesh.geometry, p = src.attributes.position, n = src.index ? src.index.count : p.count;
  const at = i => src.index ? src.index.getX(i) : i;
  const height = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(toBody).y);
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tail.map(q => new THREE.Vector3(...q).multiplyScalar(0.001))), 48, 0.0019, 12, false);
  tube.applyMatrix4(toBody.clone().invert());

  const pos = [], idx = [];
  for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
  pos.push(...tube.attributes.position.array);
  for (let i = 0; i < n; i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)];
    if (t.every(k => height[k] > CUT)) idx.push(...t);
  }
  const flip = toBody.determinant() < 0, ti = tube.index.array; // keep faces outward on mirrored meshes
  for (let i = 0; i < ti.length; i += 3) idx.push(ti[i] + p.count, ti[i + (flip ? 2 : 1)] + p.count, ti[i + (flip ? 1 : 2)] + p.count);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
