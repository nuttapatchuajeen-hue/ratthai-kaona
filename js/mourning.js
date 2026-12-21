/* ===== mourning.js — ไว้ทุกข์ช่วงพระราชพิธีถวายพระเพลิงพระบรมศพ =====
   สมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง
   ๑๕–๑๙ ธันวาคม ๒๕๖๙ (เวลาไทย) — พ้นช่วงนี้ไฟล์นี้ไม่ทำอะไรเลย หายเองไม่ต้องกลับมาลบ

   ทำ 3 อย่าง
   1) โบว์ดำที่มุมซ้ายบน (SVG วาดเอง ไม่ใช้รูป) — กดเพื่อเปิด/ปิดแถบข้อความ
      ปิดแถบแล้ว โบว์ย่อชิดขอบซ้ายสุด · ถ้าใต้โบว์มีปุ่ม/ลิงก์ของหน้า (โลโก้ เมนู ☰ ปุ่มย้อนกลับ) โบว์คลิกทะลุไปถึงปุ่มนั้น
   2) แถบข้อความด้านบน กด × ปิดได้ — ปิดแล้วจำไว้ทุกหน้าจนจบช่วง (localStorage)
   3) window.MD_MOURNING.quiet() — js/cyber-audio.js และ election/intro.js ถามก่อนเล่นเพลงเอง
      ช่วงนี้งดเล่นอัตโนมัติตอนเปิดหน้า แต่ผู้ใช้กดเล่นเองได้ (กดแล้ว หน้าถัดไปในแท็บเดียวกันเล่นต่อตามปกติ)
      ไม่แตะค่าที่ผู้ใช้ตั้งไว้ — พ้นช่วงแล้วเพลงกลับมาเป็นเหมือนเดิม

   ใส่ <script src=".../js/mourning.js"></script> ไว้ใน <head> (ก่อน cyber-audio.js)
   ข้อความไทย/อังกฤษเขียนไว้ในไฟล์นี้เอง (translate="no") ตามภาษาใน md-lang · เปลี่ยนภาษาแล้ววาดใหม่
   ทดสอบนอกช่วงเวลา: เติม ?mourning=1 ท้าย URL */
(function () {
  if (window.MD_MOURNING) return;

  var START = Date.UTC(2026, 11, 14, 17, 0, 0);   // 15 ธ.ค. 2569 เวลา 00:00 น. (เวลาไทย UTC+7)
  var END = Date.UTC(2026, 11, 19, 17, 0, 0);     // 20 ธ.ค. 2569 เวลา 00:00 น. = จบวันที่ 19
  var now = Date.now();
  var force = /[?&]mourning=1(?:&|$)/.test(location.search);
  var active = force || (now >= START && now < END);

  var SOUND_KEY = 'md-mourning-sound';   // sessionStorage: ผู้ใช้กดเล่นเพลงเองแล้วในแท็บนี้
  var CLOSE_KEY = 'md-mourning-closed';  // localStorage: ปิดแถบข้อความแล้ว (เก็บค่า END ของช่วงนี้)

  window.MD_MOURNING = {
    active: active,
    quiet: function () {
      if (!active) return false;
      try { return sessionStorage.getItem(SOUND_KEY) !== '1'; } catch (e) { return true; }
    },
    allowSound: function () {
      if (!active) return;
      try { sessionStorage.setItem(SOUND_KEY, '1'); } catch (e) {}
    }
  };

  if (!active) return;
  if (window.top !== window.self) return;   // ถูกฝังเป็น iframe ในหน้าอื่น — หน้าแม่แสดงโบว์/แถบให้แล้ว

  var TEXT = {
    th: {
      label: 'ไว้อาลัย',
      rite: 'พระราชพิธีถวายพระเพลิงพระบรมศพ',
      name: ['สมเด็จพระนางเจ้าสิริกิติ์', 'พระบรมราชินีนาถ', 'พระบรมราชชนนีพันปีหลวง'],
      date: '๑๕–๑๙ ธันวาคม ๒๕๖๙',
      grace: 'น้อมสำนึกในพระมหากรุณาธิคุณอันหาที่สุดมิได้',
      sign: 'ข้าพระพุทธเจ้า ผู้จัดทำเว็บไซต์รัฐไทยก้าวหน้า',
      close: 'ปิดแถบข้อความ',
      ribbon: 'ไว้ทุกข์ — กดเพื่ออ่านข้อความ'
    },
    en: {
      label: 'In mourning',
      rite: 'The Royal Cremation Ceremony of',
      name: ['Her Majesty Queen Sirikit', 'The Queen Mother'],
      date: '15–19 December 2026',
      grace: 'In humble remembrance of Her Majesty’s boundless grace',
      sign: '— Ratthai Kaona',
      close: 'Close this message',
      ribbon: 'In mourning — tap to read the message'
    }
  };

  var css = [
    // กว้างไม่เกินจอที่เห็นจริง (100vw) — บางหน้าเนื้อหาล้นขวาบนมือถือ ถ้าใช้ right:0 ปุ่ม × จะตกขอบจอ
    '#md-mourn-bar{position:fixed;top:0;left:0;right:auto;width:100%;width:min(100%,100vw);z-index:99990;box-sizing:border-box;margin:0;',
    'min-height:52px;padding:7px 52px 7px 60px;display:flex;align-items:center;justify-content:center;',
    'background:linear-gradient(180deg,#171717,#0a0a0a);color:#ececec;border:0;border-bottom:1px solid rgba(255,255,255,.16);',
    'box-shadow:0 6px 18px rgba(0,0,0,.35);text-align:center;letter-spacing:0;text-transform:none;',
    'font:400 13px/1.6 "Noto Sans Thai","Sarabun","IBM Plex Sans Thai","Leelawadee UI",Tahoma,sans-serif}',
    '#md-mourn-bar[hidden]{display:none!important}',
    '#md-mourn-bar p{margin:0;padding:0;font:inherit;color:inherit;letter-spacing:0}',
    '#md-mourn-bar .mm-l1 b{font-weight:600;color:#fff}',
    '#md-mourn-bar .mm-l2{color:#b8b8b8;font-size:12px}',
    '#md-mourn-bar .nw{white-space:nowrap}',
    '#md-mourn-bar .mm-sep{opacity:.45;padding:0 .45em}',
    '#md-mourn-bar .mm-x{position:absolute;top:50%;right:10px;transform:translateY(-50%);box-sizing:border-box;',
    'width:34px;height:34px;margin:0;padding:0;border:0;border-radius:50%;background:transparent;color:#cfcfcf;',
    'font:300 24px/34px Arial,sans-serif;text-align:center;cursor:pointer}',
    '#md-mourn-bar .mm-x:hover{background:rgba(255,255,255,.1);color:#fff}',
    '#md-mourn-bar .mm-x:focus-visible,#md-mourn-ribbon:focus-visible{outline:2px solid #fff;outline-offset:2px}',
    '#md-mourn-ribbon{position:fixed;top:0;left:14px;z-index:99991;box-sizing:content-box;display:block;',
    'width:32px;height:53px;margin:0;padding:0;border:0;background:none;cursor:pointer;',
    // กันกฎปุ่มของหน้า (เช่น button{min-height:38px} บนมือถือ) ยืดกรอบโบว์ที่ย่อแล้ว
    'min-width:0;min-height:0;max-width:none;max-height:none;',
    'filter:drop-shadow(0 0 1px rgba(255,255,255,.85)) drop-shadow(0 2px 3px rgba(0,0,0,.45))}',
    '#md-mourn-ribbon svg{display:block;width:100%;height:100%}',
    // ปิดแถบข้อความแล้ว: โบว์ย่อชิดขอบซ้ายสุด ไม่บังโลโก้/ปุ่มเมนู/ปุ่มย้อนกลับที่มุมซ้ายบนของหลายหน้า
    '#md-mourn-ribbon.mm-tuck{left:-2px;width:22px;height:36px}',
    // ใต้โบว์ยังมีปุ่มหรือลิงก์ → คลิกทะลุไปถึงปุ่มนั้น (syncThru)
    '#md-mourn-ribbon.mm-thru{pointer-events:none}',
    '@media (max-width:600px){',
    '#md-mourn-bar{min-height:46px;padding:6px 42px 6px 46px;font-size:11.5px;line-height:1.55}',
    '#md-mourn-bar .mm-l2{font-size:10.5px}',
    '#md-mourn-bar .mm-x{right:4px}',
    '#md-mourn-ribbon{left:10px;width:26px;height:43px}',
    '#md-mourn-ribbon.mm-tuck{left:-2px;width:16px;height:27px}}'
  ].join('');

  // โบว์ไว้ทุกข์: แถบผ้าคล้องเป็นห่วงด้านบน ปลายไขว้กันลงล่าง — ขอบขาวบาง ๆ (drop-shadow) ให้เห็นบนพื้นมืด
  var RIBBON = '<svg viewBox="0 0 40 66" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="mdMournG" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#3d3d3d"/><stop offset=".45" stop-color="#050505"/><stop offset="1" stop-color="#262626"/>' +
    '</linearGradient></defs>' +
    '<path d="M9 63 L24.5 31 C31 18 28.5 5 20 5 C11.5 5 9 18 15.5 31 L31 63" fill="none" stroke="url(#mdMournG)" ' +
    'stroke-width="7.5" stroke-linejoin="round"/></svg>';

  function lang() {
    var l = window.MDI18N && window.MDI18N.lang;
    if (!l) { try { l = localStorage.getItem('md-lang'); } catch (e) {} }
    return l === 'en' ? 'en' : 'th';
  }
  function isClosed() {
    try { return localStorage.getItem(CLOSE_KEY) === String(END); } catch (e) { return false; }
  }

  var bar, ribbon, thruT = 0;

  // สิ่งที่กดได้ซึ่งอาจอยู่ใต้โบว์ · จุดตัวอย่างตามแนวโบว์ (สัดส่วนของกรอบ: ห่วงบน · กลาง · ปลายสองข้าง)
  var HIT = 'a[href],button,input,select,textarea,label,summary,[role="button"],[role="link"],[onclick]';
  var PTS = [[0.5, 0.12], [0.3, 0.55], [0.7, 0.55], [0.2, 0.9], [0.8, 0.9]];

  // ถ้าสิ่งที่อยู่บนสุดใต้โบว์เป็นปุ่ม/ลิงก์ ให้โบว์คลิกทะลุ (กดปุ่มนั้นได้ตามปกติ)
  // ใต้โบว์เป็นแถบข้อความหรือพื้นว่าง → โบว์กดได้ (เปิด/ปิดแถบข้อความ)
  function syncThru() {
    thruT = 0;
    if (!ribbon || !document.elementsFromPoint) return;
    var r = ribbon.getBoundingClientRect(), hit = false;
    for (var i = 0; i < PTS.length && !hit; i++) {
      var els = document.elementsFromPoint(r.left + r.width * PTS[i][0], r.top + r.height * PTS[i][1]);
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (el === ribbon || ribbon.contains(el)) continue;
        if (!(el === bar || bar.contains(el))) hit = !!(el.closest && el.closest(HIT));
        break;
      }
    }
    ribbon.classList.toggle('mm-thru', hit);
  }
  function queueThru() { if (!thruT) thruT = setTimeout(syncThru, 120); }

  function render() {
    var t = TEXT[lang()];
    var name = t.name.map(function (s) { return '<span class="nw">' + s + '</span>'; }).join(' ');
    bar.setAttribute('aria-label', t.label);
    bar.innerHTML =
      '<div class="mm-txt">' +
      '<p class="mm-l1">' + t.rite + ' <b>' + name + '</b><span class="mm-sep">·</span><span class="nw">' + t.date + '</span></p>' +
      '<p class="mm-l2">' + t.grace + ' <span class="nw">' + t.sign + '</span></p>' +
      '</div>' +
      '<button type="button" class="mm-x" aria-label="' + t.close + '" title="' + t.close + '">×</button>';
    ribbon.setAttribute('aria-label', t.ribbon);
    ribbon.title = t.ribbon;
  }

  function show(on, remember) {
    bar.hidden = !on;
    ribbon.setAttribute('aria-expanded', on ? 'true' : 'false');
    ribbon.classList.toggle('mm-tuck', !on);
    syncThru();
    if (!remember) return;
    try {
      if (on) localStorage.removeItem(CLOSE_KEY);
      else localStorage.setItem(CLOSE_KEY, String(END));
    } catch (e) {}
  }

  function build() {
    if (document.getElementById('md-mourn-bar')) return;
    var st = document.createElement('style');
    st.id = 'md-mourn-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    bar = document.createElement('div');
    bar.id = 'md-mourn-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('translate', 'no');
    bar.className = 'notranslate';

    ribbon = document.createElement('button');
    ribbon.id = 'md-mourn-ribbon';
    ribbon.type = 'button';
    ribbon.setAttribute('translate', 'no');
    ribbon.setAttribute('aria-controls', 'md-mourn-bar');
    ribbon.className = 'notranslate';
    ribbon.innerHTML = RIBBON;

    render();
    document.body.appendChild(bar);
    document.body.appendChild(ribbon);
    show(!isClosed(), false);

    bar.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.mm-x')) show(false, true);
    });
    ribbon.addEventListener('click', function () { show(bar.hidden, true); });
    window.addEventListener('md-langchange', function () { render(); queueThru(); });
    // ของใต้โบว์เปลี่ยนได้: ขนาดจอ · เลื่อนหน้า/กล่องเลื่อน · สคริปต์ของหน้าใส่ปุ่มเพิ่มทีหลัง
    window.addEventListener('resize', queueThru);
    document.addEventListener('scroll', queueThru, { capture: true, passive: true });
    window.addEventListener('load', queueThru);
    setTimeout(queueThru, 1500);
    setTimeout(queueThru, 4000);
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
