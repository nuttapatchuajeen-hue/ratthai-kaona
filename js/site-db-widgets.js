/**
 * js/site-db-widgets.js — ฟีเจอร์ฝั่งหน้าเว็บที่เชื่อมกับฐานข้อมูล Neon Postgres
 *   1. นับยอดเข้าชมรายวันแบบเป็นมิตรต่อ PDPA (ไม่เก็บ IP จริง ไม่ฝังคุกกี้ติดตามบุคคล) → POST /api/analytics
 *   2. ปุ่มและกล่อง "แจ้งข้อมูลผิด / เสนอแก้ไข" ใช้ได้ทุกหน้า → POST /api/reports
 *   Self-contained: ฉีด CSS + DOM เอง รองรับทั้งธีมมืดและธีมสว่าง (html[data-theme="light"])
 */
(function () {
  'use strict';

  if (window.__mdSiteDbWidgetsMounted) return;
  window.__mdSiteDbWidgetsMounted = true;

  // ข้ามหน้า admin และกรณีเปิดไฟล์ตรง (file://)
  if (location.protocol === 'file:' || /survey-admin\.html/i.test(location.pathname)) return;

  var API_ORIGIN = (
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1'
  ) ? '' : 'https://br-proud-bird-bir1mvcs-ratthaiapi.compute.c-5.ap-southeast-1.aws.neon.tech';

  /* ── 1. PDPA-friendly Page View Beacon ── */
  function sendPageView() {
    try {
      var sessKey = 'md-pv-session-v1';
      var isNewSession = false;
      try {
        if (!sessionStorage.getItem(sessKey)) {
          sessionStorage.setItem(sessKey, '1');
          isNewSession = true;
        }
      } catch (_) {}

      var payload = JSON.stringify({
        page_path: location.pathname || '/',
        is_new_session: isNewSession
      });
      var url = API_ORIGIN + '/api/analytics';
      // ห้ามใช้ sendBeacon: มันส่งแบบแนบคุกกี้เสมอ (credentials: include) เบราว์เซอร์จึงบล็อกด้วย CORS
      // fetch + keepalive ส่งต่อจนจบแม้ผู้ใช้ออกจากหน้าเหมือนกัน และไม่แนบคุกกี้
      if (window.fetch) {
        fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          credentials: 'omit',
          keepalive: true
        }).catch(function () {});
      }
    } catch (_) {}
  }

  /* ── 2. Data Report Widget + Modal ── */
  var CSS = [
    '#md-rep-fab{position:fixed;left:16px;bottom:16px;z-index:8800;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;',
    'height:34px;padding:0 12px;border-radius:999px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;',
    'font-family:"Prompt","IBM Plex Sans Thai",system-ui,sans-serif;',
    'font-size:12px;font-weight:600;letter-spacing:.01em;color:#CBE4F2;background:rgba(7,15,24,.78);',
    'border:1px solid rgba(0,229,255,.28);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
    'box-shadow:0 8px 24px -8px rgba(0,0,0,.65);transition:color .18s ease,border-color .18s ease,box-shadow .18s ease,opacity .18s ease,bottom 1ms;opacity:.86}',
    '#md-rep-fab:not(.md-rep-tuck):not(.md-rep-dragging):hover{opacity:1;color:#00E5FF;border-color:rgba(0,229,255,.75);box-shadow:0 10px 26px -8px rgba(0,229,255,.28)}',
    '#md-rep-fab.md-rep-dragging{cursor:grabbing;opacity:1;border-color:rgba(0,229,255,.75)}',
    '#md-rep-fab.md-rep-tuck{cursor:pointer;opacity:.92}',
    '#md-rep-fab.md-rep-anim{transition:transform .26s cubic-bezier(.2,.8,.3,1.15),color .18s ease,border-color .18s ease,box-shadow .18s ease,opacity .18s ease,bottom 1ms}',
    '#md-rep-fab.md-rep-anim.md-rep-tuck{transition:transform .26s cubic-bezier(.2,.8,.3,1.15),bottom .26s ease}',
    'html[data-theme="light"] #md-rep-fab{background:rgba(248,251,255,.88);color:#1E3A4C;border-color:rgba(5,90,117,.26);box-shadow:0 8px 20px -8px rgba(15,23,42,.22)}',
    'html[data-theme="light"] #md-rep-fab:not(.md-rep-tuck):not(.md-rep-dragging):hover{color:#055A75;border-color:#055A75}',
    '#md-rep-fab svg{width:14px;height:14px;flex:none}',
    '#md-rep-min{position:fixed;z-index:8801;width:22px;height:22px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;',
    'cursor:pointer;background:rgba(13,23,34,.92);color:#9FB4C7;-webkit-tap-highlight-color:transparent;',
    'box-shadow:0 4px 12px -4px rgba(0,0,0,.6),0 0 0 1px rgba(0,229,255,.24);transition:color .15s,background .15s}',
    '#md-rep-min:hover{color:#00E5FF;background:rgba(22,36,52,.98)}',
    'html[data-theme="light"] #md-rep-min{background:rgba(248,251,255,.95);color:#355164;box-shadow:0 4px 12px -4px rgba(15,23,42,.24),0 0 0 1px rgba(5,90,117,.24)}',
    'html[data-theme="light"] #md-rep-min:hover{color:#055A75;background:#FFFFFF}',
    '#md-rep-min svg{width:13px;height:13px;display:block}',
    '#md-rep-min.md-hide{display:none}',
    '#md-rep-min::after{content:"";position:absolute;inset:-4px;border-radius:50%}',
    '@media(max-width:640px){#md-rep-fab{left:10px;bottom:12px;height:31px;padding:0 10px;font-size:11.5px}#md-rep-fab span{display:none}}',
    // ที่จอดตั้งต้น: แถบเพลง (js/cyber-audio.js มุมซ้ายล่าง z 99990) เคยบังปุ่มนี้มิด → คอม = ข้างขวาแถบเพลง
    // มือถือ = ฝั่งขวา ต่อเหนือปุ่มผู้ช่วย AI (ล่าง 20–68px) และ BB-8 (80–131px) เพราะข้อความชิดซ้าย อยู่ซ้ายจะบังต้นบรรทัด
    // ใช้ :where เพื่อให้หน้าที่มีของอื่นอยู่ตรงนั้น ตั้งที่จอดเองได้ด้วย body #md-rep-fab{...} (ต้องบอกทั้ง left และ right)
    ':where(body:has(#cyber-bgm-slot)) #md-rep-fab{left:268px;bottom:26px}',
    ':where(body:has(#cyber-bgm-slot)) #md-rep-fab:where(.md-rep-tuck){bottom:76px}',   // ย่อไปขอบซ้าย → เหนือแถบเพลง
    '@media(max-width:768px){',
    ':where(body:has(#cyber-bgm-slot)) #md-rep-fab{left:auto;right:18px;bottom:24px}',
    ':where(body:has(#mdai-fab-slot)) #md-rep-fab{left:auto;right:18px;bottom:78px}',
    ':where(body:has(#mdai-fab-slot):has(label.bb8-toggle)) #md-rep-fab{bottom:142px}}',

    '#md-rep-overlay{position:fixed;inset:0;z-index:2147483500;background:rgba(3,7,12,.76);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);',
    'display:flex;align-items:center;justify-content:center;padding:16px}',
    '#md-rep-overlay[hidden]{display:none !important}',
    '#md-rep-box{width:min(510px,100%);max-height:90vh;overflow-y:auto;border-radius:16px;padding:22px 22px 20px;',
    'background:linear-gradient(180deg,rgba(8,18,28,.98),rgba(4,9,15,.98));border:1px solid rgba(0,229,255,.35);',
    'box-shadow:0 24px 64px rgba(0,0,0,.78),0 0 32px rgba(0,229,255,.12);color:#DCE8F0;font-family:"Prompt","IBM Plex Sans Thai",system-ui,sans-serif;text-align:left}',
    'html[data-theme="light"] #md-rep-box{background:#FFFFFF;color:#17212B;border-color:rgba(5,90,117,.28);box-shadow:0 24px 60px rgba(15,23,42,.24)}',
    '#md-rep-box .mr-tag{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#00E5FF;display:block;margin-bottom:4px}',
    'html[data-theme="light"] #md-rep-box .mr-tag{color:#055A75}',
    '#md-rep-box h3{margin:0 0 4px;font-size:18px;font-weight:700;line-height:1.35}',
    '#md-rep-box .mr-sub{margin:0 0 14px;font-size:12.5px;color:#8EA5B6;line-height:1.55}',
    'html[data-theme="light"] #md-rep-box .mr-sub{color:#5A6C7D}',
    '#md-rep-box .mr-f{margin-bottom:10px}',
    '#md-rep-box label{display:block;font-size:12px;font-weight:600;color:#9BB3C4;margin-bottom:4px}',
    'html[data-theme="light"] #md-rep-box label{color:#3F5263}',
    '#md-rep-box input,#md-rep-box select,#md-rep-box textarea{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;',
    'border:1px solid rgba(0,229,255,.22);background:rgba(2,6,11,.8);color:#EEF6FB;font-family:inherit;font-size:13.5px}',
    'html[data-theme="light"] #md-rep-box input,html[data-theme="light"] #md-rep-box select,html[data-theme="light"] #md-rep-box textarea{background:#F5F8FB;color:#17212B;border-color:rgba(15,23,42,.18)}',
    '#md-rep-box input:focus,#md-rep-box select:focus,#md-rep-box textarea:focus{outline:none;border-color:#00E5FF;box-shadow:0 0 0 3px rgba(0,229,255,.15)}',
    '#md-rep-box textarea{min-height:84px;resize:vertical;line-height:1.55}',
    '#md-rep-box .mr-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none}',
    '#md-rep-box .mr-msg{font-size:12.5px;min-height:1.3em;margin:6px 0 10px}',
    '#md-rep-box .mr-msg.err{color:#FF8D66}',
    '#md-rep-box .mr-msg.ok{color:#2CE69B}',
    'html[data-theme="light"] #md-rep-box .mr-msg.ok{color:#0E8A58}',
    '#md-rep-box .mr-act{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}',
    '#md-rep-box button{padding:8px 16px;border-radius:999px;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:all .16s}',
    '#md-rep-box .mr-cancel{background:transparent;border:1px solid rgba(142,165,182,.35);color:inherit}',
    '#md-rep-box .mr-submit{border:none;background:linear-gradient(100deg,#00E5FF,#6DF3FF);color:#03161E;font-weight:700}',
    '#md-rep-box .mr-submit:disabled{opacity:.55;cursor:not-allowed}'
  ].join('');

  function mountWidget() {
    if (!document.body || document.getElementById('md-rep-fab')) return;

    var st = document.createElement('style');
    st.id = 'md-site-db-css';
    st.textContent = CSS;
    document.head.appendChild(st);

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'md-rep-fab';
    fab.title = 'แจ้งข้อมูลคลาดเคลื่อน / เสนอแก้ไข (ลากเพื่อย้ายตำแหน่งได้)';
    fab.setAttribute('aria-label', 'แจ้งข้อมูลผิดหรือเสนอแก้ไข');
    fab.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>' +
      '<span>แจ้งข้อมูลผิด</span>';
    document.body.appendChild(fab);

    /* ── ปุ่มย่อไปขอบจอ + ลากย้ายตำแหน่ง (รูปแบบเดียวกับปุ่มสลับธีมและผู้ช่วย AI) ── */
    var POS_KEY = 'md-rep-pos-v1';
    var TUCK_KEY = 'md-rep-tuck-v1';
    var GAP = 12;
    var EDGE = 8;
    var drag = { active: false, moved: false, touch: false, px: 0, py: 0, bx: 0, by: 0 };
    var tucked = false, baseLeft = 0, skipClick = false;

    var minBtn = document.createElement('button');
    minBtn.type = 'button';
    minBtn.id = 'md-rep-min';
    minBtn.setAttribute('aria-label', 'ย่อปุ่มแจ้งข้อมูลผิดไปขอบจอ');
    minBtn.title = 'ย่อไปขอบจอ';
    minBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    document.body.appendChild(minBtn);

    function peekOf(w) {
      return Math.min(30, Math.max(18, Math.round(w * 0.52)));
    }

    function placeMin(finalLeft) {
      if (tucked) return;
      // offset* = ที่จอดจริง ไม่นับ transform ที่กำลังเลื่อนกลับจากขอบจอ
      var w = fab.offsetWidth, vw = document.documentElement.clientWidth;
      var left = typeof finalLeft === 'number' ? finalLeft : fab.offsetLeft;
      var isL = left + w / 2 < vw / 2;
      minBtn.style.top = Math.round(fab.offsetTop + fab.offsetHeight / 2 - 11) + 'px';
      minBtn.style.left = Math.round(isL ? left + w - 9 : left - 13) + 'px';
      minBtn.firstChild.style.transform = isL ? 'rotate(180deg)' : '';
    }

    function tuck() {
      if (tucked) return;
      var r = fab.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      var isL = r.left + r.width / 2 < vw / 2;
      var peek = peekOf(r.width);
      var tx = isL ? peek - r.right : vw - peek - r.left;
      baseLeft = r.left;
      tucked = true;
      fab.classList.add('md-rep-tuck');
      fab.style.transform = 'translateX(' + tx + 'px)';
      minBtn.classList.add('md-hide');
      try { localStorage.setItem(TUCK_KEY, '1'); } catch (_) {}
    }

    function untuck() {
      if (!tucked) return;
      tucked = false;
      fab.style.transform = '';
      fab.classList.remove('md-rep-tuck');
      minBtn.classList.remove('md-hide');
      placeMin(baseLeft);
      try { localStorage.setItem(TUCK_KEY, '0'); } catch (_) {}
    }

    function withUntucked(fn) {
      if (!tucked) return fn();
      fab.classList.remove('md-rep-anim');
      fab.style.transform = '';
      void fab.offsetWidth;
      fn();
      var r = fab.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      var isL = r.left + r.width / 2 < vw / 2;
      var peek = peekOf(r.width);
      baseLeft = r.left;
      fab.style.transform = 'translateX(' + (isL ? peek - r.right : vw - peek - r.left) + 'px)';
      void fab.offsetWidth;
      fab.classList.add('md-rep-anim');
    }

    function setPos(l, t) {
      var r = fab.getBoundingClientRect();
      l = Math.min(Math.max(EDGE, l), window.innerWidth - r.width - EDGE);
      t = Math.min(Math.max(EDGE, t), window.innerHeight - r.height - EDGE);
      fab.style.left = l + 'px';
      fab.style.top = t + 'px';
      fab.style.right = 'auto';
      fab.style.bottom = 'auto';
      placeMin();
    }

    function snap(animate) {
      var r = fab.getBoundingClientRect(), W = window.innerWidth;
      var l = r.left + r.width / 2 < W / 2 ? GAP : W - r.width - GAP;
      if (animate) {
        var glide = 'left .28s cubic-bezier(.2,.8,.3,1.15), top .28s ease';
        fab.style.transition = glide;
        minBtn.style.transition = glide;
        setTimeout(function () {
          fab.style.transition = '';
          minBtn.style.transition = '';
        }, 320);
      }
      fab.style.left = l + 'px';
      fab.style.right = 'auto';
      placeMin(l);
    }

    minBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      tuck();
    });

    fab.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      if (tucked) {
        skipClick = true;
        untuck();
        setTimeout(function () { skipClick = false; }, 400);
        return;
      }
      drag.active = true;
      drag.moved = false;
      drag.touch = e.pointerType === 'touch';
      drag.px = e.clientX;
      drag.py = e.clientY;
      var r = fab.getBoundingClientRect();
      drag.bx = r.left;
      drag.by = r.top;
      try { fab.setPointerCapture(e.pointerId); } catch (_) {}
    });

    fab.addEventListener('pointermove', function (e) {
      if (!drag.active) return;
      var dx = e.clientX - drag.px, dy = e.clientY - drag.py;
      var thr = drag.touch ? 144 : 25;
      if (!drag.moved && dx * dx + dy * dy < thr) return;
      if (!drag.moved) {
        drag.moved = true;
        fab.classList.add('md-rep-dragging');
      }
      setPos(drag.bx + dx, drag.by + dy);
    });

    function endDrag() {
      if (drag.active && drag.moved) {
        fab.classList.remove('md-rep-dragging');
        skipClick = true;
        snap(true);
        try {
          localStorage.setItem(POS_KEY, JSON.stringify({ l: parseFloat(fab.style.left), t: parseFloat(fab.style.top) }));
        } catch (_) {}
        setTimeout(function () { skipClick = false; drag.moved = false; }, 120);
      }
      drag.active = false;
    }
    fab.addEventListener('pointerup', endDrag);
    fab.addEventListener('pointercancel', endDrag);

    // คืนตำแหน่งและสถานะย่อที่บันทึกไว้
    try {
      var savedPos = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (savedPos && typeof savedPos.l === 'number' && typeof savedPos.t === 'number') {
        setPos(savedPos.l, savedPos.t);
        snap(false);
      }
    } catch (_) {}
    placeMin();
    try {
      if (localStorage.getItem(TUCK_KEY) === '1') tuck();
    } catch (_) {}
    setTimeout(function () { fab.classList.add('md-rep-anim'); }, 60);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { withUntucked(placeMin); });
    }
    // CSS ย้ายปุ่มเองได้ทีหลัง (แถบเพลง/ปุ่ม AI/เมนูล่างเพิ่งถูกสร้าง ฯลฯ) → ทรานซิชัน bottom ใน CSS มีไว้ส่งสัญญาณให้ปุ่มย่อตามไป
    fab.addEventListener('transitionend', function (e) {
      if (e.target === fab && e.propertyName === 'bottom') withUntucked(placeMin);
    });
    window.addEventListener('load', function () { withUntucked(placeMin); });

    window.addEventListener('resize', function () {
      withUntucked(function () {
        if (fab.style.left) {
          setPos(parseFloat(fab.style.left), parseFloat(fab.style.top));
          snap(false);
        }
        placeMin();
      });
    });

    var ov = document.createElement('div');
    ov.id = 'md-rep-overlay';
    ov.hidden = true;
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'md-rep-title');
    ov.innerHTML =
      '<div id="md-rep-box">' +
        '<span class="mr-tag">CITIZEN FEEDBACK · NEON DB</span>' +
        '<h3 id="md-rep-title">แจ้งข้อมูลคลาดเคลื่อน / เสนอแก้ไข</h3>' +
        '<p class="mr-sub">พบตัวเลข ชื่อตำแหน่ง ลิงก์ หรือเนื้อหาที่ไม่อัปเดตในหน้านี้ แจ้งทีมผู้จัดทำได้ทันทีครับ ข้อมูลจะถูกส่งตรงเข้าสู่ระบบหลังบ้าน</p>' +
        '<form id="md-rep-form" autocomplete="off">' +
          '<input type="text" class="mr-hp" id="mr-hp-web" tabindex="-1" autocomplete="off" />' +
          '<div class="mr-f"><label for="mr-cat">ประเภทเรื่องที่แจ้ง *</label>' +
            '<select id="mr-cat" required>' +
              '<option value="ข้อมูลคลาดเคลื่อน">ข้อมูลคลาดเคลื่อน</option>' +
              '<option value="ข้อมูลไม่อัปเดต">ข้อมูลไม่อัปเดต (เช่น ปรับ ครม. / เปลี่ยนตำแหน่ง)</option>' +
              '<option value="ลิงก์/รูปภาพเสีย">ลิงก์หรือรูปภาพไม่แสดง</option>' +
              '<option value="การแสดงผล/บั๊กหน้าเว็บ">ปัญหาการแสดงผล / บั๊กหน้าเว็บ</option>' +
              '<option value="เสนอเพิ่มข้อมูล">เสนอเพิ่มข้อมูลใหม่</option>' +
              '<option value="อื่น ๆ">อื่น ๆ</option>' +
            '</select></div>' +
          '<div class="mr-f"><label for="mr-sec">หัวข้อ / ส่วนที่พบ (ระบุคร่าว ๆ)</label>' +
            '<input type="text" id="mr-sec" maxlength="180" placeholder="เช่น รายชื่อรัฐมนตรีกระทรวงมหาดไทย" /></div>' +
          '<div class="mr-f"><label for="mr-desc">รายละเอียดที่ต้องการแจ้ง *</label>' +
            '<textarea id="mr-desc" required minlength="5" maxlength="1800" placeholder="ระบุจุดที่คลาดเคลื่อนและข้อมูลที่ถูกต้อง…"></textarea></div>' +
          '<div class="mr-f"><label for="mr-ref">ลิงก์แหล่งอ้างอิง (ถ้ามี)</label>' +
            '<input type="url" id="mr-ref" maxlength="450" placeholder="https://..." /></div>' +
          '<div class="mr-f"><label for="mr-who">ชื่อผู้แจ้ง (ไม่บังคับ)</label>' +
            '<input type="text" id="mr-who" maxlength="100" placeholder="เว้นว่างได้หากไม่ประสงค์ออกนาม" /></div>' +
          '<div class="mr-msg" id="mr-msg" role="status"></div>' +
          '<div class="mr-act">' +
            '<button type="button" class="mr-cancel" id="mr-cancel">ปิด</button>' +
            '<button type="submit" class="mr-submit" id="mr-submit">ส่งรายงาน</button>' +
          '</div>' +
        '</form>' +
      '</div>';
    document.body.appendChild(ov);

    var form = document.getElementById('md-rep-form');
    var msgEl = document.getElementById('mr-msg');
    var submitBtn = document.getElementById('mr-submit');
    var secInput = document.getElementById('mr-sec');
    var descInput = document.getElementById('mr-desc');

    function openModal(prefillSection) {
      msgEl.className = 'mr-msg';
      msgEl.textContent = '';
      if (prefillSection) secInput.value = String(prefillSection).slice(0, 180);
      else if (!secInput.value) secInput.value = (document.title || '').replace(/\s*[—–-]\s*รัฐไทยก้าวหน้า.*$/, '').slice(0, 140);
      ov.hidden = false;
      setTimeout(function () { descInput.focus(); }, 40);
    }

    function closeModal() {
      ov.hidden = true;
    }

    fab.addEventListener('click', function (e) {
      if (skipClick || drag.moved) {
        e.preventDefault();
        e.stopPropagation();
        skipClick = false;
        drag.moved = false;
        return;
      }
      openModal('');
    });
    document.getElementById('mr-cancel').addEventListener('click', closeModal);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) closeModal(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var desc = (descInput.value || '').trim();
      if (desc.length < 5) {
        msgEl.className = 'mr-msg err';
        msgEl.textContent = 'กรุณากรอกรายละเอียดอย่างน้อย 5 ตัวอักษรครับ';
        descInput.focus();
        return;
      }
      submitBtn.disabled = true;
      msgEl.className = 'mr-msg';
      msgEl.textContent = 'กำลังบันทึกข้อมูลส่งไปยังผู้ดูแลระบบ…';

      fetch(API_ORIGIN + '/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_path: location.pathname || '/',
          section_name: (secInput.value || '').trim(),
          category: document.getElementById('mr-cat').value,
          description: desc,
          reference_url: (document.getElementById('mr-ref').value || '').trim(),
          reporter_name: (document.getElementById('mr-who').value || '').trim(),
          website: (document.getElementById('mr-hp-web').value || '').trim()
        })
      })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (d) {
            if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
            return d;
          });
        })
        .then(function () {
          msgEl.className = 'mr-msg ok';
          msgEl.textContent = 'ขอบคุณครับ! บันทึกรายงานเข้าสู่ระบบเรียบร้อยแล้ว ทีมผู้จัดทำจะตรวจสอบต่อไป';
          form.reset();
          setTimeout(closeModal, 1800);
        })
        .catch(function (err) {
          msgEl.className = 'mr-msg err';
          msgEl.textContent = 'ส่งไม่สำเร็จ: ' + (err.message || 'กรุณาลองใหม่ภายหลัง');
        })
        .finally(function () {
          submitBtn.disabled = false;
        });
    });

    window.MDReportModal = { open: openModal, close: closeModal };
  }

  function boot() {
    sendPageView();
    mountWidget();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
