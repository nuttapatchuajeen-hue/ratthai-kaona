/* เสียงผู้ใช้ (#voices) — ข้อเสนอแนะจากแบบประเมินความพึงพอใจ
   ค่าตั้งต้น = ผลจริงจากบทที่ 4 ผลการวิจัย (n = 30)
   ดึงการ์ดและข้อเสนอแนะสดจากฐานข้อมูล Neon Postgres (/api/voices และ /api/survey)
   และคง fallback ไฟล์ hub/data/voices-config.json กรณีออฟไลน์ */
(function () {
  var API_ORIGIN = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? ''
    : 'https://br-proud-bird-bir1mvcs-ratthaiapi.compute.c-5.ap-southeast-1.aws.neon.tech';
  var SURVEY_API = API_ORIGIN + '/api/survey';
  var VOICES_API = API_ORIGIN + '/api/voices';
  var CONFIG_URL = 'data/voices-config.json';
  var PREVIEW_KEY = 'md-voices-config-preview';

  /* ค่าตั้งต้นสำรองกรณีโหลด voices-config.json ไม่ได้ */
  var DEFAULT_FINDINGS = [
    {
      id: 'f1',
      text: 'ควรปรับปรุงข้อมูลให้เป็นปัจจุบันอย่างต่อเนื่อง และจัดหมวดหมู่เนื้อหาในแต่ละหน้าให้ค้นหาได้ง่ายขึ้น',
      name: 'ประเด็นที่ 1 · ความเป็นปัจจุบันของข้อมูล',
      role: 'ด้านเนื้อหา · x̄ 4.47',
      badge: '01'
    },
    {
      id: 'f2',
      text: 'ควรปรับปรุงความเร็วในการโหลดหน้าเว็บที่มีแผนภาพและแผนภูมิจำนวนมาก โดยเฉพาะเมื่อใช้งานผ่านโทรศัพท์มือถือ',
      name: 'ประเด็นที่ 2 · ความเร็วในการแสดงผล',
      role: 'ค่าเฉลี่ยต่ำสุดของฉบับ · x̄ 4.43',
      badge: '02'
    },
    {
      id: 'f3',
      text: 'ควรพัฒนาผู้ช่วยปัญญาประดิษฐ์ (AI) ให้ตอบคำถามได้ครอบคลุมและหลากหลายยิ่งขึ้น',
      name: 'ประเด็นที่ 3 · ผู้ช่วย AI',
      role: 'ผู้ใช้เห็นประโยชน์ · x̄ 4.60',
      badge: '03'
    },
    {
      id: 'f4',
      text: 'เว็บไซต์มีประโยชน์และนำข้อมูลไปใช้ต่อได้จริง เป็นด้านที่ผู้ตอบให้คะแนนสูงที่สุด',
      name: 'ด้านประโยชน์และการนำไปใช้',
      role: 'x̄ 4.58 · S.D. 0.58 · มากที่สุด',
      badge: '★'
    },
    {
      id: 'f5',
      text: 'การออกแบบและการจัดรูปแบบเว็บไซต์อ่านง่าย สวยงาม และเป็นระเบียบ',
      name: 'ด้านการออกแบบเว็บไซต์',
      role: 'x̄ 4.57 · S.D. 0.58 · มากที่สุด',
      badge: '★'
    },
    {
      id: 'f6',
      text: 'ใช้งานสะดวก เมนูเข้าใจง่าย และเข้าถึงข้อมูลที่ต้องการได้รวดเร็ว',
      name: 'ด้านการใช้งาน',
      role: 'x̄ 4.52 · S.D. 0.61 · มากที่สุด',
      badge: '★'
    }
  ];

  var QUOTE_SVG =
    '<svg class="voice-quote" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M7.5 6C5 6 3 8 3 10.5S5 15 7.5 15c.3 0 .6 0 .9-.1-.5 1.7-2 3-3.9 3.4v2.2c3.9-.5 6.9-3.9 6.9-8.1V10.5C11.4 8 9.4 6 7.5 6zm11 0C16 6 14 8 14 10.5s2 4.5 4.5 4.5c.3 0 .6 0 .9-.1-.5 1.7-2 3-3.9 3.4v2.2c3.9-.5 6.9-3.9 6.9-8.1V10.5C22.4 8 20.4 6 18.5 6z"/>' +
    '</svg>';

  function buildCard(item) {
    var card = document.createElement('article');
    card.className = 'voice-card';

    card.insertAdjacentHTML('beforeend', QUOTE_SVG);

    var p = document.createElement('p');
    p.className = 'voice-text';
    p.textContent = '“' + item.text + '”';   /* textContent กัน XSS จากข้อความผู้ใช้ */

    var foot = document.createElement('div');
    foot.className = 'voice-foot';

    var av = document.createElement('div');
    av.className = 'voice-avatar';
    av.textContent = item.badge || '★';

    var meta = document.createElement('div');
    meta.className = 'voice-meta';

    var nm = document.createElement('p');
    nm.className = 'voice-name';
    nm.textContent = item.name || '';

    var rl = document.createElement('p');
    rl.className = 'voice-role';
    rl.textContent = item.role || '';

    meta.append(nm, rl);
    foot.append(av, meta);
    card.append(p, foot);
    return card;
  }

  /* สร้าง 2 รางเลื่อนขึ้น — แต่ละรางวางการ์ดชุดเดิม 2 รอบ */
  function render(list) {
    var host = document.getElementById('voices-grid');
    if (!host) return;
    host.innerHTML = '';
    host.className = 'voices-marquee';
    if (!list || !list.length) return;

    var oneCol = window.matchMedia && window.matchMedia('(max-width: 820px)').matches;
    var half = Math.ceil(list.length / 2);
    var columns = (oneCol || list.length < 2) ? [list] : [list.slice(0, half), list.slice(half)];
    var speeds = columns.length === 1 ? [72] : [46, 58];

    columns.forEach(function (cards, ci) {
      if (!cards.length) return;

      var col = document.createElement('div');
      col.className = 'voices-col';

      var track = document.createElement('div');
      track.className = 'voices-track';
      track.style.setProperty('--speed', speeds[ci] + 's');

      for (var k = 0; k < 2; k++) {
        cards.forEach(function (item) {
          var card = buildCard(item);
          if (k === 1) card.setAttribute('aria-hidden', 'true');
          track.appendChild(card);
        });
      }

      col.appendChild(track);
      host.appendChild(col);
    });
  }

  /* ── ฐานข้อมูลจากรายงาน บทที่ 4 (n = 30, 16 ข้อ) สำหรับรวมกับคำตอบออนไลน์สด ── */
  var REPORT_N = 30;
  var REPORT_ITEMS = 16;
  var REPORT_OVERALL = [4.54, 0.60];

  function interp(m) {
    if (m >= 4.51) return 'มากที่สุด';
    if (m >= 3.51) return 'มาก';
    if (m >= 2.51) return 'ปานกลาง';
    if (m >= 1.51) return 'น้อย';
    return 'น้อยที่สุด';
  }

  function fromStat(n, pair) {
    var m = pair[0], s = pair[1];
    return { n: n, S: n * m, Q: (n - 1) * s * s + n * m * m };
  }

  function fromCounts(counts) {
    var a = { n: 0, S: 0, Q: 0 };
    if (!counts) return a;
    for (var i = 0; i < counts.length; i++) {
      var k = counts[i] || 0;
      var v = i + 1;
      a.n += k; a.S += k * v; a.Q += k * v * v;
    }
    return a;
  }

  function updateSummary(d) {
    var liveN = (d && typeof d.n === 'number') ? d.n : 0;
    if (liveN <= 0) return;

    var agg = fromStat(REPORT_N * REPORT_ITEMS, REPORT_OVERALL);
    if (d.items && d.items.length) {
      for (var i = 0; i < d.items.length; i++) {
        var c = fromCounts(d.items[i] && d.items[i].counts);
        agg.n += c.n; agg.S += c.S; agg.Q += c.Q;
      }
    }
    var mean = agg.n ? agg.S / agg.n : REPORT_OVERALL[0];
    var sd = agg.n > 1 ? Math.sqrt(Math.max(0, (agg.Q - (agg.S * agg.S) / agg.n) / (agg.n - 1))) : REPORT_OVERALL[1];
    var totalN = REPORT_N + liveN;

    var sub = document.querySelector('#voices .voices-sub');
    if (sub) {
      sub.innerHTML =
        'ผลประเมินความพึงพอใจจากผู้ใช้ <strong>' + totalN + ' คน</strong> — ค่าเฉลี่ยรวม <strong>' +
        mean.toFixed(2) + ' / 5.00</strong> (ระดับ' + interp(mean) + ', S.D. ' + sd.toFixed(2) +
        ') พร้อมข้อเสนอแนะปลายเปิดที่นำมาพัฒนาเว็บไซต์ต่อ';
    }

    var note = document.querySelector('#voices .voices-note');
    if (note) {
      note.textContent =
        'รวมผลจากบทที่ 4 (' + REPORT_N + ' คน) + แบบประเมินออนไลน์ (' + liveN + ' คน) · อัปเดตอัตโนมัติจากผู้ตอบจริง';
    }
  }

  function getLocalFallbackComment() {
    try {
      var raw = localStorage.getItem('md-survey-last-comment');
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (obj && obj.text) return obj;
    } catch (e) {}
    return null;
  }

  function getPreviewConfig() {
    try {
      var raw = localStorage.getItem(PREVIEW_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function loadConfig() {
    var preview = getPreviewConfig();
    if (preview && Array.isArray(preview.findings)) {
      return Promise.resolve(preview);
    }
    if (!window.fetch) {
      return Promise.resolve({ findings: DEFAULT_FINDINGS, hiddenComments: [], editedComments: {} });
    }
    // ดึงการ์ดสดจากฐานข้อมูล Neon Postgres ก่อน ถ้าไม่ได้ค่อย fallback ไป voices-config.json
    return fetch(VOICES_API, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (dbData) {
        if (dbData && Array.isArray(dbData.cards) && dbData.cards.length) {
          return {
            findings: dbData.cards.map(function (c) {
              return { id: c.slug || ('c_' + c.id), badge: c.badge, name: c.name, role: c.role, text: c.text, hidden: false };
            }),
            hiddenComments: [],
            editedComments: {}
          };
        }
        return fetch(CONFIG_URL, { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (cfg) {
            if (cfg && Array.isArray(cfg.findings)) return cfg;
            return { findings: DEFAULT_FINDINGS, hiddenComments: [], editedComments: {} };
          });
      })
      .catch(function () {
        return fetch(CONFIG_URL, { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (cfg) {
            if (cfg && Array.isArray(cfg.findings)) return cfg;
            return { findings: DEFAULT_FINDINGS, hiddenComments: [], editedComments: {} };
          })
          .catch(function () {
            return { findings: DEFAULT_FINDINGS, hiddenComments: [], editedComments: {} };
          });
      });
  }

  function formatCommentCard(c, editedText) {
    var when = '';
    try {
      when = new Date(c.ts).toLocaleDateString('th-TH', { dateStyle: 'medium' });
    } catch (e) { when = ''; }
    return {
      text: editedText || c.text,
      name: 'ผู้ตอบแบบประเมินออนไลน์',
      role: when ? 'ความคิดเห็นจริง · ' + when : 'ความคิดเห็นจริงจากแบบประเมิน',
      badge: 'สด'
    };
  }

  function isCommentHidden(c, hiddenList) {
    if (!hiddenList || !hiddenList.length) return false;
    var ts = c.ts || '';
    var tx = (c.text || '').trim();
    return hiddenList.indexOf(ts) !== -1 || hiddenList.indexOf(tx) !== -1;
  }

  /* ดึง config + ผลประเมินสดมาประกอบการ์ด */
  function loadLive() {
    var cfgPromise = loadConfig();
    var apiPromise = window.fetch
      ? fetch(SURVEY_API, { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; })
      : Promise.resolve(null);

    Promise.all([cfgPromise, apiPromise]).then(function (res) {
      var cfg = res[0] || { findings: DEFAULT_FINDINGS, hiddenComments: [], editedComments: {} };
      var d = res[1];

      if (d) updateSummary(d);

      var visibleFindings = (cfg.findings || DEFAULT_FINDINGS).filter(function (f) {
        return !f.hidden && (f.text || '').trim();
      });

      var hiddenList = Array.isArray(cfg.hiddenComments) ? cfg.hiddenComments : [];
      var editedMap = (cfg.editedComments && typeof cfg.editedComments === 'object') ? cfg.editedComments : {};

      var rawComments = (d && Array.isArray(d.comments)) ? d.comments.slice(0, 12) : [];
      var localC = getLocalFallbackComment();
      if (localC && !rawComments.some(function (c) { return (c.text || '').trim() === localC.text; })) {
        rawComments.unshift(localC);
      }

      var liveCards = [];
      for (var i = 0; i < rawComments.length; i++) {
        var c = rawComments[i];
        if (!c || !(c.text || '').trim()) continue;
        if (isCommentHidden(c, hiddenList)) continue;
        var edited = editedMap[c.ts] || editedMap[(c.text || '').trim()] || '';
        liveCards.push(formatCommentCard(c, edited));
      }

      current = liveCards.concat(visibleFindings);
      render(current);
    });
  }

  var current = DEFAULT_FINDINGS;

  function init() {
    render(current);
    loadLive();

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') loadLive();
    });

    if (window.matchMedia) {
      var mq = window.matchMedia('(max-width: 820px)');
      var onChange = function () { render(current); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
