/**
 * bkk-tollway.js
 * เอนจินแผนที่ทางด่วน ป้ายทางแยก และคำนวณค่าผ่านทางกรุงเทพฯ (MapLibre GL v5 + Canvas Overlay)
 * โปรเจกต์ รัฐไทยก้าวหน้า (ratthai-kaona)
 */
(function () {
  "use strict";

  var DATA = window.BKK_TOLLWAY_DATA;
  if (!DATA) { console.error("BKK_TOLLWAY_DATA missing"); return; }

  /* ── พจนานุกรม 2 ภาษา (ไทยเป็นหลัก + สลับอังกฤษได้ทันที) ── */
  var I18N = {
    th: {
      title: "แผนที่ทางด่วนและป้ายทางแยกกรุงเทพฯ",
      subtitle: "แตะเส้นทาง จุดแยก หรือเริ่มฝึกอ่านป้ายทางด่วนด้านล่าง",
      disclaimer: "จัดทำเพื่อการศึกษาและฝึกอ่านป้ายทางด่วน ไม่ใช่แผนที่ทางการของ กทพ. หรือกรมทางหลวง ห้ามใช้ขณะขับรถ",
      searchPh: "ค้นหาป้ายปลายทาง ถนน ด่าน รถไฟฟ้า เขต หรือสถานที่…",
      cancel: "ยกเลิก",
      cover: "ปิดป้าย",
      roadUp: "หันตามถนน",
      northUp: "ทิศเหนือบน",
      filter: "ตัวกรอง",
      done: "เสร็จสิ้น",
      allRoads: "← ทางด่วนทั้งหมด",
      ordRoads: "← ถนนทั่วไปทั้งหมด",
      startOrd: "เริ่มจากถนนทั่วไป",
      startOrdSub: "ทางขึ้นทางด่วนและมอเตอร์เวย์ แยกตามถนนสายหลัก",
      mostSeen: "ชื่อปลายทางที่เจอบ่อยบนป้าย",
      mostSeenSub: "แตะชื่อปลายทางเพื่อไฮไลต์ทุกป้ายและทางแยกที่ชี้ไปทางนั้น",
      tollRoads: "โครงข่ายทางด่วนและมอเตอร์เวย์ 15 สาย",
      showBkk: "ดูโซนกรุงเทพฯ",
      showAll: "ดูทั้งโครงข่าย",
      howWorks: "แผนที่นี้ใช้งานอย่างไร?",
      howSure: "ที่มาข้อมูลป้ายและอัตราค่าผ่านทาง",
      followTitle: "ขับตามป้าย (เลือกทิศทาง)",
      stopsTitle: "จุดตัด ทางลง และต่างระดับตลอดสาย",
      splitTitle: "ทางแยกข้างหน้า (เลือกเลนซ้าย / ขวา)",
      tollSoFar: "ค่าผ่านทางสะสม",
      nothingYet: "ยังไม่มีค่าผ่านทางที่ชำระในทริปนี้",
      noTollSide: "ไม่มีค่าผ่านทางฝั่งนี้",
      followed: "ป้ายที่ขับตามมา:",
      goLeft: "ไปซ้าย",
      goRight: "ไปขวา",
      nextSplit: "แยกถัดไป",
      wayOut: "ทางลงถนนทั่วไป",
      streetView: "ดูป้ายจริงใน Street View",
      googleMaps: "เปิดใน Google Maps",
      uncoverQ: "ป้ายนี้เขียนว่าอะไร?",
      uncoverTap: "แตะเพื่อเฉลย",
      verified: "อ้างอิงป้ายจริง",
      fromOsm: "ข้อมูล OpenStreetMap (ควรตรวจป้ายจริง)",
      unread: "ยังไม่มีข้อความป้าย — ตรวจใน Street View",
      vehicleLabel: "ประเภทรถ",
      vClass: ["รถ 4 ล้อ / กระบะ", "รถ 6–10 ล้อ", "มากกว่า 10 ล้อ"],
      vShort: ["รถ 4 ล้อ", "6–10 ล้อ", ">10 ล้อ"],
      exitArrived: "ลงสู่ถนนทั่วไปแล้ว",
      exitRoad: "เชื่อมต่อถนน",
      tripSummary: "สรุปค่าผ่านทางตลอดทริป",
      backToSplit: "← ย้อนกลับทางแยกก่อนหน้า",
      startFromHere: "เริ่มขับตามป้ายจากจุดนี้",
      nearestExits: "ทางลงและจุดเชื่อมต่อใกล้ที่สุด",
      nearestRamps: "ทางขึ้นทางด่วนใกล้ที่สุด",
      straightNote: "ระยะทางเป็นเส้นตรง ระยะขับจริงอาจมากกว่าเล็กน้อย",
      filterTitle: "ตัวกรองชั้นข้อมูลแผนที่",
      presets: [
        { id: "all", label: "ทั้งหมด" },
        { id: "x", label: "เฉพาะทางออก" },
        { id: "e", label: "เฉพาะทางขึ้น" },
        { id: "t", label: "เฉพาะทางแยก" },
        { id: "c", label: "เฉพาะแนวถนน" }
      ],
      secPoints: "จุดบนโครงข่ายทางด่วน",
      secTransit: "รถไฟฟ้าและแลนด์มาร์ก",
      secBg: "ชั้นข้อมูลพื้นหลัง",
      secRoads: "กรองรายสาย (เลือกได้หลายสาย)",
      roadsAllHint: "กำลังแสดงครบทั้ง 15 สาย · แตะเลือกเพื่อโฟกัสเฉพาะสายที่ต้องการ",
      roadsFilteredHint: "กำลังกรองแสดงเฉพาะสายที่เลือก (แตะซ้ำเพื่อยกเลิก)",
      keepLeft: "ชิดซ้าย",
      keepRight: "ชิดขวา",
      sameSign: "ป้ายเดียวกัน:",
      signsFound: "จุดแยกที่ชี้ไปปลายทางนี้",
      noResults: "ไม่พบข้อมูลที่ตรงกับคำค้นหา",
      signsUnit: "ป้าย",
      rampsUnit: "ทางขึ้น",
      plazasNearby: "ด่านเก็บค่าผ่านทางใกล้เคียง",
      connectedRoads: "ถนนและโครงข่ายที่เชื่อมต่อ",
      fareFootnote: "อัตราค่าผ่านทางตรวจสอบเมื่อ 20 ธันวาคม 2569 จาก กทพ. (EXAT), BEM, กรมทางหลวง และดอนเมืองโทลล์เวย์ · Easy Pass / M-Pass / M-Flow / เงินสดคิดราคาเท่ากัน · ยกเว้นค่าผ่านทางบางช่วงวันหยุดนักขัตฤกษ์",
      kbdHint: "คีย์ลัด: ← ไปซ้าย · → ไปขวา · Backspace ย้อนกลับ · C ปิดป้ายฝึกจำ · 3 โหมด 3D"
    },
    en: {
      title: "Bangkok Toll Road & Sign Map",
      subtitle: "Tap a road or marker on the map, or start exploring below.",
      disclaimer: "Made for learning Thai expressway signs, not an official EXAT or DOH map. Don't use while driving.",
      searchPh: "Search destination sign, road, plaza, station, or place…",
      cancel: "Cancel",
      cover: "Cover",
      roadUp: "Road up",
      northUp: "North up",
      filter: "Filter",
      done: "Done",
      allRoads: "← All toll roads",
      ordRoads: "← Ordinary roads",
      startOrd: "Start from an ordinary road",
      startOrdSub: "Entrance ramps onto toll roads, grouped by arterial street",
      mostSeen: "Names you will see most",
      mostSeenSub: "Tap one to light up every split and sign that points to it.",
      tollRoads: "15 Toll Roads & Motorways",
      showBkk: "Show Bangkok",
      showAll: "Show whole network",
      howWorks: "How this map works",
      howSure: "Sign sources & toll fare basis",
      followTitle: "Follow the signs",
      stopsTitle: "Interchanges & exits along this road",
      splitTitle: "The road splits in two",
      tollSoFar: "Toll so far",
      nothingYet: "Nothing to pay yet on this trip.",
      noTollSide: "No toll on this side",
      followed: "Signs followed:",
      goLeft: "Go left",
      goRight: "Go right",
      nextSplit: "next split",
      wayOut: "way out",
      streetView: "See real signs in Street View",
      googleMaps: "Open in Google Maps",
      uncoverQ: "What does this sign say?",
      uncoverTap: "Tap to uncover",
      verified: "Verified sign wording",
      fromOsm: "OpenStreetMap data (check Street View)",
      unread: "No wording yet — check Street View",
      vehicleLabel: "Vehicle class",
      vClass: ["Car or pickup", "6 to 10 wheels", "Over 10 wheels"],
      vShort: ["Car/pickup", "6–10w", ">10w"],
      exitArrived: "You left the toll road",
      exitRoad: "Ordinary road joined",
      tripSummary: "Trip toll breakdown",
      backToSplit: "← Back to previous split",
      startFromHere: "Follow signs from here",
      nearestExits: "Nearest exits and interchanges",
      nearestRamps: "Nearest ramps onto a toll road",
      straightNote: "Distances are straight-line; driving distance is longer.",
      filterTitle: "Filter the map",
      presets: [
        { id: "all", label: "Everything" },
        { id: "x", label: "Exits only" },
        { id: "e", label: "Ways in only" },
        { id: "t", label: "Splits only" },
        { id: "c", label: "Roads only" }
      ],
      secPoints: "Points on the toll roads",
      secTransit: "Trains and landmarks",
      secBg: "Background",
      secRoads: "Toll roads (multi-select)",
      roadsAllHint: "Showing all 15 roads. Tap one or more to filter.",
      roadsFilteredHint: "Filtered to selected roads (tap again to clear).",
      keepLeft: "Keep left",
      keepRight: "Keep right",
      sameSign: "Same sign:",
      signsFound: "splits point here",
      noResults: "No matching results found",
      signsUnit: "signs",
      rampsUnit: "ways in",
      plazasNearby: "Nearby toll plazas",
      connectedRoads: "Connected roads & network",
      fareFootnote: "Fares checked 20 December 2026 from EXAT, BEM, Department of Highways and Don Muang Tollway. Easy Pass, M-Pass, M-Flow and cash pay the same.",
      kbdHint: "Shortcuts: ← Left · → Right · Backspace Back · C Cover Quiz · 3 3D Mode"
    }
  };

  /* ── ดัชนีข้อมูล (Lookups) ── */
  var ROAD_MAP = {};
  DATA.roads.forEach(function (r) { ROAD_MAP[r.id] = r; });

  var STOP_MAP = {};
  DATA.stops.forEach(function (s) { STOP_MAP[s.id] = s; });

  var FORK_LIST = Object.keys(DATA.forks).map(function (k) { return DATA.forks[k]; });

  // ดัชนีปลายทางทั้งหมดบนป้าย (key -> รายการจุดแยก)
  var DEST_INDEX = {};
  function addDestHit(w, fork, side, branch) {
    var k = (w.key || w.th).trim();
    if (!DEST_INDEX[k]) DEST_INDEX[k] = { key: k, th: w.th, en: w.en, hits: [] };
    DEST_INDEX[k].hits.push({ fork: fork, side: side, branch: branch, word: w });
  }
  FORK_LIST.forEach(function (f) {
    if (f.L && f.L.w) f.L.w.forEach(function (w) { addDestHit(w, f, "L", f.L); });
    if (f.R && f.R.w) f.R.w.forEach(function (w) { addDestHit(w, f, "R", f.R); });
  });

  // จัดกลุ่มทางขึ้นตามถนนทั่วไป
  var ORD_GROUPS = {};
  DATA.entrances.forEach(function (e) {
    if (!ORD_GROUPS[e.roadTh]) ORD_GROUPS[e.roadTh] = { th: e.roadTh, en: e.roadEn, list: [] };
    ORD_GROUPS[e.roadTh].list.push(e);
  });
  var ORD_LIST = Object.keys(ORD_GROUPS).map(function (k) { return ORD_GROUPS[k]; })
    .sort(function (a, b) { return b.list.length - a.list.length; });

  /* ── สถานะแอปพลิเคชัน ── */
  var STATE = {
    lang: "th",
    theme: (function () {
      try {
        var t = localStorage.getItem("md-theme");
        if (t === "light" || t === "dark") return t;
      } catch (e) {}
      return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    })(),
    mode3D: false,
    cover: false,
    uncovered: {}, // "forkId.L": true
    quizRevealed: 0,
    roadUp: true,
    vehicle: 0, // 0=4w, 1=6-10w, 2=>10w
    view: { type: "home" }, // home | road | stop | fork | exit | starts | ord | dest | landmark | filter | search
    prevView: null,
    trip: null, // { history: [{forkId, side, label, toll}], tolls: [{plazaTh, plazaEn, fares, whyTh, roadId}], startName }
    filters: {
      x: true, // exits
      e: true, // entrances
      t: true, // splits
      j: true, // interchanges
      p: true, // toll plazas
      w: true, // sign wording on map
      c: false, // confirmed only
      b: true, // BTS
      m: true, // MRT
      a: true, // ARL / Red
      g: true, // Landmarks
      o: true, // Ordinary roads
      n: true, // Road names
      d: false, // 50 Districts overlay
      roads: {} // empty = all
    },
    preset: "all",
    sheetSnap: "default", // low | default | mid | tall | find
    mapReady: false,
    elevGeo: null,
    elev3DGeo: null
  };

  var map = null;
  var labCanvas = null, labCtx = null;
  var rafLab = 0;

  /* ── Utilities ── */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function T(k) { return (I18N[STATE.lang] || I18N.th)[k]; }
  function L(th, en) { return STATE.lang === "en" ? (en || th || "") : (th || en || ""); }
  function L2(th, en) { return STATE.lang === "en" ? (th || "") : (en || ""); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function fmtDist(km) {
    if (km == null) return "";
    if (km < 1) return Math.round(km * 1000) + (STATE.lang === "en" ? " m" : " ม.");
    return km.toFixed(1) + (STATE.lang === "en" ? " km" : " กม.");
  }
  function fmtBaht(n) { return "฿" + Number(n || 0).toLocaleString("en-US"); }

  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function stepPoint(lon, lat, bearingDeg, km) {
    var rad = bearingDeg * Math.PI / 180;
    var dLat = (km / 111.32) * Math.cos(rad);
    var dLon = (km / (111.32 * Math.cos(lat * Math.PI / 180))) * Math.sin(rad);
    return [lon + dLon, lat + dLat];
  }

  /* ── ถอดรหัสเส้นทางด่วนจริงจาก bkk-elevated-data.js (OpenStreetMap 3D) ── */
  function buildElevatedGeo() {
    if (STATE.elevGeo) return;
    var feats = [];
    var extrusions = [];

    // 1. แนวแกนหลักทั้ง 15 สาย (ครอบคลุมตั้งแต่ในเมืองถึงชลบุรี พัทยา โคราช กาญจนบุรี)
    DATA.roads.forEach(function (r) {
      feats.push({
        type: "Feature",
        properties: { road: r.id, color: r.color, kind: "spine", partial: r.status === "partial" ? 1 : 0 },
        geometry: { type: "LineString", coordinates: r.corridor }
      });
      if (r.branches) {
        r.branches.forEach(function (br) {
          feats.push({
            type: "Feature",
            properties: { road: r.id, color: r.color, kind: "spine", partial: r.status === "partial" ? 1 : 0 },
            geometry: { type: "LineString", coordinates: br }
          });
        });
      }
    });

    // 2. ผสานพิกัด OpenStreetMap ละเอียดและความสูงจริงจาก window.BKK_ELEVATED
    var D = window.BKK_ELEVATED;
    if (D && D.roads && D.strings) {
      var regexes = DATA.roads.map(function (r) {
        return { id: r.id, color: r.color, re: new RegExp(r.matchRe, "i") };
      });
      var refMap = { "7": "m7", "9": "m9", "81": "m81", "82": "m82", "5": "dm", "31": "dm" };

      for (var idx = 0; idx < D.roads.length; idx++) {
        var rec = D.roads[idx];
        var cls = D.classes[rec.c] || "";
        if (cls !== "motorway" && cls !== "motorway_link" && !rec.t) continue;
        var nm = (rec.n >= 0 ? D.strings[rec.n] : "") + " " + (rec.e >= 0 ? D.strings[rec.e] : "");
        var rf = rec.r >= 0 ? D.strings[rec.r] : "";
        var rid = "";
        for (var j = 0; j < regexes.length; j++) {
          if (regexes[j].re.test(nm)) { rid = regexes[j].id; break; }
        }
        if (!rid && rf && refMap[rf]) rid = refMap[rf];

        // ถอดพิกัด delta-encoded
        var p = rec.p, coords = [], maxH = 0;
        var X = 0, Y = 0, H = 0;
        for (var k = 0; k < p.length; k += 3) {
          X += p[k]; Y += p[k + 1]; H += p[k + 2];
          coords.push([X / 1e6, Y / 1e6]);
          if (H / 10 > maxH) maxH = H / 10;
        }
        if (coords.length < 2) continue;

        // ถ้าเป็น motorway_link ที่ไม่มีชื่อ จับคู่กับสายทางด่วนที่ใกล้จุดกึ่งกลางที่สุด (ภายใน 600 ม.)
        if (!rid && cls === "motorway_link") {
          var mid = coords[coords.length >> 1];
          var bestD = 0.65, bestR = "";
          for (var si = 0; si < DATA.stops.length; si++) {
            var st = DATA.stops[si];
            var dd = haversineKm(mid[1], mid[0], st.lat, st.lon);
            if (dd < bestD) { bestD = dd; bestR = st.r; }
          }
          rid = bestR || "sr";
        }
        if (!rid) continue;
        var rObj = ROAD_MAP[rid];
        if (!rObj) continue;

        feats.push({
          type: "Feature",
          properties: {
            road: rid,
            color: rObj.color,
            kind: cls === "motorway_link" ? "ramp" : "osm",
            partial: rec.u ? 1 : 0,
            h: Math.round(maxH)
          },
          geometry: { type: "LineString", coordinates: coords }
        });

        // สร้างแถบ 3D Extrusion Ribbon สำหรับโหมด 3D (เฉพาะช่วงยกระดับ h >= 5 ม.)
        if (maxH >= 5 && coords.length >= 2) {
          var halfW = (rec.w || 10) * 0.5 / 111320;
          var leftPts = [], rightPts = [];
          var step = coords.length > 26 ? 2 : 1;
          for (var ci = 0; ci < coords.length; ci += step) {
            var cur = coords[ci];
            var nxt = coords[Math.min(coords.length - 1, ci + step)];
            var prv = coords[Math.max(0, ci - step)];
            var dx = nxt[0] - prv[0], dy = nxt[1] - prv[1];
            var len = Math.hypot(dx, dy) || 1;
            var nx = -dy / len * halfW, ny = dx / len * halfW;
            leftPts.push([cur[0] + nx, cur[1] + ny]);
            rightPts.push([cur[0] - nx, cur[1] - ny]);
          }
          if (leftPts.length >= 2) {
            var poly = leftPts.concat(rightPts.reverse());
            poly.push(leftPts[0]);
            var deckH = Math.max(6, Math.min(36, maxH * 1.4));
            extrusions.push({
              type: "Feature",
              properties: { road: rid, color: rObj.color, h: deckH, base: Math.max(0, deckH - 3.2) },
              geometry: { type: "Polygon", coordinates: [poly] }
            });
          }
        }
      }
    }

    STATE.elevGeo = { type: "FeatureCollection", features: feats };
    STATE.elev3DGeo = { type: "FeatureCollection", features: extrusions };
  }

  /* ── สร้างเส้นพรีวิวซ้าย/ขวา สำหรับทางแยกที่กำลังดู ── */
  function branchPreview(fork, side) {
    var br = fork[side];
    if (!br) return null;
    var start = [fork.lon, fork.lat];
    var angOffset = side === "L" ? -26 : 26;
    var mid = stepPoint(fork.lon, fork.lat, fork.hdg + angOffset, Math.min(0.45, (br.dist || 1) * 0.25));
    var end;
    if (br.next && DATA.forks[br.next]) {
      var nf = DATA.forks[br.next];
      end = [nf.lon, nf.lat];
      // ถ้าห่างเกิน 3 กม. ให้ตัดพรีวิวให้เห็นทิศชัดเจนรอบทางแยก + ลากเส้นจางถึงแยกถัดไป
      var pts = [start, mid, end];
      return { solid: pts, dashed: null, endPt: end, isExit: false };
    }
    if (br.exit && br.exit.pt) {
      end = br.exit.pt;
      var join = stepPoint(fork.lon, fork.lat, fork.hdg + angOffset * 1.1, Math.min(0.35, (br.dist || 0.6) * 0.5));
      return { solid: [start, join], dashed: [join, end], endPt: join, exitPt: end, isExit: true };
    }
    end = stepPoint(fork.lon, fork.lat, fork.hdg + angOffset, 0.9);
    return { solid: [start, mid, end], dashed: null, endPt: end, isExit: false };
  }

  /* ── เตรียม GeoJSON รถไฟฟ้าและเขต กทม. จากไฟล์เดิมใน stats/ ── */
  function buildTransitGeo() {
    var lines = [], stations = [];
    if (window.BKK_TRANSIT && window.BKK_TRANSIT.rawLines) {
      window.BKK_TRANSIT.rawLines.forEach(function (line) {
        var grp = /^bts/i.test(line.id) ? "b" : (/^mrt/i.test(line.id) ? "m" : "a");
        var coords = line.stations.map(function (st) { return st.coords; });
        lines.push({
          type: "Feature",
          properties: { id: line.id, grp: grp, color: line.color, name: line.name, underground: line.id === "mrt-blue" ? 1 : 0 },
          geometry: { type: "LineString", coordinates: coords }
        });
        line.stations.forEach(function (st) {
          stations.push({
            type: "Feature",
            properties: { code: st.code, name: st.name, nameEn: st.nameEn, line: line.name, grp: grp, color: line.color },
            geometry: { type: "Point", coordinates: st.coords }
          });
        });
      });
    }
    return {
      lines: { type: "FeatureCollection", features: lines },
      stations: { type: "FeatureCollection", features: stations }
    };
  }
  var TRANSIT_GEO = buildTransitGeo();

  /* ── ตรวจสอบการกรองสายทางด่วน ── */
  function activeRoadIds() {
    var keys = Object.keys(STATE.filters.roads).filter(function (k) { return STATE.filters.roads[k]; });
    return keys.length ? keys : null;
  }
  function isRoadVisible(rid) {
    var act = activeRoadIds();
    return !act || act.indexOf(rid) >= 0;
  }

  /* ── อัปเดตชั้นข้อมูลบนแผนที่ MapLibre ── */
  function mapStyleUrl(theme) {
    return theme === "light"
      ? "https://tiles.openfreemap.org/styles/positron"
      : "https://tiles.openfreemap.org/styles/dark";
  }

  function addMapLayers() {
    buildElevatedGeo();

    // 1. ขอบเขต 50 เขต กทม.
    if (window.BKK_GEOJSON && !map.getSource("bkk-districts")) {
      map.addSource("bkk-districts", { type: "geojson", data: window.BKK_GEOJSON });
      map.addLayer({
        id: "bkk-districts-fill",
        type: "fill",
        source: "bkk-districts",
        layout: { visibility: STATE.filters.d ? "visible" : "none" },
        paint: {
          "fill-color": STATE.theme === "light" ? "#0b4ea2" : "#38bdf8",
          "fill-opacity": STATE.theme === "light" ? 0.06 : 0.08
        }
      });
      map.addLayer({
        id: "bkk-districts-line",
        type: "line",
        source: "bkk-districts",
        layout: { visibility: STATE.filters.d ? "visible" : "none" },
        paint: {
          "line-color": STATE.theme === "light" ? "#0b4ea2" : "#38bdf8",
          "line-width": 1.2,
          "line-opacity": 0.45,
          "line-dasharray": [3, 2]
        }
      });
    }

    // 2. เส้นทางรถไฟฟ้า BTS / MRT / ARL / สายสีแดง
    if (!map.getSource("transit-lines")) {
      map.addSource("transit-lines", { type: "geojson", data: TRANSIT_GEO.lines });
      map.addLayer({
        id: "transit-lines-surface",
        type: "line",
        source: "transit-lines",
        filter: ["==", ["get", "underground"], 0],
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.4, 14, 3.2],
          "line-opacity": 0.72
        }
      });
      map.addLayer({
        id: "transit-lines-sub",
        type: "line",
        source: "transit-lines",
        filter: ["==", ["get", "underground"], 1],
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.4, 14, 3.0],
          "line-opacity": 0.72,
          "line-dasharray": [2.5, 2]
        }
      });
    }

    // 3. โครงข่ายทางด่วน 15 สาย (พื้น + ขอบ + เส้นหลัก + ทางลาด OSM)
    if (!map.getSource("toll-roads")) {
      map.addSource("toll-roads", { type: "geojson", data: STATE.elevGeo });
      // เงาขอบถนน (casing)
      map.addLayer({
        id: "toll-roads-casing",
        type: "line",
        source: "toll-roads",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": STATE.theme === "light" ? "#ffffff" : "#0b0f13",
          "line-width": [
            "interpolate", ["linear"], ["zoom"],
            8, ["case", ["==", ["get", "kind"], "ramp"], 2.5, 5.5],
            12, ["case", ["==", ["get", "kind"], "ramp"], 4.2, 8.5],
            15, ["case", ["==", ["get", "kind"], "ramp"], 7.5, 13]
          ],
          "line-opacity": 0.9
        }
      });
      // เส้นทางเปิดใช้แล้ว
      map.addLayer({
        id: "toll-roads-line",
        type: "line",
        source: "toll-roads",
        filter: ["==", ["get", "partial"], 0],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": [
            "interpolate", ["linear"], ["zoom"],
            8, ["case", ["==", ["get", "kind"], "ramp"], 1.3, 3.4],
            12, ["case", ["==", ["get", "kind"], "ramp"], 2.4, 5.6],
            15, ["case", ["==", ["get", "kind"], "ramp"], 4.6, 8.8]
          ],
          "line-opacity": 0.96
        }
      });
      // ช่วงกำลังก่อสร้าง / เปิดบางตอน (เส้นประ)
      map.addLayer({
        id: "toll-roads-partial",
        type: "line",
        source: "toll-roads",
        filter: ["==", ["get", "partial"], 1],
        layout: { "line-cap": "butt", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3, 13, 5.2, 15, 7.5],
          "line-dasharray": [2.2, 1.8],
          "line-opacity": 0.9
        }
      });
    }

    // 4. ชั้น 3 มิติ: อาคารจาก OpenFreeMap + พื้นทางยกระดับ 3 มิติตามความสูง OSM
    if (map.getSource("openmaptiles") && !map.getLayer("bkk-3d-buildings")) {
      map.addLayer({
        id: "bkk-3d-buildings",
        source: "openmaptiles",
        "source-layer": "building",
        type: "fill-extrusion",
        minzoom: 12.5,
        layout: { visibility: STATE.mode3D ? "visible" : "none" },
        paint: {
          "fill-extrusion-color": STATE.theme === "light" ? "#cfd8dc" : "#1f2937",
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 12],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": 0.55
        }
      });
    }
    if (!map.getSource("toll-3d-decks")) {
      map.addSource("toll-3d-decks", { type: "geojson", data: STATE.elev3DGeo });
      map.addLayer({
        id: "toll-3d-decks-layer",
        type: "fill-extrusion",
        source: "toll-3d-decks",
        layout: { visibility: STATE.mode3D ? "visible" : "none" },
        paint: {
          "fill-extrusion-color": ["get", "color"],
          "fill-extrusion-height": ["get", "h"],
          "fill-extrusion-base": ["get", "base"],
          "fill-extrusion-opacity": 0.92
        }
      });
    }

    // 5. ชั้นไฮไลต์เส้นทาง (สายที่เลือก / ปลายทางที่เลือก / เลนซ้าย-ขวาของทางแยก)
    if (!map.getSource("highlight-lines")) {
      map.addSource("highlight-lines", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "highlight-glow",
        type: "line",
        source: "highlight-lines",
        filter: ["==", ["get", "dash"], 0],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": 12,
          "line-opacity": 0.28
        }
      });
      map.addLayer({
        id: "highlight-solid",
        type: "line",
        source: "highlight-lines",
        filter: ["==", ["get", "dash"], 0],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": 6,
          "line-opacity": 1
        }
      });
      map.addLayer({
        id: "highlight-dashed",
        type: "line",
        source: "highlight-lines",
        filter: ["==", ["get", "dash"], 1],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": 4.5,
          "line-dasharray": [2, 1.8],
          "line-opacity": 0.95
        }
      });
    }

    applyMapFilters();
    updateHighlights();
    scheduleLabDraw();
  }

  function applyMapFilters() {
    if (!map || !STATE.mapReady) return;
    var f = STATE.filters;
    var actRoads = activeRoadIds();

    // กรองสายทางด่วน
    if (map.getLayer("toll-roads-line")) {
      var roadFilter = actRoads
        ? ["in", ["get", "road"], ["literal", actRoads]]
        : null;
      map.setFilter("toll-roads-casing", roadFilter);
      map.setFilter("toll-roads-line", actRoads
        ? ["all", ["==", ["get", "partial"], 0], roadFilter]
        : ["==", ["get", "partial"], 0]);
      map.setFilter("toll-roads-partial", actRoads
        ? ["all", ["==", ["get", "partial"], 1], roadFilter]
        : ["==", ["get", "partial"], 1]);
      if (map.getLayer("toll-3d-decks-layer")) {
        map.setFilter("toll-3d-decks-layer", roadFilter);
      }
    }

    // รถไฟฟ้า
    var transitGrps = [];
    if (f.b) transitGrps.push("b");
    if (f.m) transitGrps.push("m");
    if (f.a) transitGrps.push("a");
    if (map.getLayer("transit-lines-surface")) {
      var tfSurf = transitGrps.length
        ? ["all", ["==", ["get", "underground"], 0], ["in", ["get", "grp"], ["literal", transitGrps]]]
        : ["==", ["get", "grp"], "__none__"];
      var tfSub = transitGrps.length
        ? ["all", ["==", ["get", "underground"], 1], ["in", ["get", "grp"], ["literal", transitGrps]]]
        : ["==", ["get", "grp"], "__none__"];
      map.setFilter("transit-lines-surface", tfSurf);
      map.setFilter("transit-lines-sub", tfSub);
    }

    // 50 เขต กทม.
    if (map.getLayer("bkk-districts-fill")) {
      map.setLayoutProperty("bkk-districts-fill", "visibility", f.d ? "visible" : "none");
      map.setLayoutProperty("bkk-districts-line", "visibility", f.d ? "visible" : "none");
    }

    // 3D Layers
    if (map.getLayer("bkk-3d-buildings")) {
      map.setLayoutProperty("bkk-3d-buildings", "visibility", STATE.mode3D ? "visible" : "none");
    }
    if (map.getLayer("toll-3d-decks-layer")) {
      map.setLayoutProperty("toll-3d-decks-layer", "visibility", STATE.mode3D ? "visible" : "none");
    }

    // พื้นหลังถนนทั่วไป & ชื่อถนนบน OpenFreeMap
    var style = map.getStyle();
    if (style && style.layers) {
      style.layers.forEach(function (lyr) {
        if (!lyr || !lyr.id) return;
        if (lyr.id.indexOf("toll-") === 0 || lyr.id.indexOf("transit-") === 0 ||
            lyr.id.indexOf("highlight-") === 0 || lyr.id.indexOf("bkk-") === 0) return;
        if (lyr.type === "line" && /road|highway|street|bridge|tunnel|path/i.test(lyr.id)) {
          try { map.setLayoutProperty(lyr.id, "visibility", f.o ? "visible" : "none"); } catch (e) {}
        }
        if (lyr.type === "symbol" && /road|highway|street|label/i.test(lyr.id)) {
          try { map.setLayoutProperty(lyr.id, "visibility", f.n ? "visible" : "none"); } catch (e) {}
        }
      });
    }

    // ปุ่มตัวกรองแสดงสถานะ active เมื่อมีการกรอง
    var isCustom = STATE.preset !== "all" || !!actRoads || !f.x || !f.e || !f.t || !f.j || !f.p || !f.b || !f.m || !f.a || !f.g || f.c || f.d || !f.o || !f.n;
    var bf = $("#bf");
    if (bf) bf.classList.toggle("on", isCustom);

    scheduleLabDraw();
  }

  function updateHighlights() {
    if (!map || !STATE.mapReady || !map.getSource("highlight-lines")) return;
    var feats = [];
    var v = STATE.view;

    if (v.type === "fork" && DATA.forks[v.id]) {
      var fk = DATA.forks[v.id];
      var pL = branchPreview(fk, "L");
      var pR = branchPreview(fk, "R");
      if (pL) {
        feats.push({ type: "Feature", properties: { color: "#ffcf33", dash: 0 }, geometry: { type: "LineString", coordinates: pL.solid } });
        if (pL.dashed) feats.push({ type: "Feature", properties: { color: "#ffcf33", dash: 1 }, geometry: { type: "LineString", coordinates: pL.dashed } });
      }
      if (pR) {
        feats.push({ type: "Feature", properties: { color: "#37d3ff", dash: 0 }, geometry: { type: "LineString", coordinates: pR.solid } });
        if (pR.dashed) feats.push({ type: "Feature", properties: { color: "#37d3ff", dash: 1 }, geometry: { type: "LineString", coordinates: pR.dashed } });
      }
    } else if (v.type === "dest" && DEST_INDEX[v.key]) {
      DEST_INDEX[v.key].hits.forEach(function (h) {
        var pv = branchPreview(h.fork, h.side);
        if (pv) {
          feats.push({ type: "Feature", properties: { color: "#ffcf33", dash: 0 }, geometry: { type: "LineString", coordinates: pv.solid } });
          if (pv.dashed) feats.push({ type: "Feature", properties: { color: "#ffcf33", dash: 1 }, geometry: { type: "LineString", coordinates: pv.dashed } });
        }
      });
    } else if (v.type === "road" && ROAD_MAP[v.id]) {
      var r = ROAD_MAP[v.id];
      feats.push({ type: "Feature", properties: { color: r.color, dash: 0 }, geometry: { type: "LineString", coordinates: r.corridor } });
      if (r.branches) r.branches.forEach(function (br) {
        feats.push({ type: "Feature", properties: { color: r.color, dash: 0 }, geometry: { type: "LineString", coordinates: br } });
      });
    }

    map.getSource("highlight-lines").setData({ type: "FeatureCollection", features: feats });
    scheduleLabDraw();
  }

  /* ── วาดป้ายทางด่วน 2 ภาษา หมุด และสัญลักษณ์คมชัดบน Canvas Overlay (#lab) ── */
  var CLICK_TARGETS = [];

  function scheduleLabDraw() {
    if (rafLab) return;
    rafLab = requestAnimationFrame(function () {
      rafLab = 0;
      drawLab();
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSignBox(ctx, x, y, branch, covered, isLight) {
    var bg = branch.sign === "mw" ? "#006a4d" : "#0b4ea2";
    var lines = [];
    if (covered) {
      lines.push({ txt: T("uncoverQ"), bold: true, sz: 13 });
      lines.push({ txt: T("uncoverTap"), bold: false, sz: 11 });
    } else {
      if (branch.ex) lines.push({ txt: branch.ex, bold: true, sz: 11, ex: true });
      (branch.w || []).slice(0, 3).forEach(function (w) {
        lines.push({ txt: w.th, bold: true, sz: 13 });
        if (w.en) lines.push({ txt: w.en, bold: false, sz: 11 });
      });
    }
    var padX = 11, padY = 8, maxW = 0, totalH = padY * 2;
    lines.forEach(function (ln) {
      ctx.font = (ln.bold ? "700 " : "400 ") + ln.sz + 'px "IBM Plex Sans Thai",system-ui,sans-serif';
      var tw = ctx.measureText(ln.txt).width;
      if (tw > maxW) maxW = tw;
      totalH += ln.sz + 4;
    });
    var boxW = Math.max(120, Math.min(230, maxW + padX * 2 + 4));
    var boxH = totalH;

    // วางให้อยู่ในหน้าจอ
    var W = labCanvas.clientWidth, H = labCanvas.clientHeight;
    var bx = Math.max(10, Math.min(W - boxW - 10, x - boxW / 2));
    var by = Math.max(66, Math.min(H - boxH - 12, y - boxH - 16));

    // เงา
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    roundRect(ctx, bx, by, boxW, boxH, 8);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    // กรอบขาวด้านในเหมือนป้ายทางด่วนไทยแท้
    roundRect(ctx, bx + 2.5, by + 2.5, boxW - 5, boxH - 5, 6);
    ctx.strokeStyle = covered ? "rgba(255,255,255,0.75)" : "#ffffff";
    ctx.lineWidth = 1.6;
    if (covered) ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // ข้อความ
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "top";
    var cy = by + padY;
    lines.forEach(function (ln) {
      ctx.font = (ln.bold ? "700 " : "400 ") + ln.sz + 'px "IBM Plex Sans Thai",system-ui,sans-serif';
      ctx.globalAlpha = ln.bold ? 1 : 0.88;
      ctx.fillText(ln.txt, bx + padX, cy, boxW - padX * 2);
      cy += ln.sz + 4;
    });
    ctx.globalAlpha = 1;

    // เหรียญความมั่นใจมุมขวาบน
    if (!covered) {
      var cx = bx + boxW - 3, cyb = by + 3;
      ctx.beginPath();
      ctx.arc(cx, cyb, 8, 0, Math.PI * 2);
      ctx.fillStyle = branch.conf === "v" ? "#148a4e" : "#8a5a00";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "700 10px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(branch.conf === "v" ? "✓" : "?", cx, cyb + 0.5);
      ctx.textAlign = "left";
    }
    return { x: bx, y: by, w: boxW, h: boxH };
  }

  function drawLab() {
    if (!map || !labCanvas || !labCtx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = labCanvas.clientWidth, H = labCanvas.clientHeight;
    if (labCanvas.width !== Math.round(W * dpr) || labCanvas.height !== Math.round(H * dpr)) {
      labCanvas.width = Math.round(W * dpr);
      labCanvas.height = Math.round(H * dpr);
    }
    var ctx = labCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    CLICK_TARGETS = [];

    var z = map.getZoom();
    var f = STATE.filters;
    var isLight = STATE.theme === "light";

    // อัปเดตเข็มทิศ Road up ตามมุม bearing จริงของแผนที่
    var ndl = $("#ndl");
    if (ndl) ndl.style.transform = "rotate(" + (-map.getBearing()).toFixed(1) + "deg)";

    // นับจำนวนหมุดที่เปิด (ถ้าเปิดชนิดเดียวให้โชว์เร็วขึ้นตั้งแต่ซูมไกล เหมือนต้นฉบับ!)
    var activeKinds = (f.x ? 1 : 0) + (f.e ? 1 : 0) + (f.t ? 1 : 0) + (f.j ? 1 : 0) + (f.p ? 1 : 0);
    var minZ = activeKinds === 1 ? 9.5 : 11.4;

    function proj(lon, lat) {
      var p = map.project([lon, lat]);
      if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) return null;
      return p;
    }

    // 1. ป้ายชื่อเขต 50 เขต กทม. (เมื่อเปิดชั้นเขต)
    if (f.d && window.BKK_GEOJSON && z >= 10.5) {
      ctx.font = '600 11px "IBM Plex Sans Thai",sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      window.BKK_GEOJSON.features.forEach(function (ft) {
        var pr = ft.properties;
        var p = proj(pr.lon, pr.lat);
        if (!p) return;
        ctx.fillStyle = isLight ? "rgba(11,78,162,0.72)" : "rgba(125,211,252,0.75)";
        ctx.fillText("เขต" + pr.name, p.x, p.y);
      });
      ctx.textAlign = "left";
    }

    // 2. สถานีรถไฟฟ้า BTS / MRT / ARL (B / M / R)
    if (z >= 12.6 && (f.b || f.m || f.a)) {
      TRANSIT_GEO.stations.features.forEach(function (st) {
        var gp = st.properties.grp;
        if ((gp === "b" && !f.b) || (gp === "m" && !f.m) || (gp === "a" && !f.a)) return;
        var p = proj(st.geometry.coordinates[0], st.geometry.coordinates[1]);
        if (!p) return;
        var badge = gp === "b" ? "B" : (gp === "m" ? "M" : "R");
        roundRect(ctx, p.x - 8, p.y - 8, 16, 16, 4);
        ctx.fillStyle = st.properties.color;
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "700 10px system-ui,sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badge, p.x, p.y + 0.5);
        ctx.textAlign = "left";
      });
    }

    // 3. แลนด์มาร์ก (ดาวสีม่วง ★)
    if (f.g && z >= 11.2) {
      DATA.landmarks.forEach(function (lm) {
        var p = proj(lm.lon, lm.lat);
        if (!p) return;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = "#7a3fa8";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "700 11px system-ui,sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("★", p.x, p.y + 0.5);
        if (z >= 13.0) {
          ctx.font = '600 11px "IBM Plex Sans Thai",sans-serif';
          ctx.fillStyle = isLight ? "#1e1b4b" : "#f3e8ff";
          ctx.fillText(L(lm.th, lm.en), p.x, p.y + 16);
        }
        ctx.textAlign = "left";
        CLICK_TARGETS.push({ x: p.x, y: p.y, r: 14, kind: "landmark", data: lm });
      });
    }

    // 4. ด่านเก็บค่าผ่านทาง (สี่เหลี่ยมเหลืองขอบเข้ม)
    if (f.p && z >= minZ) {
      DATA.plazas.forEach(function (pz) {
        if (!isRoadVisible(pz.r)) return;
        var p = proj(pz.lon, pz.lat);
        if (!p) return;
        ctx.fillStyle = "#ffcf33";
        ctx.strokeStyle = "#17211f";
        ctx.lineWidth = 1.8;
        ctx.fillRect(p.x - 5.5, p.y - 5.5, 11, 11);
        ctx.strokeRect(p.x - 5.5, p.y - 5.5, 11, 11);
        CLICK_TARGETS.push({ x: p.x, y: p.y, r: 12, kind: "plaza", data: pz });
      });
    }

    // 5. ทางขึ้นจากถนนทั่วไป (วงกลมเขียว +)
    if (f.e && z >= minZ) {
      DATA.entrances.forEach(function (en) {
        if (!isRoadVisible(en.toRoad)) return;
        var p = proj(en.lon, en.lat);
        if (!p) return;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#0b8f4d";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "700 13px system-ui,sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+", p.x, p.y + 0.5);
        ctx.textAlign = "left";
        CLICK_TARGETS.push({ x: p.x, y: p.y, r: 13, kind: "entrance", data: en });
      });
    }

    // 6. ทางลงและต่างระดับ (สี่เหลี่ยมขาวขอบสีสาย = ต่างระดับ · วงกลมขาวขอบสีสาย/แดง = ทางลง)
    if ((f.j || f.x) && z >= minZ - 0.6) {
      DATA.stops.forEach(function (st) {
        if (!isRoadVisible(st.r)) return;
        if (st.type === "J" && !f.j) return;
        if (st.type !== "J" && !f.x) return;
        var rObj = ROAD_MAP[st.r];
        var p = proj(st.lon, st.lat);
        if (!p) return;
        if (st.type === "J") {
          ctx.fillStyle = "#fff";
          ctx.strokeStyle = rObj ? rObj.color : "#1f6fd6";
          ctx.lineWidth = 2.6;
          roundRect(ctx, p.x - 6, p.y - 6, 12, 12, 3);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = "#d7263d";
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        CLICK_TARGETS.push({ x: p.x, y: p.y, r: 13, kind: "stop", data: st });
      });
    }

    // 7. จุดทางแยกป้าย (Toll splits — วงกลมน้ำเงินขอบขาว)
    if (f.t && z >= minZ - 0.5) {
      FORK_LIST.forEach(function (fk) {
        if (!isRoadVisible(fk.r)) return;
        if (f.c && fk.L.conf !== "v" && fk.R.conf !== "v") return;
        var p = proj(fk.lon, fk.lat);
        if (!p) return;
        var active = STATE.view.type === "fork" && STATE.view.id === fk.id;
        ctx.beginPath();
        ctx.arc(p.x, p.y, active ? 9 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = active ? "#ffcf33" : "#0b4ea2";
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();
        CLICK_TARGETS.push({ x: p.x, y: p.y, r: 15, kind: "fork", data: fk });
      });
    }

    // 8. ป้ายแคปซูลชื่อสายทางด่วนในมุมมองภาพรวม (เหมือนต้นฉบับ)
    if (z < 12.6 && STATE.view.type !== "fork") {
      DATA.roads.forEach(function (r) {
        if (!isRoadVisible(r.id)) return;
        var p = proj(r.labelAt[0], r.labelAt[1]);
        if (!p) return;
        var txt = L(r.shortTh, r.shortEn);
        ctx.font = '700 12px "IBM Plex Sans Thai",system-ui,sans-serif';
        var tw = ctx.measureText(txt).width;
        var pw = tw + 18, ph = 24;
        var px = p.x - pw / 2, py = p.y - ph / 2;
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 6;
        roundRect(ctx, px, py, pw, ph, 12);
        ctx.fillStyle = r.color;
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, p.x, p.y + 0.5);
        ctx.textAlign = "left";
        CLICK_TARGETS.push({ x: p.x, y: p.y, r: Math.max(20, pw / 2), kind: "road", data: r });
      });
    }

    // 9. ไฮไลต์ปลายทางที่เลือก (จุดเหลือง + ป้ายลอย)
    if (STATE.view.type === "dest" && DEST_INDEX[STATE.view.key]) {
      var hits = DEST_INDEX[STATE.view.key].hits;
      hits.forEach(function (h, i) {
        var p = proj(h.fork.lon, h.fork.lat);
        if (!p) return;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffcf33";
        ctx.fill();
        ctx.strokeStyle = "#17211f";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (f.w && (i < 3 || z >= 12.4)) {
          drawSignBox(ctx, p.x, p.y - 6, h.branch, false, isLight);
        }
        CLICK_TARGETS.push({ x: p.x, y: p.y, r: 16, kind: "fork", data: h.fork });
      });
    }

    // 10. ทางแยกที่กำลังขับอยู่: ลูกศรหัวแดง-ขาว + วงแหวนจุดลง + ป้ายทางด่วนบนแผนที่
    if (STATE.view.type === "fork" && DATA.forks[STATE.view.id]) {
      var fk = DATA.forks[STATE.view.id];
      var pf = proj(fk.lon, fk.lat);
      if (pf) {
        // วงแหวนแดงตรงปลายทางออก (ถ้ามี)
        ["L", "R"].forEach(function (sd) {
          var pv = branchPreview(fk, sd);
          if (pv && pv.isExit && pv.endPt) {
            var ep = proj(pv.endPt[0], pv.endPt[1]);
            if (ep) {
              ctx.beginPath();
              ctx.arc(ep.x, ep.y, 7, 0, Math.PI * 2);
              ctx.fillStyle = "#d7263d";
              ctx.fill();
              ctx.strokeStyle = "#fff";
              ctx.lineWidth = 2.2;
              ctx.stroke();
            }
          }
        });

        // หัวลูกศรทิศทางการขับ (แดง-ขาว)
        var relAngle = (fk.hdg - map.getBearing()) * Math.PI / 180;
        ctx.save();
        ctx.translate(pf.x, pf.y);
        ctx.rotate(relAngle);
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(11, 11);
        ctx.lineTo(0, 5);
        ctx.lineTo(-11, 11);
        ctx.closePath();
        ctx.fillStyle = "#e11d48";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();

        // วาดป้ายทางออก/ป้ายฝั่งซ้ายบนแผนที่เมื่อเปิด Sign wording
        if (f.w) {
          var showBranch = (fk.L && fk.L.exit) ? fk.L : (fk.R && fk.R.exit ? fk.R : fk.L);
          var showKey = fk.id + "." + (showBranch === fk.L ? "L" : "R");
          var isCov = STATE.cover && !STATE.uncovered[showKey];
          drawSignBox(ctx, pf.x - 10, pf.y - 12, showBranch, isCov, isLight);
        }
      }
    }
  }

  /* ── กล้องและการเคลื่อนที่ของแผนที่ ── */
  // ความสูงพื้นที่แผนที่จริง (จอลบแถบน้อมรำลึกด้านบน)
  function appH() { return $("#app").clientHeight || window.innerHeight; }

  function mapPadding() {
    var desk = window.matchMedia("(min-width:820px),(min-width:560px) and (max-height:520px)").matches;
    if (desk) return { top: 76, bottom: 32, left: Math.min(410, Math.round(window.innerWidth * 0.44)) + 20, right: 74 };
    var sh = $("#sheet");
    var bh = sh ? Math.min(sh.offsetHeight, appH() * 0.52) : 200;
    return { top: 72, bottom: bh + 18, left: 20, right: 68 };
  }

  function fitBangkok() {
    if (!map) return;
    map.easeTo({
      center: [100.565, 13.755],
      zoom: 11.2,
      bearing: 0,
      pitch: STATE.mode3D ? 56 : 0,
      padding: mapPadding(),
      duration: 750
    });
  }

  function fitNetwork() {
    if (!map) return;
    map.fitBounds([[99.55, 12.70], [102.02, 15.02]], {
      padding: mapPadding(),
      bearing: 0,
      pitch: STATE.mode3D ? 42 : 0,
      duration: 850
    });
  }

  function focusFork(fk) {
    if (!map || !fk) return;
    var bearing = STATE.roadUp ? fk.hdg : 0;
    map.easeTo({
      center: [fk.lon, fk.lat],
      zoom: Math.max(14.3, Math.min(15.4, map.getZoom() < 13.8 ? 14.7 : map.getZoom())),
      bearing: bearing,
      pitch: STATE.mode3D ? 58 : 0,
      padding: mapPadding(),
      duration: 700
    });
  }

  function focusRoad(r) {
    if (!map || !r) return;
    var pts = r.corridor.slice();
    if (r.branches) r.branches.forEach(function (b) { pts = pts.concat(b); });
    var minX = 999, minY = 999, maxX = -999, maxY = -999;
    pts.forEach(function (c) {
      if (c[0] < minX) minX = c[0]; if (c[0] > maxX) maxX = c[0];
      if (c[1] < minY) minY = c[1]; if (c[1] > maxY) maxY = c[1];
    });
    map.fitBounds([[minX, minY], [maxX, maxY]], {
      padding: mapPadding(),
      bearing: 0,
      pitch: STATE.mode3D ? 50 : 0,
      maxZoom: 13.6,
      duration: 750
    });
  }

  /* ── การคำนวณค่าผ่านทางสะสม ── */
  function currentTripTotal() {
    if (!STATE.trip || !STATE.trip.tolls) return 0;
    return STATE.trip.tolls.reduce(function (sum, t) {
      return sum + (t.fares ? (t.fares[STATE.vehicle] || 0) : 0);
    }, 0);
  }

  function renderTollBox(fk) {
    var total = currentTripTotal();
    var tolls = (STATE.trip && STATE.trip.tolls) ? STATE.trip.tolls : [];
    var vcNames = T("vClass");
    var vcShort = T("vShort");

    // ตรวจว่าแยกข้างหน้ามีค่าผ่านทางหรือไม่เพื่อแสดงใน summary
    var nextHint = "";
    if (fk) {
      var lToll = fk.L && fk.L.toll ? (fk.L.toll.fares[STATE.vehicle] || 0) : 0;
      var rToll = fk.R && fk.R.toll ? (fk.R.toll.fares[STATE.vehicle] || 0) : 0;
      if (lToll && !rToll) nextHint = " · " + T("goLeft") + " +" + fmtBaht(lToll);
      else if (rToll && !lToll) nextHint = " · " + T("goRight") + " +" + fmtBaht(rToll);
      else if (lToll && rToll) nextHint = " · +" + fmtBaht(Math.min(lToll, rToll)) + "–" + fmtBaht(Math.max(lToll, rToll));
    }

    var rows = tolls.length
      ? tolls.map(function (t) {
          var amt = t.fares ? (t.fares[STATE.vehicle] || 0) : 0;
          return '<div class="pay"><b>' + fmtBaht(amt) + '</b><div><strong>' + esc(L(t.plazaTh, t.plazaEn)) +
            '</strong><p>' + esc(L(t.whyTh, t.whyEn || t.whyTh)) + '</p></div></div>';
        }).join("") +
        '<div class="pay tot"><b>' + fmtBaht(total) + '</b><div><strong>' + esc(T("tripSummary")) + '</strong></div></div>'
      : '<p class="mute">' + esc(T("nothingYet")) + '</p>';

    var vcBtns = vcNames.map(function (lbl, idx) {
      return '<button type="button" data-vc="' + idx + '" aria-pressed="' + (STATE.vehicle === idx) + '">' + esc(lbl) + '</button>';
    }).join("");

    return '<details class="toll">' +
      '<summary><span>' + esc(T("tollSoFar")) + ' <b>' + fmtBaht(total) + '</b>' + esc(nextHint) + '</span>' +
      '<small>' + esc(vcShort[STATE.vehicle]) + '</small></summary>' +
      rows +
      '<div class="fq vc" role="group" aria-label="' + esc(T("vehicleLabel")) + '">' + vcBtns + '</div>' +
      '<p class="mute" style="font-size:12.5px;margin-bottom:10px">' + esc(T("fareFootnote")) + '</p>' +
    '</details>';
  }

  /* ── เรนเดอร์ SVG ลูกศรป้ายทางแยก + เหรียญความมั่นใจ ── */
  function arrowSvg(side) {
    return side === "L"
      ? '<svg viewBox="0 0 34 40" fill="none" stroke="currentColor" stroke-width="5" aria-hidden="true"><path d="M17 38V26Q17 18 9 10"></path><path d="M1 14L7 5L17 6" stroke-linejoin="round"></path></svg>'
      : '<svg viewBox="0 0 34 40" fill="none" stroke="currentColor" stroke-width="5" aria-hidden="true"><path d="M17 38V26Q17 18 25 10"></path><path d="M17 6L27 5L33 14" stroke-linejoin="round"></path></svg>';
  }

  function confBadgeHtml(br) {
    if (br.conf === "v") {
      return '<span class="cm"><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.5" fill="#148a4e"></circle><path d="M4.4 8.3l2.5 2.5 4.8-5.2" stroke="#fff" stroke-width="2" fill="none"></path></svg>' +
        esc(T("verified")) + (br.date ? " · " + esc(br.date) : "") + '</span>';
    }
    return '<span class="cm"><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.5" fill="#8a5a00"></circle><path d="M5.7 6.2a2.3 2.3 0 1 1 3.3 2.1c-.8.4-1 .8-1 1.5M8 12v.6" stroke="#fff" stroke-width="1.7" fill="none"></path></svg>' +
      esc(T("fromOsm")) + '</span>';
  }

  /* ── ระบบเรนเดอร์เนื้อหาใน Sheet (#body + #foot) ── */
  function setSheetState(snap, extraCls) {
    var sh = $("#sheet");
    if (!sh) return;
    STATE.sheetSnap = snap;
    sh.className = "";
    if (snap && snap !== "default") sh.classList.add(snap);
    if (extraCls) extraCls.split(" ").forEach(function (c) { if (c) sh.classList.add(c); });
  }

  function render() {
    var body = $("#body"), foot = $("#foot");
    if (!body || !foot) return;
    var v = STATE.view;
    foot.innerHTML = "";

    // ซิงค์ข้อความปุ่มบนแถบควบคุม
    var qEl = $("#q");
    if (qEl) qEl.placeholder = T("searchPh");
    var bcSpan = $("#bc span"); if (bcSpan) bcSpan.textContent = T("cover");
    var bnSpan = $("#bn span"); if (bnSpan) bnSpan.textContent = STATE.roadUp ? T("roadUp") : T("northUp");
    var bfSpan = $("#bf span"); if (bfSpan) bfSpan.textContent = T("filter");
    var bxBtn = $("#bx"); if (bxBtn) bxBtn.textContent = T("cancel");
    var b3Btn = $("#b3");
    if (b3Btn) {
      b3Btn.textContent = STATE.mode3D ? "2D" : "3D";
      b3Btn.setAttribute("aria-pressed", String(STATE.mode3D));
    }
    var bcBtn = $("#bc"); if (bcBtn) bcBtn.setAttribute("aria-pressed", String(STATE.cover));
    var bnBtn = $("#bn"); if (bnBtn) bnBtn.setAttribute("aria-pressed", String(STATE.roadUp));
    var blBtn = $("#bl"); if (blBtn) blBtn.textContent = STATE.lang === "th" ? "EN" : "ไทย";
    var btBtn = $("#bt"); if (btBtn) btBtn.textContent = STATE.theme === "dark" ? "☀" : "☾";

    if (v.type === "home") {
      setSheetState(STATE.sheetSnap === "find" ? "default" : "default", "");
      renderHome(body);
    } else if (v.type === "road") {
      setSheetState("mid", "");
      renderRoad(body, ROAD_MAP[v.id]);
    } else if (v.type === "stop") {
      setSheetState("mid", "");
      renderStop(body, STOP_MAP[v.id]);
    } else if (v.type === "fork") {
      setSheetState("mid", "ft fork");
      renderFork(body, foot, DATA.forks[v.id]);
    } else if (v.type === "exit") {
      setSheetState("mid", "");
      renderExit(body, v);
    } else if (v.type === "starts") {
      setSheetState("tall", "");
      renderStarts(body);
    } else if (v.type === "ord") {
      setSheetState("mid", "");
      renderOrdRoad(body, ORD_GROUPS[v.name]);
    } else if (v.type === "dest") {
      setSheetState("mid", "");
      renderDest(body, v.key);
    } else if (v.type === "landmark") {
      setSheetState("mid", "");
      renderLandmark(body, v.data);
    } else if (v.type === "plaza") {
      setSheetState("mid", "");
      renderPlaza(body, v.data);
    } else if (v.type === "filter") {
      setSheetState("tall", "filt");
      renderFilter(body);
    } else if (v.type === "search") {
      setSheetState("find", "find");
      renderSearch(body, v.query);
    }

    body.scrollTop = 0;
    updateHighlights();
  }

  /* ── 1. หน้าแรก (Home) ── */
  function renderHome(el) {
    var destChips = DATA.popularDests.map(function (d) {
      var cnt = DEST_INDEX[d.key] ? DEST_INDEX[d.key].hits.length : 0;
      return '<button type="button" data-w="' + esc(d.key) + '">' + esc(d.th) +
        '<small>' + esc(d.en) + ' · ' + cnt + ' ' + esc(T("signsUnit")) + '</small></button>';
    }).join("");

    var roadRows = DATA.roads.map(function (r) {
      return '<button type="button" class="row" data-r="' + r.id + '">' +
        '<i class="sw" style="background:' + r.color + '"></i>' +
        '<span>' + esc(L(r.th, r.en)) + '<small>' + esc(L2(r.th, r.en)) + ' · ' + r.km + (STATE.lang === "en" ? " km" : " กม.") + '</small></span>' +
      '</button>';
    }).join("");

    el.innerHTML =
      '<div class="brand-pill"><span>รัฐไทยก้าวหน้า</span> · <b>Bangkok Tollway Explorer</b></div>' +
      '<h1>' + esc(T("title")) + '</h1>' +
      '<p class="mute">' + esc(T("subtitle")) + '</p>' +
      '<p class="mute" style="font-size:12.5px;margin-top:2px;color:var(--warn)">⚠ ' + esc(T("disclaimer")) + '</p>' +
      '<button type="button" class="row" data-starts="" style="margin-top:8px">' +
        '<i class="sw in">+</i>' +
        '<span>' + esc(T("startOrd")) + '<small>' + esc(T("startOrdSub")) + ' (' + DATA.entrances.length + ' ' + esc(T("rampsUnit")) + ')</small></span>' +
      '</button>' +
      '<h3>' + esc(T("mostSeen")) + '</h3>' +
      '<p class="mute">' + esc(T("mostSeenSub")) + '</p>' +
      '<div class="chips">' + destChips + '</div>' +
      '<h3>' + esc(T("tollRoads")) + '</h3>' +
      roadRows +
      '<div class="fw" style="margin-top:14px">' +
        '<button type="button" data-fit="b">' + esc(T("showBkk")) + '</button>' +
        '<button type="button" data-fit="a" style="flex:1">' + esc(T("showAll")) + '</button>' +
      '</div>' +
      '<details><summary>' + esc(T("howWorks")) + '</summary>' +
        '<div class="key">' +
          '<svg width="18" height="18" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" fill="#0b4ea2" stroke="#fff" stroke-width="2"/></svg>' +
          '<div><b>' + (STATE.lang === "en" ? "Toll split" : "จุดทางแยกป้าย") + '</b> — ' + (STATE.lang === "en" ? "Pick left or right at each gantry to see the next sign and toll." : "เลือกเลนซ้ายหรือขวาตามป้ายเหนือศีรษะ ระบบจะพาไปดูทางแยกถัดไปพร้อมคำนวณค่าผ่านทางสะสม") + '</div>' +
          '<svg width="18" height="18" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" fill="#0b8f4d"/><path d="M6 11H16M11 6V16" stroke="#fff" stroke-width="2.2"/></svg>' +
          '<div><b>' + (STATE.lang === "en" ? "Way in" : "ทางขึ้นจากถนนทั่วไป") + '</b> — ' + (STATE.lang === "en" ? "Start from ordinary streets like Bang Na-Trat or Vibhavadi Rangsit." : "เลือกถนนที่คุณอยู่เพื่อจำลองการขับขึ้นทางด่วนตั้งแต่ด่านแรก") + '</div>' +
          '<svg width="18" height="18" viewBox="0 0 22 22"><rect x="4" y="4" width="14" height="14" rx="3" fill="#fff" stroke="#1f6fd6" stroke-width="3"/></svg>' +
          '<div><b>' + (STATE.lang === "en" ? "Interchange" : "ต่างระดับ / จุดตัดทางด่วน") + '</b> — ' + (STATE.lang === "en" ? "Connects two or more expressways or motorways." : "จุดเชื่อมระหว่างสายทางด่วนและมอเตอร์เวย์") + '</div>' +
          '<svg width="18" height="18" viewBox="0 0 22 22"><rect x="5" y="5" width="12" height="12" fill="#ffcf33" stroke="#17211f" stroke-width="2"/></svg>' +
          '<div><b>' + (STATE.lang === "en" ? "Toll plaza" : "ด่านเก็บค่าผ่านทาง") + '</b> — ' + (STATE.lang === "en" ? "Tap to see 4-wheel, 6–10-wheel, and >10-wheel fares." : "แตะเพื่อดูอัตราค่าผ่านทาง 3 ประเภทรถ (4 ล้อ / 6–10 ล้อ / >10 ล้อ)") + '</div>' +
        '</div>' +
        '<p class="mute">' + (STATE.lang === "en"
          ? "Blue signs lead along expressways; green signs lead onto motorways or exits to ordinary roads. Use Cover mode to quiz yourself on signs, and 3D mode to inspect multi-level elevated decks."
          : "ป้ายสีน้ำเงิน = เส้นทางบนทางพิเศษ (กทพ.) · ป้ายสีเขียว = ทางออกสู่ถนนทั่วไปหรือมอเตอร์เวย์ (กรมทางหลวง) · กดปุ่ม 'ปิดป้าย' เพื่อฝึกทายป้ายทางแยก และกด '3D' เพื่อดูความสูงทางยกระดับ 3 มิติจากข้อมูล OpenStreetMap") + '</p>' +
        '<p class="mute" style="font-size:12px">' + esc(T("kbdHint")) + '</p>' +
      '</details>' +
      '<details><summary>' + esc(T("howSure")) + '</summary>' +
        '<p class="mute">' + esc(T("fareFootnote")) + '</p>' +
        '<p class="mute">' + (STATE.lang === "en"
          ? "Road geometry combines OpenStreetMap elevated road data (ODbL) from ratthai-kaona with intercity motorway corridors, transit lines, and 50 Bangkok districts."
          : "แนวเส้นทางและระดับความสูง 3 มิติผสานข้อมูล OpenStreetMap (ODbL) จากชุดข้อมูลกรุงเทพฯ ทะลุมิติ ร่วมกับโครงข่ายรถไฟฟ้า 10 สาย และขอบเขต 50 เขต กทม. ของโปรเจกต์ รัฐไทยก้าวหน้า") + '</p>' +
      '</details>';
  }

  /* ── 2. รายละเอียดสายทางด่วน (Road Detail + Timeline) ── */
  function renderRoad(el, r) {
    if (!r) return;
    var stops = DATA.stops.filter(function (s) { return s.r === r.id; });
    var starters = (r.starters || []).map(function (st) {
      return '<button type="button" class="row" data-start-fork="' + st.fork + '">' +
        '<i class="sw" style="background:' + r.color + '"></i>' +
        '<span>' + esc(L(st.labelTh, st.labelEn)) + '<small>' + (STATE.lang === "en" ? "Drive split by split with overhead signs" : "ฝึกอ่านป้ายทีละทางแยก + คำนวณค่าผ่านทาง") + '</small></span>' +
      '</button>';
    }).join("");

    var stopHtml = stops.map(function (st) {
      var cls = "row stop" + (st.type === "J" ? " J" : "") + (r.sign === "mw" ? " mw" : "");
      return '<button type="button" class="' + cls + '" style="--c:' + r.color + '" data-s="' + st.id + '">' +
        '<span>' + esc(L(st.th, st.en)) + '<small>' + esc(L2(st.th, st.en)) + (st.dist ? " · " + esc(st.dist) : "") + '</small></span>' +
        (st.exitNo ? '<span class="no">' + esc(st.exitNo) + '</span>' : '') +
      '</button>';
    }).join("");

    el.innerHTML =
      '<button type="button" class="back" data-home="">' + esc(T("allRoads")) + '</button>' +
      '<div style="display:flex;align-items:center;gap:10px;margin:4px 0">' +
        '<i class="sw" style="background:' + r.color + ';height:12px"></i>' +
        '<h2>' + esc(L(r.th, r.en)) + '</h2>' +
      '</div>' +
      '<p class="mute">' + esc(L2(r.th, r.en)) + '</p>' +
      '<p class="mute"><b>' + esc(L(r.opTh, r.opEn)) + '</b> · ' + esc(L(r.stageTh, r.stageEn)) + '</p>' +
      '<div class="tsum"><b>' + fmtBaht(r.fares[STATE.vehicle]) + '</b> <span class="mute">(' + esc(T("vShort")[STATE.vehicle]) + ')</span>' +
        '<small>' + esc(L(r.tollNoteTh, r.tollNoteEn)) + '</small></div>' +
      (starters ? '<h3>' + esc(T("followTitle")) + '</h3>' + starters : '') +
      '<h3>' + esc(T("stopsTitle")) + ' (' + stops.length + ')</h3>' +
      stopHtml;
  }

  /* ── 3. รายละเอียดจุดต่างระดับ / ทางลง (Stop Detail) ── */
  function renderStop(el, st) {
    if (!st) return;
    var r = ROAD_MAP[st.r];
    var nearPlazas = DATA.plazas.filter(function (p) {
      return haversineKm(st.lat, st.lon, p.lat, p.lon) < 2.4;
    }).slice(0, 4);

    var connHtml = (st.connects || []).map(function (cid) {
      var cr = ROAD_MAP[cid];
      if (!cr) return "";
      return '<button type="button" class="pill" style="background:' + cr.color + '" data-r="' + cr.id + '">' + esc(L(cr.shortTh, cr.shortEn)) + '</button>';
    }).join("");

    var plazaHtml = nearPlazas.map(function (pz) {
      return '<div class="pay"><b>' + fmtBaht(pz.fares[STATE.vehicle]) + '</b><div><strong>' + esc(L(pz.th, pz.en)) +
        '<small>' + esc(T("vShort")[STATE.vehicle]) + ' · 4ล้อ ' + fmtBaht(pz.fares[0]) + ' / 6–10ล้อ ' + fmtBaht(pz.fares[1]) + ' / >10ล้อ ' + fmtBaht(pz.fares[2]) + '</small></strong>' +
        '<p>' + esc(pz.noteTh || "") + '</p></div></div>';
    }).join("");

    el.innerHTML =
      '<button type="button" class="back" data-r="' + st.r + '">← ' + esc(r ? L(r.shortTh, r.shortEn) : T("allRoads")) + '</button>' +
      '<h2>' + esc(L(st.th, st.en)) + '</h2>' +
      '<p class="mute">' + esc(L2(st.th, st.en)) + (st.exitNo ? ' · ' + esc(st.exitNo) : '') + (st.dist ? ' · ' + esc(st.dist) : '') + '</p>' +
      (connHtml ? '<div>' + connHtml + '</div>' : '') +
      (st.roads && st.roads.length ? '<h3>' + esc(T("connectedRoads")) + '</h3><p class="mute">' + esc(st.roads.join(" · ")) + '</p>' : '') +
      (st.fork && DATA.forks[st.fork]
        ? '<div class="fw" style="margin-top:12px"><button type="button" class="primary-btn" data-start-fork="' + st.fork + '">' + esc(T("startFromHere")) + ' →</button></div>'
        : '') +
      (plazaHtml ? '<h3>' + esc(T("plazasNearby")) + '</h3>' + plazaHtml : '') +
      '<div class="act">' +
        '<a href="https://www.google.com/maps/search/?api=1&query=' + st.lat + ',' + st.lon + '" target="_blank" rel="noopener">' + esc(T("googleMaps")) + '</a>' +
        '<a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + st.lat + ',' + st.lon + '&pitch=8&fov=80" target="_blank" rel="noopener">Street View</a>' +
      '</div>';
  }

  /* ── 4. โหมดขับตามป้ายทางแยก (Fork / Gantry Mode) ── */
  function renderFork(el, foot, fk) {
    if (!fk) return;
    var r = ROAD_MAP[fk.r];
    var trail = (STATE.trip && STATE.trip.history && STATE.trip.history.length)
      ? '<p class="trail">' + esc(T("followed")) + ' ' + STATE.trip.history.map(function (h) { return esc(h.label); }).join(" → ") + '</p>'
      : '';

    function sideCard(side, br, colorVar) {
      var uKey = fk.id + "." + side;
      var covered = STATE.cover && !STATE.uncovered[uKey];
      var mwCls = br.sign === "mw" ? " mw" : "";
      var innerW = "";
      if (covered) {
        innerW = '<button type="button" class="cover" data-u="' + uKey + '">' + esc(T("uncoverQ")) +
          '<small>' + esc(T("uncoverTap")) + '</small></button>';
      } else {
        if (br.ex) innerW += '<span class="ex">' + esc(br.ex) + '</span>';
        (br.w || []).forEach(function (w) {
          var bCls = w.badge ? ' class="' + w.badge + '"' : '';
          innerW += '<button type="button"' + bCls + ' data-w="' + esc(w.key || w.th) + '">' +
            esc(w.th) + '<small>' + esc(w.en || "") + '</small></button>';
        });
      }

      var tollTag = "";
      if (br.toll && br.toll.fares) {
        var amt = br.toll.fares[STATE.vehicle] || 0;
        tollTag = amt > 0
          ? '<p class="tl"><b>+' + fmtBaht(amt) + '</b> ' + esc(L(br.toll.plazaTh, br.toll.plazaEn)) + '</p>'
          : '<p class="tl mute">' + esc(L(br.toll.plazaTh, br.toll.plazaEn)) + '</p>';
      } else {
        tollTag = '<p class="tl mute">' + esc(T("noTollSide")) + '</p>';
      }

      var distSub = (br.exit ? T("wayOut") : T("nextSplit")) + " " + fmtDist(br.dist) +
        (br.toll && br.toll.fares && br.toll.fares[STATE.vehicle] > 0 ? " · " + fmtBaht(br.toll.fares[STATE.vehicle]) : "");

      return '<section>' +
        '<div class="sg' + mwCls + '" style="--k:' + colorVar + '"><div>' +
          arrowSvg(side) +
          '<div class="w">' + innerW + '</div>' +
        '</div></div>' +
        confBadgeHtml(br) +
        tollTag +
        '<div class="fw"><button type="button" data-go="' + side + '" style="border-top:4px solid ' + colorVar + '">' +
          '<span><b>' + esc(side === "L" ? T("goLeft") : T("goRight")) + '</b><small>' + esc(distSub) + '</small></span>' +
        '</button></div>' +
      '</section>';
    }

    var svUrl = "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" + fk.lat + "," + fk.lon +
      "&heading=" + fk.hdg + "&pitch=8&fov=80";

    var canBack = !!(STATE.trip && STATE.trip.history && STATE.trip.history.length);

    el.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
        '<button type="button" class="back" ' + (canBack ? 'data-prev=""' : 'data-r="' + fk.r + '"') + '>' +
          (canBack ? esc(T("backToSplit")) : '← ' + esc(r ? L(r.shortTh, r.shortEn) : T("allRoads"))) +
        '</button>' +
        (STATE.cover ? '<span class="quiz-pill">🎯 ' + (STATE.lang === "en" ? "Quiz uncovered: " : "เปิดเฉลยแล้ว ") + STATE.quizRevealed + '</span>' : '') +
      '</div>' +
      '<h2>' + esc(T("splitTitle")) + '</h2>' +
      '<p class="mute">' + esc(r ? L(r.th, r.en) : "") + ' · ' + esc(L(fk.dirTh, fk.dirEn)) + ' · ' + esc(L(fk.nearTh, fk.nearEn)) + '</p>' +
      renderTollBox(fk) +
      trail +
      '<div class="gan">' +
        sideCard("L", fk.L, "#ffcf33") +
        sideCard("R", fk.R, "#37d3ff") +
      '</div>' +
      '<div class="fw" style="margin-top:10px">' +
        '<a href="' + svUrl + '" target="_blank" rel="noopener">' + esc(T("streetView")) + ' ↗</a>' +
      '</div>' +
      '<p class="mute" style="font-size:12.5px;margin-top:10px">' +
        (STATE.lang === "en"
          ? "Solid line = toll road · Red ring = exit · Dashed line = ordinary road joined. Tap any destination name on a sign to highlight all signs pointing there."
          : "เส้นทึบ = แนวทางด่วน · วงแหวนแดง = จุดลงถนนทั่วไป · เส้นประ = ถนนที่เชื่อมต่อ · แตะชื่อปลายทางบนป้ายเพื่อไฮไลต์ทุกแยกที่ชี้ไปที่นั่น") +
      '</p>';

    // Mobile Sticky Footer
    var lSub = (fk.L.exit ? T("wayOut") : T("nextSplit")) + " " + fmtDist(fk.L.dist) +
      (fk.L.toll && fk.L.toll.fares[STATE.vehicle] > 0 ? " · " + fmtBaht(fk.L.toll.fares[STATE.vehicle]) : "");
    var rSub = (fk.R.exit ? T("wayOut") : T("nextSplit")) + " " + fmtDist(fk.R.dist) +
      (fk.R.toll && fk.R.toll.fares[STATE.vehicle] > 0 ? " · " + fmtBaht(fk.R.toll.fares[STATE.vehicle]) : "");

    foot.innerHTML =
      '<button type="button" class="bk" ' + (canBack ? 'data-prev=""' : 'data-home=""') + ' aria-label="Back">←</button>' +
      '<button type="button" data-go="L" style="--k:#ffcf33">' + esc(T("goLeft")) + '<small>' + esc(lSub) + '</small></button>' +
      '<button type="button" data-go="R" style="--k:#37d3ff">' + esc(T("goRight")) + '<small>' + esc(rSub) + '</small></button>';
  }

  /* ── 5. ลงถนนทั่วไปแล้ว (Exit Arrival) ── */
  function renderExit(el, v) {
    var ex = v.exit;
    var r = ROAD_MAP[v.roadId];
    el.innerHTML =
      '<button type="button" class="back" data-prev="">' + esc(T("backToSplit")) + '</button>' +
      '<div class="exit-badge">' + esc(T("exitArrived")) + '</div>' +
      '<h2>' + esc(L(ex.roadTh, ex.roadEn)) + '</h2>' +
      '<p class="mute">' + esc(L2(ex.roadTh, ex.roadEn)) + ' · ' + esc(L(ex.dirTh, ex.dirEn)) + '</p>' +
      (ex.tipTh ? '<div class="tsum"><b>💡 ' + (STATE.lang === "en" ? "Route Tip" : "เกร็ดเส้นทาง") + '</b><small>' + esc(L(ex.tipTh, ex.tipEn || ex.tipTh)) + '</small></div>' : '') +
      renderTollBox(null) +
      '<div class="act">' +
        '<a href="https://www.google.com/maps/search/?api=1&query=' + ex.pt[1] + ',' + ex.pt[0] + '" target="_blank" rel="noopener">' + esc(T("googleMaps")) + '</a>' +
        '<a href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + ex.pt[1] + ',' + ex.pt[0] + '&pitch=8&fov=80" target="_blank" rel="noopener">Street View</a>' +
      '</div>' +
      '<div class="fw" style="margin-top:8px">' +
        '<button type="button" data-home="">' + esc(T("allRoads")) + '</button>' +
        (r ? '<button type="button" data-r="' + r.id + '">' + esc(L(r.shortTh, r.shortEn)) + '</button>' : '') +
      '</div>';
  }

  /* ── 6. เริ่มจากถนนทั่วไป (Ordinary Roads) ── */
  function renderStarts(el) {
    var rows = ORD_LIST.map(function (g) {
      return '<button type="button" class="row" data-ord="' + esc(g.th) + '">' +
        '<i class="sw in">+</i>' +
        '<span>' + esc(L(g.th, g.en)) + '<small>' + esc(L2(g.th, g.en)) + '</small></span>' +
        '<span class="mute" style="flex:none">' + g.list.length + ' ' + esc(T("rampsUnit")) + '</span>' +
      '</button>';
    }).join("");
    el.innerHTML =
      '<button type="button" class="back" data-home="">' + esc(T("allRoads")) + '</button>' +
      '<h2>' + esc(T("startOrd")) + '</h2>' +
      '<p class="mute">' + esc(T("startOrdSub")) + '</p>' +
      rows;
  }

  function renderOrdRoad(el, g) {
    if (!g) return;
    var rows = g.list.map(function (e) {
      var r = ROAD_MAP[e.toRoad];
      var tAmt = e.entryToll ? fmtBaht(e.entryToll.fares[STATE.vehicle]) : (STATE.lang === "en" ? "Free/Ticket" : "รับบัตร/ฟรี");
      return '<button type="button" class="row" data-e="' + e.id + '">' +
        '<i class="sw in">+</i>' +
        '<span>' + esc(L(e.nearTh, e.nearEn)) + ' · ' + esc(L(e.dirTh, e.dirEn)) +
        '<small>→ ' + esc(r ? L(r.th, r.en) : e.toRoad) + ' · ' + tAmt + '</small></span>' +
      '</button>';
    }).join("");
    el.innerHTML =
      '<button type="button" class="back" data-starts="">' + esc(T("ordRoads")) + '</button>' +
      '<h2>' + esc(L(g.th, g.en)) + '</h2>' +
      '<p class="mute">' + esc(L2(g.th, g.en)) + ' · ' + g.list.length + ' ' + esc(T("rampsUnit")) + '</p>' +
      rows;
  }

  /* ── 7. ไฮไลต์ปลายทางบนป้าย (Destination Highlight) ── */
  function renderDest(el, key) {
    var rec = DEST_INDEX[key];
    if (!rec) return;
    var byRoad = {};
    rec.hits.forEach(function (h) {
      if (!byRoad[h.fork.r]) byRoad[h.fork.r] = [];
      byRoad[h.fork.r].push(h);
    });
    var sections = Object.keys(byRoad).map(function (rid) {
      var r = ROAD_MAP[rid];
      var items = byRoad[rid].map(function (h) {
        var others = (h.branch.w || []).filter(function (w) { return (w.key || w.th) !== key; })
          .map(function (w) { return w.th; }).join(", ");
        return '<button type="button" class="row" data-start-fork="' + h.fork.id + '">' +
          '<i class="sw" style="background:' + (h.side === "L" ? "#ffcf33" : "#37d3ff") + '"></i>' +
          '<span>' + esc(L(h.fork.nearTh, h.fork.nearEn)) + ' (' + esc(L(h.fork.dirTh, h.fork.dirEn)) + ')' +
          '<small><b>' + esc(h.side === "L" ? T("keepLeft") : T("keepRight")) + '</b>' +
          (others ? ' · ' + esc(T("sameSign")) + ' ' + esc(others) : '') + '</small></span>' +
        '</button>';
      }).join("");
      return '<h3>' + esc(r ? L(r.th, r.en) : rid) + '</h3>' + items;
    }).join("");

    el.innerHTML =
      '<button type="button" class="back" data-home="">' + esc(T("allRoads")) + '</button>' +
      '<h2>' + esc(rec.th) + '</h2>' +
      '<p class="mute">' + esc(rec.en || "") + ' · ' + rec.hits.length + ' ' + esc(T("signsFound")) + '</p>' +
      sections;
  }

  /* ── 8. แลนด์มาร์ก & ทางขึ้น-ลงใกล้ที่สุด ── */
  function renderLandmark(el, lm) {
    if (!lm) return;
    var nearStops = DATA.stops.map(function (st) {
      return { st: st, d: haversineKm(lm.lat, lm.lon, st.lat, st.lon) };
    }).sort(function (a, b) { return a.d - b.d; }).slice(0, 5);

    var nearRamps = DATA.entrances.map(function (en) {
      return { en: en, d: haversineKm(lm.lat, lm.lon, en.lat, en.lon) };
    }).sort(function (a, b) { return a.d - b.d; }).slice(0, 4);

    el.innerHTML =
      '<button type="button" class="back" data-home="">' + esc(T("allRoads")) + '</button>' +
      '<h2>★ ' + esc(L(lm.th, lm.en)) + '</h2>' +
      '<p class="mute">' + esc(L2(lm.th, lm.en)) + ' · ' + esc(L(lm.catTh, lm.catEn)) + '</p>' +
      '<h3>' + esc(T("nearestExits")) + '</h3>' +
      nearStops.map(function (it) {
        var r = ROAD_MAP[it.st.r];
        return '<button type="button" class="row" data-s="' + it.st.id + '">' +
          '<i class="sw" style="background:' + (r ? r.color : "#1f6fd6") + '"></i>' +
          '<span>' + esc(L(it.st.th, it.st.en)) + '<small>' + esc(r ? L(r.shortTh, r.shortEn) : "") + '</small></span>' +
          '<span class="mute" style="flex:none">' + fmtDist(it.d) + '</span>' +
        '</button>';
      }).join("") +
      '<h3>' + esc(T("nearestRamps")) + '</h3>' +
      nearRamps.map(function (it) {
        var r = ROAD_MAP[it.en.toRoad];
        return '<button type="button" class="row" data-e="' + it.en.id + '">' +
          '<i class="sw in">+</i>' +
          '<span>' + esc(L(it.en.roadTh, it.en.roadEn)) + '<small>→ ' + esc(r ? L(r.shortTh, r.shortEn) : "") + ' (' + esc(L(it.en.nearTh, it.en.nearEn)) + ')</small></span>' +
          '<span class="mute" style="flex:none">' + fmtDist(it.d) + '</span>' +
        '</button>';
      }).join("") +
      '<p class="mute">' + esc(T("straightNote")) + '</p>' +
      '<div class="act"><a href="https://www.google.com/maps/search/?api=1&query=' + lm.lat + ',' + lm.lon + '" target="_blank" rel="noopener">' + esc(T("googleMaps")) + '</a></div>';
  }

  /* ── 9. รายละเอียดด่านเก็บค่าผ่านทาง ── */
  function renderPlaza(el, pz) {
    if (!pz) return;
    var r = ROAD_MAP[pz.r];
    var vcNames = T("vClass");
    el.innerHTML =
      '<button type="button" class="back" data-r="' + pz.r + '">← ' + esc(r ? L(r.shortTh, r.shortEn) : T("allRoads")) + '</button>' +
      '<h2>' + esc(L(pz.th, pz.en)) + '</h2>' +
      '<p class="mute">' + esc(L2(pz.th, pz.en)) + ' · ' + esc(r ? L(r.th, r.en) : "") + '</p>' +
      '<p class="mute">' + esc(pz.noteTh || "") + '</p>' +
      '<h3>' + (STATE.lang === "en" ? "Toll Rates by Vehicle Class" : "อัตราค่าผ่านทางตามประเภทรถ") + '</h3>' +
      pz.fares.map(function (amt, i) {
        return '<div class="pay"><b>' + fmtBaht(amt) + '</b><div><strong>' + esc(vcNames[i]) + '</strong></div></div>';
      }).join("") +
      '<div class="act"><a href="https://www.google.com/maps/search/?api=1&query=' + pz.lat + ',' + pz.lon + '" target="_blank" rel="noopener">' + esc(T("googleMaps")) + '</a></div>';
  }

  /* ── 10. แผงตัวกรองแผนที่ (Filter Panel) ── */
  function renderFilter(el) {
    var f = STATE.filters;
    var presets = T("presets").map(function (p) {
      return '<button type="button" data-fp="' + p.id + '" aria-pressed="' + (STATE.preset === p.id) + '">' + esc(p.label) + '</button>';
    }).join("");

    var pts = [
      { k: "x", th: "ทางลง / ทางออก", en: "Exits", sub: DATA.stops.filter(function (s) { return s.type !== "J"; }).length + (STATE.lang === "en" ? " exits" : " แห่ง"), ico: '<svg width="20" height="20" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" fill="#d7263d"/></svg>' },
      { k: "e", th: "ทางขึ้นถนนทั่วไป", en: "Ways in", sub: DATA.entrances.length + (STATE.lang === "en" ? " ramps" : " จุด"), ico: '<svg width="20" height="20" viewBox="0 0 22 22"><circle cx="11" cy="11" r="9" fill="#0b8f4d"/><path d="M6 11H16M11 6V16" stroke="#fff" stroke-width="2.2"/></svg>' },
      { k: "t", th: "จุดทางแยกป้าย", en: "Toll splits", sub: FORK_LIST.length + (STATE.lang === "en" ? " splits" : " ทางแยก"), ico: '<svg width="20" height="20" viewBox="0 0 22 22"><circle cx="11" cy="11" r="7" fill="#0b4ea2" stroke="#fff" stroke-width="2"/></svg>' },
      { k: "j", th: "ต่างระดับทางด่วน", en: "Interchanges", sub: DATA.stops.filter(function (s) { return s.type === "J"; }).length + (STATE.lang === "en" ? " junctions" : " แห่ง"), ico: '<svg width="20" height="20" viewBox="0 0 22 22"><rect x="4" y="4" width="14" height="14" rx="3" fill="#fff" stroke="#1f6fd6" stroke-width="3"/></svg>' },
      { k: "p", th: "ด่านเก็บค่าผ่านทาง", en: "Toll plazas", sub: DATA.plazas.length + (STATE.lang === "en" ? " plazas" : " ด่าน"), ico: '<svg width="20" height="20" viewBox="0 0 22 22"><rect x="5" y="5" width="12" height="12" fill="#ffcf33" stroke="#17211f" stroke-width="2"/></svg>' },
      { k: "w", th: "ป้ายลอยบนแผนที่", en: "Sign wording", sub: STATE.lang === "en" ? "Show on map" : "แสดงข้อความป้าย", ico: "" },
      { k: "c", th: "เฉพาะป้ายยืนยันแล้ว", en: "Confirmed only", sub: STATE.lang === "en" ? "Verified signs" : "กรองป้ายที่ยืนยัน", ico: "" }
    ];

    var trans = [
      { k: "b", th: "BTS", en: "BTS", sub: "สุขุมวิท · สีลม · สีทอง", ico: '<svg width="20" height="20" viewBox="0 0 22 22"><rect x="2" y="2" width="18" height="18" rx="5" fill="#4f9a14"/><text x="11" y="15.5" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">B</text></svg>' },
      { k: "m", th: "MRT", en: "MRT", sub: "น้ำเงิน · ม่วง · ชมพู · เหลือง", ico: '<svg width="20" height="20" viewBox="0 0 22 22"><rect x="2" y="2" width="18" height="18" rx="5" fill="#1E3A8A"/><text x="11" y="15.5" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">M</text></svg>' },
      { k: "a", th: "ARL / สายสีแดง", en: "ARL & Red Lines", sub: "สุวรรณภูมิ · บางซื่อ–รังสิต", ico: '<svg width="20" height="20" viewBox="0 0 22 22"><rect x="2" y="2" width="18" height="18" rx="5" fill="#B5191E"/><text x="11" y="15.5" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">R</text></svg>' },
      { k: "g", th: "แลนด์มาร์กสำคัญ", en: "Landmarks", sub: DATA.landmarks.length + (STATE.lang === "en" ? " places" : " แห่ง"), ico: '<svg width="20" height="20" viewBox="0 0 22 22"><circle cx="11" cy="11" r="10" fill="#7a3fa8"/><text x="11" y="15" text-anchor="middle" font-size="12" fill="#fff">★</text></svg>' }
    ];

    var bgs = [
      { k: "o", th: "ถนนพื้นราบ", en: "Ordinary roads", sub: STATE.lang === "en" ? "Street grid" : "โครงข่ายถนนทั่วไป" },
      { k: "n", th: "ชื่อถนนบนแผนที่", en: "Road names", sub: STATE.lang === "en" ? "Thai & English" : "ชื่อถนนไทย/อังกฤษ" },
      { k: "d", th: "ขอบเขต 50 เขต กทม.", en: "50 BKK Districts", sub: STATE.lang === "en" ? "Boundaries & names" : "เส้นแบ่งและชื่อเขต" }
    ];

    function gridBtns(list) {
      return '<div class="fg">' + list.map(function (it) {
        return '<button type="button" data-fl="' + it.k + '" aria-pressed="' + (!!f[it.k]) + '">' +
          (it.ico || "") +
          '<span>' + esc(L(it.th, it.en)) + '<small>' + esc(it.sub) + '</small></span>' +
        '</button>';
      }).join("") + '</div>';
    }

    var roadBtns = '<div class="fg">' + DATA.roads.map(function (r) {
      return '<button type="button" class="pk" data-fr="' + r.id + '" aria-pressed="' + (!!f.roads[r.id]) + '">' +
        '<i style="background:' + r.color + '"></i><span>' + esc(L(r.shortTh, r.shortEn)) + '</span>' +
      '</button>';
    }).join("") + '</div>';

    var actR = activeRoadIds();
    el.innerHTML =
      '<div class="fh"><h2>' + esc(T("filterTitle")) + '</h2><button type="button" data-fdone="">' + esc(T("done")) + '</button></div>' +
      '<div class="fq">' + presets + '</div>' +
      '<h3>' + esc(T("secPoints")) + '</h3>' + gridBtns(pts) +
      '<h3>' + esc(T("secTransit")) + '</h3>' + gridBtns(trans) +
      '<h3>' + esc(T("secBg")) + '</h3>' + gridBtns(bgs) +
      '<h3>' + esc(T("secRoads")) + '</h3>' +
      '<p class="mute">' + esc(actR ? T("roadsFilteredHint") : T("roadsAllHint")) + '</p>' +
      roadBtns;
  }

  /* ── 11. ค้นหารวม (Unified Search) ── */
  function renderSearch(el, query) {
    var q = (query || "").trim().toLowerCase();
    if (!q) { renderHome(el); return; }

    var rows = [];
    function pushRow(badgeHtml, title, sub, attrs) {
      rows.push('<button type="button" class="row" ' + attrs + '>' + badgeHtml +
        '<span>' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>');
    }

    // 1. ปลายทางบนป้าย
    Object.keys(DEST_INDEX).forEach(function (k) {
      var d = DEST_INDEX[k];
      if ((d.th + " " + (d.en || "")).toLowerCase().indexOf(q) >= 0) {
        pushRow('<i class="sw" style="background:#0b4ea2;height:14px"></i>', d.th + (d.en ? " " + d.en : ""),
          d.hits.length + " " + T("signsFound"), 'data-w="' + esc(k) + '"');
      }
    });

    // 2. สายทางด่วน 15 สาย
    DATA.roads.forEach(function (r) {
      if ((r.th + " " + r.en + " " + r.shortTh + " " + r.shortEn).toLowerCase().indexOf(q) >= 0) {
        pushRow('<i class="sw" style="background:' + r.color + '"></i>', L(r.th, r.en), L2(r.th, r.en), 'data-r="' + r.id + '"');
      }
    });

    // 3. แลนด์มาร์ก
    DATA.landmarks.forEach(function (lm) {
      if ((lm.th + " " + lm.en + " " + lm.catTh).toLowerCase().indexOf(q) >= 0) {
        pushRow('<i class="sw" style="background:#7a3fa8;width:22px;height:22px;border-radius:50%;color:#fff;display:grid;place-items:center;font-style:normal;font-size:12px">★</i>',
          L(lm.th, lm.en), L2(lm.th, lm.en) + " · " + L(lm.catTh, lm.catEn), 'data-lm="' + lm.id + '"');
      }
    });

    // 4. จุดทางลงและต่างระดับ
    DATA.stops.forEach(function (st) {
      var txt = (st.th + " " + st.en + " " + (st.dist || "") + " " + (st.roads || []).join(" ")).toLowerCase();
      if (txt.indexOf(q) >= 0) {
        var r = ROAD_MAP[st.r];
        pushRow('<i class="sw" style="background:' + (r ? r.color : "#1f6fd6") + '"></i>',
          L(st.th, st.en), (r ? L(r.shortTh, r.shortEn) : "") + (st.exitNo ? " · " + st.exitNo : ""), 'data-s="' + st.id + '"');
      }
    });

    // 5. ด่านเก็บค่าผ่านทาง
    DATA.plazas.forEach(function (pz) {
      if ((pz.th + " " + pz.en).toLowerCase().indexOf(q) >= 0) {
        pushRow('<i class="sw" style="background:#ffcf33;width:16px;height:16px;border:2px solid #17211f"></i>',
          L(pz.th, pz.en), fmtBaht(pz.fares[STATE.vehicle]) + " · " + (ROAD_MAP[pz.r] ? L(ROAD_MAP[pz.r].shortTh, ROAD_MAP[pz.r].shortEn) : ""),
          'data-pz="' + pz.id + '"');
      }
    });

    // 6. สถานีรถไฟฟ้า 10 สาย
    TRANSIT_GEO.stations.features.forEach(function (st) {
      var pr = st.properties;
      if ((pr.name + " " + pr.nameEn + " " + pr.code).toLowerCase().indexOf(q) >= 0) {
        var c = st.geometry.coordinates;
        pushRow('<i class="sw" style="background:' + pr.color + ';width:22px;height:22px;border-radius:5px;color:#fff;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:700">' + (pr.grp === "b" ? "B" : pr.grp === "m" ? "M" : "R") + '</i>',
          pr.name + " (" + pr.code + ")", pr.nameEn + " · " + pr.line,
          'data-fly="' + c[0] + ',' + c[1] + '"');
      }
    });

    // 7. 50 เขต กทม.
    if (window.BKK_GEOJSON) {
      window.BKK_GEOJSON.features.forEach(function (ft) {
        var pr = ft.properties;
        if (("เขต" + pr.name).toLowerCase().indexOf(q) >= 0) {
          pushRow('<i class="sw" style="background:#0089a9"></i>', "เขต" + pr.name,
            STATE.lang === "en" ? "Bangkok District" : "เขตในกรุงเทพมหานคร",
            'data-fly="' + pr.lon + ',' + pr.lat + '"');
        }
      });
    }

    el.innerHTML = rows.length
      ? rows.slice(0, 40).join("")
      : '<p class="mute" style="padding:20px 0;text-align:center">' + esc(T("noResults")) + '</p>';
  }

  /* ── Actions & Navigation ── */
  function startFork(forkId, entryToll, startName) {
    var fk = DATA.forks[forkId];
    if (!fk) return;
    STATE.trip = {
      history: [],
      tolls: entryToll ? [entryToll] : [],
      startName: startName || ""
    };
    STATE.uncovered = {};
    STATE.view = { type: "fork", id: forkId };
    render();
    focusFork(fk);
  }

  function advanceFork(side) {
    if (STATE.view.type !== "fork") return;
    var fk = DATA.forks[STATE.view.id];
    if (!fk || !fk[side]) return;
    var br = fk[side];
    var lbl = (br.w || []).slice(0, 2).map(function (w) { return w.th; }).join(", ") || (side === "L" ? T("goLeft") : T("goRight"));
    if (!STATE.trip) STATE.trip = { history: [], tolls: [] };
    var addedToll = br.toll && br.toll.fares && (br.toll.fares[0] > 0 || br.toll.fares[1] > 0) ? br.toll : null;
    STATE.trip.history.push({ forkId: fk.id, side: side, label: lbl, hadToll: !!addedToll });
    if (addedToll) STATE.trip.tolls.push(addedToll);

    if (br.next && DATA.forks[br.next]) {
      STATE.view = { type: "fork", id: br.next };
      render();
      focusFork(DATA.forks[br.next]);
    } else if (br.exit) {
      STATE.view = { type: "exit", exit: br.exit, roadId: fk.r };
      render();
      map.easeTo({
        center: br.exit.pt,
        zoom: 15.0,
        bearing: STATE.roadUp ? fk.hdg : 0,
        pitch: STATE.mode3D ? 55 : 0,
        padding: mapPadding(),
        duration: 700
      });
    }
  }

  function stepBack() {
    if (!STATE.trip || !STATE.trip.history || !STATE.trip.history.length) {
      STATE.view = { type: "home" };
      render();
      fitBangkok();
      return;
    }
    var last = STATE.trip.history.pop();
    if (last.hadToll && STATE.trip.tolls.length) STATE.trip.tolls.pop();
    STATE.view = { type: "fork", id: last.forkId };
    render();
    focusFork(DATA.forks[last.forkId]);
  }

  function applyPreset(id) {
    STATE.preset = id;
    var f = STATE.filters;
    f.x = (id === "all" || id === "x");
    f.e = (id === "all" || id === "e");
    f.t = (id === "all" || id === "t");
    f.j = (id === "all");
    f.p = (id === "all");
    if (id === "c") { f.x = f.e = f.t = f.j = f.p = false; }
    applyMapFilters();
    render();
  }

  function switchTheme() {
    STATE.theme = STATE.theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", STATE.theme);
    try { localStorage.setItem("md-theme", STATE.theme); } catch (e) {}
    if (map) {
      STATE.mapReady = false;
      map.setStyle(mapStyleUrl(STATE.theme));
      map.once("style.load", function () {
        STATE.mapReady = true;
        addMapLayers();
      });
    }
    render();
  }

  function toggle3D() {
    STATE.mode3D = !STATE.mode3D;
    if (map && STATE.mapReady) {
      applyMapFilters();
      map.easeTo({
        pitch: STATE.mode3D ? 58 : 0,
        zoom: STATE.mode3D ? Math.max(13.2, map.getZoom()) : map.getZoom(),
        duration: 650
      });
    }
    render();
  }

  /* ── Drag-to-Snap Bottom Sheet (สำหรับมือถือ) ── */
  function initSheetDrag() {
    var grab = $("#grab"), sh = $("#sheet");
    if (!grab || !sh) return;
    var startY = 0, startH = 0, dragging = false;
    var snaps = [
      { cls: "low", pct: 0.12 },
      { cls: "default", pct: 0.40 },
      { cls: "mid", pct: 0.54 },
      { cls: "tall", pct: 0.84 }
    ];

    grab.addEventListener("pointerdown", function (e) {
      dragging = true;
      startY = e.clientY;
      startH = sh.offsetHeight;
      sh.classList.add("drag");
      grab.setPointerCapture(e.pointerId);
    });
    grab.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var nh = Math.max(74, Math.min(appH() - 66, startH + (startY - e.clientY)));
      sh.style.height = nh + "px";
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      sh.classList.remove("drag");
      var pct = sh.offsetHeight / appH();
      sh.style.height = "";
      var best = snaps[0], bestD = 99;
      snaps.forEach(function (sn) {
        var d = Math.abs(sn.pct - pct);
        if (d < bestD) { bestD = d; best = sn; }
      });
      var extras = [];
      if (sh.classList.contains("ft")) extras.push("ft");
      if (sh.classList.contains("fork")) extras.push("fork");
      if (sh.classList.contains("filt")) extras.push("filt");
      setSheetState(best.cls, extras.join(" "));
      if (map) setTimeout(function () { map.resize(); scheduleLabDraw(); }, 220);
    }
    grab.addEventListener("pointerup", endDrag);
    grab.addEventListener("pointercancel", endDrag);
    grab.addEventListener("click", function () {
      var order = ["low", "default", "mid", "tall"];
      var cur = order.indexOf(STATE.sheetSnap);
      var nxt = order[(cur + 1) % order.length];
      var extras = [];
      if (sh.classList.contains("ft")) extras.push("ft");
      if (sh.classList.contains("fork")) extras.push("fork");
      if (sh.classList.contains("filt")) extras.push("filt");
      setSheetState(nxt, extras.join(" "));
    });
  }

  /* ── ผูกเหตุการณ์คลิกทั้งหมด (Delegated Events) ── */
  function bindEvents() {
    var sheet = $("#sheet");
    sheet.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;

      if (btn.hasAttribute("data-home")) {
        STATE.view = { type: "home" };
        $("#q").value = "";
        render();
        fitBangkok();
        return;
      }
      if (btn.hasAttribute("data-starts")) {
        STATE.view = { type: "starts" };
        render();
        return;
      }
      if (btn.hasAttribute("data-ord")) {
        STATE.view = { type: "ord", name: btn.getAttribute("data-ord") };
        render();
        return;
      }
      if (btn.hasAttribute("data-r")) {
        var rid = btn.getAttribute("data-r");
        STATE.view = { type: "road", id: rid };
        render();
        focusRoad(ROAD_MAP[rid]);
        return;
      }
      if (btn.hasAttribute("data-s")) {
        var st = STOP_MAP[btn.getAttribute("data-s")];
        if (st) {
          STATE.view = { type: "stop", id: st.id };
          render();
          map.easeTo({ center: [st.lon, st.lat], zoom: 14.5, bearing: 0, pitch: STATE.mode3D ? 55 : 0, padding: mapPadding(), duration: 650 });
        }
        return;
      }
      if (btn.hasAttribute("data-e")) {
        var eid = btn.getAttribute("data-e");
        var en = DATA.entrances.filter(function (x) { return x.id === eid; })[0];
        if (en && en.fork) startFork(en.fork, en.entryToll, en.roadTh);
        return;
      }
      if (btn.hasAttribute("data-start-fork")) {
        startFork(btn.getAttribute("data-start-fork"), null, "");
        return;
      }
      if (btn.hasAttribute("data-go")) {
        advanceFork(btn.getAttribute("data-go"));
        return;
      }
      if (btn.hasAttribute("data-prev")) {
        stepBack();
        return;
      }
      if (btn.hasAttribute("data-w")) {
        var wk = btn.getAttribute("data-w");
        if (DEST_INDEX[wk]) {
          STATE.view = { type: "dest", key: wk };
          render();
          // ซูมให้เห็นจุดไฮไลต์ทั้งหมด
          var hits = DEST_INDEX[wk].hits;
          if (hits.length === 1) {
            map.easeTo({ center: [hits[0].fork.lon, hits[0].fork.lat], zoom: 13.5, bearing: 0, padding: mapPadding(), duration: 650 });
          } else if (hits.length > 1) {
            var b = [[999, 999], [-999, -999]];
            hits.forEach(function (h) {
              if (h.fork.lon < b[0][0]) b[0][0] = h.fork.lon;
              if (h.fork.lat < b[0][1]) b[0][1] = h.fork.lat;
              if (h.fork.lon > b[1][0]) b[1][0] = h.fork.lon;
              if (h.fork.lat > b[1][1]) b[1][1] = h.fork.lat;
            });
            map.fitBounds(b, { padding: mapPadding(), bearing: 0, maxZoom: 13.2, duration: 750 });
          }
        }
        return;
      }
      if (btn.hasAttribute("data-u")) {
        var uk = btn.getAttribute("data-u");
        STATE.uncovered[uk] = true;
        STATE.quizRevealed++;
        render();
        return;
      }
      if (btn.hasAttribute("data-vc")) {
        STATE.vehicle = parseInt(btn.getAttribute("data-vc"), 10) || 0;
        render();
        var dt = $("#body details.toll");
        if (dt) dt.open = true;
        return;
      }
      if (btn.hasAttribute("data-fit")) {
        if (btn.getAttribute("data-fit") === "a") fitNetwork();
        else fitBangkok();
        return;
      }
      if (btn.hasAttribute("data-lm")) {
        var lid = btn.getAttribute("data-lm");
        var lm = DATA.landmarks.filter(function (x) { return x.id === lid; })[0];
        if (lm) {
          STATE.view = { type: "landmark", data: lm };
          render();
          map.easeTo({ center: [lm.lon, lm.lat], zoom: 14.2, bearing: 0, padding: mapPadding(), duration: 650 });
        }
        return;
      }
      if (btn.hasAttribute("data-pz")) {
        var pid = btn.getAttribute("data-pz");
        var pz = DATA.plazas.filter(function (x) { return x.id === pid; })[0];
        if (pz) {
          STATE.view = { type: "plaza", data: pz };
          render();
          map.easeTo({ center: [pz.lon, pz.lat], zoom: 14.5, bearing: 0, padding: mapPadding(), duration: 650 });
        }
        return;
      }
      if (btn.hasAttribute("data-fly")) {
        var ll = btn.getAttribute("data-fly").split(",").map(Number);
        STATE.view = { type: "home" };
        $("#q").value = "";
        render();
        map.easeTo({ center: ll, zoom: 14.2, bearing: 0, padding: mapPadding(), duration: 700 });
        return;
      }
      if (btn.hasAttribute("data-fdone")) {
        STATE.view = STATE.prevView || { type: "home" };
        STATE.prevView = null;
        render();
        return;
      }
      if (btn.hasAttribute("data-fp")) {
        applyPreset(btn.getAttribute("data-fp"));
        return;
      }
      if (btn.hasAttribute("data-fl")) {
        var fk = btn.getAttribute("data-fl");
        STATE.filters[fk] = !STATE.filters[fk];
        STATE.preset = "custom";
        applyMapFilters();
        render();
        return;
      }
      if (btn.hasAttribute("data-fr")) {
        var fr = btn.getAttribute("data-fr");
        STATE.filters.roads[fr] = !STATE.filters.roads[fr];
        if (!STATE.filters.roads[fr]) delete STATE.filters.roads[fr];
        applyMapFilters();
        render();
        return;
      }
    });

    // ปุ่มแถบบน & แถบขวา
    $("#bh").addEventListener("click", function () {
      $("#q").value = "";
      STATE.view = { type: "home" };
      STATE.trip = null;
      render();
      fitBangkok();
    });
    $("#b3").addEventListener("click", toggle3D);
    $("#bc").addEventListener("click", function () {
      STATE.cover = !STATE.cover;
      if (STATE.cover) STATE.uncovered = {};
      render();
    });
    $("#bn").addEventListener("click", function () {
      STATE.roadUp = !STATE.roadUp;
      render();
      if (STATE.view.type === "fork" && DATA.forks[STATE.view.id]) {
        focusFork(DATA.forks[STATE.view.id]);
      } else {
        map.easeTo({ bearing: 0, duration: 400 });
      }
    });
    $("#bf").addEventListener("click", function () {
      if (STATE.view.type === "filter") {
        STATE.view = STATE.prevView || { type: "home" };
        STATE.prevView = null;
      } else {
        STATE.prevView = STATE.view;
        STATE.view = { type: "filter" };
      }
      render();
    });
    $("#bl").addEventListener("click", function () {
      STATE.lang = STATE.lang === "th" ? "en" : "th";
      document.documentElement.lang = STATE.lang;
      render();
    });
    $("#bt").addEventListener("click", switchTheme);

    // ช่องค้นหา
    var qEl = $("#q");
    qEl.addEventListener("focus", function () {
      if (qEl.value.trim()) {
        STATE.view = { type: "search", query: qEl.value };
        render();
      }
    });
    qEl.addEventListener("input", function () {
      var val = qEl.value.trim();
      if (!val) {
        if (STATE.view.type === "search") {
          STATE.view = { type: "home" };
          render();
        }
        return;
      }
      STATE.view = { type: "search", query: val };
      render();
    });
    $("#bx").addEventListener("click", function () {
      qEl.value = "";
      qEl.blur();
      STATE.view = { type: "home" };
      render();
    });

    // คีย์ลัดแป้นพิมพ์
    document.addEventListener("keydown", function (e) {
      if (document.activeElement && document.activeElement.tagName === "INPUT") {
        if (e.key === "Escape") { qEl.value = ""; qEl.blur(); STATE.view = { type: "home" }; render(); }
        return;
      }
      if (e.key === "/" ) { e.preventDefault(); qEl.focus(); }
      else if (e.key === "ArrowLeft" && STATE.view.type === "fork") { e.preventDefault(); advanceFork("L"); }
      else if (e.key === "ArrowRight" && STATE.view.type === "fork") { e.preventDefault(); advanceFork("R"); }
      else if (e.key === "Backspace" && (STATE.view.type === "fork" || STATE.view.type === "exit")) { e.preventDefault(); stepBack(); }
      else if (e.key.toLowerCase() === "c") { STATE.cover = !STATE.cover; if (STATE.cover) STATE.uncovered = {}; render(); }
      else if (e.key === "3") { toggle3D(); }
      else if (e.key === "Escape") { STATE.view = { type: "home" }; render(); fitBangkok(); }
    });
  }

  /* ── เริ่มต้นแผนที่ MapLibre GL v5 ── */
  function initMap() {
    document.documentElement.setAttribute("data-theme", STATE.theme);
    labCanvas = $("#lab");
    labCtx = labCanvas ? labCanvas.getContext("2d") : null;

    map = new maplibregl.Map({
      container: "map",
      style: mapStyleUrl(STATE.theme),
      center: [100.565, 13.755],
      zoom: 11.2,
      minZoom: 7.2,
      maxZoom: 18,
      maxPitch: 68,
      attributionControl: { compact: true }
    });

    map.on("load", function () {
      STATE.mapReady = true;
      addMapLayers();
      var ld = $("#load");
      if (ld) {
        var hideLoad = function () { if (ld) ld.style.display = "none"; };
        map.once("idle", hideLoad);
        setTimeout(hideLoad, 1200);
      }
    });

    map.on("move", scheduleLabDraw);
    map.on("resize", scheduleLabDraw);

    // คลิกบนแผนที่ (เช็คหมุด Canvas Overlay ก่อน แล้วค่อยเช็คเส้นทางด่วน)
    map.on("click", function (e) {
      var pt = e.point;
      var best = null, bestD = 999;
      for (var i = CLICK_TARGETS.length - 1; i >= 0; i--) {
        var t = CLICK_TARGETS[i];
        var d = Math.hypot(pt.x - t.x, pt.y - t.y);
        if (d <= t.r && d < bestD) { bestD = d; best = t; }
      }
      if (best) {
        if (best.kind === "fork") { startFork(best.data.id, null, ""); return; }
        if (best.kind === "stop") {
          STATE.view = { type: "stop", id: best.data.id };
          render();
          map.easeTo({ center: [best.data.lon, best.data.lat], zoom: Math.max(14.2, map.getZoom()), bearing: 0, padding: mapPadding(), duration: 550 });
          return;
        }
        if (best.kind === "entrance") { startFork(best.data.fork, best.data.entryToll, best.data.roadTh); return; }
        if (best.kind === "landmark") {
          STATE.view = { type: "landmark", data: best.data };
          render();
          map.easeTo({ center: [best.data.lon, best.data.lat], zoom: Math.max(14, map.getZoom()), bearing: 0, padding: mapPadding(), duration: 550 });
          return;
        }
        if (best.kind === "plaza") {
          STATE.view = { type: "plaza", data: best.data };
          render();
          map.easeTo({ center: [best.data.lon, best.data.lat], zoom: Math.max(14.2, map.getZoom()), bearing: 0, padding: mapPadding(), duration: 550 });
          return;
        }
        if (best.kind === "road") {
          STATE.view = { type: "road", id: best.data.id };
          render();
          focusRoad(best.data);
          return;
        }
      }

      // เช็คการคลิกโดนเส้นทางด่วนบนชั้น MapLibre
      if (map.getLayer("toll-roads-line")) {
        var hits = map.queryRenderedFeatures(pt, { layers: ["toll-roads-line", "toll-roads-partial"] });
        if (hits && hits.length) {
          var rid = hits[0].properties.road;
          if (ROAD_MAP[rid]) {
            STATE.view = { type: "road", id: rid };
            render();
            focusRoad(ROAD_MAP[rid]);
          }
        }
      }
    });

    map.on("mousemove", function (e) {
      var pt = e.point, hit = false;
      for (var i = CLICK_TARGETS.length - 1; i >= 0; i--) {
        var t = CLICK_TARGETS[i];
        if (Math.hypot(pt.x - t.x, pt.y - t.y) <= t.r) { hit = true; break; }
      }
      if (!hit && STATE.mapReady && map.getLayer("toll-roads-line")) {
        var qh = map.queryRenderedFeatures(pt, { layers: ["toll-roads-line", "toll-roads-partial"] });
        if (qh && qh.length) hit = true;
      }
      map.getCanvas().style.cursor = hit ? "pointer" : "";
    });

    // รองรับ deep-link เช่น bkk-tollway.html#road=sr หรือ #fork=sr_vm_w
    var hash = location.hash.replace(/^#/, "");
    if (hash) {
      var mR = /road=([a-z0-9]+)/i.exec(hash);
      var mF = /fork=([a-z0-9_]+)/i.exec(hash);
      if (mF && DATA.forks[mF[1]]) {
        map.once("load", function () { startFork(mF[1], null, ""); });
      } else if (mR && ROAD_MAP[mR[1]]) {
        map.once("load", function () { STATE.view = { type: "road", id: mR[1] }; render(); focusRoad(ROAD_MAP[mR[1]]); });
      }
    }
  }

  function boot() {
    initSheetDrag();
    bindEvents();
    render();
    initMap();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
