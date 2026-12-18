/* ============================================================================
   eng-labs.js — ห้องทดลองวิศวกรรมแบบเห็นภาพ (Interactive Engineering Labs)
   ใช้ใน stats/explore.html หมวด "วิศวกรรม & โครงสร้างระบบ" (pane-eng-*)
   - Structural Lab : สะพานโครงถัก (แรงดึง/แรงอัด/V-M) + อาคารต้านแผ่นดินไหว (TMD)
   - Mechanical Lab : ผ่าเครื่องยนต์ 4 จังหวะ (P-V) vs มอเตอร์ EV + เฟืองทดเกียร์
   - Electrical Lab : สายส่งไฟฟ้าแรงสูง (P_loss = I²R) + คลื่น 3 เฟส & Phasor
   - Disciplines    : เวิร์กโฟลว์ทีม 6 วิศวกร / AI Clash Rounds & มาตรฐาน กว.
   ========================================================================== */
(function(){
  "use strict";
  if(window.EngLabs) return;

  function isDark(){
    return document.documentElement.getAttribute("data-theme") !== "light";
  }
  function paneActive(id){
    var el = document.getElementById("pane-" + id);
    return !!(el && el.classList.contains("active"));
  }
  function fitCanvas(cv, hCss){
    var wrap = cv.parentElement;
    var w = Math.max(280, (wrap && wrap.clientWidth) ? wrap.clientWidth : 640);
    var h = hCss || 320;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if(cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)){
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + "px";
      cv.style.height = h + "px";
    }
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, W: w, H: h };
  }

  /* =========================================================================
     1. STRUCTURAL LAB — TRUSS / BRIDGE FORCE + SEISMIC RESONANCE & TMD
     ========================================================================= */
  var trussState = { type: "pratt", loadT: 48, pos: 0.45, auto: true, wired: false };
  var seisState  = { freq: 0.88, amp: 0.35, wired: false, t: 0 };

  function wireStructural(){
    if(!trussState.wired){
      var sel = document.getElementById("engTrussType");
      var rLoad = document.getElementById("engTrussLoad");
      var rPos = document.getElementById("engTrussPos");
      var btnAuto = document.getElementById("engTrussAuto");
      if(sel && rLoad && rPos){
        trussState.wired = true;
        sel.addEventListener("change", function(){ trussState.type = sel.value; });
        rLoad.addEventListener("input", function(){ trussState.loadT = +rLoad.value; });
        rPos.addEventListener("input", function(){
          trussState.auto = false;
          trussState.pos = (+rPos.value) / 100;
          if(btnAuto) btnAuto.textContent = "▶ ปล่อยรถวิ่ง";
        });
        if(btnAuto){
          btnAuto.addEventListener("click", function(){
            trussState.auto = !trussState.auto;
            btnAuto.textContent = trussState.auto ? "⏸ หยุดรถ" : "▶ ปล่อยรถวิ่ง";
          });
        }
      }
    }
    if(!seisState.wired){
      var rFreq = document.getElementById("engSeisFreq");
      var rAmp  = document.getElementById("engSeisAmp");
      if(rFreq && rAmp){
        seisState.wired = true;
        rFreq.addEventListener("input", function(){ seisState.freq = +rFreq.value; });
        rAmp.addEventListener("input", function(){ seisState.amp = +rAmp.value; });
        document.querySelectorAll("[data-seis-preset]").forEach(function(btn){
          btn.addEventListener("click", function(){
            var f = +btn.getAttribute("data-seis-preset");
            seisState.freq = f;
            rFreq.value = f;
          });
        });
      }
    }
  }

  function drawTruss(dt){
    var cv = document.getElementById("engTrussCanvas");
    if(!cv) return;
    var g = fitCanvas(cv, 360), ctx = g.ctx, W = g.W, H = g.H;
    var dark = isDark();

    if(trussState.auto){
      trussState.pos += dt * 0.12;
      if(trussState.pos > 0.96) trussState.pos = 0.04;
      var rPos = document.getElementById("engTrussPos");
      if(rPos) rPos.value = Math.round(trussState.pos * 100);
    }

    var P = trussState.loadT * 9.81; // kN
    var L = 40; // 40m span
    var a = trussState.pos * L;
    var b = L - a;
    var RA = P * b / L;
    var RB = P * a / L;
    var Mmax = (P * a * b) / L; // kN·m at x = a
    var capacityM = 5800; // kN·m nominal design moment
    var SF = Math.max(0.4, capacityM / Math.max(1, Mmax));
    var deflMm = (Mmax / capacityM) * 44; // visual deflection scale

    // Update readouts
    var elL = document.getElementById("engTrussLoadVal"); if(elL) elL.textContent = trussState.loadT + " ตัน (" + Math.round(P) + " kN)";
    var elP = document.getElementById("engTrussPosVal");  if(elP) elP.textContent = Math.round(trussState.pos * 100) + "% (" + a.toFixed(1) + " ม.)";
    var elS = document.getElementById("engTrussStats");
    if(elS){
      var sfCol = SF < 1.2 ? "#ef4444" : (SF < 1.8 ? "#f59e0b" : "#10b981");
      elS.innerHTML =
        '<span>แรงต้านฐานซ้าย <b>R<sub>A</sub> = ' + RA.toFixed(0) + ' kN</b></span>' +
        '<span>ฐานขวา <b>R<sub>B</sub> = ' + RB.toFixed(0) + ' kN</b></span>' +
        '<span>โมเมนต์ดัดสูงสุด <b>M<sub>max</sub> = ' + Mmax.toFixed(0) + ' kN·m</b></span>' +
        '<span>การแอ่นตัว <b>' + deflMm.toFixed(1) + ' mm</b></span>' +
        '<span>Safety Factor <b style="color:' + sfCol + '">' + SF.toFixed(2) + 'x</b></span>';
    }

    // Background
    ctx.fillStyle = dark ? "#070d19" : "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    // Subtle engineering grid
    ctx.strokeStyle = dark ? "rgba(148,184,230,0.06)" : "rgba(15,23,42,0.06)";
    ctx.lineWidth = 1;
    for(var gx = 0; gx < W; gx += 28){ ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
    for(var gy = 0; gy < H; gy += 28){ ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

    // Bridge coordinates
    var padX = 56, spanW = W - padX * 2;
    var deckY = 165, trussH = 74;
    var nBay = 8;
    var bayW = spanW / nBay;

    function sagAt(u){
      // Smooth elastic curve peaking near load position
      var s = Math.sin(Math.PI * u) * (deflMm * 0.48);
      return s;
    }

    // Draw bridge members according to type
    function drawMember(x1, y1, x2, y2, stress, label){
      // stress: -1..+1 (negative = compression RED, positive = tension BLUE)
      var mag = Math.min(1, Math.abs(stress));
      var col;
      if(stress < -0.05) col = "rgb(" + Math.round(140 + 115 * mag) + "," + Math.round(80 - 45 * mag) + "," + Math.round(90 - 55 * mag) + ")";
      else if(stress > 0.05) col = "rgb(" + Math.round(70 - 40 * mag) + "," + Math.round(135 + 60 * mag) + "," + Math.round(190 + 65 * mag) + ")";
      else col = dark ? "#64748b" : "#94a3b8";

      ctx.strokeStyle = col;
      ctx.lineWidth = 3 + mag * 5.2;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }

    function momentRatioAt(u){
      var x = u * L;
      var M = (x <= a) ? RA * x : RB * (L - x);
      return Math.min(1.15, M / (capacityM * 0.72));
    }
    function shearRatioAt(u){
      var x = u * L;
      var V = (x <= a) ? RA : -RB;
      return Math.max(-1.1, Math.min(1.1, V / 700));
    }

    var botPts = [], topPts = [];
    for(var i = 0; i <= nBay; i++){
      var u = i / nBay;
      var bx = padX + i * bayW;
      var dy = sagAt(u);
      botPts.push({ x: bx, y: deckY + dy, u: u });
      var ty;
      if(trussState.type === "arch"){
        ty = deckY - Math.sin(Math.PI * u) * (trussH * 1.35) + dy * 0.6;
      } else if(trussState.type === "cable"){
        ty = deckY - trussH * 1.45;
      } else {
        ty = deckY - trussH + dy;
      }
      topPts.push({ x: bx, y: ty, u: u });
    }

    // Draw structural members by bridge archetype
    if(trussState.type === "pratt" || trussState.type === "warren"){
      // Bottom chord (TENSION — blue)
      for(var i = 0; i < nBay; i++){
        var um = (i + 0.5) / nBay;
        drawMember(botPts[i].x, botPts[i].y, botPts[i+1].x, botPts[i+1].y, +momentRatioAt(um));
      }
      // Top chord (COMPRESSION — red)
      for(var i = 1; i < nBay - 1; i++){
        var um = (i + 0.5) / nBay;
        drawMember(topPts[i].x, topPts[i].y, topPts[i+1].x, topPts[i+1].y, -momentRatioAt(um));
      }
      // End sloped compression portals
      drawMember(botPts[0].x, botPts[0].y, topPts[1].x, topPts[1].y, -Math.abs(shearRatioAt(0.05)) - 0.25);
      drawMember(botPts[nBay].x, botPts[nBay].y, topPts[nBay-1].x, topPts[nBay-1].y, -Math.abs(shearRatioAt(0.95)) - 0.25);

      if(trussState.type === "pratt"){
        // Verticals (compression) + diagonals sloping down toward center (tension!)
        for(var i = 1; i < nBay; i++){
          var vS = -Math.abs(shearRatioAt(i / nBay)) * 0.75 - 0.12;
          drawMember(botPts[i].x, botPts[i].y, topPts[i].x, topPts[i].y, vS);
        }
        for(var i = 1; i < nBay - 1; i++){
          var um = (i + 0.5) / nBay;
          var V = Math.abs(shearRatioAt(um));
          if(i < nBay / 2){
            drawMember(topPts[i].x, topPts[i].y, botPts[i+1].x, botPts[i+1].y, +V * 0.95 + 0.1);
          } else {
            drawMember(botPts[i].x, botPts[i].y, topPts[i+1].x, topPts[i+1].y, +V * 0.95 + 0.1);
          }
        }
      } else {
        // Warren Truss: alternating diagonals (compression / tension)
        for(var i = 1; i < nBay - 1; i++){
          var um = (i + 0.5) / nBay;
          var V = Math.abs(shearRatioAt(um)) * 0.9 + 0.12;
          if(i % 2 === 1){
            drawMember(topPts[i].x, topPts[i].y, botPts[i+1].x, botPts[i+1].y, +V);
          } else {
            drawMember(botPts[i].x, botPts[i].y, topPts[i+1].x, topPts[i+1].y, -V);
          }
        }
      }
    } else if(trussState.type === "arch"){
      // Tied-arch bridge: parabolic arch rib in pure COMPRESSION (red), vertical hangers + tie deck in TENSION (blue)
      for(var i = 0; i < nBay; i++){
        var um = (i + 0.5) / nBay;
        drawMember(topPts[i].x, topPts[i].y, topPts[i+1].x, topPts[i+1].y, -(momentRatioAt(um) * 0.85 + 0.35));
        drawMember(botPts[i].x, botPts[i].y, botPts[i+1].x, botPts[i+1].y, +(momentRatioAt(um) * 0.6 + 0.25));
      }
      for(var i = 1; i < nBay; i++){
        var near = Math.max(0.2, 1 - Math.abs(botPts[i].u - trussState.pos) * 3.5);
        drawMember(botPts[i].x, botPts[i].y, topPts[i].x, topPts[i].y, +near * (trussState.loadT / 95));
      }
    } else if(trussState.type === "cable"){
      // Cable-Stayed: central pylon in COMPRESSION (red), diagonal stay cables in TENSION (blue), deck compression near pylon
      var mid = nBay / 2;
      var px = botPts[mid].x;
      var pyTop = deckY - trussH * 1.65;
      drawMember(px, deckY + 26, px, pyTop, -(trussState.loadT / 75 + 0.35));
      for(var i = 0; i < nBay; i++){
        var um = (i + 0.5) / nBay;
        drawMember(botPts[i].x, botPts[i].y, botPts[i+1].x, botPts[i+1].y, -momentRatioAt(um) * 0.55);
      }
      for(var i = 0; i <= nBay; i++){
        if(i === mid) continue;
        var near = Math.max(0.22, 1 - Math.abs(botPts[i].u - trussState.pos) * 2.4);
        drawMember(px, pyTop + 8 + Math.abs(i - mid) * 7, botPts[i].x, botPts[i].y, +near * (trussState.loadT / 80));
      }
    }

    // Pin & Roller Supports
    function drawSupport(x, y, roller){
      ctx.fillStyle = dark ? "#94a3b8" : "#475569";
      ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x - 11, y + 18); ctx.lineTo(x + 11, y + 18); ctx.closePath(); ctx.fill();
      if(roller){
        ctx.beginPath(); ctx.arc(x - 6, y + 22, 3.5, 0, Math.PI * 2); ctx.arc(x + 6, y + 22, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawSupport(botPts[0].x, botPts[0].y, false);
    drawSupport(botPts[nBay].x, botPts[nBay].y, true);

    // Moving Truck Load + Red Force Arrow
    var tx = padX + trussState.pos * spanW;
    var ty = deckY + sagAt(trussState.pos);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(tx - 18, ty - 20, 26, 13);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(tx + 8, ty - 16, 10, 9);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.arc(tx - 10, ty - 5, 4, 0, Math.PI * 2); ctx.arc(tx + 10, ty - 5, 4, 0, Math.PI * 2); ctx.fill();

    // Downward load vector arrow
    ctx.strokeStyle = "#f59e0b"; ctx.fillStyle = "#f59e0b"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(tx, ty - 48); ctx.lineTo(tx, ty - 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, ty - 21); ctx.lineTo(tx - 5, ty - 29); ctx.lineTo(tx + 5, ty - 29); ctx.closePath(); ctx.fill();
    ctx.font = "700 11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(trussState.loadT + "T (" + Math.round(P) + "kN)", tx, ty - 54);

    // Legend top-left
    ctx.textAlign = "left";
    ctx.font = "600 11px 'IBM Plex Sans Thai', sans-serif";
    ctx.fillStyle = "#ef4444"; ctx.fillRect(16, 14, 14, 5);
    ctx.fillStyle = dark ? "#e2e8f0" : "#1e293b"; ctx.fillText("แรงอัด (Compression)", 36, 20);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(168, 14, 14, 5);
    ctx.fillStyle = dark ? "#e2e8f0" : "#1e293b"; ctx.fillText("แรงดึง (Tension)", 188, 20);

    // ===== BOTTOM HALF: LIVE SHEAR FORCE (V) & BENDING MOMENT (M) DIAGRAMS =====
    var diagTop = 216, diagH = 122;
    var midY = diagTop + diagH * 0.45;
    ctx.strokeStyle = dark ? "rgba(148,163,184,0.32)" : "rgba(71,85,105,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padX, midY); ctx.lineTo(padX + spanW, midY); ctx.stroke();

    // Shear V(x) shaded area
    var vScale = 36 / 1000;
    ctx.fillStyle = "rgba(16,185,129,0.18)";
    ctx.strokeStyle = "#10b981"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(padX, midY);
    ctx.lineTo(padX, midY - RA * vScale);
    ctx.lineTo(tx, midY - RA * vScale);
    ctx.lineTo(tx, midY + RB * vScale);
    ctx.lineTo(padX + spanW, midY + RB * vScale);
    ctx.lineTo(padX + spanW, midY);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Bending Moment M(x) triangle below/above baseline
    var mScale = 64 / capacityM;
    ctx.fillStyle = "rgba(56,189,248,0.18)";
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(padX, midY);
    ctx.lineTo(tx, midY + Math.min(72, Mmax * mScale));
    ctx.lineTo(padX + spanW, midY);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.font = "600 10.5px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#10b981"; ctx.fillText("V(x) แรงเฉือน Shear Force", padX, diagTop - 4);
    ctx.fillStyle = "#38bdf8"; ctx.fillText("M(x) โมเมนต์ดัด Bending Moment (Max " + Mmax.toFixed(0) + " kN·m)", padX + 185, diagTop - 4);
  }

  function drawSeismic(dt){
    var cv = document.getElementById("engSeisCanvas");
    if(!cv) return;
    var g = fitCanvas(cv, 320), ctx = g.ctx, W = g.W, H = g.H;
    var dark = isDark();

    seisState.t += dt;
    var f = seisState.freq;
    var A = seisState.amp;
    var omega = 2 * Math.PI * f;

    var elF = document.getElementById("engSeisFreqVal"); if(elF) elF.textContent = f.toFixed(2) + " Hz (คาบ " + (1 / f).toFixed(2) + " วิ)";
    var elA = document.getElementById("engSeisAmpVal");  if(elA) elA.textContent = A.toFixed(2) + " g";

    ctx.fillStyle = dark ? "#070d19" : "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    // Ground harmonic motion
    var groundDisp = Math.sin(omega * seisState.t) * (A * 22);
    var groundY = H - 46;

    // Ground slab
    ctx.fillStyle = dark ? "#1e293b" : "#cbd5e1";
    ctx.fillRect(0, groundY, W, 46);
    // Animated seismic wave ticks on ground
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2;
    ctx.beginPath();
    for(var x = 0; x <= W; x += 6){
      var wy = groundY + 24 + Math.sin((x * 0.035 * f) - omega * seisState.t) * (A * 18);
      if(x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    // 4 Building transfer functions (Dynamic Amplification Factor!)
    function daf(fn, zeta){
      var r = f / fn;
      return 1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
    }
    function phaseLag(fn, zeta){
      var r = f / fn;
      return Math.atan2(2 * zeta * r, 1 - r * r);
    }

    var bldgs = [
      { name:"ตึกเตี้ย 4 ชั้น",     sub:"fn ≈ 2.5 Hz",   floors:4,  h:82,  w:54, fn:2.50, zeta:0.08, tmd:false, iso:false, col:"#60a5fa" },
      { name:"ตึกสูง 14 ชั้น",      sub:"ไม่มีตัวช่วย (fn 0.85Hz)", floors:12, h:206, w:54, fn:0.85, zeta:0.06, tmd:false, iso:false, col:"#ef4444" },
      { name:"ตึกสูง + ลูกตุ้ม TMD", sub:"แบบ Taipei 101", floors:12, h:206, w:54, fn:0.85, zeta:0.22, tmd:true,  iso:false, col:"#10b981" },
      { name:"ตึกสูง + ฐานยาง Isolator", sub:"แยกฐานแผ่นดินไหว", floors:12, h:206, w:54, fn:0.35, zeta:0.18, tmd:false, iso:true,  col:"#38bdf8" }
    ];

    var colW = W / 4;
    var readouts = [];

    bldgs.forEach(function(b, idx){
      var cx = colW * (idx + 0.5);
      var gain = Math.min(5.2, daf(b.fn, b.zeta));
      var lag = phaseLag(b.fn, b.zeta);
      // Base isolator decouples high frequencies dramatically
      var relAmp = b.iso ? (A * 8 * Math.min(1.6, daf(0.38, 0.24))) : (A * 15 * gain);
      var roofSway = Math.sin(omega * seisState.t - lag) * relAmp;
      var baseShift = b.iso ? groundDisp * 0.25 : groundDisp;

      var peakCm = (b.iso ? relAmp * 0.7 : relAmp * 1.45);
      readouts.push('<span>' + b.name + ': <b style="color:' + (peakCm > 45 ? '#ef4444' : '#38bdf8') + '">' + peakCm.toFixed(0) + ' cm</b></span>');

      // Base Isolator rubber bearings
      if(b.iso){
        ctx.fillStyle = "#f59e0b";
        [-18, 0, 18].forEach(function(ox){
          ctx.beginPath();
          ctx.moveTo(cx + groundDisp + ox, groundY);
          ctx.lineTo(cx + baseShift + ox, groundY - 10);
          ctx.lineWidth = 6; ctx.strokeStyle = "#f59e0b"; ctx.stroke();
        });
      }

      // Draw flexible multi-story frame
      var startY = b.iso ? groundY - 10 : groundY;
      var stepH = b.h / b.floors;
      var prevX = cx + baseShift, prevY = startY;

      for(var fl = 1; fl <= b.floors; fl++){
        var u = fl / b.floors;
        // First-mode cantilever shape: 1 - cos(pi/2 * u)
        var shape = 1 - Math.cos(Math.PI * 0.5 * u);
        var nx = cx + baseShift + roofSway * shape;
        var ny = startY - fl * stepH;

        // Columns (left & right)
        ctx.strokeStyle = b.col;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(prevX - b.w * 0.5, prevY); ctx.lineTo(nx - b.w * 0.5, ny);
        ctx.moveTo(prevX + b.w * 0.5, prevY); ctx.lineTo(nx + b.w * 0.5, ny);
        ctx.stroke();

        // Floor slab
        ctx.fillStyle = b.col + "28";
        ctx.beginPath();
        ctx.moveTo(prevX - b.w * 0.5, prevY); ctx.lineTo(prevX + b.w * 0.5, prevY);
        ctx.lineTo(nx + b.w * 0.5, ny);       ctx.lineTo(nx - b.w * 0.5, ny);
        ctx.closePath(); ctx.fill();

        ctx.strokeStyle = dark ? "#cbd5e1" : "#334155";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(nx - b.w * 0.5, ny); ctx.lineTo(nx + b.w * 0.5, ny); ctx.stroke();

        prevX = nx; prevY = ny;
      }

      // Draw Tuned Mass Damper (golden sphere swinging out-of-phase near top!)
      if(b.tmd){
        var hangY = startY - b.h + 8;
        var tmdAng = -roofSway * 0.028;
        var ballX = prevX + Math.sin(tmdAng) * 32;
        var ballY = hangY + Math.cos(tmdAng) * 32;
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(prevX, hangY); ctx.lineTo(ballX, ballY); ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(ballX, ballY, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = 1.5; ctx.stroke();
      }

      // Labels
      ctx.textAlign = "center";
      ctx.fillStyle = dark ? "#f1f5f9" : "#0f172a";
      ctx.font = "700 11.5px 'IBM Plex Sans Thai', sans-serif";
      ctx.fillText(b.name, cx, 20);
      ctx.fillStyle = dark ? "#94a3b8" : "#64748b";
      ctx.font = "500 10px 'JetBrains Mono', monospace";
      ctx.fillText(b.sub, cx, 34);
    });

    var elStat = document.getElementById("engSeisStats");
    if(elStat) elStat.innerHTML = readouts.join("");
  }

  /* =========================================================================
     2. MECHANICAL LAB — 4-STROKE ENGINE + EV MOTOR + GEAR TRAIN
     ========================================================================= */
  var mechState = { rpm: 1400, slow: true, angle: 0, z1: 12, z2: 30, gearAng: 0, wired: false };

  function wireMechanical(){
    if(mechState.wired) return;
    var rRpm = document.getElementById("engRpm");
    var bSlow = document.getElementById("engSlowBtn");
    var rZ1 = document.getElementById("engZ1");
    var rZ2 = document.getElementById("engZ2");
    if(!rRpm) return;
    mechState.wired = true;
    rRpm.addEventListener("input", function(){ mechState.rpm = +rRpm.value; });
    if(bSlow){
      bSlow.addEventListener("click", function(){
        mechState.slow = !mechState.slow;
        bSlow.textContent = mechState.slow ? "โหมดสโลว์โมชัน: เปิด" : "โหมดความเร็วสูง";
      });
    }
    if(rZ1) rZ1.addEventListener("input", function(){ mechState.z1 = +rZ1.value; });
    if(rZ2) rZ2.addEventListener("input", function(){ mechState.z2 = +rZ2.value; });
  }

  function drawEngineAndEV(dt){
    var cv = document.getElementById("engEngineCanvas");
    if(!cv) return;
    var g = fitCanvas(cv, 340), ctx = g.ctx, W = g.W, H = g.H;
    var dark = isDark();

    var speedScale = mechState.slow ? 0.0018 : 0.0065;
    mechState.angle = (mechState.angle + dt * mechState.rpm * speedScale) % (Math.PI * 4); // 720 deg = 4 strokes

    var elR = document.getElementById("engRpmVal");
    if(elR) elR.textContent = mechState.rpm + " RPM";

    ctx.fillStyle = dark ? "#070d19" : "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    // Split canvas: Left = 4-Stroke ICE + P-V Diagram, Right = EV Permanent-Magnet Motor
    var splitX = W * 0.56;
    ctx.strokeStyle = dark ? "rgba(148,163,184,0.18)" : "rgba(15,23,42,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(splitX, 16); ctx.lineTo(splitX, H - 16); ctx.stroke();

    // --- LEFT: 4-STROKE ENGINE ---
    var deg = (mechState.angle * 180 / Math.PI) % 720;
    var strokeIdx = Math.floor(deg / 180); // 0:Intake, 1:Compression, 2:Power, 3:Exhaust
    var strokeNames = ["1. ดูดไอดี (Intake)", "2. อัดอากาศ (Compression)", "3. จุดระเบิด (Power)", "4. คายไอเสีย (Exhaust)"];
    var strokeCols  = ["#38bdf8", "#f59e0b", "#ef4444", "#94a3b8"];

    var cx = Math.min(132, splitX * 0.34);
    var crankY = 258, crankR = 36, rodL = 94;
    var theta = mechState.angle;
    var pinX = cx + Math.sin(theta) * crankR;
    var pinY = crankY - Math.cos(theta) * crankR;
    var pistonY = pinY - Math.sqrt(Math.max(1, rodL * rodL - Math.pow(pinX - cx, 2)));
    var cylTop = 76, cylW = 76;

    // Cylinder chamber fill color (depends on stroke)
    var gasCol = "rgba(56,189,248,0.22)";
    if(strokeIdx === 1) gasCol = "rgba(245,158,11," + (0.2 + ((deg - 180) / 180) * 0.45) + ")";
    else if(strokeIdx === 2) gasCol = "rgba(239,68,68," + (0.72 - ((deg - 360) / 180) * 0.45) + ")";
    else if(strokeIdx === 3) gasCol = "rgba(148,163,184,0.28)";

    ctx.fillStyle = gasCol;
    ctx.fillRect(cx - cylW * 0.5, cylTop, cylW, Math.max(8, pistonY - cylTop));

    // Cylinder walls
    ctx.strokeStyle = dark ? "#94a3b8" : "#334155";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - cylW * 0.5 - 3, cylTop); ctx.lineTo(cx + cylW * 0.5 + 3, cylTop);
    ctx.moveTo(cx - cylW * 0.5, cylTop);     ctx.lineTo(cx - cylW * 0.5, 224);
    ctx.moveTo(cx + cylW * 0.5, cylTop);     ctx.lineTo(cx + cylW * 0.5, 224);
    ctx.stroke();

    // Intake Valve (Left) & Exhaust Valve (Right)
    var inOpen = (strokeIdx === 0) ? Math.sin((deg / 180) * Math.PI) * 14 : 0;
    var exOpen = (strokeIdx === 3) ? Math.sin(((deg - 540) / 180) * Math.PI) * 14 : 0;
    function drawValve(vx, open, col){
      ctx.strokeStyle = col; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(vx, cylTop - 20 + open); ctx.lineTo(vx, cylTop + 4 + open); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(vx - 11, cylTop + 4 + open); ctx.lineTo(vx + 11, cylTop + 4 + open); ctx.stroke();
    }
    drawValve(cx - 21, inOpen, "#38bdf8");
    drawValve(cx + 21, exOpen, "#94a3b8");

    // Spark plug + ignition flash near 360 deg
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(cx - 4, cylTop - 22, 8, 22);
    if(deg > 352 && deg < 405){
      ctx.fillStyle = "#fef08a";
      ctx.beginPath(); ctx.arc(cx, cylTop + 8, 12, 0, Math.PI * 2); ctx.fill();
    }

    // Crankshaft disc & counterweight
    ctx.strokeStyle = dark ? "#475569" : "#94a3b8"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, crankY, crankR + 10, 0, Math.PI * 2); ctx.stroke();

    // Connecting rod
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, pistonY + 12); ctx.lineTo(pinX, pinY); ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath(); ctx.arc(pinX, pinY, 5.5, 0, Math.PI * 2); ctx.fill();

    // Piston crown
    ctx.fillStyle = dark ? "#94a3b8" : "#64748b";
    ctx.fillRect(cx - cylW * 0.5 + 3, pistonY, cylW - 6, 30);
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - cylW * 0.5 + 3, pistonY + 5, cylW - 6, 3);
    ctx.strokeRect(cx - cylW * 0.5 + 3, pistonY + 11, cylW - 6, 3);

    // Stroke Header
    ctx.textAlign = "left";
    ctx.fillStyle = dark ? "#f8fafc" : "#0f172a";
    ctx.font = "700 13px 'IBM Plex Sans Thai', sans-serif";
    ctx.fillText("เครื่องยนต์สันดาป 4 จังหวะ (ICE)", 16, 24);
    ctx.fillStyle = strokeCols[strokeIdx];
    ctx.font = "700 12px 'IBM Plex Sans Thai', sans-serif";
    ctx.fillText(strokeNames[strokeIdx], 16, 44);

    // Mini Otto P-V Diagram next to cylinder (if wide enough)
    if(splitX > 290){
      var px0 = cx + 68, py0 = 84, pw = Math.min(156, splitX - px0 - 20), ph = 152;
      ctx.strokeStyle = dark ? "rgba(148,163,184,0.35)" : "rgba(71,85,105,0.4)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px0, py0 + ph); ctx.lineTo(px0 + pw, py0 + ph); ctx.stroke();
      ctx.font = "600 9.5px 'JetBrains Mono', monospace";
      ctx.fillStyle = dark ? "#94a3b8" : "#475569";
      ctx.fillText("P (Pressure)", px0 + 4, py0 + 10);
      ctx.fillText("V (Volume)", px0 + pw - 58, py0 + ph - 5);

      // Draw Otto loop curve
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px0 + pw * 0.18, py0 + ph * 0.88);
      ctx.lineTo(px0 + pw * 0.88, py0 + ph * 0.88); // intake
      ctx.quadraticCurveTo(px0 + pw * 0.48, py0 + ph * 0.82, px0 + pw * 0.18, py0 + ph * 0.45); // compression
      ctx.lineTo(px0 + pw * 0.18, py0 + ph * 0.12); // combustion
      ctx.quadraticCurveTo(px0 + pw * 0.46, py0 + ph * 0.52, px0 + pw * 0.88, py0 + ph * 0.72); // expansion
      ctx.lineTo(px0 + pw * 0.88, py0 + ph * 0.88); // blowdown
      ctx.stroke();

      // Current P-V dot
      var frac = (deg % 180) / 180;
      var dotX = px0 + pw * 0.5, dotY = py0 + ph * 0.5;
      if(strokeIdx === 0){ dotX = px0 + pw * (0.18 + 0.70 * frac); dotY = py0 + ph * 0.88; }
      else if(strokeIdx === 1){ dotX = px0 + pw * (0.88 - 0.70 * frac); dotY = py0 + ph * (0.88 - 0.43 * Math.pow(frac, 1.8)); }
      else if(strokeIdx === 2){ dotX = px0 + pw * (0.18 + 0.70 * frac); dotY = py0 + ph * (0.12 + 0.60 * Math.pow(frac, 0.65)); }
      else { dotX = px0 + pw * (0.88 - 0.70 * frac); dotY = py0 + ph * 0.88; }
      ctx.fillStyle = strokeCols[strokeIdx];
      ctx.beginPath(); ctx.arc(dotX, dotY, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark ? "#cbd5e1" : "#334155";
      ctx.font = "500 10px 'IBM Plex Sans Thai', sans-serif";
      ctx.fillText("ชิ้นส่วนเคลื่อนไหว ~200+ ชิ้น", px0, py0 + ph + 20);
      ctx.fillText("ประสิทธิภาพความร้อน ~35–40%", px0, py0 + ph + 36);
    }

    // --- RIGHT: EV PERMANENT-MAGNET SYNCHRONOUS MOTOR ---
    var ex = splitX + (W - splitX) * 0.5;
    var ey = 178, rOuter = Math.min(84, (W - splitX) * 0.34), rInner = rOuter * 0.56;

    ctx.textAlign = "left";
    ctx.fillStyle = dark ? "#f8fafc" : "#0f172a";
    ctx.font = "700 13px 'IBM Plex Sans Thai', sans-serif";
    ctx.fillText("มอเตอร์ไฟฟ้า EV (PMSM)", splitX + 16, 24);
    ctx.fillStyle = "#10b981";
    ctx.font = "600 11.5px 'IBM Plex Sans Thai', sans-serif";
    ctx.fillText("สนามแม่เหล็ก 3 เฟสหมุน · แรงบิดมาทันทีที่ 0 RPM", splitX + 16, 44);

    // Stator Ring + 6 Coils (U, V, W)
    ctx.strokeStyle = dark ? "#334155" : "#94a3b8";
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(ex, ey, rOuter, 0, Math.PI * 2); ctx.stroke();

    var phaseCols = ["#ef4444", "#f59e0b", "#38bdf8"];
    for(var c = 0; c < 6; c++){
      var ca = (c * Math.PI) / 3;
      var phaseShift = (c % 3) * (2 * Math.PI / 3);
      var sign = (c >= 3) ? -1 : 1;
      var strength = Math.sin(mechState.angle - phaseShift) * sign;
      var qx = ex + Math.cos(ca) * (rOuter - 12);
      var qy = ey + Math.sin(ca) * (rOuter - 12);
      ctx.fillStyle = phaseCols[c % 3];
      ctx.globalAlpha = 0.25 + Math.abs(strength) * 0.75;
      ctx.beginPath(); ctx.arc(qx, qy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Rotating Magnetic Field Arrow
    var magA = mechState.angle - Math.PI * 0.5;
    ctx.strokeStyle = "rgba(56,189,248,0.55)"; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(ex - Math.cos(magA) * (rOuter - 18), ey - Math.sin(magA) * (rOuter - 18));
    ctx.lineTo(ex + Math.cos(magA) * (rOuter - 18), ey + Math.sin(magA) * (rOuter - 18));
    ctx.stroke(); ctx.setLineDash([]);

    // Rotating Rotor with N/S Magnets
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(magA);
    ctx.fillStyle = dark ? "#1e293b" : "#cbd5e1";
    ctx.beginPath(); ctx.arc(0, 0, rInner, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(rInner * 0.15, -rInner * 0.38, rInner * 0.65, rInner * 0.76);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(-rInner * 0.80, -rInner * 0.38, rInner * 0.65, rInner * 0.76);
    ctx.fillStyle = "#fff"; ctx.font = "700 11px 'JetBrains Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("N", rInner * 0.48, 0);
    ctx.fillText("S", -rInner * 0.48, 0);
    // Shaft
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = dark ? "#cbd5e1" : "#334155";
    ctx.font = "500 11px 'IBM Plex Sans Thai', sans-serif";
    ctx.fillText("ชิ้นส่วนเคลื่อนไหวหลัก 1 ชิ้น (โรเตอร์) · ประสิทธิภาพ ~90–95%", ex, H - 22);
  }

  function drawGearTrain(dt){
    var cv = document.getElementById("engGearCanvas");
    if(!cv) return;
    var g = fitCanvas(cv, 240), ctx = g.ctx, W = g.W, H = g.H;
    var dark = isDark();

    var z1 = mechState.z1, z2 = mechState.z2;
    var ratio = z2 / z1;
    var inRpm = 120, outRpm = inRpm / ratio;
    var inTorque = 50, outTorque = inTorque * ratio;

    mechState.gearAng += dt * 1.4;

    var elZ1 = document.getElementById("engZ1Val"); if(elZ1) elZ1.textContent = z1 + " ฟัน";
    var elZ2 = document.getElementById("engZ2Val"); if(elZ2) elZ2.textContent = z2 + " ฟัน";
    var elGS = document.getElementById("engGearStats");
    if(elGS){
      elGS.innerHTML =
        '<span>อัตราทดเกียร์ <b>' + ratio.toFixed(2) + ' : 1</b></span>' +
        '<span>ความเร็วขาออก <b>' + outRpm.toFixed(0) + ' RPM</b> (เข้า 120)</span>' +
        '<span>แรงบิดขาออก <b>' + outTorque.toFixed(0) + ' N·m</b> (เข้า 50)</span>';
    }

    ctx.fillStyle = dark ? "#070d19" : "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    var mod = Math.min(4.2, (W * 0.62) / (z1 + z2 + 4));
    var r1 = z1 * mod * 0.5;
    var r2 = z2 * mod * 0.5;
    var cy = H * 0.52;
    var cx1 = W * 0.5 - (r1 + r2) * 0.5 + r1 * 0.15;
    var cx2 = cx1 + r1 + r2 + 2;

    function drawGear(cx, cy, r, teeth, ang, col, lbl){
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = col + "33";
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      var step = (Math.PI * 2) / teeth;
      for(var i = 0; i < teeth; i++){
        var a0 = i * step;
        var rIn = r - mod * 0.55, rOut = r + mod * 0.55;
        ctx.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
        ctx.lineTo(Math.cos(a0 + step * 0.18) * rOut, Math.sin(a0 + step * 0.18) * rOut);
        ctx.lineTo(Math.cos(a0 + step * 0.52) * rOut, Math.sin(a0 + step * 0.52) * rOut);
        ctx.lineTo(Math.cos(a0 + step * 0.70) * rIn, Math.sin(a0 + step * 0.70) * rIn);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Hub & spoke indicator
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.72, 0); ctx.stroke();
      ctx.fillStyle = dark ? "#0b1220" : "#ffffff";
      ctx.beginPath(); ctx.arc(0, 0, Math.max(8, r * 0.24), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.textAlign = "center";
      ctx.fillStyle = dark ? "#e2e8f0" : "#0f172a";
      ctx.font = "700 11px 'JetBrains Mono', monospace";
      ctx.fillText(lbl, cx, cy + r + 24);
    }

    drawGear(cx1, cy, r1, z1, mechState.gearAng, "#38bdf8", "เฟืองขับ Z1=" + z1);
    drawGear(cx2, cy, r2, z2, -mechState.gearAng * (z1 / z2) + Math.PI / z2, "#f59e0b", "เฟืองตาม Z2=" + z2);
  }

  /* =========================================================================
     3. ELECTRICAL LAB — HIGH-VOLTAGE POWER GRID (I²R) + 3-PHASE PHASOR
     ========================================================================= */
  var elecState = { kv: 500, loadMw: 100, unbal: 0, t: 0, wired: false };

  function wireElectrical(){
    if(elecState.wired) return;
    var rKv = document.getElementById("engGridKv");
    var rUn = document.getElementById("engPhaseUnbal");
    if(!rKv) return;
    elecState.wired = true;
    rKv.addEventListener("input", function(){
      var steps = [22, 69, 115, 230, 500];
      elecState.kv = steps[+rKv.value] || 500;
    });
    if(rUn) rUn.addEventListener("input", function(){ elecState.unbal = (+rUn.value) / 100; });
  }

  function drawPowerGrid(dt){
    var cv = document.getElementById("engGridCanvas");
    if(!cv) return;
    var g = fitCanvas(cv, 250), ctx = g.ctx, W = g.W, H = g.H;
    var dark = isDark();

    elecState.t += dt;
    var kv = elecState.kv;
    var P = elecState.loadMw * 1e6; // 100 MW
    var V = kv * 1000;
    var Rline = 12; // 12 ohm over ~100 km line
    var I = P / (Math.sqrt(3) * V); // 3-phase line current (A)
    var PlossW = 3 * I * I * Rline;
    var PlossMW = Math.min(elecState.loadMw, PlossW / 1e6);
    var lossPct = Math.min(100, (PlossMW / elecState.loadMw) * 100);
    var eff = Math.max(0, 100 - lossPct);

    var elKv = document.getElementById("engGridKvVal"); if(elKv) elKv.textContent = kv + " kV";
    var elSt = document.getElementById("engGridStats");
    if(elSt){
      var col = lossPct > 20 ? "#ef4444" : (lossPct > 5 ? "#f59e0b" : "#10b981");
      elSt.innerHTML =
        '<span>กำลังส่ง <b>100 MW</b> (100 กม.)</span>' +
        '<span>กระแสในสาย <b>I = ' + I.toFixed(0) + ' A</b></span>' +
        '<span>ความร้อนสูญเสีย I²R <b style="color:' + col + '">' + PlossMW.toFixed(2) + ' MW (' + lossPct.toFixed(1) + '%)</b></span>' +
        '<span>ประสิทธิภาพสายส่ง <b style="color:' + col + '">' + eff.toFixed(1) + '%</b></span>';
    }

    ctx.fillStyle = dark ? "#070d19" : "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    var nodes = [
      { x: W * 0.10, lbl: "โรงไฟฟ้า",     sub: "13.8 kV", col: "#38bdf8" },
      { x: W * 0.27, lbl: "หม้อแปลงขึ้น",  sub: "Step-Up", col: "#a855f7" },
      { x: W * 0.50, lbl: "สายส่งแรงสูง",  sub: kv + " kV", col: lossPct > 20 ? "#ef4444" : "#f59e0b" },
      { x: W * 0.73, lbl: "สถานีย่อย",    sub: "22 kV",   col: "#a855f7" },
      { x: W * 0.90, lbl: "บ้าน / อาคาร", sub: "220/380V", col: "#10b981" }
    ];
    var cy = H * 0.50;

    // Transmission wire with heat glow proportional to I²R loss!
    if(lossPct > 4){
      ctx.strokeStyle = "rgba(239,68,68," + Math.min(0.65, lossPct / 45) + ")";
      ctx.lineWidth = 14 + Math.min(14, lossPct * 0.25);
      ctx.beginPath(); ctx.moveTo(nodes[1].x, cy); ctx.lineTo(nodes[3].x, cy); ctx.stroke();
    }

    ctx.strokeStyle = dark ? "#475569" : "#94a3b8";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, cy); ctx.lineTo(nodes[4].x, cy);
    ctx.stroke();

    // Animated power pulses
    var pulseCount = 10;
    for(var p = 0; p < pulseCount; p++){
      var u = ((elecState.t * 0.28 + p / pulseCount) % 1);
      var px = nodes[0].x + u * (nodes[4].x - nodes[0].x);
      var isHV = (px > nodes[1].x && px < nodes[3].x);
      ctx.fillStyle = isHV ? (lossPct > 20 ? "#ef4444" : "#fbbf24") : "#38bdf8";
      ctx.beginPath(); ctx.arc(px, cy, isHV ? 5.2 : 4, 0, Math.PI * 2); ctx.fill();
    }

    // Draw nodes
    nodes.forEach(function(n){
      ctx.fillStyle = dark ? "#0f172a" : "#ffffff";
      ctx.strokeStyle = n.col; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(n.x - 42, cy - 30, 84, 60, 10) : ctx.rect(n.x - 42, cy - 30, 84, 60);
      ctx.fill(); ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = dark ? "#f8fafc" : "#0f172a";
      ctx.font = "700 11.5px 'IBM Plex Sans Thai', sans-serif";
      ctx.fillText(n.lbl, n.x, cy - 4);
      ctx.fillStyle = n.col;
      ctx.font = "700 11px 'JetBrains Mono', monospace";
      ctx.fillText(n.sub, n.x, cy + 15);
    });

    // Bottom takeaway hint
    ctx.textAlign = "center";
    ctx.fillStyle = dark ? "#94a3b8" : "#475569";
    ctx.font = "500 11.5px 'IBM Plex Sans Thai', sans-serif";
    ctx.fillText("ยิ่งเพิ่มแรงดัน (V) กระแส (I) ยิ่งลดลง → ความร้อนสูญเสีย P = I²R ลดฮวบแบบกำลังสอง!", W * 0.5, H - 18);
  }

  function drawThreePhase(dt){
    var cv = document.getElementById("engPhaseCanvas");
    if(!cv) return;
    var g = fitCanvas(cv, 250), ctx = g.ctx, W = g.W, H = g.H;
    var dark = isDark();

    var elU = document.getElementById("engPhaseUnbalVal");
    if(elU) elU.textContent = Math.round(elecState.unbal * 100) + "%";

    ctx.fillStyle = dark ? "#070d19" : "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    var w = elecState.t * 2.6;
    var amps = [1.0, 1.0 - elecState.unbal * 0.55, 1.0 - elecState.unbal * 0.25];
    var shifts = [0, -2 * Math.PI / 3, -4 * Math.PI / 3];
    var cols = ["#ef4444", "#f59e0b", "#38bdf8"];

    // Left: Rotating Phasor Circle
    var pcx = Math.min(110, W * 0.22), pcy = H * 0.52, pr = Math.min(68, H * 0.30);
    ctx.strokeStyle = dark ? "rgba(148,163,184,0.28)" : "rgba(71,85,105,0.28)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, Math.PI * 2); ctx.stroke();

    var sumX = 0, sumY = 0;
    for(var i = 0; i < 3; i++){
      var a = w + shifts[i];
      var vx = Math.cos(a) * pr * amps[i];
      var vy = -Math.sin(a) * pr * amps[i];
      sumX += vx; sumY += vy;
      ctx.strokeStyle = cols[i]; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(pcx, pcy); ctx.lineTo(pcx + vx, pcy + vy); ctx.stroke();
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.arc(pcx + vx, pcy + vy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // Neutral vector (sum of 3 phases)
    ctx.strokeStyle = "#10b981"; ctx.lineWidth = 2.4; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(pcx, pcy); ctx.lineTo(pcx + sumX, pcy + sumY); ctx.stroke();
    ctx.setLineDash([]);

    // Right: 3-Phase Sine Waves + Neutral Sum Wave
    var wx0 = pcx + pr + 32, ww = W - wx0 - 18;
    ctx.strokeStyle = dark ? "rgba(148,163,184,0.25)" : "rgba(71,85,105,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(wx0, pcy); ctx.lineTo(wx0 + ww, pcy); ctx.stroke();

    for(var i = 0; i < 3; i++){
      ctx.strokeStyle = cols[i]; ctx.lineWidth = 2.2;
      ctx.beginPath();
      for(var px = 0; px <= ww; px += 4){
        var ang = w - (px / ww) * Math.PI * 4 + shifts[i];
        var py = pcy - Math.sin(ang) * pr * amps[i];
        if(px === 0) ctx.moveTo(wx0 + px, py); else ctx.lineTo(wx0 + px, py);
      }
      ctx.stroke();
    }
    // Neutral Sum Wave (Green)
    ctx.strokeStyle = "#10b981"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for(var px = 0; px <= ww; px += 4){
      var s = 0;
      for(var i = 0; i < 3; i++) s += Math.sin(w - (px / ww) * Math.PI * 4 + shifts[i]) * amps[i];
      var py = pcy - s * pr;
      if(px === 0) ctx.moveTo(wx0 + px, py); else ctx.lineTo(wx0 + px, py);
    }
    ctx.stroke();

    // Legend
    ctx.textAlign = "left"; ctx.font = "700 10.5px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#ef4444"; ctx.fillText("L1 (0°)", wx0, 22);
    ctx.fillStyle = "#f59e0b"; ctx.fillText("L2 (-120°)", wx0 + 62, 22);
    ctx.fillStyle = "#38bdf8"; ctx.fillText("L3 (-240°)", wx0 + 144, 22);
    ctx.fillStyle = "#10b981"; ctx.fillText("Neutral = L1+L2+L3 (" + (elecState.unbal === 0 ? "สมดุล = 0!" : "ไม่สมดุล!") + ")", wx0 + 230, 22);
  }

  /* =========================================================================
     4. DISCIPLINES & 6-AGENT AI COORDINATION CONVERGENCE CHART
     ========================================================================= */
  var discWired = false;
  function wireDisciplines(){
    if(discWired) return;
    var host = document.getElementById("engAgentRounds");
    if(!host) return;
    discWired = true;
    var rounds = [
      { r:"รอบที่ 0 (ร่างแบบแยกสาย)",  clashes:371, pct:100, col:"#ef4444", note:"6 สาขาออกแบบอิสระ → ท่อลมชนคาน สปริงเกลอร์ชนรางไฟ 371 จุด" },
      { r:"รอบที่ 1 (จัดโซนระดับฝ้า)", clashes:148, pct:40,  col:"#f59e0b", note:"กำหนดระดับ Elevation Zoning ใหม่ (ลดจุดชนลง 60% ใน 45 นาที)" },
      { r:"รอบที่ 2 (เจาะ Sleeve & เบี่ยงท่อ)", clashes:39, pct:11, col:"#38bdf8", note:"AI-STR ตรวจกำลังคาน + AI-PLB ปรับสโลปน้ำทิ้งรอบช่องชาร์ปต์" },
      { r:"รอบที่ 3 (ตรวจละเอียด NFPA/วสท.)", clashes:0, pct:0, col:"#10b981", note:"0 OPEN ISSUES · เคลียร์ครบทั้ง 8 ชั้น พร้อมส่งให้วิศวกร กว. ตรวจสอบและเซ็นรับรอง" }
    ];
    host.innerHTML = rounds.map(function(d){
      return '<div style="margin-bottom:10px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">' +
          '<b>' + d.r + '</b>' +
          '<b style="font-family:var(--mono,monospace);color:' + d.col + '">' + d.clashes + ' จุดชน</b>' +
        '</div>' +
        '<div style="height:10px;border-radius:6px;background:rgba(148,163,184,0.16);overflow:hidden;">' +
          '<div style="height:100%;width:' + Math.max(d.clashes === 0 ? 100 : d.pct, 4) + '%;background:' + d.col + ';opacity:' + (d.clashes === 0 ? 0.35 : 0.9) + ';border-radius:6px;"></div>' +
        '</div>' +
        '<div style="font-size:11.5px;color:var(--ink-2,#94a3b8);margin-top:3px;">' + d.note + '</div>' +
      '</div>';
    }).join("");
  }

  /* =========================================================================
     MASTER ANIMATION LOOP (Only renders active engineering panes -> 0% idle CPU)
     ========================================================================= */
  var rafId = 0, lastTs = 0;
  function tick(ts){
    rafId = requestAnimationFrame(tick);
    if(!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    var onStr = paneActive("eng-structural");
    var onMec = paneActive("eng-mechanical");
    var onElc = paneActive("eng-electrical");

    if(onStr){ wireStructural(); drawTruss(dt); drawSeismic(dt); }
    if(onMec){ wireMechanical(); drawEngineAndEV(dt); drawGearTrain(dt); }
    if(onElc){ wireElectrical(); drawPowerGrid(dt); drawThreePhase(dt); }
    if(paneActive("eng-disciplines")){ wireDisciplines(); }

    if(!onStr && !onMec && !onElc){
      cancelAnimationFrame(rafId);
      rafId = 0;
      lastTs = 0;
    }
  }

  function renderAll(){
    wireStructural();
    wireMechanical();
    wireElectrical();
    wireDisciplines();
    if(paneActive("eng-structural") || paneActive("eng-mechanical") || paneActive("eng-electrical")){
      if(!rafId) rafId = requestAnimationFrame(tick);
    }
  }

  window.EngLabs = { ready: true, renderAll: renderAll };
})();
