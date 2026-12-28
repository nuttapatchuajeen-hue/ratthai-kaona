/**
 * bkk-srt.js
 * ชั้น "รถไฟทั่วไทย 3 มิติ" + "รถไฟฟ้าสายใหม่ (M-MAP) & ไฮสปีด 3 สนามบิน" ของ bkk-city.html
 * - ข้อมูลจริงจาก OpenStreetMap (ODbL): 7,897 กม. · 724 สถานี · 1,676 สะพาน · 53 อุโมงค์
 *   ครบทั้ง 6 โครงข่าย รฟท. + ไฮสปีดไทย–จีน เฟส 1–2 + ไฮสปีดเชื่อม 3 สนามบิน (EEC) + รถไฟฟ้าสายใหม่ (ส้ม/ม่วงใต้/แดงต่อขยาย/น้ำตาล/เทา/เงิน/ฟ้า/LRT ภูมิภาค)
 * - ตารางเดินรถจริง รฟท. ตามเวลาไทยปัจจุบัน (UTC+7) 68 ขบวนจริง + 2 ขบวนจำลอง HSR
 *   พร้อมสถานีที่ผ่านมา/สถานีถัดไป + ปุ่มลิงก์เช็กดีเลย์สดบนเว็บ รฟท. (ttsview.railway.co.th) รายขบวน + โหมดเร่งเวลา 1×/15×/60×
 * - ซูมเข้า (≥ 12): ฉาก 3 มิติจริงด้วย Three.js แบบ Viewport Chunking + Float64 Relative-to-Chunk ไร้อาการภาพสั่นทุกจังหวัด
 */
(function () {
  "use strict";

  var DATA_URL = "bkk-srt-data.js";
  var LS_KEY = "bkk-srt-on", LS_MIN = "bkk-srt-min";
  var LAYER_3D = "srt-3d-world";
  var Q = 1e5;
  var CHUNK_DEG = 0.06;
  var MAX_CHUNKS = 24;
  var ZOOM_3D = 12.0;

  var LINES = [
    { id: "N",  name: "สายเหนือ",         sub: "กรุงเทพฯ – เชียงใหม่",    color: "#22C55E" },
    { id: "NE", name: "สายอีสาน",         sub: "กรุงเทพฯ – หนองคาย/อุบลฯ", color: "#F59E0B" },
    { id: "S",  name: "สายใต้",           sub: "กรุงเทพฯ – หาดใหญ่/น้ำตก", color: "#3B82F6" },
    { id: "E",  name: "สายตะวันออก",      sub: "กรุงเทพฯ – พัทยา/อรัญฯ",   color: "#EC4899" },
    { id: "M",  name: "สายแม่กลอง",       sub: "วงเวียนใหญ่ – แม่กลอง",    color: "#A855F7" },
    { id: "H",  name: "ไฮสปีด & ทางคู่ใหม่", sub: "เชื่อม 3 สนามบิน / ไทย–จีน", color: "#06B6D4" },
    { id: "U",  name: "รถไฟฟ้าสายใหม่",   sub: "สีส้ม · ม่วงใต้ · แดง · น้ำตาล · เทา · เงิน", color: "#F97316" }
  ];
  var LINE_MAP = {};
  LINES.forEach(function (l) { LINE_MAP[l.id] = l; });

  // 8 จุดไฮไลต์ 3D ทั่วประเทศ (รวมสะพานข้ามแม่น้ำแคว, ไฮสปีดเชื่อม 3 สนามบิน, รถไฟฟ้าสายสีส้ม ฯลฯ)
  var SPOTS = [
    { id: "kwai",    name: "สะพานข้ามแม่น้ำแคว",     sub: "กาญจนบุรี · โครงเหล็กถัก 3D",   lon: 99.5036,  lat: 14.0407, zoom: 16.8, pitch: 64, bearing: 78,  cid: "c_kwai",     kind: "srt" },
    { id: "eec",     name: "ไฮสปีดเชื่อม 3 สนามบิน", sub: "ชลบุรี–พัทยา · EEC 250 กม./ชม.", lon: 101.0216, lat: 13.3670, zoom: 16.3, pitch: 62, bearing: 35,  cid: "c_hsr_eec",  kind: "hsr" },
    { id: "orange",  name: "รถไฟฟ้าสายสีส้ม",        sub: "รามคำแหง–ลำสาลี · กำลังสร้าง",  lon: 100.6730, lat: 13.7767, zoom: 16.2, pitch: 60, bearing: 25,  cid: null,         kind: "srt" },
    { id: "khuntan", name: "อุโมงค์ขุนตาน",          sub: "ลำพูน–ลำปาง · อุโมงค์ 1.35 กม.", lon: 99.26545, lat: 18.49915, zoom: 16.7, pitch: 62, bearing: 142, cid: "c_north",    kind: "srt" },
    { id: "hsr",     name: "ไฮสปีดไทย–จีน (มวกเหล็ก)", sub: "สระบุรี–โคราช · ยกระดับ 25kV",  lon: 101.2782, lat: 14.6492, zoom: 16.5, pitch: 64, bearing: 32,  cid: "c_hsr_ne",   kind: "hsr" },
    { id: "bangsue", name: "กรุงเทพอภิวัฒน์",        sub: "กทม. · ชุมทางรถไฟหลัก",        lon: 100.5417, lat: 13.8040, zoom: 15.8, pitch: 58, bearing: 28,  cid: "c_north",    kind: "srt" },
    { id: "cm",      name: "สถานีเชียงใหม่",         sub: "ปลายทางสายเหนือ (747 กม.)",    lon: 99.0168,  lat: 18.7835, zoom: 16.0, pitch: 58, bearing: -25, cid: "c_north",    kind: "srt" },
    { id: "hatyai",  name: "ชุมทางหาดใหญ่",          sub: "สงขลา · ชุมทางสายใต้ (943 กม.)", lon: 100.4673, lat: 7.0039,  zoom: 16.1, pitch: 60, bearing: 38,  cid: "c_south_hy", kind: "srt" }
  ];

  var LAYERS_2D = [
    "srt-glow", "srt-line", "srt-hsr-dash", "srt-prop-dash",
    "srt-bridge-2d", "srt-tunnel-2d",
    "srt-st-major", "srt-st-minor", "srt-st-lbl-major", "srt-st-lbl-minor",
    "srt-trains-halo", "srt-trains-dot", "srt-trains-lbl"
  ];

  var map = null, D = null, T = null;
  var visible = false, panelOpen = true, on3d = true, trainsOn = true, uiBuilt = false, handlersBound = false;
  var loading = null, loadErr = null, popup = null;
  var activeLines = { N: true, NE: true, S: true, E: true, M: true, H: true, U: true };
  var followNo = null;

  // Real-time Thailand (UTC+7) Timetable clock state!
  var timeScale = 1; // 1 = real time, 15 = 15x, 60 = 60x
  var simOffsetMin = 0; // accumulated offset in minutes when timeScale > 1
  var clockAnchorMs = 0;

  // Decoded runtime caches
  var decodedWays = [];
  var chunkIndex = {};
  var chunkCache = new Map();
  var corridors = {};     // cid -> { id, line, kind, km, pts, cumD, zArr, totalM, stops }
  var scheduleTrains = [];// { no, name, sub, cid, line, kind, dir, dep, arr, f0, f1, isDemo, active, frac, dist, lon, lat, z, heading, prevStop, nextStop, etaMin, mesh }
  var previewTrain = null;// temporary 3D train shown on a warp spot if no real scheduled train is currently nearby

  // Three.js custom layer state
  var renderer3d = null, cam3d = null, lightScene = null, mats = null;
  var animTimer = null, lastTick = 0, lastGeoTick = 0, lastUiTick = 0;

  function $(s) { return document.querySelector(s); }
  function ico(n) { return '<svg class="mdico"><use href="#i-' + n + '"></use></svg>'; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString("th-TH"); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = ok;
      s.onerror = function () { bad(new Error("load " + src)); };
      document.head.appendChild(s);
    });
  }

  function mercX(lon) { return (180 + lon) / 360; }
  function mercY(lat) { return (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360; }
  function unitAt(lat) { return 2 * Math.PI * 6371008.8 * Math.cos((lat * Math.PI) / 180); }
  function distM(la1, lo1, la2, lo2) {
    var dy = (la2 - la1) * 111320;
    var dx = (lo2 - lo1) * 111320 * Math.cos(((la1 + la2) / 2) * Math.PI / 180);
    return Math.hypot(dx, dy);
  }
  function decDelta(a) {
    var out = [], x = 0, y = 0;
    for (var i = 0; i < a.length; i += 2) {
      if (i === 0) { x = a[0]; y = a[1]; } else { x += a[i]; y += a[i + 1]; }
      out.push([x / Q, y / Q]);
    }
    return out;
  }
  function fmtMin(m) {
    var mm = ((Math.floor(m) % 1440) + 1440) % 1440;
    var h = Math.floor(mm / 60), mi = mm % 60;
    return (h < 10 ? "0" : "") + h + ":" + (mi < 10 ? "0" : "") + mi;
  }
  function fmtClockSec(minFloat) {
    var totalSec = ((Math.floor(minFloat * 60) % 86400) + 86400) % 86400;
    var h = Math.floor(totalSec / 3600), m = Math.floor((totalSec % 3600) / 60), s = totalSec % 60;
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  // Exact current Thailand time (UTC+7) in minutes [0..1440)
  function getRealThaiMin() {
    var d = new Date(Date.now() + 7 * 3600000);
    return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 + d.getUTCMilliseconds() / 60000;
  }
  function getSimThaiMin() {
    var base = getRealThaiMin();
    if (timeScale === 1 && simOffsetMin === 0) return base;
    return ((base + simOffsetMin) % 1440 + 1440) % 1440;
  }
  function srtLiveUrl(no) {
    return "https://ttsview.railway.co.th/searchresult_2023.php?trainno=" + encodeURIComponent(no);
  }

  // Float64 Relative-to-Chunk projection -> ZERO Float32 Jitter nationwide!
  function mulProjLocal(M, mx0, my0, s) {
    var o = new Float32Array(16);
    for (var r = 0; r < 4; r++) {
      o[r]      =  M[r] * s;
      o[4 + r]  = -M[4 + r] * s;
      o[8 + r]  =  M[8 + r] * s;
      o[12 + r] =  M[r] * mx0 + M[4 + r] * my0 + M[12 + r];
    }
    return o;
  }

  function prepareData() {
    if (decodedWays.length || !D) return;
    chunkIndex = {};
    var bridgeGrid = {};
    function bKey(la, lo) { return Math.floor(la / 0.01) + "," + Math.floor(lo / 0.01); }

    for (var i = 0; i < D.W.length; i++) {
      var raw = D.W[i];
      var pts = decDelta(raw[3]);
      if (pts.length < 2) continue;
      var line = raw[0], flags = raw[1], layer = raw[2], nm = raw[4] || "", col = raw[5] || (LINE_MAP[line] || {}).color || "#22C55E";
      var minLo = 999, maxLo = -999, minLa = 999, maxLa = -999;
      for (var j = 0; j < pts.length; j++) {
        var lo = pts[j][0], la = pts[j][1];
        if (lo < minLo) minLo = lo; if (lo > maxLo) maxLo = lo;
        if (la < minLa) minLa = la; if (la > maxLa) maxLa = la;
      }
      var zBase = (flags & 2) ? -4.5 : (line === "H" && !(flags & 2)) ? 10.5 : (line === "U" && !(flags & 2)) ? 9.5 : (flags & 1) ? 6.5 : 0.45;
      var wObj = { idx: i, line: line, flags: flags, layer: layer, nm: nm, col: col, pts: pts, minLon: minLo, maxLon: maxLo, minLat: minLa, maxLat: maxLa, zBase: zBase };
      decodedWays.push(wObj);

      var gx0 = Math.floor(minLo / CHUNK_DEG), gx1 = Math.floor(maxLo / CHUNK_DEG);
      var gy0 = Math.floor(minLa / CHUNK_DEG), gy1 = Math.floor(maxLa / CHUNK_DEG);
      for (var gx = gx0; gx <= gx1; gx++) {
        for (var gy = gy0; gy <= gy1; gy++) {
          var ck = gx + "," + gy;
          if (!chunkIndex[ck]) chunkIndex[ck] = { gx: gx, gy: gy, lon0: (gx + 0.5) * CHUNK_DEG, lat0: (gy + 0.5) * CHUNK_DEG, ways: [], stns: [] };
          chunkIndex[ck].ways.push(wObj);
        }
      }
      if ((flags & 1) || line === "H") {
        for (var k = 0; k < pts.length; k++) {
          var bk = bKey(pts[k][1], pts[k][0]);
          if (!bridgeGrid[bk]) bridgeGrid[bk] = [];
          bridgeGrid[bk].push([pts[k][0], pts[k][1], zBase]);
        }
      }
    }

    for (var si = 0; si < D.S.length; si++) {
      var st = D.S[si];
      var ck = Math.floor(st[0] / CHUNK_DEG) + "," + Math.floor(st[1] / CHUNK_DEG);
      if (!chunkIndex[ck]) chunkIndex[ck] = { gx: Math.floor(st[0] / CHUNK_DEG), gy: Math.floor(st[1] / CHUNK_DEG), lon0: (Math.floor(st[0] / CHUNK_DEG) + 0.5) * CHUNK_DEG, lat0: (Math.floor(st[1] / CHUNK_DEG) + 0.5) * CHUNK_DEG, ways: [], stns: [] };
      chunkIndex[ck].stns.push({ idx: si, lon: st[0], lat: st[1], line: st[2], tier: st[3], th: st[4], en: st[5] || "" });
    }

    // Decode shared corridors (D.C)
    corridors = {};
    var C = D.C || {};
    Object.keys(C).forEach(function (cid) {
      var c = C[cid];
      var pts = decDelta(c.pts);
      if (pts.length < 2) return;
      var cumD = [0], zArr = [];
      for (var p = 0; p < pts.length; p++) {
        if (p > 0) cumD.push(cumD[p - 1] + distM(pts[p - 1][1], pts[p - 1][0], pts[p][1], pts[p][0]));
        var zv = c.kind === "hsr" ? 10.75 : 0.72;
        if (c.kind !== "hsr") {
          var cand = bridgeGrid[bKey(pts[p][1], pts[p][0])];
          if (cand) {
            for (var ci = 0; ci < cand.length; ci++) {
              if (distM(pts[p][1], pts[p][0], cand[ci][1], cand[ci][0]) < 38) { zv = Math.max(zv, cand[ci][2] + 0.28); break; }
            }
          }
        }
        zArr.push(zv);
      }
      corridors[cid] = {
        id: cid, line: c.line, kind: c.kind, km: c.km,
        pts: pts, cumD: cumD, zArr: zArr, totalM: cumD[cumD.length - 1] || 1,
        stops: c.stops || []
      };
    });

    // Decode Real SRT Scheduled Trains (D.T)
    scheduleTrains = [];
    var TList = D.T || [];
    for (var ti = 0; ti < TList.length; ti++) {
      var t = TList[ti], cor = corridors[t[3]];
      if (!cor) continue;
      scheduleTrains.push({
        no: String(t[0]), name: t[1], sub: t[2], cid: t[3],
        line: cor.line, kind: cor.kind, dir: t[4],
        dep: t[5], arr: t[6], f0: t[7], f1: t[8], isDemo: !!t[9],
        active: false, frac: t[7], dist: 0, lon: cor.pts[0][0], lat: cor.pts[0][1], z: cor.zArr[0], heading: 0,
        prevStop: "", nextStop: "", etaMin: 0, mesh: null
      });
    }
    clockAnchorMs = performance.now();
    updateTimetablePositions(getSimThaiMin());
  }

  function sampleCorridor(cor, d, dir) {
    var cum = cor.cumD, pts = cor.pts, zArr = cor.zArr, n = cum.length;
    if (d <= 0) d = 0;
    if (d >= cor.totalM) d = cor.totalM - 0.1;
    var lo = 0, hi = n - 2;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= d) lo = mid; else hi = mid - 1;
    }
    var segL = Math.max(0.01, cum[lo + 1] - cum[lo]);
    var f = (d - cum[lo]) / segL;
    var lon = pts[lo][0] + (pts[lo + 1][0] - pts[lo][0]) * f;
    var lat = pts[lo][1] + (pts[lo + 1][1] - pts[lo][1]) * f;
    var z = zArr[lo] + (zArr[lo + 1] - zArr[lo]) * f;
    var cosL = Math.cos(lat * Math.PI / 180);
    var dx = (pts[lo + 1][0] - pts[lo][0]) * cosL;
    var dy = (pts[lo + 1][1] - pts[lo][1]);
    var hdg = Math.atan2(dy, dx);
    if (dir < 0) hdg += Math.PI;
    return { lon: lon, lat: lat, z: z, heading: hdg };
  }

  function resolveStops(cor, frac, dir, dep, arr, f0, f1) {
    var stops = cor.stops || [];
    if (!stops.length) return { prev: "", next: "", eta: arr };
    var prev = "", next = "", nextF = f1;
    if (dir > 0) {
      for (var i = 0; i < stops.length; i++) {
        if (stops[i][1] <= frac) prev = stops[i][0];
        else { next = stops[i][0]; nextF = stops[i][1]; break; }
      }
      if (!prev) prev = stops[0][0];
      if (!next) next = stops[stops.length - 1][0];
    } else {
      for (var j = stops.length - 1; j >= 0; j--) {
        if (stops[j][1] >= frac) prev = stops[j][0];
        else { next = stops[j][0]; nextF = stops[j][1]; break; }
      }
      if (!prev) prev = stops[stops.length - 1][0];
      if (!next) next = stops[0][0];
    }
    var span = Math.abs(f1 - f0) || 1;
    var pNext = Math.max(0, Math.min(1, Math.abs(nextF - f0) / span));
    return { prev: prev, next: next, eta: dep + pNext * (arr - dep) };
  }

  function updateTimetablePositions(nowMin) {
    for (var i = 0; i < scheduleTrains.length; i++) {
      var tr = scheduleTrains[i], cor = corridors[tr.cid];
      if (!cor) continue;
      if (tr.isDemo) {
        // HSR Future Demo Shuttle: smooth 90-min round-trip loop (250 km/h)
        var cycle = 160; // minutes per round trip
        var phase = ((nowMin + (tr.no === "HSR3" ? 45 : 0)) % cycle) / cycle;
        var out = phase < 0.5;
        var p = out ? phase * 2 : (1 - phase) * 2;
        tr.dir = out ? 1 : -1;
        tr.active = true;
        tr.frac = p;
        tr.dist = Math.max(140, Math.min(cor.totalM - 30, p * cor.totalM));
        var sD = sampleCorridor(cor, tr.dist, tr.dir);
        tr.lon = sD.lon; tr.lat = sD.lat; tr.z = sD.z; tr.heading = sD.heading;
        var stD = resolveStops(cor, p, tr.dir, 0, cycle / 2, out ? 0 : 1, out ? 1 : 0);
        tr.prevStop = stD.prev; tr.nextStop = stD.next; tr.etaMin = nowMin + 12;
        continue;
      }
      // Check both today's run and yesterday's overnight run!
      var runMin = -1;
      if (nowMin >= tr.dep && nowMin <= tr.arr) runMin = nowMin;
      else if ((nowMin + 1440) >= tr.dep && (nowMin + 1440) <= tr.arr) runMin = nowMin + 1440;

      if (runMin < 0) {
        tr.active = false;
        continue;
      }
      tr.active = true;
      var prog = Math.max(0, Math.min(1, (runMin - tr.dep) / Math.max(1, tr.arr - tr.dep)));
      var frac = tr.f0 + (tr.f1 - tr.f0) * prog;
      tr.frac = frac;
      tr.dist = Math.max(140, Math.min(cor.totalM - 30, frac * cor.totalM));
      var sp = sampleCorridor(cor, tr.dist, tr.dir);
      tr.lon = sp.lon; tr.lat = sp.lat; tr.z = sp.z; tr.heading = sp.heading;
      var st = resolveStops(cor, frac, tr.dir, tr.dep, tr.arr, tr.f0, tr.f1);
      tr.prevStop = st.prev; tr.nextStop = st.next; tr.etaMin = st.eta;
    }
  }

  function spawnPreviewAtSpot(sp) {
    if (!sp || !sp.cid || !corridors[sp.cid]) { previewTrain = null; return; }
    var cor = corridors[sp.cid];
    // If an active scheduled train is already within 250m of this spot, no preview needed!
    for (var i = 0; i < scheduleTrains.length; i++) {
      var tr = scheduleTrains[i];
      if (tr.active && tr.cid === sp.cid && distM(sp.lat, sp.lon, tr.lat, tr.lon) < 250) {
        previewTrain = null; return;
      }
    }
    var cosL = Math.cos(sp.lat * Math.PI / 180);
    var bestD = Infinity, bestDist = 0;
    for (var j = 0; j < cor.pts.length - 1; j++) {
      var ax = (cor.pts[j][0] - sp.lon) * 111320 * cosL, ay = (cor.pts[j][1] - sp.lat) * 111320;
      var bx = (cor.pts[j + 1][0] - sp.lon) * 111320 * cosL, by = (cor.pts[j + 1][1] - sp.lat) * 111320;
      var dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
      var t = len2 > 1e-4 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
      var d = Math.hypot(ax + dx * t, ay + dy * t);
      if (d < bestD) { bestD = d; bestDist = cor.cumD[j] + t * (cor.cumD[j + 1] - cor.cumD[j]); }
    }
    var dist0 = Math.max(140, Math.min(cor.totalM - 30, bestDist + 16));
    var s0 = sampleCorridor(cor, dist0, 1);
    previewTrain = {
      cid: sp.cid, line: cor.line, kind: sp.kind || cor.kind,
      dir: 1, dist: dist0, spd: (sp.kind === "hsr" ? 160 : 75),
      lon: s0.lon, lat: s0.lat, z: s0.z, heading: s0.heading,
      mesh: null, expiresAt: performance.now() + 28000
    };
  }
  /* ================================================================ 3D GEOMETRY BUILDERS (Three.js) */
  function MeshBuf() { this.p = []; this.i = []; }
  MeshBuf.prototype.v = function (x, y, z) { this.p.push(x, y, z); return this.p.length / 3 - 1; };
  MeshBuf.prototype.q = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
  MeshBuf.prototype.box = function (cx, cy, z0, z1, sx, sy, ux, uy) {
    var px = -uy, py = ux, hx = sx * 0.5, hy = sy * 0.5, b = this.p.length / 3;
    var c = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]];
    for (var k = 0; k < 4; k++) this.v(cx + ux * c[k][0] + px * c[k][1], cy + uy * c[k][0] + py * c[k][1], z0);
    for (k = 0; k < 4; k++) this.v(cx + ux * c[k][0] + px * c[k][1], cy + uy * c[k][0] + py * c[k][1], z1);
    this.q(b, b+3, b+2, b+1); this.q(b+4, b+5, b+6, b+7);
    this.q(b, b+1, b+5, b+4); this.q(b+1, b+2, b+6, b+5);
    this.q(b+2, b+3, b+7, b+6); this.q(b+3, b, b+4, b+7);
  };
  MeshBuf.prototype.extrude = function (xy, prof) {
    var n = xy.length, m = prof.length;
    if (n < 2) return;
    var base = this.p.length / 3;
    for (var k = 0; k < n; k++) {
      var ux, uy;
      if (k === 0) { ux = xy[1][0] - xy[0][0]; uy = xy[1][1] - xy[0][1]; }
      else if (k === n - 1) { ux = xy[n-1][0] - xy[n-2][0]; uy = xy[n-1][1] - xy[n-2][1]; }
      else {
        var ax = xy[k][0] - xy[k-1][0], ay = xy[k][1] - xy[k-1][1], al = Math.hypot(ax, ay) || 1;
        var bx = xy[k+1][0] - xy[k][0], by = xy[k+1][1] - xy[k][1], bl = Math.hypot(bx, by) || 1;
        ux = ax / al + bx / bl; uy = ay / al + by / bl;
      }
      var l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
      var px = -uy, py = ux;
      for (var j = 0; j < m; j++) {
        this.v(xy[k][0] + px * prof[j][0], xy[k][1] + py * prof[j][0], prof[j][1]);
      }
    }
    for (var k = 0; k < n - 1; k++) {
      var r0 = base + k * m, r1 = r0 + m;
      for (var j = 0; j < m - 1; j++) this.q(r0 + j, r1 + j, r1 + j + 1, r0 + j + 1);
    }
  };
  MeshBuf.prototype.toGeo = function () {
    if (!this.i.length) return null;
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  };
  function ensureMaterials() {
    if (mats) return mats;
    var mk = function (col, opts) {
      return new T.MeshPhongMaterial(Object.assign({ color: col, flatShading: true, shininess: 18, side: T.DoubleSide }, opts || {}));
    };
    mats = {
      ballast:   mk(0x646c75, { shininess: 4 }),
      concrete:  mk(0xa3adb8, { shininess: 8 }),
      sleeper:   mk(0x88929c, { shininess: 5 }),
      rail:      mk(0xe2e8f0, { shininess: 90, specular: 0xffffff }),
      truss:     mk(0x94a3b8, { shininess: 70, specular: 0xffffff }),
      portal:    mk(0x7c858f, { shininess: 8 }),
      tunnelIn:  mk(0x090d14, { shininess: 0 }),
      tunnelGlow:new T.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45, side: T.DoubleSide }),
      catenary:  mk(0xcbd5e1, { shininess: 60 }),
      roofRed:   mk(0xc83e2b, { shininess: 18 }),
      wallCream: mk(0xf3ebd8, { shininess: 10 }),
      glass:     mk(0x38bdf8, { shininess: 85, transparent: true, opacity: 0.78 }),
      platform:  mk(0xb8c2cc, { shininess: 8 }),
      locoOrange:mk(0xf97316, { shininess: 55 }),
      locoBlue:  mk(0x1d4ed8, { shininess: 55 }),
      locoYel:   mk(0xfacc15, { shininess: 60 }),
      coachSilv: mk(0xdce3ec, { shininess: 75 }),
      coachRed:  mk(0xb91c1c, { shininess: 50 }),
      cabGlass:  mk(0x0f172a, { shininess: 95, specular: 0x7dd3fc }),
      roofDark:  mk(0x475569, { shininess: 30 }),
      winGlow:   new T.MeshBasicMaterial({ color: 0xfde68a }),
      hsrWin:    new T.MeshBasicMaterial({ color: 0xbae6fd }),
      headlight: new T.MeshBasicMaterial({ color: 0xfef08a }),
      taillight: new T.MeshBasicMaterial({ color: 0xef4444 }),
      hsrWhite:  mk(0xf8fafc, { shininess: 85 }),
      hsrCyan:   mk(0x06b6d4, { shininess: 70 }),
      hsrRed:    mk(0xe11d48, { shininess: 65 }),
      colMat:    {}
    };
    return mats;
  }
  function getColorMat(hex) {
    ensureMaterials();
    if (!mats.colMat[hex]) mats.colMat[hex] = new T.MeshBasicMaterial({ color: hex, side: T.DoubleSide });
    return mats.colMat[hex];
  }
  function addBufMesh(grp, buf, mat) {
    var g = buf.toGeo();
    if (!g) return;
    grp.add(new T.Mesh(g, mat));
  }

  function buildChunk(ck) {
    var ci = chunkIndex[ck];
    if (!ci) return null;
    ensureMaterials();
    var lon0 = ci.lon0, lat0 = ci.lat0;
    var mx0 = mercX(lon0), my0 = mercY(lat0), unit = unitAt(lat0), s = 1 / unit;
    var toXY = function (lon, lat) { return [(mercX(lon) - mx0) * unit, -(mercY(lat) - my0) * unit]; };

    var grp = new T.Group();
    var bBallast = new MeshBuf(), bConc = new MeshBuf(), bSleep = new MeshBuf(), bRail = new MeshBuf();
    var bTruss = new MeshBuf(), bPortal = new MeshBuf(), bTunIn = new MeshBuf(), bTunGlow = new MeshBuf();
    var bCat = new MeshBuf(), bPlat = new MeshBuf(), bWall = new MeshBuf(), bRoof = new MeshBuf(), bGlass = new MeshBuf();
    var bAccent = {};
    function accBuf(col) { if (!bAccent[col]) bAccent[col] = new MeshBuf(); return bAccent[col]; }

    var ways = ci.ways;
    for (var wi = 0; wi < ways.length; wi++) {
      var w = ways[wi];
      if (!activeLines[w.line]) continue;
      var xy = [];
      for (var k = 0; k < w.pts.length; k++) xy.push(toXY(w.pts[k][0], w.pts[k][1]));
      if (xy.length < 2) continue;

      var isBridge = !!(w.flags & 1), isTunnel = !!(w.flags & 2), isElec = !!(w.flags & 8);
      var isHsr = w.line === "H", isUrban = w.line === "U", isTruss = !!(w.flags & 32);
      var gauge = (w.flags & 16) ? 1.435 : 1.0;
      var hg = gauge * 0.5;
      var z = w.zBase;
      var acc = accBuf(w.col);

      if (isTunnel) {
        bTunGlow.extrude(xy, [[-1.6, 0.2], [1.6, 0.2]]);
        if (!isUrban) {
          var ends = [[0, 1], [xy.length - 1, xy.length - 2]];
          for (var ei = 0; ei < ends.length; ei++) {
            var p0 = xy[ends[ei][0]], p1 = xy[ends[ei][1]];
            var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dl = Math.hypot(dx, dy) || 1;
            var ux = dx / dl, uy = dy / dl, px = -uy, py = ux;
            bPortal.box(p0[0] - px * 3.1, p0[1] - py * 3.1, 0, 7.2, 2.6, 1.5, ux, uy);
            bPortal.box(p0[0] + px * 3.1, p0[1] + py * 3.1, 0, 7.2, 2.6, 1.5, ux, uy);
            bPortal.box(p0[0], p0[1], 5.6, 7.8, 3.0, 7.8, ux, uy);
            bTunIn.box(p0[0] + ux * 0.4, p0[1] + uy * 0.4, 0, 5.6, 1.6, 4.6, ux, uy);
          }
        }
        continue;
      }

      if (isBridge || isHsr || isUrban) {
        var hw = isHsr ? 3.8 : isUrban ? 3.4 : 2.3;
        var deckBot = z - 1.3;
        bConc.extrude(xy, [[-hw, z], [hw, z], [hw - 0.5, deckBot], [-hw + 0.5, deckBot], [-hw, z]]);
        bConc.extrude(xy, [[-hw, z], [-hw, z + 0.85], [-hw + 0.3, z + 0.85], [-hw + 0.3, z]]);
        bConc.extrude(xy, [[hw - 0.3, z], [hw - 0.3, z + 0.85], [hw, z + 0.85], [hw, z]]);
        acc.extrude(xy, [[-hw - 0.06, z - 0.55], [-hw - 0.06, z + 0.35]]);
        acc.extrude(xy, [[hw + 0.06, z - 0.55], [hw + 0.06, z + 0.35]]);
      } else {
        bBallast.extrude(xy, [[-2.4, 0], [-1.7, z], [1.7, z], [2.4, 0]]);
        acc.extrude(xy, [[-2.55, 0.12], [-2.15, 0.12]]);
        acc.extrude(xy, [[2.15, 0.12], [2.55, 0.12]]);
      }

      var rz0 = z + 0.08, rz1 = z + 0.32;
      bRail.extrude(xy, [[-hg - 0.1, rz0], [-hg - 0.1, rz1], [-hg + 0.1, rz1], [-hg + 0.1, rz0]]);
      bRail.extrude(xy, [[hg - 0.1, rz0], [hg - 0.1, rz1], [hg + 0.1, rz1], [hg + 0.1, rz0]]);

      var accSleep = 0, accPier = 12, accTruss = 0, accCat = 15;
      for (var k = 0; k < xy.length - 1; k++) {
        var x0 = xy[k][0], y0 = xy[k][1], x1 = xy[k+1][0], y1 = xy[k+1][1];
        var dx = x1 - x0, dy = y1 - y0, segL = Math.hypot(dx, dy);
        if (segL < 0.5) continue;
        var ux = dx / segL, uy = dy / segL, px = -uy, py = ux;

        var t = 3.5 - accSleep;
        while (t < segL) {
          bSleep.box(x0 + ux * t, y0 + uy * t, z, z + 0.12, 0.35, gauge + 1.15, ux, uy);
          t += 3.5;
        }
        accSleep = (accSleep + segL) % 3.5;

        if (isBridge || isHsr || isUrban) {
          var tp = 28 - accPier;
          while (tp < segL) {
            var cx = x0 + ux * tp, cy = y0 + uy * tp;
            bConc.box(cx, cy, 0, z - 1.2, 1.8, (isHsr || isUrban) ? 2.5 : 1.8, ux, uy);
            bConc.box(cx, cy, z - 2.1, z - 1.2, 2.2, (isHsr || isUrban) ? 6.2 : 4.2, ux, uy);
            tp += 28;
          }
          accPier = (accPier + segL) % 28;
        }

        if (isTruss) {
          var th = 6.2, tw = 2.6;
          bTruss.box((x0 + x1) * 0.5 - px * tw, (y0 + y1) * 0.5 - py * tw, z + th - 0.35, z + th, segL, 0.35, ux, uy);
          bTruss.box((x0 + x1) * 0.5 + px * tw, (y0 + y1) * 0.5 + py * tw, z + th - 0.35, z + th, segL, 0.35, ux, uy);
          var tt = 9 - accTruss;
          while (tt < segL) {
            var bx = x0 + ux * tt, by = y0 + uy * tt;
            bTruss.box(bx - px * tw, by - py * tw, z, z + th, 0.4, 0.4, ux, uy);
            bTruss.box(bx + px * tw, by + py * tw, z, z + th, 0.4, 0.4, ux, uy);
            bTruss.box(bx, by, z + th - 0.35, z + th, 0.4, tw * 2 + 0.4, ux, uy);
            bTruss.box(bx - px * tw - ux * 2.2, by - py * tw - uy * 2.2, z + th * 0.45, z + th * 0.55, 4.2, 0.28, ux, uy);
            bTruss.box(bx + px * tw - ux * 2.2, by + py * tw - uy * 2.2, z + th * 0.45, z + th * 0.55, 4.2, 0.28, ux, uy);
            tt += 9;
          }
          accTruss = (accTruss + segL) % 9;
        }

        if ((isElec || isHsr) && !isUrban) {
          var tc = 36 - accCat;
          while (tc < segL) {
            var mx = x0 + ux * tc, my = y0 + uy * tc;
            var off = isHsr ? 3.7 : 2.4;
            bCat.box(mx - px * off, my - py * off, z, z + 7.0, 0.44, 0.44, ux, uy);
            bCat.box(mx + px * off, my + py * off, z, z + 7.0, 0.44, 0.44, ux, uy);
            bCat.box(mx, my, z + 6.45, z + 6.95, 0.42, off * 2 + 0.7, ux, uy);
            tc += 36;
          }
          accCat = (accCat + segL) % 36;
        }
      }
    }

    var stns = ci.stns;
    for (var si = 0; si < stns.length; si++) {
      var st = stns[si];
      if (!activeLines[st.line]) continue;
      var sp = toXY(st.lon, st.lat);
      var ux = 1, uy = 0, bestD = 1e9, zSt = (st.line === "H" || st.line === "U") ? 9.5 : 0;
      for (var wi2 = 0; wi2 < ways.length; wi2++) {
        var ww = ways[wi2];
        for (var kk = 0; kk < ww.pts.length - 1; kk++) {
          var a = toXY(ww.pts[kk][0], ww.pts[kk][1]), b = toXY(ww.pts[kk+1][0], ww.pts[kk+1][1]);
          var mx = (a[0] + b[0]) * 0.5, my = (a[1] + b[1]) * 0.5;
          var dd = Math.hypot(sp[0] - mx, sp[1] - my);
          if (dd < bestD) {
            bestD = dd;
            var dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            ux = (b[0] - a[0]) / dl; uy = (b[1] - a[1]) / dl;
          }
        }
      }
      var px = -uy, py = ux;
      var stCol = (LINE_MAP[st.line] || {}).color || "#22C55E";
      var stAcc = accBuf(stCol);
      if (st.line === "H" || st.line === "U") {
        // Modern elevated HSR / Metro station box!
        bPlat.box(sp[0], sp[1], zSt - 1.2, zSt + 0.6, 110, 15, ux, uy);
        bGlass.box(sp[0], sp[1], zSt + 0.6, zSt + 6.4, 96, 14.2, ux, uy);
        bConc.box(sp[0], sp[1], zSt + 6.4, zSt + 7.6, 114, 17, ux, uy);
        stAcc.box(sp[0], sp[1], zSt + 7.6, zSt + 8.3, 114, 2.2, ux, uy);
      } else if (st.tier === 3) {
        bPlat.box(sp[0] - px * 6.5, sp[1] - py * 6.5, zSt, zSt + 1.1, 150, 5.2, ux, uy);
        bPlat.box(sp[0] + px * 6.5, sp[1] + py * 6.5, zSt, zSt + 1.1, 150, 5.2, ux, uy);
        bWall.box(sp[0] + px * 14, sp[1] + py * 14, zSt, zSt + 8.5, 68, 12, ux, uy);
        bGlass.box(sp[0] + px * 14, sp[1] + py * 14, zSt + 2.2, zSt + 6.4, 56, 12.3, ux, uy);
        bRoof.box(sp[0] + px * 14, sp[1] + py * 14, zSt + 8.5, zSt + 10.6, 74, 15, ux, uy);
        bRoof.box(sp[0], sp[1], zSt + 8.2, zSt + 9.1, 120, 19, ux, uy);
        stAcc.box(sp[0], sp[1], zSt + 9.1, zSt + 9.6, 120, 1.4, ux, uy);
      } else if (st.tier === 2) {
        bPlat.box(sp[0] + px * 4.6, sp[1] + py * 4.6, zSt, zSt + 0.9, 86, 4.2, ux, uy);
        var bx = sp[0] + px * 10.5, by = sp[1] + py * 10.5;
        bWall.box(bx, by, zSt, zSt + 5.2, 34, 9.0, ux, uy);
        bGlass.box(bx, by, zSt + 1.6, zSt + 3.8, 28, 9.2, ux, uy);
        bRoof.box(bx, by, zSt + 5.2, zSt + 6.6, 38, 11.2, ux, uy);
        bRoof.box(bx, by, zSt + 6.6, zSt + 8.0, 34, 6.2, ux, uy);
        bRoof.box(bx, by, zSt + 8.0, zSt + 8.8, 30, 2.2, ux, uy);
        stAcc.box(bx, by, zSt + 4.9, zSt + 5.25, 34.4, 9.3, ux, uy);
      } else {
        bPlat.box(sp[0] + px * 3.8, sp[1] + py * 3.8, zSt, zSt + 0.75, 34, 3.0, ux, uy);
        bRoof.box(sp[0] + px * 4.2, sp[1] + py * 4.2, zSt + 3.6, zSt + 4.3, 18, 4.2, ux, uy);
        bWall.box(sp[0] + px * 5.2, sp[1] + py * 5.2, zSt + 0.75, zSt + 3.6, 14, 0.5, ux, uy);
      }
    }

    addBufMesh(grp, bBallast, mats.ballast);
    addBufMesh(grp, bConc, mats.concrete);
    addBufMesh(grp, bSleep, mats.sleeper);
    addBufMesh(grp, bRail, mats.rail);
    addBufMesh(grp, bTruss, mats.truss);
    addBufMesh(grp, bPortal, mats.portal);
    addBufMesh(grp, bTunIn, mats.tunnelIn);
    addBufMesh(grp, bTunGlow, mats.tunnelGlow);
    addBufMesh(grp, bCat, mats.catenary);
    addBufMesh(grp, bPlat, mats.platform);
    addBufMesh(grp, bWall, mats.wallCream);
    addBufMesh(grp, bRoof, mats.roofRed);
    addBufMesh(grp, bGlass, mats.glass);
    Object.keys(bAccent).forEach(function (hex) { addBufMesh(grp, bAccent[hex], getColorMat(hex)); });

    return { group: grp, mx0: mx0, my0: my0, s: s, lastUsed: Date.now() };
  }

  function clearChunks() {
    chunkCache.forEach(function (c) {
      c.group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    });
    chunkCache.clear();
  }

  function buildTrainGroup(kind) {
    ensureMaterials();
    var root = new T.Group(), cars = [];
    var carCount = 6, carLen = kind === "hsr" ? 22 : 18.5, carW = kind === "hsr" ? 3.8 : 3.4, carH = kind === "hsr" ? 4.5 : 4.4;
    for (var i = 0; i < carCount; i++) {
      var cg = new T.Group();
      if (kind === "hsr") {
        var isHead = i === 0 || i === carCount - 1;
        var bLen = isHead ? carLen * 0.80 : carLen - 0.6;
        var body = new T.Mesh(new T.BoxGeometry(bLen, carW, carH), mats.hsrWhite); body.position.z = carH * 0.5 + 0.4; cg.add(body);
        var stripe = new T.Mesh(new T.BoxGeometry(bLen + 0.1, carW + 0.12, 0.68), mats.hsrCyan); stripe.position.z = 1.95; cg.add(stripe);
        var redTrim = new T.Mesh(new T.BoxGeometry(bLen + 0.12, carW + 0.14, 0.34), mats.hsrRed); redTrim.position.z = 1.35; cg.add(redTrim);
        var win = new T.Mesh(new T.BoxGeometry(bLen - 1.4, carW + 0.10, 0.95), mats.hsrWin); win.position.z = 3.25; cg.add(win);
        var roofCap = new T.Mesh(new T.BoxGeometry(bLen - 2.0, carW * 0.62, 0.42), mats.roofDark); roofCap.position.z = carH + 0.55; cg.add(roofCap);
        if (isHead) {
          var dirSign = i === 0 ? 1 : -1;
          var nose = new T.Mesh(new T.BoxGeometry(5.2, carW * 0.82, carH * 0.62), mats.hsrWhite); nose.position.set(dirSign * (bLen * 0.5 + 2.0), 0, 1.85); cg.add(nose);
          var redBand = new T.Mesh(new T.BoxGeometry(5.3, carW * 0.88, 0.48), mats.hsrRed); redBand.position.set(dirSign * (bLen * 0.5 + 2.0), 0, 1.55); cg.add(redBand);
          var noseGlass = new T.Mesh(new T.BoxGeometry(2.4, carW * 0.72, 1.15), mats.cabGlass); noseGlass.position.set(dirSign * (bLen * 0.5 + 0.6), 0, 3.15); cg.add(noseGlass);
          var hl = new T.Mesh(new T.BoxGeometry(0.45, 2.0, 0.55), i === 0 ? mats.headlight : mats.taillight); hl.position.set(dirSign * (bLen * 0.5 + 4.7), 0, 1.65); cg.add(hl);
        }
      } else {
        if (i === 0) {
          var base = new T.Mesh(new T.BoxGeometry(carLen, carW, 1.75), mats.locoBlue); base.position.z = 1.25; cg.add(base);
          var upper = new T.Mesh(new T.BoxGeometry(carLen - 0.3, carW * 0.96, 2.6), mats.locoOrange); upper.position.z = 3.45; cg.add(upper);
          var yband = new T.Mesh(new T.BoxGeometry(carLen + 0.1, carW + 0.12, 0.52), mats.locoYel); yband.position.z = 2.25; cg.add(yband);
          var cabW = new T.Mesh(new T.BoxGeometry(2.6, carW * 0.90, 1.15), mats.winGlow); cabW.position.set(carLen * 0.42, 0, 3.7); cg.add(cabW);
          var locoRoof = new T.Mesh(new T.BoxGeometry(carLen * 0.65, carW * 0.62, 0.48), mats.roofDark); locoRoof.position.z = 4.95; cg.add(locoRoof);
          var hl2 = new T.Mesh(new T.BoxGeometry(0.55, 1.85, 0.65), mats.headlight); hl2.position.set(carLen * 0.5 + 0.2, 0, 2.45); cg.add(hl2);
        } else {
          var cb = new T.Mesh(new T.BoxGeometry(carLen - 0.8, carW, carH - 0.15), mats.coachSilv); cb.position.z = carH * 0.5 + 0.35; cg.add(cb);
          var cRed = new T.Mesh(new T.BoxGeometry(carLen - 0.68, carW + 0.12, 0.72), mats.coachRed); cRed.position.z = 1.75; cg.add(cRed);
          var cWin = new T.Mesh(new T.BoxGeometry(carLen - 1.8, carW + 0.10, 1.02), mats.winGlow); cWin.position.z = 3.15; cg.add(cWin);
          var cRoof = new T.Mesh(new T.BoxGeometry(carLen - 2.6, carW * 0.58, 0.42), mats.roofDark); cRoof.position.z = carH + 0.45; cg.add(cRoof);
          if (i === carCount - 1) {
            var tl = new T.Mesh(new T.BoxGeometry(0.4, 1.8, 0.5), mats.taillight); tl.position.set(-(carLen - 0.8) * 0.5 - 0.15, 0, 2.1); cg.add(tl);
          }
        }
      }
      root.add(cg); cars.push(cg);
    }
    return { root: root, cars: cars, spacing: carLen + 0.8 };
  }

  function renderOne3DTrain(M, tr, cor, wLon, eLon, sLat, nLat) {
    if (!cor) return;
    if (tr.lon < wLon || tr.lon > eLon || tr.lat < sLat || tr.lat > nLat) return;
    if (!tr.mesh) tr.mesh = buildTrainGroup(tr.kind);
    var tmx = mercX(tr.lon), tmy = mercY(tr.lat), tunit = unitAt(tr.lat), ts = 1 / tunit;
    for (var ci = 0; ci < tr.mesh.cars.length; ci++) {
      var cd = tr.dist - tr.dir * ci * tr.mesh.spacing;
      var sp = sampleCorridor(cor, Math.max(0, Math.min(cor.totalM, cd)), tr.dir);
      var car = tr.mesh.cars[ci];
      car.position.set((mercX(sp.lon) - tmx) * tunit, -(mercY(sp.lat) - tmy) * tunit, sp.z);
      car.rotation.set(0, 0, sp.heading);
    }
    cam3d.projectionMatrix.fromArray(mulProjLocal(M, tmx, tmy, ts));
    lightScene.add(tr.mesh.root);
    renderer3d.render(lightScene, cam3d);
    lightScene.remove(tr.mesh.root);
  }

  function createCustom3DLayer() {
    return {
      id: LAYER_3D,
      type: "custom",
      renderingMode: "3d",
      onAdd: function (m, gl) {
        if (!renderer3d || renderer3d.getContext() !== gl) {
          renderer3d = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
          renderer3d.autoClear = false;
        }
        if (!cam3d) cam3d = new T.Camera();
        if (!lightScene) {
          lightScene = new T.Scene();
          var hemi = new T.HemisphereLight(0xeef6ff, 0x263242, 0.88); hemi.position.set(0, 0, 1);
          var sun = new T.DirectionalLight(0xffffff, 0.72); sun.position.set(0.45, -0.55, 0.8);
          lightScene.add(hemi, sun);
        }
      },
      render: function (gl, args) {
        if (!visible || !on3d || !D || !T || !renderer3d) return;
        if (map.getZoom() < ZOOM_3D) return;
        var M = args && args.defaultProjectionData ? args.defaultProjectionData.mainMatrix : args;
        if (!M) return;

        var b = map.getBounds();
        var gx0 = Math.floor(b.getWest() / CHUNK_DEG), gx1 = Math.floor(b.getEast() / CHUNK_DEG);
        var gy0 = Math.floor(b.getSouth() / CHUNK_DEG), gy1 = Math.floor(b.getNorth() / CHUNK_DEG);
        if ((gx1 - gx0 + 1) * (gy1 - gy0 + 1) > 36) {
          var c = map.getCenter(), cgx = Math.floor(c.lng / CHUNK_DEG), cgy = Math.floor(c.lat / CHUNK_DEG);
          gx0 = cgx - 2; gx1 = cgx + 2; gy0 = cgy - 2; gy1 = cgy + 2;
        }

        renderer3d.resetState();
        renderer3d.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);

        var now = Date.now();
        for (var gx = gx0; gx <= gx1; gx++) {
          for (var gy = gy0; gy <= gy1; gy++) {
            var ck = gx + "," + gy;
            if (!chunkIndex[ck]) continue;
            var ch = chunkCache.get(ck);
            if (!ch) { ch = buildChunk(ck); if (!ch) continue; chunkCache.set(ck, ch); }
            ch.lastUsed = now;
            cam3d.projectionMatrix.fromArray(mulProjLocal(M, ch.mx0, ch.my0, ch.s));
            lightScene.add(ch.group);
            renderer3d.render(lightScene, cam3d);
            lightScene.remove(ch.group);
          }
        }

        if (chunkCache.size > MAX_CHUNKS) {
          var arr = [];
          chunkCache.forEach(function (v, k) { arr.push([k, v.lastUsed]); });
          arr.sort(function (a, b) { return a[1] - b[1]; });
          for (var ei = 0; ei < arr.length - MAX_CHUNKS; ei++) {
            var old = chunkCache.get(arr[ei][0]);
            if (old) old.group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
            chunkCache.delete(arr[ei][0]);
          }
        }

        if (trainsOn) {
          var wLon = b.getWest() - 0.05, eLon = b.getEast() + 0.05, sLat = b.getSouth() - 0.05, nLat = b.getNorth() + 0.05;
          for (var ti = 0; ti < scheduleTrains.length; ti++) {
            var tr = scheduleTrains[ti];
            if (!tr.active || !activeLines[tr.line]) continue;
            renderOne3DTrain(M, tr, corridors[tr.cid], wLon, eLon, sLat, nLat);
          }
          if (previewTrain && activeLines[previewTrain.line]) {
            renderOne3DTrain(M, previewTrain, corridors[previewTrain.cid], wLon, eLon, sLat, nLat);
          }
        }
        renderer3d.resetState();
      }
    };
  }
  /* ================================================================ 2D MAPLIBRE LAYERS + LIVE TIMETABLE */
  function buildTrackGeoJSON() {
    var feats = [];
    for (var i = 0; i < decodedWays.length; i++) {
      var w = decodedWays[i];
      if (!activeLines[w.line]) continue;
      feats.push({
        type: "Feature",
        geometry: { type: "LineString", coordinates: w.pts },
        properties: {
          l: w.line,
          c: w.col,
          br: (w.flags & 1) ? 1 : 0,
          tn: (w.flags & 2) ? 1 : 0,
          hsr: w.line === "H" ? 1 : 0,
          prop: (w.flags & 64) ? 1 : 0,
          nm: w.nm
        }
      });
    }
    return { type: "FeatureCollection", features: feats };
  }

  function buildStationGeoJSON() {
    var feats = [];
    for (var i = 0; i < (D && D.S ? D.S.length : 0); i++) {
      var s = D.S[i];
      if (!activeLines[s[2]]) continue;
      feats.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [s[0], s[1]] },
        properties: {
          i: i, l: s[2], c: (LINE_MAP[s[2]] || {}).color || "#22C55E",
          tier: s[3], nm: s[4], en: s[5] || ""
        }
      });
    }
    return { type: "FeatureCollection", features: feats };
  }

  function buildTrainsGeoJSON() {
    var feats = [];
    if (trainsOn) {
      for (var i = 0; i < scheduleTrains.length; i++) {
        var tr = scheduleTrains[i];
        if (!tr.active || !activeLines[tr.line]) continue;
        feats.push({
          type: "Feature",
          geometry: { type: "Point", coordinates: [tr.lon, tr.lat] },
          properties: {
            no: tr.no, nm: tr.name, sub: tr.sub,
            c: tr.kind === "hsr" ? "#06B6D4" : "#F97316",
            hsr: tr.kind === "hsr" ? 1 : 0, demo: tr.isDemo ? 1 : 0
          }
        });
      }
    }
    return { type: "FeatureCollection", features: feats };
  }

  function addLayers() {
    if (!map || !D) return;
    var vis = visible ? "visible" : "none";
    var light = document.documentElement.getAttribute("data-theme") === "light";
    var beforeSym = map.getLayer("lmk-icons") ? "lmk-icons" : undefined;

    if (!map.getSource("srt-tracks-src")) map.addSource("srt-tracks-src", { type: "geojson", data: buildTrackGeoJSON() });
    if (!map.getSource("srt-stns-src"))   map.addSource("srt-stns-src",   { type: "geojson", data: buildStationGeoJSON() });
    if (!map.getSource("srt-trains-src")) map.addSource("srt-trains-src", { type: "geojson", data: buildTrainsGeoJSON() });

    if (!map.getLayer("srt-glow")) {
      map.addLayer({
        id: "srt-glow", type: "line", source: "srt-tracks-src",
        filter: ["==", ["get", "prop"], 0],
        layout: { visibility: vis, "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "c"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 4.5, 10, 7, 13, 10],
          "line-blur": 4,
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.34, 12, 0.26, 13.5, 0.08]
        }
      }, beforeSym);
    }
    if (!map.getLayer("srt-line")) {
      map.addLayer({
        id: "srt-line", type: "line", source: "srt-tracks-src",
        filter: ["all", ["==", ["get", "hsr"], 0], ["==", ["get", "prop"], 0], ["==", ["get", "tn"], 0]],
        layout: { visibility: vis, "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "c"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.8, 9, 2.9, 12, 3.8, 14, 1.8],
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.94, 12.2, 0.85, 13.8, 0.22]
        }
      }, beforeSym);
    }
    if (!map.getLayer("srt-hsr-dash")) {
      map.addLayer({
        id: "srt-hsr-dash", type: "line", source: "srt-tracks-src",
        filter: ["==", ["get", "hsr"], 1],
        layout: { visibility: vis, "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "c"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 2.3, 10, 3.6, 13.5, 2.2],
          "line-dasharray": [2.4, 1.4],
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.96, 12.5, 0.88, 14, 0.3]
        }
      }, beforeSym);
    }
    if (!map.getLayer("srt-prop-dash")) {
      map.addLayer({
        id: "srt-prop-dash", type: "line", source: "srt-tracks-src",
        filter: ["all", ["==", ["get", "prop"], 1], ["==", ["get", "hsr"], 0]],
        layout: { visibility: vis, "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "c"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.6, 10, 3.2, 13.5, 2.2],
          "line-dasharray": [2.0, 1.6],
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.85, 12.5, 0.85, 14, 0.3]
        }
      }, beforeSym);
    }
    if (!map.getLayer("srt-bridge-2d")) {
      map.addLayer({
        id: "srt-bridge-2d", type: "line", source: "srt-tracks-src",
        filter: ["all", ["==", ["get", "br"], 1], ["==", ["get", "hsr"], 0], ["==", ["get", "prop"], 0]],
        layout: { visibility: vis, "line-cap": "butt" },
        paint: {
          "line-color": "#FDE047",
          "line-width": ["interpolate", ["linear"], ["zoom"], 9, 3.0, 12, 5.0, 14, 2.0],
          "line-opacity": ["interpolate", ["linear"], ["zoom"], 8, 0, 9.5, 0.78, 12.5, 0.6, 13.6, 0.1]
        }
      }, beforeSym);
    }
    if (!map.getLayer("srt-tunnel-2d")) {
      map.addLayer({
        id: "srt-tunnel-2d", type: "line", source: "srt-tracks-src",
        filter: ["==", ["get", "tn"], 1],
        layout: { visibility: vis },
        paint: {
          "line-color": ["get", "c"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 7, 2.6, 12, 4.2],
          "line-dasharray": [1.5, 1.5],
          "line-opacity": 0.9
        }
      }, beforeSym);
    }
    if (!map.getLayer("srt-st-major")) {
      map.addLayer({
        id: "srt-st-major", type: "circle", source: "srt-stns-src",
        minzoom: 5, filter: [">=", ["get", "tier"], 3],
        layout: { visibility: vis },
        paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 4.3, 12, 7.2], "circle-color": ["get", "c"], "circle-stroke-color": "#FFFFFF", "circle-stroke-width": 1.8 }
      }, beforeSym);
    }
    if (!map.getLayer("srt-st-minor")) {
      map.addLayer({
        id: "srt-st-minor", type: "circle", source: "srt-stns-src",
        minzoom: 9.5, filter: ["<", ["get", "tier"], 3],
        layout: { visibility: vis },
        paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 9.5, 2.5, 13, 4.8], "circle-color": ["get", "c"], "circle-stroke-color": light ? "#FFFFFF" : "#0F172A", "circle-stroke-width": 1.3 }
      }, beforeSym);
    }
    if (!map.getLayer("srt-st-lbl-major")) {
      map.addLayer({
        id: "srt-st-lbl-major", type: "symbol", source: "srt-stns-src",
        minzoom: 5.5, filter: [">=", ["get", "tier"], 3],
        layout: { visibility: vis, "text-field": ["get", "nm"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-anchor": "top", "text-offset": [0, 0.75], "text-optional": true },
        paint: { "text-color": light ? "#0F172A" : "#F8FAFC", "text-halo-color": light ? "rgba(255,255,255,0.95)" : "rgba(15,23,42,0.92)", "text-halo-width": 1.6 }
      }, beforeSym);
    }
    if (!map.getLayer("srt-st-lbl-minor")) {
      map.addLayer({
        id: "srt-st-lbl-minor", type: "symbol", source: "srt-stns-src",
        minzoom: 11.2, filter: ["<", ["get", "tier"], 3],
        layout: { visibility: vis, "text-field": ["get", "nm"], "text-font": ["Noto Sans Bold"], "text-size": 10, "text-anchor": "top", "text-offset": [0, 0.7], "text-optional": true },
        paint: { "text-color": light ? "#334155" : "#CBD5E1", "text-halo-color": light ? "rgba(255,255,255,0.95)" : "rgba(15,23,42,0.92)", "text-halo-width": 1.4 }
      }, beforeSym);
    }
    if (!map.getLayer("srt-trains-halo")) {
      map.addLayer({
        id: "srt-trains-halo", type: "circle", source: "srt-trains-src", maxzoom: 12.6,
        layout: { visibility: vis },
        paint: { "circle-radius": 11, "circle-color": ["get", "c"], "circle-opacity": 0.28, "circle-blur": 0.6 }
      }, beforeSym);
    }
    if (!map.getLayer("srt-trains-dot")) {
      map.addLayer({
        id: "srt-trains-dot", type: "circle", source: "srt-trains-src", maxzoom: 12.6,
        layout: { visibility: vis },
        paint: { "circle-radius": 5.5, "circle-color": ["get", "c"], "circle-stroke-color": "#FFFFFF", "circle-stroke-width": 2 }
      }, beforeSym);
    }
    if (!map.getLayer("srt-trains-lbl")) {
      map.addLayer({
        id: "srt-trains-lbl", type: "symbol", source: "srt-trains-src", maxzoom: 12.6,
        layout: { visibility: vis, "text-field": ["get", "nm"], "text-font": ["Noto Sans Bold"], "text-size": 10.2, "text-anchor": "bottom", "text-offset": [0, -0.8], "text-allow-overlap": false },
        paint: { "text-color": "#FEF08A", "text-halo-color": "rgba(15,23,42,0.92)", "text-halo-width": 1.6 }
      }, beforeSym);
    }
    if (T && visible && on3d && !map.getLayer(LAYER_3D)) {
      var before3d = map.getLayer("city-buildings-3d") ? "city-buildings-3d" : beforeSym;
      try { map.addLayer(createCustom3DLayer(), before3d); } catch (e) { console.warn("srt 3d add:", e); }
    }
  }

  function refreshSources() {
    if (!map || !D) return;
    if (map.getSource("srt-tracks-src")) map.getSource("srt-tracks-src").setData(buildTrackGeoJSON());
    if (map.getSource("srt-stns-src"))   map.getSource("srt-stns-src").setData(buildStationGeoJSON());
    if (map.getSource("srt-trains-src")) map.getSource("srt-trains-src").setData(buildTrainsGeoJSON());
    clearChunks();
    if (map) map.triggerRepaint();
  }

  function syncVisibility() {
    if (!map) return;
    var vis = visible ? "visible" : "none";
    LAYERS_2D.forEach(function (id) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", vis);
    });
    if (visible && on3d && T) {
      if (!map.getLayer(LAYER_3D)) addLayers();
    } else if (map.getLayer(LAYER_3D)) {
      try { map.removeLayer(LAYER_3D); } catch (e) {}
    }
    if (visible && trainsOn) startAnim(); else stopAnim();
    if (map) map.triggerRepaint();
  }

  function tickTrains() {
    if (!visible || !trainsOn || !map) return;
    var now = performance.now();
    var dt = lastTick ? Math.min(0.15, (now - lastTick) / 1000) : 0.033;
    lastTick = now;

    if (timeScale > 1) simOffsetMin += ((timeScale - 1) * dt) / 60;
    var simMin = getSimThaiMin();
    updateTimetablePositions(simMin);

    if (previewTrain) {
      if (now > previewTrain.expiresAt) {
        previewTrain = null;
      } else {
        var pcor = corridors[previewTrain.cid];
        if (pcor) {
          var pmps = (previewTrain.spd * 1000 / 3600) * 0.85;
          previewTrain.dist += previewTrain.dir * pmps * dt;
          if (previewTrain.dist >= pcor.totalM - 30) { previewTrain.dist = pcor.totalM - 30; previewTrain.dir = -1; }
          else if (previewTrain.dist <= 140) { previewTrain.dist = 140; previewTrain.dir = 1; }
          var psp = sampleCorridor(pcor, previewTrain.dist, previewTrain.dir);
          previewTrain.lon = psp.lon; previewTrain.lat = psp.lat; previewTrain.z = psp.z; previewTrain.heading = psp.heading;
        }
      }
    }

    var z = map.getZoom();
    if (z < 12.8 && (now - lastGeoTick) >= 220 && map.getSource("srt-trains-src")) {
      lastGeoTick = now;
      map.getSource("srt-trains-src").setData(buildTrainsGeoJSON());
    }
    if ((now - lastUiTick) >= 1000) {
      lastUiTick = now;
      var clk = $("#srtClockTxt");
      if (clk) {
        var actN = 0;
        for (var i = 0; i < scheduleTrains.length; i++) if (scheduleTrains[i].active && activeLines[scheduleTrains[i].line]) actN++;
        clk.textContent = "เวลาไทย " + fmtClockSec(simMin) + " น. · วิ่งอยู่ " + actN + " ขบวน";
      }
    }
    if (followNo) {
      var ftr = findTrain(followNo);
      if (ftr && ftr.active && !map.isMoving()) map.jumpTo({ center: [ftr.lon, ftr.lat] });
    }
    if (z >= ZOOM_3D && on3d) map.triggerRepaint();
    animTimer = requestAnimationFrame(tickTrains);
  }

  function startAnim() { if (animTimer) return; lastTick = performance.now(); animTimer = requestAnimationFrame(tickTrains); }
  function stopAnim() { if (animTimer) { cancelAnimationFrame(animTimer); animTimer = null; } }
  function findTrain(no) {
    for (var i = 0; i < scheduleTrains.length; i++) if (scheduleTrains[i].no === String(no)) return scheduleTrains[i];
    return null;
  }

  function openTrainPopup(tr) {
    if (!tr || !map) return;
    if (popup) popup.remove();
    var ln = LINE_MAP[tr.line] || { name: tr.line, color: "#F97316" };
    var schedTxt = tr.isDemo ? "ขบวนจำลองอนาคต (250 กม./ชม.)" : ("ตาราง รฟท.: " + fmtMin(tr.dep) + " – " + fmtMin(tr.arr) + " น.");
    var segTxt = tr.prevStop && tr.nextStop ? ("ผ่าน <b>" + esc(tr.prevStop) + "</b> → ถัดไป <b>" + esc(tr.nextStop) + "</b>" + (!tr.isDemo ? (" (~" + fmtMin(tr.etaMin) + " น.)") : "")) : "";
    var liveLink = !tr.isDemo
      ? '<a target="_blank" rel="noopener" href="' + srtLiveUrl(tr.no) + '" style="flex:1;text-align:center;padding:5px 8px;border-radius:7px;background:#0284C7;color:#fff;font-size:11px;font-weight:700;text-decoration:none;">เช็กดีเลย์สด รฟท. ↗</a>'
      : '';
    popup = new maplibregl.Popup({ closeButton: true, maxWidth: "305px" })
      .setLngLat([tr.lon, tr.lat])
      .setHTML(
        '<div style="font-family:Noto Sans Thai,sans-serif;font-size:12px;line-height:1.5;color:#0F172A;">' +
        '<div style="display:flex;align-items:center;gap:6px;margin-bottom:2px;"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + ln.color + '"></span><b style="font-size:13.5px;">' + esc(tr.name) + '</b></div>' +
        '<div style="font-size:11px;color:#475569;margin-bottom:4px;">' + esc(tr.sub) + '</div>' +
        '<div style="font-size:11px;background:#F1F5F9;border-radius:7px;padding:5px 7px;margin-bottom:7px;">' +
        '<div>' + schedTxt + '</div>' + (segTxt ? '<div style="margin-top:2px;color:#0F172A;">' + segTxt + '</div>' : '') + '</div>' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
        '<button type="button" id="srtPopFollow" style="flex:1;padding:5px 8px;border-radius:7px;border:0;background:#F97316;color:#fff;font:inherit;font-size:11px;font-weight:700;cursor:pointer;">ตามขบวน 3D</button>' +
        liveLink + '</div></div>'
      ).addTo(map);
    var btn = document.getElementById("srtPopFollow");
    if (btn) btn.addEventListener("click", function () { followTrain(tr.no); });
  }

  function bindHandlers() {
    if (handlersBound || !map) return;
    handlersBound = true;
    map.on("dragstart", function () { if (followNo) { followNo = null; renderPanel(); } });
    var onStnClick = function (e) {
      var f = e.features && e.features[0];
      if (!f) return;
      var p = f.properties, c = f.geometry.coordinates;
      var ln = LINE_MAP[p.l] || { name: p.l, color: "#22C55E" };
      var tierTxt = p.l === "U" ? "รถไฟฟ้าสายใหม่" : p.l === "H" ? "สถานีความเร็วสูง" : (p.tier >= 3 ? "ชุมทาง / สถานีหลัก" : p.tier === 2 ? "สถานีรถไฟ" : "ป้ายหยุดรถ");
      if (popup) popup.remove();
      popup = new maplibregl.Popup({ closeButton: true, maxWidth: "280px" })
        .setLngLat(c)
        .setHTML(
          '<div style="font-family:Noto Sans Thai,sans-serif;font-size:12px;line-height:1.5;color:#0F172A;">' +
          '<div style="font-weight:800;font-size:13.5px;margin-bottom:2px;">' + esc(p.nm) + '</div>' +
          (p.en ? '<div style="font-size:11px;color:#64748B;margin-bottom:4px;">' + esc(p.en) + '</div>' : '') +
          '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + ln.color + '"></span><b>' + esc(ln.name) + '</b> · ' + tierTxt + '</div>' +
          '<div style="display:flex;gap:6px;align-items:center;">' +
          '<button type="button" id="srtPopZoom3d" style="flex:1;padding:4px 8px;border-radius:7px;border:0;background:#0F172A;color:#fff;font:inherit;font-size:11px;font-weight:700;cursor:pointer;">ซูมดูสถานี 3D</button>' +
          '<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + c[1] + ',' + c[0] + '" style="font-size:11px;font-weight:700;color:#0284C7;text-decoration:none;">Maps →</a></div></div>'
        ).addTo(map);
      var btn = document.getElementById("srtPopZoom3d");
      if (btn) btn.addEventListener("click", function () { map.flyTo({ center: c, zoom: 16.0, pitch: 58, bearing: 20, duration: 1400 }); });
    };
    map.on("click", "srt-st-major", onStnClick);
    map.on("click", "srt-st-minor", onStnClick);
    map.on("click", "srt-trains-dot", function (e) {
      var f = e.features && e.features[0];
      if (!f) return;
      var tr = findTrain(f.properties.no);
      if (tr) openTrainPopup(tr);
    });
    ["srt-st-major", "srt-st-minor", "srt-trains-dot"].forEach(function (id) {
      map.on("mouseenter", id, function () { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", id, function () { map.getCanvas().style.cursor = ""; });
    });
  }

  function flySpot(spotId) {
    var sp = null;
    for (var i = 0; i < SPOTS.length; i++) if (SPOTS[i].id === spotId) { sp = SPOTS[i]; break; }
    if (!sp || !map) return;
    followNo = null;
    if (!on3d) { on3d = true; syncVisibility(); }
    if (!trainsOn) { trainsOn = true; syncVisibility(); }
    spawnPreviewAtSpot(sp);
    renderPanel();
    map.flyTo({ center: [sp.lon, sp.lat], zoom: sp.zoom, pitch: sp.pitch, bearing: sp.bearing, duration: 1600 });
  }

  function followTrain(no) {
    var tr = findTrain(no);
    if (!tr || !tr.active || !map) return;
    if (followNo === tr.no) { followNo = null; renderPanel(); return; }
    followNo = tr.no;
    previewTrain = null;
    if (!on3d) { on3d = true; syncVisibility(); }
    if (!trainsOn) { trainsOn = true; syncVisibility(); }
    renderPanel();
    map.flyTo({ center: [tr.lon, tr.lat], zoom: 16.1, pitch: 60, bearing: 28, duration: 1200 });
  }
  /* ================================================================ FLOATING CONTROL PANEL UI */
  var CSS = [
    "#srtPanel{position:absolute;right:14px;top:92px;z-index:42;width:min(324px,calc(100vw - 28px));max-height:calc(100% - 165px);display:none;flex-direction:column;",
    "  border-radius:14px;background:rgba(15,23,42,.93);border:1px solid rgba(56,189,248,.24);box-shadow:0 16px 40px rgba(0,0,0,.48);",
    "  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);color:#E2E8F0;font:12px/1.45 'Noto Sans Thai',sans-serif;overflow:hidden}",
    "#srtPanel.open{display:flex}#srtPanel.min .srt-body{display:none}",
    "#srtReopen{position:absolute;right:14px;top:92px;z-index:42;display:none;align-items:center;gap:6px;padding:7px 11px;border-radius:999px;",
    "  background:rgba(15,23,42,.9);border:1px solid rgba(56,189,248,.32);box-shadow:0 10px 26px rgba(0,0,0,.42);",
    "  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#E2E8F0;font:700 12px/1 'Noto Sans Thai',sans-serif;cursor:pointer}",
    "#srtReopen.open{display:inline-flex}#srtReopen:hover{border-color:#F97316;color:#FDBA74}",
    "#srtReopen .mdico{width:14px;height:14px;color:#F97316}",
    "html[data-theme='light'] #srtReopen{background:rgba(255,255,255,.94);border-color:rgba(15,23,42,.16);color:#0F172A;box-shadow:0 8px 22px rgba(15,23,42,.15)}",
    "html[data-theme='light'] #srtPanel{background:rgba(255,255,255,.95);border-color:rgba(15,23,42,.14);color:#0F172A;box-shadow:0 14px 36px rgba(15,23,42,.16)}",
    ".srt-hd{display:flex;align-items:center;gap:6px;padding:9px 11px;border-bottom:1px solid rgba(255,255,255,.1);font-weight:800;font-size:13px}",
    "html[data-theme='light'] .srt-hd{border-bottom-color:rgba(15,23,42,.1)}",
    ".srt-hd .mdico{width:15px;height:15px;color:#F97316}",
    ".srt-hd-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".srt-ib{width:24px;height:24px;border-radius:7px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:inherit;cursor:pointer;display:grid;place-items:center;font-size:15px;line-height:1}",
    "html[data-theme='light'] .srt-ib{border-color:rgba(15,23,42,.14);background:rgba(15,23,42,.04)}",
    ".srt-body{padding:10px 11px 11px;overflow-y:auto;display:flex;flex-direction:column;gap:9px}",
    ".srt-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;text-align:center}",
    ".srt-sum>div{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:9px;padding:5px 4px}",
    "html[data-theme='light'] .srt-sum>div{background:rgba(15,23,42,.04);border-color:rgba(15,23,42,.08)}",
    ".srt-sum b{display:block;font-size:13.5px;font-weight:900;color:#38BDF8}.srt-sum small{font-size:9.5px;opacity:.72}",
    "html[data-theme='light'] .srt-sum b{color:#0284C7}",
    ".srt-clk{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border-radius:9px;background:rgba(14,165,233,.12);border:1px solid rgba(56,189,248,.24);font-size:10.5px;font-weight:700}",
    ".srt-spds{display:flex;gap:3px}",
    ".srt-spd{padding:2px 6px;border-radius:6px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:10px;font-weight:800;cursor:pointer}",
    ".srt-spd.on{background:#38BDF8;border-color:#38BDF8;color:#04131E}",
    ".srt-k{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;opacity:.72;margin-bottom:4px}",
    ".srt-togs{display:grid;grid-template-columns:1fr 1fr;gap:5px}",
    ".srt-btn{padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;transition:all .15s}",
    ".srt-btn:hover{border-color:#38BDF8;color:#38BDF8}",
    ".srt-btn.on{background:#0EA5E9;border-color:#0EA5E9;color:#04131E}",
    ".srt-btn.primary{background:linear-gradient(135deg,#F97316,#EF4444);border-color:#F97316;color:#fff}",
    "html[data-theme='light'] .srt-btn{background:rgba(15,23,42,.04);border-color:rgba(15,23,42,.14)}",
    "html[data-theme='light'] .srt-btn.on{background:#0284C7;border-color:#0284C7;color:#fff}",
    ".srt-lines{display:flex;flex-wrap:wrap;gap:4px}",
    ".srt-lchip{display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border-radius:999px;font:inherit;font-size:10.5px;font-weight:700;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:inherit;cursor:pointer}",
    ".srt-lchip.off{opacity:.36}.srt-dot{width:7px;height:7px;border-radius:50%;flex:none}",
    "html[data-theme='light'] .srt-lchip{border-color:rgba(15,23,42,.14);background:rgba(15,23,42,.04)}",
    ".srt-spots{display:grid;grid-template-columns:1fr 1fr;gap:5px}",
    ".srt-spot{text-align:left;padding:5px 7px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:inherit;font:inherit;cursor:pointer;transition:all .14s}",
    ".srt-spot:hover{border-color:#F97316;background:rgba(249,115,22,.14)}",
    ".srt-spot b{display:block;font-size:10.8px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".srt-spot small{display:block;font-size:9.2px;opacity:.68;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "html[data-theme='light'] .srt-spot{background:rgba(15,23,42,.035);border-color:rgba(15,23,42,.12)}",
    ".srt-tr-list{max-height:175px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding-right:2px}",
    ".srt-tr-row{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:5px 6px;border-radius:8px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.06);font-size:10.5px}",
    "html[data-theme='light'] .srt-tr-row{background:rgba(15,23,42,.035);border-color:rgba(15,23,42,.08)}",
    ".srt-tr-acts{display:flex;gap:3px;flex:none}",
    ".srt-tr-btn{padding:3px 6px;border-radius:6px;border:1px solid rgba(249,115,22,.45);background:rgba(249,115,22,.16);color:#FDBA74;font:inherit;font-size:9.8px;font-weight:700;cursor:pointer;white-space:nowrap;text-decoration:none}",
    ".srt-tr-btn.on{background:#F97316;color:#fff;border-color:#F97316}",
    ".srt-tr-btn.live{border-color:rgba(56,189,248,.45);background:rgba(14,165,233,.16);color:#7DD3FC}",
    "html[data-theme='light'] .srt-tr-btn{color:#C2410C}",
    "html[data-theme='light'] .srt-tr-btn.live{color:#0369A1}",
    ".srt-src{font-size:9.5px;opacity:.62;line-height:1.4;margin:0}"
  ].join("");

  function renderPanel() {
    var p = $("#srtPanel"), ro = $("#srtReopen");
    if (ro) ro.classList.toggle("open", visible && !panelOpen);
    if (!p) return;
    p.classList.toggle("open", visible && panelOpen);
    var body = p.querySelector(".srt-body");
    if (!body) return;
    if (!D) {
      body.innerHTML = '<div style="padding:10px 0;opacity:.78;">' + (loadErr ? ("โหลดข้อมูลไม่สำเร็จ: " + esc(loadErr)) : "กำลังโหลดโครงข่ายทางรถไฟทั่วไทย & ฉาก 3 มิติ…") + '</div>';
      return;
    }
    var m = D.meta || {};
    var simMin = getSimThaiMin();
    var actList = scheduleTrains.filter(function (t) { return t.active && activeLines[t.line]; });

    var h = '<div class="srt-sum">' +
      '<div><b>' + fmt(m.totalKm) + '</b><small>กม. รางทั้งหมด</small></div>' +
      '<div><b>' + fmt(m.stations) + '</b><small>สถานี/ป้ายหยุดรถ</small></div>' +
      '<div><b>' + fmt(m.bridges) + ' / ' + fmt(m.tunnels) + '</b><small>สะพาน / อุโมงค์</small></div></div>';

    h += '<div class="srt-clk">' +
      '<span id="srtClockTxt">เวลาไทย ' + fmtClockSec(simMin) + ' น. · วิ่งอยู่ ' + actList.length + ' ขบวน</span>' +
      '<div class="srt-spds">' +
      [1, 15, 60].map(function (sp) {
        return '<button type="button" class="srt-spd' + (timeScale === sp ? ' on' : '') + '" data-spd="' + sp + '">' + sp + '×</button>';
      }).join("") +
      (simOffsetMin !== 0 ? '<button type="button" class="srt-spd" data-a="resetclk" title="กลับเวลาจริง">สด</button>' : '') +
      '</div></div>';

    h += '<div class="srt-togs">' +
      '<button type="button" class="srt-btn' + (on3d ? ' on' : '') + '" data-a="t3d">' + ico("layers") + ' ราง/สถานี 3D</button>' +
      '<button type="button" class="srt-btn' + (trainsOn ? ' on' : '') + '" data-a="trains">' + ico("train-front") + ' ขบวนตามตาราง</button></div>';

    h += '<div><div class="srt-k">เลือกสายรถไฟ & รถไฟฟ้าสายใหม่ (OSM จริง)</div><div class="srt-lines">' +
      LINES.map(function (l) {
        var km = (m.km && m.km[l.id]) || 0;
        return '<button type="button" class="srt-lchip' + (activeLines[l.id] ? '' : ' off') + '" data-line="' + l.id + '">' +
          '<span class="srt-dot" style="background:' + l.color + '"></span>' + esc(l.name) + ' <span style="opacity:.6">' + fmt(km) + '</span></button>';
      }).join("") + '</div></div>';

    h += '<div><div class="srt-k">วาร์ปดูจุดไฮไลต์ 3 มิติ (8 จุด)</div><div class="srt-spots">' +
      SPOTS.map(function (sp) {
        return '<button type="button" class="srt-spot" data-spot="' + sp.id + '"><b>' + esc(sp.name) + '</b><small>' + esc(sp.sub) + '</small></button>';
      }).join("") + '</div></div>';

    h += '<div><div class="srt-k">ขบวนที่กำลังวิ่งตามตาราง รฟท. (' + actList.length + ' ขบวน)</div><div class="srt-tr-list">' +
      actList.slice(0, 18).map(function (t) {
        var on = followNo === t.no;
        var lnCol = (LINE_MAP[t.line] || {}).color || "#F97316";
        var subLine = t.prevStop && t.nextStop ? (esc(t.prevStop) + " → " + esc(t.nextStop)) : esc(t.sub);
        var timeBadge = t.isDemo ? "จำลองอนาคต" : (fmtMin(t.dep) + "–" + fmtMin(t.arr));
        var liveBtn = !t.isDemo
          ? '<a class="srt-tr-btn live" target="_blank" rel="noopener" href="' + srtLiveUrl(t.no) + '" title="เปิดเช็กดีเลย์สดบนเว็บ รฟท.">เช็กสด ↗</a>'
          : '';
        return '<div class="srt-tr-row">' +
          '<div style="min-width:0;flex:1;">' +
          '<div style="display:flex;align-items:center;gap:4px;"><span class="srt-dot" style="background:' + lnCol + '"></span><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(t.name) + '</b></div>' +
          '<div style="font-size:9.3px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + subLine + ' · ' + timeBadge + '</div></div>' +
          '<div class="srt-tr-acts">' +
          '<button type="button" class="srt-tr-btn' + (on ? ' on' : '') + '" data-follow="' + esc(t.no) + '">' + (on ? 'กำลังตาม' : 'ตาม 3D') + '</button>' +
          liveBtn + '</div></div>';
      }).join("") + '</div></div>';

    h += '<button type="button" class="srt-btn primary" data-a="country">' + ico("map") + ' ดูโครงข่ายรถไฟทั่วประเทศไทย</button>';
    h += '<p class="srt-src">แนวราง รฟท. · ไฮสปีดเชื่อม 3 สนามบิน · รถไฟฟ้าสายใหม่ (ส้ม/ม่วงใต้/แดง/น้ำตาล/เทา/เงิน): © OpenStreetMap (ODbL) · ตำแหน่งขบวนคำนวณจากตารางกำหนดเวลาจริง รฟท. ตามเวลาไทย (UTC+7) กด “เช็กสด ↗” เพื่อดูดีเลย์จริงที่เว็บ รฟท.</p>';
    body.innerHTML = h;
  }

  function buildUI() {
    if (uiBuilt) return;
    uiBuilt = true;
    var menu = $("#leftMenu"), stage = $(".stage") || document.body;
    if (menu && !$("#btnSrtToggle")) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "menu-btn"; b.id = "btnSrtToggle";
      b.title = "เปิด/ปิดชั้นทางรถไฟทั่วประเทศ 3 มิติ + รถไฟฟ้าสายใหม่ & ไฮสปีด 3 สนามบิน + ตารางเดินรถจริง รฟท.";
      b.innerHTML = '<span>' + ico("train-front") + '</span><span class="label-text"> รถไฟทั่วไทย 3D</span>';
      b.addEventListener("click", function () { setVisible(!visible); });
      menu.appendChild(b);
    }
    if (!$("#srtPanel")) {
      var st = document.createElement("style");
      st.textContent = CSS;
      document.head.appendChild(st);
      var p = document.createElement("div");
      p.id = "srtPanel"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "ทางรถไฟทั่วประเทศ 3 มิติ");
      p.innerHTML = '<div class="srt-hd">' + ico("train-front") + '<span class="srt-hd-t">รถไฟทั่วไทย 3D</span>' +
        '<button type="button" class="srt-ib" data-a="min" title="ย่อ/ขยาย">–</button>' +
        '<button type="button" class="srt-ib" data-a="close" title="ซ่อนหน้าต่าง (ปิดชั้นได้ที่เมนูชั้นข้อมูล)">×</button></div><div class="srt-body"></div>';
      if (lsGet(LS_MIN) === "1") p.classList.add("min");
      stage.appendChild(p);
      if (!$("#srtReopen")) {
        var ro = document.createElement("button");
        ro.type = "button"; ro.id = "srtReopen";
        ro.title = "เปิดหน้าต่างควบคุมรถไฟทั่วไทย 3D";
        ro.innerHTML = ico("train-front") + '<span>รถไฟทั่วไทย 3D</span>';
        ro.addEventListener("click", function () { panelOpen = true; renderPanel(); });
        stage.appendChild(ro);
      }
      p.addEventListener("click", function (e) {
        var a = e.target.closest("[data-a]");
        if (a) {
          var act = a.dataset.a;
          if (act === "close") { panelOpen = false; renderPanel(); return; }
          if (act === "min") { var m = !p.classList.contains("min"); p.classList.toggle("min", m); lsSet(LS_MIN, m ? "1" : "0"); return; }
          if (act === "t3d") { on3d = !on3d; syncVisibility(); renderPanel(); return; }
          if (act === "trains") { trainsOn = !trainsOn; if (!trainsOn) followNo = null; syncVisibility(); renderPanel(); return; }
          if (act === "resetclk") { timeScale = 1; simOffsetMin = 0; updateTimetablePositions(getSimThaiMin()); refreshSources(); renderPanel(); return; }
          if (act === "country") { followNo = null; previewTrain = null; renderPanel(); map.fitBounds([[97.3, 5.6], [105.7, 20.5]], { padding: 48, pitch: 0, bearing: 0, duration: 1500 }); return; }
        }
        var spd = e.target.closest("[data-spd]");
        if (spd) { timeScale = Number(spd.dataset.spd) || 1; renderPanel(); return; }
        var lc = e.target.closest("[data-line]");
        if (lc) { var id = lc.dataset.line; activeLines[id] = !activeLines[id]; refreshSources(); renderPanel(); return; }
        var sp = e.target.closest("[data-spot]");
        if (sp) { flySpot(sp.dataset.spot); return; }
        var fl = e.target.closest("[data-follow]");
        if (fl) { followTrain(fl.dataset.follow); return; }
      });
    }
  }

  function ensureLoaded() {
    if (loading) return loading;
    loading = Promise.all([
      window.BKK_SRT_DATA ? Promise.resolve() : loadScript(DATA_URL),
      window.BKK_3D && window.BKK_3D.ensure ? window.BKK_3D.ensure() : Promise.resolve()
    ]).then(function () {
      D = window.BKK_SRT_DATA;
      T = window.THREE || (window.BKK_3D && window.BKK_3D.THREE && window.BKK_3D.THREE());
      if (!D) throw new Error("BKK_SRT_DATA missing");
      prepareData();
    }).catch(function (e) {
      loadErr = e.message || String(e);
      loading = null;
      console.warn("bkk-srt:", e);
    });
    return loading;
  }

  function setVisible(v) {
    visible = !!v;
    if (visible) panelOpen = true;
    lsSet(LS_KEY, visible ? "1" : "0");
    var btn = $("#btnSrtToggle");
    if (btn) btn.classList.toggle("active", visible);
    if (!visible) {
      followNo = null;
      previewTrain = null;
      if (popup) { popup.remove(); popup = null; }
      syncVisibility();
      renderPanel();
      return;
    }
    renderPanel();
    ensureLoaded().then(function () {
      if (!visible) return;
      addLayers();
      bindHandlers();
      syncVisibility();
      renderPanel();
    });
  }

  function mount(m) {
    map = m;
    buildUI();
    if (lsGet(LS_KEY) === "1" && !visible) { setVisible(true); return; }
    if (!visible || !D) return;
    addLayers();
    syncVisibility();
  }

  window.BKK_SRT = {
    mount: mount,
    setVisible: setVisible,
    flySpot: flySpot,
    followTrain: followTrain,
    isVisible: function () { return visible; },
    debug: function () {
      var act = 0;
      for (var i = 0; i < scheduleTrains.length; i++) if (scheduleTrains[i].active) act++;
      return {
        visible: visible, panelOpen: panelOpen, loaded: !!D, on3d: on3d, trainsOn: trainsOn,
        followNo: followNo, timeScale: timeScale, thaiTime: fmtClockSec(getSimThaiMin()),
        ways: decodedWays.length, stations: D ? D.S.length : 0,
        scheduledTotal: scheduleTrains.length, activeNow: act, chunksBuilt: chunkCache.size
      };
    }
  };
})();