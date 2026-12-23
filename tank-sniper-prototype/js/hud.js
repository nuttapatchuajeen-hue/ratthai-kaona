(function (global) {
  'use strict';

  const TankSim = (global.TankSim = global.TankSim || {});

  function createHUD() {
    const scopeCanvas = document.getElementById('scope-canvas');
    const scopeCtx = scopeCanvas.getContext('2d');
    const minimapCanvas = document.getElementById('minimap-canvas');
    const minimapCtx = minimapCanvas.getContext('2d');
    const tankDiagramCanvas = document.getElementById('tank-diagram-canvas');
    const tankDiagramCtx = tankDiagramCanvas.getContext('2d');

    const el = {
      tpsCrosshair: document.getElementById('tps-crosshair'),
      tpsGunRing: document.getElementById('tps-gun-ring'),
      tpsRangeReadout: document.getElementById('tps-range-readout'),
      tpsReloadState: document.getElementById('tps-reload-state'),
      scopeHudBar: document.getElementById('scope-hud-bar'),
      scopeZoomVal: document.getElementById('scope-zoom-val'),
      scopeZeroVal: document.getElementById('scope-zero-val'),
      scopeLrfVal: document.getElementById('scope-lrf-val'),
      scopeTofVal: document.getElementById('scope-tof-val'),
      scopeElevVal: document.getElementById('scope-elev-val'),
      scopeThermalBadge: document.getElementById('scope-thermal-badge'),
      compassTrack: document.getElementById('compass-track'),
      compassHeadingVal: document.getElementById('compass-heading-val'),
      compassPips: document.getElementById('compass-pips'),
      speedVal: document.getElementById('hud-speed'),
      gearVal: document.getElementById('hud-gear'),
      hullElevVal: document.getElementById('hud-elev'),
      reloadFill: document.getElementById('reload-fill'),
      reloadText: document.getElementById('reload-text'),
      ammoCards: document.querySelectorAll('.ammo-slot'),
      flightChip: document.getElementById('flight-telemetry'),
      flightText: document.getElementById('flight-text'),
      spotterFeed: document.getElementById('spotter-feed'),
      floatingLayer: document.getElementById('floating-layer'),
      scoreVal: document.getElementById('stat-score'),
      hitsVal: document.getElementById('stat-hits'),
      longestVal: document.getElementById('stat-longest'),
      targetsAliveVal: document.getElementById('stat-alive'),
      pointerHint: document.getElementById('pointer-hint'),
      thermalOverlay: document.getElementById('thermal-overlay'),
      btnArc: document.getElementById('chip-arc'),
      btnShellCam: document.getElementById('chip-shellcam'),
      btnThermal: document.getElementById('chip-thermal'),
      btnMute: document.getElementById('chip-mute')
    };

    const hitmarker = {
      timer: 0,
      duration: 0.42,
      type: 'DIRECT'
    };

    const popups = [];
    let lastImpactPing = null;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      scopeCanvas.width = Math.round(viewW * dpr);
      scopeCanvas.height = Math.round(viewH * dpr);
      scopeCanvas.style.width = viewW + 'px';
      scopeCanvas.style.height = viewH + 'px';
    }
    resize();
    window.addEventListener('resize', resize);

    function triggerHitmarker(type) {
      hitmarker.type = type;
      hitmarker.duration = type === 'CRITICAL' ? 0.56 : 0.38;
      hitmarker.timer = hitmarker.duration;
    }

    function addSpotterLog(title, detail, tone) {
      const item = document.createElement('div');
      item.className = 'spotter-entry tone-' + (tone || 'info');
      item.innerHTML = `<div class="se-title">${title}</div><div class="se-detail">${detail}</div>`;
      el.spotterFeed.prepend(item);
      while (el.spotterFeed.children.length > 5) {
        el.spotterFeed.removeChild(el.spotterFeed.lastChild);
      }
      setTimeout(() => {
        item.classList.add('fading');
        setTimeout(() => {
          if (item.parentNode) item.parentNode.removeChild(item);
        }, 550);
      }, 6500);
    }

    function spawnFloatingPopup(worldPos, label, sublabel, tone) {
      const node = document.createElement('div');
      node.className = 'float-popup tone-' + (tone || 'direct');
      node.innerHTML = `<span class="fp-main">${label}</span>${sublabel ? `<span class="fp-sub">${sublabel}</span>` : ''}`;
      el.floatingLayer.appendChild(node);
      popups.push({
        node,
        worldPos: worldPos.clone(),
        age: 0,
        life: 2.35
      });
    }

    function setLastImpactPing(pos, hitType) {
      lastImpactPing = {
        pos: pos.clone(),
        hitType,
        age: 0
      };
    }

    function updateAmmoUI(ammo) {
      el.ammoCards.forEach((card) => {
        card.classList.toggle('active', card.dataset.ammo === ammo.id);
      });
    }

    function updateStats(stats) {
      el.scoreVal.textContent = stats.score.toLocaleString();
      el.hitsVal.textContent = `${stats.hits}/${stats.shots}`;
      el.longestVal.textContent = stats.longestHit > 0 ? `${Math.round(stats.longestHit)}m` : '—';
      el.targetsAliveVal.textContent = `${stats.alive}/${stats.total}`;
    }

    function updateToggleChips(flags) {
      if (el.btnArc) el.btnArc.classList.toggle('on', !!flags.showArc);
      if (el.btnShellCam) el.btnShellCam.classList.toggle('on', !!flags.shellCam);
      if (el.btnThermal) el.btnThermal.classList.toggle('on', !!flags.thermal);
      if (el.btnMute) el.btnMute.classList.toggle('on', !!flags.muted);
      if (el.thermalOverlay) el.thermalOverlay.classList.toggle('active', !!flags.thermal);
      if (el.scopeThermalBadge) el.scopeThermalBadge.style.display = flags.thermal ? 'inline-block' : 'none';
    }

    function drawScopeOverlay(ctx, state) {
      const {
        isScoped,
        fovDeg,
        zoom,
        ammo,
        zeroRangeM,
        zeroAngleRad,
        lrf,
        thermal,
        reloadFrac,
        reloadRem,
        hitType,
        hitAlpha
      } = state;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);

      const cx = viewW * 0.5;
      const cy = viewH * 0.5;

      if (isScoped) {
        const radius = Math.min(viewW, viewH) * 0.455;
        const fovRad = THREE.MathUtils.degToRad(fovDeg);
        const pxPerRad = (viewH * 0.5) / Math.tan(fovRad * 0.5);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, viewW, viewH);
        ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
        ctx.fillStyle = 'rgba(2, 5, 7, 0.96)';
        ctx.fill('evenodd');

        const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius);
        rimGrad.addColorStop(0, 'rgba(0,0,0,0)');
        rimGrad.addColorStop(0.86, thermal ? 'rgba(12, 34, 24, 0.24)' : 'rgba(6, 12, 16, 0.28)');
        rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0.88)');
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = rimGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = thermal ? 'rgba(134, 239, 172, 0.45)' : 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
        ctx.clip();

        const retColor = thermal ? 'rgba(110, 255, 168, 0.92)' : 'rgba(20, 26, 22, 0.88)';
        const glowColor = thermal ? 'rgba(56, 255, 148, 0.95)' : 'rgba(245, 158, 11, 0.95)';

        // Horizontal Windage Line + Calibrated NATO Mil Ticks
        ctx.strokeStyle = retColor;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(cx - radius, cy);
        ctx.lineTo(cx - 10, cy);
        ctx.moveTo(cx + 10, cy);
        ctx.lineTo(cx + radius, cy);
        ctx.stroke();

        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx - radius, cy);
        ctx.lineTo(cx - radius * 0.62, cy);
        ctx.moveTo(cx + radius * 0.62, cy);
        ctx.lineTo(cx + radius, cy);
        ctx.stroke();

        ctx.lineWidth = 1.25;
        ctx.font = '600 10.5px "Chakra Petch", monospace';
        ctx.textAlign = 'center';
        const milStep = zoom >= 12 ? 2 : 4;
        const maxMil = zoom >= 12 ? 20 : 40;
        for (let m = milStep; m <= maxMil; m += milStep) {
          const dx = Math.tan(m * 0.001) * pxPerRad;
          if (dx > radius * 0.92) break;
          const isMajor = m % (milStep * 2) === 0;
          const th = isMajor ? 9 : 5;
          [-dx, dx].forEach((ox) => {
            ctx.beginPath();
            ctx.moveTo(cx + ox, cy - th);
            ctx.lineTo(cx + ox, cy + th);
            ctx.stroke();
            if (isMajor && dx > 28 && dx < radius * 0.8) {
              ctx.fillStyle = thermal ? '#86efac' : '#f8fafc';
              ctx.strokeStyle = 'rgba(0,0,0,0.75)';
              ctx.lineWidth = 2.5;
              ctx.strokeText(String(m), cx + ox, cy - 12);
              ctx.fillText(String(m), cx + ox, cy - 12);
              ctx.strokeStyle = retColor;
              ctx.lineWidth = 1.25;
            }
          });
        }

        // Illuminated Center Aim Chevron
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy + 9);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + 11, cy + 9);
        ctx.stroke();

        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Vertical Ballistic Drop Stadia Spine + Exact Range Ticks (200m - 1200m)
        const activeZeroRad = typeof zeroAngleRad === "number" ? zeroAngleRad : TankSim.Ballistics.solveBallisticSolution(ammo, zeroRangeM, 0).angleRad;
        const topDropY = cy - Math.tan(activeZeroRad) * pxPerRad;
        const maxRangeSol = TankSim.Ballistics.solveBallisticSolution(ammo, 1200, 0);
        const botDropY = cy + Math.tan(maxRangeSol.angleRad - activeZeroRad) * pxPerRad;

        ctx.strokeStyle = retColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, Math.max(cy - radius * 0.78, Math.min(cy - 14, topDropY)));
        ctx.lineTo(cx, Math.min(cy + radius * 0.80, Math.max(cy + 14, botDropY)));
        ctx.stroke();

        const ranges = [200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200];
        ctx.font = '700 11.5px "Chakra Petch", monospace';
        ctx.textBaseline = 'middle';

        let lastLabelY = -9999;
        ranges.forEach((r) => {
          const sol = TankSim.Ballistics.solveBallisticSolution(ammo, r, 0);
          if (!sol.reachable) return;
          const relAngle = sol.angleRad - activeZeroRad;
          const y = cy + Math.tan(relAngle) * pxPerRad;
          if (y < cy - radius * 0.84 || y > cy + radius * 0.78) return;

          const isMajor = r % 200 === 0;
          const isZeroedHere = Math.abs(r - zeroRangeM) < 1;
          const stadiaHalfW = Math.max(isMajor ? 11 : 6, Math.min(62, Math.tan(2.1 / r) * pxPerRad));

          ctx.strokeStyle = isZeroedHere ? glowColor : (isMajor ? retColor : 'rgba(24,30,26,0.68)');
          if (thermal && !isZeroedHere) {
            ctx.strokeStyle = isMajor ? 'rgba(110, 255, 168, 0.92)' : 'rgba(110, 255, 168, 0.55)';
          }
          ctx.lineWidth = isZeroedHere ? 2.2 : (isMajor ? 1.7 : 1.15);

          ctx.beginPath();
          ctx.moveTo(cx - stadiaHalfW, y);
          ctx.lineTo(cx + stadiaHalfW, y);
          ctx.stroke();

          if (isMajor) {
            ctx.beginPath();
            ctx.moveTo(cx - stadiaHalfW, y - 3);
            ctx.lineTo(cx - stadiaHalfW, y + 3);
            ctx.moveTo(cx + stadiaHalfW, y - 3);
            ctx.lineTo(cx + stadiaHalfW, y + 3);
            ctx.stroke();
          }

          if (isMajor && Math.abs(y - lastLabelY) > 13 && Math.abs(y - cy) > 8) {
            lastLabelY = y;
            const side = (r / 200) % 2 === 1 ? 1 : -1;
            const lx = cx + side * (stadiaHalfW + 8);
            ctx.textAlign = side > 0 ? 'left' : 'right';
            ctx.strokeStyle = 'rgba(0,0,0,0.82)';
            ctx.lineWidth = 3;
            const txt = String(r);
            ctx.strokeText(txt, lx, y);
            ctx.fillStyle = isZeroedHere ? '#fde047' : (thermal ? '#a7f3d0' : '#f8fafc');
            ctx.fillText(txt, lx, y);
          }
        });

        // Active Laser Rangefinder (LRF) Elevation-Compensated Caret
        if (lrf && lrf.valid && lrf.horizDist >= 50 && lrf.horizDist <= 1400) {
          const lrfSol = TankSim.Ballistics.solveBallisticSolution(ammo, lrf.horizDist, lrf.deltaY);
          if (lrfSol.reachable) {
            const relLrf = lrfSol.angleRad - activeZeroRad;
            const ly = cy + Math.tan(relLrf) * pxPerRad;
            if (ly > cy - radius * 0.88 && ly < cy + radius * 0.9) {
              const col = lrf.target ? '#38bdf8' : '#4ade80';
              ctx.strokeStyle = col;
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(cx, ly - 6);
              ctx.lineTo(cx + 6, ly);
              ctx.lineTo(cx, ly + 6);
              ctx.lineTo(cx - 6, ly);
              ctx.closePath();
              ctx.stroke();

              ctx.beginPath();
              ctx.moveTo(cx - 18, ly);
              ctx.lineTo(cx - 9, ly);
              ctx.moveTo(cx + 9, ly);
              ctx.lineTo(cx + 18, ly);
              ctx.stroke();

              ctx.font = '700 11px "Chakra Petch", monospace';
              ctx.textAlign = 'left';
              ctx.strokeStyle = 'rgba(0,0,0,0.88)';
              ctx.lineWidth = 3;
              const lrfTag = `◀ ${Math.round(lrf.distance)}m`;
              ctx.strokeText(lrfTag, cx + 22, ly);
              ctx.fillStyle = col;
              ctx.fillText(lrfTag, cx + 22, ly);
            }
          }
        }

        // Classic 2.7m Tank Height Stadiametric Rangefinder Curve (Bottom-Left)
        const sfBaseX = cx - radius * 0.56;
        const sfBaseY = cy + radius * 0.44;
        const sfW = Math.min(115, radius * 0.3);
        ctx.strokeStyle = thermal ? 'rgba(134, 239, 172, 0.72)' : 'rgba(226, 232, 240, 0.62)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(sfBaseX, sfBaseY);
        ctx.lineTo(sfBaseX + sfW, sfBaseY);
        ctx.stroke();

        ctx.beginPath();
        const stadiaRanges = [200, 400, 600, 800, 1000];
        stadiaRanges.forEach((sr, idx) => {
          const frac = idx / (stadiaRanges.length - 1);
          const sx = sfBaseX + frac * sfW;
          const hPx = Math.min(radius * 0.24, Math.tan(2.7 / sr) * pxPerRad);
          if (idx === 0) ctx.moveTo(sx, sfBaseY - hPx);
          else ctx.lineTo(sx, sfBaseY - hPx);
        });
        ctx.stroke();

        ctx.font = '600 9.5px "Chakra Petch", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = thermal ? '#86efac' : '#e2e8f0';
        stadiaRanges.forEach((sr, idx) => {
          if (idx % 2 !== 0) return;
          const frac = idx / (stadiaRanges.length - 1);
          const sx = sfBaseX + frac * sfW;
          ctx.fillText(String(sr / 100), sx, sfBaseY + 11);
        });
        ctx.textAlign = 'left';
        ctx.fillText('2.7m STADIA', sfBaseX, sfBaseY + 23);

        // Reload progress ring inside optic
        if (reloadFrac < 1) {
          const arcR = 24;
          const arcY = cy + radius * 0.62;
          ctx.beginPath();
          ctx.arc(cx, arcY, arcR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * reloadFrac);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.font = '700 11px "Chakra Petch", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde68a';
          ctx.fillText(reloadRem.toFixed(1) + 's', cx, arcY);
        }

        ctx.restore();
      }

      // Crisp Hitmarker Flash (3rd-Person + Scope)
      if (hitAlpha > 0) {
        const isCrit = hitType === 'CRITICAL';
        const isSplash = hitType === 'SPLASH';
        const col = isCrit
          ? `rgba(239, 68, 68, ${hitAlpha})`
          : isSplash
            ? `rgba(226, 232, 240, ${hitAlpha})`
            : `rgba(251, 191, 36, ${hitAlpha})`;
        const inner = isCrit ? 7 : 6;
        const outer = isCrit ? 22 : 16;

        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = isCrit ? 3.2 : 2.4;
        ctx.lineCap = 'round';
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
          ctx.beginPath();
          ctx.moveTo(cx + dx * inner, cy + dy * inner);
          ctx.lineTo(cx + dx * outer, cy + dy * outer);
          ctx.stroke();
        });
        if (isCrit) {
          ctx.strokeStyle = `rgba(253, 224, 71, ${hitAlpha * 0.9})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, 13 + (1 - hitAlpha) * 14, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    }
    function drawMinimap(tank, targets, activeProjectiles, dt) {
      const w = minimapCanvas.width;
      const h = minimapCanvas.height;
      const ctx = minimapCtx;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(10, 15, 19, 0.88)';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const originY = h - 24;
      const scale = (h - 36) / 1140;

      function toMap(wx, wz) {
        return {
          x: cx + wx * scale,
          y: originY + wz * scale
        };
      }

      // Range rings (200m to 1000m)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      ctx.font = '600 9px "Chakra Petch", monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.textAlign = 'left';
      [200, 400, 600, 800, 1000].forEach((r) => {
        const pr = r * scale;
        ctx.beginPath();
        ctx.arc(cx, originY, pr, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(r + 'm', cx + 4, originY - pr + 9);
      });

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx, 6);
      ctx.lineTo(cx, h - 6);
      ctx.stroke();

      // Target dummy dots
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const p = toMap(t.position.x, t.position.z);
        ctx.fillStyle = t.destroyed ? 'rgba(100, 116, 139, 0.45)' : (t.type === 'moving' ? '#38bdf8' : '#f97316');
        ctx.beginPath();
        if (t.type === 'bunker') {
          ctx.rect(p.x - 3.5, p.y - 3.5, 7, 7);
        } else {
          ctx.arc(p.x, p.y, t.destroyed ? 2.4 : 3.4, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // Active shell trackers
      for (let i = 0; i < activeProjectiles.length; i++) {
        const pr = activeProjectiles[i];
        const p = toMap(pr.pos.x, pr.pos.z);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Last impact ping ripple
      if (lastImpactPing) {
        lastImpactPing.age += dt;
        if (lastImpactPing.age < 4.5) {
          const p = toMap(lastImpactPing.pos.x, lastImpactPing.pos.z);
          const alpha = Math.max(0, 1 - lastImpactPing.age / 4.5);
          const col = lastImpactPing.hitType === 'MISS' ? `rgba(248, 113, 113, ${alpha})` : `rgba(74, 222, 128, ${alpha})`;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3 + lastImpactPing.age * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Player tank + sightline cone
      const tp = toMap(tank.state.position.x, tank.state.position.z);
      const turretYaw = tank.getWorldTurretYaw();
      const coneLen = 46;
      const coneAngle = 0.24;

      ctx.fillStyle = 'rgba(74, 222, 128, 0.16)';
      ctx.beginPath();
      ctx.moveTo(tp.x, tp.y);
      ctx.lineTo(tp.x - Math.sin(turretYaw - coneAngle) * coneLen, tp.y - Math.cos(turretYaw - coneAngle) * coneLen);
      ctx.lineTo(tp.x - Math.sin(turretYaw + coneAngle) * coneLen, tp.y - Math.cos(turretYaw + coneAngle) * coneLen);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(tp.x, tp.y);
      ctx.lineTo(tp.x - Math.sin(turretYaw) * 14, tp.y - Math.cos(turretYaw) * 14);
      ctx.stroke();

      ctx.save();
      ctx.translate(tp.x, tp.y);
      ctx.rotate(-tank.state.hullYaw);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4, 4.5);
      ctx.lineTo(-4, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawTankDiagram(tank) {
      const w = tankDiagramCanvas.width;
      const h = tankDiagramCanvas.height;
      const ctx = tankDiagramCtx;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const relHull = tank.state.turretYaw;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(relHull);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.fillRect(-15, -20, 5, 40);
      ctx.fillRect(10, -20, 5, 40);

      ctx.fillStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-10, -18, 20, 36);
      ctx.strokeRect(-10, -18, 20, 36);

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(5, -17);
      ctx.lineTo(-5, -17);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(0, -27);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-7, -9, 14, 16);
      ctx.restore();
    }

    function updateCompass(turretYawRad, targets, playerPos) {
      const deg = ((-THREE.MathUtils.radToDeg(turretYawRad)) % 360 + 360) % 360;
      el.compassHeadingVal.textContent = String(Math.round(deg)).padStart(3, '0') + '°';

      const pxPerDeg = 3.2;
      const halfSpanDeg = 55;
      let html = '';
      const startDeg = Math.floor((deg - halfSpanDeg) / 5) * 5;
      const endDeg = Math.ceil((deg + halfSpanDeg) / 5) * 5;

      const cardinals = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
      for (let d = startDeg; d <= endDeg; d += 5) {
        const norm = ((d % 360) + 360) % 360;
        const offsetPx = (d - deg) * pxPerDeg;
        const label = cardinals[norm];
        const isMajor = norm % 15 === 0;
        if (label) {
          html += `<span class="ctick cardinal" style="transform:translateX(${offsetPx.toFixed(1)}px)">${label}</span>`;
        } else if (isMajor) {
          html += `<span class="ctick major" style="transform:translateX(${offsetPx.toFixed(1)}px)">${norm}</span>`;
        } else {
          html += `<span class="ctick minor" style="transform:translateX(${offsetPx.toFixed(1)}px)"></span>`;
        }
      }
      el.compassTrack.innerHTML = html;

      let pipHtml = '';
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (t.destroyed) continue;
        const dx = t.position.x - playerPos.x;
        const dz = t.position.z - playerPos.z;
        const tDeg = (THREE.MathUtils.radToDeg(Math.atan2(dx, -dz)) + 360) % 360;
        let diff = tDeg - deg;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;
        if (Math.abs(diff) <= halfSpanDeg) {
          const ox = diff * pxPerDeg;
          const cls = t.type === 'moving' ? 'cpip moving' : 'cpip';
          pipHtml += `<span class="${cls}" style="transform:translateX(${ox.toFixed(1)}px)"></span>`;
        }
      }
      el.compassPips.innerHTML = pipHtml;
    }

    const tmpProj = new THREE.Vector3();

    function update(dt, ctxData) {
      const {
        camera,
        tank,
        ammo,
        isScoped,
        zoom,
        lrf,
        targets,
        activeProjectiles,
        thermal,
        pointerLocked,
        started
      } = ctxData;

      if (el.pointerHint) {
        el.pointerHint.classList.toggle('show', started && !pointerLocked);
      }

      let hitAlpha = 0;
      if (hitmarker.timer > 0) {
        hitmarker.timer = Math.max(0, hitmarker.timer - dt);
        hitAlpha = Math.min(1, hitmarker.timer / (hitmarker.duration * 0.65));
      }

      const reloadRem = tank.state.reloadRemaining;
      const reloadFrac = tank.state.reloadTime > 0 ? 1 - reloadRem / tank.state.reloadTime : 1;
      el.reloadFill.style.width = (Math.max(0, Math.min(1, reloadFrac)) * 100).toFixed(1) + '%';
      el.reloadFill.classList.toggle('ready', reloadRem <= 0);
      el.reloadText.textContent = reloadRem <= 0 ? 'READY · LMB FIRE' : `RELOADING ${reloadRem.toFixed(1)}s`;
      el.reloadText.classList.toggle('ready', reloadRem <= 0);

      const kmh = Math.round(tank.state.speed * 3.6);
      el.speedVal.textContent = Math.abs(kmh);
      if (tank.state.braking) {
        el.gearVal.textContent = 'BRK';
        el.gearVal.className = 'gear-badge brake';
      } else if (kmh > 1) {
        el.gearVal.textContent = 'FWD';
        el.gearVal.className = 'gear-badge fwd';
      } else if (kmh < -1) {
        el.gearVal.textContent = 'REV';
        el.gearVal.className = 'gear-badge rev';
      } else {
        el.gearVal.textContent = 'N';
        el.gearVal.className = 'gear-badge';
      }
      const elevDeg = tank.getWorldGunElevationDeg();
      el.hullElevVal.textContent = (elevDeg >= 0 ? '+' : '') + elevDeg.toFixed(1) + '°';

      el.tpsCrosshair.classList.toggle('active', !isScoped);
      el.scopeHudBar.classList.toggle('active', isScoped);

      if (!isScoped) {
        const aimDist = lrf && lrf.valid ? Math.min(1000, Math.max(80, lrf.distance)) : 450;
        tmpProj.copy(tank.state.muzzleWorldPos).addScaledVector(tank.state.muzzleWorldDir, aimDist);
        tmpProj.project(camera);
        if (tmpProj.z < 1) {
          const sx = (tmpProj.x * 0.5 + 0.5) * viewW;
          const sy = (-tmpProj.y * 0.5 + 0.5) * viewH;
          el.tpsGunRing.style.display = 'block';
          el.tpsGunRing.style.left = sx.toFixed(1) + 'px';
          el.tpsGunRing.style.top = sy.toFixed(1) + 'px';
          const aligned = Math.hypot(sx - viewW * 0.5, sy - viewH * 0.5) < 16;
          el.tpsGunRing.classList.toggle('aligned', aligned && reloadRem <= 0);
        } else {
          el.tpsGunRing.style.display = 'none';
        }

        el.tpsRangeReadout.textContent = lrf && lrf.valid
          ? (lrf.target ? `${lrf.target.id} · ${Math.round(lrf.distance)}m` : `${Math.round(lrf.distance)}m`)
          : '--- m';
        el.tpsReloadState.textContent = reloadRem <= 0 ? 'READY' : reloadRem.toFixed(1) + 's';
        el.tpsReloadState.classList.toggle('ready', reloadRem <= 0);
      } else {
        el.scopeZoomVal.textContent = zoom + '×';
        el.scopeZeroVal.textContent = tank.state.zeroRangeM + 'm';
        if (lrf && lrf.valid) {
          el.scopeLrfVal.textContent = lrf.target
            ? `${lrf.target.id} · ${Math.round(lrf.distance)}m`
            : `${Math.round(lrf.distance)}m`;
          const sol = TankSim.Ballistics.solveBallisticSolution(ammo, lrf.horizDist, lrf.deltaY);
          el.scopeTofVal.textContent = sol.reachable ? sol.flightTime.toFixed(2) + 's' : 'OOR';
          const dSign = lrf.deltaY >= 0 ? '+' : '';
          el.scopeElevVal.textContent = `${dSign}${Math.round(lrf.deltaY)}m`;
        } else {
          el.scopeLrfVal.textContent = '--- m';
          el.scopeTofVal.textContent = '--.--s';
          el.scopeElevVal.textContent = '--m';
        }
      }

      const activeShell = activeProjectiles.length > 0 ? activeProjectiles[activeProjectiles.length - 1] : null;
      if (activeShell) {
        const dist = Math.round(activeShell.pos.distanceTo(activeShell.launchPos));
        const alt = Math.round(activeShell.pos.y - activeShell.launchPos.y);
        el.flightChip.classList.add('active');
        el.flightText.textContent = `SHELL IN FLIGHT · ${activeShell.age.toFixed(2)}s · ${dist}m · ALT ${alt >= 0 ? '+' : ''}${alt}m`;
      } else {
        el.flightChip.classList.remove('active');
      }

      drawScopeOverlay(scopeCtx, {
        isScoped,
        fovDeg: camera.fov,
        zoom,
        ammo,
        zeroRangeM: tank.state.zeroRangeM,
        zeroAngleRad: tank.state.zeroAngleRad,
        lrf,
        thermal,
        reloadFrac,
        reloadRem,
        hitType: hitmarker.type,
        hitAlpha
      });

      updateCompass(tank.getWorldTurretYaw(), targets, tank.state.position);
      drawMinimap(tank, targets, activeProjectiles, dt);
      drawTankDiagram(tank);

      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.age += dt;
        if (p.age >= p.life) {
          if (p.node.parentNode) p.node.parentNode.removeChild(p.node);
          popups.splice(i, 1);
          continue;
        }
        tmpProj.copy(p.worldPos);
        tmpProj.y += 4.0 + p.age * 4.5;
        tmpProj.project(camera);
        if (tmpProj.z < 1) {
          const sx = (tmpProj.x * 0.5 + 0.5) * viewW;
          const sy = (-tmpProj.y * 0.5 + 0.5) * viewH;
          p.node.style.display = 'flex';
          p.node.style.left = sx.toFixed(1) + 'px';
          p.node.style.top = sy.toFixed(1) + 'px';
          p.node.style.opacity = String(Math.max(0, 1 - Math.pow(p.age / p.life, 2)));
        } else {
          p.node.style.display = 'none';
        }
      }
    }

    return {
      update,
      triggerHitmarker,
      addSpotterLog,
      spawnFloatingPopup,
      setLastImpactPing,
      updateAmmoUI,
      updateStats,
      updateToggleChips
    };
  }

  TankSim.HUD = {
    createHUD
  };
})(window);
