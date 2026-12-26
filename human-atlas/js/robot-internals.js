/* ═══════════════════════════════════════════════════════════════════════════
   robot-internals.js — Industrial CAD Joint Actuators, Shielded Cable Looms,
   Milled Battery Pack, Finned Compute Heatsink & Optical Sensor Internals
   Constructed along each robot's official URDF link/joint hierarchy.

   Restyling? Keep isSensorFrame(), DRUM_LAYOUT, VALKYRIE_THIGH_PATH, HEAD_FRAME_PATH and the
   chest-top / backpack / sensor-frame placement in mountRobotInternals(). They were measured from
   the real meshes; without them black rods run through the neck and the motors cut through each other.
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

function makeMaterials() {
  return {
    anodized: new THREE.MeshStandardMaterial({ color: 0x1e2530, metalness: 0.84, roughness: 0.30, transparent: true }),
    steel:    new THREE.MeshStandardMaterial({ color: 0x8b98a9, metalness: 0.92, roughness: 0.24, transparent: true }),
    copper:   new THREE.MeshStandardMaterial({ color: 0xa86432, emissive: 0x3b1f0b, emissiveIntensity: 0.14, metalness: 0.86, roughness: 0.28, transparent: true }),
    seaBrass: new THREE.MeshStandardMaterial({ color: 0xb08a42, emissive: 0x33240a, emissiveIntensity: 0.12, metalness: 0.88, roughness: 0.24, transparent: true }),
    encoder:  new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x14b8a6, emissiveIntensity: 0.42, metalness: 0.45, roughness: 0.26, transparent: true }),
    bone:     new THREE.MeshStandardMaterial({ color: 0x283240, metalness: 0.80, roughness: 0.36, transparent: true }),
    // Industrial matte shielded cable jackets (restrained realism — not neon plastic)
    hvPos:    new THREE.MeshStandardMaterial({ color: 0x8f2d2d, emissive: 0x2b0b0b, emissiveIntensity: 0.18, metalness: 0.18, roughness: 0.56, transparent: true }),
    hvNeg:    new THREE.MeshStandardMaterial({ color: 0x243b5e, emissive: 0x0a1526, emissiveIntensity: 0.15, metalness: 0.18, roughness: 0.58, transparent: true }),
    dataBus:  new THREE.MeshStandardMaterial({ color: 0x4c4575, emissive: 0x1a1536, emissiveIntensity: 0.20, metalness: 0.22, roughness: 0.52, transparent: true }),
    optic:    new THREE.MeshStandardMaterial({ color: 0x1f6e7d, emissive: 0x0a2e38, emissiveIntensity: 0.25, metalness: 0.25, roughness: 0.45, transparent: true }),
    clamp:    new THREE.MeshStandardMaterial({ color: 0x12161d, metalness: 0.35, roughness: 0.65, transparent: true }),
    heatsink: new THREE.MeshStandardMaterial({ color: 0x232b36, metalness: 0.82, roughness: 0.32, transparent: true }),
    pcb:      new THREE.MeshStandardMaterial({ color: 0x123028, metalness: 0.40, roughness: 0.46, transparent: true }),
    batCase:  new THREE.MeshStandardMaterial({ color: 0x202733, metalness: 0.72, roughness: 0.38, transparent: true }),
    batRib:   new THREE.MeshStandardMaterial({ color: 0x7a2434, emissive: 0x2a0912, emissiveIntensity: 0.18, metalness: 0.55, roughness: 0.36, transparent: true }),
    coolPipe: new THREE.MeshStandardMaterial({ color: 0x477796, emissive: 0x0e2a3d, emissiveIntensity: 0.20, metalness: 0.78, roughness: 0.28, transparent: true }),
    sensorAu: new THREE.MeshStandardMaterial({ color: 0xb8963c, emissive: 0x2e2208, emissiveIntensity: 0.16, metalness: 0.84, roughness: 0.24, transparent: true })
  };
}

// Multi-axis joints put 2-3 URDF joints on (almost) the same point, so full-size drums would cut through each other.
// Slide each drum along its OWN rotation axis (kinematically neutral) and/or shrink it.
// [joint pattern, slide in metres, size of the slim drum below]; slide is + forward / + up / + outward from the body.
const DRUM_LAYOUT = {
  g1: [
    [/waist_pitch/, 0, 0.9], [/waist_roll/, 0.021, 0.9], [/ankle_roll/, 0.025, 1]
  ],
  h1: [
    [/hip_pitch/, 0, 0.96], [/hip_roll/, -0.049, 0.84], [/ankle_roll/, 0.043, 1], [/wrist_yaw/, 0.032, 1]
  ],
  valkyrie: [
    [/^torsoYaw/, -0.042, 1], [/^torsoPitch/, 0, 0.57], [/^torsoRoll/, -0.038, 0.81],
    [/HipYaw/, 0.047, 1], [/HipRoll/, 0, 0.69], [/HipPitch/, 0, 0.87],
    [/AnklePitch/, 0, 0.6], [/AnkleRoll/, 0.036, 0.6],
    [/ShoulderPitch/, 0.160, 1], [/ShoulderRoll/, 0, 0.96], [/ShoulderYaw/, 0.054, 1],
    [/ForearmYaw/, 0.046, 1], [/WristRoll/, 0, 0.72], [/WristPitch/, 0.021, 0.72]
  ]
};

function placeDrum(modelId, jObj, group) {
  const rule = (DRUM_LAYOUT[modelId] || []).find(r => r[0].test(jObj.name));
  if (!rule) return;
  const dir = jObj.axis.clone().normalize();
  const lateral = Math.abs(dir.z) > 0.7;
  const want = lateral ? (/^right/i.test(jObj.name) ? 1 : -1) : 1;   // link frame: +Z is the robot's right
  if ((lateral ? dir.z : dir.x + dir.y) * want < 0) dir.negate();
  group.position.addScaledVector(dir, rule[1]);
  group.scale.setScalar(rule[2]);
}

// Smooth CNC-machined QDD PMSM / NASA SEA actuator drum (high-segment cylinders, zero blocky boxes)
function buildActuatorAssembly(jObj, sc, isValkyrie, mats, regMesh) {
  const grp = new THREE.Group();
  grp.name = 'act_drum__' + jObj.name;
  const eff = jObj.effort || 40;
  // Compactly proportioned so every actuator stays cleanly inside its real URDF housing
  const radius = (eff >= 110 ? 0.034 : eff >= 45 ? 0.025 : 0.017) * sc;
  const thick  = (eff >= 110 ? 0.028 : eff >= 45 ? 0.021 : 0.014) * sc;

  const partMap = window.mapUrdfLinkToPart(jObj.child || jObj.name);
  const label = `${jObj.motor || (isValkyrie ? 'NASA SEA' : 'PMSM QDD')} · ${jObj.name}`;
  const exp = new THREE.Vector3(0, 0, 0.12 * sc);

  const addM = (geo, mat, pos, rot, sys = 'actuator', pid = partMap.partId, lbl = label) => {
    const m = new THREE.Mesh(geo, mat.clone());
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    regMesh(m, pid, sys, lbl, exp, { urdfJoint: jObj });
    grp.add(m);
    return m;
  };

  // Machined outer stator end-bells
  addM(new THREE.CylinderGeometry(radius, radius, thick * 0.28, 28), mats.anodized, [0, thick * 0.36, 0]);
  addM(new THREE.CylinderGeometry(radius, radius, thick * 0.28, 28), mats.anodized, [0, -thick * 0.36, 0]);

  // Smooth brushed-copper stator winding core + subtle radial stator groove rings
  addM(new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, thick * 0.44, 28), mats.copper, [0, 0, 0]);
  addM(new THREE.TorusGeometry(radius * 0.90, radius * 0.045, 8, 28), mats.steel, [0, thick * 0.20, 0], [Math.PI / 2, 0, 0]);
  addM(new THREE.TorusGeometry(radius * 0.90, radius * 0.045, 8, 28), mats.steel, [0, -thick * 0.20, 0], [Math.PI / 2, 0, 0]);

  // Hardened steel planetary output carrier + hollow bore
  const rotorGrp = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, thick * 1.06, 20), mats.steel.clone());
  regMesh(hub, partMap.partId, 'actuator', label, exp, { urdfJoint: jObj });
  rotorGrp.add(hub);
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.20, radius * 0.20, thick * 1.10, 14), mats.anodized.clone());
  regMesh(bore, partMap.partId, 'actuator', label, exp, { urdfJoint: jObj });
  rotorGrp.add(bore);
  grp.add(rotorGrp);

  // Fine encoder hairline ring
  addM(new THREE.TorusGeometry(radius * 0.72, radius * 0.032, 8, 28), mats.encoder, [0, thick * 0.51, 0], [Math.PI / 2, 0, 0], 'sensors', 'ft_tactile_sensors', `Dual Encoder · ${jObj.name}`);

  // NASA Valkyrie titanium Series Elastic spiral spring ring
  if (isValkyrie && eff >= 45) {
    addM(new THREE.TorusGeometry(radius * 0.64, radius * 0.058, 8, 28), mats.seaBrass, [0, -thick * 0.51, 0], [Math.PI / 2, 0, 0], 'actuator', partMap.partId, `Series Elastic Spring · ${jObj.name}`);
  }

  grp.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(UP, jObj.axis.clone().normalize()));
  return { group: grp, rotor: rotorGrp };
}

// Valkyrie's thigh shell sits outboard of the straight hip-to-knee line, so a straight strut would hang in mid-air.
// Centre line of that shell, measured from the mesh: [forward x, y, outward] in metres from the hip-pitch joint.
const VALKYRIE_THIGH_PATH = [
  [0, 0, 0], [0, -0.012, 0.055], [0.012, -0.060, 0.100], [0.025, -0.140, 0.115],
  [0.030, -0.240, 0.105], [0.025, -0.330, 0.080], [0.010, -0.400, 0.046]
];

// Shielded industrial cable loom + inner structural strut strictly inside limb bones
// (viaPts: curved centre line for a limb whose shell does not follow the straight joint-to-joint line)
function buildSegmentWiringAndBone(linkNode, childPos, sc, linkName, mats, regMesh, pulseEntries, viaPts = null) {
  const len = childPos.length();
  if (len < 0.042) return;
  const dir = childPos.clone().normalize();
  const ref = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const sideA = new THREE.Vector3().crossVectors(dir, ref).normalize();
  const sideB = new THREE.Vector3().crossVectors(dir, sideA).normalize();

  const isLeg = /hip|knee|ankle|leg|thigh|shin/i.test(linkName);
  const isArm = /shoulder|elbow|forearm|wrist|arm/i.test(linkName);
  const rBone = (isLeg ? 0.012 : isArm ? 0.0085 : 0.014) * sc;
  const rWire = (isLeg ? 0.0029 : 0.0022) * sc;
  const off   = rBone + rWire * 1.35;
  const mid   = childPos.clone().multiplyScalar(0.5);
  const qDir  = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const partMap = window.mapUrdfLinkToPart(linkName);
  const exp = sideA.clone().multiplyScalar(0.08 * sc);

  // Dark titanium inner frame rod
  const spine = viaPts ? new THREE.CatmullRomCurve3([...viaPts, childPos.clone()]) : null;
  const boneMesh = new THREE.Mesh(
    spine ? new THREE.TubeGeometry(spine, 40, rBone * 0.92, 12, false)
          : new THREE.CylinderGeometry(rBone * 0.86, rBone, len * 0.86, 12),
    mats.bone.clone());
  if (!spine) {
    boneMesh.position.copy(mid);
    boneMesh.quaternion.copy(qDir);
  }
  regMesh(boneMesh, partMap.partId, 'chassis', `โครงแกนใน · ${linkName}`, exp);
  linkNode.add(boneMesh);

  const makeCurve = (oA, oB) => {
    if (spine) {
      // Follow the curved rod; offsets stay perpendicular to it (front/back and across)
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const u = k / 12, tan = spine.getTangentAt(u);
        const across = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(1, 0, 0)).normalize();
        const front = new THREE.Vector3().crossVectors(across, tan).normalize();
        const e = k === 0 || k === 12 ? 0.45 : 1;
        pts.push(spine.getPointAt(u).addScaledVector(front, oA * e).addScaledVector(across, oB * e));
      }
      return new THREE.CatmullRomCurve3(pts);
    }
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3().addScaledVector(sideA, oA * 0.45).addScaledVector(sideB, oB * 0.45),
      childPos.clone().multiplyScalar(0.20).addScaledVector(sideA, oA).addScaledVector(sideB, oB),
      childPos.clone().multiplyScalar(0.50).addScaledVector(sideA, oA).addScaledVector(sideB, oB),
      childPos.clone().multiplyScalar(0.80).addScaledVector(sideA, oA).addScaledVector(sideB, oB),
      childPos.clone().addScaledVector(sideA, oA * 0.45).addScaledVector(sideB, oB * 0.45)
    ]);
  };
  const tubeSeg = spine ? 36 : 16;

  const cHvPos = makeCurve(off, rWire * 0.95);
  const cHvNeg = makeCurve(off, -rWire * 0.95);
  const cData  = makeCurve(-off, rWire * 0.85);
  const cOpt   = makeCurve(-off, -rWire * 0.85);

  linkNode.add(
    regMesh(new THREE.Mesh(new THREE.TubeGeometry(cHvPos, tubeSeg, rWire, 7, false), mats.hvPos.clone()), 'hv_power_bus', 'power', `สายไฟแรงดันสูง DC+ · ${linkName}`, exp),
    regMesh(new THREE.Mesh(new THREE.TubeGeometry(cHvNeg, tubeSeg, rWire * 0.92, 7, false), mats.hvNeg.clone()), 'hv_power_bus', 'power', `สายกราวด์ GND · ${linkName}`, exp),
    regMesh(new THREE.Mesh(new THREE.TubeGeometry(cData, tubeSeg, rWire * 0.86, 7, false), mats.dataBus.clone()), 'comms_ethercat_hub', 'comms', `สายสื่อสาร EtherCAT · ${linkName}`, exp),
    regMesh(new THREE.Mesh(new THREE.TubeGeometry(cOpt, tubeSeg, rWire * 0.76, 7, false), mats.optic.clone()), 'neural_spine_bus', 'neural', `สายสัญญาณ Encoder · ${linkName}`, exp)
  );

  // Subtle matte cable-tie sleeves
  const clampCount = len > 0.24 ? 2 : 1;
  for (let k = 1; k <= clampCount; k++) {
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(off + rWire * 0.4, rWire * 0.45, 6, 16), mats.clamp.clone());
    const frac = k / (clampCount + 1);
    if (spine) {
      clamp.position.copy(spine.getPointAt(frac));
      clamp.quaternion.setFromUnitVectors(UP, spine.getTangentAt(frac));
    } else {
      clamp.position.copy(childPos).multiplyScalar(frac);
      clamp.quaternion.copy(qDir);
    }
    clamp.rotateX(Math.PI / 2);
    regMesh(clamp, 'hv_power_bus', 'power', `ปลอกรัดสาย · ${linkName}`, exp);
    linkNode.add(clamp);
  }

  // Fine micro telemetry pulses (clean crisp pinpoint scale)
  const pGeo = new THREE.SphereGeometry(rWire * 1.45, 7, 7);
  const pOut = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88 });
  const pIn  = new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.82 });
  const bOut = new THREE.Mesh(pGeo, pOut);
  const bIn  = new THREE.Mesh(pGeo, pIn);
  linkNode.add(bOut, bIn);
  pulseEntries.push(
    { mesh: bOut, curve: cHvPos, t: Math.random(), speed: 0.45, dir: 1, sys: 'power' },
    { mesh: bIn,  curve: cOpt,   t: Math.random(), speed: 0.55, dir: -1, sys: 'neural' }
  );
}

// A URDF frame that only marks where a sensor sits (camera, LiDAR, IMU, foot load cell):
// its link has no mesh and no children, so it is NOT a limb and must not get a strut or motor harness.
function isSensorFrame(jointNode) {
  const link = jointNode.children.find(c => c.name && c.name.startsWith('link__'));
  return !!link && link.children.length === 0;
}

// The G1 / H1-2 face is an open hole: the only solid link between neck and skull is the frame on each side.
// Centre line of that frame, measured from the head mesh: [side x, y, z] in metres from the LiDAR frame.
const HEAD_FRAME_PATH = {
  g1: [[0.014, -0.120, -0.007], [0.019, -0.100, -0.002], [0.029, -0.078, 0.032], [0.036, -0.060, 0.043],
       [0.045, -0.045, 0.042], [0.047, -0.030, 0.039], [0.049, -0.015, 0.037], [0.045, 0.003, 0.035]],
  h1: [[0.038, -0.180, -0.048], [0.034, -0.140, -0.046], [0.026, -0.120, -0.020], [0.029, -0.104, 0.012],
       [0.036, -0.090, 0.024], [0.050, -0.075, 0.034], [0.055, -0.060, 0.034], [0.057, -0.045, 0.035],
       [0.060, -0.030, 0.035], [0.062, -0.015, 0.036], [0.058, 0.002, 0.037]]
};

export function mountRobotInternals(modelId, heightM, rig) {
  const sc = heightM / 1.75;
  const isValkyrie = modelId === 'valkyrie';
  const mats = makeMaterials();
  const pulseEntries = [];
  const motorRotors = [];
  const fans = [];

  const regMesh = (mesh, partId, sysId, label, expVec, extra = {}) => {
    mesh.userData = {
      structId: partId, zaName: label, system: sysId, isInternal: true,
      urdfLink: label, urdfJoint: extra.urdfJoint || null, urdfMass: extra.urdfMass || null,
      basePos: mesh.position.clone(),
      explodeVec: expVec ? expVec.clone() : new THREE.Vector3(0, 0, 0.20 * sc),
      origMat: mesh.material
    };
    rig.parts.push(mesh);
    return mesh;
  };

  // 1. Precision CNC Joint Actuator Drums at every major URDF joint
  for (const [jName, jObj] of Object.entries(rig.joints)) {
    if (/thumb|index|middle|ring|pinky|finger/i.test(jName)) continue;
    const { group, rotor } = buildActuatorAssembly(jObj, sc, isValkyrie, mats, regMesh);
    placeDrum(modelId, jObj, group);
    jObj.node.add(group);
    motorRotors.push({ rotor, jObj });

    if (/wrist.*(roll|pitch)|ankle.*pitch/i.test(jName)) {
      const rFt = (/ankle/i.test(jName) ? 0.026 : 0.019) * sc;
      const ftRing = new THREE.Mesh(new THREE.TorusGeometry(rFt, 0.0032 * sc, 8, 24), mats.sensorAu.clone());
      ftRing.quaternion.setFromUnitVectors(UP, jObj.axis.clone().normalize());
      ftRing.rotateX(Math.PI / 2);
      regMesh(ftRing, 'ft_tactile_sensors', 'sensors', `6-Axis Force/Torque · ${jName}`, new THREE.Vector3(0, 0, 0.14 * sc), { urdfJoint: jObj });
      jObj.node.add(ftRing);
    }
  }

  // 2. Wire inner bones & shielded cable looms strictly along limb & spine segments
  const sensorFrames = [];
  rig.glbScene.traverse(obj => {
    if (!obj.name || !obj.name.startsWith('link__')) return;
    const lname = obj.name.slice(6);
    if (/thumb|index|middle|ring|pinky|finger/i.test(lname)) return;
    for (const ch of obj.children) {
      if (!ch.name || !ch.name.startsWith('joint__')) continue;
      const jn = ch.name.slice(7);
      if (/thumb|index|middle|ring|pinky|finger/i.test(jn)) continue;
      if (isSensorFrame(ch)) { sensorFrames.push({ name: jn, node: ch, linkNode: obj, linkName: lname }); continue; }
      const thigh = isValkyrie && /^(left|right)HipPitchLink$/.test(lname);
      const out = Math.sign(ch.position.z);
      const via = thigh ? VALKYRIE_THIGH_PATH.map(([x, y, o]) => new THREE.Vector3(x, y, o * out)) : null;
      buildSegmentWiringAndBone(obj, ch.position, sc, lname, mats, regMesh, pulseEntries, via);
    }
  });

  // 3. Industrial Torso & Head Internals
  const internals = new THREE.Group();
  internals.name = 'cyber_internals_' + modelId;

  const torsoBox = new THREE.Box3();
  for (const m of rig.parts) {
    if (!m.userData.isInternal && /^(torso_link|torso)$/i.test(m.userData.zaName || '')) torsoBox.expandByObject(m);
  }
  // H1-2 ships head + torso as ONE mesh, so its box reaches the top of the head.
  // When the box rises far above the shoulders, measure only the vertices up to the chest top.
  const shoulder = Object.values(rig.joints).find(j => /shoulder.*pitch/i.test(j.name));
  if (shoulder && !torsoBox.isEmpty()) {
    const shoulderY = shoulder.node.getWorldPosition(new THREE.Vector3()).y;
    if (torsoBox.max.y > shoulderY + 0.2 * sc) {
      const chestTop = shoulderY + 0.085 * sc;
      const v = new THREE.Vector3();
      torsoBox.makeEmpty();
      for (const m of rig.parts) {
        if (m.userData.isInternal || !/^(torso_link|torso)$/i.test(m.userData.zaName || '')) continue;
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          if (v.y <= chestTop) torsoBox.expandByPoint(v);
        }
      }
    }
  }
  const tCenter = new THREE.Vector3(0, heightM * 0.67, 0);
  const tSize = new THREE.Vector3(0.24 * sc, 0.34 * sc, 0.16 * sc);
  if (!torsoBox.isEmpty()) { torsoBox.getCenter(tCenter); torsoBox.getSize(tSize); }

  const headBox = new THREE.Box3();
  for (const m of rig.parts) {
    if (!m.userData.isInternal && /head|multisense/i.test(m.userData.zaName || '')) headBox.expandByObject(m);
  }
  const headTop = !headBox.isEmpty() ? headBox.max.y : heightM * 0.96;
  const headMid = new THREE.Vector3(0, heightM * 0.91, 0);
  if (!headBox.isEmpty()) headBox.getCenter(headMid);

  const chestY = tCenter.y + tSize.y * 0.12;
  const coreY  = tCenter.y - tSize.y * 0.06;
  const tw = Math.min(0.16 * sc, tSize.x * 0.32);
  const td = Math.min(0.095 * sc, tSize.z * 0.32);

  // 3A. Finned Aluminum AI Compute Module (Jetson Orin / Dual Core i7)
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.92, 0.078 * sc, 0.012 * sc), mats.pcb.clone());
  pcb.position.set(tCenter.x, chestY + 0.045 * sc, tCenter.z - td * 0.18);
  internals.add(regMesh(pcb, 'ai_compute_core', 'neural', isValkyrie ? 'Dual Core i7 Control Board' : 'NVIDIA Jetson Orin Carrier', new THREE.Vector3(0, 0.16, -0.24)));

  const hs = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.72, 0.052 * sc, 0.022 * sc), mats.heatsink.clone());
  hs.position.set(tCenter.x, chestY + 0.045 * sc, tCenter.z - td * 0.06);
  internals.add(regMesh(hs, 'ai_compute_core', 'neural', isValkyrie ? 'Dual Intel Core i7 + FPGA' : 'NVIDIA Jetson Orin NX / AGX', new THREE.Vector3(0, 0.18, -0.20)));

  // 3B. Milled Aluminum Lithium Battery Module + Cell Bus Ribs
  const batLabel = modelId === 'g1' ? 'ชุดแบตเตอรี่ 13S 9Ah (486 Wh)' : modelId === 'h1' ? 'ชุดแบตเตอรี่ 15Ah 67.2V (864 Wh)' : 'ชุดแบตเตอรี่ NASA 48V (1.8 kWh)';
  // Valkyrie carries its battery in the backpack (shell measured z -0.21 to +0.02, y 1.28 to 1.60)
  const batY = isValkyrie ? 1.43 : coreY;
  const batZ = isValkyrie ? -0.115 : tCenter.z - td * 0.08;
  const batFrame = new THREE.Mesh(new THREE.BoxGeometry(tw * 1.06, 0.145 * sc, td * 0.56), mats.batCase.clone());
  batFrame.position.set(tCenter.x, batY, batZ);
  internals.add(regMesh(batFrame, 'power_core_battery', 'power', batLabel, new THREE.Vector3(0, 0, -0.28)));

  const cellSide = isValkyrie ? -1 : 1;   // cells face out of the backpack on Valkyrie, toward the chest on the others
  const cellGeo = new THREE.CylinderGeometry(0.0082 * sc, 0.0082 * sc, 0.125 * sc, 10);
  for (let col = -2; col <= 2; col++) {
    const cell = new THREE.Mesh(cellGeo, mats.batRib.clone());
    cell.position.set(tCenter.x + col * 0.021 * sc, batY, batZ + cellSide * td * 0.20);
    internals.add(regMesh(cell, 'power_core_battery', 'power', batLabel, new THREE.Vector3(col * 0.03, 0, -0.28 + cellSide * 0.06)));
  }

  // Subtle industrial BMS telemetry ring on chest core
  const coreRingMat = new THREE.MeshStandardMaterial({ color: 0x38f2c8, emissive: 0x14b8a6, emissiveIntensity: 0.75, metalness: 0.65, roughness: 0.25, transparent: true, opacity: 0.86 });
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.030 * sc, 0.0038 * sc, 10, 32), coreRingMat);
  coreRing.position.set(tCenter.x, chestY, tCenter.z + td * 0.36);
  internals.add(regMesh(coreRing, 'power_core_battery', 'power', 'วงจร BMS และแกนจ่ายไฟ', new THREE.Vector3(0, 0.04, 0.30)));
  rig.coreRing = coreRing;

  // 3C. Twin Anodized Centrifugal Blowers + Copper/Steel Vapor Heat Pipes
  for (const side of [-1, 1]) {
    const fanGrp = new THREE.Group();
    fanGrp.position.set(tCenter.x + side * tw * 0.54, chestY - 0.005 * sc, tCenter.z + td * 0.10);
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.022 * sc, 0.0032 * sc, 8, 22), mats.anodized.clone());
    fanGrp.add(regMesh(shroud, 'thermal_cooling_loop', 'cooling', side < 0 ? 'พัดลมระบายความร้อนซ้าย' : 'พัดลมระบายความร้อนขวา', new THREE.Vector3(side * 0.20, 0.05, 0.20)));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.007 * sc, 0.007 * sc, 0.010 * sc, 14), mats.steel.clone());
    hub.rotation.x = Math.PI / 2;
    fanGrp.add(hub);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.017 * sc, 0.004 * sc, 0.002 * sc), mats.coolPipe.clone());
      const ang = (b / 6) * Math.PI * 2;
      blade.position.set(Math.cos(ang) * 0.011 * sc, Math.sin(ang) * 0.011 * sc, 0.002 * sc);
      blade.rotation.z = ang + 0.35;
      fanGrp.add(blade);
    }
    internals.add(fanGrp);
    fans.push(fanGrp);

    const hpCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tCenter.x + side * 0.014 * sc, chestY + 0.042 * sc, tCenter.z - td * 0.04),
      new THREE.Vector3(tCenter.x + side * tw * 0.54, chestY - 0.005 * sc, tCenter.z + td * 0.08),
      new THREE.Vector3(tCenter.x + side * tw * 0.42, coreY - 0.03 * sc, tCenter.z - td * 0.02)
    ]);
    internals.add(regMesh(new THREE.Mesh(new THREE.TubeGeometry(hpCurve, 18, 0.0034 * sc, 8, false), mats.copper.clone()), 'thermal_cooling_loop', 'cooling', `ท่อนำความร้อน · ${side < 0 ? 'ซ้าย' : 'ขวา'}`, new THREE.Vector3(side * 0.16, 0, 0.14)));
  }

  // 3D. Dorsal EtherCAT 1kHz Distribution Switch
  const commsBox = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.68, 0.038 * sc, 0.018 * sc), mats.anodized.clone());
  commsBox.position.set(tCenter.x, chestY + 0.090 * sc, tCenter.z - td * 0.40);
  internals.add(regMesh(commsBox, 'comms_ethercat_hub', 'comms', 'EtherCAT 1 kHz Switch & Wi-Fi 6', new THREE.Vector3(0, 0.16, -0.28)));

  // 3E. Head sensors sit on the REAL URDF sensor frames; each gets one thin data cable from the chest board.
  // (The URDF has no cable data: the route is illustrative, only the end points are real.)
  // Holders hang on the link node so sensors follow the body, but keep stage axes (+Y up, +Z front).
  const findFrame = re => sensorFrames.find(f => re.test(f.name));
  const camFrame = findFrame(/d435|camera_joint|multisense/i);
  const lidarFrame = findFrame(/mid360|lidar/i);
  const makeHolder = (frame) => {
    const h = new THREE.Group();
    h.position.copy(frame.node.position);
    h.quaternion.copy(frame.linkNode.getWorldQuaternion(new THREE.Quaternion())).invert();
    frame.linkNode.add(h);
    return h;
  };
  const framePath = lidarFrame && HEAD_FRAME_PATH[modelId];
  const lidarPos = lidarFrame ? lidarFrame.node.getWorldPosition(new THREE.Vector3()) : null;
  sensorFrames.forEach((f) => {
    const isCam = f === camFrame, isLidar = f === lidarFrame;
    if (!isCam && !isLidar && !/imu/i.test(f.name)) return;
    const end = f.node.getWorldPosition(new THREE.Vector3());
    const pts = [];
    if (/^torso/i.test(f.linkName)) {
      const side = isCam ? -1 : isLidar ? 1 : 0;
      pts.push(new THREE.Vector3(tCenter.x + side * 0.014 * sc, chestY + 0.085 * sc, tCenter.z - td * 0.18));
      if (side && framePath) {
        // Camera cable climbs one side of the face frame, LiDAR cable the other
        framePath.forEach(([x, y, z]) => pts.push(new THREE.Vector3(side * x, lidarPos.y + y, lidarPos.z + z)));
        if (isCam) end.set(side * 0.025, end.y, end.z - 0.006);
      }
    } else {
      pts.push(f.linkNode.getWorldPosition(new THREE.Vector3()));
    }
    pts.push(end);
    pts.forEach(p => f.linkNode.worldToLocal(p));
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.0017 * sc, 7, false), (isCam ? mats.optic : mats.dataBus).clone());
    const label = isCam ? 'สายสัญญาณกล้อง' : isLidar ? 'สายสัญญาณ LiDAR' : `สายสัญญาณ IMU · ${f.name}`;
    f.linkNode.add(regMesh(cable, 'comms_ethercat_hub', 'comms', label, new THREE.Vector3()));
  });

  const camHolder = camFrame ? makeHolder(camFrame) : null;
  const camAim = new THREE.Quaternion();
  if (camFrame) {
    // Frame +X is the viewing direction, including the real downward tilt
    const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(camFrame.node.getWorldQuaternion(new THREE.Quaternion()));
    camAim.setFromUnitVectors(UP, fwd);
    // The D435 frame is its left imager; centre the drawn pair on the body midline
    camHolder.position.z = 0;
  }
  for (const side of [-1, 1]) {
    // Dark barrel + small glass insert, so the pair still reads as cameras on a dark skull
    for (const [front, back, depth, mat] of [[0.011, 0.012, 0.016, mats.anodized], [0.0070, 0.0070, 0.0174, mats.encoder]]) {
      const cam = new THREE.Mesh(new THREE.CylinderGeometry(front * sc, back * sc, depth * sc, 16), mat.clone());
      if (camHolder) {
        cam.quaternion.copy(camAim);
        cam.position.set(side * (isValkyrie ? 0.035 : 0.025), 0, 0);
      } else {
        cam.rotation.x = Math.PI / 2;
        cam.position.set(headMid.x + side * 0.030 * sc, headMid.y, headMid.z + 0.044 * sc);
      }
      (camHolder || internals).add(regMesh(cam, 'head_sensor_pod', 'sensors', `กล้องความลึก Stereo · ${side < 0 ? 'ซ้าย' : 'ขวา'}`, new THREE.Vector3(side * 0.10, 0.12, 0.22)));
    }
  }

  const lidarGrp = new THREE.Group();
  // Valkyrie: no LiDAR frame in the URDF. Its LiDAR is part of the MultiSense head, drawn on the round
  // window between the two lenses (position read from the head mesh, relative to the camera frame).
  const lidarInCam = !lidarFrame && isValkyrie && camHolder;
  if (lidarInCam) lidarGrp.position.set(0, 0.017, 0.024);
  else if (!lidarFrame) lidarGrp.position.set(headMid.x, headTop - 0.016 * sc, headMid.z);
  const scanDisc = new THREE.Group();
  const sector = new THREE.Mesh(
    new THREE.RingGeometry(0.065 * sc, 0.36 * sc, 48, 1, -Math.PI * 0.18, Math.PI * 0.36),
    new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.09, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sector.rotation.x = -Math.PI / 2;
  const outerRadar = new THREE.Mesh(
    new THREE.RingGeometry(0.354 * sc, 0.360 * sc, 64),
    new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  outerRadar.rotation.x = -Math.PI / 2;
  scanDisc.add(sector, outerRadar);
  lidarGrp.add(scanDisc);

  const lidarHalo = new THREE.Mesh(
    lidarInCam ? new THREE.TorusGeometry(0.017, 0.0016, 10, 32) : new THREE.TorusGeometry(0.052 * sc, 0.0022 * sc, 8, 40),
    mats.sensorAu.clone());
  if (lidarInCam) lidarHalo.position.copy(lidarGrp.position);   // faces forward, does not spin with the scan disc
  else lidarHalo.rotation.x = Math.PI / 2;
  (lidarInCam ? camHolder : lidarGrp).add(regMesh(lidarHalo, 'head_sensor_pod', 'sensors', '3D LiDAR 360°', new THREE.Vector3(0, 0.22, 0.05)));
  (lidarFrame ? makeHolder(lidarFrame) : lidarInCam ? camHolder : internals).add(lidarGrp);

  // 3F. Fault Cascade Particle Overlay
  const getJP = (pat, fb) => {
    const re = new RegExp(pat, 'i');
    for (const [jn, jo] of Object.entries(rig.joints)) {
      if (re.test(jn)) { const v = new THREE.Vector3(); jo.node.getWorldPosition(v); return v; }
    }
    return fb;
  };
  const corePt = new THREE.Vector3(tCenter.x, coreY, tCenter.z);
  rig.powerRoutes = [
    [corePt, getJP('left.*shoulder.*pitch', new THREE.Vector3(-0.16 * sc, chestY, 0)), getJP('left.*elbow', new THREE.Vector3(-0.18 * sc, heightM * 0.54, 0))],
    [corePt, getJP('right.*shoulder.*pitch', new THREE.Vector3(0.16 * sc, chestY, 0)), getJP('right.*elbow', new THREE.Vector3(0.18 * sc, heightM * 0.54, 0))],
    [corePt, getJP('left.*hip.*pitch', new THREE.Vector3(-0.08 * sc, heightM * 0.50, 0)), getJP('left.*knee', new THREE.Vector3(-0.08 * sc, heightM * 0.27, 0)), getJP('left.*ankle', new THREE.Vector3(-0.08 * sc, heightM * 0.06, 0))],
    [corePt, getJP('right.*hip.*pitch', new THREE.Vector3(0.08 * sc, heightM * 0.50, 0)), getJP('right.*knee', new THREE.Vector3(0.08 * sc, heightM * 0.27, 0)), getJP('right.*ankle', new THREE.Vector3(0.08 * sc, heightM * 0.06, 0))]
  ].map(pts => new THREE.CatmullRomCurve3(pts));

  const fPos = new Float32Array(120 * 3), fCol = new Float32Array(120 * 3);
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  const fPoints = new THREE.Points(fGeo, new THREE.PointsMaterial({ size: 0.024 * sc, vertexColors: true, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false }));
  fPoints.visible = false;
  internals.add(fPoints);

  rig.fans = fans;
  rig.lidarGrp = lidarGrp;
  rig.scanDisc = scanDisc;
  rig.pulseEntries = pulseEntries;
  rig.motorRotors = motorRotors;
  rig.faultParticles = { points: fPoints, posAttr: fGeo.attributes.position, colAttr: fGeo.attributes.color };

  return internals;
}
