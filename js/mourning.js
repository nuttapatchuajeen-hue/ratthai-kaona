/* ===== mourning.js — แถบน้อมรำลึก (ไม่มีโบว์) =====
   สมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง
   แสดงถึงสิ้นวันที่ ๑๙ ธันวาคม ๒๕๗๐ (เวลาไทย) = ครบ 1 ปีหลังพระราชพิธีถวายพระเพลิงพระบรมศพ
   พ้นช่วงนี้ไฟล์นี้ไม่ทำอะไรเลย หายเองไม่ต้องกลับมาลบ

   - แถบข้อความด้านบน กด × ปิดได้ — ปิดแล้วจำไว้ทุกหน้าในเบราว์เซอร์นั้นจนจบช่วง (localStorage)
   - เพลงเล่นเองได้ตามปกติ: MD_MOURNING.quiet() ตอบ false เสมอ
     (คงฟังก์ชันไว้เพราะ js/cyber-audio.js และ election/intro.js ยังเรียกถาม)

   - หน้าน้อมรำลึกเต็มจอ (พระฉายาลักษณ์ + ปุ่มเข้าสู่เว็บไซต์) เฉพาะหน้าที่ใส่ data-splash ที่แท็ก script
     ขึ้นครั้งเดียวต่อแท็บเบราว์เซอร์ (sessionStorage) · โหลดรูปไม่ได้ = ไม่แสดง
     รูปและที่มา: ดู img/mourning/README.md

   ใส่ <script src=".../js/mourning.js"></script> ไว้ใน <head>
   ข้อความไทย/อังกฤษเขียนไว้ในไฟล์นี้เอง (translate="no") ตามภาษาใน md-lang · เปลี่ยนภาษาแล้ววาดใหม่
   ทดสอบนอกช่วงเวลา: เติม ?mourning=1 ท้าย URL */
(function () {
  if (window.MD_MOURNING) return;

  var START = Date.UTC(2026, 11, 14, 17, 0, 0);   // 15 ธ.ค. 2569 เวลา 00:00 น. (เวลาไทย UTC+7)
  var END = Date.UTC(2027, 11, 19, 17, 0, 0);     // 20 ธ.ค. 2570 เวลา 00:00 น. = จบวันที่ 19
  var now = Date.now();
  var force = /[?&]mourning=1(?:&|$)/.test(location.search);
  var active = force || (now >= START && now < END);

  var CLOSE_KEY = 'md-mourning-closed';  // localStorage: ปิดแถบแล้ว (เก็บค่า END ของช่วงนี้)

  window.MD_MOURNING = {
    active: active,
    quiet: function () { return false; },
    allowSound: function () {}
  };

  if (!active) return;
  if (window.top !== window.self) return;   // ถูกฝังเป็น iframe ในหน้าอื่น — หน้าแม่แสดงแถบให้แล้ว

  var SELF = document.currentScript;
  var SPLASH = !!SELF && SELF.hasAttribute('data-splash');
  var SPLASH_IMG = SPLASH ? new URL('../img/mourning/queen-sirikit.jpg', SELF.src).href : '';
  var SPLASH_KEY = 'md-mourning-splash';

  var TEXT = {
    th: {
      label: 'น้อมรำลึก',
      lead: 'น้อมรำลึกในพระมหากรุณาธิคุณ',
      name: ['สมเด็จพระนางเจ้าสิริกิติ์', 'พระบรมราชินีนาถ', 'พระบรมราชชนนีพันปีหลวง'],
      close: 'ปิดแถบข้อความ',
      head: 'สถิตในดวงใจตราบนิรันดร์',
      enter: 'เข้าสู่เว็บไซต์'
    },
    en: {
      label: 'In remembrance',
      lead: 'In humble remembrance of',
      name: ['Her Majesty Queen Sirikit', 'The Queen Mother'],
      close: 'Close this message',
      head: 'Forever in our hearts',
      enter: 'Enter website'
    }
  };

  var css = [
    // กว้างไม่เกินจอที่เห็นจริง (100vw) — บางหน้าเนื้อหาล้นขวาบนมือถือ ถ้าใช้ right:0 ปุ่ม × จะตกขอบจอ
    '#md-mourn-bar{position:fixed;top:0;left:0;right:auto;width:100%;width:min(100%,100vw);z-index:99990;box-sizing:border-box;margin:0;',
    'min-height:40px;padding:6px 52px;display:flex;align-items:center;justify-content:center;',
    'background:linear-gradient(180deg,#171717,#0a0a0a);color:#ececec;border:0;border-bottom:1px solid rgba(255,255,255,.16);',
    'box-shadow:0 6px 18px rgba(0,0,0,.35);text-align:center;letter-spacing:0;text-transform:none;',
    'font:400 13px/1.6 "Noto Sans Thai","Sarabun","IBM Plex Sans Thai","Leelawadee UI",Tahoma,sans-serif}',
    '#md-mourn-bar[hidden]{display:none!important}',
    '#md-mourn-bar p{margin:0;padding:0;font:inherit;color:inherit;letter-spacing:0}',
    '#md-mourn-bar b{font-weight:600;color:#fff}',
    '#md-mourn-bar .nw{white-space:nowrap}',
    '#md-mourn-bar .mm-x{position:absolute;top:50%;right:10px;transform:translateY(-50%);box-sizing:border-box;',
    'width:34px;height:34px;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:50%;background:transparent;color:#cfcfcf;',
    'font:300 24px/34px Arial,sans-serif;text-align:center;cursor:pointer}',
    '#md-mourn-bar .mm-x:hover{background:rgba(255,255,255,.1);color:#fff}',
    '#md-mourn-bar .mm-x:focus-visible{outline:2px solid #fff;outline-offset:-2px}',
    '@media (max-width:600px){',
    '#md-mourn-bar{padding:5px 42px;font-size:11.5px;line-height:1.55}',
    '#md-mourn-bar .mm-x{right:4px}}',
    '#md-mourn-splash{position:fixed;inset:0;z-index:2147483600;box-sizing:border-box;overflow:auto;display:flex;padding:24px 20px;',
    'background:radial-gradient(circle at 50% 32%,#1d1a14 0,#080808 46%,#000 100%);color:#ececec;text-align:center;letter-spacing:0;',
    'font:400 16px/1.7 "Sarabun","Noto Sans Thai","Leelawadee UI",Tahoma,sans-serif;transition:opacity .45s}',
    '#md-mourn-splash:focus{outline:0}',
    '#md-mourn-splash.out{opacity:0;pointer-events:none}',
    '#md-mourn-splash .ms-in{margin:auto;max-width:720px}',
    '#md-mourn-splash img{display:block;box-sizing:border-box;width:min(76vw,40vh,368px);height:auto;aspect-ratio:4/5;margin:0 auto 26px;',
    'object-fit:cover;object-position:50% 20%;border-radius:50%;border:6px solid #d4af37;outline:1px solid #f6e27a;outline-offset:3px;background:#111}',
    '#md-mourn-splash h2{margin:0 0 10px;padding:0;font:600 clamp(22px,4vw,34px)/1.5 "Sarabun","Noto Sans Thai",Tahoma,sans-serif;color:#fff;letter-spacing:0;text-transform:none}',
    '#md-mourn-splash h2:after{content:"";display:block;width:180px;height:1px;margin:12px auto 0;background:linear-gradient(90deg,transparent,#d4af37,transparent)}',
    '#md-mourn-splash p{margin:0;font-size:clamp(14px,2vw,18px);color:#ddd;letter-spacing:0}',
    '#md-mourn-splash .nw{white-space:nowrap}',
    '#md-mourn-splash button{margin:26px 0 0;padding:11px 30px;min-height:46px;border:0;border-radius:999px;background:#ececec;color:#111;',
    'font:600 16px/1.5 "Sarabun","Noto Sans Thai",Tahoma,sans-serif;letter-spacing:0;cursor:pointer}',
    '#md-mourn-splash button:hover{background:#fff}',
    '#md-mourn-splash button:focus-visible{outline:2px solid #d4af37;outline-offset:3px}',
    // มือถือแนวนอน — ย่อให้เห็นครบทั้งภาพ ข้อความ และปุ่มโดยไม่ต้องเลื่อน
    '@media (max-height:520px){#md-mourn-splash{padding:12px 16px}',
    '#md-mourn-splash img{width:36vh;margin-bottom:12px;border-width:4px}',
    '#md-mourn-splash h2{font-size:20px;margin-bottom:6px}',
    '#md-mourn-splash h2:after{margin-top:5px}',
    '#md-mourn-splash p{font-size:13px;line-height:1.6}',
    '#md-mourn-splash button{margin-top:10px;padding:7px 26px;min-height:40px;font-size:15px}}',
    '@media (prefers-reduced-motion:reduce){#md-mourn-splash{transition:none}}'
  ].join('');

  function lang() {
    var l = window.MDI18N && window.MDI18N.lang;
    if (!l) { try { l = localStorage.getItem('md-lang'); } catch (e) {} }
    return l === 'en' ? 'en' : 'th';
  }
  function isClosed() {
    try { return localStorage.getItem(CLOSE_KEY) === String(END); } catch (e) { return false; }
  }

  var bar;

  function render() {
    var t = TEXT[lang()];
    var name = t.name.map(function (s) { return '<span class="nw">' + s + '</span>'; }).join(' ');
    bar.setAttribute('aria-label', t.label);
    bar.innerHTML =
      '<p><span class="nw">' + t.lead + '</span> <b>' + name + '</b></p>' +
      '<button type="button" class="mm-x" aria-label="' + t.close + '" title="' + t.close + '">×</button>';
  }

  function buildSplash() {
    try { if (sessionStorage.getItem(SPLASH_KEY)) return; } catch (e) {}
    var root = document.documentElement;
    var box = document.createElement('div');
    box.id = 'md-mourn-splash';
    box.className = 'notranslate';
    box.setAttribute('translate', 'no');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.tabIndex = -1;

    function draw() {
      var t = TEXT[lang()];
      box.setAttribute('aria-label', t.label);
      box.querySelector('img').alt = t.name.join(' ');
      box.querySelector('h2').textContent = t.head;
      box.querySelector('p').innerHTML = t.lead + '<br>' +
        t.name.map(function (s) { return '<span class="nw">' + s + '</span>'; }).join(' ');
      box.querySelector('button').textContent = t.enter;
    }
    function remove() {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('md-langchange', draw);
      root.style.overflow = prevOverflow;
      if (box.parentNode) box.parentNode.removeChild(box);
    }
    function enter() {
      try { sessionStorage.setItem(SPLASH_KEY, '1'); } catch (e) {}
      box.classList.add('out');
      setTimeout(remove, 450);
    }
    function onKey(e) {   // มีปุ่มเดียว — กันโฟกัสหลุดไปหน้าข้างหลัง
      if (e.key === 'Escape') enter();
      else if (e.key === 'Tab') { e.preventDefault(); box.querySelector('button').focus(); }
    }

    box.innerHTML = '<div class="ms-in"><img decoding="async"><h2></h2><p></p><button type="button"></button></div>';
    draw();
    var prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    box.querySelector('img').addEventListener('error', remove);
    box.querySelector('button').addEventListener('click', enter);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('md-langchange', draw);
    document.body.appendChild(box);
    box.querySelector('img').src = SPLASH_IMG;
    box.focus({ preventScroll: true });   // ห้ามเลื่อนหน้าไปหาปุ่ม — ภาพจะถูกตัดด้านบน
  }

  function build() {
    if (document.getElementById('md-mourn-css')) return;
    var st = document.createElement('style');
    st.id = 'md-mourn-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
    if (SPLASH) buildSplash();
    if (isClosed()) return;

    bar = document.createElement('div');
    bar.id = 'md-mourn-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('translate', 'no');
    bar.className = 'notranslate';
    render();
    document.body.appendChild(bar);

    bar.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('.mm-x'))) return;
      bar.hidden = true;
      try { localStorage.setItem(CLOSE_KEY, String(END)); } catch (err) {}
    });
    window.addEventListener('md-langchange', render);
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();
