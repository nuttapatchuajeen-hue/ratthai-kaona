/* ============================================================================
   HUMAN ATLAS 3D — Procedural Three.js 3D Human Anatomy Engine
   สร้างโมเดลกายวิภาคศาสตร์ 12 ระบบ 53 โครงสร้างแบบ Procedural WebGL (Three.js 0.170)
   รองรับ: หมุน/ซูม/แพน, แยกชิ้น Explode, ผ่าตัดขวาง Real Clipping Plane,
          หัวใจเต้น-ปอดหายใจสดตามค่าสรีรวิทยา, สลับสัดส่วน ชาย/หญิง, ซ่อน/จาง/แยกดู
   ============================================================================ */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/* ---------- Procedural Surface Textures ---------- */
function makeNoiseTexture(type) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const ctx = c.getContext("2d");

  if (type === "brain") {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    // Gyri / sulci meandering folds
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      let x = (i * 47) % size;
      let y = (i * 83) % size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        const ang = Math.sin(i * 1.7 + s * 1.1) * Math.PI * 1.5;
        x += Math.cos(ang) * 18;
        y += Math.sin(ang) * 18;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.42)";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.strokeStyle = "rgba(35,35,35,0.55)";
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
  } else if (type === "muscle") {
    ctx.fillStyle = "#888";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 3) {
      const v = 110 + Math.sin(y * 0.45) * 35 + ((y * 37) % 25);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 2);
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(0, (i * 19) % size, size, 1);
    }
  } else {
    // Organic / bone micro-grain
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      const r = 2 + (i % 6);
      const v = 100 + ((i * 29) % 70);
      ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/* ---------- Geometry Helpers ---------- */
function tube(points, radius, tubularSegments = 28, radialSegments = 10, closed = false) {
  const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vecs, closed);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed);
}

function taperedTube(points, rStart, rEnd, tubularSegments = 24, radialSegments = 10) {
  const geo = tube(points, 1, tubularSegments, radialSegments, false);
  const pos = geo.attributes.position;
  const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const ringVerts = radialSegments + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    const r = rStart + (rEnd - rStart) * t;
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function ellipsoid(rx, ry, rz, seg = 22) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(12, Math.floor(seg * 0.75)));
  g.scale(rx, ry, rz);
  return g;
}

function limbSegment(p1, p2, rTop, rBot, seg = 14) {
  const a = new THREE.Vector3(...p1);
  const b = new THREE.Vector3(...p2);
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(rTop, rBot, len, seg);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  g.applyMatrix4(m);
  return g;
}

/* ---------- Main Scene Controller ---------- */
export class HumanAtlasScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.structures = new Map(); // id -> { group, system, meshes, basePos, explodeDir, mats }
    this.systemState = new Map();
    this.hiddenIds = new Set();
    this.fadedIds = new Set();
    this.pinnedIds = new Set();
    this.selectedId = null;
    this.hoveredId = null;
    this.dimOthers = false;
    this.quizTargetId = null;
    this.sex = "male";
    this.explodeAmount = 0;
    this.autoRotate = false;
    this._pivotScales = new Map(); // id -> { pivot:[x,y,z], s:[sx,sy,sz] }

    // Live physiological params
    this.heartRate = 72;      // bpm
    this.respRate = 14;       // breaths/min
    this.tidalVolume = 500;   // mL

    // Cross-section clipping
    this.clipMode = "off";    // 'off' | 'axial' | 'coronal' | 'sagittal'
    this.clipLevel = 0.68;    // 0..1
    this.clipFlip = false;
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.8);

    // Camera transition state
    this.camAnim = null;

    this._initRenderer();
    this._initLightingAndPedestal();
    this._initTexturesAndMaterials();
    this._buildAllAnatomy();
    this._initClipAndSyncPlanes();
    this._initEvents();

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._raf = null;
    this.start();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.localClippingEnabled = true;

    this.scene = new THREE.Scene();

    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.05, 30);
    this.camera.position.set(0.32, 1.02, 3.28);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0, 0.88, 0);
    this.controls.minDistance = 0.28;
    this.controls.maxDistance = 5.2;
    this.controls.maxPolarAngle = Math.PI * 0.92;
    this.controls.update();

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-9, -9);
    this.resize();
  }

  _initLightingAndPedestal() {
    // Medical-studio 3-point + hemisphere illumination
    const hemi = new THREE.HemisphereLight(0xdceeff, 0x1a2640, 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff8f0, 1.55);
    key.position.set(2.4, 3.2, 2.8);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x7cc4ff, 0.65);
    fill.position.set(-2.6, 1.4, 1.6);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rim.position.set(0.2, 1.8, -2.8);
    this.scene.add(rim);

    // Glowing medical circular pedestal beneath feet (y = 0)
    const pedGroup = new THREE.Group();
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.50, 0.022, 64),
      new THREE.MeshStandardMaterial({
        color: 0x0b1f3b, metalness: 0.55, roughness: 0.35
      })
    );
    baseDisc.position.y = -0.012;
    pedGroup.add(baseDisc);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.455, 72),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.001;
    pedGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.252, 64),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.0015;
    pedGroup.add(innerRing);

    // Soft radial floor halo
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = 256; haloCanvas.height = 256;
    const hctx = haloCanvas.getContext("2d");
    const grad = hctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    grad.addColorStop(0, "rgba(59,130,246,0.42)");
    grad.addColorStop(0.55, "rgba(37,99,235,0.16)");
    grad.addColorStop(1, "rgba(6,19,38,0)");
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, 256, 256);
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(haloCanvas),
        transparent: true, depthWrite: false
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.002;
    pedGroup.add(halo);

    this.pedestal = pedGroup;
    this.scene.add(pedGroup);
  }

  _initTexturesAndMaterials() {
    this.texBrain = makeNoiseTexture("brain");
    this.texMuscle = makeNoiseTexture("muscle");
    this.texOrgan = makeNoiseTexture("organ");
  }

  _makeMat(color, opts = {}) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: opts.roughness ?? 0.42,
      metalness: opts.metalness ?? 0.04,
      clearcoat: opts.clearcoat ?? 0.25,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.35,
      bumpMap: opts.bumpMap || null,
      bumpScale: opts.bumpScale ?? 0.004,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1.0,
      depthWrite: opts.depthWrite ?? !(opts.transparent && (opts.opacity ?? 1) < 0.5),
      side: opts.side ?? THREE.DoubleSide,
      clippingPlanes: [],
      clipShadows: true
    });
  }

  _register(id, system, explodeDir, buildFn) {
    const group = new THREE.Group();
    group.name = id;
    const meshes = [];
    const mats = [];

    const addMesh = (geo, mat, pos = null, rot = null) => {
      const m = new THREE.Mesh(geo, mat);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.userData.structureId = id;
      m.userData.systemId = system;
      group.add(m);
      meshes.push(m);
      if (!mats.includes(mat)) {
        mat.userData.baseColor = mat.color.clone();
        mat.userData.baseOpacity = mat.opacity;
        mat.userData.baseTransparent = mat.transparent;
        mat.userData.baseDepthWrite = mat.depthWrite;
        mats.push(mat);
      }
      return m;
    };

    buildFn(group, addMesh);
    this.root.add(group);
    this.structures.set(id, {
      id, system, group, meshes, mats,
      explodeDir: new THREE.Vector3(...explodeDir)
    });
    return group;
  }

  _buildAllAnatomy() {
    /* ================= 1. SKELETAL SYSTEM ================= */
    const boneMat = () => this._makeMat(0xe8dec9, { roughness: 0.48, clearcoat: 0.12, bumpMap: this.texOrgan, bumpScale: 0.0025 });
    const cartMat = () => this._makeMat(0xb8cbd9, { roughness: 0.38, clearcoat: 0.25 });

    // Skull
    this._register("skull", "skeletal", [0, 0.26, 0.04], (g, add) => {
      const m = boneMat();
      add(ellipsoid(0.076, 0.092, 0.092, 24), m, [0, 1.622, -0.004]); // cranium
      add(ellipsoid(0.056, 0.052, 0.054, 18), m, [0, 1.545, 0.036]);  // maxilla/face
      // Jaw / mandible
      add(tube([[-0.048, 1.555, 0.015], [-0.042, 1.505, 0.038], [0, 1.495, 0.068], [0.042, 1.505, 0.038], [0.048, 1.555, 0.015]], 0.012, 22, 8), m);
      // Darkened eye orbits & nasal cavity accents
      const dark = this._makeMat(0x283244, { roughness: 0.85, clearcoat: 0 });
      add(ellipsoid(0.018, 0.015, 0.014, 12), dark, [-0.028, 1.585, 0.078]);
      add(ellipsoid(0.018, 0.015, 0.014, 12), dark, [0.028, 1.585, 0.078]);
      add(ellipsoid(0.009, 0.015, 0.010, 10), dark, [0, 1.558, 0.088]);
    });

    // Vertebral Column (24 articulated vertebrae + discs + sacrum)
    this._register("spine", "skeletal", [0, 0.02, -0.22], (g, add) => {
      const m = boneMat();
      const discM = cartMat();
      const count = 24;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1); // 0 = C1 (1.50), 1 = L5 (0.95)
        const y = 1.495 - t * 0.545;
        // S-curve: cervical lordosis, thoracic kyphosis, lumbar lordosis
        const z = -0.055 - Math.sin(t * Math.PI * 2.15) * 0.022 + (t > 0.65 ? (t - 0.65) * 0.04 : 0);
        const r = 0.016 + t * 0.013;
        add(new THREE.CylinderGeometry(r, r * 1.04, 0.016, 12), m, [0, y, z]);
        // Spinous process protruding posteriorly
        add(ellipsoid(0.0055, 0.007, 0.018, 8), m, [0, y - 0.003, z - r - 0.009]);
        // Transverse processes
        add(ellipsoid(r * 1.65, 0.005, 0.006, 8), m, [0, y, z - 0.006]);
        if (i < count - 1) {
          add(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.0055, 10), discM, [0, y - 0.011, z]);
        }
      }
      // Sacrum & coccyx
      add(new THREE.ConeGeometry(0.044, 0.11, 6), m, [0, 0.88, -0.062], [Math.PI, 0, 0]);
    });

    // Rib Cage & Sternum (12 pairs of curved ribs + sternum)
    this._register("ribcage", "skeletal", [0, 0.04, 0.18], (g, add) => {
      const m = boneMat();
      const cm = cartMat();
      // Sternum (manubrium + body + xiphoid)
      add(ellipsoid(0.026, 0.024, 0.009, 12), m, [0, 1.365, 0.095]);
      add(ellipsoid(0.018, 0.068, 0.008, 12), m, [0, 1.275, 0.104]);
      add(new THREE.ConeGeometry(0.009, 0.025, 8), cm, [0, 1.198, 0.102], [Math.PI, 0, 0]);

      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const yBack = 1.40 - i * 0.024;
        const yFront = yBack - 0.034 - t * 0.018;
        const w = 0.092 + Math.sin(t * Math.PI * 0.85) * 0.062;
        const depthF = 0.088 + Math.sin(t * Math.PI * 0.8) * 0.024;
        const isFloating = i >= 10;
        const isFalse = i >= 7 && i < 10;

        for (const s of [-1, 1]) {
          const pts = isFloating
            ? [
                [s * 0.018, yBack, -0.068],
                [s * w * 0.72, yBack - 0.012, -0.045],
                [s * w * 0.85, yFront + 0.01, 0.015]
              ]
            : [
                [s * 0.018, yBack, -0.068],
                [s * w * 0.78, yBack - 0.008, -0.055],
                [s * w, (yBack + yFront) * 0.5, 0.012],
                [s * (isFalse ? w * 0.56 : 0.052), yFront + 0.006, depthF * 0.86],
                [s * (isFalse ? 0.036 + (i - 7) * 0.022 : 0.018), isFalse ? 1.20 - (i - 7) * 0.014 : yFront, depthF]
              ];
          add(tube(pts, 0.0062, 22, 7), m);
        }
      }
    });

    // Clavicles & Scapulae
    this._register("clavicle_scapula", "skeletal", [0, 0.14, 0.05], (g, add) => {
      const m = boneMat();
      for (const s of [-1, 1]) {
        // S-shaped clavicle
        add(tube([
          [s * 0.022, 1.385, 0.092],
          [s * 0.085, 1.398, 0.086],
          [s * 0.145, 1.392, 0.048],
          [s * 0.195, 1.395, 0.015]
        ], 0.0085, 18, 8), m);
        // Scapula blade + spine
        add(ellipsoid(0.052, 0.072, 0.010, 12), m, [s * 0.118, 1.315, -0.092], [0.1, s * -0.25, s * 0.18]);
        add(tube([[s * 0.075, 1.345, -0.096], [s * 0.195, 1.385, -0.015]], 0.009, 12, 7), m);
      }
    });

    // Pelvis (stored for male/female morph scaling)
    this.pelvisGroup = this._register("pelvis", "skeletal", [0, -0.08, 0.08], (g, add) => {
      const m = boneMat();
      for (const s of [-1, 1]) {
        // Iliac wing
        add(ellipsoid(0.064, 0.078, 0.042, 16), m, [s * 0.092, 0.925, -0.008], [0.15, s * -0.35, s * -0.26]);
        // Pubic & ischial arch
        add(tube([
          [s * 0.105, 0.875, -0.01],
          [s * 0.068, 0.845, 0.055],
          [s * 0.012, 0.842, 0.072],
          [s * 0.058, 0.815, 0.015],
          [s * 0.098, 0.855, -0.022]
        ], 0.013, 22, 8), m);
      }
      // Pubic symphysis cartilage
      add(ellipsoid(0.015, 0.018, 0.012, 10), cartMat(), [0, 0.842, 0.072]);
    });

    // Humerus (L & R)
    this._register("humerus", "skeletal", [0.22, 0.04, 0], (g, add) => {
      const m = boneMat();
      for (const s of [-1, 1]) {
        add(ellipsoid(0.024, 0.024, 0.024, 14), m, [s * 0.205, 1.365, -0.004]); // head
        add(limbSegment([s * 0.208, 1.355, -0.004], [s * 0.238, 1.085, -0.008], 0.015, 0.013), m);
        add(ellipsoid(0.024, 0.015, 0.016, 12), m, [s * 0.238, 1.082, -0.008]); // condyles
      }
    });

    // Radius, Ulna & Hand (L & R)
    this._register("forearm_bones", "skeletal", [0.28, -0.04, 0.04], (g, add) => {
      const m = boneMat();
      for (const s of [-1, 1]) {
        // Radius (lateral) & Ulna (medial)
        add(limbSegment([s * 0.248, 1.078, -0.002], [s * 0.282, 0.845, 0.022], 0.009, 0.011), m);
        add(limbSegment([s * 0.228, 1.084, -0.014], [s * 0.262, 0.845, 0.012], 0.011, 0.008), m);
        // Hand palm + 5 metacarpal/phalanx rays
        add(ellipsoid(0.026, 0.032, 0.011, 12), m, [s * 0.278, 0.805, 0.025], [0, s * 0.25, s * 0.08]);
        for (let f = -2; f <= 2; f++) {
          const len = f === 0 ? 0.072 : (Math.abs(f) === 1 ? 0.064 : 0.050);
          add(limbSegment(
            [s * (0.278 + f * 0.009), 0.785, 0.025 + (f === -2 ? 0.012 : 0)],
            [s * (0.286 + f * 0.011), 0.785 - len, 0.030],
            0.0045, 0.0032, 8
          ), m);
        }
      }
    });

    // Femur (L & R)
    this._register("femur", "skeletal", [0.14, -0.14, 0.04], (g, add) => {
      const m = boneMat();
      for (const s of [-1, 1]) {
        // Femoral head + neck
        add(ellipsoid(0.024, 0.024, 0.024, 14), m, [s * 0.095, 0.865, 0.002]);
        add(limbSegment([s * 0.095, 0.865, 0.002], [s * 0.132, 0.835, -0.002], 0.014, 0.018), m);
        // Shaft angling medially to knee
        add(limbSegment([s * 0.132, 0.835, -0.002], [s * 0.095, 0.468, 0.005], 0.019, 0.017), m);
        // Condyles + patella
        add(ellipsoid(0.032, 0.022, 0.026, 14), m, [s * 0.095, 0.462, 0.005]);
        add(ellipsoid(0.018, 0.021, 0.009, 12), m, [s * 0.095, 0.468, 0.036]);
      }
    });

    // Tibia, Fibula & Foot (L & R)
    this._register("tibia_fibula", "skeletal", [0.14, -0.24, 0.04], (g, add) => {
      const m = boneMat();
      for (const s of [-1, 1]) {
        add(limbSegment([s * 0.092, 0.448, 0.004], [s * 0.090, 0.068, 0.002], 0.020, 0.015), m); // tibia
        add(limbSegment([s * 0.114, 0.432, -0.012], [s * 0.108, 0.062, -0.008], 0.008, 0.007), m); // fibula
        // Tarsals + foot arch + toes
        add(ellipsoid(0.030, 0.022, 0.062, 14), m, [s * 0.094, 0.032, 0.034]);
        add(ellipsoid(0.028, 0.014, 0.035, 12), m, [s * 0.096, 0.018, 0.095]);
      }
    });

    /* ================= 2. MUSCULAR SYSTEM ================= */
    const muscMat = (col = 0xc24c42) => this._makeMat(col, { roughness: 0.56, clearcoat: 0.16, bumpMap: this.texMuscle, bumpScale: 0.005 });

    this._register("pectoralis", "muscular", [0, 0.06, 0.28], (g, add) => {
      const m = muscMat(0xc85247);
      for (const s of [-1, 1]) {
        add(ellipsoid(0.088, 0.068, 0.034, 18), m, [s * 0.085, 1.298, 0.102], [0.1, s * -0.22, s * -0.14]);
      }
    });

    this._register("deltoid", "muscular", [0.28, 0.10, 0.04], (g, add) => {
      const m = muscMat(0xbf4b41);
      for (const s of [-1, 1]) {
        add(ellipsoid(0.048, 0.072, 0.052, 16), m, [s * 0.205, 1.345, 0.005], [0, 0, s * -0.18]);
      }
    });

    this._register("biceps", "muscular", [0.30, 0.02, 0.06], (g, add) => {
      const m = muscMat(0xc55248);
      for (const s of [-1, 1]) {
        add(ellipsoid(0.031, 0.098, 0.032, 16), m, [s * 0.224, 1.215, 0.014], [0, 0, s * -0.09]); // biceps
        add(ellipsoid(0.032, 0.105, 0.030, 16), m, [s * 0.226, 1.225, -0.026], [0, 0, s * -0.09]); // triceps
        add(ellipsoid(0.026, 0.085, 0.026, 14), m, [s * 0.256, 0.995, 0.012], [0, 0, s * -0.10]); // forearm flexors
      }
    });

    this._register("rectus_abdominis", "muscular", [0, -0.02, 0.30], (g, add) => {
      const m = muscMat(0xba4940);
      // 6-pack sculpted bellies + external obliques
      for (let row = 0; row < 4; row++) {
        const y = 1.15 - row * 0.068;
        const h = row === 3 ? 0.044 : 0.028;
        for (const s of [-1, 1]) {
          add(ellipsoid(0.034, h, 0.020, 12), m, [s * 0.036, y, 0.108 - row * 0.003]);
        }
      }
      for (const s of [-1, 1]) {
        add(ellipsoid(0.038, 0.125, 0.065, 16), m, [s * 0.118, 1.055, 0.032], [0, s * 0.2, s * 0.06]);
      }
    });

    // Diaphragm (animated live with breathing!)
    this.diaphragmGroup = this._register("diaphragm", "muscular", [0, -0.04, 0.12], (g, add) => {
      const m = muscMat(0xd16158);
      // Dome-shaped sheet separating thorax and abdomen
      const dome = new THREE.SphereGeometry(0.132, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.46);
      dome.scale(1.02, 0.42, 0.72);
      add(dome, m, [0, 1.115, 0.01]);
    });

    this._register("back_muscles", "muscular", [0, 0.05, -0.30], (g, add) => {
      const m = muscMat(0xb6443b);
      for (const s of [-1, 1]) {
        // Trapezius upper/mid
        add(ellipsoid(0.088, 0.085, 0.034, 16), m, [s * 0.072, 1.365, -0.088], [-0.15, s * 0.25, s * 0.35]);
        // Latissimus dorsi
        add(ellipsoid(0.082, 0.135, 0.032, 16), m, [s * 0.095, 1.195, -0.086], [0.06, s * 0.35, s * -0.14]);
      }
    });

    this._register("gluteus", "muscular", [0, -0.08, -0.28], (g, add) => {
      const m = muscMat(0xb9473e);
      for (const s of [-1, 1]) {
        add(ellipsoid(0.074, 0.088, 0.064, 18), m, [s * 0.078, 0.855, -0.078]);
      }
    });

    this._register("quadriceps", "muscular", [0.22, -0.14, 0.14], (g, add) => {
      const m = muscMat(0xc34f45);
      for (const s of [-1, 1]) {
        add(ellipsoid(0.058, 0.175, 0.056, 18), m, [s * 0.105, 0.665, 0.025], [0, 0, s * 0.06]); // quads
        add(ellipsoid(0.052, 0.172, 0.050, 16), m, [s * 0.102, 0.660, -0.035], [0, 0, s * 0.05]); // hamstrings
      }
    });

    this._register("calves", "muscular", [0.22, -0.22, -0.14], (g, add) => {
      const m = muscMat(0xb94940);
      for (const s of [-1, 1]) {
        add(ellipsoid(0.042, 0.115, 0.044, 16), m, [s * 0.098, 0.315, -0.032]);
        add(limbSegment([s * 0.096, 0.225, -0.036], [s * 0.094, 0.048, -0.024], 0.012, 0.008), cartMat()); // Achilles
      }
    });

    /* ================= 3. HEART ================= */
    this.heartGroup = this._register("heart", "heart", [0.06, 0.02, 0.24], (g, add) => {
      const hm = this._makeMat(0xc82333, { roughness: 0.34, clearcoat: 0.45, bumpMap: this.texOrgan, bumpScale: 0.003 });
      const am = this._makeMat(0xa51d2d, { roughness: 0.38, clearcoat: 0.35 });
      const corM = this._makeMat(0xff4d5a, { roughness: 0.3, clearcoat: 0.5 });
      // Ventricular cone tilted left-anterior
      const vent = ellipsoid(0.044, 0.058, 0.042, 22);
      add(vent, hm, [0.022, 1.215, 0.045], [0.18, 0.2, 0.44]);
      // Left & Right Atria
      add(ellipsoid(0.026, 0.024, 0.024, 16), am, [-0.012, 1.258, 0.038]); // Right atrium
      add(ellipsoid(0.024, 0.022, 0.024, 16), am, [0.036, 1.262, 0.022]);  // Left atrium
      // Surface coronary vessels
      add(tube([[0.010, 1.262, 0.072], [0.026, 1.225, 0.086], [0.046, 1.178, 0.075]], 0.0032, 14, 6), corM);
      add(tube([[0.010, 1.258, 0.070], [-0.018, 1.225, 0.072], [0.005, 1.182, 0.062]], 0.0028, 14, 6), corM);
    });
    this.heartPivot = new THREE.Vector3(0.02, 1.22, 0.045);

    /* ================= 4. ARTERIES ================= */
    const artMat = () => this._makeMat(0xe52b3b, { roughness: 0.32, clearcoat: 0.42 });
    this.arteryMats = [];

    this._register("aorta", "arteries", [0.04, 0.02, 0.14], (g, add) => {
      const m = artMat(); this.arteryMats.push(m);
      // Ascending -> Aortic Arch -> Thoracic -> Abdominal Aorta
      add(taperedTube([
        [0.012, 1.255, 0.042],
        [0.002, 1.318, 0.044],
        [0.022, 1.344, 0.018],
        [0.026, 1.305, -0.026],
        [0.016, 1.160, -0.028],
        [0.012, 0.960, -0.022]
      ], 0.013, 0.0105, 40, 10), m);
      // Renal branches
      add(tube([[0.012, 1.02, -0.024], [-0.048, 1.01, -0.038]], 0.0048, 10, 7), m);
      add(tube([[0.012, 1.03, -0.024], [0.048, 1.025, -0.038]], 0.0048, 10, 7), m);
      // Celiac / Mesenteric stub
      add(tube([[0.012, 1.08, -0.024], [-0.032, 1.08, 0.022]], 0.0045, 10, 7), m);
    });

    this._register("pulmonary_arteries", "arteries", [0.02, 0.06, 0.18], (g, add) => {
      const m = this._makeMat(0x883b7a, { roughness: 0.36, clearcoat: 0.35 }); // deoxygenated arterial purple-crimson
      add(tube([[0.006, 1.248, 0.058], [0.014, 1.298, 0.046], [0.075, 1.288, 0.022]], 0.010, 16, 8), m);
      add(tube([[0.014, 1.298, 0.046], [-0.072, 1.285, 0.022]], 0.0095, 14, 8), m);
    });

    this._register("carotid_arteries", "arteries", [0, 0.16, 0.10], (g, add) => {
      const m = artMat(); this.arteryMats.push(m);
      for (const s of [-1, 1]) {
        // Common & Internal Carotid up to brain
        add(taperedTube([
          [s * 0.015, 1.335, 0.024],
          [s * 0.032, 1.435, 0.024],
          [s * 0.030, 1.545, 0.014],
          [s * 0.024, 1.605, 0.018]
        ], 0.0052, 0.0032, 20, 7), m);
        // Subclavian -> Brachial -> Radial down arm
        add(taperedTube([
          [s * 0.022, 1.335, 0.022],
          [s * 0.125, 1.372, 0.024],
          [s * 0.198, 1.325, 0.008],
          [s * 0.228, 1.100, 0.010],
          [s * 0.268, 0.845, 0.024]
        ], 0.0055, 0.0026, 26, 7), m);
      }
    });

    this._register("femoral_arteries", "arteries", [0.10, -0.14, 0.12], (g, add) => {
      const m = artMat(); this.arteryMats.push(m);
      for (const s of [-1, 1]) {
        add(taperedTube([
          [0.012, 0.960, -0.022],
          [s * 0.068, 0.895, 0.008],
          [s * 0.095, 0.780, 0.028],
          [s * 0.088, 0.500, 0.002],
          [s * 0.092, 0.110, 0.008]
        ], 0.0075, 0.0028, 28, 8), m);
      }
    });

    /* ================= 5. VEINS ================= */
    const veinMat = () => this._makeMat(0x2563eb, { roughness: 0.34, clearcoat: 0.38 });

    this._register("vena_cava", "veins", [-0.08, 0.02, 0.12], (g, add) => {
      const m = veinMat();
      // Superior Vena Cava
      add(tube([[-0.026, 1.365, 0.025], [-0.022, 1.268, 0.036]], 0.0105, 14, 9), m);
      // Inferior Vena Cava
      add(tube([[-0.024, 1.245, 0.022], [-0.026, 1.120, -0.014], [-0.022, 0.955, -0.024]], 0.0115, 22, 9), m);
      // Renal veins
      add(tube([[-0.024, 1.015, -0.020], [-0.052, 1.008, -0.036]], 0.005, 10, 7), m);
      add(tube([[-0.024, 1.022, -0.016], [0.015, 1.025, -0.008], [0.050, 1.022, -0.036]], 0.005, 14, 7), m);
    });

    this._register("jugular_veins", "veins", [-0.06, 0.16, 0.08], (g, add) => {
      const m = veinMat();
      for (const s of [-1, 1]) {
        add(taperedTube([
          [-0.026, 1.365, 0.025],
          [s * 0.042, 1.435, 0.018],
          [s * 0.040, 1.545, 0.008]
        ], 0.0062, 0.0038, 18, 7), m);
        add(taperedTube([
          [-0.026, 1.365, 0.025],
          [s * 0.132, 1.362, 0.016],
          [s * 0.212, 1.315, -0.004],
          [s * 0.242, 1.095, -0.002],
          [s * 0.278, 0.848, 0.014]
        ], 0.0055, 0.0026, 24, 7), m);
      }
    });

    this._register("femoral_veins", "veins", [-0.10, -0.14, 0.10], (g, add) => {
      const m = veinMat();
      for (const s of [-1, 1]) {
        add(taperedTube([
          [-0.022, 0.955, -0.024],
          [s * 0.056, 0.890, 0.002],
          [s * 0.082, 0.775, 0.022],
          [s * 0.078, 0.495, -0.006],
          [s * 0.082, 0.110, 0.002]
        ], 0.0075, 0.0028, 28, 8), m);
      }
    });

    /* ================= 6. NERVOUS SYSTEM ================= */
    const brainMat = () => this._makeMat(0xecc8a4, { roughness: 0.44, clearcoat: 0.28, bumpMap: this.texBrain, bumpScale: 0.0075 });
    const nerveMat = () => this._makeMat(0xf5cf47, { roughness: 0.38, clearcoat: 0.22 });

    this._register("cerebrum", "nervous", [0, 0.30, 0.02], (g, add) => {
      const m = brainMat();
      // Left & Right cerebral hemispheres
      add(ellipsoid(0.036, 0.055, 0.072, 24), m, [-0.030, 1.635, -0.002]);
      add(ellipsoid(0.036, 0.055, 0.072, 24), m, [0.030, 1.635, -0.002]);
      // Temporal lobe bulges
      add(ellipsoid(0.024, 0.024, 0.044, 16), m, [-0.046, 1.602, 0.006]);
      add(ellipsoid(0.024, 0.024, 0.044, 16), m, [0.046, 1.602, 0.006]);
    });

    this._register("cerebellum", "nervous", [0, 0.24, -0.16], (g, add) => {
      const m = this._makeMat(0xdfb28b, { roughness: 0.5, bumpMap: this.texMuscle, bumpScale: 0.006 });
      add(ellipsoid(0.028, 0.024, 0.026, 16), m, [-0.022, 1.568, -0.048]);
      add(ellipsoid(0.028, 0.024, 0.026, 16), m, [0.022, 1.568, -0.048]);
    });

    this._register("brainstem", "nervous", [0, 0.20, -0.04], (g, add) => {
      const m = this._makeMat(0xf1dbaf, { roughness: 0.42 });
      add(ellipsoid(0.016, 0.015, 0.016, 14), m, [0, 1.572, -0.016]); // pons
      add(limbSegment([0, 1.592, -0.014], [0, 1.515, -0.038], 0.011, 0.0085), m);
    });

    this._register("spinal_cord", "nervous", [0, 0.04, -0.16], (g, add) => {
      const m = nerveMat();
      add(taperedTube([
        [0, 1.515, -0.038],
        [0, 1.380, -0.068],
        [0, 1.200, -0.072],
        [0, 1.030, -0.056]
      ], 0.0072, 0.0052, 28, 8), m);
      // Cauda equina strands
      for (const sx of [-0.006, 0, 0.006]) {
        add(tube([[sx, 1.035, -0.056], [sx * 2.2, 0.93, -0.058]], 0.0022, 10, 6), m);
      }
    });

    this._register("brachial_nerves", "nervous", [0.24, 0.08, -0.06], (g, add) => {
      const m = nerveMat();
      for (const s of [-1, 1]) {
        add(taperedTube([
          [s * 0.010, 1.425, -0.056],
          [s * 0.115, 1.382, -0.015],
          [s * 0.198, 1.320, -0.014],
          [s * 0.236, 1.088, -0.018],
          [s * 0.274, 0.825, 0.018]
        ], 0.0044, 0.0020, 26, 7), m);
      }
    });

    this._register("sciatic_nerve", "nervous", [0.12, -0.14, -0.16], (g, add) => {
      const m = nerveMat();
      for (const s of [-1, 1]) {
        add(taperedTube([
          [s * 0.018, 0.945, -0.054],
          [s * 0.072, 0.875, -0.052],
          [s * 0.102, 0.745, -0.044],
          [s * 0.095, 0.480, -0.028],
          [s * 0.096, 0.120, -0.022]
        ], 0.0062, 0.0024, 28, 7), m);
      }
    });

    /* ================= 7. RESPIRATORY SYSTEM ================= */
    this._register("trachea", "respiratory", [0, 0.14, 0.12], (g, add) => {
      const m = this._makeMat(0xd4b6c4, { roughness: 0.42, clearcoat: 0.25 });
      const ringM = this._makeMat(0xe9dfe4, { roughness: 0.45 });
      // Larynx thyroid cartilage
      add(ellipsoid(0.017, 0.018, 0.016, 14), ringM, [0, 1.455, 0.024]);
      // Trachea tube
      add(tube([[0, 1.445, 0.022], [0, 1.318, 0.016]], 0.0105, 14, 10), m);
      // C-shaped cartilaginous rings
      for (let i = 0; i < 10; i++) {
        const y = 1.432 - i * 0.011;
        const tor = new THREE.TorusGeometry(0.0112, 0.0022, 6, 14);
        add(tor, ringM, [0, y, 0.019], [Math.PI / 2, 0, 0]);
      }
      // Left & Right main bronchi from Carina
      add(tube([[0, 1.318, 0.016], [-0.058, 1.275, 0.014]], 0.008, 12, 8), m);
      add(tube([[0, 1.318, 0.016], [0.064, 1.270, 0.014]], 0.0075, 12, 8), m);
    });

    // Right Lung (3 lobes — anatomical right = -X)
    this.rightLungGroup = this._register("right_lung", "respiratory", [-0.22, 0.04, 0.10], (g, add) => {
      const m = this._makeMat(0xe58a99, { roughness: 0.48, clearcoat: 0.2, bumpMap: this.texOrgan, bumpScale: 0.0035 });
      add(ellipsoid(0.055, 0.058, 0.058, 20), m, [-0.072, 1.315, 0.012], [0, 0, -0.14]); // upper lobe
      add(ellipsoid(0.058, 0.048, 0.062, 20), m, [-0.082, 1.242, 0.022], [0.06, 0, -0.06]); // middle lobe
      add(ellipsoid(0.066, 0.060, 0.066, 20), m, [-0.088, 1.182, -0.002], [-0.08, 0, 0.04]); // lower lobe
    });

    // Left Lung (2 lobes + cardiac notch — anatomical left = +X)
    this.leftLungGroup = this._register("left_lung", "respiratory", [0.22, 0.04, 0.10], (g, add) => {
      const m = this._makeMat(0xe58a99, { roughness: 0.48, clearcoat: 0.2, bumpMap: this.texOrgan, bumpScale: 0.0035 });
      add(ellipsoid(0.052, 0.066, 0.058, 20), m, [0.074, 1.305, 0.012], [0, 0, 0.16]);  // upper lobe
      add(ellipsoid(0.060, 0.066, 0.064, 20), m, [0.092, 1.198, -0.004], [-0.08, 0, -0.06]); // lower lobe (recessed medially for heart!)
    });

    /* ================= 8. DIGESTIVE SYSTEM ================= */
    this._register("esophagus", "digestive", [0, 0.06, -0.02], (g, add) => {
      const m = this._makeMat(0xd47d6a, { roughness: 0.45 });
      add(tube([[0, 1.455, -0.004], [0.004, 1.29, -0.008], [0.018, 1.14, 0.012], [0.032, 1.11, 0.036]], 0.0082, 24, 8), m);
    });

    this._register("liver", "digestive", [-0.20, -0.02, 0.18], (g, add) => {
      const m = this._makeMat(0x8c362c, { roughness: 0.32, clearcoat: 0.42, bumpMap: this.texOrgan, bumpScale: 0.0025 });
      // Right lobe (large dome) + Left wedge lobe
      add(ellipsoid(0.066, 0.056, 0.058, 22), m, [-0.066, 1.088, 0.032], [0.08, 0.15, -0.22]);
      add(ellipsoid(0.056, 0.032, 0.044, 18), m, [-0.004, 1.102, 0.052], [0.1, 0.2, 0.25]);
    });

    this._register("gallbladder", "digestive", [-0.18, -0.06, 0.24], (g, add) => {
      const m = this._makeMat(0x2f855a, { roughness: 0.28, clearcoat: 0.55 });
      add(ellipsoid(0.014, 0.022, 0.015, 14), m, [-0.054, 1.038, 0.062], [0.3, 0, 0.3]);
    });

    this._register("stomach", "digestive", [0.16, -0.02, 0.22], (g, add) => {
      const m = this._makeMat(0xd87b64, { roughness: 0.40, clearcoat: 0.30, bumpMap: this.texOrgan, bumpScale: 0.003 });
      // J-shaped stomach body
      add(taperedTube([
        [0.042, 1.115, 0.034],
        [0.072, 1.092, 0.044],
        [0.066, 1.045, 0.056],
        [0.026, 1.028, 0.052],
        [-0.006, 1.036, 0.036]
      ], 0.028, 0.015, 22, 14), m);
      add(ellipsoid(0.032, 0.032, 0.030, 16), m, [0.064, 1.098, 0.040]); // fundus
    });

    this._register("pancreas", "digestive", [0.08, -0.05, 0.08], (g, add) => {
      const m = this._makeMat(0xe5b95c, { roughness: 0.52, bumpMap: this.texOrgan, bumpScale: 0.004 });
      add(taperedTube([
        [-0.012, 1.024, 0.008],
        [0.022, 1.034, 0.004],
        [0.062, 1.048, -0.008],
        [0.092, 1.058, -0.018]
      ], 0.018, 0.009, 18, 10), m);
    });

    this._register("small_intestine", "digestive", [0, -0.10, 0.26], (g, add) => {
      const m = this._makeMat(0xdc937c, { roughness: 0.42, clearcoat: 0.28 });
      // Meandering multi-loop coils inside central abdomen
      const pts = [];
      const loops = 6;
      for (let i = 0; i <= 36; i++) {
        const t = i / 36;
        const y = 1.012 - t * 0.138;
        const x = Math.sin(t * Math.PI * loops) * (0.058 - Math.abs(t - 0.5) * 0.024);
        const z = 0.052 + Math.cos(t * Math.PI * loops * 1.5) * 0.018;
        pts.push([x, y, z]);
      }
      add(tube(pts, 0.0128, 96, 10), m);
    });

    this._register("large_intestine", "digestive", [0, -0.08, 0.20], (g, add) => {
      const m = this._makeMat(0xb86f58, { roughness: 0.48, clearcoat: 0.22, bumpMap: this.texOrgan, bumpScale: 0.004 });
      // Inverted-U colon framing small intestine: Cecum -> Ascending -> Transverse -> Descending -> Sigmoid -> Rectum
      const pts = [
        [-0.082, 0.895, 0.036],
        [-0.088, 0.965, 0.032],
        [-0.084, 1.028, 0.038],
        [-0.038, 1.016, 0.068],
        [0.038, 1.022, 0.068],
        [0.086, 1.036, 0.036],
        [0.088, 0.960, 0.026],
        [0.078, 0.885, 0.024],
        [0.026, 0.862, 0.008],
        [0.000, 0.848, -0.018],
        [0.000, 0.798, -0.022]
      ];
      add(tube(pts, 0.0195, 64, 12), m);
      // Appendix tail at cecum
      add(tube([[-0.082, 0.888, 0.035], [-0.072, 0.865, 0.042], [-0.058, 0.862, 0.038]], 0.0048, 10, 6), m);
    });

    /* ================= 9. URINARY SYSTEM ================= */
    const kidMat = () => this._makeMat(0x9a4638, { roughness: 0.36, clearcoat: 0.35 });

    this._register("right_kidney", "urinary", [-0.18, -0.04, -0.14], (g, add) => {
      const m = kidMat();
      add(ellipsoid(0.024, 0.042, 0.020, 18), m, [-0.058, 1.008, -0.038], [0, 0.2, 0.14]);
    });

    this._register("left_kidney", "urinary", [0.18, -0.04, -0.14], (g, add) => {
      const m = kidMat();
      add(ellipsoid(0.024, 0.042, 0.020, 18), m, [0.058, 1.022, -0.038], [0, -0.2, -0.14]);
    });

    this._register("ureters", "urinary", [0, -0.08, -0.08], (g, add) => {
      const m = this._makeMat(0xe5c770, { roughness: 0.4 });
      add(tube([[-0.048, 1.002, -0.036], [-0.042, 0.925, -0.020], [-0.016, 0.848, 0.030]], 0.0038, 18, 7), m);
      add(tube([[0.048, 1.016, -0.036], [0.042, 0.930, -0.020], [0.016, 0.848, 0.030]], 0.0038, 18, 7), m);
    });

    this._register("bladder", "urinary", [0, -0.14, 0.22], (g, add) => {
      const m = this._makeMat(0xdca84a, { roughness: 0.38, clearcoat: 0.30 });
      add(ellipsoid(0.032, 0.026, 0.028, 18), m, [0, 0.842, 0.042]);
    });

    /* ================= 10. ENDOCRINE SYSTEM ================= */
    const endoMat = (col = 0xa855f7) => this._makeMat(col, { roughness: 0.35, clearcoat: 0.38 });

    this._register("pituitary", "endocrine", [0, 0.24, 0.14], (g, add) => {
      add(ellipsoid(0.009, 0.007, 0.009, 14), endoMat(0xc084fc), [0, 1.584, 0.008]);
    });

    this._register("thyroid", "endocrine", [0, 0.14, 0.20], (g, add) => {
      const m = endoMat(0xb968d8);
      // Butterfly-shaped two lobes + isthmus
      add(ellipsoid(0.014, 0.022, 0.012, 14), m, [-0.018, 1.430, 0.032], [0, 0.3, -0.12]);
      add(ellipsoid(0.014, 0.022, 0.012, 14), m, [0.018, 1.430, 0.032], [0, -0.3, 0.12]);
      add(ellipsoid(0.014, 0.008, 0.007, 10), m, [0, 1.425, 0.036]);
    });

    this._register("adrenals", "endocrine", [0, -0.01, -0.16], (g, add) => {
      const m = endoMat(0xd99b26);
      add(new THREE.ConeGeometry(0.017, 0.020, 4), m, [-0.056, 1.056, -0.036]);
      add(new THREE.ConeGeometry(0.017, 0.020, 4), m, [0.056, 1.070, -0.036]);
    });

    /* ================= 11. LYMPHATIC SYSTEM ================= */
    const lymphMat = () => this._makeMat(0x10b981, { roughness: 0.38, clearcoat: 0.32 });

    this._register("thymus", "lymphatic", [0, 0.08, 0.24], (g, add) => {
      const m = this._makeMat(0x34d399, { roughness: 0.42 });
      add(ellipsoid(0.014, 0.024, 0.010, 12), m, [-0.011, 1.320, 0.072]);
      add(ellipsoid(0.014, 0.024, 0.010, 12), m, [0.011, 1.320, 0.072]);
    });

    this._register("spleen", "lymphatic", [0.24, -0.02, -0.06], (g, add) => {
      const m = this._makeMat(0x7c2d6b, { roughness: 0.35, clearcoat: 0.36 });
      add(ellipsoid(0.024, 0.038, 0.028, 16), m, [0.106, 1.075, -0.008], [0.2, -0.3, -0.35]);
    });

    this._register("lymph_nodes", "lymphatic", [0, 0.04, 0.16], (g, add) => {
      const m = lymphMat();
      // Thoracic duct
      add(tube([[0.004, 1.00, -0.028], [0.006, 1.24, -0.022], [0.038, 1.365, 0.012]], 0.0032, 20, 6), m);
      // Major lymph node clusters: cervical, axillary, inguinal
      const clusters = [
        [-0.044, 1.44, 0.012], [0.044, 1.44, 0.012], [-0.046, 1.41, 0.016], [0.046, 1.41, 0.016],
        [-0.155, 1.33, 0.005], [0.155, 1.33, 0.005], [-0.145, 1.30, 0.012], [0.145, 1.30, 0.012],
        [-0.076, 0.84, 0.046], [0.076, 0.84, 0.046], [-0.066, 0.82, 0.052], [0.066, 0.82, 0.052]
      ];
      clusters.forEach((p) => add(ellipsoid(0.0075, 0.0095, 0.0065, 10), m, p));
    });

    /* ================= 12. BODY SURFACE (TRANSLUCENT DERMAL SHELL) ================= */
    this.surfaceGroup = this._register("skin_envelope", "surface", [0, 0, -0.02], (g, add) => {
      const sm = this._makeMat(0x9ec5e8, {
        roughness: 0.25, metalness: 0.05, clearcoat: 0.5,
        transparent: true, opacity: 0.14, depthWrite: false, side: THREE.FrontSide
      });

      // Sculpted lofted torso + neck + head silhouette via LatheGeometry
      const torsoProfile = [
        [0.01, 0.78], [0.135, 0.83], [0.165, 0.90], [0.155, 0.98],
        [0.142, 1.06], [0.158, 1.18], [0.175, 1.30], [0.188, 1.38],
        [0.095, 1.42], [0.056, 1.45], [0.054, 1.50]
      ].map(([r, y]) => new THREE.Vector2(r, y));
      const torsoGeo = new THREE.LatheGeometry(torsoProfile, 36);
      torsoGeo.scale(1.0, 1.0, 0.72);
      add(torsoGeo, sm);

      // Head shell
      add(ellipsoid(0.088, 0.112, 0.102, 24), sm, [0, 1.605, 0.005]);

      // Arms & Legs soft translucent contours
      for (const s of [-1, 1]) {
        add(limbSegment([s * 0.205, 1.36, 0], [s * 0.240, 1.08, -0.005], 0.054, 0.044, 18), sm);
        add(limbSegment([s * 0.240, 1.08, -0.005], [s * 0.275, 0.83, 0.020], 0.042, 0.030, 16), sm);
        add(ellipsoid(0.036, 0.055, 0.020, 14), sm, [s * 0.282, 0.765, 0.028]);
        add(limbSegment([s * 0.105, 0.86, 0], [s * 0.098, 0.46, 0.002], 0.082, 0.056, 20), sm);
        add(limbSegment([s * 0.098, 0.46, 0.002], [s * 0.094, 0.06, -0.004], 0.056, 0.038, 18), sm);
        add(ellipsoid(0.042, 0.028, 0.086, 16), sm, [s * 0.096, 0.030, 0.044]);
      }
    });
  }

  _initClipAndSyncPlanes() {
    // Visual cross-section frame shown when clipMode !== 'off' or in Compare mode
    const frameGeo = new THREE.PlaneGeometry(0.66, 0.46);
    const frameMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false
    });
    this.sliceMesh = new THREE.Mesh(frameGeo, frameMat);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(frameGeo),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    this.sliceMesh.add(edges);
    this.sliceMesh.visible = false;
    this.scene.add(this.sliceMesh);
  }

  /* ---------- Public State Setters ---------- */
  setSystemVisibility(systemId, visible) {
    this.systemState.set(systemId, !!visible);
    this._refreshAllVisuals();
  }

  setAllSystems(mapObj) {
    for (const [k, v] of Object.entries(mapObj)) {
      this.systemState.set(k, !!v);
    }
    this._refreshAllVisuals();
  }

  _applyTransform(id) {
    const s = this.structures.get(id);
    if (!s) return;
    const ex = s.explodeDir.x * this.explodeAmount * 1.15;
    const ey = s.explodeDir.y * this.explodeAmount * 1.15;
    const ez = s.explodeDir.z * this.explodeAmount * 1.15;
    const ps = this._pivotScales.get(id);
    if (ps) {
      const [px, py, pz] = ps.pivot;
      const [sx, sy, sz] = ps.s;
      s.group.scale.set(sx, sy, sz);
      s.group.position.set(
        ex + px * (1 - sx) + (ps.dy ? 0 : 0),
        ey + py * (1 - sy) + (ps.dy || 0),
        ez + pz * (1 - sz)
      );
    } else {
      s.group.scale.set(1, 1, 1);
      s.group.position.set(ex, ey, ez);
    }
  }

  _setPivotScale(id, pivot, sx, sy, sz, dy = 0) {
    this._pivotScales.set(id, { pivot, s: [sx, sy, sz], dy });
    this._applyTransform(id);
  }

  setSex(sex) {
    this.sex = sex === "female" ? "female" : "male";
    // Subtle anatomical proportion shift around true centroids: wider pelvis & narrower shoulder/thorax in female
    this._setPivotScale("pelvis", [0, 0.89, 0], this.sex === "female" ? 1.12 : 1.0, 1.0, this.sex === "female" ? 1.06 : 1.0);
    this._setPivotScale("skin_envelope", [0, 1.0, 0], this.sex === "female" ? 0.94 : 1.0, 1.0, this.sex === "female" ? 0.95 : 1.0);
    this._setPivotScale("ribcage", [0, 1.28, 0.02], this.sex === "female" ? 0.92 : 1.0, 1.0, this.sex === "female" ? 0.94 : 1.0);
    this._setPivotScale("clavicle_scapula", [0, 1.36, 0], this.sex === "female" ? 0.90 : 1.0, 1.0, 1.0);
  }

  setExplode(amount) {
    this.explodeAmount = Math.max(0, Math.min(1, Number(amount) || 0));
    for (const id of this.structures.keys()) {
      this._applyTransform(id);
    }
  }

  setCrossSection(mode, level = this.clipLevel, flip = this.clipFlip) {
    this.clipMode = mode || "off";
    this.clipLevel = Math.max(0, Math.min(1, Number(level)));
    this.clipFlip = !!flip;
    this._applyClipPlane();
  }

  setSyncSliceIndicator(visible, plane = "axial", level = 0.5) {
    if (this.clipMode !== "off") return; // manual cross-section takes priority
    this.sliceMesh.visible = !!visible;
    if (!visible) return;
    this._positionSliceFrame(plane, level);
  }

  _positionSliceFrame(plane, level) {
    const t = Math.max(0, Math.min(1, level));
    if (plane === "axial") {
      const y = 0.05 + t * 1.66;
      this.sliceMesh.rotation.set(Math.PI / 2, 0, 0);
      this.sliceMesh.scale.set(1, 0.85, 1);
      this.sliceMesh.position.set(0, y, 0);
    } else if (plane === "coronal") {
      const z = -0.14 + t * 0.28;
      this.sliceMesh.rotation.set(0, 0, 0);
      this.sliceMesh.scale.set(1.05, 3.6, 1);
      this.sliceMesh.position.set(0, 0.90, z);
    } else if (plane === "sagittal") {
      const x = -0.26 + t * 0.52;
      this.sliceMesh.rotation.set(0, Math.PI / 2, 0);
      this.sliceMesh.scale.set(0.85, 3.6, 1);
      this.sliceMesh.position.set(x, 0.90, 0);
    }
  }

  _applyClipPlane() {
    const active = this.clipMode !== "off";
    const sign = this.clipFlip ? 1 : -1;
    if (this.clipMode === "axial") {
      const y = 0.05 + this.clipLevel * 1.66;
      this.clipPlane.set(new THREE.Vector3(0, sign, 0), -sign * y);
    } else if (this.clipMode === "coronal") {
      const z = -0.14 + this.clipLevel * 0.28;
      this.clipPlane.set(new THREE.Vector3(0, 0, sign), -sign * z);
    } else if (this.clipMode === "sagittal") {
      const x = -0.26 + this.clipLevel * 0.52;
      this.clipPlane.set(new THREE.Vector3(sign, 0, 0), -sign * x);
    }

    const planes = active ? [this.clipPlane] : [];
    for (const s of this.structures.values()) {
      for (const mat of s.mats) {
        mat.clippingPlanes = planes;
      }
    }
    this.sliceMesh.visible = active;
    if (active) this._positionSliceFrame(this.clipMode, this.clipLevel);
  }

  setPhysiology({ heartRate, respRate, tidalVolume }) {
    if (heartRate != null) this.heartRate = heartRate;
    if (respRate != null) this.respRate = respRate;
    if (tidalVolume != null) this.tidalVolume = tidalVolume;
  }

  selectStructure(id, shouldFocus = false, focusSpec = null) {
    this.selectedId = id || null;
    if (id) this.hiddenIds.delete(id);
    this._refreshAllVisuals();
    if (shouldFocus && focusSpec) {
      this.focusOn(focusSpec.pos, focusSpec.dist);
    }
  }

  setQuizTarget(id, focusSpec = null) {
    this.quizTargetId = id || null;
    this.dimOthers = !!id;
    if (id) {
      const st = this.structures.get(id);
      if (st) this.systemState.set(st.system, true);
      this.hiddenIds.delete(id);
    }
    this._refreshAllVisuals();
    if (id && focusSpec) this.focusOn(focusSpec.pos, Math.max(focusSpec.dist, 0.55));
  }

  hideStructure(id) { if (id) { this.hiddenIds.add(id); this._refreshAllVisuals(); } }
  toggleFade(id) {
    if (!id) return;
    if (this.fadedIds.has(id)) this.fadedIds.delete(id); else this.fadedIds.add(id);
    this._refreshAllVisuals();
  }
  toggleDimOthers() { this.dimOthers = !this.dimOthers; this._refreshAllVisuals(); return this.dimOthers; }
  togglePin(id) {
    if (!id) return false;
    const on = !this.pinnedIds.has(id);
    if (on) this.pinnedIds.add(id); else this.pinnedIds.delete(id);
    this._refreshAllVisuals();
    return on;
  }
  isolateStructure(id) {
    if (!id) return;
    this.hiddenIds.clear();
    for (const s of this.structures.values()) {
      if (s.id !== id && !this.pinnedIds.has(s.id)) this.hiddenIds.add(s.id);
    }
    const st = this.structures.get(id);
    if (st) this.systemState.set(st.system, true);
    this.selectedId = id;
    this.dimOthers = false;
    this._refreshAllVisuals();
  }
  clearModifiers() {
    this.hiddenIds.clear();
    this.fadedIds.clear();
    this.pinnedIds.clear();
    this.dimOthers = false;
    this.quizTargetId = null;
    this._refreshAllVisuals();
  }

  _refreshAllVisuals() {
    const activeTarget = this.quizTargetId || this.selectedId;
    for (const s of this.structures.values()) {
      const sysOn = this.systemState.has(s.system) ? this.systemState.get(s.system) : true;
      const isPinned = this.pinnedIds.has(s.id);
      const isTarget = s.id === activeTarget;
      const isHidden = this.hiddenIds.has(s.id) && !isPinned && !isTarget;
      s.group.visible = (sysOn || isPinned || isTarget) && !isHidden;

      const isHovered = s.id === this.hoveredId;
      const isFaded = this.fadedIds.has(s.id);
      const shouldDim = this.dimOthers && activeTarget && !isTarget && !isPinned;

      for (const mat of s.mats) {
        if (s.id === this.quizTargetId) {
          mat.emissive.setHex(0x0ea5e9);
          mat.emissiveIntensity = 0.65;
        } else if (s.id === this.selectedId) {
          mat.emissive.setHex(0x2563eb);
          mat.emissiveIntensity = 0.42;
        } else if (isHovered) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = 0.25;
        } else if (isPinned) {
          mat.emissive.setHex(0xf59e0b);
          mat.emissiveIntensity = 0.22;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }

        if (shouldDim) {
          mat.transparent = true;
          mat.opacity = Math.min(mat.userData.baseOpacity, 0.14);
          mat.depthWrite = false;
        } else if (isFaded) {
          mat.transparent = true;
          mat.opacity = Math.min(mat.userData.baseOpacity, 0.30);
          mat.depthWrite = false;
        } else {
          mat.transparent = mat.userData.baseTransparent;
          mat.opacity = mat.userData.baseOpacity;
          mat.depthWrite = mat.userData.baseDepthWrite;
        }
        mat.needsUpdate = true;
      }
    }
  }

  /* ---------- Camera Controls ---------- */
  focusOn(posArr, dist = 0.52) {
    const target = new THREE.Vector3(posArr[0], posArr[1], posArr[2]);
    // Account for current explode offset if focusing selected structure
    if (this.selectedId && this.structures.has(this.selectedId)) {
      target.add(this.structures.get(this.selectedId).group.position);
    }
    const dir = this.camera.position.clone().sub(this.controls.target);
    if (dir.lengthSq() < 0.001) dir.set(0.15, 0.05, 1);
    dir.normalize();
    const endPos = target.clone().add(dir.multiplyScalar(dist));
    this.camAnim = {
      t: 0, dur: 0.55,
      fromPos: this.camera.position.clone(),
      toPos: endPos,
      fromTgt: this.controls.target.clone(),
      toTgt: target
    };
  }

  setViewPreset(preset) {
    const tgt = new THREE.Vector3(0, 0.88, 0);
    let pos;
    if (preset === "front") pos = new THREE.Vector3(0, 0.94, 3.30);
    else if (preset === "side") pos = new THREE.Vector3(3.26, 0.94, 0.05);
    else if (preset === "back") pos = new THREE.Vector3(0, 0.94, -3.30);
    else pos = new THREE.Vector3(0.42, 1.02, 3.24); // 3D hero angle framing head-to-pedestal
    this.camAnim = {
      t: 0, dur: 0.55,
      fromPos: this.camera.position.clone(),
      toPos: pos,
      fromTgt: this.controls.target.clone(),
      toTgt: tgt
    };
  }

  zoomStep(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const len = Math.max(0.28, Math.min(5.2, offset.length() * factor));
    offset.setLength(len);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  toggleAutoRotate() {
    this.autoRotate = !this.autoRotate;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 1.6;
    return this.autoRotate;
  }

  capturePNG() {
    this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL("image/png");
  }

  /* ---------- Pointer Raycasting ---------- */
  _initEvents() {
    let downPt = null;
    this.canvas.addEventListener("pointerdown", (e) => {
      downPt = { x: e.clientX, y: e.clientY };
      this.camAnim = null;
    });

    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const hit = this._pick(true);
      const hid = hit ? hit.structureId : null;
      if (hid !== this.hoveredId) {
        this.hoveredId = hid;
        this.canvas.style.cursor = hid ? "pointer" : "grab";
        this._refreshAllVisuals();
      }
      if (this.cb.onHover) this.cb.onHover(hid, e.clientX, e.clientY);
    });

    this.canvas.addEventListener("pointerleave", () => {
      this.hoveredId = null;
      this._refreshAllVisuals();
      if (this.cb.onHover) this.cb.onHover(null, 0, 0);
    });

    this.canvas.addEventListener("pointerup", (e) => {
      if (!downPt) return;
      const moved = Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y);
      downPt = null;
      if (moved > 6) return;
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const hit = this._pick(true);
      if (hit && this.cb.onSelect) this.cb.onSelect(hit.structureId, false);
    });

    this.canvas.addEventListener("dblclick", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const hit = this._pick(true);
      if (hit && this.cb.onSelect) this.cb.onSelect(hit.structureId, true);
    });
  }

  _pick(ignoreTranslucentShell = true) {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = [];
    for (const s of this.structures.values()) {
      if (!s.group.visible) continue;
      if (ignoreTranslucentShell && s.id === "skin_envelope") continue;
      targets.push(...s.meshes);
    }
    const hits = this.raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;
    for (const h of hits) {
      // Respect active clipping plane
      if (this.clipMode !== "off" && this.clipPlane.distanceToPoint(h.point) < 0) continue;
      return { structureId: h.object.userData.structureId, point: h.point };
    }
    return null;
  }

  resize() {
    const w = this.canvas.clientWidth || this.canvas.parentElement?.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || this.canvas.parentElement?.clientHeight || window.innerHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  start() {
    const tick = () => {
      this._raf = requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += dt;

      // Camera tween
      if (this.camAnim) {
        this.camAnim.t += dt / this.camAnim.dur;
        const k = Math.min(1, this.camAnim.t);
        const ease = 1 - Math.pow(1 - k, 3);
        this.camera.position.lerpVectors(this.camAnim.fromPos, this.camAnim.toPos, ease);
        this.controls.target.lerpVectors(this.camAnim.fromTgt, this.camAnim.toTgt, ease);
        if (k >= 1) this.camAnim = null;
      }

      // Live Cardiac Beat (systolic squeeze + diastolic relax around true cardiac centroid)
      const beatPhase = (this.elapsed * (this.heartRate / 60)) % 1;
      const systole = beatPhase < 0.22
        ? Math.sin((beatPhase / 0.22) * Math.PI)
        : (beatPhase < 0.36 ? Math.sin(((beatPhase - 0.22) / 0.14) * Math.PI) * 0.25 : 0);
      if (this.heartGroup && this.heartGroup.visible) {
        const sc = 1 - systole * 0.068;
        this._setPivotScale("heart", [0.02, 1.22, 0.045], sc, 1 + systole * 0.025, sc);
      }

      // Live Respiratory Expansion (lungs + diaphragm sync around true pulmonary centroids)
      const breathPhase = Math.sin(this.elapsed * (this.respRate / 60) * Math.PI * 2);
      const tvFactor = Math.max(0.4, Math.min(1.8, this.tidalVolume / 500));
      const lungScale = 1 + breathPhase * 0.036 * tvFactor;
      const lungY = 1 + breathPhase * 0.026 * tvFactor;
      this._setPivotScale("right_lung", [-0.082, 1.24, 0.01], lungScale, lungY, lungScale);
      this._setPivotScale("left_lung", [0.084, 1.24, 0.01], lungScale, lungY, lungScale);
      this._setPivotScale("diaphragm", [0, 1.115, 0.01], 1, 1, 1, -breathPhase * 0.014 * tvFactor);

      // Subtle Quiz Pulse
      if (this.quizTargetId && this.structures.has(this.quizTargetId)) {
        const pulse = 0.52 + Math.sin(this.elapsed * 5.2) * 0.25;
        for (const mat of this.structures.get(this.quizTargetId).mats) {
          mat.emissiveIntensity = pulse;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}
