/**
 * bkk-bus-road.js
 * จัดแนวเส้นทางรถเมล์ (GTFS) ให้ทับถนนของแผนที่ฐาน — ใช้โดย bkk-bus3d.js
 *
 * เส้นทางใน GTFS คลาดจากถนนของแผนที่ราว 1–10 ม. และเดิมเลื่อนรถไปทางซ้ายอีก 2.6 ม. เสมอ
 * บนถนนวันเวย์ (เส้นอยู่กลางผิวทางแล้ว) รถจึงไปอยู่ริมหรือนอกถนน
 * โมดูลนี้อ่านเส้นถนนจาก vector tile ที่แผนที่โหลดอยู่แล้ว (ชั้น transportation, z14 — ไม่โหลดอะไรเพิ่ม)
 * แล้วจับคู่ทั้งเส้นทางด้วย Viterbi: ใกล้เส้นเดิม + ทิศตรง (ไม่ย้อนวันเวย์) + ไม่กระโดดข้ามถนนคู่ขนานไปมา
 * ช่วงที่ไม่มีถนนให้จับคู่ หรือ tile ยังไม่มา = ใช้เส้นเดิม
 *
 * sh (เส้นทาง) = { n, x, y, cum, len, bb } หน่วยเมตรในฉาก · ผลเก็บไว้ที่ sh.road
 */
(function () {
  "use strict";

  var TZ = 14, MIN_ZOOM = 14;       // tile ละเอียดสุดของแผนที่ฐาน
  var STEP = 8;                     // ระยะระหว่างจุดตัวอย่างบนเส้นทาง (ม.)
  var REACH = 35;                   // หาถนนไกลสุดจากเส้นเดิม (ม.)
  var SIGMA = 8, JUMP = 0.8;        // ความคลาดของ GTFS (ม.) · ค่าปรับต่อเมตรเมื่อย้ายแนว
  var MIN_COS = 0.5, MAX_CAND = 8;
  var OFF_COST = 12, OFF_SWITCH = 6; // ค่าของการ "ไม่จับคู่"
  var CELL = 64, MAX_TILES = 80, BUDGET = 6;
  var LANE = 2.6, LANE_SMALL = 1.5; // ถนนสวนทาง: ชิดซ้ายจากเส้นกลาง (ม.) · วันเวย์: เส้นคือกลางช่องทางอยู่แล้ว
  // ค่าปรับตามชนิดถนน — ชนิดที่ไม่อยู่ในนี้ (ทางเดิน ราง กำลังก่อสร้าง) ไม่ใช้
  var CLASS = { motorway: 0, trunk: 0, primary: 0, secondary: 0, tertiary: 0, minor: 0.4, busway: 0, bus_guideway: 0, service: 1.5 };

  function create(map, toLocal) {
    var tiles = {}, nTiles = 0, version = 0, dirty = true, lastRead = -1e9;
    var seg, grid;
    function reset() { tiles = {}; nTiles = 0; seg = []; grid = new Map(); version++; }
    reset();
    map.on("moveend", function () { dirty = true; });
    map.on("sourcedata", function (e) { if (e.sourceId === "openmaptiles") dirty = true; });

    function tileOf(x, y) {         // พิกัดฉาก → เลข tile: ฉากเป็น Mercator เชิงเส้น จึงใช้สเกลเดียวได้
      return Math.floor(tileOf.ax + x * tileOf.bx) + "/" + Math.floor(tileOf.ay + y * tileOf.by);
    }
    (function () {
      var N = Math.pow(2, TZ);
      function mx(lon) { return (180 + lon) / 360 * N; }
      function my(lat) { return (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360 * N; }
      var a = toLocal(100.3, 13.6), b = toLocal(100.8, 13.9), ax = a.x, ay = a.y;
      tileOf.bx = (mx(100.8) - mx(100.3)) / (b.x - ax); tileOf.ax = mx(100.3) - ax * tileOf.bx;
      tileOf.by = (my(13.9) - my(13.6)) / (b.y - ay); tileOf.ay = my(13.6) - ay * tileOf.by;
    })();

    function addSeg(x0, y0, x1, y1, one, pen, lane) {
      var L = Math.hypot(x1 - x0, y1 - y0);
      if (L < 0.05) return;
      var i = seg.length, ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      seg.push({ x: x0, y: y0, ux: ux, uy: uy, L: L, one: one, pen: pen, lane: lane });
      var last = null;
      for (var d = 0; ; d = Math.min(L, d + CELL / 4)) {
        var key = Math.floor((x0 + ux * d) / CELL) * 65536 + Math.floor((y0 + uy * d) / CELL);
        if (key !== last) { var c = grid.get(key); if (c) c.push(i); else grid.set(key, [i]); last = key; }
        if (d >= L) break;
      }
    }
    function addFeature(f) {
      var p = f.properties, pen = CLASS[p.class];
      if (pen == null) return;
      if (p.brunnel === "bridge" || p.brunnel === "tunnel") pen += 1.5;   // รถวาดที่ระดับพื้น → เลือกถนนพื้นก่อนถ้าใกล้พอกัน
      if (p.ramp) pen += 0.3;
      var one = +p.oneway || 0;
      var lane = one ? 0 : p.class === "minor" || p.class === "service" ? LANE_SMALL : LANE;
      var g = f.geometry, lines = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
      lines.forEach(function (c) {
        var a = toLocal(c[0][0], c[0][1]), ax = a.x, ay = a.y;
        for (var i = 1; i < c.length; i++) {
          var b = toLocal(c[i][0], c[i][1]), bx = b.x, by = b.y;
          if (one < 0) addSeg(bx, by, ax, ay, 1, pen, lane); else addSeg(ax, ay, bx, by, one, pen, lane);
          ax = bx; ay = by;
        }
      });
    }
    /* อ่านถนนจาก tile ใหม่ที่โหลดเสร็จ (แต่ละ tile อ่านครั้งเดียว) */
    function read(z) {
      var ms = performance.now();
      if (!dirty || z < MIN_ZOOM || ms - lastRead < 400 || !map.getSource("openmaptiles")) return;
      dirty = false; lastRead = ms;
      if (nTiles > MAX_TILES) reset();
      var fresh = {}, any = false;
      map.querySourceFeatures("openmaptiles", { sourceLayer: "transportation" }).forEach(function (f) {
        if (f._z !== TZ) return;                     // tile หยาบ (ไกล ๆ ตอนเอียงกล้อง) เส้นถูกลดรายละเอียด → ไม่ใช้
        var key = f._x + "/" + f._y;
        if (tiles[key]) return;
        fresh[key] = any = true;
        addFeature(f);
      });
      if (!any) return;
      for (var k in fresh) { tiles[k] = true; nTiles++; }
      version++;
    }

    /* จุดบนเส้นเดิมที่ระยะ s (คำนวณเรียงหน้า → จำตำแหน่งล่าสุดไว้) */
    function sample(sh, N) {
      var X = new Float32Array(N), Y = new Float32Array(N), j = 0;
      for (var i = 0; i < N; i++) {
        var s = Math.min(sh.len, i * STEP);
        while (j < sh.n - 2 && sh.cum[j + 1] < s) j++;
        var L = sh.cum[j + 1] - sh.cum[j], f = L > 0 ? (s - sh.cum[j]) / L : 0;
        X[i] = sh.x[j] + (sh.x[j + 1] - sh.x[j]) * f; Y[i] = sh.y[j] + (sh.y[j + 1] - sh.y[j]) * f;
      }
      return { N: N, X: X, Y: Y, mx: X.slice(), my: Y.slice(), lane: new Float32Array(N).fill(LANE), on: new Uint8Array(N), covered: 0, ver: -1 };
    }
    function candidates(x, y, hx, hy) {
      var out = [{ dx: 0, dy: 0, c: OFF_COST, off: true, lane: LANE }], seen = {};
      for (var gx = Math.floor((x - REACH) / CELL); gx <= Math.floor((x + REACH) / CELL); gx++)
        for (var gy = Math.floor((y - REACH) / CELL); gy <= Math.floor((y + REACH) / CELL); gy++) {
          var cell = grid.get(gx * 65536 + gy);
          if (!cell) continue;
          for (var q = 0; q < cell.length; q++) {
            var si = cell[q], s = seg[si];
            if (seen[si]) continue; seen[si] = 1;
            var cos = s.ux * hx + s.uy * hy;
            if (!s.one) cos = Math.abs(cos);
            if (cos < MIN_COS) continue;
            var t = Math.max(0, Math.min(s.L, (x - s.x) * s.ux + (y - s.y) * s.uy));
            var dx = s.x + s.ux * t - x, dy = s.y + s.uy * t - y, d2 = dx * dx + dy * dy;
            if (d2 > REACH * REACH) continue;
            out.push({ dx: dx, dy: dy, c: d2 / (SIGMA * SIGMA) + (1 - cos) * 8 + s.pen, off: false, lane: s.lane });
          }
        }
      if (out.length > MAX_CAND) { out.sort(function (a, b) { return a.c - b.c; }); out.length = MAX_CAND; }
      return out;
    }
    function solve(r, a, b) {       // จับคู่ช่วงตัวอย่าง a..b (รวมปลาย)
      var cols = [], i, k, p;
      for (i = a; i <= b; i++) {
        var i0 = Math.max(0, i - 1), i1 = Math.min(r.N - 1, i + 1), hx = r.X[i1] - r.X[i0], hy = r.Y[i1] - r.Y[i0], hl = Math.hypot(hx, hy) || 1;
        var C = candidates(r.X[i], r.Y[i], hx / hl, hy / hl), P = cols[cols.length - 1];
        for (k = 0; k < C.length; k++) {
          var c = C[k], best = 0, from = null;
          if (P) {
            best = Infinity;
            for (p = 0; p < P.length; p++) {
              var o = P[p], tr = o.off !== c.off ? OFF_SWITCH : JUMP * Math.hypot(c.dx - o.dx, c.dy - o.dy);
              if (o.t + tr < best) { best = o.t + tr; from = o; }
            }
          }
          c.t = best + c.c; c.from = from;
        }
        cols.push(C);
      }
      var cur = cols[cols.length - 1].reduce(function (m, c) { return c.t < m.t ? c : m; });
      var n = b - a + 1, ox = new Float32Array(n), oy = new Float32Array(n);
      for (i = n - 1; i >= 0; i--) { ox[i] = cur.dx; oy[i] = cur.dy; r.lane[a + i] = cur.lane; r.on[a + i] = cur.off ? 0 : 1; cur = cur.from; }
      // จุดย้ายแนว (เช่น ทางหลัก → ทางขนาน): กระจายการเลื่อนข้างให้เป็นการเปลี่ยนเลน ไม่ใช่หักข้างทันที
      var sx = ox.slice(), sy = oy.slice(), W = 3;
      for (i = 1; i < n; i++) {
        if (Math.hypot(ox[i] - ox[i - 1], oy[i] - oy[i - 1]) < 5) continue;
        var l = Math.max(0, i - 1 - W), h = Math.min(n - 1, i + W);
        for (k = l; k <= h; k++) {
          var f = (k - l) / (h - l); f = f * f * (3 - 2 * f);
          sx[k] = ox[l] + (ox[h] - ox[l]) * f; sy[k] = oy[l] + (oy[h] - oy[l]) * f;
        }
      }
      for (i = 0; i < n; i++) { r.mx[a + i] = r.X[a + i] + sx[i]; r.my[a + i] = r.Y[a + i] + sy[i]; }
    }
    /* คืน true ถ้าแนวของเส้นนี้เปลี่ยน */
    function match(sh) {
      var r = sh.road || (sh.road = sample(sh, Math.max(2, Math.ceil(sh.len / STEP) + 1)));
      r.ver = version;
      var cov = new Uint8Array(r.N), n = 0, i, a = -1;
      for (i = 0; i < r.N; i++) if (tiles[tileOf(r.X[i], r.Y[i])]) { cov[i] = 1; n++; }
      // ล้าง tile เก่าแล้ว (reset) ช่วงที่เคยจับคู่ไว้ยังใช้ได้ — ทำใหม่เฉพาะช่วงที่มีถนนอยู่ตอนนี้
      if (!n || (n === r.covered && r.epoch === tiles)) return false;
      r.covered = n; r.epoch = tiles;
      for (i = 0; i <= r.N; i++) {
        if (i < r.N && cov[i]) { if (a < 0) a = i; }
        else if (a >= 0) { solve(r, a, i - 1); a = -1; }
      }
      return true;
    }

    var P0 = {}, P1 = {};
    function pointAt(r, len, s, o) {
      s = Math.max(0, Math.min(len, s));
      var i = Math.min(r.N - 2, Math.floor(s / STEP)), s0 = i * STEP, s1 = Math.min(len, s0 + STEP), f = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
      o.x = r.mx[i] + (r.mx[i + 1] - r.mx[i]) * f; o.y = r.my[i] + (r.my[i + 1] - r.my[i]) * f;
      o.lane = r.lane[i] + (r.lane[i + 1] - r.lane[i]) * f;
      o.on = r.on[i] || r.on[i + 1];
      return o;
    }
    return {
      /* เรียกทุกเฟรม: อ่าน tile ใหม่ แล้วจับคู่เส้นทางของรถที่เห็นอยู่ภายในเวลาที่กำหนด · onChange(sh) เมื่อแนวเปลี่ยน */
      update: function (z, list, visible, onChange) {
        read(z);
        if (z < MIN_ZOOM || !nTiles) return;
        var t0 = performance.now();
        for (var i = 0; i < list.length; i++) {
          var sh = list[i].t.sh;
          if ((sh.road && sh.road.ver === version) || !visible(sh.bb)) continue;
          if (match(sh)) onChange(sh);
          if (performance.now() - t0 > BUDGET) return;
        }
      },
      /* ตำแหน่ง+ทิศบนถนนที่ระยะ s · คืน false = ไม่มีถนนให้จับคู่ (ผู้เรียกใช้เส้นเดิม) */
      at: function (sh, s, o) {
        var r = sh.road;
        if (!r || !r.covered || !pointAt(r, sh.len, s, P0).on) return false;
        var x = P0.x, y = P0.y, lane = P0.lane;
        pointAt(r, sh.len, s - 5, P0); pointAt(r, sh.len, s + 5, P1);     // ทิศ = แนวล้อหน้า-ล้อหลัง → โค้งตามถนน
        var hx = P1.x - P0.x, hy = P1.y - P0.y, L = Math.hypot(hx, hy);
        o.x = x; o.y = y; o.lane = lane;
        if (L > 1) { o.hx = hx / L; o.hy = hy / L; }
        return true;
      },
      /* เส้นทางที่จัดแนวแล้ว [[x, y], …] สำหรับวาดเส้นของสายที่เลือก */
      line: function (sh) {
        var r = sh.road, out = [], j = 0, i;
        if (!r || !r.covered) { for (i = 0; i < sh.n; i++) out.push([sh.x[i], sh.y[i]]); return out; }
        for (i = 0; i < r.N; i++) {
          var s = Math.min(sh.len, i * STEP);
          for (; j < sh.n && sh.cum[j] <= s; j++) if (!r.on[i] && !(i && r.on[i - 1])) out.push([sh.x[j], sh.y[j]]);
          if (r.on[i]) out.push([r.mx[i], r.my[i]]);
        }
        if (!r.on[r.N - 1]) out.push([sh.x[sh.n - 1], sh.y[sh.n - 1]]);
        return out;
      },
      stats: function () { return { tiles: nTiles, segments: seg.length, version: version }; }
    };
  }

  window.BKK_BUS_ROAD = { create: create };
})();
