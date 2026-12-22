/* ===== mourning.js — แถบน้อมรำลึก (ไม่มีโบว์) =====
   สมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง
   แสดงถึงสิ้นวันที่ ๑๙ ธันวาคม ๒๕๗๐ (เวลาไทย) = ครบ 1 ปีหลังพระราชพิธีถวายพระเพลิงพระบรมศพ
   พ้นช่วงนี้ไฟล์นี้ไม่ทำอะไรเลย หายเองไม่ต้องกลับมาลบ

   - แถบข้อความด้านบน กด × ปิดได้ — ปิดแล้วจำไว้ทุกหน้าในเบราว์เซอร์นั้นจนจบช่วง (localStorage)
   - เพลงเล่นเองได้ตามปกติ: MD_MOURNING.quiet() ตอบ false เสมอ
     (คงฟังก์ชันไว้เพราะ js/cyber-audio.js และ election/intro.js ยังเรียกถาม)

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

  var TEXT = {
    th: {
      label: 'น้อมรำลึก',
      lead: 'น้อมรำลึกในพระมหากรุณาธิคุณ',
      name: ['สมเด็จพระนางเจ้าสิริกิติ์', 'พระบรมราชินีนาถ', 'พระบรมราชชนนีพันปีหลวง'],
      close: 'ปิดแถบข้อความ'
    },
    en: {
      label: 'In remembrance',
      lead: 'In humble remembrance of',
      name: ['Her Majesty Queen Sirikit', 'The Queen Mother'],
      close: 'Close this message'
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
    '#md-mourn-bar .mm-x{right:4px}}'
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

  function build() {
    if (isClosed() || document.getElementById('md-mourn-bar')) return;
    var st = document.createElement('style');
    st.id = 'md-mourn-css';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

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
