/**
 * bkk-water.js
 * ชั้น "ประปา" ของ bkk-city.html — ระบบน้ำประปาทั่วประเทศ เฉพาะสิ่งที่มีอยู่จริงใน OpenStreetMap
 *   - โรงผลิตน้ำ · สถานีสูบน้ำ (สูบจ่าย/เพิ่มแรงดัน/สูบน้ำดิบ) · สำนักงานการประปา · แหล่งน้ำดิบ · ถังเก็บน้ำ · หอถังสูง (สี/ไอคอนตามชนิด)
 *   - คลองส่งน้ำดิบของ กปน. (คลองประปา · คลองประปาตะวันตก) · เขตบริการ กปน. (รวมขอบเขตแขวง/ตำบลของ กทม. นนทบุรี สมุทรปราการ)
 *   - ไม่วาดแนวท่อประปา: ยังไม่มีข้อมูลเปิดของแนวท่อ และจะไม่วาดท่อที่เดาเอง (แจ้งไว้บนสุดของแผง)
 * ข้อมูล: bkk-water-data.js (window.BKK_WATER_DATA) สร้างด้วย _geo/build-bkk-water.js — โหลดเมื่อเปิดชั้นครั้งแรก
 * ผู้ดูแลที่ OSM ไม่ได้ระบุ แต่อนุมานได้ (ชื่อแบบ กปน. ในเขต กปน. / อยู่ในพื้นที่ของสถานที่อื่น) บอกในการ์ดทุกครั้งว่าเป็นการอนุมาน
 */
(function () {
  "use strict";

  var LS_KEY = "bkk-water-on", LS_SUB = "bkk-water-sub", LS_MIN = "bkk-water-min";
  var DATA_URL = "bkk-water-data.js";
  var Q = 1e5;
  var TYPES = ["w", "p", "o", "r", "k", "t"];
  var TYPE_TH = { w: "โรงผลิตน้ำประปา", p: "สถานีสูบน้ำของประปา", o: "สำนักงานการประปา", r: "แหล่งน้ำดิบของประปา", k: "ถังเก็บน้ำ/บ่อพักน้ำใส", t: "หอถังสูง" };
  var TYPE_SUB = { w: "ผลิตน้ำประปาจากน้ำดิบ", p: "สูบจ่าย · เพิ่มแรงดัน · สูบน้ำดิบ", o: "สำนักงาน/หน่วยบริการ", r: "อ่าง/สระเก็บน้ำดิบ", k: "ถังเก็บน้ำขนาดใหญ่", t: "ถังน้ำบนเสาสูง" };
  var TCOL = {
    dark: { w: "#4dabf7", p: "#b197fc", o: "#ffd43b", r: "#748ffc", k: "#66d9e8", t: "#38d9a9" },
    light: { w: "#1971c2", p: "#7048e8", o: "#e67700", r: "#4263eb", k: "#1098ad", t: "#0ca678" }
  };
  var CANAL = { dark: "#22b8cf", light: "#0c8599" };
  var MWA_COL = { dark: "#4dabf7", light: "#1971c2" };
  var GRPS = ["m", "p", "l", "x", "?"];
  var GRP_TH = { m: "การประปานครหลวง (กปน.)", p: "การประปาส่วนภูมิภาค (กปภ.)", l: "ประปาท้องถิ่น/หมู่บ้าน", x: "เอกชน", "?": "ไม่ระบุผู้ดูแลใน OSM" };
  var GRP_SHORT = { m: "กปน.", p: "กปภ.", l: "ท้องถิ่น/หมู่บ้าน", x: "เอกชน", "?": "ไม่ระบุ" };
  var TYPE_ICO = { w: "droplets", p: "gauge", o: "building-2", r: "waves", k: "cylinder", t: "water-tower" };
  var TYPE_NOTE = {
    w: "ผลิตน้ำประปาจากน้ำดิบ (ตกตะกอน กรอง ฆ่าเชื้อ) แล้วสูบส่งเข้าท่อจ่ายน้ำ",
    p: "สูบน้ำดิบเข้าระบบ หรือสูบจ่าย/เพิ่มแรงดันน้ำประปาในเส้นท่อ",
    k: "เก็บสำรองน้ำประปาไว้จ่ายช่วงที่มีคนใช้น้ำมาก",
    t: "ยกถังน้ำไว้บนที่สูงให้น้ำมีแรงดันไหลไปตามท่อ — หอถังส่วนใหญ่ในแผนที่ไม่ได้ระบุผู้ดูแล"
  };
  // คลองส่งน้ำดิบ 2 สายของ กปน. (ชื่อตาม OSM)
  var CANAL_NOTE = {
    "คลองประปา": "คลองส่งน้ำดิบของ กปน. รับน้ำจากแม่น้ำเจ้าพระยาที่สำแล จ.ปทุมธานี ไปยังโรงงานผลิตน้ำบางเขนและสามเสน",
    "คลองประปาตะวันตก": "คลองส่งน้ำดิบของ กปน. ฝั่งตะวันตก รับน้ำจากแม่น้ำแม่กลอง จ.กาญจนบุรี ไปยังโรงงานผลิตน้ำมหาสวัสดิ์ จ.นนทบุรี"
  };
  var TH_MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  // ไอคอน Lucide (ISC) ชุดเดียวกับ js/icons.js — water-tower วาดเอง
  var GLYPH = {
    droplets: ["M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z",
      "M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"],
    gauge: ["m12 14 4-4", "M3.34 19a10 10 0 1 1 17.32 0"],
    "building-2": ["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z", "M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2", "M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2", "M10 6h4", "M10 10h4", "M10 14h4", "M10 18h4"],
    waves: ["M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1", "M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1",
      "M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"],
    cylinder: ["M3 5a9 3 0 1 0 18 0a9 3 0 1 0-18 0", "M3 5v14a9 3 0 0 0 18 0V5"],
    "water-tower": ["M6 3h12v5a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z", "M6 6h12", "M9 11 7 22", "M15 11l2 11", "M8.2 16.5h7.6", "M12 11v11"],
    info: ["M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0", "M12 16v-4", "M12 8h.01"]
  };

  var map = null, visible = false, uiBuilt = false, handlersBound = false;
  var sub = { tw: true, tp: true, to: true, tr: true, tk: true, tt: true, gm: true, gp: true, gl: true, gx: true, "g?": true, canal: true, mwa: true };
  var D = null, loading = null, loadErr = null;
  var popup = null, query = "", idIdx = {}, kids = {}, GJ = null, polyCache = {};
  var front = "wat", relay = null;   // มือถือ: แผงที่กางอยู่เมื่อเปิดคู่กับแผงไฟฟ้า ("wat"/"pwr") · ตัวสั่งจัดแผงใหม่ (ครั้งเดียวต่อเฟรม)

  function $(s) { return document.querySelector(s); }
  function ico(n) { return '<svg class="mdico"><use href="#i-' + n + '"></use></svg>'; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function fmt(n, d) { return n == null ? "–" : Number(n).toLocaleString("th-TH", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function num(n, d) { return '<span class="wt-n">' + fmt(n, d) + '</span>'; }
  function thDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return m ? +m[3] + " " + TH_MON[+m[2] - 1] + " " + (+m[1] + 543) : "";
  }
  function theme() { var t = document.documentElement.getAttribute("data-theme"); return t === "light" ? "light" : t === "sunset" ? "sunset" : "dark"; }
  function pal() { return theme() === "light" ? "light" : "dark"; }
  function tcol() { return TCOL[pal()]; }
  function osmUrl(id) { var t = { n: "node", w: "way", r: "relation" }[String(id)[0]]; return "https://www.openstreetmap.org/" + (t ? t + "/" + String(id).slice(1) : "way/" + id); }
  function dec(a) {
    var out = [], x = 0, y = 0;
    for (var i = 0; i < a.length; i += 2) {
      if (i === 0) { x = a[0]; y = a[1]; } else { x += a[i]; y += a[i + 1]; }
      out.push([x / Q, y / Q]);
    }
    return out;
  }
  function grpOf(r) { return r[4] || "?"; }
  function subOn(k) { return sub[k] !== false; }
  function typesOn() { return TYPES.filter(function (t) { return subOn("t" + t); }); }
  function grpsOn() { return GRPS.filter(function (g) { return subOn("g" + g); }); }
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
  // ชื่อจาก OSM — โหมดภาษาอังกฤษใช้ name:en ก่อน · ชื่อที่เป็นภาษาไทยห่อ translate="no" (ไม่ให้ตัวแปลแปลชื่อเฉพาะทีละคำ)
  function isEN() { return !!(window.MDI18N && window.MDI18N.lang === "en"); }
  function tr(s) { return window.MDI18N ? window.MDI18N.t(s) : s; }
  function pickName(th, en) { return (isEN() && en) || th || en || ""; }
  function altName(shown, th, en) { var a = shown === th ? en : th; return a && a !== shown ? a : ""; }
  function nameHTML(s) { return /[฀-๿]/.test(s) ? '<span translate="no">' + esc(s) + '</span>' : esc(s); }
  function siteName(i) { var r = D.P[i]; return pickName(r[6], r[7]); }
  function siteTitleH(i) { var n = siteName(i); return n ? nameHTML(n) : '<span>' + esc(TYPE_TH[D.P[i][3]]) + '</span> (ไม่มีชื่อใน OSM)'; }
  function areaText(m2) { return m2 >= 1600 ? num(m2 / 1600, m2 >= 16000 ? 0 : 1) + " ไร่" : num(m2) + " ตร.ม."; }

  /* ================================================================ ไอคอนในแผงและบนแผนที่ */
  function addIcons() {
    var sp = document.getElementById("mdico-sprite");
    if (!sp) return;
    var NS = "http://www.w3.org/2000/svg";
    ["gauge", "cylinder", "water-tower", "info"].forEach(function (id) {
      if (document.getElementById("i-" + id)) return;
      var s = document.createElementNS(NS, "symbol");
      s.setAttribute("id", "i-" + id); s.setAttribute("viewBox", "0 0 24 24");
      s.innerHTML = GLYPH[id].map(function (d) { return '<path d="' + d + '"/>'; }).join("");
      sp.appendChild(s);
    });
    if (!document.getElementById("i-external-link")) {
      var e = document.createElementNS(NS, "symbol");
      e.setAttribute("id", "i-external-link"); e.setAttribute("viewBox", "0 0 24 24");
      e.innerHTML = '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>';
      sp.appendChild(e);
    }
  }
  // ไอคอนสีขาว (ธีมสว่าง) / สีเข้ม (ธีมมืด — วงกลมสีสด) วาดลง canvas ให้ MapLibre
  function glyphImage(name, dark) {
    var S = 48, cv = document.createElement("canvas");
    cv.width = cv.height = S;
    var g = cv.getContext("2d");
    g.scale(S / 24, S / 24);
    g.strokeStyle = dark ? "#0d1b26" : "#ffffff";
    g.lineWidth = 2.3; g.lineCap = "round"; g.lineJoin = "round";
    (GLYPH[name] || GLYPH.droplets).forEach(function (d) { try { g.stroke(new Path2D(d)); } catch (e) { } });
    var im = g.getImageData(0, 0, S, S);
    return { width: S, height: S, data: new Uint8Array(im.data.buffer) };
  }
  function icoId(t) { return "wat-ico-" + t + (pal() === "light" ? "-l" : "-d"); }
  function addImages() {
    TYPES.forEach(function (t) {
      var id = icoId(t);
      if (!map.hasImage(id)) { try { map.addImage(id, glyphImage(TYPE_ICO[t], pal() !== "light"), { pixelRatio: 2 }); } catch (e) { } }
    });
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
    if (!loading) loading = (window.BKK_WATER_DATA ? Promise.resolve() : loadScript(DATA_URL)).then(function () {
      D = window.BKK_WATER_DATA || null;
      if (!D) throw new Error("BKK_WATER_DATA missing");
      D.P.forEach(function (r, i) { idIdx[r[0]] = i; });
      D.P.forEach(function (r, i) {
        var host = r[14] && r[14].in;
        if (host && idIdx[host] != null) (kids[idIdx[host]] = kids[idIdx[host]] || []).push(i);
      });
    }).catch(function (e) { loadErr = String(e.message || e); });
    return loading;
  }

  /* ================================================================ GeoJSON */
  function feat(type, coords, props) { return { type: "Feature", geometry: { type: type, coordinates: coords }, properties: props }; }
  function fc(f) { return { type: "FeatureCollection", features: f || [] }; }
  var TORDER = { w: 0, p: 1, o: 2, r: 3, k: 4, t: 5 };
  function geojson() {
    if (GJ || !D) return GJ;
    var pts = [], polys = [], canals = [];
    D.P.forEach(function (r, i) {
      var t = r[3], a = r[11] || 0;
      // ลำดับวาด/ป้าย: โรงผลิตน้ำก่อน แล้วตามขนาดพื้นที่
      pts.push(feat("Point", [r[1], r[2]], { i: i, t: t, g: grpOf(r), n: siteName(i), k: (5 - TORDER[t]) * 1e7 + Math.min(a, 9999999) }));
      if (r[12] && r[12].length) polys.push(feat("Polygon", r[12].map(dec), { i: i, t: t, g: grpOf(r) }));
    });
    D.L.forEach(function (r, i) { canals.push(feat("LineString", dec(r[6]), { i: i, n: pickName(r[2], r[3]) })); });
    var mwa = D.mwa && D.mwa.length ? fc([feat("Polygon", D.mwa.map(dec), { a: D.stats.mwaKm2 || 0 })]) : fc();
    GJ = { pts: fc(pts), polys: fc(polys), canals: fc(canals), mwa: mwa };
    return GJ;
  }
  function setGeo(id, g) { var s = map && map.getSource(id); if (s && g) s.setData(g); }

  /* ================================================================ ชั้นบนแผนที่ */
  function beforeId() {
    if (map.getLayer("bkk-3d-world")) return "bkk-3d-world";
    if (map.getLayer("city-buildings-3d")) return "city-buildings-3d";
    return undefined;
  }
  function typeColor() { var c = tcol(), e = ["match", ["get", "t"]]; TYPES.forEach(function (k) { if (k !== "t") e.push(k, c[k]); }); e.push(c.t); return e; }
  // โรงผลิตน้ำเห็นตั้งแต่ระดับประเทศ · สถานีสูบ/สำนักงาน/แหล่งน้ำดิบจากระดับภาค · หอถัง/ถังเก็บน้ำเมื่อซูมเข้าระดับจังหวัด
  function ptFilter() {
    return ["all", ["in", ["get", "t"], ["literal", typesOn()]], ["in", ["get", "g"], ["literal", grpsOn()]],
      ["any", ["==", ["get", "t"], "w"], ["all", ["in", ["get", "t"], ["literal", ["p", "o", "r"]]], [">=", ["zoom"], 7]], [">=", ["zoom"], 9]]];
  }
  function lblFilter() {
    return ["all", ptFilter(), ["!=", ["get", "n"], ""],
      ["any", ["all", ["==", ["get", "t"], "w"], [">=", ["zoom"], 8.5]], ["all", ["in", ["get", "t"], ["literal", ["p", "o", "r"]]], [">=", ["zoom"], 11]], [">=", ["zoom"], 13.5]]];
  }
  function polyFilter() { return ["all", ["in", ["get", "t"], ["literal", typesOn()]], ["in", ["get", "g"], ["literal", grpsOn()]]]; }
  function addLayers() {
    if (!map || !map.getStyle() || !D) return;
    var g = geojson(), dark = pal() !== "light", c = tcol();
    addImages();
    var src = function (id, data) { if (!map.getSource(id)) map.addSource(id, { type: "geojson", data: data }); };
    src("wat-pts", g.pts); src("wat-polys", g.polys); src("wat-canals", g.canals); src("wat-mwa", g.mwa); src("wat-sel", fc());
    var bf = beforeId();
    var add = function (spec, before) { if (!map.getLayer(spec.id)) map.addLayer(spec, before); };
    var halo = dark ? "rgba(8,12,20,.9)" : "rgba(255,255,255,.95)";
    add({ id: "wat-mwa", type: "fill", source: "wat-mwa",
      paint: { "fill-color": MWA_COL[pal()], "fill-opacity": ["interpolate", ["linear"], ["zoom"], 5, 0.16, 9, 0.08, 13, 0.035] } }, bf);
    add({ id: "wat-mwa-line", type: "line", source: "wat-mwa", layout: { "line-join": "round" },
      paint: { "line-color": MWA_COL[pal()], "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1, 10, 1.8, 14, 2.4], "line-dasharray": [3, 2], "line-opacity": 0.85 } }, bf);
    add({ id: "wat-poly", type: "fill", source: "wat-polys", minzoom: 11.5, filter: polyFilter(),
      paint: { "fill-color": typeColor(), "fill-opacity": 0.16 } }, bf);
    add({ id: "wat-poly-line", type: "line", source: "wat-polys", minzoom: 11.5, filter: polyFilter(),
      paint: { "line-color": typeColor(), "line-width": 1.2, "line-opacity": 0.8 } }, bf);
    add({ id: "wat-sel-line", type: "line", source: "wat-sel", filter: ["==", ["geometry-type"], "LineString"], layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": dark ? "#e6fbff" : "#04788F", "line-width": ["interpolate", ["linear"], ["zoom"], 6, 7, 14, 14], "line-opacity": 0.45, "line-blur": 2 } }, bf);
    add({ id: "wat-canal-casing", type: "line", source: "wat-canals", layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": halo, "line-width": ["interpolate", ["linear"], ["zoom"], 6, 2.6, 10, 4, 14, 7.5, 17, 12] } }, bf);
    add({ id: "wat-canal", type: "line", source: "wat-canals", layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": CANAL[pal()], "line-width": ["interpolate", ["linear"], ["zoom"], 6, 1.4, 10, 2.4, 14, 5, 17, 9] } }, bf);
    add({ id: "wat-canal-lbl", type: "symbol", source: "wat-canals", minzoom: 10, filter: ["!=", ["get", "n"], ""],
      layout: { "symbol-placement": "line", "symbol-spacing": 520, "text-field": ["get", "n"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-keep-upright": true },
      paint: { "text-color": CANAL[pal()], "text-halo-color": halo, "text-halo-width": 1.6 } });
    add({ id: "wat-mwa-lbl", type: "symbol", source: "wat-mwa", minzoom: 7, maxzoom: 10.5,
      layout: { "text-field": tr("เขตบริการ กปน."), "text-font": ["Noto Sans Bold"], "text-size": 12, "text-letter-spacing": 0.04 },
      paint: { "text-color": MWA_COL[pal()], "text-halo-color": halo, "text-halo-width": 1.6 } });
    add({ id: "wat-sel-pt", type: "circle", source: "wat-sel", filter: ["==", ["geometry-type"], "Point"],
      paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 9, 11, 16, 15, 20], "circle-color": "rgba(0,0,0,0)",
        "circle-stroke-color": dark ? "#e6fbff" : "#04788F", "circle-stroke-width": 3, "circle-stroke-opacity": 0.85, "circle-blur": 0.2 } });
    add({ id: "wat-pt", type: "circle", source: "wat-pts", filter: ptFilter(),
      layout: { "circle-sort-key": ["get", "k"] },
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"],
          5, ["match", ["get", "t"], "w", 3.6, 2.4],
          9, ["match", ["get", "t"], "w", 6.5, "p", 5.5, "o", 5, "r", 5, 3.6],
          11, ["match", ["get", "t"], "w", 9.5, "p", 8.5, "o", 8, "r", 8, 7.5],
          15, ["match", ["get", "t"], "w", 12.5, "p", 11, "o", 10.5, "r", 10.5, 9.5]],
        "circle-color": typeColor(),
        "circle-stroke-color": dark ? "rgba(8,12,20,.9)" : "#ffffff",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 5, 1, 11, 1.5]
      } });
    add({ id: "wat-ico", type: "symbol", source: "wat-pts", minzoom: 11, filter: ptFilter(),
      layout: { "icon-image": ["concat", "wat-ico-", ["get", "t"], dark ? "-d" : "-l"], "icon-size": ["interpolate", ["linear"], ["zoom"], 11, 0.52, 15, 0.7],
        "icon-allow-overlap": true, "icon-ignore-placement": true, "symbol-sort-key": ["get", "k"] } });
    add({ id: "wat-lbl", type: "symbol", source: "wat-pts", minzoom: 8.5, filter: lblFilter(),
      layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 9, 10, 14, 11.5],
        "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": 1.1, "text-justify": "auto",
        "text-optional": true, "text-max-width": 11, "symbol-sort-key": ["-", 1e9, ["get", "k"]] },
      paint: { "text-color": dark ? "#e7f5ff" : "#123047", "text-halo-color": halo, "text-halo-width": 1.4 } });
    syncLayerVis();
  }
  var LAYERS = ["wat-lbl", "wat-ico", "wat-pt", "wat-sel-pt", "wat-mwa-lbl", "wat-canal-lbl", "wat-canal", "wat-canal-casing", "wat-sel-line", "wat-poly-line", "wat-poly", "wat-mwa-line", "wat-mwa"];
  function syncLayerVis() {
    if (!map) return;
    LAYERS.forEach(function (id) {
      if (!map.getLayer(id)) return;
      var on = visible;
      if (/^wat-canal/.test(id)) on = on && subOn("canal");
      if (/^wat-mwa/.test(id)) on = on && subOn("mwa");
      map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    });
  }
  function syncFilters() {
    if (!map) return;
    var f = function (id, v) { if (map.getLayer(id)) map.setFilter(id, v); };
    f("wat-pt", ptFilter()); f("wat-ico", ptFilter()); f("wat-lbl", lblFilter());
    f("wat-poly", polyFilter()); f("wat-poly-line", polyFilter());
  }

  /* ================================================================ การ์ด */
  function row(a, b) { return b == null || b === "" ? "" : '<div class="wt-row"><span>' + a + '</span><b>' + b + '</b></div>'; }
  function dot(c) { return '<i class="wt-dot" style="background:' + c + '"></i>'; }
  function foot(id, tag) {
    return '<div class="wt-pop-f">' + (tag ? '<span class="wt-tag">' + esc(tag) + '</span> · ' : "") + '<a href="' + osmUrl(id) + '" target="_blank" rel="noopener">ดูใน OSM ' + ico("external-link") + '</a>' +
      '<span> · © OpenStreetMap contributors</span></div>';
  }
  function webLink(u) {
    var m = /^https?:\/\/((?:[a-z0-9-]+\.)*(?:pwa\.co\.th|mwa\.co\.th|go\.th|or\.th|ac\.th))(?:[\/?#]|$)/i.exec(u || "");
    return m ? '<a href="' + esc(u) + '" target="_blank" rel="noopener nofollow">' + esc(m[1].replace(/^www\./, "")) + '</a>' : "";
  }
  function siteCard(i) {
    var r = D.P[i], t = r[3], g = grpOf(r), col = tcol()[t], ex = r[14] || {};
    var alt = altName(siteName(i), r[6], r[7]);
    var h = '<div class="wt-pop"><div class="wt-badge">' + dot(col) + esc(TYPE_TH[t]) + '</div>' +
      '<b class="wt-pop-t">' + siteTitleH(i) + '</b>' + (alt ? '<div class="wt-pop-s">' + nameHTML(alt) + '</div>' : "");
    var op = esc(GRP_TH[g]);
    if (r[5] === 1) op += '<small class="wt-inf">อนุมาน: ชื่อแบบหน่วยงาน กปน. และอยู่ในเขตบริการ กปน. (OSM ไม่ได้ระบุผู้ดูแล)</small>';
    else if (r[5] === 2) {
      var hi = ex.in != null ? idIdx[ex.in] : null;
      op += '<small class="wt-inf">อนุมาน: อยู่ในพื้นที่ของ ' + (hi != null ? '<a href="#" data-site="' + hi + '">' + siteTitleH(hi) + '</a>' : "สถานที่ประปาใกล้เคียง") + '</small>';
    }
    h += row("ผู้ดูแล", op);
    if (r[8] && r[8] !== r[6] && r[8] !== r[7]) h += row("ผู้ดูแลตาม OSM", nameHTML(r[8]));
    h += row("ที่ตั้ง", where(r[9], r[10]) || "–");
    if (r[11] >= 300) h += row("พื้นที่ในแผนที่", areaText(r[11]));
    if (ex.h) h += row("ความสูง", num(ex.h) + " ม. <small>(แท็ก OSM)</small>");
    if (ex.cap) h += row("กำลังผลิต (OSM)", esc(ex.cap));
    if (ex.vol) h += row("ความจุ (OSM)", esc(ex.vol));
    if (ex.sd) { var y = /(19|20)\d{2}/.exec(ex.sd); if (y) h += row("เริ่มใช้งาน", "พ.ศ. " + (+y[0] + 543)); }
    if (ex.ref) h += row("รหัส (ref)", esc(ex.ref));
    if (ex.web && webLink(ex.web)) h += row("เว็บไซต์", webLink(ex.web));
    var ks = kids[i];
    if (ks && ks.length) {
      var by = {};
      ks.forEach(function (k) { var tt = D.P[k][3]; by[tt] = (by[tt] || 0) + 1; });
      h += '<div class="wt-sub">' + ico("layers") + ' ภายในพื้นที่นี้</div><div class="wt-tags">' +
        TYPES.filter(function (k) { return by[k]; }).map(function (k) { return '<span>' + dot(tcol()[k]) + esc(TYPE_TH[k]) + ' ×' + by[k] + '</span>'; }).join("") + '</div>';
    }
    if (TYPE_NOTE[t]) h += '<p class="wt-note">' + esc(TYPE_NOTE[t]) + '</p>';
    return h + foot(r[0], r[13]) + '</div>';
  }
  function canalStats(name) {
    var n = 0, len = 0, provs = [];
    D.L.forEach(function (x) { if ((x[2] || x[3]) === name) { n++; len += x[5]; if (x[7] && provs.indexOf(x[7]) < 0) provs.push(x[7]); } });
    return { n: n, len: len, provs: provs };
  }
  function canalCard(i) {
    var r = D.L[i], name = r[2] || r[3] || "คลองส่งน้ำดิบ", s = canalStats(name);
    var shown = pickName(r[2], r[3]), alt = altName(shown, r[2], r[3]);
    var h = '<div class="wt-pop"><div class="wt-badge">' + dot(CANAL[pal()]) + 'คลองส่งน้ำดิบของการประปา</div>' +
      '<b class="wt-pop-t">' + (shown ? nameHTML(shown) : esc(name)) + '</b>' + (alt ? '<div class="wt-pop-s">' + nameHTML(alt) + '</div>' : "");
    h += row("ยาวช่วงนี้", r[5] >= 1000 ? num(r[5] / 1000, 1) + " กม." : num(r[5]) + " ม.");
    if (s.n > 1) h += row("ทั้งสายชื่อนี้", num(s.len / 1000, 1) + " กม. <small>(" + fmt(s.n) + " ช่วงในแผนที่)</small>");
    if (s.provs.length) h += row("ผ่านจังหวัด", esc(s.provs.join(" · ")));
    if (r[4]) h += row("ผู้ดูแลตาม OSM", nameHTML(r[4]));
    h += '<button type="button" class="wt-btn" data-fitc="' + esc(name) + '">' + ico("map") + ' ดูทั้งคลอง</button>';
    if (CANAL_NOTE[name]) h += '<p class="wt-note">' + esc(CANAL_NOTE[name]) + '</p>';
    return h + foot(r[0], "waterway=canal") + '</div>';
  }
  function mwaCard() {
    var st = D.stats;
    var h = '<div class="wt-pop"><div class="wt-badge">' + dot(MWA_COL[pal()]) + 'เขตบริการน้ำประปา</div>' +
      '<b class="wt-pop-t">การประปานครหลวง (กปน.)</b><div class="wt-pop-s">กรุงเทพมหานคร · นนทบุรี · สมุทรปราการ</div>';
    h += row("พื้นที่", num(st.mwaKm2) + " ตร.กม.");
    h += row("แขวง/ตำบลที่รวม", num(st.mwaTambon));
    var nm = 0; D.P.forEach(function (x) { if (x[4] === "m") nm++; });
    h += row("จุดของ กปน. ในแผนที่", num(nm) + " จุด");
    h += '<p class="wt-note">ขอบเขตนี้รวมขอบเขตแขวง/ตำบลของ 3 จังหวัดที่ กปน. รับผิดชอบ (คำนวณเอง) — นอกเขตนี้เป็นพื้นที่ของการประปาส่วนภูมิภาค (กปภ.) หรือประปาท้องถิ่น</p>';
    return h + '</div>';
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
  // me._capH = เพดานความสูงที่ fitAround ตั้งบนมือถือ (การ์ดยึดบนสุด ต้องไม่ลงมาทับคลอง)
  function fitPopup(me) {
    if (popup !== me || !map) return;
    if (map.isMoving()) { afterMove(function () { fitPopup(me); }); return; }
    var el = me.getElement(), ct = el && el.querySelector(".maplibregl-popup-content");
    if (!ct) return;
    var mob = el.classList.contains("wt-popup-m"), b = safeBox(mob), h = Math.max(mob ? 110 : 150, b.B - b.T - 22);   // มือถือจอเตี้ย: ยอมให้เตี้ยลง ขอบบนกับปุ่ม × จะได้ไม่โดนตัด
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
    placePanel();
  }
  function openPopup(lngLat, html, sel, fly) {
    if (popup) { var old = popup; popup = null; old.remove(); }
    // การ์ดของชั้นไฟฟ้าที่เปิดค้าง (เปิดจากรายการในแผง ไม่ใช่คลิกแผนที่ จึงไม่ปิดเอง) → ปิดก่อน ให้เหลือการ์ดเดียว
    if (window.BKK_POWER && window.BKK_POWER.closePopup) window.BKK_POWER.closePopup();
    setSel(sel || null);
    var mob = isMob(), opt = { closeButton: true, maxWidth: "min(330px, calc(100vw - 24px))", className: "wt-popup" + (mob ? " wt-popup-m" : ""), offset: 10, focusAfterOpen: false };
    if (mob) {
      // มือถือ: ย่อแผงก่อน แล้วตั้ง anchor เอง — การ์ดกว้างเกือบเต็มจอ ถ้าให้ MapLibre เลือก จะพลิกไปซ้าย/ขวาจนล้นจอ
      foldPanels();
      var y = map.project(lngLat).y + map.getContainer().getBoundingClientRect().top;
      opt.anchor = fly || y - safeBox(true).T >= 170 ? "bottom" : "top";
    }
    var me = popup = new maplibregl.Popup(opt).setLngLat(lngLat).setHTML(html).addTo(map);
    me.on("close", function () { if (popup === me) { popup = null; setSel(null); } });
    me.getElement().addEventListener("click", function (e) {
      var b = e.target.closest("[data-fitc]");
      if (b) { fitCanal(b.dataset.fitc); return; }
      var s = e.target.closest("[data-site]");
      if (s) { e.preventDefault(); showSite(+s.dataset.site, true); }
    });
    setTimeout(function () { fitPopup(me); }, 0);   // หลังผู้เรียกสั่งบิน (ถ้ามี) → รอบินเสร็จก่อนค่อยจัด
    return me;
  }
  function setSel(f) {
    if (!map) return;
    setGeo("wat-sel", fc(f ? (Array.isArray(f) ? f : [f]) : []));
  }
  function canalFeats(name) { return GJ.canals.features.filter(function (f) { return f.properties.n === name; }); }
  // "ดูทั้งคลอง" ขณะการ์ดเปิดอยู่: กันแถบข้างหนึ่งของพื้นที่ว่างไว้ให้การ์ด (ด้านที่คลองได้ขนาดใหญ่ที่สุด)
  // ให้คลองอยู่ในส่วนที่เหลือ แล้วย้ายการ์ดไปชี้ปลายคลองด้านนั้น → การ์ดไม่ทับตัวคลอง
  function fitAround(coords, me, maxZoom) {
    var bb = [180, 90, -180, -90], x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    coords.forEach(function (c) {
      bb = [Math.min(bb[0], c[0]), Math.min(bb[1], c[1]), Math.max(bb[2], c[0]), Math.max(bb[3], c[1])];
      var q = maplibregl.MercatorCoordinate.fromLngLat(c); x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y);   // รูปทรงคลองแบบไม่เอียง
    });
    if (bb[0] > bb[2]) return;
    var mob = isMob();
    if (mob) foldPanels();
    var pad = viewPad(), m = map.getContainer().getBoundingClientRect(), side = null;
    var ct = me && me.getElement().querySelector(".maplibregl-popup-content");
    if (ct && mob) {
      // มือถือ: การ์ดกว้างเกือบเต็มจอ วางข้างคลองไม่ได้ → ยึดการ์ดไว้บนสุด (ลอยทับแถบเครื่องมือ) ให้คลองอยู่ใต้การ์ด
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
    // มองตรงลงมา (เหมือนปุ่ม "ดูทั้งประเทศ") — มุมเอียงทำให้ปลายคลองด้านไกลหดจนดูไม่ออก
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
  // มือถือ: การ์ดชิดขอบบนแผนที่ กลางจอ สูงไม่เกินขอบบนของพื้นที่ที่คลองอยู่ (top = padding บนของ fitBounds)
  function dockCard(me, top) {
    if (!me.options) return;
    me._capH = Math.max(110, Math.round(top - 26));
    me.options.anchor = "top";
    me.setLngLat(map.unproject([map.getContainer().clientWidth / 2, -2]));   // ขอบบนการ์ด = จุดนี้ + offset 10 → ห่างขอบบนแผนที่ 8px
  }
  // ชี้การ์ดที่จุดของคลองที่อยู่ติดแถบการ์ดที่สุด และยึดขอบ/มุมการ์ดฝั่งตรงข้าม → ตัวการ์ดอยู่นอกคลองทั้งสาย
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
  function fitCanal(name) {
    var pts = [];
    canalFeats(name).forEach(function (f) { pts = pts.concat(f.geometry.coordinates); });
    fitAround(pts, popup, 14);
  }
  function showSite(i, fly) {
    var r = D.P[i];
    var me = openPopup([r[1], r[2]], siteCard(i), GJ.pts.features[i], fly);
    if (fly) map.flyTo({ center: [r[1], r[2]], zoom: Math.max(map.getZoom(), r[11] > 200000 ? 14 : r[11] > 5000 ? 15 : 16), pitch: 45, offset: flyOffset(me), duration: 1600, essential: true });
  }
  function showCanal(i, lngLat) {
    var name = D.L[i][2] || D.L[i][3] || "";
    openPopup(lngLat, canalCard(i), name ? canalFeats(name) : GJ.canals.features[i]);
  }

  function bindHandlers() {
    if (handlersBound) return;
    handlersBound = true;
    var ORDER = ["wat-ico", "wat-pt", "wat-canal", "wat-poly", "wat-mwa-line"];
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
      var id = f.layer.id;
      if (id === "wat-canal") showCanal(f.properties.i, e.lngLat);
      else if (id === "wat-mwa-line") openPopup(e.lngLat, mwaCard(), null);
      else showSite(f.properties.i, false);
    });
    var hov = false;
    map.on("mousemove", function (e) {
      var h = !!hit(e.point);
      if (h !== hov) { hov = h; map.getCanvas().style.cursor = h ? "pointer" : ""; }
    });
  }

  /* ================================================================ แผงควบคุม */
  var CSS = [
    // --wt-top (ตั้งใน placePanel) = ระยะจากขอบบนแผนที่ที่แผงสูงขึ้นไปได้ (ค่าตั้งต้น 80px = เท่าแผงชั้นอื่น)
    "#watPanel{position:absolute;z-index:43;right:14px;bottom:40px;width:330px;max-width:calc(100% - 28px);max-height:max(160px,calc(100% - 40px - var(--wt-top,80px)));overflow:auto;display:none;overscroll-behavior:contain;",
    "background:var(--card-bg);border:1px solid var(--card-border);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.3);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);",
    "color:var(--text-main);font-size:12.5px;line-height:1.5}",
    "#watPanel.open{display:block;animation:wtIn .22s ease}@keyframes wtIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    // เปิดคู่กับแผงไฟฟ้า → ย้ายมาข้างซ้ายของแผงไฟฟ้า (ขอบบนอยู่ใต้แถบเครื่องมือทั้งหมด — placePanel ตั้ง --wt-top)
    "#pwrPanel.open~#watPanel{right:358px}",
    ".wt-ph{display:flex;align-items:center;gap:8px;padding:11px 12px 6px 14px;font-weight:800;font-size:13.5px;position:sticky;top:0;background:inherit;z-index:1}",
    ".wt-ph .wt-ib:first-of-type{margin-left:auto}.wt-ib{border:0;background:rgba(127,127,127,.16);color:inherit;width:24px;height:24px;border-radius:50%;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;flex:none}",
    ".wt-ib .mdico{width:13px;height:13px}",
    "#watPanel.min .wt-body{display:none}",
    ".wt-body{padding:0 14px 12px}",
    ".wt-nopipe{display:flex;gap:8px;align-items:flex-start;margin:2px 0 9px;padding:8px 10px;border-radius:10px;border:1px solid var(--card-border);background:var(--accent-soft);font-size:11.5px;line-height:1.5}",
    ".wt-nopipe .mdico{width:15px;height:15px;flex:none;margin-top:2px;color:var(--accent)}.wt-nopipe b{font-weight:800}",
    ".wt-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:2px 0 8px}",
    ".wt-sum div{background:rgba(127,127,127,.08);border:1px solid var(--card-border);border-radius:10px;padding:6px 8px}",
    ".wt-sum b{display:block;font-size:16px;font-variant-numeric:tabular-nums}.wt-sum small{opacity:.7;font-size:10.5px}",
    ".wt-sec{border-top:1px solid var(--card-border);padding:9px 0 7px}",
    ".wt-h{font-weight:800;display:flex;align-items:center;gap:6px;margin-bottom:5px}.wt-h small{margin-left:auto;font-weight:500;opacity:.65}.wt-h .mdico{width:14px;height:14px}",
    ".wt-chk{display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer;margin-top:3px}.wt-chk input{accent-color:var(--accent);margin:0}",
    ".wt-chk .mdico{width:14px;height:14px;flex:none}.wt-chk em{font-style:normal;font-weight:500;opacity:.6;font-size:10.5px}",
    ".wt-chk small{margin-left:auto;font-weight:500;opacity:.65;font-size:11px;font-variant-numeric:tabular-nums}",
    ".wt-sw{display:inline-block;width:18px;height:4px;border-radius:2px;flex:none}",
    ".wt-dash{display:inline-block;width:18px;border-top:2.5px dashed;flex:none}",
    ".wt-dot{display:inline-block;width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(255,255,255,.8);flex:none;margin-right:5px;vertical-align:-1px}",
    ".wt-chips{display:flex;flex-wrap:wrap;gap:4px}",
    ".wt-chip{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--card-border);background:rgba(127,127,127,.07);color:inherit;border-radius:999px;padding:2px 8px;font:inherit;font-size:11px;cursor:pointer}",
    ".wt-chip small{opacity:.7;font-variant-numeric:tabular-nums}.wt-chip.off{opacity:.42;text-decoration:line-through}",
    ".wt-search{width:100%;box-sizing:border-box;margin:0 0 6px;padding:6px 9px;border-radius:9px;border:1px solid var(--card-border);background:rgba(127,127,127,.08);color:inherit;font:inherit;font-size:12px}",
    ".wt-list{display:flex;flex-direction:column;gap:3px;max-height:230px;overflow:auto}",
    ".wt-it{display:flex;align-items:center;gap:7px;border:0;background:rgba(127,127,127,.07);border-radius:8px;padding:5px 8px;color:inherit;font:inherit;font-size:12px;text-align:left;cursor:pointer}",
    ".wt-it:hover{background:var(--accent-soft)}.wt-it>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wt-it>span small{opacity:.6}",
    ".wt-it b{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600;opacity:.75;font-size:11px}",
    ".wt-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin:6px 0 2px;padding:6px 9px;border-radius:9px;border:1px solid var(--card-border);background:rgba(127,127,127,.08);color:inherit;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}",
    ".wt-btn:hover{border-color:var(--accent);background:var(--accent-soft)}.wt-btn .mdico{width:13px;height:13px}",
    ".wt-note{font-size:10.5px;opacity:.68;margin:4px 0 2px;line-height:1.5}",
    ".wt-src{margin:10px 0 0;font-size:10px;opacity:.62;line-height:1.55}",
    ".wt-warn{color:#f59f0b}",
    ".wt-popup .maplibregl-popup-content{background:var(--card-bg);color:var(--text-main);border:1px solid var(--card-border);border-radius:12px;padding:11px 13px 9px;box-shadow:0 10px 30px rgba(0,0,0,.3);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);max-height:64vh;overflow:auto}",
    ".wt-popup .maplibregl-popup-tip{display:none}.wt-popup .maplibregl-popup-close-button{color:var(--text-muted);font-size:17px;right:4px;top:3px}",
    ".wt-pop{font-size:12px;line-height:1.5;min-width:236px}",
    ".wt-badge{display:inline-flex;align-items:center;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(127,127,127,.12);margin:0 18px 6px 0}",
    ".wt-pop-t{display:block;font-size:13.5px;margin:0 16px 2px 0;line-height:1.35}.wt-pop-s{font-size:11px;opacity:.7;margin-bottom:4px}",
    ".wt-row{display:flex;gap:10px;justify-content:space-between;padding:1.5px 0}.wt-row>span{opacity:.7;white-space:nowrap}.wt-row>b{text-align:right;font-weight:600}.wt-row small{opacity:.7;font-weight:500}",
    ".wt-row a{color:var(--accent);text-decoration:none}.wt-inf{display:block;font-size:10.5px;font-weight:500;opacity:.75;line-height:1.4;margin-top:1px}",
    ".wt-sub{margin:8px 0 3px;font-weight:700;font-size:11.5px;display:flex;align-items:center;gap:5px}.wt-sub .mdico{width:13px;height:13px}",
    ".wt-tags{display:flex;flex-wrap:wrap;gap:3px 6px;font-size:11px}.wt-tags span{display:inline-flex;align-items:center;background:rgba(127,127,127,.1);border-radius:6px;padding:1px 6px}",
    ".wt-pop-f{margin-top:7px;padding-top:6px;border-top:1px solid var(--card-border);font-size:10.5px;opacity:.75}.wt-pop-f a{color:var(--accent);font-weight:700;text-decoration:none}.wt-pop-f .mdico{width:11px;height:11px;vertical-align:-1px}",
    ".wt-tag{font-family:ui-monospace,Consolas,monospace;font-size:10px}",
    // มือถือ: การ์ดลอยทับแถบเครื่องมือ (22) แต่อยู่ใต้แผงชั้น (43) — ต้องขึ้นต้นด้วย #map ถึงชนะกฎ #map .maplibregl-popup{z-index:13} ของหน้า (แบบ bkk-toxic.js)
    ".maplibregl-popup.wt-popup-m,#map .maplibregl-popup.wt-popup-m{z-index:30}",
    // มือถือ: bkk-city.html ตั้ง bottom:116px !important ให้แผงทุกชั้น → สูงได้ถึงใต้ปุ่มบนแถบเครื่องมือ (--wt-top)
    // เปิดคู่กับแผงไฟฟ้า → ซ้อนอยู่เหนือแผงไฟฟ้า (margin-bottom + --wt-lift ตั้งใน stackMobile)
    "@media (max-width:760px){#watPanel,#pwrPanel.open~#watPanel{bottom:86px;right:14px;left:14px;width:auto;max-height:min(40vh,max(min(120px,calc(100% - 124px)),calc(100% - 116px - var(--wt-top,80px) - var(--wt-lift,0px))))}.wt-sum b{font-size:14px}}"
  ].join("");

  function listHTML() {
    var q = query.trim().toLowerCase(), res = [];
    if (q) {
      D.P.forEach(function (r, i) {
        if ((r[6] + " " + r[7] + " " + r[8] + " " + r[9] + " " + r[10] + locSearch(r[9], r[10])).toLowerCase().indexOf(q) >= 0) res.push({ i: i, k: (5 - TORDER[r[3]]) * 1e7 + Math.min(r[11] || 0, 9999999) });
      });
      res.sort(function (a, b) { return b.k - a.k; });
    } else {
      D.P.forEach(function (r, i) { if (r[3] === "w" && siteName(i)) res.push({ i: i, k: r[11] || 0 }); });
      res.sort(function (a, b) { return b.k - a.k; });
      res = res.slice(0, 12);
    }
    var h = '<div class="wt-sec"><div class="wt-h">' + ico("search") + (q ? " ผลค้นหา" : " โรงผลิตน้ำขนาดใหญ่ (ตามพื้นที่ในแผนที่)") + '<small>' + (q ? num(res.length) + " จุด" : "") + '</small></div>' +
      '<input class="wt-search" id="watSearch" type="search" placeholder="ค้นชื่อ โรงผลิตน้ำ/สถานีสูบ/สำนักงาน หรือจังหวัด" value="' + esc(query) + '">';
    h += '<div class="wt-list">' + res.slice(0, 60).map(function (o) {
      var r = D.P[o.i];
      return '<button type="button" class="wt-it" data-wi="' + o.i + '">' + dot(tcol()[r[3]]) + '<span>' + siteTitleH(o.i) + ' <small>' + esc(r[10] && r[9] ? (ampEN(r[9], r[10]) || r[10]) + ", " + r[9] : r[9] || "") + '</small></span><b>' + esc(GRP_SHORT[grpOf(r)]) + '</b></button>';
    }).join("") + (res.length ? "" : '<p class="wt-note">ไม่พบ</p>') + '</div></div>';
    return h;
  }
  function renderPanel() {
    var p = $("#watPanel");
    if (!p || !visible) return;
    var body = p.querySelector(".wt-body");
    var ae = document.activeElement, typing = ae && ae.id === "watSearch", caret = typing ? ae.selectionStart : 0;
    var h = '<div class="wt-nopipe">' + ico("info") + '<span><b>ไม่มีแนวท่อประปาในชั้นนี้</b> — ยังไม่มีข้อมูลเปิดของแนวท่อประปา (ทั้งจากการประปาและใน OpenStreetMap) จึงแสดงเฉพาะสิ่งก่อสร้างที่มีอยู่จริงในแผนที่ และไม่วาดแนวท่อที่เดาเอง</span></div>';
    if (!D) {
      h += '<p class="wt-note">' + (loadErr ? '<span class="wt-warn">โหลดข้อมูลไม่สำเร็จ (' + esc(loadErr) + ')</span>' : "กำลังโหลดข้อมูลประปาทั้งประเทศ…") + '</p>';
      body.innerHTML = h;
      return;
    }
    var st = D.stats, c = tcol(), km = 0;
    Object.keys(st.lineKm || {}).forEach(function (k) { km += st.lineKm[k]; });
    h += '<div class="wt-sum"><div><b>' + fmt(D.P.length) + '</b><small>จุดในแผนที่</small></div><div><b>' + fmt(st.byType.w || 0) + '</b><small>โรงผลิตน้ำ</small></div><div><b>' + fmt(km, 0) + '</b><small>กม. คลองส่งน้ำดิบ</small></div></div>';
    h += '<div class="wt-sec"><div class="wt-h">' + ico("droplets") + ' ชนิด</div>' + TYPES.filter(function (t) { return st.byType[t]; }).map(function (t) {
      return '<label class="wt-chk"><input type="checkbox" data-s="t' + t + '"' + (subOn("t" + t) ? " checked" : "") + '>' + dot(c[t]) + '<span>' + esc(TYPE_TH[t]) + ' <em>' + esc(TYPE_SUB[t]) + '</em></span>' +
        '<small>' + num(st.byType[t]) + '</small></label>';
    }).join("") + '<p class="wt-note">หอถังสูงและถังเก็บน้ำจะขึ้นเมื่อซูมเข้าระดับจังหวัด · สถานีสูบ/สำนักงานขึ้นเมื่อซูมระดับภาค</p></div>';
    h += '<div class="wt-sec"><div class="wt-h">' + ico("building-2") + ' ผู้ดูแล<small>กดเพื่อซ่อน/แสดง</small></div><div class="wt-chips">' +
      GRPS.filter(function (g) { return st.byGrp[g]; }).map(function (g) {
        return '<button type="button" class="wt-chip' + (subOn("g" + g) ? "" : " off") + '" data-grp="' + esc(g) + '">' + esc(GRP_SHORT[g]) + ' <small>' + num(st.byGrp[g]) + '</small></button>';
      }).join("") + '</div>' +
      '<p class="wt-note">ผู้ดูแลมาจากแท็ก operator/ชื่อใน OSM — ' + fmt(st.inferred || 0) + ' จุดอนุมานจากชื่อแบบ กปน. ในเขต กปน. และ ' + fmt((st.inherited || 0) + (st.keptByHost || 0)) + ' จุดอนุมานจากสถานที่ที่ล้อมรอบอยู่ (บอกในการ์ดทุกครั้ง)</p></div>';
    h += '<div class="wt-sec"><label class="wt-chk"><input type="checkbox" data-s="canal"' + (subOn("canal") ? " checked" : "") + '><i class="wt-sw" style="background:' + CANAL[pal()] + '"></i>คลองส่งน้ำดิบของ กปน.<small>' + num(km, 0) + ' กม.</small></label>' +
      '<label class="wt-chk"><input type="checkbox" data-s="mwa"' + (subOn("mwa") ? " checked" : "") + '><i class="wt-dash" style="border-color:' + MWA_COL[pal()] + '"></i>เขตบริการ กปน.<small>' + num(st.mwaKm2) + ' ตร.กม.</small></label>' +
      '<p class="wt-note">เขตบริการ กปน. = กรุงเทพฯ นนทบุรี สมุทรปราการ (รวมขอบเขตแขวง/ตำบล) — นอกเขตนี้เป็นพื้นที่ของ กปภ. หรือประปาท้องถิ่น · กดที่เส้นขอบเพื่อดูรายละเอียด</p></div>';
    h += listHTML();
    var ex = st.excluded || {};
    // ป้ายแต่ละรายการอยู่คนละ span → ตัวแปลจับทั้งวลีได้ตรง ๆ
    var exItem = function (label, n) { return '<span>' + label + '</span> ' + num(n); };
    h += '<p class="wt-note"><span>คัดออกเพราะไม่ใช่ระบบประปาหรือหลักฐานไม่พอ</span>: ' + [
      exItem("ถัง/สถานีสูบที่ไม่รู้สังกัด", (ex.tankNoEvidence || 0) + (ex.pumpNoEvidence || 0)),
      exItem("สถานีสูบที่อาจเป็นระบบระบายน้ำ", ex.pumpAmbiguous || 0), exItem("โรงบำบัดน้ำเสีย", ex.wastewater || 0),
      exItem("โรงงาน/ตู้น้ำดื่ม", (ex.drinkingFactory || 0) + (ex.drinkingTap || 0)),
      exItem("ท่อส่งน้ำของเขื่อนไฟฟ้า", ex.hydroPipe || 0), exItem("ท่อที่ไม่รู้ว่าเป็นท่ออะไร", ex.pipeUnknown || 0)
    ].join(" · ") + '</p>';
    h += '<p class="wt-note">ไม่มีจุดในแผนที่ ≠ ไม่มีของจริง — OpenStreetMap ยังบันทึกโรงผลิตน้ำของ กปภ. และประปาหมู่บ้านได้ไม่ครบ</p>';
    h += '<p class="wt-src">ข้อมูล: © ผู้ร่วมพัฒนา OpenStreetMap (ODbL) ผ่าน Overpass API' + (D.osm ? " · ข้อมูล ณ " + thDate(D.osm) : "") +
      '<br>เขตบริการ กปน. คำนวณจากขอบเขตแขวง/ตำบล · แผนที่อาสาสมัคร ไม่ใช่แผนที่ทางการของ กปน./กปภ. · เป็นข้อมูลนิ่ง ไม่ใช่สถานะน้ำไหล/น้ำไม่ไหล</p>';
    body.innerHTML = h;
    if (typing) { var s = $("#watSearch"); if (s) { s.focus(); try { s.setSelectionRange(caret, caret); } catch (e) { } } }
  }

  function buildUI() {
    if (uiBuilt) return;
    uiBuilt = true;
    addIcons();
    var menu = $("#leftMenu"), stage = $(".stage") || document.body;
    if (menu && !$("#btnWaterToggle")) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "menu-btn"; b.id = "btnWaterToggle";
      b.title = "เปิด/ปิดชั้นประปา — โรงผลิตน้ำ สถานีสูบน้ำ หอถังสูง คลองส่งน้ำดิบ และเขตบริการ กปน. ทั่วประเทศ (ไม่มีแนวท่อ เพราะยังไม่มีข้อมูลเปิด)";
      b.innerHTML = '<span>' + ico("droplets") + '</span><span class="label-text"> ประปา</span>';
      b.addEventListener("click", function () { setVisible(!visible); });
      menu.appendChild(b);
    }
    if (!$("#watPanel")) {
      var st = document.createElement("style");
      st.textContent = CSS;
      document.head.appendChild(st);
      var p = document.createElement("div");
      p.id = "watPanel"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "ระบบประปา");
      p.innerHTML = '<div class="wt-ph">' + ico("droplets") + ' ประปา' +
        '<button type="button" class="wt-ib" data-a="min" title="ย่อ/ขยาย">' + ico("minus") + '</button>' +
        '<button type="button" class="wt-ib" data-a="close" title="ปิดชั้นนี้">×</button></div><div class="wt-body"></div>';
      if (lsGet(LS_MIN) === "1") p.classList.add("min");
      stage.appendChild(p);
      relay = watchToolbar(placePanel);
      p.addEventListener("click", function (e) {
        var a = e.target.closest("[data-a]");
        if (a) {
          var act = a.dataset.a;
          if (act === "close") { setVisible(false); return; }
          if (act === "min") {
            var m = !p.classList.contains("min");
            p.classList.toggle("min", m); delete p.dataset.mfold; lsSet(LS_MIN, m ? "1" : "0");
            if (!m) front = "wat";
            placePanel();
            return;
          }
        }
        var ch = e.target.closest("[data-grp]");
        if (ch) { var k = "g" + ch.dataset.grp; sub[k] = !subOn(k); saveSub(); syncFilters(); renderPanel(); return; }
        var it = e.target.closest("[data-wi]");
        if (it) showSite(+it.dataset.wi, true);
      });
      p.addEventListener("input", function (e) {
        if (e.target.id === "watSearch") { query = e.target.value; renderPanel(); }
      });
      p.addEventListener("change", function (e) {
        var k = e.target.dataset && e.target.dataset.s;
        if (!k || e.target.type !== "checkbox") return;
        sub[k] = e.target.checked;
        saveSub();
        syncFilters(); syncLayerVis();
      });
    }
    syncButtons();
  }
  function saveSub() { lsSet(LS_SUB, JSON.stringify(sub)); }
  function syncButtons() {
    var b = $("#btnWaterToggle"), p = $("#watPanel");
    if (b) b.classList.toggle("active", visible);
    if (p) p.classList.toggle("open", visible);
    placePanel();
  }
  // ขอบล่างของปุ่มบนแถบเครื่องมือที่อยู่ในแนวเดียวกับแผง (x0–x1) — ไม่นับแถบชิปแบรนด์ที่เลื่อนแนวนอนได้ (แผงทุกชั้นของหน้านี้ทับปลายแถบนั้นอยู่แล้ว)
  // ชื่อปุ่มภาษาอังกฤษยาวกว่า → ปุ่ม "ไฟฟ้า/ประปา" เลื่อนมาอยู่ใต้แผงได้
  function barBottomOver(x0, x1) {
    var stk = document.getElementById("toolbarStack"), m = map.getContainer().getBoundingClientRect(), y = 0;
    if (stk) [].forEach.call(stk.querySelectorAll("button, a, input, select"), function (el) {
      if (el.closest(".brand-filter-bar, .map-zoom-controls")) return;   // ปุ่มซูม: มือถือแผงเต็มความกว้าง ทับเหมือนแผงชั้นอื่น
      var r = el.getBoundingClientRect();
      if (r.width && r.height && r.right > x0 && r.left < x1 && r.bottom < m.top + m.height / 2) y = Math.max(y, r.bottom);
    });
    return y;
  }
  // --wt-top: ตำแหน่งปกติ (ขวาสุด) แค่ไม่ทับปุ่มบนแถบ / อยู่ข้างแผงไฟฟ้า (กลางจอ) อยู่ใต้แถบเครื่องมือทั้งหมด (safeBox().T)
  // แถบตัดบรรทัดต่างกันตามความกว้างจอ/แท็บ/ภาษา → วัดจริงทุกครั้ง
  function placePanel() {
    var p = $("#watPanel"), pw = document.getElementById("pwrPanel"), pwOpen = !!(pw && pw.classList.contains("open"));
    stackMobile(p, pw, pwOpen);
    var par = p && p.offsetParent;
    if (!par || !map) return;
    var side = pwOpen && !isMob();
    var r = p.getBoundingClientRect(), y = side ? safeBox().T - 8 : barBottomOver(r.left, r.right);
    p.style.setProperty("--wt-top", Math.max(80, Math.round(y - par.getBoundingClientRect().top + 8)) + "px");
  }
  // มือถือ: แผงทุกชั้นเต็มความกว้างที่ขอบล่าง → แผงไฟฟ้ากับประปาซ้อนทับกันมิด
  // → วางแผงประปาไว้เหนือแผงไฟฟ้า และกางทีละแผง: แผงที่เปิด/กางทีหลัง (front) กางอยู่ อีกแผงย่อเหลือหัวแผง
  //   (ย่อให้อัตโนมัติ = data-mfold → กลับมากางเองเมื่อเหลือแผงเดียว/กลับเป็นจอคอม; ผู้ใช้กดย่อ/ขยายเองเมื่อไร ธงนี้หายไป)
  function stackMobile(p, pw, pwOpen) {
    if (!p) return;
    var both = isMob() && pwOpen && p.classList.contains("open");
    if (both) {
      if (!p.classList.contains("min") && !pw.classList.contains("min")) {
        var f = front === "pwr" ? p : pw;
        f.classList.add("min"); f.dataset.mfold = "1";
      }
    } else [p, pw].forEach(function (e) {
      if (e && e.dataset.mfold) { delete e.dataset.mfold; e.classList.remove("min"); }
    });
    // แผงที่ย่ออยู่สูงคงที่ (หัวแผง) → วัดแผงประปา หักให้แผงไฟฟ้า, วัดแผงไฟฟ้า ยกแผงประปา, แล้ววัดแผงประปาซ้ำ (ถ้าแผงประปาเป็นแผงที่กาง ความสูงเพิ่งเปลี่ยนตาม --wt-lift)
    var room = function () { if (pw) pw.style.setProperty("--pw-room", both ? Math.round(p.getBoundingClientRect().height) + 6 + "px" : "0px"); };
    room();
    // ย่อทั้งคู่ = ปุ่มเล็กชิดขวา CSS ของหน้าเรียงให้แล้ว ไม่ต้องยก
    var pills = both && p.classList.contains("min") && pw.classList.contains("min");
    var lift = both && !pills ? Math.round(pw.getBoundingClientRect().height) + 6 : 0;
    p.style.marginBottom = lift ? lift + "px" : "";
    p.style.setProperty("--wt-lift", lift + "px");
    if (both) room();
    watchSize(p); watchSize(pw);
  }
  // ความสูงแผงเปลี่ยน (ย่อ/ขยาย ค้นหา ข้อมูลโหลดเสร็จ) → จัดแผงที่ซ้อนกันใหม่
  function watchSize(el) {
    if (!el || el.__wtSize || !relay || !window.ResizeObserver) return;
    el.__wtSize = true;
    new ResizeObserver(relay).observe(el);
  }
  // จัดแผงใหม่เมื่อขนาดจอ/แถบเครื่องมือเปลี่ยน หรือสลับแท็บหมวด (ปุ่มย้ายตำแหน่ง) — รวบเป็นครั้งเดียวต่อเฟรม
  function watchToolbar(fn) {
    var q = false, run = function () { if (q) return; q = true; requestAnimationFrame(function () { q = false; fn(); }); };
    window.addEventListener("resize", run);
    var stk = document.getElementById("toolbarStack");
    if (stk && window.ResizeObserver) new ResizeObserver(run).observe(stk);
    if (stk && window.MutationObserver) new MutationObserver(run).observe(stk, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
    return run;
  }

  function setVisible(v) {
    visible = !!v;
    lsSet(LS_KEY, visible ? "1" : "0");
    if (visible) front = "wat";
    syncButtons();
    if (!visible) {
      if (popup) { popup.remove(); popup = null; }
      setSel(null);
      syncLayerVis();
      return;
    }
    renderPanel();
    ensureData().then(function () {
      if (!visible) return;
      addLayers();
      bindHandlers();
      renderPanel();
    });
  }

  /* ================================================================ mount — เรียกซ้ำทุกครั้งที่เปลี่ยนสไตล์แผนที่ */
  function mount(m) {
    map = m;
    try { var s = JSON.parse(lsGet(LS_SUB) || "null"); if (s) Object.keys(s).forEach(function (k) { if (typeof s[k] === "boolean") sub[k] = s[k]; }); } catch (e) { }
    buildUI();
    if (lsGet(LS_KEY) === "1" && !visible) { setVisible(true); return; }
    if (!visible) return;
    if (D) { addLayers(); renderPanel(); }   // สไตล์ใหม่ล้างชั้นเดิมทิ้งหมด → วางกลับ (สีตามธีมใหม่)
  }

  window.BKK_WATER = {
    mount: mount,
    setVisible: setVisible,
    isVisible: function () { return visible; },
    showSite: function (i) { if (D && D.P[i]) showSite(i, true); },
    findSite: function (id) { return D && idIdx[id] != null ? idIdx[id] : -1; },
    showCanal: function (i) { if (D && D.L[i]) { var c = D.L[i][6]; showCanal(i, [c[0] / Q, c[1] / Q]); } },
    mapRef: function () { return map; },
    closePopup: function () { if (popup) popup.remove(); },
    placePanel: function () { placePanel(); },   // bkk-power.js เรียกตอนเปิด/ปิด/ย่อแผงไฟฟ้า (แผงนี้ย้ายที่ตาม)
    front: function (id) { front = id; },         // bkk-power.js: แผงไฟฟ้าเพิ่งเปิด/กาง → มือถือกางแผงนั้น ย่อแผงนี้
    debug: function () {
      return {
        visible: visible, loaded: !!D, error: loadErr, points: D ? D.P.length : 0, canals: D ? D.L.length : 0,
        layers: map ? LAYERS.filter(function (id) { return map.getLayer(id); }).length : 0,
        typesOn: typesOn(), grpsOn: grpsOn(), canal: subOn("canal"), mwa: subOn("mwa"), popup: !!popup
      };
    }
  };
})();
