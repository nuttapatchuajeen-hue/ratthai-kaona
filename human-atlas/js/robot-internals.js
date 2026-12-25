/* ═══════════════════════════════════════════════════════════════════════════
   robot-internals.js — Precision Internal Joint Actuators, Full-Body Wiring
   Harness, Battery Cell Array, AI Compute PCB, Cooling Heat-Pipes & Sensors
   Built directly along each robot's REAL official URDF link/joint hierarchy
   so every copper motor coil, gear, and cable bends accurately during motion!
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

// Shared PBR materials factory (cloned per registered interactive part when needed)
function makeMaterials() {
  return {
    housing:  new THREE.MeshStandardMaterial({ color: 0x263140, metalness: 0.82, roughness: 0.28, transparent: true }),
    steel:    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.90, roughness: 0.22, transparent: true }),
    copper:   new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.35, metalness: 0.88, roughness: 0.22, transparent: true }),
    seaGold:  new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.32, metalness: 0.86, roughness: 0.20, transparent: true }),
    encoder:  new THREE.MeshStandardMaterial({ color: 0x38f2c8, emissive: 0x38f2c8, emissiveIntensity: 0.85, metalness: 0.40, roughness: 0.20, transparent: true }),
    bone:     new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.34, transparent: true }),
    hvPos:    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55, metalness: 0.25, roughness: 0.36, transparent: true }),
    hvNeg:    new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.45, metalness: 0.25, roughness: 0.36, transparent: true }),
    dataBus:  new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x8b5cf6, emissiveIntensity: 0.65, metalness: 0.30, roughness: 0.28, transparent: true }),
    optic:    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.75, metalness: 0.30, roughness: 0.22, transparent: true }),
    clamp:    new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.40, roughness: 0.55, transparent: true }),
    pcb:      new THREE.MeshStandardMaterial({ color: 0x0f3b2e, emissive: 0x065f46, emissiveIntensity: 0.30, metalness: 0.45, roughness: 0.35, transparent: true }),
    cpuDie:   new THREE.MeshStandardMaterial({ color: 0x6d28d9, emissive: 0xa78bfa, emissiveIntensity: 0.72, metalness: 0.75, roughness: 0.20, transparent: true }),
    batCell:  new THREE.MeshStandardMaterial({ color: 0xbe123c, emissive: 0x9f1239, emissiveIntensity: 0.42, metalness: 0.62, roughness: 0.28, transparent: true }),
    coolPipe: new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 0.65, metalness: 0.68, roughness: 0.22, transparent: true }),
    sensorAu: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.68, metalness: 0.75, roughness: 0.20, transparent: true })
  };
}

// Multi-axis joints put 2-3 URDF joints on (almost) the same point, so full-size drums would cut through each other.
// Slide each drum along its OWN rotation axis (kinematically neutral) and/or shrink it.
// [joint pattern, slide in metres, size]; slide is + forward / + up / + outward from the body.
const DRUM_LAYOUT = {
  g1: [
    [/waist_pitch/, 0, 0.75], [/waist_roll/, 0.021, 0.75], [/ankle_roll/, 0.025, 1]
  ],
  h1: [
    [/hip_pitch/, 0, 0.8], [/hip_roll/, -0.049, 0.7], [/ankle_roll/, 0.043, 1], [/wrist_yaw/, 0.032, 1]
  ],
  valkyrie: [
    [/^torsoYaw/, -0.042, 1], [/^torsoPitch/, 0, 0.48], [/^torsoRoll/, -0.038, 0.68],
    [/HipYaw/, 0.047, 1], [/HipRoll/, 0, 0.58], [/HipPitch/, 0, 0.73],
    [/AnklePitch/, 0, 0.5], [/AnkleRoll/, 0.036, 0.5],
    [/ShoulderPitch/, 0.160, 1], [/ShoulderRoll/, 0, 0.8], [/ShoulderYaw/, 0.054, 1],
    [/ForearmYaw/, 0.046, 1], [/WristRoll/, 0, 0.6], [/WristPitch/, 0.021, 0.6]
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

// Build a precision QDD PMSM / NASA SEA Mechanical Joint Actuator Drum!
function buildActuatorAssembly(jObj, sc, isValkyrie, mats, regMesh) {
  const grp = new THREE.Group();
  grp.name = 'act_drum__' + jObj.name;
  const eff = jObj.effort || 40;
  const radius = (eff >= 110 ? 0.042 : eff >= 45 ? 0.031 : 0.021) * sc;
  const thick  = (eff >= 110 ? 0.034 : eff >= 45 ? 0.026 : 0.018) * sc;

  const partMap = window.mapUrdfLinkToPart(jObj.child || jObj.name);
  const label = `${jObj.motor || (isValkyrie ? 'NASA-SEA' : 'PMSM-QDD')} · ${jObj.name}`;
  const exp = new THREE.Vector3(0, 0, 0.14 * sc);

  const addM = (geo, mat, pos, rot, sys = 'actuator', pid = partMap.partId) => {
    const m = new THREE.Mesh(geo, mat.clone());
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    regMesh(m, pid, sys, label, exp, { urdfJoint: jObj });
    grp.add(m);
    return m;
  };

  // 1. Machined outer stator shell (split ring leaving a glowing window for copper windings!)
  addM(new THREE.CylinderGeometry(radius, radius, thick * 0.26, 22), mats.housing, [0, thick * 0.37, 0]);
  addM(new THREE.CylinderGeometry(radius, radius, thick * 0.26, 22), mats.housing, [0, -thick * 0.37, 0]);

  // 2. Gleaming Copper Electromagnetic Stator Coils (10 radial poles visible between end-bells!)
  const coilGeo = new THREE.BoxGeometry(radius * 0.28, thick * 0.48, radius * 0.22);
  const coilR = radius * 0.78;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const c = new THREE.Mesh(coilGeo, mats.copper.clone());
    c.position.set(Math.cos(a) * coilR, 0, Math.sin(a) * coilR);
    c.rotation.y = -a;
    regMesh(c, partMap.partId, 'actuator', label, exp, { urdfJoint: jObj });
    grp.add(c);
  }

  // 3. Hardened Steel Planetary Gear Carrier + Hollow Cable Bore + Magnetic Encoder Ring
  const rotorGrp = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, thick * 1.08, 12), mats.steel.clone());
  regMesh(sun, partMap.partId, 'actuator', label, exp, { urdfJoint: jObj });
  rotorGrp.add(sun);

  const planetGeo = new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, thick * 0.22, 10);
  for (let p = 0; p < 3; p++) {
    const a = (p / 3) * Math.PI * 2;
    const pm = new THREE.Mesh(planetGeo, mats.steel.clone());
    pm.position.set(Math.cos(a) * radius * 0.56, thick * 0.46, Math.sin(a) * radius * 0.56);
    regMesh(pm, partMap.partId, 'actuator', label, exp, { urdfJoint: jObj });
    rotorGrp.add(pm);
  }
  grp.add(rotorGrp);

  // Glowing dual-encoder feedback ring (sensors/actuator interface!)
  const enc = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, radius * 0.065, 8, 24), mats.encoder.clone());
  enc.rotation.x = Math.PI / 2;
  enc.position.y = thick * 0.51;
  regMesh(enc, 'ft_tactile_sensors', 'sensors', `Dual Encoder · ${jObj.name}`, exp, { urdfJoint: jObj });
  grp.add(enc);

  // NASA Valkyrie signature titanium Series Elastic torsion spring flange!
  if (isValkyrie && eff >= 45) {
    const sea = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.68, radius * 0.085, 8, 24), mats.seaGold.clone());
    sea.rotation.x = Math.PI / 2;
    sea.position.y = -thick * 0.51;
    regMesh(sea, partMap.partId, 'actuator', `NASA SEA Spring · ${jObj.name}`, exp, { urdfJoint: jObj });
    grp.add(sea);
  }

  // Align cylinder +Y cleanly to the REAL URDF joint rotation axis!
  const qAlign = new THREE.Quaternion().setFromUnitVectors(UP, jObj.axis.clone().normalize());
  grp.quaternion.copy(qAlign);
  return { group: grp, rotor: rotorGrp };
}

// Build Inner Structural Bone Strut + Bundled Electrical Harness (Red HV+, Blue GND-, Violet EtherCAT)
// between a URDF link origin (0,0,0) and its child joint local position!
// Valkyrie's thigh shell sits outboard of the straight hip-to-knee line, so a straight strut would hang in mid-air.
// Centre line of that shell, measured from the mesh: [forward x, y, outward] in metres from the hip-pitch joint.
const VALKYRIE_THIGH_PATH = [
  [0, 0, 0], [0, -0.012, 0.055], [0.012, -0.060, 0.100], [0.025, -0.140, 0.115],
  [0.030, -0.240, 0.105], [0.025, -0.330, 0.080], [0.010, -0.400, 0.046]
];

function buildSegmentWiringAndBone(linkNode, childPos, sc, linkName, mats, regMesh, pulseEntries, viaPts = null) {
  const len = childPos.length();
  if (len < 0.042) return;
  const dir = childPos.clone().normalize();
  // Create orthonormal basis (dir, right, fwd) around the real limb bone vector
  const ref = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const sideA = new THREE.Vector3().crossVectors(dir, ref).normalize();
  const sideB = new THREE.Vector3().crossVectors(dir, sideA).normalize();

  const isLeg = /hip|knee|ankle|leg|thigh|shin/i.test(linkName);
  const isArm = /shoulder|elbow|forearm|wrist|arm/i.test(linkName);
  const rBone = (isLeg ? 0.015 : isArm ? 0.011 : 0.018) * sc;
  const rWire = (isLeg ? 0.0046 : 0.0036) * sc;
  const off   = rBone + rWire * 1.45;
  const mid   = childPos.clone().multiplyScalar(0.5);
  const qDir  = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  const partMap = window.mapUrdfLinkToPart(linkName);
  const exp = sideA.clone().multiplyScalar(0.10 * sc);

  // 1. Machined Titanium Inner Endoskeleton Strut (chassis)
  const spine = viaPts ? new THREE.CatmullRomCurve3([...viaPts, childPos.clone()]) : null;
  const boneMesh = new THREE.Mesh(
    spine ? new THREE.TubeGeometry(spine, 40, rBone * 0.92, 12, false)
          : new THREE.CylinderGeometry(rBone * 0.85, rBone, len * 0.88, 12),
    mats.bone.clone());
  if (!spine) {
    boneMesh.position.copy(mid);
    boneMesh.quaternion.copy(qDir);
  }
  regMesh(boneMesh, partMap.partId, 'chassis', `Inner Frame · ${linkName}`, exp);
  linkNode.add(boneMesh);

  // Helper to generate realistic curved wire with flexible service-loop slack near both joint ends!
  const makeCableCurve = (oA, oB, bendAmt) => {
    if (spine) {
      // Follow the curved strut; offsets stay perpendicular to it (front/back and across)
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const u = k / 12, tan = spine.getTangentAt(u);
        const across = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(1, 0, 0)).normalize();
        const front = new THREE.Vector3().crossVectors(across, tan).normalize();
        const e = k === 0 || k === 12 ? 0.55 : 1;
        pts.push(spine.getPointAt(u).addScaledVector(front, oA * e).addScaledVector(across, oB * e));
      }
      return new THREE.CatmullRomCurve3(pts);
    }
    const p0 = new THREE.Vector3().addScaledVector(sideA, oA * 0.55).addScaledVector(sideB, oB * 0.55);
    const p1 = childPos.clone().multiplyScalar(0.16).addScaledVector(sideA, oA * 1.32).addScaledVector(sideB, oB * 1.32);
    const p2 = childPos.clone().multiplyScalar(0.50).addScaledVector(sideA, oA + bendAmt).addScaledVector(sideB, oB);
    const p3 = childPos.clone().multiplyScalar(0.84).addScaledVector(sideA, oA * 1.32).addScaledVector(sideB, oB * 1.32);
    const p4 = childPos.clone().addScaledVector(sideA, oA * 0.55).addScaledVector(sideB, oB * 0.55);
    return new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
  };

  // 2. Red HV DC+ Power Cable (48–67V)
  const cHvPos = makeCableCurve(off, rWire * 1.1, rWire * 0.8);
  const mHvPos = new THREE.Mesh(new THREE.TubeGeometry(cHvPos, 18, rWire, 7, false), mats.hvPos.clone());
  regMesh(mHvPos, 'hv_power_bus', 'power', `HV Power DC+ (${linkName})`, exp);
  linkNode.add(mHvPos);

  // 3. Blue HV GND- Power Return Cable
  const cHvNeg = makeCableCurve(off, -rWire * 1.1, rWire * 0.8);
  const mHvNeg = new THREE.Mesh(new THREE.TubeGeometry(cHvNeg, 18, rWire * 0.92, 7, false), mats.hvNeg.clone());
  regMesh(mHvNeg, 'hv_power_bus', 'power', `HV Ground Return (${linkName})`, exp);
  linkNode.add(mHvNeg);

  // 4. Violet EtherCAT 1kHz / CAN-FD Deterministic Signal Bus Cable
  const cData = makeCableCurve(-off, rWire * 0.9, -rWire * 0.7);
  const mData = new THREE.Mesh(new THREE.TubeGeometry(cData, 18, rWire * 0.85, 7, false), mats.dataBus.clone());
  regMesh(mData, 'comms_ethercat_hub', 'comms', `EtherCAT 1kHz Bus (${linkName})`, exp);
  linkNode.add(mData);

  // 5. Cyan Optical Neural/Encoder Feedback Line
  const cOpt = makeCableCurve(-off, -rWire * 0.9, -rWire * 0.7);
  const mOpt = new THREE.Mesh(new THREE.TubeGeometry(cOpt, 18, rWire * 0.72, 7, false), mats.optic.clone());
  regMesh(mOpt, 'neural_spine_bus', 'neural', `Encoder Fiber (${linkName})`, exp);
  linkNode.add(mOpt);

  // 6. Cable-Tie Clamps holding harness cleanly to bone
  const clampCount = len > 0.24 ? 2 : 1;
  for (let k = 1; k <= clampCount; k++) {
    const frac = k / (clampCount + 1);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(off + rWire * 0.55, rWire * 0.55, 6, 16), mats.clamp.clone());
    if (spine) {
      clamp.position.copy(spine.getPointAt(frac));
      clamp.quaternion.setFromUnitVectors(UP, spine.getTangentAt(frac));
    } else {
      clamp.position.copy(childPos).multiplyScalar(frac);
      clamp.quaternion.copy(qDir);
    }
    clamp.rotateX(Math.PI / 2);
    regMesh(clamp, 'hv_power_bus', 'power', `Harness Clamp (${linkName})`, exp);
    linkNode.add(clamp);
  }

  // 7. Animated Glowing Pulse Beads attached right in local link space (move 100% with the limb!)
  const pBeadGeo = new THREE.SphereGeometry(rWire * 1.85, 8, 8);
  const pMatOut = new THREE.MeshBasicMaterial({ color: 0xff6b8b, transparent: true, opacity: 0.95 });
  const pMatIn  = new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.95 });
  for (let b = 0; b < 2; b++) {
    const bOut = new THREE.Mesh(pBeadGeo, pMatOut);
    const bIn  = new THREE.Mesh(pBeadGeo, pMatIn);
    linkNode.add(bOut, bIn);
    pulseEntries.push(
      { mesh: bOut, curve: cHvPos, t: b * 0.5 + Math.random() * 0.2, speed: 0.55, dir: 1, sys: 'power' },
      { mesh: bIn,  curve: cOpt,   t: b * 0.5 + Math.random() * 0.2, speed: 0.65, dir: -1, sys: 'neural' }
    );
  }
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
      structId: partId,
      zaName: label,
      system: sysId,
      isInternal: true,
      urdfLink: label,
      urdfJoint: extra.urdfJoint || null,
      urdfMass: extra.urdfMass || null,
      basePos: mesh.position.clone(),
      explodeVec: expVec ? expVec.clone() : new THREE.Vector3(0, 0, 0.22 * sc),
      origMat: mesh.material
    };
    rig.parts.push(mesh);
    return mesh;
  };

  // 1. Mount Precision Mechanical Joint Actuator Drums directly on EVERY major REAL URDF joint!
  for (const [jName, jObj] of Object.entries(rig.joints)) {
    // Skip tiny individual finger phalanx micro-joints so hands stay sleek
    if (/thumb|index|middle|ring|pinky|finger/i.test(jName)) continue;
    const { group, rotor } = buildActuatorAssembly(jObj, sc, isValkyrie, mats, regMesh);
    placeDrum(modelId, jObj, group);
    jObj.node.add(group);
    motorRotors.push({ rotor, jObj });

    // Mount 6-Axis Force/Torque Load-Cell gold rings on wrists & ankles!
    if (/wrist.*(roll|pitch)|ankle.*pitch/i.test(jName)) {
      const rFt = (/ankle/i.test(jName) ? 0.030 : 0.022) * sc;
      const ftRing = new THREE.Mesh(new THREE.TorusGeometry(rFt, 0.0045 * sc, 8, 22), mats.sensorAu.clone());
      ftRing.quaternion.setFromUnitVectors(UP, jObj.axis.clone().normalize());
      ftRing.rotateX(Math.PI / 2);
      regMesh(ftRing, 'ft_tactile_sensors', 'sensors', `6-Axis F/T Load Cell · ${jName}`, new THREE.Vector3(0, 0, 0.16 * sc), { urdfJoint: jObj });
      jObj.node.add(ftRing);
    }
  }

  // 2. Walk EVERY real URDF link__* node and wire inner skeleton + 4-cable electrical/data harness to its child joints!
  const linkNodes = {};
  const sensorFrames = [];
  rig.glbScene.traverse(obj => {
    if (obj.name && obj.name.startsWith('link__')) {
      const lname = obj.name.slice(6);
      linkNodes[lname] = obj;
      if (/thumb|index|middle|ring|pinky|finger/i.test(lname)) return;
      for (const ch of obj.children) {
        if (ch.name && ch.name.startsWith('joint__')) {
          const jn = ch.name.slice(7);
          if (/thumb|index|middle|ring|pinky|finger/i.test(jn)) continue;
          if (isSensorFrame(ch)) { sensorFrames.push({ name: jn, node: ch, linkNode: obj, linkName: lname }); continue; }
          const thigh = isValkyrie && /^(left|right)HipPitchLink$/.test(lname);
          const out = Math.sign(ch.position.z);
          const via = thigh ? VALKYRIE_THIGH_PATH.map(([x, y, o]) => new THREE.Vector3(x, y, o * out)) : null;
          buildSegmentWiringAndBone(obj, ch.position, sc, lname, mats, regMesh, pulseEntries, via);
        }
      }
    }
  });

  // 3. Detailed Torso Organs (Mounted inside real torso center in stage coordinates!)
  const internals = new THREE.Group();
  internals.name = 'cyber_internals_' + modelId;

  const torsoBox = new THREE.Box3();
  for (const m of rig.parts) {
    if (!m.userData.isInternal && /^(torso_link|torso)$/i.test(m.userData.zaName || '')) {
      torsoBox.expandByObject(m);
    }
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
  const tw = Math.min(0.17 * sc, tSize.x * 0.34);
  const td = Math.min(0.10 * sc, tSize.z * 0.34);

  // 3A. AI Compute PCB + Gold Heatsink + Orin/i7 SoC Die (neural)
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.96, 0.088 * sc, 0.012 * sc), mats.pcb.clone());
  pcb.position.set(tCenter.x, chestY + 0.045 * sc, tCenter.z - td * 0.18);
  internals.add(regMesh(pcb, 'ai_compute_core', 'neural', isValkyrie ? 'Dual Core i7 Motherboard' : 'NVIDIA Jetson Orin Carrier PCB', new THREE.Vector3(0, 0.16, -0.26)));

  const die = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.44, 0.042 * sc, 0.018 * sc), mats.cpuDie.clone());
  die.position.set(tCenter.x, chestY + 0.045 * sc, tCenter.z - td * 0.08);
  internals.add(regMesh(die, 'ai_compute_core', 'neural', isValkyrie ? 'Dual Intel Core i7 + FPGA SoC' : 'NVIDIA Jetson Orin NX/AGX SoC', new THREE.Vector3(0, 0.18, -0.22)));

  // 3B. Segmented 21700 Lithium Battery Cell Pack + BMS + Pulsing Reactor Ring (power)
  const cellGeo = new THREE.CylinderGeometry(0.0105 * sc, 0.0105 * sc, 0.068 * sc, 10);
  // Valkyrie carries its battery in the backpack (shell measured z -0.21 to +0.02, y 1.28 to 1.60)
  const batZ = isValkyrie ? -0.115 : tCenter.z - td * 0.08;
  const batY = isValkyrie ? 1.43 : coreY;
  const batLabel = modelId === 'g1' ? '13S 9Ah Li-Ion Pack (486Wh)' : modelId === 'h1' ? '15Ah 67.2V Battery (864Wh)' : 'NASA 48V 1.8kWh Battery Pack';
  for (let row = 0; row < 2; row++) {
    for (let col = -2; col <= 2; col++) {
      const cell = new THREE.Mesh(cellGeo, mats.batCell.clone());
      cell.position.set(tCenter.x + col * 0.023 * sc, batY + (row - 0.5) * 0.072 * sc, batZ);
      internals.add(regMesh(cell, 'power_core_battery', 'power', batLabel, new THREE.Vector3(col * 0.04, 0, -0.30)));
    }
  }
  const coreRingMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.5, metalness: 0.5, roughness: 0.18, transparent: true, opacity: 0.96 });
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.036 * sc, 0.007 * sc, 12, 32), coreRingMat);
  coreRing.position.set(tCenter.x, chestY, tCenter.z + td * 0.42);
  internals.add(regMesh(coreRing, 'power_core_battery', 'power', 'BMS Power Core Ring (48–67V)', new THREE.Vector3(0, 0.04, 0.34)));
  rig.coreRing = coreRing;

  // 3C. Twin Spinning Cooling Turbines + Curved Cyan Vapor Heat Pipes (cooling)
  for (const side of [-1, 1]) {
    const fanGrp = new THREE.Group();
    fanGrp.position.set(tCenter.x + side * tw * 0.56, chestY - 0.005 * sc, tCenter.z + td * 0.14);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.024 * sc, 0.024 * sc, 0.012 * sc, 18), mats.coolPipe.clone());
    hub.rotation.x = Math.PI / 2;
    fanGrp.add(regMesh(hub, 'thermal_cooling_loop', 'cooling', side < 0 ? 'Left Cooling Blower' : 'Right Cooling Blower', new THREE.Vector3(side * 0.22, 0.06, 0.22)));
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.021 * sc, 0.005 * sc, 0.003 * sc), mats.coolPipe.clone());
      const ang = (b / 6) * Math.PI * 2;
      blade.position.set(Math.cos(ang) * 0.012 * sc, Math.sin(ang) * 0.012 * sc, 0.007 * sc);
      blade.rotation.z = ang + 0.35;
      fanGrp.add(blade);
    }
    internals.add(fanGrp);
    fans.push(fanGrp);

    // Curved Vapor Heat Pipe linking CPU & Battery to each blower!
    const hpCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tCenter.x + side * 0.015 * sc, chestY + 0.045 * sc, tCenter.z - td * 0.05),
      new THREE.Vector3(tCenter.x + side * tw * 0.56, chestY - 0.005 * sc, tCenter.z + td * 0.12),
      new THREE.Vector3(tCenter.x + side * tw * 0.44, coreY - 0.03 * sc, tCenter.z - td * 0.04)
    ]);
    const hpMesh = new THREE.Mesh(new THREE.TubeGeometry(hpCurve, 18, 0.0048 * sc, 8, false), mats.coolPipe.clone());
    internals.add(regMesh(hpMesh, 'thermal_cooling_loop', 'cooling', `Vapor Heat Pipe (${side < 0 ? 'L' : 'R'})`, new THREE.Vector3(side * 0.18, 0, 0.16)));
  }

  // 3D. Dorsal EtherCAT 1kHz Distribution Switch (comms)
  const commsBox = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.72, 0.044 * sc, 0.022 * sc), mats.dataBus.clone());
  commsBox.position.set(tCenter.x, chestY + 0.095 * sc, tCenter.z - td * 0.42);
  internals.add(regMesh(commsBox, 'comms_ethercat_hub', 'comms', 'EtherCAT 1kHz Master & Wi-Fi 6 Hub', new THREE.Vector3(0, 0.18, -0.32)));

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
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.0024 * sc, 7, false), (isCam ? mats.optic : mats.dataBus).clone());
    const label = isCam ? 'Camera Data Cable' : isLidar ? 'LiDAR Data Cable' : `IMU Data Cable · ${f.name}`;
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
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.013 * sc, 0.013 * sc, 0.018 * sc, 16), mats.optic.clone());
    if (camHolder) {
      lens.quaternion.copy(camAim);
      lens.position.set(side * (isValkyrie ? 0.035 : 0.025), 0, 0);
    } else {
      lens.rotation.x = Math.PI / 2;
      lens.position.set(headMid.x + side * 0.032 * sc, headMid.y, headMid.z + 0.048 * sc);
    }
    (camHolder || internals).add(regMesh(lens, 'head_sensor_pod', 'sensors', `Stereo RGB-D Camera (${side < 0 ? 'L' : 'R'})`, new THREE.Vector3(side * 0.12, 0.14, 0.24)));
  }

  const lidarGrp = new THREE.Group();
  // Valkyrie: no LiDAR frame in the URDF. Its LiDAR is part of the MultiSense head, drawn on the round
  // window between the two lenses (position read from the head mesh, relative to the camera frame).
  const lidarInCam = !lidarFrame && isValkyrie && camHolder;
  if (lidarInCam) lidarGrp.position.set(0, 0.017, 0.024);
  else if (!lidarFrame) lidarGrp.position.set(headMid.x, headTop + 0.012 * sc, headMid.z);
  const scanDisc = new THREE.Group();
  const sector = new THREE.Mesh(
    new THREE.RingGeometry(0.072 * sc, 0.42 * sc, 48, 1, -Math.PI * 0.22, Math.PI * 0.44),
    new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sector.rotation.x = -Math.PI / 2;
  const outerRadar = new THREE.Mesh(
    new THREE.RingGeometry(0.412 * sc, 0.422 * sc, 64),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  outerRadar.rotation.x = -Math.PI / 2;
  const leadLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34 * sc, 0.005 * sc),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.52, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  leadLine.rotation.x = -Math.PI / 2;
  leadLine.position.x = 0.24 * sc;
  scanDisc.add(sector, outerRadar, leadLine);
  lidarGrp.add(scanDisc);

  const lidarHalo = new THREE.Mesh(new THREE.TorusGeometry(0.052 * sc, 0.004 * sc, 10, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 }));
  if (lidarInCam) {
    lidarHalo.geometry = new THREE.TorusGeometry(0.017, 0.0022, 10, 32);   // faces forward, does not spin with the scan disc
    lidarHalo.position.copy(lidarGrp.position);
  } else {
    lidarHalo.rotation.x = Math.PI / 2;
  }
  (lidarInCam ? camHolder : lidarGrp).add(regMesh(lidarHalo, 'head_sensor_pod', 'sensors', '3D LiDAR 360° Laser Turret', new THREE.Vector3(0, 0.24, 0.06)));
  (lidarFrame ? makeHolder(lidarFrame) : lidarInCam ? camHolder : internals).add(lidarGrp);

  // 3F. Fault Cascade Particle Routes (for 3D Fault Simulator)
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
  const fPoints = new THREE.Points(fGeo, new THREE.PointsMaterial({ size: 0.030 * sc, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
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
