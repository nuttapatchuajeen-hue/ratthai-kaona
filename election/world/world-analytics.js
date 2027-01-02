/* election/world/world-analytics.js — ตัวควบคุมหน้าวิเคราะห์เลือกตั้งโลกเต็มจอ */
(function () {
  'use strict';
  var EN = !!(window.MDI18N && window.MDI18N.lang === 'en');
  var REG = window.EWORLD_REGISTRY || {};
  var HIST = window.EWORLD_HISTORY || {};
  var EXTRA = window.EWORLD_EXTRA || { upperHouses: [], referendums: [], subnational: [] };

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var num = function (n) { return (n == null ? '' : Number(n).toLocaleString('en-US')); };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };

  var COUNTRIES = Object.values(REG).filter(function (r) { return !r.native && r.years && r.years.length; })
    .sort(function (a, b) { return EN ? a.nameEn.localeCompare(b.nameEn) : a.nameTh.localeCompare(b.nameTh, 'th'); });
  var FEATURED = ['jp', 'us', 'gb', 'de', 'fr', 'kr', 'tw', 'in', 'au', 'ca', 'my', 'sg', 'id', 'ph', 'br', 'es'];

  var sp = new URLSearchParams(location.search);
  var curCode = (sp.get('country') || 'jp').toLowerCase();
  if (!REG[curCode] || REG[curCode].native) curCode = 'jp';
  var curYear = sp.get('cy') || '';
  var curTab = ['hemicycle', 'timeline', 'districts', 'extra'].indexOf(sp.get('tab')) >= 0 ? sp.get('tab') : 'hemicycle';
  var curData = null, curGeo = null, prevData = null;
  var coalition = new Set();
  var refTag = 'all';

  var loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve;
      s.onerror = function () { delete loaded[src]; reject(new Error(src)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }

  function pMeta(data, code) {
    var pm = (data && data.partyMeta && data.partyMeta[code]) || null;
    if (pm) return { name: (EN ? (pm.en || pm.short) : (pm.short || pm.en)) || code, color: pm.color || '#64748B' };
    return { name: code || (EN ? 'Other' : 'อื่น ๆ'), color: '#64748B' };
  }

  if (EN) {
    $('waSearch').placeholder = 'Search 165 countries (e.g. Japan, USA, UK)…';
    var labels = ['Hemicycle & Standings', 'Timeline & Swing', 'Districts / Regions', 'Upper Houses · Referendums · Local'];
    $('waTabs').querySelectorAll('.wa-tab').forEach(function (b, i) { b.textContent = labels[i]; });
  }

  function renderQuick() {
    $('waQuick').innerHTML = FEATURED.map(function (id) {
      var r = REG[id];
      if (!r) return '';
      return '<button type="button" class="wa-chip' + (id === curCode ? ' on' : '') + '" data-cc="' + id + '">' +
        (r.flag ? '<img src="' + esc(r.flag) + '" alt="">' : '') +
        esc(EN ? (r.shortEn || r.nameEn) : (r.shortTh || r.nameTh)) + '</button>';
    }).join('');
    $('waQuick').querySelectorAll('.wa-chip').forEach(function (b) {
      b.onclick = function () { loadCountry(b.dataset.cc, ''); };
    });
  }

  function renderDrop(q) {
    var query = (q || '').trim().toLowerCase();
    var list = query
      ? COUNTRIES.filter(function (c) { return c.nameTh.toLowerCase().includes(query) || c.nameEn.toLowerCase().includes(query) || c.id.includes(query); })
      : COUNTRIES;
    $('waDrop').innerHTML = list.slice(0, 80).map(function (c) {
      return '<button type="button" class="wa-di' + (c.id === curCode ? ' on' : '') + '" data-cc="' + c.id + '">' +
        (c.flag ? '<img src="' + esc(c.flag) + '" alt="">' : '') +
        '<span>' + esc(EN ? c.nameEn : c.nameTh) + '</span>' +
        '<small>' + esc(c.defaultYear) + (c.years.length > 1 ? ' · ' + c.years.length + (EN ? 'y' : ' ปี') : '') + '</small></button>';
    }).join('') || '<div style="padding:10px;font-size:.82rem;color:var(--muted)">' + (EN ? 'No match' : 'ไม่พบประเทศ') + '</div>';
    $('waDrop').querySelectorAll('.wa-di').forEach(function (b) {
      b.onclick = function () { $('waDrop').classList.remove('open'); $('waSearch').value = ''; loadCountry(b.dataset.cc, ''); };
    });
  }

  $('waSearch').addEventListener('focus', function () { renderDrop(this.value); $('waDrop').classList.add('open'); });
  $('waSearch').addEventListener('input', function () { renderDrop(this.value); $('waDrop').classList.add('open'); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.wa-selwrap')) $('waDrop').classList.remove('open'); });

  $('waTabs').querySelectorAll('.wa-tab').forEach(function (btn) {
    btn.onclick = function () { curTab = btn.dataset.tab; syncTabs(); updateUrl(); renderBody(); };
  });

  function syncTabs() {
    $('waTabs').querySelectorAll('.wa-tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === curTab); });
  }

  function updateUrl() {
    try {
      var u = new URL(location.href);
      u.searchParams.set('country', curCode);
      if (curYear) u.searchParams.set('cy', curYear);
      u.searchParams.set('tab', curTab);
      history.replaceState(null, '', u.pathname + u.search);
    } catch (_) {}
  }

  function buildHemicycle(data) {
    var list = (data.standings || []).filter(function (s) { return (s.total || 0) > 0; });
    var realTotal = data.totalSeats || list.reduce(function (a, s) { return a + (s.total || 0); }, 0);
    if (!realTotal || !list.length || data.metric === 'votes') return '';
    var scaleDots = realTotal > 680 ? 360 : realTotal;
    var raw = list.map(function (s) { return (s.total || 0) * scaleDots / realTotal; });
    var counts = raw.map(function (v) { return Math.max(v > 0 ? 1 : 0, Math.floor(v)); });
    var diff = scaleDots - counts.reduce(function (a, b) { return a + b; }, 0);
    if (diff > 0) raw.map(function (v, i) { return { i: i, f: v - Math.floor(v) }; }).sort(function (a, b) { return b.f - a.f; }).slice(0, diff).forEach(function (o) { counts[o.i]++; });
    var seatCodes = [];
    list.forEach(function (s, idx) { for (var i = 0; i < counts[idx]; i++) seatCodes.push(s.code); });
    var N = seatCodes.length, CX = 320, CY = 308, r0 = 112, r1 = 282;
    var rows = clamp(Math.round(Math.sqrt(N / 3.8)), 5, 11);
    var radii = [];
    for (var i = 0; i < rows; i++) radii.push(r0 + i * (r1 - r0) / (rows - 1));
    var rSum = radii.reduce(function (a, b) { return a + b; }, 0);
    var tRows = radii.map(function (r) { return N * r / rSum; });
    var cRows = tRows.map(Math.floor);
    var rem = N - cRows.reduce(function (a, b) { return a + b; }, 0);
    tRows.map(function (t, i) { return { i: i, f: t - Math.floor(t) }; }).sort(function (a, b) { return b.f - a.f; }).slice(0, rem).forEach(function (o) { cRows[o.i]++; });
    var pts = [];
    cRows.forEach(function (n, row) {
      var r = radii[row];
      for (var j = 0; j < n; j++) {
        var th = Math.PI - (j + 0.5) * Math.PI / n;
        pts.push({ x: CX + r * Math.cos(th), y: CY - r * Math.sin(th), th: th, r: r });
      }
    });
    pts.sort(function (a, b) { return b.th - a.th || a.r - b.r; });
    var gap = (r1 - r0) / Math.max(1, rows - 1);
    var arcSp = Math.PI * r0 / Math.max(1, cRows[0]);
    var dotR = clamp(Math.min(gap * 0.42, arcSp * 0.42), 3.4, 10.5);
    var unit = data.metric === 'ev' ? 'EV' : (EN ? (data.seatUnitEn || 'seats') : (data.seatUnitTh || 'ที่นั่ง'));
    var dots = pts.map(function (pt, idx) {
      var code = seatCodes[idx], m = pMeta(data, code);
      var st = list.find(function (s) { return s.code === code; });
      return '<circle class="wa-hdot" data-code="' + esc(code) + '" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + dotR.toFixed(2) + '" fill="' + esc(m.color) + '"><title>' + esc(m.name + ': ' + (st ? st.total : '') + ' ' + unit) + '</title></circle>';
    }).join('');
    var majTxt = data.majority ? (EN ? 'Majority ' + data.majority : 'เกณฑ์เสียงข้างมาก ' + data.majority) : unit;
    return '<div class="wa-hemiwrap"><svg class="wa-hemi" id="waHemi" viewBox="0 0 640 326" role="img">' + dots +
      '<text class="wa-hnum" id="waHnum" x="320" y="266">' + num(realTotal) + '</text>' +
      '<text class="wa-hsub" id="waHsub" x="320" y="294">' + esc(majTxt) + '</text></svg>' +
      '<div class="wa-coal" id="waCoal"></div></div>';
  }

  function syncCoalition() {
    if (!curData) return;
    var svg = $('waHemi'), bar = $('waCoal');
    if (!svg || !bar) return;
    var has = coalition.size > 0;
    var total = curData.totalSeats || (curData.standings || []).reduce(function (a, s) { return a + (s.total || 0); }, 0);
    var maj = curData.majority || (Math.floor(total / 2) + 1);
    var sum = 0, names = [];
    (curData.standings || []).forEach(function (s) {
      if (coalition.has(s.code)) { sum += (s.total || 0); names.push(pMeta(curData, s.code).name); }
    });
    svg.classList.toggle('has-coal', has);
    svg.querySelectorAll('.wa-hdot').forEach(function (d) { d.classList.toggle('on', coalition.has(d.dataset.code)); });
    document.querySelectorAll('.wa-strow[data-code]').forEach(function (r) { r.classList.toggle('coal-on', coalition.has(r.dataset.code)); });
    var hnum = $('waHnum'), hsub = $('waHsub');
    hsub.classList.remove('ok', 'no');
    if (!has) {
      hnum.textContent = num(total);
      hsub.textContent = curData.majority ? (EN ? 'Majority ' + curData.majority : 'เกณฑ์เสียงข้างมาก ' + curData.majority) : '';
      bar.className = 'wa-coal';
      bar.innerHTML = '<span>' + (EN ? 'Click any seat dot or party row to simulate a coalition' : 'คลิกจุดที่นั่งหรือชื่อพรรคเพื่อจำลองจับขั้วจัดตั้งรัฐบาล') + '</span>';
    } else {
      var pass = sum >= maj;
      hnum.textContent = num(sum);
      hsub.classList.add(pass ? 'ok' : 'no');
      hsub.textContent = pass
        ? (EN ? 'Majority +' + (sum - maj + 1) + ' (' + sum + '/' + total + ')' : 'เกินกึ่งหนึ่ง +' + (sum - maj + 1) + ' (' + sum + '/' + total + ')')
        : (EN ? 'Short by ' + (maj - sum) : 'ขาดอีก ' + (maj - sum) + ' ที่นั่ง');
      bar.className = 'wa-coal' + (pass ? ' pass' : '');
      bar.innerHTML = '<span><b>' + esc(names.join(' + ')) + '</b> · ' + esc(hsub.textContent) + '</span>' +
        '<button type="button" id="waCoalClr">' + (EN ? 'Clear' : 'ล้างการเลือก') + '</button>';
      $('waCoalClr').onclick = function () { coalition.clear(); syncCoalition(); };
    }
  }

  function renderHemicycleTab() {
    var d = curData, isVotes = d.metric === 'votes', isEV = d.metric === 'ev';
    var unit = isEV ? 'EV' : (isVotes ? '%' : (EN ? (d.seatUnitEn || 'seats') : (d.seatUnitTh || 'ที่นั่ง')));
    var list = (d.standings || []).filter(function (s) { return (isVotes ? (s.pct || 0) : (s.total || 0)) > 0; });
    var maxV = Math.max.apply(null, list.map(function (s) { return isVotes ? (s.pct || 0) : (s.total || 0); }).concat([1]));
    var hasSplit = !isVotes && !isEV && list.some(function (s) { return s.smd != null && s.pr != null; });

    var rowsHTML = list.map(function (s) {
      var m = pMeta(d, s.code);
      var val = isVotes ? (s.pct + '%') : num(s.total);
      var sub = [];
      if (hasSplit && s.smd != null) sub.push((EN ? 'Dist ' : 'เขต ') + s.smd + ' + ' + (EN ? 'List ' : 'บัญชีฯ ') + s.pr);
      if (!isVotes && s.pct != null) sub.push(s.pct + '%');
      if (s.votes) sub.push(num(s.votes) + (EN ? ' votes' : ' คะแนน'));
      var wSmd = hasSplit && s.smd != null ? (s.smd / maxV * 100) : ((isVotes ? s.pct : s.total) / maxV * 100);
      var wPr = hasSplit && s.pr != null ? (s.pr / maxV * 100) : 0;
      return '<div class="wa-strow" data-code="' + esc(s.code) + '">' +
        '<div class="wa-stnm">' + (window.EWORLD_MEDIA ? window.EWORLD_MEDIA.partyBadgeHTML(curCode, s.code, m.color, 20) : '<span class="wa-sw" style="background:' + esc(m.color) + '"></span>') + '<span>' + esc(m.name) + '</span></div>' +
        '<div class="wa-stval">' + val + (isVotes ? '' : ' ' + esc(unit)) + (sub.length ? '<small>' + esc(sub.join(' · ')) + '</small>' : '') + '</div>' +
        '<div class="wa-stbar"><i style="width:' + wSmd.toFixed(2) + '%;background:' + esc(m.color) + '"></i>' +
        (wPr > 0 ? '<i class="pr" style="width:' + wPr.toFixed(2) + '%;background:' + esc(m.color) + '"></i>' : '') + '</div></div>';
    }).join('');

    var hemi = buildHemicycle(d);
    $('waBody').innerHTML =
      '<div class="wa-panel">' +
        '<h2>' + esc(EN ? (d.titleEn || d.titleTh) : (d.titleTh || d.titleEn)) + '</h2>' +
        '<p class="sub">' + esc((EN ? (d.systemEn || d.systemTh) : (d.systemTh || d.systemEn)) || '') +
        (hasSplit ? (EN ? ' · Solid bar = District, faded = Party list' : ' · แถบทึบ = แบบแบ่งเขต · แถบจาง = บัญชีรายชื่อ') : '') + '</p>' +
        (hemi ? '<div class="wa-hemigrid">' + hemi + '<div class="wa-stlist">' + rowsHTML + '</div></div>' : '<div class="wa-stlist">' + rowsHTML + '</div>') +
        (d.noteTh || d.noteEn ? '<p class="sub" style="margin-top:14px;margin-bottom:0">' + esc(EN ? (d.noteEn || d.noteTh) : (d.noteTh || d.noteEn)) + '</p>' : '') +
      '</div>';

    if (hemi) {
      $('waHemi').querySelectorAll('.wa-hdot').forEach(function (dot) {
        dot.onclick = function () { var c = dot.dataset.code; coalition.has(c) ? coalition.delete(c) : coalition.add(c); syncCoalition(); };
      });
      document.querySelectorAll('.wa-strow[data-code]').forEach(function (row) {
        row.onclick = function () { var c = row.dataset.code; coalition.has(c) ? coalition.delete(c) : coalition.add(c); syncCoalition(); };
      });
      syncCoalition();
    }
  }

  function renderTimelineTab() {
    var h = HIST[curCode], html = '';
    if (h && h.items && h.items.length) {
      var maxPct = Math.max.apply(null, h.items.map(function (it) { return Number(it[3]) || 0; }).concat([85]));
      var bars = h.items.map(function (it) {
        var ht = clamp(((Number(it[3]) || 55) / maxPct) * 100, 14, 100).toFixed(1);
        return '<div class="wa-tlcol' + (it[8] ? ' has-map' : '') + '"' + (it[8] ? ' data-yr="' + esc(it[8]) + '"' : '') +
          ' title="' + esc(it[0] + ' · ' + (EN ? (it[5] || it[4]) : it[4]) + (it[3] ? ' (' + it[3] + '%)' : '')) + '">' +
          '<i style="height:' + ht + '%;background:' + esc(it[2]) + '"></i><span>' + it[0] + '</span></div>';
      }).join('');
      var cards = h.items.slice().reverse().map(function (it) {
        return '<div class="wa-tlcard" style="--c:' + esc(it[2]) + '">' +
          '<div class="y"><span>' + it[0] + '</span><span>' + (it[3] ? (EN ? 'Turnout ' : 'ใช้สิทธิ ') + it[3] + '%' : '') + '</span></div>' +
          '<b>' + esc(EN ? (it[5] || it[4]) : it[4]) + '</b>' +
          '<p>' + esc(EN ? (it[7] || it[6]) : it[6]) + '</p>' +
          (it[8] ? '<a href="index.html?country=' + esc(curCode) + '&cy=' + esc(it[8]) + '">' + (EN ? 'Open ' + it[0] + ' map →' : 'เปิดแผนที่ปี ' + it[0] + ' →') + '</a>' : '') +
          '</div>';
      }).join('');
      html += '<div class="wa-panel"><h2>' + esc(EN ? h.spanEn : h.spanTh) + '</h2>' +
        '<p class="sub">' + (EN ? 'Bar height = turnout · Orange year = interactive map available (click to load)' : 'ความสูงแท่ง = อัตราผู้มาใช้สิทธิ · ปีสีส้ม = มีแผนที่และข้อมูลครบ (คลิกสลับปีได้)') + '</p>' +
        '<div class="wa-tlbars">' + bars + '</div><div class="wa-tllist">' + cards + '</div></div>';
    } else {
      html += '<div class="wa-panel"><h2>' + (EN ? 'Historical Timeline' : 'ไทม์ไลน์ประวัติศาสตร์') + '</h2>' +
        '<p class="sub">' + (EN ? 'Multi-decade timeline data is being expanded for this country.' : 'ประเทศนี้กำลังทยอยเพิ่มข้อมูลไทม์ไลน์ย้อนหลังหลายทศวรรษ (เลือกประเทศหลักด้านบนเพื่อดูย้อนหลังได้หลายสิบปี)') + '</p></div>';
    }

    if (prevData && prevData.type === curData.type) {
      var isVotes = curData.metric === 'votes', mapPrev = {};
      (prevData.standings || []).forEach(function (s) { mapPrev[s.code] = isVotes ? (s.pct || 0) : (s.total || 0); });
      var rows = (curData.standings || []).slice(0, 12).map(function (s) {
        var now = isVotes ? (s.pct || 0) : (s.total || 0);
        var old = mapPrev[s.code] != null ? mapPrev[s.code] : 0;
        var delta = Math.round((now - old) * 100) / 100;
        var m = pMeta(curData, s.code);
        var dCls = delta > 0 ? 'wa-up' : (delta < 0 ? 'wa-dn' : '');
        var dTxt = (delta > 0 ? '+' : '') + (isVotes ? delta.toFixed(2) + '%' : num(delta));
        return '<tr><td><span class="wa-sw" style="display:inline-block;margin-right:7px;background:' + esc(m.color) + '"></span>' + esc(m.name) + '</td>' +
          '<td class="wa-num">' + (isVotes ? old + '%' : num(old)) + '</td>' +
          '<td class="wa-num"><b>' + (isVotes ? now + '%' : num(now)) + '</b></td>' +
          '<td class="wa-num ' + dCls + '">' + dTxt + '</td></tr>';
      }).join('');
      html += '<div class="wa-panel"><h2>' + (EN ? ('Swing Comparison: ' + prevData.year + ' → ' + curData.year) : ('เปรียบเทียบผลเลือกตั้ง ' + prevData.year + ' → ' + curData.year)) + '</h2>' +
        '<div class="wa-tblwrap"><table class="wa-tbl"><thead><tr><th>' + (EN ? 'Party / Candidate' : 'พรรค / ผู้สมัคร') + '</th>' +
        '<th class="wa-num">' + prevData.year + '</th><th class="wa-num">' + curData.year + '</th><th class="wa-num">' + (EN ? 'Change' : 'เปลี่ยนแปลง') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }
    $('waBody').innerHTML = html;
    $('waBody').querySelectorAll('.wa-tlcol[data-yr]').forEach(function (el) {
      el.onclick = function () { loadCountry(curCode, el.dataset.yr); };
    });
  }

  function renderDistrictsTab() {
    var d = curData, entry = REG[curCode], regMap = {};
    (curGeo && curGeo.regions || []).forEach(function (r) { regMap[r.id] = r; });
    var hasDist = Array.isArray(d.districts) && d.districts.length > 0;
    var parties = (d.standings || []).map(function (s) { return s.code; });

    $('waBody').innerHTML = '<div class="wa-panel">' +
      '<h2>' + (hasDist ? (EN ? 'Constituency Results (' + num(d.districts.length) + ')' : 'ผลคะแนนรายเขตเลือกตั้ง (' + num(d.districts.length) + ' เขต)')
                        : (EN ? 'Regional Results (' + num((curGeo && curGeo.regions || []).length) + ')' : 'ผลคะแนนรายจังหวัด/รัฐ (' + num((curGeo && curGeo.regions || []).length) + ' พื้นที่)')) + '</h2>' +
      '<div class="wa-fbar"><input type="search" id="waDistQ" placeholder="' + (EN ? 'Filter by area, candidate, or party…' : 'ค้นหาชื่อเขต, จังหวัด, ผู้สมัคร…') + '">' +
      '<select id="waDistP"><option value="">' + (EN ? 'All parties' : 'ทุกพรรค') + '</option>' +
      parties.map(function (c) { return '<option value="' + esc(c) + '">' + esc(pMeta(d, c).name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="wa-tblwrap"><table class="wa-tbl"><thead id="waDistTh"></thead><tbody id="waDistTb"></tbody></table></div></div>';

    function drawTable() {
      var q = ($('waDistQ').value || '').trim().toLowerCase(), pf = $('waDistP').value;
      if (hasDist) {
        $('waDistTh').innerHTML = '<tr><th>' + (EN ? 'Region / District' : 'พื้นที่ / เขต') + '</th><th>' + (EN ? 'Winner' : 'ผู้ชนะ') + '</th><th>' + (EN ? 'Party' : 'พรรค') + '</th><th class="wa-num">' + (EN ? 'Votes' : 'คะแนน') + '</th><th class="wa-num">%</th></tr>';
        var rows = d.districts.filter(function (x) {
          if (pf && x.code !== pf) return false;
          if (!q) return true;
          var r = regMap[x.region];
          return ((r ? (r.th + ' ' + r.en) : x.region) + ' ' + (x.name || '') + ' ' + (x.winner || '') + ' ' + x.code).toLowerCase().includes(q);
        });
        $('waDistTb').innerHTML = rows.slice(0, 300).map(function (x) {
          var r = regMap[x.region], rNm = r ? (EN ? r.en : r.th) : x.region, m = pMeta(d, x.code);
          return '<tr><td><b>' + esc(rNm) + '</b> · ' + esc(x.name || ((EN ? 'Dist. ' : 'เขต ') + x.no)) + '</td>' +
            '<td>' + esc(x.winner || '—') + '</td>' +
            '<td><span class="wa-sw" style="display:inline-block;margin-right:6px;background:' + esc(m.color) + '"></span>' + esc(m.name) + '</td>' +
            '<td class="wa-num">' + (x.votes != null ? num(x.votes) : '—') + '</td>' +
            '<td class="wa-num">' + (x.pct != null ? x.pct + '%' : '—') + '</td></tr>';
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">' + (EN ? 'No matching districts' : 'ไม่พบข้อมูลที่ตรงเงื่อนไข') + '</td></tr>';
      } else {
        var regs = (curGeo && curGeo.regions) || [], isEV = d.metric === 'ev';
        $('waDistTh').innerHTML = '<tr><th>' + (EN ? (entry.regionUnitEn || 'Region') : (entry.regionUnitTh || 'พื้นที่')) + '</th><th>' + (EN ? 'Winner' : 'ผู้ชนะ') + '</th><th>' + (isEV ? 'EV' : (EN ? 'Seats / Share' : 'ที่นั่ง / สัดส่วน')) + '</th><th class="wa-num">' + (EN ? 'Turnout' : 'ใช้สิทธิ') + '</th></tr>';
        var rRows = regs.filter(function (r) {
          var st = d.regionStats && d.regionStats[r.id];
          if (!st) return false;
          if (pf && st.winner !== pf) return false;
          return !q || (r.th + ' ' + r.en + ' ' + (st.winner || '')).toLowerCase().includes(q);
        });
        $('waDistTb').innerHTML = rRows.map(function (r) {
          var st = d.regionStats[r.id], m = pMeta(d, st.winner), topC = st.candidates && st.candidates[0];
          var valTxt = isEV ? (st.ev + ' EV') : (st.seats ? num(st.seats) + (EN ? ' seats' : ' ที่นั่ง') : (topC && topC.pct != null ? topC.pct + '%' : '—'));
          return '<tr><td><b>' + esc(EN ? r.en : r.th) + '</b></td>' +
            '<td><span class="wa-sw" style="display:inline-block;margin-right:6px;background:' + esc(m.color) + '"></span>' + esc(topC && topC.name ? topC.name + ' (' + m.name + ')' : m.name) + '</td>' +
            '<td>' + esc(valTxt) + '</td>' +
            '<td class="wa-num">' + (st.turnout != null ? st.turnout + '%' : '—') + '</td></tr>';
        }).join('');
      }
    }
    $('waDistQ').oninput = drawTable;
    $('waDistP').onchange = drawTable;
    drawTable();
  }

  function renderExtraTab() {
    var uhSorted = EXTRA.upperHouses.slice().sort(function (a, b) { return (b.cc === curCode ? 1 : 0) - (a.cc === curCode ? 1 : 0); });
    var uhHTML = uhSorted.map(function (u) {
      return '<div class="wa-xcard' + (u.cc === curCode ? ' hl' : '') + '">' +
        '<div class="wa-xhd"><img src="' + esc(u.flag) + '" alt=""><b>' + esc(EN ? u.countryEn : u.countryTh) + '</b><span class="tag">' + num(u.seats) + (EN ? ' seats' : ' ที่นั่ง') + '</span></div>' +
        '<h3>' + esc(EN ? u.nameEn : u.nameTh) + '</h3>' +
        '<div class="wa-xmeta">' + esc(EN ? u.termEn : u.termTh) + ' · ' + esc(EN ? u.methodEn : u.methodTh) + '</div>' +
        '<p>' + esc(EN ? u.powerEn : u.powerTh) + '</p>' +
        (u.latestTh ? '<p style="font-weight:500;color:var(--orange-deep)">' + esc(EN ? u.latestEn : u.latestTh) + '</p>' : '') + '</div>';
    }).join('');

    var refs = EXTRA.referendums.filter(function (r) { return refTag === 'all' || r.tag === refTag; });
    var refHTML = refs.map(function (r) {
      return '<div class="wa-xcard' + (r.cc === curCode ? ' hl' : '') + '">' +
        '<div class="wa-xhd"><img src="' + esc(r.flag) + '" alt=""><b>' + esc(EN ? r.countryEn : r.countryTh) + ' · ' + r.year + '</b>' +
        '<span class="tag ' + (r.passed ? 'pass' : 'fail') + '">' + (r.passed ? (EN ? 'Passed' : 'ผ่าน') : (EN ? 'Rejected' : 'ไม่ผ่าน')) + '</span></div>' +
        '<h3>' + esc(EN ? r.titleEn : r.titleTh) + '</h3>' +
        '<div class="wa-rbar"><i class="ry" style="width:' + r.yesPct + '%"></i><i class="rn" style="width:' + r.noPct + '%"></i></div>' +
        '<div class="wa-rleg"><span style="color:#15803d">' + esc(EN ? r.yesLabelEn : r.yesLabelTh) + ' <b>' + r.yesPct + '%</b></span>' +
        '<span style="color:#b91c1c"><b>' + r.noPct + '%</b> ' + esc(EN ? r.noLabelEn : r.noLabelTh) + '</span></div>' +
        '<div class="wa-xmeta">' + esc(EN ? r.dateEn : r.dateTh) + ' · ' + (EN ? 'Turnout ' : 'ผู้มาใช้สิทธิ ') + r.turnout + '%</div>' +
        '<p>' + esc(EN ? r.noteEn : r.noteTh) + '</p></div>';
    }).join('');

    var subHTML = EXTRA.subnational.map(function (s) {
      return '<div class="wa-xcard' + (s.cc === curCode ? ' hl' : '') + '">' +
        '<div class="wa-xhd"><img src="' + esc(s.flag) + '" alt=""><b>' + esc(EN ? s.countryEn : s.countryTh) + '</b></div>' +
        '<h3>' + esc(EN ? s.scopeEn : s.scopeTh) + '</h3>' +
        '<div class="wa-xmeta">' + esc(EN ? s.cycleEn : s.cycleTh) + '</div>' +
        '<p>' + esc(EN ? s.noteEn : s.noteTh) + '</p></div>';
    }).join('');

    var tags = [
      ['all', EN ? 'All (' + EXTRA.referendums.length + ')' : 'ทั้งหมด (' + EXTRA.referendums.length + ')'],
      ['sovereignty', EN ? 'Sovereignty / EU' : 'อธิปไตย / สหภาพ'],
      ['constitution', EN ? 'Constitutional' : 'รัฐธรรมนูญ / ระบบการเมือง'],
      ['rights', EN ? 'Civil Rights' : 'สิทธิพลเมือง']
    ];

    $('waBody').innerHTML =
      '<div class="wa-panel"><h2>' + (EN ? 'Landmark World Referendums' : 'ประชามติสำคัญของโลก') + '</h2>' +
        '<p class="sub">' + (EN ? 'Historic national referendums with official Yes/No shares and turnout' : 'รวบรวมผลประชามติระดับชาติที่เปลี่ยนประวัติศาสตร์การเมืองโลก พร้อมสัดส่วนเห็นชอบ/ไม่เห็นชอบและอัตราผู้มาใช้สิทธิ') + '</p>' +
        '<div class="wa-filter">' + tags.map(function (t) { return '<button type="button" class="wa-yb' + (refTag === t[0] ? ' on' : '') + '" data-rtag="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="wa-grid2">' + refHTML + '</div></div>' +
      '<div class="wa-panel"><h2>' + (EN ? 'Upper Houses & Regional PR Blocs (12 Democracies)' : 'สภาสูง & บัญชีรายชื่อแยกบล็อกของ 12 ประเทศหลัก') + '</h2>' +
        '<p class="sub">' + (EN ? 'How second chambers and regional party-list blocs balance lower houses worldwide' : 'โครงสร้าง ที่มา และอำนาจของวุฒิสภา/สภาสูง รวมถึงระบบบัญชีรายชื่อ 11 บล็อกของญี่ปุ่น') + '</p>' +
        '<div class="wa-grid2">' + uhHTML + '</div></div>' +
      '<div class="wa-panel"><h2>' + (EN ? 'Subnational, Gubernatorial & Mayoral Elections' : 'การเลือกตั้งท้องถิ่น ผู้ว่าการรัฐ และนายกเทศมนตรีเมืองใหญ่') + '</h2>' +
        '<p class="sub">' + (EN ? 'Major regional & gubernatorial systems worldwide' : 'เปรียบเทียบระบบเลือกตั้งผู้ว่าการรัฐ สภาท้องถิ่น และนายกเทศมนตรีมหานครสำคัญของโลก') + '</p>' +
        '<div class="wa-grid2">' + subHTML + '</div></div>';

    $('waBody').querySelectorAll('[data-rtag]').forEach(function (b) {
      b.onclick = function () { refTag = b.dataset.rtag; renderExtraTab(); };
    });
  }

  function renderBody() {
    if (!curData) return;
    if (curTab === 'hemicycle') renderHemicycleTab();
    else if (curTab === 'timeline') renderTimelineTab();
    else if (curTab === 'districts') renderDistrictsTab();
    else renderExtraTab();
  }

  function loadCountry(code, yr) {
    var entry = REG[code];
    if (!entry || entry.native) return;
    var yObj = (yr && entry.years.find(function (y) { return String(y.id) === String(yr); })) ||
               entry.years.find(function (y) { return String(y.id) === String(entry.defaultYear); }) ||
               entry.years[0];
    if (!yObj) return;
    curCode = code; curYear = String(yObj.id); coalition.clear(); updateUrl(); renderQuick();

    var key = curCode + '-' + curYear;
    var prevYObj = entry.years.filter(function (y) { return parseInt(y.id, 10) < parseInt(curYear, 10); })
      .sort(function (a, b) { return parseInt(b.id, 10) - parseInt(a.id, 10); })[0] || null;
    var prevKey = prevYObj ? (curCode + '-' + prevYObj.id) : null;

    var jobs = [];
    if (!(window.EWORLD_COUNTRY_GEO && window.EWORLD_COUNTRY_GEO[curCode])) jobs.push(loadScript(entry.geoSrc));
    if (!(window.EWORLD_DATA && window.EWORLD_DATA[key])) jobs.push(loadScript(entry.dataSrc(curYear)));
    if (prevKey && !(window.EWORLD_DATA && window.EWORLD_DATA[prevKey])) jobs.push(loadScript(entry.dataSrc(prevYObj.id)).catch(function () {}));

    Promise.all(jobs).then(function () {
      curGeo = (window.EWORLD_COUNTRY_GEO || {})[curCode];
      curData = (window.EWORLD_DATA || {})[key];
      prevData = prevKey ? ((window.EWORLD_DATA || {})[prevKey] || null) : null;
      if (!curData) return;

      var cNm = EN ? entry.nameEn : entry.nameTh;
      document.title = (EN ? 'World Analytics · ' : 'วิเคราะห์เลือกตั้งโลก · ') + cNm + ' ' + curData.year;
      $('waHero').innerHTML =
        (entry.flag ? '<img class="wa-flag" src="' + esc(entry.flag) + '" alt="">' : '') +
        (window.EWORLD_MEDIA && window.EWORLD_MEDIA.leaderForCC(curCode) ? '<img class="wa-limg" src="' + esc(window.EWORLD_MEDIA.leaderForCC(curCode).src) + '" alt="" title="' + esc(EN ? window.EWORLD_MEDIA.leaderForCC(curCode).nameEn : window.EWORLD_MEDIA.leaderForCC(curCode).nameTh) + '" onerror="this.remove()">' : '') +
        '<div class="wa-htit"><h1>' + esc(cNm) + ' · ' + esc(curData.year) + '</h1>' +
        '<p>' + esc((EN ? (curData.titleEn || curData.titleTh) : (curData.titleTh || curData.titleEn)) || '') +
        (curData.dateTh || curData.dateEn ? ' · ' + esc(EN ? (curData.dateEn || curData.dateTh) : (curData.dateTh || curData.dateEn)) : '') + '</p></div>' +
        '<div class="wa-hacts">' +
          '<a class="wa-btn" href="index.html?country=' + esc(curCode) + '&cy=' + esc(curYear) + '">← ' + (EN ? 'Back to Map' : 'กลับหน้าแผนที่') + '</a>' +
          '<a class="wa-btn pri" href="reveal.html?country=' + esc(curCode) + '&cy=' + esc(curYear) + '">▶ ' + (EN ? 'Reveal Mode' : 'ไล่เผยผลทีละชุด') + '</a>' +
        '</div>';

      $('waYears').innerHTML = entry.years.map(function (y) {
        return '<button type="button" class="wa-yb' + (String(y.id) === curYear ? ' on' : '') + '" data-yr="' + esc(y.id) + '">' + esc(y.label || y.id) + '</button>';
      }).join('');
      $('waYears').querySelectorAll('.wa-yb').forEach(function (b) {
        b.onclick = function () { loadCountry(curCode, b.dataset.yr); };
      });

      var isVotes = curData.metric === 'votes', isEV = curData.metric === 'ev';
      var top1 = (curData.standings && curData.standings[0]) || null;
      var diffTh = curData.turnout != null ? Math.round((Number(curData.turnout) - 71.42) * 10) / 10 : null;
      var diffTxt = diffTh == null ? '' : (diffTh >= 0 ? (EN ? '+' + diffTh + ' pts vs Thailand' : 'สูงกว่าไทย +' + diffTh + ' จุด') : (EN ? diffTh + ' pts vs Thailand' : 'ต่ำกว่าไทย ' + Math.abs(diffTh) + ' จุด'));
      var regN = (curGeo && curGeo.regions && curGeo.regions.length) || 0;
      var distN = (curData.districts && curData.districts.length) || 0;

      $('waKpis').innerHTML =
        '<div class="wa-kpi"><div class="k">' + (isEV ? (EN ? 'Electoral College' : 'คณะผู้เลือกตั้ง') : (isVotes ? (EN ? 'Winner Vote Share' : 'คะแนนนิยมอันดับ 1') : (EN ? 'Chamber Size' : 'จำนวนที่นั่งทั้งสภา'))) + '</div>' +
          '<div class="v">' + (isVotes && top1 ? (top1.pct + '%') : num(curData.totalSeats || 0)) + '</div>' +
          '<div class="s">' + (curData.majority ? (EN ? 'Majority ' + num(curData.majority) : 'เกณฑ์ข้างมาก ' + num(curData.majority)) : (top1 ? esc(pMeta(curData, top1.code).name) : '')) + '</div></div>' +
        '<div class="wa-kpi"><div class="k">' + (EN ? 'Leading Party / Winner' : 'พรรค / ผู้ชนะอันดับ 1') + '</div>' +
          '<div class="v">' + (top1 ? esc(pMeta(curData, top1.code).name) : '—') + '</div>' +
          '<div class="s">' + (top1 ? (isVotes ? (top1.pct + '%') : (num(top1.total) + (isEV ? ' EV' : (EN ? ' seats' : ' ที่นั่ง')))) : '') + '</div></div>' +
        '<div class="wa-kpi"><div class="k">' + (EN ? 'Voter Turnout' : 'อัตราผู้มาใช้สิทธิ') + '</div>' +
          '<div class="v">' + (curData.turnout != null ? curData.turnout + '%' : '—') + '</div>' +
          '<div class="s">' + esc(diffTxt || (EN ? 'Thailand 2026: 71.42%' : 'เทียบไทยปี 2569: 71.42%')) + '</div></div>' +
        '<div class="wa-kpi"><div class="k">' + (EN ? 'Mapped Granularity' : 'ความละเอียดพื้นที่') + '</div>' +
          '<div class="v">' + (distN ? num(distN) : num(regN)) + '</div>' +
          '<div class="s">' + (distN ? (EN ? 'districts across ' + regN + ' areas' : 'เขตเลือกตั้ง ใน ' + regN + ' พื้นที่') : (EN ? 'mapped provinces/states' : 'จังหวัด/รัฐ บนแผนที่')) + '</div></div>';

      syncTabs();
      renderBody();
    });
  }

  loadCountry(curCode, curYear);
})();
