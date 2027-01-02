/* ──────────────────────────────────────────────────────────────
   Hero Interactive 3D Telemetry Globe (vanilla JS + D3)
   Upgraded for รัฐไทยก้าวหน้า:
   - Starts centered on Thailand / Southeast Asia (13.75°N, 100.50°E)
   - Live Bangkok radar ping + coordinate HUD tag
   - Animated great-circle open-data arcs with traveling light packets
   - Interactive holographic cursor scanner reticle (Axion-inspired)
   - Outer rotating orbital HUD ring + ambient particles
   - Drag-to-rotate + smooth "โฟกัสไทย" recenter button
   - IntersectionObserver auto-pause when scrolled offscreen
   ────────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  const canvas = document.getElementById("hero-globe");
  if (!canvas || typeof d3 === "undefined") return;
  const context = canvas.getContext("2d");
  if (!context) return;

  const CYAN = "0,229,255";
  const ICE  = "180,250,255";
  const GOLD = "255,196,92";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const BANGKOK = [100.5018, 13.7563];
  const TH_ROTATION = [-100.5, -14.5];       // exact focus on Thailand
  const rotation = [-96.5, -14.5];           // slight aesthetic offset at load
  const rotationSpeed = reduceMotion ? 0.035 : 0.11;

  // Regional Thai & Global Open-Data Hub nodes connected to Bangkok
  const DATA_NODES = [
    { name: "CNX", coords: [98.9853, 18.7883],  local: true  }, // Chiang Mai
    { name: "KKC", coords: [102.8236, 16.4419], local: true  }, // Khon Kaen
    { name: "HKT", coords: [98.3923, 7.8804],   local: true  }, // Phuket
    { name: "SGP", coords: [103.8198, 1.3521],  local: false }, // Singapore
    { name: "TYO", coords: [139.6917, 35.6895], local: false }, // Tokyo
    { name: "SYD", coords: [151.2093, -33.8688],local: false }, // Sydney
    { name: "GVA", coords: [6.1432, 46.2044],   local: false }, // Geneva / UN Data
    { name: "WDC", coords: [-77.0369, 38.9072], local: false }  // World Bank / NASA / PDB
  ];

  // Precompute great-circle sample points once (zero allocation during render)
  const ARC_SAMPLES = 28;
  const ARCS = DATA_NODES.map(function (node, idx) {
    const interp = d3.geoInterpolate(BANGKOK, node.coords);
    const pts = [];
    for (let s = 0; s <= ARC_SAMPLES; s++) pts.push(interp(s / ARC_SAMPLES));
    return {
      node: node,
      pts: pts,
      lift: node.local ? 0.045 : 0.14,
      speed: node.local ? 0.00055 : 0.00034,
      phase: (idx * 0.17) % 1
    };
  });

  // Ambient floating dust particles around the globe (normalized polar coordinates)
  const PARTICLES = Array.from({ length: 24 }, function (_, i) {
    const angle = (i / 24) * Math.PI * 2 + (i % 3) * 0.27;
    return {
      angle: angle,
      dist: 1.09 + ((i * 37) % 19) * 0.011,
      size: 0.75 + (i % 3) * 0.45,
      speed: (i % 2 === 0 ? 1 : -1) * (0.000055 + (i % 5) * 0.000018),
      alpha: 0.18 + (i % 4) * 0.11,
      phase: i * 0.9
    };
  });

  let width = 0, height = 0, radius = 0, dpr = 1;
  let projection, path;
  const allDots = [];
  let landFeatures = null;
  let autoRotate = true;
  let dragging = false;
  let inView = true;
  let startTime = performance.now();
  let lastNow = startTime;
  let resumeTimer = null;
  let focusAnim = null;      // { from: [l,p], to: [l,p], start, dur }
  let burstTime = -9999;     // radar burst timestamp when recentering

  // Hover scanner pointer coordinates (in canvas CSS px)
  const pointer = { active: false, x: 0, y: 0 };

  const hudWrap  = document.getElementById("hero-globe-hud");
  const hudHint  = document.getElementById("globe-hud-hint");
  const focusBtn = document.getElementById("globe-focus-th");
  const heroEl   = document.getElementById("hero");

  /* ── geometry helpers (point-in-polygon land sampling) ── */
  function crossings(ring, y) {
    const xs = [];
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > y) !== (yj > y)) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
    }
    return xs;
  }

  function inRing(x, xs) {
    let inside = false;
    for (let i = 0; i < xs.length; i++) if (x < xs[i]) inside = !inside;
    return inside;
  }

  function buildDots(feature, spacing) {
    const [[minLng, minLat], [maxLng, maxLat]] = d3.geoBounds(feature);
    const step = spacing * 0.08;
    const g = feature.geometry;
    const polys = g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : [];
    const rows = [];
    for (let lat = minLat; lat <= maxLat; lat += step) {
      rows.push({ lat, polys: polys.map((rings) => rings.map((ring) => crossings(ring, lat))) });
    }
    const onLand = (x, rings) => inRing(x, rings[0]) && !rings.some((xs, k) => k > 0 && inRing(x, xs));
    for (let lng = minLng; lng <= maxLng; lng += step) {
      for (const row of rows) {
        if (row.polys.some((rings) => onLand(lng, rings))) {
          // Flag Thailand neighborhood dots for subtle brightness boost
          const nearTH = lng >= 97 && lng <= 106 && row.lat >= 5.5 && row.lat <= 20.6;
          allDots.push({ lng, lat: row.lat, nearTH });
        }
      }
    }
  }

  /* ── sizing (leave room around sphere for orbital HUD ring & glow) ── */
  function setSize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let base;
    if (vw <= 768) {
      base = Math.min(vw * 0.92, 430);
    } else if (vw <= 1023) {
      base = Math.min(vw * 0.48, vh * 0.66, 520);
    } else if (vw <= 1439) {
      base = Math.min(vw * 0.39, vh * 0.64, 540);
    } else {
      base = Math.min(vw * 0.41, vh * 0.68, 590);
    }
    width = Math.round(base);
    height = Math.round(base);
    radius = base / 2.42; // extra margin so outer orbital ring & halo never clip
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    projection = d3.geoOrthographic()
      .scale(radius)
      .translate([width / 2, height / 2])
      .clipAngle(90)
      .rotate(rotation);
    path = d3.geoPath().projection(projection).context(context);
    positionHud();
  }

  function positionHud() {
    if (!hudWrap || !heroEl) return;
    if (window.innerWidth <= 768) return;
    requestAnimationFrame(function () {
      const hr = heroEl.getBoundingClientRect();
      const cr = canvas.getBoundingClientRect();
      if (!cr.width) return;
      const cx = (cr.left - hr.left) + cr.width / 2;
      const cy = (cr.top - hr.top) + cr.height / 2;
      const visualR = (cr.height / 2) * (radius / (height / 2));
      const dockEl = heroEl.querySelector(".hero-dock");
      const maxTop = dockEl ? (dockEl.getBoundingClientRect().top - hr.top - 40) : (hr.height - 130);
      const targetTop = Math.min(cy + visualR * 1.15, maxTop);
      hudWrap.style.left = Math.round(cx) + "px";
      hudWrap.style.top = Math.round(targetTop) + "px";
      hudWrap.style.right = "auto";
      hudWrap.style.bottom = "auto";
      hudWrap.style.width = "auto";
    });
  }

  /* ── helpers for lifted arc points ── */
  function projectLifted(coords, liftRatio, cx, cy) {
    const p = projection(coords);
    if (!p) return null;
    if (!liftRatio) return p;
    return [
      cx + (p[0] - cx) * (1 + liftRatio),
      cy + (p[1] - cy) * (1 + liftRatio)
    ];
  }

  /* ── draw frame ── */
  function render(now) {
    const t = (now || performance.now()) - startTime;
    context.clearRect(0, 0, width, height);
    const cx = width / 2, cy = height / 2, r = projection.scale();
    const center = [-rotation[0], -rotation[1]];

    // 1. Subtle outer atmospheric halo
    const halo = context.createRadialGradient(cx, cy, r * 0.88, cx, cy, r * 1.19);
    halo.addColorStop(0, "rgba(" + CYAN + ",0.16)");
    halo.addColorStop(0.45, "rgba(26,107,255,0.06)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = halo;
    context.beginPath();
    context.arc(cx, cy, r * 1.19, 0, Math.PI * 2);
    context.fill();

    // 2. Ambient floating dust particles around the globe
    for (let i = 0; i < PARTICLES.length; i++) {
      const pt = PARTICLES[i];
      const ang = pt.angle + (reduceMotion ? 0 : t * pt.speed);
      const px = cx + Math.cos(ang) * r * pt.dist;
      const py = cy + Math.sin(ang) * r * pt.dist;
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.0018 + pt.phase);
      context.fillStyle = "rgba(" + ICE + "," + (pt.alpha * pulse).toFixed(3) + ")";
      context.beginPath();
      context.arc(px, py, pt.size, 0, Math.PI * 2);
      context.fill();
    }

    // 3. Outer tactical dashed orbital ring + slow degree ticks
    const orbitR = r * 1.075;
    const orbitRot = reduceMotion ? 0 : t * 0.000045;
    context.save();
    context.translate(cx, cy);
    context.rotate(orbitRot);
    context.beginPath();
    context.setLineDash([3, 7]);
    context.arc(0, 0, orbitR, 0, Math.PI * 2);
    context.strokeStyle = "rgba(" + CYAN + ",0.18)";
    context.lineWidth = 0.85;
    context.stroke();
    context.setLineDash([]);

    // Degree ticks around orbital track
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const major = deg % 90 === 0;
      const inner = orbitR + (major ? -3 : 0);
      const outer = orbitR + (major ? 7 : 3.5);
      context.beginPath();
      context.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      context.lineTo(Math.cos(rad) * outer, Math.sin(rad) * outer);
      context.strokeStyle = major ? "rgba(" + CYAN + ",0.46)" : "rgba(" + CYAN + ",0.16)";
      context.lineWidth = major ? 1.2 : 0.7;
      context.stroke();
    }
    context.restore();

    // 4. Glassy ocean sphere + glowing cyan rim
    const ocean = context.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.08, cx, cy, r);
    ocean.addColorStop(0, "rgba(10,34,50,0.62)");
    ocean.addColorStop(0.7, "rgba(4,16,26,0.44)");
    ocean.addColorStop(1, "rgba(2,8,14,0.34)");
    context.beginPath();
    context.arc(cx, cy, r, 0, Math.PI * 2);
    context.fillStyle = ocean;
    context.fill();

    context.save();
    context.shadowColor = "rgba(" + CYAN + ",0.6)";
    context.shadowBlur = 24;
    context.strokeStyle = "rgba(" + CYAN + ",0.55)";
    context.lineWidth = 1.45;
    context.stroke();
    context.restore();

    if (!landFeatures) return;

    // 5. Graticule
    context.beginPath();
    path(d3.geoGraticule()());
    context.strokeStyle = "rgba(" + CYAN + ",0.12)";
    context.lineWidth = 0.55;
    context.stroke();

    // 6. Land outlines
    context.beginPath();
    landFeatures.features.forEach((f) => path(f));
    context.strokeStyle = "rgba(" + CYAN + ",0.36)";
    context.lineWidth = 0.85;
    context.stroke();

    // 7. Halftone land dots (with interactive hover scanner highlight + Thailand accent)
    const scanOn = pointer.active && Math.hypot(pointer.x - cx, pointer.y - cy) <= r;
    const scanR = 52;
    const scanR2 = scanR * scanR;

    const normalDots = [];
    const litDots = [];
    const thDots = [];

    for (let i = 0; i < allDots.length; i++) {
      const d = allDots[i];
      if (d3.geoDistance([d.lng, d.lat], center) > Math.PI / 2) continue;
      const p = projection([d.lng, d.lat]);
      if (!p) continue;
      if (scanOn) {
        const dx = p[0] - pointer.x, dy = p[1] - pointer.y;
        if (dx * dx + dy * dy <= scanR2) {
          litDots.push(p);
          continue;
        }
      }
      if (d.nearTH) thDots.push(p);
      else normalDots.push(p);
    }

    // Batch draw normal dots
    context.fillStyle = "rgba(125,233,255,0.44)";
    context.beginPath();
    for (let i = 0; i < normalDots.length; i++) {
      const p = normalDots[i];
      context.moveTo(p[0] + 1.0, p[1]);
      context.arc(p[0], p[1], 1.0, 0, Math.PI * 2);
    }
    context.fill();

    // Batch draw Thailand-region dots brighter
    if (thDots.length) {
      context.fillStyle = "rgba(0,229,255,0.9)";
      context.beginPath();
      for (let i = 0; i < thDots.length; i++) {
        const p = thDots[i];
        context.moveTo(p[0] + 1.3, p[1]);
        context.arc(p[0], p[1], 1.3, 0, Math.PI * 2);
      }
      context.fill();
    }

    // Batch draw cursor-scanner illuminated dots
    if (litDots.length) {
      context.fillStyle = "rgba(205,252,255,0.95)";
      context.beginPath();
      for (let i = 0; i < litDots.length; i++) {
        const p = litDots[i];
        context.moveTo(p[0] + 1.55, p[1]);
        context.arc(p[0], p[1], 1.55, 0, Math.PI * 2);
      }
      context.fill();
    }

    // 8. Great-circle data arcs & traveling photon packets from Bangkok
    for (let a = 0; a < ARCS.length; a++) {
      const arc = ARCS[a];
      const pts = arc.pts;
      let started = false;
      context.beginPath();
      for (let s = 0; s < pts.length; s++) {
        const coord = pts[s];
        const dist = d3.geoDistance(coord, center);
        if (dist > Math.PI / 2 - 0.04) {
          started = false;
          continue;
        }
        const u = s / ARC_SAMPLES;
        const lift = Math.sin(u * Math.PI) * arc.lift;
        const p = projectLifted(coord, lift, cx, cy);
        if (!p) { started = false; continue; }
        if (!started) { context.moveTo(p[0], p[1]); started = true; }
        else context.lineTo(p[0], p[1]);
      }
      context.strokeStyle = arc.node.local ? "rgba(" + CYAN + ",0.42)" : "rgba(" + CYAN + ",0.22)";
      context.lineWidth = arc.node.local ? 1.05 : 0.8;
      context.stroke();

      // Destination node dot if visible
      if (d3.geoDistance(arc.node.coords, center) < Math.PI / 2 - 0.05) {
        const np = projection(arc.node.coords);
        if (np) {
          context.fillStyle = arc.node.local ? "rgba(" + ICE + ",0.9)" : "rgba(" + CYAN + ",0.65)";
          context.beginPath();
          context.arc(np[0], np[1], arc.node.local ? 2.0 : 1.8, 0, Math.PI * 2);
          context.fill();
        }
      }

      // Traveling photon packet along the arc
      if (!reduceMotion) {
        const prog = (t * arc.speed + arc.phase) % 1;
        const idx = Math.min(ARC_SAMPLES, Math.floor(prog * ARC_SAMPLES));
        const coord = pts[idx];
        if (d3.geoDistance(coord, center) < Math.PI / 2 - 0.05) {
          const lift = Math.sin(prog * Math.PI) * arc.lift;
          const pp = projectLifted(coord, lift, cx, cy);
          if (pp) {
            context.save();
            context.shadowColor = "rgba(" + CYAN + ",0.95)";
            context.shadowBlur = 8;
            context.fillStyle = "#E8FDFF";
            context.beginPath();
            context.arc(pp[0], pp[1], 1.9, 0, Math.PI * 2);
            context.fill();
            context.restore();
          }
        }
      }
    }

    // 9. Bangkok Live Radar Ping + Coordinate HUD tag
    const bkkDist = d3.geoDistance(BANGKOK, center);
    if (focusBtn) {
      focusBtn.classList.toggle("is-away", bkkDist > 0.52);
    }

    if (bkkDist < Math.PI / 2 - 0.03) {
      const bp = projection(BANGKOK);
      if (bp) {
        const edgeFade = Math.max(0, Math.min(1, (Math.PI / 2 - bkkDist) * 2.4));

        // 2 staggered expanding radar rings
        const ringCount = reduceMotion ? 1 : 2;
        for (let k = 0; k < ringCount; k++) {
          const phase = reduceMotion ? 0.35 : ((t * 0.00052 + k * 0.5) % 1);
          const rr = 4 + phase * 22;
          const alpha = (1 - phase) * 0.72 * edgeFade;
          context.beginPath();
          context.arc(bp[0], bp[1], rr, 0, Math.PI * 2);
          context.strokeStyle = "rgba(" + CYAN + "," + alpha.toFixed(3) + ")";
          context.lineWidth = 1.25;
          context.stroke();
        }

        // Extra gold/cyan burst ring right after user clicks "โฟกัสไทย"
        const sinceBurst = t - burstTime;
        if (sinceBurst >= 0 && sinceBurst < 900) {
          const bp2 = sinceBurst / 900;
          context.beginPath();
          context.arc(bp[0], bp[1], 6 + bp2 * 38, 0, Math.PI * 2);
          context.strokeStyle = "rgba(" + GOLD + "," + ((1 - bp2) * 0.85).toFixed(3) + ")";
          context.lineWidth = 1.6;
          context.stroke();
        }

        // Glowing core beacon
        context.save();
        context.shadowColor = "rgba(" + CYAN + ",0.95)";
        context.shadowBlur = 14;
        context.fillStyle = "rgba(" + CYAN + "," + edgeFade.toFixed(3) + ")";
        context.beginPath();
        context.arc(bp[0], bp[1], 3.8, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "rgba(255,255,255," + edgeFade.toFixed(3) + ")";
        context.beginPath();
        context.arc(bp[0], bp[1], 1.7, 0, Math.PI * 2);
        context.fill();
        context.restore();

        // Compact coordinate HUD callout when Bangkok is clearly visible near front
        if (bkkDist < 1.15 && width >= 360) {
          const tagAlpha = Math.min(1, (1.15 - bkkDist) * 2.2) * 0.92;
          const dirX = bp[0] > cx + r * 0.25 ? -1 : 1;
          const lx1 = bp[0] + dirX * 10;
          const ly1 = bp[1] - 10;
          const lx2 = lx1 + dirX * 18;
          const ly2 = ly1;

          context.save();
          context.strokeStyle = "rgba(" + CYAN + "," + (tagAlpha * 0.7).toFixed(3) + ")";
          context.lineWidth = 0.9;
          context.beginPath();
          context.moveTo(bp[0] + dirX * 5, bp[1] - 5);
          context.lineTo(lx1, ly1);
          context.lineTo(lx2, ly2);
          context.stroke();

          context.font = '500 10px "IBM Plex Mono", monospace';
          context.textBaseline = "middle";
          context.textAlign = dirX > 0 ? "left" : "right";
          const label = "TH · 13.75°N 100.50°E";
          const tx = lx2 + dirX * 6;
          const tw = context.measureText(label).width;
          const bx = dirX > 0 ? tx - 5 : tx - tw - 5;

          context.fillStyle = "rgba(2, 10, 18, " + (tagAlpha * 0.78).toFixed(3) + ")";
          context.fillRect(bx, ly2 - 9, tw + 10, 18);
          context.strokeStyle = "rgba(" + CYAN + "," + (tagAlpha * 0.35).toFixed(3) + ")";
          context.strokeRect(bx, ly2 - 9, tw + 10, 18);
          context.fillStyle = "rgba(" + ICE + "," + tagAlpha.toFixed(3) + ")";
          context.fillText(label, tx, ly2 + 0.5);
          context.restore();
        }
      }
    }

    // 10. Holographic hover scanner reticle (Axion-inspired)
    if (scanOn && !dragging) {
      context.save();
      context.translate(pointer.x, pointer.y);

      const bloom = context.createRadialGradient(0, 0, 2, 0, 0, scanR);
      bloom.addColorStop(0, "rgba(" + CYAN + ",0.12)");
      bloom.addColorStop(1, "rgba(" + CYAN + ",0)");
      context.fillStyle = bloom;
      context.beginPath();
      context.arc(0, 0, scanR, 0, Math.PI * 2);
      context.fill();

      context.rotate(reduceMotion ? 0 : -t * 0.0004);
      context.setLineDash([8, 6]);
      context.beginPath();
      context.arc(0, 0, scanR * 0.82, 0, Math.PI * 2);
      context.strokeStyle = "rgba(" + CYAN + ",0.5)";
      context.lineWidth = 1;
      context.stroke();
      context.setLineDash([]);

      // 4 micro crosshair ticks
      for (let q = 0; q < 4; q++) {
        const a = (q * Math.PI) / 2;
        context.beginPath();
        context.moveTo(Math.cos(a) * (scanR * 0.72), Math.sin(a) * (scanR * 0.72));
        context.lineTo(Math.cos(a) * (scanR * 0.94), Math.sin(a) * (scanR * 0.94));
        context.strokeStyle = "rgba(" + ICE + ",0.75)";
        context.lineWidth = 1.1;
        context.stroke();
      }
      context.restore();
    }
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  function shortestAngleDelta(from, to) {
    let d = ((to - from + 180) % 360 + 360) % 360 - 180;
    return d;
  }

  function focusThailand() {
    clearTimeout(resumeTimer);
    autoRotate = false;
    const now = performance.now();
    focusAnim = {
      from: [rotation[0], rotation[1]],
      delta: [shortestAngleDelta(rotation[0], TH_ROTATION[0]), TH_ROTATION[1] - rotation[1]],
      start: now,
      dur: reduceMotion ? 220 : 880
    };
    burstTime = (now - startTime) + (reduceMotion ? 160 : 620);
  }

  function tick() {
    if (!inView) return;
    const now = performance.now();
    const dt = Math.min(50, now - lastNow);
    lastNow = now;

    if (focusAnim) {
      const p = Math.min(1, (now - focusAnim.start) / focusAnim.dur);
      const e = easeOutCubic(p);
      rotation[0] = focusAnim.from[0] + focusAnim.delta[0] * e;
      rotation[1] = focusAnim.from[1] + focusAnim.delta[1] * e;
      projection.rotate(rotation);
      if (p >= 1) {
        focusAnim = null;
        resumeTimer = setTimeout(function () { autoRotate = true; }, 2200);
      }
    } else if (autoRotate && !dragging) {
      rotation[0] += rotationSpeed * (dt / 16.67);
      projection.rotate(rotation);
    }

    render(now);
  }

  /* ── drag to rotate + hover scanner ── */
  function setupInteractions() {
    let lastX = 0, lastY = 0;
    const SENS = 0.42;
    canvas.style.cursor = "grab";

    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      autoRotate = false;
      focusAnim = null;
      clearTimeout(resumeTimer);
      lastX = e.clientX; lastY = e.clientY;
      canvas.classList.add("dragging");
      if (hudHint) hudHint.classList.add("is-interacted");
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener("pointermove", function (e) {
      const rect = canvas.getBoundingClientRect();
      pointer.active = e.pointerType !== "touch";
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;

      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      rotation[0] += dx * SENS;
      rotation[1] = Math.max(-75, Math.min(75, rotation[1] - dy * SENS));
      projection.rotate(rotation);
      render(performance.now());
    });

    canvas.addEventListener("pointerleave", function () {
      pointer.active = false;
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      canvas.classList.remove("dragging");
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      resumeTimer = setTimeout(function () { autoRotate = true; }, 2000);
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    if (focusBtn) {
      focusBtn.addEventListener("click", focusThailand);
    }
  }

  /* ── auto-pause animation when #hero scrolls out of viewport ── */
  if (heroEl && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) lastNow = performance.now();
    }, { threshold: 0.02 });
    io.observe(heroEl);
  }

  /* ── data load: local first, remote fallback ── */
  function loadLand() {
    const REMOTE = "https://raw.githubusercontent.com/martynafford/natural-earth-geojson/refs/heads/master/110m/physical/ne_110m_land.json";
    return fetch("data/land-110m.json")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .catch(() => fetch(REMOTE).then((r) => (r.ok ? r.json() : Promise.reject())));
  }

  /* ── init ── */
  setSize();
  render(performance.now());
  setupInteractions();

  loadLand()
    .then((geo) => {
      landFeatures = geo;
      geo.features.forEach((f) => buildDots(f, 18));
      render(performance.now());
      d3.timer(tick);
    })
    .catch(() => {
      d3.timer(tick); // still animate ambient halo & orbital ring gracefully
    });

  // responsive resize
  let rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { setSize(); render(performance.now()); }, 150);
  });
})();
