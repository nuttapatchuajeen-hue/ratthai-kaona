/* ===========================================================================
   ระบบสลับภาษา ไทย ↔ English — ใช้ร่วมกันทุกหน้า
   ---------------------------------------------------------------------------
   วิธีใส่: วางใน <head> ให้เร็วที่สุด (ต่อจาก meta viewport) แบบ "ไม่มี" defer/async
     <script src="../js/i18n.js" data-dicts="hub"
             data-mount=".site-header .nav-links" data-mount-mode="li"></script>

   หลักการ
   - ภาษาที่เลือกเก็บใน localStorage['md-lang'] = 'th' | 'en' ใช้ร่วมทุกหน้า (ค่าเริ่ม = ไทย)
   - ?lang=en / ?lang=th ใน URL บังคับภาษาได้ (จำไว้ให้ แล้วลบพารามิเตอร์ออกจาก URL)
   - คำแปลอยู่ใน i18n/en/<ชุด>.js — โหลด "เฉพาะตอนเป็น EN" (หน้าไทยไม่เสียเวลาโหลดเพิ่มเลย)
     ชุด common โหลดทุกหน้า + ชุดที่หน้าบอกไว้ใน data-dicts
   - แปลจาก "ข้อความไทยที่แสดงจริง": text node, title/placeholder/alt/aria-label,
     <title>, ข้อความที่วาดลง canvas, alert/confirm — ไม่ต้องแก้ HTML ทีละจุด
     ข้อความที่สคริปต์ของหน้าสร้างทีหลังก็แปลให้ (MutationObserver)
   - ไฟล์ข้อมูลที่หน้าโหลดทีหลัง (เช่น election/detail-2569.js) จะดึงพจนานุกรมของมันเอง
     ตาม i18n/en/_manifest.js
   - ส่วนที่ไม่ต้องการให้แปล: ใส่ class="notranslate" หรือ translate="no" (บน <canvas> ใช้ translate="no" ที่ตัว canvas เอง)
   - หัวเรื่องที่มีคำเน้นกลางประโยค (จำนวน<span class="o">ที่นั่ง</span>รายพรรค): ใส่ data-i18n-whole
     แล้วเพิ่มคำแปลทั้งประโยค "จำนวน[ที่นั่ง]รายพรรค": "[Seats] by Party" ([..] = ข้อความใน element ลูก)

   ตัวเลือกบนแท็ก <script>
     data-dicts       ชุดคำแปลของหน้า (คั่นด้วยช่องว่าง) — common ใส่ให้เองเสมอ · คำซ้ำกัน ชุดที่เขียนทีหลังชนะ (ทุกชุดชนะ common)
     data-mount       ตัวเลือก CSS ของที่วางปุ่ม TH|EN (ไม่ใส่ = ปุ่มลอยมุมขวาบน)
     data-mount-mode  li | append | prepend | before | after | float | none   (ค่าเริ่ม append)
                      none = หน้าวางปุ่มเองด้วย MDI18N.mount(el, mode) (เช่น เมนูที่สคริปต์สร้าง)
     data-switch      live (ค่าเริ่ม: สลับทันทีไม่โหลดหน้าใหม่) | reload (หน้าที่มี 3D/canvas เยอะ)
     data-attrs       แอตทริบิวต์เพิ่มเติมที่ต้องแปล
     data-skip        ตัวเลือก CSS ของส่วนที่ห้ามแปล
     data-canvas      off = ไม่แปลข้อความบน canvas

   API: window.MDI18N — lang, t(str), set('en'|'th'), need([ชุด]), mount(el, mode),
        report() คืนรายการคำไทยที่ยังไม่มีคำแปล (ใช้ไล่เก็บตก)
        src(node[, attr]) ข้อความไทยต้นฉบับของ text node / แอตทริบิวต์ที่แปลไปแล้ว (null = ยังไม่ได้แปล)
        เหตุการณ์ window 'md-langchange' (detail.lang) — หน้าที่วาด canvas เองใช้วาดใหม่
   =========================================================================== */
(function () {
  "use strict";
  if (window.MDI18N) return;

  var KEY = "md-lang";
  var TH = /[\u0E01-\u0E3A\u0E40-\u0E5B]/;   // ไม่นับ ฿ (U+0E3F) — ราคา "฿38" ไม่ใช่ข้อความไทย
  var html = document.documentElement;
  var me = document.currentScript;
  var ROOT = ((me && me.src) || "").replace(/js\/i18n\.js(?:[?#].*)?$/, "");

  function opt(name, def) {
    var v = me && me.getAttribute(name);
    return v == null || v === "" ? def : v;
  }
  function words(s) { return (s || "").split(/\s+/).filter(Boolean); }

  var PAGE = ["common"].concat(words(opt("data-dicts", "")).filter(function (n) { return n !== "common"; }));
  var SWITCH = opt("data-switch", "live");
  var ATTRS = ["title", "placeholder", "alt", "aria-label", "data-tip", "data-tooltip"].concat(words(opt("data-attrs", "")));
  var SKIP_SEL = ".notranslate,[translate=\"no\"],[data-i18n-skip],.md-lang" + (opt("data-skip", "") ? "," + opt("data-skip", "") : "");
  var SKIP_TAG = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, TEMPLATE: 1 };

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) { return null; }
  }

  // ---- ภาษาปัจจุบัน -------------------------------------------------------
  var lang = "th";
  try {
    var q = /[?&]lang=(th|en)(?:&|$)/.exec(location.search);
    if (q) {
      store(KEY, q[1]);
      var clean = location.search.replace(/([?&])lang=(?:th|en)(&|$)/, function (_, a, b) { return b ? a : ""; }).replace(/[?&]$/, "");
      history.replaceState(history.state, "", location.pathname + clean + location.hash);
    }
  } catch (e) {}
  if (store(KEY) === "en") lang = "en";

  // ---- พจนานุกรม ----------------------------------------------------------
  var D = Object.create(null);  // ไทย (ช่องว่างยุบแล้ว) → อังกฤษ
  var P = [];                   // [RegExp, คำแทน, ลำดับชุด]  — {1} = แปลกลุ่มที่ 1 ต่อ, $1 = ใช้กลุ่มที่ 1 ตามเดิม
  var loaded = Object.create(null), pending = Object.create(null);
  var WEAK = Object.create(null); // ชุดที่ดึงมาเพราะหน้าโหลดไฟล์ของมัน (ตาม _manifest) — ไม่ทับคำแปลของหน้า
  var MAN = Object.create(null); // ไฟล์ข้อมูล → [ชุดคำแปล]
  var RANK = Object.create(null); // คีย์ → ลำดับของชุดที่ตั้งค่า (จดเฉพาะตอนมาถึงก่อนชุดลำดับต้นกว่า — ดู add)
  var cache = new Map();
  var misses = new Set();

  function norm(s) { return s.replace(/\s+/g, " ").trim(); }

  // ลำดับชุด = ตำแหน่งใน PAGE (common = 0 แล้วชุดใน data-dicts ตามที่เขียน) · ชุดนอก PAGE ต่อท้าย
  // คำที่ซ้ำกัน: ชุดลำดับหลังชนะเสมอ ไม่ว่าไฟล์ไหนโหลดเสร็จก่อน = ผลเดียวกับเปิดหน้า EN ใหม่ (document.write ตามลำดับ)
  //   สลับภาษาในหน้า (need) ไฟล์โหลดขนานกัน → ชุดที่มาถึงก่อนชุดลำดับต้นกว่า จดลำดับของคีย์ไว้ใน RANK กันถูกทับทีหลัง
  // ชุดข้อมูล (w) ไม่ทับคำที่มีอยู่แล้ว (ชุดของหน้าทับมันได้) · รูปแบบ (p) เรียงตามลำดับชุด: common ก่อน
  function add(name, pl) {
    var d = (pl && pl.d) || {}, pos = PAGE.indexOf(name), rank = pos < 0 ? PAGE.length : pos;
    var weak = !!(pl && pl.w) || (!!WEAK[name] && pos < 0);
    var early = false;                        // ยังมีชุดลำดับต้นกว่าที่โหลดไม่เสร็จ
    for (var j = 0; j < rank; j++) if (!loaded[PAGE[j]]) early = true;
    for (var k in d) {
      var nk = norm(k);
      if (weak) { if (!(nk in D)) D[nk] = d[k]; continue; }
      if (RANK[nk] > rank) continue;          // ชุดลำดับหลังกว่ามาถึงก่อนและตั้งคีย์นี้ไว้แล้ว
      D[nk] = d[k];
      if (early) RANK[nk] = rank;
    }
    var ps = [];
    ((pl && pl.p) || []).forEach(function (x) {
      try { ps.push([new RegExp(x[0]), x[1], rank]); } catch (e) {}
    });
    var at = P.length;
    while (at > 0 && P[at - 1][2] > rank) at--;
    P.splice.apply(P, [at, 0].concat(ps));
    loaded[name] = true;
    cache.clear();
    misses.clear();
    if (active) schedulePass();
  }

  function manifest(map) {
    for (var f in map) MAN[f] = [].concat(map[f]);
    if (active) scanScripts();
  }

  // ---- แปลข้อความหนึ่งก้อน --------------------------------------------------
  // ลำดับ: ตรงทั้งก้อน → รูปแบบ (P) → แยกตามตัวคั่น (| · : , ( ) ...) → แปลทีละช่วงอักษรไทย
  var SEP = /(\s*(?:[|·•:;,\/()\[\]{}"“”«»→←↔]|\s[-–—]\s)\s*)/;
  var RUN = /[\u0E01-\u0E3A\u0E40-\u0E5B](?:[\u0E01-\u0E3A\u0E40-\u0E5B.]|\s(?=[\u0E01-\u0E3A\u0E40-\u0E5B]))*/g;

  function full(s) { return s != null && !TH.test(s); }

  function pat(n, depth) {
    for (var i = 0; i < P.length; i++) {
      var m = P[i][0].exec(n);
      if (!m) continue;
      var ok = true;
      var out = P[i][1].replace(/\{(\d)\}|\$(\d)/g, function (_, a, b) {
        if (b) return m[+b] || "";
        var sub = m[+a] || "";
        var x = TH.test(sub) ? tr(norm(sub), depth + 1) : sub;
        if (TH.test(x)) ok = false;   // ส่วนย่อยแปลไม่ครบ → ถือว่ารูปแบบนี้ไม่เข้า (กัน "นายกฯ" กลายเป็น "Mr. กฯ")
        return x;
      });
      if (ok) return out;
    }
    return null;
  }

  function look(n, depth) {
    var v = D[n];
    if (v != null) return v;
    if (depth > 5) return null;
    return pat(n, depth);
  }

  function tr(n, depth) {
    if (!TH.test(n)) return n;
    var v = look(n, depth);
    if (v != null) return v;
    if (depth < 5) {
      var parts = n.split(SEP);
      if (parts.length > 1) {
        return parts.map(function (p, i) {
          if (i % 2 || !TH.test(p)) return p;
          var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(p);
          return m[1] + tr(m[2], depth + 1) + m[3];
        }).join("");
      }
    }
    return runs(n, depth);
  }

  function runs(n, depth) {
    return n.replace(RUN, function (r, off, whole) {
      var x = look(r, depth + 1);
      if (x == null && /\.$/.test(r)) {               // "ข้อมูล." → ลองแบบไม่มีจุดท้าย
        var y0 = look(r.replace(/\.+$/, ""), depth + 1);
        if (y0 != null) x = y0 + ".";
      }
      if (x == null && r.indexOf(" ") > 0) {
        // แยกตามช่องว่าง แล้วจับกลุ่มคำที่ยาวที่สุดที่มีในพจนานุกรม ("ดูโปรไฟล์ อนุทิน ชาญวีรกูล" → "ดูโปรไฟล์" + "อนุทิน ชาญวีรกูล")
        var ws = r.split(" "), out = [], any = false;
        for (var i = 0; i < ws.length;) {
          var hit = null, j;
          for (j = ws.length; j > i; j--) {
            hit = look(ws.slice(i, j).join(" "), depth + 1);
            if (hit != null) break;
          }
          if (hit != null) { out.push(hit); any = true; i = j; }
          else { misses.add(ws[i]); out.push(ws[i]); i++; }
        }
        x = any ? out.join(" ") : null;
      }
      if (x == null) { misses.add(r); return r; }
      // ไทยไม่เว้นวรรคระหว่างคำ — พอแปลเป็นอังกฤษต้องเติมช่องว่างกับตัวอักษร/ตัวเลขที่ติดกัน
      var before = whole.charAt(off - 1), after = whole.charAt(off + r.length);
      if (before && /[A-Za-z0-9)]/.test(before) && /^[A-Za-z0-9(]/.test(x)) x = " " + x;
      if (after && /[A-Za-z0-9(]/.test(after) && /[A-Za-z0-9.)]$/.test(x)) x += " ";
      return x;
    });
  }

  function t(s) {
    if (typeof s !== "string" || !TH.test(s)) return s;
    var c = cache.get(s);
    if (c !== undefined) return c;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    var n = norm(m[2]);
    var x = tr(n, 0);
    var out = x === n ? s : m[1] + x + m[3];
    if (cache.size > 60000) cache.clear();
    cache.set(s, out);
    return out;
  }

  // ---- นำคำแปลไปใส่หน้าเว็บ -------------------------------------------------
  var REC = new WeakMap();   // text node → [ต้นฉบับ, ที่ใส่ไป]
  var RECA = new WeakMap();  // element → { attr: [ต้นฉบับ, ที่ใส่ไป] }
  var TOUCHED = new Set(), TOUCHEDA = new Set();
  var active = false, mo = null;

  function skipped(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (SKIP_TAG[e.tagName]) return true;
    }
    return !!(el && el.closest && el.closest(SKIP_SEL));
  }

  // ---- หัวเรื่องที่มีคำเน้นกลางประโยค ----------------------------------------------
  // <h1 data-i18n-whole>จำนวน<span class="o">ที่นั่ง</span>รายพรรค</h1>
  // แปลทีละท่อนได้ "NumberseatsBy Party" (ไทยไม่เว้นวรรค + แต่ละท่อนเป็นคำทั่วไปที่ใช้ที่อื่นด้วย)
  // → หาคำแปลทั้งประโยคด้วยคีย์ "จำนวน[ที่นั่ง]รายพรรค" ([..] = ข้อความใน element ลูก)
  //   ค่า "[Seats] by Party" แล้วแจกกลับลงท่อนเดิม — element ลูกยังเป็นตัวเดิม (สี/ขีดฆ่าอยู่ครบ)
  //   [..] ต้องมีเท่าจำนวน element ลูก · ไม่มีคีย์ในพจนานุกรม = แปลทีละท่อนแบบเดิม
  function wholeOf(n) {
    for (var p = n.parentNode, i = 0; p && p.nodeType === 1 && i < 2; p = p.parentNode, i++) {
      if (p.hasAttribute("data-i18n-whole")) return p;
    }
    return null;
  }

  function put(n, orig, out) {
    REC.set(n, [orig, out]);
    TOUCHED.add(n);
    if (n.data !== out) n.data = out;
  }

  function doWhole(el) {
    var segs = [], key = "", els = 0, kids = el.childNodes, i;
    for (i = 0; i < kids.length; i++) {
      var k = kids[i], tn = k, isEl = k.nodeType === 1;
      if (isEl) {
        if (k.childNodes.length !== 1 || k.firstChild.nodeType !== 3) return false;
        tn = k.firstChild;
        els++;
      } else if (k.nodeType !== 3) continue;
      var r = REC.get(tn), o = r && tn.data === r[1] ? r[0] : tn.data;
      segs.push({ n: tn, o: o, el: isEl, at: k });
      key += isEl ? "[" + o + "]" : o;
    }
    var v = D[norm(key)];
    if (typeof v !== "string") return false;
    var bits = v.split(/\[([^\]]*)\]/);         // [ข้อความ, ในวงเล็บ, ข้อความ, ...]
    if (bits.length !== els * 2 + 1) return false;
    var j = 0, done = [];                      // done[t] = ใส่ข้อความช่องที่ t (ก่อน element ลูกตัวที่ t) แล้ว
    for (i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s.el) { put(s.n, s.o, bits[2 * j + 1]); j++; }
      else { put(s.n, s.o, done[j] ? "" : bits[2 * j]); done[j] = true; }
    }
    // ไทยไม่มีข้อความตรงช่องนั้น แต่คำแปลมี (เช่น ไทยขึ้นต้นด้วย element) → สร้าง text node ใหม่
    var elNodes = segs.filter(function (s) { return s.el; });
    for (var t = 0; t <= els; t++) {
      if (done[t] || !bits[2 * t]) continue;
      var nn = document.createTextNode("");
      el.insertBefore(nn, t < els ? elNodes[t].at : null);
      put(nn, "", bits[2 * t]);
    }
    return true;
  }

  function doText(n) {
    var w = wholeOf(n);
    if (w && doWhole(w)) return;
    var r = REC.get(n), cur = n.data;
    var orig = r && cur === r[1] ? r[0] : cur;
    if (!TH.test(orig)) return;
    var out = t(orig);
    if (out === orig) return;
    REC.set(n, [orig, out]);
    TOUCHED.add(n);
    if (cur !== out) n.data = out;
  }

  function doAttr(el, name) {
    var v = el.getAttribute(name);
    if (v == null) return;
    if (name === "value" && !(el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type))) return;
    var rs = RECA.get(el), r = rs && rs[name];
    var orig = r && v === r[1] ? r[0] : v;
    if (!TH.test(orig)) return;
    var out = t(orig);
    if (out === orig) return;
    if (!rs) RECA.set(el, (rs = {}));
    rs[name] = [orig, out];
    TOUCHEDA.add(el);
    if (v !== out) el.setAttribute(name, out);
  }

  // ต้นฉบับไทยของข้อความที่แปลไปแล้ว: src(textNode) หรือ src(element, "placeholder")
  // ให้สคริปต์ของหน้าแก้ "ข้อความไทย" ต่อได้ แม้หน้าเป็นอังกฤษไปแล้ว แล้วเขียนกลับเป็นไทย → ระบบแปลข้อความใหม่ให้เอง
  // คืน null ถ้ายังไม่ได้แปล หรือมีคนเขียนค่าอื่นทับไปแล้ว (ใช้ค่าที่เห็นอยู่ได้เลย)
  function src(n, name) {
    if (!n) return null;
    var r;
    if (name) {
      var rs = RECA.get(n);
      r = rs && rs[name];
      return r && n.getAttribute(name) === r[1] ? r[0] : null;
    }
    r = REC.get(n);
    return r && n.data === r[1] ? r[0] : null;
  }

  function doEl(el) {
    for (var i = 0; i < ATTRS.length; i++) if (el.hasAttribute(ATTRS[i])) doAttr(el, ATTRS[i]);
    if (el.tagName === "INPUT" && el.hasAttribute("value")) doAttr(el, "value");
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (!skipped(root.parentElement)) doText(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (skipped(root)) return;
      if (root.tagName === "SCRIPT") return;
      doEl(root);
    }
    var tw = document.createTreeWalker(root, 5 /* ELEMENT | TEXT */, {
      acceptNode: function (n) {
        if (n.nodeType === 3) return TH.test(n.data) || REC.has(n) ? 1 : 3;
        if (SKIP_TAG[n.tagName] || (n.matches && n.matches(SKIP_SEL))) return 2; // REJECT ทั้งกิ่ง
        doEl(n);
        return 3; // SKIP ตัวเอง แต่เดินลูกต่อ
      }
    });
    var n;
    while ((n = tw.nextNode())) doText(n);
  }

  var passTimer = 0;
  function schedulePass() {
    clearTimeout(passTimer);
    passTimer = setTimeout(function () { if (active) walk(html); }, 40);
  }

  function onMut(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === "characterData") {
        if (!skipped(m.target.parentElement)) doText(m.target);
      } else if (m.type === "attributes") {
        if (!skipped(m.target)) doAttr(m.target, m.attributeName);
      } else {
        for (var j = 0; j < m.addedNodes.length; j++) {
          var a = m.addedNodes[j];
          if (a.nodeType === 1 && a.tagName === "SCRIPT") checkScript(a);
          else walk(a);
        }
      }
    }
  }

  // ---- ไฟล์ข้อมูลที่ต้องดึงพจนานุกรมตาม -----------------------------------------
  function relPath(src) {
    try {
      var u = new URL(src, location.href).href.split(/[?#]/)[0];
      return u.indexOf(ROOT) === 0 ? u.slice(ROOT.length) : null;
    } catch (e) { return null; }
  }
  function checkScript(s) {
    if (!s.src || s.hasAttribute("data-i18n")) return;
    var rel = relPath(s.src), list = rel && MAN[rel];
    if (list) { list.forEach(function (n) { WEAK[n] = 1; }); need(list); }
  }
  function scanScripts() {
    var ss = document.getElementsByTagName("script");
    for (var i = 0; i < ss.length; i++) checkScript(ss[i]);
  }

  // ---- โหลดไฟล์คำแปล -------------------------------------------------------
  function url(name) { return ROOT + "i18n/en/" + name + ".js"; }
  function loadAsync(name) {
    if (loaded[name]) return Promise.resolve();
    if (pending[name]) return pending[name];
    return (pending[name] = new Promise(function (res) {
      var s = document.createElement("script");
      s.src = url(name);
      s.setAttribute("data-i18n", "1");
      s.onload = s.onerror = function () { loaded[name] = true; res(); };
      (document.head || html).appendChild(s);
    }));
  }
  function need(list) {
    return Promise.all([].concat(list).map(loadAsync));
  }

  // ---- canvas / alert: แปลตอนวาด --------------------------------------------
  var CP = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  var saved = {}, patched = false;
  function wrap(obj, k, idx) {
    var f = obj[k];
    saved[k] = [obj, f];
    obj[k] = function () {
      var s = arguments[idx], cv = this && this.canvas;
      if (typeof s === "string" && TH.test(s) && !(cv && cv.getAttribute && cv.getAttribute("translate") === "no")) {
        var a = Array.prototype.slice.call(arguments);
        a[idx] = t(s);
        return f.apply(this, a);
      }
      return f.apply(this, arguments);
    };
  }
  function patch(on) {
    if (on === patched) return;
    patched = on;
    if (on) {
      if (CP && opt("data-canvas", "") !== "off") ["fillText", "strokeText", "measureText"].forEach(function (k) { wrap(CP, k, 0); });
      ["alert", "confirm", "prompt"].forEach(function (k) { if (window[k]) wrap(window, k, 0); });
    } else {
      for (var k in saved) saved[k][0][k] = saved[k][1];
      saved = {};
    }
  }

  // ---- เริ่ม/หยุดโหมดอังกฤษ ----------------------------------------------------
  function startEN() {
    active = true;
    html.lang = "en";
    html.classList.add("md-en");
    patch(true);
    if (!mo) mo = new MutationObserver(onMut);
    mo.observe(html, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ATTRS.concat(["value"])
    });
    walk(html);
    scanScripts();
  }

  function stopEN() {
    active = false;
    if (mo) mo.disconnect();
    TOUCHED.forEach(function (n) {
      var r = REC.get(n);
      if (r && n.data === r[1]) n.data = r[0];
      REC.delete(n);
    });
    TOUCHEDA.forEach(function (el) {
      var rs = RECA.get(el);
      for (var k in rs) if (el.getAttribute(k) === rs[k][1]) el.setAttribute(k, rs[k][0]);
      RECA.delete(el);
    });
    TOUCHED.clear();
    TOUCHEDA.clear();
    patch(false);
    html.lang = "th";
    html.classList.remove("md-en");
  }

  function announce() {
    syncToggles();
    try { window.dispatchEvent(new CustomEvent("md-langchange", { detail: { lang: lang } })); } catch (e) {}
    try { window.dispatchEvent(new Event("resize")); } catch (e) {} // กราฟส่วนใหญ่วาดใหม่ตอน resize
  }

  function set(l) {
    l = l === "en" ? "en" : "th";
    if (l === lang) return;
    store(KEY, l);
    if (SWITCH === "reload") {
      try { sessionStorage.setItem("md-lang-scroll", location.pathname + "|" + Math.round(window.scrollY || 0)); } catch (e) {}
      location.reload();
      return;
    }
    lang = l;
    syncToggles();
    if (l === "en") {
      need(["_manifest"].concat(PAGE)).then(function () {
        if (lang !== "en") return;
        startEN();
        announce();
      });
    } else {
      stopEN();
      announce();
    }
  }

  // ---- ปุ่ม TH | EN ---------------------------------------------------------
  // ทรงไร้กรอบ: ตัวอักษร + เส้นคั่น + ขีดเรืองแสงใต้ภาษาที่เลือก (เลื่อนตามเมื่อสลับ)
  // หน้าไหนอยากปรับสี/ขนาด ตั้ง --md-lang-fg / --md-lang-accent / --md-lang-w / --md-lang-h ได้
  var CSS =
    ".md-lang{position:relative;display:inline-flex;align-items:center;flex:none;color:var(--md-lang-fg,inherit);" +
    "font:600 11.5px/1 'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;" +
    "letter-spacing:.08em;vertical-align:middle;white-space:nowrap;-webkit-user-select:none;user-select:none}" +
    ".md-lang button{-webkit-appearance:none;appearance:none;box-sizing:border-box;border:0;margin:0;padding:0;background:none;color:inherit;" +
    "font:inherit;letter-spacing:inherit;text-align:center;text-indent:.08em;width:var(--md-lang-w,35px);height:var(--md-lang-h,30px);" +
    "border-radius:5px;cursor:pointer;opacity:.66;transition:opacity .25s}" +
    ".md-lang button:hover,.md-lang button[aria-pressed=true]{opacity:1}" +
    ".md-lang button:focus-visible{outline:2px solid var(--md-lang-accent,#00E5FF);outline-offset:2px}" +
    ".md-lang::before{content:'';position:absolute;left:50%;top:50%;width:1px;height:12px;margin-top:-6px;background:currentColor;opacity:.25;pointer-events:none}" +
    ".md-lang::after{content:'';position:absolute;left:calc(var(--md-lang-w,35px)/2 - 9px);top:calc(50% + 13px);width:18px;height:2px;border-radius:2px;" +
    "background:var(--md-lang-accent,#00E5FF);box-shadow:0 0 8px var(--md-lang-accent,#00E5FF);transition:transform .3s cubic-bezier(.3,.8,.3,1);pointer-events:none}" +
    ".md-lang:has(button[data-l=en][aria-pressed=true])::after{transform:translateX(var(--md-lang-w,35px))}" +
    ":where(html[data-theme=light]) .md-lang{--md-lang-accent:#007A99}" +
    ".md-lang-li{display:flex;align-items:center;list-style:none;margin-left:.75rem}" +
    ".md-lang--float{position:fixed;top:calc(12px + var(--mourn-h,0px));right:12px;z-index:2147483000}" +
    "@media (pointer:coarse){:where(.md-lang){--md-lang-w:42px;--md-lang-h:36px}}" +
    "@media (prefers-reduced-motion:reduce){.md-lang::after{transition:none}}" +
    "html.md-i18n-pending body{visibility:hidden!important}";

  function injectCSS() {
    if (document.getElementById("md-lang-css")) return;
    var st = document.createElement("style");
    st.id = "md-lang-css";
    st.textContent = CSS;
    (document.head || html).appendChild(st);
  }

  function widget() {
    var w = document.createElement("div");
    w.className = "md-lang";
    w.setAttribute("translate", "no");
    w.setAttribute("role", "group");
    w.setAttribute("aria-label", "ภาษา / Language");
    w.innerHTML =
      '<button type="button" data-l="th" lang="th" aria-label="ภาษาไทย">TH</button>' +
      '<button type="button" data-l="en" lang="en" aria-label="English">EN</button>';
    w.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-l]");
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      set(b.getAttribute("data-l"));
    });
    return w;
  }

  function syncToggles() {
    var bs = document.querySelectorAll(".md-lang button[data-l]");
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-pressed", bs[i].getAttribute("data-l") === lang ? "true" : "false");
  }

  function mount(target, mode) {
    injectCSS();
    var w = widget();
    mode = mode || "append";
    if (!target || mode === "float") {
      w.classList.add("md-lang--float");
      document.body.appendChild(w);
    } else if (mode === "li") {
      var li = document.createElement("li");
      li.className = "md-lang-li";
      li.appendChild(w);
      target.appendChild(li);
    } else if (mode === "prepend") target.insertBefore(w, target.firstChild);
    else if (mode === "before") target.parentNode.insertBefore(w, target);
    else if (mode === "after") target.parentNode.insertBefore(w, target.nextSibling);
    else target.appendChild(w);
    syncToggles();
    return w;
  }

  function autoMount() {
    var sel = opt("data-mount", ""), mode = opt("data-mount-mode", sel ? "append" : "float");
    if (mode === "none") return;                       // หน้าวางปุ่มเองด้วย MDI18N.mount()
    if (!sel || mode === "float") return mount(null, "float");
    var tries = 0;
    (function tryMount() {
      var el = document.querySelector(sel);
      if (el) return mount(el, mode);
      if (++tries > 40) return mount(null, "float");   // เมนูที่สคริปต์ฉีดทีหลัง — รอได้ ~10 วินาที
      setTimeout(tryMount, 250);
    })();
  }

  // ---- ไล่เก็บตก: คำไทยที่ยังค้างบนหน้า ----------------------------------------
  function report() {
    var seen = new Map();
    function note(s) {
      (s.match(RUN) || []).forEach(function (r) { seen.set(r, (seen.get(r) || 0) + 1); });
    }
    var tw = document.createTreeWalker(html, 5, {
      acceptNode: function (n) {
        if (n.nodeType === 3) return 1;
        if (SKIP_TAG[n.tagName] || (n.matches && n.matches(SKIP_SEL))) return 2;
        for (var i = 0; i < ATTRS.length; i++) { var v = n.getAttribute(ATTRS[i]); if (v && TH.test(v)) note(v); }
        return 3;
      }
    });
    var n;
    while ((n = tw.nextNode())) if (TH.test(n.data)) note(n.data);
    misses.forEach(function (r) { if (!seen.has(r)) seen.set(r, 0); });
    return Array.from(seen.entries()).sort(function (a, b) { return b[1] - a[1]; });
  }

  window.MDI18N = {
    get lang() { return lang; },
    t: function (s) { return lang === "en" ? t(s) : s; },
    src: src,
    set: set,
    add: add,
    manifest: manifest,
    need: need,
    mount: mount,
    report: report,
    misses: misses,
    _dict: D
  };

  // ---- เริ่มทำงาน -----------------------------------------------------------
  injectCSS();
  if (lang === "en") {
    html.lang = "en";
    html.classList.add("md-en", "md-i18n-pending");
    var names = ["_manifest"].concat(PAGE);
    var parsing = document.readyState === "loading" && me && !me.async && !me.defer;
    if (parsing) {
      // โหลดแบบบล็อกตอน parse → พจนานุกรมพร้อมก่อน <body> ถูกสร้าง ไม่มีจังหวะเห็นภาษาไทยแวบ
      for (var i = 0; i < names.length; i++) {
        pending[names[i]] = Promise.resolve();
        document.write('<script src="' + url(names[i]) + '" data-i18n="1"><\/script>');
      }
      startEN();
    } else {
      need(names).then(startEN);
    }
    var reveal = function () { html.classList.remove("md-i18n-pending"); };
    setTimeout(reveal, 3500);   // กันหน้าค้างมองไม่เห็น ถ้าไฟล์คำแปลโหลดไม่ขึ้น
    document.addEventListener("DOMContentLoaded", function () {
      if (lang === "en") walk(html);
      reveal();
    });
  }

  function ready() {
    autoMount();
    try {
      var sc = sessionStorage.getItem("md-lang-scroll");
      if (sc) {
        sessionStorage.removeItem("md-lang-scroll");
        var p = sc.split("|");
        if (p[0] === location.pathname) {
          var y = +p[1] || 0;
          window.addEventListener("load", function () { setTimeout(function () { window.scrollTo(0, y); }, 60); });
        }
      }
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
