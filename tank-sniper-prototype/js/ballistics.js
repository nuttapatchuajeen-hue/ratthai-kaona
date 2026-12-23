(function (global) {
  'use strict';

  const TankSim = (global.TankSim = global.TankSim || {});

  const GRAVITY = 9.81; // True Earth gravity (m/s^2)
  const SIM_SUBSTEP = 0.008;

  const AMMO_TYPES = {
    APHE: {
      id: 'APHE',
      key: '1',
      name: 'AP-HE SNIPER',
      shortName: 'AP-HE',
      caliber: '120mm',
      velocity: 280,     // m/s — clear, rewarding parabolic drop & travel time from 200m to 1000m
      drag: 0.00018,     // quadratic drag coeff (1/m)
      reloadTime: 3.0,
      directDamage: 120,
      critDamage: 240,
      splashRadius: 4.5,
      splashDamage: 45,
      tracerColor: 0xffd166,
      trailColor: 0xfde68a,
      description: 'Balanced long-range sniper round · 280 m/s'
    },
    HE_ARTY: {
      id: 'HE_ARTY',
      key: '2',
      name: 'HE-ARTY HOWITZER',
      shortName: 'HE-ARTY',
      caliber: '120mm',
      velocity: 185,     // m/s — steep artillery arc with big splash radius
      drag: 0.00022,
      reloadTime: 3.6,
      directDamage: 145,
      critDamage: 240,
      splashRadius: 15.5,
      splashDamage: 115,
      tracerColor: 0xff6b35,
      trailColor: 0xfb923c,
      description: 'High-arc lobbing artillery · 185 m/s · 15m splash'
    },
    HVAP: {
      id: 'HVAP',
      key: '3',
      name: 'HVAP-T SABOT',
      shortName: 'HVAP-T',
      caliber: '120mm',
      velocity: 440,     // m/s — high-velocity flat trajectory for moving targets
      drag: 0.00012,
      reloadTime: 3.2,
      directDamage: 140,
      critDamage: 280,
      splashRadius: 2.2,
      splashDamage: 20,
      tracerColor: 0x38bdf8,
      trailColor: 0x7dd3fc,
      description: 'High-velocity precision round · 440 m/s'
    }
  };

  const AMMO_LIST = [AMMO_TYPES.APHE, AMMO_TYPES.HE_ARTY, AMMO_TYPES.HVAP];

  /**
   * 2D trajectory simulator using the EXACT same semi-implicit Euler + quadratic drag
   * physics step used by live 3D projectiles.
   * Returns { yAtRange, flightTime, apexY, reached }.
   */
  function simulate2DToRange(ammo, launchAngleRad, targetRangeX) {
    let x = 0;
    let y = 0;
    let vx = Math.cos(launchAngleRad) * ammo.velocity;
    let vy = Math.sin(launchAngleRad) * ammo.velocity;
    let t = 0;
    let apexY = 0;
    const dt = SIM_SUBSTEP;

    for (let step = 0; step < 3000; step++) {
      const prevX = x;
      const prevY = y;
      const prevT = t;

      const spd = Math.hypot(vx, vy);
      const dragAcc = -ammo.drag * spd;
      vx += vx * dragAcc * dt;
      vy += (vy * dragAcc - GRAVITY) * dt;
      x += vx * dt;
      y += vy * dt;
      t += dt;
      if (y > apexY) apexY = y;

      if (x >= targetRangeX) {
        const frac = (targetRangeX - prevX) / Math.max(x - prevX, 1e-6);
        return {
          yAtRange: prevY + (y - prevY) * frac,
          flightTime: prevT + dt * frac,
          apexY,
          reached: true
        };
      }
      if (y < -450 || vx <= 1) break;
    }
    return { yAtRange: -9999, flightTime: t, apexY, reached: false };
  }

  // Cache solved drop angles so reticle drawing is O(1) at 60fps
  const dropCache = new Map();

  /**
   * Solves the exact upward elevation angle (in radians) needed above a horizontal
   * sightline to hit a target at `rangeM` meters with height delta `deltaY` (default 0).
   */
  function solveBallisticSolution(ammo, rangeM, deltaY) {
    const dy = deltaY || 0;
    if (rangeM <= 2) {
      return { angleRad: 0, flightTime: 0, dropM: 0, apexM: 0, mils: 0, reachable: true };
    }

    const cacheKey = `${ammo.id}_${Math.round(rangeM)}_${Math.round(dy)}`;
    if (dropCache.has(cacheKey)) {
      return dropCache.get(cacheKey);
    }

    const losAngle = Math.atan2(dy, rangeM);
    let lo = losAngle;
    let hi = Math.min(0.76, losAngle + 0.68); // low-angle direct/artillery trajectory branch

    // Ensure upper bound reaches at least dy
    let testHi = simulate2DToRange(ammo, hi, rangeM);
    if (!testHi.reached || testHi.yAtRange < dy) {
      // Try 45 deg max-range angle
      hi = Math.PI * 0.25;
      testHi = simulate2DToRange(ammo, hi, rangeM);
      if (!testHi.reached || testHi.yAtRange < dy) {
        const out = { angleRad: hi - losAngle, flightTime: testHi.flightTime, dropM: 0, apexM: testHi.apexY, mils: (hi - losAngle) * 1000, reachable: false };
        dropCache.set(cacheKey, out);
        return out;
      }
    }

    let bestSim = testHi;
    for (let iter = 0; iter < 16; iter++) {
      const mid = (lo + hi) * 0.5;
      const sim = simulate2DToRange(ammo, mid, rangeM);
      if (sim.reached && sim.yAtRange >= dy) {
        hi = mid;
        bestSim = sim;
      } else {
        lo = mid;
      }
    }

    const launchAngle = (lo + hi) * 0.5;
    const angleAboveLOS = Math.max(0, launchAngle - losAngle);
    const result = {
      angleRad: angleAboveLOS,
      launchAngleRad: launchAngle,
      flightTime: bestSim.flightTime,
      dropM: rangeM * Math.tan(angleAboveLOS),
      apexM: bestSim.apexY,
      mils: angleAboveLOS * 1000,
      reachable: true
    };
    dropCache.set(cacheKey, result);
    return result;
  }

  function createScorchTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(12, 10, 8, 0.92)');
    grad.addColorStop(0.42, 'rgba(32, 26, 20, 0.72)');
    grad.addColorStop(0.75, 'rgba(55, 45, 34, 0.28)');
    grad.addColorStop(1, 'rgba(55, 45, 34, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createBallisticsSystem(scene, terrain, targetRange, callbacks) {
    const activeProjectiles = [];
    const explosions = [];
    const particles = [];
    const craters = [];
    const MAX_CRATERS = 36;
    const scorchTex = createScorchTexture();

    // Shared geometries
    const shellGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.45, 8);
    shellGeo.rotateX(Math.PI / 2);
    const glowGeo = new THREE.SphereGeometry(0.32, 8, 6);
    const fireballGeo = new THREE.SphereGeometry(1.0, 12, 10);
    const ringGeo = new THREE.RingGeometry(0.75, 1.0, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const particleGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const craterGeo = new THREE.PlaneGeometry(1, 1);
    craterGeo.rotateX(-Math.PI / 2);

    // Optional persistent 3D trajectory line of last shot (toggleable via B key)
    let showLastTrajectory = false;
    let lastTrajectoryLine = null;
    let lastTrajectoryPoints = [];

    function setTrajectoryVisible(visible) {
      showLastTrajectory = visible;
      if (lastTrajectoryLine) {
        lastTrajectoryLine.visible = visible;
      }
    }

    function updateLastTrajectoryLine(points, colorHex) {
      lastTrajectoryPoints = points;
      if (lastTrajectoryLine) {
        scene.remove(lastTrajectoryLine);
        lastTrajectoryLine.geometry.dispose();
        lastTrajectoryLine.material.dispose();
      }
      if (!points || points.length < 2) return;
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineDashedMaterial({
        color: colorHex || 0xfacc15,
        dashSize: 5,
        gapSize: 3,
        transparent: true,
        opacity: 0.72
      });
      lastTrajectoryLine = new THREE.Line(geo, mat);
      lastTrajectoryLine.computeLineDistances();
      lastTrajectoryLine.visible = showLastTrajectory;
      scene.add(lastTrajectoryLine);
    }

    function spawnCrater(pos, scale) {
      const mat = new THREE.MeshBasicMaterial({
        map: scorchTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const mesh = new THREE.Mesh(craterGeo, mat);
      const y = terrain.getHeight(pos.x, pos.z) + 0.12;
      mesh.position.set(pos.x, y, pos.z);
      const norm = terrain.getNormal(pos.x, pos.z);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);
      mesh.scale.setScalar(scale);
      scene.add(mesh);
      craters.push(mesh);
      if (craters.length > MAX_CRATERS) {
        const old = craters.shift();
        scene.remove(old);
        old.material.dispose();
      }
    }

    function spawnExplosion(pos, isHit, isCrit, ammo) {
      const power = ammo.id === 'HE_ARTY' ? 1.75 : isCrit ? 1.4 : isHit ? 1.1 : 0.95;

      // Bright flash fireball
      const fbMat = new THREE.MeshBasicMaterial({
        color: isCrit ? 0xfff0a0 : isHit ? 0xff9b35 : 0xd6b07c,
        transparent: true,
        opacity: 0.95
      });
      const fb = new THREE.Mesh(fireballGeo, fbMat);
      fb.position.copy(pos);
      fb.scale.setScalar(1.2 * power);
      scene.add(fb);

      // Ground shockwave ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: isHit ? 0xfbbf24 : 0xd6c7a3,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(pos.x, Math.max(pos.y, terrain.getHeight(pos.x, pos.z) + 0.35), pos.z);
      ring.scale.setScalar(1.5 * power);
      scene.add(ring);

      // Local dynamic point flash
      const light = new THREE.PointLight(isHit ? 0xff8c2b : 0xffd28a, 14 * power, 80 * power, 1.6);
      light.position.set(pos.x, pos.y + 2.0, pos.z);
      scene.add(light);

      explosions.push({
        fb,
        ring,
        light,
        power,
        age: 0,
        duration: 0.72 * power
      });

      // Plume of earth / dark smoke / glowing steel sparks (highly visible at 1000m in scope!)
      const count = isHit ? 28 : 22;
      for (let i = 0; i < count; i++) {
        const isSpark = isHit ? i < 14 : i < 5;
        const pMat = new THREE.MeshBasicMaterial({
          color: isSpark ? (isCrit ? 0xfef08a : 0xff922b) : (isHit ? 0x2b2927 : 0x7c6f5b),
          transparent: true,
          opacity: isSpark ? 1.0 : 0.78
        });
        const pm = new THREE.Mesh(particleGeo, pMat);
        pm.position.copy(pos);
        const ang = Math.random() * Math.PI * 2;
        const spd = isSpark ? (12 + Math.random() * 26) * power : (3 + Math.random() * 12) * power;
        const upSpd = isSpark ? (10 + Math.random() * 22) * power : (12 + Math.random() * 24) * power;
        const sc = isSpark ? (0.35 + Math.random() * 0.4) * power : (1.1 + Math.random() * 2.0) * power;
        pm.scale.setScalar(sc);
        scene.add(pm);

        particles.push({
          mesh: pm,
          vel: new THREE.Vector3(Math.cos(ang) * spd, upSpd, Math.sin(ang) * spd),
          gravity: isSpark ? 20.0 : 5.5,
          growRate: isSpark ? -0.4 : 2.6 * power,
          age: 0,
          life: isSpark ? (0.55 + Math.random() * 0.5) : (1.9 + Math.random() * 1.4)
        });
      }

      if (!isHit || ammo.id === 'HE_ARTY') {
        spawnCrater(pos, 5.5 * power);
      }
    }

    function fireShell(muzzlePos, muzzleDir, ammo, shooterOrigin) {
      const shellGroup = new THREE.Group();
      shellGroup.position.copy(muzzlePos);

      // Bright incandescent tracer core (scaled so you can track it across 1000m!)
      const bodyMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const bodyMesh = new THREE.Mesh(shellGeo, bodyMat);
      const glowMat = new THREE.MeshBasicMaterial({
        color: ammo.tracerColor,
        transparent: true,
        opacity: 0.92
      });
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      glowMesh.scale.set(1.1, 1.1, 3.6);
      shellGroup.add(bodyMesh, glowMesh);

      const tracerLight = new THREE.PointLight(ammo.tracerColor, 4.5, 32, 1.8);
      shellGroup.add(tracerLight);

      scene.add(shellGroup);

      // Parabolic glowing wake trail
      const MAX_TRAIL = 160;
      const trailPositions = new Float32Array(MAX_TRAIL * 3);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
      trailGeo.setDrawRange(0, 1);
      const trailMat = new THREE.LineBasicMaterial({
        color: ammo.trailColor,
        transparent: true,
        opacity: 0.82
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      trailLine.frustumCulled = false;
      scene.add(trailLine);

      // Record initial point
      trailPositions[0] = muzzlePos.x;
      trailPositions[1] = muzzlePos.y;
      trailPositions[2] = muzzlePos.z;

      const vel = muzzleDir.clone().normalize().multiplyScalar(ammo.velocity);
      const proj = {
        ammo,
        mesh: shellGroup,
        trailLine,
        trailPositions,
        trailCount: 1,
        maxTrail: MAX_TRAIL,
        trailSampleTimer: 0,
        fullArcPoints: [muzzlePos.clone()],
        pos: muzzlePos.clone(),
        prevPos: muzzlePos.clone(),
        vel,
        launchPos: shooterOrigin ? shooterOrigin.clone() : muzzlePos.clone(),
        launchDir: muzzleDir.clone().normalize(),
        age: 0,
        apexY: muzzlePos.y,
        alive: true
      };

      // Orient tracer forward
      shellGroup.lookAt(muzzlePos.clone().add(vel));
      activeProjectiles.push(proj);
      return proj;
    }

    const tmpNextPos = new THREE.Vector3();
    const tmpLookTarget = new THREE.Vector3();

    function cleanupProjectile(proj) {
      proj.alive = false;
      scene.remove(proj.mesh);
      proj.mesh.traverse((child) => {
        if (child.material && child.material.dispose) child.material.dispose();
      });
      scene.remove(proj.trailLine);
      proj.trailLine.geometry.dispose();
      proj.trailLine.material.dispose();
    }

    function resolveImpact(proj, impactPos, directHit) {
      proj.fullArcPoints.push(impactPos.clone());
      updateLastTrajectoryLine(proj.fullArcPoints, proj.ammo.tracerColor);

      const flightTime = proj.age;
      const distance = proj.launchPos.distanceTo(impactPos);
      // Actual vertical drop below straight line of launch bore
      const straightLineY = proj.launchPos.y + proj.launchDir.y * distance;
      const measuredDrop = Math.max(0, straightLineY - impactPos.y);

      if (directHit) {
        const isCrit = directHit.zone === 'CRITICAL';
        const dmg = isCrit ? proj.ammo.critDamage : proj.ammo.directDamage;
        const dmgRes = targetRange.applyDamage(directHit.target, dmg, directHit.zone, impactPos);
        spawnExplosion(impactPos, true, isCrit, proj.ammo);

        // Also check splash against neighboring dummies for HE-ARTY
        let splashHits = [];
        if (proj.ammo.splashRadius > 5) {
          splashHits = targetRange.checkSplash(impactPos, proj.ammo.splashRadius, proj.ammo.splashDamage)
            .filter((s) => s.target !== directHit.target);
        }

        if (callbacks && callbacks.onImpact) {
          callbacks.onImpact({
            hitType: isCrit ? 'CRITICAL' : 'DIRECT',
            target: directHit.target,
            damage: dmg,
            killed: dmgRes.killed,
            splashHits,
            impactPos: impactPos.clone(),
            distance,
            flightTime,
            measuredDrop,
            apexY: proj.apexY,
            ammo: proj.ammo
          });
        }
      } else {
        // Terrain impact — check splash damage against nearby targets
        const splashHits = targetRange.checkSplash(impactPos, proj.ammo.splashRadius, proj.ammo.splashDamage);
        const anySplash = splashHits.length > 0;
        spawnExplosion(impactPos, anySplash, false, proj.ammo);

        const missAnalysis = anySplash ? null : targetRange.analyzeMiss(impactPos, proj.launchPos);

        if (callbacks && callbacks.onImpact) {
          callbacks.onImpact({
            hitType: anySplash ? 'SPLASH' : 'MISS',
            target: anySplash ? splashHits[0].target : (missAnalysis ? missAnalysis.target : null),
            damage: anySplash ? splashHits[0].damage : 0,
            killed: anySplash ? splashHits.some((s) => s.killed) : false,
            splashHits,
            missAnalysis,
            impactPos: impactPos.clone(),
            distance,
            flightTime,
            measuredDrop,
            apexY: proj.apexY,
            ammo: proj.ammo
          });
        }
      }

      cleanupProjectile(proj);
    }

    function update(dt) {
      // 1. Sub-step active projectiles for accurate gravity drop & swept collisions
      for (let i = activeProjectiles.length - 1; i >= 0; i--) {
        const proj = activeProjectiles[i];
        if (!proj.alive) {
          activeProjectiles.splice(i, 1);
          continue;
        }

        let remaining = dt;
        let impacted = false;

        while (remaining > 1e-5 && !impacted) {
          const step = Math.min(SIM_SUBSTEP, remaining);
          remaining -= step;

          proj.prevPos.copy(proj.pos);

          const spd = proj.vel.length();
          const dragAcc = -proj.ammo.drag * spd;
          proj.vel.x += proj.vel.x * dragAcc * step;
          proj.vel.y += (proj.vel.y * dragAcc - GRAVITY) * step;
          proj.vel.z += proj.vel.z * dragAcc * step;

          tmpNextPos.copy(proj.pos).addScaledVector(proj.vel, step);
          proj.age += step;
          if (tmpNextPos.y > proj.apexY) proj.apexY = tmpNextPos.y;

          // Swept target dummy collision check FIRST
          const targetHit = targetRange.checkSegmentHit(proj.prevPos, tmpNextPos);
          if (targetHit) {
            proj.pos.copy(targetHit.point);
            resolveImpact(proj, targetHit.point, targetHit);
            impacted = true;
            break;
          }

          // Terrain heightfield collision check with binary refinement
          const terrY = terrain.getHeight(tmpNextPos.x, tmpNextPos.z);
          if (tmpNextPos.y <= terrY) {
            let lo = 0;
            let hi = 1;
            const hitPt = new THREE.Vector3();
            for (let b = 0; b < 7; b++) {
              const mid = (lo + hi) * 0.5;
              hitPt.lerpVectors(proj.prevPos, tmpNextPos, mid);
              if (hitPt.y <= terrain.getHeight(hitPt.x, hitPt.z)) {
                hi = mid;
              } else {
                lo = mid;
              }
            }
            hitPt.lerpVectors(proj.prevPos, tmpNextPos, (lo + hi) * 0.5);
            hitPt.y = terrain.getHeight(hitPt.x, hitPt.z);
            proj.pos.copy(hitPt);
            resolveImpact(proj, hitPt, null);
            impacted = true;
            break;
          }

          proj.pos.copy(tmpNextPos);

          // Sample full parabolic curve cleanly every ~0.04s
          proj.trailSampleTimer += step;
          if (proj.trailSampleTimer >= 0.035) {
            proj.trailSampleTimer = 0;
            proj.fullArcPoints.push(proj.pos.clone());
            if (proj.trailCount < proj.maxTrail) {
              const base = proj.trailCount * 3;
              proj.trailPositions[base] = proj.pos.x;
              proj.trailPositions[base + 1] = proj.pos.y;
              proj.trailPositions[base + 2] = proj.pos.z;
              proj.trailCount++;
              proj.trailLine.geometry.setDrawRange(0, proj.trailCount);
              proj.trailLine.geometry.attributes.position.needsUpdate = true;
            }
          }

          // Out of bounds / timeout safety (16s max hangtime)
          if (
            proj.age > 16 ||
            Math.abs(proj.pos.x) > terrain.MAP_HALF + 200 ||
            Math.abs(proj.pos.z) > terrain.MAP_HALF + 200
          ) {
            cleanupProjectile(proj);
            impacted = true;
            break;
          }
        }

        if (!impacted && proj.alive) {
          proj.mesh.position.copy(proj.pos);
          tmpLookTarget.copy(proj.pos).add(proj.vel);
          proj.mesh.lookAt(tmpLookTarget);

          // Scale tracer slightly with distance from launch so it remains visible at 800-1000m
          const distFromOrigin = proj.pos.distanceTo(proj.launchPos);
          const visScale = 1.0 + Math.min(2.6, distFromOrigin / 360);
          proj.mesh.scale.setScalar(visScale);
        } else {
          activeProjectiles.splice(i, 1);
        }
      }

      // 2. Update explosions
      for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        ex.age += dt;
        const frac = ex.age / ex.duration;
        if (frac >= 1) {
          scene.remove(ex.fb, ex.ring, ex.light);
          ex.fb.material.dispose();
          ex.ring.material.dispose();
          explosions.splice(i, 1);
          continue;
        }
        ex.fb.scale.setScalar((1.2 + frac * 6.8) * ex.power);
        ex.fb.material.opacity = Math.max(0, (1 - frac) * 0.92);
        ex.ring.scale.setScalar((1.5 + frac * 18.0) * ex.power);
        ex.ring.material.opacity = Math.max(0, (1 - frac) * 0.78);
        ex.light.intensity = Math.max(0, (1 - frac * 1.4) * 14 * ex.power);
      }

      // 3. Update smoke / dirt / spark particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        const frac = p.age / p.life;
        if (frac >= 1) {
          scene.remove(p.mesh);
          p.mesh.material.dispose();
          particles.splice(i, 1);
          continue;
        }
        p.vel.y -= p.gravity * dt;
        p.vel.multiplyScalar(1 - dt * 0.65);
        p.mesh.position.addScaledVector(p.vel, dt);
        const s = Math.max(0.05, p.mesh.scale.x + p.growRate * dt);
        p.mesh.scale.setScalar(s);
        p.mesh.material.opacity = Math.max(0, (1 - frac) * 0.82);
      }
    }

    return {
      activeProjectiles,
      fireShell,
      update,
      setTrajectoryVisible,
      isTrajectoryVisible() {
        return showLastTrajectory;
      },
      getLatestActiveProjectile() {
        return activeProjectiles.length > 0 ? activeProjectiles[activeProjectiles.length - 1] : null;
      }
    };
  }

  TankSim.Ballistics = {
    GRAVITY,
    AMMO_TYPES,
    AMMO_LIST,
    solveBallisticSolution,
    createBallisticsSystem
  };
})(window);
