(function (global) {
  'use strict';

  const TankSim = (global.TankSim = global.TankSim || {});

  function createBullseyeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Steel plate backing
    ctx.fillStyle = '#20262b';
    ctx.fillRect(0, 0, 256, 256);

    // High-contrast orange/white military range target rings
    const rings = [
      { r: 112, col: '#f8fafc' },
      { r: 86, col: '#ea580c' },
      { r: 58, col: '#f8fafc' },
      { r: 32, col: '#dc2626' },
      { r: 12, col: '#fde047' }
    ];
    rings.forEach((ring) => {
      ctx.beginPath();
      ctx.arc(128, 128, ring.r, 0, Math.PI * 2);
      ctx.fillStyle = ring.col;
      ctx.fill();
    });

    // Crosshair lines
    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 12);
    ctx.lineTo(128, 244);
    ctx.moveTo(12, 128);
    ctx.lineTo(244, 128);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createTagTexture(code, rangeLabel) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#11161c';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 88);

    ctx.fillStyle = '#fb923c';
    ctx.font = '700 32px "Chakra Petch", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(code + ' · ' + rangeLabel, 128, 60);

    return new THREE.CanvasTexture(canvas);
  }

  // Exact segment-vs-sphere intersection: returns t in [0, 1] or null
  function segmentSphereHit(p0, p1, center, radius) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dz = p1.z - p0.z;
    const fx = p0.x - center.x;
    const fy = p0.y - center.y;
    const fz = p0.z - center.z;

    const a = dx * dx + dy * dy + dz * dz;
    if (a < 1e-9) return null;
    const b = 2 * (fx * dx + fy * dy + fz * dz);
    const c = fx * fx + fy * fy + fz * fz - radius * radius;

    let disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    disc = Math.sqrt(disc);
    const t1 = (-b - disc) / (2 * a);
    const t2 = (-b + disc) / (2 * a);
    if (t1 >= 0 && t1 <= 1) return t1;
    if (t2 >= 0 && t2 <= 1) return t2;
    return null;
  }

  // Exact segment-vs-AABB intersection in local space
  function segmentBoxHit(p0, p1, halfExtents) {
    let tmin = 0;
    let tmax = 1;
    const axes = ['x', 'y', 'z'];
    for (let i = 0; i < 3; i++) {
      const ax = axes[i];
      const d = p1[ax] - p0[ax];
      const minB = -halfExtents[ax];
      const maxB = halfExtents[ax];
      if (Math.abs(d) < 1e-8) {
        if (p0[ax] < minB || p0[ax] > maxB) return null;
      } else {
        let t1 = (minB - p0[ax]) / d;
        let t2 = (maxB - p0[ax]) / d;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }

  function createTargetRange(scene, terrain) {
    const bullseyeTex = createBullseyeTexture();

    const targetConfigs = [
      { id: 'T-01', name: 'Zeroing Plate',       x: -24,  z: -199, type: 'tank',   yaw: 0.12 },
      { id: 'T-02', name: 'East Flank Scout',    x: 78,   z: -238, type: 'tank',   yaw: -0.35 },
      { id: 'T-03', name: 'Valley Floor MBT',    x: -58,  z: -345, type: 'tank',   yaw: 0.22 },
      { id: 'T-04', name: 'West Ridge Dummy',    x: -148, z: -372, type: 'tank',   yaw: 0.42 },
      { id: 'T-05', name: 'Valley Rail Patrol',  x: 18,   z: -450, type: 'moving', yaw: Math.PI * 0.5, patrolSpan: 44, patrolSpeed: 6.2 },
      { id: 'T-06', name: 'East Knoll Armor',    x: 178,  z: -488, type: 'tank',   yaw: -0.45 },
      { id: 'T-07', name: 'Saddle Bunker',       x: -46,  z: -598, type: 'bunker', yaw: 0.08 },
      { id: 'T-08', name: 'Mid-East Terrace',    x: 188,  z: -674, type: 'tank',   yaw: -0.28 },
      { id: 'T-09', name: 'Long Rail Patrol',    x: -26,  z: -760, type: 'moving', yaw: Math.PI * 0.5, patrolSpan: 58, patrolSpeed: 7.4 },
      { id: 'T-10', name: 'West Arty Ridge',     x: -222, z: -820, type: 'tank',   yaw: 0.34 },
      { id: 'T-11', name: 'Far Escarpment Post', x: 138,  z: -910, type: 'bunker', yaw: -0.18 },
      { id: 'T-12', name: '1000m Sniper Crown',  x: 18,   z: -1000, type: 'tank',  yaw: 0.0 }
    ];

    const targets = [];
    const thermalMaterials = [];

    function makeSteelMat(hex) {
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.65,
        metalness: 0.42,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0
      });
      thermalMaterials.push({ mat: m, baseColor: hex, hotColor: 0xe2f8ff });
      return m;
    }

    function makeOrangeMat() {
      const m = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        roughness: 0.5,
        metalness: 0.2,
        emissive: new THREE.Color(0x3a1200),
        emissiveIntensity: 0.25
      });
      thermalMaterials.push({ mat: m, baseColor: 0xf97316, hotColor: 0xffffff });
      return m;
    }

    const railMat = new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.85, metalness: 0.55 });

    targetConfigs.forEach((cfg, idx) => {
      const baseDist = Math.round(Math.hypot(cfg.x, cfg.z));
      const root = new THREE.Group();
      const bodyPivot = new THREE.Group(); // tilts backward when knocked down!
      root.add(bodyPivot);

      const steelMat = makeSteelMat(cfg.type === 'bunker' ? 0x3f4348 : 0x2a3137);
      const trimMat = makeOrangeMat();
      const bullMat = new THREE.MeshStandardMaterial({
        map: bullseyeTex,
        roughness: 0.45,
        metalness: 0.15,
        emissive: new THREE.Color(0x221004),
        emissiveIntensity: 0.18
      });
      thermalMaterials.push({ mat: bullMat, baseColor: 0xffffff, hotColor: 0xffffff });

      let hullHalfExtents;
      let critLocalOffset;
      let critRadius;
      let maxHp;

      if (cfg.type === 'bunker') {
        // Fortified artillery emplacement / concrete casemate with steel bullseye core
        maxHp = 180;
        hullHalfExtents = new THREE.Vector3(4.6, 2.2, 3.2);
        critLocalOffset = new THREE.Vector3(0, 2.1, 0);
        critRadius = 1.95;

        const base = new THREE.Mesh(new THREE.BoxGeometry(9.0, 3.2, 5.8), steelMat);
        base.position.set(0, 1.6, 0);
        base.castShadow = true;
        bodyPivot.add(base);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.75, 6.4), steelMat);
        roof.position.set(0, 3.5, 0);
        bodyPivot.add(roof);

        // High-vis orange corner chevrons
        [-4.2, 4.2].forEach((sx) => {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 6.0), trimMat);
          strip.position.set(sx, 1.65, 0);
          bodyPivot.add(strip);
        });

        // Bullseye armored plate facing South (+Z toward player)
        const plate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.9, 0.35), bullMat);
        plate.position.set(0, 1.95, 3.02);
        bodyPivot.add(plate);
      } else {
        // Armored Tank Target Silhouette (slightly generous 1.15x training scale so 800-1000m sniping feels crisp!)
        maxHp = cfg.type === 'moving' ? 120 : 140;
        hullHalfExtents = new THREE.Vector3(2.35, 1.45, 3.85);
        critLocalOffset = new THREE.Vector3(0, 2.55, 0);
        critRadius = 1.65;

        // Heavy steel base plinth
        const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 7.2), steelMat);
        hull.position.set(0, 1.05, 0);
        hull.castShadow = true;
        bodyPivot.add(hull);

        // Orange lower stripe for high visibility over hills
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.36, 7.35), trimMat);
        stripe.position.set(0, 1.68, 0);
        bodyPivot.add(stripe);

        // Turret silhouette (CRITICAL ZONE!)
        const turret = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.35, 3.5), steelMat);
        turret.position.set(0, 2.48, 0.1);
        turret.castShadow = true;
        bodyPivot.add(turret);

        // Dummy cannon tube pointing toward firing plateau (+Z)
        const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 4.8, 8), steelMat);
        gun.rotation.x = Math.PI / 2;
        gun.position.set(0, 2.55, 3.4);
        bodyPivot.add(gun);

        // Large high-visibility bullseye calibration discs mounted on front & side of turret
        const discFront = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.15, 0.25), bullMat);
        discFront.position.set(0, 2.58, 1.92);
        bodyPivot.add(discFront);

        const discSideL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.05, 2.55), bullMat);
        discSideL.position.set(-1.55, 2.58, 0.1);
        const discSideR = discSideL.clone();
        discSideR.position.x = 1.55;
        bodyPivot.add(discSideL, discSideR);
      }

      // Overhead target identification pennant pole (makes spotting at 800-1000m clear and tactile)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 6), steelMat);
      pole.position.set(0, 5.1, -0.5);
      bodyPivot.add(pole);

      const tagTex = createTagTexture(cfg.id, baseDist + 'm');
      const tagBoard = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.4, 0.18),
        new THREE.MeshBasicMaterial({ map: tagTex })
      );
      tagBoard.position.set(0, 7.3, -0.5);
      bodyPivot.add(tagBoard);

      // Build visible rail tracks for moving patrol dummies!
      let railMesh = null;
      if (cfg.type === 'moving') {
        const span = cfg.patrolSpan;
        const railGroup = new THREE.Group();
        const railSegs = 20;
        const ptsL = [];
        const ptsR = [];
        for (let s = 0; s <= railSegs; s++) {
          const rx = cfg.x - span + (s / railSegs) * span * 2;
          const ry = terrain.getHeight(rx, cfg.z) + 0.15;
          ptsL.push(new THREE.Vector3(rx, ry, cfg.z - 1.2));
          ptsR.push(new THREE.Vector3(rx, ry, cfg.z + 1.2));
        }
        const railLineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.65 });
        railGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsL), railLineMat));
        railGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsR), railLineMat));

        // End bumpers
        [-span, span].forEach((offset) => {
          const bx = cfg.x + offset;
          const by = terrain.getHeight(bx, cfg.z);
          const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 3.6), railMat);
          bumper.position.set(bx, by + 0.7, cfg.z);
          railGroup.add(bumper);
        });
        scene.add(railGroup);
        railMesh = railGroup;
      }

      // Subtle fire / smoke plume mesh that activates when destroyed!
      const fireLight = new THREE.PointLight(0xff6b2b, 0, 26, 2);
      fireLight.position.set(0, 3.4, 0);
      root.add(fireLight);

      const y0 = terrain.getHeight(cfg.x, cfg.z);
      root.position.set(cfg.x, y0, cfg.z);
      root.rotation.y = cfg.yaw || 0;
      scene.add(root);

      targets.push({
        id: cfg.id,
        name: cfg.name,
        type: cfg.type,
        baseX: cfg.x,
        baseZ: cfg.z,
        nominalDist: baseDist,
        patrolSpan: cfg.patrolSpan || 0,
        patrolSpeed: cfg.patrolSpeed || 0,
        patrolPhase: idx * 1.37,
        velocity: new THREE.Vector3(),
        root,
        bodyPivot,
        tagBoard,
        fireLight,
        steelMat,
        railMesh,
        position: root.position,
        hullHalfExtents,
        critLocalOffset,
        critRadius,
        maxHp,
        hp: maxHp,
        destroyed: false,
        knockdownAngle: 0,
        resetTimer: 0,
        hitFlashTimer: 0,
        hitsTaken: 0,
        kills: 0
      });
    });

    const tmpInvMat = new THREE.Matrix4();
    const tmpP0 = new THREE.Vector3();
    const tmpP1 = new THREE.Vector3();
    const tmpCritWorld = new THREE.Vector3();
    const tmpHullCenter = new THREE.Vector3();
    const tmpHitPt = new THREE.Vector3();

    function applyDamage(target, damage, zone, hitPoint) {
      if (target.destroyed) return { killed: false, alreadyDestroyed: true };
      target.hp = Math.max(0, target.hp - damage);
      target.hitsTaken++;
      target.hitFlashTimer = 0.25;

      // Kick visual recoil jolt
      target.knockdownAngle = Math.min(0.28, target.knockdownAngle + 0.14);

      if (target.hp <= 0) {
        target.destroyed = true;
        target.kills++;
        target.resetTimer = 12.0; // auto-reset dummy after 12s for continuous practice
        return { killed: true, alreadyDestroyed: false };
      }
      return { killed: false, alreadyDestroyed: false };
    }

    /**
     * Swept segment collision check against all live targets.
     * Checks CRITICAL bullseye/turret zone first, then HULL bounding box.
     */
    function checkSegmentHit(p0, p1) {
      let best = null;

      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (t.destroyed) continue;

        // Broad-phase sphere reject (fast!)
        const midX = (p0.x + p1.x) * 0.5 - t.position.x;
        const midZ = (p0.z + p1.z) * 0.5 - t.position.z;
        const segHalf = p0.distanceTo(p1) * 0.5 + 10;
        if (midX * midX + midZ * midZ > segHalf * segHalf) continue;

        t.root.updateMatrixWorld();

        // 1. Critical / Bullseye turret sphere
        tmpCritWorld.copy(t.critLocalOffset).applyMatrix4(t.root.matrixWorld);
        const tCrit = segmentSphereHit(p0, p1, tmpCritWorld, t.critRadius);
        if (tCrit !== null && (!best || tCrit < best.t)) {
          tmpHitPt.lerpVectors(p0, p1, tCrit);
          best = { target: t, zone: 'CRITICAL', t: tCrit, point: tmpHitPt.clone() };
          continue;
        }

        // 2. Hull local OBB
        tmpInvMat.copy(t.root.matrixWorld).invert();
        tmpP0.copy(p0).applyMatrix4(tmpInvMat);
        tmpP1.copy(p1).applyMatrix4(tmpInvMat);
        // Shift box vertically so center sits at y = hullHalfExtents.y
        tmpP0.y -= t.hullHalfExtents.y;
        tmpP1.y -= t.hullHalfExtents.y;

        const tHull = segmentBoxHit(tmpP0, tmpP1, t.hullHalfExtents);
        if (tHull !== null && (!best || tHull < best.t)) {
          tmpHitPt.lerpVectors(p0, p1, tHull);
          best = { target: t, zone: 'DIRECT', t: tHull, point: tmpHitPt.clone() };
        }
      }

      return best;
    }

    /**
     * Raycast for Laser Rangefinder (LRF) against all targets up to maxDist.
     */
    function raycastTargets(origin, dir, maxDist) {
      const end = origin.clone().addScaledVector(dir, maxDist || 2200);
      const hit = checkSegmentHit(origin, end);
      if (!hit) return null;
      return {
        target: hit.target,
        zone: hit.zone,
        point: hit.point,
        distance: origin.distanceTo(hit.point)
      };
    }

    /**
     * Splash damage check for HE Artillery rounds.
     */
    function checkSplash(impactPoint, blastRadius, maxSplashDamage) {
      const results = [];
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (t.destroyed) continue;
        tmpHullCenter.set(t.position.x, t.position.y + 1.8, t.position.z);
        const dist = impactPoint.distanceTo(tmpHullCenter);
        if (dist <= blastRadius + 2.2) {
          const falloff = Math.max(0.2, 1 - dist / (blastRadius + 2.2));
          const dmg = Math.round(maxSplashDamage * falloff);
          const res = applyDamage(t, dmg, 'SPLASH', impactPoint);
          results.push({ target: t, distance: dist, damage: dmg, killed: res.killed });
        }
      }
      return results;
    }

    /**
     * Artillery Spotter miss analyzer: finds nearest live target within 75m
     * and computes SHORT/LONG and LEFT/RIGHT corrections relative to shooter's sightline!
     */
    function analyzeMiss(impactPoint, shooterPos) {
      let nearest = null;
      let nearestDist = 75;
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const d = Math.hypot(impactPoint.x - t.position.x, impactPoint.z - t.position.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = t;
        }
      }
      if (!nearest) return null;

      // Horizontal sightline unit vector from shooter to target
      const losX = nearest.position.x - shooterPos.x;
      const losZ = nearest.position.z - shooterPos.z;
      const losLen = Math.hypot(losX, losZ) || 1;
      const fwdX = losX / losLen;
      const fwdZ = losZ / losLen;
      // Right vector = (-fwdZ, fwdX) in XZ plane? Check: fwd=(0,-1) => right=(+1, 0) => (-(-1), 0) = (+1, 0)! YES!
      const rightX = -fwdZ;
      const rightZ = fwdX;

      const offX = impactPoint.x - nearest.position.x;
      const offZ = impactPoint.z - nearest.position.z;

      const rangeErr = offX * fwdX + offZ * fwdZ;   // + = LONG, - = SHORT
      const lateralErr = offX * rightX + offZ * rightZ; // + = RIGHT, - = LEFT

      return {
        target: nearest,
        totalOffset: nearestDist,
        rangeErr,
        lateralErr
      };
    }

    function resetAll() {
      targets.forEach((t) => {
        t.hp = t.maxHp;
        t.destroyed = false;
        t.knockdownAngle = 0;
        t.resetTimer = 0;
        t.bodyPivot.rotation.x = 0;
        t.fireLight.intensity = 0;
      });
    }

    let thermalEnabled = false;
    function setThermalMode(enabled) {
      thermalEnabled = enabled;
      thermalMaterials.forEach((entry) => {
        if (enabled) {
          entry.mat.emissive.setHex(entry.hotColor);
          entry.mat.emissiveIntensity = 1.45;
        } else {
          entry.mat.emissive.setHex(entry.baseColor === 0xf97316 ? 0x3a1200 : 0x000000);
          entry.mat.emissiveIntensity = entry.baseColor === 0xf97316 ? 0.25 : 0;
        }
      });
    }

    function update(dt, timeSec, playerPos) {
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];

        // Moving patrol targets glide along their hillside rails smoothly
        if (t.type === 'moving' && !t.destroyed) {
          const prevX = t.position.x;
          t.patrolPhase += (t.patrolSpeed / t.patrolSpan) * dt;
          const newX = t.baseX + Math.sin(t.patrolPhase) * t.patrolSpan;
          const newY = terrain.getHeight(newX, t.baseZ);
          t.position.set(newX, newY, t.baseZ);
          t.velocity.set((newX - prevX) / Math.max(dt, 0.001), 0, 0);
        } else {
          t.velocity.set(0, 0, 0);
        }

        // Keep overhead tag readable from player's position
        if (playerPos) {
          const dx = playerPos.x - t.position.x;
          const dz = playerPos.z - t.position.z;
          t.tagBoard.rotation.y = Math.atan2(dx, dz) - t.root.rotation.y;
        }

        // Knockdown hinge animation & auto-reset
        if (t.destroyed) {
          t.knockdownAngle += (-1.38 - t.knockdownAngle) * Math.min(1, dt * 6.5);
          t.bodyPivot.rotation.x = t.knockdownAngle;
          t.fireLight.intensity = 3.2 + Math.sin(timeSec * 18 + i) * 1.1;

          t.resetTimer -= dt;
          if (t.resetTimer <= 0) {
            t.hp = t.maxHp;
            t.destroyed = false;
            t.fireLight.intensity = 0;
          }
        } else {
          t.knockdownAngle *= Math.exp(-dt * 7);
          t.bodyPivot.rotation.x = t.knockdownAngle;
          t.fireLight.intensity = 0;
        }

        // Brief bright armor impact flash
        if (t.hitFlashTimer > 0) {
          t.hitFlashTimer = Math.max(0, t.hitFlashTimer - dt);
          if (!thermalEnabled) {
            t.steelMat.emissive.setHex(0xff8822);
            t.steelMat.emissiveIntensity = (t.hitFlashTimer / 0.25) * 1.4;
          }
        } else if (!thermalEnabled) {
          t.steelMat.emissiveIntensity = 0;
        }
      }
    }

    return {
      targets,
      update,
      applyDamage,
      checkSegmentHit,
      raycastTargets,
      checkSplash,
      analyzeMiss,
      resetAll,
      setThermalMode
    };
  }

  TankSim.Targets = {
    createTargetRange
  };
})(window);
