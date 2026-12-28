/**
 * bkk-amenity-pins.js — หมุดร้านและสถานที่ในแผง "สิ่งอำนวยความสะดวก" ของ bkk-city.html
 * หน้าตาเดียวกับหมุดตึกสำนักงาน: โลโก้กลมอยู่บน · ชื่ออาคาร · ชื่อร้าน — ปักกลางอาคารที่ร้านอยู่จริง และระบายอาคารนั้นเป็นบล็อกสีตามหมวด มีเส้นสีหมวดรอบฐาน
 *   • หลายร้านในอาคารเดียวกัน = หมุดเดียว โลโก้เรียงกัน (+N ถ้าเกิน) กดแล้วเห็นรายชื่อทั้งอาคาร
 *   • อาคารที่มีหมุดตึกสำนักงานอยู่แล้ว + เปิดชั้นบริษัท → ร้านไปเป็นโลโก้บนหมุดตึกนั้น ไม่ปักซ้อนกันสองอัน
 *   • จับเข้าอาคารไม่ได้ → ปักที่พิกัดเดิม หน้าตาเดียวกัน แต่ไม่มีบล็อก · ไม่มีโลโก้ทางการ → ไอคอนตามหมวด
 * ข้อมูล: bkk-amenity-bldg.js (ถ้าไฟล์นั้นไม่มา โมดูลนี้ไม่ทำงาน แล้วหน้ากลับไปใช้หมุดแบบเดิมเอง)
 *
 * หน้าเรียกใช้ใน createIntelPOIMarkers / updateIntelMarkers / cullIntelOverlaps / showIntelCard / showIntelList:
 *   build(api)            สร้างหมุดทุกครั้งที่ style โหลด (เรียกหลังสร้างหมุดตึกสำนักงานแล้ว)
 *   entry.pass()          หมุดนี้ผ่านชิปในแผงไหม (วิ่งทุกเฟรม — วาดใหม่เฉพาะตอนผลเปลี่ยน)
 *   entry.size(compact)   [กว้าง, สูง] px ไว้คำนวณการหลบกัน · entry.lift = ยกหมุดขึ้นกี่ px (อาคารที่มีภาพแลนด์มาร์กปักอยู่จุดเดียวกัน)
 *   squeeze(vis, placed)  หลังชั้นนี้หลบกันเองแล้ว ก่อนชั้นที่ลำดับต่ำกว่าได้ที่: ป้ายเต็มไม่มีที่ → เหลือแถวโลโก้ แทนที่จะหายทั้งหมุด
 *   decorate(card, entry) เติมโลโก้ ชื่ออาคาร และร้านอื่นในอาคารเดียวกันลงการ์ด
 *   find(id)              หมุดของสถานที่นี้ (รายชื่อในสารบัญใช้หา)
 * ไฟล์อื่นเรียกใช้: inFront(ray, dist) — bkk-3d-host.js · legend() — bkk-bldg-legend.js (ปุ่ม "สีตึก")
 */
(function () {
  "use strict";
  var D = window.BKK_AMENITY_BLDG;
  if (!D) return;

  var SRC = "am-bldg-src", LAYER = "am-bldg-3d", LINE = "am-bldg-line", MAX_LOGOS = 4, LIFT = 62;
  var FONT = 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';   // ตรงกับ .ashton-employer-pin ของหน้า
  var TONE = { parks: "#22C55E", education: "#F59E0B", health: "#EF4444", sport: "#8B5CF6", dining: "#EC4899", spa: "#84CC16", culture: "#C084FC" };   // ตรงกับ .marker-* ของหน้า
  var ICON = {
    parks: "trees", education: "graduation-cap", health: "hospital", sport: "dumbbell", dining: "soup", spa: "leaf", culture: "drama",
    "dining/cafe": "coffee", "dining/rooftop": "wine", "culture/museum": "landmark", "spa/wellness": "heart",
    "sport/golf": "flag", "sport/tennis": "trophy", "sport/polo": "medal", "sport/yoga": "heart", "sport/pilates": "heart"
  };
  var THAI = /[\u0E00-\u0E7F]/;

  var A = null, S = null, map = null, pins = [], drawn = [], byId = {}, byTower = null, timer = 0, meter = {}, wired = null;

  /* จุดคัดมือบางแห่งพิกัดเดิมคลาดเคลื่อน 100–950 ม. — แก้ที่ตัวข้อมูลตั้งแต่โหลด การ์ดและสารบัญจึงได้ตำแหน่งเดียวกับหมุด */
  (function () {
    var hand = (window.BKK_INTELLIGENCE || {}).amenities || {};
    Object.keys(hand).forEach(function (k) { hand[k].forEach(function (x) { if (D.pos[x.id]) x.coords = D.pos[x.id].slice(); }); });
  })();

  function isEn() { return !!(window.MDI18N && window.MDI18N.lang === "en"); }
  function T(th, en) { return isEn() ? en : th; }
  function url(k) { return k.slice(0, 2) === "e:" ? "img/emer-logos/" + k.slice(2) + ".webp" : "img/amenity-logos/" + k + ".webp"; }
  function icon(m) { return A.ico(m.data.ico || ICON[m.asub] || ICON[m.kind] || "map-pin"); }
  function chip(m) {
    return '<span class="ashton-tenant-logo-circle am-chip" data-am="' + A.esc(m.id) + '" style="--tone:' + TONE[m.kind] + '">' +
      (m.logo ? '<img src="' + url(m.logo) + '" alt="" loading="lazy" decoding="async">' : icon(m)) + '</span>';
  }
  // โลโก้โหลดไม่ขึ้น → ไอคอนตามหมวด (เหตุการณ์ error ไม่ลอยขึ้น จึงต้องดักแบบ capture)
  function onImgError(e) {
    var box = e.target && e.target.tagName === "IMG" && e.target.closest(".am-chip"), m = box && byId[box.getAttribute("data-am")];
    if (m) { m.logo = 0; box.innerHTML = icon(m); }
  }

  /* ── ชื่อ ── */
  function label(m) { return (isEn() && m.en) || m.th; }
  function bldg(b) { return !b ? "" : isEn() ? (b[1] === 0 ? b[0] : b[1]) : b[0]; }
  /** [บรรทัดบน, บรรทัดล่าง] ของหมุด */
  function lines(pin, V) {
    var bn = bldg(pin.b), m = V[0], n = label(m);
    if (V.length > 1) return bn ? [bn, n + " +" + (V.length - 1)] : [n, T("และอีก " + (V.length - 1) + " แห่งในอาคารนี้", "+" + (V.length - 1) + " more in this building")];
    if (m.self) return !isEn() && THAI.test(bn) && !THAI.test(n) ? [bn, n] : [n, ""];   // อาคารคือสถานที่นั้นเอง: หน้าไทยเติมชื่อไทยให้
    return m.own || !bn ? [n, bn] : [bn, n];
  }

  /* ── รวมข้อมูลสองชุดเป็นรายการเดียว แล้วจัดกลุ่มตามอาคาร ── */
  function member(id, data, at, kind, asub) {
    var p = D.p[id] || [-1, 0, String(data.name || "").split("(")[0].trim()], f = p[4] || 0;
    return { id: id, data: data, at: at, kind: kind, asub: asub, b: p[0], logo: p[1] || 0, th: p[2], en: p[3] || 0, own: f & 1, self: f & 2, always: !asub, pin: null };
  }
  function collect() {
    var hand = (window.BKK_INTELLIGENCE || {}).amenities || {}, list = [];
    byId = {};
    ASHTON_DATA.amenities.forEach(function (a) {
      var kind = a.kind === "retreat" ? "spa" : a.kind, m = member(a.id, Object.assign({}, a), [a.lng, a.lat], kind, kind + "/" + a.sub);
      byId[m.id] = m; list.push(m);
    });
    Object.keys(hand).forEach(function (kind) {
      hand[kind].forEach(function (h) {
        var m = byId[D.twin[h.id]];
        if (!m) { m = member(h.id, h, h.coords, kind, null); byId[m.id] = m; list.push(m); return; }
        // ที่เดียวกันแต่มีสองระเบียน → หมุดเดียว: ที่อยู่/คะแนน/ลิงก์จากชุดใหญ่ + รายละเอียดจากชุดคัดมือ
        ["name", "ico", "type", "curriculum", "beds", "area", "style", "feature", "highlight"].forEach(function (k) { if (h[k]) m.data[k] = h[k]; });
        if (typeof h.rating === "string") m.data.feature = h.rating;
        m.en = m.en || (THAI.test(m.th) ? 0 : m.th); m.th = (D.p[h.id] || [])[2] || m.th; m.always = true; byId[h.id] = m;
      });
    });
    return list;
  }
  function weight(m) { return (m.always ? 4 : 0) + (m.logo ? 2 : 0) + (m.data.rating > 4.5 ? 1 : 0); }

  function build(api) {
    A = api; S = api.STATE; map = S.map; pins = []; byTower = new Map(); clearTimeout(timer); timer = 0;
    css();
    var towerPins = new Map(), group = {};
    S.intelMarkers.forEach(function (e) { if (e.layer === "corporate" && e.sub === "office") towerPins.set(e.data, e); });
    collect().forEach(function (m) {
      var key = m.b >= 0 ? m.b : m.id, pin = group[key];
      if (!pin) {
        var b = m.b >= 0 ? D.b[m.b] : null, t = b && b[5] >= 0 ? (ASHTON_DATA.officeTowers || [])[b[5]] : null;
        pin = group[key] = { all: [], b: b, at: b ? [b[2], b[3]] : m.at, vis: 0, corp: false, tower: t ? towerPins.get(t) || null : null, el: document.createElement("div"), w: 0, h: 0, n: 0 };
        if (t) byTower.set(t, pin);
        else if (b && (pin.lm = landmarkIn(b))) pin.at = [pin.lm.lo, pin.lm.la];
        pins.push(pin);
      }
      pin.all.push(m); m.pin = pin;
    });
    pins.forEach(function (pin) {
      pin.all.sort(function (a, b) { return weight(b) - weight(a); });
      pin.rank = weight(pin.all[0]) + (pin.all.length > 1 ? 1 : 0);
      var el = pin.el, first = pin.all[0];
      el.className = "ashton-employer-pin shop-pin am-pin";
      el.style.display = "none";
      el.addEventListener("click", function (e) { e.stopPropagation(); openPin(pin); });
      el.addEventListener("error", onImgError, true);
      pin.entry = {
        data: { id: first.id, name: bldg(pin.b) || label(first) }, coords: pin.at, layer: "amenities", sub: first.kind, asub: null, marker: null, el: el, amPin: pin, lift: 0,
        pass: function () { return pass(pin); }, size: function (compact) { if (pin.stale) measure(pin); return compact ? [pin.logoW, 32] : [pin.w, pin.h]; }
      };
    });
    // หมุดที่อยู่หน้าได้ที่ก่อนเวลาซ้อนกัน: ต่อจากสถานทูต เหมือนลำดับเดิมของชั้นนี้
    pins.sort(function (a, b) { return b.rank - a.rank; });
    var at = S.intelMarkers.findIndex(function (e) { return e.layer !== "embassies"; });
    Array.prototype.splice.apply(S.intelMarkers, [at < 0 ? S.intelMarkers.length : at, 0].concat(pins.map(function (p) { return p.entry; })));
    addLayer();
    wire();
  }
  /** วงนี้ (x,y, x,y, …) ล้อมจุดไว้ไหม */
  function inRing(r, x, y) {
    for (var c = false, i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
    return c;
  }
  /** ภาพแลนด์มาร์กจองที่ก่อนหมุดเสมอ — อาคารที่มีภาพอยู่ข้างใน (มหานคร, หอศิลป์ กทม.) จึงปักตรงภาพแล้วยกหมุดไว้เหนือภาพ */
  function landmarkIn(b) {
    return ((window.BKK_LANDMARK_ICONS || {}).list || []).filter(function (l) {
      if (l.g === "mall") return false;              // ภาพห้างไม่แสดงตั้งแต่ z12
      var x = (l.lo - b[2]) * 1e6, y = (l.la - b[3]) * 1e6;
      return Math.abs(x) < 5000 && Math.abs(y) < 5000 && inRing(b[6], x, y);         // ไกลกว่า ~500 ม. ไม่ต้องคิด
    })[0] || null;
  }

  /* ── กรองตามชิป ── */
  function shown(m) { return S.activeAmenities[m.kind] && (m.always || S.activeAmenitySubs[m.asub]); }
  function visible(pin) { return pin.all.filter(function (m, i) { return pin.vis & (1 << i); }); }
  function pass(pin) {
    var vis = 0, corp = !!(pin.tower && S.layers.corporate);
    if (S.layers.amenities) for (var i = 0; i < pin.all.length; i++) if (shown(pin.all[i])) vis |= 1 << i;
    if (vis !== pin.vis || corp !== pin.corp) {
      pin.vis = vis; pin.corp = corp;
      pin.stale = true; pin.entry.w = 0;             // วัดตอนหมุดเข้าจอ (size) วาดตอนได้แสดงจริง (squeeze) — ทำครบทุกหมุดทันทีแล้วเปิดชั้นกระตุก
      if (pin.tower) drawTower(pin);
      if (!timer) timer = setTimeout(paint, 0);
    }
    if (vis && pin.lm) {
      var up = window.BKK_LANDMARK_ICONS.screenRects(map).length ? LIFT : 0;     // ปิดชั้นภาพแลนด์มาร์ก → ลงมาที่เดิม
      if (up !== pin.entry.lift) { pin.entry.lift = up; pin.el.classList.toggle("am-up", !!up); }
    }
    return !!vis && !corp;
  }
  function squeeze(vis, placed) {
    var left = 40;
    function box(v, w, h) { return { l: v.pt.x - w / 2 - 2, r: v.pt.x + w / 2 + 2, t: v.pt.y - h - 2, b: v.pt.y + 2 }; }
    vis.forEach(function (v) {
      var m = v.m, pin = m.amPin, mini = false, q;
      if (!pin) return;
      if (m.culled && m.el.classList.contains("is-selected")) { m.culled = false; placed.push(box(v, m.w, m.h)); }  // หมุดที่เปิดการ์ดอยู่แสดงเสมอ
      else if (m.culled && left && !m.el.classList.contains("is-compact")) {
        q = box(v, pin.logoW, 32);
        mini = !placed.some(function (o) { return q.l < o.r && q.r > o.l && q.t < o.b && q.b > o.t; });
        if (mini) { placed.push(q); m.culled = false; left--; }
      }
      if (mini !== !!pin.mini) { pin.mini = mini; m.el.classList.toggle("is-mini", mini); }
      if (m.culled) return;
      if (pin.undrawn) draw(pin);
      m.el.style.display = "inline-flex";
    });
  }

  /* ── หมุด ── */
  // วัดด้วย OffscreenCanvas: canvas ธรรมดาบังคับให้เบราว์เซอร์คำนวณสไตล์ทั้งหน้าใหม่ทุกครั้งที่วัด
  function textW(s, font) {
    var c = meter[font];
    if (!c) {
      try { c = new OffscreenCanvas(1, 1).getContext("2d"); } catch (e) { c = null; }
      c = meter[font] = c || document.createElement("canvas").getContext("2d");
      c.font = font;
    }
    return c.measureText(s).width;
  }
  function measure(pin) {
    var V = visible(pin), t = pin.t = lines(pin, V), n = pin.n = V.length > MAX_LOGOS ? MAX_LOGOS - 1 : V.length;
    pin.logoW = 11 + n * 24 + (n - 1) * 3 + (V.length > n ? 21 : 0);
    pin.w = Math.max(pin.logoW, Math.min(170, 14 + textW(t[0], "700 11" + FONT)), t[1] ? Math.min(170, 10 + textW(t[1], "600 9.5" + FONT)) : 0);
    pin.h = t[1] ? 84 : 59;                          // บรรทัดในแผนที่สูงคงที่ 20px (.maplibregl-map) ทุกเครื่องจึงเท่ากัน
    pin.stale = false; pin.undrawn = true;
  }
  function draw(pin) {
    var V = visible(pin), t = pin.t, n = pin.n, more = V.length - n;
    pin.el.style.setProperty("--tone", TONE[V[0].kind]);
    pin.el.title = (bldg(pin.b) ? bldg(pin.b) + "\n" : "") + V.map(label).join("\n");
    pin.el.innerHTML = '<div class="ashton-tenant-logos-cluster">' + V.slice(0, n).map(chip).join("") + (more ? '<span class="ashton-extra-badge">+' + more + '</span>' : "") + '</div>' +
      '<span class="ashton-bldg-badge-name">' + A.esc(t[0]) + '</span>' + (t[1] ? '<span class="ashton-tenant-subname">' + A.esc(t[1]) + '</span>' : "");
    pin.undrawn = false;
  }
  /** ชั้นบริษัทเปิดอยู่ → เติมโลโก้และชื่อร้านลงหมุดตึกสำนักงานหลังเดียวกัน */
  function drawTower(pin) {
    var e = pin.tower, el = e.el, V = pin.corp ? visible(pin) : [];
    if (e.amBase == null) { if (!V.length) return; e.amBase = el.innerHTML; el.addEventListener("error", onImgError, true); }
    el.innerHTML = e.amBase;
    if (!V.length) return;
    var box = el.querySelector(".ashton-tenant-logos-cluster"), sub = el.querySelector(".ashton-tenant-subname"), more = Math.max(0, V.length - 2);
    if (!box) { box = document.createElement("div"); box.className = "ashton-tenant-logos-cluster"; el.insertBefore(box, el.firstChild); }
    if (!sub) { sub = document.createElement("span"); sub.className = "ashton-tenant-subname"; el.appendChild(sub); }
    var plus = box.querySelector(".ashton-extra-badge");
    if (plus) { more += parseInt(plus.textContent.slice(1), 10) || 0; plus.remove(); }
    box.insertAdjacentHTML("afterbegin", V.slice(0, 2).map(chip).join(""));
    if (more) box.insertAdjacentHTML("beforeend", '<span class="ashton-extra-badge">+' + more + '</span>');
    sub.textContent = label(V[0]) + (V.length > 1 ? " +" + (V.length - 1) : "") + (sub.textContent ? " · " + sub.textContent : "");
    sub.classList.add("am-sub");
  }

  /* ── บล็อกสีของอาคาร ── */
  // แสงของฉากเป็นสีตามธีม (มืด = ฟ้า, เย็น = ส้ม) สีหมวดตรง ๆ อย่างชมพู/แดงจึงมืดจนกลืนกับตึกรอบข้าง → ผสมขาวก่อน
  var WHITEN = { dark: 0.55, sunset: 0.6, light: 0 };
  function blockColor(kind) {
    var k = WHITEN[S.theme] || 0, t = TONE[kind];
    return "rgb(" + [1, 3, 5].map(function (i) { var v = parseInt(t.substr(i, 2), 16); return Math.round(v + (255 - v) * k); }).join(",") + ")";
  }
  function addLayer() {
    if (!map.getSource(SRC)) map.addSource(SRC, {
      type: "geojson", data: { type: "FeatureCollection", features: [] },
      attribution: '<a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener">© Overture Maps</a>'
    });
    if (!map.getLayer(LAYER)) map.addLayer({
      id: LAYER, type: "fill-extrusion", source: SRC, minzoom: 12,     // ต่ำกว่านี้หน้าซ่อนหมุดทุกชั้น
      layout: { visibility: "none" },                // เปิดเมื่อมีอาคารให้ระบายจริง (ดู paint)
      paint: { "fill-extrusion-color": ["get", "c"], "fill-extrusion-height": ["get", "h"], "fill-extrusion-base": 0, "fill-extrusion-opacity": 0.65 }
    }, map.getLayer("ashton-towers-3d") ? "ashton-towers-3d" : undefined);
    // แสงของฉากย้อมบล็อกจนแยกหมวดไม่ออก (ธีมมืดเป็นโทนฟ้าทุกหมวด) แต่ไม่มีผลกับชั้นแบบเส้น → เส้นรอบฐานบอกหมวดด้วยสีจริงได้ทุกธีม
    // อยู่ใต้ชั้นตึกทุกชั้น ตึกที่อยู่ข้างหน้าจึงบังเส้นตามจริง
    if (!map.getLayer(LINE)) map.addLayer({
      id: LINE, type: "line", source: SRC, minzoom: 12, layout: { visibility: "none", "line-join": "round" },
      paint: { "line-color": ["get", "t"], "line-width": byZoom(1), "line-offset": byZoom(-0.5) }     // เลื่อนออกครึ่งเส้น ผนังจึงไม่ทับเส้น
    }, ["bkk-3d-world", "city-buildings-3d", LAYER].filter(function (id) { return map.getLayer(id); })[0]);
  }
  function byZoom(k) { return ["interpolate", ["linear"], ["zoom"], 12, k, 15, 2.5 * k, 18, 5 * k]; }
  function feature(pin) {
    var b = pin.b;
    if (!pin.geo) {
      var r = b[6], ring = [], h = b[4] || 9;
      for (var i = 0; i < r.length; i += 2) ring.push([b[2] + r[i] / 1e6, b[3] + r[i + 1] / 1e6]);
      ring.push(ring[0]);
      // สูงแบบเดียวกับตึกสำนักงาน (×3.5) แต่ไม่เกิน 90 ม. และไม่เตี้ยกว่าตึกจริงที่อยู่ข้างใน
      pin.geo = { type: "Polygon", coordinates: [ring] }; pin.top = Math.max(h + 1.5, Math.min(h * 3.5, 90));
    }
    return { type: "Feature", geometry: pin.geo, properties: { id: pin.all[0].id, h: pin.top, c: blockColor(visible(pin)[0].kind), t: TONE[visible(pin)[0].kind] } };
  }
  function paint() {
    timer = 0;
    var src = map && map.getSource(SRC);
    if (!src || !map.getLayer(LAYER)) return;
    drawn = pins.filter(function (p) { return p.vis && p.b && p.b[6]; });
    src.setData({ type: "FeatureCollection", features: drawn.map(feature) });
    [LAYER, LINE].forEach(function (id) { map.setLayoutProperty(id, "visibility", drawn.length ? "visible" : "none"); });
    if (window.BKK_BLDG_LEGEND) window.BKK_BLDG_LEGEND.refresh();
    setTimeout(function () { map.triggerRepaint(); }, 160);      // หน้าจัดหมุดหลบกันไม่ถี่กว่า 140ms — ขอเฟรมหลังพ้นช่วงนั้นให้แน่ใจว่าได้จัดใหม่
  }
  /** แถวของอาคารชุดนี้ในปุ่ม "สีตึก" — เฉพาะหมวดที่มีอาคารอยู่บนแผนที่ตอนนี้ */
  function legend() {
    var on = {};
    drawn.forEach(function (p) { on[visible(p)[0].kind] = true; });
    return {
      t: T("อาคารที่มีร้านและสถานที่", "Buildings with shops & places"),
      d: T("เส้นรอบฐานคือสีของหมวด · กดที่อาคารเพื่อดูว่ามีอะไรบ้าง", "The outline at the base shows the category · click a building to see what is inside"),
      keys: Object.keys(TONE).filter(function (k) { return on[k]; }).map(function (k) { return [TONE[k], A.labels.amenities[k]]; })
    };
  }

  /* ── กดที่ตัวอาคาร ──
     ดักที่ canvas ก่อนถึงแผนที่: อาคารสีอยู่หน้าสุดตรงจุดที่กด → เปิดการ์ดแล้วหยุดคลิกไว้ ผังสี/แลนด์มาร์ก/เขตจึงไม่เปิดซ้อน
     (ของในฉาก 3 มิติดักไปก่อนตั้งแต่ capture — ก่อนรับ มันถาม inFront ว่ามีอาคารสีบังอยู่ไหม)
     ใครอยู่หน้าใครคิดเองจากเรย์: queryRenderedFeatures ใช้หาแค่ว่ามีตึกไหนแถวนั้น ลำดับของมันเชื่อไม่ได้ตอนซูมใกล้
     (นับตึกที่อยู่หลังกล้อง และแผนที่ฐานรวมตึกที่สูงเท่ากันทั้งแผ่นเป็นชิ้นเดียว ถนนโล่ง ๆ ก็ตอบว่าโดนตึก) */
  var SOLID = ["city-buildings-3d", "ashton-towers-3d", "landmarks-model", "landmarks-osm-3d", "bkk-dc-model"];        // ตึกชั้นอื่นที่บังอาคารสีได้
  function picking() { var Z = window.BKK_ZONING; return !!(Z && Z.picking && Z.picking()); }
  /** เรย์ผ่านจุดบนจอ เริ่มที่ระนาบใกล้ของกล้อง (ของที่ใกล้กว่านั้นไม่ถูกวาด) — พิกัดเดียวกับฉาก 3 มิติ */
  function rayAt(pt) {
    var H = window.BKK_3D, cam = map.transform, c = cam.getCameraLngLat(), o = H.toLocal(c.lng, c.lat);
    o.z = cam.getCameraAltitude() * H.kAt(c.lat);
    function to(q) { var p = H.toLocal(q.lng, q.lat); return { x: p.x - o.x, y: p.y - o.y, z: -o.z }; }
    function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
    var d = to(map.unproject(pt)), f = to(map.getCenter()), k = cam.nearZ / cam.cameraToCenterDistance * dot(f, f) / dot(d, f);
    return { origin: { x: o.x + d.x * k, y: o.y + d.y * k, z: o.z + d.z * k }, direction: d };
  }
  function local(ring) {
    var out = [];
    ring.forEach(function (q) { var w = window.BKK_3D.toLocal(q[0], q[1]); out.push(w.x, w.y); });
    return out;
  }
  /** ระยะที่เรย์ชนแท่งอาคารสูงจาก lo ถึง hi (rings = วงนอก + วงของลานกลางอาคาร) · ไม่ชน = Infinity */
  function cast(ray, rings, lo, hi) {
    var o = ray.origin, d = ray.direction, best = Infinity;
    function inside(x, y) { return rings.reduce(function (c, r) { return inRing(r, x, y) ? !c : c; }, false); }
    if (o.z > lo && o.z < hi && inside(o.x, o.y)) return best;                                        // กล้องอยู่ในตัวตึก: ตึกนั้นไม่ถูกวาด
    var t = (hi - o.z) / d.z;
    if (t > 0 && inside(o.x + d.x * t, o.y + d.y * t)) best = t;                                      // ดาดฟ้า
    rings.forEach(function (r) {
      for (var i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {                                // ผนังทีละด้าน
        var ex = r[i] - r[j], ey = r[i + 1] - r[j + 1], ax = r[j] - o.x, ay = r[j + 1] - o.y, k = d.x * ey - d.y * ex, u, z;
        if (!k) continue;
        t = (ax * ey - ay * ex) / k; u = (ax * d.y - ay * d.x) / k; z = o.z + d.z * t;
        if (t > 0 && t < best && u >= 0 && u <= 1 && z >= lo && z <= hi) best = t;
      }
    });
    return best;
  }
  /** อาคารสีหลังแรกที่เรย์ชน */
  function nearest(ray) {
    var o = ray.origin, d = ray.direction, flat = Math.hypot(d.x, d.y), best = null;
    if (map.getZoom() >= 12) drawn.forEach(function (p) {
      var s = p.solid;
      if (!s) {
        s = p.solid = window.BKK_3D.toLocal(p.b[2], p.b[3]);
        s.ring = local(p.geo.coordinates[0]); s.hi = p.top * window.BKK_3D.kAt(p.b[3]); s.r = 0;
        for (var i = 0; i < s.ring.length; i += 2) s.r = Math.max(s.r, Math.hypot(s.ring[i] - s.x, s.ring[i + 1] - s.y));
      }
      if (flat > 1e-9 && Math.abs((s.x - o.x) * d.y - (s.y - o.y) * d.x) / flat > s.r) return;        // เรย์ไม่ผ่านใกล้อาคาร
      var t = cast(ray, [s.ring], 0, s.hi);
      if (t < (best ? best.dist : Infinity)) best = { pin: p, dist: t };
    });
    return best;
  }
  /** มีอาคารสีขวางเรย์นี้ก่อนถึงระยะ dist ไหม */
  function inFront(ray, dist) { var n = map && nearest(ray); return !!n && n.dist < dist; }
  /** หมุดของอาคารสีที่เห็นอยู่หน้าสุดตรงจุดนี้ */
  function hit(pt) {
    var ray = drawn.length && window.BKK_3D && !picking() && rayAt(pt), n = ray && nearest(ray), Z = window.BKK_ZONING;
    if (!n) return null;
    var k = window.BKK_3D.kAt(n.pin.b[3]), ids = SOLID.filter(function (id) { return map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none"; });
    var hidden = map.queryRenderedFeatures(pt, { layers: ids }).some(function (f) {
      var g = f.geometry, P = f.layer.paint;
      return (g.type === "Polygon" ? [g.coordinates] : g.coordinates).some(function (poly) {
        return cast(ray, poly.map(local), P["fill-extrusion-base"] * k, P["fill-extrusion-height"] * k) < n.dist &&
          !(f.layer.id === "city-buildings-3d" && same(poly[0], n.pin.b));
      });
    });
    if (hidden) return null;                         // ตึกอื่นบังอยู่ → ชั้นนั้นรับคลิกเอง
    // จุดและเส้นของชั้นอื่น (ปั๊มน้ำมัน สายไฟ กล้อง ฯลฯ) ได้คลิกก่อนตัวอาคาร · พื้นที่ระดับพื้น (เขต ที่ดินสถานทูต) อยู่หลังอาคารเสมอ
    return Z && Z.otherLayerHit && Z.otherLayerHit(pt, SOLID.concat("districts-fill", "ashton-emb-plots-fill")) ? null : n.pin;
  }
  /** ตึกของแผนที่ฐานเป็นหลังเดียวกับอาคารนี้ไหม (ผนังทับกันพอดี หรือเป็นส่วนที่สูงพ้นบล็อกขึ้นไป) */
  function same(ring, b) {
    var flat = [], x = 0, y = 0, n = ring.length;
    ring.forEach(function (p) { var u = (p[0] - b[2]) * 1e6, v = (p[1] - b[3]) * 1e6; flat.push(u, v); x += u; y += v; });
    return inRing(flat, 0, 0) || inRing(b[6], x / n, y / n);
  }
  function wire() {
    if (wired === map) return;                       // build วิ่งซ้ำทุกครั้งที่ style โหลด
    wired = map;
    var cv = map.getCanvas(), down = null;
    function at(e) { var r = cv.getBoundingClientRect(); return new maplibregl.Point(e.clientX - r.left, e.clientY - r.top); }
    cv.addEventListener("mousedown", function (e) { down = at(e); });
    cv.addEventListener("click", function (e) {
      var pt = at(e), pin = down && down.dist(pt) > 3 ? null : hit(pt);                                // ขยับเกิน 3px = ลากแผนที่ ไม่ใช่กด
      if (pin) { e.stopPropagation(); openPin(pin); }
    });
    // รูปมือเป็นคลาส ไม่ใช่ style.cursor — ชั้นอื่นเขียน/ล้าง style.cursor กันเองอยู่แล้ว
    cv.addEventListener("mousemove", function (e) {
      cv.classList.toggle("am-over", !e.buttons && !!drawn.length && !!window.BKK_3D && !!nearest(rayAt(at(e))) && !picking());
    });
  }

  /* ── การ์ด ── */
  function entryOf(m) {
    var pin = m.pin, el = pin.corp ? pin.tower.el : pin.el;
    return { data: m.data, coords: pin.at, layer: "amenities", sub: m.kind, asub: m.asub, el: el };
  }
  function openPin(pin) {
    var V = visible(pin);
    if (V.length === 1) A.show(entryOf(V[0]));
    else A.show({ data: { name: bldg(pin.b) || T(pin.all.length + " แห่งในอาคารเดียวกัน", pin.all.length + " places in one building") }, coords: pin.at, layer: "amenities", sub: V[0].kind, asub: null, el: pin.el, amPin: pin });
    // มือถือ: การ์ดทับครึ่งล่างของแผนที่ → วางอาคารไว้เหนือขอบบนของการ์ด
    var card = document.getElementById("brandCard"), c = map.getCanvas().getBoundingClientRect();
    var up = card && innerWidth <= 768 ? Math.min(0, card.getBoundingClientRect().top - 30 - (c.top + c.bottom) / 2) : 0;
    A.fly(map, { center: pin.at, zoom: A.zoomAtLeast(16.5), pitch: 50, duration: 1500, offset: [0, up] });
  }
  function rows(list) {
    return list.map(function (m) {
      var kind = (A.labels.asub || {})[m.asub] || (A.labels.amenities || {})[m.kind] || "";
      return '<button type="button" class="bc-list-item am-row" data-am="' + A.esc(m.id) + '">' + chip(m) + '<div class="bc-list-main"><div class="bc-list-title">' + A.esc(m.data.name) + '</div>' +
        '<div class="bc-list-sub">' + A.esc(kind) + '</div></div>' + (m.data.rating > 0 ? '<div class="bc-list-right"><span class="bc-list-rating">★ ' + m.data.rating + '</span></div>' : "") + '</button>';
    }).join("");
  }
  function section(card, title, list) {
    var box = document.createElement("div"), foot = card.querySelector(".bc-actions");
    box.innerHTML = (title ? '<div class="bc-sec">' + A.ico("store") + " " + A.esc(title) + " (" + list.length + ")</div>" : "") + rows(list);
    box.addEventListener("error", onImgError, true);
    box.addEventListener("click", function (e) {
      var r = e.target.closest(".am-row"), m = r && byId[r.getAttribute("data-am")];
      if (m) A.show(entryOf(m));
    });
    if (foot) card.insertBefore(box, foot); else card.appendChild(box);
  }
  function decorate(card, entry) {
    if (!A || !card || !entry) return;
    var meta = card.querySelector(".bc-meta"), ico = card.querySelector(".bc-title-ico"), pin, m;
    if (entry.amPin) {                               // กดหมุดที่มีหลายร้าน: การ์ดของทั้งอาคาร
      pin = entry.amPin;
      if (ico) ico.innerHTML = A.ico("building-2");
      if (meta) meta.textContent = T("ร้านและสถานที่ในอาคารนี้ " + pin.all.length + " แห่ง", pin.all.length + " places in this building");
      section(card, "", visible(pin).concat(pin.all.filter(function (x) { return visible(pin).indexOf(x) < 0; })));
      return;
    }
    if (entry.layer === "corporate" && entry.sub === "office") {
      pin = byTower.get(entry.data);
      if (pin) section(card, T("ร้านและสถานที่ในอาคารนี้", "Places in this building"), pin.all);
      return;
    }
    m = entry.layer === "amenities" && entry.data && byId[entry.data.id];
    if (!m) return;
    if (ico && m.logo) { ico.innerHTML = chip(m); ico.addEventListener("error", onImgError, true); }
    var bn = bldg(m.pin.b);
    if (meta && bn && !m.self) meta.insertAdjacentHTML("afterend", '<div class="bc-row">' + A.ico("building-2") + '<div><b>' + T("อยู่ในอาคาร:", "Building:") + '</b> ' + A.esc(bn) + '</div></div>');
    if (m.pin.all.length > 1) section(card, T("ที่อื่นในอาคารเดียวกัน", "Also in this building"), m.pin.all.filter(function (x) { return x !== m; }));
  }

  function css() {
    if (document.getElementById("amPinCss")) return;
    var s = document.createElement("style");
    s.id = "amPinCss";
    s.textContent =
      ".maplibregl-canvas.am-over{cursor:pointer}" +
      ".am-pin .ashton-tenant-logo-circle{width:24px;height:24px}" +
      ".am-pin:hover,.am-pin.is-selected{z-index:1}" +                                       // เหนือหมุดอื่น (auto) แต่ใต้การ์ดและแผงทุกอัน
      ".am-pin .ashton-bldg-badge-name,.am-pin .ashton-tenant-subname,.ashton-tenant-subname.am-sub{max-width:170px;overflow:hidden;text-overflow:ellipsis}" +
      ".am-pin.is-compact .ashton-tenant-subname,.am-pin.is-mini .ashton-tenant-subname,.am-pin.is-mini .ashton-bldg-badge-name{display:none}" +
      ".am-pin.am-up{padding-bottom:" + LIFT + "px;pointer-events:none}.am-pin.am-up>*{pointer-events:auto}" +
      ".am-chip{color:var(--tone);flex:none}" +
      ".am-chip .mdico{width:14px!important;height:14px!important}" +
      ".ashton-employer-pin:not(.am-pin) .am-chip{box-shadow:0 0 0 1.5px var(--tone)}" +       // ร้านบนหมุดตึกสำนักงาน: วงสีหมวดแยกจากโลโก้บริษัทผู้เช่า
      "#brandCard .bc-title-ico .am-chip{width:28px;height:28px}" +
      "#brandCard .am-row .am-chip{width:26px;height:26px;margin-right:8px;border-color:rgba(15,42,72,.14)}";
    document.head.appendChild(s);
  }

  window.BKK_AM_PINS = {
    build: build, decorate: decorate, squeeze: squeeze, inFront: inFront, legend: legend,
    find: function (id) { var m = byId[id]; return m ? (m.pin.corp ? m.pin.tower : m.pin.entry) : null; }
  };
})();
