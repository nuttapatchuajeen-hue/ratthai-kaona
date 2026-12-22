/* ═══════════════════════════════════════════════════════════════════════════
   pathology-engine.js — เครื่องยนต์ 3 มิติแสดงพยาธิสภาพบนอวัยวะจริง (Z-Anatomy GLB)
   โหลดอวัยวะจริงจาก local Draco GLB · เทียบเคียงคู่ (ปกติ | พยาธิสภาพ) หรือ Morph เดี่ยว
   ปรับความรุนแรง 0–100% เรียลไทม์ · จำลองการรักษา (Stent / Thrombectomy / Relief)
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ── 1. Procedural Pathological PBR Textures ────────────────────────────── */
function makePathologyTextures() {
  function gen(size, fn) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    fn(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  // Cirrhosis nodular bump texture
  const nodularBump = gen(256, (ctx, s) => {
    ctx.fillStyle = '#505050'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 6 + Math.random() * 14;
      const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 1, x, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.7, '#a8a8a8');
      g.addColorStop(1, '#222222');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  nodularBump.repeat.set(3, 3);

  // Anthracotic lung mottled tar color texture
  const lungTar = gen(256, (ctx, s) => {
    ctx.fillStyle = '#9aa0a6'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 3 + Math.random() * 14;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(20,24,30,0.58)' : 'rgba(55,62,70,0.42)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // Spiderweb carbon lobular lines
    ctx.strokeStyle = 'rgba(15,18,22,0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      const x = Math.random() * s, y = Math.random() * s;
      ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 48, y + (Math.random() - 0.5) * 48);
      ctx.stroke();
    }
  });
  lungTar.colorSpace = THREE.SRGBColorSpace;
  lungTar.repeat.set(2.5, 2.5);

  return { nodularBump, lungTar };
}

/* ── 2. Organ Extraction Specs from Local Z-Anatomy GLBs ────────────────── */
const ORGAN_EXTRACTORS = {
  coronary_mi: {
    files: ['cardiovascular'],
    organYaw: -0.24, // Slight left-oblique turn exposes the LAD groove and anterior Left Ventricle cleanly!
    baseColor: name => {
      if (/artery|aorta/i.test(name)) return '#DC2626';
      if (/vein|vena cava|sinus|pulmonary trunk|bifurcation/i.test(name)) return '#2563EB';
      return '#C84B52';
    },
    match: name => /(left ventricle|right ventricle|left atrium|right atrium|anterior interventricular artery|left coronary artery|circumflex artery of heart|right coronary artery|coronary sinus|ascending aorta|pulmonary trunk|superior vena cava|papillary muscle|coronary leaflet|septal branches of anterior interventricular)/i.test(name)
  },
  lung_copd_ca: {
    files: ['visceral'],
    organYaw: 0.08,
    baseColor: name => /trachea|bronch/i.test(name) ? '#B8CBD4' : '#E29EA6',
    match: name => /(lobe of (left|right) lung|trachea|main bronchus|lobar bronchus|intermediate bronchus)/i.test(name)
  },
  liver_cirrhosis: {
    files: ['visceral'],
    organYaw: 0.16,
    baseColor: name => /gallbladder|bile/i.test(name) ? '#5A9B50' : '#9E403B',
    match: name => /(^liver$|segment of liver|gallbladder|bile duct)/i.test(name)
  },
  ischemic_stroke: {
    files: ['nervous', 'cardiovascular'],
    organYaw: -0.68, // Turns Left hemisphere (+X) squarely toward viewer so Left MCA stroke shines!
    baseColor: (name, file) => file === 'cardiovascular' ? '#DC2626' : '#E4C7B5',
    match: (name, file, worldPos) => {
      if (file === 'cardiovascular') {
        return /(middle cerebral artery|anterior cerebral artery|internal carotid artery|callosomarginal|insular branches)/i.test(name) && worldPos.y > 1.50;
      }
      return worldPos.y > 1.48 && /(gyrus|sulcus|cerebell|pons|medulla|midbrain|hippocamp|corpus callosum|thalam|cortex|lobe|cuneus|precuneus|opercul)/i.test(name);
    }
  },
  nephrolithiasis: {
    files: ['visceral'],
    organYaw: 0.06,
    baseColor: name => /ureter/i.test(name) ? '#E2B988' : /bladder/i.test(name) ? '#D88D82' : '#9E4742',
    match: name => /^(kidney\.?[lr]|ureter\.?[lr]|urinary bladder)$/i.test(name)
  },
  knee_oa: {
    files: ['skeletal', 'joints'],
    organYaw: -0.22,
    baseColor: name => {
      if (/meniscus/i.test(name)) return '#7BC0D6';
      if (/ligament|cruciate/i.test(name)) return '#DFCAA0';
      return '#EAE0CA';
    },
    cropKneeY: true,
    match: name => /^(femur\.?r|tibia\.?r|fibula\.?r|patella\.?r|medial meniscus\.?r|lateral meniscus\.?r|anterior cruciate ligament\.?r|posterior cruciate ligament\.?r|fibular collateral ligament\.?r|(deep|superficial) part of tibial collateral ligament\.?r|meniscopatellar ligament\.?r)$/i.test(name)
  },
  disc_herniation: {
    files: ['skeletal', 'joints'],
    organYaw: 2.38, // Rotates each spine individually to posterolateral view while keeping Healthy=Left, Disease=Right!
    baseColor: (name, file) => file === 'joints' ? '#6BB6C8' : '#EAE0CA',
    match: name => /^(vertebra l[1-5]|sacrum|intervertebral disc l[1-5].*)$/i.test(name)
  },
  peptic_ulcer: {
    files: ['visceral'],
    organYaw: 0.12,
    baseColor: name => /pancreas/i.test(name) ? '#E8C468' : /duodenum/i.test(name) ? '#D98E7C' : '#D4766E',
    match: name => /^(stomach|duodenum|pancreas)$/i.test(name)
  }
};

/* ── 3. Main Pathology 3D Studio Factory ────────────────────────────────── */
export function createPathologyStudio(canvas, clippingPlanes) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 60);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.65;

  const hemi = new THREE.HemisphereLight(0xFFFDF8, 0x7A8B9C, 0.72);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xFFF8F0, 1.30);
  key.position.set(4, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xD8EEFF, 0.55);
  fill.position.set(-5, 3, 3);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0x99F6E4, 0.48);
  rim.position.set(0, 4, -5);
  scene.add(rim);

  // Calibrated pedestal grid
  const grid = new THREE.GridHelper(8, 32, 0x0F766E, 0x94A3B8);
  grid.position.y = -1.55;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  scene.add(grid);

  const textures = makePathologyTextures();
  const draco = new DRACOLoader();
  draco.setDecoderPath('./draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const glbCache = new Map(); // fileKey -> Array<{ name, geometry, worldCenter }>
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  async function ensureGlb(fileKey) {
    if (glbCache.has(fileKey)) return glbCache.get(fileKey);
    const gltf = await loader.loadAsync(`./models/${fileKey}.glb`);
    gltf.scene.updateMatrixWorld(true);
    const assocMap = gltf.parser && gltf.parser.associations;
    const gltfNodes = (gltf.parser && gltf.parser.json && gltf.parser.json.nodes) || [];
    const list = [];
    gltf.scene.traverse(obj => {
      if (!obj.isMesh || !obj.geometry) return;
      const g = obj.geometry.clone();
      g.applyMatrix4(obj.matrixWorld);
      g.computeBoundingBox();
      const c = new THREE.Vector3();
      g.boundingBox.getCenter(c);

      // Recover exact original GLTF node name before Three.js stripped dots or appended primitive suffixes!
      let origName = null;
      if (assocMap) {
        const aSelf = assocMap.get(obj);
        const aPar = obj.parent ? assocMap.get(obj.parent) : null;
        const nIdx = (aSelf && aSelf.nodes !== undefined) ? aSelf.nodes
                   : (aPar && aPar.nodes !== undefined) ? aPar.nodes : undefined;
        if (nIdx !== undefined && gltfNodes[nIdx] && gltfNodes[nIdx].name) {
          origName = gltfNodes[nIdx].name;
        }
      }
      const rawName = (origName || obj.name || obj.parent?.name || 'Structure')
        .replace(/_/g, ' ')
        .replace(/\.\d{3}$/, '')
        .trim();
      list.push({ name: rawName, geometry: g, worldCenter: c });
    });
    glbCache.set(fileKey, list);
    return list;
  }

  // Crop long bone geometry smoothly around a target Y range (for Knee OA specimen!)
  function cropGeometryY(srcGeom, yMin, yMax) {
    const g = srcGeom.index ? srcGeom.toNonIndexed() : srcGeom.clone();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const newPos = [], newNorm = [];
    for (let i = 0; i < pos.count; i += 3) {
      const y0 = pos.getY(i), y1 = pos.getY(i + 1), y2 = pos.getY(i + 2);
      const yc = (y0 + y1 + y2) / 3;
      if (yc >= yMin && yc <= yMax) {
        for (let k = 0; k < 3; k++) {
          newPos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
          if (norm) newNorm.push(norm.getX(i + k), norm.getY(i + k), norm.getZ(i + k));
        }
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
    if (newNorm.length) out.setAttribute('normal', new THREE.Float32BufferAttribute(newNorm, 3));
    else out.computeVertexNormals();
    out.computeBoundingBox();
    return out;
  }

  let activeCtx = null; // Holds both healthyGroup & diseaseGroup, lesions, updateSeverity(), tick()

  function clearStage() {
    stageRoot.traverse(o => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => m && m.dispose());
      }
      if (o.isMesh && o.userData.ownedGeom && o.geometry) o.geometry.dispose();
    });
    while (stageRoot.children.length) stageRoot.remove(stageRoot.children[0]);
    activeCtx = null;
  }

  function matPbr(hex, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      roughness: opts.roughness ?? 0.42,
      metalness: opts.metalness ?? 0.04,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1.0,
      depthWrite: opts.depthWrite ?? !opts.transparent,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clippingPlanes || []
    });
  }

  // Build normalized healthy & diseased clone pairs from real GLB meshes
  function buildOrganPair(extracted) {
    const rawBox = new THREE.Box3();
    extracted.forEach(item => {
      if (!item.geom.boundingBox) item.geom.computeBoundingBox();
      rawBox.union(item.geom.boundingBox);
    });
    const center = new THREE.Vector3(), size = new THREE.Vector3();
    rawBox.getCenter(center);
    rawBox.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const normScale = 1.98 / maxDim;

    function makeCopy(isDisease) {
      const root = new THREE.Group();
      const inner = new THREE.Group();
      inner.scale.setScalar(normScale);
      inner.position.copy(center).multiplyScalar(-normScale);
      root.add(inner);

      const items = [];
      extracted.forEach(ex => {
        const m = matPbr(ex.color, { roughness: 0.40 });
        const mesh = new THREE.Mesh(ex.geom, m);
        mesh.userData.organPart = ex.name;
        mesh.userData.side = isDisease ? 'disease' : 'healthy';
        inner.add(mesh);
        const bc = new THREE.Vector3();
        ex.geom.boundingBox.getCenter(bc);
        // Normalized coordinate of this mesh inside `root`
        const localCenter = bc.clone().sub(center).multiplyScalar(normScale);
        const localMin = ex.geom.boundingBox.min.clone().sub(center).multiplyScalar(normScale);
        const localMax = ex.geom.boundingBox.max.clone().sub(center).multiplyScalar(normScale);
        items.push({ name: ex.name, file: ex.file, mesh, mat: m, baseColor: new THREE.Color(ex.color), localCenter, localMin, localMax });
      });

      const normBox = new THREE.Box3().setFromObject(root);
      const lesionGroup = new THREE.Group();
      root.add(lesionGroup);
      return { root, inner, items, normBox, lesionGroup };
    }

    return { healthy: makeCopy(false), disease: makeCopy(true) };
  }

  function addOwnedMesh(parent, geom, mat, pos, rot, scl) {
    const m = new THREE.Mesh(geom, mat);
    m.userData.ownedGeom = true;
    m.userData.side = 'disease';
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    parent.add(m);
    return m;
  }

  /* ── 4. Disease-Specific Realistic 3D Lesion Builders ───────────────────── */
  function attachPathologyEffects(diseaseId, pair) {
    const d = pair.disease;
    const h = pair.healthy;
    const b = d.normBox;
    const bSize = new THREE.Vector3(); b.getSize(bSize);
    const bMid = new THREE.Vector3(); b.getCenter(bMid);
    const find = re => d.items.find(it => re.test(it.name));
    const findAll = re => d.items.filter(it => re.test(it.name));

    let applySeverity = () => {};
    let tickAnim = () => {};

    /* ── 1. CORONARY ARTERY DISEASE & ACUTE STEMI ── */
    if (diseaseId === 'coronary_mi') {
      const lad = find(/anterior interventricular artery/i) || find(/left coronary/i);
      const lv = find(/left ventricle/i);
      const ladPos = lad ? lad.localCenter.clone().add(new THREE.Vector3(0.03, 0.06, 0.13)) : new THREE.Vector3(0.18, 0.12, 0.52);
      const lvCenter = lv ? lv.localCenter.clone().add(new THREE.Vector3(0.09, -0.10, 0.22)) : new THREE.Vector3(0.22, -0.22, 0.42);

      // Surgically proportioned yellow fatty atherosclerotic plaque collar around proximal LAD
      const plaqueMat = matPbr('#EAB308', { roughness: 0.30, doubleSide: true });
      const plaque = addOwnedMesh(d.lesionGroup, new THREE.CapsuleGeometry(0.068, 0.19, 10, 16), plaqueMat, [ladPos.x, ladPos.y, ladPos.z], [0.12, 0, -0.38]);
      plaque.userData.organPart = 'คราบไขมัน Atherosclerotic Plaque (LAD)';

      // Dark crimson occlusive thrombus
      const clotMat = matPbr('#991B1B', { roughness: 0.25, doubleSide: true });
      const clot = addOwnedMesh(d.lesionGroup, new THREE.SphereGeometry(0.088, 16, 14), clotMat, [ladPos.x + 0.01, ladPos.y + 0.02, ladPos.z + 0.04]);
      clot.userData.organPart = 'ลิ่มเลือดอุดตันเฉียบพลัน (Occlusive Thrombus)';

      // Fine metallic PCI Stent (visible ONLY when treatment toggle ON!)
      const stentMat = matPbr('#38BDF8', { roughness: 0.22, metalness: 0.85, wireframe: true });
      const stent = addOwnedMesh(d.lesionGroup, new THREE.CylinderGeometry(0.074, 0.074, 0.26, 14, 6, true), stentMat, [ladPos.x, ladPos.y, ladPos.z], [0.12, 0, -0.38]);
      stent.userData.organPart = 'ขดลวดค้ำยันหลอดเลือดหัวใจ (PCI Stent)';
      stent.visible = false;

      // Snug infarcted anterior apical myocardium overlay patch
      const infMat = matPbr('#4C1D3D', { roughness: 0.65, transparent: true, opacity: 0.0, depthWrite: false, doubleSide: true });
      const infPatch = addOwnedMesh(d.lesionGroup, new THREE.SphereGeometry(0.32, 20, 16), infMat, [lvCenter.x, lvCenter.y, lvCenter.z], [0, 0, 0], [0.95, 1.12, 0.68]);
      infPatch.userData.organPart = 'โซนกล้ามเนื้อหัวใจขาดเลือด–ตาย (Anterior STEMI)';

      const cHealthyLV = new THREE.Color('#C84B52'), cIschemicLV = new THREE.Color('#6E3548');

      applySeverity = (sev, treated) => {
        const eff = treated ? sev * 0.18 : sev;
        plaque.visible = sev > 0.05;
        plaque.scale.setScalar(0.45 + sev * (treated ? 0.30 : 0.95));
        clot.visible = !treated && sev > 0.55;
        clot.scale.setScalar(Math.max(0.01, (sev - 0.45) * 2.0));
        stent.visible = treated && sev > 0.1;
        infPatch.visible = eff > 0.25;
        infMat.opacity = Math.min(0.62, Math.max(0, (eff - 0.2) * 0.78));
        if (lv) lv.mat.color.copy(cHealthyLV).lerp(cIschemicLV, eff * 0.85);
        if (lad) {
          lad.mat.color.set(treated ? '#EF4444' : sev > 0.55 ? '#6B1D24' : '#DC2626');
          lad.mat.emissive.set(treated ? '#0F766E' : sev > 0.55 ? '#991B1B' : '#000000');
          lad.mat.emissiveIntensity = sev > 0.2 ? 0.35 : 0;
        }
      };

      tickAnim = (t, sev, treated) => {
        // Healthy heart beats crisp 72 BPM; diseased heart beats stiff/hypokinetic unless treated!
        const bh = 1 + 0.028 * Math.pow(Math.max(0, Math.sin(t * 4.4)), 4);
        h.root.scale.setScalar(bh);
        const eff = treated ? sev * 0.2 : sev;
        const amp = 0.028 * (1 - eff * 0.65);
        const bd = 1 + amp * Math.pow(Math.max(0, Math.sin(t * (4.4 + eff * 1.4))), 4);
        d.root.scale.setScalar(bd);
        if (clot.visible) { clot.material.emissive.set('#DC2626'); clot.material.emissiveIntensity = 0.25 + 0.25 * Math.sin(t * 5); }
      };
    }

    /* ── 2. PULMONARY EMPHYSEMA & BRONCHOGENIC CARCINOMA ── */
    else if (diseaseId === 'lung_copd_ca') {
      const lobes = findAll(/lobe of (left|right) lung/i);
      const rup = find(/superior lobe of right lung/i) || lobes[0];
      const tumorAnchor = rup ? rup.localCenter.clone().add(new THREE.Vector3(-0.08, 0.06, 0.22)) : new THREE.Vector3(-0.48, 0.45, 0.25);

      // Spiculated lung carcinoma mass
      const tumMat = matPbr('#991B1B', { roughness: 0.55, bumpMap: textures.nodularBump, bumpScale: 0.08 });
      const tumor = new THREE.Group();
      tumor.position.copy(tumorAnchor);
      const core = addOwnedMesh(tumor, new THREE.IcosahedronGeometry(0.26, 2), tumMat);
      core.userData.organPart = 'ก้อนมะเร็งปอดกลีบบนขวา (Bronchogenic Carcinoma)';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const sp = addOwnedMesh(tumor, new THREE.ConeGeometry(0.06, 0.22, 8), tumMat, [Math.cos(a) * 0.20, Math.sin(a * 1.5) * 0.14, Math.sin(a) * 0.18], [a, a * 0.7, a]);
        sp.userData.organPart = 'แขนงลุกลามมะเร็งปอด (Spiculation)';
      }
      d.lesionGroup.add(tumor);

      // Translucent apical emphysema bullae clusters
      const bullaMat = matPbr('#BAE6FD', { roughness: 0.18, transparent: true, opacity: 0.55, depthWrite: false, doubleSide: true });
      const bullae = new THREE.Group();
      [
        [b.min.x + bSize.x * 0.24, b.max.y - bSize.y * 0.12, 0.16, 0.17],
        [b.min.x + bSize.x * 0.18, b.max.y - bSize.y * 0.22, 0.22, 0.14],
        [b.max.x - bSize.x * 0.24, b.max.y - bSize.y * 0.14, 0.15, 0.18],
        [b.max.x - bSize.x * 0.16, b.max.y - bSize.y * 0.26, 0.20, 0.13]
      ].forEach(p => {
        const bm = addOwnedMesh(bullae, new THREE.SphereGeometry(p[3], 16, 12), bullaMat, [p[0], p[1], p[2]]);
        bm.userData.organPart = 'ถุงลมโป่งพองยักษ์ (Emphysematous Bulla)';
      });
      d.lesionGroup.add(bullae);

      const cPink = new THREE.Color('#E29EA6'), cTar = new THREE.Color('#475569');
      applySeverity = (sev, treated) => {
        lobes.forEach(l => {
          l.mat.color.copy(cPink).lerp(cTar, sev * 0.85);
          l.mat.map = sev > 0.25 ? textures.lungTar : null;
          l.mat.needsUpdate = true;
        });
        bullae.visible = sev > 0.35;
        bullae.scale.setScalar(0.5 + sev * 0.65);
        tumor.visible = !treated && sev > 0.60;
        tumor.scale.setScalar(Math.max(0.01, (sev - 0.52) * 2.1));
      };

      tickAnim = (t, sev) => {
        const bh = 1 + 0.032 * Math.sin(t * 1.8);
        h.root.scale.set(bh, 1 + 0.018 * Math.sin(t * 1.8), bh);
        // Hyperinflated COPD barrel-chest expansion + shallow tidal movement
        const inflate = 1 + sev * 0.10;
        const bd = inflate + 0.032 * (1 - sev * 0.65) * Math.sin(t * 2.2);
        d.root.scale.set(bd, inflate * 0.98, bd);
      };
    }

    /* ── 3. FATTY LIVER -> NODULAR CIRRHOSIS -> HCC ── */
    else if (diseaseId === 'liver_cirrhosis') {
      const liverParts = findAll(/liver/i);
      // Surface regenerative cirrhosis nodules + HCC dome mass
      const nodMat = matPbr('#7A442C', { roughness: 0.62 });
      const nodGroup = new THREE.Group();
      const seedPts = [];
      for (let i = 0; i < 38; i++) {
        const u = ((i * 37) % 100) / 100;
        const v = ((i * 61) % 100) / 100;
        const x = b.min.x + bSize.x * (0.12 + u * 0.72);
        const y = b.min.y + bSize.y * (0.22 + v * 0.62);
        const z = b.max.z * (0.55 + 0.35 * Math.sin(u * Math.PI));
        seedPts.push([x, y, z, 0.055 + (i % 4) * 0.018]);
      }
      seedPts.forEach(p => {
        const nm = addOwnedMesh(nodGroup, new THREE.SphereGeometry(p[3], 10, 8), nodMat, [p[0], p[1], p[2]], [0, 0, 0], [1.2, 1.0, 0.65]);
        nm.userData.organPart = 'ตุ่มพังผืดตับแข็ง (Cirrhosis Regenerative Nodule)';
      });
      d.lesionGroup.add(nodGroup);

      const hccMat = matPbr('#991B1B', { roughness: 0.48, bumpMap: textures.nodularBump, bumpScale: 0.06 });
      const hcc = addOwnedMesh(d.lesionGroup, new THREE.IcosahedronGeometry(0.32, 2), hccMat, [b.min.x + bSize.x * 0.28, bMid.y + 0.14, b.max.z * 0.72]);
      hcc.userData.organPart = 'ก้อนมะเร็งตับ (Hepatocellular Carcinoma)';

      const cHealthy = new THREE.Color('#9E403B');
      const cFatty = new THREE.Color('#D49B4B');
      const cCirrh = new THREE.Color('#7C472F');

      applySeverity = (sev, treated) => {
        const eff = treated ? sev * 0.32 : sev;
        const col = new THREE.Color();
        if (eff <= 0.4) col.copy(cHealthy).lerp(cFatty, eff / 0.4);
        else col.copy(cFatty).lerp(cCirrh, (eff - 0.4) / 0.6);

        liverParts.forEach(lp => {
          lp.mat.color.copy(col);
          lp.mat.bumpMap = eff > 0.42 ? textures.nodularBump : null;
          lp.mat.bumpScale = eff > 0.42 ? (eff - 0.42) * 0.09 : 0;
          lp.mat.roughness = 0.36 + eff * 0.34;
          lp.mat.needsUpdate = true;
        });

        // Fatty liver swells (+6%), Cirrhotic liver shrinks (-14%)!
        const sc = eff <= 0.4 ? 1 + (eff / 0.4) * 0.06 : 1.06 - ((eff - 0.4) / 0.6) * 0.18;
        d.root.scale.setScalar(sc);

        nodGroup.visible = eff > 0.48;
        nodGroup.scale.setScalar(Math.min(1, Math.max(0.2, (eff - 0.42) * 1.8)));
        hcc.visible = !treated && sev > 0.72;
        hcc.scale.setScalar(Math.max(0.01, (sev - 0.68) * 3.1));
      };
    }

    /* ── 4. ACUTE LEFT MCA ISCHEMIC STROKE ── */
    else if (diseaseId === 'ischemic_stroke') {
      const mcaL = find(/middle cerebral artery \(m1-segment\)\.?l/i) || find(/middle cerebral artery.*\.?l$/i);
      const mcaTerritory = findAll(/(precentral|postcentral|middle frontal|inferior frontal|superior temporal|middle temporal|supramarginal|angular|opercul|triangul).*\.?l$/i);
      const clotPos = mcaL ? mcaL.localCenter.clone() : new THREE.Vector3(0.28, -0.06, 0.22);

      // Compute exact cortical MCA territory centroid so the penumbra halo sits squarely on the Left frontoparietal cortex!
      const penCenter = new THREE.Vector3();
      if (mcaTerritory.length) {
        mcaTerritory.forEach(g => penCenter.add(g.localCenter));
        penCenter.divideScalar(mcaTerritory.length);
      } else {
        penCenter.set(b.max.x - 0.26, bMid.y + 0.14, bMid.z + 0.06);
      }

      const clotMat = matPbr('#DC2626', { roughness: 0.25 });
      const clot = addOwnedMesh(d.lesionGroup, new THREE.SphereGeometry(0.085, 16, 14), clotMat, [clotPos.x, clotPos.y, clotPos.z]);
      clot.userData.organPart = 'ลิ่มเลือดอุดตัน Left M1 MCA (Thrombus)';

      // Translucent cortical penumbra/infarct glow directly hugging Left MCA territory
      const penMat = matPbr('#F59E0B', { roughness: 0.4, transparent: true, opacity: 0.0, depthWrite: false, doubleSide: true });
      const penMesh = addOwnedMesh(d.lesionGroup, new THREE.SphereGeometry(0.42, 20, 16), penMat, [penCenter.x + 0.06, penCenter.y, penCenter.z], [0, 0, 0], [0.65, 0.85, 1.0]);
      penMesh.userData.organPart = 'เขตเนื้อสมองร่อแร่ (Ischemic Penumbra)';

      const cNorm = new THREE.Color('#E4C7B5'), cPen = new THREE.Color('#D99A46'), cCore = new THREE.Color('#5B21B6');

      applySeverity = (sev, treated) => {
        const eff = treated ? sev * 0.20 : sev;
        clot.visible = !treated && sev > 0.12;
        clot.scale.setScalar(0.5 + sev * 0.75);
        penMesh.visible = eff > 0.15;
        penMat.opacity = Math.min(0.34, eff * 0.38);
        penMat.color.set(eff > 0.65 ? '#7C3AED' : '#F59E0B');

        mcaTerritory.forEach((g, idx) => {
          const isCore = idx % 2 === 0;
          if (eff < 0.08) g.mat.color.copy(cNorm);
          else if (eff < 0.5) g.mat.color.copy(cNorm).lerp(cPen, eff * 2);
          else g.mat.color.copy(cPen).lerp(isCore ? cCore : cPen, (eff - 0.5) * 2);
        });
        if (mcaL) {
          mcaL.mat.emissive.set(treated ? '#10B981' : '#EF4444');
          mcaL.mat.emissiveIntensity = sev > 0.1 ? 0.55 : 0;
        }
      };

      tickAnim = (t) => {
        if (clot.visible) {
          clot.material.emissive.set('#EF4444');
          clot.material.emissiveIntensity = 0.3 + 0.4 * Math.sin(t * 5.5);
        }
      };
    }

    /* ── 5. KIDNEY STONES & HYDRONEPHROSIS ── */
    else if (diseaseId === 'nephrolithiasis') {
      const rk = find(/^kidney\.?r$/i);
      const ru = find(/^ureter\.?r$/i);
      const rkC = rk ? rk.localCenter.clone() : new THREE.Vector3(-0.48, 0.68, 0);
      const rkRawC = rk ? rk.mesh.geometry.boundingBox.getCenter(new THREE.Vector3()) : new THREE.Vector3();
      const ruC = ru ? ru.localCenter.clone() : new THREE.Vector3(-0.34, 0.05, 0);

      // Spiky Staghorn Renal Calculus inside Right Kidney Pelvis!
      const stMat = matPbr('#F5D061', { roughness: 0.68, metalness: 0.08 });
      const stag = new THREE.Group();
      stag.position.set(rkC.x + 0.05, rkC.y, rkC.z + 0.02);
      const stCore = addOwnedMesh(stag, new THREE.DodecahedronGeometry(0.11, 0), stMat);
      stCore.userData.organPart = 'นิ่วเขากวางในกรวยไตขวา (Staghorn Calculus)';
      [[-0.08, 0.10, 0], [-0.11, 0.0, 0.03], [-0.07, -0.10, -0.02]].forEach(p => {
        const brc = addOwnedMesh(stag, new THREE.DodecahedronGeometry(0.068, 0), stMat, p);
        brc.userData.organPart = 'แขนงผลึกนิ่วเขากวาง (Calyceal Branch)';
      });
      d.lesionGroup.add(stag);

      // Obstructing Ureteral Stone
      const uStone = addOwnedMesh(d.lesionGroup, new THREE.OctahedronGeometry(0.085, 0), stMat, [ruC.x, ruC.y + 0.18, ruC.z + 0.02]);
      uStone.userData.organPart = 'ก้อนนิ่วอุดตันท่อไตขวา (Ureteral Calculus)';

      // Dilated Hydronephrosis fluid sac inside swollen Right Kidney
      const hydroMat = matPbr('#38BDF8', { roughness: 0.2, transparent: true, opacity: 0.0, depthWrite: false, doubleSide: true });
      const hydro = addOwnedMesh(d.lesionGroup, new THREE.SphereGeometry(0.24, 16, 14), hydroMat, [rkC.x, rkC.y, rkC.z], [0, 0, 0], [0.95, 1.35, 0.85]);
      hydro.userData.organPart = 'กรวยไตบวมน้ำจากการอุดกั้น (Hydronephrosis)';

      applySeverity = (sev, treated) => {
        const eff = treated ? sev * 0.15 : sev;
        if (rk) {
          rk.mat.transparent = sev > 0.15;
          rk.mat.opacity = sev > 0.15 ? (treated ? 0.72 : 0.42) : 1.0;
          rk.mat.depthWrite = sev <= 0.15;
          // Hydronephrotic swelling of right kidney centered cleanly around its own centroid (zero upward drift!)
          const sw = 1 + eff * 0.16;
          rk.mesh.scale.setScalar(sw);
          rk.mesh.position.copy(rkRawC).multiplyScalar(1 - sw);
        }
        stag.visible = !treated && sev > 0.15;
        stag.scale.setScalar(0.35 + sev * 0.85);
        uStone.visible = !treated && sev > 0.45;
        uStone.scale.setScalar(Math.max(0.01, (sev - 0.35) * 1.5));
        hydro.visible = eff > 0.30;
        hydroMat.opacity = Math.min(0.55, Math.max(0, (eff - 0.25) * 0.75));
      };
    }

    /* ── 6. KNEE OSTEOARTHRITIS ── */
    else if (diseaseId === 'knee_oa') {
      const femurParts = findAll(/^femur\.?r$/i);
      const medMen = find(/medial meniscus\.?r/i);
      const menC = medMen ? medMen.localCenter.clone() : new THREE.Vector3(0.16, 0.02, 0.04);

      // Marginal Osteophytes (bony spurs around medial femoral/tibial rim!)
      const spurMat = matPbr('#D8C094', { roughness: 0.65 });
      const spurs = new THREE.Group();
      [[0.30, 0.10, 0.10], [0.32, -0.07, 0.08], [0.28, 0.12, -0.12], [0.30, -0.08, -0.10], [-0.28, 0.08, 0.08]].forEach(p => {
        const sp = addOwnedMesh(spurs, new THREE.ConeGeometry(0.062, 0.15, 7), spurMat, [menC.x + p[0] * 0.42, menC.y + p[1], menC.z + p[2]], [0, 0, p[0] > 0 ? -1.3 : 1.3]);
        sp.userData.organPart = 'กระดูกงอกขอบข้อ (Marginal Osteophyte)';
      });
      d.lesionGroup.add(spurs);

      // Inflamed bone-on-bone subchondral sclerosis & cartilage wear zone
      const inflMat = matPbr('#EF4444', { roughness: 0.45, transparent: true, opacity: 0.0, depthWrite: false, doubleSide: true });
      const infl = addOwnedMesh(d.lesionGroup, new THREE.CylinderGeometry(0.24, 0.24, 0.12, 18), inflMat, [menC.x, menC.y + 0.02, menC.z]);
      infl.userData.organPart = 'บริเวณกระดูกอ่อนสึกและข้ออักเสบ (Cartilage Erosion)';

      const cMenHealthy = new THREE.Color('#7BC0D6'), cMenWorn = new THREE.Color('#B45309');

      applySeverity = (sev, treated) => {
        const eff = treated ? sev * 0.22 : sev;
        // Real Joint Space Narrowing: all Femur.r primitives descend closer to Tibia as cartilage erodes!
        femurParts.forEach(fp => { fp.mesh.position.y = -eff * 0.008; });
        if (medMen) {
          medMen.mat.color.copy(cMenHealthy).lerp(cMenWorn, eff);
          medMen.mat.opacity = 1 - eff * 0.55;
          medMen.mat.transparent = eff > 0.25;
        }
        spurs.visible = !treated && sev > 0.25;
        spurs.scale.setScalar(0.3 + sev * 0.9);
        infl.visible = eff > 0.30;
        inflMat.opacity = Math.min(0.55, Math.max(0, (eff - 0.25) * 0.72));
      };
    }

    /* ── 7. LUMBAR DISC HERNIATION (L4-L5) ── */
    else if (diseaseId === 'disc_herniation') {
      const disc45 = find(/intervertebral disc l4-l5/i) || find(/intervertebral disc/i);
      const dc = disc45 ? disc45.localCenter.clone() : new THREE.Vector3(0, -0.35, 0);

      // Posterolateral herniated nucleus pulposus bulge
      const hMat = matPbr('#DC2626', { roughness: 0.30 });
      const bulge = addOwnedMesh(d.lesionGroup, new THREE.SphereGeometry(0.14, 18, 14), hMat, [dc.x + 0.16, dc.y, dc.z - 0.24], [0, 0, 0], [1.15, 0.75, 1.35]);
      bulge.userData.organPart = 'หมอนรองกระดูก L4–L5 ปลิ้น (Herniated Nucleus Pulposus)';

      // Exiting L5 spinal nerve root being compressed posteriorly!
      const nMat = matPbr('#FACC15', { roughness: 0.35 });
      const nerveCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dc.x + 0.06, dc.y + 0.45, dc.z - 0.34),
        new THREE.Vector3(dc.x + 0.22, dc.y - 0.02, dc.z - 0.34),
        new THREE.Vector3(dc.x + 0.38, dc.y - 0.45, dc.z - 0.28),
        new THREE.Vector3(dc.x + 0.52, dc.y - 0.85, dc.z - 0.18)
      ]);
      const nerve = addOwnedMesh(d.lesionGroup, new THREE.TubeGeometry(nerveCurve, 28, 0.042, 10, false), nMat);
      nerve.userData.organPart = 'รากประสาท L5 ถูกกดทับ (Compressed L5 Nerve Root)';

      // Healthy counterpart L5 nerve root for comparison
      const hNerve = addOwnedMesh(h.lesionGroup, new THREE.TubeGeometry(nerveCurve, 28, 0.042, 10, false), matPbr('#EAB308', { roughness: 0.35 }));
      hNerve.userData.side = 'healthy';
      hNerve.userData.organPart = 'รากประสาท L5 ปกติ (ไม่ถูกกดทับ)';

      const cDiscOk = new THREE.Color('#6BB6C8'), cDiscDry = new THREE.Color('#475569');
      const cNerveOk = new THREE.Color('#EAB308'), cNervePain = new THREE.Color('#EF4444');

      applySeverity = (sev, treated) => {
        const eff = treated ? sev * 0.12 : sev;
        bulge.visible = !treated && sev > 0.15;
        bulge.scale.set(0.5 + sev * 0.8, 0.5 + sev * 0.4, 0.4 + sev * 1.15);
        if (disc45) disc45.mat.color.copy(cDiscOk).lerp(cDiscDry, sev * 0.85);
        nMat.color.copy(cNerveOk).lerp(cNervePain, eff);
        nMat.emissive.set(eff > 0.35 ? '#DC2626' : '#000000');
        nMat.emissiveIntensity = eff * 0.55;
      };

      tickAnim = (t, sev, treated) => {
        if (!treated && sev > 0.35) {
          nMat.emissiveIntensity = 0.25 + 0.45 * Math.abs(Math.sin(t * 5));
        }
      };
    }

    /* ── 8. PEPTIC ULCER DISEASE ── */
    else if (diseaseId === 'peptic_ulcer') {
      const stom = find(/^stomach$/i);
      const duo = find(/^duodenum$/i);
      const sc = stom ? stom.localCenter.clone() : new THREE.Vector3(0.2, 0.1, 0);
      const dc = duo ? duo.localCenter.clone() : new THREE.Vector3(-0.35, -0.15, 0);

      // Antral Gastritis + Punched-out Ulcer Crater + Hemorrhagic center
      const rimMat = matPbr('#EF4444', { roughness: 0.45 });
      const craterMat = matPbr('#FDE047', { roughness: 0.60 });
      const bleedMat = matPbr('#7F1D1D', { roughness: 0.22 });

      const ulcer1 = new THREE.Group();
      ulcer1.position.set(sc.x - 0.15, sc.y - 0.25, sc.z + 0.38);
      addOwnedMesh(ulcer1, new THREE.TorusGeometry(0.16, 0.055, 10, 20), rimMat).userData.organPart = 'ขอบแผลกระเพาะอาหารบวมอักเสบ (Ulcer Rim)';
      addOwnedMesh(ulcer1, new THREE.SphereGeometry(0.12, 14, 12), craterMat, [0, 0, -0.02]).userData.organPart = 'หลุมแผลกระเพาะอาหาร (Gastric Ulcer Crater)';
      const bleed1 = addOwnedMesh(ulcer1, new THREE.SphereGeometry(0.085, 12, 10), bleedMat, [0, -0.02, 0.04]);
      bleed1.userData.organPart = 'จุดเลือดออกในหลุมแผล (Hemorrhagic Base)';
      d.lesionGroup.add(ulcer1);

      const ulcer2 = new THREE.Group();
      ulcer2.position.set(dc.x + 0.05, dc.y + 0.15, dc.z + 0.28);
      addOwnedMesh(ulcer2, new THREE.TorusGeometry(0.12, 0.045, 10, 18), rimMat).userData.organPart = 'แผลลำไส้เล็กส่วนต้น (Duodenal Ulcer)';
      addOwnedMesh(ulcer2, new THREE.SphereGeometry(0.09, 12, 10), craterMat, [0, 0, -0.02]).userData.organPart = 'หลุมแผลดูโอดีนัม';
      d.lesionGroup.add(ulcer2);

      const cStomOk = new THREE.Color('#D4766E'), cStomInf = new THREE.Color('#B91C1C');
      applySeverity = (sev, treated) => {
        const eff = treated ? sev * 0.18 : sev;
        if (stom) {
          stom.mat.color.copy(cStomOk).lerp(cStomInf, eff * 0.55);
          stom.mat.transparent = sev > 0.2;
          stom.mat.opacity = sev > 0.2 ? 0.72 : 1.0;
          stom.mat.depthWrite = sev <= 0.2;
        }
        ulcer1.visible = eff > 0.18;
        ulcer1.scale.setScalar(0.35 + eff * 0.85);
        bleed1.visible = !treated && sev > 0.70;
        ulcer2.visible = eff > 0.42;
        ulcer2.scale.setScalar(Math.max(0.01, (eff - 0.35) * 1.35));
      };
    }

    return { applySeverity, tickAnim };
  }

  /* ── 5. Public Load & State Controllers ─────────────────────────────────── */
  async function loadDisease(diseaseId, onProgress) {
    clearStage();
    const spec = ORGAN_EXTRACTORS[diseaseId];
    if (!spec) throw new Error('Unknown disease: ' + diseaseId);

    const extracted = [];
    for (let i = 0; i < spec.files.length; i++) {
      const f = spec.files[i];
      if (onProgress) onProgress(`กำลังโหลดอวัยวะ 3 มิติจริง (${f}.glb)…`, 25 + Math.round(((i + 1) / spec.files.length) * 55));
      const meshes = await ensureGlb(f);
      meshes.forEach(item => {
        if (spec.match(item.name, f, item.worldCenter)) {
          extracted.push({ name: item.name, file: f, geom: item.geometry, color: spec.baseColor(item.name, f) });
        }
      });
    }

    // If Knee OA, crop Femur/Tibia/Fibula cleanly around the actual Patella/Meniscus knee joint Y coordinate!
    if (spec.cropKneeY) {
      const pat = extracted.find(x => /patella|meniscus/i.test(x.name));
      const kneeY = pat ? pat.geom.boundingBox.getCenter(new THREE.Vector3()).y : 0.48;
      extracted.forEach(ex => {
        if (/^(femur|tibia|fibula)\.?r$/i.test(ex.name)) {
          ex.geom = cropGeometryY(ex.geom, kneeY - 0.17, kneeY + 0.17);
        }
      });
    }

    if (onProgress) onProgress('กำลังสร้างชั้นพยาธิสภาพและเปรียบเทียบ…', 90);
    const pair = buildOrganPair(extracted);
    const effects = attachPathologyEffects(diseaseId, pair);

    // Apply per-disease organ orientation individually to Healthy & Disease so Healthy ALWAYS stays on Left!
    const yaw = spec.organYaw || 0;
    pair.healthy.root.rotation.y = yaw;
    pair.disease.root.rotation.y = yaw;

    stageRoot.add(pair.healthy.root);
    stageRoot.add(pair.disease.root);

    activeCtx = {
      diseaseId,
      pair,
      effects,
      meshCount: extracted.length,
      splitMode: true,
      severity: 0.85,
      treated: false,
      xray: false
    };

    applyLayoutAndState();
    return activeCtx;
  }

  function applyLayoutAndState() {
    if (!activeCtx) return;
    const { pair, effects, splitMode, severity, treated, xray } = activeCtx;

    if (splitMode) {
      pair.healthy.root.visible = true;
      pair.healthy.root.position.set(-1.18, 0, 0);
      pair.disease.root.position.set(1.18, 0, 0);
    } else {
      pair.healthy.root.visible = false;
      pair.disease.root.position.set(0, 0, 0);
    }

    // Reset base visual flags cleanly before applying pathology & optional X-Ray
    [pair.healthy, pair.disease].forEach(side => {
      side.items.forEach(it => {
        it.mat.transparent = false;
        it.mat.opacity = 1.0;
        it.mat.depthWrite = true;
        it.mat.emissive.set('#000000');
        it.mat.emissiveIntensity = 0;
      });
    });

    effects.applySeverity(severity, treated);

    // X-Ray translucent diagnostic overlay
    if (xray) {
      [pair.healthy, pair.disease].forEach(side => {
        side.items.forEach(it => {
          it.mat.transparent = true;
          it.mat.opacity = 0.24;
          it.mat.depthWrite = false;
          it.mat.emissive.set('#0F766E');
          it.mat.emissiveIntensity = 0.25;
        });
      });
    }
  }

  function setOptions({ splitMode, severity, treated, xray }) {
    if (!activeCtx) return;
    if (typeof splitMode === 'boolean') activeCtx.splitMode = splitMode;
    if (typeof severity === 'number') activeCtx.severity = Math.max(0, Math.min(1, severity));
    if (typeof treated === 'boolean') activeCtx.treated = treated;
    if (typeof xray === 'boolean') activeCtx.xray = xray;
    applyLayoutAndState();
  }

  function syncClipping(planes) {
    stageRoot.traverse(o => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => {
          m.clippingPlanes = planes;
          m.side = planes.length ? THREE.DoubleSide : THREE.FrontSide;
          m.needsUpdate = true;
        });
      }
    });
  }

  function setThemeLights(theme) {
    const d = theme === 'cyber' || theme === 'obsidian';
    scene.environmentIntensity = d ? 0.52 : 0.68;
    hemi.intensity = d ? 0.55 : 0.75;
    key.intensity = d ? 1.38 : 1.28;
    grid.material.opacity = d ? 0.18 : 0.24;
  }

  function tickAnimation(t) {
    if (!activeCtx) return;
    activeCtx.effects.tickAnim(t, activeCtx.severity, activeCtx.treated);
  }

  return {
    THREE, renderer, scene, camera, stageRoot,
    loadDisease, setOptions, syncClipping, setThemeLights, tickAnimation,
    getContext: () => activeCtx
  };
}
