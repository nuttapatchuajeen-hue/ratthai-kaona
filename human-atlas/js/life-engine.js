/* ═══════════════════════════════════════════════════════════════════════════
   life-engine.js — เครื่องยนต์ 3 มิติสิ่งมีชีวิตบนโลก (Life on Earth 3D)
   ผสาน 2 เทคโนโลยีในฉากเดียว:
   1. ฉากผ่าซีกพฤกษศาสตร์ PBR ความละเอียดสูง (Leaf Cross-Section & Plant Cell)
      พร้อมแอนิเมชันสังเคราะห์ด้วยแสง / ไซโคลซิส + แยกชั้น Explode + ป้ายชี้ 3D
   2. โหลดโมเดลสแกนเลเซอร์จริง CC0 จาก Smithsonian Institution (Draco GLB)
      พร้อม RoomEnvironment IBL, ตัดระนาบ 3 มิติ และโหมดตรวจสอบโครงสร้าง Mesh
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function makeBotanyTextures() {
  function gen(size, fn) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    fn(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  const plantCellBump = gen(256, (ctx, s) => {
    ctx.fillStyle = '#707070'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 24) {
      for (let x = 0; x < s; x += 24) {
        ctx.strokeStyle = '#303030'; ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, y + 2, 20, 20);
        ctx.fillStyle = '#b4b4b4';
        ctx.fillRect(x + 5, y + 5, 14, 14);
      }
    }
  });
  plantCellBump.repeat.set(3, 3);

  return { plantCellBump };
}

function tubeFrom(pts, r, segs = 28, rSegs = 10) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.TubeGeometry(curve, segs, r, rSegs, false);
}

export function createLifeStudio(canvas, clippingPlanes) {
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
  scene.environmentIntensity = 0.72;

  const hemi = new THREE.HemisphereLight(0xFFFDF8, 0x7A8B9C, 0.78);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xFFF8F0, 1.35);
  key.position.set(4, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xD8EEFF, 0.58);
  fill.position.set(-5, 3, 3);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xA7F3D0, 0.50);
  rim.position.set(0, 4, -5);
  scene.add(rim);

  const grid = new THREE.GridHelper(6.5, 26, 0x0F766E, 0x94A3B8);
  grid.position.y = -1.55;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  scene.add(grid);

  const textures = makeBotanyTextures();
  const draco = new DRACOLoader();
  draco.setDecoderPath('./draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const glbCache = new Map();
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  function pbr(hex, opts = {}) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      roughness: opts.roughness ?? 0.42,
      metalness: opts.metalness ?? 0.02,
      clearcoat: opts.clearcoat ?? 0.24,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.34,
      bumpMap: opts.bump || null,
      bumpScale: opts.bumpScale ?? 0.024,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1.0,
      depthWrite: opts.depthWrite ?? !opts.transparent,
      side: THREE.DoubleSide,
      clippingPlanes: clippingPlanes || []
    });
  }

  let currentParts = {};
  let animTickers = [];
  let explodeVal = 0;
  let currentKind = 'diorama';
  let currentGlbGroup = null;

  function clearStage() {
    stageRoot.traverse(o => {
      if (o.isMesh) {
        if (!o.userData.cachedGlb && o.geometry) o.geometry.dispose();
        if (!o.userData.cachedGlb && o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach(m => m && m.dispose());
        }
      }
    });
    while (stageRoot.children.length) stageRoot.remove(stageRoot.children[0]);
    currentParts = {};
    animTickers = [];
    currentGlbGroup = null;
    explodeVal = 0;
  }

  function makeReg(id, explodeVec, buildFn, pinPos = null) {
    const g = new THREE.Group();
    g.name = id;
    const meshes = [];
    const add = (geom, mat, pos, rot, scl) => {
      const m = geom instanceof THREE.Object3D ? geom : new THREE.Mesh(geom, mat);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      if (scl) m.scale.set(scl[0], scl[1], scl[2]);
      m.traverse(o => {
        if (o.isMesh) {
          o.userData.partId = id;
          meshes.push(o);
        }
      });
      g.add(m);
      return m;
    };
    buildFn(add, g);
    stageRoot.add(g);
    const box = new THREE.Box3().setFromObject(g);
    const center = new THREE.Vector3(), size = new THREE.Vector3();
    box.getCenter(center); box.getSize(size);
    const anchor = pinPos ? new THREE.Vector3(pinPos[0], pinPos[1], pinPos[2]) : center.clone();
    currentParts[id] = {
      id, group: g, meshes,
      baseMats: meshes.map(m => m.material),
      baseOp: meshes.map(m => m.material.opacity),
      center, anchor, radius: Math.max(0.25, size.length() * 0.5),
      explodeVec: new THREE.Vector3(explodeVec[0], explodeVec[1], explodeVec[2]),
      hidden: false, faded: false
    };
    return g;
  }

  /* ═══════════════════════════════════════════════════════════════════════
     DIORAMA 1: LEAF CROSS-SECTION & PHOTOSYNTHESIS 3D (10 clickable parts!)
     ═══════════════════════════════════════════════════════════════════════ */
  function buildLeafCrossSection() {
    const W = 2.9, D = 2.2;

    // 1. Waxy Cuticle (translucent glossy upper film)
    makeReg('waxy_cuticle', [0, 1.25, 0], add => {
      add(new THREE.BoxGeometry(W, 0.08, D), pbr('#A7F3D0', { roughness: 0.16, clearcoat: 0.85, transparent: true, opacity: 0.58 }), [0, 1.16, 0]);
    }, [1.02, 1.22, 0.25]);

    // 2. Upper Epidermis (clear rectangular brick cells)
    makeReg('upper_epidermis', [0, 0.92, 0], add => {
      const mE = pbr('#D1FAE5', { roughness: 0.34, clearcoat: 0.35, bump: textures.plantCellBump, bumpScale: 0.025, transparent: true, opacity: 0.78 });
      add(new THREE.BoxGeometry(W, 0.22, D), mE, [0, 1.00, 0]);
    }, [-1.10, 1.04, 0.88]);

    // 3. Palisade Mesophyll (tall tightly packed vertical columns)
    makeReg('palisade_mesophyll', [0, 0.55, 0], add => {
      const mPal = pbr('#22C55E', { roughness: 0.38, clearcoat: 0.28, transparent: true, opacity: 0.72 });
      for (let ix = -4; ix <= 4; ix++) {
        for (let iz = -3; iz <= 3; iz++) {
          if (Math.abs(ix) <= 1 && Math.abs(iz) <= 1) continue; // room for midrib vascular bundle
          add(new THREE.CapsuleGeometry(0.13, 0.54, 6, 12), mPal, [ix * 0.31, 0.48, iz * 0.31]);
        }
      }
    }, [1.22, 0.58, 0.85]);

    // 4. Chloroplasts packed inside Palisade & Spongy cells
    makeReg('leaf_chloroplasts', [0, 0.62, 0.42], add => {
      const mChl = pbr('#15803D', { roughness: 0.25, clearcoat: 0.52 });
      for (let ix = -4; ix <= 4; ix++) {
        if (Math.abs(ix) <= 1) continue;
        for (let k = 0; k < 3; k++) {
          add(new THREE.SphereGeometry(0.068, 10, 8), mChl, [ix * 0.31, 0.26 + k * 0.22, 0.96], [0, 0, 0], [1.2, 0.75, 0.9]);
        }
      }
    }, [-1.18, 0.54, 1.06]);

    // 5. Spongy Mesophyll (loose rounded photosynthetic cells)
    makeReg('spongy_mesophyll', [0, -0.25, 0], add => {
      const mSp = pbr('#4ADE80', { roughness: 0.44, clearcoat: 0.22 });
      [
        [-1.12, -0.22, 0.78], [-0.62, -0.35, 0.62], [0.78, -0.20, 0.75], [1.15, -0.42, 0.68],
        [-1.08, -0.58, 0.20], [-0.45, -0.25, -0.45], [0.65, -0.45, -0.38], [1.10, -0.18, -0.55],
        [-0.95, -0.42, -0.82], [0.22, -0.56, -0.78], [0.85, -0.58, 0.15]
      ].forEach(p => add(new THREE.SphereGeometry(0.22, 14, 12), mSp, p, [0, 0, 0], [1.15, 0.85, 1.0]));
    }, [1.15, -0.34, 0.82]);

    // 6. Intercellular Air Spaces (soft glowing gas cavity halo)
    makeReg('air_spaces', [0, -0.38, 0.35], add => {
      add(new THREE.SphereGeometry(0.36, 16, 12), pbr('#BAE6FD', { roughness: 0.15, transparent: true, opacity: 0.22, depthWrite: false }), [-0.25, -0.58, 0.72]);
    }, [-0.25, -0.55, 0.88]);

    // 7. Xylem Vessels (upper half of central Vascular Bundle — deep blue lignified pipes!)
    const xylPts = [[0, 0.28, -1.12], [0, 0.28, 0], [0, 0.28, 1.15]];
    makeReg('xylem_vessels', [0, 0.30, 0.65], add => {
      const mX = pbr('#2563EB', { roughness: 0.28, clearcoat: 0.45 });
      [[-0.14, 0.34], [0.14, 0.34], [0, 0.48], [-0.07, 0.18], [0.07, 0.18]].forEach(o => {
        add(new THREE.CylinderGeometry(0.072, 0.072, D + 0.16, 14), mX, [o[0], o[1], 0], [Math.PI / 2, 0, 0]);
      });
      // Bundle sheath ring around vascular vein
      add(new THREE.TorusGeometry(0.46, 0.042, 10, 26), pbr('#86EFAC', { roughness: 0.4 }), [0, 0.14, D / 2 + 0.01]);
    }, [0.0, 0.48, 1.16]);

    // 8. Phloem Sieve Tubes (lower half of Vascular Bundle — warm amber sucrose pipes!)
    const phlPts = [[0, -0.06, 1.15], [0, -0.06, 0], [0, -0.06, -1.12]];
    makeReg('phloem_sieve', [0, -0.10, 0.65], add => {
      const mP = pbr('#F59E0B', { roughness: 0.30, clearcoat: 0.42 });
      [[-0.15, -0.06], [0, -0.14], [0.15, -0.06], [-0.08, -0.22], [0.08, -0.22]].forEach(o => {
        add(new THREE.CylinderGeometry(0.058, 0.058, D + 0.14, 12), mP, [o[0], o[1], 0], [Math.PI / 2, 0, 0]);
      });
    }, [0.02, -0.16, 1.16]);

    // 9. Lower Epidermis (with central stomatal opening gap)
    makeReg('lower_epidermis', [0, -0.82, 0], add => {
      const mL = pbr('#BBF7D0', { roughness: 0.36, bump: textures.plantCellBump, bumpScale: 0.022, transparent: true, opacity: 0.85 });
      add(new THREE.BoxGeometry(1.12, 0.20, D), mL, [-0.89, -0.94, 0]);
      add(new THREE.BoxGeometry(1.12, 0.20, D), mL, [0.89, -0.94, 0]);
      add(new THREE.BoxGeometry(0.68, 0.20, 0.82), mL, [0, -0.94, -0.68]);
    }, [-1.05, -0.98, 0.92]);

    // 10. Paired Guard Cells & Stomatal Pore!
    const guardL = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 8, 14), pbr('#059669', { roughness: 0.28, clearcoat: 0.45 }));
    const guardR = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 8, 14), pbr('#059669', { roughness: 0.28, clearcoat: 0.45 }));
    makeReg('guard_stoma', [0, -1.08, 0.42], add => {
      guardL.position.set(-0.20, -0.96, 0.65); guardL.rotation.set(Math.PI / 2, 0, 0.15);
      guardR.position.set(0.20, -0.96, 0.65); guardR.rotation.set(Math.PI / 2, 0, -0.15);
      add(guardL); add(guardR);
    }, [0.42, -1.04, 0.88]);

    // Live Photosynthesis Micro-Animation: Blue H2O in Xylem, Gold Sugar in Phloem, CO2 entering & O2 exiting Stoma!
    const xylCurve = new THREE.CatmullRomCurve3(xylPts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const phlCurve = new THREE.CatmullRomCurve3(phlPts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const mH2O = pbr('#38BDF8', { roughness: 0.15, clearcoat: 0.8 });
    const mSug = pbr('#FDE047', { roughness: 0.18, clearcoat: 0.7 });
    const mCO2 = pbr('#94A3B8', { roughness: 0.3 });
    const mO2  = pbr('#34D399', { roughness: 0.18, clearcoat: 0.8 });

    const waters = [], sugars = [], co2s = [], o2s = [];
    for (let i = 0; i < 5; i++) {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mH2O); stageRoot.add(w); waters.push({ m: w, u: i / 5 });
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mSug); stageRoot.add(s); sugars.push({ m: s, u: i / 5 });
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), mCO2); stageRoot.add(c); co2s.push({ m: c, u: i / 5 });
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), mO2); stageRoot.add(o); o2s.push({ m: o, u: i / 5 });
    }

    animTickers.push((t, dt) => {
      // Gentle stomatal breathing aperture
      const open = 0.18 + 0.045 * Math.sin(t * 1.4);
      guardL.position.x = -open;
      guardR.position.x = open;
      waters.forEach(x => { x.u = (((x.u + dt * 0.28) % 1) + 1) % 1; xylCurve.getPointAt(x.u, x.m.position); x.m.position.y += 0.06; });
      sugars.forEach(x => { x.u = (((x.u + dt * 0.22) % 1) + 1) % 1; phlCurve.getPointAt(x.u, x.m.position); });
      co2s.forEach((x, idx) => {
        x.u = (((x.u + dt * 0.30) % 1) + 1) % 1;
        x.m.position.set(-0.07 + Math.sin(x.u * 5 + idx) * 0.04, -1.42 + x.u * 0.92, 0.65);
      });
      o2s.forEach((x, idx) => {
        x.u = (((x.u + dt * 0.30) % 1) + 1) % 1;
        x.m.position.set(0.07 + Math.cos(x.u * 5 + idx) * 0.04, -0.52 - x.u * 0.92, 0.65);
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     DIORAMA 2: CUTAWAY PLANT CELL 3D (10 clickable organelles + Grana!)
     ═══════════════════════════════════════════════════════════════════════ */
  function buildPlantCell() {
    // 1. Hexagonal Cellulose Cell Wall (3/4 cutaway prism!)
    makeReg('pc_cell_wall', [0, 0, -0.55], add => {
      const mWall = pbr('#15803D', { roughness: 0.48, clearcoat: 0.20, bump: textures.plantCellBump, bumpScale: 0.025 });
      add(new THREE.CylinderGeometry(1.52, 1.52, 2.05, 6, 1, false, Math.PI * 0.32, Math.PI * 1.38), mWall);
      // Base hexagonal floor
      add(new THREE.CylinderGeometry(1.52, 1.52, 0.14, 6), mWall, [0, -0.96, 0]);
    }, [-1.25, 0.65, -0.25]);

    // 2. Plasmodesmata channels piercing the Cell Wall
    makeReg('pc_plasmodesmata', [-0.45, 0.15, 0.35], add => {
      const mPl = pbr('#A3E635', { roughness: 0.25, clearcoat: 0.55 });
      [[-1.34, 0.35, 0.32], [-1.34, -0.15, 0.32], [1.34, 0.22, -0.35], [1.34, -0.32, -0.35]].forEach(p => {
        add(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 10), mPl, p, [0, 0, Math.PI / 2]);
      });
    }, [-1.32, 0.10, 0.42]);

    // 3. Plasma Membrane lining inside the Cell Wall
    makeReg('pc_membrane', [0, 0, -0.30], add => {
      add(new THREE.CylinderGeometry(1.38, 1.38, 1.88, 6, 1, false, Math.PI * 0.34, Math.PI * 1.34),
        pbr('#FACC15', { roughness: 0.32, clearcoat: 0.35, transparent: true, opacity: 0.55, depthWrite: false }));
    }, [1.18, 0.72, -0.15]);

    // 4. Giant Central Vacuole (translucent sky-blue turgor sac!)
    makeReg('pc_vacuole', [-0.35, -0.15, 0.25], add => {
      add(new THREE.SphereGeometry(0.84, 28, 22), pbr('#38BDF8', {
        roughness: 0.14, clearcoat: 0.80, transparent: true, opacity: 0.42, depthWrite: false
      }), [-0.28, -0.18, -0.05], [0, 0, 0], [1.05, 0.92, 0.95]);
    }, [-0.42, -0.22, 0.52]);

    // 5. Cutaway Chloroplasts revealing stacked green Grana/Thylakoid discs!
    const chlOrbits = [];
    makeReg('pc_chloroplasts', [0.55, 0.35, 0.55], add => {
      const mOuter = pbr('#059669', { roughness: 0.28, clearcoat: 0.48 });
      const mGrana = pbr('#86EFAC', { roughness: 0.30, clearcoat: 0.35 });
      [[0.78, 0.45, 0.42, 0.25], [-0.88, 0.52, 0.52, -0.35], [0.68, -0.58, 0.58, 0.65], [-0.72, -0.62, 0.68, -0.5]].forEach((p, idx) => {
        const g = new THREE.Group();
        g.position.set(p[0], p[1], p[2]);
        g.rotation.set(0.25, p[3], 0.2);
        const env = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.64), mOuter);
        env.scale.set(1.32, 0.78, 0.95);
        g.add(env);
        // 3 stacks of Thylakoid coin discs (Grana!) inside!
        [-0.12, 0.0, 0.12].forEach(gx => {
          for (let d = 0; d < 4; d++) {
            const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 12), mGrana);
            coin.position.set(gx, -0.05 + d * 0.032, 0.02);
            g.add(coin);
          }
        });
        add(g);
        chlOrbits.push({ g, base: new THREE.Vector3(p[0], p[1], p[2]), ph: idx * 1.5 });
      });
    }, [0.88, 0.48, 0.56]);

    // 6. Plant Nucleus pushed near upper-right edge by Vacuole
    makeReg('pc_nucleus', [0.35, 0.55, 0.25], add => {
      add(new THREE.SphereGeometry(0.42, 24, 20, Math.PI * 0.45, Math.PI * 1.55, 0, Math.PI),
        pbr('#6366F1', { roughness: 0.34, clearcoat: 0.38 }), [0.56, 0.38, -0.18]);
    }, [0.58, 0.68, -0.05]);

    // 7. Nucleolus
    makeReg('pc_nucleolus', [0.42, 0.65, 0.38], add => {
      add(new THREE.SphereGeometry(0.16, 18, 14), pbr('#3730A3', { roughness: 0.28, clearcoat: 0.48 }), [0.56, 0.38, -0.18]);
    }, [0.58, 0.38, 0.08]);

    // 8. Rough ER wrapping Nucleus
    makeReg('pc_rer', [0.52, 0.30, 0.38], add => {
      const mER = pbr('#2563EB', { roughness: 0.38, clearcoat: 0.28 });
      for (let i = 0; i < 3; i++) {
        add(new THREE.TorusGeometry(0.50 + i * 0.08, 0.028, 8, 22, Math.PI * 0.85), mER, [0.56, 0.32 + (i - 1) * 0.11, -0.15], [0.4, 0.5, 0.2]);
      }
    }, [1.05, 0.18, 0.15]);

    // 9. Golgi Apparatus / Dictyosome
    makeReg('pc_golgi', [0.32, -0.55, 0.55], add => {
      const mG = pbr('#F59E0B', { roughness: 0.30, clearcoat: 0.42 });
      for (let i = 0; i < 4; i++) {
        add(new THREE.TorusGeometry(0.20 + i * 0.03, 0.026, 8, 20, Math.PI * 0.85), mG, [0.12 + i * 0.04, -0.68 - i * 0.03, 0.62], [1.1, 0.2, -0.4]);
      }
    }, [0.18, -0.78, 0.72]);

    // 10. Plant Mitochondria
    makeReg('pc_mitochondria', [-0.45, -0.55, 0.55], add => {
      const mM = pbr('#DC2626', { roughness: 0.32, clearcoat: 0.42 });
      [[-0.25, 0.65, 0.52, 0.5], [-0.95, -0.15, 0.68, -0.7]].forEach(p => {
        add(new THREE.CapsuleGeometry(0.11, 0.24, 8, 14), mM, [p[0], p[1], p[2]], [p[3], 0.3, p[3]]);
      });
    }, [-0.25, 0.72, 0.58]);

    animTickers.push(t => {
      chlOrbits.forEach(c => {
        c.g.position.x = c.base.x + Math.sin(t * 1.1 + c.ph) * 0.06;
        c.g.position.y = c.base.y + Math.cos(t * 1.3 + c.ph) * 0.05;
        c.g.rotation.y += 0.008;
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     SMITHSONIAN 3D CC0 REAL LASER-SCANNED GLB SPECIMEN LOADER
     ═══════════════════════════════════════════════════════════════════════ */
  const GLB_TWEAKS = {
    'triceratops.glb': { rotZ: Math.PI / 2 }, // Stand Hatcher upright on all 4 feet!
    'blue_crab.glb':   { tint: '#3D7C8F', roughness: 0.44 }, // Authentic Atlantic Blue Crab carapace shading for untextured scan
    'mammoth.glb':     { tint: '#DDD0B8', roughness: 0.64 }  // Warm fossilized museum bone patina for untextured scan
  };

  async function loadGlbSpecimen(fileName, onProgress) {
    let cached = glbCache.get(fileName);
    if (!cached) {
      if (onProgress) onProgress(`กำลังโหลดสแกน 3 มิติจริง (${fileName})…`, 45);
      const gltf = await loader.loadAsync(`./models/life/${fileName}`);
      cached = gltf.scene;
      glbCache.set(fileName, cached);
    }
    if (onProgress) onProgress('กำลังจัดแสงและปรับขนาดสเปซิเมน…', 85);

    const tweak = GLB_TWEAKS[fileName] || {};
    const clone = cached.clone(true);
    const orientGroup = new THREE.Group();
    if (tweak.rotX) clone.rotation.x = tweak.rotX;
    if (tweak.rotY) clone.rotation.y = tweak.rotY;
    if (tweak.rotZ) clone.rotation.z = tweak.rotZ;
    orientGroup.add(clone);
    orientGroup.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(orientGroup);
    const center = new THREE.Vector3(), size = new THREE.Vector3();
    box.getCenter(center); box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 2.75 / maxDim;

    const wrapper = new THREE.Group();
    orientGroup.scale.setScalar(scale);
    orientGroup.position.copy(center).multiplyScalar(-scale);
    // Rest feet/base cleanly on the calibrated pedestal grid!
    const scaledH = size.y * scale;
    wrapper.position.y = Math.max(-0.45, -1.48 + scaledH * 0.5);

    orientGroup.traverse(o => {
      if (o.isMesh && o.material) {
        o.userData.cachedGlb = true;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const clonedMats = mats.map(m => {
          const cm = m.clone();
          cm.clippingPlanes = clippingPlanes || [];
          cm.side = THREE.DoubleSide;
          if (!cm.map && tweak.tint) {
            cm.color.set(tweak.tint);
            if (typeof tweak.roughness === 'number') cm.roughness = tweak.roughness;
          }
          return cm;
        });
        o.material = Array.isArray(o.material) ? clonedMats : clonedMats[0];
      }
    });

    wrapper.add(orientGroup);
    stageRoot.add(wrapper);
    currentGlbGroup = wrapper;
    return { size: size.multiplyScalar(scale), meshCount: countMeshes(wrapper) };
  }

  function countMeshes(obj) {
    let n = 0;
    obj.traverse(o => { if (o.isMesh) n++; });
    return n;
  }

  async function loadSpecimen(spec, onProgress) {
    clearStage();
    currentKind = spec.kind;
    if (spec.kind === 'diorama') {
      if (spec.id === 'leaf_cross_section') buildLeafCrossSection();
      else if (spec.id === 'plant_cell') buildPlantCell();
      return { kind: 'diorama', parts: currentParts, meshCount: countMeshes(stageRoot) };
    }
    const info = await loadGlbSpecimen(spec.glbFile, onProgress);
    return { kind: 'glb', parts: {}, meshCount: info.meshCount };
  }

  function setExplode(t) {
    explodeVal = Math.max(0, Math.min(1, t));
    Object.values(currentParts).forEach(p => {
      p.group.position.copy(p.explodeVec).multiplyScalar(explodeVal);
    });
  }

  function applyVisuals(selectedId, hoveredId, dimOthers, isolateId, wireframe) {
    if (currentKind === 'glb' && currentGlbGroup) {
      currentGlbGroup.traverse(o => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => { m.wireframe = !!wireframe; m.clippingPlanes = clippingPlanes; });
        }
      });
      return;
    }

    Object.values(currentParts).forEach(p => {
      p.group.visible = !p.hidden && (!isolateId || p.id === isolateId);
      if (!p.group.visible) return;
      const isSel = p.id === selectedId, isHov = p.id === hoveredId;
      const isDim = dimOthers && selectedId && !isSel;
      p.meshes.forEach((m, idx) => {
        const bm = p.baseMats[idx];
        bm.wireframe = !!wireframe;
        bm.clippingPlanes = clippingPlanes;
        let op = p.baseOp[idx];
        if (p.faded) op *= 0.20;
        if (isDim) op *= 0.16;
        bm.opacity = op;
        bm.transparent = op < 0.99;
        bm.depthWrite = op >= 0.85;
        if (isSel) { bm.emissive.set('#0F766E'); bm.emissiveIntensity = 0.50; }
        else if (isHov) { bm.emissive.set('#14B8A6'); bm.emissiveIntensity = 0.26; }
        else { bm.emissive.set('#000000'); bm.emissiveIntensity = 0; }
      });
    });
  }

  function syncClipping(planes) {
    stageRoot.traverse(o => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(bm => {
          bm.clippingPlanes = planes;
          bm.needsUpdate = true;
        });
      }
    });
  }

  function getPartWorldCenter(id) {
    const p = currentParts[id];
    if (!p) return new THREE.Vector3();
    return (p.anchor || p.center).clone().addScaledVector(p.explodeVec, explodeVal);
  }

  function setThemeLights(theme) {
    const d = theme === 'cyber' || theme === 'obsidian';
    scene.environmentIntensity = d ? 0.56 : 0.72;
    hemi.intensity = d ? 0.58 : 0.78;
    key.intensity = d ? 1.42 : 1.35;
    grid.material.opacity = d ? 0.18 : 0.24;
  }

  function tickAnimation(t, dt) {
    for (let i = 0; i < animTickers.length; i++) animTickers[i](t, dt);
  }

  return {
    THREE, renderer, scene, camera, stageRoot,
    loadSpecimen, setExplode, applyVisuals, syncClipping, setThemeLights, tickAnimation,
    getPartWorldCenter,
    getParts: () => currentParts
  };
}
