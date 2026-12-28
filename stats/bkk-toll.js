/**
 * bkk-toll.js
 * แผง "ทางด่วนและป้ายทางแยก" ฝั่งซ้ายของ bkk-city.html (เดิมเป็นหน้าแยก bkk-tollway.html)
 *
 * - เปิดจากปุ่ม "ป้ายทางด่วน 15 สาย" ในแผงชั้นข้อมูล · การ์ดข้อมูลทางยกระดับ · ลิงก์ bkk-city.html#toll[&road=sr | &fork=sr_vm_w]
 * - ระหว่างเปิด แผงนี้ขึ้นแทนแผงชั้นข้อมูลด้วย CSS .stage.toll-open ล้วน ๆ (ไม่แก้สถานะเปิด/ปิดของแผงเดิม)
 *   และขอให้ชั้นทางยกระดับ 3 มิติแสดงไว้ (BKK_ELEVATED3D.hold) · ปิดแล้วทุกอย่างกลับเป็นเหมือนก่อนเปิด
 * - ป้ายและค่าผ่านทาง: bkk-tollway-data.js · พิกัดจริงของหมุดและเส้นนำทาง: bkk-toll-geo.js (สร้างด้วย _geo/build-bkk-toll.js)
 *   โหลดทั้งคู่ตอนเปิดแผงครั้งแรก
 * - วาดทับแผนที่ด้วย canvas 2 ชั้น: #tollLines = เส้นนำทาง (ใต้ป้ายชื่อสายและหมุดของหน้า) · #tollCanvas = หมุดกับป้ายซ้าย/ขวา (บนสุด)
 *   ทุกจุดยกขึ้นไปที่ระดับพื้นทางด่วนด้วย BKK_3D.project
 *
 * แผงติด .notranslate และเลือกภาษาเอง · คำไทยที่ข้อมูลไม่มีคู่อังกฤษอยู่ใน bkk-toll-en.js (โหลดเฉพาะโหมด EN)
 */
(function () {
  "use strict";

  var DOCKED = "(min-width:769px),(min-width:560px) and (max-height:520px)";   // แผงเต็มความสูงฝั่งซ้าย · นอกนั้น = แผ่นล่างจอ
  var SMALL = "(max-width:768px),(max-height:520px)";                                   // จอเล็ก = แถบบนแบบย่อ ไม่มีปุ่มซูม
  var SS_KEY = "bkk-toll", TILT = 55;
  var SIDE = { L: "#ffcf33", R: "#37d3ff" };
  var SNAPS = { low: 0.13, def: 0.48, mid: 0.6, tall: 0.88, find: 1 };          // ความสูงแผ่นล่างจอเทียบกับแผนที่
  /* สีสายชุดเดียวกับ COL ใน bkk-elevated-lines.js [ธีมสว่าง/ซันเซ็ต, ธีมมืด] — แผงขึ้นก่อนไฟล์นั้นโหลดเสร็จ จึงต้องมีที่นี่ด้วย */
  var COL = {
    cm: ["#b3201f", "#d3203a"], sr: ["#1172e0", "#2f86e4"], cr: ["#dcae1c", "#edc21f"], s1: ["#978edc", "#a5a0e6"], bu: ["#6b27c8", "#8446ec"],
    ks: ["#168a32", "#3c9a48"], r3: ["#f57ff0", "#f58af6"], ud: ["#c35389", "#d2668b"], pr: ["#2cbaaa", "#4fc9b0"], dm: ["#ef6d12", "#f47e11"],
    m: ["#3d4654", "#c4d0df"]
  };
  var LINE = { cm: "cmn", ud: "ur", bu: "bw", ks: "kc", dm: "dmt" };            // รหัสสายในข้อมูลป้าย → ใน bkk-ramps-data.js (ที่เหลือชื่อตรงกัน)

  var STR = {
    title: ["ทางด่วนและป้ายทางแยก", "Toll roads & signs"],
    pageTitle: ["แผนที่ทางด่วนและป้ายทางแยกกรุงเทพฯ", "Bangkok Toll Road & Sign Map"],
    subtitle: ["แตะเส้นทาง จุดแยก หรือเริ่มฝึกอ่านป้ายทางด่วนด้านล่าง", "Tap a road or marker on the map, or start exploring below."],
    disclaimer: ["จัดทำเพื่อการศึกษาและฝึกอ่านป้ายทางด่วน ไม่ใช่แผนที่ทางการของ กทพ. หรือกรมทางหลวง ห้ามใช้ขณะขับรถ", "Made for learning Thai expressway signs, not an official EXAT or DOH map. Don't use while driving."],
    loading: ["กำลังโหลดข้อมูลทางด่วน…", "Loading toll road data…"],
    failed: ["โหลดข้อมูลทางด่วนไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่", "Couldn't load the toll road data. Check your connection and try again."],
    retry: ["ลองใหม่", "Try again"],
    searchPh: ["ค้นหาป้าย ถนน ด่าน สถานี เขต หรือสถานที่", "Search sign, road, plaza, station or place"],
    search: ["ค้นหาป้ายทางด่วนหรือสถานที่", "Search toll road signs or places"],
    cancel: ["ยกเลิก", "Cancel"], close: ["ปิดแผงทางด่วน", "Close the toll road panel"], grab: ["ปรับความสูงแผง", "Resize the panel"],
    cover: ["ปิดป้าย", "Cover"], coverTip: ["ปิดข้อความบนป้ายไว้ฝึกทาย (คีย์ลัด C)", "Hide sign wording and quiz yourself (key C)"],
    roadUp: ["หันตามถนน", "Road up"], northUp: ["ทิศเหนือบน", "North up"], upTip: ["หมุนแผนที่ให้หันตามทิศที่รถวิ่ง", "Turn the map to face the way you drive"],
    filter: ["ตัวกรอง", "Filter"], done: ["เสร็จสิ้น", "Done"],
    allRoads: ["← ทางด่วนทั้งหมด", "← All toll roads"], ordRoads: ["← ถนนทั่วไปทั้งหมด", "← Ordinary roads"],
    startOrd: ["เริ่มจากถนนทั่วไป", "Start from an ordinary road"],
    startOrdSub: ["ทางขึ้นทางด่วนและมอเตอร์เวย์ แยกตามถนนสายหลัก", "Entrance ramps onto toll roads, grouped by arterial street"],
    mostSeen: ["ชื่อปลายทางที่เจอบ่อยบนป้าย", "Names you will see most"],
    mostSeenSub: ["แตะชื่อปลายทางเพื่อไฮไลต์ทุกป้ายและทางแยกที่ชี้ไปทางนั้น", "Tap one to light up every split and sign that points to it."],
    tollRoads: ["โครงข่ายทางด่วนและมอเตอร์เวย์ 15 สาย", "15 Toll Roads & Motorways"],
    showBkk: ["ดูโซนกรุงเทพฯ", "Show Bangkok"], showAll: ["ดูทั้งโครงข่าย", "Show whole network"],
    howWorks: ["แผนที่นี้ใช้งานอย่างไร?", "How this map works"], howSure: ["ที่มาข้อมูลป้ายและอัตราค่าผ่านทาง", "Sign sources & toll fare basis"],
    followTitle: ["ขับตามป้าย (เลือกทิศทาง)", "Follow the signs"], starterSub: ["ฝึกอ่านป้ายทีละทางแยก + คำนวณค่าผ่านทาง", "Drive split by split with overhead signs"],
    stopsTitle: ["จุดตัด ทางลง และต่างระดับตลอดสาย", "Interchanges & exits along this road"],
    splitTitle: ["ทางแยกข้างหน้า (เลือกเลนซ้าย / ขวา)", "The road splits in two"],
    tollSoFar: ["ค่าผ่านทางสะสม", "Toll so far"], nothingYet: ["ยังไม่มีค่าผ่านทางที่ชำระในทริปนี้", "Nothing to pay yet on this trip."],
    noTollSide: ["ไม่มีค่าผ่านทางฝั่งนี้", "No toll on this side"], followed: ["ป้ายที่ขับตามมา:", "Signs followed:"],
    goLeft: ["ไปซ้าย", "Go left"], goRight: ["ไปขวา", "Go right"], nextSplit: ["แยกถัดไป", "next split"], wayOut: ["ทางลงถนนทั่วไป", "way out"],
    streetView: ["ดูป้ายจริงใน Street View", "See real signs in Street View"], googleMaps: ["เปิดใน Google Maps", "Open in Google Maps"],
    uncoverQ: ["ป้ายนี้เขียนว่าอะไร?", "What does this sign say?"], uncoverTap: ["แตะเพื่อเฉลย", "Tap to uncover"], quiz: ["เปิดเฉลยแล้ว", "Quiz uncovered:"],
    verified: ["อ้างอิงป้ายจริง", "Verified sign wording"], fromOsm: ["ข้อมูล OpenStreetMap (ควรตรวจป้ายจริง)", "OpenStreetMap data (check Street View)"],
    approx: ["ตำแหน่งบนแผนที่เป็นค่าประมาณ", "Position on the map is approximate"],
    guide: ["เส้นสีเหลือง = ไปซ้าย · เส้นสีฟ้า = ไปขวา · วงแหวนแดง = จุดลงถนนทั่วไป · แตะชื่อปลายทางบนป้ายเพื่อไฮไลต์ทุกแยกที่ชี้ไปที่นั่น", "Yellow line = left · Blue line = right · Red ring = exit onto an ordinary road. Tap any destination name on a sign to highlight all signs pointing there."],
    vehicle: ["ประเภทรถ", "Vehicle class"], vClass: [["รถ 4 ล้อ / กระบะ", "รถ 6–10 ล้อ", "มากกว่า 10 ล้อ"], ["Car or pickup", "6 to 10 wheels", "Over 10 wheels"]],
    vShort: [["รถ 4 ล้อ", "6–10 ล้อ", ">10 ล้อ"], ["Car/pickup", "6–10 wheels", ">10 wheels"]],
    exitArrived: ["ลงสู่ถนนทั่วไปแล้ว", "You left the toll road"], tip: ["เกร็ดเส้นทาง", "Route tip"], tripSummary: ["สรุปค่าผ่านทางตลอดทริป", "Trip toll breakdown"],
    backToSplit: ["← ย้อนกลับทางแยกก่อนหน้า", "← Back to previous split"], back: ["ย้อนกลับ", "Back"], startFromHere: ["เริ่มขับตามป้ายจากจุดนี้", "Follow signs from here"],
    nearestExits: ["ทางลงและจุดเชื่อมต่อใกล้ที่สุด", "Nearest exits and interchanges"], nearestRamps: ["ทางขึ้นทางด่วนใกล้ที่สุด", "Nearest ramps onto a toll road"],
    straightNote: ["ระยะทางเป็นเส้นตรง ระยะขับจริงอาจมากกว่าเล็กน้อย", "Distances are straight-line; driving distance is longer."],
    filterTitle: ["ตัวกรองหมุดทางด่วน", "Filter the toll road markers"], secPoints: ["จุดบนโครงข่ายทางด่วน", "Points on the toll roads"],
    secRoads: ["กรองรายสาย (เลือกได้หลายสาย)", "Toll roads (multi-select)"],
    roadsAll: ["กำลังแสดงครบทั้ง 15 สาย · แตะเลือกเพื่อโฟกัสเฉพาะสายที่ต้องการ", "Showing all 15 roads. Tap one or more to filter."],
    roadsSome: ["กำลังกรองแสดงเฉพาะสายที่เลือก (แตะซ้ำเพื่อยกเลิก)", "Filtered to selected roads (tap again to clear)."],
    keepLeft: ["ชิดซ้าย", "Keep left"], keepRight: ["ชิดขวา", "Keep right"], sameSign: ["ป้ายเดียวกัน:", "Same sign:"],
    signsFound: ["จุดแยกที่ชี้ไปปลายทางนี้", "splits point here"], noResults: ["ไม่พบข้อมูลที่ตรงกับคำค้นหา", "No matching results found"],
    signsUnit: ["ป้าย", "signs"], rampsUnit: ["ทางขึ้น", "ways in"], plazasNearby: ["ด่านเก็บค่าผ่านทางใกล้เคียง", "Nearby toll plazas"],
    connected: ["ถนนและโครงข่ายที่เชื่อมต่อ", "Connected roads & network"], rates: ["อัตราค่าผ่านทางตามประเภทรถ", "Toll rates by vehicle class"], ticket: ["รับบัตร/ฟรี", "Free/Ticket"],
    station: ["สถานีรถไฟฟ้า", "Rail station"], district: ["เขตในกรุงเทพมหานคร", "Bangkok district"],
    fareNote: ["อัตราค่าผ่านทางตรวจสอบเมื่อ 20 ธันวาคม 2569 จาก กทพ. (EXAT), BEM, กรมทางหลวง และดอนเมืองโทลล์เวย์ · Easy Pass / M-Pass / M-Flow / เงินสดคิดราคาเท่ากัน · ยกเว้นค่าผ่านทางบางช่วงวันหยุดนักขัตฤกษ์", "Fares checked 20 December 2026 from EXAT, BEM, Department of Highways and Don Muang Tollway. Easy Pass, M-Pass, M-Flow and cash pay the same. Some public holidays are toll-free."],
    kbd: ["คีย์ลัด: / ค้นหา · ← ไปซ้าย · → ไปขวา · Backspace ย้อนกลับ · C ปิดป้ายฝึกจำ · Esc กลับหน้าแรก/ปิดแผง", "Shortcuts: / Search · ← Left · → Right · Backspace Back · C Cover quiz · Esc Home/close"]
  };
  /* ชนิดหมุด: ลำดับในแผงตัวกรอง · ico = สัญลักษณ์เดียวกับที่วาดบนแผนที่ */
  var KINDS = [
    ["x", "ทางลง / ทางออก", "Exits", '<circle cx="11" cy="11" r="8.5" fill="#d7263d" stroke="#fff" stroke-width="2"/>'],
    ["e", "ทางขึ้นถนนทั่วไป", "Ways in", '<circle cx="11" cy="11" r="9" fill="#0b8f4d"/><path d="M6 11H16M11 6V16" stroke="#fff" stroke-width="2.2"/>'],
    ["t", "จุดทางแยกป้าย", "Toll splits", '<circle cx="11" cy="11" r="8" fill="#0b4ea2" stroke="#fff" stroke-width="2"/>'],
    ["j", "ต่างระดับทางด่วน", "Interchanges", '<rect x="4" y="4" width="14" height="14" rx="3" fill="#fff" stroke="#1f6fd6" stroke-width="3"/>'],
    ["p", "ด่านเก็บค่าผ่านทาง", "Toll plazas", '<rect x="5" y="5" width="12" height="12" fill="#ffcf33" stroke="#17211f" stroke-width="2"/>'],
    ["g", "แลนด์มาร์กสำคัญ", "Landmarks", '<circle cx="11" cy="11" r="10" fill="#7a3fa8"/><path d="M11 5l1.8 3.9 4.2.5-3.1 2.9.8 4.2-3.7-2.1-3.7 2.1.8-4.2L5 9.4l4.2-.5z" fill="#fff"/>'],
    ["w", "ป้ายลอยบนแผนที่", "Sign wording", ""],
    ["c", "เฉพาะป้ายยืนยันแล้ว", "Confirmed only", ""]
  ];
  var PRESETS = [["all", "ทั้งหมด", "Everything"], ["x", "เฉพาะทางออก", "Exits only"], ["e", "เฉพาะทางขึ้น", "Ways in only"], ["t", "เฉพาะทางแยก", "Splits only"], ["c", "เฉพาะแนวถนน", "Roads only"]];

  var S = fresh();
  function fresh() {
    return { view: { type: "home" }, prev: null, trip: null, vehicle: 0, cover: false, uncovered: {}, revealed: 0, roadUp: true, preset: "all", roads: {},
      f: { x: true, e: true, t: true, j: true, p: true, g: false, w: true, c: false } };     // แลนด์มาร์กมีหมุดของหน้านี้อยู่แล้ว ดาวจึงปิดไว้ก่อน
  }

  var map = null, stage = null, dock = null, body = null, foot = null, qEl = null, cvs = [], ctx = null, mounted = false;
  var D = null, G = null, roads = {}, stops = {}, forks = [], entr = {}, dests = {}, ords = [], pins = [];
  var loading = null, opened = false, snap = "def", rev = 0, lastKey = "", tollOpen = false, lastFocus = null;
  var deck = null, targets = [], signs = [], note = null, lines = [], hover = null, downAt = null;

  /* ------------------------------------------------------------------ เครื่องมือ */
  function $(s, r) { return (r || document).querySelector(s); }
  function en() { return !!(window.MDI18N && window.MDI18N.lang === "en"); }
  function T(k) { return STR[k][en() ? 1 : 0]; }
  function L(th, e) { return en() ? e || th || "" : th || e || ""; }
  function L2(th, e) { return en() ? th || "" : e || ""; }                                          // อีกภาษา (บรรทัดรอง)
  function tx(th) { return en() && window.BKK_TOLL_EN && window.BKK_TOLL_EN[th] || th || ""; }      // คำที่ข้อมูลมีแต่ภาษาไทย
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ico(n) { return '<svg class="mdico" aria-hidden="true"><use href="#i-' + n + '"></use></svg>'; }
  function baht(n) { return "฿" + Number(n || 0).toLocaleString("en-US"); }
  function km(d) { return d == null ? "" : d < 1 ? Math.round(d * 1000) + (en() ? " m" : " ม.") : d.toFixed(1) + (en() ? " km" : " กม."); }
  function dark() { return document.documentElement.getAttribute("data-theme") === "dark"; }
  function color(id) { return COL[COL[id] ? id : "m"][dark() ? 1 : 0]; }
  function inkOn(hex) { var v = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }); return v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11 > 150 ? "#101622" : "#fff"; }
  function docked() { return window.matchMedia(DOCKED).matches; }
  function still() { return window.matchMedia("(prefers-reduced-motion:reduce)").matches; }
  function apart(a, b) {                                                                           // กม. ระหว่างสองจุด
    var k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos((a.lat + b.lat) / 2 * k), y = (b.lat - a.lat) * k;
    return Math.sqrt(x * x + y * y) * 6371;
  }
  function unpack(a) { var x = 0, y = 0, out = []; for (var i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; out.push([x / 1e5, y / 1e5]); } return out; }
  function isMotorway(id) { return /^m\d/.test(id); }
  function swatch(id) { var c = color(id); return '<i class="t-sw" style="background:' + c + ";color:" + inkOn(c) + '">' + (isMotorway(id) ? id.toUpperCase() : "") + "</i>"; }

  /* ------------------------------------------------------------------ ข้อมูล */
  function script(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = function () { s.remove(); bad(new Error("โหลดไม่สำเร็จ: " + src)); };
      document.head.appendChild(s);
    });
  }
  function load() {
    if (loading) return loading;
    loading = Promise.all([
      window.BKK_TOLLWAY_DATA || script("bkk-tollway-data.js"), window.BKK_TOLL_GEO || script("bkk-toll-geo.js"),
      en() ? script("bkk-toll-en.js").catch(function (e) { console.warn("bkk-toll:", e); }) : 0      // ไม่มีคำแปล = แสดงคำไทยแทน
    ]).then(function () { if (!D) prep(); });
    loading.catch(function () { loading = null; });
    return loading;
  }
  /* วางพิกัดจริงทับพิกัดเดิม แล้วทำดัชนี · L/R ในไฟล์พิกัดคือฝั่งจริงบนถนน (swap = ข้อมูลป้ายสลับฝั่งกันอยู่) */
  function prep() {
    D = window.BKK_TOLLWAY_DATA; G = window.BKK_TOLL_GEO;
    D.roads.forEach(function (r) {
      var g = G.roads[r.id] || {};
      r.real = (g.r || []).map(unpack); r.far = (g.c || []).map(unpack);
      roads[r.id] = r;
    });
    forks = Object.keys(D.forks).map(function (k) {
      var f = D.forks[k], g = G.forks[k];
      f.lon = g.p[0] / 1e5; f.lat = g.p[1] / 1e5; f.hdg = g.h; f.real = !!g.L;
      if (g.swap) { var t = f.L; f.L = f.R; f.R = t; }
      ["L", "R"].forEach(function (s) {
        var b = f[s];
        if (g[s]) b.path = unpack(g[s]);
        if (g.km && g.km[s] != null) { b.dist = g.km[s]; b.known = true; }
        if (g.to && g.to[s]) b.next = g.to[s];
        (b.w || []).forEach(function (w) {
          var key = w.key || w.th, d = dests[key] || (dests[key] = { key: key, th: w.th, en: w.en, hits: [] });
          d.hits.push({ f: f, s: s });
        });
      });
      if (g.B) f.path = unpack(g.B);
      return f;
    });
    function put(kind, d, road, p) {
      if (p) { d.lon = p[0] / 1e5; d.lat = p[1] / 1e5; }
      pins.push({ kind: kind, d: d, road: road, lon: d.lon, lat: d.lat, x: 0, y: 0, z: 0 });
    }
    D.landmarks.forEach(function (d) { put("g", d); });
    D.plazas.forEach(function (d) { put("p", d, d.r, G.plazas[d.id]); });
    D.entrances.forEach(function (d) { entr[d.id] = d; put("e", d, d.toRoad, G.entrances[d.id]); });
    D.stops.forEach(function (d) { stops[d.id] = d; put(d.type === "J" ? "j" : "x", d, d.r, G.stops[d.id]); });
    forks.forEach(function (d) { put("t", d, d.r); });
    var by = {};
    D.entrances.forEach(function (e) { (by[e.roadTh] || (ords.push(by[e.roadTh] = { th: e.roadTh, en: e.roadEn, list: [] }), by[e.roadTh])).list.push(e); });
    ords.sort(function (a, b) { return b.list.length - a.list.length; });
    raise();
  }
  function find(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }

  /* ความสูงพื้นทางจริงจากโมเดลทางยกระดับ: วางจุดทุก ~20 ม. ตามแนวทางด่วนลงตาราง แล้วหาจุดที่ใกล้ที่สุด
     prev = ความสูงของจุดก่อนหน้าบนเส้นเดียวกัน — ตรงที่ทางด่วนสองสายซ้อนกันจะได้ไม่กระโดดไปอีกชั้น */
  function buildDeck() {
    var E = window.BKK_ELEVATED3D, M = E && E.internals().model, C = 60, grid = {};
    if (!M) return null;
    M.roads.forEach(function (R) {
      if (!R || !(R.tl >= 0)) return;
      for (var i = 1; i < R.pts.length; i++) {
        var a = R.pts[i - 1], b = R.pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 20));
        for (var j = i > 1 ? 1 : 0; j <= n; j++) {
          var t = j / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, k = Math.floor(x / C) + ":" + Math.floor(y / C);
          (grid[k] = grid[k] || []).push([x, y, (a.h + (b.h - a.h) * t + 1.5) * a.k]);
        }
      }
    });
    return function (x, y, prev, reach) {
      var cx = Math.floor(x / C), cy = Math.floor(y / C), best = 0, bc = prev == null ? reach : 10 + Math.abs(prev) * 1.2;
      for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) (grid[cx + i + ":" + (cy + j)] || []).forEach(function (q) {
        var d = Math.hypot(q[0] - x, q[1] - y), c = d + (prev == null ? 0 : Math.abs(q[2] - prev) * 1.2);
        if (d < reach && c < bc) { bc = c; best = q[2]; }
      });
      return best;
    };
  }
  /* ยกหมุดและเส้นนำทางขึ้นไปบนพื้นทาง (โมเดลยังไม่มา = อยู่ระดับพื้นดินไปก่อน) */
  function raise() {
    var H = window.BKK_3D;
    if (!D || !H) return;
    pins.forEach(function (p) {
      var q = H.toLocal(p.lon, p.lat);
      p.x = q.x; p.y = q.y; p.z = deck && p.kind !== "g" ? deck(q.x, q.y, null, 45) : 0;
    });
    forks.forEach(function (f) { f.up = null; });
    touch();
  }
  function lift(path) {
    var H = window.BKK_3D, prev = null, out = [];
    path.forEach(function (c, i) {
      var a = path[i - 1], n = a ? Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) * 108000 / 60)) : 1;
      for (var j = a ? 1 : n; j <= n; j++) {
        var lon = a ? a[0] + (c[0] - a[0]) * j / n : c[0], lat = a ? a[1] + (c[1] - a[1]) * j / n : c[1], q = H.toLocal(lon, lat);
        prev = deck ? deck(q.x, q.y, prev, 30) : 0;
        out.push({ lon: lon, lat: lat, x: q.x, y: q.y, z: prev });
      }
    });
    return out;
  }
  function guide(f) {
    if (!f.up) f.up = { B: f.path ? lift(f.path) : [], L: f.L.path ? lift(f.L.path) : [], R: f.R.path ? lift(f.R.path) : [] };
    return f.up;
  }
  /* จุดที่ลงถึงถนนทั่วไป: ปลายทางลงจริง ถ้าไม่รู้ใช้พิกัดในข้อมูลป้าย (ประมาณ) */
  function exitAt(b) {
    var e = b.known && b.path ? b.path[b.path.length - 1] : b.exit.pt;
    return { lon: e[0], lat: e[1], real: !!(b.known && b.path) };
  }

  /* ------------------------------------------------------------------ ทริปและค่าผ่านทาง (คิดใหม่จากข้อมูลทุกครั้ง) */
  function fare(t) { return t && t.fares ? t.fares[S.vehicle] || 0 : 0; }
  function tolls() {
    var out = [], e = S.trip && entr[S.trip.start];
    if (e && e.entryToll) out.push(e.entryToll);
    (S.trip ? S.trip.history : []).forEach(function (h) {
      var t = D.forks[h.f][h.s].toll;
      if (t && t.fares && (t.fares[0] > 0 || t.fares[1] > 0)) out.push(t);
    });
    return out;
  }
  function names(b, n) { return (b.w || []).slice(0, n).map(function (w) { return L(w.th, w.en); }).join(", "); }

  /* ------------------------------------------------------------------ วาดแผง */
  function render() {
    if (!dock) return;
    var v = S.view, key = JSON.stringify(v), was = body.getAttribute("data-v") || "", same = was === key, top = same ? body.scrollTop : 0, foc = focusMark();
    foot.innerHTML = "";
    dock.classList.toggle("fork", v.type === "fork");
    Array.prototype.forEach.call(dock.querySelectorAll("[data-tool]"), function (b) {
      var t = b.getAttribute("data-tool");
      b.setAttribute("aria-pressed", String(t === "cover" ? S.cover : t === "up" ? S.roadUp : v.type === "filter"));
      if (t === "up") { b.lastChild.textContent = T(S.roadUp ? "roadUp" : "northUp"); b.setAttribute("aria-label", b.lastChild.textContent); }
      if (t === "filter") b.classList.toggle("some", S.preset !== "all" || Object.keys(S.roads).length > 0);
    });
    if (D) {
      if (!same && v.type !== "filter" && !(v.type === "fork" && was.indexOf('"fork"') > 0)) setSnap(          // ขับจากแยกไปแยก: แผ่นล่างค้างความสูงที่ผู้ใช้ตั้งไว้
        { home: "def", starts: "tall", search: "find" }[v.type] || "mid");
      if (v.type === "filter" && !same) setSnap("tall");
      body.innerHTML = VIEW[v.type](v);
      if (v.type === "fork") foot.innerHTML = footHtml(D.forks[v.id]);
      body.setAttribute("data-v", key);
      body.scrollTop = top;
      refocus(foc);
      save();
      hold();
    } else body.innerHTML = '<p class="t-wait">' + esc(T("loading")) + "</p>";
    touch();
  }
  /* วาดใหม่แล้วปุ่มเดิมหายไป → คืนโฟกัสให้ปุ่มเดียวกันในชุดใหม่ (คนใช้คีย์บอร์ดจะได้ไม่หลุดไปต้นหน้า) */
  function focusMark() {
    var a = document.activeElement;
    if (!a || !(body.contains(a) || foot.contains(a))) return null;
    var at = Array.prototype.filter.call(a.attributes, function (x) { return x.name.indexOf("data-") === 0; })[0];
    return at ? "[" + at.name + '="' + String(at.value).replace(/["\\]/g, "\\$&") + '"]' : "";
  }
  function refocus(sel) {
    if (sel == null) return;
    var el = sel && dock.querySelector(sel);
    (el && el.offsetParent ? el : dock).focus({ preventScroll: true });
  }

  function btn(cls, attrs, html) { return '<button type="button" class="' + cls + '" ' + attrs + ">" + html + "</button>"; }
  function row(attrs, badge, title, sub, extra) {
    return btn("t-row", attrs, badge + "<span>" + esc(title) + (sub ? "<small>" + sub + "</small>" : "") + "</span>" + (extra ? '<em>' + esc(extra) + "</em>" : ""));
  }
  function mute(t, cls) { return t ? '<p class="t-mute' + (cls ? " " + cls : "") + '">' + t + "</p>" : ""; }
  function dots() { return Array.prototype.filter.call(arguments, Boolean).join(" · "); }
  var PLUS = '<i class="t-in" aria-hidden="true">+</i>';
  function links(lat, lon, hdg) {
    var at = lat.toFixed(6) + "," + lon.toFixed(6);
    return '<div class="t-act"><a href="https://www.google.com/maps/search/?api=1&amp;query=' + at + '" target="_blank" rel="noopener">' + esc(T("googleMaps")) + "</a>" +
      (hdg === false ? "" : '<a href="https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=' + at + (hdg != null ? "&amp;heading=" + hdg : "") + '&amp;pitch=8&amp;fov=80" target="_blank" rel="noopener">Street View</a>') + "</div>";
  }
  function legend(i, name, text) { return '<svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true">' + KINDS[i][3] + "</svg><div><b>" + name + "</b> — " + text + "</div>"; }

  var VIEW = {
    home: function () {
      var approx = forks.filter(function (f) { return !f.real; }).length;
      return '<h2 class="t-m">' + esc(T("pageTitle")) + "</h2>" + mute(esc(T("subtitle"))) + mute(ico("triangle-alert") + " " + esc(T("disclaimer")), "t-warn") +
        row('data-starts=""', PLUS, T("startOrd"), esc(T("startOrdSub")) + " (" + D.entrances.length + " " + esc(T("rampsUnit")) + ")") +
        "<h3>" + esc(T("mostSeen")) + "</h3>" + mute(esc(T("mostSeenSub"))) +
        '<div class="t-chips">' + D.popularDests.map(function (d) {
          return btn("", 'data-w="' + esc(d.key) + '"', esc(d.th) + "<small>" + esc(d.en) + " · " + (dests[d.key] ? dests[d.key].hits.length : 0) + " " + esc(T("signsUnit")) + "</small>");
        }).join("") + "</div>" +
        "<h3>" + esc(T("tollRoads")) + "</h3>" +
        D.roads.map(function (r) { return row('data-r="' + r.id + '"', swatch(r.id), L(r.th, r.en), esc(dots(L2(r.th, r.en), r.km + (en() ? " km" : " กม.")))); }).join("") +
        '<div class="t-fw">' + btn("", 'data-fit="b"', esc(T("showBkk"))) + btn("", 'data-fit="a"', esc(T("showAll"))) + "</div>" +
        "<details><summary>" + esc(T("howWorks")) + '</summary><div class="t-key">' +
          legend(2, L("จุดทางแยกป้าย", "Toll split"), L("เลือกเลนซ้ายหรือขวาตามป้ายเหนือศีรษะ ระบบจะพาไปดูทางแยกถัดไปพร้อมคำนวณค่าผ่านทางสะสม", "Pick left or right at each gantry to see the next sign and toll.")) +
          legend(1, L("ทางขึ้นจากถนนทั่วไป", "Way in"), L("เลือกถนนที่คุณอยู่เพื่อจำลองการขับขึ้นทางด่วนตั้งแต่ด่านแรก", "Start from ordinary streets like Bang Na-Trat or Vibhavadi Rangsit.")) +
          legend(0, L("ทางลง / ทางออก", "Exit"), L("แตะเพื่อดูถนนที่เชื่อมต่อและด่านใกล้เคียง", "Tap to see the roads it joins and nearby plazas.")) +
          legend(3, L("ต่างระดับ / จุดตัดทางด่วน", "Interchange"), L("จุดเชื่อมระหว่างสายทางด่วนและมอเตอร์เวย์", "Connects two or more expressways or motorways.")) +
          legend(4, L("ด่านเก็บค่าผ่านทาง", "Toll plaza"), L("แตะเพื่อดูอัตราค่าผ่านทาง 3 ประเภทรถ (4 ล้อ / 6–10 ล้อ / >10 ล้อ)", "Tap to see 4-wheel, 6–10-wheel, and >10-wheel fares.")) +
        "</div>" + mute(L("ป้ายสีน้ำเงิน = เส้นทางบนทางพิเศษ (กทพ.) · ป้ายสีเขียว = ทางออกสู่ถนนทั่วไปหรือมอเตอร์เวย์ (กรมทางหลวง) · กดปุ่ม 'ปิดป้าย' เพื่อฝึกทายป้ายทางแยก",
          "Blue signs lead along expressways; green signs lead onto motorways or exits to ordinary roads. Use Cover to quiz yourself on the signs.")) + mute(esc(T("kbd")), "t-kbd") + "</details>" +
        "<details><summary>" + esc(T("howSure")) + "</summary>" + mute(esc(T("fareNote"))) +
          mute(L("จุดแยก ทางขึ้น-ลง และเส้นนำทาง จับกับแนวถนนจริงในข้อมูล OpenStreetMap (ODbL) ชุดเดียวกับทางยกระดับ 3 มิติของหน้านี้ · จุดแยกที่หาตำแหน่งจริงไม่พบ " + approx + " จุด ปักโดยประมาณและมีหมายเหตุกำกับ",
            "Splits, ramps and guide lines are matched to real roads in the same OpenStreetMap data (ODbL) as this page's 3D elevated roads. " + approx + " splits could not be matched; they are placed approximately and marked as such.")) + "</details>";
    },

    road: function (v) {
      var r = roads[v.id], list = D.stops.filter(function (s) { return s.r === r.id; });
      return btn("t-back", 'data-home=""', esc(T("allRoads"))) + '<div class="t-name">' + swatch(r.id) + "<h2>" + esc(L(r.th, r.en)) + "</h2></div>" + mute(esc(L2(r.th, r.en))) +
        mute("<b>" + esc(L(r.opTh, r.opEn)) + "</b> · " + esc(L(r.stageTh, r.stageEn))) +
        '<div class="t-box"><b>' + baht(r.fares[S.vehicle]) + '</b> <span class="t-mute">(' + esc(T("vShort")[S.vehicle]) + ")</span><small>" + esc(L(r.tollNoteTh, r.tollNoteEn)) + "</small></div>" +
        (r.starters && r.starters.length ? "<h3>" + esc(T("followTitle")) + "</h3>" + r.starters.map(function (s) {
          return row('data-f="' + s.fork + '"', swatch(r.id), L(s.labelTh, s.labelEn), esc(T("starterSub")));
        }).join("") : "") +
        "<h3>" + esc(T("stopsTitle")) + " (" + list.length + ")</h3>" +
        list.map(function (s) {
          return btn("t-row t-stop" + (s.type === "J" ? " J" : ""), 'style="--c:' + color(r.id) + '" data-s="' + s.id + '"', "<span>" + esc(L(s.th, s.en)) + "<small>" + esc(dots(L2(s.th, s.en), tx(s.dist))) + "</small></span>" +
            (s.exitNo ? '<i class="t-no' + (r.sign === "mw" ? " mw" : "") + '">' + esc(tx(s.exitNo)) + "</i>" : ""));
        }).join("");
    },

    stop: function (v) {
      var s = stops[v.id], r = roads[s.r], near = D.plazas.map(function (p) { return { p: p, d: apart(s, p) }; }).filter(function (o) { return o.d < 2.4; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 4);
      return btn("t-back", 'data-r="' + s.r + '"', "← " + esc(L(r.shortTh, r.shortEn))) + "<h2>" + esc(L(s.th, s.en)) + "</h2>" + mute(esc(dots(L2(s.th, s.en), tx(s.exitNo), tx(s.dist)))) +
        (s.connects || []).filter(function (c) { return roads[c]; }).map(function (c) {
          return btn("t-pill", 'style="background:' + color(c) + ";color:" + inkOn(color(c)) + '" data-r="' + c + '"', esc(L(roads[c].shortTh, roads[c].shortEn)));
        }).join("") +
        (s.roads && s.roads.length ? "<h3>" + esc(T("connected")) + "</h3>" + mute(esc(s.roads.map(tx).join(" · "))) : "") +
        (s.fork ? '<div class="t-fw">' + btn("t-main", 'data-f="' + s.fork + '"', esc(T("startFromHere")) + " →") + "</div>" : "") +
        (near.length ? "<h3>" + esc(T("plazasNearby")) + "</h3>" + near.map(function (o) { return plazaRow(o.p); }).join("") : "") + links(s.lat, s.lon);
    },

    fork: function (v) {
      var f = D.forks[v.id], r = roads[f.r], hist = S.trip ? S.trip.history : [], back = hist.length > 0;
      return '<div class="t-bar">' + btn("t-back", back ? 'data-prev=""' : 'data-r="' + f.r + '"', back ? esc(T("backToSplit")) : "← " + esc(L(r.shortTh, r.shortEn))) +
          (S.cover ? '<span class="t-quiz">' + ico("target") + " " + esc(T("quiz")) + " " + S.revealed + "</span>" : "") + "</div>" +
        "<h2>" + esc(T("splitTitle")) + "</h2>" + mute(esc(dots(L(r.th, r.en), L(f.dirTh, f.dirEn), L(f.nearTh, f.nearEn)))) + (f.real ? "" : mute(ico("map-pin") + " " + esc(T("approx")), "t-warn")) +
        tollBox(f) + (back ? mute(esc(T("followed")) + " " + hist.map(function (h) { return esc(names(D.forks[h.f][h.s], 2) || T(h.s === "L" ? "goLeft" : "goRight")); }).join(" → "), "t-trail") : "") +
        '<div class="t-gan">' + signCard(f, "L") + signCard(f, "R") + "</div>" + links(f.lat, f.lon, f.hdg) + mute(esc(T("guide")), "t-tiny");
    },

    exit: function (v) {
      var f = D.forks[v.f], b = f[v.s], x = b.exit, r = roads[f.r], p = exitAt(b);
      return btn("t-back", 'data-prev=""', esc(T("backToSplit"))) + '<br><span class="t-badge">' + esc(T("exitArrived")) + "</span><h2>" + esc(L(x.roadTh, x.roadEn)) + "</h2>" +
        mute(esc(dots(L2(x.roadTh, x.roadEn), L(x.dirTh, x.dirEn)))) + (p.real ? "" : mute(ico("map-pin") + " " + esc(T("approx")), "t-warn")) +
        (x.tipTh ? '<div class="t-box"><b>' + ico("lightbulb") + " " + esc(T("tip")) + "</b><small>" + esc(tx(x.tipTh)) + "</small></div>" : "") + tollBox(null) + links(p.lat, p.lon) +
        '<div class="t-fw">' + btn("", 'data-home=""', esc(T("allRoads"))) + btn("", 'data-r="' + r.id + '"', esc(L(r.shortTh, r.shortEn))) + "</div>";
    },

    starts: function () {
      return btn("t-back", 'data-home=""', esc(T("allRoads"))) + "<h2>" + esc(T("startOrd")) + "</h2>" + mute(esc(T("startOrdSub"))) +
        ords.map(function (g, i) { return row('data-ord="' + i + '"', PLUS, L(g.th, g.en), esc(L2(g.th, g.en)), g.list.length + " " + T("rampsUnit")); }).join("");
    },
    ord: function (v) {
      var g = ords[v.i];
      return btn("t-back", 'data-starts=""', esc(T("ordRoads"))) + "<h2>" + esc(L(g.th, g.en)) + "</h2>" + mute(esc(dots(L2(g.th, g.en), g.list.length + " " + T("rampsUnit")))) +
        g.list.map(function (e) {
          return row('data-e="' + e.id + '"', PLUS, dots(L(e.nearTh, e.nearEn), L(e.dirTh, e.dirEn)), "→ " + esc(dots(L(roads[e.toRoad].th, roads[e.toRoad].en), e.entryToll ? baht(fare(e.entryToll)) : T("ticket"))));
        }).join("");
    },

    dest: function (v) {
      var d = dests[v.key], by = {};
      d.hits.forEach(function (h) { (by[h.f.r] = by[h.f.r] || []).push(h); });
      return btn("t-back", 'data-home=""', esc(T("allRoads"))) + "<h2>" + esc(L(d.th, d.en)) + "</h2>" + mute(esc(dots(L2(d.th, d.en), d.hits.length + " " + T("signsFound")))) +
        Object.keys(by).map(function (id) {
          return "<h3>" + esc(L(roads[id].th, roads[id].en)) + "</h3>" + by[id].map(function (h) {
            var also = (h.f[h.s].w || []).filter(function (w) { return (w.key || w.th) !== v.key; }).map(function (w) { return L(w.th, w.en); }).join(", ");
            return row('data-f="' + h.f.id + '"', '<i class="t-sw" style="background:' + SIDE[h.s] + '"></i>', L(h.f.nearTh, h.f.nearEn) + " (" + L(h.f.dirTh, h.f.dirEn) + ")",
              "<b>" + esc(T(h.s === "L" ? "keepLeft" : "keepRight")) + "</b>" + (also ? " · " + esc(T("sameSign")) + " " + esc(also) : ""));
          }).join("");
        }).join("");
    },

    landmark: function (v) { var m = find(D.landmarks, v.id); return near(m, "★ " + L(m.th, m.en), dots(L2(m.th, m.en), L(m.catTh, m.catEn))); },
    place: function (v) { return near(v, L(v.th, v.en), dots(L2(v.th, v.en), v.sub)); },

    plaza: function (v) {
      var p = find(D.plazas, v.id), r = roads[p.r];
      return btn("t-back", 'data-r="' + p.r + '"', "← " + esc(L(r.shortTh, r.shortEn))) + "<h2>" + esc(L(p.th, p.en)) + "</h2>" + mute(esc(dots(L2(p.th, p.en), L(r.th, r.en)))) + mute(esc(tx(p.noteTh))) +
        "<h3>" + esc(T("rates")) + "</h3>" + p.fares.map(function (n, i) { return '<div class="t-pay"><b>' + baht(n) + "</b><div><strong>" + esc(T("vClass")[i]) + "</strong></div></div>"; }).join("") + links(p.lat, p.lon);
    },

    filter: function () {
      var some = Object.keys(S.roads).length, n = { x: 0, j: 0, e: 0, t: 0, p: 0, g: 0 };
      pins.forEach(function (p) { n[p.kind]++; });
      return '<div class="t-bar"><h2>' + esc(T("filterTitle")) + "</h2>" + btn("t-done", 'data-done=""', esc(T("done"))) + "</div>" +
        '<div class="t-seg">' + PRESETS.map(function (p) { return btn("", 'data-fp="' + p[0] + '" aria-pressed="' + (S.preset === p[0]) + '"', esc(L(p[1], p[2]))); }).join("") + "</div>" +
        "<h3>" + esc(T("secPoints")) + '</h3><div class="t-grid">' + KINDS.map(function (k) {
          return btn("", 'data-fl="' + k[0] + '" aria-pressed="' + S.f[k[0]] + '"', (k[3] ? '<svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">' + k[3] + "</svg>" : "") + "<span>" + esc(L(k[1], k[2])) +
            "<small>" + (n[k[0]] ? n[k[0]] + (en() ? " places" : " จุด") : esc(k[0] === "w" ? L("แสดงข้อความป้าย", "Show on map") : L("กรองป้ายที่ยืนยัน", "Verified signs"))) + "</small></span>");
        }).join("") + "</div><h3>" + esc(T("secRoads")) + "</h3>" + mute(esc(T(some ? "roadsSome" : "roadsAll"))) +
        '<div class="t-grid">' + D.roads.map(function (r) { return btn("t-pk", 'data-fr="' + r.id + '" aria-pressed="' + !!S.roads[r.id] + '"', swatch(r.id) + "<span>" + esc(L(r.shortTh, r.shortEn)) + "</span>"); }).join("") + "</div>";
    },

    search: function (v) {
      var q = v.q.toLowerCase(), out = [];
      function hit() { return Array.prototype.join.call(arguments, " ").toLowerCase().indexOf(q) >= 0; }
      function tag(bg, t, ink) { return '<i class="t-tag" style="background:' + bg + (ink ? ";color:" + ink : "") + '">' + t + "</i>"; }
      Object.keys(dests).forEach(function (k) { var d = dests[k]; if (hit(d.th, d.en)) out.push(row('data-w="' + esc(k) + '"', tag("#0b4ea2", "⇧"), L(d.th, d.en), esc(dots(L2(d.th, d.en), d.hits.length + " " + T("signsFound"))))); });
      D.roads.forEach(function (r) { if (hit(r.th, r.en, r.shortTh, r.shortEn)) out.push(row('data-r="' + r.id + '"', swatch(r.id), L(r.th, r.en), esc(L2(r.th, r.en)))); });
      D.landmarks.forEach(function (m) { if (hit(m.th, m.en, m.catTh)) out.push(row('data-lm="' + m.id + '"', tag("#7a3fa8", "★"), L(m.th, m.en), esc(dots(L2(m.th, m.en), L(m.catTh, m.catEn))))); });
      D.stops.forEach(function (s) { if (hit(s.th, s.en, s.dist, (s.roads || []).join(" "))) out.push(row('data-s="' + s.id + '"', swatch(s.r), L(s.th, s.en), esc(dots(L(roads[s.r].shortTh, roads[s.r].shortEn), tx(s.exitNo))))); });
      D.plazas.forEach(function (p) { if (hit(p.th, p.en)) out.push(row('data-pz="' + p.id + '"', tag("#ffcf33", "฿", "#17211f"), L(p.th, p.en), esc(dots(baht(p.fares[S.vehicle]), L(roads[p.r].shortTh, roads[p.r].shortEn))))); });
      places().forEach(function (p, i) { if (hit(p.th, p.en, p.code || "")) out.push(row('data-pl="' + i + '"', p.code ? tag(p.c, "", "#fff") : tag("#0089a9", ico("map-pin")), L(p.th, p.en) + (p.code ? " (" + p.code + ")" : ""), esc(dots(L2(p.th, p.en), p.sub)))); });
      return out.length ? out.slice(0, 40).join("") : '<p class="t-wait">' + esc(T("noResults")) + "</p>";
    }
  };

  /* สถานีรถไฟฟ้าและเขต กทม. จากข้อมูลที่หน้านี้โหลดไว้แล้ว — ค้นหาแล้วดูทางขึ้น-ลงใกล้ที่สุด */
  function places() {
    if (places.list) return places.list;
    var out = [];
    ((window.BKK_TRANSIT || {}).rawLines || []).forEach(function (l) {
      (l.stations || []).forEach(function (s) { out.push({ th: s.name, en: s.nameEn, code: s.code, lon: s.coords[0], lat: s.coords[1], c: l.color, sub: L(l.name, l.nameEn) }); });
    });
    ((window.BKK_GEOJSON || {}).features || []).forEach(function (f) {
      var p = f.properties, e = window.MDI18N && window.MDI18N.t && window.MDI18N.t(p.name);
      out.push({ th: "เขต" + p.name, en: e && e !== p.name ? e + " District" : "", lon: p.lon, lat: p.lat, sub: T("district") });
    });
    return places.list = out;
  }
  function near(o, title, sub) {
    function top(list, n) { return list.map(function (x) { return { x: x, d: apart(o, x) }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, n); }
    return btn("t-back", 'data-home=""', esc(T("allRoads"))) + "<h2>" + esc(title) + "</h2>" + mute(esc(sub)) + "<h3>" + esc(T("nearestExits")) + "</h3>" +
      top(D.stops, 5).map(function (i) { return row('data-s="' + i.x.id + '"', swatch(i.x.r), L(i.x.th, i.x.en), esc(L(roads[i.x.r].shortTh, roads[i.x.r].shortEn)), km(i.d)); }).join("") + "<h3>" + esc(T("nearestRamps")) + "</h3>" +
      top(D.entrances, 4).map(function (i) { var e = i.x, r = roads[e.toRoad]; return row('data-e="' + e.id + '"', PLUS, L(e.roadTh, e.roadEn), "→ " + esc(L(r.shortTh, r.shortEn) + " (" + L(e.nearTh, e.nearEn) + ")"), km(i.d)); }).join("") +
      mute(esc(T("straightNote"))) + links(o.lat, o.lon, false);
  }
  function plazaRow(p) {
    var s = T("vShort");
    return '<div class="t-pay"><b>' + baht(p.fares[S.vehicle]) + "</b><div><strong>" + esc(L(p.th, p.en)) + "<small>" + p.fares.map(function (n, i) { return esc(s[i]) + " " + baht(n); }).join(" / ") + "</small></strong>" + (p.noteTh ? "<p>" + esc(tx(p.noteTh)) + "</p>" : "") + "</div></div>";
  }
  function tollBox(f) {
    var list = tolls(), sum = list.reduce(function (a, t) { return a + fare(t); }, 0), l = f ? fare(f.L.toll) : 0, r = f ? fare(f.R.toll) : 0;
    var hint = l && r ? " · +" + baht(Math.min(l, r)) + (l === r ? "" : "–" + baht(Math.max(l, r))) : l ? " · " + T("goLeft") + " +" + baht(l) : r ? " · " + T("goRight") + " +" + baht(r) : "";
    return '<details class="t-toll"' + (tollOpen ? " open" : "") + "><summary><span>" + esc(T("tollSoFar")) + " <b>" + baht(sum) + "</b>" + esc(hint) + "</span><small>" + esc(T("vShort")[S.vehicle]) + "</small></summary>" +
      (list.length ? list.map(function (t) { return '<div class="t-pay"><b>' + baht(fare(t)) + "</b><div><strong>" + esc(L(t.plazaTh, t.plazaEn)) + "</strong><p>" + esc(tx(t.whyTh)) + "</p></div></div>"; }).join("") +
        '<div class="t-pay sum"><b>' + baht(sum) + "</b><div><strong>" + esc(T("tripSummary")) + "</strong></div></div>" : mute(esc(T("nothingYet")))) +
      '<div class="t-seg" role="group" aria-label="' + esc(T("vehicle")) + '">' + T("vClass").map(function (n, i) { return btn("", 'data-vc="' + i + '" aria-pressed="' + (S.vehicle === i) + '"', esc(n)); }).join("") + "</div>" + mute(esc(T("fareNote")), "t-tiny") + "</details>";
  }
  var ARROW = { L: '<path d="M17 38V26Q17 18 9 10"/><path d="M1 14L7 5L17 6"/>', R: '<path d="M17 38V26Q17 18 25 10"/><path d="M17 6L27 5L33 14"/>' };
  function covered(f, s) { return S.cover && !S.uncovered[f.id + "." + s]; }
  function sideSub(b) { return T(b.exit ? "wayOut" : "nextSplit") + " " + km(b.dist) + (fare(b.toll) > 0 ? " · " + baht(fare(b.toll)) : ""); }
  function signCard(f, s) {
    var b = f[s], amt = fare(b.toll), ok = b.conf === "v";
    var words = covered(f, s) ? btn("t-cover", 'data-u="' + s + '"', esc(T("uncoverQ")) + "<small>" + esc(T("uncoverTap")) + "</small>") :
      (b.ex ? '<span class="ex">' + esc(tx(b.ex)) + "</span>" : "") + (b.w || []).map(function (w) { return btn(w.badge || "", 'data-w="' + esc(w.key || w.th) + '"', esc(w.th) + "<small>" + esc(w.en) + "</small>"); }).join("");
    return '<section><div class="t-sg' + (b.sign === "mw" ? " mw" : "") + '" style="--k:' + SIDE[s] + '"><div><svg viewBox="0 0 34 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" aria-hidden="true">' + ARROW[s] + '</svg><div class="w">' + words + "</div></div></div>" +
      '<span class="t-conf"><i class="' + (ok ? "ok" : "") + '">' + (ok ? "✓" : "?") + "</i>" + esc(ok ? dots(T("verified"), tx(b.date)) : T("fromOsm")) + "</span>" +
      '<p class="t-fee">' + (amt > 0 ? "<b>+" + baht(amt) + "</b> " + esc(L(b.toll.plazaTh, b.toll.plazaEn)) : esc(b.toll && b.toll.plazaTh ? L(b.toll.plazaTh, b.toll.plazaEn) : T("noTollSide"))) + "</p></section>";
  }
  function footHtml(f) {
    var back = S.trip && S.trip.history.length;
    return btn("bk", (back ? 'data-prev=""' : 'data-r="' + f.r + '"') + ' aria-label="' + esc(T("back")) + '"', "←") + ["L", "R"].map(function (s) {
      return btn("", 'data-go="' + s + '" style="--k:' + SIDE[s] + '"', esc(T(s === "L" ? "goLeft" : "goRight")) + "<small>" + esc(sideSub(f[s])) + "</small>");
    }).join("");
  }

  /* ------------------------------------------------------------------ เปลี่ยนมุมมอง */
  function go(v, stay) {
    S.view = v;
    if (v.type !== "search" && v.type !== "filter" && qEl) qEl.value = "";
    if (v.type !== "fork" && v.type !== "exit" && v.type !== "filter" && v.type !== "search") S.trip = null;
    render();
    if (!stay) look(v);
  }
  function startFork(id, start) {
    S.trip = { start: start || null, history: [] };
    S.uncovered = {};
    go({ type: "fork", id: id });
  }
  function advance(s) {
    if (S.view.type !== "fork") return;
    var f = D.forks[S.view.id], b = f[s];
    if (!S.trip) S.trip = { start: null, history: [] };
    if (!b.next && !b.exit) return;
    S.trip.history.push({ f: f.id, s: s });
    go(b.next && D.forks[b.next] ? { type: "fork", id: b.next } : { type: "exit", f: f.id, s: s });
  }
  function stepBack() {
    var h = S.trip && S.trip.history.pop();
    if (h) go({ type: "fork", id: h.f });
    else if (S.view.type === "fork") go({ type: "road", id: D.forks[S.view.id].r });
    else go({ type: "home" });
  }
  function uncover(s) { S.uncovered[S.view.id + "." + s] = true; S.revealed++; render(); }
  function toggleCover() { S.cover = !S.cover; S.uncovered = {}; S.revealed = 0; render(); }
  function toggleFilter() {
    if (S.view.type === "filter") { S.view = S.prev || { type: "home" }; S.prev = null; }
    else { S.prev = S.view.type === "search" ? null : S.view; S.view = { type: "filter" }; }
    render();
  }

  var ACT = {
    home: function () { go({ type: "home" }); },
    starts: function () { go({ type: "starts" }, true); },
    ord: function (i) { go({ type: "ord", i: +i }, true); },
    r: function (id) { go({ type: "road", id: id }); },
    s: function (id) { go({ type: "stop", id: id }); },
    e: function (id) { startFork(entr[id].fork, id); },
    f: function (id) { startFork(id); },
    lm: function (id) { go({ type: "landmark", id: id }); },
    pz: function (id) { go({ type: "plaza", id: id }); },
    pl: function (i) { var p = places()[i]; go({ type: "place", th: p.th, en: p.en, lon: p.lon, lat: p.lat, sub: dots(p.code, p.sub) }); },
    w: function (k) { if (dests[k]) go({ type: "dest", key: k }); },
    go: advance, prev: stepBack, u: uncover,
    vc: function (i) { S.vehicle = +i; render(); },
    fit: function (a) { if (a === "a") fit([[99.55, 12.7], [102.02, 15.02]], 11); else look({ type: "home" }); },
    done: toggleFilter,
    fp: function (id) {
      S.preset = id;
      ["x", "e", "t", "j", "p"].forEach(function (k) { S.f[k] = id === "all" || id === k; });
      render();
    },
    fl: function (k) { S.f[k] = !S.f[k]; S.preset = "custom"; render(); },
    fr: function (id) { if (S.roads[id]) delete S.roads[id]; else S.roads[id] = 1; render(); },
    retry: function () { start(null); }
  };

  /* ------------------------------------------------------------------ กล้อง */
  /* ส่วนของแผนที่ที่แผงไม่บัง (px ของ canvas) */
  function room() {
    var W = map.getCanvas().clientWidth, H = map.getCanvas().clientHeight;
    if (docked() && window.matchMedia(SMALL).matches) return { l: dock.offsetWidth + 14, t: 14, r: W - 14, b: H - 14 };
    return docked() ? { l: dock.offsetWidth + 76, t: 24, r: W - 24, b: H - 24 } : { l: 14, t: 14, r: W - 14, b: H - Math.min(sheetH(snap), H * 0.62) - 12 };
  }
  /* MapLibre 5 ไม่มี retainPadding — padding ที่สั่งไว้ค้างอยู่กับแผนที่ จึงจัดกลางด้วย offset แล้วล้าง padding เป็น 0 เสมอ */
  function ease(lon, lat, zoom, bearing, at) {
    var F = room(), c = map.getCanvas(), flat = map.getZoom() >= 13 && map.getPitch() < 8;
    if (map.isMoving()) map.stop();
    map.easeTo({ center: [lon, lat], zoom: zoom, bearing: bearing || 0, pitch: zoom >= 13 && !flat ? TILT : 0, padding: { top: 0, right: 0, bottom: 0, left: 0 },
      offset: [(F.l + F.r - c.clientWidth) / 2, F.t + (F.b - F.t) * (at || 0.5) - c.clientHeight / 2], duration: 800 });
  }
  function fit(b, maxZoom) {
    var F = room(), c = map.getCanvas(), cam = map.cameraForBounds(b, { bearing: 0, padding: { top: F.t, left: F.l, right: c.clientWidth - F.r, bottom: c.clientHeight - F.b } });
    if (cam) ease((b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, Math.min(cam.zoom, maxZoom), 0);
  }
  function around(list) {
    var b = [[999, 99], [-999, -99]];
    list.forEach(function (p) { b[0][0] = Math.min(b[0][0], p[0]); b[0][1] = Math.min(b[0][1], p[1]); b[1][0] = Math.max(b[1][0], p[0]); b[1][1] = Math.max(b[1][1], p[1]); });
    return b;
  }
  function look(v) {
    var z = map.getZoom(), o;
    if (v.type === "home") ease(100.565, 13.755, 11.2);
    else if (v.type === "road") fit(around([].concat.apply([], roads[v.id].real.concat(roads[v.id].far))), 13.6);
    else if (v.type === "fork") {
      o = D.forks[v.id];
      ease(o.lon, o.lat, z < 13.8 ? 14.9 : Math.max(14.5, Math.min(15.6, z)), S.roadUp ? o.hdg : 0, S.roadUp ? 0.72 : 0.5);
    } else if (v.type === "exit") {
      o = exitAt(D.forks[v.f][v.s]);
      ease(o.lon, o.lat, 15.2, S.roadUp ? D.forks[v.f].hdg : 0);
    } else if (v.type === "dest") {
      o = dests[v.key].hits.map(function (h) { return [h.f.lon, h.f.lat]; });
      if (o.length > 1) fit(around(o), 13.2); else ease(o[0][0], o[0][1], 13.6);
    } else {
      o = { stop: stops[v.id], landmark: find(D.landmarks, v.id), plaza: find(D.plazas, v.id), place: v }[v.type];
      if (o) ease(o.lon, o.lat, v.type === "place" || v.type === "landmark" ? 13.8 : 15);        // สถานที่: เห็นทางขึ้น-ลงรอบ ๆ ด้วย
    }
  }

  /* ------------------------------------------------------------------ วาดทับแผนที่ */
  function touch() { rev++; if (map) map.triggerRepaint(); }
  function only() { return S.view.type === "road" ? [S.view.id] : Object.keys(S.roads); }      // สายที่แสดง · ว่าง = ทุกสาย
  function font(w, px) { return w + " " + px + 'px Jost,"Noto Sans Thai",system-ui,sans-serif'; }
  function box(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function disc(x, y, r, fill, line, lw) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; ctx.stroke(); } }
  function mark(t, x, y, px) { ctx.font = font(700, px); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, x, y + 0.5); }
  /* เส้นหลายจุด (null = ขาดช่วง เพราะอยู่หลังกล้อง) มีขอบเข้มรองพื้น */
  function stroke(pts, c, w) {
    var ctx = cvs[0].getContext("2d");
    ctx.lineJoin = ctx.lineCap = "round";
    [["rgba(8,14,24,.82)", w + 3.5], [c, w]].forEach(function (s) {
      var pen = false;
      ctx.beginPath();
      pts.forEach(function (p) { if (!p) pen = false; else if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; } });
      ctx.strokeStyle = s[0]; ctx.lineWidth = s[1]; ctx.stroke();
    });
  }
  /* หัวลูกศรเล็ก ๆ บนเส้นนำทาง บอกทิศที่รถวิ่ง */
  function chevrons(pts) {
    var left = 34, ctx = cvs[0].getContext("2d");
    ctx.strokeStyle = "rgba(8,14,24,.85)"; ctx.lineWidth = 2; ctx.lineJoin = ctx.lineCap = "round";
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      if (!a || !b) continue;
      var d = Math.hypot(b.x - a.x, b.y - a.y);
      if (d > 4000) continue;
      for (; left <= d; left += 46) {
        var t = left / d, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        ctx.beginPath(); ctx.moveTo(x - ux * 3 - uy * 2.6, y - uy * 3 + ux * 2.6); ctx.lineTo(x + ux * 1.5, y + uy * 1.5); ctx.lineTo(x - ux * 3 + uy * 2.6, y - uy * 3 - ux * 2.6); ctx.stroke();
      }
      left -= d;
    }
  }

  function draw() {
    if (!opened || !D) return;
    var W = map.getCanvas().clientWidth, HH = map.getCanvas().clientHeight, c = map.getCenter(),   // ขนาดของแผนที่เอง: ตอนย่อ-ขยายหน้าต่าง แผนที่ปรับตัวช้ากว่า CSS หนึ่งเฟรม
        z = map.getZoom(), pitch = map.getPitch();
    var key = [c.lng, c.lat, z, pitch, map.getBearing(), W, HH, rev].join();
    if (key === lastKey) return;
    lastKey = key;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.forEach(function (cv) {
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(HH * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr); }
      ctx = cv.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, HH);
    });
    targets = []; signs = []; lines = []; note = null;

    // ฉาก 3 มิติเพิ่งวาดเฟรมนี้ = ใช้เมทริกซ์ของฉากได้ (ยกตามความสูงทาง) · ไม่ได้วาด (ซูมไกล/นอกพื้นที่/โหลดไม่ได้) = พิกัดพื้นราบ
    var H3 = window.BKK_3D, mid = map.project(c), q = H3 && H3.toLocal(c.lng, c.lat), m = q && z >= H3.minZoom && H3.project(q.x, q.y, 0);
    var solid = !!(m && Math.hypot(m.x - mid.x, m.y - mid.y) < 3), far = solid ? m.d * 2.1 : 0, seen = !solid && pitch > 1 ? map.getBounds() : null;
    function pt(o) {
      if (solid) { var p = H3.project(o.x, o.y, o.z); return p && p.d < far ? p : null; }
      return seen && !seen.contains([o.lon, o.lat]) ? null : map.project([o.lon, o.lat]);
    }
    function onScreen(p, m) { return p && p.x > -m && p.y > -m && p.x < W + m && p.y < HH + m; }
    function path(list) { return list.map(pt); }

    var act = only(), v = S.view, f = S.f, up = v.type === "fork" || v.type === "exit" ? D.forks[v.id || v.f] : null;
    function vis(id) { return !act.length || act.indexOf(id) >= 0; }

    // 1) แนวสาย: ซูมไกลกว่าที่ฉาก 3 มิติวาดได้ = วาดเอง · ช่วงนอกพื้นที่ข้อมูล 3 มิติวาดทุกซูม
    D.roads.forEach(function (r) {
      if (!vis(r.id)) return;
      (z < 11 ? r.real.concat(r.far) : r.far).forEach(function (p) {
        var s = p.map(function (c) { return seen && !seen.contains(c) ? null : map.project(c); });
        stroke(s, color(r.id), z < 9.5 ? 2.6 : 3.6);
        lines.push({ pts: s, id: r.id });
      });
    });

    // 2) หมุด (เปิดชนิดเดียว = เห็นตั้งแต่ซูมไกลขึ้น)
    var kinds = ["x", "e", "t", "j", "p"].filter(function (k) { return f[k]; }).length, minZ = kinds === 1 ? 9.5 : 11.4;
    var from = { g: 11.2, p: minZ, e: minZ, j: minZ - 0.6, x: minZ - 0.6, t: minZ - 0.5 };
    var sel = v.type === "stop" ? stops[v.id] : v.type === "plaza" ? find(D.plazas, v.id) : v.type === "landmark" ? find(D.landmarks, v.id) : null;      // จุดที่เปิดรายละเอียดอยู่: เห็นเสมอแม้ปิดชนิดนั้นในตัวกรอง
    pins.forEach(function (p) {
      if (p.d !== sel && (!f[p.kind] || z < from[p.kind] || p.road && !vis(p.road))) return;
      if (p.kind === "t" && f.c && p.d.L.conf !== "v" && p.d.R.conf !== "v") return;
      if (up && p.d === up) return;
      var s = pt(p);
      if (!onScreen(s, 20)) return;
      var x = s.x, y = s.y;
      if (p.d === sel) { disc(x, y, 16, "rgba(0,137,169,.3)", "#fff", 5); disc(x, y, 16, "rgba(0,0,0,0)", "#0089a9", 2.4); }
      if (p.kind === "g") { disc(x, y, 9, "#7a3fa8", "#fff", 1.6); mark("★", x, y, 11); }
      else if (p.kind === "p") { ctx.fillStyle = "#ffcf33"; ctx.strokeStyle = "#17211f"; ctx.lineWidth = 1.8; ctx.fillRect(x - 5.5, y - 5.5, 11, 11); ctx.strokeRect(x - 5.5, y - 5.5, 11, 11); }
      else if (p.kind === "e") { disc(x, y, 8, "#0b8f4d", "#fff", 1.5); mark("+", x, y, 14); }
      else if (p.kind === "j") { box(x - 6, y - 6, 12, 12, 3); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = color(p.road); ctx.lineWidth = 2.6; ctx.stroke(); }
      else if (p.kind === "x") disc(x, y, 6, "#d7263d", "#fff", 1.6);
      else disc(x, y, 6.5, "#0b4ea2", "#fff", 2);
      targets.push({ x: x, y: y, r: p.kind === "t" ? 15 : 13, kind: p.kind, d: p.d });
    });

    // 3) ป้ายชื่อสายตอนซูมไกล (ซูมใกล้กว่านี้ bkk-elevated-lines.js ติดป้ายชื่อสายให้แล้ว)
    if (z < 11) D.roads.forEach(function (r) {
      if (!vis(r.id)) return;
      var s = map.project(r.labelAt), t = L(r.shortTh, r.shortEn), bg = color(r.id);
      if (!onScreen(s, 30)) return;
      ctx.font = font(700, 12);
      var w = ctx.measureText(t).width + 18;
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 6; box(s.x - w / 2, s.y - 12, w, 24, 12); ctx.fillStyle = bg; ctx.fill(); ctx.restore();
      ctx.fillStyle = inkOn(bg); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, s.x, s.y + 0.5);
      targets.push({ x: s.x, y: s.y, r: 14, w: w / 2, kind: "road", d: r });
    });

    // 4) ปลายทางที่เลือก: เส้นฝั่งที่ชี้ไป + จุดเหลือง + ป้าย (ไม่ให้ป้ายซ้อนกัน)
    var F = room(), put = [];
    if (v.type === "dest") {
      dests[v.key].hits.forEach(function (h) { if (z > 10.5) stroke(path(guide(h.f)[h.s]), SIDE.L, 4.5); });
      dests[v.key].hits.forEach(function (h) {
        var s = pt(pinOf(h.f));
        if (!onScreen(s, 0)) return;
        disc(s.x, s.y, 7.5, "#ffcf33", "#17211f", 2);
        targets.push({ x: s.x, y: s.y, r: 16, kind: "t", d: h.f });
        if (!f.w || s.x <= F.l) return;
        var b = layout(h.f[h.s], false, 210), bx = Math.max(F.l, Math.min(F.r - b.w, s.x - b.w / 2)), by = s.y - b.h - 16;
        if (by > F.t && !put.some(function (o) { return bx < o.x + o.b.w + 6 && o.x < bx + b.w + 6 && by < o.y + o.b.h + 6 && o.y < by + b.h + 6; })) put.push({ x: bx, y: by, b: b, h: h });
      });
      put.forEach(function (o) {                   // วาดหลังจุดทั้งหมด จุดจะได้ไม่ทับตัวหนังสือบนป้าย · กดที่ป้าย = กดที่จุดแยก
        sign(o.b, o.x, o.y, o.h.f[o.h.s], o.h.s, false);
        targets.push({ x: o.x + o.b.w / 2, y: o.y + o.b.h / 2, w: o.b.w / 2, r: o.b.h / 2, kind: "t", d: o.h.f });
      });
    }
    if (v.type === "place") { var pl = q && H3.toLocal(v.lon, v.lat), ps = pt({ lon: v.lon, lat: v.lat, x: pl ? pl.x : 0, y: pl ? pl.y : 0, z: 0 }); if (ps) { disc(ps.x, ps.y, 10, "rgba(0,137,169,.3)"); disc(ps.x, ps.y, 6, "#0089a9", "#fff", 2.2); } }

    // 5) ทางแยกที่กำลังขับ: เส้นนำทางสองฝั่ง วงแหวนจุดลง ลูกศรรถ และป้ายสองฝั่ง
    if (up) {
      var g = guide(up), pick = v.type === "exit" ? [v.s] : ["L", "R"], me = pt(pinOf(up));
      stroke(path(g.B), "#fff", 5);
      pick.forEach(function (s) { var p = path(g[s]); stroke(p, SIDE[s], 6.5); chevrons(p); });
      pick.forEach(function (s) {
        var b = up[s];
        if (!b.exit || v.type === "fork" && !b.known) return;
        var e = exitAt(b), l = g[s].length && e.real ? g[s][g[s].length - 1] : null, w = H3 ? H3.toLocal(e.lon, e.lat) : { x: 0, y: 0 }, p = pt(l || { lon: e.lon, lat: e.lat, x: w.x, y: w.y, z: 0 });
        if (p) { disc(p.x, p.y, 9, "#fff", "#d7263d", 4); disc(p.x, p.y, 2.6, "#d7263d"); }
      });
      if (me && v.type === "fork") {
        var ah = pt(ahead(up)), a = ah ? Math.atan2(ah.x - me.x, me.y - ah.y) : (up.hdg - map.getBearing()) * Math.PI / 180;
        ctx.save(); ctx.translate(me.x, me.y); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(11, 11); ctx.lineTo(0, 5); ctx.lineTo(-11, 11); ctx.closePath();
        ctx.fillStyle = "#e11d48"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
        if (f.w && onScreen(me, 0) && me.x > F.l - 60 && me.y < F.b + 40) {
          var flip = Math.cos(a) < 0, max = Math.min(210, (F.r - F.l) / 2 - 24);                  // รถวิ่งลงล่างจอ = ซ้ายของคนขับอยู่ขวาของจอ
          ["L", "R"].forEach(function (s) {
            var cov = covered(up, s), b = layout(up[s], cov, max), left = (s === "L") !== flip;
            var x = left ? Math.max(F.l, me.x - 34 - b.w) : Math.min(F.r - b.w, me.x + 34), y = Math.max(F.t, Math.min(F.b - b.h, me.y - b.h + 26));
            ctx.beginPath(); ctx.moveTo(me.x, me.y); ctx.lineTo(left ? x + b.w - 4 : x + 4, y + b.h - 18); ctx.strokeStyle = SIDE[s]; ctx.lineWidth = 2; ctx.stroke();
            sign(b, x, y, up[s], s, cov);
            signs.push({ x: x, y: y, w: b.w, h: b.h, s: s, cov: cov });
          });
        }
      }
    }

    // 6) ชื่อของจุดที่เลือก และของหมุดที่ชี้อยู่
    [sel, hover].forEach(function (d, i) {
      var hv = d && !(i && d === sel) && targets.filter(function (t) { return t.d === d; })[0], name = hv && title(hv);
      if (!name) return;
      ctx.font = font(600, 12);
      var tw = Math.min(300, ctx.measureText(name).width + 18), nx = Math.max(F.l - 56, Math.min(W - tw - 8, hv.x - tw / 2)), ny = hv.y > 44 ? hv.y - 40 : hv.y + 16;
      if (!i) note = { x: nx, y: ny, w: tw, h: 24 };
      box(nx, ny, tw, 24, 7); ctx.fillStyle = "rgba(9,15,25,.92)"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(name, nx + tw / 2, ny + 12.5, tw - 12);
    });
  }
  function pinOf(f) { return f.pin || (f.pin = pins.filter(function (p) { return p.d === f; })[0]); }
  /* จุดข้างหน้ารถ ~60 ม. ตามทิศที่วิ่ง — ใช้หามุมของลูกศรบนจอ (รวมมุมเอียงกล้องแล้ว) */
  function ahead(f) {
    var p = pinOf(f), a = f.hdg * Math.PI / 180;
    return { x: p.x + Math.sin(a) * 60, y: p.y + Math.cos(a) * 60, z: p.z, lon: p.lon + Math.sin(a) * 60 / 108000, lat: p.lat + Math.cos(a) * 60 / 111000 };
  }
  function title(t) {
    var d = t.d;
    if (t.kind === "t") return L(d.nearTh, d.nearEn) + " (" + L(d.dirTh, d.dirEn) + ")";
    if (t.kind === "e") return dots(L(d.roadTh, d.roadEn), L(d.nearTh, d.nearEn));
    return t.kind === "road" ? "" : L(d.th, d.en);
  }

  /* ป้ายทางด่วนบนแผนที่ */
  function layout(b, cov, max) {
    var l = [], w = 0, h = 17;
    if (cov) l.push([T("uncoverQ"), 700, 13], [T("uncoverTap"), 400, 11]);
    else {
      if (b.ex) l.push([tx(b.ex), 700, 11]);
      (b.w || []).slice(0, 3).forEach(function (x) { l.push([x.th, 700, 13.5]); if (x.en) l.push([x.en, 400, 11]); });
    }
    l.forEach(function (t) { ctx.font = font(t[1], t[2]); w = Math.max(w, ctx.measureText(t[0]).width); h += t[2] + 4; });
    return { l: l, w: Math.max(96, Math.min(max, w + 26)), h: h };
  }
  function sign(b, x, y, br, s, cov) {
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    box(x, y, b.w, b.h, 8); ctx.fillStyle = br.sign === "mw" ? "#006a4d" : "#0b4ea2"; ctx.fill(); ctx.restore();
    box(x + 2.5, y + 2.5, b.w - 5, b.h - 5, 6); ctx.strokeStyle = cov ? "rgba(255,255,255,.75)" : "#fff"; ctx.lineWidth = 1.6;
    if (cov) ctx.setLineDash([4, 3]);
    ctx.stroke(); ctx.setLineDash([]);
    box(x + 10, y - 2, b.w - 20, 5, 2.5); ctx.fillStyle = SIDE[s]; ctx.fill();
    var cy = y + 10;
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    b.l.forEach(function (t) { ctx.font = font(t[1], t[2]); ctx.globalAlpha = t[1] === 400 ? 0.9 : 1; ctx.fillText(t[0], x + b.w / 2, cy, b.w - 18); cy += t[2] + 4; });
    ctx.globalAlpha = 1;
    if (!cov) { disc(x + b.w - 3, y + 4, 8, br.conf === "v" ? "#148a4e" : "#8a5a00", "#fff", 1.5); mark(br.conf === "v" ? "✓" : "?", x + b.w - 3, y + 4, 10); }
  }

  /* ------------------------------------------------------------------ แตะ/ชี้บนแผนที่ — ดักก่อนถึงแผนที่ เฉพาะตอนโดนของเรา */
  function hit(e) {
    var bare = e.target === map.getCanvas();                                                       // หมุด DOM ของหน้าอยู่ใต้ป้ายและหมุดของเรา → ของเราได้คลิกก่อน
    if (!opened || !D || !bare && !(e.target.closest && e.target.closest("#pinContainer,#poiContainer,.maplibregl-marker"))) return null;
    if (window.BKK_ZONING && window.BKK_ZONING.picking && window.BKK_ZONING.picking()) return null;
    var r = map.getCanvas().getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = 1e9;
    var s = signs.filter(function (b) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; })[0];
    if (s) return { kind: "sign", s: s.s, cov: s.cov };
    for (var i = targets.length - 1; i >= 0; i--) {
      var t = targets[i], d = t.w ? (Math.abs(x - t.x) <= t.w && Math.abs(y - t.y) <= t.r ? 0 : 1e9) : Math.hypot(x - t.x, y - t.y);
      if (d <= t.r && d < bd) { bd = d; best = t; }
    }
    if (best || !bare) return best;
    lines.forEach(function (l) {
      for (var i = 1; i < l.pts.length; i++) {
        var a = l.pts[i - 1], b = l.pts[i];
        if (!a || !b) continue;
        var dx = b.x - a.x, dy = b.y - a.y, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))), dd = Math.hypot(x - a.x - dx * u, y - a.y - dy * u);
        if (dd < 8 && dd < bd) { bd = dd; best = { kind: "road", d: roads[l.id] }; }
      }
    });
    return best;
  }
  function press(t) {
    if (t.kind === "sign") { if (t.cov) uncover(t.s); else advance(t.s); }
    else ACT[{ t: "f", e: "e", g: "lm", p: "pz", road: "r" }[t.kind] || "s"](t.d.id);
  }
  function bindMap() {
    stage.addEventListener("pointerdown", function (e) { downAt = { x: e.clientX, y: e.clientY }; }, true);
    stage.addEventListener("click", function (e) {
      if (!opened || downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
      var t = hit(e);
      if (t) { e.stopPropagation(); press(t); }
    }, true);
    stage.addEventListener("pointermove", function (e) {
      if (!opened || e.buttons || e.pointerType === "touch" || map.isMoving()) return;
      var t = hit(e), d = t && t.kind !== "sign" ? t.d : null;
      stage.classList.toggle("toll-hot", !!t);
      if (d !== hover) { hover = d; touch(); }
    }, { capture: true, passive: true });
  }

  /* ------------------------------------------------------------------ แผง */
  function sheetH(s) {
    if (s !== "low") return Math.round(stage.clientHeight * SNAPS[s]);
    return Array.prototype.reduce.call(dock.children, function (h, c) { return c === body ? h : h + c.offsetHeight; }, 1);      // เหลือแค่แถบบนกับปุ่มไปซ้าย/ขวา (ถ้ามี)
  }
  function setSnap(s) {
    snap = s;
    dock.setAttribute("data-snap", s);
    dock.style.height = docked() ? "" : sheetH(s) + "px";
  }
  function build() {
    if (dock) return;
    injectCSS();
    cvs = ["tollLines", "tollCanvas"].map(function (id) { var c = document.createElement("canvas"); c.id = id; c.setAttribute("translate", "no"); return c; });
    dock = document.createElement("aside");
    dock.id = "tollDock";
    dock.className = "notranslate";
    dock.tabIndex = -1;
    dock.setAttribute("translate", "no");
    dock.setAttribute("aria-label", T("title"));
    function tool(k, icon, label, tip) { return btn("t-tool", 'data-tool="' + k + '" aria-pressed="false" title="' + esc(tip) + '" aria-label="' + esc(label) + '"', icon + "<span>" + esc(label) + "</span>"); }
    dock.innerHTML = btn("t-grab", 'aria-label="' + esc(T("grab")) + '"', "") +
      '<div class="t-top">' + btn("t-title", 'data-home=""', ico("signpost") + "<b>" + esc(T("title")) + "</b>") +
        '<input class="t-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + esc(T("searchPh")) + '" aria-label="' + esc(T("search")) + '">' + btn("t-cancel", 'data-tool="cancel"', esc(T("cancel"))) +
        tool("cover", '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 10q8-9 16 0q-8 9-16 0Z"/><path d="M3 17L17 3"/></svg>', T("cover"), T("coverTip")) +
        tool("up", '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1L14 10H6Z" fill="#d7263d"/><path d="M10 19L6 10H14Z" fill="currentColor" opacity=".5"/></svg>', T("roadUp"), T("upTip")) +
        tool("filter", '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 2h14L9.6 8.6V14l-3.2-1.8V8.6Z" fill="currentColor"/></svg>', T("filter"), T("filterTitle")) +
        btn("t-x", 'data-tool="close" title="' + esc(T("close")) + '" aria-label="' + esc(T("close")) + '"', "×") +
      '</div><div class="t-body"></div><div class="t-foot"></div>';
    map.getCanvas().after(cvs[0]);
    stage.appendChild(cvs[1]);
    stage.appendChild(dock);
    body = $(".t-body", dock); foot = $(".t-foot", dock); qEl = $(".t-q", dock);

    dock.addEventListener("click", function (e) {
      var b = e.target.closest("button"), t = b && b.getAttribute("data-tool");
      if (!b) return;
      if (t === "close") return close();
      if (!D && !b.hasAttribute("data-retry")) return;
      if (t === "cover") return toggleCover();
      if (t === "filter") return toggleFilter();
      if (t === "cancel") { qEl.blur(); return go({ type: "home" }, true); }
      if (t === "up") { S.roadUp = !S.roadUp; render(); if (S.view.type === "fork" || S.view.type === "exit") look(S.view); return; }
      var a = Array.prototype.filter.call(b.attributes, function (x) { return x.name.indexOf("data-") === 0 && ACT[x.name.slice(5)]; })[0];
      if (a) ACT[a.name.slice(5)](a.value);
    });
    body.addEventListener("toggle", function (e) { if (e.target.classList.contains("t-toll")) tollOpen = e.target.open; }, true);
    qEl.addEventListener("input", function () {
      var q = qEl.value.trim();
      if (!D) return;
      if (q) go({ type: "search", q: q }, true); else if (S.view.type === "search") go({ type: "home" }, true);
    });
    qEl.addEventListener("focus", function () { if (!docked() && snap !== "tall" && snap !== "find") setSnap("find"); });
    dragSheet($(".t-grab", dock));
    bindMap();
  }
  /* มือถือ: ลากขอบบนแผ่น หรือแตะเพื่อสลับความสูง */
  function dragSheet(g) {
    var y0 = 0, h0 = 0, on = false, moved = false, order = ["low", "def", "mid", "tall"];
    g.addEventListener("pointerdown", function (e) { on = true; moved = false; y0 = e.clientY; h0 = dock.offsetHeight; dock.classList.add("drag"); g.setPointerCapture(e.pointerId); });
    g.addEventListener("pointermove", function (e) {
      if (!on) return;
      if (Math.abs(e.clientY - y0) > 4) moved = true;
      dock.style.height = Math.max(70, Math.min(stage.clientHeight, h0 + y0 - e.clientY)) + "px";
    });
    function end() {
      if (!on) return;
      on = false;
      dock.classList.remove("drag");
      var h = dock.offsetHeight;
      setSnap(moved ? order.slice().sort(function (a, b) { return Math.abs(sheetH(a) - h) - Math.abs(sheetH(b) - h); })[0] : order[(order.indexOf(snap) + 1) % 4]);
      touch();
    }
    g.addEventListener("pointerup", end);
    g.addEventListener("pointercancel", end);
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSnap(order[(order.indexOf(snap) + 1) % 4]); touch(); } });
  }

  /* ปุ่มลอยของทั้งเว็บที่อยู่ใต้แผง: ปุ่มเพลงเลื่อนไปขวาแผงชั่วคราว · ปุ่มแจ้งข้อมูลผิดซ่อนไว้ (ปกติอยู่หลังปุ่มเพลงในหน้านี้)
     ใช้ margin ไม่ใช่ transform (การ์ดเพลงเป็น fixed ข้างใน) และไม่แตะตำแหน่งที่ผู้ใช้ลากไว้ */
  var BGM = "#cyber-bgm-slot", REP = ["#md-rep-fab", "#md-rep-min"];
  function under(el) {
    var o = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    return r.width && r.bottom > o.top && r.left < o.left + dock.offsetWidth + 8 && Math.round(o.left + dock.offsetWidth + 16 - r.left);
  }
  function dodge() {
    var bgm = $(BGM), on = opened && docked();
    undodge();
    if (bgm && on && under(bgm)) bgm.style.marginLeft = under(bgm) + "px";
    REP.forEach(function (s) { var el = $(s); if (el && on && under(el)) el.style.visibility = "hidden"; });
  }
  function undodge() {
    if ($(BGM)) $(BGM).style.marginLeft = "";
    REP.forEach(function (s) { if ($(s)) $(s).style.visibility = ""; });
  }
  /* ลากปุ่มเพลงระหว่างที่ถูกเลื่อนอยู่: แปลงระยะเลื่อนเป็นตำแหน่งจริงก่อน ปุ่มจะได้ไม่กระโดด · ปล่อยแล้วค่อยหลบใหม่ */
  function dragFloat(e) {
    var el = opened && e.target.closest && e.target.closest(BGM);
    if (!el || !el.style.marginLeft) return;
    var r = el.getBoundingClientRect(), old = { left: el.style.left, right: el.style.right, m: el.style.marginLeft };
    el.style.left = r.left + "px"; el.style.right = "auto"; el.style.marginLeft = "";
    window.addEventListener("pointerup", function up() {
      window.removeEventListener("pointerup", up, true);
      var n = el.getBoundingClientRect();
      if (Math.abs(n.left - r.left) + Math.abs(n.top - r.top) < 2) { el.style.left = old.left; el.style.right = old.right; el.style.marginLeft = old.m; }
      else setTimeout(dodge, 420);
    }, true);
  }
  /* แผงกว้างกินที่ฝั่งซ้าย → ปุ่มมุมล่างซ้ายของหน้าคำนวณตำแหน่งใหม่ */
  function settle() {
    var ga = $("#btnGettingAround");
    ga.style.transition = "none";              // ปุ่มนี้มี transition:all — ไม่ปิดก่อนจะวัดได้ตำแหน่งเก่า
    if (window.BKK_BLDG_LEGEND) window.BKK_BLDG_LEGEND.place();
    ga.style.transition = "";
    dodge();
  }

  /* ------------------------------------------------------------------ ชั้นทางยกระดับ 3 มิติ */
  function hold() {
    var E = window.BKK_ELEVATED3D, LN = E && E.lines && E.lines();
    if (LN && LN.hold && opened) LN.hold(true, only().map(function (id) { return LINE[id] || id; }));
  }
  function showDecks() {
    var E = window.BKK_ELEVATED3D;
    if (!E || !E.hold) return;
    E.hold(true).then(function () {
      if (!opened) return;
      if (!deck) { deck = buildDeck(); raise(); }
      hold();
    }).catch(function (e) { console.warn("bkk-toll: ไม่มีทางยกระดับ 3 มิติ ใช้พิกัดพื้นราบ", e); });
  }

  /* ------------------------------------------------------------------ เปิด/ปิด */
  function save() {
    var v = S.view, h = "#toll" + (v.type === "road" ? "&road=" + v.id : v.type === "fork" ? "&fork=" + v.id : "");
    try { sessionStorage.setItem(SS_KEY, JSON.stringify(S)); } catch (e) { }
    if (location.hash !== h) try { history.replaceState(history.state, "", h); } catch (e) { }
  }
  /* สลับภาษา = โหลดหน้าใหม่ด้วยแฮชเดิม → เปิดต่อจากที่ค้างไว้ (ทริป รถ ตัวกรอง) ถ้าแฮชยังเป็นมุมมองเดิม */
  function resume(want) {
    var s = null;
    try { s = JSON.parse(sessionStorage.getItem(SS_KEY)); } catch (e) { }
    if (!s || !s.view || !VIEW[s.view.type]) return false;
    var id = s.view.type === "road" || s.view.type === "fork" ? s.view.type + s.view.id : "";
    if (id !== (want.fork ? "fork" + want.fork : want.road ? "road" + want.road : "")) return false;
    var base = fresh();
    Object.keys(base).forEach(function (k) { if (s[k] !== undefined) base[k] = s[k]; });
    S = base;
    if (S.view.type === "search" || S.view.type === "filter") S.view = S.prev || { type: "home" };
    return true;
  }
  function byLine(key) { return D.roads.filter(function (r) { return (LINE[r.id] || r.id) === key; })[0]; }
  function start(want) {
    if (!D) render();
    load().then(function () {
      if (!opened) return;
      if (want && want.line && byLine(want.line)) want.road = byLine(want.line).id;
      if (want && want.resume && resume(want)) { render(); look(S.view); }
      else if (want && want.fork && D.forks[want.fork]) startFork(want.fork);
      else if (want && roads[want.road]) go({ type: "road", id: want.road });
      else go({ type: "home" });
    }).catch(function (e) {
      console.warn("bkk-toll:", e);
      if (opened && !D) body.innerHTML = '<p class="t-wait">' + esc(T("failed")) + '</p><div class="t-fw">' + btn("t-main", 'data-retry=""', esc(T("retry"))) + "</div>";
    });
  }
  /* want = { road, fork, line (รหัสสายใน bkk-ramps-data.js), resume } · ไม่ระบุสาย = หน้าแรกของแผง หรือถ้าเปิดอยู่แล้ว = ค้างที่เดิม */
  function open(want) {
    want = want || {};
    if (!map) return;
    if (opened && !want.road && !want.fork && !want.line) { if (snap === "low") setSnap("def"); return; }
    build();
    if (!opened) {
      var m3 = $("#btnMode3D");
      if (m3 && !m3.classList.contains("active")) m3.click();       // โหมดแผนที่สี 50 เขตไม่มีถนน 3 มิติ
      opened = true;
      lastFocus = document.activeElement;
      ["#elvCard .elv-x", "#bldgLegend.open .bl-x", "#transitDrawer.open #closeDrawer"].forEach(function (s) { var x = $(s); if (x && x.offsetParent) x.click(); });
      stage.classList.add("toll-open");
      setSnap("def");
      settle();
      dock.focus({ preventScroll: true });
      showDecks();
    }
    start(want);
  }
  function close() {
    if (!opened) return;
    var E = window.BKK_ELEVATED3D, LN = E && E.lines && E.lines();
    opened = false;
    hover = null;
    stage.classList.remove("toll-open", "toll-hot");
    lastKey = "";
    if (LN && LN.hold) LN.hold(false);
    if (E && E.hold) E.hold(false);
    settle();
    try { sessionStorage.removeItem(SS_KEY); history.replaceState(history.state, "", location.pathname + location.search); } catch (e) { }
    if (lastFocus && lastFocus.offsetParent) lastFocus.focus({ preventScroll: true });
  }
  function fromHash(first) {
    var h = location.hash;
    if (!/^#toll(&|$)/.test(h)) return;
    var r = /[&]road=([a-z0-9]+)/i.exec(h), f = /[&]fork=([a-z0-9_]+)/i.exec(h);
    var nav = performance.getEntriesByType("navigation")[0];       // โหลดซ้ำ (เช่น สลับภาษา) หรือกดย้อนกลับ = ค้างจุดเดิม · มาจากลิงก์ = เริ่มตามลิงก์
    open({ road: r && r[1], fork: f && f[1], resume: first === true && !!nav && nav.type !== "navigate" });
  }
  function keys(e) {
    if (!opened || !D || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, k = e.key, fork = S.view.type === "fork";
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) {
      if (a !== qEl || k !== "Escape") return;
      qEl.blur();
      go({ type: "home" }, true);
    } else if (k === "/") qEl.focus();
    else if (k === "ArrowLeft" && fork) advance("L");
    else if (k === "ArrowRight" && fork) advance("R");
    else if (k === "Backspace" && (fork || S.view.type === "exit")) stepBack();
    else if (k === "c" || k === "C" || k === "แ") toggleCover();
    else if (k === "Escape" && !$(".stage > .open:is(.project-drawer,#dcxPanel,#znxPanel), #natSheet.open, #brandCard, #md-src-modal:not([hidden]), #md-rep-overlay:not([hidden])")) { if (S.view.type === "home") close(); else go({ type: "home" }); }
    else return;
    e.preventDefault();
    e.stopPropagation();
  }

  function mount(m) {
    map = m;
    touch();                                   // สลับธีม = style ใหม่ สีสายบน canvas เปลี่ยนตาม
    if (opened) { render(); showDecks(); }
    if (mounted) return;
    mounted = true;
    stage = $(".stage");
    map.on("render", draw);
    document.addEventListener("keydown", keys, true);
    document.addEventListener("pointerdown", dragFloat, true);
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("resize", function () { if (opened) { undodge(); setSnap(snap); touch(); setTimeout(dodge, 0); } }, true);   // ปุ่มลอยวัดตำแหน่งจริงของตัวเองก่อน แล้วค่อยหลบ
    var m2 = $("#btnMode2D");
    if (m2) m2.addEventListener("click", close);
    fromHash(true);
  }

  /* ------------------------------------------------------------------ หน้าตา */
  function injectCSS() {
    var st = document.createElement("style"), A = "#tollDock ", O = ".stage.toll-open ";
    st.id = "tollStyle";
    st.textContent = [
      ".stage{--tdw:min(404px,44vw)}",
      "#tollLines,#tollCanvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none}#tollCanvas{z-index:12}",      // 12 = เหนือหมุด DOM ของหน้า ใต้ป็อปอัป (13)
      "#tollDock{position:absolute;left:0;top:0;bottom:0;width:var(--tdw);z-index:45;display:none;flex-direction:column;box-sizing:border-box;background:var(--card-bg);color:var(--text-main);",
      "  border-right:1px solid var(--card-border);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:6px 0 28px rgba(0,0,0,.22);font-size:15px;line-height:1.45;outline:none;",
      "  --t-sign:#0b4ea2;--t-mw:#006a4d;--t-hot:color-mix(in srgb,var(--text-main) 7%,transparent)}",
      O + "#tollDock{display:flex}" + O + "#tollLines," + O + "#tollCanvas{display:block}",
      ".stage.toll-hot .maplibregl-canvas{cursor:pointer!important}",
      A + "*{box-sizing:border-box;min-width:0}",
      A + "button," + A + "input{font:inherit;color:inherit;margin:0}" + A + "button{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}",
      A + ":focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
      A + "h2{margin:2px 0 4px;font-size:20px;font-weight:700;line-height:1.28;font-family:inherit;letter-spacing:0}" + A + "h3{margin:18px 0 6px;font-size:15px;font-weight:700;line-height:1.35;font-family:inherit;letter-spacing:0}",
      /* แถบบน */
      A + ".t-grab{display:none}",
      A + ".t-top{flex:none;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 14px 10px;border-bottom:1px solid var(--card-border)}",
      A + ".t-title{flex:1 1 60%;display:flex;align-items:center;gap:8px;border:0;background:none;padding:0;min-height:36px;text-align:left;font-size:17px}" + A + ".t-title .mdico{color:var(--accent)}",
      A + ".t-x{flex:none;order:1;width:36px;height:36px;border:0;border-radius:10px;background:var(--accent-soft);font-size:20px;line-height:1}",
      A + ".t-q{order:2;flex:1 1 100%;height:42px;border:1px solid var(--card-border);border-radius:10px;padding:0 12px;background:var(--bg-page);font-size:14px}" + A + ".t-q::placeholder{color:var(--text-muted);opacity:1}",
      A + ".t-cancel{display:none}",
      A + ".t-tool{order:3;flex:1 1 0;min-height:38px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--card-border);border-radius:10px;background:var(--t-hot);padding:0 8px;font-size:13px;font-weight:600;white-space:nowrap}",
      A + ".t-tool svg{flex:none;width:17px;height:17px}" + A + ".t-tool:hover{border-color:var(--accent)}",
      A + ".t-tool[aria-pressed=true]:not([data-tool=up])," + A + ".t-tool.some{background:var(--t-sign);border-color:var(--t-sign);color:#fff}",
      /* เนื้อหา */
      A + ".t-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:12px 16px 28px;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--text-main) 26%,transparent) transparent}",
      A + ".t-m{display:none}",
      A + ".t-mute{color:var(--text-muted);font-size:13.5px;margin:4px 0}" + A + ".t-tiny{font-size:12.5px;margin-top:10px}" + A + ".t-warn{font-size:12.5px;color:var(--accent-warm)}" + A + ".t-wait{padding:28px 0;text-align:center;color:var(--text-muted)}",
      A + ".t-row{display:flex;gap:12px;align-items:center;width:100%;min-height:50px;padding:8px 6px;border:0;border-top:1px solid var(--card-border);background:none;text-align:left}",
      A + ".t-row:hover{background:var(--t-hot)}" + A + ".t-row>span{flex:1;line-height:1.32;font-weight:600;font-size:14.5px}",
      A + "small{display:block;color:var(--text-muted);font-size:12.5px;font-weight:400;margin-top:1px}" + A + ".t-row em{flex:none;font-style:normal;color:var(--text-muted);font-size:13px}",
      A + ".t-sw{flex:none;width:30px;height:16px;border-radius:4px;display:grid;place-items:center;font:800 9.5px/1 system-ui}",
      A + ".t-in{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#0b8f4d;color:#fff;font:700 16px/1 system-ui}",
      A + ".t-tag{flex:none;width:24px;height:24px;border-radius:6px;display:grid;place-items:center;color:#fff;font:700 13px/1 system-ui}",
      A + ".t-name{display:flex;align-items:center;gap:10px}" + A + ".t-bar{display:flex;align-items:center;justify-content:space-between;gap:8px}",
      A + ".t-back{border:0;background:none;padding:0;min-height:34px;font-weight:600;color:var(--accent);font-size:13.5px;text-align:left}",
      A + ".t-pill{border:0;border-radius:20px;padding:6px 13px;margin:6px 6px 0 0;font-size:13px;font-weight:600}",
      A + ".t-quiz{flex:none;font-size:12px;font-weight:700;border:1px solid var(--accent);color:var(--accent);border-radius:999px;padding:3px 10px}",
      A + ".t-badge{display:inline-block;background:var(--t-mw);color:#fff;font-size:12px;font-weight:700;padding:3px 10px;border-radius:6px;margin:2px 0 6px}",
      /* เส้นเวลาจุดตลอดสาย */
      A + ".t-stop{position:relative;padding-left:32px;border-top:0}",
      A + ".t-stop::before{content:'';position:absolute;left:9px;top:0;bottom:0;width:5px;background:var(--c)}",
      A + ".t-stop::after{content:'';position:absolute;left:3px;top:50%;width:17px;height:17px;margin-top:-8.5px;border-radius:50%;background:var(--bg-page);border:4px solid var(--c)}" + A + ".t-stop.J::after{border-radius:4px}",
      A + ".t-no{flex:none;background:var(--t-sign);color:#fff;border-radius:5px;padding:2px 8px;font-style:normal;font-weight:700;font-size:12px}" + A + ".mw{--t-sign:var(--t-mw)}",
      /* ป้ายเหนือศีรษะ */
      A + ".t-gan{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}" + A + ".t-gan>section{display:flex;flex-direction:column}",
      A + ".t-sg{background:var(--t-sign);color:#fff;border-radius:10px;padding:3px;border-top:7px solid var(--k);flex:1;display:flex;box-shadow:0 4px 12px rgba(0,0,0,.25)}",
      A + ".t-sg>div{border:2px solid #fff;border-radius:6px;flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;padding:9px 8px}" + A + ".t-sg svg{flex:none;width:30px;height:34px}",
      A + ".t-sg .w{width:100%;display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px}",
      A + ".t-sg .w button{background:none;border:0;color:#fff;padding:4px 6px;min-height:40px;width:100%;font-weight:700;font-size:15.5px;line-height:1.2;border-radius:6px}" + A + ".t-sg .w button:hover{background:rgba(255,255,255,.15)}",
      A + ".t-sg small{color:#fff;opacity:.92}" + A + ".t-sg .w button.inG," + A + ".t-sg .w button.inB{background:#006a4d;border:1.5px solid #fff;margin:2px 0}" + A + ".t-sg .w button.inB{background:#0b4ea2}",
      A + ".t-sg .ex{border:1.5px solid #fff;border-radius:5px;padding:1px 8px;font-weight:700;font-size:12px}",
      A + ".t-sg .w .t-cover{min-height:82px;border:2px dashed rgba(255,255,255,.85);background:rgba(0,0,0,.16);font-size:14px}" + A + ".t-sg :focus-visible{outline-color:#fff}",
      A + ".t-conf{display:flex;gap:6px;align-items:center;font-size:12px;line-height:1.25;color:var(--text-muted);margin-top:6px;min-height:28px}",
      A + ".t-conf i{flex:none;width:15px;height:15px;border-radius:50%;display:grid;place-items:center;background:#8a5a00;color:#fff;font:700 10px/1 system-ui}" + A + ".t-conf i.ok{background:#148a4e}",
      A + ".t-fee{font-size:12.5px;margin:3px 0 0;line-height:1.3;color:var(--text-muted)}" + A + ".t-fee b{font-size:13.5px;color:var(--text-main)}",
      /* ปุ่มและกล่อง */
      A + ".t-chips{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0 12px}" + A + ".t-chips button{border:0;border-radius:9px;background:var(--t-sign);color:#fff;min-height:44px;padding:6px 11px;font-weight:700;font-size:14px;text-align:left;line-height:1.2}",
      A + ".t-chips button:hover{filter:brightness(1.16)}" + A + ".t-chips small{color:#fff;opacity:.9;font-size:12px}",
      A + ".t-fw{display:flex;gap:8px;margin:10px 0 0}" + A + ".t-fw>*{flex:1;min-height:44px;border:1px solid var(--card-border);border-radius:10px;background:var(--t-hot);font-weight:600;font-size:13.5px;padding:7px 10px;line-height:1.25}",
      A + ".t-fw>:hover{border-color:var(--accent)}" + A + ".t-fw>.t-main{background:var(--t-sign);border-color:var(--t-sign);color:#fff}",
      A + ".t-act{display:flex;gap:8px;margin:12px 0 4px;flex-wrap:wrap}" + A + ".t-act a{flex:1 1 120px;text-align:center;background:var(--t-hot);color:var(--text-main);border:1px solid var(--card-border);border-radius:10px;padding:10px;font-weight:600;text-decoration:none;font-size:13.5px}" + A + ".t-act a:hover{border-color:var(--accent)}",
      A + ".t-box{border:1px solid var(--card-border);border-radius:10px;background:var(--t-hot);padding:10px 12px;margin:10px 0 4px}" + A + ".t-box b{font-size:16.5px;color:var(--accent)}" + A + ".t-box small{font-size:13px;margin-top:3px;line-height:1.42}",
      A + "details{margin:10px 0}" + A + "summary{cursor:pointer;font-weight:600;padding:8px 0;font-size:14.5px}",
      A + ".t-toll{border:1.5px solid var(--card-border);border-radius:11px;padding:0 12px;margin:10px 0 4px;background:var(--t-hot)}",
      A + ".t-toll summary{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:44px;font-size:14px}" + A + ".t-toll summary b{font-size:16px;color:var(--accent)}" + A + ".t-toll summary small{flex:none}",
      A + ".t-pay{display:grid;grid-template-columns:60px 1fr;gap:10px;border-top:1px solid var(--card-border);padding:9px 0}" + A + ".t-pay>b{font-size:16px;line-height:1.25}" + A + ".t-pay strong{display:block;line-height:1.3;font-size:14px}",
      A + ".t-pay p{margin:3px 0 0;font-size:13px;color:var(--text-muted);line-height:1.38}" + A + ".t-pay.sum{border-top:2px solid var(--text-main)}",
      A + ".t-seg{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 6px}" + A + ".t-seg button," + A + ".t-done{border:1px solid var(--card-border);border-radius:9px;background:var(--t-hot);min-height:38px;padding:5px 12px;font-weight:600;font-size:13px}",
      A + ".t-seg button[aria-pressed=true]{background:var(--text-main);border-color:var(--text-main);color:var(--bg-page)}",
      A + ".t-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}" + A + ".t-grid button{display:flex;gap:8px;align-items:center;min-height:48px;padding:6px 9px;border:1.5px solid var(--card-border);border-radius:10px;background:none;text-align:left;font-size:13px;font-weight:600;line-height:1.25}",
      A + ".t-grid svg{flex:none}" + A + ".t-grid small{font-size:11.5px}" + A + ".t-grid button[aria-pressed=true]{border-color:var(--accent);background:var(--accent-soft)}" + A + ".t-grid button[aria-pressed=false]:not(.t-pk)>*{opacity:.7}",
      A + ".t-key{display:grid;grid-template-columns:22px 1fr;gap:8px 10px;font-size:13.5px;line-height:1.42;margin:6px 0 10px}",
      A + ".t-foot{display:none}#tollDock.fork .t-foot{display:flex;gap:10px;flex:none;padding:10px 16px max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--card-border)}",
      A + ".t-foot button{flex:1;min-height:50px;border:1px solid var(--card-border);border-top:5px solid var(--k);border-radius:11px;background:var(--t-hot);font-weight:700;font-size:15px;line-height:1.15;padding:4px 6px}" + A + ".t-foot button:hover{border-color:var(--accent);border-top-color:var(--k)}" + A + ".t-foot .bk{display:none}",
      "@media (hover:none){" + A + ".t-kbd{display:none}}",

      /* ระหว่างเปิดแผง: แผงนี้แทนแผงชั้นข้อมูล เหลือปุ่มซูม/เข็มทิศไว้ข้างแผง */
      O + "#toolbarStack{z-index:22!important}",
      O + "#toolbarStack>:not(.map-zoom-controls)," + O + "#intelSidebar{display:none!important}",
      O + "#toolbarStack>.map-zoom-controls{transform:none!important;opacity:1!important;pointer-events:auto!important}",

      /* จอคอม/มือถือแนวนอน: แผงเต็มความสูงฝั่งซ้าย ของที่ชิดซ้ายขยับไปขวาแผง */
      "@media " + DOCKED + "{",
      O + "#toolbarStack{left:calc(var(--tdw) + 16px);width:auto;right:20px}",
      O + "#btnGettingAround," + O + "#bldgLegend{left:calc(var(--tdw) + 16px)}" + O + ".transit-drawer{left:calc(var(--tdw) + 16px)}" + O + ".route-planner-drawer{left:calc(var(--tdw) + 16px)}",
      ".stage.toll-open.bottom-pills-min .bottom-fold-btn{left:calc(var(--tdw) + 16px)!important}",
      O + ".drone-tour-panel{left:calc(50% + var(--tdw) / 2)}",
      "}",

      /* จอเล็ก (แนวตั้งและแนวนอน): แถบบนแถวเดียว ซ่อนปุ่มที่ทับป้าย · ใช้สองนิ้วซูมแทนปุ่ม +/− */
      "@media " + SMALL + "{",
      A + ".t-top{flex-wrap:nowrap;gap:6px;padding:8px 12px}" + A + ".t-title{display:none}" + A + ".t-m{display:block}",
      A + ".t-q{order:0;flex:1 1 0;font-size:16px}" + A + ".t-tool{order:1;flex:none;width:42px;min-height:42px;padding:0}" + A + ".t-tool span{display:none}" + A + ".t-tool svg{width:20px;height:20px}" + A + ".t-x{order:2;width:42px;height:42px}",
      "#tollDock[data-snap=find] .t-tool,#tollDock[data-snap=find] .t-x{display:none}#tollDock[data-snap=find] .t-cancel{display:block;order:1;flex:none;border:0;background:none;color:var(--accent);font-weight:600;font-size:14px;min-height:42px;padding:0 6px}",
      A + ".t-body{padding:8px 16px 24px}" + A + ".t-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:8px -16px 10px;padding:0 16px}" + A + ".t-chips button{flex:none}",
      "#tollDock.fork .t-foot{gap:8px;padding-left:12px;padding-right:12px}" + A + ".t-foot small{font-size:11.5px}" + A + ".t-foot .bk{display:block;flex:none;width:46px;font-size:20px;border-top:1px solid var(--card-border)}",
      O + "#toolbarStack>.map-zoom-controls{display:none!important}",
      "body:has(.stage.toll-open) :is(#cyber-bgm-slot,#md-rep-fab,#md-rep-min,#mdai-fab-slot,#btnGettingAround,#bldgLegendPill,#btnBottomFold,#bldgLegend,#transitDrawer){visibility:hidden}",
      "}",
      "@media (max-height:520px){#tollDock.fork .t-foot{padding-top:6px;padding-bottom:6px}" + A + ".t-foot button{min-height:42px}}",

      /* มือถือแนวตั้ง: แผ่นล่างจอ */
      "@media not all and (min-width:769px){@media not all and (min-width:560px) and (max-height:520px){",
      "#tollDock{right:0;top:auto;width:auto;height:48%;max-height:100%;border-right:0;border-top:1px solid var(--card-border);border-radius:18px 18px 0 0;box-shadow:0 -6px 26px rgba(0,0,0,.34);overflow:hidden}",
      A + ".t-grab{display:grid;place-items:center;flex:none;height:22px;width:100%;border:0;background:none;touch-action:none}" + A + ".t-grab::before{content:'';width:44px;height:5px;border-radius:3px;background:var(--text-muted);opacity:.55}",
      A + ".t-top{padding-top:0}#tollDock[data-snap=low] .t-body{display:none}",
      "}}",
      "@media (prefers-reduced-motion:no-preference){#tollDock:not(.drag){transition:height .2s ease}@media (min-width:769px){" + O + "#tollDock{animation:tollIn .24s ease-out}}}",
      "@keyframes tollIn{from{transform:translateX(-24px);opacity:0}}"
    ].join("\n");
    document.head.appendChild(st);
  }

  window.BKK_TOLL = {
    mount: mount, open: open, close: close,
    isOpen: function () { return opened; },
    /* แตะทางด่วน 3 มิติระหว่างที่แผงเปิดอยู่ (bkk-elevated.js) → รายละเอียดสายนั้นในแผง · กำลังขับตามป้ายอยู่ = ไม่ทำอะไร ทริปจะได้ไม่หาย */
    pickRoad: function (key) {
      if (!opened || !D) return false;
      var r = byLine(key);
      if (!r) return false;
      if (S.view.type !== "fork" && S.view.type !== "exit") ACT.r(r.id);
      return true;
    },
    /* กรอบป้าย หมุด และชื่อจุดที่เลือก (พิกัดจอแผนที่) ให้ชื่อสายใน bkk-elevated-lines.js หลบ · หมุดนับแค่ใจกลาง ชื่อทางแยกจึงยังลอยเหนือหมุดของตัวเองได้ */
    boxes: function () {
      return !opened ? [] : targets.map(function (t) { var w = t.w || 3, h = t.w ? t.r : 2; return { x: t.x - w, y: t.y - h, w: 2 * w, h: 2 * h }; }).concat(signs, note || []);
    },
    debug: function () {
      return { open: opened, state: S, sum: D ? tolls().reduce(function (a, t) { return a + fare(t); }, 0) : 0, pins: targets.length, signs: signs, deck: !!deck, targets: targets, room: opened ? room() : null, snap: snap, guide: guide, forks: forks, draw: function () { lastKey = ""; draw(); } };
    }
  };
})();
