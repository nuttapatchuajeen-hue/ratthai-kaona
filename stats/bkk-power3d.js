/**
 * bkk-power3d.js
 * เสาส่งไฟฟ้าแรงสูง + สายไฟ 3 มิติ (กรุงเทพฯ-ปริมณฑล) ของชั้น "ไฟฟ้า" ใน bkk-city.html — วาดในฉากกลาง bkk-3d-host.js (three.js)
 *
 * - ข้อมูล: bkk-power3d-data.js (window.BKK_POWER3D_DATA) จาก _geo/build-bkk-power.js ← OpenStreetMap
 *   ตำแหน่งเสาเป็นของจริงตามแผนที่ · ความสูงเสา: OSM ในพื้นที่นี้ไม่มีแท็ก height → ประมาณจากระดับแรงดัน + ชนิดเสา (บอกในการ์ด)
 * - รูปทรงเสา: แบบทั่วไปตามแท็ก design/structure (ถัง 3 ชั้น · ดานูบ · แขนชั้นเดียว · เดลต้า · ธง · เสาเดี่ยว · พอร์ทัล)
 *   ตัวเสาโครงถักใช้พื้นผิวลายโครงถักแบบโปร่ง (alphaTest) — เบากว่าสร้างเหล็กทุกท่อน
 * - สายไฟ: จากปลายลูกถ้วยของเสาหนึ่งไปอีกเสา ห้อยเป็นท้องช้าง (พาราโบลา) ตามระยะห่างเสา · สายดิน (ยอดเสา) สีเทา
 * - เปิด/ปิดจากแผงชั้นไฟฟ้า (bkk-power.js) · โหลด three.js + ข้อมูลเมื่อซูมเข้ามาในกรอบกรุงเทพฯ-ปริมณฑลเท่านั้น
 */
(function () {
  "use strict";

  var DATA_URL = "bkk-power3d-data.js";
  var MOD_ID = "power";
  var TOWER_ZOOM = 12.8, WIRE_ZOOM = 13.4, LOAD_ZOOM = 10.5;
  var CHUNK_M = 5000;
  var BOX = { s: 13.30, w: 100.10, n: 14.15, e: 101.05 };      // เท่ากับ BOX3D ใน _geo/build-bkk-power.js
  // ความสูงเสาที่ใช้เมื่อ OSM ไม่มีแท็ก height (ม.) — [โครงถัก, เสาเดี่ยว, พอร์ทัล] ตามขนาดทั่วไปของสายแต่ละระดับแรงดัน
  var HDEF = { "500": [54, 50, 18], "230": [45, 40, 15], "115": [34, 28, 12], "69": [26, 22, 10], L: [18, 14, 10], "?": [36, 24, 10], D: [45, 40, 15] };
  var RANK = { "500": 6, D: 5, "230": 4, "115": 3, "69": 2, L: 1, "?": 0 };
  var VCOL = { "500": "#ff4f8b", "230": "#ff9a3c", "115": "#ffd43b", "69": "#69db7c", L: "#63b3ff", D: "#c77dff", "?": "#a6b0bd" };
  var CLS_TH = { "500": "500 kV", "230": "230 kV", "115": "115 kV", "69": "69 kV", L: "≤ 33 kV", D: "กระแสตรง (HVDC)", "?": "ไม่ระบุแรงดัน" };
  var STEEL = { dark: "#b8c2cd", light: "#7f8996", sunset: "#c7b4a9" };
  var WIRE_MUL = { dark: "#ffffff", light: "#5b626d", sunset: "#f4e7dd" };
  var KIND_TH = ["เสาโครงถักเหล็ก", "เสาเดี่ยว (ท่อเหล็ก/คอนกรีต)", "โครงพอร์ทัลในลานไกสถานีไฟฟ้า", "เสาต้นปลายสาย"];
  var DESIGN_TH = {
    "one-level": "แขนชั้นเดียว", "two-level": "แขน 2 ชั้น", "three-level": "แขน 3 ชั้น", barrel: "ทรงถัง (แขน 3 ชั้น)", donau: "ดานูบ (แขน 2 ชั้น)",
    delta: "เดลต้า", asymmetric: "แขนไม่สมมาตร", triangle: "สามเหลี่ยม", flag: "ธง (แขนข้างเดียว)", portal: "พอร์ทัล", "y-frame": "ตัว Y",
    "h-frame": "ตัว H", guyed: "มีสายยึดโยง", monopolar: "ขั้วเดียว (กระแสตรง)", "nine-level": "แขน 9 ชั้น", "six-level": "แขน 6 ชั้น", "four-level": "แขน 4 ชั้น"
  };
  var OP_FULL = { "กฟผ.": "การไฟฟ้าฝ่ายผลิตแห่งประเทศไทย (กฟผ.)", "กฟภ.": "การไฟฟ้าส่วนภูมิภาค (กฟภ.)", "กฟน.": "การไฟฟ้านครหลวง (กฟน.)" };
  var TH_MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

  /* รูปทรงเสาในหน่วย "ความสูงเสา = 1" · x ตามแนวสาย · y ขวางแนวสาย · z ขึ้นฟ้า
     bw/tw ครึ่งความกว้างโคน/ยอดตัวเสา · zt ความสูงตัวเสา · peak ยอดเสาสายดิน (0 = ไม่มี)
     arms [z, y0, y1] คานขวาง · ph [y, z] ปลายคานที่แขวนลูกถ้วย · ins ความยาวลูกถ้วย · ew [y, z] จุดยึดสายดิน · posts [y, z0, z1] เสายอดสายดิน */
  var FAM = {
    barrel: { lat: 1, bw: 0.11, tw: 0.032, zt: 0.9, peak: 1, ins: 0.05, arms: [[0.62, -0.16, 0.16], [0.75, -0.2, 0.2], [0.88, -0.15, 0.15]],
      ph: [[-0.16, 0.62], [0.16, 0.62], [-0.2, 0.75], [0.2, 0.75], [-0.15, 0.88], [0.15, 0.88]], ew: [[0, 1]] },
    two: { lat: 1, bw: 0.11, tw: 0.035, zt: 0.86, peak: 1, ins: 0.05, arms: [[0.7, -0.3, 0.3], [0.84, -0.17, 0.17]],
      ph: [[-0.3, 0.7], [-0.17, 0.7], [0.17, 0.7], [0.3, 0.7], [-0.17, 0.84], [0.17, 0.84]], ew: [[0, 1]] },
    one: { lat: 1, bw: 0.12, tw: 0.05, zt: 0.74, peak: 0, ins: 0.05, arms: [[0.76, -0.36, 0.36]],
      ph: [[-0.3, 0.76], [0, 0.76], [0.3, 0.76]], ew: [[-0.2, 0.98], [0.2, 0.98]], posts: [[-0.2, 0.76, 0.98], [0.2, 0.76, 0.98]] },
    delta: { lat: 1, bw: 0.1, tw: 0.035, zt: 0.82, peak: 1, ins: 0.05, arms: [[0.7, -0.26, 0.26], [0.88, 0, 0.12]],
      ph: [[-0.26, 0.7], [0.26, 0.7], [0.12, 0.88]], ew: [[0, 1]] },
    flag: { lat: 1, bw: 0.1, tw: 0.032, zt: 0.9, peak: 1, ins: 0.05, arms: [[0.62, 0, 0.2], [0.75, 0, 0.2], [0.88, 0, 0.2]],
      ph: [[0.2, 0.62], [0.2, 0.75], [0.2, 0.88]], ew: [[0, 1]] },
    pole: { lat: 0, pole: [0.022, 0.012], ins: 0.04, arms: [[0.72, -0.085, 0.085], [0.82, -0.085, 0.085], [0.92, -0.085, 0.085]],
      ph: [[-0.085, 0.72], [0.085, 0.72], [-0.085, 0.82], [0.085, 0.82], [-0.085, 0.92], [0.085, 0.92]], ew: [[0, 1]] },
    portal: { lat: 0, portal: 0.55, ins: 0.07, arms: [[0.94, -0.62, 0.62]], ph: [[-0.36, 0.94], [0, 0.94], [0.36, 0.94]], ew: [] }
  };
  var FAM_TH = { barrel: "ทรงถัง แขน 3 ชั้น (แบบทั่วไป)", two: "แขน 2 ชั้น", one: "แขนชั้นเดียว", delta: "เดลต้า", flag: "แขนข้างเดียว", pole: "เสาเดี่ยวแขน 3 ชั้น", portal: "โครงพอร์ทัล" };

  var H = null, T = null, D = null, map = null;
  var want = false, loading = null, failed = false, model = null, group = null, waitBound = false, uiBuilt = false;
  var steelMat = null, latMat = null, wireMat = null, hoverMat = null, hoverLat = null, selMat = null, selLat = null, selWireMat = null, latTex = null;
  var hoverIdx = -1, selIdx = -1, hoverObj = null, selObj = null, hl2d = false;

  function $(s) { return document.querySelector(s); }
  function ico(n) { return '<svg class="mdico"><use href="#i-' + n + '"></use></svg>'; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(v, d) { return Number(v).toLocaleString("th-TH", { maximumFractionDigits: d || 0 }); }
  // ชื่อสาย: โหมดภาษาอังกฤษใช้ name:en จากข้อมูลชั้น 2 มิติ (bkk-power-data.js) ก่อน · ชื่อภาษาไทยห่อ translate="no"
  function isEN() { return !!(window.MDI18N && window.MDI18N.lang === "en"); }
  function wayName(w) {
    var th = w[4] || "";
    if (!isEN()) return th;
    var P = window.BKK_POWER, L = window.BKK_POWER_DATA && window.BKK_POWER_DATA.L, i = P && P.lineById ? P.lineById(w[0]) : -1;
    return (i >= 0 && L && L[i] && L[i][5]) || th;
  }
  function nameHTML(s) { return /[฀-๿]/.test(s) ? '<span translate="no">' + esc(s) + '</span>' : esc(s); }
  function thDate(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? +m[3] + " " + TH_MON[+m[2] - 1] + " " + (+m[1] + 543) : ""; }
  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src; s.async = true; s.onload = ok; s.onerror = function () { bad(new Error("load " + src)); };
      document.head.appendChild(s);
    });
  }
  function themeName() { return H ? H.theme() : "dark"; }
  function ensureData() {
    return window.BKK_POWER3D_DATA ? Promise.resolve() : loadScript(DATA_URL);
  }
  function ensureLoaded() {
    if (loading) return loading;
    loading = Promise.all([H.ensure(), ensureData()]).then(function () {
      T = H.THREE(); D = window.BKK_POWER3D_DATA;
      if (!T || !D) throw new Error("THREE/BKK_POWER3D_DATA missing");
      buildModel();
    }).catch(function (e) {
      failed = true;
      console.warn("power 3D:", e);
    }).then(function () { notify(); });
    notify();
    return loading;
  }
  function notify() { if (window.BKK_POWER && window.BKK_POWER.set3dFade) window.BKK_POWER.set3dFade(want && !!model); }

  /* ------------------------------------------------------------ วัสดุ */
  // ลายโครงถัก: ขาเสาสองข้าง + เหล็กค้ำไขว้ X + คานนอน (พื้นโปร่ง ใช้ alphaTest ตัดส่วนว่างทิ้ง)
  function latticeTexture() {
    var W = 64, HH = 128, c = document.createElement("canvas");
    c.width = W; c.height = HH;
    var g = c.getContext("2d");
    g.clearRect(0, 0, W, HH);
    g.strokeStyle = "#fff"; g.lineCap = "square";
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(3, 0); g.lineTo(3, HH); g.moveTo(W - 3, 0); g.lineTo(W - 3, HH); g.stroke();
    g.lineWidth = 4.5;
    for (var p = 0; p < 2; p++) {
      var y0 = p * HH / 2, y1 = y0 + HH / 2;
      g.beginPath(); g.moveTo(3, y0); g.lineTo(W - 3, y1); g.moveTo(W - 3, y0); g.lineTo(3, y1); g.stroke();
      g.beginPath(); g.moveTo(0, y0 + 2); g.lineTo(W, y0 + 2); g.stroke();
    }
    var tex = new T.CanvasTexture(c);
    tex.wrapS = T.ClampToEdgeWrapping; tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  function makeMaterials() {
    var th = themeName(), pal = H.palette();
    latTex = latticeTexture();
    steelMat = new T.MeshPhongMaterial({ color: STEEL[th] || STEEL.dark, flatShading: true, shininess: 0, specular: 0x000000, side: T.DoubleSide });
    // โปร่งแสงได้ (ไม่ตัดขาดที่ alphaTest อย่างเดียว) — มองไกล mipmap เฉลี่ยลายจนจาง เสาจึงค่อย ๆ จางแทนการหายวูบ
    latMat = new T.MeshPhongMaterial({ color: STEEL[th] || STEEL.dark, map: latTex, transparent: true, alphaTest: 0.2, flatShading: true, shininess: 0, specular: 0x000000, side: T.DoubleSide });
    wireMat = new T.LineBasicMaterial({ vertexColors: true, color: WIRE_MUL[th] || WIRE_MUL.dark, transparent: true, opacity: 0.95 });
    var glow = function (o) { return new T.MeshBasicMaterial({ color: pal.glow, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); };
    var glowLat = function (o) { return new T.MeshBasicMaterial({ color: pal.glow, map: latTex, alphaTest: 0.4, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }); };
    hoverMat = glow(0.45); selMat = glow(0.8);
    hoverLat = glowLat(0.45); selLat = glowLat(0.85);
    selWireMat = new T.LineBasicMaterial({ color: pal.glow, transparent: true, opacity: 0.95 });
  }

  /* ------------------------------------------------------------ ตัวสร้างรูปทรง */
  function Builder() { this.cp = []; this.ci = []; this.tp = []; this.tu = []; this.ti = []; }
  Builder.prototype.v = function (x, y, z) { this.cp.push(x, y, z); return this.cp.length / 3 - 1; };
  Builder.prototype.q = function (a, b, c, d) { this.ci.push(a, b, c, a, c, d); };
  Builder.prototype.tv = function (p, u, v) { this.tp.push(p[0], p[1], p[2]); this.tu.push(u, v); return this.tp.length / 3 - 1; };
  Builder.prototype.tq = function (a, b, c, d) { this.ti.push(a, b, c, a, c, d); };

  // คานสี่เหลี่ยมจาก a ถึง b (พิกัดฉาก) หน้าตัดกว้าง w สูง h
  function beam(B, a, b, w, h) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    dx /= L; dy /= L; dz /= L;
    var sx = dy, sy = -dx, sl = Math.sqrt(sx * sx + sy * sy);
    if (sl < 1e-6) { sx = 1; sy = 0; sl = 1; }
    sx /= sl; sy /= sl;
    var ux = sy * dz, uy = -sx * dz, uz = sx * dy - sy * dx;
    var hw = w / 2, hh = h / 2, o = B.cp.length / 3;
    [a, b].forEach(function (p) {
      B.v(p[0] - sx * hw - ux * hh, p[1] - sy * hw - uy * hh, p[2] - uz * hh);
      B.v(p[0] + sx * hw - ux * hh, p[1] + sy * hw - uy * hh, p[2] - uz * hh);
      B.v(p[0] + sx * hw + ux * hh, p[1] + sy * hw + uy * hh, p[2] + uz * hh);
      B.v(p[0] - sx * hw + ux * hh, p[1] - sy * hw + uy * hh, p[2] + uz * hh);
    });
    for (var i = 0; i < 4; i++) B.q(o + i, o + (i + 1) % 4, o + 4 + (i + 1) % 4, o + 4 + i);
    B.q(o + 4, o + 5, o + 6, o + 7);
  }

  // เสา 1 ต้นลง builder · infl > 1 = ขยายเล็กน้อยสำหรับแสงไฮไลต์
  function emitTower(B, t, infl) {
    var F = FAM[t.fam], s = t.Hl * (infl || 1), c = Math.cos(t.th), si = Math.sin(t.th), x0 = t.x, y0 = t.y;
    function P(lx, ly, lz) { return [x0 + (lx * c - ly * si) * s, y0 + (lx * si + ly * c) * s, lz * s]; }
    var i, k;
    if (F.lat) {
      // ขาเสา 4 ต้น + ผิวโครงถัก 4 ด้าน
      var cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      var legW = 0.016 * s, pan = Math.max(3, Math.round(F.zt * 8));
      for (k = 0; k < 4; k++) beam(B, P(cs[k][0] * F.bw, cs[k][1] * F.bw, 0), P(cs[k][0] * F.tw, cs[k][1] * F.tw, F.zt), legW, legW);
      for (k = 0; k < 4; k++) {
        var a = cs[k], b = cs[(k + 1) % 4];
        var v0 = B.tv(P(a[0] * F.bw, a[1] * F.bw, 0), 0, 0), v1 = B.tv(P(b[0] * F.bw, b[1] * F.bw, 0), 1, 0);
        var v2 = B.tv(P(b[0] * F.tw, b[1] * F.tw, F.zt), 1, pan), v3 = B.tv(P(a[0] * F.tw, a[1] * F.tw, F.zt), 0, pan);
        B.tq(v0, v1, v2, v3);
      }
      if (F.peak) {
        var pw = 0.008, pk = Math.max(1, Math.round((F.peak - F.zt) * 8));
        for (k = 0; k < 4; k++) beam(B, P(cs[k][0] * F.tw, cs[k][1] * F.tw, F.zt), P(cs[k][0] * pw, cs[k][1] * pw, F.peak), legW * 0.7, legW * 0.7);
        for (k = 0; k < 4; k++) {
          var a2 = cs[k], b2 = cs[(k + 1) % 4];
          var w0 = B.tv(P(a2[0] * F.tw, a2[1] * F.tw, F.zt), 0, 0), w1 = B.tv(P(b2[0] * F.tw, b2[1] * F.tw, F.zt), 1, 0);
          var w2 = B.tv(P(b2[0] * pw, b2[1] * pw, F.peak), 1, pk), w3 = B.tv(P(a2[0] * pw, a2[1] * pw, F.peak), 0, pk);
          B.tq(w0, w1, w2, w3);
        }
      }
      if (F.posts) F.posts.forEach(function (p) { beam(B, P(0, p[0], p[1]), P(0, p[0], p[2]), 0.016 * s, 0.016 * s); });
    } else if (F.pole) {
      // เสาเดี่ยวเรียวขึ้น (หน้าตัดสี่เหลี่ยม)
      var b0 = F.pole[0], b1 = F.pole[1], o = B.cp.length / 3;
      [[b0, 0], [b1, 1]].forEach(function (r) {
        B.v.apply(B, P(-r[0], -r[0], r[1])); B.v.apply(B, P(r[0], -r[0], r[1])); B.v.apply(B, P(r[0], r[0], r[1])); B.v.apply(B, P(-r[0], r[0], r[1]));
      });
      for (i = 0; i < 4; i++) B.q(o + i, o + (i + 1) % 4, o + 4 + (i + 1) % 4, o + 4 + i);
      B.q(o + 4, o + 5, o + 6, o + 7);
    } else if (F.portal) {
      var pp = F.portal, ww = 0.06 * s;
      beam(B, P(0, -pp, 0), P(0, -pp, 1), ww, ww);
      beam(B, P(0, pp, 0), P(0, pp, 1), ww, ww);
    }
    // คานขวาง (แขนเสา)
    F.arms.forEach(function (a) {
      var thick = F.portal ? 0.07 : F.pole ? 0.014 : 0.022, deep = F.portal ? 0.06 : F.pole ? 0.014 : 0.03;
      beam(B, P(0, a[1], a[0]), P(0, a[2], a[0]), deep * s, thick * s);
    });
  }

  // จุดแขวนสาย (ปลายลูกถ้วย) ของเสาในพิกัดฉาก เรียงจากซ้ายไปขวาของทิศช่วงสาย (sg = ±1 กลับด้านเมื่อเสาหันสวนทาง)
  function attach(t, sg) {
    var F = FAM[t.fam], s = t.Hl, c = Math.cos(t.th), si = Math.sin(t.th);
    var P = function (ly, lz) { return [t.x - ly * si * s, t.y + ly * c * s, lz * s]; };
    var ph = F.ph.map(function (p) { return { p: P(p[0], p[1] - F.ins), top: P(p[0], p[1]), key: p[0] * sg, z: p[1] }; });
    ph.sort(function (a, b) { return b.key - a.key || a.z - b.z; });
    var ew = F.ew.map(function (p) { return { p: P(p[0], p[1]), key: p[0] * sg }; });
    ew.sort(function (a, b) { return b.key - a.key; });
    return { ph: ph, ew: ew };
  }
  function pairUp(A, B2, cb) {
    var m = Math.min(A.length, B2.length);
    if (!m) return;
    for (var k = 0; k < m; k++) {
      var ia = m === A.length ? k : Math.round(k * (A.length - 1) / Math.max(1, m - 1));
      var ib = m === B2.length ? k : Math.round(k * (B2.length - 1) / Math.max(1, m - 1));
      if (m === 1) { ia = A.length >> 1; ib = B2.length >> 1; }
      cb(A[ia], B2[ib]);
    }
  }
  function hexRGB(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  var SILVER = hexRGB("#e3e9f0"), EARTH = hexRGB("#8e99a5"), INSUL = hexRGB("#59636f");
  // สายหนึ่งช่วง: พาราโบลาห้อยตกท้องช้างตามระยะห่างเสา (ค่าประมาณ 3% ของช่วง 1.5–18 ม.)
  function emitSpan(W, a, b, k, col) {
    var dx = b[0] - a[0], dy = b[1] - a[1], Lm = Math.sqrt(dx * dx + dy * dy) / k;
    var sag = Math.max(1.5, Math.min(18, Lm * 0.03)) * k, n = Math.max(3, Math.min(12, Math.ceil(Lm / 40)));
    var px = a[0], py = a[1], pz = a[2];
    for (var i = 1; i <= n; i++) {
      var f = i / n, x = a[0] + dx * f, y = a[1] + dy * f, z = a[2] + (b[2] - a[2]) * f - 4 * sag * f * (1 - f);
      W.p.push(px, py, pz, x, y, z);
      W.c.push(col[0], col[1], col[2], col[0], col[1], col[2]);
      px = x; py = y; pz = z;
    }
  }

  /* ------------------------------------------------------------ สร้างโมเดล */
  function familyOf(tr, cls, circ) {
    var kind = tr[2], des = D.designs[tr[4]] || "";
    if (kind === 2 || des === "portal" || des === "h-frame") return "portal";
    if (kind === 1) return "pole";
    if (/one-level|guyed|monopolar/.test(des) || cls === "D") return "one";
    if (/delta|triangle|y-frame/.test(des)) return "delta";
    if (/two-level|donau/.test(des)) return "two";
    if (/flag|asymmetric/.test(des)) return "flag";
    if (!des && circ === 1) return "delta";
    return "barrel";
  }
  function buildModel() {
    makeMaterials();
    group = new T.Group();
    group.visible = want;
    H.scene().add(group);
    var TT = D.T, q = D.q, towers = [], towerOf = {}, pos = {};
    var P3 = function (ti) {
      if (pos[ti]) return pos[ti];
      var r = TT[ti], lon = r[0] / q, lat = r[1] / q, p = H.toLocal(lon, lat);
      p.k = H.kAt(lat); p.lon = lon; p.lat = lat;
      return (pos[ti] = p);
    };
    // 1) เสาทุกต้น: ชั้นแรงดันสูงสุดของสายที่ผ่าน + ทิศของแนวสาย
    D.W.forEach(function (w, wi) {
      var run = w[9];
      run.forEach(function (ti, j) {
        if (TT[ti][2] < 0) return;
        var id = towerOf[ti];
        if (id == null) {
          id = towerOf[ti] = towers.length;
          var p = P3(ti);
          var pa = P3(run[Math.max(0, j - 1)]), pb = P3(run[Math.min(run.length - 1, j + 1)]);
          towers.push({ ti: ti, x: p.x, y: p.y, k: p.k, th: Math.atan2(pb.y - pa.y, pb.x - pa.x), ways: [], cls: w[1], wPrim: wi });
        }
        var t = towers[id];
        t.ways.push(wi);
        if (RANK[w[1]] > RANK[t.cls]) { t.cls = w[1]; t.wPrim = wi; }
      });
    });
    // 2) ชนิด รูปทรง ความสูง
    towers.forEach(function (t) {
      var r = TT[t.ti], kind = r[2], hd = HDEF[t.cls] || HDEF["?"];
      t.fam = familyOf(r, t.cls, D.W[t.wPrim][3]);
      var hm = r[3] || (kind === 1 ? hd[1] : kind === 2 ? hd[2] : kind === 3 ? hd[0] * 0.85 : hd[0]);
      t.Hm = hm; t.Hl = hm * t.k; t.est = !r[3];
    });
    // 3) ช่วงสาย
    var spans = [];
    D.W.forEach(function (w, wi) {
      var sup = w[9].filter(function (ti) { return TT[ti][2] >= 0; });
      for (var j = 0; j < sup.length - 1; j++) {
        var A = towers[towerOf[sup[j]]], B2 = towers[towerOf[sup[j + 1]]];
        if (!A || !B2 || A === B2) continue;
        var dm = Math.hypot(B2.x - A.x, B2.y - A.y) / A.k;
        if (dm < 2) continue;
        spans.push({ a: towerOf[sup[j]], b: towerOf[sup[j + 1]], w: wi, m: dm });
      }
    });
    // 4) แบ่งก้อนตามพื้นที่ (ตัดส่วนนอกจอทิ้งได้)
    var chunks = {};
    var chunkOf = function (x, y) {
      var key = Math.floor(x / CHUNK_M) + ":" + Math.floor(y / CHUNK_M);
      return chunks[key] || (chunks[key] = { B: new Builder(), W: { p: [], c: [] }, towers: [] });
    };
    towers.forEach(function (t, i) {
      var ch = chunkOf(t.x, t.y);
      emitTower(ch.B, t, 1);
      ch.towers.push(i);
      // ลูกถ้วย (เส้นสั้นจากปลายคานลงมาถึงจุดแขวนสาย)
      var at = attach(t, 1);
      at.ph.forEach(function (o) {
        ch.W.p.push(o.top[0], o.top[1], o.top[2], o.p[0], o.p[1], o.p[2]);
        ch.W.c.push(INSUL[0], INSUL[1], INSUL[2], INSUL[0], INSUL[1], INSUL[2]);
      });
    });
    spans.forEach(function (sp) {
      var A = towers[sp.a], B2 = towers[sp.b], w = D.W[sp.w];
      var dx = B2.x - A.x, dy = B2.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      var sa = (-Math.sin(A.th) * nx + Math.cos(A.th) * ny) >= 0 ? 1 : -1;
      var sb = (-Math.sin(B2.th) * nx + Math.cos(B2.th) * ny) >= 0 ? 1 : -1;
      var aa = attach(A, sa), bb = attach(B2, sb);
      var ch = chunkOf((A.x + B2.x) / 2, (A.y + B2.y) / 2);
      var col = mix(SILVER, hexRGB(VCOL[w[1]] || VCOL["?"]), 0.42);
      pairUp(aa.ph, bb.ph, function (p, r) { emitSpan(ch.W, p.p, r.p, A.k, col); });
      pairUp(aa.ew, bb.ew, function (p, r) { emitSpan(ch.W, p.p, r.p, A.k, EARTH); });
    });
    // 5) สร้าง mesh ของแต่ละก้อน
    var list = [], towerMeshes = [], wireMeshes = [];
    Object.keys(chunks).forEach(function (key) {
      var ch = chunks[key], B = ch.B;
      var sphere = null;
      if (B.cp.length) {
        var g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(B.cp, 3));
        g.setIndex(new T.BufferAttribute(new Uint32Array(B.ci), 1));
        g.computeBoundingSphere();
        sphere = g.boundingSphere;
        var m = new T.Mesh(g, steelMat);
        m.matrixAutoUpdate = false;
        group.add(m); towerMeshes.push(m);
      }
      if (B.tp.length) {
        var tg = new T.BufferGeometry();
        tg.setAttribute("position", new T.Float32BufferAttribute(B.tp, 3));
        tg.setAttribute("uv", new T.Float32BufferAttribute(B.tu, 2));
        tg.setIndex(new T.BufferAttribute(new Uint32Array(B.ti), 1));
        tg.computeBoundingSphere();
        var tm = new T.Mesh(tg, latMat);
        tm.matrixAutoUpdate = false;
        group.add(tm); towerMeshes.push(tm);
      }
      if (ch.W.p.length) {
        var wg = new T.BufferGeometry();
        wg.setAttribute("position", new T.Float32BufferAttribute(ch.W.p, 3));
        wg.setAttribute("color", new T.Float32BufferAttribute(ch.W.c, 3));
        wg.computeBoundingSphere();
        var wl = new T.LineSegments(wg, wireMat);
        wl.matrixAutoUpdate = false;
        group.add(wl); wireMeshes.push(wl);
      }
      if (sphere && ch.towers.length) list.push({ sphere: sphere, towers: ch.towers });
      ch.B = null; ch.W = null;
    });
    model = { towers: towers, spans: spans, chunks: list, towerMeshes: towerMeshes, wireMeshes: wireMeshes, towerShown: null, wireShown: null };
    H.ready();
    H.repaint();
  }

  /* ---------------------------------------------------------- คลิก/ชี้ */
  // เรย์กับเสาแนวตั้ง (ทรงกระบอกรัศมี r จากพื้นถึงยอด) — คืนระยะตามเรย์ หรือ -1
  function rayTower(ray, t) {
    var o = ray.origin, d = ray.direction, len = t.Hl;
    var wx = o.x - t.x, wy = o.y - t.y, wz = o.z;
    var b = d.z, dW = d.x * wx + d.y * wy + d.z * wz, eW = wz, den = 1 - b * b, s;
    s = den < 1e-9 ? eW : (eW - b * dW) / den;
    s = Math.max(0, Math.min(len, s));
    var tt = b * s - dW;
    if (tt < 0) return -1;
    var cx = wx + tt * d.x, cy = wy + tt * d.y, cz = wz + tt * d.z - s;
    var r = Math.max(4 * t.k, t.Hl * (t.fam === "portal" ? 0.55 : t.fam === "pole" ? 0.09 : 0.14));
    return cx * cx + cy * cy + cz * cz <= r * r ? tt : -1;
  }
  function pick(ray) {
    if (!model || !model.towerShown) return null;
    var best = -1, bd = Infinity;
    for (var c = 0; c < model.chunks.length; c++) {
      var ch = model.chunks[c];
      if (!ray.intersectsSphere(ch.sphere)) continue;
      for (var i = 0; i < ch.towers.length; i++) {
        var d = rayTower(ray, model.towers[ch.towers[i]]);
        if (d >= 0 && d < bd) { bd = d; best = ch.towers[i]; }
      }
    }
    return best >= 0 ? { dist: bd, hit: best } : null;
  }
  function highlight(i, mat, lat) {
    var B = new Builder();
    emitTower(B, model.towers[i], 1.04);
    var grp = new T.Group();
    if (B.cp.length) {
      var g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(B.cp, 3));
      g.setIndex(B.ci);
      var m = new T.Mesh(g, mat); m.renderOrder = 5; m.matrixAutoUpdate = false; grp.add(m);
    }
    if (B.tp.length) {
      var tg = new T.BufferGeometry();
      tg.setAttribute("position", new T.Float32BufferAttribute(B.tp, 3));
      tg.setAttribute("uv", new T.Float32BufferAttribute(B.tu, 2));
      tg.setIndex(B.ti);
      var tm = new T.Mesh(tg, lat); tm.renderOrder = 5; tm.matrixAutoUpdate = false; grp.add(tm);
    }
    return grp;
  }
  function disposeGroup(o) { if (!o) return; o.traverse(function (x) { if (x.geometry) x.geometry.dispose(); }); group.remove(o); }
  function setHover(i) {
    if (i === hoverIdx) return;
    hoverIdx = i;
    disposeGroup(hoverObj); hoverObj = null;
    if (i >= 0 && i !== selIdx) { hoverObj = highlight(i, hoverMat, hoverLat); group.add(hoverObj); }
    H.repaint();
  }
  function setSelected(i) {
    selIdx = i;
    disposeGroup(selObj); selObj = null;
    if (hoverObj && i === hoverIdx) { disposeGroup(hoverObj); hoverObj = null; }
    if (i >= 0) {
      selObj = highlight(i, selMat, selLat);
      // สายทุกช่วงของสายส่งที่ผ่านเสาต้นนี้ — สว่างเป็นแนวให้เห็นทั้งเส้น
      var t = model.towers[i], W = { p: [], c: [] }, ways = {};
      t.ways.forEach(function (w) { ways[w] = 1; });
      model.spans.forEach(function (sp) {
        if (!ways[sp.w]) return;
        var A = model.towers[sp.a], B2 = model.towers[sp.b];
        var dx = B2.x - A.x, dy = B2.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        var sa = (-Math.sin(A.th) * nx + Math.cos(A.th) * ny) >= 0 ? 1 : -1, sb = (-Math.sin(B2.th) * nx + Math.cos(B2.th) * ny) >= 0 ? 1 : -1;
        pairUp(attach(A, sa).ph, attach(B2, sb).ph, function (p, r) { emitSpan(W, p.p, r.p, A.k, [1, 1, 1]); });
      });
      if (W.p.length) {
        var g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(W.p, 3));
        var ln = new T.LineSegments(g, selWireMat); ln.renderOrder = 6; ln.matrixAutoUpdate = false;
        selObj.add(ln);
      }
      group.add(selObj);
    }
    H.repaint();
  }

  /* --------------------------------------------------------------- การ์ด */
  var CSS = [
    // z 44 > แผงชั้น (43): แผงไฟฟ้าเปิดอยู่เสมอตอนดูเสา 3 มิติ — เดิมการ์ดจมใต้แผง; ตำแหน่งจริงบนจอคอมตั้งใน placeCard()
    "#pw3Card{position:absolute;right:14px;top:14px;width:330px;max-width:calc(100% - 28px);z-index:44;max-height:calc(100% - 28px);overflow:auto;",
    "background:var(--card-bg);border:1px solid var(--card-border);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.28);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);",
    "color:var(--text-main);font-size:12.5px;line-height:1.5;display:none}",
    "#pw3Card.open{display:block;animation:p3In .22s ease}@keyframes p3In{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}",
    ".p3-head{padding:14px 44px 10px 16px;border-bottom:1px solid var(--card-border)}",
    ".p3-type{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:800;color:var(--accent);background:var(--accent-soft);padding:2px 8px;border-radius:999px;margin-bottom:6px}",
    ".p3-type .mdico{width:12px;height:12px}.p3-dot{display:inline-block;width:9px;height:9px;border-radius:50%}",
    ".p3-name{margin:0;font-size:15.5px;font-weight:800;line-height:1.35}.p3-sub{margin:2px 0 0;font-size:11.5px;color:var(--text-sub)}",
    ".p3-x{position:absolute;top:10px;right:10px;width:28px;height:28px;border:0;border-radius:8px;cursor:pointer;background:var(--accent-soft);color:var(--text-main);font-size:17px;line-height:1}",
    ".p3-body{padding:12px 16px 14px}",
    ".p3-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:10px}",
    ".p3-cell{border:1px solid var(--card-border);border-radius:9px;padding:7px 9px}.p3-k{font-size:10.5px;font-weight:700;color:var(--text-sub)}",
    ".p3-v{font-size:15px;font-weight:800}.p3-v small{font-size:10.5px;font-weight:600;color:var(--text-muted);margin-left:3px}",
    ".p3-row{display:flex;gap:6px;margin-bottom:4px;font-size:12px}.p3-row b{flex:none;color:var(--text-sub);font-weight:700;min-width:84px}",
    ".p3-note{margin:10px 0 0;font-size:10.5px;color:var(--text-muted);line-height:1.5}",
    ".p3-actions{display:flex;gap:6px;margin-top:10px}",
    ".p3-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 10px;border-radius:9px;border:1px solid var(--card-border);background:none;color:var(--text-main);font:inherit;font-size:12px;font-weight:700;cursor:pointer;text-decoration:none}",
    ".p3-btn .mdico{width:13px;height:13px}.p3-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}"
  ].join("");
  function buildUI() {
    if (uiBuilt) return;
    uiBuilt = true;
    if (!$("#pw3Style")) {
      var st = document.createElement("style");
      st.id = "pw3Style"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    if (!$("#pw3Card")) {
      var card = document.createElement("div");
      card.id = "pw3Card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "ข้อมูลเสาส่งไฟฟ้า");
      ($(".stage") || document.body).appendChild(card);
      window.addEventListener("resize", placeCard);
    }
  }
  // พื้นที่แผนที่ที่ไม่ถูกแถบเครื่องมือ/แผงบัง (safeBox ของ bkk-power.js)
  function freeBox() { return window.BKK_POWER && window.BKK_POWER.freeBox ? window.BKK_POWER.freeBox() : null; }
  // จอคอม: วางการ์ดชิดขวาของพื้นที่ว่าง (ข้างแผงไฟฟ้า/ประปา) ใต้แถบเครื่องมือ — มือถือใช้กฎ CSS ใน bkk-city.html (ล่างจอ)
  // มือถือ: กฎนั้นให้สูงได้ 46vh ซึ่งขึ้นไปทับแถวปุ่มบนแถบเครื่องมือ → จำกัดให้ขอบบนอยู่ใต้ปุ่ม (ต้อง important ถึงชนะกฎของหน้า)
  function placeCard() {
    var card = $("#pw3Card"), B = freeBox(), par = card && card.offsetParent;
    if (!card) return;
    if (!B || !par || window.innerWidth <= 760) {
      card.style.right = card.style.top = card.style.maxHeight = "";
      var c = par && window.innerWidth <= 760 ? card.getBoundingClientRect() : null;
      var lim = c && c.height && window.BKK_POWER && window.BKK_POWER.barBottom ? window.BKK_POWER.barBottom(c.left, c.right) : 0;
      if (lim) card.style.setProperty("max-height", Math.max(140, Math.round(c.bottom - lim - 8)) + "px", "important");
      return;
    }
    var p = par.getBoundingClientRect();
    card.style.right = Math.max(14, Math.round(p.right - B.R)) + "px";
    card.style.top = Math.max(14, Math.round(B.T - p.top)) + "px";
    card.style.maxHeight = Math.max(160, Math.round(B.B - B.T)) + "px";
  }
  // กลางพื้นที่ที่มองเห็น (หักการ์ดเสาถ้าเปิดอยู่) เทียบกับกลางแผนที่ → offset ของ flyTo ให้เสาไม่ไปอยู่ใต้แผง
  function viewOffset() {
    var B = freeBox(), card = $("#pw3Card");
    if (!B) return [0, 0];
    var m = B.m, R = B.R, Bo = B.B;
    if (card && card.classList.contains("open")) {
      var c = card.getBoundingClientRect();
      if (c.width < m.width * 0.6) R = Math.min(R, c.left - 8); else Bo = Math.min(Bo, c.top - 8);
    }
    if (R - B.L < 80 || Bo - B.T < 80) return [0, 0];
    return [Math.round((B.L + R) / 2 - (m.left + m.width / 2)), Math.round((B.T + Bo) / 2 - (m.top + m.height / 2))];
  }
  function spanTo(t, wi) {
    var out = [null, null];
    model.spans.forEach(function (sp) {
      if (sp.w !== wi) return;
      if (model.towers[sp.b] === t) out[0] = sp.m;
      if (model.towers[sp.a] === t) out[1] = sp.m;
    });
    return out;
  }
  function showCard(i) {
    var card = $("#pw3Card");
    if (!card) return;
    var t = model.towers[i], r = D.T[t.ti], w = D.W[t.wPrim];
    var kv = w[2] ? w[2].split(";").join("/") + " kV" : CLS_TH[t.cls];
    var wn = wayName(w);
    var title = wn ? nameHTML(wn) : esc("สายส่ง " + (w[5] || kv));
    var des = D.designs[r[4]] || "";
    var kindTxt = r[7] === 2 ? "จุดหักมุมของแนวสาย (ไม่ได้ติดแท็กเสา)" : KIND_TH[r[2]] || KIND_TH[0];
    var sp = spanTo(t, t.wPrim);
    var spTxt = sp.filter(function (x) { return x != null; }).map(function (x) { return fmt(x); }).join(" / ");
    var others = t.ways.filter(function (x, j, a) { return a.indexOf(x) === j && x !== t.wPrim; })
      .map(function (x) { var o = D.W[x], n = wayName(o); return n ? nameHTML(n) : o[2] ? esc(o[2].split(";").join("/") + " kV") : ""; }).filter(Boolean);
    card.innerHTML =
      '<div class="p3-head"><div class="p3-type">' + ico("utility-pole") + ' เสาส่งไฟฟ้าแรงสูง · <i class="p3-dot" style="background:' + (VCOL[t.cls] || VCOL["?"]) + '"></i> ' + esc(kv) + '</div>' +
      '<h3 class="p3-name">' + title + '</h3>' +
      '<p class="p3-sub"><span>' + esc(kindTxt) + '</span>' + (des ? ' · <span>' + esc(DESIGN_TH[des] || des) + '</span>' : "") + '</p>' +
      '<button type="button" class="p3-x" aria-label="ปิด">×</button></div>' +
      '<div class="p3-body"><div class="p3-grid">' +
      '<div class="p3-cell"><div class="p3-k">' + (t.est ? "ความสูง (ประมาณ)" : "ความสูง (แท็ก OSM)") + '</div><div class="p3-v">' + fmt(t.Hm) + '<small>ม.</small></div></div>' +
      '<div class="p3-cell"><div class="p3-k">ระยะถึงเสาข้างเคียง</div><div class="p3-v">' + (spTxt || "–") + '<small>ม.</small></div></div>' +
      '<div class="p3-cell"><div class="p3-k">แรงดัน</div><div class="p3-v">' + esc(kv) + '</div></div>' +
      '<div class="p3-cell"><div class="p3-k">จำนวนวงจร</div><div class="p3-v">' + (w[3] ? fmt(w[3]) + '<small>วงจร</small>' : '<small>ไม่ระบุ</small>') + '</div></div>' +
      '</div>' +
      (r[6] ? '<div class="p3-row"><b>หมายเลขเสา</b><span>' + esc(r[6]) + '</span></div>' : "") +
      (w[5] ? '<div class="p3-row"><b>รหัสสาย</b><span>' + esc(w[5]) + '</span></div>' : "") +
      '<div class="p3-row"><b>ผู้ดูแล</b><span>' + (w[6] ? (OP_FULL[w[6]] ? esc(OP_FULL[w[6]]) : nameHTML(w[6])) : "ไม่ระบุใน OSM") + '</span></div>' +
      '<div class="p3-row"><b>รูปทรงที่วาด</b><span>' + esc(FAM_TH[t.fam]) + '</span></div>' +
      (others.length ? '<div class="p3-row"><b>สายอื่นบนเสานี้</b><span>' + others.slice(0, 4).join(" · ") + '</span></div>' : "") +
      '<div class="p3-actions"><button type="button" class="p3-btn primary" data-act="fly">' + ico("map-pin") + ' บินไปดู</button>' +
      '<a class="p3-btn" href="https://www.openstreetmap.org/node/' + r[5] + '" target="_blank" rel="noopener">' + ico("map") + ' ดูใน OSM</a></div>' +
      // แต่ละประโยคอยู่คนละ span → ตัวแปลจับทั้งประโยคได้ตรง ๆ
      '<p class="p3-note">' + (t.est ? "<span>ความสูงเสาเป็นค่าประมาณจากระดับแรงดันและชนิดเสา เพราะ OSM ไม่มีแท็กความสูงของเสาต้นนี้</span> · " : "") +
      (r[7] === 2 ? "<span>แนวสายช่วงนี้แทบไม่มีแท็กเสาใน OSM จึงวางเสาที่จุดหักมุมของแนวสาย</span> · " : "") +
      '<span>รูปทรงเป็นแบบจำลองทั่วไปตามแท็ก design/structure ไม่ใช่แบบก่อสร้างจริง</span> · <span>สายห้อยตกท้องช้างประมาณ 3% ของช่วง</span> · ' +
      '<span>ตำแหน่งเสา © OpenStreetMap contributors</span>' + (D.osm ? " · <span>ข้อมูล ณ " + esc(thDate(D.osm)) + "</span>" : "") + '</p></div>';
    card.classList.add("open");
    placeCard();
    card.querySelector(".p3-x").addEventListener("click", closeCard);
    card.querySelector('[data-act="fly"]').addEventListener("click", function () { flyToTower(t); });
    if (window.BKK_POWER && window.BKK_POWER.highlight) { window.BKK_POWER.highlight(w[0]); hl2d = true; }
  }
  function closeCard() {
    var card = $("#pw3Card");
    if (card) card.classList.remove("open");
    if (selIdx >= 0 && group) setSelected(-1);
    if (hl2d && window.BKK_POWER && window.BKK_POWER.highlight) { window.BKK_POWER.highlight(-1); hl2d = false; }
  }
  function flyToTower(t) {
    var ll = H.toLngLat(t.x, t.y);
    map.flyTo({ center: ll, zoom: Math.max(map.getZoom(), 16.4), pitch: 68, bearing: 90 - t.th * 180 / Math.PI + 70, offset: viewOffset(), duration: 1800, essential: true });
  }

  /* --------------------------------------------------------------- เปิด/ปิด */
  function boxInView() {
    var b = map.getBounds(), P = 0.04;
    return !(b.getEast() < BOX.w - P || b.getWest() > BOX.e + P || b.getNorth() < BOX.s - P || b.getSouth() > BOX.n + P);
  }
  function maybeLoad() {
    if (!want || loading || !map) return;
    if (map.getZoom() >= LOAD_ZOOM && boxInView()) ensureLoaded().then(apply);
  }
  function apply() {
    if (!model) return;
    H.show(MOD_ID, want);
    notify();
  }
  function setVisible(v) {
    want = !!v;
    if (!want) {
      if (group) H.show(MOD_ID, false);
      closeCard();
      if (model) setHover(-1);
      notify();
      return;
    }
    if (failed) { failed = false; loading = null; }
    if (model) { apply(); return; }
    if (map && !waitBound) { waitBound = true; map.on("moveend", maybeLoad); }
    maybeLoad();
    notify();
  }
  // บินไปช่วงกลางของสาย 500 kV ที่มีเสามากที่สุดในกรอบ (หรือระดับแรงดันสูงสุดที่มี)
  function flyTo() {
    ensureData().then(function () {
      var d = window.BKK_POWER3D_DATA, best = null;
      d.W.forEach(function (w) {
        var n = w[9].filter(function (ti) { return d.T[ti][2] >= 0; }).length, sc = RANK[w[1]] * 10000 + n;
        if (!best || sc > best.sc) best = { w: w, sc: sc };
      });
      if (!best) return;
      var sup = best.w[9].filter(function (ti) { return d.T[ti][2] >= 0; });
      var a = d.T[sup[sup.length >> 1]], b = d.T[sup[Math.min(sup.length - 1, (sup.length >> 1) + 1)]];
      var lat = a[1] / d.q, lon = a[0] / d.q;
      var brg = Math.atan2((b[0] - a[0]) * Math.cos(lat * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI;
      map.flyTo({ center: [lon, lat], zoom: 16.2, pitch: 68, bearing: brg + 70, offset: viewOffset(), duration: 2600, essential: true });
      if (!loading) ensureLoaded().then(apply);
    }).catch(function (e) { console.warn("power 3D data:", e); });
  }

  /* -------------------------------------------------------------- mount */
  function mount(m) {
    map = m;
    H = window.BKK_3D;
    if (!H) { console.warn("bkk-power3d: ต้องโหลด bkk-3d-host.js ก่อน"); return; }
    H.attach(m);
    buildUI();
    if (want && model) H.show(MOD_ID, true);
  }

  window.BKK_POWER3D = {
    mount: mount,
    setVisible: setVisible,
    flyTo: flyTo,
    state: function () { return { want: want, loading: !!loading && !model && !failed, loaded: !!model, error: failed }; },
    select: function (i) { if (model && model.towers[i]) { setSelected(i); showCard(i); return true; } return false; },
    debug: function () {
      return {
        want: want, loaded: !!model, failed: failed, layer: !!(map && map.getLayer("bkk-3d-world")),
        towers: model ? model.towers.length : 0, spans: model ? model.spans.length : 0, chunks: model ? model.chunks.length : 0,
        towerShown: model && model.towerShown, wireShown: model && model.wireShown,
        fam: model ? model.towers.reduce(function (o, t) { o[t.fam] = (o[t.fam] || 0) + 1; return o; }, {}) : null,
        tris: model ? model.towerMeshes.reduce(function (s, m) { return s + (m.geometry.index ? m.geometry.index.count / 3 : 0); }, 0) : 0,
        wireSegs: model ? model.wireMeshes.reduce(function (s, m) { return s + m.geometry.attributes.position.count / 2; }, 0) : 0
      };
    },
    internals: function () { return { model: model, group: group }; }
  };

  // ลงทะเบียนกับฉากกลาง (host เรียกตอนคลิก/ชี้/สลับธีม/วาดทุกเฟรม)
  (function register() {
    var H0 = window.BKK_3D;
    if (!H0) return;
    H0.register({
      id: MOD_ID,
      get group() { return group; },
      pick: pick,
      click: function (i) { setSelected(i); showCard(i); },
      hover: function (i) { if (group) setHover(i == null ? -1 : i); },
      clear: closeCard,
      frame: function (z) {
        if (!model) return;
        var tw = z >= TOWER_ZOOM, wr = z >= WIRE_ZOOM, i;
        if (tw !== model.towerShown) { model.towerShown = tw; for (i = 0; i < model.towerMeshes.length; i++) model.towerMeshes[i].visible = tw; }
        if (wr !== model.wireShown) { model.wireShown = wr; for (i = 0; i < model.wireMeshes.length; i++) model.wireMeshes[i].visible = wr; }
        if (selObj) selObj.visible = tw;
        if (hoverObj) hoverObj.visible = tw;
      },
      theme: function (name, pal) {
        if (!model) return;
        steelMat.color.set(STEEL[name] || STEEL.dark);
        latMat.color.set(STEEL[name] || STEEL.dark);
        wireMat.color.set(WIRE_MUL[name] || WIRE_MUL.dark);
        [hoverMat, selMat, hoverLat, selLat, selWireMat].forEach(function (m) { m.color.set(pal.glow); });
      }
    });
  })();
})();
