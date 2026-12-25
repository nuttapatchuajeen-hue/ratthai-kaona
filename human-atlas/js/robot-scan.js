window.RoboScan = (() => {
  const MODALITIES = {
    cad:     { badge: 'CAD',    title: 'CAD Cross-Section · Vector Blueprint',  bg: '#041221', grid: 'rgba(56,242,200,0.12)', stroke: '#38f2c8', fill: 'rgba(0,212,255,0.16)' },
    thermal: { badge: 'IR-THM', title: 'Thermal Infrared · FLIR Heat Distribution', bg: '#0b0419', grid: 'rgba(255,180,84,0.10)', stroke: '#ffb454', fill: 'rgba(244,63,94,0.28)' },
    fea:     { badge: 'FEA',    title: 'Structural Stress · Von Mises Load Map', bg: '#051520', grid: 'rgba(56,189,248,0.12)', stroke: '#38bdf8', fill: 'rgba(167,139,250,0.24)' }
  };

  function drawCrossSection(canvas, opts) {
    if (!canvas) return [];
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const mod = MODALITIES[opts.modality] || MODALITIES.cad;
    const norm = Math.max(0, Math.min(1, opts.levelNorm ?? 0.72));
    const model = window.ROBO_MODELS[opts.modelId] || window.ROBO_MODELS.g1;
    const plane = opts.plane || 'axial';
    const hz = opts.hz || 60;
    const loadF = Math.max(0, Math.min(1, (hz - 20) / 140));
    const cm = Math.round(norm * model.heightCm);
    const pins = [];

    ctx.fillStyle = mod.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = mod.grid;
    ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 20; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const cx = W / 2, cy = H / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(cx, 18); ctx.lineTo(cx, H - 18); ctx.moveTo(18, cy); ctx.lineTo(W - 18, cy); ctx.stroke();
    ctx.setLineDash([]);

    const heatColor = (v) => {
      const t = Math.max(0, Math.min(1, v));
      if (opts.modality === 'thermal') return t > 0.72 ? 'rgba(255,240,120,0.85)' : t > 0.45 ? 'rgba(249,115,22,0.78)' : 'rgba(139,92,246,0.55)';
      if (opts.modality === 'fea') return t > 0.7 ? 'rgba(244,63,94,0.72)' : t > 0.4 ? 'rgba(56,242,200,0.60)' : 'rgba(56,189,248,0.42)';
      return 'rgba(56,242,200,0.25)';
    };

    const drawPartBlob = (x, y, rx, ry, label, partId, heat, lx = null, ly = null) => {
      ctx.save();
      ctx.translate(x, y);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(rx, ry));
      grad.addColorStop(0, heatColor(heat));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = opts.modality === 'cad' ? mod.fill : grad;
      ctx.strokeStyle = mod.stroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      pins.push({ x, y, label, partId, lx: lx ?? x, ly: ly ?? (y - ry - 10) });
    };

    if (plane === 'axial') {
      if (norm > 0.84) {
        drawPartBlob(cx, cy, 78, 86, 'เกราะศีรษะ', 'armor_shell', 0.25, cx, cy - 102);
        drawPartBlob(cx, cy - 28, 42, 24, '3D LiDAR / Stereo', 'head_sensor_pod', 0.55 + loadF * 0.3, cx - 104, cy - 66);
        drawPartBlob(cx, cy + 24, 38, 24, 'AI/IMU Core', 'ai_compute_core', 0.62 + loadF * 0.32, cx, cy + 108);
      } else if (norm > 0.56) {
        const w = model.id === 'valkyrie' ? 116 : 98;
        drawPartBlob(cx, cy, w, 72, 'โครงลำตัว (Torso)', 'torso_chassis', 0.35 + loadF * 0.25, cx, cy - 92);
        drawPartBlob(cx, cy - 24, 36, 20, 'แกนพลังงาน BMS', 'power_core_battery', 0.72 + loadF * 0.28, cx, cy - 118);
        drawPartBlob(cx, cy + 30, 44, 18, 'AI Core Orin/i7', 'ai_compute_core', 0.78 + loadF * 0.22, cx, cy + 104);
        drawPartBlob(cx - 56, cy + 2, 22, 22, 'พัดลม L', 'thermal_cooling_loop', 0.48 + loadF * 0.35, cx - 94, cy + 88);
        drawPartBlob(cx + 56, cy + 2, 22, 22, 'พัดลม R', 'thermal_cooling_loop', 0.48 + loadF * 0.35, cx + 94, cy + 88);
        if (norm > 0.68) {
          drawPartBlob(cx - w - 34, cy + 2, 26, 26, 'ไหล่ L', 'shoulder_actuator', 0.65 + loadF * 0.3, cx - w - 34, cy - 42);
          drawPartBlob(cx + w + 34, cy + 2, 26, 26, 'ไหล่ R', 'shoulder_actuator', 0.65 + loadF * 0.3, cx + w + 34, cy - 42);
        } else {
          drawPartBlob(cx - w - 26, cy + 10, 22, 22, 'ศอก L', 'elbow_forearm', 0.55 + loadF * 0.25, cx - w - 26, cy - 34);
          drawPartBlob(cx + w + 26, cy + 10, 22, 22, 'ศอก R', 'elbow_forearm', 0.55 + loadF * 0.25, cx + w + 26, cy - 34);
        }
      } else if (norm > 0.44) {
        drawPartBlob(cx, cy, 94, 56, 'เชิงกราน Root', 'pelvis_chassis', 0.52 + loadF * 0.25, cx, cy - 76);
        drawPartBlob(cx, cy, 32, 32, 'เอว Gimbal', 'waist_gimbal', 0.68 + loadF * 0.3, cx, cy + 86);
        drawPartBlob(cx - 64, cy + 8, 26, 26, 'สะโพก L', 'hip_actuator', 0.76 + loadF * 0.24, cx - 88, cy - 48);
        drawPartBlob(cx + 64, cy + 8, 26, 26, 'สะโพก R', 'hip_actuator', 0.76 + loadF * 0.24, cx + 88, cy - 48);
        drawPartBlob(cx - 144, cy + 14, 18, 24, 'มือกล L', 'dexterous_hand', 0.35, cx - 144, cy + 56);
        drawPartBlob(cx + 144, cy + 14, 18, 24, 'มือกล R', 'dexterous_hand', 0.35, cx + 144, cy + 56);
      } else if (norm > 0.16) {
        const isKnee = norm < 0.33 && norm > 0.21;
        const pid = isKnee ? 'knee_actuator' : 'hip_actuator';
        const lbl = isKnee ? `เข่า ${model.maxKneeTorqueNm}Nm` : 'โครงขา';
        drawPartBlob(cx - 62, cy, 40, 44, lbl + ' L', pid, isKnee ? 0.85 + loadF * 0.15 : 0.48 + loadF * 0.2, cx - 68, cy - 60);
        drawPartBlob(cx + 62, cy, 40, 44, lbl + ' R', pid, isKnee ? 0.85 + loadF * 0.15 : 0.48 + loadF * 0.2, cx + 68, cy - 60);
      } else {
        drawPartBlob(cx - 62, cy + 8, 34, 68, 'ข้อเท้า L', 'ankle_foot_assembly', 0.58 + loadF * 0.22, cx - 66, cy - 76);
        drawPartBlob(cx + 62, cy + 8, 34, 68, 'ข้อเท้า R', 'ankle_foot_assembly', 0.58 + loadF * 0.22, cx + 66, cy - 76);
      }
    } else {
      const isCoronal = plane === 'coronal';
      drawPartBlob(cx, 66, isCoronal ? 34 : 38, 30, 'LiDAR & Head', 'head_sensor_pod', 0.58 + loadF * 0.25, cx + 86, 66);
      drawPartBlob(cx, 152, isCoronal ? 64 : 46, 52, 'Torso & Battery', 'power_core_battery', 0.76 + loadF * 0.24, cx, 108);
      drawPartBlob(cx, 224, isCoronal ? 54 : 36, 24, 'Pelvis Root', 'pelvis_chassis', 0.62 + loadF * 0.25, cx + 96, 224);
      if (isCoronal) {
        drawPartBlob(cx - 96, 156, 20, 42, 'Shoulder L', 'shoulder_actuator', 0.55 + loadF * 0.25, cx - 96, 104);
        drawPartBlob(cx + 96, 156, 20, 42, 'Shoulder R', 'shoulder_actuator', 0.55 + loadF * 0.25, cx + 96, 104);
        drawPartBlob(cx - 42, 304, 22, 50, `Knee L`, 'knee_actuator', 0.82 + loadF * 0.18, cx - 102, 304);
        drawPartBlob(cx + 42, 304, 22, 50, `Knee R`, 'knee_actuator', 0.82 + loadF * 0.18, cx + 102, 304);
      } else {
        drawPartBlob(cx, 306, 26, 54, `Knee ${model.maxKneeTorqueNm}Nm`, 'knee_actuator', 0.82 + loadF * 0.18, cx + 96, 306);
        drawPartBlob(cx + 12, 376, 42, 16, 'Ankle & Foot', 'ankle_foot_assembly', 0.55 + loadF * 0.2, cx + 102, 372);
      }
      const sy = H - 30 - norm * (H - 64);
      ctx.strokeStyle = '#38f2c8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(22, sy); ctx.lineTo(W - 22, sy); ctx.stroke();
    }

    pins.forEach(pt => {
      if (opts.showLabels && Math.hypot(pt.lx - pt.x, pt.ly - pt.y) > 16) {
        ctx.strokeStyle = 'rgba(56,242,200,0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.lx, pt.ly + 4); ctx.stroke();
      }
      ctx.fillStyle = '#38f2c8';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(56,242,200,0.45)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2); ctx.stroke();
      if (opts.showLabels) {
        ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
        const tw = ctx.measureText(pt.label).width;
        ctx.fillStyle = 'rgba(4,16,30,0.78)';
        ctx.fillRect(pt.lx - tw / 2 - 4, pt.ly - 11, tw + 8, 15);
        ctx.fillStyle = '#e6f6ff';
        ctx.textAlign = 'center';
        ctx.fillText(pt.label, pt.lx, pt.ly);
      }
    });

    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = mod.stroke; ctx.textAlign = 'left';
    ctx.fillText(`${mod.badge} · ${plane.toUpperCase()} · ${model.nameTh}`, 14, 22);
    ctx.fillStyle = 'rgba(200,230,250,0.78)';
    ctx.fillText(`Z = ${cm} / ${model.heightCm} cm`, 14, H - 14);
    ctx.textAlign = 'right';
    const peakC = Math.round(34 + loadF * 52);
    ctx.fillText(opts.modality === 'thermal' ? `PEAK ${peakC} °C` : opts.modality === 'fea' ? `MAX ${model.maxKneeTorqueNm} N·m` : `SCALE 1:10`, W - 14, H - 14);

    return pins;
  }

  return { MODALITIES, drawCrossSection };
})();