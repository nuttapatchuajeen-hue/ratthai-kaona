/**
 * bkk-power.js
 * ชั้น "ไฟฟ้า" ของ bkk-city.html — โครงข่ายไฟฟ้าแรงสูงทั่วประเทศจาก OpenStreetMap
 *   - สายส่ง (สีตามแรงดัน 500 / 230 / 115 kV …) · สายใต้ดิน-ใต้น้ำเป็นเส้นประ · ป้ายแรงดันตามแนวสายเมื่อซูมใกล้
 *   - สถานีไฟฟ้า (วงแหวนสีตามแรงดันสูงสุด + ขอบเขตลานไก) · โรงไฟฟ้า (ขนาดตามกำลังผลิต สี/ไอคอนตามเชื้อเพลิง)
 *   - การ์ดเมื่อคลิก: ชื่อ ผู้ดูแล แรงดัน ความยาว สถานีที่ปลายสาย/สายที่ต่อเข้าสถานี กำลังผลิต ที่ตั้ง
 *   - เสาส่ง + สายไฟ 3 มิติ (กรุงเทพฯ-ปริมณฑล) อยู่ใน bkk-power3d.js — เปิด/ปิดจากแผงนี้
 * ข้อมูล: bkk-power-data.js (window.BKK_POWER_DATA) สร้างด้วย _geo/build-bkk-power.js — โหลดเมื่อเปิดชั้นครั้งแรก
 * ข้อมูลนิ่งจากแผนที่อาสาสมัคร: ไม่ใช่สถานะการจ่ายไฟสด และแทบไม่มีสายจำหน่าย 22/33 kV ตามถนน
 */
(function () {
  "use strict";

  var LS_KEY = "bkk-power-on", LS_SUB = "bkk-power-sub", LS_MIN = "bkk-power-min";
  var DATA_URL = "bkk-power-data.js";
  var Q = 1e5;
  var CLS = ["500", "230", "115", "69", "L", "D", "?"];
  var CLS_TH = { "500": "500 kV", "230": "230 kV", "115": "115 kV", "69": "69 kV", L: "≤ 33 kV", D: "กระแสตรง (HVDC)", "?": "ไม่ระบุแรงดัน" };
  var VCOL = {
    dark: { "500": "#ff4f8b", "230": "#ff9a3c", "115": "#ffd43b", "69": "#69db7c", L: "#63b3ff", D: "#c77dff", "?": "#a6b0bd" },
    light: { "500": "#d6336c", "230": "#e8590c", "115": "#c99700", "69": "#2b8a3e", L: "#1c7ed6", D: "#9c36b5", "?": "#868e96" }
  };
  var SRC = ["g", "c", "o", "h", "s", "w", "b", "x"];
  var SRC_TH = { g: "ก๊าซธรรมชาติ", c: "ถ่านหิน/ลิกไนต์", o: "น้ำมัน/ดีเซล", h: "พลังน้ำ", s: "แสงอาทิตย์", w: "พลังลม", b: "ชีวมวล/ก๊าซชีวภาพ/ขยะ", x: "อื่น ๆ / ไม่ระบุ" };
  var SRC_COL = { g: "#ff6b3d", c: "#b08968", o: "#f59f00", h: "#3bc9db", s: "#fcc419", w: "#96f2d7", b: "#51cf66", x: "#adb5bd" };
  var SRC_ICO = { g: "flame", c: "factory", o: "fuel", h: "waves", s: "sun", w: "wind", b: "leaf", x: "zap" };
  var SRC_DARKGLYPH = { o: 1, h: 1, s: 1, w: 1, b: 1, x: 1 };      // พื้นสีสว่าง → ไอคอนสีเข้ม
  var SUBST_TH = {
    transmission: "สถานีไฟฟ้าแรงสูง (ระบบส่ง)", distribution: "สถานีไฟฟ้าย่อย (ระบบจำหน่าย)", minor_distribution: "สถานีจำหน่ายย่อย",
    generation: "ลานไกของโรงไฟฟ้า", switching: "สถานีสวิตชิ่ง", switchgear: "สถานีสวิตช์เกียร์", converter: "สถานีแปลงไฟกระแสตรง",
    traction: "สถานีจ่ายไฟระบบราง", industrial: "สถานีไฟฟ้าของโรงงาน/นิคม", transition: "จุดเปลี่ยนสายอากาศเป็นสายใต้ดิน", compensation: "สถานีชดเชยกำลังไฟฟ้า"
  };
  var METHOD_TH = {
    photovoltaic: "เซลล์แสงอาทิตย์", combustion: "เผาไหม้ (โรงไฟฟ้าพลังความร้อน)", "water-storage": "เขื่อนเก็บกักน้ำ",
    "run-of-the-river": "น้ำไหลผ่าน (ไม่มีอ่างเก็บน้ำใหญ่)", "water-pumped-storage": "สูบน้ำกลับ", wind_turbine: "กังหันลม",
    thermal: "พลังความร้อน", gasification: "แก๊สซิฟิเคชัน", anaerobic_digestion: "หมักก๊าซชีวภาพ"
  };
  var OP_FULL = { "กฟผ.": "การไฟฟ้าฝ่ายผลิตแห่งประเทศไทย (กฟผ.)", "กฟภ.": "การไฟฟ้าส่วนภูมิภาค (กฟภ.)", "กฟน.": "การไฟฟ้านครหลวง (กฟน.)" };
  var TH_MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  // ไอคอน Lucide (ISC) สำหรับวาดลงแผนที่ — ชุดเดียวกับ js/icons.js
  var GLYPH = {
    flame: ["M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"],
    factory: ["M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z", "M17 18h1", "M12 18h1", "M7 18h1"],
    fuel: ["M3 22h12", "M4 9h10", "M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18", "M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"],
    waves: ["M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1", "M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1", "M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"],
    sun: ["M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0z", "M12 2v2", "M12 20v2", "m4.93 4.93 1.41 1.41", "m17.66 17.66 1.41 1.41", "M2 12h2", "M20 12h2", "m6.34 17.66-1.41 1.41", "m19.07 4.93-1.41 1.41"],
    wind: ["M12.8 19.6A2 2 0 1 0 14 16H2", "M17.5 8a2.5 2.5 0 1 1 2 4H2", "M9.8 4.4A2 2 0 1 1 11 8H2"],
    leaf: ["M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z", "M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"],
    zap: ["M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"]
  };

  var map = null, visible = false, uiBuilt = false, handlersBound = false;
  var sub = { c500: true, c230: true, c115: true, c69: true, cL: true, cD: true, "c?": true, subst: true, plant: true, t3d: true,
    sg: true, sc: true, so: true, sh: true, ss: true, sw: true, sb: true, sx: true };
  var D = null, loading = null, loadErr = null;
  var lineEnds = [], polyCache = {}, popup = null, selLine = -1, fade3d = false, query = "";

  function $(s) { return document.querySelector(s); }
  function ico(n) { return '<svg class="mdico"><use href="#i-' + n + '"></use></svg>'; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function fmt(n, d) { return n == null ? "–" : Number(n).toLocaleString("th-TH", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function num(n, d) { return '<span class="pw-n">' + fmt(n, d) + '</span>'; }
  // ชื่อจาก OSM — โหมดภาษาอังกฤษใช้ name:en ก่อน · ชื่อที่เป็นภาษาไทยห่อ translate="no" (ไม่ให้ตัวแปลแปลชื่อเฉพาะทีละคำ)
  function isEN() { return !!(window.MDI18N && window.MDI18N.lang === "en"); }
  function pickName(th, en) { return (isEN() && en) || th || en || ""; }
  function nameHTML(s) { return /[฀-๿]/.test(s) ? '<span translate="no">' + esc(s) + '</span>' : esc(s); }
  function altName(shown, th, en) { var a = shown === th ? en : th; return a && a !== shown ? a : ""; }
  function thDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? +m[3] + " " + TH_MON[+m[2] - 1] + " " + (+m[1] + 543) : "";
  }
  function yearBE(s) { var m = /(19|20)\d{2}/.exec(s || ""); return m ? +m[0] + 543 : null; }
  function theme() { var t = document.documentElement.getAttribute("data-theme"); return t === "light" ? "light" : t === "sunset" ? "sunset" : "dark"; }
  function vcol() { return VCOL[theme() === "light" ? "light" : "dark"]; }
  function osmUrl(id) { var t = { n: "node", w: "way", r: "relation" }[String(id)[0]]; return "https://www.openstreetmap.org/" + (t ? t + "/" + String(id).slice(1) : "way/" + id); }
  function distM(a, b) {
    var p = Math.PI / 180, la = (a[1] + b[1]) / 2 * p;
    var dx = (b[0] - a[0]) * p * Math.cos(la) * 6371008.8, dy = (b[1] - a[1]) * p * 6371008.8;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function dec(a) {
    var out = [], x = 0, y = 0;
    for (var i = 0; i < a.length; i += 2) {
      if (i === 0) { x = a[0]; y = a[1]; } else { x += a[i]; y += a[i + 1]; }
      out.push([x / Q, y / Q]);
    }
    return out;
  }
  function inRing(pt, r) {
    var c = false;
    for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > pt[1]) !== (r[j][1] > pt[1]) && pt[0] < (r[j][0] - r[i][0]) * (pt[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    }
    return c;
  }
  function kvLabel(s, c) {
    if (!s) return "";
    return s.split(";").join("/") + " kV" + (c === "D" ? " DC" : "");
  }
  function subOn(k) { return sub[k] !== false; }
  function clsOn() { return CLS.filter(function (c) { return subOn("c" + c); }); }
  function srcOn() { return SRC.filter(function (s) { return subOn("s" + s); }); }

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
    var path = function (list) { return list.map(function (d) { return '<path d="' + d + '"/>'; }).join(""); };
    add("wind", path(GLYPH.wind));
    add("utility-pole", path(["M12 2v20", "M2 5h20", "M3 3v2", "M7 3v2", "M17 3v2", "M21 3v2", "m19 5-7 7-7-7"]));
    add("external-link", '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>');
  }

  /* ================================================================ โหลดข้อมูล */
  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src; s.async = true; s.onload = ok; s.onerror = function () { bad(new Error("load " + src)); };
      document.head.appendChild(s);
    });
  }
  function ensureData() {
    if (!loading) loading = (window.BKK_POWER_DATA ? Promise.resolve() : loadScript(DATA_URL)).then(function () {
      D = window.BKK_POWER_DATA || null;
      if (!D) throw new Error("BKK_POWER_DATA missing");
      D.L.forEach(function (r, i) {
        var c = r[10];
        // ปลายสาย: จุดแรก + จุดสุดท้าย (ถอดรหัสเฉพาะผลรวม ไม่ต้องสร้างอาร์เรย์ทั้งเส้น)
        var x = c[0], y = c[1];
        for (var k = 2; k < c.length; k += 2) { x += c[k]; y += c[k + 1]; }
        lineEnds[i] = [[c[0] / Q, c[1] / Q], [x / Q, y / Q]];
      });
    }).catch(function (e) { loadErr = String(e.message || e); });
    return loading;
  }

  /* ================================================================ GeoJSON */
  function feat(type, coords, props) { return { type: "Feature", geometry: { type: type, coordinates: coords }, properties: props }; }
  function fc(f) { return { type: "FeatureCollection", features: f || [] }; }
  var GJ = null;
  function geojson() {
    if (GJ || !D) return GJ;
    var lines = [], sp = [], spoly = [], pp = [], ppoly = [];
    D.L.forEach(function (r, i) {
      lines.push(feat("LineString", dec(r[10]), { i: i, c: r[1], u: r[8], d3: r[12] || 0, kv: kvLabel(r[2], r[1]) }));
    });
    D.S.forEach(function (r, i) {
      sp.push(feat("Point", [r[1], r[2]], { i: i, c: r[3], n: pickName(r[5], r[6]), k: parseFloat(r[4]) || 0 }));
      if (r[13] && r[13].length) spoly.push(feat("Polygon", r[13].map(dec), { i: i, c: r[3] }));
    });
    D.P.forEach(function (r, i) {
      pp.push(feat("Point", [r[1], r[2]], { i: i, s: r[3], mw: r[4] || 0, n: pickName(r[5], r[6]), mwt: r[4] ? fmt(r[4], r[4] < 10 ? 1 : 0) + " MW" : "" }));
      if (r[13] && r[13].length) ppoly.push(feat("Polygon", r[13].map(dec), { i: i, s: r[3] }));
    });
    GJ = { lines: fc(lines), sp: fc(sp), spoly: fc(spoly), pp: fc(pp), ppoly: fc(ppoly) };
    return GJ;
  }
  function setGeo(id, g) { var s = map && map.getSource(id); if (s && g) s.setData(g); }

  /* ================================================================ ไอคอนเชื้อเพลิงบนแผนที่ */
  function glyphImage(name, dark) {
    var S = 48, cv = document.createElement("canvas");
    cv.width = cv.height = S;
    var g = cv.getContext("2d");
    g.scale(S / 24, S / 24);
    g.strokeStyle = dark ? "#13202b" : "#ffffff";
    g.lineWidth = 2.3; g.lineCap = "round"; g.lineJoin = "round";
    (GLYPH[name] || GLYPH.zap).forEach(function (d) { try { g.stroke(new Path2D(d)); } catch (e) { } });
    var im = g.getImageData(0, 0, S, S);
    return { width: S, height: S, data: new Uint8Array(im.data.buffer) };
  }
  function addImages() {
    SRC.forEach(function (s) {
      var id = "pwr-ico-" + s;
      if (!map.hasImage(id)) { try { map.addImage(id, glyphImage(SRC_ICO[s], !!SRC_DARKGLYPH[s]), { pixelRatio: 2 }); } catch (e) { } }
    });
  }

  /* ================================================================ ชั้นบนแผนที่ */
  function beforeId() {
    if (map.getLayer("bkk-3d-world")) return "bkk-3d-world";
    if (map.getLayer("city-buildings-3d")) return "city-buildings-3d";
    return undefined;
  }
  function clsColor() { var c = vcol(), e = ["match", ["get", "c"]]; CLS.forEach(function (k) { if (k !== "?") e.push(k, c[k]); }); e.push(c["?"]); return e; }
  function srcColor() { var e = ["match", ["get", "s"]]; SRC.forEach(function (k) { if (k !== "x") e.push(k, SRC_COL[k]); }); e.push(SRC_COL.x); return e; }
  function lineW(add) {
    var a = add || 0;
    return ["interpolate", ["linear"], ["zoom"],
      4, ["+", a, ["match", ["get", "c"], "500", 1.6, "230", 1.15, "D", 1.3, 0.75]],
      8, ["+", a, ["match", ["get", "c"], "500", 2.6, "230", 2, "D", 2.2, "115", 1.4, 1.1]],
      12, ["+", a, ["match", ["get", "c"], "500", 4, "230", 3.2, "D", 3.4, "115", 2.4, 1.8]],
      16, ["+", a, ["match", ["get", "c"], "500", 6, "230", 5, "D", 5, "115", 3.6, 2.8]]];
  }
  // เปิดเสา 3 มิติอยู่ → สายบนพื้นของช่วงที่มีเสา 3 มิติจางลงเมื่อซูมใกล้ (เหลือเป็นแนวเขตสาย ไม่ซ้อนกับสายไฟที่ห้อยอยู่จริง)
  function lineOpacity() {
    if (!fade3d) return 0.95;
    return ["interpolate", ["linear"], ["zoom"], 12.8, 0.95, 13.6, ["case", ["==", ["get", "d3"], 1], 0.3, 0.95]];
  }
  function lineFilter(u) {
    return ["all", ["in", ["get", "c"], ["literal", clsOn()]], u ? [">", ["get", "u"], 0] : ["==", ["get", "u"], 0]];
  }
  function substFilter() {
    if (!subOn("subst")) return ["==", ["get", "i"], -1];
    return ["all", ["in", ["get", "c"], ["literal", clsOn()]],
      ["any", ["in", ["get", "c"], ["literal", ["500", "230", "D"]]], [">=", ["zoom"], 7.5]]];
  }
  function plantFilter() {
    if (!subOn("plant")) return ["==", ["get", "i"], -1];
    return ["all", ["in", ["get", "s"], ["literal", srcOn()]], ["any", [">=", ["get", "mw"], 50], [">=", ["zoom"], 7]]];
  }
  function addLayers() {
    if (!map || !map.getStyle() || !D) return;
    var g = geojson(), th = theme(), dark = th !== "light";
    addImages();
    var src = function (id, data) { if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: data }); };
    src("pwr-lines", g.lines); src("pwr-sp", g.sp); src("pwr-spoly", g.spoly); src("pwr-pp", g.pp); src("pwr-ppoly", g.ppoly);
    src("pwr-sel", selLine >= 0 ? fc([g.lines.features[selLine]]) : fc());
    var bf = beforeId();
    var add = function (spec, before) { if (!map.getLayer(spec.id)) map.addLayer(spec, before); };
    add({ id: "pwr-ppoly", type: "fill", source: "pwr-ppoly", minzoom: 9.5,
      paint: { "fill-color": srcColor(), "fill-opacity": 0.2 } }, bf);
    add({ id: "pwr-ppoly-line", type: "line", source: "pwr-ppoly", minzoom: 9.5,
      paint: { "line-color": srcColor(), "line-width": 1.2, "line-opacity": 0.8 } }, bf);
    add({ id: "pwr-spoly", type: "fill", source: "pwr-spoly", minzoom: 11,
      paint: { "fill-color": clsColor(), "fill-opacity": 0.12 } }, bf);
    add({ id: "pwr-spoly-line", type: "line", source: "pwr-spoly", minzoom: 11,
      paint: { "line-color": clsColor(), "line-width": 1.1, "line-opacity": 0.75, "line-dasharray": [2, 1.5] } }, bf);
    add({ id: "pwr-sel", type: "line", source: "pwr-sel", layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": dark ? "#e6fbff" : "#04788F", "line-width": lineW(7), "line-opacity": 0.5, "line-blur": 2 } }, bf);
    if (dark) add({ id: "pwr-glow", type: "line", source: "pwr-lines", filter: ["in", ["get", "c"], ["literal", ["500", "230", "D"]]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": clsColor(), "line-width": lineW(5), "line-blur": 5, "line-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0.32, 10, 0.18, 13, 0] } }, bf);
    add({ id: "pwr-casing", type: "line", source: "pwr-lines", filter: lineFilter(0), layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": dark ? "rgba(6,10,18,.62)" : "rgba(255,255,255,.85)", "line-width": lineW(2.2), "line-opacity": lineOpacity() } }, bf);
    add({ id: "pwr-line", type: "line", source: "pwr-lines", filter: lineFilter(0), layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": clsColor(), "line-width": lineW(0), "line-opacity": lineOpacity() } }, bf);
    add({ id: "pwr-cable", type: "line", source: "pwr-lines", filter: lineFilter(1),
      paint: { "line-color": clsColor(), "line-width": lineW(0), "line-dasharray": [1.4, 1.1], "line-opacity": 0.95 } }, bf);
    add({ id: "pwr-line-lbl", type: "symbol", source: "pwr-lines", minzoom: 10, filter: ["all", lineFilter(0), ["!=", ["get", "kv"], ""]],
      layout: { "symbol-placement": "line", "symbol-spacing": 420, "text-field": ["get", "kv"], "text-font": ["Noto Sans Bold"], "text-size": 10.5, "text-keep-upright": true },
      paint: { "text-color": clsColor(), "text-halo-color": dark ? "rgba(8,12,20,.92)" : "rgba(255,255,255,.95)", "text-halo-width": 1.6 } });
    add({ id: "pwr-subst", type: "circle", source: "pwr-sp", filter: substFilter(),
      layout: { "circle-sort-key": ["get", "k"] },
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["match", ["get", "c"], "500", 3.4, "230", 2.6, 1.8], 10, ["match", ["get", "c"], "500", 6.5, "230", 5.5, "115", 4.5, 3.6], 15, ["match", ["get", "c"], "500", 9.5, "230", 8.5, "115", 7.5, 6.5]],
        "circle-color": dark ? "#0f1722" : "#ffffff",
        "circle-stroke-color": clsColor(),
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, 1.5, 10, 2.4, 15, 3.2]
      } });
    add({ id: "pwr-plant", type: "circle", source: "pwr-pp", filter: plantFilter(),
      layout: { "circle-sort-key": ["get", "mw"] },
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"],
          5, ["+", 2.4, ["/", ["sqrt", ["get", "mw"]], 14]], 9, ["+", 5.5, ["/", ["sqrt", ["get", "mw"]], 9]],
          12, ["+", 8.5, ["/", ["sqrt", ["get", "mw"]], 6]], 16, ["+", 11, ["/", ["sqrt", ["get", "mw"]], 5]]],
        "circle-color": srcColor(),
        "circle-stroke-color": dark ? "rgba(8,12,20,.9)" : "#ffffff",
        "circle-stroke-width": 1.4
      } });
    add({ id: "pwr-plant-ico", type: "symbol", source: "pwr-pp", minzoom: 9, filter: plantFilter(),
      layout: { "icon-image": ["concat", "pwr-ico-", ["get", "s"]], "icon-size": ["interpolate", ["linear"], ["zoom"], 9, 0.44, 12, 0.6, 16, 0.78],
        "icon-allow-overlap": true, "icon-ignore-placement": true, "symbol-sort-key": ["get", "mw"] } });
    add({ id: "pwr-plant-lbl", type: "symbol", source: "pwr-pp", minzoom: 5.5,
      filter: ["all", plantFilter(), ["!=", ["get", "n"], ""], ["any", [">=", ["get", "mw"], 700], [">=", ["zoom"], 9]]],
      layout: {
        "text-field": ["case", [">", ["get", "mw"], 0], ["concat", ["get", "n"], "\n", ["get", "mwt"]], ["get", "n"]],
        "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 6, 10, 12, 11.5],
        "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": 1.25, "text-justify": "auto",
        "text-optional": true, "text-max-width": 11, "symbol-sort-key": ["-", 10000, ["get", "mw"]]
      },
      paint: { "text-color": dark ? "#f5f7fb" : "#1f2933", "text-halo-color": dark ? "rgba(10,14,22,.88)" : "rgba(255,255,255,.95)", "text-halo-width": 1.4 } });
    add({ id: "pwr-subst-lbl", type: "symbol", source: "pwr-sp", minzoom: 8.5,
      filter: ["all", substFilter(), ["!=", ["get", "n"], ""], ["any", ["==", ["get", "c"], "500"], [">=", ["zoom"], 11]]],
      layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Regular"], "text-size": 10.5, "text-anchor": "top", "text-offset": [0, 0.9],
        "text-optional": true, "text-max-width": 10, "symbol-sort-key": ["-", 600, ["get", "k"]] },
      paint: { "text-color": dark ? "#dbe4ee" : "#334155", "text-halo-color": dark ? "rgba(10,14,22,.85)" : "rgba(255,255,255,.95)", "text-halo-width": 1.3 } });
    syncLayerVis();
  }
  var LAYERS = ["pwr-subst-lbl", "pwr-plant-lbl", "pwr-plant-ico", "pwr-plant", "pwr-subst", "pwr-line-lbl", "pwr-cable", "pwr-line", "pwr-casing", "pwr-glow", "pwr-sel",
    "pwr-spoly-line", "pwr-spoly", "pwr-ppoly-line", "pwr-ppoly"];
  function syncLayerVis() {
    if (!map) return;
    LAYERS.forEach(function (id) {
      if (!map.getLayer(id)) return;
      var on = visible;
      if (/^pwr-(subst|spoly)/.test(id)) on = on && subOn("subst");
      if (/^pwr-(plant|ppoly)/.test(id)) on = on && subOn("plant");
      map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    });
  }
  function syncFilters() {
    if (!map) return;
    var f = function (id, v) { if (map.getLayer(id)) map.setFilter(id, v); };
    f("pwr-casing", lineFilter(0)); f("pwr-line", lineFilter(0)); f("pwr-cable", lineFilter(1));
    f("pwr-line-lbl", ["all", lineFilter(0), ["!=", ["get", "kv"], ""]]);
    f("pwr-subst", substFilter());
    f("pwr-subst-lbl", ["all", substFilter(), ["!=", ["get", "n"], ""], ["any", ["==", ["get", "c"], "500"], [">=", ["zoom"], 11]]]);
    f("pwr-plant", plantFilter()); f("pwr-plant-ico", plantFilter());
    f("pwr-plant-lbl", ["all", plantFilter(), ["!=", ["get", "n"], ""], ["any", [">=", ["get", "mw"], 700], [">=", ["zoom"], 9]]]);
    if (map.getLayer("pwr-spoly")) { map.setFilter("pwr-spoly", ["in", ["get", "c"], ["literal", clsOn()]]); map.setFilter("pwr-spoly-line", ["in", ["get", "c"], ["literal", clsOn()]]); }
    if (map.getLayer("pwr-ppoly")) { map.setFilter("pwr-ppoly", ["in", ["get", "s"], ["literal", srcOn()]]); map.setFilter("pwr-ppoly-line", ["in", ["get", "s"], ["literal", srcOn()]]); }
  }

  /* ================================================================ ค้นหาความเชื่อมโยง */
  function substRings(i) {
    if (polyCache[i] !== undefined) return polyCache[i];
    var r = D.S[i][13];
    return (polyCache[i] = r && r.length ? r.map(dec) : null);
  }
  // สถานีไฟฟ้าที่ใกล้จุดที่สุด (อยู่ในขอบเขตลานไก = 0 ม.) ภายใน maxM
  function nearestSubst(pt, maxM) {
    var best = -1, bd = maxM;
    for (var i = 0; i < D.S.length; i++) {
      var s = D.S[i];
      if (Math.abs(s[2] - pt[1]) > 0.05 || Math.abs(s[1] - pt[0]) > 0.05) continue;
      var d = distM(pt, [s[1], s[2]]);
      if (d > bd + 1500) continue;
      var rings = substRings(i);
      if (rings && rings.some(function (r) { return inRing(pt, r); })) d = 0;
      if (d < bd) { bd = d; best = i; }
    }
    return best >= 0 ? { i: best, d: bd } : null;
  }
  // สายที่ปลายข้างหนึ่งอยู่ในลานไก/ใกล้สถานี
  function linesAtSubst(i) {
    var s = D.S[i], pt = [s[1], s[2]], rings = substRings(i), out = [];
    var reach = rings ? 250 : 400;
    for (var k = 0; k < lineEnds.length; k++) {
      var e = lineEnds[k];
      for (var j = 0; j < 2; j++) {
        var p = e[j];
        if (Math.abs(p[1] - pt[1]) > 0.03 || Math.abs(p[0] - pt[0]) > 0.03) continue;
        if (distM(p, pt) <= reach || (rings && rings.some(function (r) { return inRing(p, r); }))) { out.push(k); break; }
      }
    }
    return out;
  }

  /* ================================================================ การ์ด */
  function row(a, b) { return b == null || b === "" ? "" : '<div class="pw-row"><span>' + a + '</span><b>' + b + '</b></div>'; }
  function chipDot(c) { return '<i class="pw-dot" style="background:' + c + '"></i>'; }
  function ring(c) { return '<i class="pw-ring" style="border-color:' + c + '"></i>'; }
  function opText(op) { return op ? (OP_FULL[op] ? esc(OP_FULL[op]) : nameHTML(op)) : ""; }
  // อำเภอ/จังหวัดแยกคนละ span → ตัวแปลแปลชื่อจังหวัด ("จ.Y") · ชื่ออำเภอโหมดอังกฤษเอาจาก D.AE ในไฟล์ข้อมูลเลย
  // (ไม่พึ่งพจนานุกรม: ชุดคำแปลของชั้นอื่นบางชุดมีชื่ออำเภอผิด และชุดข้อมูลที่โหลดก่อนเป็นฝ่ายชนะ)
  function ampEN(prov, amp) { return (isEN() && D.AE && D.AE[prov + "|" + amp]) || ""; }
  function where(prov, amp) {
    var bkk = prov === "กรุงเทพมหานคร", en = amp ? ampEN(prov, amp) : "";
    return [amp && (en ? en + " District" : (bkk ? "เขต" : "อ.") + amp), prov && (bkk ? prov : "จ." + prov)].filter(Boolean)
      .map(function (s) { return "<span>" + esc(s) + "</span>"; }).join(" ");
  }
  // ค้นหาตอนเป็นภาษาอังกฤษ: ให้พิมพ์ชื่ออำเภอ/จังหวัดภาษาอังกฤษได้ด้วย
  function locSearch(prov, amp) { return isEN() ? " " + ampEN(prov, amp) + " " + window.MDI18N.t(prov || "") : ""; }
  function substNameH(i) {
    var s = D.S[i], n = pickName(s[5], s[6]) || (/[฀-๿]/.test(s[9] || "") ? s[9] : "");   // ref ที่เป็นภาษาไทยใช้เป็นชื่อ
    return n ? nameHTML(n) : esc(s[9] ? "สถานีไฟฟ้า " + s[9] : "สถานีไฟฟ้าไม่มีชื่อ");
  }
  function foot(id, extra) {
    return '<div class="pw-pop-f">' + (extra || "") + '<a href="' + osmUrl(id) + '" target="_blank" rel="noopener">ดูใน OSM ' + ico("external-link") + '</a>' +
      '<span> · © OpenStreetMap contributors</span></div>';
  }
  function lineCard(i) {
    var r = D.L[i], c = r[1], col = vcol()[c];
    var kv = kvLabel(r[2], c);
    var nm = pickName(r[4], r[5]), alt = altName(nm, r[4], r[5]);
    var title = nm ? nameHTML(nm) : esc("สายส่ง " + (r[6] || kv || CLS_TH[c]));
    var kind = r[8] === 2 ? "สายเคเบิลใต้น้ำ" : r[8] === 1 ? "สายเคเบิลใต้ดิน" : "สายส่งบนเสา";
    var h = '<div class="pw-pop"><div class="pw-badge" style="--c:' + col + '">' + chipDot(col) + '<span>' + esc(kind) + '</span> · <span>' + esc(kv || CLS_TH[c]) + '</span></div>' +
      '<b class="pw-pop-t">' + title + '</b>' + (alt ? '<div class="pw-pop-s">' + nameHTML(alt) + '</div>' : "");
    h += row("แรงดัน", kv ? esc(kv) : "ไม่ระบุใน OSM");
    if (r[3]) h += row("จำนวนวงจร", num(r[3]) + " วงจร");
    if (r[11]) h += row("จำนวนสาย (cables)", num(r[11]));
    h += row("ยาวช่วงนี้", r[9] >= 1000 ? num(r[9] / 1000, 1) + " กม." : num(r[9]) + " ม.");
    if (r[4]) {
      var n = 0, len = 0;
      D.L.forEach(function (x) { if (x[4] === r[4]) { n++; len += x[9]; } });
      if (n > 1) h += row("ทั้งสายชื่อนี้", num(len / 1000, 1) + " กม. <small>(" + fmt(n) + " ช่วงในแผนที่)</small>");
    }
    if (r[6]) h += row("รหัสสาย (ref)", esc(r[6]));
    h += row("ผู้ดูแล", r[7] ? opText(r[7]) : "ไม่ระบุใน OSM");
    var ends = lineEnds[i].map(function (p) { return nearestSubst(p, 600); });
    var names = ends.map(function (e) { return e ? substNameH(e.i) : "<small>ไม่พบสถานีในระยะ 600 ม.</small>"; });
    h += '<div class="pw-sub">' + ico("zap") + ' ปลายสายทั้งสองข้าง</div><div class="pw-ends">' + names[0] + ' <span>↔</span> ' + names[1] + '</div>';
    h += '<button type="button" class="pw-btn" data-fit="' + i + '">' + ico("map") + ' ดูทั้งช่วงนี้</button>';
    h += '<p class="pw-note">ปลายสายจับคู่กับสถานีไฟฟ้าที่อยู่ใกล้ที่สุดในแผนที่ — สายหนึ่งอาจถูกวาดเป็นหลายช่วงใน OSM' + (r[12] ? ' · ช่วงนี้มีเสาส่ง 3 มิติ (ซูมใกล้ ๆ แล้วเอียงแผนที่)' : "") + '</p>';
    return h + foot("w" + r[0]) + '</div>';
  }
  function substCard(i) {
    var r = D.S[i], c = r[3], col = vcol()[c];
    var kv = kvLabel(r[4], c);
    var type = SUBST_TH[r[8]] || (r[8] && r[8] !== "yes" && !/[฀-๿]/.test(r[8]) ? r[8] : "สถานีไฟฟ้า (ไม่ระบุชนิด)");
    var alt = altName(pickName(r[5], r[6]), r[5], r[6]);
    var h = '<div class="pw-pop"><div class="pw-badge">' + ring(col) + '<span>' + esc(type) + '</span>' + (kv ? " · " + esc(kv) : "") + '</div>' +
      '<b class="pw-pop-t">' + substNameH(i) + '</b>' + (alt ? '<div class="pw-pop-s">' + nameHTML(alt) + '</div>' : "");
    h += row("แรงดัน", kv ? esc(kv) : "ไม่ระบุใน OSM");
    h += row("ผู้ดูแล", r[7] ? opText(r[7]) : "ไม่ระบุใน OSM");
    if (r[9]) h += row("รหัส (ref)", esc(r[9]));
    h += row("ที่ตั้ง", where(r[10], r[11]));
    if (r[12] >= 400) h += row("พื้นที่ลานไก", r[12] >= 16000 ? num(r[12] / 1600, 0) + " ไร่" : num(r[12]) + " ตร.ม.");
    var ls = linesAtSubst(i);
    if (ls.length) {
      var by = {}, seen = [], nm = [];
      ls.forEach(function (k) { var x = D.L[k]; by[x[1]] = (by[x[1]] || 0) + 1; if (x[4] && seen.indexOf(x[4]) < 0) { seen.push(x[4]); nm.push(pickName(x[4], x[5])); } });
      h += '<div class="pw-sub">' + ico("zap") + ' สายที่ต่อเข้าสถานี <small>' + fmt(ls.length) + ' ช่วง</small></div><div class="pw-tags">' +
        CLS.filter(function (k) { return by[k]; }).map(function (k) { return '<span>' + chipDot(vcol()[k]) + esc(CLS_TH[k]) + ' ×' + by[k] + '</span>'; }).join("") + '</div>';
      if (nm.length) h += '<div class="pw-list-s">' + nm.slice(0, 6).map(nameHTML).join(" · ") + (nm.length > 6 ? " …" : "") + '</div>';
    } else {
      h += '<p class="pw-note">ไม่พบปลายสายส่งในแผนที่ที่ต่อถึงสถานีนี้ (อาจรับไฟจากสายจำหน่ายที่ OSM ไม่มี)</p>';
    }
    return h + foot(r[0]) + '</div>';
  }
  function plantCard(i) {
    var r = D.P[i], s = r[3], col = SRC_COL[s];
    var nm = pickName(r[5], r[6]), alt = altName(nm, r[5], r[6]);
    var title = nm ? nameHTML(nm) : '<span>' + esc("โรงไฟฟ้า" + SRC_TH[s]) + '</span> (ไม่มีชื่อใน OSM)';
    var h = '<div class="pw-pop"><div class="pw-badge">' + chipDot(col) + '<span>' + esc("โรงไฟฟ้า" + SRC_TH[s]) + '</span></div>' +
      '<b class="pw-pop-t">' + title + '</b>' + (alt ? '<div class="pw-pop-s">' + nameHTML(alt) + '</div>' : "");
    h += '<div class="pw-big"><b style="color:' + col + '">' + (r[4] ? fmt(r[4], r[4] < 10 ? 2 : 0) : "–") + '</b><span>' + (r[4] ? "เมกะวัตต์ (MW)<br><small>กำลังผลิตตามแท็ก OSM</small>" : "ไม่มีตัวเลขกำลังผลิต<br><small>ใน OpenStreetMap</small>") + '</span></div>';
    h += row("เชื้อเพลิง/แหล่งพลังงาน", '<span>' + esc(SRC_TH[s]) + '</span>' + (r[14] && !/^(solar|gas|hydro|wind|coal|biomass)$/.test(r[14]) ? ' <small>(' + esc(r[14]) + ')</small>' : ""));
    if (r[8]) h += row("วิธีผลิต", esc(METHOD_TH[r[8]] || r[8]));
    var y = yearBE(r[9]);
    if (y) h += row("เริ่มเดินเครื่อง", "พ.ศ. " + y);
    h += row("ผู้ดูแล/เจ้าของ", r[7] ? opText(r[7]) : "ไม่ระบุใน OSM");
    h += row("ที่ตั้ง", where(r[10], r[11]));
    if (r[12] >= 1600) h += row("พื้นที่", num(r[12] / 1600, 0) + " ไร่");
    var ns = nearestSubst([r[1], r[2]], 3000);
    if (ns) h += row("สถานีไฟฟ้าใกล้สุด", substNameH(ns.i) + ' <small>' + (ns.d < 50 ? "ในพื้นที่" : (ns.d >= 1000 ? fmt(ns.d / 1000, 1) + " กม." : fmt(ns.d) + " ม.")) + '</small>');
    return h + foot(r[0]) + '</div>';
  }

  // ---- พื้นที่แผนที่ที่มองเห็นจริง = ลบแถบเครื่องมือด้านบน ปุ่มซูมด้านซ้าย และแผงไฟฟ้า/ประปา (แบบเดียวกับ safeBox ของ bkk-toxic.js)
  // over = การ์ดบนมือถือลอยทับแถบเครื่องมือได้ (z 30 > แถบ 22 แต่ต่ำกว่าแผง 43) → ไม่ต้องหลบแถบและปุ่มซูม
  function isMob() { return window.innerWidth <= 760; }
  function safeBox(over) {
    var m = map.getContainer().getBoundingClientRect(), mob = isMob();
    var b = { L: m.left + 8, R: m.right - 8, T: m.top + 8, B: m.bottom - 8, m: m };
    var stk = !over && document.getElementById("toolbarStack");
    if (stk) [].forEach.call(stk.children, function (c) {
      var q = c.getBoundingClientRect();
      if (q.height && q.width > m.width * 0.4 && q.bottom < m.top + m.height * 0.5) b.T = Math.max(b.T, q.bottom + 8);
    });
    var zc = !over && document.querySelector(".map-zoom-controls");
    if (zc) {
      var z = zc.getBoundingClientRect();
      if (z.width && z.height && z.bottom > b.T && z.left < m.left + m.width / 2) b.L = Math.max(b.L, z.right + 8);
    }
    ["pwrPanel", "watPanel"].forEach(function (id) {
      var pn = document.getElementById(id), p = pn && pn.offsetParent ? pn.getBoundingClientRect() : null;
      if (!p || !p.width || !p.height) return;
      if (!mob && p.width < m.width * 0.6 && p.left + p.width / 2 > m.left + m.width / 2) b.R = Math.min(b.R, p.left - 8);   // จอคอม: แผงอยู่ขวา (นับแผงประปาที่เลื่อนมาข้างแผงไฟฟ้าด้วย)
      else if (mob ? p.bottom > m.top + m.height / 2 : p.top > m.top + m.height / 2) b.B = Math.min(b.B, p.top - 8);   // มือถือ: แผงเต็มความกว้างที่ขอบล่าง
    });
    return b;
  }
  function viewPad(over) {
    var b = safeBox(over), m = b.m;
    var p = { top: b.T - m.top + 12, bottom: m.bottom - b.B + 12, left: b.L - m.left + 12, right: m.right - b.R + 12 };
    var k = Math.min(1, (m.height - 80) / (p.top + p.bottom), (m.width - 80) / (p.left + p.right));
    if (k < 1) Object.keys(p).forEach(function (x) { p[x] = Math.max(0, p[x] * k); });
    return p;
  }
  // บินไปที่จุดของการ์ด: วางจุดให้ต่ำพอที่การ์ด (ซึ่งอยู่เหนือจุด) จะไม่มุดใต้แถบเครื่องมือ
  // มือถือ: การ์ดลอยทับแถบเครื่องมือได้ แต่ตัวจุดต้องอยู่ใต้แถบ (แถบบังแผนที่)
  function flyOffset(me) {
    var mob = isMob(), b = safeBox(mob), m = b.m, el = me && me.getElement(), h = el ? el.getBoundingClientRect().height : 0;
    var x = (b.L + b.R) / 2, y = Math.max((b.T + b.B) / 2, b.T + h + 24);
    if (mob) y = Math.max(y, safeBox().T + 30);
    y = Math.min(b.B - 30, y);
    return [Math.round(x - (m.left + m.width / 2)), Math.round(y - (m.top + m.height / 2))];
  }
  // รอกล้องนิ่งแล้วค่อยทำ fn — moveend ยิงจากข้างในคำสั่งกล้องครั้งใหม่ได้ด้วย (flyTo ใหม่สั่งหยุดการบินเก่าก่อน)
  // ถ้าสั่ง panBy ซ้อนตรงนั้น แผนที่จะค้างทั้งแผ่นเมื่อผู้ใช้ลากระหว่างบิน → เช็กในจังหวะถัดไปแทน
  // ยังขยับแต่จุดกลางกับซูมเท่าเดิม = หน้าเว็บกำลังเอียงกล้องอัตโนมัติ → รอต่อ · ไปที่อื่นแล้ว = ผู้ใช้หรือชั้นอื่นพาไป → ไม่ดึงกลับมาหาการ์ด
  function afterMove(fn) {
    map.once("moveend", function () {
      var c = map.getCenter(), z = map.getZoom();
      setTimeout(function check() {
        if (map.isMoving()) { map.once("moveend", function () { setTimeout(check, 0); }); return; }
        var n = map.getCenter();
        if (Math.abs(n.lng - c.lng) < 1e-5 && Math.abs(n.lat - c.lat) < 1e-5 && Math.abs(map.getZoom() - z) < 0.01) fn();
      }, 0);
    });
  }
  // การ์ดต้องอยู่ในพื้นที่ที่มองเห็น: จำกัดความสูง แล้วเลื่อนแผนที่เล็กน้อยถ้ายังล้น (รอให้แผนที่หยุดก่อน)
  // me._capH = เพดานความสูงที่ fitAround ตั้งบนมือถือ (การ์ดยึดบนสุด ต้องไม่ลงมาทับเส้น)
  function fitPopup(me) {
    if (popup !== me || !map) return;
    if (map.isMoving()) { afterMove(function () { fitPopup(me); }); return; }
    var el = me.getElement(), ct = el && el.querySelector(".maplibregl-popup-content");
    if (!ct) return;
    var mob = el.classList.contains("pw-popup-m"), b = safeBox(mob), h = Math.max(mob ? 110 : 150, b.B - b.T - 22);   // มือถือจอเตี้ย: ยอมให้เตี้ยลง ขอบบนกับปุ่ม × จะได้ไม่โดนตัด
    ct.style.maxHeight = (me._capH ? Math.min(h, me._capH) : h) + "px";
    var r = el.getBoundingClientRect(), dx = 0, dy = 0;
    if (r.top < b.T) dy = r.top - b.T; else if (r.bottom > b.B) dy = Math.min(r.bottom - b.B, r.top - b.T);
    if (r.left < b.L) dx = r.left - b.L; else if (r.right > b.R) dx = Math.min(r.right - b.R, r.left - b.L);
    // ผู้ใช้กำลังจับแผนที่อยู่ → ไม่เลื่อนให้ (สั่งกล้องตอนนี้การลากจะหลุด แล้วการปล่อยเมาส์กลายเป็นคลิกที่ปิดการ์ด)
    if ((dx || dy) && !map.dragPan.isActive() && !map.scrollZoom.isActive()) map.panBy([dx, dy], { duration: 350 });
  }
  // มือถือ: ย่อแผงไฟฟ้า/ประปาที่เปิดอยู่เหลือหัวแผง ให้การ์ด/แผนที่มีที่ (แบบ bkk-toxic.js — ไม่บันทึกเป็นค่าที่ผู้ใช้เลือก กดขยายคืนเองได้)
  function foldPanels() {
    ["pwrPanel", "watPanel"].forEach(function (id) {
      var e = document.getElementById(id);
      if (e && e.classList.contains("open")) { e.classList.add("min"); delete e.dataset.mfold; }
    });
    relayout();
  }
  // จัดตำแหน่งแผงไฟฟ้า แล้วให้แผงประปาจัดตาม (ซ้อนข้าง/ซ้อนบนแผงนี้)
  function relayout() {
    placePanel();
    if (window.BKK_WATER && window.BKK_WATER.placePanel) window.BKK_WATER.placePanel();
  }
  // มือถือ: เปิด/กางแผงนี้ล่าสุด → เป็นแผงที่กางอยู่เมื่อเปิดคู่กับแผงประปา (bkk-water.js ย่ออีกแผงให้)
  function setFront() { if (window.BKK_WATER && window.BKK_WATER.front) window.BKK_WATER.front("pwr"); }
  function openPopup(lngLat, html, fly) {
    // ปิดการ์ดเก่าก่อน (ตัด popup ออกก่อนเรียก remove → ตัวจับ close ของการ์ดเก่าไม่ล้างไฮไลต์ของเส้นใหม่)
    if (popup) { var old = popup; popup = null; old.remove(); }
    // การ์ดของชั้นประปาที่เปิดค้าง (เปิดจากรายการในแผง ไม่ใช่คลิกแผนที่ จึงไม่ปิดเอง) → ปิดก่อน ให้เหลือการ์ดเดียว
    if (window.BKK_WATER && window.BKK_WATER.closePopup) window.BKK_WATER.closePopup();
    var mob = isMob(), opt = { closeButton: true, maxWidth: "min(330px, calc(100vw - 24px))", className: "pw-popup" + (mob ? " pw-popup-m" : ""), offset: 10, focusAfterOpen: false };
    if (mob) {
      // มือถือ: ย่อแผงก่อน แล้วตั้ง anchor เอง — การ์ดกว้างเกือบเต็มจอ ถ้าให้ MapLibre เลือก จะพลิกไปซ้าย/ขวาจนล้นจอ
      foldPanels();
      var y = map.project(lngLat).y + map.getContainer().getBoundingClientRect().top;
      opt.anchor = fly || y - safeBox(true).T >= 170 ? "bottom" : "top";
    }
    var me = popup = new maplibregl.Popup(opt).setLngLat(lngLat).setHTML(html).addTo(map);
    me.on("close", function () { if (popup === me) { popup = null; setSel(-1); } });
    me.getElement().addEventListener("click", function (e) {
      var b = e.target.closest("[data-fit]");
      if (b) fitLine(+b.dataset.fit);
    });
    setTimeout(function () { fitPopup(me); }, 0);   // หลังผู้เรียกสั่งบิน (ถ้ามี) → รอบินเสร็จก่อนค่อยจัด
    return me;
  }
  function setSel(i) {
    selLine = i;
    if (!GJ) return;
    setGeo("pwr-sel", i >= 0 ? fc([GJ.lines.features[i]]) : fc());
  }
  // "ดูทั้งเส้น" ขณะการ์ดเปิดอยู่: กันแถบข้างหนึ่งของพื้นที่ว่างไว้ให้การ์ด (ด้านที่เส้นได้ขนาดใหญ่ที่สุด)
  // ให้เส้นอยู่ในส่วนที่เหลือ แล้วย้ายการ์ดไปชี้ปลายเส้นด้านนั้น → การ์ดไม่ทับตัวเส้น
  function fitAround(coords, me, maxZoom) {
    var bb = [180, 90, -180, -90], x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    coords.forEach(function (c) {
      bb = [Math.min(bb[0], c[0]), Math.min(bb[1], c[1]), Math.max(bb[2], c[0]), Math.max(bb[3], c[1])];
      var q = maplibregl.MercatorCoordinate.fromLngLat(c); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);   // รูปทรงเส้นแบบไม่เอียง
    });
    if (bb[0] > bb[2]) return;
    var mob = isMob();
    if (mob) foldPanels();
    var pad = viewPad(), m = map.getContainer().getBoundingClientRect(), side = null;
    var ct = me && me.getElement().querySelector(".maplibregl-popup-content");
    if (ct && mob) {
      // มือถือ: การ์ดกว้างเกือบเต็มจอ วางข้างเส้นไม่ได้ → ยึดการ์ดไว้บนสุด (ลอยทับแถบเครื่องมือ) ให้เส้นอยู่ใต้การ์ด
      var want = Math.min(ct.getBoundingClientRect().height, Math.round(m.height * 0.45)) + 18;
      pad.top = Math.max(16, Math.min(Math.max(pad.top, want), m.height - pad.bottom - 80));
      side = "dock";
    } else if (ct) {
      var cr = ct.getBoundingClientRect(), cw = cr.width + 24, ch = cr.height + 24;   // + ปลายชี้และช่องไฟ
      var W = m.width - pad.left - pad.right, H = m.height - pad.top - pad.bottom, lw = Math.max(1e-9, x1 - x0), lh = Math.max(1e-9, y1 - y0), best = 0;
      [["left", W - cw, H], ["right", W - cw, H], ["top", W, H - ch], ["bottom", W, H - ch]].forEach(function (o) {
        var s = Math.min(o[1] / lw, o[2] / lh);
        if (o[1] > 60 && o[2] > 60 && s > best) { best = s; side = o[0]; }
      });
      if (side) pad[side] += side === "left" || side === "right" ? cw : ch;
    }
    // มองตรงลงมา (เหมือนปุ่ม "ดูทั้งประเทศ") — มุมเอียงทำให้ปลายเส้นด้านไกลหดจนดูไม่ออก
    map.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: pad, maxZoom: maxZoom, pitch: 0, bearing: 0, duration: 1400 });
    if (!me) return;
    var done = function () {
      if (popup !== me) return;
      if (map.isMoving()) { afterMove(done); return; }
      if (side === "dock") dockCard(me, pad.top); else if (side) pinCard(me, coords, side);
      fitPopup(me);
    };
    setTimeout(done, 0);
  }
  // มือถือ: การ์ดชิดขอบบนแผนที่ กลางจอ สูงไม่เกินขอบบนของพื้นที่ที่เส้นอยู่ (top = padding บนของ fitBounds)
  function dockCard(me, top) {
    if (!me.options) return;
    me._capH = Math.max(110, Math.round(top - 26));
    me.options.anchor = "top";
    me.setLngLat(map.unproject([map.getContainer().clientWidth / 2, -2]));   // ขอบบนการ์ด = จุดนี้ + offset 10 → ห่างขอบบนแผนที่ 8px
  }
  // ชี้การ์ดที่จุดของเส้นที่อยู่ติดแถบการ์ดที่สุด และยึดขอบ/มุมการ์ดฝั่งตรงข้าม → ตัวการ์ดอยู่นอกเส้นทั้งเส้น
  function pinCard(me, coords, side) {
    var b = safeBox(), m = b.m, pt = null, bv = Infinity;
    coords.forEach(function (c) {
      var q = map.project(c), v = side === "left" ? q.x : side === "right" ? -q.x : side === "top" ? q.y : -q.y;
      if (v < bv) { bv = v; pt = c; }
    });
    if (!pt || !me.options) return;
    var q = map.project(pt), x = q.x + m.left, y = q.y + m.top, r = me.getElement().getBoundingClientRect(), a;
    if (side === "left" || side === "right") {
      a = side === "left" ? "right" : "left";
      if (y - r.height / 2 < b.T) a = "top-" + a; else if (y + r.height / 2 > b.B) a = "bottom-" + a;
    } else {
      a = side === "top" ? "bottom" : "top";
      if (x - r.width / 2 < b.L) a += "-left"; else if (x + r.width / 2 > b.R) a += "-right";
    }
    me.options.anchor = a;
    me.setLngLat(pt);
  }
  function fitLine(i) { fitAround(GJ.lines.features[i].geometry.coordinates, popup, 15); }
  function showLine(i, lngLat) { setSel(i); openPopup(lngLat, lineCard(i)); }
  function showSubst(i, fly) {
    var r = D.S[i];
    setSel(-1);
    var me = openPopup([r[1], r[2]], substCard(i), fly);
    if (fly) map.flyTo({ center: [r[1], r[2]], zoom: Math.max(map.getZoom(), 13.5), pitch: 45, offset: flyOffset(me), duration: 1600, essential: true });
  }
  function showPlant(i, fly) {
    var r = D.P[i];
    setSel(-1);
    var me = openPopup([r[1], r[2]], plantCard(i), fly);
    if (fly) map.flyTo({ center: [r[1], r[2]], zoom: Math.max(map.getZoom(), r[12] > 200000 ? 13 : 14), pitch: 45, offset: flyOffset(me), duration: 1600, essential: true });
  }

  function bindHandlers() {
    if (handlersBound) return;
    handlersBound = true;
    var ORDER = ["pwr-plant-ico", "pwr-plant", "pwr-subst", "pwr-line", "pwr-cable", "pwr-ppoly", "pwr-spoly"];
    var hit = function (pt) {
      if (!visible || !D) return null;
      var ids = ORDER.filter(function (id) { return map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none"; });
      if (!ids.length) return null;
      var fs = map.queryRenderedFeatures([[pt.x - 5, pt.y - 5], [pt.x + 5, pt.y + 5]], { layers: ids });
      for (var k = 0; k < ids.length; k++) for (var j = 0; j < fs.length; j++) if (fs[j].layer.id === ids[k]) return fs[j];
      return null;
    };
    map.on("click", function (e) {
      var f = hit(e.point);
      if (!f) return;
      var id = f.layer.id, i = f.properties.i;
      if (/plant|ppoly/.test(id)) showPlant(i, false);
      else if (/subst|spoly/.test(id)) showSubst(i, false);
      else showLine(i, e.lngLat);
    });
    var hov = false;
    map.on("mousemove", function (e) {
      var h = !!hit(e.point);
      if (h !== hov) { hov = h; map.getCanvas().style.cursor = h ? "pointer" : ""; }
    });
  }

  /* ================================================================ แผงควบคุม */
  var CSS = [
    // --pw-top (ตั้งใน placePanel) = ระยะจากขอบบนแผนที่ที่แผงสูงขึ้นไปได้ โดยไม่ทับปุ่มบนแถบเครื่องมือในแนวเดียวกัน (ค่าตั้งต้น 80px = เท่าแผงชั้นอื่น)
    "#pwrPanel{position:absolute;z-index:43;right:14px;bottom:40px;width:330px;max-width:calc(100% - 28px);max-height:max(160px,calc(100% - 40px - var(--pw-top,80px)));overflow:auto;display:none;",
    "background:var(--card-bg);border:1px solid var(--card-border);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.3);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);",
    "color:var(--text-main);font-size:12.5px;line-height:1.5}",
    "#pwrPanel.open{display:block;animation:pwIn .22s ease}@keyframes pwIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    ".pw-ph{display:flex;align-items:center;gap:8px;padding:11px 12px 6px 14px;font-weight:800;font-size:13.5px;position:sticky;top:0;background:inherit;z-index:1}",
    ".pw-ph .pw-ib:first-of-type{margin-left:auto}.pw-ib{border:0;background:rgba(127,127,127,.16);color:inherit;width:24px;height:24px;border-radius:50%;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;flex:none}",
    ".pw-ib .mdico{width:13px;height:13px}",
    "#pwrPanel.min .pw-body{display:none}",
    ".pw-body{padding:0 14px 12px}",
    ".pw-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:2px 0 8px}",
    ".pw-sum div{background:rgba(127,127,127,.08);border:1px solid var(--card-border);border-radius:10px;padding:6px 8px}",
    ".pw-sum b{display:block;font-size:16px;font-variant-numeric:tabular-nums}.pw-sum small{opacity:.7;font-size:10.5px}",
    ".pw-sec{border-top:1px solid var(--card-border);padding:9px 0 7px}",
    ".pw-h{font-weight:800;display:flex;align-items:center;gap:6px;margin-bottom:5px}.pw-h small{margin-left:auto;font-weight:500;opacity:.65}.pw-h .mdico{width:14px;height:14px}",
    ".pw-chk{display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer;margin-top:3px}.pw-chk input{accent-color:var(--accent);margin:0}",
    ".pw-chk small{margin-left:auto;font-weight:500;opacity:.65;font-size:11px;font-variant-numeric:tabular-nums}",
    ".pw-sw{display:inline-block;width:18px;height:4px;border-radius:2px;flex:none}",
    ".pw-dot{display:inline-block;width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(255,255,255,.8);flex:none;margin-right:5px;vertical-align:-1px}",
    ".pw-ring{display:inline-block;width:8px;height:8px;border-radius:50%;border:2.5px solid;flex:none;margin-right:5px;vertical-align:-1px}",
    ".pw-dash{display:inline-block;width:18px;border-top:3px dashed currentColor;opacity:.7;vertical-align:middle;margin-right:6px}",
    ".pw-chips{display:flex;flex-wrap:wrap;gap:4px}",
    ".pw-chip{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--card-border);background:rgba(127,127,127,.07);color:inherit;border-radius:999px;padding:2px 8px 2px 6px;font:inherit;font-size:11px;cursor:pointer}",
    ".pw-chip .mdico{width:12px;height:12px}.pw-chip small{opacity:.7;font-variant-numeric:tabular-nums}",
    ".pw-chip.off{opacity:.42;text-decoration:line-through}",
    ".pw-search{width:100%;box-sizing:border-box;margin:0 0 6px;padding:6px 9px;border-radius:9px;border:1px solid var(--card-border);background:rgba(127,127,127,.08);color:inherit;font:inherit;font-size:12px}",
    ".pw-list{display:flex;flex-direction:column;gap:3px;max-height:230px;overflow:auto}",
    ".pw-it{display:flex;align-items:center;gap:7px;border:0;background:rgba(127,127,127,.07);border-radius:8px;padding:5px 8px;color:inherit;font:inherit;font-size:12px;text-align:left;cursor:pointer}",
    ".pw-it:hover{background:var(--accent-soft)}.pw-it>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pw-it>span small{opacity:.6}",
    ".pw-it b{font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".pw-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:6px 0 2px;padding:6px 9px;border-radius:9px;border:1px solid var(--card-border);background:rgba(127,127,127,.08);color:inherit;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}",
    ".pw-btn:hover{border-color:var(--accent);background:var(--accent-soft)}.pw-btn .mdico{width:13px;height:13px}",
    ".pw-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}",
    ".pw-row2{display:flex;gap:6px}.pw-row2 .pw-btn{flex:1}",
    ".pw-note{font-size:10.5px;opacity:.68;margin:4px 0 2px;line-height:1.5}",
    ".pw-src{margin:10px 0 0;font-size:10px;opacity:.62;line-height:1.55}",
    ".pw-warn{color:#f59f0b}",
    ".pw-popup .maplibregl-popup-content{background:var(--card-bg);color:var(--text-main);border:1px solid var(--card-border);border-radius:12px;padding:11px 13px 9px;box-shadow:0 10px 30px rgba(0,0,0,.3);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);max-height:64vh;overflow:auto}",
    ".pw-popup .maplibregl-popup-tip{display:none}.pw-popup .maplibregl-popup-close-button{color:var(--text-muted);font-size:17px;right:4px;top:3px}",
    ".pw-pop{font-size:12px;line-height:1.5;min-width:236px}",
    ".pw-badge{display:inline-flex;align-items:center;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(127,127,127,.12);margin:0 18px 6px 0}",
    ".pw-pop-t{display:block;font-size:13.5px;margin:0 16px 2px 0;line-height:1.35}.pw-pop-s{font-size:11px;opacity:.7;margin-bottom:4px}",
    ".pw-big{display:flex;align-items:center;gap:10px;margin:4px 0 6px}.pw-big b{font-size:26px;font-variant-numeric:tabular-nums;line-height:1}.pw-big span{font-size:11.5px;font-weight:700;line-height:1.3}.pw-big small{font-weight:500;opacity:.65}",
    ".pw-row{display:flex;gap:10px;justify-content:space-between;padding:1.5px 0}.pw-row>span{opacity:.7;white-space:nowrap}.pw-row>b{text-align:right;font-weight:600}.pw-row small{opacity:.7;font-weight:500}",
    ".pw-sub{margin:8px 0 3px;font-weight:700;font-size:11.5px;display:flex;align-items:center;gap:5px}.pw-sub .mdico{width:13px;height:13px}.pw-sub small{opacity:.65;font-weight:500}",
    ".pw-ends{font-size:11.5px;font-weight:600}.pw-ends span{opacity:.6;margin:0 3px}",
    ".pw-tags{display:flex;flex-wrap:wrap;gap:3px 6px;font-size:11px}.pw-tags span{display:inline-flex;align-items:center;background:rgba(127,127,127,.1);border-radius:6px;padding:1px 6px}",
    ".pw-list-s{font-size:11px;opacity:.75;margin-top:3px}",
    ".pw-pop-f{margin-top:7px;padding-top:6px;border-top:1px solid var(--card-border);font-size:10.5px;opacity:.75}.pw-pop-f a{color:var(--accent);font-weight:700;text-decoration:none}.pw-pop-f .mdico{width:11px;height:11px;vertical-align:-1px}",
    // มือถือ: การ์ดลอยทับแถบเครื่องมือ (22) แต่อยู่ใต้แผงชั้น (43) — ต้องขึ้นต้นด้วย #map ถึงชนะกฎ #map .maplibregl-popup{z-index:13} ของหน้า (แบบ bkk-toxic.js)
    ".maplibregl-popup.pw-popup-m,#map .maplibregl-popup.pw-popup-m{z-index:30}",
    // มือถือ: bkk-city.html ตั้ง bottom:116px !important ให้แผงทุกชั้น → สูงได้ถึงใต้ปุ่มบนแถบเครื่องมือ (--pw-top)
    // หักที่ให้แผงประปาที่ซ้อนอยู่ด้านบน (--pw-room ตั้งใน bkk-water.js)
    "@media (max-width:760px){#pwrPanel{bottom:86px;right:14px;left:14px;width:auto;max-height:min(40vh,max(min(120px,calc(100% - 124px)),calc(100% - 116px - var(--pw-top,80px) - var(--pw-room,0px))))}.pw-sum b{font-size:14px}}"
  ].join("");

  function listHTML() {
    var q = query.trim().toLowerCase(), res = [];
    if (q) {
      D.P.forEach(function (r, i) { if ((r[5] + " " + r[6] + " " + r[10] + " " + r[11] + " " + r[7] + locSearch(r[10], r[11])).toLowerCase().indexOf(q) >= 0) res.push({ t: "p", i: i, k: r[4] || 0 }); });
      D.S.forEach(function (r, i) { if ((r[5] + " " + r[6] + " " + r[10] + " " + r[11] + " " + r[9] + locSearch(r[10], r[11])).toLowerCase().indexOf(q) >= 0) res.push({ t: "s", i: i, k: (parseFloat(r[4]) || 0) / 10 }); });
      res.sort(function (a, b) { return b.k - a.k; });
    } else {
      D.P.forEach(function (r, i) { if (r[4] && r[5]) res.push({ t: "p", i: i, k: r[4] }); });
      res = res.slice(0, 12);
    }
    var h = '<div class="pw-sec"><div class="pw-h">' + ico("search") + (q ? " ผลค้นหา" : " โรงไฟฟ้าใหญ่สุดตามข้อมูล OSM") + '<small>' + (q ? num(res.length) + " แห่ง" : "") + '</small></div>' +
      '<input class="pw-search" id="pwrSearch" type="search" placeholder="ค้นชื่อโรงไฟฟ้า/สถานีไฟฟ้า หรือจังหวัด" value="' + esc(query) + '">';
    h += '<div class="pw-list">' + res.slice(0, 60).map(function (o) {
      if (o.t === "p") {
        var r = D.P[o.i];
        var pn = pickName(r[5], r[6]);
        return '<button type="button" class="pw-it" data-pi="' + o.i + '">' + chipDot(SRC_COL[r[3]]) + '<span>' + (pn ? nameHTML(pn) : "โรงไฟฟ้าไม่มีชื่อ") + ' <small>' + esc(r[10] || "") + '</small></span><b>' + (r[4] ? fmt(r[4], r[4] < 10 ? 1 : 0) + " MW" : "") + '</b></button>';
      }
      var s = D.S[o.i];
      return '<button type="button" class="pw-it" data-si="' + o.i + '">' + ring(vcol()[s[3]]) + '<span>' + substNameH(o.i) + ' <small>' + esc(s[10] || "") + '</small></span><b>' + esc(kvLabel(s[4], s[3])) + '</b></button>';
    }).join("") + (res.length ? "" : '<p class="pw-note">ไม่พบ</p>') + '</div></div>';
    return h;
  }
  function renderPanel() {
    var p = $("#pwrPanel");
    if (!p || !visible) return;
    var body = p.querySelector(".pw-body");
    var ae = document.activeElement, typing = ae && ae.id === "pwrSearch", caret = typing ? ae.selectionStart : 0;
    var h = "";
    if (!D) {
      h += '<p class="pw-note">' + (loadErr ? '<span class="pw-warn">โหลดข้อมูลไม่สำเร็จ (' + esc(loadErr) + ')</span>' : "กำลังโหลดโครงข่ายไฟฟ้าทั้งประเทศ…") + '</p>';
      body.innerHTML = h;
      return;
    }
    var st = D.stats, km = 0, vc = vcol();
    CLS.forEach(function (c) { km += st.km[c] || 0; });
    h += '<div class="pw-sum"><div><b>' + fmt(km) + '</b><small>กม. สายส่ง</small></div><div><b>' + fmt(D.S.length) + '</b><small>สถานีไฟฟ้า</small></div><div><b>' + fmt(D.P.length) + '</b><small>โรงไฟฟ้า</small></div></div>';
    h += '<div class="pw-sec"><div class="pw-h">' + ico("zap") + ' สายส่งตามแรงดัน</div>' + CLS.filter(function (c) { return st.km[c]; }).map(function (c) {
      return '<label class="pw-chk"><input type="checkbox" data-s="c' + c + '"' + (subOn("c" + c) ? " checked" : "") + '><i class="pw-sw" style="background:' + vc[c] + '"></i>' + esc(CLS_TH[c]) +
        '<small>' + num(st.km[c]) + ' กม.</small></label>';
    }).join("") + '<p class="pw-note"><i class="pw-dash"></i>เส้นประ = สายเคเบิลใต้ดิน/ใต้น้ำ · ซูมใกล้ ๆ จะเห็นป้ายแรงดันตามแนวสาย</p>' +
      '<label class="pw-chk"><input type="checkbox" data-s="subst"' + (subOn("subst") ? " checked" : "") + '>' + ring(vc["230"]) + 'สถานีไฟฟ้า<small>' + num(D.S.length) + ' แห่ง</small></label></div>';
    h += '<div class="pw-sec"><label class="pw-chk pw-h"><input type="checkbox" data-s="plant"' + (subOn("plant") ? " checked" : "") + '>' + ico("factory") + ' โรงไฟฟ้า<small>วงกลมใหญ่ = กำลังผลิตมาก</small></label><div class="pw-chips">' +
      SRC.filter(function (s) { return st.plants[s]; }).map(function (s) {
        return '<button type="button" class="pw-chip' + (subOn("s" + s) ? "" : " off") + '" data-src="' + s + '">' + chipDot(SRC_COL[s]) + esc(SRC_TH[s]) + ' <small>' + num(st.plants[s]) +
          (st.mw[s] ? ' · ' + num(st.mw[s]) + ' MW' : "") + '</small></button>';
      }).join("") + '</div>';
    var mwN = 0; SRC.forEach(function (s) { mwN += st.mwN[s] || 0; });
    h += '<p class="pw-note">MW รวมเฉพาะ ' + fmt(mwN) + ' แห่งที่ OSM ใส่ตัวเลขกำลังผลิตไว้ (จาก ' + fmt(D.P.length) + ' แห่ง) — ไม่ใช่กำลังผลิตทั้งประเทศ</p></div>';
    if (window.BKK_POWER3D) {
      var s3 = window.BKK_POWER3D.state ? window.BKK_POWER3D.state() : {};
      h += '<div class="pw-sec"><label class="pw-chk pw-h"><input type="checkbox" data-s="t3d"' + (subOn("t3d") ? " checked" : "") + '>' + ico("utility-pole") + ' เสาส่ง + สายไฟ 3 มิติ<small>' +
        (s3.error ? '<span class="pw-warn">โหลดไม่ได้</span>' : s3.loading ? "กำลังโหลด…" : fmt(st.t3d || 0) + " ต้น") + '</small></label>' +
        '<p class="pw-note">กรุงเทพฯ-ปริมณฑล · ' + fmt(st.w3d || 0) + ' ช่วงสาย · เห็นเมื่อซูมใกล้ (ระดับเมือง) · ความสูงเสาเป็นค่าประมาณตามแรงดัน เพราะ OSM ไม่มีความสูงจริงของเสาในพื้นที่นี้ · สายห้อยตกท้องช้างตามระยะห่างเสา</p>' +
        '<div class="pw-row2"><button type="button" class="pw-btn primary" data-a="fly3d">' + ico("utility-pole") + ' บินไปดูเสาส่ง 3 มิติ</button>' +
        '<button type="button" class="pw-btn" data-a="country">' + ico("map") + ' ดูทั้งประเทศ</button></div></div>';
    } else {
      h += '<button type="button" class="pw-btn" data-a="country">' + ico("map") + ' ดูทั้งประเทศ</button>';
    }
    h += listHTML();
    h += '<p class="pw-src">ข้อมูล: © ผู้ร่วมพัฒนา OpenStreetMap (ODbL) ผ่าน Overpass API' + (D.osm ? " · ข้อมูล ณ " + thDate(D.osm) : "") +
      '<br>แผนที่อาสาสมัคร ไม่ใช่แผนที่ทางการของ กฟผ./กฟภ./กฟน. — สายส่ง 115–500 kV ค่อนข้างครบ แต่แทบไม่มีสายจำหน่าย 22/33 kV ตามถนน · เป็นข้อมูลนิ่ง ไม่ใช่สถานะไฟดับ/การจ่ายไฟสด</p>';
    body.innerHTML = h;
    if (typing) { var s = $("#pwrSearch"); if (s) { s.focus(); try { s.setSelectionRange(caret, caret); } catch (e) { } } }
  }

  function buildUI() {
    if (uiBuilt) return;
    uiBuilt = true;
    addIcons();
    var menu = $("#leftMenu"), stage = $(".stage") || document.body;
    if (menu && !$("#btnPowerToggle")) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "menu-btn"; b.id = "btnPowerToggle";
      b.title = "เปิด/ปิดชั้นไฟฟ้า — สายส่งไฟฟ้าแรงสูง สถานีไฟฟ้า โรงไฟฟ้าทั่วประเทศ + เสาส่ง 3 มิติ";
      b.innerHTML = '<span>' + ico("zap") + '</span><span class="label-text"> ไฟฟ้า</span>';
      b.addEventListener("click", function () { setVisible(!visible); });
      menu.appendChild(b);
    }
    if (!$("#pwrPanel")) {
      var st = document.createElement("style");
      st.textContent = CSS;
      document.head.appendChild(st);
      var p = document.createElement("div");
      p.id = "pwrPanel"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "โครงข่ายไฟฟ้า");
      p.innerHTML = '<div class="pw-ph">' + ico("zap") + ' ไฟฟ้า' +
        '<button type="button" class="pw-ib" data-a="min" title="ย่อ/ขยาย">' + ico("minus") + '</button>' +
        '<button type="button" class="pw-ib" data-a="close" title="ปิดชั้นนี้">×</button></div><div class="pw-body"></div>';
      if (lsGet(LS_MIN) === "1") p.classList.add("min");
      stage.appendChild(p);
      watchToolbar(placePanel);
      p.addEventListener("click", function (e) {
        var a = e.target.closest("[data-a]");
        if (a) {
          var act = a.dataset.a;
          if (act === "close") { setVisible(false); return; }
          if (act === "min") {
            var m = !p.classList.contains("min");
            p.classList.toggle("min", m); delete p.dataset.mfold; lsSet(LS_MIN, m ? "1" : "0");
            if (!m) setFront();
            relayout();
            return;
          }
          if (act === "country") {   // ทั้งประเทศให้อยู่ในพื้นที่ที่ไม่ถูกแถบเครื่องมือ/แผงบัง (มือถือ: ย่อแผงก่อน ไม่งั้นแผงบังครึ่งจอ)
            if (popup) popup.remove();
            if (isMob()) foldPanels();
            map.fitBounds([[97.3, 5.6], [105.7, 20.5]], { padding: viewPad(), pitch: 0, bearing: 0, duration: 1600 });
            return;
          }
          if (act === "fly3d" && window.BKK_POWER3D) {
            if (!subOn("t3d")) { sub.t3d = true; saveSub(); sync3d(); renderPanel(); }
            window.BKK_POWER3D.flyTo();
            return;
          }
        }
        var ch = e.target.closest("[data-src]");
        if (ch) { var k = "s" + ch.dataset.src; sub[k] = !subOn(k); saveSub(); syncFilters(); renderPanel(); return; }
        var ip = e.target.closest("[data-pi]");
        if (ip) { showPlant(+ip.dataset.pi, true); return; }
        var is = e.target.closest("[data-si]");
        if (is) showSubst(+is.dataset.si, true);
      });
      p.addEventListener("input", function (e) {
        if (e.target.id === "pwrSearch") { query = e.target.value; renderPanel(); }
      });
      p.addEventListener("change", function (e) {
        var k = e.target.dataset && e.target.dataset.s;
        if (!k || e.target.type !== "checkbox") return;
        sub[k] = e.target.checked;
        saveSub();
        if (k === "t3d") { sync3d(); renderPanel(); return; }
        syncFilters(); syncLayerVis();
      });
    }
    syncButtons();
  }
  function saveSub() { lsSet(LS_SUB, JSON.stringify(sub)); }
  function syncButtons() {
    var b = $("#btnPowerToggle"), p = $("#pwrPanel");
    if (b) b.classList.toggle("active", visible);
    if (p) p.classList.toggle("open", visible);
    relayout();   // แผงประปาย้ายที่ตามแผงนี้
  }
  // ขอบล่างของปุ่มบนแถบเครื่องมือที่อยู่ในแนวเดียวกับแผง (x0–x1) — ไม่นับแถบชิปแบรนด์ที่เลื่อนแนวนอนได้ (แผงทุกชั้นของหน้านี้ทับปลายแถบนั้นอยู่แล้ว)
  // และปุ่มซูมซ้ายมือ (มือถือ: แผงเต็มความกว้าง ทับปุ่มซูมเหมือนแผงชั้นอื่น — ซูมด้วยสองนิ้วแทน)
  // ชื่อปุ่มภาษาอังกฤษยาวกว่า → ปุ่ม "ไฟฟ้า/ประปา" เลื่อนมาอยู่ใต้แผงได้
  function barBottomOver(x0, x1) {
    var stk = document.getElementById("toolbarStack"), m = map.getContainer().getBoundingClientRect(), y = 0;
    if (stk) [].forEach.call(stk.querySelectorAll("button, a, input, select"), function (el) {
      if (el.closest(".brand-filter-bar, .map-zoom-controls")) return;
      var r = el.getBoundingClientRect();
      if (r.width && r.height && r.right > x0 && r.left < x1 && r.bottom < m.top + m.height / 2) y = Math.max(y, r.bottom);
    });
    return y;
  }
  function placePanel() {
    var p = $("#pwrPanel"), par = p && p.offsetParent;
    if (!par || !map) return;
    var r = p.getBoundingClientRect();
    p.style.setProperty("--pw-top", Math.max(80, Math.round(barBottomOver(r.left, r.right) - par.getBoundingClientRect().top + 8)) + "px");
  }
  // จัดแผงใหม่เมื่อขนาดจอ/แถบเครื่องมือเปลี่ยน หรือสลับแท็บหมวด (ปุ่มย้ายตำแหน่ง) — รวบเป็นครั้งเดียวต่อเฟรม
  function watchToolbar(fn) {
    var q = false, run = function () { if (q) return; q = true; requestAnimationFrame(function () { q = false; fn(); }); };
    window.addEventListener("resize", run);
    var stk = document.getElementById("toolbarStack");
    if (stk && window.ResizeObserver) new ResizeObserver(run).observe(stk);
    if (stk && window.MutationObserver) new MutationObserver(run).observe(stk, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  }
  function sync3d() {
    var P3 = window.BKK_POWER3D;
    if (P3) P3.setVisible(visible && subOn("t3d"));
  }
  // เรียกจาก bkk-power3d.js เมื่อเสา 3 มิติขึ้นจอจริง/ปิด
  function set3dFade(on) {
    fade3d = !!on;
    if (!map) return;
    ["pwr-line", "pwr-casing"].forEach(function (id) { if (map.getLayer(id)) map.setPaintProperty(id, "line-opacity", lineOpacity()); });
    if (visible) renderPanel();
  }

  function setVisible(v) {
    visible = !!v;
    lsSet(LS_KEY, visible ? "1" : "0");
    if (visible) setFront();
    syncButtons();
    if (!visible) {
      if (popup) { popup.remove(); popup = null; }
      setSel(-1);
      syncLayerVis();
      sync3d();
      return;
    }
    renderPanel();
    ensureData().then(function () {
      if (!visible) return;
      addLayers();
      bindHandlers();
      renderPanel();
      sync3d();
    });
  }

  /* ================================================================ mount — เรียกซ้ำทุกครั้งที่เปลี่ยนสไตล์แผนที่ */
  function mount(m) {
    map = m;
    try { var s = JSON.parse(lsGet(LS_SUB) || "null"); if (s) Object.keys(s).forEach(function (k) { if (typeof s[k] === "boolean") sub[k] = s[k]; }); } catch (e) { }
    if (window.BKK_POWER3D) { try { window.BKK_POWER3D.mount(m); } catch (e) { console.warn("power 3D:", e); } }
    buildUI();
    if (lsGet(LS_KEY) === "1" && !visible) { setVisible(true); return; }
    if (!visible) return;
    if (D) addLayers();   // สไตล์ใหม่ล้างชั้นเดิมทิ้งหมด → วางกลับ (สีตามธีมใหม่)
  }

  window.BKK_POWER = {
    mount: mount,
    setVisible: setVisible,
    set3dFade: set3dFade,
    isVisible: function () { return visible; },
    lineById: function (wayId) { if (!D) return -1; for (var i = 0; i < D.L.length; i++) if (D.L[i][0] === wayId) return i; return -1; },
    highlight: function (wayId) { var i = this.lineById(wayId); setSel(i); return i; },
    showLine: function (i) { if (D && D.L[i]) showLine(i, lineEnds[i][0]); },
    showPlant: function (i) { if (D && D.P[i]) showPlant(i, true); },
    showSubst: function (i) { if (D && D.S[i]) showSubst(i, true); },
    mapRef: function () { return map; },
    freeBox: function () { return map ? safeBox() : null; },   // พื้นที่แผนที่ที่ไม่ถูกแถบเครื่องมือ/แผงบัง (bkk-power3d.js ใช้วางการ์ดเสาและจุดบิน)
    barBottom: function (x0, x1) { return map ? barBottomOver(x0, x1) : 0; },   // มือถือ: การ์ดเสา 3 มิติไม่สูงจนทับปุ่มบนแถบ
    closePopup: function () { if (popup) popup.remove(); },
    debug: function () {
      return {
        visible: visible, loaded: !!D, err: loadErr, sub: sub, fade3d: fade3d, selLine: selLine,
        counts: D ? { lines: D.L.length, subst: D.S.length, plants: D.P.length } : null,
        layers: LAYERS.filter(function (id) { return map && map.getLayer(id); })
      };
    }
  };
})();
