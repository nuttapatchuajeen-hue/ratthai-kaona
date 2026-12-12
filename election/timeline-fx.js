/* ===== timeline-fx.js — ลูกเล่นครบชุดสำหรับหน้าไทม์ไลน์ประวัติการเลือกตั้ง =====
   1. เส้นไทม์ไลน์เรืองแสงตาม Scroll + จุดปีเต้นเรืองแสง + แถบข้ามยุคด้านข้าง
   2. การ์ด 3D Tilt + แสง Spotlight ตามเมาส์ + แถบที่นั่งอนิเมชัน + Hover ไฮไลต์พรรค
   3. รูปนายกฯ (leaders/ & photos/) + โลโก้พรรค (logos/) + Lightbox ขยายรูป
   4. ตัวกรองยุค/ประเภท/พรรค + ค้นหา + โหมดเทียบ 2 การเลือกตั้งข้างกัน
   5. โหมดทัวร์ประวัติศาสตร์อัตโนมัติ + พื้นหลัง Ambient Glow เปลี่ยนสีตามยุค/พรรค */
(function () {
  var TL = window.TL || [];
  var PC = window.TL_PARTY || {};
  if (!TL.length) return;

  var colOf = function (n) { return PC[n] || '#94A3AE'; };
  var elections = TL.filter(function (o) { return !o.type; });
  var nCoup = TL.filter(function (o) { return o.type === 'event'; }).length;
  var nDash = elections.filter(function (o) { return o.dash; }).length;

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- 1. แผนที่ยุคสมัย (5 ยุค) ---- */
  var ERAS = [
    { id: 'founding',   label: 'ยุคก่อร่าง',       range: '2476–2489', min: 2476, max: 2489, color: '#64748B' },
    { id: 'coups',      label: 'สลับรัฐประหาร',     range: '2490–2516', min: 2490, max: 2516, color: '#B25A5A' },
    { id: 'multiparty', label: 'หลายพรรค/ครึ่งใบ',   range: '2518–2538', min: 2518, max: 2538, color: '#27AAE1' },
    { id: 'const40',    label: 'รธน. 40–50',       range: '2539–2557', min: 2539, max: 2557, color: '#E30613' },
    { id: 'modern',     label: 'ร่วมสมัย',          range: '2562–2569', min: 2562, max: 2599, color: '#FF6A13' }
  ];
  function beOf(o) { return o.be || (o.ce + 543); }
  function eraOf(o) {
    var y = beOf(o);
    for (var i = 0; i < ERAS.length; i++) {
      if (y >= ERAS[i].min && y <= ERAS[i].max) return ERAS[i];
    }
    return ERAS[ERAS.length - 1];
  }

  /* ---- 2. แผนที่โลโก้พรรค + ตัวย่อ + รูปนายกรัฐมนตรี (อ้างอิงไฟล์ที่มีอยู่จริงในโปรเจกต์) ---- */
  var PARTY_LOGO = {
    'ประชาธิปัตย์': 'DEM.png',
    'เพื่อไทย': 'PT.png',
    'ภูมิใจไทย': 'BJT.png',
    'ก้าวไกล': 'MFP.png',
    'อนาคตใหม่': 'FFP.png',
    'ประชาชน': 'PPC.png',
    'พลังประชารัฐ': 'PPR.png',
    'รวมไทยสร้างชาติ': 'UTN.png',
    'กล้าธรรม': 'KLT2.png',
    'ไทยสร้างไทย': 'TST.png',
    'ชาติไทย': 'X04.png',
    'ชาติไทยพัฒนา': 'CTP.png',
    'ชาติพัฒนา': 'X05.png',
    'ชาติพัฒนากล้า': 'CPN.png',
    'ความหวังใหม่': 'X03.png',
    'เสรีธรรม': 'X41.png',
    'มหาชน': 'X32.png'
  };
  var PARTY_ABBR = {
    'ประชาธิปัตย์': 'ปชป.', 'เพื่อไทย': 'พท.', 'ไทยรักไทย': 'ทรท.', 'พลังประชาชน': 'พปช.',
    'ภูมิใจไทย': 'ภท.', 'ก้าวไกล': 'กก.', 'อนาคตใหม่': 'อนค.', 'ประชาชน': 'ปชน.',
    'พลังประชารัฐ': 'พปชร.', 'รวมไทยสร้างชาติ': 'รทสช.', 'กล้าธรรม': 'กธ.',
    'ชาติไทย': 'ชท.', 'ชาติไทยพัฒนา': 'ชทพ.', 'ชาติพัฒนา': 'ชพ.', 'ความหวังใหม่': 'ควม.',
    'กิจสังคม': 'กส.', 'สามัคคีธรรม': 'สธ.', 'เสรีมนังคศิลา': 'สม.', 'สหประชาไทย': 'สท.',
    'สหภูมิ': 'สภ.', 'พลังธรรม': 'พธ.', 'ประชากรไทย': 'ปชท.', 'อิสระ': 'อิสระ'
  };
  var PM_PHOTO_RULES = [
    ['พิบูลสงคราม', 'leaders/แปลก พิบูลสงคราม.jpg'],
    ['ควง อภัยวงศ์', 'leaders/ควง อภัยวงศ์.jpg'],
    ['ถนอม กิตติขจร', 'leaders/ถนอม กิตติขจร.jpg'],
    ['คึกฤทธิ์ ปราโมช', 'leaders/หม่อมราชวงศ์คึกฤทธิ์ ปราโมช.jpg'],
    ['เสนีย์ ปราโมช', 'leaders/หม่อมราชวงศ์เสนีย์ ปราโมช.jpg'],
    ['เกรียงศักดิ์ ชมะนันทน์', 'photos/เกรียงศักดิ์__ชมะนันทน์.jpg'],
    ['ชาติชาย ชุณหะวัณ', 'leaders/ชาติชาย ชุณหะวัณ.jpg'],
    ['ชวน หลีกภัย', 'leaders/ชวน หลีกภัย.jpg'],
    ['บรรหาร ศิลปอาชา', 'leaders/บรรหาร ศิลปอาชา.jpg'],
    ['ชวลิต ยงใจยุทธ', 'leaders/ชวลิต ยงใจยุทธ.jpg'],
    ['ทักษิณ ชินวัตร', 'leaders/ทักษิณ ชินวัตร.jpg'],
    ['สมัคร สุนทรเวช', 'leaders/สมัคร สุนทรเวช.jpg'],
    ['ยิ่งลักษณ์ ชินวัตร', 'leaders/ยิ่งลักษณ์ ชินวัตร.jpg'],
    ['ประยุทธ์ จันทร์โอชา', 'leaders/ประยุทธ์ จันทร์โอชา.jpg'],
    ['อนุทิน ชาญวีรกูล', 'leaders/อนุทิน ชาญวีรกูล.jpg']
  ];

  function pmPhotoOf(pmName) {
    if (!pmName) return null;
    for (var i = 0; i < PM_PHOTO_RULES.length; i++) {
      if (pmName.indexOf(PM_PHOTO_RULES[i][0]) >= 0) return PM_PHOTO_RULES[i][1];
    }
    return null;
  }
  function pmInitialOf(pmName) {
    if (!pmName) return '?';
    var cleaned = pmName.replace(/^(พล\.อ\.|พล\.ท\.|จอมพล|ม\.ร\.ว\.|พระยา|นาย|นาง|นางสาว)\s*/g, '').trim();
    return cleaned.charAt(0) || pmName.charAt(0);
  }
  function chipInk(hex) {
    var m = /^#?([0-9a-fA-F]{6})$/.exec(hex || '');
    if (!m) return '#fff';
    var n = parseInt(m[1], 16);
    return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) > 155 ? '#0A1822' : '#fff';
  }
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function partyBadgeHtml(name, color, seats, pctTxt) {
    var file = PARTY_LOGO[name];
    var abbr = PARTY_ABBR[name] || (name ? name.slice(0, 2) : '');
    if (file) {
      var imgUrl = 'logos/' + encodeURIComponent(file);
      var subTxt = seats ? (seats + ' ที่นั่ง' + (pctTxt ? ' (' + pctTxt + ')' : '')) : 'พรรคการเมืองไทย';
      return '<span class="plogo-badge has-img" title="' + escHtml(name) + '" '
        + 'data-preview-img="' + imgUrl + '" data-preview-mode="logo" '
        + 'data-preview-color="' + escHtml(color) + '" data-preview-tag="PARTY" '
        + 'data-preview-title="พรรค' + escHtml(name) + '" data-preview-sub="' + escHtml(subTxt) + '">'
        + '<img src="' + imgUrl + '" alt="' + escHtml(name) + '" loading="lazy" '
        + 'onerror="this.parentNode.classList.remove(\'has-img\');this.parentNode.removeAttribute(\'data-preview-img\');this.parentNode.style.background=\'' + color + '\';this.parentNode.style.color=\'' + chipInk(color) + '\';this.outerHTML=\'<b class=pab>' + escHtml(abbr) + '</b>\'">'
        + '</span>';
    }
    return '<span class="plogo-badge" style="background:' + color + ';color:' + chipInk(color) + '" title="' + escHtml(name) + '">'
      + '<b class="pab">' + escHtml(abbr) + '</b></span>';
  }

  function pmAvatarHtml(pmName, pmParty, beYear) {
    var col = pmParty ? colOf(pmParty) : '#8FA9BD';
    var photo = pmPhotoOf(pmName);
    var init = pmInitialOf(pmName);
    if (photo) {
      var safeSrc = encodeURI(photo);
      var subStr = (pmParty ? 'พรรค' + pmParty + ' · ' : '') + 'เลือกตั้ง พ.ศ. ' + beYear;
      return '<span class="pm-avatar" style="--pmc:' + col + '" role="button" tabindex="0" '
        + 'data-pm-src="' + escHtml(safeSrc) + '" data-pm-name="' + escHtml(pmName) + '" '
        + 'data-pm-sub="' + escHtml(subStr) + '" '
        + 'data-pm-col="' + col + '" title="คลิกเพื่อดูรูป ' + escHtml(pmName) + '" '
        + 'data-preview-img="' + escHtml(safeSrc) + '" data-preview-mode="portrait" '
        + 'data-preview-color="' + escHtml(col) + '" data-preview-tag="พ.ศ. ' + escHtml(beYear) + '" '
        + 'data-preview-title="' + escHtml(pmName) + '" data-preview-sub="' + escHtml(subStr) + '">'
        + '<img src="' + safeSrc + '" alt="' + escHtml(pmName) + '" loading="lazy" '
        + 'onerror="this.parentNode.classList.add(\'is-mono\');this.parentNode.removeAttribute(\'data-preview-img\');this.outerHTML=\'' + escHtml(init) + '\'">'
        + '</span>';
    }
    return '<span class="pm-avatar is-mono" style="--pmc:' + col + '" title="' + escHtml(pmName) + '">' + escHtml(init) + '</span>';
  }

  /* ---- 3. สถิติด้านบน + แถบภาพรวมข้ามยุค ---- */
  function countUp(el, target) {
    if (!el) return;
    var t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
    setTimeout(function () { el.textContent = target; }, 1000);
  }
  countUp(document.getElementById('st-count'), elections.length);
  countUp(document.getElementById('st-coup'), nCoup);
  countUp(document.getElementById('st-dash'), nDash);

  var maxWin = 0;
  elections.forEach(function (o) {
    var w = o.parties && o.parties[0] ? o.parties[0][1] : o.seats;
    if (o.tag !== 'void' && w > maxWin) maxWin = w;
  });
  var ov = document.getElementById('ovscroll');
  if (ov) {
    ov.innerHTML = '';
    elections.forEach(function (o) {
      var b = document.createElement('button');
      b.className = 'ovcol' + (o.tag === 'void' ? ' void' : '');
      b.title = 'เลือกตั้ง ' + o.be + (o.win ? ' · ' + o.win + ' ' + o.parties[0][1] + ' ที่นั่ง' : '');
      var val = o.tag === 'void' ? 30 : (o.parties && o.parties[0] ? o.parties[0][1] : o.seats);
      var h = 24 + Math.round(val / (maxWin || 1) * 76);
      var c = o.tag === 'void' ? 'var(--line-2)' : (o.win ? colOf(o.win) : '#94A3AE');
      var ovPhoto = o.pm ? pmPhotoOf(o.pm) : null;
      var ovLogo = (o.win && PARTY_LOGO[o.win]) ? ('logos/' + encodeURIComponent(PARTY_LOGO[o.win])) : null;
      if (ovPhoto || ovLogo) {
        b.setAttribute('data-preview-img', ovPhoto ? encodeURI(ovPhoto) : ovLogo);
        b.setAttribute('data-preview-mode', ovPhoto ? 'portrait' : 'logo');
        if (o.win && o.tag !== 'void') b.setAttribute('data-preview-color', colOf(o.win));
        b.setAttribute('data-preview-tag', 'พ.ศ. ' + o.be);
        b.setAttribute('data-preview-title', o.win ? (o.win + ' · ' + o.parties[0][1] + ' ที่นั่ง') : ('เลือกตั้ง พ.ศ. ' + o.be));
        b.setAttribute('data-preview-sub', o.pm ? ('นายกฯ ' + o.pm) : o.date);
      }
      b.innerHTML = '<div class="obar" style="height:' + h + 'px;background:' + c + '"></div><span class="oy">' + o.be + '</span>';
      b.addEventListener('click', function () { jumpToElection(o.s); });
      ov.appendChild(b);
    });
    function ovToEnd() {
      var sb = ov.style.scrollBehavior;
      ov.style.scrollBehavior = 'auto';
      ov.scrollLeft = ov.scrollWidth;
      ov.style.scrollBehavior = sb;
    }
    ovToEnd();
    window.addEventListener('load', function () { if (ov.scrollLeft < 1) ovToEnd(); });
  }
  var ovlgd = document.getElementById('ovlgd');
  if (ovlgd) {
    ovlgd.innerHTML =
      '<span><i style="background:#27AAE1"></i>ประชาธิปัตย์</span>'
      + '<span><i style="background:#E30613"></i>ไทยรักไทย/เพื่อไทย</span>'
      + '<span><i style="background:#FF6A13"></i>ก้าวไกล/ประชาชน</span>'
      + '<span><i style="background:#E90080"></i>ชาติไทย</span>'
      + '<span><i style="background:#0E2F6B"></i>ภูมิใจไทย</span>'
      + '<span><i style="background:#94A3AE"></i>ไม่มีพรรค/อิสระ</span>';
  }

  /* ---- 4. State หลักของไทม์ไลน์ + DOM Containers ---- */
  var host = document.getElementById('tl');
  var state = {
    asc: true,
    era: 'all',
    kind: 'all',
    winner: 'all',
    q: '',
    ambient: !reducedMotion,
    compare: [] // array of item.s (max 2)
  };
  var rowObserver = null;
  var activeRowEl = null;

  /* 4A. ใส่ Ambient Glow layer ลงใน body */
  var ambEl = document.createElement('div');
  ambEl.className = 'tl-ambient';
  ambEl.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(ambEl, document.body.firstChild);

  /* 4B. ใส่ Floating Scrubber ด้านขวา */
  var scrubEl = document.createElement('aside');
  scrubEl.className = 'tl-scrubber';
  scrubEl.setAttribute('aria-label', 'แถบข้ามยุคไทม์ไลน์');
  scrubEl.innerHTML =
    '<div class="tl-sc-yr" id="tl-sc-yr">2476</div>'
    + '<div class="tl-sc-bar"><i id="tl-sc-prog"></i></div>'
    + '<div class="tl-sc-dots">'
    + ERAS.map(function (er) {
        return '<button class="tl-sc-dot" type="button" data-era="' + er.id + '" style="--dc:' + er.color + '" aria-label="' + er.label + '">'
          + '<span class="sc-tip">' + er.label + ' (' + er.range + ')</span></button>';
      }).join('')
    + '</div>'
    + '<button class="tl-sc-nav" type="button" id="tl-sc-top" title="ขึ้นต้นไทม์ไลน์">▲</button>'
    + '<button class="tl-sc-nav" type="button" id="tl-sc-bot" title="ลงท้ายไทม์ไลน์">▼</button>';
  document.body.appendChild(scrubEl);

  /* 4C. ใส่ Lightbox ซูมรูปนายกฯ */
  var lbEl = document.createElement('div');
  lbEl.className = 'pm-lightbox';
  lbEl.innerHTML =
    '<div class="pm-lb-card">'
    + '<button class="pm-lb-x" type="button" aria-label="ปิด">✕</button>'
    + '<img class="pm-lb-img" id="pm-lb-img" src="" alt="">'
    + '<div class="pm-lb-name" id="pm-lb-name"></div>'
    + '<div class="pm-lb-sub" id="pm-lb-sub"></div>'
    + '</div>';
  document.body.appendChild(lbEl);
  function openPmLightbox(src, name, sub, col) {
    var img = document.getElementById('pm-lb-img');
    img.src = src; img.alt = name;
    img.style.setProperty('--pmc', col || 'var(--orange)');
    document.getElementById('pm-lb-name').textContent = name;
    document.getElementById('pm-lb-sub').textContent = sub;
    lbEl.classList.add('open');
  }
  function closePmLightbox() { lbEl.classList.remove('open'); }
  lbEl.addEventListener('click', function (e) {
    if (e.target === lbEl || e.target.closest('.pm-lb-x')) closePmLightbox();
  });

  /* 4D. ใส่ Floating Compare Tray + Modal */
  var cmpTray = document.createElement('div');
  cmpTray.className = 'tl-cmptray';
  cmpTray.setAttribute('aria-live', 'polite');
  document.body.appendChild(cmpTray);

  var cmpModal = document.createElement('div');
  cmpModal.className = 'tl-cmpmodal';
  cmpModal.innerHTML = '<div class="cmp-box" id="cmp-box"></div>';
  document.body.appendChild(cmpModal);
  cmpModal.addEventListener('click', function (e) {
    var av = e.target.closest('.pm-avatar[data-pm-src]');
    if (av) {
      openPmLightbox(
        av.getAttribute('data-pm-src'),
        av.getAttribute('data-pm-name'),
        av.getAttribute('data-pm-sub'),
        av.getAttribute('data-pm-col')
      );
      return;
    }
    if (e.target === cmpModal || e.target.closest('.cmp-close')) closeCompareModal();
  });

  /* 4E. ใส่ Auto-Tour Floating HUD */
  var tourHud = document.createElement('div');
  tourHud.className = 'tl-tourhud';
  tourHud.innerHTML =
    '<div class="th-top">'
    + '<span class="th-badge" id="th-badge">พ.ศ. 2476</span>'
    + '<div class="th-info"><div class="th-title" id="th-title"></div><div class="th-sub" id="th-sub"></div></div>'
    + '<div class="th-ctrls">'
    + '<button class="th-btn" type="button" id="th-prev" title="ก่อนหน้า">⏮</button>'
    + '<button class="th-btn primary" type="button" id="th-play" title="หยุด/เล่นต่อ">⏸</button>'
    + '<button class="th-btn" type="button" id="th-next" title="ถัดไป">⏭</button>'
    + '<button class="th-btn spd" type="button" id="th-spd" title="เปลี่ยนความเร็ว">1x</button>'
    + '<button class="th-btn" type="button" id="th-close" title="ปิดทัวร์">✕</button>'
    + '</div></div>'
    + '<div class="th-prog"><i id="th-prog-i"></i></div>';
  document.body.appendChild(tourHud);

  /* ---- 5. สร้าง Toolbar (ค้นหา + ยุค + ประเภท + พรรค + เรียง + ทัวร์ + เทียบด่วน) ---- */
  var winSet = {};
  elections.forEach(function (o) { if (o.win) winSet[o.win] = (winSet[o.win] || 0) + 1; });
  var winners = Object.keys(winSet).sort(function (a, b) { return winSet[b] - winSet[a]; });

  var toolsEl = document.getElementById('tl-toolbar');
  if (toolsEl) {
    toolsEl.innerHTML =
      '<div class="tl-trow">'
      + '<div class="tl-search">'
      + '<input type="text" id="tl-q" placeholder="ค้นหาปี พ.ศ., นายกฯ, พรรค หรือเหตุการณ์ (เช่น ทักษิณ, 2548, พฤษภาทมิฬ)..." autocomplete="off">'
      + '<button class="tl-sclr" id="tl-q-clr" type="button" aria-label="ล้างคำค้น">×</button>'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
      + '</div>'
      + '<select class="tl-sel" id="tl-kind" aria-label="กรองตามประเภท">'
      + '<option value="all">ทุกประเภท</option>'
      + '<option value="election">เฉพาะการเลือกตั้ง</option>'
      + '<option value="event">เฉพาะรัฐประหาร/เหตุการณ์</option>'
      + '<option value="dash">เฉพาะที่มีแดชบอร์ดเต็ม</option>'
      + '<option value="void">เฉพาะเลือกตั้งโมฆะ</option>'
      + '</select>'
      + '<select class="tl-sel" id="tl-winner" aria-label="กรองตามพรรคที่ชนะ">'
      + '<option value="all">พรรคที่ชนะ: ทั้งหมด</option>'
      + winners.map(function (w) { return '<option value="' + escHtml(w) + '">' + escHtml(w) + ' (' + winSet[w] + ' ครั้ง)</option>'; }).join('')
      + '</select>'
      + '<button class="sortbtn" id="sortbtn" type="button" aria-label="สลับลำดับการเรียง">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4v16M7 4 4 7M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/></svg>'
      + '<span id="sortlabel">เก่า → ใหม่</span>'
      + '</button>'
      + '<button class="tl-tourbtn" id="tl-tour-start" type="button">'
      + '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg><span>ทัวร์ประวัติศาสตร์</span>'
      + '</button>'
      + '<button class="tl-cmp-preset" id="tl-cmp-quick" type="button" title="ลองเทียบ 2566 กับ 2569 ทันที">⚖ เทียบ 2566 vs 2569</button>'
      + '</div>'
      + '<div class="tl-eras" id="tl-eras">'
      + '<button class="tl-erapill is-on" type="button" data-era="all">ทุกยุค (2476–2569)</button>'
      + ERAS.map(function (er) {
          return '<button class="tl-erapill" type="button" data-era="' + er.id + '">' + er.label + ' (' + er.range + ')</button>';
        }).join('')
      + '<button class="tl-reset" id="tl-reset" type="button">↺ ล้างตัวกรอง</button>'
      + '</div>'
      + '<div class="tl-meta-row">'
      + '<span class="tl-count" id="tlcount"></span>'
      + '<button class="tl-amb-toggle' + (state.ambient ? '' : ' is-off') + '" id="tl-amb-btn" type="button" title="เปิด/ปิดแสงพื้นหลังเปลี่ยนสีตามยุค">'
      + '<i class="tl-amb-dot"></i><span>แสงบรรยากาศตามยุค: ' + (state.ambient ? 'เปิด' : 'ปิด') + '</span></button>'
      + '</div>';
  }

  /* ---- 6. กรองและเรนเดอร์ไทม์ไลน์ ---- */
  function matchFilter(o) {
    if (state.era !== 'all' && eraOf(o).id !== state.era) return false;
    if (state.kind === 'election' && o.type === 'event') return false;
    if (state.kind === 'event' && o.type !== 'event') return false;
    if (state.kind === 'dash' && !o.dash) return false;
    if (state.kind === 'void' && o.tag !== 'void') return false;
    if (state.winner !== 'all' && (o.type === 'event' || o.win !== state.winner)) return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      var hay = [
        o.be, o.ce, o.date, o.sys, o.win, o.pm, o.pmp, o.note, o.title, o.desc,
        (o.parties || []).map(function (p) { return p[0]; }).join(' ')
      ].join(' ').toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }

  function hasActiveFilter() {
    return state.era !== 'all' || state.kind !== 'all' || state.winner !== 'all' || !!state.q;
  }

  var DASH_PREVIEW = {
    'index.html':      { img: '../hub/images/showcase/map-crop.jpg',   sub: 'แผนที่ผลคะแนน ส.ส. รายเขตทั้ง 77 จังหวัด' },
    'parliament.html': { img: '../hub/images/showcase/parliament.jpg', sub: 'ผังที่นั่งรัฐสภาแยกตามพรรคการเมือง' }
  };
  function dbtn(page, label, y, d) {
    var pv = DASH_PREVIEW[page];
    var pAttrs = pv
      ? ' data-preview-img="' + pv.img + '" data-preview-accent="orange" data-preview-tag="พ.ศ. ' + y + '" data-preview-title="' + escHtml(label) + ' · พ.ศ. ' + y + '" data-preview-sub="' + escHtml(pv.sub) + '"'
      : '';
    return '<a class="dashbtn" href="' + page + '?y=' + y + '"' + pAttrs + '>'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="' + d + '"/></svg>' + label + '</a>';
  }

  function elRow(o) {
    var wc = o.tag === 'void' ? '#8A97A3' : (o.win ? colOf(o.win) : '#94A3AE');
    var era = eraOf(o);
    var row = document.createElement('div');
    row.className = 'tlrow';
    row.setAttribute('data-s', o.s);
    row.setAttribute('data-be', o.be);
    row.setAttribute('data-era', era.id);
    row.setAttribute('data-col', wc);
    row.setAttribute('data-title', 'เลือกตั้ง พ.ศ. ' + o.be + (o.win ? ' · ' + o.win : ''));
    row.setAttribute('data-sub', o.pm ? 'นายกฯ: ' + o.pm : (o.tag === 'void' ? 'การเลือกตั้งเป็นโมฆะ' : o.date));

    var seatsTotal = o.seats || 1, shown = 0, segs = '', lgd = '';
    (o.parties || []).forEach(function (p, i) {
      var c = colOf(p[0]); shown += p[1];
      var pct = (p[1] / seatsTotal * 100);
      var pctTxt = pct.toFixed(1) + '%';
      segs += '<div class="seg" data-party="' + escHtml(p[0]) + '" data-seats="' + p[1] + '" data-pct="' + pctTxt + '" '
        + 'style="width:' + pct + '%;background:' + c + ';--sd:' + (i * 55) + 'ms"></div>';
      var pLogo = PARTY_LOGO[p[0]];
      var pLgdAttr = pLogo
        ? ' data-preview-img="logos/' + encodeURIComponent(pLogo) + '" data-preview-mode="logo" data-preview-color="' + escHtml(c) + '" data-preview-tag="พ.ศ. ' + o.be + '" data-preview-title="พรรค' + escHtml(p[0]) + '" data-preview-sub="' + p[1] + ' ที่นั่ง (' + pctTxt + ')"'
        : '';
      lgd += '<span data-party="' + escHtml(p[0]) + '"' + pLgdAttr + '><i style="background:' + c + '"></i>' + escHtml(p[0]) + ' <b>' + p[1] + '</b></span>';
    });
    var rest = seatsTotal - shown;
    if (rest > 0 && o.parties && o.parties.length) {
      var rpct = (rest / seatsTotal * 100);
      segs += '<div class="seg" data-party="อื่น ๆ" data-seats="' + rest + '" data-pct="' + rpct.toFixed(1) + '%" '
        + 'style="width:' + rpct + '%;background:#B9AFA4;--sd:' + ((o.parties.length) * 55) + 'ms"></div>';
      lgd += '<span data-party="อื่น ๆ"><i style="background:#B9AFA4"></i>อื่น ๆ <b>' + rest + '</b></span>';
    }

    var winPct = (o.parties && o.parties[0]) ? (o.parties[0][1] / seatsTotal * 100).toFixed(1) + '%' : '';
    var winBlock = o.tag === 'void'
      ? '<div class="winline"><span class="voidbadge"><svg class="mdico"><use href="#i-triangle-alert"></use></svg> การเลือกตั้งเป็นโมฆะ</span></div>'
      : (o.win
        ? '<div class="winline">' + partyBadgeHtml(o.win, wc, o.parties[0][1], winPct)
          + '<span class="wl">ที่นั่งมากสุด</span><span class="wn">' + escHtml(o.win) + '</span>'
          + '<span class="ws">' + o.parties[0][1] + '<em> ที่นั่ง</em></span></div>'
        : '<div class="winline">' + partyBadgeHtml('อิสระ', '#94A3AE')
          + '<span class="wn">ยังไม่มีพรรคการเมือง</span><span class="wl">— ผู้สมัครลงอิสระ</span></div>');

    var bar = o.parties && o.parties.length
      ? '<div class="pbar"><div class="pbar-tip"></div><div class="pbar-inner">' + segs + '</div></div><div class="plgd">' + lgd + '</div>'
      : '';

    var picked = state.compare.indexOf(o.s) >= 0;
    var cmpBtn = o.tag === 'void' ? ''
      : '<button class="card-cmp' + (picked ? ' is-picked' : '') + '" type="button" data-cmp="' + o.s + '">'
        + (picked ? '✓ เลือกเทียบแล้ว' : '+ เทียบ') + '</button>';

    var pm = o.pm
      ? '<div class="pmline">'
        + (o.tag === 'void' ? '<span class="sw" style="background:#94A3AE"></span>' : pmAvatarHtml(o.pm, o.pmp, o.be))
        + '<div class="pm-meta"><span class="pl">นายกรัฐมนตรีที่ได้</span><span class="pn">' + escHtml(o.pm) + '</span></div>'
        + cmpBtn
        + '</div>'
      : '';

    var dash = o.dash ? '<div class="dashrow">'
      + dbtn('index.html', 'รายเขต/แผนที่', o.dash, 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z')
      + dbtn('partylist.html', 'บัญชีรายชื่อ', o.dash, 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01')
      + dbtn('standings.html', 'คะแนนพรรค', o.dash, 'M3 3v18h18M7 13v4M12 9v8M17 11v6')
      + dbtn('parliament.html', 'รัฐสภา', o.dash, 'M4 19a8 8 0 0 1 16 0')
      + '</div>' : '';

    row.innerHTML =
      '<div class="yr"><b>' + o.be + '</b><small>ค.ศ. ' + o.ce + '</small></div>'
      + '<div class="node" style="--nc:' + wc + '"></div>'
      + '<div class="tlcard' + (o.tag === 'void' ? ' void' : '') + '" id="tl-' + o.s + '" style="--wc:' + wc + '">'
      + '<div class="ch"><span class="dt">' + escHtml(o.date) + '</span><span class="sys">' + escHtml(o.sys) + (o.extra ? ' · ' + escHtml(o.extra) : '') + '</span>'
      + (o.turnout && o.turnout !== '—' ? '<span class="turn">มาใช้สิทธิ <b>' + escHtml(o.turnout) + '%</b></span>' : '') + '</div>'
      + winBlock + bar + pm
      + '<div class="tlnote">' + escHtml(o.note) + '</div>' + dash
      + '</div>';

    if (finePointer && !reducedMotion) attachCardTilt(row.querySelector('.tlcard'));
    attachBarInteractions(row.querySelector('.tlcard'));
    return row;
  }

  function evRow(o) {
    var row = document.createElement('div');
    row.className = 'tlrow ev';
    var isUp = (o.icon || '').indexOf('#i-hand') >= 0;
    var ec = isUp ? '#2F9E6F' : '#B25A5A';
    var be = o.ce + 543;
    var era = eraOf(o);
    row.setAttribute('data-s', o.s);
    row.setAttribute('data-be', be);
    row.setAttribute('data-era', era.id);
    row.setAttribute('data-col', ec);
    row.setAttribute('data-title', o.title);
    row.setAttribute('data-sub', o.date);
    row.innerHTML =
      '<div class="yr"><b style="font-size:.98rem;color:var(--muted)">พ.ศ. ' + be + '</b></div>'
      + '<div class="node" style="--evc:' + ec + ';--nc:' + ec + '"></div>'
      + '<div class="evcard ' + (isUp ? 'is-up' : 'is-coup') + '" id="tl-' + o.s + '" style="--evc:' + ec + ';--wc:' + ec + '">'
      + '<span class="eic">' + o.icon + '</span><div>'
      + '<div class="et">' + escHtml(o.title) + '</div><div class="ed">' + escHtml(o.desc) + '</div>'
      + '<div class="eyr">' + escHtml(o.date) + '</div></div></div>';
    return row;
  }

  /* ---- 7. 3D Tilt + Cursor Spotlight + Bar ↔ Legend Highlight ---- */
  function attachCardTilt(card) {
    if (!card) return;
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var rx = ((y / r.height) - 0.5) * -6.5;
      var ry = ((x / r.width) - 0.5) * 6.5;
      card.style.setProperty('--mx', x.toFixed(1) + 'px');
      card.style.setProperty('--my', y.toFixed(1) + 'px');
      card.classList.add('is-tilting');
      card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-2px)';
    });
    card.addEventListener('mouseleave', function () {
      card.classList.remove('is-tilting');
      card.style.transform = '';
    });
  }

  function attachBarInteractions(card) {
    if (!card) return;
    var pbar = card.querySelector('.pbar');
    var plgd = card.querySelector('.plgd');
    if (!pbar || !plgd) return;
    var tip = pbar.querySelector('.pbar-tip');
    var segs = pbar.querySelectorAll('.seg');
    var spans = plgd.querySelectorAll('span[data-party]');

    function highlight(party, segEl) {
      if (!party) {
        pbar.classList.remove('has-hl');
        plgd.classList.remove('has-hl');
        segs.forEach(function (s) { s.classList.remove('is-hl'); });
        spans.forEach(function (s) { s.classList.remove('is-hl'); });
        if (tip) tip.classList.remove('show');
        return;
      }
      pbar.classList.add('has-hl');
      plgd.classList.add('has-hl');
      var targetSeg = segEl;
      segs.forEach(function (s) {
        var on = s.getAttribute('data-party') === party;
        s.classList.toggle('is-hl', on);
        if (on && !targetSeg) targetSeg = s;
      });
      spans.forEach(function (s) {
        s.classList.toggle('is-hl', s.getAttribute('data-party') === party);
      });
      if (tip && targetSeg) {
        tip.textContent = party + ' · ' + targetSeg.getAttribute('data-seats') + ' ที่นั่ง (' + targetSeg.getAttribute('data-pct') + ')';
        var pr = pbar.getBoundingClientRect();
        var sr = targetSeg.getBoundingClientRect();
        var half = Math.min(pr.width * 0.45, Math.max(46, (tip.offsetWidth || 120) / 2 + 4));
        var cx = Math.max(half, Math.min(pr.width - half, (sr.left - pr.left) + sr.width / 2));
        tip.style.left = cx.toFixed(1) + 'px';
        tip.classList.add('show');
      }
    }

    segs.forEach(function (s) {
      s.addEventListener('mouseenter', function () { highlight(s.getAttribute('data-party'), s); });
      s.addEventListener('mouseleave', function () { highlight(null); });
      s.addEventListener('click', function () {
        var already = s.classList.contains('is-hl');
        highlight(already ? null : s.getAttribute('data-party'), s);
      });
    });
    spans.forEach(function (sp) {
      sp.addEventListener('mouseenter', function () { highlight(sp.getAttribute('data-party')); });
      sp.addEventListener('mouseleave', function () { highlight(null); });
    });
  }

  /* ---- 8. Render หลัก + IntersectionObserver ---- */
  function initObserver() {
    if (rowObserver) rowObserver.disconnect();
    var rows = host.querySelectorAll('.tlrow');
    if (!('IntersectionObserver' in window)) {
      rows.forEach(function (r) { r.classList.add('is-visible'); });
      return;
    }
    rowObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    rows.forEach(function (r) { rowObserver.observe(r); });
  }

  function render() {
    var base = state.asc ? TL.slice() : TL.slice().reverse();
    var list = base.filter(matchFilter);

    host.innerHTML = '';
    var railBg = document.createElement('div');
    railBg.className = 'tl-rail-bg';
    var railFill = document.createElement('div');
    railFill.className = 'tl-rail-fill';
    railFill.id = 'tl-rail-fill';
    railFill.innerHTML = '<span class="tl-rail-spark"></span>';
    host.appendChild(railBg);
    host.appendChild(railFill);

    var nEl = list.filter(function (o) { return !o.type; }).length;
    var nEv = list.filter(function (o) { return o.type === 'event'; }).length;
    var cntEl = document.getElementById('tlcount');
    if (cntEl) {
      cntEl.textContent = hasActiveFilter()
        ? 'แสดง ' + nEl + ' การเลือกตั้ง · ' + nEv + ' เหตุการณ์ (จากทั้งหมด ' + TL.length + ' รายการ)'
        : elections.length + ' การเลือกตั้ง · ' + nCoup + ' เหตุการณ์';
    }
    var rstBtn = document.getElementById('tl-reset');
    if (rstBtn) rstBtn.classList.toggle('show', hasActiveFilter());

    if (!list.length) {
      var emp = document.createElement('div');
      emp.className = 'tl-empty';
      emp.innerHTML = '<b>ไม่พบข้อมูลที่ตรงกับเงื่อนไข</b>ลองเปลี่ยนคำค้นหาหรือเลือกช่วงยุคอื่น<br>'
        + '<button type="button" id="tl-emp-reset">แสดงทั้งหมด</button>';
      host.appendChild(emp);
      emp.querySelector('#tl-emp-reset').addEventListener('click', resetFilters);
      updateScrollEffects();
      return;
    }

    var lastEraId = null;
    list.forEach(function (o, idx) {
      var era = eraOf(o);
      if (era.id !== lastEraId) {
        lastEraId = era.id;
        var sep = document.createElement('div');
        sep.className = 'tl-era-sep';
        sep.setAttribute('data-era-sep', era.id);
        sep.innerHTML = '<div class="tl-era-chip" style="--ec:' + era.color + '">'
          + '<i class="era-dot"></i><span>' + era.label + '</span><small>' + era.range + '</small></div>';
        host.appendChild(sep);
      }
      var row = o.type === 'event' ? evRow(o) : elRow(o);
      row.classList.add(idx % 2 === 0 ? 'left' : 'right');
      host.appendChild(row);
    });

    setTimeout(function () {
      initObserver();
      updateScrollEffects();
    }, 40);
  }

  function resetFilters() {
    state.era = 'all'; state.kind = 'all'; state.winner = 'all'; state.q = '';
    var qEl = document.getElementById('tl-q'); if (qEl) qEl.value = '';
    var qClr = document.getElementById('tl-q-clr'); if (qClr) qClr.classList.remove('show');
    var kEl = document.getElementById('tl-kind'); if (kEl) kEl.value = 'all';
    var wEl = document.getElementById('tl-winner'); if (wEl) wEl.value = 'all';
    document.querySelectorAll('#tl-eras .tl-erapill').forEach(function (p) {
      p.classList.toggle('is-on', p.getAttribute('data-era') === 'all');
    });
    render();
  }

  function jumpToElection(s) {
    if (!document.getElementById('tl-' + s)) {
      resetFilters();
    }
    setTimeout(function () {
      var card = document.getElementById('tl-' + s);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var row = card.closest('.tlrow');
      if (row) row.classList.add('is-visible');
      card.style.boxShadow = '0 0 0 3px var(--green), var(--shadow-lg)';
      setTimeout(function () { card.style.boxShadow = ''; }, 1400);
    }, 60);
  }

  /* ---- 9. Scroll Engine: Progress Rail + Active Pulse Node + Scrubber + Ambient Glow ---- */
  var scrollTicking = false;
  function updateScrollEffects() {
    scrollTicking = false;
    var rect = host.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    var focusY = vh * 0.42;

    // ความคืบหน้าของเส้นแกนกลาง
    var railFill = document.getElementById('tl-rail-fill');
    var totalH = Math.max(1, rect.height);
    var progPx = Math.max(0, Math.min(totalH, focusY - rect.top));
    var progPct = Math.max(0, Math.min(1, progPx / totalH));
    if (railFill) {
      railFill.style.height = progPx.toFixed(1) + 'px';
      railFill.classList.toggle('has-progress', progPx > 24 && progPx < totalH - 12);
    }

    // แสดง/ซ่อน Scrubber และ Ambient Glow เมื่ออยู่ในโซนไทม์ไลน์
    var inTimeline = rect.top < vh * 0.65 && rect.bottom > 140;
    scrubEl.classList.toggle('is-shown', inTimeline);
    ambEl.classList.toggle('is-on', inTimeline && state.ambient);

    var scProg = document.getElementById('tl-sc-prog');
    if (scProg) scProg.style.height = (progPct * 100).toFixed(1) + '%';

    // หาแถวที่ใกล้เส้นโฟกัสที่สุด → set Active Pulse + สีบรรยากาศ
    var rows = host.querySelectorAll('.tlrow');
    var best = null, bestDist = Infinity;
    rows.forEach(function (r) {
      var rr = r.getBoundingClientRect();
      var cy = rr.top + Math.min(rr.height * 0.35, 90);
      var d = Math.abs(cy - focusY);
      if (d < bestDist) { bestDist = d; best = r; }
    });

    if (best && best !== activeRowEl) {
      if (activeRowEl) activeRowEl.classList.remove('is-active');
      activeRowEl = best;
      activeRowEl.classList.add('is-active');
      activeRowEl.classList.add('is-visible');

      var col = activeRowEl.getAttribute('data-col') || '#5E7488';
      var be = activeRowEl.getAttribute('data-be') || '';
      var eraId = activeRowEl.getAttribute('data-era') || '';
      var eraObj = ERAS.filter(function (e) { return e.id === eraId; })[0];

      document.documentElement.style.setProperty('--tl-rail-c', col);
      document.documentElement.style.setProperty('--tl-amb', col);
      document.documentElement.style.setProperty('--tl-amb-2', eraObj ? eraObj.color : '#0089A9');

      var scYr = document.getElementById('tl-sc-yr');
      if (scYr && be) scYr.textContent = be;
      scrubEl.querySelectorAll('.tl-sc-dot').forEach(function (dot) {
        dot.classList.toggle('is-on', dot.getAttribute('data-era') === eraId);
      });
    }
  }

  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollEffects);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScrollEffects, { passive: true });

  /* ---- 10. Event Delegation บน #tl (ซูมรูปนายกฯ + ปุ่มเลือกเทียบ) ---- */
  host.addEventListener('click', function (e) {
    var av = e.target.closest('.pm-avatar[data-pm-src]');
    if (av) {
      openPmLightbox(
        av.getAttribute('data-pm-src'),
        av.getAttribute('data-pm-name'),
        av.getAttribute('data-pm-sub'),
        av.getAttribute('data-pm-col')
      );
      return;
    }
    var cmpBtn = e.target.closest('.card-cmp[data-cmp]');
    if (cmpBtn) {
      toggleCompare(Number(cmpBtn.getAttribute('data-cmp')));
    }
  });
  host.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var av = e.target.closest('.pm-avatar[data-pm-src]');
    if (av) {
      e.preventDefault();
      openPmLightbox(
        av.getAttribute('data-pm-src'),
        av.getAttribute('data-pm-name'),
        av.getAttribute('data-pm-sub'),
        av.getAttribute('data-pm-col')
      );
    }
  });

  /* ---- 11. Scrubber Controls ---- */
  scrubEl.querySelectorAll('.tl-sc-dot').forEach(function (dot) {
    dot.addEventListener('click', function () {
      var targetEra = dot.getAttribute('data-era');
      var sep = host.querySelector('[data-era-sep="' + targetEra + '"]');
      if (!sep) {
        resetFilters();
        setTimeout(function () {
          var s2 = host.querySelector('[data-era-sep="' + targetEra + '"]');
          if (s2) s2.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 70);
      } else {
        sep.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
  document.getElementById('tl-sc-top').addEventListener('click', function () {
    host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('tl-sc-bot').addEventListener('click', function () {
    var rows = host.querySelectorAll('.tlrow');
    if (rows.length) rows[rows.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ---- 12. โหมดเทียบ 2 การเลือกตั้งข้างกัน ---- */
  function findByS(s) {
    for (var i = 0; i < elections.length; i++) if (elections[i].s === s) return elections[i];
    return null;
  }
  function parseTurnout(o) {
    if (!o || !o.turnout || o.turnout === '—') return null;
    var v = parseFloat(String(o.turnout).replace('~', ''));
    return isNaN(v) ? null : v;
  }
  function toggleCompare(s) {
    var idx = state.compare.indexOf(s);
    if (idx >= 0) {
      state.compare.splice(idx, 1);
    } else {
      if (state.compare.length >= 2) state.compare.shift();
      state.compare.push(s);
    }
    syncCompareUI();
  }
  function syncCompareUI() {
    // อัปเดตปุ่มในการ์ดทั้งหมด
    host.querySelectorAll('.card-cmp[data-cmp]').forEach(function (btn) {
      var s = Number(btn.getAttribute('data-cmp'));
      var on = state.compare.indexOf(s) >= 0;
      btn.classList.toggle('is-picked', on);
      btn.textContent = on ? '✓ เลือกเทียบแล้ว' : '+ เทียบ';
    });
    // อัปเดต Floating Tray
    if (!state.compare.length) {
      cmpTray.classList.remove('show');
      return;
    }
    var a = findByS(state.compare[0]);
    var b = state.compare[1] ? findByS(state.compare[1]) : null;
    var slotA = a
      ? '<span class="cmp-slot"><i style="background:' + colOf(a.win) + '"></i>พ.ศ. ' + a.be
        + ' <button type="button" data-rm="' + a.s + '" aria-label="เอาออก">×</button></span>'
      : '';
    var slotB = b
      ? '<span class="cmp-slot"><i style="background:' + colOf(b.win) + '"></i>พ.ศ. ' + b.be
        + ' <button type="button" data-rm="' + b.s + '" aria-label="เอาออก">×</button></span>'
      : '<span class="cmp-slot empty">เลือกอีก 1 ปี...</span>';
    cmpTray.innerHTML =
      slotA + '<span class="cmp-vs">VS</span>' + slotB
      + '<button class="cmp-go" type="button" id="cmp-open-btn"' + (b ? '' : ' disabled') + '>⚖ เทียบ 2 ปีนี้</button>'
      + '<button class="cmp-clear" type="button" id="cmp-clr-btn">ล้าง</button>';
    cmpTray.classList.add('show');

    cmpTray.querySelectorAll('[data-rm]').forEach(function (btn) {
      btn.addEventListener('click', function () { toggleCompare(Number(btn.getAttribute('data-rm'))); });
    });
    var openBtn = document.getElementById('cmp-open-btn');
    if (openBtn) openBtn.addEventListener('click', openCompareModal);
    var clrBtn = document.getElementById('cmp-clr-btn');
    if (clrBtn) clrBtn.addEventListener('click', function () { state.compare = []; syncCompareUI(); });
  }

  function compareColHtml(o) {
    var wc = o.win ? colOf(o.win) : '#94A3AE';
    var seatsTotal = o.seats || 1, shown = 0, segs = '', lgd = '';
    (o.parties || []).forEach(function (p) {
      var c = colOf(p[0]); shown += p[1];
      segs += '<div style="width:' + (p[1] / seatsTotal * 100) + '%;height:100%;background:' + c + '" title="' + escHtml(p[0]) + ' ' + p[1] + '"></div>';
      lgd += '<span><i style="background:' + c + '"></i>' + escHtml(p[0]) + ' <b>' + p[1] + '</b></span>';
    });
    var rest = seatsTotal - shown;
    if (rest > 0 && o.parties && o.parties.length) {
      segs += '<div style="width:' + (rest / seatsTotal * 100) + '%;height:100%;background:#B9AFA4"></div>';
      lgd += '<span><i style="background:#B9AFA4"></i>อื่น ๆ <b>' + rest + '</b></span>';
    }
    var winLine = o.win
      ? '<div class="winline">' + partyBadgeHtml(o.win, wc) + '<span class="wn">' + escHtml(o.win) + '</span><span class="ws">' + o.parties[0][1] + '<em> ที่นั่ง</em></span></div>'
      : '<div class="winline">' + partyBadgeHtml('อิสระ', '#94A3AE') + '<span class="wn">ยังไม่มีพรรคการเมือง</span></div>';
    var pmLine = o.pm
      ? '<div class="pmline" style="border-top:1px dashed var(--line)">' + pmAvatarHtml(o.pm, o.pmp, o.be)
        + '<div class="pm-meta"><span class="pl">นายกฯ ที่ได้</span><span class="pn">' + escHtml(o.pm) + '</span></div></div>'
      : '';
    return '<div class="cmp-col" style="--cc:' + wc + '">'
      + '<div class="cmp-yr"><b>พ.ศ. ' + o.be + '</b><span>ค.ศ. ' + o.ce + ' · ' + escHtml(o.date) + '</span></div>'
      + '<div style="font-size:.78rem;color:var(--muted)">' + escHtml(o.sys) + (o.extra ? ' · ' + escHtml(o.extra) : '') + '</div>'
      + winLine
      + '<div style="display:flex;height:14px;border-radius:5px;overflow:hidden;background:var(--wash)">' + segs + '</div>'
      + '<div class="plgd" style="margin-bottom:4px">' + lgd + '</div>'
      + pmLine
      + '<div class="tlnote" style="margin-top:4px">' + escHtml(o.note) + '</div>'
      + (o.dash ? '<div class="dashrow" style="margin-top:auto"><a class="dashbtn" href="index.html?y=' + o.dash + '">ดูแดชบอร์ดปี ' + o.be + ' →</a></div>' : '')
      + '</div>';
  }

  function metricRowHtml(label, valA, valB, fmtA, fmtB, maxVal, colA, colB, deltaTxt) {
    var wA = valA == null ? 0 : Math.min(100, Math.max(4, (valA / maxVal) * 100));
    var wB = valB == null ? 0 : Math.min(100, Math.max(4, (valB / maxVal) * 100));
    return '<div class="cmp-mrow">'
      + '<div class="cmp-mval left"><b style="color:' + colA + '">' + fmtA + '</b>'
      + '<div class="cmp-mtrack"><i style="width:' + wA.toFixed(1) + '%;background:' + colA + '"></i></div></div>'
      + '<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><span class="cmp-mlabel">' + label + '</span>'
      + (deltaTxt ? '<span class="cmp-delta">' + deltaTxt + '</span>' : '') + '</div>'
      + '<div class="cmp-mval right"><b style="color:' + colB + '">' + fmtB + '</b>'
      + '<div class="cmp-mtrack"><i style="width:' + wB.toFixed(1) + '%;background:' + colB + '"></i></div></div>'
      + '</div>';
  }

  function openCompareModal() {
    if (state.compare.length < 2) return;
    var a = findByS(state.compare[0]);
    var b = findByS(state.compare[1]);
    if (!a || !b) return;
    // เรียงปีเก่าไว้ซ้าย ปีใหม่ไว้ขวาเพื่ออ่านการเปลี่ยนแปลงได้ง่าย
    if (a.s > b.s) { var tmp = a; a = b; b = tmp; }

    var colA = a.win ? colOf(a.win) : '#94A3AE';
    var colB = b.win ? colOf(b.win) : '#94A3AE';
    var tA = parseTurnout(a), tB = parseTurnout(b);
    var tDelta = (tA != null && tB != null)
      ? ((tB - tA >= 0 ? '+' : '') + (tB - tA).toFixed(2) + '%')
      : '';
    var sDelta = (b.seats - a.seats === 0) ? 'เท่ากัน' : ((b.seats - a.seats > 0 ? '+' : '') + (b.seats - a.seats) + ' ที่นั่ง');
    var shareA = (a.win && a.parties[0]) ? (a.parties[0][1] / a.seats * 100) : null;
    var shareB = (b.win && b.parties[0]) ? (b.parties[0][1] / b.seats * 100) : null;
    var shDelta = (shareA != null && shareB != null)
      ? ((shareB - shareA >= 0 ? '+' : '') + (shareB - shareA).toFixed(1) + '%')
      : '';

    var box = document.getElementById('cmp-box');
    box.innerHTML =
      '<div class="cmp-head">'
      + '<h2>⚖ เทียบการเลือกตั้ง พ.ศ. ' + a.be + ' vs ' + b.be + '</h2>'
      + '<button class="cmp-close" type="button" aria-label="ปิด">✕</button>'
      + '</div>'
      + '<div class="cmp-grid">' + compareColHtml(a) + compareColHtml(b) + '</div>'
      + '<div class="cmp-metrics">'
      + metricRowHtml('ผู้มาใช้สิทธิ', tA, tB, tA == null ? '—' : tA.toFixed(2) + '%', tB == null ? '—' : tB.toFixed(2) + '%', 100, colA, colB, tDelta)
      + metricRowHtml('ขนาดสภา (ส.ส.)', a.seats, b.seats, a.seats + ' ที่นั่ง', b.seats + ' ที่นั่ง', Math.max(a.seats, b.seats, 500), colA, colB, sDelta)
      + metricRowHtml('สัดส่วนพรรคอันดับ 1', shareA, shareB, shareA == null ? '—' : shareA.toFixed(1) + '%', shareB == null ? '—' : shareB.toFixed(1) + '%', 100, colA, colB, shDelta)
      + '</div>';
    cmpModal.classList.add('open');
  }
  function closeCompareModal() { cmpModal.classList.remove('open'); }

  /* ---- 13. โหมดทัวร์ประวัติศาสตร์อัตโนมัติ (Auto-Tour) ---- */
  var tour = {
    active: false,
    paused: false,
    idx: 0,
    speeds: [
      { label: '1x', ms: 4200 },
      { label: '1.5x', ms: 2800 },
      { label: '2x', ms: 1900 }
    ],
    spdIdx: 0,
    t0: 0,
    elapsed: 0,
    raf: null,
    focusEl: null
  };

  function tourRows() { return Array.prototype.slice.call(host.querySelectorAll('.tlrow')); }

  function startTour() {
    var rows = tourRows();
    if (!rows.length) return;
    tour.active = true;
    tour.paused = false;
    // เริ่มจากแถวที่กำลัง active อยู่ ถ้าเป็นแถวสุดท้ายให้วนกลับต้น
    var curIdx = activeRowEl ? rows.indexOf(activeRowEl) : 0;
    tour.idx = (curIdx >= 0 && curIdx < rows.length - 1) ? curIdx : 0;

    tourHud.classList.add('show');
    cmpTray.classList.add('with-tour');
    var startBtn = document.getElementById('tl-tour-start');
    if (startBtn) {
      startBtn.classList.add('is-on');
      startBtn.querySelector('span').textContent = 'หยุดทัวร์';
    }
    focusTourStep(tour.idx);
  }

  function stopTour() {
    tour.active = false;
    tour.paused = false;
    if (tour.raf) cancelAnimationFrame(tour.raf);
    tour.raf = null;
    if (tour.focusEl) tour.focusEl.classList.remove('is-tour-focus');
    tour.focusEl = null;
    tourHud.classList.remove('show');
    cmpTray.classList.remove('with-tour');
    var startBtn = document.getElementById('tl-tour-start');
    if (startBtn) {
      startBtn.classList.remove('is-on');
      startBtn.querySelector('span').textContent = 'ทัวร์ประวัติศาสตร์';
    }
  }

  function focusTourStep(i) {
    var rows = tourRows();
    if (!rows.length) { stopTour(); return; }
    tour.idx = Math.max(0, Math.min(rows.length - 1, i));
    var row = rows[tour.idx];
    if (tour.focusEl) tour.focusEl.classList.remove('is-tour-focus');
    tour.focusEl = row;
    row.classList.add('is-visible');
    row.classList.add('is-tour-focus');
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });

    var col = row.getAttribute('data-col') || '#5E7488';
    var be = row.getAttribute('data-be') || '';
    document.getElementById('th-badge').textContent = 'พ.ศ. ' + be + ' · ' + (tour.idx + 1) + '/' + rows.length;
    document.getElementById('th-badge').style.setProperty('--thc', col);
    document.getElementById('th-title').textContent = row.getAttribute('data-title') || '';
    document.getElementById('th-sub').textContent = row.getAttribute('data-sub') || '';
    document.getElementById('th-play').textContent = tour.paused ? '▶' : '⏸';
    tourHud.style.setProperty('--thc', col);

    tour.elapsed = 0;
    tour.t0 = performance.now();
    if (tour.raf) cancelAnimationFrame(tour.raf);
    if (!tour.paused) tour.raf = requestAnimationFrame(tickTour);
    else document.getElementById('th-prog-i').style.width = '0%';
  }

  function tickTour(now) {
    if (!tour.active || tour.paused) return;
    var dur = tour.speeds[tour.spdIdx].ms;
    tour.elapsed = now - tour.t0;
    var p = Math.min(1, tour.elapsed / dur);
    document.getElementById('th-prog-i').style.width = (p * 100).toFixed(1) + '%';
    if (p >= 1) {
      var rows = tourRows();
      if (tour.idx + 1 < rows.length) {
        focusTourStep(tour.idx + 1);
      } else {
        tour.paused = true;
        document.getElementById('th-play').textContent = '↻';
        document.getElementById('th-sub').textContent = 'จบการทัวร์ประวัติศาสตร์แล้ว · กด ↻ เพื่อเริ่มใหม่';
      }
      return;
    }
    tour.raf = requestAnimationFrame(tickTour);
  }

  document.getElementById('th-prev').addEventListener('click', function () { focusTourStep(tour.idx - 1); });
  document.getElementById('th-next').addEventListener('click', function () { focusTourStep(tour.idx + 1); });
  document.getElementById('th-close').addEventListener('click', stopTour);
  document.getElementById('th-play').addEventListener('click', function () {
    var rows = tourRows();
    if (tour.paused && tour.idx >= rows.length - 1 && tour.elapsed >= tour.speeds[tour.spdIdx].ms) {
      tour.paused = false;
      focusTourStep(0);
      return;
    }
    tour.paused = !tour.paused;
    document.getElementById('th-play').textContent = tour.paused ? '▶' : '⏸';
    if (!tour.paused) {
      tour.t0 = performance.now() - tour.elapsed;
      tour.raf = requestAnimationFrame(tickTour);
    } else if (tour.raf) {
      cancelAnimationFrame(tour.raf);
    }
  });
  document.getElementById('th-spd').addEventListener('click', function () {
    tour.spdIdx = (tour.spdIdx + 1) % tour.speeds.length;
    document.getElementById('th-spd').textContent = tour.speeds[tour.spdIdx].label;
  });
  // ถ้าผู้ใช้เลื่อนเมาส์/ล้อเองระหว่างทัวร์ → หยุดชั่วคราวให้โดยไม่ฝืนดึงกลับ
  window.addEventListener('wheel', function () {
    if (tour.active && !tour.paused) {
      tour.paused = true;
      document.getElementById('th-play').textContent = '▶';
      if (tour.raf) cancelAnimationFrame(tour.raf);
    }
  }, { passive: true });

  /* ---- 14. เชื่อม Event ของ Toolbar + Keyboard Shortcuts ---- */
  var qEl = document.getElementById('tl-q');
  var qClr = document.getElementById('tl-q-clr');
  if (qEl) {
    qEl.addEventListener('input', function () {
      state.q = qEl.value.trim();
      if (qClr) qClr.classList.toggle('show', !!state.q);
      if (tour.active) stopTour();
      render();
    });
  }
  if (qClr) {
    qClr.addEventListener('click', function () {
      qEl.value = ''; state.q = ''; qClr.classList.remove('show'); render(); qEl.focus();
    });
  }
  var kEl = document.getElementById('tl-kind');
  if (kEl) kEl.addEventListener('change', function () { state.kind = kEl.value; if (tour.active) stopTour(); render(); });
  var wEl = document.getElementById('tl-winner');
  if (wEl) wEl.addEventListener('change', function () { state.winner = wEl.value; if (tour.active) stopTour(); render(); });

  document.querySelectorAll('#tl-eras .tl-erapill').forEach(function (pill) {
    pill.addEventListener('click', function () {
      state.era = pill.getAttribute('data-era');
      document.querySelectorAll('#tl-eras .tl-erapill').forEach(function (p) {
        p.classList.toggle('is-on', p === pill);
      });
      if (tour.active) stopTour();
      render();
    });
  });

  var resetBtn = document.getElementById('tl-reset');
  if (resetBtn) resetBtn.addEventListener('click', resetFilters);

  var sortBtn = document.getElementById('sortbtn');
  var sortLbl = document.getElementById('sortlabel');
  if (sortBtn) {
    sortBtn.addEventListener('click', function () {
      state.asc = !state.asc;
      if (sortLbl) sortLbl.textContent = state.asc ? 'เก่า → ใหม่' : 'ใหม่ → เก่า';
      if (tour.active) stopTour();
      render();
    });
  }

  var tourStartBtn = document.getElementById('tl-tour-start');
  if (tourStartBtn) {
    tourStartBtn.addEventListener('click', function () {
      if (tour.active) stopTour(); else startTour();
    });
  }

  var cmpQuickBtn = document.getElementById('tl-cmp-quick');
  if (cmpQuickBtn) {
    cmpQuickBtn.addEventListener('click', function () {
      state.compare = [202305, 202602]; // 2566 vs 2569
      syncCompareUI();
      openCompareModal();
    });
  }

  var ambBtn = document.getElementById('tl-amb-btn');
  if (ambBtn) {
    ambBtn.addEventListener('click', function () {
      state.ambient = !state.ambient;
      ambBtn.classList.toggle('is-off', !state.ambient);
      ambBtn.querySelector('span').textContent = 'แสงบรรยากาศตามยุค: ' + (state.ambient ? 'เปิด' : 'ปิด');
      updateScrollEffects();
    });
  }

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lbEl.classList.contains('open')) closePmLightbox();
      else if (cmpModal.classList.contains('open')) closeCompareModal();
      else if (tour.active) stopTour();
    }
  });

  /* เริ่มเรนเดอร์ครั้งแรก */
  render();
})();
