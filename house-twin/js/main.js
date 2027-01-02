// เอนจิน HomeTwin 3D + ชุดแบบก่อสร้าง 2D (CAD / Structural Sync · วัดระยะ 3D/2D · กริดโครงสร้าง)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { Kit, part, collectPartGeometry } from './kit.js';
import { material, planes, planesM, U } from './materials.js';
import { sky, buildResidentialSite, MOODS } from './site.js';
import { HOUSES, getHouseById } from './houses/index.js';
import { BlueprintViewer } from './blueprint.js';
import {
  esc,
  showToast,
  renderPartCard,
  renderHousesModal,
  renderScheduleModal,
  renderAssetsModal,
  bindModalClosers,
} from './ui.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const workspace = $('#workspace');
const stage = $('#stage');
const cv = $('#gl');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- WebGL Renderer & Scene ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  $('#nogl').hidden = false;
  $('#loader').hidden = true;
  throw err;
}

const gl = renderer.getContext();
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
const isSoft = /swiftshader|basic render|llvmpipe/i.test(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '');
const isSmall = innerWidth > 0 && Math.min(innerWidth, innerHeight) < 650;
const Q = { ao: !isSmall && !isSoft, pr: Math.min(devicePixelRatio, isSmall ? 1.5 : 2) };

renderer.setPixelRatio(Q.pr);
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e6e2da', 55, 220);

const cam = new THREE.PerspectiveCamera(34, 1, 0.25, 650);
const ctl = new OrbitControls(cam, cv);
ctl.enableDamping = true;
ctl.dampingFactor = 0.075;
ctl.minDistance = 2.6;
ctl.maxDistance = 68;
ctl.maxPolarAngle = Math.PI * 0.58;
ctl.zoomToCursor = true;
ctl.addEventListener('change', () => { dirty = true; });

const sun = new THREE.DirectionalLight('#fff3e0', 3.1);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(isSmall ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 2, far: 105 });
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.04;
sun.target.position.set(0, 2.8, 1.0);
scene.add(sun, sun.target);

const hemi = new THREE.HemisphereLight('#fff5e6', '#8d806e', 0.45);
scene.add(hemi);

const warmLights = [
  [2.6, 2.8, 2.2],
  [2.6, 2.8, -2.6],
  [2.6, 5.8, 2.2],
  [-3.2, 2.9, 6.8],
].map(([x, y, z]) => {
  const pl = new THREE.PointLight('#ffbe72', 0, 14, 1.8);
  pl.position.set(x, y, z);
  scene.add(pl);
  return pl;
});

const dome = sky();
scene.add(dome);

const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const dome2 = sky();
dome2.material = dome.material;
envScene.add(dome2);
const envGround = new THREE.Mesh(new THREE.CircleGeometry(400, 32), new THREE.MeshBasicMaterial({ color: '#9c9589' }));
envGround.rotation.x = -Math.PI / 2;
envGround.position.y = -4;
envScene.add(envGround);

const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: isSoft ? 0 : 4 });
const comp = new EffectComposer(renderer, rt);
comp.addPass(new RenderPass(scene, cam));
const ao = new GTAOPass(scene, cam, 4, 4);
ao.enabled = Q.ao;
ao.blendIntensity = 0.72;
ao.updateGtaoMaterial({ radius: 0.75, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 10, distanceFallOff: 1, screenSpaceRadius: false });
ao.normalMaterial.clippingPlanes = planes;
const baseOv = ao.overrideVisibility.bind(ao);
ao.overrideVisibility = () => {
  baseOv();
  scene.traverse((o) => {
    if (o.isMesh && (o.userData.noAO || o.material?.depthWrite === false)) o.visible = false;
  });
};
comp.addPass(ao);
comp.addPass(new OutputPass());

/* ---------- กลุ่มชั้นข้อมูล กริดโครงสร้าง และเครื่องมือวัดระยะ 3D ---------- */
const LAYERS = ['arch', 'fit', 'struct', 'water', 'drain', 'elec', 'hvac'];
const MEP_LAYERS = ['water', 'drain', 'elec', 'hvac'];
const ARCH_LAYERS = ['arch', 'fit', 'struct'];

const houseRoot = new THREE.Group();
scene.add(houseRoot);

let envSite = null;

// เส้นกริดโครงสร้าง 3 มิติบนพื้น (1–5 / A–E)
const grid3DGroup = new THREE.Group();
grid3DGroup.userData.noAO = true;
scene.add(grid3DGroup);

// เมชไฮไลต์ชิ้นส่วนที่คลิก
const hlMesh = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.MeshBasicMaterial({
    color: '#ff5722',
    transparent: true,
    opacity: 0.52,
    depthTest: false,
    side: THREE.DoubleSide,
    clippingPlanes: planesM,
  })
);
hlMesh.renderOrder = 100;
hlMesh.visible = false;
hlMesh.userData.noAO = true;
hlMesh.frustumCulled = false;
scene.add(hlMesh);

// เส้นวัดระยะ 3D
const measureGroup = new THREE.Group();
measureGroup.userData.noAO = true;
scene.add(measureGroup);
let measurePts = [];

let activeHouse = null;
let groups = {};
let mats = [];
let pickMeshes = [];
let partGeoCache = new Map();
let gridLabelItems = [];
let selectedPartId = null;
let selectedHitPoint = null;
let schTab = 'structural';

const S = {
  layout: '3d',    // 3d | split | 2d
  v3d: 'realistic', // realistic | struct | xray | cut
  layers: new Set(LAYERS),
  ghost: false,
  clay: false,
  flow: false,
  grid: true,
  measure3d: false,
  mood: 'day',
  cut: 3,
  depth: 100,
};

let moodNow = '';
let envRT = null;
let dirty = true;
let fly = null;

/* ---------- ตัวควบคุมชุดแบบก่อสร้าง 2D (ซิงค์ 2 ทางกับ 3D) ---------- */
const bpViewer = new BlueprintViewer({
  hostEl: $('#bp-canvas'),
  tabsEl: $('#bp-tabs'),
  titleEl: $('#bp-title'),
  onSelectPart: (partId) => {
    focusPart(partId, false);
  },
  onSheetChange: (sheet) => {
    // ในโหมดแบ่งครึ่ง 3D+2D ให้ซิงค์ระดับตัด/X-Ray ของ 3D ตามแผ่นแบบที่เปิด
    if (S.layout === 'split' && activeHouse) {
      const maxCut = activeHouse.META.cutLevels.length - 1;
      if (sheet.xray) {
        S.ghost = true;
        S.v3d = 'xray';
        S.cut = maxCut;
        S.flow = sheet.id === 'M-101';
      } else if (sheet.cut !== undefined) {
        S.ghost = false;
        S.cut = sheet.cut;
        S.v3d = sheet.cut < maxCut ? 'cut' : 'realistic';
      }
      apply();
      syncUI();
    }
  },
});

function setMood(n) {
  if (moodNow === n) return;
  moodNow = n;
  const m = MOODS[n] || MOODS.day;
  const u = dome.material.uniforms;
  for (const k of ['top', 'mid', 'hor', 'glow']) u[k].value.set(m[k]);
  u.sun.value.set(...m.sun).normalize();
  envGround.material.color.set(m.fog).multiplyScalar(n === 'night' ? 0.36 : 0.48);

  const old = envRT;
  envRT = pmrem.fromScene(envScene, 0, 0.5, 600);
  scene.environment = envRT.texture;
  if (old) old.dispose();
  scene.environmentIntensity = m.env;

  scene.fog.color.set(m.fog);
  renderer.toneMappingExposure = m.exp;
  sun.color.set(m.sc);
  sun.intensity = m.si;
  sun.position.set(...m.sun).normalize().multiplyScalar(38).add(sun.target.position);
  hemi.intensity = n === 'night' ? 0.16 : 0.48;

  warmLights.forEach((pl) => { pl.intensity = m.n * 11; });
  envSite.userData.mats.lampS.emissiveIntensity = m.n * 4.5;
  if (envSite.userData.car) {
    const cm = envSite.userData.car.userData.mats;
    cm.head.emissiveIntensity = 0.25 + m.n * 4.0;
    cm.tail.emissiveIntensity = 0.2 + m.n * 2.5;
  }
  for (const q of mats) {
    if (q.userData.name === 'lamp') q.emissiveIntensity = 1.4 + m.n * 2.8;
    if (q.userData.name === 'soffit' || q.userData.name === 'nordicWood') {
      q.emissive.set('#ffb86c');
      q.emissiveIntensity = m.n * (q.userData.name === 'soffit' ? 0.28 : 0.16);
    }
    if (q.userData.name === 'poolWater') {
      q.emissive.set('#14d4ec');
      q.emissiveIntensity = 0.14 + m.n * 0.68;
    }
  }
  renderer.shadowMap.needsUpdate = true;
  dirty = true;
}

/* ---------- สร้างเส้นกริดโครงสร้าง 3 มิติ & ป้ายระดับความสูง ---------- */
function build3DGrid(meta) {
  while (grid3DGroup.children.length) {
    const c = grid3DGroup.children.pop();
    c.geometry?.dispose();
    c.material?.dispose();
  }
  const box = $('#grid-labels');
  box.innerHTML = '';
  gridLabelItems = [];

  const lineMat = new THREE.LineDashedMaterial({ color: 0xb45334, dashSize: 0.45, gapSize: 0.25, transparent: true, opacity: 0.65 });
  const addLine = (a, b) => {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    const ln = new THREE.Line(g, lineMat);
    ln.computeLineDistances();
    ln.userData.noAO = true;
    grid3DGroup.add(ln);
  };
  const addLabel = (pos, text, cls) => {
    const el = document.createElement('div');
    el.className = cls;
    el.textContent = text;
    box.append(el);
    gridLabelItems.push({ el, pos: new THREE.Vector3(...pos), cls });
  };

  const gxs = (meta.gridX || []).map((g) => g.x);
  const gzs = (meta.gridZ || []).map((g) => g.z);
  const minX = (gxs.length ? Math.min(...gxs) : -6) - 2.2;
  const maxX = (gxs.length ? Math.max(...gxs) : 6) + 2.0;
  const minZ = (gzs.length ? Math.min(...gzs) : -5) - 2.2;
  const maxZ = (gzs.length ? Math.max(...gzs) : 8) + 2.2;
  for (const gx of meta.gridX || []) {
    addLine([gx.x, 0.16, minZ], [gx.x, 0.16, maxZ]);
    addLabel([gx.x, 0.28, maxZ + 0.45], gx.id, 'g-bub');
  }
  for (const gz of meta.gridZ || []) {
    addLine([minX, 0.16, gz.z], [maxX, 0.16, gz.z]);
    addLabel([maxX + 0.45, 0.28, gz.z], gz.id, 'g-bub');
  }
  for (const lv of (meta.elevations || []).filter((e) => e.y >= 0)) {
    addLabel([maxX - 0.6, lv.y, minZ + 2.2], lv.label, 'g-elev');
  }
}

const vProj = new THREE.Vector3();
function placeGridLabels() {
  const show = S.grid && S.layout !== '2d';
  const showElev = show && (S.ghost || S.v3d === 'struct' || S.cut < (activeHouse?.META.cutLevels.length || 4) - 1);
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const panelEl = $('#panel');
  const leftBound = !isSmall && panelEl && !panelEl.classList.contains('min') ? panelEl.offsetWidth + 24 : 20;

  for (const item of gridLabelItems) {
    const vis = item.cls === 'g-elev' ? showElev : show;
    if (!vis) {
      item.el.style.display = 'none';
      continue;
    }
    vProj.copy(item.pos).project(cam);
    const x = (vProj.x + 1) * 0.5 * W;
    const y = (1 - vProj.y) * 0.5 * H;
    const out = vProj.z > 1 || x < leftBound || x > W - 20 || y < 56 || y > H - 20;
    item.el.style.display = out ? 'none' : item.cls === 'g-bub' ? 'grid' : 'block';
    if (!out) {
      const flipL = item.cls === 'g-elev' && x > W - 190;
      item.el.style.transform = `translate(${x}px, ${y}px) ${item.cls === 'g-bub' ? 'translate(-50%,-50%)' : (flipL ? 'translate(calc(-100% - 8px),-50%)' : 'translate(8px,-50%)')}`;
    }
  }
  placeMeasureTag();
}

/* ---------- เครื่องมือวัดระยะ 3 มิติ ---------- */
function clearMeasure3D() {
  while (measureGroup.children.length) {
    const c = measureGroup.children.pop();
    c.geometry?.dispose();
    c.material?.dispose();
  }
  measurePts = [];
  $('#measure-tag').hidden = true;
  dirty = true;
}

function addMeasurePoint3D(pt) {
  if (measurePts.length >= 2) clearMeasure3D();
  measurePts.push(pt.clone());
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, depthTest: false })
  );
  dot.position.copy(pt);
  dot.renderOrder = 110;
  dot.userData.noAO = true;
  measureGroup.add(dot);

  if (measurePts.length === 2) {
    const [a, b] = measurePts;
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    const ln = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf43f5e, depthTest: false }));
    ln.renderOrder = 109;
    ln.userData.noAO = true;
    measureGroup.add(ln);

    const d = a.distanceTo(b).toFixed(2);
    const dx = Math.abs(b.x - a.x).toFixed(2);
    const dy = Math.abs(b.y - a.y).toFixed(2);
    const dz = Math.abs(b.z - a.z).toFixed(2);
    const tag = $('#measure-tag');
    tag.textContent = `ระยะ ${d} ม. (ΔX ${dx} · ΔY ${dy} · ΔZ ${dz})`;
    tag.hidden = false;
  } else {
    showToast('ปักจุดที่ 1 แล้ว — คลิกจุดที่ 2 บนโมเดลเพื่อวัดระยะ');
  }
  dirty = true;
}

function placeMeasureTag() {
  const tag = $('#measure-tag');
  if (measurePts.length < 2 || S.layout === '2d') {
    tag.hidden = true;
    return;
  }
  const mid = measurePts[0].clone().lerp(measurePts[1], 0.5);
  vProj.copy(mid).project(cam);
  const W = stage.clientWidth, H = stage.clientHeight;
  const x = (vProj.x + 1) * 0.5 * W;
  const y = (1 - vProj.y) * 0.5 * H;
  tag.hidden = vProj.z > 1;
  tag.style.left = `${x}px`;
  tag.style.top = `${y}px`;
}

/* ---------- โหลดโมเดลบ้านตาม ID ---------- */
function clearHouse() {
  for (const g of Object.values(groups)) {
    g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    houseRoot.remove(g);
  }
  mats.forEach((m) => m.dispose());
  partGeoCache.forEach((g) => g.dispose());
  groups = {};
  mats = [];
  pickMeshes = [];
  partGeoCache = new Map();
  hlMesh.visible = false;
  selectedPartId = null;
  selectedHitPoint = null;
  clearMeasure3D();
  $('#part-card').hidden = true;
}

function getPartGeo(tag) {
  if (!tag) return null;
  if (!partGeoCache.has(tag)) partGeoCache.set(tag, collectPartGeometry(pickMeshes, tag));
  return partGeoCache.get(tag);
}

function loadHouse(houseId) {
  clearHouse();
  const entry = getHouseById(houseId);
  activeHouse = entry.module;
  const meta = activeHouse.META;

  $('#hp-code').textContent = meta.code;
  $('#hp-name').textContent = meta.name;
  $('#p-house-title').textContent = `${meta.code} ${meta.name}`;
  $('#p-house-sub').textContent = `${meta.area} ตร.ม. · ${meta.beds} นอน ${meta.baths} น้ำ · ${meta.parking} จอด`;
  $('#asset-count').textContent = Object.keys(activeHouse.PARTS).length;
  $('#r-cut').max = meta.cutLevels.length - 1;
  S.cut = meta.cutLevels.length - 1;

  const kit = new Kit();
  activeHouse.build(kit);

  for (const l of LAYERS) {
    groups[l] = new THREE.Group();
    houseRoot.add(groups[l]);
  }
  for (const [key, b] of kit.b) {
    const [, layer, matName] = key.split('|');
    const g = kit.geo(b);
    const m = material(layer, matName, matName === 'earth' ? 0.5 : 1.0);
    mats.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.userData = { layer, matName };
    mesh.castShadow = !m.transparent || matName === 'glass';
    mesh.receiveShadow = true;
    groups[layer].add(mesh);
    pickMeshes.push(mesh);
  }

  // สลับสภาพแวดล้อมรอบอาคารให้เหมาะกับแบบหลังนั้น
  if (envSite) {
    envSite.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    scene.remove(envSite);
  }
  envSite = activeHouse.buildSite ? activeHouse.buildSite() : buildResidentialSite();
  scene.add(envSite);

  build3DGrid(meta);
  bpViewer.setHouse(activeHouse);
  const roomWord = meta.id === 'hm02' ? 'ห้องพัก' : 'นอน';
  const floorWord = meta.id === 'hm04' ? '1 ชั้น + ลอฟท์' : `${meta.floors} ชั้น`;
  $('#p-house-sub').textContent = `${meta.area} ตร.ม. · ${meta.beds} ${roomWord} ${meta.baths} น้ำ · ${floorWord}`;

  const vb = $('#views');
  vb.innerHTML = '';
  for (const [label, cfg] of Object.entries(meta.views)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.onclick = () => {
      const opts = cfg[2] || {};
      if (opts.structOnly) {
        S.layers = new Set(['struct']);
        S.ghost = false;
        S.v3d = 'struct';
        S.cut = meta.cutLevels.length - 1;
      } else {
        S.layers = new Set(LAYERS);
        S.cut = opts.cut !== undefined ? opts.cut : meta.cutLevels.length - 1;
        S.ghost = !!opts.xray;
        S.flow = !!opts.flow;
        S.v3d = opts.xray ? 'xray' : S.cut < meta.cutLevels.length - 1 ? 'cut' : 'realistic';
      }
      if (opts.mood) { S.mood = opts.mood; S.clay = false; }
      apply();
      syncUI();
      flyTo(cfg[0], cfg[1]);
    };
    vb.append(btn);
  }

  const v0 = Object.values(meta.views)[0] || [[15.8, 10.6, 20.4], [-1.0, 3.2, 1.4]];
  cam.position.set(...v0[0]);
  ctl.target.set(...v0[1]);
  cam.lookAt(ctl.target);

  moodNow = '';
  apply();
  syncUI();
}

/* ---------- อัปเดตการแสดงผล 3 มิติ ---------- */
function apply() {
  const meta = activeHouse.META;
  const gh = S.ghost;
  const structMode = S.v3d === 'struct';
  const mepOn = MEP_LAYERS.some((l) => S.layers.has(l));

  setMood(S.clay ? 'studio' : S.mood);

  for (const l of LAYERS) {
    groups[l].visible = S.layers.has(l) || (gh && (l === 'arch' || l === 'struct'));
  }

  for (const m of mats) {
    const u = m.userData;
    const isGhostMat = gh && (u.layer === 'arch' || u.layer === 'fit' || (u.layer === 'struct' && mepOn));
    const isClay = S.clay && ARCH_LAYERS.includes(u.layer);

    const map = isClay ? null : u.map;
    if (m.map !== map) { m.map = map; m.needsUpdate = true; }
    m.color.copy(u.color);
    if (isClay) m.color.set(u.name === 'glass' ? '#b8bec2' : '#d8d6d1');
    m.roughness = isClay ? 0.92 : u.rough;
    m.metalness = isClay ? 0 : u.metal;

    const tr = isGhostMat || (isClay ? false : u.tr);
    const op = isGhostMat
      ? u.layer === 'struct' ? 0.14 : u.name === 'clear' ? 0.03 : 0.065
      : isClay && u.name !== 'clear' ? 1 : u.op;

    if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
    m.opacity = op;
    m.depthWrite = isGhostMat ? false : isClay ? true : u.dw;
  }

  for (const l of MEP_LAYERS) {
    for (const o of groups[l].children) o.renderOrder = gh ? 5 : 0;
  }

  const fadeGround = gh || structMode;
  envSite.userData.neighbors.visible = !S.clay && !fadeGround;
  envSite.userData.plants.visible = !fadeGround;
  if (envSite.userData.car) envSite.userData.car.visible = !fadeGround && !S.clay;
  for (const [name, m] of Object.entries(envSite.userData.mats)) {
    m.userData._c ??= m.color.clone();
    m.color.copy(m.userData._c);
    if (S.clay) m.color.set('#d2d0cb');
    if (m.transparent !== fadeGround) { m.transparent = fadeGround; m.needsUpdate = true; }
    m.opacity = fadeGround ? (name === 'land' ? 0.04 : name === 'grass' ? 0.12 : 0.18) : 1;
    m.depthWrite = !fadeGround;
  }

  grid3DGroup.visible = S.grid;

  const lv = meta.cutLevels[S.cut] || meta.cutLevels[meta.cutLevels.length - 1];
  planes[0].constant = lv.y;
  planesM[0].constant = lv.ym;
  const zMin = (meta.gridZ?.[0]?.z ?? -5) - 2.5, zMax = (meta.gridZ?.[meta.gridZ.length - 1]?.z ?? 8) + 6.5;
  const zCut = S.depth >= 100 ? 999 : zMin + (S.depth / 100) * (zMax - zMin);
  planes[1].constant = planesM[1].constant = zCut;

  U.flow.value = S.flow ? 1 : 0;
  ao.blendIntensity = fadeGround ? 0.25 : 0.72;
  renderer.shadowMap.needsUpdate = true;
  dirty = true;
}

/* ---------- บินกล้อง + เลือกชิ้นส่วน + ซิงค์ 3D ↔ 2D ---------- */
function flyTo(pos, target) {
  fly = {
    k: reduceMotion ? 0.999 : 0,
    a: cam.position.clone(),
    b: new THREE.Vector3(...pos),
    c: ctl.target.clone(),
    d: new THREE.Vector3(...target),
  };
  dirty = true;
}

function setLayout(mode) {
  S.layout = mode;
  workspace.dataset.layout = mode;
  $$('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === mode)));
  if (mode === 'split' && !$('#panel').classList.contains('min')) {
    $('#panel').classList.add('min');
    $('#fold').setAttribute('aria-expanded', 'false');
  }
  requestAnimationFrame(() => resize());
}

function selectPart(partId, hitPoint = null) {
  const p = activeHouse.PARTS[partId];
  if (!p) {
    hlMesh.visible = false;
    selectedPartId = null;
    selectedHitPoint = null;
    $('#part-card').hidden = true;
    bpViewer.highlightPart(null, null);
    dirty = true;
    return;
  }
  selectedPartId = partId;
  selectedHitPoint = hitPoint || p.pos;
  const geo = getPartGeo(partId);
  if (geo) {
    hlMesh.geometry = geo;
    hlMesh.visible = true;
  }
  dirty = true;

  // ซิงค์จุดไฮไลต์บนแบบ 2D ด้วย
  bpViewer.highlightPart(partId, selectedHitPoint);

  renderPartCard({
    part: p,
    partId,
    hitPoint: selectedHitPoint,
    layerMeta: activeHouse.LAYER_META,
    onOpen2D: (pid, sheetId, pt) => openPartIn2D(pid, sheetId, pt),
    onFocus: (pid) => focusPart(pid),
  });
}

function openPartIn2D(partId, sheetId, pos = null) {
  const p = activeHouse.PARTS[partId];
  if (S.layout === '3d') setLayout('split');
  bpViewer.highlightPart(partId, pos || p?.pos, sheetId || p?.sheet || 'S-101');
  showToast(`เปิดแผ่นแบบ ${sheetId || p?.sheet || 'S-101'} · ไฮไลต์ ${p ? p.name : partId}`);
}

function focusPart(partId, switchTo3DIfNeeded = true) {
  const p = activeHouse.PARTS[partId];
  if (!p) return;
  if (switchTo3DIfNeeded && S.layout === '2d') setLayout('split');
  const meta = activeHouse.META;
  S.layers.add(p.layer);
  if (p.autoView) {
    if (p.autoView.xray) {
      S.ghost = true;
      S.v3d = 'xray';
      S.cut = meta.cutLevels.length - 1;
    } else if (p.autoView.cut !== undefined) {
      S.ghost = false;
      S.v3d = 'cut';
      S.cut = p.autoView.cut;
    }
    if (p.autoView.flow) S.flow = true;
  } else {
    if (S.cut < meta.cutLevels.length - 1) S.cut = meta.cutLevels.length - 1;
    if (S.ghost) { S.ghost = false; S.v3d = 'realistic'; }
  }
  apply();
  syncUI();
  if (p.cam) flyTo(p.cam[0], p.cam[1]);
  else if (p.pos) flyTo([p.pos[0] + 6, p.pos[1] + 4, p.pos[2] + 6], p.pos);
  selectPart(partId, p.pos);
}

/* ---------- Raycast Hover, Click & Measure 3D ---------- */
const rc = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const hoverTip = $('#hover-tip');

function raycastAt(clientX, clientY) {
  const r = cv.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2);
  rc.setFromCamera(ndc, cam);
  const candidates = pickMeshes.filter((o) => o.parent?.visible && o.material.opacity > 0.04);
  const hits = rc.intersectObjects(candidates, false).filter((h) => {
    const pls = h.object.material.clippingPlanes || [];
    return pls.every((q) => q.distanceToPoint(h.point) > 0);
  });
  if (!hits.length) return null;
  let h = hits[0];
  const mepHit = hits.find((q) => q.distance < h.distance + 0.85 && MEP_LAYERS.includes(q.object.userData.layer));
  if (mepHit) h = mepHit;
  const pt = part(h.object.geometry, h.faceIndex);
  return { hit: h, tag: pt.tag };
}

let pointerDown = null;
let lastHoverTs = 0;

cv.addEventListener('pointerdown', (e) => {
  pointerDown = { x: e.clientX, y: e.clientY };
  hoverTip.hidden = true;
});

cv.addEventListener('pointermove', (e) => {
  if (pointerDown || S.measure3d) return;
  const now = performance.now();
  if (now - lastHoverTs < 45) return;
  lastHoverTs = now;
  const res = raycastAt(e.clientX, e.clientY);
  if (res && res.tag && activeHouse.PARTS[res.tag]) {
    const p = activeHouse.PARTS[res.tag];
    const r = stage.getBoundingClientRect();
    hoverTip.innerHTML = `<span class="ht-code">${esc(p.code)}</span>${esc(p.name)}`;
    hoverTip.style.left = `${e.clientX - r.left}px`;
    hoverTip.style.top = `${e.clientY - r.top}px`;
    hoverTip.hidden = false;
    cv.style.cursor = 'pointer';
  } else {
    hoverTip.hidden = true;
    cv.style.cursor = 'grab';
  }
});

cv.addEventListener('pointerleave', () => { hoverTip.hidden = true; });

addEventListener('pointerup', (e) => {
  const d = pointerDown;
  pointerDown = null;
  if (!d || e.target !== cv) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
  const res = raycastAt(e.clientX, e.clientY);
  if (S.measure3d) {
    if (res) addMeasurePoint3D(res.hit.point);
    return;
  }
  if (res && res.tag && activeHouse.PARTS[res.tag]) {
    selectPart(res.tag, [res.hit.point.x, res.hit.point.y, res.hit.point.z]);
  } else {
    selectPart(null);
  }
});

/* ---------- ผูกปุ่มควบคุมทั้งหมด ---------- */
function syncUI() {
  const meta = activeHouse.META;
  $$('[data-layer]').forEach((b) => b.setAttribute('aria-pressed', S.layers.has(b.dataset.layer)));
  $$('[data-mood]').forEach((b) => b.setAttribute('aria-pressed', !S.clay && S.mood === b.dataset.mood));
  $$('[data-v3d]').forEach((b) => b.setAttribute('aria-pressed', S.v3d === b.dataset.v3d));
  $('#t-ghost').setAttribute('aria-pressed', S.ghost);
  $('#t-flow').setAttribute('aria-pressed', S.flow);
  $('#t-grid').setAttribute('aria-pressed', S.grid);
  $('#t-clay').setAttribute('aria-pressed', S.clay);
  $('#t-measure3d').setAttribute('aria-pressed', S.measure3d);
  stage.classList.toggle('measuring-3d', S.measure3d);

  $('#r-cut').value = S.cut;
  $('#o-cut').textContent = meta.cutLevels[S.cut]?.label || 'ทั้งหลัง';
  $('#r-depth').value = S.depth;
  $('#o-depth').textContent = S.depth >= 100 ? 'ไม่ผ่า' : `${S.depth}%`;
}

$$('[data-layout]').forEach((b) => {
  b.onclick = () => setLayout(b.dataset.layout);
});

$$('[data-v3d]').forEach((btn) => {
  btn.onclick = () => {
    const m = btn.dataset.v3d;
    const maxCut = activeHouse.META.cutLevels.length - 1;
    S.v3d = m;
    if (m === 'realistic') {
      S.layers = new Set(LAYERS); S.ghost = false; S.clay = false; S.flow = false; S.cut = maxCut; S.depth = 100;
    } else if (m === 'struct') {
      S.layers = new Set(['struct']); S.ghost = false; S.clay = false; S.flow = false; S.cut = maxCut; S.grid = true;
      const sv = activeHouse.META.views['โครงสร้าง'] || [[16.5, 9.5, 17.0], [0, 2.8, 0.5]]; flyTo(sv[0], sv[1]);
    } else if (m === 'xray') {
      S.layers = new Set(LAYERS); S.ghost = true; S.flow = true; S.clay = false; S.cut = maxCut;
    } else if (m === 'cut') {
      S.layers = new Set(LAYERS); S.ghost = false; S.clay = false;
      S.cut = S.cut === 1 ? 2 : 1;
      const cv = activeHouse.META.views['ชั้น ' + S.cut]; if (cv) flyTo(cv[0], cv[1]);
    }
    apply();
    syncUI();
  };
});

$('#t-measure3d').onclick = () => {
  S.measure3d = !S.measure3d;
  if (!S.measure3d) clearMeasure3D();
  else showToast('โหมดวัดระยะ 3D: คลิก 2 จุดบนโมเดลเพื่อวัดระยะจริง');
  syncUI();
};

$$('[data-layer]').forEach((b) => {
  b.onclick = () => {
    const l = b.dataset.layer;
    S.layers.has(l) ? S.layers.delete(l) : S.layers.add(l);
    if (MEP_LAYERS.includes(l) && S.layers.has(l) && !S.ghost && S.cut >= activeHouse.META.cutLevels.length - 1) S.flow = true;
    apply();
    syncUI();
  };
});

$('#btn-struct-only').onclick = () => {
  S.layers = new Set(['struct']);
  S.ghost = false;
  S.v3d = 'struct';
  S.grid = true;
  S.cut = activeHouse.META.cutLevels.length - 1;
  apply();
  syncUI();
  const sv = activeHouse.META.views['โครงสร้าง'] || [[16.5, 9.5, 17.0], [0, 2.8, 0.5]]; flyTo(sv[0], sv[1]);
};

$$('[data-mood]').forEach((b) => { b.onclick = () => { S.mood = b.dataset.mood; S.clay = false; apply(); syncUI(); }; });
$('#t-ghost').onclick = () => { S.ghost = !S.ghost; S.v3d = S.ghost ? 'xray' : 'realistic'; apply(); syncUI(); };
$('#t-flow').onclick = () => { S.flow = !S.flow; apply(); syncUI(); };
$('#t-grid').onclick = () => { S.grid = !S.grid; apply(); syncUI(); };
$('#t-clay').onclick = () => { S.clay = !S.clay; apply(); syncUI(); };

$('#r-cut').oninput = (e) => {
  S.cut = Number(e.target.value);
  S.v3d = S.cut < activeHouse.META.cutLevels.length - 1 ? 'cut' : (S.ghost ? 'xray' : 'realistic');
  apply();
  syncUI();
};
$('#r-depth').oninput = (e) => { S.depth = Number(e.target.value); apply(); syncUI(); };

$('#reset').onclick = () => {
  const meta = activeHouse.META;
  Object.assign(S, {
    v3d: 'realistic', layers: new Set(LAYERS), ghost: false, clay: false, flow: false,
    grid: true, measure3d: false, mood: 'day', cut: meta.cutLevels.length - 1, depth: 100,
  });
  clearMeasure3D();
  selectPart(null);
  apply();
  syncUI();
  const v0 = Object.values(meta.views)[0];
  if (v0) flyTo(v0[0], v0[1]);
};

$('#fold').onclick = () => {
  const min = $('#panel').classList.toggle('min');
  $('#fold').setAttribute('aria-expanded', String(!min));
};
$('#pc-close').onclick = () => selectPart(null);

// เครื่องมือบนแถบแบบก่อสร้าง 2D
$('#bp-theme').onclick = (e) => {
  const next = bpViewer.theme === 'blueprint' ? 'paper' : 'blueprint';
  bpViewer.setTheme(next);
  e.target.textContent = next === 'blueprint' ? 'กระดาษขาว' : 'พิมพ์เขียว';
};
$('#bp-measure').onclick = (e) => {
  const on = bpViewer.toggleMeasure();
  e.target.setAttribute('aria-pressed', String(on));
  if (on) showToast('โหมดวัดระยะ 2D: คลิก 2 จุดบนแผ่นแบบเพื่อวัดระยะจริง');
};
$('#bp-zin').onclick = () => bpViewer.zoomBy(1.25);
$('#bp-zout').onclick = () => bpViewer.zoomBy(0.8);
$('#bp-zfit').onclick = () => bpViewer.resetZoom();
$('#bp-export').onclick = () => {
  bpViewer.exportSVG();
  showToast(`ส่งออกแผ่นแบบ ${bpViewer.sheetId}.svg แล้ว`);
};

// โมดอลเลือกบ้าน / ตารางโครงสร้าง / สารบัญชิ้นส่วน
$('#house-switcher').onclick = () => {
  renderHousesModal({
    houses: HOUSES,
    activeId: activeHouse.META.id,
    onSelect: (id) => { if (id !== activeHouse.META.id) { loadHouse(id); showToast('สลับเป็น ' + activeHouse.META.code + ' · ' + activeHouse.META.thaiName); } },
  });
  $('#houses-modal').hidden = false;
};

function openSchedule(tab = schTab) {
  schTab = tab;
  renderScheduleModal({
    meta: activeHouse.META,
    engineering: activeHouse.ENGINEERING,
    tab: schTab,
    onJumpPart: (partId) => focusPart(partId),
  });
  $('#schedule-modal').hidden = false;
}
$('#btn-schedule').onclick = () => openSchedule('structural');
$$('[data-schtab]').forEach((b) => { b.onclick = () => openSchedule(b.dataset.schtab); });

$('#btn-assets').onclick = () => {
  renderAssetsModal({
    parts: activeHouse.PARTS,
    layerMeta: activeHouse.LAYER_META,
    onPick3D: (partId) => focusPart(partId),
    onPick2D: (partId, sheetId) => openPartIn2D(partId, sheetId),
  });
  $('#assets-modal').hidden = false;
  $('#am-search').focus();
};

bindModalClosers();
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $$('.modal-backdrop').forEach((m) => { m.hidden = true; });
    if (S.measure3d) { S.measure3d = false; clearMeasure3D(); syncUI(); }
  }
});

/* ---------- ขนาดหน้าจอ & ลูปวาด 60fps ---------- */
function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (!w || !h) return;
  cam.aspect = w / h;
  renderer.setPixelRatio(Q.pr);
  renderer.setSize(w, h, false);
  comp.setPixelRatio(Q.pr);
  comp.setSize(w, h);
  cam.updateProjectionMatrix();
  dirty = true;
}
new ResizeObserver(resize).observe(stage);

let lastTs = performance.now();
let slowFrames = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const raw = (now - lastTs) / 1000;
  const dt = Math.min(0.05, raw);
  lastTs = now;

  if (S.layout === '2d' || stage.clientWidth < 2 || stage.clientHeight < 2) return;

  if (fly) {
    fly.k = Math.min(1, fly.k + dt / 0.85);
    const ease = 1 - Math.pow(1 - fly.k, 3);
    cam.position.lerpVectors(fly.a, fly.b, ease);
    ctl.target.lerpVectors(fly.c, fly.d, ease);
    dirty = true;
    if (fly.k >= 1) fly = null;
  }
  ctl.update();

  if (!reduceMotion && S.flow && !isSoft) {
    U.time.value += dt;
    dirty = true;
  }

  if (!dirty) return;
  dirty = false;

  U.fat.value = S.ghost ? Math.min(0.025, Math.max(0, cam.position.distanceTo(ctl.target) - 10) * 0.0012) : 0;
  comp.render();
  placeGridLabels();

  if (raw > 0.045 && raw < 0.5 && !document.hidden) slowFrames++;
  else slowFrames = Math.max(0, slowFrames - 0.5);
  if (slowFrames > 36) {
    slowFrames = 0;
    if (ao.enabled) ao.enabled = false;
    else if (Q.pr > 1) { Q.pr = Math.max(1, Q.pr - 0.35); resize(); }
  }
}

/* ---------- เริ่มต้นระบบ ---------- */
const initialHouseId = new URLSearchParams(location.search).get('house') || 'hm01';
if (isSmall) {
  $('#panel').classList.add('min');
  $('#fold').setAttribute('aria-expanded', 'false');
}

loadHouse(initialHouseId);
resize();
renderer.compile(scene, cam);
requestAnimationFrame((t) => {
  lastTs = t;
  tick(t);
  stage.classList.add('ready');
});

window.HOUSETWIN = { S, loadHouse, setLayout, focusPart, selectPart, openPartIn2D, bpViewer, cam, ctl, scene };