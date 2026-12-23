(function (global) {
  'use strict';

  const TankSim = (global.TankSim = global.TankSim || {});

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function bootstrap() {
    if (typeof THREE === 'undefined') {
      const err = document.getElementById('load-error');
      if (err) {
        err.style.display = 'block';
        err.textContent = 'Three.js failed to load. Please check internet connection and refresh.';
      }
      return;
    }

    const canvas = document.getElementById('game-canvas');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      56,
      window.innerWidth / window.innerHeight,
      0.25,
      3600
    );

    // Core subsystems
    const terrain = TankSim.Terrain.createTerrain(scene);
    const tank = TankSim.Tank.createPlayerTank(scene, terrain);
    const targetRange = TankSim.Targets.createTargetRange(scene, terrain);
    const audio = TankSim.Audio.createAudioEngine();
    const hud = TankSim.HUD.createHUD();

    // Gameplay & Optics state
    let started = false;
    let pointerLocked = false;
    let isDraggingFallback = false;
    let isScoped = false;
    const zoomLevels = [4, 8, 16];
    let zoomIdx = 1; // default 8x sniper magnification when scoping in
    let currentAmmo = TankSim.Ballistics.AMMO_TYPES.APHE;
    let thermalMode = false;
    let shellCamEnabled = false;
    let shellCamLinger = 0;
    let shellCamLastPos = new THREE.Vector3();
    let tpsArmDist = 14.2;

    // Freelook orbit state (hold C)
    let freelookYaw = 0;
    let freelookPitch = 0.04;
    let cameraShake = 0;
    let scopeRecoilKick = 0;

    // Live Laser Rangefinder state
    const lrfState = {
      valid: false,
      distance: 0,
      horizDist: 0,
      deltaY: 0,
      point: new THREE.Vector3(),
      target: null,
      lastPulse: 0
    };

    // Scorecard stats
    const stats = {
      score: 0,
      shots: 0,
      hits: 0,
      kills: 0,
      longestHit: 0,
      alive: targetRange.targets.length,
      total: targetRange.targets.length
    };

    function refreshStatsUI() {
      let alive = 0;
      for (let i = 0; i < targetRange.targets.length; i++) {
        if (!targetRange.targets[i].destroyed) alive++;
      }
      stats.alive = alive;
      hud.updateStats(stats);
    }

    // Ballistics system with rich impact callback
    const ballistics = TankSim.Ballistics.createBallisticsSystem(scene, terrain, targetRange, {
      onImpact(evt) {
        audio.playImpact(evt.hitType, evt.distance);
        hud.setLastImpactPing(evt.impactPos, evt.hitType);

        if (shellCamEnabled) {
          shellCamLinger = 0.75;
          shellCamLastPos.copy(evt.impactPos);
        }

        const distInt = Math.round(evt.distance);
        const tofStr = evt.flightTime.toFixed(2) + 's';
        const dropStr = evt.measuredDrop.toFixed(1) + 'm';

        if (evt.hitType === 'CRITICAL' || evt.hitType === 'DIRECT') {
          stats.hits++;
          if (evt.distance > stats.longestHit) stats.longestHit = evt.distance;
          const rangeBonus = Math.round(100 + evt.distance * 0.45);
          const mult = evt.hitType === 'CRITICAL' ? 2.0 : 1.0;
          const movingBonus = evt.target && evt.target.type === 'moving' ? 1.35 : 1.0;
          const pts = Math.round(rangeBonus * mult * movingBonus);
          stats.score += pts;
          if (evt.killed) stats.kills++;

          hud.triggerHitmarker(evt.hitType);

          const title = evt.hitType === 'CRITICAL'
            ? (evt.killed ? `CRITICAL KILL! · ${evt.target.id}` : `CRITICAL BULLSEYE · ${evt.target.id}`)
            : (evt.killed ? `TARGET DESTROYED · ${evt.target.id}` : `DIRECT HIT · ${evt.target.id}`);
          const detail = `${distInt}m · TOF ${tofStr} · DROP ${dropStr} · +${pts} PTS`;
          hud.addSpotterLog(title, detail, evt.hitType === 'CRITICAL' ? 'crit' : 'hit');
          hud.spawnFloatingPopup(
            evt.impactPos,
            evt.hitType === 'CRITICAL' ? `CRIT ${distInt}m!` : `HIT ${distInt}m`,
            `TOF ${tofStr} · +${pts}`,
            evt.hitType === 'CRITICAL' ? 'crit' : 'direct'
          );
        } else if (evt.hitType === 'SPLASH') {
          stats.hits++;
          if (evt.distance > stats.longestHit) stats.longestHit = evt.distance;
          const pts = Math.round(60 + evt.distance * 0.2);
          stats.score += pts;
          if (evt.killed) stats.kills++;

          hud.triggerHitmarker('SPLASH');
          hud.addSpotterLog(
            `ARTILLERY SPLASH · ${evt.target.id} (${evt.damage} DMG)`,
            `${distInt}m · TOF ${tofStr} · DROP ${dropStr} · +${pts} PTS`,
            'splash'
          );
          hud.spawnFloatingPopup(
            evt.impactPos,
            `SPLASH ${distInt}m`,
            `${evt.damage} DMG · TOF ${tofStr}`,
            'splash'
          );
        } else {
          // Miss — give actionable artillery spotter feedback (SHORT/LONG, LEFT/RIGHT)!
          if (evt.missAnalysis) {
            const m = evt.missAnalysis;
            const rangeWord = Math.abs(m.rangeErr) < 3
              ? 'ON RANGE'
              : (m.rangeErr < 0 ? `${Math.round(-m.rangeErr)}m SHORT` : `${Math.round(m.rangeErr)}m LONG`);
            const latWord = Math.abs(m.lateralErr) < 2
              ? 'ON LINE'
              : (m.lateralErr < 0 ? `${Math.round(-m.lateralErr)}m LEFT` : `${Math.round(m.lateralErr)}m RIGHT`);

            hud.addSpotterLog(
              `SPOTTER: ${rangeWord}, ${latWord}`,
              `Near ${m.target.id} (${m.target.name}) · Impact ${distInt}m · TOF ${tofStr}`,
              'miss'
            );
            hud.spawnFloatingPopup(
              evt.impactPos,
              `${rangeWord}`,
              `${latWord} · ${distInt}m`,
              'miss'
            );
          } else {
            hud.addSpotterLog(
              `GROUND IMPACT · ${distInt}m`,
              `TOF ${tofStr} · Drop ${dropStr} · ${evt.ammo.shortName}`,
              'info'
            );
          }
        }

        refreshStatsUI();
      }
    });

    // Zeroing helper: keeps barrel elevation offset synchronized with active ammo!
    function setZeroRange(rangeM) {
      const clamped = clamp(Math.round(rangeM / 25) * 25, 0, 1200);
      tank.state.zeroRangeM = clamped;
      const sol = TankSim.Ballistics.solveBallisticSolution(currentAmmo, clamped, 0);
      tank.state.zeroAngleRad = sol.reachable ? sol.angleRad : 0;
      audio.playOpticClick(740 + clamped * 0.25);
    }

    function selectAmmo(ammoObj) {
      if (!ammoObj || currentAmmo.id === ammoObj.id) return;
      currentAmmo = ammoObj;
      // Re-solve current zeroing angle for new shell muzzle velocity!
      const sol = TankSim.Ballistics.solveBallisticSolution(currentAmmo, tank.state.zeroRangeM, 0);
      tank.state.zeroAngleRad = sol.reachable ? sol.angleRad : 0;
      hud.updateAmmoUI(currentAmmo);
      audio.playOpticClick(560);
      hud.addSpotterLog(`AMMO LOADED: ${currentAmmo.name}`, currentAmmo.description, 'info');
    }

    function toggleScope(forceVal) {
      const next = typeof forceVal === 'boolean' ? forceVal : !isScoped;
      if (next === isScoped) return;
      isScoped = next;
      audio.playOpticClick(isScoped ? 1050 : 620);
      // Adjust atmospheric fog slightly lighter in optics for clear 1000m target identification
      if (terrain.env && scene.fog) {
        scene.fog.density = isScoped ? 0.00024 : 0.00042;
      }
    }

    function toggleThermal() {
      thermalMode = !thermalMode;
      targetRange.setThermalMode(thermalMode);
      audio.playOpticClick(thermalMode ? 1280 : 480);
      syncToggleChips();
    }

    function toggleTrajectoryArc() {
      const next = !ballistics.isTrajectoryVisible();
      ballistics.setTrajectoryVisible(next);
      audio.playOpticClick(920);
      syncToggleChips();
    }

    function toggleShellCam() {
      shellCamEnabled = !shellCamEnabled;
      audio.playOpticClick(840);
      syncToggleChips();
    }

    function toggleMute() {
      audio.setMuted(!audio.isMuted());
      syncToggleChips();
    }

    function syncToggleChips() {
      hud.updateToggleChips({
        showArc: ballistics.isTrajectoryVisible(),
        shellCam: shellCamEnabled,
        thermal: thermalMode,
        muted: audio.isMuted()
      });
    }

    // Perform Laser Rangefinder measurement along sightline or camera ray
    const lrfOrigin = new THREE.Vector3();
    const lrfDir = new THREE.Vector3();
    function measureRange(isActivePing) {
      if (isScoped) {
        lrfOrigin.copy(tank.state.sightWorldPos);
        lrfDir.copy(tank.state.sightWorldDir);
      } else {
        camera.getWorldPosition(lrfOrigin);
        camera.getWorldDirection(lrfDir);
      }

      const targetHit = targetRange.raycastTargets(lrfOrigin, lrfDir, 1800);
      const terrainHit = terrain.raycastTerrain(lrfOrigin, lrfDir, 1800);

      let chosen = null;
      if (targetHit && (!terrainHit.hit || targetHit.distance <= terrainHit.distance + 4)) {
        chosen = {
          point: targetHit.point,
          target: targetHit.target
        };
      } else if (terrainHit.hit) {
        chosen = {
          point: terrainHit.point,
          target: null
        };
      }

      if (chosen) {
        // Compute true range & height delta from the tank's muzzle/turret position!
        const origin = tank.state.sightWorldPos;
        const dx = chosen.point.x - origin.x;
        const dy = chosen.point.y - origin.y;
        const dz = chosen.point.z - origin.z;
        const horizDist = Math.hypot(dx, dz);
        const totalDist = Math.hypot(horizDist, dy);

        lrfState.valid = true;
        lrfState.distance = totalDist;
        lrfState.horizDist = horizDist;
        lrfState.deltaY = dy;
        lrfState.point.copy(chosen.point);
        lrfState.target = chosen.target;

        if (isActivePing) {
          audio.playLaserRangefinder(!!chosen.target);
          const sol = TankSim.Ballistics.solveBallisticSolution(currentAmmo, horizDist, dy);
          const tgtText = chosen.target ? `${chosen.target.id} (${chosen.target.name})` : 'Terrain Point';
          const elevSign = dy >= 0 ? '+' : '';
          hud.addSpotterLog(
            `LRF: ${Math.round(totalDist)}m · ${tgtText}`,
            `TOF ${sol.flightTime.toFixed(2)}s · Drop ${sol.dropM.toFixed(1)}m (${sol.mils.toFixed(1)} MIL) · ΔAlt ${elevSign}${Math.round(dy)}m`,
            'info'
          );
        }
      } else {
        lrfState.valid = false;
        lrfState.target = null;
        if (isActivePing) audio.playLaserRangefinder(false);
      }
    }

    function autoZeroToLRF() {
      measureRange(false);
      if (!lrfState.valid) return;
      const sol = TankSim.Ballistics.solveBallisticSolution(currentAmmo, lrfState.horizDist, lrfState.deltaY);
      if (sol.reachable) {
        tank.state.zeroRangeM = clamp(Math.round(lrfState.horizDist / 5) * 5, 0, 1200);
        tank.state.zeroAngleRad = sol.angleRad;
        audio.playLaserRangefinder(true);
        hud.addSpotterLog(
          `SIGHT AUTO-ZEROED: ${tank.state.zeroRangeM}m`,
          `Barrel elevated +${THREE.MathUtils.radToDeg(sol.angleRad).toFixed(2)}° (${sol.mils.toFixed(1)} MIL) for ${currentAmmo.shortName}`,
          'info'
        );
      }
    }

    function fireMainCannon() {
      if (!started || !tank.canFire()) return;
      audio.init();

      tank.triggerFire(currentAmmo.reloadTime);
      audio.playCannonFire(currentAmmo.id);

      ballistics.fireShell(
        tank.state.muzzleWorldPos,
        tank.state.muzzleWorldDir,
        currentAmmo,
        tank.state.sightWorldPos
      );

      stats.shots++;
      refreshStatsUI();

      cameraShake = isScoped ? 0.35 : 0.72;
      scopeRecoilKick = isScoped ? 0.016 : 0;
    }

    // --- INPUT HANDLING ---
    const keys = { w: false, a: false, s: false, d: false, space: false, c: false };

    function setKeyState(code, down) {
      if (code === 'KeyW' || code === 'ArrowUp') keys.w = down;
      else if (code === 'KeyS' || code === 'ArrowDown') keys.s = down;
      else if (code === 'KeyA' || code === 'ArrowLeft') keys.a = down;
      else if (code === 'KeyD' || code === 'ArrowRight') keys.d = down;
      else if (code === 'Space') keys.space = down;
      else if (code === 'KeyC') {
        if (down && !keys.c) {
          freelookYaw = tank.state.aimYaw;
          freelookPitch = tank.state.aimPitch;
        }
        keys.c = down;
      }
    }

    window.addEventListener('keydown', (e) => {
      if (!started) {
        if (e.code === 'Enter' || e.code === 'Space') startExperience();
        return;
      }
      setKeyState(e.code, true);

      if (e.repeat) return;

      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        toggleScope();
      } else if (e.code === 'Digit1') {
        selectAmmo(TankSim.Ballistics.AMMO_TYPES.APHE);
      } else if (e.code === 'Digit2') {
        selectAmmo(TankSim.Ballistics.AMMO_TYPES.HE_ARTY);
      } else if (e.code === 'Digit3') {
        selectAmmo(TankSim.Ballistics.AMMO_TYPES.HVAP);
      } else if (e.code === 'KeyR') {
        measureRange(true);
      } else if (e.code === 'KeyF') {
        autoZeroToLRF();
      } else if (e.code === 'KeyE' || e.code === 'PageUp') {
        setZeroRange(tank.state.zeroRangeM + 50);
      } else if (e.code === 'KeyQ' || e.code === 'PageDown') {
        setZeroRange(tank.state.zeroRangeM - 50);
      } else if (e.code === 'Digit0') {
        setZeroRange(0);
      } else if (e.code === 'KeyT') {
        toggleThermal();
      } else if (e.code === 'KeyB') {
        toggleTrajectoryArc();
      } else if (e.code === 'KeyV') {
        toggleShellCam();
      } else if (e.code === 'KeyM') {
        toggleMute();
      } else if (e.code === 'Backspace') {
        targetRange.resetAll();
        refreshStatsUI();
        hud.addSpotterLog('RANGE RESET', 'All 12 target dummies restored (200m–1000m)', 'info');
      } else if (e.code === 'Space') {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      setKeyState(e.code, false);
    });

    window.addEventListener('blur', () => {
      keys.w = keys.a = keys.s = keys.d = keys.space = keys.c = false;
      isDraggingFallback = false;
    });

    // Pointer Lock & Mouse Controls
    document.addEventListener('pointerlockchange', () => {
      pointerLocked = document.pointerLockElement === canvas;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('mousedown', (e) => {
      if (!started) return;
      audio.init();
      if (e.button === 2) {
        e.preventDefault();
        toggleScope();
        return;
      }
      if (e.button === 0) {
        if (!pointerLocked) {
          if (canvas.requestPointerLock) {
            try { Promise.resolve(canvas.requestPointerLock()).catch(() => {}); } catch (_) {}
          }
          isDraggingFallback = true;
        }
        fireMainCannon();
      }
    });

    window.addEventListener('mouseup', () => {
      isDraggingFallback = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!started) return;
      if (!pointerLocked && !isDraggingFallback) return;

      const zoom = zoomLevels[zoomIdx];
      // Surgical low sensitivity inside high-zoom optics!
      const baseSens = isScoped ? 0.0021 / zoom : 0.0024;
      const dx = e.movementX || 0;
      const dy = e.movementY || 0;

      if (keys.c && !isScoped) {
        freelookYaw -= dx * baseSens;
        freelookPitch = clamp(freelookPitch - dy * baseSens, -0.35, 0.72);
      } else {
        tank.state.aimYaw -= dx * baseSens;
        tank.state.aimPitch = clamp(tank.state.aimPitch - dy * baseSens, -0.17, 0.62);
      }
    });

    window.addEventListener('wheel', (e) => {
      if (!started) return;
      if (isScoped) {
        if (e.deltaY < 0 && zoomIdx < zoomLevels.length - 1) {
          zoomIdx++;
          audio.playOpticClick(950 + zoomIdx * 180);
        } else if (e.deltaY > 0 && zoomIdx > 0) {
          zoomIdx--;
          audio.playOpticClick(950 + zoomIdx * 180);
        }
      } else {
        tpsArmDist = clamp(tpsArmDist + (e.deltaY > 0 ? 1.2 : -1.2), 9.5, 22.0);
      }
    }, { passive: true });

    // Interactive HUD buttons
    document.querySelectorAll('.ammo-slot').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectAmmo(TankSim.Ballistics.AMMO_TYPES[btn.dataset.ammo]);
      });
    });

    const chipArc = document.getElementById('chip-arc');
    if (chipArc) chipArc.addEventListener('click', (e) => { e.stopPropagation(); toggleTrajectoryArc(); });
    const chipShell = document.getElementById('chip-shellcam');
    if (chipShell) chipShell.addEventListener('click', (e) => { e.stopPropagation(); toggleShellCam(); });
    const chipThermal = document.getElementById('chip-thermal');
    if (chipThermal) chipThermal.addEventListener('click', (e) => { e.stopPropagation(); toggleThermal(); });
    const chipMute = document.getElementById('chip-mute');
    if (chipMute) chipMute.addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });
    const chipReset = document.getElementById('chip-reset');
    if (chipReset) chipReset.addEventListener('click', (e) => {
      e.stopPropagation();
      targetRange.resetAll();
      refreshStatsUI();
      hud.addSpotterLog('RANGE RESET', 'All 12 target dummies restored (200m–1000m)', 'info');
    });

    // Start overlay handler
    const startOverlay = document.getElementById('start-overlay');
    const startBtn = document.getElementById('btn-start');

    function startExperience() {
      if (started) return;
      started = true;
      audio.init();
      if (startOverlay) startOverlay.classList.add('hidden');
      if (canvas.requestPointerLock) {
        try { Promise.resolve(canvas.requestPointerLock()).catch(() => {}); } catch (_) {}
      }
      hud.addSpotterLog(
        'RANGE ACTIVE · 12 TARGETS (200m–1000m)',
        'RMB: Zoom Scope · Wheel: 4×/8×/16× · R: Laser Rangefinder · F: Auto-Zero',
        'info'
      );
    }

    if (startBtn) {
      startBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        startExperience();
      });
    }

    // Window resize handler
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Camera update helpers
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    const smoothCamPos = new THREE.Vector3(0, terrain.getHeight(0, 0) + 6, 15);
    let wasReloading = false;
    let lrfTimer = 0;

    function updateCamera(dt) {
      // Optional cinematic shell-follow camera when shell is in flight
      const liveShell = ballistics.getLatestActiveProjectile();
      const usingShellCam = shellCamEnabled && (liveShell || shellCamLinger > 0);
      tank.root.visible = !isScoped || usingShellCam;
      if (usingShellCam) {
        const targetFov = 54;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10);
          camera.updateProjectionMatrix();
        }
        if (liveShell) {
          const dir = liveShell.vel.clone().normalize();
          camPos.copy(liveShell.pos).addScaledVector(dir, -16).add(new THREE.Vector3(0, 6.5, 0));
          const minY = terrain.getHeight(camPos.x, camPos.z) + 2.5;
          if (camPos.y < minY) camPos.y = minY;
          camera.position.lerp(camPos, Math.min(1, dt * 14));
          camLook.copy(liveShell.pos).addScaledVector(dir, 14);
          camera.lookAt(camLook);
        } else {
          shellCamLinger = Math.max(0, shellCamLinger - dt);
          camera.lookAt(shellCamLastPos);
        }
        return;
      }

      if (isScoped) {
        const zoom = zoomLevels[zoomIdx];
        const targetFov = 55 / zoom;
        if (Math.abs(camera.fov - targetFov) > 0.02) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 18);
          camera.updateProjectionMatrix();
        }

        // Decay optic fire kick smoothly
        scopeRecoilKick *= Math.exp(-dt * 11);

        camera.position.copy(tank.state.sightWorldPos);
        camLook.copy(tank.state.sightWorldPos)
          .addScaledVector(tank.state.sightWorldDir, 200);
        camLook.y += scopeRecoilKick * 200;

        if (cameraShake > 0.001) {
          camLook.x += (Math.random() - 0.5) * cameraShake * 0.9;
          camLook.y += (Math.random() - 0.5) * cameraShake * 0.9;
        }
        camera.lookAt(camLook);
      } else {
        const targetFov = 56;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
          camera.updateProjectionMatrix();
        }

        const yaw = keys.c ? freelookYaw : tank.state.aimYaw;
        const pitch = keys.c ? freelookPitch : tank.state.aimPitch;

        const pivotX = tank.state.position.x;
        const pivotY = tank.state.position.y + 3.1;
        const pivotZ = tank.state.position.z;

        const cosP = Math.cos(pitch);
        const dirX = -Math.sin(yaw) * cosP;
        const dirY = Math.sin(pitch);
        const dirZ = -Math.cos(yaw) * cosP;

        // Place third-person chase camera behind & slightly above turret
        camPos.set(
          pivotX - dirX * tpsArmDist,
          pivotY - dirY * tpsArmDist + 2.25,
          pivotZ - dirZ * tpsArmDist
        );

        const groundY = terrain.getHeight(camPos.x, camPos.z) + 1.5;
        if (camPos.y < groundY) camPos.y = groundY;

        smoothCamPos.lerp(camPos, Math.min(1, dt * 16));
        camera.position.copy(smoothCamPos);

        if (cameraShake > 0.001) {
          camera.position.x += (Math.random() - 0.5) * cameraShake * 0.45;
          camera.position.y += (Math.random() - 0.5) * cameraShake * 0.45;
        }

        // Look forward along aim ray so center crosshair stays aligned with distant targets!
        camLook.set(
          pivotX + dirX * 140,
          pivotY + dirY * 140,
          pivotZ + dirZ * 140
        );
        camera.lookAt(camLook);
      }

      cameraShake *= Math.exp(-dt * 9.5);
    }

    // Initial UI sync
    hud.updateAmmoUI(currentAmmo);
    syncToggleChips();
    refreshStatsUI();

    // Main simulation loop
    const clock = new THREE.Clock();
    let elapsed = 0;

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      elapsed += dt;

      // Update tank hull driving & independent turret
      tank.update(dt, started ? keys : {}, isScoped);

      // Reload completion audio cue
      const nowReloading = tank.state.reloadRemaining > 0;
      if (wasReloading && !nowReloading) {
        audio.playReloadComplete();
      }
      wasReloading = nowReloading;

      // Update continuous engine & turret audio
      audio.updateContinuous(Math.abs(tank.state.speed), tank.state.throttle, tank.state.turretSlewRate);

      // Update shadow frustum centered on tank
      terrain.updateSunForPosition(tank.state.position);

      // Update target dummies (moving rail patrols + knockdown/reset)
      targetRange.update(dt, elapsed, tank.state.position);

      // Update active ballistic projectiles & explosions
      ballistics.update(dt);

      // Update camera (3rd-person, Gunner Scope, or Shell-Cam)
      updateCamera(dt);

      // Passive laser rangefinder refresh (~12Hz)
      lrfTimer += dt;
      if (lrfTimer >= 0.08) {
        lrfTimer = 0;
        measureRange(false);
        refreshStatsUI();
      }

      // Render 3D scene
      renderer.render(scene, camera);

      // Update calibrated reticle, minimap, compass & HUD telemetry
      hud.update(dt, {
        camera,
        tank,
        ammo: currentAmmo,
        isScoped: isScoped && !(shellCamEnabled && (ballistics.getLatestActiveProjectile() || shellCamLinger > 0)),
        zoom: zoomLevels[zoomIdx],
        lrf: lrfState,
        targets: targetRange.targets,
        activeProjectiles: ballistics.activeProjectiles,
        thermal: thermalMode,
        pointerLocked,
        started
      });
    }

    // Expose read-only inspection API for testing & tuning
    global.__TANK_SIM__ = {
      scene,
      camera,
      tank,
      terrain,
      targetRange,
      ballistics,
      stats,
      startExperience,
      toggleScope,
      selectAmmo,
      setZeroRange,
      measureRange,
      autoZeroToLRF,
      fireMainCannon,
      toggleThermal,
      toggleTrajectoryArc
    };

    animate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
