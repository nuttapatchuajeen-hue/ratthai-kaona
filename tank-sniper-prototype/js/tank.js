(function (global) {
  'use strict';

  const TankSim = (global.TankSim = global.TankSim || {});

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function createTrackTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1f2224';
    ctx.fillRect(0, 0, 128, 256);

    // Repeating rubber track pads & steel grousers
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = '#2e3336';
      ctx.fillRect(8, y + 4, 48, 20);
      ctx.fillRect(72, y + 4, 48, 20);
      ctx.fillStyle = '#121416';
      ctx.fillRect(0, y + 26, 128, 6);
      ctx.fillStyle = '#474d52';
      ctx.fillRect(58, y + 8, 12, 12);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 7);
    return tex;
  }

  function createArmorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // NATO olive drab subtle painted steel noise
    ctx.fillStyle = '#4d5842';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 3200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const w = 1 + Math.random() * 3;
      const alpha = 0.04 + Math.random() * 0.07;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(10,12,10,${alpha})`;
      ctx.fillRect(x, y, w, w);
    }
    // Subtle panel weld seams
    ctx.strokeStyle = 'rgba(20,24,18,0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, 244, 244);
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createPlayerTank(scene, terrain) {
    const root = new THREE.Group();
    const hullGroup = new THREE.Group();
    root.add(hullGroup);

    const armorTex = createArmorTexture();
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x556248,
      map: armorTex,
      roughness: 0.72,
      metalness: 0.28
    });
    const darkArmorMat = new THREE.MeshStandardMaterial({
      color: 0x353c30,
      roughness: 0.78,
      metalness: 0.35
    });
    const gunSteelMat = new THREE.MeshStandardMaterial({
      color: 0x3d4438,
      roughness: 0.52,
      metalness: 0.55
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e20,
      roughness: 0.92,
      metalness: 0.08
    });
    const opticGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0x0b2239,
      roughness: 0.12,
      metalness: 0.88
    });

    const leftTrackTex = createTrackTexture();
    const rightTrackTex = createTrackTexture();
    const leftTrackMat = new THREE.MeshStandardMaterial({
      map: leftTrackTex,
      roughness: 0.9,
      metalness: 0.18
    });
    const rightTrackMat = new THREE.MeshStandardMaterial({
      map: rightTrackTex,
      roughness: 0.9,
      metalness: 0.18
    });

    // --- HULL BODY (facing -Z) ---
    // Main armored tub
    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.92, 6.2), hullMat);
    mainHull.position.set(0, 1.08, 0.1);
    mainHull.castShadow = true;
    mainHull.receiveShadow = true;
    hullGroup.add(mainHull);

    // Sloped front upper glacis plate
    const glacis = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.56, 1.55), hullMat);
    glacis.position.set(0, 1.18, -3.35);
    glacis.rotation.x = 0.32;
    glacis.castShadow = true;
    hullGroup.add(glacis);

    // Lower front armor nose
    const lowerGlacis = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.54, 0.95), darkArmorMat);
    lowerGlacis.position.set(0, 0.78, -3.55);
    lowerGlacis.rotation.x = -0.48;
    hullGroup.add(lowerGlacis);

    // Rear engine deck vents & bustle
    const engineDeck = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, 2.05), darkArmorMat);
    engineDeck.position.set(0, 1.58, 2.05);
    engineDeck.castShadow = true;
    hullGroup.add(engineDeck);

    for (let i = 0; i < 4; i++) {
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.34), rubberMat);
      grille.position.set(-0.56, 1.68, 1.35 + i * 0.46);
      const grilleR = grille.clone();
      grilleR.position.x = 0.56;
      hullGroup.add(grille, grilleR);
    }

    // Side armored ballistic skirts (Left & Right)
    [-1.72, 1.72].forEach((sideX) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 6.95), hullMat);
      skirt.position.set(sideX, 1.08, -0.05);
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      hullGroup.add(skirt);

      // Upper fender flare
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 7.1), darkArmorMat);
      fender.position.set(sideX > 0 ? 1.48 : -1.48, 1.44, -0.08);
      hullGroup.add(fender);
    });

    // Track assemblies + animated road wheels
    const leftWheels = [];
    const rightWheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.54, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.58, 8);
    hubGeo.rotateZ(Math.PI / 2);

    [-1, 1].forEach((side) => {
      const trackX = side * 1.42;
      const tMat = side < 0 ? leftTrackMat : rightTrackMat;

      // Track belt box
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.84, 6.75), tMat);
      belt.position.set(trackX, 0.52, -0.05);
      belt.castShadow = true;
      belt.receiveShadow = true;
      hullGroup.add(belt);

      // 6 road wheels + front idler + rear sprocket
      const wheelList = side < 0 ? leftWheels : rightWheels;
      for (let i = 0; i < 6; i++) {
        const wz = -2.45 + i * 0.98;
        const wheelGroup = new THREE.Group();
        wheelGroup.position.set(trackX, 0.42, wz);
        const rim = new THREE.Mesh(wheelGeo, rubberMat);
        const hub = new THREE.Mesh(hubGeo, darkArmorMat);
        wheelGroup.add(rim, hub);
        hullGroup.add(wheelGroup);
        wheelList.push(wheelGroup);
      }

      // Front idler & rear drive sprocket
      [-3.22, 3.12].forEach((endZ) => {
        const sprocket = new THREE.Mesh(wheelGeo, darkArmorMat);
        sprocket.scale.set(1, 0.86, 0.86);
        sprocket.position.set(trackX, 0.68, endZ);
        hullGroup.add(sprocket);
        wheelList.push(sprocket);
      });
    });

    // Headlights & dynamic brake tail lights
    const headLightMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.6
    });
    const brakeLightMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xef4444,
      emissiveIntensity: 0.2
    });
    [-1.22, 1.22].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.12), headLightMat);
      hl.position.set(lx, 1.48, -3.62);
      hullGroup.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.08), brakeLightMat);
      tl.position.set(lx, 1.38, 3.24);
      hullGroup.add(tl);
    });

    // --- INDEPENDENT TURRET GROUP ---
    const turretGroup = new THREE.Group();
    turretGroup.position.set(0, 1.62, -0.35);
    hullGroup.add(turretGroup);

    // Turret ring base
    const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.2, 20), darkArmorMat);
    turretRing.position.y = 0.08;
    turretGroup.add(turretRing);

    // Core turret armored body
    const turretCore = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.78, 2.75), hullMat);
    turretCore.position.set(0, 0.54, 0.25);
    turretCore.castShadow = true;
    turretCore.receiveShadow = true;
    turretGroup.add(turretCore);

    // Angled Leopard/Abrams style wedge composite cheeks
    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.74, 1.45), hullMat);
      cheek.position.set(side * 0.72, 0.52, -1.25);
      cheek.rotation.y = side * -0.44;
      cheek.castShadow = true;
      turretGroup.add(cheek);

      // Smoke grenade dischargers (4-tube pods)
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.42), darkArmorMat);
      pod.position.set(side * 1.26, 0.62, -0.68);
      pod.rotation.set(0.32, side * -0.22, 0);
      turretGroup.add(pod);
    });

    // Rear turret ammo bustle & stowage rack
    const bustle = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.62, 1.25), darkArmorMat);
    bustle.position.set(0, 0.58, 2.05);
    bustle.castShadow = true;
    turretGroup.add(bustle);

    // Commander cupola + hatch
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.26, 12), darkArmorMat);
    cupola.position.set(-0.56, 1.04, 0.25);
    cupola.castShadow = true;
    turretGroup.add(cupola);

    // Gunner Primary Sight (GPS) optical doghouse on right side of turret roof
    const gpsHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.58), darkArmorMat);
    gpsHousing.position.set(0.68, 1.06, -0.58);
    gpsHousing.castShadow = true;
    const gpsLens = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.06), opticGlassMat);
    gpsLens.position.set(0.68, 1.06, -0.88);
    turretGroup.add(gpsHousing, gpsLens);

    // Flexible radio whip antennas (sway with movement & recoil!)
    const antennaGroup = new THREE.Group();
    antennaGroup.position.set(0, 0.92, 2.45);
    const antGeo = new THREE.CylinderGeometry(0.012, 0.025, 2.25, 5);
    antGeo.translate(0, 1.125, 0);
    const antL = new THREE.Mesh(antGeo, rubberMat);
    antL.position.x = -0.88;
    const antR = new THREE.Mesh(antGeo, rubberMat);
    antR.position.x = 0.88;
    antR.scale.y = 0.82;
    antennaGroup.add(antL, antR);
    turretGroup.add(antennaGroup);

    // --- SIGHTLINE PIVOT (tracks aim pitch WITHOUT zeroing offset so scope cross stays on target) ---
    const sightPivot = new THREE.Group();
    sightPivot.position.set(0, 0.62, -1.62);
    turretGroup.add(sightPivot);

    // Scope camera anchor cleanly forward of turret cheeks (zero self-occlusion!)
    const scopeMount = new THREE.Object3D();
    scopeMount.position.set(0, 0.28, -0.55);
    sightPivot.add(scopeMount);

    // --- MAIN GUN PIVOT (elevates with sight pitch + ballistic zeroing elevation!) ---
    const gunPivot = new THREE.Group();
    gunPivot.position.set(0, 0.56, -1.55);
    turretGroup.add(gunPivot);

    // Armored mantlet shield
    const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 0.64), darkArmorMat);
    mantlet.position.set(0, 0, -0.15);
    mantlet.castShadow = true;
    gunPivot.add(mantlet);

    // Barrel recoil assembly
    const barrelRecoilGroup = new THREE.Group();
    gunPivot.add(barrelRecoilGroup);

    // Rear thermal shroud (thick section)
    const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.138, 2.1, 14), gunSteelMat);
    barrelRear.rotation.x = Math.PI / 2;
    barrelRear.position.z = -1.25;
    barrelRear.castShadow = true;
    barrelRecoilGroup.add(barrelRear);

    // Bore evacuator (fume extractor)
    const evacuator = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.165, 0.92, 14), darkArmorMat);
    evacuator.rotation.x = Math.PI / 2;
    evacuator.position.z = -2.45;
    evacuator.castShadow = true;
    barrelRecoilGroup.add(evacuator);

    // Forward rifled barrel tube
    const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.108, 3.15, 14), gunSteelMat);
    barrelFront.rotation.x = Math.PI / 2;
    barrelFront.position.z = -4.22;
    barrelFront.castShadow = true;
    barrelRecoilGroup.add(barrelFront);

    // Slotted heavy muzzle brake
    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.52), darkArmorMat);
    muzzleBrake.position.z = -5.85;
    muzzleBrake.castShadow = true;
    barrelRecoilGroup.add(muzzleBrake);

    // Exact muzzle tip marker for shell spawn & muzzle VFX
    const muzzleNode = new THREE.Object3D();
    muzzleNode.position.set(0, 0, -6.18);
    barrelRecoilGroup.add(muzzleNode);

    // Muzzle flash dynamic light
    const muzzleLight = new THREE.PointLight(0xffb347, 0, 48, 1.8);
    muzzleLight.position.set(0, 0.1, -6.5);
    barrelRecoilGroup.add(muzzleLight);

    // --- TRACK DUST PARTICLE POOL ---
    const dustCount = 44;
    const dustGeo = new THREE.SphereGeometry(0.45, 6, 5);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xa69b84,
      transparent: true,
      opacity: 0.4,
      depthWrite: false
    });
    const dustParticles = [];
    for (let i = 0; i < dustCount; i++) {
      const m = new THREE.Mesh(dustGeo, dustMat.clone());
      m.visible = false;
      scene.add(m);
      dustParticles.push({
        mesh: m,
        vel: new THREE.Vector3(),
        age: 99,
        life: 1.0
      });
    }
    let dustIdx = 0;
    let dustEmitTimer = 0;

    function spawnDust(pos, velX, velY, velZ, scale, life) {
      const p = dustParticles[dustIdx];
      dustIdx = (dustIdx + 1) % dustCount;
      p.mesh.position.copy(pos);
      p.mesh.scale.setScalar(scale);
      p.mesh.visible = true;
      p.mesh.material.opacity = 0.42;
      p.vel.set(velX, velY, velZ);
      p.age = 0;
      p.life = life;
    }

    // --- STATE & PHYSICS PARAMETERS ---
    const startX = 0;
    const startZ = 0;
    const startY = terrain.getHeight(startX, startZ);

    const state = {
      position: new THREE.Vector3(startX, startY, startZ),
      hullYaw: 0, // 0 = facing North (-Z)
      speed: 0,   // m/s along hull forward
      turnRate: 0, // rad/s
      throttle: 0,
      braking: false,

      // World-space target aim controlled by mouse
      aimYaw: 0,
      aimPitch: 0.02, // slightly elevated across valley

      // Local turret angles (relative to hull)
      turretYaw: 0,
      sightPitch: 0.02,
      gunPitch: 0.02,
      turretSlewRate: 0,

      // Ballistic zeroing elevation offset (radians) added to barrel above sightline
      zeroAngleRad: 0,
      zeroRangeM: 0,

      // Recoil & suspension feedback
      barrelRecoil: 0,
      recoilKickPitch: 0,
      recoilKickVel: 0,
      accelPitch: 0,
      muzzleFlashTimer: 0,
      antennaPitch: 0,
      antennaPitchVel: 0,
      antennaRoll: 0,
      antennaRollVel: 0,

      // Reload state
      reloadTime: 3.2,
      reloadRemaining: 0,

      // Cached world vectors
      muzzleWorldPos: new THREE.Vector3(),
      muzzleWorldDir: new THREE.Vector3(0, 0, -1),
      sightWorldPos: new THREE.Vector3(),
      sightWorldDir: new THREE.Vector3(0, 0, -1),
      hullUp: new THREE.Vector3(0, 1, 0),
      hullForward: new THREE.Vector3(0, 0, -1)
    };

    root.position.copy(state.position);
    scene.add(root);

    // Pre-allocated math helpers
    const tmpQuat = new THREE.Quaternion();
    const tmpInvQuat = new THREE.Quaternion();
    const tmpTargetQuat = new THREE.Quaternion();
    const tmpRotX = new THREE.Quaternion();
    const tmpMat = new THREE.Matrix4();
    const tmpVecA = new THREE.Vector3();
    const tmpVecB = new THREE.Vector3();
    const tmpFwd = new THREE.Vector3();
    const tmpRight = new THREE.Vector3();
    const tmpUp = new THREE.Vector3();
    const xAxis = new THREE.Vector3(1, 0, 0);

    // Physical tuning constants
    const MAX_FWD_SPEED = 14.5;     // ~52 km/h off-road MBT speed
    const MAX_REV_SPEED = -6.2;     // ~22 km/h reverse
    const ACCEL_FWD = 8.2;          // m/s^2
    const ACCEL_REV = 6.0;
    const BRAKE_DECEL = 16.5;
    const COAST_DRAG = 3.2;
    const HULL_TURN_RATE = 0.88;    // rad/s (~50 deg/s)
    const TURRET_SLEW_SPEED = 0.96; // rad/s (~55 deg/s)
    const GUN_ELEV_SPEED = 0.56;    // rad/s (~32 deg/s)
    const GUN_MIN_PITCH = -0.175;   // -10 deg depression
    const GUN_MAX_PITCH = 0.64;     // +36.7 deg artillery elevation

    function updateHullTransform(dt) {
      // Sample 4 track contact corners to align hull accurately with hills
      const fx = -Math.sin(state.hullYaw);
      const fz = -Math.cos(state.hullYaw);
      const rx = Math.cos(state.hullYaw);
      const rz = -Math.sin(state.hullYaw);

      const hw = 1.55;
      const hl = 3.1;

      const flX = state.position.x + fx * hl - rx * hw;
      const flZ = state.position.z + fz * hl - rz * hw;
      const frX = state.position.x + fx * hl + rx * hw;
      const frZ = state.position.z + fz * hl + rz * hw;
      const rlX = state.position.x - fx * hl - rx * hw;
      const rlZ = state.position.z - fz * hl - rz * hw;
      const rrX = state.position.x - fx * hl + rx * hw;
      const rrZ = state.position.z - fz * hl + rz * hw;

      const hFL = terrain.getHeight(flX, flZ);
      const hFR = terrain.getHeight(frX, frZ);
      const hRL = terrain.getHeight(rlX, rlZ);
      const hRR = terrain.getHeight(rrX, rrZ);
      const hCenter = terrain.getHeight(state.position.x, state.position.z);

      const avgY = Math.max(hCenter, (hFL + hFR + hRL + hRR) * 0.25);
      state.position.y += (avgY - state.position.y) * Math.min(1, dt * 16);

      // Compute orthogonal surface basis: right, up, -forward
      tmpFwd.set(
        (flX + frX - rlX - rrX) * 0.5,
        (hFL + hFR - hRL - hRR) * 0.5,
        (flZ + frZ - rlZ - rrZ) * 0.5
      ).normalize();

      tmpRight.set(
        (frX + rrX - flX - rlX) * 0.5,
        (hFR + hRR - hFL - hRL) * 0.5,
        (frZ + rrZ - flZ - rlZ) * 0.5
      ).normalize();

      tmpUp.crossVectors(tmpRight, tmpFwd).normalize();
      tmpFwd.crossVectors(tmpUp, tmpRight).normalize();

      state.hullUp.copy(tmpUp);
      state.hullForward.copy(tmpFwd);

      tmpMat.makeBasis(tmpRight, tmpUp, tmpVecA.copy(tmpFwd).negate());
      tmpTargetQuat.setFromRotationMatrix(tmpMat);

      // Dynamic suspension rock (recoil + braking/acceleration pitch)
      const totalSuspPitch = state.recoilKickPitch + state.accelPitch;
      tmpRotX.setFromAxisAngle(xAxis, totalSuspPitch);
      tmpTargetQuat.multiply(tmpRotX);

      hullGroup.quaternion.slerp(tmpTargetQuat, Math.min(1, dt * 11));
      root.position.copy(state.position);
    }

    function triggerFire(reloadDuration) {
      state.reloadTime = reloadDuration || 3.2;
      state.reloadRemaining = state.reloadTime;
      state.barrelRecoil = 0.52;
      state.muzzleFlashTimer = 0.14;
      muzzleLight.intensity = 9.0;

      // Directional hull recoil rock opposite turret direction!
      const relYaw = state.turretYaw;
      state.recoilKickVel += Math.cos(relYaw) * 0.28;
      state.antennaPitchVel -= Math.cos(relYaw) * 3.8;
      state.antennaRollVel += Math.sin(relYaw) * 3.2;

      // Muzzle blast dust ring beneath cannon tip
      const mp = state.muzzleWorldPos;
      const md = state.muzzleWorldDir;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        spawnDust(
          tmpVecA.set(mp.x + md.x * 0.5, mp.y - 0.3, mp.z + md.z * 0.5),
          md.x * 10 + Math.cos(ang) * 4.5,
          1.2 + Math.random() * 2.4,
          md.z * 10 + Math.sin(ang) * 4.5,
          0.9 + Math.random() * 0.7,
          0.9 + Math.random() * 0.5
        );
      }
    }

    function update(dt, input, isScoped) {
      // 1. WASD Hull Movement & Track Physics
      let moveCmd = 0;
      if (input.w) moveCmd += 1;
      if (input.s) moveCmd -= 1;

      let turnCmd = 0;
      if (input.a) turnCmd += 1;
      if (input.d) turnCmd -= 1;

      state.braking = !!input.space;
      state.throttle = Math.abs(moveCmd) + Math.abs(turnCmd) * 0.45;

      // Slope gravity assist/resistance along hull forward vector
      const slopeGravity = -state.hullForward.y * 9.81 * 0.45;

      const prevSpeed = state.speed;
      if (state.braking) {
        if (Math.abs(state.speed) < BRAKE_DECEL * dt) {
          state.speed = 0;
        } else {
          state.speed -= Math.sign(state.speed) * BRAKE_DECEL * dt;
        }
      } else if (moveCmd > 0) {
        const accel = state.speed < 0 ? BRAKE_DECEL : ACCEL_FWD;
        state.speed = Math.min(MAX_FWD_SPEED, state.speed + (accel + slopeGravity) * dt);
      } else if (moveCmd < 0) {
        const accel = state.speed > 0 ? BRAKE_DECEL : ACCEL_REV;
        state.speed = Math.max(MAX_REV_SPEED, state.speed - (accel - slopeGravity) * dt);
      } else {
        // Rolling friction
        const drag = COAST_DRAG * dt;
        if (Math.abs(state.speed) <= drag) {
          state.speed = 0;
        } else {
          state.speed -= Math.sign(state.speed) * drag;
        }
        // Subtle hill creep if brake isn't held
        if (Math.abs(state.hullForward.y) > 0.14) {
          state.speed += slopeGravity * 0.25 * dt;
        }
      }

      // Hull turning (neutral steer when stopped; invert A/D gently when reversing for natural driving)
      const reverseInvert = state.speed < -0.6 ? -1 : 1;
      const targetTurn = state.braking ? 0 : turnCmd * reverseInvert * HULL_TURN_RATE;
      state.turnRate += (targetTurn - state.turnRate) * Math.min(1, dt * 8);
      state.hullYaw = wrapAngle(state.hullYaw + state.turnRate * dt);

      // Advance hull world X/Z within playable proving-ground boundaries
      const fx = -Math.sin(state.hullYaw);
      const fz = -Math.cos(state.hullYaw);
      state.position.x = clamp(state.position.x + fx * state.speed * dt, -520, 520);
      state.position.z = clamp(state.position.z + fz * state.speed * dt, -920, 260);

      // Dynamic pitch squat/dive on throttle & braking
      const linearAccel = (state.speed - prevSpeed) / Math.max(dt, 0.001);
      const targetAccelPitch = clamp(linearAccel * 0.0045, -0.04, 0.04);
      state.accelPitch += (targetAccelPitch - state.accelPitch) * Math.min(1, dt * 8);

      // Spring-damper hull recoil oscillation
      const kSpring = 38.0;
      const cDamp = 7.5;
      state.recoilKickVel += (-kSpring * state.recoilKickPitch - cDamp * state.recoilKickVel) * dt;
      state.recoilKickPitch += state.recoilKickVel * dt;

      // Brake lights glow when braking or reversing
      brakeLightMat.emissiveIntensity = (state.braking || moveCmd < 0) ? 1.8 : 0.22;

      // Animate tracks & road wheels differentially
      const leftTrackVel = state.speed - state.turnRate * 1.45;
      const rightTrackVel = state.speed + state.turnRate * 1.45;
      leftTrackTex.offset.y = (leftTrackTex.offset.y + leftTrackVel * dt * 0.55) % 1;
      rightTrackTex.offset.y = (rightTrackTex.offset.y + rightTrackVel * dt * 0.55) % 1;
      for (let i = 0; i < leftWheels.length; i++) {
        leftWheels[i].rotation.x -= (leftTrackVel * dt) / 0.39;
        rightWheels[i].rotation.x -= (rightTrackVel * dt) / 0.39;
      }

      // Emit track dust clouds when rolling
      const absActivity = Math.abs(state.speed) + Math.abs(state.turnRate) * 2.0;
      if (absActivity > 1.2) {
        dustEmitTimer -= dt;
        if (dustEmitTimer <= 0) {
          dustEmitTimer = clamp(0.22 / (absActivity * 0.28), 0.035, 0.16);
          const rx = Math.cos(state.hullYaw);
          const rz = -Math.sin(state.hullYaw);
          [-1.4, 1.4].forEach((side) => {
            tmpVecB.set(
              state.position.x - fx * 3.1 + rx * side,
              state.position.y + 0.35,
              state.position.z - fz * 3.1 + rz * side
            );
            spawnDust(
              tmpVecB,
              (Math.random() - 0.5) * 1.6 - fx * 1.2,
              0.7 + Math.random() * 1.1,
              (Math.random() - 0.5) * 1.6 - fz * 1.2,
              0.42 + Math.random() * 0.35,
              0.75 + Math.random() * 0.45
            );
          });
        }
      }

      // Align hull to terrain
      updateHullTransform(dt);

      // 2. Two-Axis Stabilized Independent Turret Rotation & Gun Elevation
      // Transform world-space mouse aim direction into hull-local coordinates!
      const cosP = Math.cos(state.aimPitch);
      const worldAim = tmpVecA.set(
        -Math.sin(state.aimYaw) * cosP,
        Math.sin(state.aimPitch),
        -Math.cos(state.aimYaw) * cosP
      );
      tmpInvQuat.copy(hullGroup.quaternion).invert();
      const localAim = tmpVecB.copy(worldAim).applyQuaternion(tmpInvQuat).normalize();

      const desiredLocalYaw = Math.atan2(-localAim.x, -localAim.z);
      const desiredSightPitch = clamp(
        Math.asin(clamp(localAim.y, -1, 1)),
        GUN_MIN_PITCH,
        GUN_MAX_PITCH
      );

      // Compute gravity-aligned world gun aim (true cant compensation on sloped hills!)
      const gunWorldPitch = clamp(state.aimPitch + state.zeroAngleRad, -0.25, 0.78);
      const cosGP = Math.cos(gunWorldPitch);
      const worldGunAim = tmpVecA.set(
        -Math.sin(state.aimYaw) * cosGP,
        Math.sin(gunWorldPitch),
        -Math.cos(state.aimYaw) * cosGP
      );
      const localGunAim = tmpVecB.copy(worldGunAim).applyQuaternion(tmpInvQuat).normalize();
      const desiredGunPitch = clamp(
        Math.asin(clamp(localGunAim.y, -1, 1)),
        GUN_MIN_PITCH,
        GUN_MAX_PITCH + 0.14
      );

      // Slew turret smoothly toward desired azimuth
      const yawDiff = wrapAngle(desiredLocalYaw - state.turretYaw);
      const slewBoost = isScoped ? 1.55 : 1.0; // crisp response inside gunner optics
      const maxYawStep = TURRET_SLEW_SPEED * slewBoost * dt;
      let appliedYawStep;
      if (Math.abs(yawDiff) <= maxYawStep) {
        appliedYawStep = yawDiff;
      } else {
        appliedYawStep = Math.sign(yawDiff) * maxYawStep;
      }
      state.turretYaw = wrapAngle(state.turretYaw + appliedYawStep);
      state.turretSlewRate = Math.abs(appliedYawStep) / Math.max(dt, 0.001);

      // Elevate sight & gun smoothly
      const maxPitchStep = GUN_ELEV_SPEED * slewBoost * dt;
      const sightDiff = desiredSightPitch - state.sightPitch;
      state.sightPitch += clamp(sightDiff, -maxPitchStep, maxPitchStep);

      const gunDiff = desiredGunPitch - state.gunPitch;
      state.gunPitch += clamp(gunDiff, -maxPitchStep * 1.4, maxPitchStep * 1.4);

      turretGroup.rotation.y = state.turretYaw;
      sightPivot.rotation.x = state.sightPitch;
      gunPivot.rotation.x = state.gunPitch;

      // 3. Hydraulic barrel recoil recovery & muzzle flash decay
      if (state.barrelRecoil > 0.0005) {
        state.barrelRecoil *= Math.exp(-dt * 4.8);
      } else {
        state.barrelRecoil = 0;
      }
      barrelRecoilGroup.position.z = state.barrelRecoil;

      if (state.muzzleFlashTimer > 0) {
        state.muzzleFlashTimer = Math.max(0, state.muzzleFlashTimer - dt);
        muzzleLight.intensity = (state.muzzleFlashTimer / 0.14) * 9.0;
      } else {
        muzzleLight.intensity = 0;
      }

      // Whip antenna subtle spring sway
      state.antennaPitchVel += (-26 * state.antennaPitch - 3.6 * state.antennaPitchVel - linearAccel * 0.04) * dt;
      state.antennaPitch = clamp(state.antennaPitch + state.antennaPitchVel * dt, -0.45, 0.45);
      state.antennaRollVel += (-26 * state.antennaRoll - 3.6 * state.antennaRollVel + state.turnRate * 0.8) * dt;
      state.antennaRoll = clamp(state.antennaRoll + state.antennaRollVel * dt, -0.45, 0.45);
      antennaGroup.rotation.set(state.antennaPitch, 0, state.antennaRoll);

      // 4. Reload countdown
      if (state.reloadRemaining > 0) {
        state.reloadRemaining = Math.max(0, state.reloadRemaining - dt);
      }

      // 5. Update world matrices & expose exact muzzle and sightline rays
      root.updateMatrixWorld(true);
      muzzleNode.getWorldPosition(state.muzzleWorldPos);
      muzzleNode.getWorldQuaternion(tmpQuat);
      state.muzzleWorldDir.set(0, 0, -1).applyQuaternion(tmpQuat).normalize();

      scopeMount.getWorldPosition(state.sightWorldPos);
      scopeMount.getWorldQuaternion(tmpQuat);
      state.sightWorldDir.set(0, 0, -1).applyQuaternion(tmpQuat).normalize();

      // 6. Update track dust particles
      for (let i = 0; i < dustCount; i++) {
        const p = dustParticles[i];
        if (!p.mesh.visible) continue;
        p.age += dt;
        if (p.age >= p.life) {
          p.mesh.visible = false;
          continue;
        }
        p.mesh.position.addScaledVector(p.vel, dt);
        p.vel.multiplyScalar(1 - dt * 1.4);
        const frac = p.age / p.life;
        p.mesh.scale.addScalar(dt * 1.35);
        p.mesh.material.opacity = 0.36 * (1 - frac);
      }
    }

    // Initialize world transform once
    updateHullTransform(1.0);
    root.updateMatrixWorld(true);

    return {
      root,
      hullGroup,
      turretGroup,
      sightPivot,
      gunPivot,
      scopeMount,
      muzzleNode,
      state,
      update,
      triggerFire,
      canFire() {
        return state.reloadRemaining <= 0;
      },
      getWorldTurretYaw() {
        // Compute world azimuth of sightline (0 = North, positive = CCW)
        return Math.atan2(-state.sightWorldDir.x, -state.sightWorldDir.z);
      },
      getWorldGunElevationDeg() {
        return THREE.MathUtils.radToDeg(Math.asin(clamp(state.muzzleWorldDir.y, -1, 1)));
      },
      getWorldSightElevationDeg() {
        return THREE.MathUtils.radToDeg(Math.asin(clamp(state.sightWorldDir.y, -1, 1)));
      }
    };
  }

  TankSim.Tank = {
    createPlayerTank
  };
})(window);
