/**
 * bkk-layer-panel.js
 * เปลี่ยนแถบปุ่มชั้นข้อมูล (#leftMenu) ใน bkk-city.html เป็น "แผงสวิตช์" แนวตั้ง
 *   จอคอม  = แผงด้านซ้าย · ปุ่มซูม/แถบแบรนด์ย้ายไปคอลัมน์ขวาของแผง (แผงของชั้นอื่นวางตามปุ่มซูมอยู่แล้วจึงหลบเอง)
 *   มือถือ = แผ่นเลื่อนขึ้นจากขอบล่าง แผนที่ครึ่งบนยังใช้ได้ระหว่างเปิด/ปิดชั้น
 *
 * - ใช้ปุ่มเดิมทุกปุ่ม (id / listener / คลาส .active ของแต่ละโมดูลไม่ถูกแตะ) แค่จัดหน้าตาใหม่ด้วย CSS
 * - หมวดและลำดับมาจาก bkk-menu-cats.js (window.BKK_MENU_CATS) — เพิ่มชั้นใหม่ให้ไปเพิ่มที่ LAYERS ในไฟล์นั้น
 * - ชิ้นที่ไฟล์นี้เติมเข้า #leftMenu ต้องมีคลาส .lyp-ui เพื่อให้ bkk-menu-cats.js ข้ามไป
 */
(function () {
  "use strict";

  var LS_OPEN = "bkk-layer-panel-open";
  /* ปุ่มที่พาไปที่อื่นหรือเปิดเครื่องมือ ไม่ใช่สวิตช์เปิด-ปิดชั้น → แสดงลูกศรแทนสวิตช์ และไม่นับเป็นชั้น
     (btnDistrictsToggle = สลับไปโหมดแผนที่สี 50 เขต ไม่เคยได้คลาส .active) */
  var ACTIONS = ["btnDistrictsToggle", "btnBusSearch", "btnElevatedLines", "btnTollwayExplorer", "btnPortAIS", "btnPortGo", "btnRoutePlannerToggle", "btnIntelSidebarToggle"];

  var P = "#leftMenu.lyp-on";
  var CSS = [
    "#leftMenu{--lyp-city:var(--accent);--lyp-move:#B7791F;--lyp-hazard:#C53030}",
    "[data-theme=\"dark\"] #leftMenu,[data-theme=\"sunset\"] #leftMenu{--lyp-move:#FBBF24;--lyp-hazard:#FB7185}",

    /* ── ตัวแผง ── */
    P + "{flex-wrap:wrap;align-content:flex-start;align-items:stretch;gap:0;padding:0 10px;overflow-y:auto;overscroll-behavior:contain;",
    "  scrollbar-width:thin;scrollbar-color:var(--card-border) transparent}",
    P + ">*{flex:0 0 100%;min-width:0}",
    P + ">.lmc-break," + P + ">#btnCollapseBars{display:none}",
    P + ">.lyp-head{order:-2;position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:8px;flex-basis:calc(100% + 20px);margin:0 -10px;padding:10px 10px 8px 14px;background:linear-gradient(var(--card-bg),var(--card-bg)),var(--bg-page)}",
    ".lyp-title{flex:1;display:flex;align-items:center;gap:8px;margin:0;font-size:14px;font-weight:700;color:var(--text-main)}",
    ".lyp-title .mdico{width:17px;height:17px;color:var(--accent)}",
    ".lyp-x{width:32px;height:32px;display:grid;place-items:center;border:0;border-radius:8px;background:transparent;color:var(--text-muted);font:inherit;font-size:20px;line-height:1;cursor:pointer}",
    ".lyp-x:hover{background:var(--accent-soft);color:var(--accent)}",

    /* ── แท็บหมวด ── */
    P + ">.lmc-tabs{order:-1!important;display:flex;margin:0 0 4px}",
    P + " .lmc-tab{flex:1 1 auto;justify-content:center;padding:6px 4px;gap:4px;min-height:32px;font-size:11.5px}",
    P + " .lmc-tab .mdico," + P + " .lmc-tab .lmc-long{display:none}",
    P + " .lmc-tab .lmc-short{display:inline}",

    /* ── หัวหมวด (เฉพาะแท็บ "ทั้งหมด") ── */
    ".lyp-group{padding:12px 4px 4px;font-size:11.5px;font-weight:700;color:var(--text-muted)}",
    P + ">.lyp-group[hidden]{display:none}",

    /* ── แถวชั้นข้อมูล ── */
    P + ">.menu-btn," + P + " #btnZoneMenu{display:flex;align-items:center;gap:10px;width:100%;min-height:38px;padding:6px 4px;border:0;",
    "  border-radius:8px;background:transparent;color:var(--text-muted);font-size:12.5px;font-weight:600;text-align:left;white-space:normal}",
    P + ">.menu-btn:hover," + P + " #btnZoneMenu:hover{background:var(--accent-soft);color:var(--text-main)}",
    P + ">.menu-btn.active{background:transparent;color:var(--text-main)}",
    P + ">.menu-btn.active:hover{background:var(--accent-soft)}",
    P + " .menu-btn:focus-visible," + P + " .lmc-tab:focus-visible,.lyp-x:focus-visible,.lyp-foot button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}",
    P + " .menu-btn .label-text{display:inline!important;flex:1;min-width:0}",
    P + ">.menu-btn>span:first-child{flex:none;display:grid;place-items:center;opacity:.65}",
    P + ">.menu-btn.active>span:first-child{opacity:1}",
    P + ">.menu-btn .mdico{width:16px;height:16px}",
    P + ">[data-lmc-cat=city]>span:first-child{color:var(--lyp-city)}",
    P + ">[data-lmc-cat=move]>span:first-child{color:var(--lyp-move)}",
    P + ">[data-lmc-cat=hazard]>span:first-child{color:var(--lyp-hazard)}",
    P + ">.lyp-sub{padding-left:30px;min-height:34px;font-size:12px}",

    /* ── สวิตช์ (วาดบน ::after ของปุ่มเดิม) ── */
    P + ">.lyp-sw::after{content:'';flex:none;width:34px;height:20px;border-radius:999px;border:1px solid var(--text-sub);box-sizing:border-box;",
    "  background:radial-gradient(circle at 9px 50%,var(--text-sub) 0 6px,transparent 6.6px);transition:background-color .15s,border-color .15s}",
    P + ">.lyp-sw.active::after{border-color:var(--accent);background:radial-gradient(circle at 23px 50%,var(--on-accent) 0 6px,transparent 6.6px) var(--accent)}",
    P + ">.lyp-act::after{content:'';flex:none;width:7px;height:7px;margin-right:7px;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(45deg);opacity:.6}",

    /* ── เครื่องมือ: ทัวร์โดรน / บินไปโซน ── */
    P + ">.lmc-tool{order:96!important;margin-left:0!important}",
    P + ">.lyp-tools{order:95}",
    P + ">.zone-menu-wrap{display:block}",
    P + " .zone-caret{flex:none;margin-right:4px}",
    P + " .zone-dropdown{position:static;max-height:none!important;padding:4px 0 4px 12px;border:0;box-shadow:none;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}",
    P + " .zone-dropdown .zone-item{white-space:normal;text-align:left}",

    /* ── ท้ายแผง ── */
    P + ">.lyp-foot{order:99;position:sticky;bottom:0;z-index:3;display:flex;align-items:center;gap:8px;flex-basis:calc(100% + 20px);margin:6px -10px 0;padding:8px 10px 8px 14px;",
    "  background:linear-gradient(var(--card-bg),var(--card-bg)),var(--bg-page);border-top:1px solid var(--card-border);font-size:12px;color:var(--text-muted)}",
    ".lyp-count{flex:1;font-variant-numeric:tabular-nums}.lyp-count b{color:var(--text-main)}",
    ".lyp-foot button{min-height:32px;padding:4px 10px;border:1px solid var(--card-border);border-radius:8px;background:transparent;color:var(--accent);font:inherit;font-weight:700;cursor:pointer}",
    ".lyp-foot button:hover{border-color:var(--accent);background:var(--accent-soft)}",
    ".lyp-foot button:disabled{opacity:.45;cursor:default}",
    ".lyp-badge{padding:1px 8px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}",

    /* โหมดแผนที่สี 50 เขต (.lyp-2d): หน้าเว็บซ่อน #leftMenu แต่ปุ่มพวกนี้ยังทับแถบตัวชี้วัด — ซ่อนโดยคงที่ว่างไว้ ปุ่มซูมจะได้ไม่เลื่อนขึ้นไปทับ */
    "#toolbarStack.lyp-2d>.floating-intel-pill,#toolbarStack.lyp-2d>.brand-bar-mini{visibility:hidden}",

    /* ── จอคอม: แผง = คอลัมน์ซ้าย, ที่เหลือ = คอลัมน์ขวา ── */
    "@media (min-width:769px){",
    "  #toolbarStack.lyp-stack:not(.collapsed){display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:repeat(5,auto) minmax(0,1fr);",
    "    justify-items:start;align-items:start;gap:0;bottom:var(--lyp-bottom,76px)}",
    "  #toolbarStack.lyp-stack:not(.collapsed)>*{grid-column:2;margin-bottom:8px}",
    "  #toolbarStack.lyp-stack:not(.collapsed)>#leftMenu{grid-column:1;grid-row:1/span 6;width:296px;max-width:none;max-height:var(--lyp-h,100%);margin:0 14px 0 0}",
    "}",
    /* จอเตี้ย (มือถือแนวนอน): ที่ไม่พอหลบปุ่มเพลง → แผงสูงเต็มแผนที่และอยู่เหนือปุ่มเพลงแทน */
    "@media (min-width:769px) and (max-height:500px){#toolbarStack.lyp-stack:not(.collapsed):not(.lyp-2d){z-index:100000;top:8px}}",

    /* ── มือถือ: แผ่นล่างจอ (อยู่เหนือปุ่มเพลง/ปุ่ม AI ที่เป็น fixed z≈99999) ── */
    "@media (max-width:768px){",
    "  #toolbarStack.lyp-stack:not(.collapsed):not(.lyp-2d){z-index:100000}",
    "  #toolbarStack.lyp-stack>#leftMenu{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:40;width:100%;max-width:none;max-height:min(56vh,460px);max-height:min(56dvh,460px);",
    "    border-radius:16px 16px 0 0;border-width:1px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.35)}",
    P + ">.menu-btn," + P + " #btnZoneMenu{min-height:44px;font-size:14px}",
    P + ">.lyp-sub{min-height:44px;font-size:13px}",
    P + " .lmc-tab{min-height:40px;font-size:12.5px}",
    "  .lyp-x,.lyp-foot button{min-height:40px}.lyp-x{width:40px;height:40px}",
    P + ">.lyp-foot{padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))}",
    "}",
    "@media (prefers-reduced-motion:no-preference){@media (max-width:768px){",
    "  #toolbarStack.lyp-stack:not(.collapsed)>#leftMenu{animation:lypUp .22s ease-out}}}",
    "@keyframes lypUp{from{transform:translateY(40%);opacity:0}}"
  ].join("\n");

  var stack, menu, openBtn, badge, onEl, totalEl, offBtn, groups = {}, lastOff = [], busy = false;

  function $(s) { return document.querySelector(s); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function ui(tag, cls, html) {
    var e = document.createElement(tag);
    e.className = "lyp-ui " + cls;
    e.innerHTML = html || "";
    return e;
  }
  /* เขียนเฉพาะตอนค่าเปลี่ยน — ทั้งไฟล์นี้และ bkk-menu-cats.js เฝ้า #leftMenu ด้วย MutationObserver */
  function attr(el, k, v) { if (el.getAttribute(k) !== v) el.setAttribute(k, v); }
  /* ⚠ เทียบกับค่าที่เขียนล่าสุด ไม่ใช่ textContent — โหมด EN i18n.js เปลี่ยนข้อความบนจอเป็นอังกฤษ ถ้าเทียบกับจอจะเขียนทับกันวนจนหน้าค้าง */
  function text(el, v) { v = String(v); if (el._lypText !== v) { el._lypText = v; el.textContent = v; } }

  /* ปุ่มชั้นหลัก (ไม่นับปุ่มย่อยและปุ่มลูกศร) ที่โมดูลเติมเข้ามาแล้ว */
  function mainLayers() {
    var info = window.BKK_MENU_CATS.info;
    return Object.keys(info).filter(function (id) { return !info[id].sub && ACTIONS.indexOf(id) < 0; })
      .map(function (id) { return document.getElementById(id); })
      .filter(function (b) { return b && b.parentNode === menu; });
  }

  function refresh() {
    if (busy) return;
    busy = true;
    try {
      var info = window.BKK_MENU_CATS.info, cur = window.BKK_MENU_CATS.current();
      Array.prototype.forEach.call(menu.children, function (b) {
        if (!b.classList.contains("menu-btn") || b.classList.contains("lmc-tool")) return;
        var act = ACTIONS.indexOf(b.id) >= 0;
        b.classList.toggle("lyp-act", act);
        b.classList.toggle("lyp-sw", !act);
        b.classList.toggle("lyp-sub", !!(info[b.id] && info[b.id].sub) && !act);
        if (!act) {
          attr(b, "role", "switch");
          attr(b, "aria-checked", String(b.classList.contains("active")));
        }
      });
      Object.keys(groups).forEach(function (id) {
        var hide = cur !== "all";
        if (groups[id].hidden !== hide) groups[id].hidden = hide;
      });
      var all = mainLayers(), on = all.filter(function (b) { return b.classList.contains("active"); }).length;
      if (on) lastOff = [];                       // เปิดชั้นเองหลังปิดทั้งหมด = เริ่มชุดใหม่ ไม่ต้องจำของเก่า
      text(onEl, on);
      text(totalEl, all.length);
      text(badge, on + "/" + all.length);
      text(offBtn, on || !lastOff.length ? "ปิดทุกชั้น" : "เปิดกลับ");
      var dis = !on && !lastOff.length;
      if (offBtn.disabled !== dis) offBtn.disabled = dis;
    } finally { busy = false; }
  }

  /* ปิดทุกชั้นที่เปิดอยู่ผ่านปุ่มเดิม (โมดูลเก็บกวาดแผง/การ์ดของตัวเอง) · กดซ้ำ = เปิดชุดเดิมกลับ */
  function toggleAll() {
    var on = mainLayers().filter(function (b) { return b.classList.contains("active"); });
    var list = on.length ? on : lastOff;
    busy = true;
    try { list.forEach(function (b) { b.click(); }); } finally { busy = false; }
    lastOff = on;
    refresh();
  }

  function isOpen() { return !stack.classList.contains("collapsed"); }

  /* เว้นที่ให้ปุ่มมุมล่างซ้าย (การเดินทาง / เพลง) — วัดจริงเพราะตำแหน่งต่างกันตามขนาดจอ */
  function fit() {
    if (window.innerWidth <= 768) return;
    var stage = $(".stage").getBoundingClientRect(), left = stack.getBoundingClientRect().left, top = stage.bottom;
    if (window.innerHeight > 500) ["#btnGettingAround", "#bldgLegendPill", "#cyber-bgm-slot"].forEach(function (s) {
      var e = $(s), r = e && e.getBoundingClientRect();
      if (r && r.height && r.left < left + 306 && r.top > stage.top + stage.height / 2) top = Math.min(top, r.top);
    });
    stack.style.setProperty("--lyp-bottom", Math.round(stage.bottom - top + 12) + "px");
    stack.style.setProperty("--lyp-h", Math.max(180, Math.round(top - 12 - stack.getBoundingClientRect().top)) + "px");
  }

  function init() {
    stack = $("#toolbarStack"); menu = $("#leftMenu"); openBtn = $("#btnExpandBars");
    var cats = window.BKK_MENU_CATS;
    if (!stack || !menu || !openBtn || !cats || menu.classList.contains("lyp-on")) return;

    var st = document.createElement("style");
    st.id = "lypStyle";
    st.textContent = CSS;
    document.head.appendChild(st);

    var head = ui("div", "lyp-head", '<h2 class="lyp-title"><svg class="mdico"><use href="#i-layers"></use></svg><span>ชั้นข้อมูล</span></h2>' +
      '<button type="button" class="lyp-x" aria-label="ปิดแผงชั้นข้อมูล">×</button>');
    var foot = ui("div", "lyp-foot", '<span class="lyp-count"><span>เปิดไว้</span> <b class="lyp-non">0</b> / <span class="lyp-ntotal">0</span></span>' +
      '<button type="button">ปิดทุกชั้น</button>');
    menu.appendChild(head);
    menu.appendChild(foot);
    onEl = foot.querySelector(".lyp-non"); totalEl = foot.querySelector(".lyp-ntotal"); offBtn = foot.querySelector("button");

    cats.cats.forEach(function (c) {
      if (c.id === "all") return;
      var first = Math.min.apply(null, Object.keys(cats.info).filter(function (id) { return cats.info[id].cat === c.id; })
        .map(function (id) { return cats.info[id].order; }));
      var g = groups[c.id] = ui("div", "lyp-group");
      g.textContent = c.label;
      g.style.order = first;                      // order เท่ากับแถวแรกของหมวด + อยู่ก่อนใน DOM = ขึ้นก่อน
      menu.insertBefore(g, menu.firstChild);
    });
    var tools = ui("div", "lyp-group lyp-tools");
    tools.textContent = "เครื่องมือ";
    menu.appendChild(tools);

    openBtn.innerHTML = '<svg class="mdico"><use href="#i-layers"></use></svg><span>ชั้นข้อมูล</span><span class="lyp-badge"></span>';
    openBtn.title = "เปิดแผงชั้นข้อมูลและตัวกรองแบรนด์";
    openBtn.setAttribute("aria-controls", "leftMenu");
    badge = openBtn.querySelector(".lyp-badge");

    menu.setAttribute("role", "region");
    menu.setAttribute("aria-label", "ชั้นข้อมูล");
    menu.classList.add("lyp-on");
    stack.classList.add("lyp-stack");

    function close() {
      $("#btnCollapseBars").click();
      openBtn.focus({ preventScroll: true });
    }
    head.querySelector(".lyp-x").addEventListener("click", close);
    offBtn.addEventListener("click", toggleAll);
    /* รายการโซนกางต่อท้ายแผง → เลื่อนให้หัวข้อขึ้นมาอยู่ใต้หัวแผง ไม่งั้นกางใต้ขอบล่างแล้วดูเหมือนกดไม่ติด */
    $("#btnZoneMenu").addEventListener("click", function () {
      var b = this;
      setTimeout(function () {                    // รอ listener ของหน้าเว็บกางรายการก่อน
        if ($("#zoneDropdown").hidden) return;
        menu.scrollTop += b.getBoundingClientRect().top - head.getBoundingClientRect().bottom - 4;
      }, 0);
    });
    menu.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && $("#zoneDropdown").hidden) close();
    });
    openBtn.addEventListener("click", function () { fit(); head.querySelector(".lyp-x").focus({ preventScroll: true }); });
    window.addEventListener("resize", fit);
    window.addEventListener("load", function () { setTimeout(fit, 500); });   // ปุ่มเพลงโผล่ทีหลัง

    new MutationObserver(refresh).observe(menu, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    /* setAppMode() ในหน้าเว็บติด data-prev-display ให้ #leftMenu ตอนซ่อนเพื่อเข้าโหมด 2D */
    new MutationObserver(function () {
      stack.classList.toggle("lyp-2d", menu.hasAttribute("data-prev-display"));
    }).observe(menu, { attributes: true, attributeFilter: ["data-prev-display"] });
    /* จำว่าเปิดแผงค้างไว้ไหม เฉพาะจอคอม — มือถือแผ่นล่างบังแผนที่ จึงเริ่มแบบปิดเสมอ */
    new MutationObserver(function () {
      if (window.innerWidth > 768) lsSet(LS_OPEN, isOpen() ? "1" : "0");
    }).observe(stack, { attributes: true, attributeFilter: ["class"] });
    refresh();
    fit();
    if (window.innerWidth > 768 && lsGet(LS_OPEN) === "1") {
      stack.classList.remove("collapsed");
      openBtn.style.display = "none";
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
