/* ============================================================================
   election/world/detail/card.js — ตัววาด "การ์ดละเอียด" รายประเทศ ของแผนที่เลือกตั้งโลก
   ใช้ร่วมกันทุกประเทศ · ประเทศที่ยังไม่มีไฟล์ละเอียดจะแสดงการ์ดสั้นแบบเดิม
   ----------------------------------------------------------------------------
   เพิ่มประเทศใหม่ 2 ขั้น
     1) สร้าง world/detail/<รหัสประเทศ>.js ใส่ข้อมูลใน window.EWORLD_DETAIL['<worldId>'] (ดู th.js เป็นแบบ)
     2) เพิ่ม  detail: 'world/detail/<รหัสประเทศ>.js'  ให้ประเทศนั้นใน world/profiles-*.js
   ข้อความมี 2 ภาษา: ไทยอยู่ช่อง x · อังกฤษอยู่ช่อง xEn (ไม่มี xEn = ใช้ไทย)
   ทุกช่องไม่บังคับ ส่วนไหนไม่ใส่ข้อมูล ส่วนนั้นไม่แสดง
     asOf      วันที่ตรวจข้อมูลล่าสุด
     links     ปุ่มลัดไม่เกิน 4 ปุ่ม [{ icon: ชื่อไอคอนใน js/icons.js, t, href }]
     seats     { t, majority: จำนวนเสียงข้างมาก, top: แสดงเป็นช่องกี่พรรค, note,
                 parties: [[ชื่อ, ชื่ออังกฤษ, สี, ที่นั่งเขต, ที่นั่งบัญชีรายชื่อ], …] เรียงมาก→น้อย
                 (ประเทศที่ไม่แยกสองแบบ ใส่ยอดรวมช่องเดียว [ชื่อ, ชื่ออังกฤษ, สี, ที่นั่ง]) }
     turnout   { t, eligible: ผู้มีสิทธิ, voted: ผู้มาใช้สิทธิ }
     system    { t, sub, ballots: [{ t, seats, how }], facts: [{ k, v }] }
     timeline  { t, legend, needs: [ไฟล์ที่ต้องโหลดก่อน], items(h) } โดย items คืน
                 [{ kind: 'vote' | 'void' | 'event', year, date, title, sub, pct, color, href, hrefText }] เรียงเก่า→ใหม่
     sources   [{ t, href }]
   ========================================================================== */
(function () {
  'use strict';
  if (window.EWORLD_CARD) return;

  const EN = !!(window.MDI18N && window.MDI18N.lang === 'en');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const L = (o, k) => (EN && o[k + 'En'] != null ? o[k + 'En'] : o[k]);
  const num = n => Number(n).toLocaleString('en-US');
  const icon = n => (window.MDICO ? window.MDICO(n) : '');

  /* ---- สีพรรค: บางสีจมหายกับพื้นการ์ด (กรมท่าบนพื้นมืด · เหลืองบนพื้นขาว)
     → คงเฉดเดิม ปรับความสว่างเท่าที่จำเป็นให้แยกจากพื้นได้ ---- */
  const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = rgb => {
    const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  function toHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function toRgb([h, s, l]) {
    const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
  }
  function tone(hex, bg, min) {
    const base = rgbOf(bg), step = lum(base) < 0.2 ? 0.01 : -0.01;
    const hsl = toHsl(rgbOf(hex));
    while (contrast(toRgb(hsl), base) < min && (step < 0 ? hsl[2] > 0.02 : hsl[2] < 0.98)) hsl[2] += step;
    return 'rgb(' + toRgb(hsl).join(',') + ')';
  }
  // --c = สีบนพื้นสว่าง · --d = สีบนพื้นมืด (พื้นการ์ดของสองธีมใน election/style.css)
  const normHex = h => (/^#[0-9a-f]{6}$/i.test(h || '') ? h : /^#[0-9a-f]{3}$/i.test(h || '') ? '#' + h[1]+h[1]+h[2]+h[2]+h[3]+h[3] : '#64748B');
  const paint = hex => { const h = normHex(hex); return `--c:${tone(h, '#FFFFFF', 1.9)};--d:${tone(h, '#0E1A26', 2.6)}`; };

  /* ---- โหลดของที่การ์ดต้องใช้ ---- */
  const cssReady = new Promise(done => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'world/detail/card.css';
    l.onload = l.onerror = done;
    document.head.appendChild(l);
  });
  const scripts = {};
  function script(src) {
    return scripts[src] || (scripts[src] = new Promise(done => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = done;
      s.onerror = () => { delete scripts[src]; done(); };   // โหลดไม่ได้ = ไม่แสดงเฉพาะส่วนนั้น
      document.head.appendChild(s);
    }));
  }
  function historyTimelineFor(cc) {
    const h = cc && window.EWORLD_HISTORY && window.EWORLD_HISTORY[cc];
    if (!h || !h.items || !h.items.length) return null;
    const firstY = h.items[0][0], lastY = h.items[h.items.length - 1][0];
    return {
      t: h.spanTh || ('เส้นเวลาเลือกตั้ง ' + firstY + '–' + lastY),
      tEn: h.spanEn || ('Election timeline, ' + firstY + '–' + lastY),
      legend: 'แท่งสูง = มาใช้สิทธิมาก · สีแท่ง = พรรค/ผู้ชนะ · เลื่อนแถบหรือกดลูกศรเพื่อดูย้อนหลัง',
      legendEn: 'Taller bar = higher turnout · Bar colour = winning party/candidate · Scrub or use arrows',
      items: function (ctx) {
        return h.items.map(function (it) {
          var o = {
            kind: 'vote',
            year: it[0],
            date: String(it[0]),
            color: it[2],
            pct: Number(it[3]) || 60,
            title: ctx.EN ? (it[5] || it[4]) : it[4],
            sub: (ctx.EN ? (it[7] || it[6]) : it[6]) + (it[3] ? (ctx.EN ? ' · Turnout ' + it[3] + '%' : ' · ใช้สิทธิ ' + it[3] + '%') : '')
          };
          if (it[8]) {
            o.href = 'index.html?country=' + cc + '&cy=' + it[8];
            o.hrefText = ctx.EN ? ('Open ' + it[0] + ' map') : ('เปิดแผนที่ปี ' + it[0]);
          }
          return o;
        });
      }
    };
  }

  function load(wid) {
    const d = (window.EWORLD_DETAIL || {})[wid];
    if (!d) return Promise.resolve(null);
    const needs = ((d.timeline && d.timeline.needs) || []).slice();
    if (wid !== '764' && !window.EWORLD_HISTORY) needs.push('world/world-history.js');
    return Promise.all([cssReady].concat(needs.map(script))).then(() => {
      if (wid !== '764' && window.EWORLD_HISTORY && window.EWORLD_REGISTRY) {
        const entry = Object.values(window.EWORLD_REGISTRY).find(r => r.worldId === wid);
        const htl = entry && historyTimelineFor(entry.id);
        if (htl) {
          let curLen = 0;
          try { curLen = d.timeline ? (d.timeline.items({ EN, t: s => s }) || []).length : 0; } catch (_) {}
          if (window.EWORLD_HISTORY[entry.id].items.length > curLen) {
            return Object.assign({}, d, { timeline: htl });
          }
        }
      }
      return d;
    });
  }

  /* ---- แต่ละส่วนของการ์ด ---- */
  const section = (cls, title, side, body) =>
    `<section class="wcd-sec ${cls}"><h4>${esc(title)}${side ? `<span>${esc(side)}</span>` : ''}</h4>${body}</section>`;

  function seatsHTML(s) {
    const isPct = !!s.isPct;
    const rows = s.parties.map(p => {
      const rawSplit = p[4] == null ? '' : (typeof p[4] === 'string' ? p[4] : `(${p[3]}+${p[4]})`);
      const val = typeof p[4] === 'number' ? p[3] + p[4] : p[3];
      return { n: EN ? p[1] : p[0], c: p[2], v: val, split: rawSplit };
    }).filter(r => r.v > 0);
    if (!rows.length) return '';
    const sum = list => list.reduce((t, r) => t + r.v, 0);
    const total = sum(rows), top = rows.slice(0, s.top || 8), rest = rows.slice(s.top || 8);
    const restName = EN ? `${rest.length} other parties` : `อีก ${rest.length} พรรค`;
    const segs = rest.length ? top.concat({ n: restName, v: sum(rest) }) : top;
    const unit = isPct ? '%' : (EN ? (s.unitEn || 'seats') : (s.unit || 'ที่นั่ง'));
    const fmtV = v => isPct ? `${Number(v.toFixed(1))}%` : String(v);
    const side = s.side ? L(s, 'side') : isPct
      ? (EN ? `${rows.length} candidates / parties` : `${rows.length} ผู้สมัคร / พรรค`)
      : (EN ? `${total} ${unit} · ${rows.length} parties` : `${total} ${unit} · ${rows.length} พรรค`);

    let before = 0, gaps = 0;
    if (s.majority) { while (gaps < segs.length - 1 && before + segs[gaps].v < s.majority) before += segs[gaps++].v; }
    const left = s.majority ? `calc((100% - ${(segs.length - 1) * 2}px) * ${(s.majority / total).toFixed(5)} + ${gaps * 2}px)` : '';

    return section('wcd-seats', L(s, 't'), side,
      `<div class="wcd-barwrap">
        <div class="wcd-bar" role="img" aria-label="${esc(segs.map(r => r.n + ' ' + fmtV(r.v)).join(', '))}">` +
          segs.map(r => `<i class="${r.c ? 'wcd-c' : 'wcd-etc'}" style="flex-grow:${Math.max(0.1, r.v)};${r.c ? paint(r.c) : ''}" title="${esc(r.n)} ${fmtV(r.v)}${isPct ? '' : ' ' + unit}"></i>`).join('') +
        `</div>
        ${s.majority ? `<div class="wcd-maj" style="left:${left}"><span>${EN ? 'Majority' : 'เสียงข้างมาก'} ${s.majority}</span></div>` : ''}
      </div>
      <div class="wc-natgrid"${isPct || rows.length <= 3 ? ' style="grid-template-columns:1fr"' : ''}>` +
        top.map(r => `<div class="wc-natitem"><span class="sw wcd-c" style="${paint(r.c)}"></span><span class="nm" title="${esc(r.n)}">${esc(r.n)}</span><span class="val">${fmtV(r.v)}</span>${r.split ? `<span class="dl">${esc(r.split)}</span>` : ''}</div>`).join('') +
      `</div>` +
      (rest.length ? `<p class="wcd-rest"><b>${restName} ${fmtV(sum(rest))}${isPct ? '' : ' ' + unit}</b> ${rest.map(r => `<span>${esc(r.n)} ${fmtV(r.v)}</span>`).join(' · ')}</p>` : '') +
      (s.note ? `<p class="wcd-note">${esc(L(s, 'note'))}</p>` : ''));
  }

  function turnoutHTML(o) {
    const hasCounts = o.eligible > 0 && o.voted > 0;
    const rawPct = hasCounts ? (o.voted / o.eligible * 100) : Number(o.pct);
    if (isNaN(rawPct)) return '';
    const pct = hasCounts ? rawPct.toFixed(2) : Number(rawPct.toFixed(2));
    const desc = hasCounts
      ? (EN ? `<strong>${num(o.voted)}</strong> people voted<br>out of <strong>${num(o.eligible)}</strong> eligible` : `มาใช้สิทธิ <strong>${num(o.voted)}</strong> คน<br>จากผู้มีสิทธิ <strong>${num(o.eligible)}</strong> คน`)
      : (o.votes ? (EN ? `<strong>${num(o.votes)}</strong> valid votes counted` : `บัตรดีรวม <strong>${num(o.votes)}</strong> คะแนน`) : '') + (o.note ? `${o.votes ? '<br>' : ''}${esc(L(o, 'note'))}` : '');
    return section('wcd-turn', L(o, 't'), '',
      `<div class="wcd-turnrow"><b>${pct}%</b><p>${desc}</p></div>
      <div class="wcd-meter" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, rawPct))}%"></i></div>`);
  }

  function systemHTML(o) {
    return section('wcd-sys', L(o, 't'), L(o, 'sub'),
      (o.ballots ? `<div class="wcd-ballots">` + o.ballots.map(b =>
        `<div><h5>${esc(L(b, 't'))}</h5><b>${num(b.seats)}</b> ${EN ? 'seats' : 'ที่นั่ง'}<p>${esc(L(b, 'how'))}</p></div>`).join('') + `</div>` : '') +
      (o.facts ? `<dl class="wcd-facts">` + o.facts.map(f =>
        `<div><dt>${esc(L(f, 'k'))}</dt><dd>${esc(L(f, 'v'))}</dd></div>`).join('') + `</dl>` : ''));
  }

  function timelineHTML(o, items) {
    const votes = items.filter(x => x.kind !== 'event').length;
    const n = items.length, max = 80;   // แท่งเต็มความสูง = ใช้สิทธิ 80%
    const ticks = [0, 1, 2, 3, 4].map(i => Math.round(i * (n - 1) / 4)).filter((v, i, a) => a.indexOf(v) === i);
    return section('wcd-time', L(o, 't'), EN ? `${votes} elections` : `เลือกตั้ง ${votes} ครั้ง`,
      `<div class="wcd-strip" tabindex="0" role="slider" aria-label="${esc(L(o, 't'))}" aria-valuemin="1" aria-valuemax="${n}">` +
        items.map(x => {
          const bar = x.kind === 'vote'
            ? `<i class="${x.color ? 'wcd-c' : 'wcd-etc'}" style="height:${Math.min(100, x.pct / max * 100).toFixed(1)}%;${x.color ? paint(x.color) : ''}"></i>`
            : '<i></i>';
          return `<span class="it ${x.kind}" title="${esc(x.date + ' · ' + x.title)}">${bar}</span>`;
        }).join('') +
      `</div>
      <div class="wcd-axis" aria-hidden="true">` +
        ticks.map((i, k) => `<span class="${k === 0 ? 'first' : k === ticks.length - 1 ? 'last' : ''}" style="left:${((i + 0.5) / n * 100).toFixed(2)}%">${items[i].year}</span>`).join('') +
      `</div>
      <div class="wcd-read" aria-live="polite">
        <div class="wcd-step">
          <button type="button" data-step="-1" aria-label="${EN ? 'Earlier' : 'ก่อนหน้า'}">‹</button>
          <span></span>
          <button type="button" data-step="1" aria-label="${EN ? 'Later' : 'ถัดไป'}">›</button>
        </div>
        <div class="wcd-readtx">` +
          items.map(x => `<div><b>${x.color ? `<i class="wcd-c" style="${paint(x.color)}"></i>` : ''}${esc(x.title)}</b><p>${esc(x.sub)}</p>` +
            (x.href ? `<a href="${esc(x.href)}">${esc(x.hrefText)} ›</a>` : '') + `</div>`).join('') +
        `</div>
      </div>` +
      (o.legend ? `<p class="wcd-note">${esc(L(o, 'legend'))}</p>` : ''));
  }

  function bindTimeline(sec, items) {
    const strip = sec.querySelector('.wcd-strip'), date = sec.querySelector('.wcd-step span');
    const marks = strip.children, texts = sec.querySelector('.wcd-readtx').children, steps = sec.querySelectorAll('.wcd-step button');
    let cur = -1;
    function pick(i) {
      i = Math.max(0, Math.min(items.length - 1, i));
      if (i === cur) return;
      if (cur >= 0) [marks[cur], texts[cur]].forEach(e => e.classList.remove('on'));
      cur = i;
      [marks[i], texts[i]].forEach(e => e.classList.add('on'));
      date.textContent = items[i].date;
      strip.setAttribute('aria-valuenow', i + 1);
      strip.setAttribute('aria-valuetext', items[i].date + ' ' + items[i].title);
      steps[0].disabled = i === 0;
      steps[1].disabled = i === items.length - 1;
    }
    const at = e => { const r = strip.getBoundingClientRect(); return Math.floor((e.clientX - r.left) / r.width * items.length); };
    strip.addEventListener('pointerdown', e => {
      e.stopPropagation();                              // มือถือ: อย่าให้แผ่นล่างนึกว่ากำลังปัดแผ่น
      try { strip.setPointerCapture(e.pointerId); } catch (_) {}
      pick(at(e));
    });
    strip.addEventListener('pointermove', e => { if (e.buttons) pick(at(e)); });
    strip.addEventListener('keydown', e => {
      const to = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowRight: cur + 1, ArrowUp: cur + 1, Home: 0, End: items.length - 1 }[e.key];
      if (to == null) return;
      e.preventDefault();
      pick(to);
    });
    steps.forEach(b => { b.onclick = () => pick(cur + Number(b.dataset.step)); });
    pick(items.length - 1);
  }

  function sourcesHTML(d) {
    return section('wcd-src', EN ? 'Sources' : 'แหล่งที่มา', d.asOf ? (EN ? 'Checked ' : 'ตรวจเมื่อ ') + L(d, 'asOf') : '',
      `<ul>` + d.sources.map(s => `<li><a href="${esc(s.href)}"${/^https?:/.test(s.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(L(s, 't'))}</a></li>`).join('') + `</ul>`);
  }

  function mount(d, linksEl, bodyEl) {
    if (d.links) linksEl.innerHTML = d.links.map(l => `<a href="${esc(l.href)}">${icon(l.icon)}<span>${esc(L(l, 't'))}</span></a>`).join('');
    else linksEl.remove();

    let items = null;
    if (d.timeline) {
      try { items = d.timeline.items({ EN, t: s => (window.MDI18N ? window.MDI18N.t(s) : s) }); }
      catch (err) { console.warn('[world-card] timeline skipped:', err); }
    }
    bodyEl.innerHTML =
      (d.seats ? seatsHTML(d.seats) : '') +
      (d.turnout ? turnoutHTML(d.turnout) : '') +
      (d.system ? systemHTML(d.system) : '') +
      (items && items.length ? timelineHTML(d.timeline, items) : '') +
      (d.sources ? sourcesHTML(d) : '');
    const sec = bodyEl.querySelector('.wcd-time');
    if (sec) bindTimeline(sec, items);
  }

  /* ---- สร้างการ์ดละเอียดอัตโนมัติสำหรับทุกประเทศที่มีไฟล์ผลเลือกตั้ง (ครอบคลุม 166/166 ประเทศ) ---- */
  function fromElectionData(wid, entry, data, prof) {
    const isVotes = data.metric === 'votes';
    const isEV = data.metric === 'ev';
    const pm = data.partyMeta || {};
    const pTh = c => (pm[c] && pm[c].short) || c;
    const pEn = c => (pm[c] && (pm[c].en || pm[c].nameEn || pm[c].short)) || c;
    const pCol = c => (pm[c] && pm[c].color) || '#64748B';
    const standings = (data.standings || []).filter(s => (isVotes ? (s.pct || 0) : (s.total != null ? s.total : s.seats || 0)) > 0);
    const parties = standings.map(s => {
      const v = isVotes ? (s.pct || 0) : (s.total != null ? s.total : (s.seats || 0));
      if (!isVotes && !isEV && s.smd != null && s.pr != null) return [pTh(s.code), pEn(s.code), pCol(s.code), s.smd, s.pr];
      const extra = isVotes ? (s.votes ? `${(s.votes / 1e6 >= 1 ? (s.votes / 1e6).toFixed(2) + 'M' : num(s.votes))}` : null) : (s.pct != null ? `${s.pct}%` : null);
      return extra ? [pTh(s.code), pEn(s.code), pCol(s.code), v, extra] : [pTh(s.code), pEn(s.code), pCol(s.code), v];
    });
    const links = (entry.years && entry.years.length > 1) ? entry.years.slice(0, 4).map((y, i) => ({
      icon: i === 0 ? 'map' : 'clock',
      t: y.label + (y.subTh ? '' : ''),
      tEn: y.label,
      href: `index.html?country=${entry.id}&cy=${y.id}`
    })) : null;
    const diffTh = data.turnout != null ? Math.round((Number(data.turnout) - 71.42) * 10) / 10 : null;
    const cmpTh = diffTh == null ? '' : (diffTh >= 0 ? `สูงกว่าไทย +${diffTh} จุด (ไทย 71.42%)` : `ต่ำกว่าไทย ${Math.abs(diffTh)} จุด (ไทย 71.42%)`);
    const cmpEn = diffTh == null ? '' : (diffTh >= 0 ? `+${diffTh} pts above Thailand (71.42%)` : `${Math.abs(diffTh)} pts below Thailand (71.42%)`);
    const facts = [];
    if (data.systemTh || data.systemEn) facts.push({ k: 'ระบบเลือกตั้ง', kEn: 'Electoral system', v: data.systemTh || data.systemEn, vEn: data.systemEn || data.systemTh });
    if (data.dateTh || data.dateEn) facts.push({ k: 'วันเลือกตั้ง', kEn: 'Election date', v: data.dateTh || data.dateEn, vEn: data.dateEn || data.dateTh });
    if (data.totalSeats && !isVotes) facts.push({ k: isEV ? 'คณะผู้เลือกตั้ง' : 'ขนาดสภา / เกณฑ์ชนะ', kEn: isEV ? 'Electoral College' : 'Chamber & majority', v: `${num(data.totalSeats)} ${isEV ? 'EV' : (data.seatUnitTh || 'ที่นั่ง')}${data.majority ? ` · เกณฑ์ข้างมาก ${num(data.majority)}` : ''}`, vEn: `${num(data.totalSeats)} ${isEV ? 'EV' : (data.seatUnitEn || 'seats')}${data.majority ? ` · Majority ${num(data.majority)}` : ''}` });
    if (prof && prof.legislature) facts.push({ k: 'โครงสร้างรัฐสภา', kEn: 'Legislature', v: prof.legislature, vEn: prof.legislatureEn || prof.legislature });
    const out = {
      asOf: 'อัปเดต ' + data.year, asOfEn: 'Year ' + data.year,
      links,
      seats: parties.length ? {
        t: data.titleTh || `${entry.nameTh} ${data.year}`, tEn: data.titleEn || `${entry.nameEn} ${data.year}`,
        majority: (!isVotes && data.majority) ? data.majority : null,
        isPct: isVotes, unit: isEV ? 'EV' : (data.seatUnitTh || 'ที่นั่ง'), unitEn: isEV ? 'EV' : (data.seatUnitEn || 'seats'),
        top: 8, parties,
        note: data.noteTh || '', noteEn: data.noteEn || data.noteTh || ''
      } : null,
      turnout: data.turnout != null ? {
        t: `ผู้มาใช้สิทธิ (${data.year})`, tEn: `Turnout (${data.year})`,
        pct: Number(data.turnout), votes: data.totalVotes || 0,
        note: cmpTh, noteEn: cmpEn
      } : null,
      system: facts.length ? {
        t: 'กติกาและระบบเลือกตั้ง', tEn: 'Electoral rules & system',
        sub: data.type === 'presidential' ? 'เลือกตั้งประธานาธิบดี' : 'เลือกตั้งสมาชิกรัฐสภา',
        subEn: data.type === 'presidential' ? 'Presidential' : 'Parliamentary',
        facts
      } : null,
      timeline: historyTimelineFor(entry.id),
      sources: data.sourceUrl ? [{ t: data.sourceLabelTh || 'แหล่งข้อมูลผลเลือกตั้ง', tEn: data.sourceLabelEn || 'Official election source', href: data.sourceUrl }] : null
    };
    return out;
  }

  /* ---- สร้างการ์ดละเอียดอัตโนมัติสำหรับประเทศระบอบพิเศษ/พรรคเดียว/กองทัพ (29 ประเทศใน regimes.js) ---- */
  const REGIME_META = {
    one_party: { th: 'พรรคเดียว', en: 'One-party state', c1: '#EF4444', c2: '#D97706' },
    military: { th: 'กองทัพคุมอำนาจ', en: 'Military in power', c1: '#8A9452', c2: '#D97706' },
    monarchy: { th: 'สมบูรณาญาสิทธิ์', en: 'Ruling monarchy', c1: '#B45309', c2: '#D97706' },
    theocracy: { th: 'รัฐศาสนา', en: 'Theocracy', c1: '#7E22CE', c2: '#A855F7' },
    transition: { th: 'เปลี่ยนผ่าน/สงคราม', en: 'Transition or war', c1: '#A81982', c2: '#D946EF' }
  };
  function fromRegime(wid, entry, prof) {
    const m = window.EWORLD_REGIME && window.EWORLD_REGIME.meta && window.EWORLD_REGIME.meta(entry.id);
    if (!m) return null;
    const rm = REGIME_META[m.regime] || REGIME_META.one_party;
    const cols = [rm.c1, '#64748B', '#F59E0B', '#94A3B8'];
    const seats = m.seats ? {
      t: m.seats.th, tEn: m.seats.en, top: 6,
      parties: m.seats.parts.map((pt, i) => [pt[1], pt[2], pt[0] === 1 ? rm.c1 : pt[0] === 2 ? rm.c2 : cols[i % cols.length], pt[3]]),
      note: m.seats.asTh || '', noteEn: m.seats.asEn || ''
    } : null;
    const facts = [];
    if (m.tagTh) facts.push({ k: 'สถานะการเลือกตั้ง', kEn: 'Electoral status', v: m.tagTh, vEn: m.tagEn || m.tagTh });
    facts.push(
      { k: 'เหตุผลที่ไม่มีผลเลือกตั้งรายจังหวัด', kEn: 'Why no competitive map', v: m.whyTh, vEn: m.whyEn },
      { k: 'เขตการปกครองบนแผนที่', kEn: 'Mapped subdivisions', v: `${m.n} ${m.unitTh}`, vEn: `${m.n} ${m.unitEn}` }
    );
    if (m.borderTh) facts.push({ k: 'หมายเหตุเขตแดน', kEn: 'Map note', v: m.borderTh, vEn: m.borderEn || m.borderTh });
    return {
      asOf: '2026–2027', asOfEn: '2026–2027',
      seats,
      system: { t: 'โครงสร้างอำนาจและการปกครอง', tEn: 'Power structure & governance', sub: rm.th, subEn: rm.en, facts },
      sources: (m.src || []).map(s => ({ t: s[0], tEn: s[1], href: s[2] }))
    };
  }

  window.EWORLD_CARD = { load, mount, ensureCss: () => cssReady, fromElectionData, fromRegime };
})();
