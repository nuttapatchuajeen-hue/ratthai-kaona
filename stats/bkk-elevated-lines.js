/**
 * bkk-elevated-lines.js
 * "สายทางด่วน" ของชั้นทางยกระดับ 3 มิติ — bkk-elevated.js โหลดไฟล์นี้กับ bkk-ramps-data.js ให้เองตอนเปิดชั้น
 *
 * - สีประจำสายบนพื้นทาง กำแพงกันตก และแถบเส้นตอนซูมไกล (สีของแผนที่นี้เอง ไม่ใช่สีทางการ) · ลูกศรทิศรถ
 * - หมุดทางขึ้น (ลูกศรขึ้น) ทางลง (ลูกศรลง) ทางเชื่อมระหว่างสาย · ป้ายชื่อสายและทางแยกต่างระดับสองภาษา
 * - การ์ด "ทางด่วนทุกสาย": แตะชื่อสาย = ดูเฉพาะสายนั้น · แตะชื่อบนป้าย = หาทางขึ้น-ลงที่ป้ายบอกชื่อนั้น
 * - ข้อมูลสร้างด้วย stats/bkk-ramps-build/build.py (OpenStreetMap ผ่าน Overture Maps)
 *
 * ชื่อสาย ถนน ด่าน และป้าย มีไทย/อังกฤษในข้อมูลอยู่แล้ว → ไฟล์นี้เลือกภาษาเองและติด .notranslate ส่วนคำบนปุ่มให้ js/i18n.js แปลตามปกติ
 */
(function () {
  "use strict";

  // [ธีมสว่าง/ซันเซ็ต, ธีมมืด] — คู่สายที่เชื่อมกันแยกออกได้ทั้งตาปกติและตาบอดสี (ΔE OKLab ≥ 18 / ≥ 9)
  // มอเตอร์เวย์ใช้สีกลางสีเดียวกันหมด แยกด้วยหมายเลขบนป้าย
  var COL = {
    cmn: ["#b3201f", "#d3203a"], sr: ["#1172e0", "#2f86e4"], cr: ["#dcae1c", "#edc21f"], s1: ["#978edc", "#a5a0e6"], bw: ["#6b27c8", "#8446ec"],
    kc: ["#168a32", "#3c9a48"], r3: ["#f57ff0", "#f58af6"], ur: ["#c35389", "#d2668b"], pr: ["#2cbaaa", "#4fc9b0"], dmt: ["#ef6d12", "#f47e11"],
    m: ["#3d4654", "#c4d0df"]
  };
  var KIND = [
    { th: "ทางขึ้น", c: "#0b8f4d", arrow: "M12 19V6M6 11l6-6 6 6" },
    { th: "ทางลง", c: "#cf2b3c", arrow: "M12 5v13M6 13l6 6 6-6" },
    { th: "ทางเชื่อมสาย", c: "#2458d6", arrow: "M4 9h15l-4-4M20 15H5l4 4" }
  ];
  var LANE_W = [0, 5, 8.4, 11.8, 15.2, 18.6, 22];     // ความกว้างตามจำนวนเลน — ชุดเดียวกับ bkk-elevated-data.js
  var ARROW_STEP = 60, ARROW_LEVELS = 7, ARROW_CELL = 8000, ARROW_PX = 130;
  var MARK_PX = 23, MARK_GAP = 27, MARK_ZOOM = 12.3;  // ขนาดหมุด · ระยะห่างขั้นต่ำบนจอ · ซูมที่เริ่มแสดงเมื่อไม่ได้กรอง
  var BAND_FADE = [14.7, 15.5];                       // แถบเส้นจางหายไปช่วงนี้ เหลือพื้นทางจริงที่ลงสีเดียวกัน

  var C = null, H = null, T = null, G = null, map = null;
  var lines = [], ways = [], lineByWay = {}, ramps = [];
  var band = null, arrows = [], marks = null, U = null, anchors = [], group = null;
  var only = -1, sign = -1, kinds = [true, true, true];
  var dock = null;                                    // แผงทางด่วน (bkk-toll.js) เปิดอยู่ = ลำดับสายที่แผงเลือก (ว่าง = ทุกสาย)
  var view = null, ramp = null, hov = null, box = null, tip = null, tags = {}, laidAt = 0;

  function en() { return !!(window.MDI18N && window.MDI18N.lang === "en"); }
  function pickName(p) { return en() && p[1] ? p[1] : p[0]; }
  function esc(s) { return C.esc(s); }
  function base() { return dock && dock.length === 1 ? dock[0] : -1; }
  function shown(li) { return only >= 0 ? only === li : !dock || !dock.length || dock.indexOf(li) >= 0; }

  /* ------------------------------------------------------------------- สี */
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, f) {
    var p = rgb(a), q = rgb(b);
    return "#" + p.map(function (v, i) { return ("0" + Math.round(v + (q[i] - v) * f).toString(16)).slice(-2); }).join("");
  }
  function color(li) { return COL[lines[li].m ? "m" : lines[li].key][H.theme() === "dark" ? 1 : 0]; }
  /* สีพื้นทาง + เส้นจราจร (เส้นเข้มบนพื้นสีอ่อน) · ทางเชื่อมหม่นกว่าสายหลักเล็กน้อย */
  function paint(li, link) {
    var c = mix(color(li), "#39414d", link ? 0.34 : 0.08), v = rgb(c), pale = (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) > 150;
    var w = pale ? "rgba(16,22,34,.7)" : "rgba(255,255,255,.95)";
    return { asphalt: c, white: w, yellow: w };
  }
  function parapet(li) { return mix(color(li), "#ffffff", 0.28); }

  /* ---------------------------------------------------------------- ข้อมูล */
  function init(ctx) {
    C = ctx; H = C.H; T = C.T; map = C.map; G = window.BKK_RAMPS;
    lines = G.lines.map(function (l, i) { return { i: i, key: l[0], name: [l[1], l[2]], m: /^m\d/.test(l[0]), n: [0, 0, 0], box: null }; });
    var id = 0;
    ways = G.way.map(function (d, i) { id += d; lineByWay[id] = G.wayLine[i]; return id; });
    ramps = G.ramps.map(function (r, i) {
      var lon = r[1] / 1e6, lat = r[2] / 1e6, q = H.toLocal(lon, lat), k = H.kAt(lat);
      lines[r[4]].n[r[0]]++;
      return { i: i, kind: r[0], lon: lon, lat: lat, x: q.x, y: q.y, z: (r[3] / 10 + 1.2) * k, line: r[4], line2: r[5], road: r[6], toll: r[7],
        sign: r[8], ways: r[9].map(function (w) { return ways[w]; }), osm: r[10], jct: r[11], next: r[12] || [], min: 99 };
    });
    window.addEventListener("md-langchange", function () { clearTags(); if (view === "home") openHome(); else if (view === "ramp") openRamp(ramp); H.repaint(); });
  }
  function lineOf(rec) { var l = lineByWay[rec.i]; return rec.u || l == null ? -1 : l; }
  /* ช่วงที่ทางด่วนวิ่งบนดิน (ชั้นทางยกระดับเดิมมีแต่สะพาน) → เส้นละ { pts, width, lanes, line, link } */
  function flats() {
    return G.flats.map(function (f) {
      var X = 0, Y = 0, p = f[3], pts = [], s = 0;
      for (var i = 0; i < p.length; i += 2) {
        X += p[i]; Y += p[i + 1];
        var q = H.toLocal(X / 1e6, Y / 1e6), a = pts[pts.length - 1];
        q.k = H.kAt(Y / 1e6); q.h = 0;
        if (a) s += Math.hypot(q.x - a.x, q.y - a.y) / q.k;
        q.s = s;
        pts.push(q);
      }
      return { pts: pts, width: LANE_W[f[2]] || 11.8, lanes: f[2], line: f[0], link: f[1], len: s };
    });
  }

  /* ต่อช่วงที่ปลายชนกันของสายเดียวกันเป็นเส้นยาว — แถบเส้นไม่มีรอยบาก ลูกศรเว้นระยะสม่ำเสมอ */
  function chain(segs) {
    var starts = {}, used = [], out = [];
    function key(p, s) { return Math.round(p.x) + ":" + Math.round(p.y) + ":" + s.line + ":" + s.link; }
    segs.forEach(function (s, i) { (starts[key(s.pts[0], s)] = starts[key(s.pts[0], s)] || []).push(i); });
    var ends = {};
    segs.forEach(function (s) { ends[key(s.pts[s.pts.length - 1], s)] = 1; });
    function grow(i) {
      var pts = [], s = segs[i];
      while (i != null) {
        used[i] = true;
        var q = segs[i], w = q.width / 2;
        q.pts.forEach(function (p, j) { if (j || !pts.length) pts.push({ x: p.x, y: p.y, h: p.h, k: p.k, w: w }); });
        i = (starts[key(q.pts[q.pts.length - 1], q)] || []).filter(function (n) { return !used[n]; })[0];
      }
      out.push({ pts: pts, line: s.line, link: s.link, oneway: s.oneway });
    }
    segs.forEach(function (s, i) { if (!used[i] && !ends[key(s.pts[0], s)]) grow(i); });
    segs.forEach(function (s, i) { if (!used[i]) grow(i); });
    return out;
  }

  /* ---------------------------------------------------------------- ฉาก 3 มิติ */
  function build(grp, roads, flat) {
    group = grp;
    var segs = roads.filter(function (R) { return R && R.tl >= 0; }).map(function (R) {
      return { pts: R.pts, width: R.width, line: R.tl, link: R.link, oneway: R.oneway };
    }).concat(flat.map(function (F) { return { pts: F.pts, width: F.width, line: F.line, link: F.link, oneway: true }; }));
    var chains = chain(segs);
    chains.forEach(function (c) {
      var L = lines[c.line], b = L.box || (L.box = [Infinity, Infinity, -Infinity, -Infinity]);
      c.pts.forEach(function (p) { b[0] = Math.min(b[0], p.x); b[1] = Math.min(b[1], p.y); b[2] = Math.max(b[2], p.x); b[3] = Math.max(b[3], p.y); });
    });
    band = H.ribbon(chains.map(function (c) { return { p: c.pts, w: 5, c: c.line, thin: c.link, oneway: c.oneway }; }), {
      colors: bandColors(), edge: edgeColor(), lift: 0.4, casing: 1.3,
      width: bandWidth, fade: function (z) { return Math.max(0, Math.min(1, (BAND_FADE[1] - z) / (BAND_FADE[1] - BAND_FADE[0]))); }
    });
    grp.add(band.group);
    U = { vp: band.uniforms.vp, refW: band.uniforms.refW, only: band.uniforms.only, px: { value: new T.Vector2(1, 1) }, zoom: { value: 0 }, size: { value: 6 } };
    buildArrows(grp, chains);
    buildMarks(grp);
    // จุดวางป้ายชื่อสาย: ทุก ~1.5 กม. ตามสายหลัก (ฝั่งตรงข้ามของสายเดียวกันไม่นับซ้ำ)
    anchors = [];
    chains.forEach(function (c) {
      if (c.link) return;
      var next = 500, s = 0;
      for (var i = 1; i < c.pts.length; i++) {
        var a = c.pts[i - 1], p = c.pts[i];
        s += Math.hypot(p.x - a.x, p.y - a.y);
        if (s < next) continue;
        next = s + 1500;
        if (anchors.some(function (q) { return q.line === c.line && Math.hypot(q.x - p.x, q.y - p.y) < 1100; })) continue;
        anchors.push({ id: "l" + anchors.length, x: p.x, y: p.y, z: (p.h + 2) * p.k, line: c.line, name: lines[c.line].name });
      }
    });
    G.junctions.forEach(function (j, i) {
      var q = H.toLocal(j[2] / 1e6, j[3] / 1e6), near = {};
      anchorsNear(chains, q).forEach(function (l) { near[l] = 1; });
      anchors.push({ id: "j" + i, x: q.x, y: q.y, z: (j[4] / 10 + 3) * H.kAt(j[3] / 1e6), line: -1, near: near, tier: j[5], name: [j[0], j[1]] });
    });
    refresh();
  }
  function anchorsNear(chains, q) {
    return chains.filter(function (c) { return !c.link && c.pts.some(function (p) { return Math.abs(p.x - q.x) < 700 && Math.abs(p.y - q.y) < 700; }); }).map(function (c) { return c.line; });
  }
  function bandWidth(z) {
    var t = Math.max(0, z - 11);
    return [Math.min(7.5, 2.3 + t * 1.25), z < 12.2 ? 0.8 : Math.min(4.2, 1.4 + (z - 12.2) * 1.05)];
  }
  function bandColors() { return lines.map(function (l) { return shown(l.i) ? color(l.i) : H.theme() === "dark" ? "#3a4452" : "#a3abb6"; }); }
  function edgeColor() { return H.theme() === "dark" ? "#0a111c" : H.theme() === "sunset" ? "#2c1c1c" : "#1d2735"; }

  var SCALE_GLSL = "float pxPerM(float w) { return length(vec3(projectionMatrix[0][0], projectionMatrix[1][0], projectionMatrix[2][0])) * vp.x * 0.5 / max(w, 1.0e-6); }";

  /* ลูกศรทิศรถ: แผ่นเดียววาดซ้ำ (instanced) แบ่งก้อนตามพื้นที่ · เรียงจากระดับหยาบไปละเอียด ซูมไกลจึงวาดแค่ส่วนต้นของรายการ */
  function buildArrows(grp, chains) {
    var cells = {};
    chains.forEach(function (c) {
      if (!c.oneway) return;
      var s = 0, next = ARROW_STEP / 2, n = 1;
      for (var i = 1; i < c.pts.length; i++) {
        var a = c.pts[i - 1], b = c.pts[i], d = Math.hypot(b.x - a.x, b.y - a.y);
        while (d > 0.5 && next <= s + d) {
          var f = (next - s) / d, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, lv = 0;
          while (lv < ARROW_LEVELS - 1 && !((n >> lv) & 1)) lv++;
          if (c.link) lv = Math.min(lv, 2);
          var ck = Math.floor(x / ARROW_CELL) + ":" + Math.floor(y / ARROW_CELL);
          (cells[ck] = cells[ck] || []).push({ x: x, y: y, z: (a.h + (b.h - a.h) * f) * a.k, dx: (b.x - a.x) / d, dy: (b.y - a.y) / d, hw: a.w * a.k, line: c.line, link: c.link ? 1 : 0, lv: lv });
          n++; next += ARROW_STEP;
        }
        s += d;
      }
    });
    var mat = new T.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, extensions: { derivatives: true },
      vertexShader: [
        "attribute vec3 iP; attribute vec4 iD; attribute float iK; uniform vec2 vp, px; uniform float refW, size, only; varying vec2 vU; varying float vA;",
        SCALE_GLSL,
        "void main() {",
        "  vU = position.xy; vA = only < -0.5 || abs(only - iD.w) < 0.5 ? 1.0 : 0.0;",
        "  vec4 a = projectionMatrix * vec4(iP, 1.0);",
        "  float far = refW / max(a.w, 1.0e-6);",
        "  if (a.w < 1.0e-6 || far < 0.3 || vA < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }",
        "  vec2 n = vec2(-iD.y, iD.x);",
        "  vec4 b = projectionMatrix * vec4(iP.xy + n, iP.z, 1.0);",
        "  float ppm = max(length((b.xy / b.w - a.xy / a.w) * vp * 0.5), 1.0e-5), at = clamp(far, 0.4, 1.1);",
        "  float hf = max(iD.z, 0.5 * mix(px.x, px.y, iK) * at / ppm);",                    // กึ่งกลางแถบเส้นที่ถูกขยาย (สูตรเดียวกับ H.ribbon)
        "  float r = max(size * mix(1.0, 0.78, iK) * at / pxPerM(a.w), iD.z * mix(0.42, 0.6, iK));",
        "  gl_Position = projectionMatrix * vec4(iP + vec3(n * (hf - iD.z + position.x * r) + iD.xy * position.y * r, 1.5), 1.0);",
        "}"].join("\n"),
      fragmentShader: [
        "varying vec2 vU; varying float vA;",
        "void main() {",
        "  vec2 p = vec2(abs(vU.x), vU.y), a = vec2(0.0, 0.5), d = vec2(0.62, -0.8), q = p - a;",
        "  float s = length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)), w = fwidth(s);",
        "  float o = 1.0 - smoothstep(0.34 - w, 0.34 + w, s);",
        "  if (o < 0.03) discard;",
        "  gl_FragColor = vec4(mix(vec3(0.03, 0.06, 0.11), vec3(1.0), 1.0 - smoothstep(0.17 - w, 0.17 + w, s)), o * 0.92);",
        "}"].join("\n")
    });
    arrows = Object.keys(cells).map(function (ck) {
      var L = cells[ck].sort(function (a, b) { return b.lv - a.lv; }), g = new T.InstancedBufferGeometry(), P = [], D = [], K = [], count = [], c = new T.Vector3();
      g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      L.forEach(function (o, i) {
        P.push(o.x, o.y, o.z); D.push(o.dx, o.dy, o.hw, o.line); K.push(o.link); c.x += o.x / L.length; c.y += o.y / L.length;
        for (var v = 0; v <= o.lv; v++) count[v] = i + 1;
      });
      g.setAttribute("iP", new T.InstancedBufferAttribute(new Float32Array(P), 3));
      g.setAttribute("iD", new T.InstancedBufferAttribute(new Float32Array(D), 4));
      g.setAttribute("iK", new T.InstancedBufferAttribute(new Float32Array(K), 1));
      g.boundingSphere = new T.Sphere(c, L.reduce(function (m, o) { return Math.max(m, Math.hypot(o.x - c.x, o.y - c.y, o.z)); }, 0) + 200);
      var m = new T.Mesh(g, mat);
      m.matrixAutoUpdate = false;
      m.renderOrder = 3;
      grp.add(m);
      return { g: g, mesh: m, count: count };
    });
  }

  /* หมุดทางขึ้น-ลง: หันเข้าจอเสมอ ขนาดคงที่ อยู่เหนือตึกเสมอ (เขียน depth ชิดกล้อง — ตึกวาดทีหลังฉากนี้) */
  function buildMarks(grp) {
    var W = 96, HH = 120, cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.width = W * 3; cv.height = HH;
    KIND.forEach(function (k, i) {
      g.setTransform(1, 0, 0, 1, W * i, 0);
      g.beginPath(); g.moveTo(34, 78); g.lineTo(48, 116); g.lineTo(62, 78); g.closePath(); g.fillStyle = "#fff"; g.fill();
      g.beginPath(); g.arc(48, 46, 43, 0, 7); g.fill();
      g.beginPath(); g.arc(48, 46, 36, 0, 7); g.fillStyle = k.c; g.fill();
      g.setTransform(2.5, 0, 0, 2.5, W * i + 18, 16);
      g.strokeStyle = "#fff"; g.lineWidth = 3.4; g.lineCap = g.lineJoin = "round";
      g.stroke(new Path2D(k.arrow));
    });
    var tex = new T.CanvasTexture(cv);
    tex.anisotropy = 4;
    var geo = new T.InstancedBufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute("iP", new T.InstancedBufferAttribute(new Float32Array([].concat.apply([], ramps.map(function (r) { return [r.x, r.y, r.z]; }))), 3));
    var min = new T.InstancedBufferAttribute(new Float32Array(ramps.length), 1);
    geo.setAttribute("iMin", min);
    geo.setAttribute("iI", new T.InstancedBufferAttribute(new Float32Array([].concat.apply([], ramps.map(function (r) { return [r.kind, r.i]; }))), 2));
    var u = { tex: { value: tex }, sel: { value: -1 }, hov: { value: -1 }, vp: U.vp, refW: U.refW, zoom: U.zoom, mark: { value: MARK_PX } };
    var m = new T.Mesh(geo, new T.ShaderMaterial({
      uniforms: u, transparent: true, side: T.DoubleSide,
      vertexShader: [
        "attribute vec3 iP; attribute vec2 iI; attribute float iMin; uniform vec2 vp; uniform float refW, zoom, sel, hov, mark; varying vec2 vT;",
        "void main() {",
        "  vec4 a = projectionMatrix * vec4(iP, 1.0);",
        "  bool s = abs(iI.y - sel) < 0.5;",
        "  float far = refW / max(a.w, 1.0e-6), on = s ? 1.0 : smoothstep(iMin - 0.25, iMin, zoom);",
        "  float px = mark * on * clamp(far, 0.62, 1.08) * (s ? 1.5 : abs(iI.y - hov) < 0.5 ? 1.25 : 1.0);",
        "  if (a.w < 1.0e-6 || on < 0.05 || (far < 0.36 && !s)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }",
        "  a.xy += vec2(position.x, position.y * 1.25) * px * 2.0 / vp * a.w;",
        "  a.z = mix(-0.99, -0.95, clamp(a.z / a.w * 0.5 + 0.5, 0.0, 1.0)) * a.w - (s ? 0.005 * a.w : 0.0);",
        "  vT = vec2((iI.x + position.x + 0.5) / 3.0, position.y);",
        "  gl_Position = a;",
        "}"].join("\n"),
      fragmentShader: "uniform sampler2D tex; varying vec2 vT; void main() { vec4 c = texture2D(tex, vT); if (c.a < 0.35) discard; gl_FragColor = c; }"
    }));
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = 8;
    grp.add(m);
    marks = { min: min, u: u };
  }

  /* ---------------------------------------------------------------- กรอง */
  function pass(r) {
    return !dock && kinds[r.kind] && (only < 0 || r.line === only || r.line2 === only) && (sign < 0 || r.sign.indexOf(sign) >= 0);
  }
  /* แต่ละหมุดได้ "ซูมที่เริ่มเห็น" ล่วงหน้า (หมุดที่เห็นพร้อมกันห่างกันอย่างน้อย MARK_GAP px) — ไม่กะพริบตอนเลื่อน และไม่ต้องคำนวณทุกเฟรม */
  function refresh() {
    if (!marks) return;
    var list = ramps.filter(pass).sort(function (a, b) { return rank(a) - rank(b); }), put = [];
    ramps.forEach(function (r) { r.min = 99; });
    for (var z = only < 0 && sign < 0 ? MARK_ZOOM : H.minZoom; z <= 17.01 && list.length; z += 0.5) {
      var gap = MARK_GAP * 18.6 * Math.pow(2, 12 - z);
      list = list.filter(function (r) {
        if (z < 17 && put.some(function (q) { return Math.abs(q.x - r.x) < gap && Math.abs(q.y - r.y) < gap; })) return true;
        r.min = z; put.push(r);
        return false;
      });
    }
    ramps.forEach(function (r) { marks.min.array[r.i] = r.min; });
    marks.min.needsUpdate = true;
    U.only.value = only;
    C.repaintDecks();
    laidAt = 0;
    H.repaint();
  }
  // ทางเชื่อมสายมาทีหลัง · ที่เหลือสลับขึ้น/ลงคละกัน (ลำดับในข้อมูลเรียงทางลงก่อน ซูมไกลจึงเห็นแต่ทางลง)
  function rank(r) { return (r.kind === 2 ? 2 : 0) + (r.toll < 0 && !r.sign.length ? 1 : 0) + (r.i * 7919 % 997) / 1000; }
  function reset() { only = base(); sign = -1; kinds = [true, true, true]; refresh(); }
  /* แผงทางด่วนเปิดอยู่: ซ่อนหมุดขึ้น-ลงของชั้นนี้ (แผงวาดหมุดเอง) และเน้นเฉพาะสายที่แผงเลือก · keys = รหัสสาย ว่าง = ทุกสาย */
  function hold(on, keys) {
    var want = on ? lines.filter(function (l) { return keys.indexOf(l.key) >= 0; }).map(function (l) { return l.i; }) : null;
    if (String(want) === String(dock)) return;
    dock = want;
    reset();
    if (band) band.colors(bandColors(), edgeColor());
    clearTags();
  }

  /* ---------------------------------------------------------------- ป้ายชื่อบนแผนที่ */
  function clearTags() { Object.keys(tags).forEach(function (id) { tags[id].el.remove(); }); tags = {}; laidAt = 0; }
  // ชื่อทางแยกอยู่เหนือจุด · ชื่อสายอยู่ใต้แนวทาง จะได้ไม่บังตัวทางกับหมุดขึ้น-ลงที่ปักอยู่ด้านบน
  function tagDy(a) { return a.line < 0 ? -24 : 26; }
  function layTags(z) {
    var s = H.screen(), small = s.w < 769, room = small ? [3, 3] : [7, 9], boxes = others(), perLine = {}, keep = {};
    var cand = [];
    anchors.forEach(function (a) {
      var j = a.line < 0;
      if (j ? z < (a.tier ? 14.4 : 12.9) || !Object.keys(a.near).some(function (l) { return shown(+l); }) && lines.some(function (l) { return !shown(l.i); }) : !shown(a.line)) return;
      var P = H.project(a.x, a.y, a.z);
      if (!P || P.d > s.ref * 2 || P.x < 40 || P.y < 30 || P.x > s.w - 40 || P.y > s.h - 30) return;
      cand.push({ a: a, P: P, j: j, r: Math.hypot(P.x - s.w / 2, P.y - s.h / 2) + (j ? 120 + a.tier * 200 : 0) - (tags[a.id] ? 160 : 0) });
    });
    cand.sort(function (a, b) { return a.r - b.r; });
    cand.forEach(function (c) {
      var a = c.a, k = c.j ? 1 : 0;
      if (!room[k] || (!c.j && (perLine[a.line] || 0) >= 2)) return;
      var hw = Math.max(pickName(a.name).length, en() ? 0 : (a.name[1] || "").length * 0.8) * 3.3 + 14, hh = en() ? 11 : 17, dy = tagDy(a);
      // แผงทางด่วนเปิดอยู่มีหมุดเยอะ: ชื่อสายสลับไปอยู่เหนือแนวทางได้ (ที่ติดไว้แล้วอยู่ฝั่งเดิมก่อน)
      dy = (!dock || c.j ? [dy] : tags[a.id] ? [a.dy, -a.dy] : [dy, -dy]).filter(function (d) {
        return !boxes.some(function (b) { return Math.abs(b.x - c.P.x) < b.w + hw + 6 && Math.abs(b.y - c.P.y - d) < b.h + hh + 4; });
      })[0];
      if (!dy) return;
      if (!c.j && cand.some(function (o) { return keep[o.a.id] && o.a.line === a.line && Math.hypot(o.P.x - c.P.x, o.P.y - c.P.y) < 420; })) return;
      a.dy = dy;
      boxes.push({ x: c.P.x, y: c.P.y + dy, w: hw, h: hh });
      room[k]--; keep[a.id] = a;
      if (!c.j) perLine[a.line] = (perLine[a.line] || 0) + 1;
    });
    Object.keys(tags).forEach(function (id) { if (!keep[id]) { tags[id].el.remove(); delete tags[id]; } });
    Object.keys(keep).forEach(function (id) {
      if (tags[id]) return;
      var a = keep[id], el = document.createElement("div");
      el.className = "elx-tag" + (a.line < 0 ? " j" : "");
      if (a.line >= 0) el.style.setProperty("--c", color(a.line));
      el.innerHTML = "<b>" + esc(pickName(a.name)) + "</b>" + (!en() && a.name[1] ? "<small>" + esc(a.name[1]) + "</small>" : "");
      box.appendChild(el);
      tags[id] = { a: a, el: el };
    });
  }
  /* หมุด HTML ของหน้าเว็บ (แลนด์มาร์ก ฯลฯ) การ์ด และปุ่มมุมซ้ายที่อยู่บนจอ — ป้ายชื่อสายต้องหลบ */
  function others() {
    var o = map.getCanvas().getBoundingClientRect(), out = [];
    Array.prototype.forEach.call(document.querySelectorAll(".landmark-pin,.maplibregl-marker,#elvCard.open,#toolbarStack>*,#tollDock"), function (m) {
      var r = m.getBoundingClientRect();
      if (r.width && (r.width < o.width * 0.6 || m.id === "tollDock") && r.right > o.left && r.left < o.right && r.bottom > o.top && r.top < o.bottom) out.push({ x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top, w: r.width / 2, h: r.height / 2 });
    });
    if (dock) window.BKK_TOLL.boxes().forEach(function (b) { out.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w / 2, h: b.h / 2 }); });
    return out;
  }
  function moveTags() {
    Object.keys(tags).forEach(function (id) {
      var t = tags[id], P = H.project(t.a.x, t.a.y, t.a.z), v = P ? "translate(-50%,-50%) translate(" + P.x.toFixed(1) + "px," + (P.y + t.a.dy).toFixed(1) + "px)" : "scale(0)";
      if (t.v !== v) t.el.style.transform = t.v = v;
    });
    if (hov && tip) {
      var Q = H.project(hov.x, hov.y, hov.z);
      if (Q) tip.style.transform = "translate(-50%,-100%) translate(" + Q.x.toFixed(1) + "px," + (Q.y - MARK_PX * 1.6 - 6).toFixed(1) + "px)";
    }
  }
  function ensureBox() {
    if (box) return;
    box = document.createElement("div");
    box.id = "elxLabels";
    box.className = "notranslate";
    box.setAttribute("translate", "no");
    box.setAttribute("aria-hidden", "true");
    map.getCanvasContainer().appendChild(box);
    tip = document.createElement("div");
    tip.className = "elx-tip";
    box.appendChild(tip);
    injectCSS();
  }

  function frame(z) {
    if (!band) return;
    ensureBox();
    band.frame(z);
    if (!band.group.visible) { var s = H.screen(); U.vp.value.set(s.w, s.h); U.refW.value = s.ref; }
    var w = band.group.visible ? bandWidth(z) : [0, 0], mpp = 18.6 * Math.pow(2, 12 - z);
    U.px.value.set(w[0], w[1]);
    U.zoom.value = z;
    U.size.value = Math.max(5.4, Math.min(8, 5.4 + (z - 11.5) * 0.9));
    var lv = Math.max(0, Math.min(ARROW_LEVELS - 1, Math.ceil(Math.log(ARROW_PX * mpp / ARROW_STEP) / Math.LN2)));
    arrows.forEach(function (a) { var n = a.count[lv] || 0; a.g.instanceCount = n; a.mesh.visible = n > 0; });
    var now = Date.now();
    if (now - laidAt > 220) { laidAt = now; layTags(z); }
    moveTags();
  }
  function show(on) {
    if (box) box.style.display = on ? "" : "none";
    if (!on || show.bound) return;
    show.bound = true;
    map.on("moveend", function () { laidAt = 0; H.repaint(); });
    map.on("render", function () { var v = H.ray(0, 0) ? "" : "hidden"; if (box && box.style.visibility !== v) box.style.visibility = v; });   // ซูมไกลหรือออกนอก กทม.–ปริมณฑล ฉาก 3 มิติไม่วาด ป้ายจะค้างที่เดิม
  }
  function theme() {
    if (!band) return;
    band.colors(bandColors(), edgeColor());
    clearTags();
    if (view === "home") openHome(); else if (view === "ramp") openRamp(ramp);
  }

  /* ---------------------------------------------------------------- คลิก/ชี้ */
  function pick(ray) {
    if (!marks || !U) return null;
    var o = ray.origin.clone().addScaledVector(ray.direction, 1), c = H.project(o.x, o.y, o.z), z = map.getZoom(), s = H.screen(), best = null, bd = window.matchMedia("(pointer:coarse)").matches ? 22 : 14;
    if (!c) return null;
    ramps.forEach(function (r) {
      if (r.min > z && r !== ramp) return;
      var P = H.project(r.x, r.y, r.z);
      if (!P || s.ref / P.d < 0.36) return;
      var d = Math.hypot(P.x - c.x, P.y - MARK_PX * 0.8 - c.y);
      if (d < bd) { bd = d; best = r; }
    });
    return best ? { ramp: best } : null;
  }
  function hover(r) {
    if (r === hov || !tip) return;
    hov = r;
    marks.u.hov.value = r ? r.i : -1;
    tip.classList.toggle("on", !!r);
    if (r) tip.textContent = kindName(r) + " · " + title(r);
    H.repaint();
  }

  /* ---------------------------------------------------------------- การ์ด */
  function injectCSS() {
    if (document.getElementById("elxStyle")) return;
    var st = document.createElement("style");
    st.id = "elxStyle";
    st.textContent = [
      "#elxLabels{position:absolute;inset:0;overflow:hidden;pointer-events:none}",
      ".elx-tag{position:absolute;left:0;top:0;display:flex;flex-direction:column;padding:2px 7px 3px 11px;border-radius:5px;white-space:nowrap;color:#fff;background:rgba(9,15,25,.84);",
      "  box-shadow:inset 5px 0 0 var(--c),0 1px 5px rgba(0,0,0,.35);font-size:11.5px;line-height:1.25}",
      ".elx-tag small{font-size:9.5px;opacity:.78}",
      ".elx-tag.j{padding:1px 6px 2px;background:rgba(9,15,25,.66);box-shadow:none;font-size:10.5px}.elx-tag.j b{font-weight:600}.elx-tag.j small{font-size:8.5px}",
      ".elx-tip{position:absolute;left:0;top:0;max-width:260px;padding:4px 9px;border-radius:7px;background:#0b1220;color:#fff;font-size:12px;font-weight:600;opacity:0;z-index:2}.elx-tip.on{opacity:1}",
      "#elvCard.elx{display:none;flex-direction:column;max-height:calc(100% - 28px)}#elvCard.elx.open{display:flex}",
      "#elvCard.elx .elv-body{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}",
      ".elx-h{margin:12px 0 4px;font-size:11.5px;font-weight:700;color:var(--text-muted)}.elx-h:first-child{margin-top:0}",
      ".elx-chips{display:flex;flex-wrap:wrap;gap:6px}",
      ".elx-chip{display:inline-flex;align-items:center;gap:5px;min-height:30px;padding:3px 10px 3px 7px;border:1px solid var(--card-border);border-radius:999px;background:none;color:var(--text-main);font:inherit;font-size:12px;font-weight:600;cursor:pointer}",
      ".elx-chip.s{padding:3px 10px;border-radius:7px}.elx-chip i{font-style:normal;color:var(--text-muted);font-weight:500;font-variant-numeric:tabular-nums}",
      ".elx-chip[aria-pressed=true]:not(.k):not(.s){background:var(--accent-soft);border-color:var(--accent)}.elx-chip[aria-pressed=false].k{opacity:.5}.elx-chip.s[aria-pressed=true]{background:#0b6b3a;border-color:#0b6b3a;color:#fff}.elx-chip.s[aria-pressed=true] i{color:#d5f5e3}",
      ".elx-pin{flex:none;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:var(--k)}.elx-pin svg{width:13px;height:13px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}",
      ".elx-row{display:flex;align-items:center;gap:9px;width:100%;min-height:38px;padding:4px 6px;margin:0 -6px;width:calc(100% + 12px);border:0;border-radius:8px;background:none;color:var(--text-main);font:inherit;text-align:left;cursor:pointer}",
      ".elx-row:hover,.elx-row[aria-pressed=true]{background:var(--accent-soft)}.elx-row[aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--accent)}",
      ".elx-chip:focus-visible,.elx-row:focus-visible,.elx-back:focus-visible{outline:2px solid var(--accent);outline-offset:1px}",
      ".elx-sw{flex:none;width:30px;height:14px;border-radius:4px;display:grid;place-items:center;background:var(--c);font-size:9.5px;font-weight:800;line-height:1}",
      ".elx-two{flex:1;min-width:0;display:block;font-weight:700;font-size:12.5px;line-height:1.3}.elx-two small{display:block;font-weight:500;font-size:10.5px;color:var(--text-muted)}",
      ".elx-n{flex:none;font-size:11px;color:var(--text-muted);font-variant-numeric:tabular-nums;text-align:right}",
      ".elx-signs{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 4px}",
      ".elx-sign{padding:4px 9px 5px;border:1.5px solid #fff;border-radius:6px;background:#0b6b3a;color:#fff;font-size:12.5px;font-weight:700;line-height:1.25;box-shadow:0 0 0 1px #0b6b3a}.elx-sign small{display:block;font-size:9.5px;font-weight:500;opacity:.9}",
      ".elx-back{border:0;background:none;color:var(--accent);font:inherit;font-size:12px;font-weight:700;padding:0 0 6px;cursor:pointer}",
      ".elv-name .elx-two{font-size:15.5px;font-weight:800}.elv-name .elx-two small{font-size:11.5px}",
      "@media (max-width:768px){#elvCard.elx{left:10px;right:10px;top:10px;width:auto;max-width:none;max-height:52%}.elx-chip{min-height:38px}.elx-row{min-height:44px}}"
    ].join("\n");
    document.head.appendChild(st);
  }
  function pin(k) { return '<span class="elx-pin" style="--k:' + KIND[k].c + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + KIND[k].arrow + '"></path></svg></span>'; }
  function swatch(li) {
    var l = lines[li], c = color(li), v = rgb(c), ink = (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) > 150 ? "#101622" : "#fff";
    return '<span class="elx-sw notranslate" style="--c:' + c + ";color:" + ink + '">' + (l.m ? l.key.toUpperCase() : "") + '</span>';
  }
  /* ชื่อสองภาษา: ภาษาที่เลือกอยู่บน อีกภาษาอยู่ล่าง (ไว้เทียบกับป้ายจริงริมทาง) */
  function two(p) {
    var a = pickName(p), b = a === p[0] ? p[1] : p[0];
    return '<span class="elx-two notranslate">' + esc(a) + (b && b !== a ? "<small>" + esc(b) + "</small>" : "") + "</span>";
  }
  function txt(i) { var t = G.text[i]; return t[0].charAt(0) === "#" ? ["หมายเลข " + t[0].slice(1), "Route " + t[0].slice(1)] : t; }
  function kindName(r) { return en() ? ["On-ramp", "Exit", "Interchange ramp"][r.kind] : KIND[r.kind].th; }
  function titlePair(r) {
    var road = r.road.length ? txt(r.road[0]) : null, sg = r.sign.filter(function (s) { return G.text[s][0].charAt(0) !== "#"; })[0];
    if (r.kind === 0 && r.toll >= 0) return txt(r.toll);
    if (r.kind === 0 && road) return ["จาก" + road[0], "From " + (road[1] || road[0])];
    if (sg != null) return txt(sg);
    if (road) return road;
    if (r.jct >= 0) return txt(r.jct);
    return r.kind === 2 ? lines[r.line2].name : lines[r.line].name;
  }
  function title(r) { return pickName(titlePair(r)); }

  function open(html, v) {
    injectCSS();
    var card = C.card();
    H.clearOthers(C.id);
    view = v;
    card.classList.add("elx");
    card.innerHTML = html;
    card.classList.add("open");
    card.querySelector(".elv-x").addEventListener("click", function () { C.closeCard(); });
    var b = card.querySelector(".elx-back");
    if (b) b.addEventListener("click", function () { selectRamp(null); openHome(); });
    return card;
  }
  function on(card, sel, fn) { Array.prototype.forEach.call(card.querySelectorAll(sel), function (b) { b.addEventListener("click", function () { fn(+b.getAttribute("data-i"), b); }); }); }

  function openHome() {
    var keep = view === "home" && C.card().querySelector(".elv-body"), top = keep ? keep.scrollTop : 0;
    ramp = null;
    var tot = [0, 0, 0], cnt = {};
    ramps.forEach(function (r) { tot[r.kind]++; r.sign.forEach(function (s) { if (G.text[s][0].charAt(0) !== "#") cnt[s] = (cnt[s] || 0) + 1; }); });
    var signs = Object.keys(cnt).map(Number).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 14);
    var used = lines.filter(function (l) { return l.n[0] + l.n[1] > 0; });
    var rows = used.filter(function (l) { return !l.m; }).map(function (l) {
      return '<button type="button" class="elx-row" data-act="line" data-i="' + l.i + '" aria-pressed="' + (only === l.i) + '">' + swatch(l.i) + two(l.name) +
        '<span class="elx-n notranslate">↑' + l.n[0] + " ↓" + l.n[1] + '</span></button>';
    }).join("");
    var chips = used.filter(function (l) { return l.m; }).map(function (l) {
      return '<button type="button" class="elx-chip" data-act="line" data-i="' + l.i + '" aria-pressed="' + (only === l.i) + '" title="' + esc(pickName(l.name)) + '">' + swatch(l.i) + "</button>";
    }).join("");
    var found = "";
    if (sign >= 0) {
      var c = map.getCenter(), q = H.toLocal(c.lng, c.lat);
      var hits = ramps.filter(pass).sort(function (a, b) { return Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y); });
      found = '<div class="elx-h">ทางที่มีป้ายชื่อนี้ (ใกล้กลางจอก่อน)</div>' + hits.map(function (r) { return rampRow(r, placeHtml(r), ""); }).join("");
    }
    var card = open(
      '<div class="elv-head"><h3 class="elv-name">ทางด่วนทุกสาย</h3><p class="elv-sub">แตะชื่อสายเพื่อดูเฉพาะสายนั้น แตะซ้ำเพื่อดูทุกสาย</p>' +
        '<button type="button" class="elv-x" aria-label="ปิด">×</button></div>' +
      '<div class="elv-body">' +
        '<div class="elx-chips">' + KIND.map(function (k, i) {
          return '<button type="button" class="elx-chip k" data-act="kind" data-i="' + i + '" aria-pressed="' + kinds[i] + '">' + pin(i) + "<span>" + k.th + "</span> <i>" + tot[i] + "</i></button>";
        }).join("") + "</div>" +
        '<div class="elx-h">ทางพิเศษและโทลล์เวย์</div>' + rows +
        '<div class="elx-h">มอเตอร์เวย์</div><div class="elx-chips">' + chips + "</div>" + (only >= 0 && lines[only].m ? two(lines[only].name) : "") +
        '<div class="elx-h">ชื่อที่พบบ่อยบนป้าย</div>' +
        '<div class="elx-chips">' + signs.map(function (s) {
          return '<button type="button" class="elx-chip s" data-act="sign" data-i="' + s + '" aria-pressed="' + (sign === s) + '"><span class="notranslate">' + esc(pickName(txt(s))) + "</span> <i>" + cnt[s] + "</i></button>";
        }).join("") + "</div>" + found +
        '<p class="elv-note">สีของแต่ละสายกำหนดขึ้นสำหรับแผนที่นี้ ไม่ใช่สีทางการ · จุดขึ้น-ลงและข้อความบนป้ายมาจากข้อมูลที่อาสาสมัครบันทึกไว้ อาจไม่ครบหรือไม่ตรงกับหน้างาน ห้ามใช้แทนป้ายจริงขณะขับรถ</p>' +
        '<p class="elv-note notranslate">© OpenStreetMap contributors (ODbL) · Overture Maps ' + esc(G.date) + "</p>" +
      "</div>", "home");
    on(card, '[data-act="line"]', function (i) { only = only === i ? -1 : i; refresh(); if (only >= 0) fitLine(i); openHome(); });
    on(card, '[data-act="kind"]', function (i) { kinds[i] = !kinds[i]; refresh(); openHome(); });
    on(card, '[data-act="sign"]', function (i) { sign = sign === i ? -1 : i; refresh(); openHome(); });
    on(card, '[data-act="ramp"]', function (i) { openRamp(ramps[i]); fly(ramps[i]); });
    card.querySelector(".elv-body").scrollTop = top;
  }
  function rampRow(r, name, extra) {
    return '<button type="button" class="elx-row" data-act="ramp" data-i="' + r.i + '">' + pin(r.kind) + name +
      '<span class="elx-n notranslate">' + extra + "</span>" + swatch(r.line) + "</button>";
  }
  /* แถวผลค้นหาจากชื่อป้าย: บอกที่ตั้งเป็นชื่อหลัก (ทุกแถวมีป้ายชื่อเดียวกัน) แล้วตามด้วยชื่ออื่นบนป้ายเดียวกัน */
  function placeHtml(r) {
    var p = r.jct >= 0 ? txt(r.jct) : r.toll >= 0 ? txt(r.toll) : r.road.length ? txt(r.road[0]) : lines[r.line].name;
    var also = r.sign.filter(function (s) { return s !== sign; }).slice(0, 3).map(function (s) { return pickName(txt(s)); }).join(" · ");
    return '<span class="elx-two notranslate">' + esc(pickName(p)) + (also ? "<small>" + esc(also) + "</small>" : "") + "</span>";
  }

  function selectRamp(r) {
    ramp = r;
    if (marks) marks.u.sel.value = r ? r.i : -1;
    C.selectWays(r ? r.ways : []);
  }
  function openRamp(r) {
    selectRamp(r);
    var road = r.road.map(txt), t = titlePair(r), signs = r.sign.map(txt), ref = signs.length;
    var where = r.kind === 0 ? "ขึ้นจาก" : "ลงสู่";
    var card = open(
      '<div class="elv-head"><button type="button" class="elx-back">‹ ทางด่วนทุกสาย</button><br><div class="elv-type">' + pin(r.kind) + " <span>" + ["ทางขึ้นทางด่วน", "ทางลงทางด่วน", "ทางเชื่อมระหว่างสาย"][r.kind] + "</span></div>" +
        '<h3 class="elv-name">' + two(t) + '</h3><button type="button" class="elv-x" aria-label="ปิด">×</button></div>' +
      '<div class="elv-body">' +
        '<button type="button" class="elx-row" data-act="line" data-i="' + r.line + '" aria-pressed="' + (only === r.line) + '">' + swatch(r.line) + two(lines[r.line].name) + "</button>" +
        (r.line2 >= 0 && r.line2 !== r.line ? '<div class="elx-h">ต่อไปยัง</div><button type="button" class="elx-row" data-act="line" data-i="' + r.line2 + '" aria-pressed="' + (only === r.line2) + '">' + swatch(r.line2) + two(lines[r.line2].name) + "</button>" : "") +
        (ref ? '<div class="elx-h">ชื่อบนป้าย</div><div class="elx-signs notranslate">' + signs.map(function (s) { var a = pickName(s), b = a === s[0] ? s[1] : s[0]; return '<span class="elx-sign">' + esc(a) + (b && b !== a ? "<small>" + esc(b) + "</small>" : "") + "</span>"; }).join("") + "</div>" : "") +
        (road.length ? '<div class="elx-h">' + where + "</div>" + road.map(two).join("") : "") +
        (r.toll >= 0 && r.kind ? '<div class="elx-h">ด่านเก็บค่าผ่านทาง</div>' + two(txt(r.toll)) : "") +
        (r.jct >= 0 ? '<div class="elx-h">ทางแยก</div>' + two(txt(r.jct)) : "") +
        (r.next.length ? '<div class="elx-h">ทางลงถัดไปจากจุดนี้</div>' + r.next.map(function (n) { return rampRow(ramps[n[0]], two(titlePair(ramps[n[0]])), (n[1] / 10).toFixed(1) + (en() ? " km" : " กม.")); }).join("") : "") +
        '<div class="elv-actions"><button type="button" class="elv-btn primary" data-act="fly">' + C.ico("map-pin") + ' บินไปดู</button>' +
          '<a class="elv-btn" href="https://www.openstreetmap.org/way/' + r.osm + '" target="_blank" rel="noopener">' + C.ico("map") + " ดูใน OSM</a></div>" +
        '<p class="elv-note">ข้อความบนป้ายและระยะทางมาจากข้อมูลที่อาสาสมัครบันทึกไว้ อาจไม่ตรงกับหน้างาน ห้ามใช้แทนป้ายจริงขณะขับรถ</p>' +
      "</div>", "ramp");
    on(card, '[data-act="line"]', function (i) { selectRamp(null); only = only === i ? -1 : i; refresh(); if (only >= 0) fitLine(i); openHome(); });
    on(card, '[data-act="ramp"]', function (i) { openRamp(ramps[i]); fly(ramps[i]); });
    card.querySelector('[data-act="fly"]').addEventListener("click", function () { fly(r); });
  }
  /* การ์ดของช่วงถนน (bkk-elevated.js) — บอกว่าอยู่สายไหน และมีทางกลับไปรายการทุกสาย */
  function decorate(card, li) {
    injectCSS();
    view = "road";
    card.classList.remove("elx");
    if (li < 0) return;
    var row = document.createElement("div");
    row.innerHTML = '<button type="button" class="elx-row" data-act="line" data-i="' + li + '" aria-pressed="' + (only === li) + '">' + swatch(li) + two(lines[li].name) + "</button>" +
      '<button type="button" class="elx-back">ทางด่วนทุกสาย ›</button>';
    card.querySelector(".elv-body").insertBefore(row, card.querySelector(".elv-body").firstChild);
    row.querySelector(".elx-back").addEventListener("click", function () { C.select(null); openHome(); });
    on(row, '[data-act="line"]', function (i) { C.select(null); only = only === i ? -1 : i; refresh(); if (only >= 0) fitLine(i); openHome(); });
  }

  /* ---------------------------------------------------------------- กล้อง */
  function pad() {      // เว้นที่ให้การ์ด: จอคอมอยู่ขวา มือถืออยู่ครึ่งบน
    if (map.getContainer().clientWidth < 769) return { top: map.getContainer().clientHeight * 0.6, left: 30, right: 30, bottom: 90 };
    return { top: 70, bottom: 60, left: 90, right: 370 };
  }
  function fly(r) { map.flyTo({ center: [r.lon, r.lat], zoom: Math.max(15.4, Math.min(map.getZoom(), 16.6)), pitch: 58, duration: 1400, padding: { bottom: 0, left: 0, right: 0, top: map.getContainer().clientWidth < 769 ? map.getContainer().clientHeight * 0.45 : 0 }, retainPadding: false }); }
  /* ฉาก 3 มิติแสดงตั้งแต่ซูม H.minZoom — สายที่ยาวเกินจอจึงพาไปช่วงที่ใกล้กลางจอเดิมที่สุดแทนการซูมออกจนเส้นหาย */
  function fitLine(li) {
    var b = lines[li].box, sw = H.toLngLat(b[0], b[1]), ne = H.toLngLat(b[2], b[3]), cam = map.cameraForBounds([sw, ne], { padding: pad(), bearing: 0, pitch: 45 });
    if (!cam) return;
    if (cam.zoom < H.minZoom + 0.3) {
      var c = map.getCenter(), q = H.toLocal(c.lng, c.lat), best = null, bd = Infinity;
      anchors.forEach(function (a) { var d = a.line === li ? Math.hypot(a.x - q.x, a.y - q.y) : Infinity; if (d < bd) { bd = d; best = a; } });
      if (best) cam.center = H.toLngLat(best.x, best.y);
      cam.zoom = H.minZoom + 0.6;
    }
    map.flyTo({ center: cam.center, zoom: Math.min(cam.zoom, 14.2), pitch: 45, bearing: 0, duration: 1400 });
  }

  window.BKK_ELV_LINES = {
    init: init, lineOf: lineOf, shown: shown, paint: paint, parapet: parapet, flats: flats, build: build, frame: frame, theme: theme, show: show,
    pick: pick, hover: hover, openHome: openHome, openRamp: openRamp, decorate: decorate,
    /* กดที่ว่างบนแผนที่ (other = undefined): รายการทุกสายเปิดค้างไว้ การ์ดทางขึ้น-ลงกลับไปรายการถ้ายังกรองอยู่ · กดของชั้นอื่น: ปิดหมด */
    keepOpen: function (other) {
      if (other || !view) return false;
      if (view === "home") return true;
      if (only < 0 && sign < 0) return false;
      selectRamp(null); C.select(null); openHome();
      return true;
    },
    closed: function () { var dirty = only !== base() || sign >= 0 || kinds.indexOf(false) >= 0; view = null; ramp = null; if (marks) marks.u.sel.value = -1; if (dirty) reset(); },
    debug: function () {
      return { ramps: ramps.length, shown: ramps.filter(function (r) { return r.min <= map.getZoom(); }).length, tags: Object.keys(tags).length, only: only, sign: sign, view: view,
        arrows: arrows.reduce(function (s, a) { return s + (a.mesh.visible ? a.g.instanceCount : 0); }, 0), ramp: ramp && ramp.i };
    },
    ramps: function () { return ramps; },
    hold: hold
  };
})();
