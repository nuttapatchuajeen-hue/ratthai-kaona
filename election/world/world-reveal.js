/* ============================================================================
   election/world/world-reveal.js — โหมดไล่เผยผลเลือกตั้งโลกทีละชุด (ใช้ร่วมกับ election/reveal.html)
   รองรับครบ 165 ประเทศ (214 คู่ประเทศ-ปี):
     - รายเขตเลือกตั้ง (districts: 170 คู่ประเทศ-ปี) → นับที่นั่งสะสมรายพรรค
     - คณะผู้เลือกตั้งสหรัฐฯ (metric === 'ev': 5 ปี) → นับ EV สะสมสู่ 270
     - รายจังหวัด/รัฐที่มีสัดส่วนที่นั่ง (regionStats.mix) → นับที่นั่งสะสมรายพรรค
     - เลือกตั้งประธานาธิบดีรายจังหวัด/รัฐ (metric === 'votes') → นับจำนวนพื้นที่ที่ชนะสะสม
   เปิดด้วย reveal.html?country=jp&cy=2026 หรือ reveal.html?world=1
   ========================================================================== */
(function () {
  'use strict';

  var EN = !!(window.MDI18N && window.MDI18N.lang === 'en');
  var REG = window.EWORLD_REGISTRY || {};
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var num = function (n) { return (n == null ? '' : Number(n).toLocaleString('en-US')); };
  var ico = function (name) { return window.MDICO ? window.MDICO(name) : ''; };

  // รายชื่อประเทศฝั่งโลกที่มีข้อมูลเลือกตั้ง (ตัดไทยที่เป็น native ออกเพราะไทยใช้ reveal.html ปกติ)
  var COUNTRIES = Object.values(REG).filter(function (r) { return !r.native && r.years && r.years.length; })
    .sort(function (a, b) { return EN ? a.nameEn.localeCompare(b.nameEn) : a.nameTh.localeCompare(b.nameTh, 'th'); });
  var FEATURED = ['jp', 'us', 'gb', 'de', 'fr', 'kr', 'tw', 'in', 'au', 'ca', 'my', 'sg', 'id', 'ph', 'br', 'es'];

  var params = new URLSearchParams(location.search);
  var reqCC = (params.get('country') || '').toLowerCase();
  if (!REG[reqCC] || REG[reqCC].native) reqCC = 'jp';
  var reqCY = params.get('cy') || '';

  var curCode = reqCC;
  var curYear = reqCY;
  var curData = null;
  var curGeo = null;
  var ITEMS = [];
  var TALLY_MODE = 'seats'; // 'seats' | 'ev' | 'regions'
  var TALLY_UNIT = EN ? 'seats' : 'ที่นั่ง';
  var MAJORITY = 0;

  var loadedScripts = {};
  function loadScript(src) {
    if (loadedScripts[src]) return loadedScripts[src];
    loadedScripts[src] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { delete loadedScripts[src]; reject(new Error('Failed: ' + src)); };
      document.head.appendChild(s);
    });
    return loadedScripts[src];
  }

  /* ---------- เพลงประกอบพื้นหลัง (เหมือนฝั่งไทย) ---------- */
  var SONGS = [
    { n: EN ? 'Election Theme' : 'เพลงธีมการเลือกตั้ง', f: '../songs/all-elections.mp3' },
    { n: EN ? 'BGM Instrumental 1' : 'ดนตรีบรรเลง 1', f: '../songs/bgm-1.mp3' },
    { n: EN ? 'BGM Instrumental 2' : 'ดนตรีบรรเลง 2', f: '../songs/bgm-2.mp3' }
  ];
  var bgm = $('bgm'), sel = $('selSong');
  if (sel && bgm) {
    sel.innerHTML = SONGS.map(function (s, i) { return '<option value="' + i + '">♪ ' + esc(s.n) + '</option>'; }).join('');
    sel.value = 0; bgm.src = SONGS[0].f;
    sel.addEventListener('change', function () {
      var on = !bgm.paused; bgm.src = SONGS[sel.value].f; if (on) bgm.play().catch(function () {});
    });
    $('bSound').addEventListener('click', function () {
      var btn = this;
      if (bgm.paused) {
        bgm.volume = .55;
        bgm.play().then(function () { btn.innerHTML = ico('volume-2') + (EN ? ' Mute' : ' ปิดเสียง'); btn.classList.add('on'); }).catch(function () {});
      } else {
        bgm.pause();
        btn.innerHTML = ico('volume-x') + (EN ? ' Sound' : ' เปิดเสียง');
        btn.classList.remove('on');
      }
    });
  }

  /* ---------- ปุ่มเลือกประเทศ + ปี (มุมขวาบน) ---------- */
  var pickBtn = document.createElement('button');
  pickBtn.type = 'button';
  pickBtn.className = 'wrev-pick';
  pickBtn.setAttribute('aria-expanded', 'false');
  document.body.appendChild(pickBtn);

  var popVeil = document.createElement('div');
  popVeil.className = 'wrev-veil';
  document.body.appendChild(popVeil);

  var pop = document.createElement('div');
  pop.className = 'wrev-pop';
  pop.innerHTML =
    '<div class="wrev-phead">' +
      '<span>' + (EN ? 'World Election Reveal' : 'เลือกประเทศ & ปีไล่เผยผล') + '</span>' +
      '<a class="wrev-thlink" href="reveal.html">' + (EN ? 'Thailand →' : 'ฝั่งไทย →') + '</a>' +
    '</div>' +
    '<div class="wrev-yrs" id="wrevYrs"></div>' +
    '<input type="search" class="wrev-q" id="wrevQ" placeholder="' + (EN ? 'Search 165 countries…' : 'ค้นหา 165 ประเทศ (เช่น ญี่ปุ่น, สหรัฐ, อังกฤษ)…') + '">' +
    '<div class="wrev-list" id="wrevList"></div>';
  document.body.appendChild(pop);

  function closePop() {
    pop.classList.remove('open');
    popVeil.classList.remove('open');
    pickBtn.setAttribute('aria-expanded', 'false');
  }
  function openPop() {
    renderPickerYrs();
    renderPickerList($('wrevQ').value);
    pop.classList.add('open');
    popVeil.classList.add('open');
    pickBtn.setAttribute('aria-expanded', 'true');
    setTimeout(function () { $('wrevQ').focus(); }, 40);
  }
  pickBtn.onclick = function () { pop.classList.contains('open') ? closePop() : openPop(); };
  popVeil.onclick = closePop;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
  $('wrevQ').addEventListener('input', function () { renderPickerList(this.value); });

  function renderPickerYrs() {
    var entry = REG[curCode];
    var box = $('wrevYrs');
    if (!entry || !box) return;
    box.innerHTML =
      '<div class="wrev-cur">' +
        (entry.flag ? '<img src="' + esc(entry.flag) + '" alt="">' : '') +
        '<b>' + esc(EN ? entry.nameEn : entry.nameTh) + '</b>' +
        '<a class="wrev-an" href="world-analytics.html?country=' + esc(curCode) + '&cy=' + esc(curYear) + '">' + (EN ? 'Analytics ↗' : 'วิเคราะห์เต็มจอ ↗') + '</a>' +
      '</div>' +
      '<div class="wrev-yrow">' +
        entry.years.map(function (y) {
          var on = String(y.id) === String(curYear);
          return '<button type="button" class="wrev-yb' + (on ? ' on' : '') + '" data-yr="' + esc(y.id) + '">' + esc(y.label || y.id) + '</button>';
        }).join('') +
      '</div>';
    box.querySelectorAll('.wrev-yb').forEach(function (b) {
      b.onclick = function () { closePop(); loadCountryYear(curCode, b.dataset.yr); };
    });
  }

  function renderPickerList(q) {
    var list = $('wrevList');
    if (!list) return;
    var query = (q || '').trim().toLowerCase();
    var hits = query
      ? COUNTRIES.filter(function (c) {
          return c.nameTh.toLowerCase().includes(query) || c.nameEn.toLowerCase().includes(query) || c.id.includes(query);
        })
      : FEATURED.map(function (id) { return REG[id]; }).filter(Boolean).concat(
          COUNTRIES.filter(function (c) { return FEATURED.indexOf(c.id) < 0; })
        );
    list.innerHTML = hits.slice(0, 120).map(function (c) {
      var on = c.id === curCode;
      return '<button type="button" class="wrev-ci' + (on ? ' on' : '') + '" data-cc="' + esc(c.id) + '">' +
        (c.flag ? '<img src="' + esc(c.flag) + '" alt="">' : '<span class="wrev-fph"></span>') +
        '<span class="wrev-cn">' + esc(EN ? c.nameEn : c.nameTh) + '<small>' + esc(EN ? c.nameTh : c.nameEn) + '</small></span>' +
        '<span class="wrev-cy">' + esc(c.defaultYear) + (c.years.length > 1 ? ' · ' + c.years.length + (EN ? 'y' : ' ปี') : '') + '</span>' +
      '</button>';
    }).join('') || '<div class="note" style="padding:10px">' + (EN ? 'No matching country' : 'ไม่พบประเทศที่ตรงคำค้น') + '</div>';
    list.querySelectorAll('.wrev-ci').forEach(function (b) {
      b.onclick = function () { closePop(); loadCountryYear(b.dataset.cc, ''); };
    });
  }

  /* ---------- ตัวนับที่นั่ง / EV / พื้นที่ (รางซ้าย) ---------- */
  var seats = {}, maxSeat = 1;
  function metaOf(code) {
    var pm = (curData && curData.partyMeta) || {};
    var m = pm[code];
    if (m) return { short: (EN ? (m.en || m.short) : (m.short || m.en)) || code, color: m.color || '#8899aa' };
    return { short: code || (EN ? 'Other' : 'อื่น ๆ'), color: '#8899aa' };
  }

  function drawTally() {
    var arr = Object.keys(seats).map(function (c) { return { c: c, n: seats[c] }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 9);
    var denom = Math.max(maxSeat, MAJORITY || 1);
    $('tally').innerHTML = arr.map(function (o) {
      var m = metaOf(o.c);
      var wonMaj = MAJORITY > 0 && o.n >= MAJORITY;
      var pct = Math.min(100, (o.n / denom) * 100);
      var majLeft = MAJORITY > 0 ? Math.min(100, (MAJORITY / denom) * 100) : 0;
      return '<div class="trow' + (wonMaj ? ' won-maj' : '') + '">' +
        '<div class="nm"><i class="dot" style="background:' + esc(m.color) + '"></i><span>' + esc(m.short) + '</span></div>' +
        '<div class="n">' + num(o.n) + (wonMaj ? ' ★' : '') + '</div>' +
        '<div class="bar">' +
          '<i style="width:' + pct.toFixed(2) + '%;background:' + esc(m.color) + '"></i>' +
          (MAJORITY > 0 ? '<em class="bmaj" style="left:' + majLeft.toFixed(2) + '%"></em>' : '') +
        '</div>' +
      '</div>';
    }).join('') || '<div class="note">' + (EN ? 'Ready to count' : 'ยังไม่เริ่มนับ') + '</div>';
  }

  /* ---------- เครื่องเล่นฉาก ---------- */
  var idx = 0, playing = false, timer = null, live = [];
  var batch = 8, hold = 1500;

  function makeCard(item) {
    var m = metaOf(item.code);
    var el = document.createElement('div');
    el.className = 'card';
    el.style.setProperty('--pc', m.color);
    var metaLine = [];
    if (item.votes != null) metaLine.push(num(item.votes) + (EN ? ' votes' : ' คะแนน'));
    if (item.pct != null) metaLine.push(item.pct + '%');
    if (item.badge) metaLine.push(item.badge);
    el.innerHTML =
      '<div class="zone">' + esc(item.zone) + '</div>' +
      '<div class="nme" title="' + esc(item.name) + '">' + esc(item.name) + '</div>' +
      '<div class="pty">' + (window.EWORLD_MEDIA ? window.EWORLD_MEDIA.partyBadgeHTML(curCode, item.code, m.color, 18) : '<i class="dot" style="background:' + esc(m.color) + '"></i>') + '<span>' + esc(m.short) + '</span></div>' +
      (metaLine.length ? '<div class="vt">' + esc(metaLine.join(' · ')) + '</div>' : '');
    return el;
  }

  function clearLive(instant) {
    live.forEach(function (el, i) {
      if (instant) { el.remove(); return; }
      el.classList.remove('in');
      el.classList.add(i % 2 ? 'outR' : 'outL');
      setTimeout(function () { el.remove(); }, 620);
    });
    live = [];
  }

  function addItemToTally(item) {
    (item.tally || [[item.code, 1]]).forEach(function (pair) {
      var code = pair[0], val = pair[1];
      if (!code || !val) return;
      seats[code] = (seats[code] || 0) + val;
      if (seats[code] > maxSeat) maxSeat = seats[code];
    });
  }

  function update() {
    var unitLabel = TALLY_MODE === 'ev'
      ? (EN ? 'states' : 'รัฐ')
      : (TALLY_MODE === 'regions'
          ? (EN ? 'areas' : 'พื้นที่')
          : (EN ? 'districts' : 'เขต'));
    $('cnt').textContent = num(idx) + ' / ' + num(ITEMS.length) + ' ' + unitLabel;
    $('prog').style.width = (ITEMS.length ? (idx / ITEMS.length * 100) : 0) + '%';
  }

  function finish() {
    playing = false;
    $('bPlay').innerHTML = ico('play') + (EN ? ' Start' : ' เริ่ม');
    $('chapter').textContent = EN
      ? ('Completed all ' + num(ITEMS.length) + ' results')
      : ('ครบทั้งหมด ' + num(ITEMS.length) + ' รายการแล้ว');
  }

  function step() {
    if (idx >= ITEMS.length) { finish(); return; }
    clearLive(false);
    var take = ITEMS.slice(idx, idx + batch);
    idx += take.length;
    var wrap = $('cards');
    setTimeout(function () {
      take.forEach(function (item, i) {
        var el = makeCard(item);
        wrap.appendChild(el);
        live.push(el);
        addItemToTally(item);
        setTimeout(function () { el.classList.add('in'); }, i * 70);
      });
      drawTally();
      update();
      var firstR = take[0].chapter, lastR = take[take.length - 1].chapter;
      $('chapter').textContent = firstR === lastR ? firstR : (firstR + ' → ' + lastR);
    }, live.length ? 420 : 0);

    timer = setTimeout(step, hold + batch * 70 + 420);
  }

  function resetAll() {
    pause();
    clearLive(true);
    idx = 0; seats = {}; maxSeat = 1;
    drawTally();
    update();
    $('chapter').textContent = '';
  }

  function play() {
    if (!ITEMS.length) return;
    if (idx >= ITEMS.length) resetAll();
    playing = true;
    $('bPlay').innerHTML = ico('pause') + (EN ? ' Pause' : ' หยุด');
    step();
  }

  function pause() {
    playing = false;
    clearTimeout(timer);
    $('bPlay').innerHTML = ico('play') + (EN ? ' Start' : ' เริ่ม');
  }

  $('bPlay').addEventListener('click', function () { playing ? pause() : play(); });
  $('bSkip').addEventListener('click', function () {
    pause(); clearLive(true);
    seats = {}; maxSeat = 1;
    ITEMS.forEach(addItemToTally);
    idx = ITEMS.length;
    drawTally(); update(); finish();
  });
  $('bReset').addEventListener('click', resetAll);
  $('rBatch').addEventListener('input', function () { batch = +this.value; $('vBatch').textContent = batch; });
  $('rSpeed').addEventListener('input', function () {
    hold = +this.value * 10; $('vSpeed').textContent = (hold / 1000).toFixed(1);
  });

  document.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
    else if (e.key === 'r' || e.key === 'R') resetAll();
  });

  /* ---------- แปลงข้อมูลประเทศเป็นรายการการ์ด ---------- */
  function buildItems(entry, geo, data) {
    var regMap = {};
    (geo && geo.regions || []).forEach(function (r) { regMap[r.id] = r; });
    var regName = function (rid) {
      var r = regMap[rid];
      return r ? (EN ? (r.en || r.th) : (r.th || r.en)) : rid;
    };

    // กรณี 1: มีรายเขตเลือกตั้ง (districts)
    if (Array.isArray(data.districts) && data.districts.length) {
      TALLY_MODE = 'seats';
      TALLY_UNIT = EN ? (data.seatUnitEn || 'seats') : (data.seatUnitTh || 'ที่นั่ง');
      MAJORITY = (!data.metric || data.metric === 'seats') ? (data.majority || 0) : 0;
      return data.districts.map(function (d) {
        var rNm = regName(d.region);
        var zLbl = d.name
          ? (rNm + ' · ' + d.name)
          : (rNm + (EN ? ' · Dist. ' : ' · เขต ') + d.no);
        return {
          chapter: rNm,
          zone: zLbl,
          name: d.winner || metaOf(d.code).short,
          code: d.code,
          votes: d.votes != null ? d.votes : null,
          pct: d.pct != null ? d.pct : null,
          badge: d.seats && d.seats > 1 ? (d.seats + ' ' + TALLY_UNIT) : '',
          tally: [[d.code, d.seats || 1]]
        };
      });
    }

    // กรณี 2: รายรัฐ/จังหวัด (regionStats)
    var regs = (geo && geo.regions) ? geo.regions : Object.keys(data.regionStats || {}).map(function (id) { return { id: id, th: id, en: id }; });
    var rs = data.regionStats || {};
    var isEV = data.metric === 'ev';
    var hasMix = !isEV && regs.some(function (r) { var s = rs[r.id]; return s && Array.isArray(s.mix) && s.mix.length > 0; });

    if (isEV) {
      TALLY_MODE = 'ev';
      TALLY_UNIT = 'EV';
      MAJORITY = data.majority || 270;
    } else if (hasMix) {
      TALLY_MODE = 'seats';
      TALLY_UNIT = EN ? (data.seatUnitEn || 'seats') : (data.seatUnitTh || 'ที่นั่ง');
      MAJORITY = data.majority || 0;
    } else {
      TALLY_MODE = 'regions';
      TALLY_UNIT = EN ? (entry.regionUnitEn || 'regions') : (entry.regionUnitTh || 'พื้นที่');
      MAJORITY = 0;
    }

    var out = [];
    regs.forEach(function (r) {
      var st = rs[r.id];
      if (!st || !st.winner) return;
      var rNm = EN ? (r.en || r.th) : (r.th || r.en);
      var topCand = (st.candidates && st.candidates[0]) || null;
      var winnerName = (topCand && topCand.name) ? topCand.name : metaOf(st.winner).short;
      var tally;
      var badge = '';
      if (isEV) {
        if (st.evSplit && typeof st.evSplit === 'object') {
          tally = Object.keys(st.evSplit).map(function (k) { return [k, st.evSplit[k]]; });
        } else {
          tally = [[st.winner, st.ev || 0]];
        }
        badge = (st.ev || 0) + ' EV';
      } else if (hasMix && Array.isArray(st.mix) && st.mix.length) {
        tally = st.mix.map(function (m) { return [m.code, m.seats || 0]; });
        badge = (st.seats || st.mix.reduce(function (a, m) { return a + (m.seats || 0); }, 0)) + ' ' + TALLY_UNIT;
      } else {
        tally = [[st.winner, 1]];
      }
      out.push({
        chapter: rNm,
        zone: isEV ? (rNm + ' · ' + (st.ev || 0) + ' EV') : rNm,
        name: winnerName,
        code: st.winner,
        votes: topCand && topCand.votes != null ? topCand.votes : null,
        pct: topCand && topCand.pct != null ? topCand.pct : null,
        badge: !isEV ? badge : '',
        tally: tally
      });
    });
    return out;
  }

  /* ---------- โหลดประเทศและปีที่เลือก ---------- */
  function loadCountryYear(code, yr) {
    var entry = REG[code];
    if (!entry || entry.native) return;
    var yObj = (yr && entry.years.find(function (y) { return String(y.id) === String(yr); })) ||
               entry.years.find(function (y) { return String(y.id) === String(entry.defaultYear); }) ||
               entry.years[0];
    if (!yObj) return;

    pause();
    clearLive(true);
    curCode = code;
    curYear = String(yObj.id);
    $('hSub').textContent = EN ? 'Loading election data…' : 'กำลังโหลดข้อมูลการเลือกตั้ง…';

    try {
      var u = new URL(location.href);
      u.searchParams.delete('world');
      u.searchParams.set('country', curCode);
      u.searchParams.set('cy', curYear);
      history.replaceState(null, '', u.pathname + u.search);
    } catch (_) {}

    var key = curCode + '-' + curYear;
    var jobs = [];
    if (!(window.EWORLD_COUNTRY_GEO && window.EWORLD_COUNTRY_GEO[curCode])) jobs.push(loadScript(entry.geoSrc));
    if (!(window.EWORLD_DATA && window.EWORLD_DATA[key])) jobs.push(loadScript(entry.dataSrc(curYear)));

    Promise.all(jobs).then(function () {
      curGeo = (window.EWORLD_COUNTRY_GEO || {})[curCode];
      curData = (window.EWORLD_DATA || {})[key];
      if (!curData) {
        $('hSub').textContent = EN ? 'Could not load election data.' : 'โหลดข้อมูลไม่สำเร็จ';
        return;
      }
      ITEMS = buildItems(entry, curGeo, curData);

      // ปรับขนาดชุดเริ่มต้นให้เหมาะกับจำนวนรายการ
      var autoBatch = ITEMS.length <= 24 ? 4 : (ITEMS.length <= 60 ? 6 : 8);
      batch = autoBatch;
      $('rBatch').value = String(Math.max(4, Math.min(10, autoBatch)));
      $('vBatch').textContent = String(batch);

      // อัปเดตหัวเรื่องและปุ่มกลับ
      var cNm = EN ? entry.nameEn : entry.nameTh;
      $('hYear').firstChild.nodeValue = cNm + ' ' + curData.year;
      $('hDate').textContent = (EN ? (curData.dateEn || curData.dateTh) : (curData.dateTh || curData.dateEn)) || '';
      var modeDesc = TALLY_MODE === 'ev'
        ? (EN ? ('Revealing ' + num(ITEMS.length) + ' states · racing to ' + MAJORITY + ' EV') : ('ไล่เผยผลรายรัฐ ' + num(ITEMS.length) + ' รัฐ · เกณฑ์ชนะ ' + MAJORITY + ' EV'))
        : (TALLY_MODE === 'seats'
            ? (EN ? ('Revealing ' + num(ITEMS.length) + ' results · ' + (curData.totalSeats ? num(curData.totalSeats) + ' total ' + TALLY_UNIT : TALLY_UNIT)) : ('ไล่เผยผล ' + num(ITEMS.length) + ' รายการ' + (curData.totalSeats ? ' · สภาทั้งหมด ' + num(curData.totalSeats) + ' ' + TALLY_UNIT : '')))
            : (EN ? ('Revealing ' + num(ITEMS.length) + ' ' + TALLY_UNIT) : ('ไล่เผยผลราย' + TALLY_UNIT + ' ' + num(ITEMS.length) + ' พื้นที่')));
      $('hSub').textContent = modeDesc;
      document.title = (EN ? 'Reveal · ' : 'ไล่เผยผล · ') + cNm + ' ' + curData.year;

      // ปุ่มกลับ → กลับหน้าแผนที่ประเทศและปีเดียวกัน
      var bBack = $('bBack');
      bBack.href = 'index.html?country=' + encodeURIComponent(curCode) + '&cy=' + encodeURIComponent(curYear);
      bBack.innerHTML = '<span class="bk">←</span><span><span class="bl">' + (EN ? 'Back' : 'กลับ') + '</span> ' + esc(cNm) + '</span>';

      // ปุ่มเลือกประเทศมุมขวาบน
      pickBtn.innerHTML =
        (entry.flag ? '<img src="' + esc(entry.flag) + '" alt="">' : '') +
        '<span><b>' + esc(EN ? (entry.shortEn || entry.nameEn) : (entry.shortTh || entry.nameTh)) + '</b> <small>' + esc(curData.year) + ' ▾</small></span>';

      // หัวรางซ้าย
      var railH = $('tally').previousElementSibling;
      if (railH) {
        var titleLeft = TALLY_MODE === 'ev'
          ? (EN ? 'Electoral Votes (EV)' : 'คะแนนคณะผู้เลือกตั้ง (EV)')
          : (TALLY_MODE === 'regions'
              ? (EN ? 'Areas Won' : 'จำนวนพื้นที่ที่ชนะ')
              : (EN ? 'Seats Revealed' : 'ที่นั่งที่เผยแล้ว'));
        var noteLeft = MAJORITY > 0
          ? (EN ? '(Majority threshold: ' + num(MAJORITY) + ' ' + TALLY_UNIT + ')' : '(เกณฑ์เสียงข้างมาก ' + num(MAJORITY) + ' ' + TALLY_UNIT + ')')
          : (curData.standings && curData.standings.some(function (s) { return s.pr > 0; })
              ? (EN ? '(District seats · before party-list)' : '(เฉพาะส่วนที่เผย · ยังไม่รวมบัญชีรายชื่อ)')
              : (EN ? '(Live cumulative tally)' : '(นับสะสมตามลำดับที่เผย)'));
        railH.innerHTML = esc(titleLeft) + '<br><span id="tallyNote" style="opacity:.7">' + esc(noteLeft) + '</span>';
      }

      // รางขวา: ข้อมูลสรุปการเลือกตั้ง
      var top1 = (curData.standings && curData.standings[0]) || null;
      var winTx = top1
        ? (metaOf(top1.code).short + (curData.metric === 'votes' ? (' · ' + top1.pct + '%') : (' · ' + num(top1.total) + ' ' + TALLY_UNIT)))
        : '—';
      var rows = [
        [EN ? 'Winner / Leading' : 'ผู้ชนะ / พรรคอันดับ 1', winTx],
        [EN ? 'Electoral System' : 'ระบบเลือกตั้ง', (EN ? (curData.systemEn || curData.systemTh) : (curData.systemTh || curData.systemEn)) || '—'],
        [EN ? 'Turnout' : 'ผู้มาใช้สิทธิ', curData.turnout != null ? (curData.turnout + '%') : '—'],
        [EN ? 'Full Analytics' : 'ดูวิเคราะห์เต็มจอ', '<a href="world-analytics.html?country=' + esc(curCode) + '&cy=' + esc(curYear) + '" style="color:var(--gold);text-decoration:none">' + (EN ? 'Open Hemicycle & Standings →' : 'เปิดผังที่นั่ง & คะแนนพรรค →') + '</a>']
      ];
      $('facts').innerHTML = rows.map(function (r) {
        var val = r[1].charAt(0) === '<' ? r[1] : esc(r[1]);
        return '<div class="fact"><div class="k">' + esc(r[0]) + '</div><div class="v">' + val + '</div></div>';
      }).join('');
      $('ynote').textContent = (EN ? (curData.noteEn || curData.noteTh) : (curData.noteTh || curData.noteEn)) || '';

      $('bPlay').disabled = !ITEMS.length;
      resetAll();
      // เปลี่ยนข้อความปุ่มควบคุมเป็นภาษาอังกฤษเมื่อเปิดหน้า EN
      if (EN) {
        $('bSkip').innerHTML = ico('skip-forward') + ' Skip to end';
        $('bReset').textContent = '↺ Reset';
      }
    }).catch(function (err) {
      console.error('[world-reveal]', err);
      $('hSub').textContent = EN ? 'Error loading country data.' : 'เกิดข้อผิดพลาดในการโหลดข้อมูลประเทศนี้';
    });
  }

  // วัดความสูงแถบควบคุมล่าง (เหมือนฝั่งไทย)
  (function dockH() {
    var dk = document.querySelector('.dock');
    if (!dk) return;
    var fit = function () { document.documentElement.style.setProperty('--dockh', dk.offsetHeight + 'px'); };
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(dk);
    else window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
  })();

  loadCountryYear(curCode, curYear);
})();
