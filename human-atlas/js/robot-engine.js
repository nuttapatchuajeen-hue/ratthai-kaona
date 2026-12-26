/* ═══════════════════════════════════════════════════════════════════════════
   robot-engine.js — Robo-Atlas 3D Real URDF + Draco GLB + Internal Cutaway Engine
   Unitree G1 (43 DOF · 132 cm) · Unitree H1-2 (51 DOF · 179 cm) · NASA Valkyrie R5 (187 cm)
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mountRobotInternals } from './robot-internals.js?v=20261225_v8';

export async function createRobotStudio(canvas, activeClipPlanes, onProgress) {
  const report = (pct, msg) => { if (onProgress) onProgress(pct, msg); };
  report(8, 'กำลังเตรียมระบบเรนเดอร์ PBR & Draco 3D…');

  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true,
    powerPreference: 'high-performance', preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, (canvas.clientWidth || 800) / Math.max(1, canvas.clientHeight || 600), 0.03, 40);
  camera.position.set(0.46, 0.92, 3.6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.82;

  const hemiLight = new THREE.HemisphereLight(0xc2ecff, 0x0b1a2e, 0.95);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xf2f9ff, 2.0);
  keyLight.position.set(2.4, 3.6, 3.2);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38f2c8, 1.38);
  rimLight.position.set(-2.6, 2.2, -2.5);
  scene.add(rimLight);
  const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.82);
  fillLight.position.set(-2.0, 1.1, 2.2);
  scene.add(fillLight);
  const headlamp = new THREE.PointLight(0xffffff, 0.95, 5.5, 1.4);
  scene.add(headlamp);

  // Holographic Vitruvian Pedestal Floor
  const floorGroup = new THREE.Group();
  const gridHelper = new THREE.GridHelper(2.6, 26, 0x00d4ff, 0x3b6088);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.15;
  floorGroup.add(gridHelper);

  const pedDiscGeom = new THREE.CircleGeometry(0.62, 64);
  pedDiscGeom.rotateX(-Math.PI / 2);
  const pedDiscMat = new THREE.MeshBasicMaterial({ color: 0x041a2d, transparent: true, opacity: 0.44, depthWrite: false });
  const pedDisc = new THREE.Mesh(pedDiscGeom, pedDiscMat);
  pedDisc.position.y = 0.001;
  floorGroup.add(pedDisc);

  const outerRingGeom = new THREE.RingGeometry(0.602, 0.620, 96);
  outerRingGeom.rotateX(-Math.PI / 2);
  const outerRingMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false });
  const outerRing = new THREE.Mesh(outerRingGeom, outerRingMat);
  outerRing.position.y = 0.002;
  floorGroup.add(outerRing);

  const innerRingGeom = new THREE.RingGeometry(0.458, 0.466, 80);
  innerRingGeom.rotateX(-Math.PI / 2);
  const innerRingMat = new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false });
  const innerRing = new THREE.Mesh(innerRingGeom, innerRingMat);
  innerRing.position.y = 0.002;
  floorGroup.add(innerRing);

  const beatRingMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const beatRing = new THREE.Mesh(outerRingGeom, beatRingMat);
  beatRing.position.y = 0.002;
  floorGroup.add(beatRing);
  scene.add(floorGroup);

  const ringRest = { outer: new THREE.Color(0x00d4ff), opacity: 0.58 };
  let ringTint = null, ringMotion = true;
  function setPulseTint(css, still) {
    ringTint = css ? new THREE.Color(css) : null;
    ringMotion = !still;
    if (!still) return;
    outerRingMat.color.copy(ringTint || ringRest.outer);
    outerRingMat.opacity = ringRest.opacity;
    beatRingMat.opacity = 0;
  }
  function updateFloorPulse(dt, phase, spike) {
    if (!ringMotion) return;
    outerRingMat.color.lerp(ringTint || ringRest.outer, 1 - Math.exp(-dt * 6));
    outerRingMat.opacity = Math.min(1, ringRest.opacity + spike * 0.38);
    beatRingMat.color.copy(outerRingMat.color);
    beatRing.scale.setScalar(1 + phase * 0.42);
    beatRingMat.opacity = ringRest.opacity * 0.85 * Math.pow(1 - phase, 2);
  }

  // 3D Laser Slicing Frame
  const sliceFrame = new THREE.Group();
  sliceFrame.add(
    new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.54), new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })),
    new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.74, 0.54)), new THREE.LineBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.92 }))
  );
  sliceFrame.visible = false;
  scene.add(sliceFrame);

  // 175 cm Holographic Human Proportion Comparison Overlay
  const humanGhostGroup = new THREE.Group();
  humanGhostGroup.visible = false;
  const hgMat = new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.14, wireframe: true, depthWrite: false });
  const hgSolidMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide });
  const addHg = (geo, x, y, z, rx = 0, rz = 0) => {
    const m1 = new THREE.Mesh(geo, hgSolidMat), m2 = new THREE.Mesh(geo, hgMat);
    m1.position.set(x, y, z); m1.rotation.set(rx, 0, rz);
    m2.position.set(x, y, z); m2.rotation.set(rx, 0, rz);
    humanGhostGroup.add(m1, m2);
  };
  addHg(new THREE.SphereGeometry(0.10, 16, 12), 0, 1.64, 0);
  addHg(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 12), 0, 1.50, 0);
  addHg(new THREE.CapsuleGeometry(0.155, 0.30, 8, 16), 0, 1.24, 0);
  addHg(new THREE.CylinderGeometry(0.145, 0.125, 0.14, 14), 0, 0.94, 0);
  for (const s of [-1, 1]) {
    addHg(new THREE.CapsuleGeometry(0.044, 0.24, 6, 10), s * 0.22, 1.28, 0, 0, s * -0.10);
    addHg(new THREE.CapsuleGeometry(0.036, 0.24, 6, 10), s * 0.25, 0.98, 0, 0, s * -0.04);
    addHg(new THREE.CapsuleGeometry(0.072, 0.32, 8, 12), s * 0.095, 0.68, 0);
    addHg(new THREE.CapsuleGeometry(0.052, 0.34, 8, 12), s * 0.095, 0.26, 0);
    addHg(new THREE.BoxGeometry(0.088, 0.055, 0.23), s * 0.095, 0.028, 0.04);
  }
  for (const [hy, rad, op] of [[1.75, 0.32, 0.50], [1.44, 0.28, 0.26], [0.93, 0.26, 0.22]]) {
    const rg = new THREE.RingGeometry(rad - 0.004, rad, 64);
    rg.rotateX(-Math.PI / 2);
    const rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
    rm.position.y = hy;
    humanGhostGroup.add(rm);
  }
  humanGhostGroup.position.set(0.76, 0, -0.06);
  scene.add(humanGhostGroup);

  let urdfSpecs = {};
  try { const res = await fetch('models/robots/urdf-specs.json'); if (res.ok) urdfSpecs = await res.json(); } catch (_) {}

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('draco/');
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  // Outer CAD fairing ('armor') defaults to 32% translucent cutaway glass just like Skin in Bio-Atlas 3D!
  // So EVERY copper QDD/SEA motor, gear, inner bone, red/blue HV cable, and EtherCAT bus shines clearly inside!
  const systemState = {};
  window.ROBO_SYSTEMS.forEach(s => {
    systemState[s.id] = { visible: true, opacity: s.id === 'armor' ? 0.22 : 1.0 };
  });

  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  const modelCache = {};
  let currentModelId = 'g1';
  let activeRig = null;
  let renderMode = 'anatomical';
  let poseMode = 'idle';
  let explodeAmt = 0;
  let showPowerFlow = true;
  let showLidarCones = false;
  let showHumanGhost = false;
  let headlampOn = true;
  let selectedKey = null, hoveredKey = null, isolateId = null, dimOthers = false;
  let focusSysIds = null;
  let focusColor = new THREE.Color('#38f2c8');
  const hiddenKeys = new Set();

  async function loadModel(modelId) {
    const info = window.ROBO_MODELS[modelId];
    if (!info) throw new Error('Unknown robot model: ' + modelId);
    if (modelCache[modelId]) return activateRig(modelId);
    report(22, `กำลังโหลดโมเดล URDF จริง: ${info.nameTh}…`);
    const gltf = await new Promise((resolve, reject) => {
      gltfLoader.load(info.glb, resolve, xhr => {
        if (xhr.total) report(22 + Math.round((xhr.loaded / xhr.total) * 62), `กำลังโหลด ${info.nameTh} (${Math.round((xhr.loaded / xhr.total) * 100)}%)…`);
      }, reject);
    });
    report(86, `กำลังติดตั้งข้อต่อมอเตอร์ สายไฟฟ้า และระบบภายใน (${info.nameTh})…`);

    const root = new THREE.Group();
    root.name = 'rig_' + modelId;
    const glbScene = gltf.scene;
    root.add(glbScene);

    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(glbScene);
    const heightM = Math.max(0.5, box.max.y - box.min.y);
    const center = new THREE.Vector3();
    box.getCenter(center);
    glbScene.position.set(-center.x, -box.min.y, -center.z);
    root.updateMatrixWorld(true);

    const rig = {
      id: modelId, root, glbScene, heightM,
      parts: [], urdfMeshCount: 0, joints: {}, systemParts: {}, centerY: heightM * 0.52
    };
    window.ROBO_SYSTEMS.forEach(s => { rig.systemParts[s.id] = []; });

    const spec = urdfSpecs[modelId] || { joints: {}, links: {} };
    const midPoint = new THREE.Vector3(0, heightM * 0.55, 0);

    glbScene.traverse(obj => {
      if (obj.name && obj.name.startsWith('joint__')) {
        const jName = obj.name.slice(7);
        const jSpec = spec.joints?.[jName];
        if (jSpec) {
          const ax = jSpec.axis || [0, 0, 1];
          const axisVec = new THREE.Vector3(ax[0], ax[2], -ax[1]).normalize();
          if (axisVec.lengthSq() < 0.001) axisVec.set(0, 1, 0);
          rig.joints[jName] = {
            name: jName, node: obj, baseQuat: obj.quaternion.clone(), axis: axisVec,
            lower: jSpec.lower ?? -1.5, upper: jSpec.upper ?? 1.5,
            effort: jSpec.effort, velocity: jSpec.velocity, motor: jSpec.motor, child: jSpec.child
          };
        }
      }
      if (obj.isMesh) {
        let linkName = obj.name || 'torso_link';
        const m = linkName.match(/^mesh__(.+?)__\d+$/);
        if (m) linkName = m[1];
        else if (obj.parent && obj.parent.name.startsWith('link__')) linkName = obj.parent.name.slice(6);

        const mapped = window.mapUrdfLinkToPart(linkName);
        const ln = linkName.toLowerCase();
        // Hands, logo, and foot soles stay solid under their own systems; all outer body/limb CAD cowls belong to 'armor' cutaway shell!
        const isSolidExterior = /hand|palm|thumb|index|middle|ring|pinky|finger|foot|ankle_roll|logo/.test(ln);
        const effSys = isSolidExterior ? mapped.system : 'armor';

        if (Array.isArray(obj.material)) obj.material = obj.material.map(mt => mt.clone());
        else if (obj.material) obj.material = obj.material.clone();
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (mat) {
          mat.transparent = true;
          mat.clippingPlanes = activeClipPlanes;
          mat.clipShadows = true;
          mat.needsUpdate = true;
        }

        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        const dirW = wp.clone().sub(midPoint);
        if (dirW.lengthSq() < 0.002) dirW.set(0, 0.2, 0.4);
        dirW.normalize().multiplyScalar(0.34);

        let jointInfo = null;
        for (const [jn, jd] of Object.entries(spec.joints || {})) {
          if (jd.child === linkName) { jointInfo = { name: jn, ...jd }; break; }
        }
        const linkMass = spec.links?.[linkName]?.mass ?? null;

        obj.userData = {
          structId: mapped.partId, zaName: linkName, system: effSys,
          urdfLink: linkName, urdfMass: linkMass, urdfJoint: jointInfo,
          isInternal: false, isShell: effSys === 'armor',
          basePos: obj.position.clone(), explodeWorldDir: dirW,
          origMat: mat,
          origColor: mat && mat.color ? mat.color.clone() : new THREE.Color(0x99aabb),
          origEmissive: mat && mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
          origEmissiveInt: mat ? (mat.emissiveIntensity ?? 0) : 0,
          origRoughness: mat ? (mat.roughness ?? 0.32) : 0.32,
          origMetalness: mat ? (mat.metalness ?? 0.55) : 0.55
        };
        rig.parts.push(obj);
        rig.urdfMeshCount++;
      }
    });

    // Mount precision internal copper joint actuators, full-body 4-wire electrical harness, battery cells, AI PCB, cooling & LiDAR!
    const internals = mountRobotInternals(modelId, heightM, rig);
    root.add(internals);

    rig.parts.forEach(mesh => {
      const s = mesh.userData.system;
      if (rig.systemParts[s]) rig.systemParts[s].push(mesh);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach(mt => {
        if (!mt) return;
        mt.clippingPlanes = activeClipPlanes;
        if (!mesh.userData.origColor && mt.color) mesh.userData.origColor = mt.color.clone();
        if (!mesh.userData.origEmissive && mt.emissive) mesh.userData.origEmissive = mt.emissive.clone();
        if (mesh.userData.origEmissiveInt == null) mesh.userData.origEmissiveInt = mt.emissiveIntensity ?? 0;
      });
    });

    modelCache[modelId] = rig;
    activateRig(modelId);
    report(100, 'พร้อมใช้งาน!');
    return rig;
  }

  function activateRig(modelId) {
    currentModelId = modelId;
    Object.values(modelCache).forEach(r => { r.root.visible = (r.id === modelId); });
    activeRig = modelCache[modelId];
    if (!stageRoot.children.includes(activeRig.root)) stageRoot.add(activeRig.root);
    activeRig.root.visible = true;
    hiddenKeys.clear();
    applyVisuals();
    return activeRig;
  }

  const tmpColor = new THREE.Color();
  function applyVisuals() {
    if (!activeRig) return;
    const isXray = renderMode === 'xray';
    const isWire = renderMode === 'wireframe';

    for (const mesh of activeRig.parts) {
      const u = mesh.userData;
      const sysCfg = systemState[u.system] || { visible: true, opacity: 1 };
      const key = u.zaName || u.structId;

      if (hiddenKeys.has(key) || !sysCfg.visible) { mesh.visible = false; continue; }
      if (isolateId && u.structId !== isolateId && key !== isolateId) { mesh.visible = false; continue; }
      mesh.visible = true;

      const isSel = selectedKey && (key === selectedKey || u.structId === selectedKey);
      const isHov = hoveredKey && (key === hoveredKey);
      const isFocusedSys = focusSysIds && focusSysIds.includes(u.system);
      const dimByFocus = focusSysIds && !isFocusedSys;
      const dimBySel = dimOthers && selectedKey && !isSel;

      let targetOp = sysCfg.opacity;
      if (isXray) targetOp = u.isInternal ? Math.min(0.96, targetOp) : Math.min(0.16, targetOp * 0.45);
      if (dimByFocus) targetOp *= 0.14;
      else if (dimBySel) targetOp *= 0.16;
      if (isSel || isHov) targetOp = Math.max(targetOp, u.isShell ? 0.34 : 0.96);

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const sysColorHex = window.ROBO_SYS_MAP[u.system]?.color || '#38f2c8';

      for (const mt of mats) {
        if (!mt) continue;
        mt.wireframe = isWire;
        mt.opacity = Math.max(0.04, Math.min(1, targetOp));
        mt.transparent = mt.opacity < 0.98 || isXray;
        // Internal motors/cables ALWAYS write depth cleanly; translucent outer shell never blocks internal visibility!
        mt.depthWrite = u.isInternal ? true : (mt.opacity > 0.86 && !isXray);
        if (u.isShell && 'roughness' in mt) {
          const isGlass = mt.opacity < 0.85 || isXray;
          mt.roughness = isGlass ? 0.08 : (u.origRoughness ?? 0.32);
          mt.metalness = isGlass ? 0.30 : (u.origMetalness ?? 0.55);
        }
        mesh.renderOrder = u.isShell && mt.opacity < 0.86 ? 2 : 0;

        if (mt.emissive) {
          if (isSel) { mt.emissive.set(sysColorHex); mt.emissiveIntensity = u.isShell ? 0.26 : 0.76; }
          else if (isHov) { mt.emissive.set('#38f2c8'); mt.emissiveIntensity = u.isShell ? 0.20 : 0.55; }
          else if (isFocusedSys) { mt.emissive.copy(focusColor); mt.emissiveIntensity = 0.56; }
          else if (isXray) { mt.emissive.set(sysColorHex); mt.emissiveIntensity = u.isInternal ? 0.95 : 0.28; }
          else { mt.emissive.copy(u.origEmissive || tmpColor.set(0x000000)); mt.emissiveIntensity = u.origEmissiveInt || 0; }
        }
      }
    }

    if (activeRig.pulseEntries) {
      for (const pe of activeRig.pulseEntries) {
        pe.mesh.visible = showPowerFlow && !!systemState[pe.sys]?.visible;
      }
    }
    if (activeRig.scanDisc) activeRig.scanDisc.visible = showLidarCones && systemState.sensors.visible;
    humanGhostGroup.visible = showHumanGhost;
  }

  const qTmp = new THREE.Quaternion();
  const invParentQuat = new THREE.Quaternion();
  const tmpExp = new THREE.Vector3();
  let animClock = 0;

  function setJointAngle(jObj, rad) {
    const clamped = Math.max(jObj.lower ?? -2.5, Math.min(jObj.upper ?? 2.5, rad));
    qTmp.setFromAxisAngle(jObj.axis, clamped);
    jObj.node.quaternion.copy(jObj.baseQuat).multiply(qTmp);
  }

  function applyPoseAndExplode(dt, hz, isPlaying) {
    if (!activeRig) return;
    const rateScale = Math.max(0.25, hz / 60);
    if (isPlaying) animClock += dt * rateScale;
    const t = animClock;
    const isVal = activeRig.id === 'valkyrie';
    const isH1  = activeRig.id === 'h1';

    for (const [jName, jObj] of Object.entries(activeRig.joints)) {
      const n = jName.toLowerCase();
      let angle = 0;
      const isLeft = n.includes('left');
      const sign = isLeft ? 1 : -1;

      if (poseMode === 'tpose') {
        if (isVal) {
          if (n.includes('shoulderroll')) angle = 0;
          else if (n.includes('elbowpitch')) angle = 0;
        } else {
          if (n.includes('shoulder_roll')) angle = sign * 1.38;
          else if (n.includes('elbow')) angle = 1.35;
        }
      } else if (poseMode === 'walk') {
        const phase = t * 3.8 + (isLeft ? 0 : Math.PI);
        const s = Math.sin(phase), c = Math.cos(phase);
        if (n.includes('hip_pitch') || n.includes('hippitch')) angle = s * 0.34 - 0.06;
        else if (n.includes('knee')) angle = Math.max(0.05, (c * 0.5 + 0.5) * 0.65);
        else if (n.includes('ankle_pitch') || n.includes('anklepitch')) angle = -s * 0.18 - 0.05;
        else if (n.includes('shoulder_roll') || n.includes('shoulderroll')) angle = isVal ? -sign * 1.24 : sign * 0.14;
        else if (n.includes('shoulder_pitch') || n.includes('shoulderpitch')) angle = -s * 0.30;
        else if (n.includes('elbow')) angle = isVal ? -sign * (0.38 + Math.max(0, -s) * 0.25) : (0.95 - Math.max(0, -s) * 0.32);
        else if (n.includes('waist_yaw') || n.includes('torsoyaw') || n === 'torso_joint') angle = Math.sin(t * 3.8) * 0.07;
        else if (n.includes('neckyaw')) angle = Math.sin(t * 1.1) * 0.12;
      } else {
        if (n.includes('shoulder_roll') || n.includes('shoulderroll')) angle = isVal ? -sign * 1.26 : sign * (isH1 ? 0.14 : 0.18);
        else if (n.includes('elbow')) angle = isVal ? (-sign * 0.28 + Math.sin(t * 1.2) * 0.02 * sign) : ((isH1 ? 1.12 : 1.04) + Math.sin(t * 1.2) * 0.03);
        else if (n.includes('shoulder_pitch') || n.includes('shoulderpitch')) angle = (isVal ? 0.10 : 0.08) + Math.sin(t * 1.2 + (isLeft ? 0 : 0.8)) * 0.03;
        else if (n.includes('waist_pitch') || n.includes('torsopitch')) angle = Math.sin(t * 1.5) * 0.02;
        else if (n.includes('neckyaw') || n.includes('waist_yaw')) angle = Math.sin(t * 0.7) * 0.05;
        else if (n.includes('thumb') || n.includes('index') || n.includes('middle')) angle = (Math.sin(t * 1.8) * 0.5 + 0.5) * 0.18;
      }
      setJointAngle(jObj, angle);
    }

    for (const mesh of activeRig.parts) {
      const u = mesh.userData;
      if (explodeAmt <= 0.001) mesh.position.copy(u.basePos);
      else if (u.isInternal && u.explodeVec) mesh.position.copy(u.basePos).addScaledVector(u.explodeVec, explodeAmt);
      else if (u.explodeWorldDir && mesh.parent) {
        mesh.parent.getWorldQuaternion(invParentQuat).invert();
        tmpExp.copy(u.explodeWorldDir).applyQuaternion(invParentQuat);
        mesh.position.copy(u.basePos).addScaledVector(tmpExp, explodeAmt);
      }
    }

    const beatPeriod = 60 / Math.max(20, hz);
    const beatPhase = (t / beatPeriod) % 1;
    const pulseSpike = Math.exp(-Math.pow((beatPhase - 0.12) / 0.08, 2));

    if (activeRig.coreRing && activeRig.coreRing.material) {
      activeRig.coreRing.scale.setScalar(1 + pulseSpike * 0.08);
      if (activeRig.coreRing.material.emissiveIntensity !== undefined) activeRig.coreRing.material.emissiveIntensity = 1.0 + pulseSpike * 1.3;
    }
    if (activeRig.fans && isPlaying) {
      const fanSpeed = 5.5 + (hz / 160) * 14.0;
      activeRig.fans.forEach((f, idx) => { f.rotation.z += dt * fanSpeed * (idx ? -1 : 1); });
    }
    if (activeRig.motorRotors && isPlaying) {
      const spinSpd = (poseMode === 'walk' ? 3.2 : 0.8) * rateScale;
      activeRig.motorRotors.forEach((mr, idx) => { mr.rotor.rotation.y += dt * spinSpd * (idx % 2 ? 1 : -1); });
    }
    if (activeRig.lidarGrp && isPlaying) activeRig.lidarGrp.rotation.y += dt * (2.2 + rateScale * 1.2);

    // Animate bidirectional power (OUT) & encoder/neural telemetry (IN) pulse beads along EVERY limb's real wires!
    if (activeRig.pulseEntries && showPowerFlow && isPlaying) {
      for (const pe of activeRig.pulseEntries) {
        pe.t = (pe.t + dt * pe.speed * rateScale * pe.dir + 1) % 1;
        pe.curve.getPoint(pe.t, pe.mesh.position);
      }
    }

    updateFloorPulse(dt, beatPhase, pulseSpike);
    return { beatPhase, pulseSpike };
  }

  let faultState = { on: false, id: 'thermal', progress: 0 };
  const FAULT_COLORS = {
    thermal:  [new THREE.Color('#f97316'), new THREE.Color('#ef4444')],
    jitter:   [new THREE.Color('#a855f7'), new THREE.Color('#38bdf8')],
    sag:      [new THREE.Color('#facc15'), new THREE.Color('#fb7185')],
    overload: [new THREE.Color('#ec4899'), new THREE.Color('#f43f5e')]
  };
  function setFaultVisual(on, id, progress) {
    faultState = { on, id, progress };
    if (!activeRig || !activeRig.faultParticles) return;
    const fp = activeRig.faultParticles;
    fp.points.visible = !!on;
    if (!on) return;
    const [cA, cB] = FAULT_COLORS[id] || FAULT_COLORS.thermal;
    const pos = fp.posAttr.array, col = fp.colAttr.array;
    const p = Math.max(0.05, progress / 100), routes = activeRig.powerRoutes;
    for (let i = 0; i < 120; i++) {
      const r = routes[i % routes.length], frac = ((i / 30) % 1) * p;
      const pt = r.getPoint(Math.min(0.99, frac)), jit = id === 'jitter' ? 0.032 : 0.015;
      pos[i * 3] = pt.x + Math.sin(animClock * 9 + i) * jit;
      pos[i * 3 + 1] = pt.y + Math.cos(animClock * 8 + i) * jit;
      pos[i * 3 + 2] = pt.z + Math.sin(animClock * 7 + i * 2) * jit;
      const cc = cA.clone().lerp(cB, frac);
      col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    }
    fp.posAttr.needsUpdate = true; fp.colAttr.needsUpdate = true;
  }

  function setThemeLights(theme) {
    const light = theme === 'aurora';
    hemiLight.intensity = light ? 1.25 : 0.95;
    keyLight.intensity = light ? 1.60 : 2.0;
    rimLight.intensity = light ? 0.65 : 1.38;
    pedDiscMat.color.setHex(light ? 0xdbeafe : 0x041a2d);
    pedDiscMat.opacity = light ? 0.55 : 0.44;
    outerRingMat.color.setHex(light ? 0x0284c7 : 0x00d4ff);
    ringRest.outer.setHex(light ? 0x0284c7 : 0x00d4ff);
    innerRingMat.color.setHex(light ? 0x0ea5e9 : 0x38f2c8);
    gridHelper.material.opacity = light ? 0.22 : 0.15;
  }

  function getWorldCenter(partId, zaName) {
    if (!activeRig) return { center: new THREE.Vector3(0, 0.8, 0), radius: 0.4 };
    const box = new THREE.Box3();
    let count = 0;
    for (const m of activeRig.parts) {
      if (!m.visible) continue;
      if ((zaName && m.userData.zaName === zaName) || (!zaName && m.userData.structId === partId)) { box.expandByObject(m); count++; }
    }
    if (!count) for (const m of activeRig.parts) if (m.userData.structId === partId) { box.expandByObject(m); count++; }
    if (!count) return { center: new THREE.Vector3(0, activeRig.heightM * 0.55, 0), radius: 0.25 };
    const c = new THREE.Vector3(), s = new THREE.Sphere();
    box.getCenter(c); box.getBoundingSphere(s);
    return { center: c, radius: Math.max(0.05, s.radius) };
  }

  function getSystemPoint(sysId) {
    if (!activeRig) return new THREE.Vector3(0, 0.9, 0);
    const list = activeRig.systemParts[sysId] || [], vis = list.filter(m => m.visible), pick = vis.length ? vis : list;
    if (pick.length) { const box = new THREE.Box3(); pick.forEach(m => box.expandByObject(m)); const c = new THREE.Vector3(); box.getCenter(c); return c; }
    return new THREE.Vector3(0, activeRig.heightM * 0.6, 0);
  }

  await loadModel('g1');

  return {
    THREE, renderer, scene, camera, sliceFrame, urdfSpecs, loadModel,
    getActiveRig: () => activeRig, getModelId: () => currentModelId,
    getHeightM: () => activeRig ? activeRig.heightM : 1.32,
    getPickables: () => activeRig ? activeRig.parts.filter(m => m.visible) : [],
    setSystemVisible: (id, vis) => { if (systemState[id]) { systemState[id].visible = !!vis; applyVisuals(); } },
    getSystemVisible: id => !!systemState[id]?.visible,
    setSystemOpacity: (id, pct) => { if (systemState[id]) { systemState[id].opacity = Math.max(0.05, Math.min(1, pct / 100)); applyVisuals(); } },
    getSystemOpacity: id => Math.round((systemState[id]?.opacity ?? 1) * 100),
    setRenderMode: m => { renderMode = m; applyVisuals(); },
    setPoseMode: m => { poseMode = m; },
    setExplode: pct => { explodeAmt = Math.max(0, Math.min(1, pct / 100)); },
    setPowerFlow: v => { showPowerFlow = !!v; applyVisuals(); },
    setLidarCones: v => { showLidarCones = !!v; applyVisuals(); },
    setHumanGhost: v => { showHumanGhost = !!v; applyVisuals(); },
    setHeadlamp: v => { headlampOn = !!v; headlamp.intensity = headlampOn ? 0.95 : 0; },
    setSelection: (key, hov) => { selectedKey = key; hoveredKey = hov; applyVisuals(); },
    setIsolate: id => { isolateId = id; applyVisuals(); },
    setDimOthers: v => { dimOthers = !!v; applyVisuals(); },
    setSystemFocus: (ids, css) => { focusSysIds = ids; if (css) focusColor.set(css); applyVisuals(); },
    hidePart: key => { hiddenKeys.add(key); applyVisuals(); },
    unhidePart: key => { hiddenKeys.delete(key); applyVisuals(); },
    unhideAll: () => { hiddenKeys.clear(); applyVisuals(); },
    getHiddenCount: () => hiddenKeys.size,
    setFaultVisual, setPulseTint, setThemeLights, getWorldCenter, getSystemPoint, refreshVisuals: applyVisuals,
    step(dt, hz, isPlaying) {
      headlamp.position.copy(camera.position);
      const pulse = applyPoseAndExplode(dt, hz, isPlaying);
      if (faultState.on) setFaultVisual(true, faultState.id, faultState.progress);
      renderer.render(scene, camera);
      return pulse;
    }
  };
}
