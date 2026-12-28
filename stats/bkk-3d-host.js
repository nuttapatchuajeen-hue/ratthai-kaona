/**
 * bkk-3d-host.js
 * "ฉาก 3 มิติกลาง" ของ bkk-city.html — custom layer ของ MapLibre + three.js หนึ่งตัว ใช้ร่วมกันทุกโมดูล
 * (ตอนนี้มี bkk-elevated.js = ทางด่วน/ทางยกระดับ · bkk-rail3d.js = รางรถไฟฟ้า · bkk-airport3d.js = สนามบิน)
 *
 * หน้าที่: โหลด three.js · สร้างฉาก/กล้อง/แสง · เพิ่ม-ย้ายชั้นให้อยู่ถูกที่ · แปลงพิกัด · ยิงเรย์หาสิ่งที่ถูกคลิก
 *
 * โมดูลลงทะเบียนด้วย BKK_3D.register({ id, group, pick(ray), click(hit), hover(hit), theme(name) })
 * แล้วเรียก BKK_3D.show(id, true/false) เพื่อเปิด-ปิดชั้นของตัวเอง
 *
 * ⚠ ลำดับชั้นสำคัญ: MapLibre ปิด depth test ให้ชั้น 2D ทุกชั้นที่อยู่หลังชั้น 3D ชั้นแรก
 *   จึงต้องแทรกก่อน city-buildings-3d (คือหลังเส้นถนน/รางของแผนที่ฐานทั้งหมด) และ "ย้าย" ทุกครั้งที่ style โหลดใหม่
 */
(function () {
  "use strict";

  var THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  var LAYER_ID = "bkk-3d-world";
  var ORIGIN = [100.55, 13.75];
  var EARTH_CIRC = 2 * Math.PI * 6371008.8;
  var MIN_ZOOM = 11;

  // แสงและสีคอนกรีตกลาง (โมดูลใช้ต่อได้ผ่าน BKK_3D.concrete())
  // shadow = ความเข้มเงาบนพื้น (เงานุ่มใต้โครงสร้าง ให้ดูตั้งอยู่บนพื้นจริง ไม่ลอย)
  var PALETTE = {
    dark:   { concrete: "#8a97aa", sky: "#d8e6ff", ground: "#1a2230", hemi: 0.72, sun: "#ffffff", sunI: 0.62, glow: "#00E5FF", shadow: 0.5 },
    light:  { concrete: "#c4cad3", sky: "#ffffff", ground: "#6b7280", hemi: 0.78, sun: "#ffffff", sunI: 0.55, glow: "#04788F", shadow: 0.24 },
    sunset: { concrete: "#cdb1a0", sky: "#ffe6cf", ground: "#5a4438", hemi: 0.78, sun: "#ffc08a", sunI: 0.62, glow: "#FF5C1A", shadow: 0.32 }
  };
  var SUN = [0.45, -0.55, 0.7];          // ทิศแดด (มาจากตะวันออกเฉียงใต้ ค่อนข้างสูง) — ใช้ทั้งแสงและทิศเงา

  var LAT0 = ORIGIN[1] * Math.PI / 180, COS0 = Math.cos(LAT0);
  function mercX(lon) { return (180 + lon) / 360; }
  function mercY(lat) { return (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360; }
  var OX = mercX(ORIGIN[0]), OY = mercY(ORIGIN[1]), UNIT = EARTH_CIRC * COS0;

  var T = null, map = null, theme = "dark";
  var renderer = null, scene = null, camera = null, lights = null, concreteMat = null;
  var modelMatrix = null, mvpInv = null, mvpReady = false;
  var loading = null, mods = [], animOn = {}, paused = false, eventsBound = false;
  var hoverMod = null, downAt = null, moveTimer = null, lastMove = 0;

  function readTheme() { var t = document.documentElement.getAttribute("data-theme"); return PALETTE[t] ? t : "dark"; }

  function loadScript(src) {
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = ok;
      s.onerror = function () { bad(new Error("load " + src)); };
      document.head.appendChild(s);
    });
  }

  function ensure() {
    if (loading) return loading;
    loading = (window.THREE ? Promise.resolve() : loadScript(THREE_URL)).then(function () {
      T = window.THREE;
      if (!T) throw new Error("THREE missing");
      theme = readTheme();
      var pal = PALETTE[theme];
      scene = new T.Scene();
      camera = new T.Camera();
      lights = {
        hemi: new T.HemisphereLight(pal.sky, pal.ground, pal.hemi),
        sun: new T.DirectionalLight(pal.sun, pal.sunI)
      };
      lights.hemi.position.set(0, 0, 1);
      lights.sun.position.set(SUN[0], SUN[1], SUN[2]);
      scene.add(lights.hemi, lights.sun);
      concreteMat = new T.MeshPhongMaterial({ color: pal.concrete, flatShading: true, shininess: 0, specular: 0x000000, side: T.DoubleSide });
      var s = 1 / UNIT;
      modelMatrix = new T.Matrix4().makeTranslation(OX, OY, 0).scale(new T.Vector3(s, -s, s));
      mvpInv = new T.Matrix4();
    });
    return loading;
  }

  /* ------------------------------------------------------------ ชั้นแผนที่ */
  function anyVisible() {
    for (var i = 0; i < mods.length; i++) if (mods[i].group && mods[i].group.visible) return true;
    return false;
  }
  function makeLayer() {
    return {
      id: LAYER_ID,
      type: "custom",
      renderingMode: "3d",
      onAdd: function (m, gl) {
        if (!renderer || renderer.getContext() !== gl) {
          renderer = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
          renderer.autoClear = false;
          mods.forEach(function (x) { if (x.rendererReady) x.rendererReady(renderer); });
        }
      },
      render: function (gl, args) {
        if (!scene) return;
        var z = map.getZoom();
        if (z < MIN_ZOOM) { mvpReady = false; return; }
        var ctr = map.getCenter();
        if (ctr.lng < 99.90 || ctr.lng > 101.20 || ctr.lat < 12.90 || ctr.lat > 14.35) { mvpReady = false; return; }
        var mm = args && args.defaultProjectionData ? args.defaultProjectionData.mainMatrix : args;
        camera.projectionMatrix.fromArray(mm).multiply(modelMatrix);
        mvpInv.copy(camera.projectionMatrix).invert();
        mvpReady = true;
        var anim = false, i;
        for (i = 0; i < mods.length; i++) {
          if (mods[i].frame && mods[i].group && mods[i].group.visible) mods[i].frame(z);
          if (animOn[mods[i].id] && mods[i].group && mods[i].group.visible) anim = true;
        }
        renderer.resetState();
        renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        renderer.render(scene, camera);
        if (anim && !paused) map.triggerRepaint();
      }
    };
  }
  function syncLayer() {
    if (!map || !scene) return;
    if (!anyVisible()) {
      if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID);
      return;
    }
    var before = map.getLayer("city-buildings-3d") ? "city-buildings-3d" : undefined;
    if (!before) {
      var layers = map.getStyle().layers || [], lastLine = -1, i;
      for (i = 0; i < layers.length; i++) if (layers[i].source === "openmaptiles" && layers[i].type === "line") lastLine = i;
      for (i = lastLine + 1; i < layers.length; i++) if (layers[i].type === "symbol") { before = layers[i].id; break; }
    }
    try {
      if (map.getLayer(LAYER_ID)) map.moveLayer(LAYER_ID, before);
      else map.addLayer(makeLayer(), before);
    } catch (e) { console.warn("BKK_3D layer:", e); }
  }

  /* ------------------------------------------------------------ คลิก/ชี้ */
  var _ray = null, _n = null, _f = null;
  function rayAt(px, py) {
    if (!mvpReady) return null;
    if (!_ray) { _ray = new T.Ray(); _n = new T.Vector3(); _f = new T.Vector3(); }
    var cv = map.getCanvas();
    var nx = px / cv.clientWidth * 2 - 1, ny = 1 - py / cv.clientHeight * 2;
    _n.set(nx, ny, -1).applyMatrix4(mvpInv);
    _f.set(nx, ny, 1).applyMatrix4(mvpInv);
    _ray.origin.copy(_n);
    _ray.direction.copy(_f).sub(_n).normalize();
    return _ray;
  }
  function pickAll(px, py) {
    var ray = rayAt(px, py);
    if (!ray) return null;
    var best = null;
    for (var i = 0; i < mods.length; i++) {
      var mod = mods[i];
      if (!mod.pick || !mod.group || !mod.group.visible) continue;
      var r = mod.pick(ray);
      if (r && (!best || r.dist < best.dist)) best = { dist: r.dist, hit: r.hit, mod: mod };
    }
    // อาคารสีของร้าน (bkk-amenity-pins.js) บังอยู่ข้างหน้า → ที่เห็นและที่กดคืออาคาร ไม่ใช่ของที่อยู่ข้างหลัง
    if (best && window.BKK_AM_PINS && window.BKK_AM_PINS.inFront(ray, best.dist)) return null;
    return best;
  }
  // โหมด "แตะเพื่อเลือกจุด" — ระหว่างนี้ทุกคลิกเป็นของโหมดนั้น ของ 3 มิติต้องหลบ (ไม่ดักคลิก ไม่ไฮไลต์)
  //   · จำลองน้ำท่วมเปิดอยู่ (ทุกโหมด รวมน้ำทะเลหนุน — แตะตรงไหนก็เป็นจุดวัดน้ำ)
  //   · ฉุกเฉินกด "คลิกจุดบนแผนที่" ค้างไว้ (.open = ชั้นเปิดอยู่, .on = กำลังรอจุด)
  // ต้องตรงกับ pickModeActive() ใน bkk-zoning.js — มีโหมดเลือกจุดใหม่ ต้องเพิ่มทั้งสองที่
  function pickModeActive() {
    var fs = window.BKK_FLOODSIM;
    try { if (fs && fs.state && fs.state().visible) return true; } catch (err) {}
    return !!document.querySelector("#emerPanel.open [data-a='pick'].on");
  }
  function bindEvents() {
    if (eventsBound || !map) return;
    eventsBound = true;
    var root = map.getContainer();
    root.addEventListener("pointerdown", function (e) { downAt = { x: e.clientX, y: e.clientY }; }, true);
    // ดักตั้งแต่ capture — ถ้าโดนของเรา หยุดไม่ให้ชั้นอื่น (ผังสี/เขต) เปิดแผงซ้อน
    root.addEventListener("click", function (e) {
      if (e.target !== map.getCanvas()) return;
      if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
      var rect = map.getCanvas().getBoundingClientRect();
      // กดโดนหมุด/วงกลุ่มกล้อง CCTV (วาดทับฉาก 3 มิติ) — ปล่อยให้ชั้นกล้องจัดการ ไม่ดักคลิกไว้
      if (window.BKK_CCTV && window.BKK_CCTV.hit({ x: e.clientX - rect.left, y: e.clientY - rect.top })) return;
      // โหมดเลือกจุด: ทำเหมือนไม่โดนของ 3 มิติ — ไม่หยุดคลิก ไม่เปิดการ์ด คลิกจึงไปถึงแผนที่ให้โหมดนั้นได้จุดตรงนี้
      // (เดิมกดโดนรางรถไฟฟ้า/เสาไฟ ฯลฯ แล้วโหมดเลือกจุดไม่ได้อะไร กลับเปิดการ์ด 3 มิติแทน)
      var got = pickModeActive() ? null : pickAll(e.clientX - rect.left, e.clientY - rect.top);
      if (got) {
        e.stopPropagation();
        mods.forEach(function (m) { if (m !== got.mod && m.clear) m.clear(got.mod.id); });
        if (got.mod.click) got.mod.click(got.hit);
      } else {
        mods.forEach(function (m) { if (m.clear) m.clear(); });
      }
    }, true);
    root.addEventListener("pointermove", function (e) {
      if (e.buttons || e.pointerType === "touch" || !scene) return;
      if (e.target !== map.getCanvas()) { setHover(null, null); return; }
      var run = function () {
        lastMove = Date.now();
        if (map.isMoving()) return;
        var rect = map.getCanvas().getBoundingClientRect();
        // โหมดเลือกจุด: ไม่ไฮไลต์ของ 3 มิติ ไม่เปลี่ยนเป็นรูปมือ — กากบาทคงอยู่ เพราะคลิกแล้วได้จุด ไม่ได้เปิดของ 3 มิติ
        var got = pickModeActive() ? null : pickAll(e.clientX - rect.left, e.clientY - rect.top);
        setHover(got && got.mod, got && got.hit);
      };
      clearTimeout(moveTimer);
      if (Date.now() - lastMove > 120) run(); else moveTimer = setTimeout(run, 120);
    }, { passive: true });
    map.on("movestart", function () { setHover(null, null); });
  }
  // เคอร์เซอร์: ชี้โดนของในฉาก 3 มิติ = รูปมือ · เลิกชี้ = คืนค่าที่มีก่อนหน้า (เช่น กากบาทของโหมด "คลิกจุดบนแผนที่" ในชั้นฉุกเฉิน)
  // ตอนไม่ได้ชี้ของ 3 มิติ ห้ามแตะเคอร์เซอร์ — เดิมตั้งเป็น "" ทุก pointermove เลยล้างกากบาทและรูปมือของชั้น 2 มิติ (สายไฟ/ผังสี ฯลฯ)
  var cursorBefore = "";
  function setHover(mod, hit) {
    var was = hoverMod;
    if (was && was !== mod && was.hover) was.hover(null);
    hoverMod = mod || null;
    if (mod && mod.hover) mod.hover(hit);
    if (!map) return;
    var c = map.getCanvas();
    if (hoverMod) {
      if (!was) cursorBefore = c.style.cursor;
      c.style.cursor = "pointer";
    } else if (was && c.style.cursor === "pointer") {
      c.style.cursor = cursorBefore;
    }
  }

  /* ตำแหน่งกล้องในพิกัดฉาก — จุดที่ x, y, w ของ clip เป็นศูนย์พร้อมกัน (แถว 0, 1, 3 ของเมทริกซ์ฉาย) · ใช้เลือก LOD ตามระยะ */
  var _m3 = null, _eye = null;
  function eye() {
    if (!mvpReady) return null;
    if (!_m3) { _m3 = new T.Matrix3(); _eye = new T.Vector3(); }
    var e = camera.projectionMatrix.elements;
    _m3.set(e[0], e[4], e[8], e[1], e[5], e[9], e[3], e[7], e[11]);
    if (_m3.determinant() === 0) return null;
    _m3.invert();
    return _eye.set(-e[12], -e[13], -e[15]).applyMatrix3(_m3);
  }

  /* ตึก 3 มิติของแผนที่ฐาน (city-buildings-3d) ที่โมดูลวาดเองแทน → ตัดออกด้วย id ของ feature
     (vector tile ของ OpenFreeMap: id = OSM id × 10 + ชนิด) · รวมจากทุกโมดูลเป็นเงื่อนไขเดียว ไม่งั้นโมดูลหนึ่งเขียนทับของอีกโมดูล */
  var exclude = {}, exclTag = null;
  function applyExclusions() {
    if (!map || !map.getLayer("city-buildings-3d")) return;
    var ids = [];
    Object.keys(exclude).forEach(function (k) { ids = ids.concat(exclude[k]); });
    var cur = map.getFilter("city-buildings-3d"), base = cur;
    if (exclTag && Array.isArray(cur) && cur[0] === "all" && JSON.stringify(cur[cur.length - 1]) === exclTag) base = cur.length === 3 ? cur[1] : null;
    var ex = ids.length ? ["!", ["in", ["floor", ["/", ["to-number", ["id"], 0], 10]], ["literal", ids]]] : null;
    var tag = ex ? JSON.stringify(ex) : null;
    if (tag === exclTag && base !== cur) return;          // ตั้งไว้แล้ว
    try { map.setFilter("city-buildings-3d", ex ? (base ? ["all", base, ex] : ["all", ex]) : base); exclTag = tag; }
    catch (e) { console.warn("BKK_3D exclude:", e); }
  }

  /* จุดในฉาก → พิกัดจอ (px ของ canvas) · null ถ้าอยู่หลังกล้อง — ใช้วางป้ายชื่อ HTML ตามวัตถุ 3 มิติ */
  var _pv = null;
  function project(x, y, z) {
    if (!mvpReady) return null;
    if (!_pv) _pv = new T.Vector4();
    _pv.set(x, y, z, 1).applyMatrix4(camera.projectionMatrix);
    if (_pv.w <= 0) return null;
    var cv = map.getCanvas();
    return { x: (_pv.x / _pv.w + 1) / 2 * cv.clientWidth, y: (1 - _pv.y / _pv.w) / 2 * cv.clientHeight, d: _pv.w };
  }

  /* หัวเสาแบบบานออก (ทรงกรวยสี่เหลี่ยม) — เสาตอม่อจริงของไทยคอดที่โคนแล้วบานรับพื้นทาง
     หน่วยกล่อง 1×1×1: x = ตามแนวทาง, y = ขวางแนว (สเกลด้วยความกว้างที่ต้องรับ), z = 0 ที่โคนหัวเสา ถึง 1 ที่ใต้พื้นทาง */
  var headGeo = null;
  function headGeometry() {
    if (headGeo) return headGeo;
    var bx = 0.34, by = 0.1;        // สัดส่วนโคน (คอดเท่าเสา)
    var p = [], idx = [];
    function v(x, y, z) { p.push(x, y, z); return p.length / 3 - 1; }
    var b = [v(-bx, -by, 0), v(bx, -by, 0), v(bx, by, 0), v(-bx, by, 0)];
    var t = [v(-0.5, -0.5, 1), v(0.5, -0.5, 1), v(0.5, 0.5, 1), v(-0.5, 0.5, 1)];
    function q(a, c, d, e) { idx.push(a, c, d, a, d, e); }
    q(b[0], b[1], b[2], b[3]);
    q(t[0], t[1], t[2], t[3]);
    for (var i = 0; i < 4; i++) q(b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]);
    headGeo = new T.BufferGeometry();
    headGeo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    headGeo.setIndex(idx);
    return headGeo;
  }

  /* เงานุ่มบนพื้น: สี่เหลี่ยมดำโปร่งที่ขอบค่อย ๆ จาง · "rect" จางทั้งสี่ด้าน (ใต้สถานี) · "strip" จางเฉพาะด้านข้าง (ใต้ทางวิ่ง)
     ไม่เขียน depth → ของที่วาดหลัง (ตึก 3 มิติ) ยังบังเงาได้ตามจริง */
  var shadowMats = null;
  function shadowMaterial(kind) {
    if (!shadowMats) {
      var mk = function (both) {
        var cv = document.createElement("canvas"), N = 64;
        cv.width = cv.height = N;
        var g = cv.getContext("2d"), img = g.createImageData(N, N);
        var f = function (x) { var a = Math.min(x, 1 - x) / 0.42; a = Math.max(0, Math.min(1, a)); return a * a * (3 - 2 * a); };
        for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
          var a = f((x + 0.5) / N) * (both ? f((y + 0.5) / N) : 1);
          img.data[(y * N + x) * 4 + 3] = Math.round(a * 255);
        }
        g.putImageData(img, 0, 0);
        var tx = new T.CanvasTexture(cv);
        return new T.MeshBasicMaterial({ color: 0x000000, map: tx, transparent: true, opacity: PALETTE[theme].shadow,
          depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      };
      shadowMats = { rect: mk(true), strip: mk(false) };
    }
    return shadowMats[kind] || shadowMats.rect;
  }

  /* แถบสีตามแนวเส้นทาง (ทางด่วน/รถไฟฟ้า) — กว้างอย่างน้อยเท่าที่กำหนดเป็นพิกเซล จึงเห็นสีสายได้แม้ซูมไกลจนโครงสร้างจริงเล็กกว่าเส้นผม
     แล้วจางหายตอนซูมใกล้ให้เห็นโครงสร้างจริง
       lines: [{ p: [{ x, y, h, k, w? }], w: ครึ่งความกว้างจริง (ม.), c: ลำดับสี, thin: ทางเชื่อม (เส้นเล็ก), oneway: ขยายออกทางซ้ายของทิศรถ }]
       o: { colors, edge, width(z) → [px เส้นหลัก, px ทางเชื่อม], fade(z) → 0..1, casing: px, lift: ม. }
     วาดสองรอบ (ขอบก่อน แล้วไส้ที่สูงกว่า 0.6 ม.) เส้นที่ซ้อนกันในระดับเดียวกันจึงรวมเป็นผืนเดียว แต่เส้นที่อยู่คนละชั้นยังบังกันถูกต้อง */
  var RIBBON_VS = [
    "attribute vec2 nrm; attribute vec4 att;",       // att = ข้าง (+1 ซ้าย / -1 ขวา), ครึ่งความกว้างจริง, สี, 1 ทางเชื่อม + 2 ทางเดียว
    "uniform vec3 col[NC]; uniform vec3 edge; uniform vec2 vp, px; uniform float refW, cas, lift, core, only;",
    "varying vec4 vC; varying float vN;",
    "void main() {",
    "  vec3 q = vec3(position.xy, position.z + lift);",
    "  vec4 a = projectionMatrix * vec4(q, 1.0);",
    "  float thin = mod(att.w, 2.0), one = step(1.5, att.w), hw = att.y, hf = hw, m = 0.0;",
    "  if (a.w > 1.0e-6) {",
    "    vec4 b = projectionMatrix * vec4(q.xy + normalize(nrm), q.z, 1.0);",
    "    float ppm = max(length((b.xy / b.w - a.xy / a.w) * vp * 0.5), 1.0e-5);",     // พิกเซลต่อเมตร วัดขวางแนวเส้น ณ จุดนี้
    "    hf = max(hw, 0.5 * mix(px.x, px.y, thin) * clamp(refW / a.w, 0.4, 1.1) / ppm);",
    "    m = min(cas, 0.35 * mix(px.x, px.y, thin)) / ppm;",
    "  }",
    "  float l = mix(hf, 2.0 * hf - hw, one), r = mix(hf, hw - min(0.5 * m, 0.4 * hw), one);",
    "  float n = core < 0.5 ? m / (l + r) : 0.0;",        // vN: 0..1 = ในเนื้อแถบ · นอกช่วงนั้น = ขอบ
    "  if (core < 0.5) { l += m; r += m; }",
    "  vN = att.x > 0.0 ? 1.0 + n : -n;",
    "  q.xy += nrm * (att.x > 0.0 ? l : -r);",
    "  gl_Position = projectionMatrix * vec4(q, 1.0);",
    "  int i = int(att.z + 0.5);",
    "  float dim = only < -0.5 || abs(only - att.z) < 0.5 ? 1.0 : 0.16;",
    "  vC = vec4(core > 0.5 ? col[i] : edge, dim);",
    "}"].join("\n");
  // ตอนกำลังจาง: ขอบไม่วาดใต้เนื้อแถบ ไม่งั้นสีขอบเข้มทะลุขึ้นมาทำให้ทั้งแถบหม่น
  var RIBBON_FS = "uniform float alpha, core; varying vec4 vC; varying float vN; void main() { float a = vC.a * alpha;" +
    " if (a < 0.02 || (core < 0.5 && a < 0.99 && vN > 0.0 && vN < 1.0)) discard; gl_FragColor = vec4(vC.rgb, a); }";
  function ribbon(lines, o) {
    var pos = [], nrm = [], att = [], idx = [];
    lines.forEach(function (ln) {
      var P = ln.p, n = P.length, base = pos.length / 3, fl = (ln.thin ? 1 : 0) + (ln.oneway ? 2 : 0);
      if (n < 2) return;
      for (var i = 0; i < n; i++) {
        var p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
        var ax = p.x - a.x, ay = p.y - a.y, bx = b.x - p.x, by = b.y - p.y, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
        if (la < 1e-6) { ax = bx; ay = by; la = lb; }
        if (lb < 1e-6) { bx = ax; by = ay; lb = la; }
        ax /= la; ay /= la; bx /= lb; by /= lb;
        var tx = ax + bx, ty = ay + by, lt = Math.hypot(tx, ty);
        if (lt < 1e-3) { tx = bx; ty = by; lt = 1; }
        tx /= lt; ty /= lt;
        var mit = 1 / Math.max(0.5, tx * bx + ty * by), hw = (p.w || ln.w) * p.k, z = p.h * p.k;
        pos.push(p.x, p.y, z, p.x, p.y, z);
        nrm.push(-ty * mit, tx * mit, -ty * mit, tx * mit);
        att.push(1, hw, ln.c, fl, -1, hw, ln.c, fl);
        if (i) { var v = base + i * 2; idx.push(v - 2, v, v + 1, v - 2, v + 1, v - 1); }
      }
    });
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("nrm", new T.Float32BufferAttribute(nrm, 2));
    g.setAttribute("att", new T.Float32BufferAttribute(att, 4));
    g.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1));
    var shared = { vp: { value: new T.Vector2(1, 1) }, px: { value: new T.Vector2(1, 1) }, refW: { value: 1 }, cas: { value: 1 }, alpha: { value: 1 }, only: { value: -1 },
      col: { value: o.colors.map(function (c) { return new T.Color(c); }) }, edge: { value: new T.Color(o.edge) } };
    var grp = new T.Group();
    [0, 1].forEach(function (core) {
      var u = { core: { value: core }, lift: { value: (o.lift || 0.3) + core * 0.6 } };
      Object.keys(shared).forEach(function (k) { u[k] = shared[k]; });
      var m = new T.Mesh(g, new T.ShaderMaterial({ defines: { NC: o.colors.length }, uniforms: u, vertexShader: RIBBON_VS, fragmentShader: RIBBON_FS,
        transparent: true, side: T.DoubleSide }));
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.renderOrder = 1 + core;
      grp.add(m);
    });
    return {
      group: grp, uniforms: shared,
      colors: function (list, edge) { list.forEach(function (c, i) { shared.col.value[i].set(c); }); shared.edge.value.set(edge); },
      frame: function (z) {
        var a = o.fade(z);
        grp.visible = a > 0.02;
        if (!grp.visible) return;
        var w = o.width(z), s = screenInfo();
        shared.alpha.value = a;
        shared.vp.value.set(s.w, s.h);
        shared.refW.value = s.ref;
        shared.px.value.set(w[0], w[1]);
        shared.cas.value = o.casing || 1;
      }
    };
  }
  /* ขนาดจอ (px ของ CSS) และระยะลึกของกลางจอ — ของที่กำหนดขนาดเป็นพิกเซลใช้เทียบว่าจุดไหนอยู่ไกลกว่ากลางจอเท่าไร */
  function screenInfo() {
    var cv = map.getCanvas(), c = map.getCenter(), q = window.BKK_3D.toLocal(c.lng, c.lat), P = project(q.x, q.y, 0);
    return { w: cv.clientWidth, h: cv.clientHeight, ref: P ? P.d : 1 };
  }

  window.BKK_3D = {
    ensure: ensure,
    ribbon: ribbon,
    screen: screenInfo,
    headGeometry: headGeometry,
    shadowMaterial: shadowMaterial,
    /* เงาของจุดที่สูง h ม. เลื่อนไปทางไหน (ม. ตะวันออก, ม. เหนือ) — ตามทิศแดด */
    sunShift: function (h) { return [-SUN[0] / SUN[2] * h, -SUN[1] / SUN[2] * h]; },
    eye: eye,
    project: project,
    /* เรย์จากพิกัดจอ (px ของ canvas) — ใช้ตรวจการคลิกตอนทดสอบ */
    ray: function (px, py) { var r = rayAt(px, py); return r && r.clone(); },
    renderer: function () { return renderer; },
    THREE: function () { return T; },
    scene: function () { return scene; },
    map: function () { return map; },
    concrete: function () { return concreteMat; },
    minZoom: MIN_ZOOM,
    /* พิกัด: x ตะวันออก, y เหนือ, z ขึ้นฟ้า — หน่วยเมตร ณ ละติจูดจุดอ้างอิง
       (คูณ kAt(lat) เมื่อแปลงความกว้าง/ความสูงจริงเป็นหน่วยนี้) */
    toLocal: function (lon, lat) { return { x: (mercX(lon) - OX) * UNIT, y: -(mercY(lat) - OY) * UNIT }; },
    kAt: function (lat) { return COS0 / Math.cos(lat * Math.PI / 180); },
    toLngLat: function (x, y) {
      var mx = x / UNIT + OX, my = -y / UNIT + OY;
      return [mx * 360 - 180, (360 / Math.PI) * Math.atan(Math.exp((180 - my * 360) * Math.PI / 180)) - 90];
    },
    register: function (mod) { mods.push(mod); if (renderer && mod.rendererReady) mod.rendererReady(renderer); },
    show: function (id, on) {
      for (var i = 0; i < mods.length; i++) if (mods[i].id === id && mods[i].group) mods[i].group.visible = !!on;
      syncLayer();
      if (map) map.triggerRepaint();
    },
    setAnim: function (id, on) { animOn[id] = !!on; if (map) map.triggerRepaint(); },
    /* โมดูลบอกว่าตึก OSM id ไหนตัวเองวาดแทนแล้ว (null = เลิกตัด) */
    excludeBuildings: function (id, ids) {
      if (ids && ids.length) exclude[id] = ids; else delete exclude[id];
      applyExclusions();
    },
    repaint: function () { if (map) map.triggerRepaint(); },
    /* หยุดภาพเคลื่อนไหวทั้งฉากชั่วคราว ระหว่างที่มีหน้าต่างใหญ่เปิดทับแผนที่ (ฉากที่วาดไม่หยุดแย่งแรงเครื่องจนหน้าต่างนั้นโหลดช้าหลายเท่า) */
    pause: function (on) { paused = on; if (!on && map) map.triggerRepaint(); },
    /* โมดูลกำลังจะเปิดการ์ดของตัวเองโดยไม่ได้มาจากการคลิกแผนที่ → ให้โมดูลอื่นปิดการ์ด (อยู่มุมเดียวกัน) */
    clearOthers: function (id) { mods.forEach(function (m) { if (m.id !== id && m.clear) m.clear(id); }); },
    theme: function () { return theme; },
    palette: function () { return PALETTE[theme]; },
    /* หน้าเรียกทุกครั้งที่ style โหลด (สลับธีม) — ย้ายชั้นให้ถูกที่และแจ้งธีมใหม่ให้ทุกโมดูล */
    attach: function (m) {
      map = m;
      var t = readTheme();
      var changed = t !== theme;
      theme = t;
      if (scene) {
        var pal = PALETTE[theme];
        if (changed) {
          lights.hemi.color.set(pal.sky);
          lights.hemi.groundColor.set(pal.ground);
          lights.hemi.intensity = pal.hemi;
          lights.sun.color.set(pal.sun);
          lights.sun.intensity = pal.sunI;
          concreteMat.color.set(pal.concrete);
          if (shadowMats) { shadowMats.rect.opacity = pal.shadow; shadowMats.strip.opacity = pal.shadow; }
          mods.forEach(function (x) { if (x.theme) x.theme(theme, pal); });
        }
        bindEvents();
        syncLayer();
      }
      applyExclusions();                  // style ใหม่ = city-buildings-3d ตัวใหม่ที่ยังไม่มีเงื่อนไขตัด
    },
    /* ให้โมดูลเรียกหลังสร้างกลุ่มเสร็จ */
    ready: function () { bindEvents(); syncLayer(); }
  };
})();
