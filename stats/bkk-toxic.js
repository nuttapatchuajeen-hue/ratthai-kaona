/**
 * bkk-toxic.js
 * ชั้น "สารพิษในแม่น้ำ" ของ bkk-city.html (หมวดภัยพิบัติ & สิ่งแวดล้อม)
 *  1) จุดตรวจของกรมควบคุมมลพิษ — สารหนูในน้ำ/ตะกอนดิน แม่น้ำกก สาย รวก โขง (เชียงใหม่–เชียงราย) และสาละวิน (แม่ฮ่องสอน)
 *     ทุกครั้งตั้งแต่ มี.ค. 2568 · ป้ายสี่เหลี่ยม ×N = กี่เท่าของมาตรฐาน · เส้นแม่น้ำเรืองสีตามค่าของจุดตรวจใกล้สุด · แถบเลื่อนดูย้อนหลังทีละครั้ง
 *  2) สัตว์น้ำ "กินได้ไหม" — คำแนะนำของกรมประมง/รัฐบาล + ผลคัดกรองสุขภาพของกรมควบคุมโรค
 *  3) จุดปนเปื้อนโลหะหนักเรื้อรังทั่วประเทศ (ห้วยคลิตี้ เหมืองทองเลย แม่ตาว ร่อนพิบูลย์ กากแคดเมียม เหมืองชาตรี)
 *  4) สถานีวัดคุณภาพน้ำอัตโนมัติทั่วประเทศ (สด — thaiwater.net, ไม่ได้วัดโลหะหนัก) ผ่าน /api/thaiwater?wq=1 · สำรอง: ต้นทางเปิด CORS
 *
 * ข้อมูล: bkk-toxic-data.js (window.BKK_TOXIC_DATA) จาก _geo/build-bkk-toxic.js — ถอดด้วยมือจาก PDF ภาพสแกนของ คพ. ทุกค่าอ้างตาราง/หน้า
 *   ค่าติดลบ = "ต่ำกว่า" (เช่น -0.01 = "<0.010") · null = ไม่ได้เก็บครั้งนั้น
 * จุดตรวจ/จุดปนเปื้อนเป็นหมุด DOM (maplibregl.Marker) → ฟอนต์ไทยของหน้าใช้ได้ และซ่อนป้ายที่ทับกันเอง (declutter) ตอนจบการเลื่อนแผนที่
 * EN: คำแปลอยู่ใน i18n/en/bkkcity.js (+ รูปแบบตัวเลข/หน่วยใน "p") — js/i18n.js แปลทีละ text node แบบเทียบทั้งก้อน
 *   จึงห่อค่าข้อมูลที่ต่อกับข้อความอื่นด้วย <span> ให้เป็น node ของตัวเอง · เพิ่ม/แก้ข้อความไทยตรงนี้ → เพิ่มคำแปลที่ bkkcity.js ด้วย
 */
(function () {
  "use strict";

  var DATA_URL = "bkk-toxic-data.js";
  var REMOTE = "https://ratthai-kaona.vercel.app";
  var TW_WQ = "https://api-v3.thaiwater.net/api/v1/thaiwater30/analyst/waterquality_load";
  var LS_KEY = "bkk-tox-on", LS_MIN = "bkk-tox-min", LS_SUB = "bkk-tox-sub", LS_MET = "bkk-tox-met";
  var TH_BOUNDS = [[97.3, 5.6], [105.7, 20.5]];
  var PIN_ROOM = 34; // ระยะ offset ป๊อปอัป (16) + ครึ่งความสูงหมุด (~18)
  var MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  var PAL = { w: ["#22c55e", "#facc15", "#f97316", "#dc2626"], s: ["#22c55e", "#facc15", "#dc2626"] };
  var VERDICT = {
    w: ["ผ่านมาตรฐาน", "เกินมาตรฐาน 1–2 เท่า", "เกินมาตรฐาน 2–5 เท่า", "เกินมาตรฐานมากกว่า 5 เท่า"],
    s: ["ปลอดภัยต่อสัตว์หน้าดิน", "เกินระดับปลอดภัย", "อันตรายรุนแรงต่อสัตว์หน้าดิน"]
  };
  var LEG = { w: ["≤ 0.01 ผ่าน", "×1–2", "×2–5", "> ×5"], s: ["≤ 10 ปลอดภัย", "10–33 เกินระดับปลอดภัย", "> 33 อันตรายรุนแรง"] };
  var UNIT = { w: "มก./ล.", pb: "มก./ล.", s: "มก./กก." };
  // ระยะ (กม.) ที่ยังให้สีเส้นแม่น้ำตามจุดตรวจใกล้สุด — ไกลกว่านี้เป็นเส้นประเทา "ไม่มีจุดตรวจใกล้ในครั้งนี้"
  var DMAX = { kok: 18, mekong: 18, salween: 14, sai: 8, ruak: 10, fang: 8, moei: 7, yuam: 8 };
  // สีป้ายธาตุ/กล่องคำแนะนำ: โทนเข้มพอให้ตัวหนังสือขาวอ่านได้ (คอนทราสต์ ≥ 4.5:1)
  var EL = { Pb: ["ตะกั่ว", 82, "#64748b"], Cd: ["แคดเมียม", 48, "#b45309"], As: ["สารหนู", 33, "#9333ea"], Mn: ["แมงกานีส", 25, "#db2777"], Zn: ["สังกะสี", 30, "#0e7490"], CN: ["ไซยาไนด์", 0, "#0f766e"] };
  var FISH_C = ["#15803d", "#4d7c0f", "#c2410c", "#dc2626"], FISH_I = ["check", "check", "triangle-alert", "ban"];
  // ออกซิเจนละลายน้ำ (DO) ตามมาตรฐานคุณภาพน้ำผิวดิน: ประเภท 2 ≥ 6 · ประเภท 3 ≥ 4 · ประเภท 4 ≥ 2
  var DO_C = [[6, "#22c55e", "ดี"], [4, "#facc15", "พอใช้"], [2, "#f97316", "เสื่อมโทรม"], [-1, "#dc2626", "เสื่อมโทรมมาก"]];

  var map = null, D = null, byId = {}, visible = false, uiBuilt = false, bound = false, loading = null;
  var popup = null, popKind = null, play = null;
  var metric = "w", steps = [], si = 0, cur = [];
  var sub = { st: 1, hs: 1, wq: 0 }, secOpen = { fish: 1 };
  var stMk = [], hsMk = [], wqRows = null, wqAt = 0, wqState = "", wqLoading = null;

  function $(s) { return document.querySelector(s); }
  function ico(n) { return '<svg class="mdico"><use href="#i-' + n + '"></use></svg>'; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function km(a, b, c, d) {
    var x = (c - a) * Math.PI / 180 * Math.cos((b + d) / 2 * Math.PI / 180), y = (d - b) * Math.PI / 180;
    return 6371 * Math.sqrt(x * x + y * y);
  }
  function thDate(iso) {   // "2026-10-30" → "ต.ค. 69"
    var p = String(iso || "").split("-");
    return p.length < 2 ? "" : MON[+p[1] - 1] + " " + String((+p[0] + 543) % 100);
  }
  function thDay(iso) {    // → "29 พ.ย. 2569"
    var p = String(iso || "").split("-");
    return p.length < 3 ? String(iso || "") : (+p[2]) + " " + MON[+p[1] - 1] + " " + (+p[0] + 543);
  }
  function thDT(dt) {      // "2026-12-03 21:20" (thaiwater) → "3 ธ.ค. 2569 21:20 น."
    var s = String(dt || ""), t = s.slice(11, 16);
    if (!/^\d{4}-\d\d-\d\d/.test(s)) return s;
    return thDay(s.slice(0, 10)) + (/^\d\d:\d\d$/.test(t) ? " " + t + " น." : "");
  }
  function fmtV(v, m) {
    if (v == null) return "–";
    var a = Math.abs(v), s = m === "s" ? (a >= 100 ? String(Math.round(a)) : String(Math.round(a * 10) / 10)) : a.toFixed(3);
    return (v < 0 ? "<" : "") + s;
  }
  function fmtNum(v) { return Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-US") : String(+v.toFixed(Math.abs(v) >= 1 ? 1 : 4)); }
  // สีตัวหนังสือบนป้ายสี: เขียว/เหลือง/ส้มสว่าง → ตัวเข้ม · แดง → ตัวขาว
  function fg(c) { return c === "#dc2626" ? "#fff" : "#1f2937"; }
  function clickable(el, label, fn) {
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    if (label) { el.title = label; el.setAttribute("aria-label", label); }
    el.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); kbOpen = true; fn(); kbOpen = false; } });
  }
  var kbOpen = false;   // เปิดป๊อปอัปด้วยคีย์บอร์ด → ย้ายโฟกัสเข้าป๊อปอัป (แตะ/คลิกไม่ย้าย ไม่งั้นวงโฟกัสขึ้นที่ปุ่ม × ทุกครั้ง)

  function addIcons() {
    var sp = document.getElementById("mdico-sprite");
    if (!sp) return;
    var NS = "http://www.w3.org/2000/svg";
    var add = function (id, body) {
      if (document.getElementById("i-" + id)) return;
      var s = document.createElementNS(NS, "symbol");
      s.setAttribute("id", "i-" + id); s.setAttribute("viewBox", "0 0 24 24");
      s.innerHTML = body;
      sp.appendChild(s);
    };
    add("flask-conical", '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>');
    add("droplets", '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>');
    add("layers", '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>');
    add("play", '<polygon points="6 3 20 12 6 21 6 3"/>');
    add("pause", '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>');
    add("map-pin", '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>');
    add("map", '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>');
    add("fish", '<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/><path d="M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4"/><path d="m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98"/>');
    add("check", '<path d="M20 6 9 17l-5-5"/>');
    add("ban", '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>');
    add("triangle-alert", '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>');
    add("heart-pulse", '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>');
    add("factory", '<path d="M12 16h.01"/><path d="M16 16h.01"/><path d="M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z"/><path d="M8 16h.01"/>');
    add("file-text", '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>');
    add("info", '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>');
    add("minus", '<path d="M5 12h14"/>');
  }

  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src; s.async = true; s.onload = ok; s.onerror = function () { bad(new Error("load " + src)); };
      document.head.appendChild(s);
    });
  }
  function apiList(name) {
    var h = location.hostname, local = h === "localhost" || h === "127.0.0.1" || h === "ratthai-kaona.vercel.app";
    return local ? ["/api/" + name, REMOTE + "/api/" + name] : [REMOTE + "/api/" + name];
  }
  function getJSON(urls) {
    var i = 0;
    var next = function (err) {
      if (i >= urls.length) return Promise.reject(err || new Error("no source"));
      var u = urls[i++];
      return fetch(u, { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).catch(next);
    };
    return next();
  }
  function ensureData() {
    if (!loading) loading = (window.BKK_TOXIC_DATA ? Promise.resolve() : loadScript(DATA_URL)).then(function () {
      D = window.BKK_TOXIC_DATA;
      if (!D) throw new Error("no data");
      byId = {};
      D.stations.forEach(function (s) { byId[s.id] = s; });
    }).catch(function (e) { loading = null; throw e; });
    return loading;
  }

  /* ================================================================ ค่า ระดับ และรอบเวลา */
  function lvOf(v, m, st, ri) {
    if (v == null) return -1;
    if (m === "s" && st && st.so && st.so[String(ri + 1)] != null) return st.so[String(ri + 1)];   // ช่องที่ คพ. ระบายสีแดงทั้งที่พิมพ์ 33
    if (v < 0) return 0;
    if (m === "w") return v <= 0.01 ? 0 : v <= 0.02 ? 1 : v <= 0.05 ? 2 : 3;
    return v <= 10 ? 0 : v <= 33 ? 1 : 2;
  }
  function pillText(v, m, lv) {
    if (lv <= 0) return m === "w" ? "ผ่าน" : "ปลอดภัย";
    var x = Math.abs(v) / (m === "w" ? D.std.w : D.std.sSafe);
    return "×" + (x >= 10 ? Math.round(x) : x.toFixed(1));
  }
  function valAt(st, m, ri) { var a = st[m]; return a && ri >= 0 && ri < a.length ? a[ri] : null; }
  function curVal(st) { return valAt(st, metric, cur[st.p]); }

  // แถบเลื่อน = ทุกครั้งของทั้ง 2 โครงการเรียงตามวันเก็บเสร็จ · แต่ละโครงการแสดง "ครั้งล่าสุด ณ วันนั้น"
  function buildSteps() {
    var keep = steps.length && steps[si] ? steps[si].end : null;
    steps = [];
    D.programs.forEach(function (P, pi) {
      P[metric].rounds.forEach(function (r, ri) { steps.push({ pi: pi, ri: ri, start: r[2], end: r[3] }); });
    });
    steps.sort(function (a, b) { return a.end < b.end ? -1 : a.end > b.end ? 1 : a.pi - b.pi; });
    si = steps.length - 1;
    if (keep) {
      var f = -1;
      for (var i = 0; i < steps.length; i++) if (steps[i].end <= keep) f = i;
      si = f >= 0 ? f : 0;
    }
    calcCur();
  }
  function calcCur() {
    var d = steps[si] ? steps[si].end : "";
    cur = D.programs.map(function (P) {
      var rs = P[metric].rounds, k = -1;
      for (var i = 0; i < rs.length; i++) if (rs[i][3] <= d) k = i;
      return k;
    });
  }
  function setStep(i) {
    si = Math.max(0, Math.min(steps.length - 1, i));
    calcCur();
    refresh();
  }
  function stopPlay() { if (play) togglePlay(); }
  function togglePlay() {
    if (play) { clearInterval(play); play = null; }
    else {
      if (si >= steps.length - 1) setStep(0);
      play = setInterval(function () {
        if (!visible || si >= steps.length - 1) { togglePlay(); return; }
        setStep(si + 1);
      }, 1100);   // setInterval ไม่ใช่ rAF — แท็บพื้นหลัง/พรีวิวยังเดินได้
    }
    var b = $("#toxPanel .tx-play");
    if (b) b.innerHTML = ico(play ? "pause" : "play");
  }

  /* ================================================================ เส้นแม่น้ำ (สีตามจุดตรวจใกล้สุดที่มีค่าในครั้งนั้น) */
  function lineGeo() {
    var f = [];
    if (!D || !sub.st) return { type: "FeatureCollection", features: f };
    var push = function (coords, key) {
      var st = key ? byId[key] : null, lv = st ? lvOf(curVal(st), metric, st, cur[st.p]) : -1;
      f.push({ type: "Feature", geometry: { type: "LineString", coordinates: coords }, properties: { c: lv >= 0 ? PAL[metric][lv] : "#94a3b8", n: lv >= 0 ? 0 : 1 } });
    };
    Object.keys(D.lines).forEach(function (k) {
      var sts = D.stations.filter(function (s) { return s.r === k && s.ll && curVal(s) != null; }), dmax = DMAX[k] || 8;
      D.lines[k].forEach(function (flat) {
        var run = null, runKey = null, prev = null;
        for (var i = 0; i + 1 < flat.length; i += 2) {
          var p = [flat[i], flat[i + 1]], best = null, bd = 1e9;
          for (var j = 0; j < sts.length; j++) {
            var d = km(p[0], p[1], sts[j].ll[0], sts[j].ll[1]);
            if (d < bd) { bd = d; best = sts[j]; }
          }
          var key = best && bd <= dmax ? best.id : "";
          if (run && key === runKey) run.push(p);
          else {
            if (run && run.length > 1) push(run, runKey);
            run = prev ? [prev, p] : [p];
            runKey = key;
          }
          prev = p;
        }
        if (run && run.length > 1) push(run, runKey);
      });
    });
    return { type: "FeatureCollection", features: f };
  }

  /* ================================================================ สถานีวัดคุณภาพน้ำอัตโนมัติ (สด) */
  function ageH(dt, now) {
    var t = Date.parse(String(dt || "").slice(0, 16).replace(" ", "T") + ":00+07:00");
    return isFinite(t) ? (now - t) / 36e5 : Infinity;
  }
  function doClass(v) {
    if (v == null) return null;
    for (var i = 0; i < DO_C.length; i++) if (v >= DO_C[i][0]) return DO_C[i];
    return DO_C[DO_C.length - 1];
  }
  function num(v, d) { var n = typeof v === "string" ? parseFloat(v) : v; return typeof n === "number" && isFinite(n) ? +n.toFixed(d) : null; }
  function thn(o) { return (o && (o.th || o.en) || "").trim(); }
  // ย่อ JSON ต้นทาง (~3.6 MB) ให้เหลือแถวเดียวกับที่ /api/thaiwater?wq=1 ส่ง
  function compactWQ(j) {
    var list = (j && j.data && j.data.data) || [], out = [];
    list.forEach(function (x) {
      var s = x.waterquality_station || {}, lat = num(s.waterquality_station_lat, 5), lon = num(s.waterquality_station_long, 5);
      if (lat == null || lon == null) return;
      out.push([lat, lon, thn(s.waterquality_station_name), s.river_name || "", thn(s.amphoe_name), thn(s.province_name), x.waterquality_datetime || "",
        num(x.waterquality_do, 2), num(x.waterquality_ph, 2), num(x.waterquality_temp, 1), num(x.waterquality_turbid, 1), num(x.waterquality_salinity, 2),
        num(x.waterquality_conductivity, 0), num(x.waterquality_tds, 0), num(x.waterquality_chlorophyll, 2), (x.waterquality_status || "").trim(), thn(s.agency_shortname)]);
    });
    return out;
  }
  function loadWQ() {
    if (wqLoading) return wqLoading;
    if (wqRows && Date.now() - wqAt < 15 * 60000) return Promise.resolve(wqRows);
    wqState = "load";
    renderLive();
    var urls = apiList("thaiwater").map(function (u) { return u + "?wq=1"; });
    wqLoading = getJSON(urls).then(function (j) {
      if (!j || !Array.isArray(j.wq)) throw new Error("no wq");   // เว็บที่ยังไม่ได้ deploy โหมด wq ส่งข้อมูลระดับน้ำมาแทน
      return j.wq;
    }).catch(function () {
      return fetch(TW_WQ, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).then(compactWQ);
    }).then(function (rows) {
      wqRows = rows; wqAt = Date.now(); wqState = "ok"; wqLoading = null;
      if (map && map.getSource("tox-wq")) map.getSource("tox-wq").setData(wqGeo());
      renderLive();
      return rows;
    }).catch(function (e) {
      console.warn("toxic wq:", e);
      wqState = "err"; wqLoading = null;
      renderLive();
    });
    return wqLoading;
  }
  function wqGeo() {
    var f = [];
    if (wqRows && sub.wq) {
      var now = Date.now();
      wqRows.forEach(function (r, i) {
        var a = ageH(r[6], now);
        if (!(a <= 24 * 30)) return;   // ไม่ส่งค่ามาเกิน 30 วัน = ไม่แสดง
        var dc = r[7] > 0 ? doClass(r[7]) : null;   // DO = 0 พบบ่อย (~10 สถานี) = เซนเซอร์ไม่ได้วัด ไม่ใช่น้ำไร้ออกซิเจน → สีเทา
        f.push({ type: "Feature", geometry: { type: "Point", coordinates: [r[1], r[0]] }, properties: { i: i, c: dc ? dc[1] : "#94a3b8", old: a > 72 ? 1 : 0 } });
      });
    }
    return { type: "FeatureCollection", features: f };
  }
  function wqHTML(r) {
    var dc = r[7] > 0 ? doClass(r[7]) : null, rows = [];
    if (r[7] > 0) rows.push(["ออกซิเจนละลายน้ำ (DO)", r[7] + " มก./ล." + (dc ? " — " + dc[2] : "")]);
    else if (r[7] === 0) rows.push(["ออกซิเจนละลายน้ำ (DO)", "ส่งค่า 0 — น่าจะเป็นเซนเซอร์ไม่ได้วัด"]);
    if (r[8] != null) rows.push(["ความเป็นกรด-ด่าง (pH)", r[8]]);
    if (r[9] != null) rows.push(["อุณหภูมิน้ำ", r[9] + " °C"]);
    if (r[10] != null) rows.push(["ความขุ่น", r[10] + " NTU"]);
    if (r[11] != null) rows.push(["ความเค็ม", r[11] + " ก./ล."]);
    if (r[12] != null) rows.push(["การนำไฟฟ้า", r[12] + " µS/cm"]);
    if (r[13] != null) rows.push(["ของแข็งละลายน้ำ (TDS)", r[13] + " มก./ล."]);
    var where = [r[3], r[4] && "อ." + r[4], r[5] && "จ." + r[5]].filter(Boolean).join(" · ");
    return '<div class="tx-pop"><div class="tx-ph"><span class="tx-wqd" style="--c:' + (dc ? dc[1] : "#94a3b8") + '"></span><div><b>' + esc(r[2]) + '</b><small>' + esc(where) + '</small></div></div>' +
      (rows.length ? '<table class="tx-tb">' + rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join("") + '</table>' : '<p class="tx-note">สถานีนี้ไม่ได้ส่งค่าตรวจวัดล่าสุด</p>') +
      '<p class="tx-note">วัดเมื่อ <span>' + esc(thDT(r[6])) + '</span>' + (r[15] ? ' · สถานะในระบบ: ' + esc(r[15]) : '') + '<br>สถานีอัตโนมัติวัดคุณภาพน้ำทั่วไป — <b>ไม่ได้วัดสารหนูหรือโลหะหนัก</b></p>' +
      '<p class="tx-src">ข้อมูล: ' + esc(r[16] || "") + ' ผ่าน<a href="https://www.thaiwater.net" target="_blank" rel="noopener">คลังข้อมูลน้ำแห่งชาติ (thaiwater.net)</a></p></div>';
  }

  /* ================================================================ ชั้น GL (เส้นแม่น้ำ + สถานีสด) */
  function baseLabelId() {
    var ls = (map.getStyle() && map.getStyle().layers) || [];
    for (var i = 0; i < ls.length; i++) if (ls[i].type === "symbol" && ls[i].source === "openmaptiles") return ls[i].id;
    return undefined;
  }
  var RV_LAYERS = ["tox-rv-glow", "tox-rv-nd", "tox-rv"];
  function addLayers() {
    if (!map || !map.getStyle() || !D) return;
    var bf = baseLabelId();
    if (map.getSource("tox-rv")) map.getSource("tox-rv").setData(lineGeo());
    else map.addSource("tox-rv", { type: "geojson", data: lineGeo() });
    var Z = function (a) { return ["interpolate", ["linear"], ["zoom"]].concat(a); };
    if (!map.getLayer("tox-rv-glow")) map.addLayer({
      id: "tox-rv-glow", type: "line", source: "tox-rv", filter: ["==", ["get", "n"], 0],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ["get", "c"], "line-opacity": 0.5, "line-width": Z([5, 5, 8, 10, 11, 18, 14, 30]), "line-blur": Z([5, 3, 8, 7, 11, 12, 14, 18]) }
    }, bf);
    if (!map.getLayer("tox-rv-nd")) map.addLayer({
      id: "tox-rv-nd", type: "line", source: "tox-rv", filter: ["==", ["get", "n"], 1],
      layout: { "line-join": "round" },
      paint: { "line-color": "#94a3b8", "line-opacity": 0.8, "line-width": Z([5, 1, 9, 1.8, 13, 3]), "line-dasharray": [2, 2] }
    }, bf);
    if (!map.getLayer("tox-rv")) map.addLayer({
      id: "tox-rv", type: "line", source: "tox-rv", filter: ["==", ["get", "n"], 0],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ["get", "c"], "line-opacity": 0.95, "line-width": Z([5, 1.4, 8, 2.6, 11, 4, 14, 7]) }
    }, bf);
    if (map.getSource("tox-wq")) map.getSource("tox-wq").setData(wqGeo());
    else map.addSource("tox-wq", { type: "geojson", data: wqGeo() });
    if (!map.getLayer("tox-wq")) map.addLayer({
      id: "tox-wq", type: "circle", source: "tox-wq",
      paint: {
        "circle-color": ["get", "c"], "circle-radius": Z([5, 4, 9, 6.5, 13, 9]),
        "circle-opacity": ["case", ["==", ["get", "old"], 1], 0.45, 0.95],
        "circle-stroke-color": "#fff", "circle-stroke-width": 1.4, "circle-stroke-opacity": ["case", ["==", ["get", "old"], 1], 0.45, 1]
      }
    });
    syncVis();
    bindHandlers();
  }
  function syncVis() {
    if (!map) return;
    RV_LAYERS.forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", visible && sub.st ? "visible" : "none"); });
    if (map.getLayer("tox-wq")) map.setLayoutProperty("tox-wq", "visibility", visible && sub.wq ? "visible" : "none");
  }
  function bindHandlers() {
    if (bound) return;
    bound = true;
    map.on("click", function (e) {
      if (!visible || !sub.wq || !wqRows || !map.getLayer("tox-wq")) return;
      var p = e.point, fs = map.queryRenderedFeatures([[p.x - 6, p.y - 6], [p.x + 6, p.y + 6]], { layers: ["tox-wq"] });
      if (!fs.length) return;
      var r = wqRows[fs[0].properties.i];
      if (r) openPop([r[1], r[0]], wqHTML(r), { t: "wq" });
    });
    var hov = false;
    map.on("mousemove", function (e) {
      if (!visible || !sub.wq || !map.getLayer("tox-wq")) { if (hov) { hov = false; map.getCanvas().style.cursor = ""; } return; }
      var h = map.queryRenderedFeatures([[e.point.x - 5, e.point.y - 5], [e.point.x + 5, e.point.y + 5]], { layers: ["tox-wq"] }).length > 0;
      if (h !== hov) { hov = h; map.getCanvas().style.cursor = h ? "pointer" : ""; }
    });
    map.on("zoom", zoomCls);
    map.on("moveend", function () { if (visible) declutter(); });
  }
  function zoomCls() {
    if (map) map.getContainer().classList.toggle("tx-zhs", map.getZoom() >= 6.2);
  }

  /* ================================================================ หมุด DOM: จุดตรวจ + จุดปนเปื้อน */
  function hsTile(h) {
    var p = h.pollutants[0], e = EL[p] || [p, 0, "#64748b"];
    return '<span class="tx-hs" style="--c:' + e[2] + '">' + (e[1] ? '<i>' + e[1] + '</i>' : '') + '<b>' + esc(p) + '</b>' +
      (h.pollutants.length > 1 ? '<em>+' + (h.pollutants.length - 1) + '</em>' : '') + '</span>';
  }
  function buildMarkers() {
    if (stMk.length || hsMk.length || !D) return;
    D.stations.forEach(function (st) {
      if (!st.ll) return;
      var el = document.createElement("div"), inner = document.createElement("div");
      el.className = "tx-mk";
      inner.className = "tx-st";
      el.appendChild(inner);
      clickable(el, "", function () { openStation(st); });
      stMk.push({ st: st, el: el, inner: inner, m: new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat(st.ll), on: false, lv: -1, v: 0, t: "" });
    });
    D.hotspots.forEach(function (h) {
      var el = document.createElement("div");
      el.className = "tx-mk tx-hsmk";
      el.style.zIndex = "9";   // เหนือป้ายจุดตรวจ แต่ใต้หมุด/ป๊อปอัป/แถบเครื่องมือของหน้า (ดู declutter)
      el.innerHTML = hsTile(h) + '<span class="tx-hs-l">' + esc(h.name) + '</span>';
      clickable(el, h.name + " — " + h.headline, function () { openHotspot(h, false); });
      hsMk.push({ h: h, el: el, m: new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([h.lon, h.lat]), on: false });
    });
  }
  function updateMarkers() {
    stMk.forEach(function (k) {
      var v = D ? curVal(k.st) : null, show = visible && !!sub.st && v != null;
      if (show) {
        var lv = lvOf(v, metric, k.st, cur[k.st.p]), c = PAL[metric][lv], t = pillText(v, metric, lv);
        k.lv = lv; k.v = v; k.t = t;
        k.inner.textContent = t;
        k.inner.style.setProperty("--c", c);
        k.inner.style.setProperty("--f", fg(c));
        k.inner.className = "tx-st lv" + lv + (k.st.trib ? " trib" : "") + (lv > 0 && lv === PAL[metric].length - 1 ? " hi" : "");
        k.el.title = k.st.id + " · " + D.rivers[k.st.r] + " — " + fmtV(v, metric) + " " + UNIT[metric] + " (" + VERDICT[metric][lv] + ")";
        k.el.setAttribute("aria-label", k.el.title);
        if (!k.on) { k.m.addTo(map); k.on = true; }
      } else if (k.on) { k.m.remove(); k.on = false; }
    });
    hsMk.forEach(function (k) {
      var show = visible && !!sub.hs;
      if (show && !k.on) { k.m.addTo(map); k.on = true; }
      else if (!show && k.on) { k.m.remove(); k.on = false; }
    });
    declutter();
  }
  // ป้าย ×N ที่ทับกันบนจอ → ตัวที่ค่าต่ำกว่าย่อเหลือสี่เหลี่ยมสีเล็ก ๆ (ชี้ค้างดูค่า/แตะเปิดป๊อปอัปได้เหมือนเดิม)
  function declutter() {
    if (!map || !visible) return;
    var low = map.getZoom() < 7.4, placed = [];
    stMk.filter(function (k) { return k.on; })
      .sort(function (a, b) { return b.lv - a.lv || Math.abs(b.v) - Math.abs(a.v); })
      .forEach(function (k) {
        var small = low;
        if (!small) {
          var p = map.project(k.st.ll), w = 14 + 6.4 * k.t.length, h = k.st.trib ? 17 : 20;
          var b = [p.x - w / 2 - 1, p.y - h / 2 - 1, p.x + w / 2 + 1, p.y + h / 2 + 1];
          small = placed.some(function (q) { return b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]; });
          if (!small) placed.push(b);
        }
        k.inner.classList.toggle("sm", small);
        // #map ไม่มี z-index (ไม่เป็น stacking context) → ค่านี้แข่งกับ UI ทั้งหน้า: หมุดแลนด์มาร์ก 12 · ป๊อปอัป 13 · แถบเครื่องมือ 22 · แผง 40+
        // จึงต้องอยู่ในช่วง 1–9 ไม่งั้นป้ายลอยทับแถบเครื่องมือ
        k.el.style.zIndex = String(1 + Math.max(0, k.lv) * 2 + (small ? 0 : 1));
      });
  }

  /* ================================================================ กราฟแท่ง SVG */
  function bars(o) {
    var W = 272, H = o.H || 96, pl = 32, pr = 6, pt = 8, pb = 18, n = o.vals.length, cw = W - pl - pr, ch = H - pt - pb, base = pt + ch;
    var mx = 0;
    o.vals.forEach(function (v) { if (v != null && Math.abs(v) > mx) mx = Math.abs(v); });
    o.th.forEach(function (t) { if (t.v * 1.25 > mx) mx = t.v * 1.25; });
    if (!(mx > 0)) mx = 1;
    var y = function (v) { return pt + ch * (1 - v / mx); }, bw = cw / n;
    var s = '<svg class="tx-ch" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.aria || "กราฟ") + '">' +
      '<line x1="' + pl + '" y1="' + base + '" x2="' + (W - pr) + '" y2="' + base + '" class="tx-axl"/>' +
      '<text x="' + (pl - 4) + '" y="' + (pt + 6) + '" text-anchor="end" class="tx-ax">' + esc(o.fmt(mx)) + '</text>' +
      '<text x="' + (pl - 4) + '" y="' + base + '" text-anchor="end" class="tx-ax">0</text>';
    o.vals.forEach(function (v, i) {
      if (v == null) return;
      var x = pl + i * bw + bw * 0.14, w = Math.max(1.5, bw * 0.72), yy = v < 0 ? base - 2 : Math.min(y(v), base - 1.5);
      s += '<rect x="' + x.toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (base - yy).toFixed(1) + '" rx="1" fill="' + o.color(v, i) + '"' +
        (i === o.ci ? ' class="tx-cur"' : '') + '><title>' + esc(o.tip(v, i)) + '</title></rect>';
    });
    var lastY = -99;
    o.th.forEach(function (t) {
      var yy = y(t.v);
      s += '<line x1="' + pl + '" y1="' + yy.toFixed(1) + '" x2="' + (W - pr) + '" y2="' + yy.toFixed(1) + '" class="tx-thl"/>';
      if (Math.abs(yy - lastY) >= 10) { s += '<text x="' + (W - pr - 2) + '" y="' + (yy - 3).toFixed(1) + '" text-anchor="end" class="tx-ax tx-axt">' + esc(t.l) + '</text>'; lastY = yy; }
    });
    if (o.ci >= 0 && o.ci < n) { var cx = pl + o.ci * bw + bw / 2; s += '<path d="M' + cx.toFixed(1) + ' ' + (base + 2) + 'l-3.5 5h7z" class="tx-tri"/>'; }
    s += '<text x="' + pl + '" y="' + (H - 2) + '" class="tx-ax">' + esc(o.x0 || "") + '</text>' +
      '<text x="' + (W - pr) + '" y="' + (H - 2) + '" text-anchor="end" class="tx-ax">' + esc(o.x1 || "") + '</text>';
    return s + '</svg>';
  }
  function stChart(st, key, ri, H) {   // key: w | s | pb
    var R = D.programs[st.p][key === "pb" ? "w" : key].rounds;
    return bars({
      vals: st[key], ci: ri, H: H, aria: "ค่าทุกครั้งที่เก็บตัวอย่าง",
      th: key === "w" ? [{ v: D.std.w, l: "มาตรฐาน 0.01" }] : key === "pb" ? [{ v: D.std.pb, l: "มาตรฐาน 0.05" }] :
        [{ v: D.std.sSevere, l: "อันตรายรุนแรง 33" }, { v: D.std.sSafe, l: "ปลอดภัย 10" }],
      fmt: function (v) { return key === "s" ? String(Math.round(v)) : v >= 0.1 ? v.toFixed(2) : v.toFixed(3); },
      color: function (v, i) {
        if (key === "pb") return v > D.std.pb ? "#dc2626" : "#22c55e";
        return PAL[key][Math.max(0, lvOf(v, key, st, i))];
      },
      tip: function (v, i) { var r = R[i] || []; return "ครั้งที่ " + r[0] + " (" + r[1] + "): " + fmtV(v, key) + " " + UNIT[key]; },
      x0: thDate(R[0] && R[0][2]), x1: thDate(R[R.length - 1] && R[R.length - 1][3])
    });
  }
  function hsChart(se) {
    return bars({
      vals: se.values, ci: se.values.length - 1, H: 84, aria: se.label,
      th: [{ v: se.limit, l: se.limitLabel }],
      fmt: fmtNum,
      color: function (v) { return v > se.limit ? "#dc2626" : "#22c55e"; },
      tip: function (v, i) { return "ปี " + se.years[i] + ": " + fmtNum(v) + " " + se.unit; },
      x0: String(se.years[0]), x1: String(se.years[se.years.length - 1])
    });
  }

  /* ================================================================ ป๊อปอัป */
  function noteKey(st, m) {
    if (st.p === 1) return st.trib ? "saltrib" : "salween";
    if (m === "w") return st.trib ? "trib" : st.r;
    return st.r === "kok" ? "kok" : null;
  }
  function stationHTML(st) {
    var m = metric, P = D.programs[st.p], R = P[m], ri = cur[st.p], v = valAt(st, m, ri), lv = lvOf(v, m, st, ri);
    var c = lv >= 0 ? PAL[m][lv] : "#94a3b8";
    var h = '<div class="tx-pop"><div class="tx-ph"><span class="tx-st" style="--c:' + c + ';--f:' + fg(c) + '">' + esc(lv >= 0 ? pillText(v, m, lv) : "–") + '</span>' +
      '<div><b>' + esc(st.id + " · " + D.rivers[st.r]) + '</b><small><span>' + esc(st.place) + '</span> · จ.' + esc(st.prov) + '</small></div></div>';
    var what = m === "w" ? "สารหนูในน้ำ" : "สารหนูในตะกอนดิน";
    if (ri >= 0) {
      var rr = R.rounds[ri];
      h += '<div class="tx-now">' + what + ' ครั้งที่ ' + rr[0] + ' <small>(' + esc(rr[1]) + ')</small><br>' +
        (v == null ? '<span class="tx-mut">ไม่ได้เก็บตัวอย่างครั้งนี้</span>' :
          '<b class="tx-val" style="--c:' + c + '">' + esc(fmtV(v, m)) + ' ' + UNIT[m] + '</b> — <span>' + VERDICT[m][lv] + '</span>' + (lv > 0 ? ' (' + pillText(v, m, lv) + ')' : '')) + '</div>';
    } else h += '<div class="tx-now tx-mut">ยังไม่เริ่มตรวจ ณ ช่วงเวลาที่เลือก</div>';
    if (st[m]) {
      h += stChart(st, m, ri);
      h += '<div class="tx-cap">ทุกครั้งที่เก็บ · ' + (m === "w" ? "เส้นประ = มาตรฐานน้ำผิวดิน 0.01 มก./ล." : "เส้นประ = ระดับปลอดภัย 10 และอันตรายรุนแรง 33 มก./กก.") + ' · ▲ = ครั้งที่เลือก</div>';
    } else h += '<p class="tx-note">จุดนี้ไม่ได้เก็บ' + (m === "w" ? "ตัวอย่างน้ำ" : "ตะกอนดิน") + '</p>';
    if (m === "w" && st.pb) h += '<div class="tx-sub">ตะกั่ว (Pb) ในน้ำ · มาตรฐาน 0.05 มก./ล.</div>' + stChart(st, "pb", ri, 62);
    if (st.note) h += '<p class="tx-note">' + ico("info") + ' ' + esc(st.note) + '</p>';
    var nk = noteKey(st, m), ns = nk && D.notes[m] && D.notes[m][nk];
    if (ns && ns.length) h += '<ul class="tx-nl">' + ns.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>';
    var pg = m === "w" ? st.wp : st.sp;
    h += '<p class="tx-src">ที่มา: <a href="' + esc(R.src) + (pg ? '#page=' + pg[0] : '') + '" target="_blank" rel="noopener">กรมควบคุมมลพิษ — ' + esc(R.rep) + '</a>' +
      (pg ? ' · ' + esc(pg[1]) : '') + ' · ' + esc(R.asOf) + '</p></div>';
    return h;
  }
  function hotspotHTML(h) {
    var s = '<div class="tx-pop"><div class="tx-ph">' + hsTile(h) + '<div><b>' + esc(h.name) + '</b><small>' + esc(h.place) + '</small></div></div>';
    s += '<div class="tx-els">' + h.pollutants.map(function (p) { var e = EL[p] || [p, 0, "#64748b"]; return '<span style="--c:' + e[2] + '">' + esc(p + " " + e[0]) + '</span>'; }).join("") +
      '<em>' + esc(h.kind) + '</em></div>';
    s += '<b class="tx-hl">' + esc(h.headline) + '</b><p class="tx-sumtxt">' + esc(h.summary) + '</p>';
    (h.series || []).forEach(function (se) { s += '<div class="tx-sub">' + esc(se.label) + ' · ' + esc(se.unit) + '</div>' + hsChart(se); });
    if (h.phases) s += '<div class="tx-cap">' + esc(h.phases) + '</div>';
    if (h.facts && h.facts.length) s += '<ul class="tx-nl">' + h.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join("") + '</ul>';
    s += '<p class="tx-src">ที่มา: ' + h.sources.map(function (x) { return '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>'; }).join(" · ") +
      '<br>ตำแหน่งหมุด: ' + esc(h.precision) + ' (พิกัดจาก OpenStreetMap) — ไม่ใช่จุดเก็บตัวอย่าง</p></div>';
    return s;
  }
  // มือถือ: แถบเครื่องมือกินจอไปเกือบครึ่ง ใต้แถบเหลือที่ ~110px → ป๊อปอัปขึ้นเหนือหมุดและลอยทับแถบเครื่องมือแทน (z สูงกว่าแถบ ต่ำกว่าแผง)
  function isMob() { return window.innerWidth <= 760; }
  // พื้นที่บนจอที่ป๊อปอัปมองเห็นได้จริง: ใต้แถบเครื่องมือด้านบน (#toolbarStack แถวที่กว้าง) และไม่ทับแผงของชั้นนี้
  // overBar = ป๊อปอัปลอยทับแถบเครื่องมือได้ (มือถือ) → ไม่ต้องหลบแถบ
  function safeBox(overBar) {
    var m = map.getContainer().getBoundingClientRect();
    var b = { L: m.left + 8, R: m.right - 8, T: m.top + 8, B: m.bottom - 8 };
    var stk = document.getElementById("toolbarStack");
    if (stk && !overBar) [].forEach.call(stk.children, function (c) {
      var q = c.getBoundingClientRect();
      if (q.height && q.width > m.width * 0.4 && q.bottom < m.top + m.height * 0.5) b.T = Math.max(b.T, q.bottom + 8);
    });
    // ปุ่มซูม +/−/▲ = คอลัมน์แคบด้านซ้ายในแถบเครื่องมือ (จอคอมแถบอยู่เหนือป๊อปอัป) → เว้นซ้ายให้พ้นปุ่ม ไม่งั้นปุ่มบังข้อความต้นบรรทัด
    var zc = !overBar && document.querySelector(".map-zoom-controls");
    if (zc) {
      var z = zc.getBoundingClientRect();
      if (z.width && z.height && z.bottom > b.T && z.left < m.left + m.width / 2) b.L = Math.max(b.L, z.right + 8);
    }
    var pn = $("#toxPanel");
    if (pn && pn.classList.contains("open")) {
      var p = pn.getBoundingClientRect();
      if (p.width && p.height) {
        if (!isMob() && p.left > m.left + m.width / 2) b.R = Math.min(b.R, p.left - 8);   // จอคอม: แผงอยู่ขวา
        else if (p.bottom > m.top + m.height / 2) b.B = Math.min(b.B, p.top - 8);         // มือถือ: แผง (หรือปุ่มย่อ) อยู่ล่าง
      }
    }
    return b;
  }
  // จำกัดความสูงป๊อปอัปให้พอดีพื้นที่ แล้วเลื่อนแผนที่ถ้ายังล้นขอบ (กราฟ/ลิงก์ที่มาอยู่ล่างสุด ถ้าล้นจอจะไม่เห็นเลย)
  function fitPopup(me) {
    setTimeout(function () {
      if (popup !== me || !map || map.isMoving()) return;
      var el = me.getElement(), ct = el && el.querySelector(".maplibregl-popup-content");
      if (!ct) return;
      var b = safeBox(el.classList.contains("tx-popup-m"));
      // เผื่อที่ให้หมุดฝั่งที่ป๊อปอัปชี้ไป (~34px) ไม่งั้นหมุดไปซ่อนใต้แถบเครื่องมือ ดูไม่ออกว่าป๊อปอัปเป็นของจุดไหน
      if (el.classList.contains("maplibregl-popup-anchor-top")) b.T += PIN_ROOM; else b.B -= PIN_ROOM;
      ct.style.maxHeight = Math.max(isMob() ? 110 : 160, Math.min(560, b.B - b.T - 16)) + "px";
      var r = el.getBoundingClientRect();
      var dx = r.right > b.R ? r.right - b.R : r.left < b.L ? r.left - b.L : 0;
      var dy = r.bottom > b.B ? r.bottom - b.B : r.top < b.T ? r.top - b.T : 0;
      if (dx > 0 && r.left - dx < b.L) dx = r.left - b.L;
      if (dy > 0 && r.top - dy < b.T) dy = r.top - b.T;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) map.panBy([dx, dy], { duration: 450 });
    }, 30);
  }
  function openPop(ll, html, kind, fly) {
    if (popup) popup.remove();
    popKind = kind;
    var pn = $("#toxPanel"), mob = isMob();
    if (pn && mob) pn.classList.add("min");
    // ตั้ง anchor เอง (จุดอยู่ครึ่งบน → ป๊อปอัปลงล่าง) ไม่ให้ MapLibre สลับข้างไปมาระหว่างเลื่อนแผนที่
    // มือถือ: ป๊อปอัปขึ้นเหนือหมุดเสมอถ้ามีที่ (หมุดอยู่ใต้แถบเครื่องมือ ป๊อปอัปลอยทับแถบ)
    var b = safeBox(mob), y = map.getContainer().getBoundingClientRect().top + map.project(ll).y;
    var anchor = mob ? (fly || y - PIN_ROOM - b.T >= 160 ? "bottom" : "top") : (fly || y < (b.T + b.B) / 2 ? "top" : "bottom");
    // focusAfterOpen ปิดไว้: ค่าเริ่มต้นของ MapLibre โฟกัสลิงก์ "ที่มา" ตัวแรก → กล่องเลื่อนลงกลางเนื้อหา ชื่อจุดหลุดหาย
    var me = new maplibregl.Popup({
      closeButton: true, focusAfterOpen: false, maxWidth: "min(300px, calc(100vw - 24px))",
      className: "tx-popup" + (mob ? " tx-popup-m" : ""), offset: 16, anchor: anchor
    }).setLngLat(ll).setHTML(html).addTo(map);
    me.on("close", function () { if (popup === me) { popup = null; popKind = null; } });
    popup = me;
    // เปิดด้วยคีย์บอร์ด → โฟกัสปุ่มปิด (อยู่บนสุด) โดยไม่เลื่อนกล่อง
    var pe = me.getElement(), cb = pe && pe.querySelector(".maplibregl-popup-close-button");
    if (cb && kbOpen) { try { cb.focus({ preventScroll: true }); } catch (e) {} }
    kbOpen = false;
    // Esc ปิดเฉพาะป๊อปอัปนี้ (หยุด bubble ไม่ให้ไปปิดแผง/เมนูอื่นของหน้าพร้อมกัน)
    if (pe) pe.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); me.remove(); } });
    if (fly) map.once("moveend", function () { fitPopup(me); }); else fitPopup(me);
  }
  // บินแล้ววางจุดไว้ใต้แถบเครื่องมือ กลางพื้นที่ว่าง (ป๊อปอัปห้อยลงล่าง) — ไม่ต้องเลื่อนซ้ำอีกรอบหลังบินจบ
  // มือถือ: วางจุดไว้ล่าง เหนือแผงที่ย่อ (ป๊อปอัปอยู่เหนือหมุด)
  function flyOffset() {
    var m = map.getContainer().getBoundingClientRect(), mob = isMob(), b = safeBox(mob);
    var y = mob ? b.B - 36 : b.T + PIN_ROOM - 12;   // มือถือ: เผื่อป้ายชื่อใต้หมุดจุดปนเปื้อน ไม่ให้จมใต้แผงที่ย่อ
    return [(b.L + b.R) / 2 - (m.left + m.width / 2), y - (m.top + m.height / 2)];
  }
  function openStation(st, fly) {
    openPop(st.ll, stationHTML(st), { t: "st", st: st }, fly);
    if (fly) map.flyTo({ center: st.ll, zoom: Math.max(map.getZoom(), 11), duration: 1200, offset: flyOffset() });
  }
  function openHotspot(h, fly) {
    openPop([h.lon, h.lat], hotspotHTML(h), { t: "hs", h: h }, fly);
    if (fly) map.flyTo({ center: [h.lon, h.lat], zoom: Math.max(map.getZoom(), 9.5), duration: 1500, offset: flyOffset() });
  }
  function refreshPopup() {
    if (popup && popKind && popKind.t === "st") popup.setHTML(stationHTML(popKind.st));
  }
  function refresh() {
    if (!D) return;
    updateMarkers();
    if (map && map.getSource("tox-rv")) map.getSource("tox-rv").setData(lineGeo());
    renderRound();
    refreshPopup();
  }

  /* ================================================================ แผง */
  var CSS = [
    "#toxPanel{position:absolute;z-index:43;right:14px;bottom:40px;width:340px;max-width:calc(100% - 28px);max-height:calc(100% - 120px);overflow:auto;display:none;overscroll-behavior:contain;",
    "background:var(--card-bg);border:1px solid var(--card-border);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.3);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);",
    "color:var(--text-main);font-size:12.5px;line-height:1.5}",
    "#toxPanel.open{display:block;animation:txIn .22s ease}",
    "@keyframes txIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    "#floodPanel.open~#toxPanel.open{right:358px}",
    ".tx-hd{display:flex;align-items:center;gap:8px;padding:11px 12px 6px 14px;font-weight:800;font-size:13.5px;position:sticky;top:0;background:inherit;z-index:2}",
    ".tx-hd>.mdico{width:16px;height:16px}",
    ".tx-ib{border:0;background:rgba(127,127,127,.16);color:inherit;width:24px;height:24px;border-radius:50%;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;flex:none}",
    ".tx-ib .mdico{width:13px;height:13px}.tx-hd .tx-ib:first-of-type{margin-left:auto}",
    "#toxPanel.min .tx-body{display:none}.tx-body{padding:0 14px 12px}",
    ".tx-seg{display:flex;gap:4px;padding:3px;border-radius:10px;background:rgba(127,127,127,.13);margin-bottom:6px}",
    ".tx-seg button{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;border:0;border-radius:8px;padding:6px;background:none;color:var(--text-muted);font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}",
    ".tx-seg button.on{background:var(--accent);color:var(--on-accent,#fff)}.tx-seg .mdico{width:13px;height:13px}",
    ".tx-lead{margin:2px 0 8px;font-size:11px;opacity:.82;line-height:1.45}",
    ".tx-rnd{border:1px solid var(--card-border);border-radius:11px;padding:8px 10px 4px;background:rgba(127,127,127,.06)}",
    ".tx-rh{display:flex;align-items:center;gap:9px}.tx-rh b{display:block;font-size:13px}.tx-rh small{display:block;font-size:10.5px;opacity:.7}",
    ".tx-play{background:var(--accent);color:var(--on-accent,#fff);width:28px;height:28px}",
    "#txSl{width:100%;margin:8px 0 0;accent-color:var(--accent);cursor:pointer}",
    ".tx-ticks{display:flex;justify-content:space-between;font-size:10px;opacity:.6}",
    "#txSum{display:flex;flex-direction:column;gap:4px;margin:8px 0 6px}",
    ".tx-ps{display:block;width:100%;text-align:left;border:1px solid var(--card-border);border-radius:10px;padding:6px 9px;background:none;color:var(--text-main);font:inherit;font-size:11.5px;cursor:pointer}",
    ".tx-ps:hover{border-color:var(--accent);background:var(--accent-soft)}.tx-ps.hot{border-color:var(--accent);box-shadow:inset 3px 0 0 var(--accent)}",
    ".tx-ps b{font-size:12px}.tx-ps small{margin-left:6px;opacity:.65;font-size:10.5px}",
    ".tx-psn{display:block;margin-top:3px;font-size:11px}",
    ".tx-psn em{font-style:normal;font-weight:800;padding:0 6px;border-radius:6px;background:var(--c);color:var(--f,#1f2937);margin-right:4px}",
    ".tx-leg{display:flex;flex-wrap:wrap;gap:3px 10px;margin:4px 0 2px;font-size:10.5px}",
    ".tx-leg span{display:inline-flex;align-items:center;gap:4px}",
    ".tx-leg i{width:10px;height:10px;border-radius:3px;display:inline-block;box-shadow:0 0 0 1px rgba(255,255,255,.75)}",
    ".tx-leg i.nd{width:14px;height:3px;border-radius:2px;box-shadow:none;background:repeating-linear-gradient(90deg,#94a3b8 0 3px,transparent 3px 5px)}",
    ".tx-go{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 8px}",
    ".tx-go button{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;border:1px solid var(--card-border);background:rgba(127,127,127,.07);color:var(--text-main);font:inherit;font-size:11px;font-weight:600;cursor:pointer}",
    ".tx-go button:hover{border-color:var(--accent);background:var(--accent-soft)}.tx-go .mdico{width:12px;height:12px}",
    ".tx-subs{border-top:1px solid var(--card-border);padding-top:6px;display:flex;flex-direction:column;gap:1px}",
    ".tx-sw{display:flex;align-items:flex-start;gap:8px;padding:3px 2px;cursor:pointer;font-size:12px}",
    ".tx-sw input{margin-top:3px;accent-color:var(--accent);cursor:pointer}.tx-sw small{display:block;font-size:10.5px;opacity:.65}",
    ".tx-sec{border-top:1px solid var(--card-border);padding:6px 0 2px}",
    ".tx-sec>summary{cursor:pointer;display:flex;align-items:center;gap:6px;font-weight:800;font-size:12.5px;list-style:none;padding:3px 0}",
    ".tx-sec>summary::-webkit-details-marker{display:none}",
    ".tx-sec>summary::after{content:'▾';margin-left:auto;opacity:.6;transition:transform .15s}.tx-sec:not([open])>summary::after{transform:rotate(-90deg)}",
    ".tx-sec .mdico{width:14px;height:14px}",
    ".tx-fish{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}",
    ".tx-fb{border-radius:10px;padding:7px 8px;border:1px solid color-mix(in srgb,var(--c) 55%,transparent);background:color-mix(in srgb,var(--c) 12%,transparent)}",
    ".tx-fv{display:inline-flex;align-items:center;gap:4px;font-weight:800;font-size:11.5px;background:var(--c);color:#fff;border-radius:6px;padding:1px 7px}.tx-fv .mdico{width:12px;height:12px}",
    ".tx-fb b{display:block;font-size:11.5px;margin:5px 0 1px;line-height:1.35}.tx-fb p{margin:0;font-size:10.5px;opacity:.82;line-height:1.4}",
    ".tx-sp{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}.tx-sp small{flex-basis:100%;font-size:10.5px;opacity:.75}",
    ".tx-sp span{padding:1px 7px;border-radius:999px;font-size:10.5px;background:rgba(249,115,22,.14);border:1px solid rgba(249,115,22,.45)}",
    ".tx-nl{margin:4px 0;padding-left:16px;font-size:11px;line-height:1.5}.tx-nl li{margin:2px 0}",
    ".tx-note{margin:4px 0;font-size:11px;opacity:.78;line-height:1.45}.tx-note .mdico{width:12px;height:12px;vertical-align:-2px}",
    ".tx-ptxt{margin:4px 0;font-size:11.5px}",
    ".tx-mini{display:flex;align-items:center;gap:5px;font-size:11.5px;margin:6px 0 2px}.tx-mini .mdico{width:13px;height:13px}",
    ".tx-src{margin:6px 0 0;font-size:10px;opacity:.65;line-height:1.5}.tx-src a{color:inherit}",
    ".tx-hlist{border-top:1px solid var(--card-border);padding:4px 0}",
    ".tx-hr{display:flex;align-items:center;gap:10px;width:100%;padding:5px 4px;border:0;border-radius:9px;background:none;color:var(--text-main);font:inherit;text-align:left;cursor:pointer}",
    ".tx-hr:hover{background:var(--accent-soft)}.tx-hr>span:last-child{flex:1;min-width:0;font-size:12px;font-weight:700}",
    ".tx-hr small{display:block;font-weight:500;font-size:10.5px;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tx-live{margin:2px 0 4px}",
    /* หมุดบนแผนที่ — ห้ามตั้ง transform ที่ .tx-mk (MapLibre ใช้วางตำแหน่ง) จึงย่อขยายที่ลูกข้างใน */
    ".tx-mk{cursor:pointer;display:flex;line-height:0}.tx-mk:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:6px}",
    ".tx-st{--c:#22c55e;display:inline-block;min-width:30px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:5px;background:var(--c);color:var(--f,#fff);font-weight:800;font-size:11px;line-height:20px;",
    "text-align:center;white-space:nowrap;box-shadow:0 0 0 1.5px rgba(255,255,255,.95),0 2px 8px rgba(0,0,0,.4);font-variant-numeric:tabular-nums;transition:transform .12s}",
    ".tx-st.trib{height:17px;line-height:17px;font-size:10px;min-width:26px;padding:0 5px}",
    ".tx-st.hi{box-shadow:0 0 0 1.5px #fff,0 0 12px 3px var(--c),0 2px 8px rgba(0,0,0,.4)}",
    ".tx-st.sm{min-width:0;width:12px;height:12px;padding:0;font-size:0;line-height:0;border-radius:3px}",
    ".tx-mk:hover .tx-st,.tx-mk:hover .tx-hs{transform:scale(1.15)}",
    ".tx-hs{--c:#64748b;position:relative;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:6px;background:var(--c);color:#fff;font-weight:800;font-size:13px;line-height:1;",
    "box-shadow:0 0 0 2px #fff,0 0 0 4.5px rgba(220,38,38,.6),0 4px 12px rgba(0,0,0,.45);flex:none;transition:transform .12s}",
    ".tx-hs i{position:absolute;top:2px;left:3px;font-size:7.5px;font-style:normal;font-weight:700;opacity:.85}",
    ".tx-hs em{position:absolute;right:-8px;top:-8px;background:#dc2626;color:#fff;border-radius:999px;font-size:9px;font-style:normal;font-weight:800;padding:1px 4px;border:1.5px solid #fff;line-height:1.2}",
    ".tx-hr .tx-hs,.tx-ph .tx-hs{width:26px;height:26px;font-size:11.5px;box-shadow:0 0 0 1.5px #fff,0 2px 6px rgba(0,0,0,.3)}.tx-hr .tx-hs em,.tx-ph .tx-hs em{right:-6px;top:-6px;font-size:8px}",
    ".tx-hs-l{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:7px;white-space:nowrap;font-size:11px;line-height:1.3;font-weight:800;color:#fff;",
    "text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 2px rgba(0,0,0,.9);pointer-events:none;display:none}",
    ".tx-zhs .tx-hs-l{display:block}",
    /* ป๊อปอัป */
    ".tx-popup .maplibregl-popup-content{background:var(--card-bg);color:var(--text-main);border:1px solid var(--card-border);border-radius:12px;padding:11px 13px 9px;",
    "box-shadow:0 10px 30px rgba(0,0,0,.3);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);max-height:min(70vh,560px);overflow:auto}",
    ".tx-popup .maplibregl-popup-tip{display:none}.tx-popup .maplibregl-popup-close-button{color:var(--text-muted);font-size:17px;right:4px;top:3px}",
    /* มือถือ: ลอยเหนือแถบเครื่องมือ (22) แต่ใต้แผงทุกชั้น (40+) — ชนะกฎ #map .maplibregl-popup{z-index:13} ของหน้า */
    "#map .maplibregl-popup.tx-popup-m{z-index:30}",
    ".tx-pop{font-size:12px;line-height:1.5;min-width:230px}",
    ".tx-ph{display:flex;gap:9px;align-items:flex-start;margin:0 16px 6px 0}.tx-ph b{display:block;font-size:13px}.tx-ph small{display:block;opacity:.7;font-size:11px}",
    ".tx-ph .tx-st{flex:none;margin-top:2px}",
    ".tx-now{margin:4px 0 2px;font-size:12px}.tx-now small{opacity:.7}.tx-mut{opacity:.65}",
    ".tx-val{display:inline-block;padding:0 6px;border-radius:6px;background:color-mix(in srgb,var(--c) 22%,transparent);box-shadow:inset 3px 0 0 var(--c)}",
    ".tx-cap{font-size:10px;opacity:.65;margin:1px 0 4px}.tx-sub{font-size:11px;font-weight:700;margin-top:6px}",
    ".tx-els{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:2px 0 6px}",
    ".tx-els span{font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:6px;background:var(--c);color:#fff}.tx-els em{font-style:normal;font-size:10.5px;opacity:.7}",
    ".tx-hl{display:block;font-size:12.5px;color:color-mix(in srgb,#dc2626 72%,var(--text-main));margin:2px 0}.tx-sumtxt{margin:2px 0 4px;font-size:11.5px}",
    ".tx-wqd{width:14px;height:14px;border-radius:50%;background:var(--c);flex:none;margin-top:3px;box-shadow:0 0 0 2px #fff}",
    ".tx-tb{width:100%;border-collapse:collapse;font-size:11.5px;margin:4px 0}.tx-tb td{padding:2px 0;border-bottom:1px solid var(--card-border)}.tx-tb td:last-child{text-align:right;font-weight:700}",
    /* กราฟ */
    ".tx-ch{display:block;width:100%;height:auto;margin:6px 0 0;overflow:visible}",
    ".tx-ch .tx-ax{font-size:9px;fill:currentColor;opacity:.65}",
    ".tx-ch .tx-axt{opacity:.95;font-weight:700;paint-order:stroke;stroke:var(--card-bg);stroke-width:3px;stroke-linejoin:round}",
    ".tx-ch .tx-axl{stroke:currentColor;stroke-opacity:.25}.tx-ch .tx-thl{stroke:currentColor;stroke-opacity:.6;stroke-dasharray:3 3}",
    ".tx-ch .tx-cur{stroke:currentColor;stroke-width:1.4}.tx-ch .tx-tri{fill:currentColor}",
    "@media (max-width:1100px){#floodPanel.open~#toxPanel.open{right:14px;bottom:auto;top:130px;max-height:calc(100% - 180px)}}",
    "@media (max-width:760px){#toxPanel,#floodPanel.open~#toxPanel.open{top:auto;bottom:86px;right:14px;left:14px;width:auto;max-height:42vh}}"
  ].join("");

  function subRow(k, label, small) {
    return '<label class="tx-sw"><input type="checkbox" data-sub="' + k + '"' + (sub[k] ? " checked" : "") + '><span>' + esc(label) + '<small>' + esc(small) + '</small></span></label>';
  }
  function sec(id, title, icon, body) {
    return '<details class="tx-sec" data-sec="' + id + '"' + (secOpen[id] ? " open" : "") + '><summary>' + ico(icon) + ' ' + esc(title) + '</summary>' + body + '</details>';
  }
  function fishHTML() {
    var F = D.fish;
    var b = '<div class="tx-fish">' + F.boxes.map(function (x) {
      return '<div class="tx-fb" style="--c:' + FISH_C[x.level] + '"><span class="tx-fv">' + ico(FISH_I[x.level]) + esc(x.verdict) + '</span><b>' + esc(x.title) + '</b><p>' + esc(x.text) + '</p></div>';
    }).join("") + '</div>';
    b += '<div class="tx-sp"><small>10 ชนิดที่ตรวจพบสารหนูเกินมาตรฐาน (กรมประมง 23 พ.ย. 2569)</small>' + F.species10.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join("") + '</div>';
    if (F.survey) b += '<p class="tx-note">' + esc(F.survey.label) + ': ' + F.survey.samples + ' ตัวอย่าง · ' + F.survey.species + ' ชนิด · ' + F.survey.stations + ' จุดเก็บ</p>';
    b += '<ul class="tx-nl">' + F.notes.map(function (n) { return '<li>' + esc(n.t) + '</li>'; }).join("") + '</ul>';
    b += '<p class="tx-src">ข้อมูล ณ ' + esc(thDay(F.asOf)) + ' · ที่มา: ' + ["thaiger", "naewna", "standard"].map(function (k) {
      var s = F.sources[k];
      return s ? '<a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>' : "";
    }).join(" · ") + '</p>';
    return sec("fish", "สัตว์น้ำจากแม่น้ำกก–สาย กินได้ไหม?", "fish", b);
  }
  function healthHTML() {
    var H = D.fish.health, s = D.fish.sources[H.src];
    var b = '<p class="tx-ptxt">' + esc(H.text) + '</p><b class="tx-mini">คำแนะนำสำหรับคนในพื้นที่เสี่ยง</b><ul class="tx-nl">' +
      H.advice.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join("") + '</ul>' +
      '<p class="tx-src">ที่มา: ' + (s ? '<a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>' : "") + ' · ' + esc(H.date) + '</p>';
    return sec("health", "ตรวจสุขภาพคนในพื้นที่เสี่ยง", "heart-pulse", b);
  }
  function hotspotList() {
    return '<div class="tx-hlist"><b class="tx-mini">' + ico("factory") + ' จุดปนเปื้อนเรื้อรัง — แตะเพื่อบินไปดู</b>' + D.hotspots.map(function (h, i) {
      return '<button type="button" class="tx-hr" data-hs="' + i + '">' + hsTile(h) + '<span>' + esc(h.name) + '<small>' + esc(h.headline) + '</small></span></button>';
    }).join("") + '</div>';
  }
  function sourcesHTML() {
    var b = '<ul class="tx-nl">';
    D.programs.forEach(function (P) {
      ["w", "s"].forEach(function (m) {
        var R = P[m];
        b += '<li><a href="' + esc(R.src) + '" target="_blank" rel="noopener">กรมควบคุมมลพิษ — ' + esc(R.rep) + ' (' + esc(P.name) + ')</a> · ' + esc(R.asOf) + '</li>';
      });
    });
    if (D.programs[1] && D.programs[1].src1) b += '<li><a href="' + esc(D.programs[1].src1) + '" target="_blank" rel="noopener">กรมควบคุมมลพิษ — รายงานแม่น้ำสาละวิน ครั้งที่ 1</a> (พิกัดจุด SAL01–SAL07 และลำน้ำสาขา)</li>';
    b += '<li>' + esc(D.osm) + '</li><li>สถานีวัดคุณภาพน้ำอัตโนมัติ: คลังข้อมูลน้ำแห่งชาติ (thaiwater.net) ของ สสน. — ค่าจาก คพ. และ กปน.</li></ul>';
    b += '<b class="tx-mini">หมายเหตุการถอดข้อมูล</b><p class="tx-note">รายงานของ คพ. เป็นภาพสแกน ค่าทุกค่าถอดด้วยมือ และป๊อปอัปของแต่ละจุดบอกตาราง/หน้าที่มา — ถ้าจะอ้างอิงจริงโปรดเทียบกับต้นฉบับ</p><ul class="tx-nl">' +
      D.dataNotes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join("") + '</ul>';
    return sec("src", "ที่มาข้อมูล & หมายเหตุ", "file-text", b);
  }
  function progSummary(P, pi, hot) {
    var ri = cur[pi], R = P[metric], word = metric === "w" ? "เกินมาตรฐาน" : "เกินระดับปลอดภัย";
    if (ri < 0) return '<button type="button" class="tx-ps" data-go="' + pi + '"><b>' + esc(P.name) + '</b><small>ยังไม่เริ่มตรวจ (เริ่ม ' + esc(R.rounds[0][1]) + ')</small></button>';
    var n = 0, over = 0, top = null, tv = -1;
    D.stations.forEach(function (s) {
      if (s.p !== pi) return;
      var v = valAt(s, metric, ri);
      if (v == null) return;
      n++;
      if (lvOf(v, metric, s, ri) > 0) over++;
      if (v > tv) { tv = v; top = s; }
    });
    var r = R.rounds[ri], lvT = top ? lvOf(tv, metric, top, ri) : 0, cc = PAL[metric][over ? Math.max(1, lvT) : 0];
    return '<button type="button" class="tx-ps' + (hot ? " hot" : "") + '" data-go="' + pi + '" title="บินไปดู ' + esc(P.area) + '"><b>' + esc(P.name) + ' · ครั้งที่ ' + r[0] + '</b><small>' + esc(r[1]) + '</small>' +
      '<span class="tx-psn"><em style="--c:' + cc + ';--f:' + fg(cc) + '">' + (over ? word + " " + over + "/" + n + " จุด" : "ผ่านทั้ง " + n + " จุด") + '</em>' +
      (over && top ? 'สูงสุด ' + esc(top.id) + ' ' + fmtV(tv, metric) + ' ' + UNIT[metric] + ' (' + pillText(tv, metric, lvT) + ')' : '') + '</span></button>';
  }
  function renderRound() {
    var st = steps[si];
    if (!D || !st) return;
    var P = D.programs[st.pi], r = P[metric].rounds[st.ri];
    var rl = $("#txRL"), rs = $("#txRS"), sl = $("#txSl"), sm = $("#txSum");
    if (rl) rl.textContent = r[1];
    if (rs) rs.textContent = "เก็บเสร็จ: " + P.name + " ครั้งที่ " + r[0] + " · " + (si + 1) + "/" + steps.length;
    if (sl && +sl.value !== si) sl.value = String(si);
    if (sm) sm.innerHTML = D.programs.map(function (Q, pi) { return progSummary(Q, pi, st.pi === pi); }).join("");
  }
  function renderLive() {
    var el = $("#txLive");
    if (!el) return;
    if (!sub.wq) { el.innerHTML = ""; return; }
    var h = '<div class="tx-live">';
    if (wqState === "load" && !wqRows) h += '<p class="tx-note">กำลังโหลดสถานีวัดคุณภาพน้ำอัตโนมัติ…</p>';
    else if (wqState === "err" && !wqRows) h += '<p class="tx-note">โหลดข้อมูลสถานีไม่สำเร็จ — ลองปิดแล้วเปิดใหม่อีกครั้ง</p>';
    else if (wqRows) {
      var now = Date.now(), fresh = 0, shown = 0, last = "";
      wqRows.forEach(function (r) { var a = ageH(r[6], now); if (a <= 720) shown++; if (a <= 72) fresh++; if (r[6] > last) last = r[6]; });
      // <span> แยกแต่ละท่อนเป็น text node ของตัวเอง → ระบบแปล EN (js/i18n.js เทียบทั้งก้อน) จับคู่ได้ทีละท่อน · หน้าตาภาษาไทยเหมือนเดิม
      h += '<p class="tx-note">สถานีอัตโนมัติ <b>' + fresh + '</b> <span>แห่งส่งค่าภายใน 72 ชม.</span> (<span>บนแผนที่ ' + shown + ' จาก ' + wqRows.length + ' แห่ง</span> · <span>ล่าสุด ' + esc(thDT(last)) + '</span>) — <span>สีตามออกซิเจนละลายน้ำ จุดจาง = ค่าเก่ากว่า 3 วัน</span> · <b>ไม่ได้วัดโลหะหนัก</b></p>';
      h += '<div class="tx-leg">' + DO_C.map(function (d) { return '<span><i style="background:' + d[1] + ';border-radius:50%"></i>' + (d[0] >= 0 ? "DO ≥ " + d[0] : "DO &lt; 2") + ' ' + d[2] + '</span>'; }).join("") +
        '<span><i style="background:#94a3b8;border-radius:50%"></i>ไม่มีค่า DO</span></div>';
    }
    el.innerHTML = h + '</div>';
  }
  function renderPanel() {
    var body = $("#toxPanel .tx-body");
    if (!body) return;
    body.querySelectorAll("details[data-sec]").forEach(function (d) { secOpen[d.dataset.sec] = d.open ? 1 : 0; });
    if (!D) { body.innerHTML = '<p class="tx-note">กำลังโหลดข้อมูล…</p>'; return; }
    var nSt = D.stations.filter(function (s) { return s.ll; }).length, rv = {};
    D.stations.forEach(function (s) { rv[s.r] = 1; });
    var h = '<div class="tx-seg">' +
      '<button type="button" data-met="w" class="' + (metric === "w" ? "on" : "") + '">' + ico("droplets") + ' สารหนูในน้ำ</button>' +
      '<button type="button" data-met="s" class="' + (metric === "s" ? "on" : "") + '">' + ico("layers") + ' สารหนูในตะกอนดิน</button></div>';
    h += '<p class="tx-lead">' + (metric === "w"
      ? 'ผลตรวจของกรมควบคุมมลพิษทุกครั้งตั้งแต่ มี.ค. 2568 · มาตรฐานน้ำผิวดิน ≤ 0.01 มก./ล. · ป้าย <b>×N</b> = กี่เท่าของมาตรฐาน · สีเส้นแม่น้ำ = ค่าของจุดตรวจใกล้สุด'
      : 'ตะกอนท้องน้ำ: ปลอดภัยต่อสัตว์หน้าดิน ≤ 10 มก./กก. · อันตรายรุนแรง &gt; 33 · ป้าย <b>×N</b> = กี่เท่าของระดับปลอดภัย · สีเส้นแม่น้ำ = ค่าของจุดตรวจใกล้สุด') + '</p>';
    h += '<div class="tx-rnd"><div class="tx-rh"><button type="button" class="tx-ib tx-play" data-a="play" title="เล่นย้อนหลังทีละครั้ง">' + ico(play ? "pause" : "play") + '</button>' +
      '<div><b id="txRL"></b><small id="txRS"></small></div></div>' +
      '<input type="range" id="txSl" min="0" max="' + Math.max(0, steps.length - 1) + '" step="1" value="' + si + '" aria-label="เลือกครั้งที่เก็บตัวอย่าง" title="เรียงตามวันที่เก็บตัวอย่างเสร็จ — แต่ละลุ่มน้ำแสดงผลครั้งล่าสุด ณ วันนั้น">' +
      '<div class="tx-ticks"><span>' + thDate(steps[0] && steps[0].start) + '</span><span>' + thDate(steps[steps.length - 1] && steps[steps.length - 1].end) + '</span></div></div>';
    h += '<div id="txSum"></div>';
    h += '<div class="tx-leg">' + LEG[metric].map(function (l, i) { return '<span><i style="background:' + PAL[metric][i] + '"></i>' + esc(l) + '</span>'; }).join("") +
      '<span><i class="nd"></i>ไม่มีจุดตรวจใกล้ในครั้งนั้น</span></div>';
    h += '<div class="tx-go">' + D.programs.map(function (P, i) { return '<button type="button" data-go="' + i + '">' + ico("map-pin") + ' ' + esc(P.area) + '</button>'; }).join("") +
      '<button type="button" data-go="th">' + ico("map") + ' ทั้งประเทศ</button></div>';
    h += '<div class="tx-subs">' +
      subRow("st", "จุดตรวจของ คพ. + เส้นแม่น้ำ", nSt + " จุด · " + Object.keys(rv).length + " ลำน้ำ (เชียงใหม่ เชียงราย แม่ฮ่องสอน)") +
      subRow("hs", "จุดปนเปื้อนโลหะหนักเรื้อรังทั่วประเทศ", D.hotspots.length + " แห่ง · ตะกั่ว แคดเมียม สารหนู") +
      subRow("wq", "สถานีวัดคุณภาพน้ำอัตโนมัติ (สด)", "ทั่วประเทศ · ออกซิเจนละลายน้ำ ความเค็ม — ไม่ได้วัดโลหะหนัก") + '</div>';
    h += '<div id="txLive"></div>';
    if (sub.hs) h += hotspotList();
    h += fishHTML() + healthHTML() + sourcesHTML();
    body.innerHTML = h;
    renderRound();
    renderLive();
  }

  // ระยะกันขอบตอนซูมให้พอดี = แถบเครื่องมือด้านบน + แผงของชั้นนี้ → จุดตรวจไม่ไปหลบใต้ UI (เดิม แม่สาย ×28 ตกไปอยู่ใต้แถบเครื่องมือ)
  function viewPad() {
    var m = map.getContainer().getBoundingClientRect(), b = safeBox();
    var p = { top: b.T - m.top + 12, bottom: m.bottom - b.B + 12, left: b.L - m.left + 12, right: m.right - b.R + 12 };
    var k = Math.min(1, (m.height - 80) / (p.top + p.bottom), (m.width - 80) / (p.left + p.right));
    if (k < 1) Object.keys(p).forEach(function (x) { p[x] = Math.max(0, p[x] * k); });
    return p;
  }
  function flyProgram(pi) {
    var P = D && D.programs[pi];
    if (!P) return;
    var w = 180, s = 90, e = -180, n = -90;
    D.stations.forEach(function (st) {
      if (st.p !== pi || !st.ll) return;
      w = Math.min(w, st.ll[0]); e = Math.max(e, st.ll[0]); s = Math.min(s, st.ll[1]); n = Math.max(n, st.ll[1]);
    });
    if (e < w) map.flyTo({ center: P.center, zoom: P.zoom, duration: 1600 });
    else map.fitBounds([[w, s], [e, n]], { padding: viewPad(), maxZoom: 11, duration: 1600 });
  }
  function goTo(k) {
    if (popup) popup.remove();   // เปลี่ยนมุมมองภาพรวม → ปิดป๊อปอัปจุดเดิม ไม่งั้นค้างบังกลางแผนที่
    if (k === "th") { map.fitBounds(TH_BOUNDS, { padding: viewPad(), duration: 1600 }); return; }
    flyProgram(+k);
  }
  function applySub(k) {
    lsSet(LS_SUB, JSON.stringify(sub));
    if (k === "wq" && sub.wq) loadWQ();
    syncVis();
    if (map.getSource("tox-wq")) map.getSource("tox-wq").setData(wqGeo());
    if (map.getSource("tox-rv")) map.getSource("tox-rv").setData(lineGeo());
    updateMarkers();
    renderPanel();
  }

  function buildUI() {
    if (uiBuilt) return;
    uiBuilt = true;
    addIcons();
    var menu = $("#leftMenu"), stage = $(".stage") || document.body;
    if (menu && !$("#btnToxToggle")) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "menu-btn"; b.id = "btnToxToggle";
      b.title = "เปิด/ปิดชั้นสารพิษในแม่น้ำ — สารหนูในแม่น้ำกก สาย รวก โขง สาละวิน (กรมควบคุมมลพิษ) + สัตว์น้ำกินได้ไหม + จุดปนเปื้อนเรื้อรังทั่วประเทศ";
      b.innerHTML = '<span>' + ico("flask-conical") + '</span><span class="label-text"> สารพิษในแม่น้ำ</span>';
      b.addEventListener("click", function () { setVisible(!visible, true); });
      menu.appendChild(b);
    }
    if (!$("#toxPanel")) {
      var st = document.createElement("style");
      st.textContent = CSS;
      document.head.appendChild(st);
      var p = document.createElement("div");
      p.id = "toxPanel"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "สารพิษในแม่น้ำ");
      p.innerHTML = '<div class="tx-hd">' + ico("flask-conical") + ' สารพิษในแม่น้ำ' +
        '<button type="button" class="tx-ib" data-a="min" title="ย่อ/ขยาย">' + ico("minus") + '</button>' +
        '<button type="button" class="tx-ib" data-a="close" title="ปิดชั้นนี้">×</button></div><div class="tx-body"></div>';
      if (lsGet(LS_MIN) === "1") p.classList.add("min");
      var fl = $("#floodPanel");
      if (fl && fl.parentNode === stage) stage.insertBefore(p, fl.nextSibling); else stage.appendChild(p);
      p.addEventListener("click", function (e) {
        var a = e.target.closest("[data-a]");
        if (a) {
          var act = a.dataset.a;
          if (act === "close") return setVisible(false);
          if (act === "min") { var m = !p.classList.contains("min"); p.classList.toggle("min", m); lsSet(LS_MIN, m ? "1" : "0"); return; }
          if (act === "play") { togglePlay(); return; }
        }
        if (!D) return;
        var mt = e.target.closest("[data-met]");
        if (mt) {
          if (mt.dataset.met !== metric) {
            stopPlay();
            metric = mt.dataset.met;
            lsSet(LS_MET, metric);
            buildSteps();
            renderPanel();
            refresh();
          }
          return;
        }
        var g = e.target.closest("[data-go]");
        if (g) { goTo(g.dataset.go); return; }
        var hs = e.target.closest("[data-hs]");
        if (hs) { kbOpen = e.detail === 0; openHotspot(D.hotspots[+hs.dataset.hs], true); }   // detail 0 = กด Enter/Space บนปุ่ม
      });
      p.addEventListener("input", function (e) {
        if (e.target && e.target.id === "txSl" && D) { stopPlay(); setStep(+e.target.value); }
      });
      p.addEventListener("change", function (e) {
        var c = e.target && e.target.closest && e.target.closest("[data-sub]");
        if (c && D) { sub[c.dataset.sub] = c.checked ? 1 : 0; applySub(c.dataset.sub); }
      });
    }
    syncButtons();
  }
  function syncButtons() {
    var b = $("#btnToxToggle"), p = $("#toxPanel");
    if (b) b.classList.toggle("active", visible);
    if (p) p.classList.toggle("open", visible);
  }
  function setVisible(v, user) {
    visible = !!v;
    lsSet(LS_KEY, visible ? "1" : "0");
    syncButtons();
    if (!visible) {
      stopPlay();
      if (popup) { popup.remove(); popup = null; popKind = null; }
      updateMarkers();
      syncVis();
      return;
    }
    renderPanel();
    ensureData().then(function () {
      if (!visible) return;
      if (!steps.length) buildSteps();
      buildMarkers();
      addLayers();
      renderPanel();
      refresh();
      zoomCls();
      if (sub.wq) loadWQ();
      if (user) flyProgram(0);   // บินหลังแผงเปิดและมีข้อมูลแล้ว จะได้คำนวณขอบจากตำแหน่งจุดตรวจจริง
    }).catch(function (e) {
      console.warn("toxic data:", e);
      var b = $("#toxPanel .tx-body");
      if (b) b.innerHTML = '<p class="tx-note">โหลดข้อมูลไม่สำเร็จ — ลองปิดแล้วเปิดใหม่</p>';
    });
  }
  function mount(m) {
    map = m;
    try {
      var o = JSON.parse(lsGet(LS_SUB) || "null");
      if (o) ["st", "hs", "wq"].forEach(function (k) { if (k in o) sub[k] = o[k] ? 1 : 0; });
    } catch (e) { }
    var mm = lsGet(LS_MET);
    if (mm === "w" || mm === "s") metric = mm;
    buildUI();
    if (lsGet(LS_KEY) === "1" && !visible) { setVisible(true, false); return; }
    if (visible && D) { addLayers(); refresh(); }   // เปลี่ยนสไตล์แผนที่ → ชั้น GL หาย ใส่ใหม่ (หมุด DOM อยู่ครบ)
  }

  window.BKK_TOXIC = {
    mount: mount,
    setVisible: setVisible,
    debug: function () {
      return {
        visible: visible, metric: metric, step: si + 1 + "/" + steps.length, cur: cur.slice(), sub: sub,
        markers: stMk.filter(function (k) { return k.on; }).length, small: stMk.filter(function (k) { return k.on && k.inner.classList.contains("sm"); }).length,
        hotspots: hsMk.filter(function (k) { return k.on; }).length, wq: wqRows ? wqRows.length : wqState,
        lines: map && map.getSource("tox-rv") ? lineGeo().features.length : 0
      };
    }
  };
})();
