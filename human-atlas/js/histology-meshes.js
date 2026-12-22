/* ═══════════════════════════════════════════════════════════════════════════
   histology-meshes.js — เครื่องยนต์สร้างฉากจำลองเนื้อเยื่อจุลภาค 3 มิติสมจริง
   (Three.js 0.169 ESM + RoomEnvironment IBL + MeshPhysicalMaterial PBR)
   6 สเปซิเมนผ่าซีกความละเอียดสูง · 57 ชิ้นส่วนคลิกแยกได้ · แยกชั้น Explode ·
   แอนิเมชันสรีรวิทยาจุลภาคเรียลไทม์ + ตัดระนาบ 3 มิติ
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ── 1. Procedural High-Res Cellular & Histology Canvas Textures ─────────── */
function makeHistTextures() {
  function gen(size, fn) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    fn(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  // Dermal collagen fiber weave bump
  const collagen = gen(256, (ctx, s) => {
    ctx.fillStyle = '#888'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(220,220,220,0.32)' : 'rgba(40,40,40,0.28)';
      ctx.lineWidth = 1.5 + Math.random() * 2.5;
      const y = Math.random() * s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.33, y + (Math.random() - 0.5) * 32, s * 0.66, y + (Math.random() - 0.5) * 32, s, y);
      ctx.stroke();
    }
  });
  collagen.repeat.set(2, 2);

  // Adipose golden fat lobules
  const adipose = gen(256, (ctx, s) => {
    ctx.fillStyle = '#555'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 95; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 10 + Math.random() * 16;
      const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, 1, x, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.75, '#b8b8b8');
      g.addColorStop(1, '#303030');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  adipose.repeat.set(3, 2);

  // Cellular squamous / epithelial cobblestone micro-texture
  const cellular = gen(256, (ctx, s) => {
    ctx.fillStyle = '#7c7c7c'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 22) {
      for (let x = 0; x < s; x += 22) {
        const ox = x + ((y / 22) % 2) * 11, oy = y;
        const g = ctx.createRadialGradient(ox, oy, 1, ox, oy, 11);
        g.addColorStop(0, '#e0e0e0');
        g.addColorStop(0.7, '#909090');
        g.addColorStop(1, '#383838');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(ox, oy, 10, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
  cellular.repeat.set(3, 3);

  return { collagen, adipose, cellular };
}

/* ── 2. Organic Geometry Helpers ─────────────────────────────────────────── */
// Creates a realistic 3D histological slab with wavy undulating top and/or bottom surface (e.g. Dermal Papillae / Rete Ridges!)
function wavySlab(w, d, yBotFn, yTopFn, segX = 28, segZ = 28) {
  const geom = new THREE.BoxGeometry(w, 1, d, segX, 4, segZ);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), yNorm = pos.getY(i) + 0.5, z = pos.getZ(i); // yNorm in [0..1]
    const yb = typeof yBotFn === 'function' ? yBotFn(x, z) : yBotFn;
    const yt = typeof yTopFn === 'function' ? yTopFn(x, z) : yTopFn;
    pos.setY(i, yb + (yt - yb) * yNorm);
  }
  geom.computeVertexNormals();
  return geom;
}

function tubeFrom(pts, r, segs = 36, rSegs = 12, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), closed);
  return new THREE.TubeGeometry(curve, segs, r, rSegs, closed);
}

function taperedTube(pts, r0, r1, tSegs = 32, rSegs = 12) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(tSegs, false);
  const pos = [], norm = [], idx = [];
  for (let i = 0; i <= tSegs; i++) {
    const u = i / tSegs, P = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i];
    const r = r0 + (r1 - r0) * u;
    for (let j = 0; j <= rSegs; j++) {
      const a = (j / rSegs) * Math.PI * 2;
      const nx = Math.cos(a) * N.x + Math.sin(a) * B.x;
      const ny = Math.cos(a) * N.y + Math.sin(a) * B.y;
      const nz = Math.cos(a) * N.z + Math.sin(a) * B.z;
      pos.push(P.x + r * nx, P.y + r * ny, P.z + r * nz);
      norm.push(nx, ny, nz);
    }
  }
  const st = rSegs + 1;
  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const A = i * st + j, B = (i + 1) * st + j, C = (i + 1) * st + j + 1, D = i * st + j + 1;
      idx.push(A, B, D, B, C, D);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setIndex(idx);
  return g;
}

/* ── 3. Main Studio Factory ──────────────────────────────────────────────── */
export function createHistologyStudio(canvas, clippingPlanes) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 50);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.65;

  const hemi = new THREE.HemisphereLight(0xFFFDF8, 0x8090A0, 0.72);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xFFF8F0, 1.25);
  key.position.set(4, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xD8EEFF, 0.55);
  fill.position.set(-5, 3, 3);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0x99F6E4, 0.50);
  rim.position.set(0, 4, -5);
  scene.add(rim);

  // Subtle calibrated specimen grid underneath diorama
  const grid = new THREE.GridHelper(6, 24, 0x0F766E, 0x94A3B8);
  grid.position.y = -1.65;
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  scene.add(grid);

  const textures = makeHistTextures();
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  function pbr(hex, opts = {}) {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      vertexColors: !!opts.vertexColors,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      roughness: opts.roughness ?? 0.42,
      metalness: opts.metalness ?? 0.02,
      clearcoat: opts.clearcoat ?? 0.24,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.34,
      bumpMap: opts.bump || null,
      bumpScale: opts.bumpScale ?? 0.025,
      transparent: !!opts.transparent,
      opacity: opts.opacity ?? 1.0,
      depthWrite: opts.depthWrite ?? !opts.transparent,
      side: THREE.DoubleSide,
      clippingPlanes: clippingPlanes || []
    });
  }

  let currentParts = {};   // partId -> { id, group, meshes, baseMats, center, radius, explodeVec, hidden, faded }
  let animTickers = [];    // [(t, dt) => void]

  function clearSpecimen() {
    stageRoot.traverse(o => {
      if (o.isMesh) {
        if (o.geometry) o.geometry.dispose();
        if (Array.isArray(o.material)) o.material.forEach(m => m && m.dispose());
        else if (o.material) o.material.dispose();
      }
    });
    while (stageRoot.children.length) stageRoot.remove(stageRoot.children[0]);
    currentParts = {};
    animTickers = [];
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
     SPECIMEN 1: HUMAN SKIN 3D CUTAWAY BLOCK (Direct Match to User's Image 1!)
     ═══════════════════════════════════════════════════════════════════════ */
  function buildSkin() {
    const W = 2.8, D = 2.4;
    // Undulating dermal papillae wave (Rete ridges!)
    const papilla = (x, z) => 0.62 + 0.09 * Math.sin(x * 4.2) * Math.cos(z * 4.2) + 0.04 * Math.sin((x + z) * 6.5);

    // 1. Stratum Corneum + flaking corneocytes at top!
    makeReg('stratum_corneum', [0, 1.35, 0], add => {
      const m = pbr('#ECC2A3', { roughness: 0.62, clearcoat: 0.05, bump: textures.cellular, bumpScale: 0.018 });
      add(wavySlab(W, D, 1.06, (x, z) => 1.20 + 0.015 * Math.sin(x * 5) * Math.cos(z * 5), 20, 20), m);
      // Desquamating corneocyte flakes lifting off top-right (just like Image 1!)
      [[0.75, 1.30, -0.35], [0.95, 1.38, -0.50], [0.55, 1.26, -0.58], [0.85, 1.44, -0.25]].forEach(p => {
        add(new THREE.CylinderGeometry(0.09, 0.09, 0.014, 7), m, p, [0.18, Math.random(), -0.22]);
      });
    }, [0.95, 1.32, -0.25]);

    // 2. Stratum Lucidum (thin translucent pearly band)
    makeReg('stratum_lucidum', [0, 1.12, 0], add => {
      add(wavySlab(W, D, 1.00, 1.06, 16, 16), pbr('#F0D4CA', { roughness: 0.30, clearcoat: 0.35 }));
    }, [1.32, 1.04, 0.35]);

    // 3. Stratum Granulosum (lilac-pink granular band)
    makeReg('stratum_granulosum', [0, 0.90, 0], add => {
      add(wavySlab(W, D, 0.92, 1.00, 18, 18), pbr('#D4A3BE', { roughness: 0.44, bump: textures.cellular, bumpScale: 0.02 }));
    }, [-1.20, 0.96, 0.88]);

    // 4. Stratum Spinosum (thick mauve-violet prickle layer following rete ridges)
    makeReg('stratum_spinosum', [0, 0.65, 0], add => {
      add(wavySlab(W, D, (x, z) => papilla(x, z) + 0.08, 0.92, 26, 26), pbr('#B884A8', { roughness: 0.46, bump: textures.cellular, bumpScale: 0.022 }));
    }, [1.34, 0.80, 0.72]);

    // 5. Stratum Basale (deep basal germinative wave)
    makeReg('stratum_basale', [0, 0.42, 0], add => {
      add(wavySlab(W, D, (x, z) => papilla(x, z) + 0.02, (x, z) => papilla(x, z) + 0.08, 28, 28), pbr('#8F5C84', { roughness: 0.42 }));
    }, [-1.22, 0.68, 1.14]);

    // 6. Basement Membrane Zone (dark crisp wavy line)
    makeReg('basement_membrane', [0, 0.25, 0], add => {
      add(wavySlab(W + 0.01, D + 0.01, (x, z) => papilla(x, z) - 0.02, (x, z) => papilla(x, z) + 0.02, 28, 28), pbr('#5E375D', { roughness: 0.35 }));
    }, [0.12, 0.56, 1.20]);

    // 7. Dermis Layer (warm collagen cutaway block, semi-translucent so embedded glands & vessels gleam!)
    makeReg('dermis_layer', [0, 0, -0.35], add => {
      add(wavySlab(W, D, -0.95, (x, z) => papilla(x, z) - 0.02, 26, 26), pbr('#F0C8AE', {
        roughness: 0.50, clearcoat: 0.10, bump: textures.collagen, bumpScale: 0.028,
        transparent: true, opacity: 0.46, depthWrite: false
      }));
    }, [-1.32, -0.15, 0.65]);

    // 8. Hypodermis Subcutaneous Adipose Tissue (golden plump fat lobules!)
    makeReg('hypodermis_adipose', [0, -0.85, 0], add => {
      const mFat = pbr('#F3D878', { roughness: 0.36, clearcoat: 0.32, bump: textures.adipose, bumpScale: 0.035 });
      add(wavySlab(W, D, -1.48, -0.95, 16, 16), mFat);
      // Exposed sculptural fat globules along front cutaway face!
      for (let i = 0; i < 18; i++) {
        const x = -1.25 + (i % 9) * 0.31 + (Math.random() - 0.5) * 0.08;
        const y = -1.08 - Math.floor(i / 9) * 0.24 + (Math.random() - 0.5) * 0.06;
        add(new THREE.SphereGeometry(0.14 + Math.random() * 0.04, 14, 12), mFat, [x, y, D / 2 - 0.04]);
      }
    }, [0.05, -1.26, 1.18]);

    // 9. Hair Shaft curving naturally out of the epidermis!
    makeReg('hair_shaft', [0.35, 0.70, 0.35], add => {
      const mHair = pbr('#5A3A29', { roughness: 0.28, clearcoat: 0.55 });
      add(taperedTube([
        [0.62, -0.78, 0.92], [0.58, -0.15, 0.86], [0.50, 0.55, 0.78],
        [0.42, 1.25, 0.64], [0.18, 1.72, 0.36], [-0.24, 1.98, 0.05]
      ], 0.055, 0.020, 36, 14), mHair);
      // Second fine background hair emerging from mid-block
      add(taperedTube([[-0.18, 1.18, -0.35], [-0.36, 1.62, -0.48], [-0.62, 1.82, -0.58]], 0.032, 0.012, 20, 10), mHair);
    }, [0.28, 1.48, 0.45]);

    // 10. Hair Follicle Bulb & Arrector Pili smooth muscle (near front cutaway face!)
    makeReg('hair_follicle', [0.42, 0.12, 0.55], add => {
      const mFol = pbr('#9E6A8E', { roughness: 0.38, clearcoat: 0.30 });
      add(taperedTube([[0.62, -0.82, 0.92], [0.58, -0.15, 0.86], [0.48, 0.72, 0.76]], 0.145, 0.095, 22, 16), mFol);
      add(new THREE.SphereGeometry(0.20, 18, 16), mFol, [0.63, -0.84, 0.92], [0, 0, 0], [0.95, 1.18, 0.95]);
      // Arrector pili muscle band pulling hair follicle obliquely up to dermis
      add(taperedTube([[0.48, -0.25, 0.84], [0.05, 0.18, 0.78], [-0.28, 0.58, 0.70]], 0.045, 0.038, 16, 10), pbr('#C24448', { roughness: 0.45 }));
    }, [0.58, -0.68, 1.04]);

    // 11. Sebaceous Gland (bilobed grapelike holocrine oil gland flanking hair follicle!)
    makeReg('sebaceous_gland', [0.48, 0.25, 0.65], add => {
      const mSeb = pbr('#E6A6C7', { roughness: 0.36, clearcoat: 0.32, bump: textures.cellular, bumpScale: 0.025 });
      [[0.30, 0.16, 0.86, 0.16], [0.16, 0.08, 0.85, 0.13], [0.84, 0.22, 0.84, 0.15], [0.96, 0.14, 0.82, 0.12], [0.36, 0.26, 0.78, 0.11]]
        .forEach(s => add(new THREE.SphereGeometry(s[3], 16, 14), mSeb, [s[0], s[1], s[2]]));
    }, [0.92, 0.22, 0.96]);

    // 12. Coiled Eccrine Sweat Gland + Spiraling Duct to Surface Pore!
    const sweatTrack = [];
    makeReg('sweat_gland_duct', [-0.45, 0.15, 0.55], add => {
      const mSw = pbr('#EBF2F7', { roughness: 0.26, clearcoat: 0.45 });
      // Dense knotted secretory coil deep in dermis near front face
      const coilPts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 7.5;
        const r = 0.16 + 0.08 * Math.sin(a * 0.7);
        coilPts.push([-0.68 + Math.cos(a) * r, -0.78 + Math.sin(a * 1.3) * 0.14, 0.88 + Math.sin(a) * r]);
      }
      add(tubeFrom(coilPts, 0.036, 64, 10), mSw);
      // Ascending spiraling duct through dermis & epidermis to sweat pore
      const ductPts = [];
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        const y = -0.66 + u * 1.88;
        const spiral = u > 0.75 ? 0.045 : 0.022;
        const p = [-0.62 + Math.sin(u * Math.PI * 6) * spiral, y, 0.86 + Math.cos(u * Math.PI * 6) * spiral];
        ductPts.push(p);
        sweatTrack.push(new THREE.Vector3(p[0], p[1], p[2]));
      }
      add(tubeFrom(ductPts, 0.028, 36, 10), mSw);
      // Surface sweat pore rims on Stratum corneum
      const mPore = pbr('#C78F72', { roughness: 0.4 });
      [[-0.62, 1.21, 0.86], [-0.95, 1.21, 0.25], [-0.15, 1.21, 0.52]].forEach(p => {
        add(new THREE.TorusGeometry(0.045, 0.012, 8, 16), mPore, p, [Math.PI / 2, 0, 0]);
      });
    }, [-0.68, 0.20, 0.96]);

    // 13. Dermal Arterial & Venous Plexuses (subpapillary loops clearly visible!)
    const artPts = [[-1.30, -0.82, 1.02], [-0.40, -0.76, 0.98], [0.25, -0.80, 0.96], [1.28, -0.76, 0.94]];
    const veinPts = [[-1.30, -0.88, 1.08], [-0.35, -0.84, 1.04], [0.35, -0.86, 1.02], [1.28, -0.84, 0.99]];
    makeReg('dermal_vessels', [0, -0.20, 0.72], add => {
      const mArt = pbr('#D62832', { roughness: 0.28, clearcoat: 0.40 });
      const mVein = pbr('#2563EB', { roughness: 0.30, clearcoat: 0.36 });
      add(tubeFrom(artPts, 0.036, 28, 10), mArt);
      add(tubeFrom(veinPts, 0.040, 28, 10), mVein);
      // Ascending capillary loops arching into dermal papillae
      [-0.95, -0.22, 0.35, 1.02].forEach(bx => {
        add(tubeFrom([[bx, -0.78, 0.98], [bx - 0.04, 0.15, 0.94], [bx, 0.56, 0.92], [bx + 0.07, 0.56, 0.96]], 0.018, 18, 8), mArt);
        add(tubeFrom([[bx + 0.07, 0.56, 0.96], [bx + 0.11, 0.12, 1.00], [bx + 0.08, -0.84, 1.04]], 0.020, 18, 8), mVein);
      });
    }, [-0.72, -0.86, 1.08]);

    // 14. Sensory Nerves: Meissner (shallow) & Pacinian Corpuscle (deep onion-like!)
    makeReg('sensory_nerves', [-0.25, -0.15, 0.68], add => {
      const mN = pbr('#E5B52C', { roughness: 0.35, clearcoat: 0.30 });
      add(tubeFrom([[-1.25, -1.10, 0.78], [-0.96, -0.35, 0.80], [-0.95, 0.48, 0.82]], 0.018, 20, 8), mN);
      add(new THREE.SphereGeometry(0.065, 14, 12), mN, [-0.95, 0.52, 0.82], [0, 0, 0], [0.75, 1.35, 0.75]); // Meissner
      // Pacinian corpuscle deep in lower dermis
      add(tubeFrom([[1.22, -1.12, 0.75], [1.05, -0.72, 0.76]], 0.020, 12, 8), mN);
      add(new THREE.SphereGeometry(0.13, 18, 14), pbr('#F0C850', { roughness: 0.25, transparent: true, opacity: 0.72 }), [1.04, -0.62, 0.76], [0, 0, 0], [0.85, 1.25, 0.85]);
      add(new THREE.SphereGeometry(0.075, 14, 10), mN, [1.04, -0.62, 0.76]);
    }, [1.14, -0.45, 0.92]);

    // Live micro-animation: glowing sweat droplets ascending duct + RBCs streaming in vessels
    const swCurve = new THREE.CatmullRomCurve3(sweatTrack);
    const artCurve = new THREE.CatmullRomCurve3(artPts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const drops = [];
    const mDrop = pbr('#38BDF8', { roughness: 0.15, clearcoat: 0.8 });
    for (let i = 0; i < 6; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mDrop);
      stageRoot.add(d);
      drops.push({ mesh: d, u: i / 6 });
    }
    const rbcs = [];
    const mRbc = pbr('#FF3B47', { roughness: 0.25 });
    for (let i = 0; i < 8; i++) {
      const r = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), mRbc);
      stageRoot.add(r);
      rbcs.push({ mesh: r, u: i / 8 });
    }
    animTickers.push((_, dt) => {
      drops.forEach(d => { d.u = (((d.u + dt * 0.22) % 1) + 1) % 1; swCurve.getPointAt(d.u, d.mesh.position); });
      rbcs.forEach(r => { r.u = (((r.u + dt * 0.35) % 1) + 1) % 1; artCurve.getPointAt(r.u, r.mesh.position); });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     SPECIMEN 2: NEPHRON & GLOMERULUS 3D
     ═══════════════════════════════════════════════════════════════════════ */
  function buildNephron() {
    makeReg('afferent_arteriole', [-0.6, 0.4, 0.2], add => {
      add(taperedTube([[-1.65, 1.15, 0.1], [-1.15, 0.95, 0.08], [-0.82, 0.72, 0.02]], 0.11, 0.095, 20, 12), pbr('#DC2626', { roughness: 0.28, clearcoat: 0.42 }));
    });
    makeReg('efferent_arteriole', [-0.4, -0.2, 0.4], add => {
      add(taperedTube([[-0.82, 0.46, 0.06], [-1.25, 0.18, 0.15], [-0.85, -0.35, 0.28], [-0.15, -0.85, 0.22], [0.45, -1.15, 0.15]], 0.062, 0.048, 32, 10), pbr('#B91C1C', { roughness: 0.30, clearcoat: 0.36 }));
    });
    makeReg('glomerulus_tuft', [-0.2, 0.35, 0.4], add => {
      const mG = pbr('#E11D48', { roughness: 0.28, clearcoat: 0.45 });
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 10;
        const r = 0.28 + 0.14 * Math.sin(a * 1.3);
        pts.push([-0.55 + Math.cos(a) * r, 0.62 + Math.sin(a * 1.7) * 0.24, Math.sin(a) * r * 0.85]);
      }
      add(tubeFrom(pts, 0.045, 96, 10), mG);
      // Podocytes wrapping tuft
      const mPod = pbr('#F9A8D4', { roughness: 0.40 });
      [[-0.45, 0.78, 0.22], [-0.66, 0.56, 0.26], [-0.38, 0.48, 0.18]].forEach(p => add(new THREE.SphereGeometry(0.085, 12, 10), mPod, p));
    }, [-0.52, 0.62, 0.36]);
    makeReg('bowman_capsule', [-0.35, 0.35, -0.45], add => {
      // Sculpted cutaway Bowman's cup with front window open directly toward +Z/+X camera!
      const cup = new THREE.SphereGeometry(0.56, 28, 22, Math.PI * 0.92, Math.PI * 1.22, 0.22, Math.PI * 0.80);
      add(cup, pbr('#E8C5B0', { roughness: 0.42, clearcoat: 0.22, bump: textures.cellular, bumpScale: 0.015, transparent: true, opacity: 0.82 }), [-0.55, 0.62, 0], [0, -0.15, 0]);
    }, [-0.95, 0.38, -0.12]);
    makeReg('jga_macula', [-0.45, 0.55, 0.45], add => {
      const mJ = pbr('#8B5CF6', { roughness: 0.32, clearcoat: 0.35 });
      [[-0.86, 0.76, 0.12], [-0.80, 0.84, 0.14], [-0.72, 0.88, 0.10]].forEach(p => add(new THREE.SphereGeometry(0.075, 12, 10), mJ, p));
    });
    const pctPts = [[0.0, 0.60, 0.0], [0.35, 0.85, 0.22], [0.58, 0.45, -0.15], [0.22, 0.18, 0.25], [0.52, -0.10, 0.05], [0.18, -0.35, -0.05]];
    makeReg('pct_tubule', [0.35, 0.25, 0.3], add => {
      add(tubeFrom(pctPts, 0.095, 48, 12), pbr('#D98A4E', { roughness: 0.42, bump: textures.cellular, bumpScale: 0.018 }));
    });
    const loopPts = [[0.18, -0.35, -0.05], [0.15, -1.15, -0.05], [0.24, -1.48, 0.0], [0.46, -1.48, 0.0], [0.56, -1.15, 0.02], [0.60, -0.25, 0.02], [0.62, 0.45, 0.05]];
    makeReg('loop_of_henle', [0.25, -0.65, 0], add => {
      add(taperedTube(loopPts.slice(0, 4), 0.062, 0.044, 24, 10), pbr('#C96F4B', { roughness: 0.40 }));
      add(taperedTube(loopPts.slice(3), 0.044, 0.088, 28, 10), pbr('#C45C3E', { roughness: 0.42 }));
    });
    const dctPts = [[0.62, 0.45, 0.05], [0.35, 0.96, 0.12], [-0.25, 1.05, 0.15], [-0.72, 0.90, 0.15], [0.25, 0.98, -0.25], [0.95, 0.85, -0.10], [1.22, 0.65, 0]];
    makeReg('dct_tubule', [0.45, 0.55, 0.2], add => {
      add(tubeFrom(dctPts, 0.082, 44, 12), pbr('#B4693E', { roughness: 0.42 }));
    });
    makeReg('collecting_duct', [0.85, 0, 0], add => {
      const mC = pbr('#E0C088', { roughness: 0.38, bump: textures.cellular, bumpScale: 0.015 });
      add(taperedTube([[1.25, 1.08, 0], [1.25, 0.2, 0], [1.25, -1.48, 0]], 0.11, 0.16, 26, 14), mC);
      // Side entry branches from neighboring nephrons
      add(tubeFrom([[1.55, 0.45, 0.15], [1.25, 0.32, 0]], 0.055, 10, 8), mC);
      add(tubeFrom([[1.52, -0.15, -0.15], [1.25, -0.28, 0]], 0.055, 10, 8), mC);
    });

    // Animated golden urine filtrate droplets flowing through PCT -> Loop -> DCT -> Collecting Duct
    const path = new THREE.CatmullRomCurve3([...pctPts, ...loopPts.slice(1), ...dctPts.slice(1), [1.25, 0.65, 0], [1.25, -1.42, 0]].map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const drops = [];
    const mF = pbr('#FBBF24', { roughness: 0.2, clearcoat: 0.7 });
    for (let i = 0; i < 12; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mF);
      stageRoot.add(d);
      drops.push({ mesh: d, u: i / 12 });
    }
    animTickers.push((_, dt) => {
      drops.forEach(d => { d.u = (((d.u + dt * 0.12) % 1) + 1) % 1; path.getPointAt(d.u, d.mesh.position); });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     SPECIMEN 3: PULMONARY ALVEOLUS & CAPILLARY WEB 3D
     ═══════════════════════════════════════════════════════════════════════ */
  function buildAlveolus() {
    makeReg('resp_bronchiole', [0, 0.75, 0], add => {
      add(taperedTube([[0, 1.55, 0], [0, 0.85, 0], [0, 0.38, 0]], 0.22, 0.18, 20, 18), pbr('#A8C5D4', { roughness: 0.42, bump: textures.cellular, bumpScale: 0.015 }));
    });
    makeReg('smooth_muscle_ring', [0, 0.60, 0.35], add => {
      const mSM = pbr('#C84B52', { roughness: 0.46 });
      [1.22, 0.96, 0.70].forEach(y => add(new THREE.TorusGeometry(0.225, 0.042, 10, 26), mSM, [0, y, 0], [Math.PI / 2 + 0.15, 0, 0]));
    });
    makeReg('alveolar_wall_t1', [0, -0.10, -0.35], add => {
      const mAlv = pbr('#E6A0AC', { roughness: 0.46, clearcoat: 0.22, bump: textures.cellular, bumpScale: 0.016 });
      // Front central cutaway alveolar sac + 6 grape-like surrounding sacs
      add(new THREE.SphereGeometry(0.68, 28, 22, 0.6, Math.PI * 1.45, 0.15, Math.PI * 0.88), mAlv, [0, -0.25, 0.12], [0, -0.65, 0]);
      [[-0.78, -0.12, -0.15, 0.46], [0.76, -0.15, -0.12, 0.48], [-0.52, -0.82, -0.08, 0.45], [0.54, -0.80, -0.10, 0.44], [0, -0.88, -0.45, 0.50], [-0.12, 0.08, -0.62, 0.46]]
        .forEach(s => add(new THREE.SphereGeometry(s[3], 22, 18), mAlv, [s[0], s[1], s[2]]));
    }, [-0.88, -0.12, 0.18]);
    makeReg('type2_pneumocyte', [-0.25, -0.15, 0.55], add => {
      const m2 = pbr('#38BDF8', { roughness: 0.28, clearcoat: 0.48 });
      [[-0.22, -0.05, 0.48], [0.28, -0.48, 0.42], [-0.10, -0.62, 0.36]].forEach(p => {
        add(new THREE.BoxGeometry(0.16, 0.14, 0.14), m2, p, [0.2, 0.4, 0.1]);
      });
    }, [-0.26, 0.05, 0.52]);
    makeReg('surfactant_film', [0, -0.10, 0.40], add => {
      add(new THREE.SphereGeometry(0.61, 24, 18, 0.7, Math.PI * 1.3, 0.25, Math.PI * 0.75), pbr('#67E8F9', { roughness: 0.12, clearcoat: 0.8, transparent: true, opacity: 0.26, depthWrite: false }), [0, -0.25, 0.12], [0, -0.65, 0]);
    }, [0.72, 0.12, 0.25]);
    makeReg('alveolar_macrophage', [0.25, -0.25, 0.65], add => {
      const mM = pbr('#9333EA', { roughness: 0.42, clearcoat: 0.28 });
      add(new THREE.SphereGeometry(0.14, 16, 14), mM, [0.12, -0.22, 0.32], [0, 0, 0], [1.2, 0.85, 1.1]);
      [[0.22, -0.16, 0.38], [0.02, -0.30, 0.36]].forEach(p => add(new THREE.SphereGeometry(0.06, 10, 8), mM, p));
    }, [0.35, -0.32, 0.45]);

    const capPts = [
      [-1.38, 0.48, 0.22], [-0.88, 0.15, 0.46], [-0.45, -0.28, 0.78],
      [0.05, -0.58, 0.82], [0.55, -0.32, 0.74], [0.95, 0.10, 0.44], [1.38, 0.45, 0.18]
    ];
    makeReg('pulmonary_capillary_net', [0, -0.25, 0.75], add => {
      add(tubeFrom(capPts.slice(0, 4), 0.068, 24, 10), pbr('#2563EB', { roughness: 0.28, clearcoat: 0.40 })); // Deoxy venous blue
      add(tubeFrom(capPts.slice(3), 0.068, 24, 10), pbr('#DC2626', { roughness: 0.28, clearcoat: 0.40 }));    // Oxy arterial red!
      // Secondary capillary cross-meshes
      add(tubeFrom([[-0.88, 0.15, 0.46], [-0.30, 0.18, 0.68], [0.32, 0.12, 0.68], [0.95, 0.10, 0.44]], 0.042, 24, 8), pbr('#8B3A75', { roughness: 0.32 }));
      add(tubeFrom([[-0.55, -0.68, 0.56], [0.0, -0.95, 0.56], [0.58, -0.66, 0.55]], 0.042, 20, 8), pbr('#C82838', { roughness: 0.32 }));
    });

    // Animated RBCs changing color from venous blue -> crimson arterial red as they pick up O2!
    const capCurve = new THREE.CatmullRomCurve3(capPts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const rbcList = [];
    makeReg('rbc_gas_exchange', [0, -0.25, 0.90], add => {
      for (let i = 0; i < 10; i++) {
        const mat = pbr('#2563EB', { roughness: 0.25, clearcoat: 0.5 });
        const m = add(new THREE.CylinderGeometry(0.068, 0.068, 0.028, 14), mat);
        rbcList.push({ mesh: m, mat, u: i / 10 });
      }
    });
    const cBlue = new THREE.Color('#2563EB'), cRed = new THREE.Color('#EF4444');
    animTickers.push((_, dt) => {
      rbcList.forEach(r => {
        r.u = (((r.u + dt * 0.22) % 1) + 1) % 1;
        capCurve.getPointAt(r.u, r.mesh.position);
        r.mesh.rotation.x += dt * 1.4;
        r.mat.color.copy(cBlue).lerp(cRed, Math.min(1, Math.max(0, (r.u - 0.25) * 2.0)));
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     SPECIMEN 4: CHEMICAL SYNAPSE 3D (NEUROTRANSMISSION)
     ═══════════════════════════════════════════════════════════════════════ */
  function buildSynapse() {
    makeReg('presynaptic_terminal', [0, 0.65, 0], add => {
      const mPre = pbr('#E2B448', { roughness: 0.40, clearcoat: 0.25, transparent: true, opacity: 0.72 });
      add(new THREE.SphereGeometry(0.95, 28, 22, 0.55, Math.PI * 1.45, 0.1, Math.PI * 0.85), mPre, [0, 0.72, 0], [0, -0.6, 0]);
      add(new THREE.CylinderGeometry(0.32, 0.48, 0.75, 20), mPre, [0, 1.55, 0]);
    });
    makeReg('synapse_mitochondria', [-0.35, 0.95, 0.35], add => {
      const mM = pbr('#DC5539', { roughness: 0.34, clearcoat: 0.38 });
      add(new THREE.CapsuleGeometry(0.18, 0.42, 10, 16), mM, [-0.28, 0.95, -0.05], [0.2, 0.3, 0.45]);
      add(new THREE.CapsuleGeometry(0.15, 0.34, 10, 16), mM, [0.35, 1.05, -0.15], [-0.2, -0.4, -0.5]);
    });
    makeReg('ca_channels', [0.75, 0.25, 0.2], add => {
      const mC = pbr('#06B6D4', { roughness: 0.24, clearcoat: 0.50 });
      [[-0.86, 0.22, 0.15], [0.86, 0.22, 0.15], [-0.72, 0.08, 0.48], [0.72, 0.08, 0.48]].forEach(p => {
        add(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 14), mC, p, [0, 0, p[0] > 0 ? -0.9 : 0.9]);
      });
    });
    const vesList = [];
    makeReg('synaptic_vesicles', [0, 0.45, 0.35], add => {
      const mV = pbr('#10B981', { roughness: 0.25, clearcoat: 0.55, transparent: true, opacity: 0.82 });
      const mDot = pbr('#FBBF24', { roughness: 0.2 });
      [[-0.32, 0.42, 0.22], [0.24, 0.52, 0.24], [-0.02, 0.26, 0.30], [0.42, 0.22, 0.18], [-0.46, 0.18, 0.14], [0.08, 0.65, 0.10]].forEach((p, idx) => {
        const g = new THREE.Group();
        g.position.set(p[0], p[1], p[2]);
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), mV));
        for (let k = 0; k < 4; k++) g.add(new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mDot).translateX((k - 1.5) * 0.04).translateY((k % 2 - 0.5) * 0.05));
        add(g);
        vesList.push({ g, baseY: p[1], ph: idx * 1.1 });
      });
    });
    const nts = [];
    makeReg('neurotransmitters', [0, -0.05, 0.45], add => {
      const mNT = pbr('#F59E0B', { roughness: 0.18, clearcoat: 0.65 });
      for (let i = 0; i < 18; i++) {
        const x = (Math.random() - 0.5) * 1.15, z = (Math.random() - 0.5) * 0.65;
        const m = add(new THREE.SphereGeometry(0.042, 10, 8), mNT, [x, -0.08, z]);
        nts.push({ mesh: m, x, z, u: Math.random() });
      }
    });
    makeReg('synaptic_cleft', [0, -0.22, 0], add => {
      add(new THREE.CylinderGeometry(1.05, 1.05, 0.34, 28), pbr('#38BDF8', { roughness: 0.2, transparent: true, opacity: 0.14, depthWrite: false }), [0, -0.25, 0]);
    });
    makeReg('postsynaptic_receptors', [0, -0.45, 0.35], add => {
      const mR = pbr('#8B5CF6', { roughness: 0.26, clearcoat: 0.52 });
      [[-0.55, -0.48, 0.22], [-0.20, -0.44, 0.36], [0.18, -0.44, 0.32], [0.52, -0.48, 0.18], [-0.02, -0.46, -0.18]].forEach(p => {
        // Y-shaped transmembrane ion channel receptor
        add(new THREE.CylinderGeometry(0.085, 0.068, 0.28, 12), mR, p);
        add(new THREE.TorusGeometry(0.085, 0.026, 8, 16), mR, [p[0], p[1] + 0.13, p[2]], [Math.PI / 2, 0, 0]);
      });
    });
    makeReg('postsynaptic_dendrite', [0, -0.95, 0], add => {
      const mPost = pbr('#D99B48', { roughness: 0.42, clearcoat: 0.22, bump: textures.cellular, bumpScale: 0.015 });
      add(new THREE.SphereGeometry(1.08, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), mPost, [0, -1.48, 0]);
      add(new THREE.CylinderGeometry(0.95, 0.42, 0.55, 24), mPost, [0, -1.35, 0]);
    });

    animTickers.push((t, dt) => {
      vesList.forEach(v => { v.g.position.y = v.baseY + Math.sin(t * 2.2 + v.ph) * 0.05; });
      nts.forEach(n => {
        n.u = (((n.u + dt * 0.45) % 1) + 1) % 1;
        n.mesh.position.set(n.x + Math.sin(n.u * 6 + n.x) * 0.06, -0.02 - n.u * 0.40, n.z);
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     SPECIMEN 5: CUTAWAY EUKARYOTIC HUMAN CELL 3D
     ═══════════════════════════════════════════════════════════════════════ */
  function buildCell() {
    makeReg('plasma_membrane', [0, 0, -0.55], add => {
      // 3/4 Cutaway spherical cell shell
      const outer = new THREE.SphereGeometry(1.48, 36, 28, Math.PI * 0.5, Math.PI * 1.5, 0, Math.PI);
      add(outer, pbr('#38A89D', { roughness: 0.30, clearcoat: 0.42, transparent: true, opacity: 0.58 }));
      const inner = new THREE.SphereGeometry(1.42, 32, 24, Math.PI * 0.5, Math.PI * 1.5, 0, Math.PI);
      add(inner, pbr('#C6F6D5', { roughness: 0.45, transparent: true, opacity: 0.25, depthWrite: false }));
    });
    makeReg('cell_nucleus', [0, 0.25, 0], add => {
      const mNuc = pbr('#6366F1', { roughness: 0.34, clearcoat: 0.36, bump: textures.cellular, bumpScale: 0.022 });
      add(new THREE.SphereGeometry(0.54, 28, 22, Math.PI * 0.5, Math.PI * 1.5, 0, Math.PI), mNuc, [-0.08, 0.08, -0.06]);
    });
    makeReg('nucleolus', [0.15, 0.35, 0.25], add => {
      add(new THREE.SphereGeometry(0.20, 20, 16), pbr('#3730A3', { roughness: 0.30, clearcoat: 0.45 }), [-0.08, 0.08, -0.06]);
    });
    makeReg('rough_er', [-0.45, 0.10, 0.35], add => {
      const mER = pbr('#2563EB', { roughness: 0.38, clearcoat: 0.28 });
      const mRib = pbr('#E0F2FE', { roughness: 0.3 });
      for (let i = 0; i < 4; i++) {
        const r = 0.66 + i * 0.11;
        add(new THREE.TorusGeometry(r, 0.036, 10, 24, Math.PI * 0.95), mER, [-0.08, 0.08 + (i - 1.5) * 0.14, -0.06], [0.4, -0.5, i * 0.2]);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 0.9;
          add(new THREE.SphereGeometry(0.022, 6, 6), mRib, [-0.08 + Math.cos(a) * r, 0.08 + (i - 1.5) * 0.14, -0.06 + Math.sin(a) * r]);
        }
      }
    });
    makeReg('smooth_er', [-0.65, -0.45, 0.40], add => {
      const mS = pbr('#0EA5E9', { roughness: 0.32, clearcoat: 0.35 });
      for (let i = 0; i < 4; i++) {
        add(tubeFrom([[-0.95 + i * 0.12, -0.45, 0.25], [-0.72 + i * 0.10, -0.62, 0.45], [-0.55 + i * 0.12, -0.35, 0.55]], 0.034, 16, 8), mS);
      }
    });
    makeReg('golgi_apparatus', [0.65, -0.15, 0.45], add => {
      const mG = pbr('#F59E0B', { roughness: 0.32, clearcoat: 0.40 });
      for (let i = 0; i < 5; i++) {
        add(new THREE.TorusGeometry(0.28 + i * 0.035, 0.032, 10, 22, Math.PI * 0.85), mG, [0.58 + i * 0.06, -0.22 - i * 0.04, 0.42], [1.1, 0.3, -0.5]);
      }
    });
    makeReg('cell_mitochondria', [0.55, 0.55, 0.55], add => {
      const mOut = pbr('#DC2626', { roughness: 0.32, clearcoat: 0.42 });
      const mCr = pbr('#FCA5A5', { roughness: 0.4 });
      [[0.68, 0.58, 0.38, 0.4], [-0.62, 0.66, 0.48, -0.5], [0.22, -0.78, 0.56, 1.1]].forEach(p => {
        const g = new THREE.Group();
        g.position.set(p[0], p[1], p[2]);
        g.rotation.set(p[3], p[3] * 0.8, p[3]);
        g.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.30, 10, 16), mOut));
        // Zigzag inner cristae ridge visible
        g.add(new THREE.Mesh(tubeFrom([[0, -0.15, 0.09], [0.06, -0.06, 0.09], [-0.06, 0.04, 0.09], [0.05, 0.14, 0.09]], 0.022, 16, 6), mCr));
        add(g);
      });
    });
    makeReg('lysosomes', [0.45, -0.65, 0.65], add => {
      const mL = pbr('#10B981', { roughness: 0.24, clearcoat: 0.55 });
      [[0.48, -0.68, 0.42], [-0.28, -0.82, 0.45], [0.85, 0.12, 0.52]].forEach(p => add(new THREE.SphereGeometry(0.11, 16, 14), mL, p));
    });
    makeReg('centrosome', [0.35, 0.45, 0.55], add => {
      const mC = pbr('#EC4899', { roughness: 0.30, clearcoat: 0.42 });
      add(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 9), mC, [0.32, 0.52, 0.52], [0.2, 0, 0.2]);
      add(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 9), mC, [0.44, 0.44, 0.52], [0.2, 0, Math.PI / 2 + 0.2]);
    });
    makeReg('cytoskeleton', [0, 0, 0], add => {
      const mT = pbr('#94A3B8', { roughness: 0.45 });
      [[[0.32, 0.52, 0.52], [1.18, 0.42, 0.32]], [[0.32, 0.52, 0.52], [-0.95, 0.85, 0.15]], [[0.32, 0.52, 0.52], [0.45, -1.12, 0.35]], [[0.32, 0.52, 0.52], [-1.05, -0.65, 0.22]]]
        .forEach(pair => add(tubeFrom(pair, 0.016, 10, 6), mT));
    });

    // Animated secretory vesicles budding from Golgi to Plasma Membrane!
    const vTrack = new THREE.CatmullRomCurve3([new THREE.Vector3(0.58, -0.22, 0.42), new THREE.Vector3(0.95, -0.35, 0.65), new THREE.Vector3(1.22, -0.42, 0.78)]);
    const buds = [];
    const mBud = pbr('#FBBF24', { roughness: 0.2, clearcoat: 0.65 });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mBud);
      stageRoot.add(b);
      buds.push({ mesh: b, u: i / 4 });
    }
    animTickers.push((_, dt) => {
      buds.forEach(b => { b.u = (((b.u + dt * 0.28) % 1) + 1) % 1; vTrack.getPointAt(b.u, b.mesh.position); });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     SPECIMEN 6: INTESTINAL VILLI & CENTRAL LACTEAL 3D
     ═══════════════════════════════════════════════════════════════════════ */
  function buildVilli() {
    const W = 2.8, D = 2.2;
    // 1. Finger-like Enterocyte Villi (front central villus cut open to reveal Lacteal & Capillaries!)
    makeReg('enterocyte_brush', [0, 0.65, 0], add => {
      const mEnt = pbr('#E29A7A', { roughness: 0.46, clearcoat: 0.22, bump: textures.cellular, bumpScale: 0.025 });
      // Cutaway central hero villus
      add(new THREE.CylinderGeometry(0.32, 0.38, 1.45, 24, 1, false, Math.PI * 0.35, Math.PI * 1.3), mEnt, [0, 0.35, 0.42]);
      add(new THREE.SphereGeometry(0.32, 22, 14, Math.PI * 0.35, Math.PI * 1.3, 0, Math.PI * 0.5), mEnt, [0, 1.07, 0.42]);
      // 6 surrounding intact villi fingers
      [[-0.86, 0.32, 0.35], [0.86, 0.30, 0.35], [-0.46, 0.40, -0.38], [0.46, 0.38, -0.38], [-1.05, 0.26, -0.52], [1.05, 0.28, -0.50]]
        .forEach(p => add(new THREE.CapsuleGeometry(0.27, 1.02, 12, 18), mEnt, p));
    });
    makeReg('goblet_cells', [0, 0.78, 0.35], add => {
      const mG = pbr('#FDE047', { roughness: 0.22, clearcoat: 0.60 });
      [[-0.78, 0.72, 0.58], [0.76, 0.55, 0.58], [-0.26, 0.82, 0.58], [0.28, 0.45, 0.62], [-0.46, 0.92, -0.15]].forEach(p => {
        add(new THREE.SphereGeometry(0.068, 12, 10), mG, p);
      });
    });
    const lacPts = [[0, 0.96, 0.42], [0, 0.22, 0.42], [0, -0.45, 0.42], [0.65, -0.95, 0.42], [1.32, -1.02, 0.42]];
    makeReg('central_lacteal', [0, 0.25, 0.65], add => {
      const mLac = pbr('#34D399', { roughness: 0.25, clearcoat: 0.50 });
      add(tubeFrom(lacPts, 0.068, 30, 12), mLac);
      add(new THREE.SphereGeometry(0.082, 14, 12), mLac, [0, 0.96, 0.42]);
    });
    makeReg('villus_capillaries', [0, 0.20, 0.75], add => {
      const mA = pbr('#DC2626', { roughness: 0.28, clearcoat: 0.40 });
      const mV = pbr('#2563EB', { roughness: 0.30, clearcoat: 0.36 });
      add(tubeFrom([[-1.30, -0.95, 0.52], [-0.22, -0.82, 0.52], [-0.18, 0.25, 0.52], [-0.14, 0.98, 0.48], [0, 1.05, 0.46]], 0.036, 28, 10), mA);
      add(tubeFrom([[0, 1.05, 0.46], [0.16, 0.96, 0.48], [0.20, 0.22, 0.52], [0.24, -0.82, 0.52], [-1.30, -1.05, 0.58]], 0.038, 28, 10), mV);
    });
    makeReg('crypt_lieberkuhn', [-0.45, -0.15, 0.35], add => {
      const mCr = pbr('#C87556', { roughness: 0.46 });
      [-0.45, 0.45].forEach(x => add(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 16), mCr, [x, -0.48, 0.42]));
    });
    makeReg('lamina_propria', [0, -0.25, -0.25], add => {
      add(wavySlab(W, D, -0.68, -0.32, 14, 14), pbr('#E8C3B0', { roughness: 0.50, transparent: true, opacity: 0.65, depthWrite: false }));
    });
    makeReg('muscularis_mucosae', [0, -0.58, 0], add => {
      add(wavySlab(W, D, -0.84, -0.68, 14, 14), pbr('#B8484A', { roughness: 0.46, bump: textures.collagen, bumpScale: 0.02 }));
    });
    makeReg('submucosa_plexus', [0, -0.92, 0], add => {
      add(wavySlab(W, D, -1.36, -0.84, 14, 14), pbr('#F2D7B4', { roughness: 0.48, bump: textures.collagen, bumpScale: 0.025 }));
    });

    // Animated golden lipid chylomicrons streaming down Central Lacteal!
    const lacCurve = new THREE.CatmullRomCurve3(lacPts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const chylos = [];
    const mChy = pbr('#FDE047', { roughness: 0.2, clearcoat: 0.7 });
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mChy);
      stageRoot.add(c);
      chylos.push({ mesh: c, u: i / 7 });
    }
    animTickers.push((_, dt) => {
      chylos.forEach(c => { c.u = (((c.u + dt * 0.26) % 1) + 1) % 1; lacCurve.getPointAt(c.u, c.mesh.position); });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     7. CAPILLARY BED & MICROCIRCULATION (10 clickable structures + Live RBCs!)
     Arteriole -> Precapillary Sphincters -> Red-to-Blue Capillary Bed -> Venule
     + Blind-ended Lymphatic Capillary + Tissue Cells + Live O2/CO2 Diffusion!
     ═══════════════════════════════════════════════════════════════════════ */
  function buildCapillaryBed() {
    const cArt = new THREE.Color('#FF2A4B');
    const cMid = new THREE.Color('#C048C8');
    const cVen = new THREE.Color('#2575FF');

    function gradientTube(pts, r, segs = 40, radSegs = 14) {
      const geom = tubeFrom(pts, r, segs, radSegs);
      const pos = geom.attributes.position;
      const uv = geom.attributes.uv;
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const u = uv ? uv.getX(i) : 0.5;
        if (u < 0.5) tmp.copy(cArt).lerp(cMid, u * 2);
        else tmp.copy(cMid).lerp(cVen, (u - 0.5) * 2);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geom;
    }

    // 5 authentic microcirculation flow paths (left Arteriole -> center Capillary Plexus -> right Venule)
    const flowPathsPts = [
      // 0: Central Thoroughfare / Metarteriole
      [[-2.25, 0.10, 0.0], [-1.35, 0.08, 0.02], [-0.55, 0.04, 0.04], [0.0, 0.02, 0.05], [0.55, 0.04, 0.04], [1.35, 0.08, 0.02], [2.25, 0.12, 0.0]],
      // 1: Upper Anterior True Capillary Loop
      [[-2.25, 0.10, 0.0], [-1.30, 0.14, 0.04], [-0.88, 0.62, 0.24], [-0.15, 0.94, 0.34], [0.58, 0.78, 0.22], [1.28, 0.22, 0.06], [2.25, 0.12, 0.0]],
      // 2: Upper Posterior True Capillary Loop
      [[-2.25, 0.10, 0.0], [-1.28, 0.16, -0.06], [-0.72, 0.72, -0.34], [0.05, 0.86, -0.44], [0.76, 0.64, -0.28], [1.30, 0.20, -0.06], [2.25, 0.12, 0.0]],
      // 3: Lower Anterior True Capillary Loop
      [[-2.25, 0.10, 0.0], [-1.30, 0.02, 0.06], [-0.82, -0.52, 0.32], [-0.08, -0.78, 0.40], [0.64, -0.58, 0.26], [1.30, -0.02, 0.05], [2.25, 0.12, 0.0]],
      // 4: Lower Posterior True Capillary Loop
      [[-2.25, 0.10, 0.0], [-1.28, -0.02, -0.05], [-0.68, -0.56, -0.32], [0.12, -0.72, -0.42], [0.80, -0.46, -0.26], [1.30, 0.0, -0.05], [2.25, 0.12, 0.0]]
    ];
    const flowCurves = flowPathsPts.map(pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))));

    // 1. Terminal Arteriole (Left Feed Vessel + Spiral Smooth Muscle Cuffs)
    makeReg('terminal_arteriole', [-0.65, 0, 0], add => {
      const mWall = pbr('#EF233C', { roughness: 0.26, clearcoat: 0.55, transparent: true, opacity: 0.56, depthWrite: false });
      const mCuff = pbr('#B91C1C', { roughness: 0.42, clearcoat: 0.30, bump: textures.collagen, bumpScale: 0.02 });
      add(tubeFrom([[-2.35, 0.12, 0], [-1.75, 0.10, 0.01], [-1.22, 0.09, 0.02]], 0.24, 24, 18), mWall);
      // Ribbed smooth muscle rings around arteriole
      for (let i = 0; i < 6; i++) {
        const x = -2.18 + i * 0.17;
        add(new THREE.TorusGeometry(0.255, 0.036, 10, 24), mCuff, [x, 0.105, 0.01], [0, Math.PI / 2, 0]);
      }
    }, [-1.85, 0.42, 0.18]);

    // 2. Central Metarteriole / Thoroughfare Channel
    makeReg('metarteriole', [0, 0.08, 0.35], add => {
      const mMet = pbr('#FFFFFF', { vertexColors: true, roughness: 0.22, clearcoat: 0.72, transparent: true, opacity: 0.46, depthWrite: false });
      add(gradientTube([[-1.24, 0.09, 0.02], [-0.55, 0.04, 0.04], [0.0, 0.02, 0.05], [0.55, 0.04, 0.04], [1.24, 0.09, 0.02]], 0.125, 36, 14), mMet);
    }, [0, 0.14, 0.22]);

    // 3. Golden Precapillary Sphincters (Animated Vasomotion Cuffs guarding true capillary entries!)
    const sphMeshes = [];
    makeReg('precapillary_sphincters', [-0.28, 0.32, 0.25], add => {
      const mSph = pbr('#F59E0B', { roughness: 0.32, clearcoat: 0.48, emissive: '#B45309', emissiveIntensity: 0.22 });
      const sphSpecs = [
        { p: [-1.06,  0.34,  0.14], r: [0.35,  0.55,  0.90] },
        { p: [-0.98,  0.40, -0.18], r: [-0.35, 0.48,  0.95] },
        { p: [-1.02, -0.24,  0.18], r: [-0.32, 0.52, -0.85] },
        { p: [-0.96, -0.28, -0.18], r: [0.32,  0.46, -0.88] },
        { p: [-0.46,  0.44,  0.22], r: [0.22,  0.30,  0.45] },
        { p: [-0.42, -0.36,  0.24], r: [-0.22, 0.28, -0.45] }
      ];
      sphSpecs.forEach(s => {
        const t = add(new THREE.TorusGeometry(0.118, 0.036, 10, 22), mSph, s.p, s.r);
        sphMeshes.push(t);
      });
    }, [-1.04, 0.56, 0.24]);

    // 4. True Capillary Plexus (Translucent Red -> Violet -> Blue Glass Endothelial Network + Cross-Anastomoses!)
    makeReg('true_capillaries', [0, 0.42, 0], add => {
      const mCap = pbr('#FFFFFF', { vertexColors: true, roughness: 0.18, clearcoat: 0.80, transparent: true, opacity: 0.42, depthWrite: false });
      for (let i = 1; i < flowPathsPts.length; i++) {
        add(gradientTube(flowPathsPts[i].slice(1, -1), 0.088, 42, 12), mCap);
      }
      // Cross-connecting anastomotic capillary bridges (true plexiform net!)
      const bridges = [
        [[-0.55, 0.04, 0.04], [-0.48, 0.48, 0.24], [-0.15, 0.94, 0.34]],
        [[-0.45, 0.04, 0.04], [-0.42, -0.42, 0.28], [-0.08, -0.78, 0.40]],
        [[ 0.10, 0.02, 0.05], [ 0.22, 0.52, -0.22], [ 0.05, 0.86, -0.44]],
        [[ 0.15, 0.02, 0.05], [ 0.34, -0.40, -0.22], [ 0.12, -0.72, -0.42]],
        [[-0.15, 0.94, 0.34], [ 0.00, 0.98, -0.05], [ 0.05, 0.86, -0.44]],
        [[-0.08, -0.78, 0.40], [ 0.04, -0.82, 0.00], [ 0.12, -0.72, -0.42]]
      ];
      bridges.forEach(b => add(gradientTube(b, 0.068, 22, 10), mCap));
    }, [0.05, 1.05, 0.28]);

    // 5. Endothelial Lining + Wrapping Stellate Pericyte Cell
    makeReg('endothelial_pericyte', [0, 0.55, 0.42], add => {
      const mPeri = pbr('#FB7185', { roughness: 0.36, clearcoat: 0.42, bump: textures.cellular, bumpScale: 0.02 });
      const mNuc = pbr('#9F1239', { roughness: 0.34 });
      // Pericyte soma hugging the top anterior capillary
      add(new THREE.SphereGeometry(0.14, 18, 14), mPeri, [-0.14, 1.06, 0.36], null, [1.35, 0.72, 0.95]);
      add(new THREE.SphereGeometry(0.065, 12, 10), mNuc, [-0.14, 1.09, 0.38], null, [1.2, 0.75, 0.9]);
      // Finger-like contractile processes wrapping around the capillary tube!
      for (let i = -2; i <= 2; i++) {
        const dx = i * 0.11;
        add(new THREE.TorusGeometry(0.098, 0.017, 8, 18, Math.PI * 1.35), mPeri, [-0.14 + dx, 0.93 - Math.abs(i) * 0.02, 0.34], [0, Math.PI / 2, -0.5]);
      }
    }, [-0.14, 1.24, 0.42]);

    // 6. Postcapillary Venule (Right Collecting Vessel — rich cobalt blue!)
    makeReg('postcapillary_venule', [0.65, 0, 0], add => {
      const mVen = pbr('#2563EB', { roughness: 0.24, clearcoat: 0.58, transparent: true, opacity: 0.58, depthWrite: false });
      const mRim = pbr('#1D4ED8', { roughness: 0.40, clearcoat: 0.32 });
      add(tubeFrom([[1.22, 0.09, 0.02], [1.75, 0.11, 0.01], [2.38, 0.14, 0]], 0.29, 24, 18), mVen);
      add(new THREE.TorusGeometry(0.295, 0.028, 10, 24), mRim, [2.36, 0.14, 0], [0, Math.PI / 2, 0]);
    }, [1.85, 0.46, 0.18]);

    // 7. Blind-Ended Emerald Lymphatic Capillary with Overlapping Flap Mini-Valves
    const lymPts = [[-0.55, -1.08, 0.48], [0.15, -1.16, 0.36], [0.95, -1.12, 0.24], [1.85, -0.96, 0.16], [2.38, -0.84, 0.10]];
    const lymCurve = new THREE.CatmullRomCurve3(lymPts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    makeReg('lymphatic_capillary', [0.22, -0.58, 0.38], add => {
      const mLym = pbr('#10B981', { roughness: 0.22, clearcoat: 0.65, transparent: true, opacity: 0.62, depthWrite: false });
      const mFlap = pbr('#34D399', { roughness: 0.28, clearcoat: 0.50 });
      add(tubeFrom(lymPts, 0.115, 32, 14), mLym);
      add(new THREE.SphereGeometry(0.125, 16, 12), mLym, lymPts[0]);
      // Overlapping endothelial mini-valve rings
      [0.18, 0.40, 0.64, 0.84].forEach(u => {
        const pt = lymCurve.getPointAt(u);
        add(new THREE.TorusGeometry(0.122, 0.016, 8, 18, Math.PI * 1.4), mFlap, [pt.x, pt.y, pt.z], [0.2, Math.PI / 2, 0.4]);
      });
    }, [0.75, -1.26, 0.46]);

    // 8. Surrounding Parenchymal Tissue Cells (with glowing nuclei & mitochondria receiving O2!)
    makeReg('parenchymal_tissue_cells', [0, -0.32, -0.45], add => {
      const mCell = pbr('#7C3AED', { roughness: 0.32, clearcoat: 0.45, transparent: true, opacity: 0.34, depthWrite: false });
      const mNuc = pbr('#A78BFA', { roughness: 0.36, clearcoat: 0.40 });
      const mMito = pbr('#F97316', { roughness: 0.28, clearcoat: 0.55 });
      const cells = [
        { p: [-0.10,  0.46,  0.02], s: [0.34, 0.24, 0.26] },
        { p: [ 0.52,  0.40, -0.02], s: [0.30, 0.22, 0.24] },
        { p: [-0.28, -0.40,  0.02], s: [0.34, 0.24, 0.26] },
        { p: [ 0.46, -0.36,  0.00], s: [0.32, 0.22, 0.24] }
      ];
      cells.forEach(c => {
        add(new THREE.SphereGeometry(1, 20, 16), mCell, c.p, null, c.s);
        add(new THREE.SphereGeometry(0.11, 14, 12), mNuc, [c.p[0], c.p[1], c.p[2]], null, [1.15, 0.85, 0.9]);
        add(new THREE.CapsuleGeometry(0.028, 0.055, 6, 8), mMito, [c.p[0] + 0.14, c.p[1] + 0.06, c.p[2] + 0.08], [0.4, 0.5, 1.1]);
        add(new THREE.CapsuleGeometry(0.025, 0.050, 6, 8), mMito, [c.p[0] - 0.13, c.p[1] - 0.05, c.p[2] - 0.06], [-0.3, 0.2, 0.7]);
      });
    }, [0.54, 0.54, 0.22]);

    // 9. 22 Authentic Biconcave Red Blood Cells (Erythrocytes) gliding single-file & shifting Scarlet -> Burgundy!
    const rbcGeom = (() => {
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI;
        const r = Math.sin(a) * 0.072;
        const y = Math.cos(a) * (0.016 + 0.022 * Math.pow(Math.sin(a), 2.2));
        pts.push(new THREE.Vector2(Math.max(0.001, r), y));
      }
      return new THREE.LatheGeometry(pts, 16);
    })();
    const rbcs = [];
    makeReg('rbc_single_file', [0, 0.16, 0.50], add => {
      const counts = [6, 4, 4, 4, 4]; // 22 RBCs across all 5 capillary channels!
      counts.forEach((cnt, pathIdx) => {
        for (let k = 0; k < cnt; k++) {
          const mat = pbr('#FF1E3C', { roughness: 0.24, clearcoat: 0.65 });
          const mesh = add(rbcGeom, mat);
          rbcs.push({ mesh, mat, pathIdx, u: (k / cnt + pathIdx * 0.17) % 1, speed: pathIdx === 0 ? 0.18 : 0.125 + (pathIdx % 2) * 0.015 });
        }
      });
    }, [-0.62, 0.80, 0.34]);

    // 10. Live O2 (Cyan-Mint) & CO2 (Amber-Violet) Gas Exchange + Lymphatic Fluid Droplets!
    const gasItems = [];
    makeReg('gas_exchange_o2_co2', [0, -0.18, 0.55], add => {
      const mO2  = pbr('#38F2C8', { roughness: 0.15, clearcoat: 0.85, emissive: '#00D4FF', emissiveIntensity: 0.55 });
      const mCO2 = pbr('#FFB454', { roughness: 0.22, clearcoat: 0.60, emissive: '#EA580C', emissiveIntensity: 0.40 });
      const mFld = pbr('#34D399', { roughness: 0.18, clearcoat: 0.80, emissive: '#10B981', emissiveIntensity: 0.35 });

      // 18 O2 orbs diffusing outward from arterial capillaries -> tissue cells
      for (let i = 0; i < 18; i++) {
        const m = add(new THREE.SphereGeometry(0.028, 10, 8), mO2);
        const pathIdx = 1 + (i % 4);
        const uBase = 0.16 + ((i * 0.07) % 0.34); // arterial half
        const src = flowCurves[pathIdx].getPointAt(uBase);
        const dst = new THREE.Vector3(src.x * 0.65, src.y * 0.45, src.z * 0.45);
        gasItems.push({ mesh: m, src, dst, phase: i / 18, speed: 0.42 });
      }
      // 14 CO2 orbs diffusing inward from tissue cells -> venous capillaries
      for (let i = 0; i < 14; i++) {
        const m = add(new THREE.SphereGeometry(0.026, 10, 8), mCO2);
        const pathIdx = 1 + (i % 4);
        const uBase = 0.54 + ((i * 0.09) % 0.32); // venous half
        const dst = flowCurves[pathIdx].getPointAt(uBase);
        const src = new THREE.Vector3(dst.x * 0.55, dst.y * 0.42, dst.z * 0.40);
        gasItems.push({ mesh: m, src, dst, phase: i / 14, speed: 0.36 });
      }
      // 6 Interstitial fluid droplets entering Blind-Ended Lymphatic Capillary
      for (let i = 0; i < 6; i++) {
        const m = add(new THREE.SphereGeometry(0.032, 10, 8), mFld);
        gasItems.push({ mesh: m, lymU: i / 6, isLymph: true });
      }
    }, [0.10, -0.58, 0.52]);

    // Live Physiological Microcirculation Animation Loop!
    const tmpPos = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    const cOxy = new THREE.Color('#FF1E3C');
    const cDeoxy = new THREE.Color('#7C1D56');
    const upVec = new THREE.Vector3(0, 1, 0);

    animTickers.push((t, dt) => {
      // 1. Single-file Red Blood Cells gliding & dynamically shifting scarlet -> dark burgundy as O2 unloads!
      for (let i = 0; i < rbcs.length; i++) {
        const r = rbcs[i];
        r.u = (r.u + dt * r.speed) % 1;
        const curve = flowCurves[r.pathIdx];
        curve.getPointAt(r.u, tmpPos);
        curve.getTangentAt(r.u, tmpTan);
        r.mesh.position.copy(tmpPos);
        r.mesh.quaternion.setFromUnitVectors(upVec, tmpTan);
        r.mesh.rotateX(Math.sin(t * 2.4 + i) * 0.35);
        // Smooth hemoglobin desaturation color shift across x = -1.1 -> +1.1
        const sat = Math.max(0, Math.min(1, (r.u - 0.22) / 0.56));
        r.mat.color.copy(cOxy).lerp(cDeoxy, sat);
      }

      // 2. O2 / CO2 Diffusion & Lymphatic Drainage
      for (let i = 0; i < gasItems.length; i++) {
        const g = gasItems[i];
        if (g.isLymph) {
          g.lymU = (g.lymU + dt * 0.20) % 1;
          lymCurve.getPointAt(g.lymU, g.mesh.position);
        } else {
          g.phase = (g.phase + dt * g.speed) % 1;
          g.mesh.position.lerpVectors(g.src, g.dst, g.phase);
          const sc = Math.sin(g.phase * Math.PI);
          g.mesh.scale.setScalar(0.35 + sc * 0.85);
        }
      }

      // 3. Gentle physiological Vasomotion of golden Precapillary Sphincters
      for (let i = 0; i < sphMeshes.length; i++) {
        const pulse = 1.0 + Math.sin(t * 1.8 + i * 1.1) * 0.08;
        sphMeshes[i].scale.set(pulse, pulse, 1);
      }
    });
  }

  function loadSpecimen(id) {
    clearSpecimen();
    if (id === 'skin') buildSkin();
    else if (id === 'nephron') buildNephron();
    else if (id === 'alveolus') buildAlveolus();
    else if (id === 'synapse') buildSynapse();
    else if (id === 'cell') buildCell();
    else if (id === 'villi') buildVilli();
    else if (id === 'capillary_bed') buildCapillaryBed();
    return currentParts;
  }

  let explodeVal = 0;
  function setExplode(t) {
    explodeVal = Math.max(0, Math.min(1, t));
    Object.values(currentParts).forEach(p => {
      p.group.position.copy(p.explodeVec).multiplyScalar(explodeVal);
    });
  }

  function applyVisuals(selectedId, hoveredId, dimOthers, isolateId, wireframe) {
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
        if (isSel) { bm.emissive.set('#0F766E'); bm.emissiveIntensity = 0.52; }
        else if (isHov) { bm.emissive.set('#14B8A6'); bm.emissiveIntensity = 0.28; }
        else { bm.emissive.set('#000000'); bm.emissiveIntensity = 0; }
      });
    });
  }

  function setThemeLights(theme) {
    const d = theme === 'cyber' || theme === 'obsidian';
    scene.environmentIntensity = d ? 0.52 : 0.68;
    hemi.intensity = d ? 0.55 : 0.75;
    key.intensity = d ? 1.35 : 1.25;
    grid.material.opacity = d ? 0.18 : 0.24;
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
