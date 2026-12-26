/* ===== bkk-history.js — ข้อมูล + ชุดสีแสงและลูกเล่นเต็มระบบสำหรับแท็บ "ประวัติ" หน้า กทม. =====
   ใช้ร่วมกับ bkk-history-fx.css, bkk-years.js (ปุ่มเลือกปี), bkk-oldyear.js และ bkk-gov-profiles.js
   ส่งออก: window.BKKHIST (ข้อมูล) · window.BKKHPC (สีพรรค) · window.BKKrenderHist()
   ลูกเล่นครบชุด:
   1. พื้นหลัง Ambient Era Glow เปลี่ยนสีนุ่มนวลตามยุค/พรรคที่กำลังอ่าน + แกนไทม์ไลน์เรืองแสงตาม Scroll + จุดปีเต้น
   2. กราฟแท่งผู้มาใช้สิทธิพร้อมไล่เฉด/sheen/glow, เส้นประค่าเฉลี่ย, ไฮไลต์ปีที่กำลังเปิด, กรองพรรค และ Hover Preview
   3. กราฟเส้น "แนวโน้ม & วิเคราะห์" แบบกดเล่นไล่ปี (ผู้มาใช้สิทธิ · คะแนนผู้ชนะ · ผู้ชนะ vs อันดับ 2)
   4. การ์ด 3D Tilt + แสง Spotlight ตามเมาส์ + รูปผู้ว่าฯ จริง (ผ่าน bkkGovPhoto) + โลโก้พรรค + แถบคะแนนอนิเมชัน + ส่วนต่างคะแนน
   5. แถบค้นหา/กรองยุค/กรองพรรค/สลับลำดับ + โหมดเทียบ 2 สมัยข้างกัน + โหมดทัวร์อัตโนมัติ + Scrubber ข้ามยุคด้านข้าง */
(function () {
  'use strict';

  const fmt = n => n == null ? '—' : Number(n).toLocaleString('en-US');
  const el = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- ข้อมูลประวัติการเลือกตั้งผู้ว่าฯ กทม. (2515–2569) ---------- */
  const HPC = {
    'ประชาธิปัตย์': '#27AAE1',
    'กลุ่มรวมพลัง': '#E4572E',
    'พลังธรรม': '#F2A03D',
    'กลุ่มมดงาน': '#7B5EA7',
    'ประชากรไทย': '#0E4C92',
    'อิสระ': '#00A651'
  };
  const PARTY_LOGO = {
    'ประชาธิปัตย์': 'DEM.png',
    'เพื่อไทย': 'PT.png',
    'ประชาชน': 'PPC.png',
    'ก้าวไกล': 'MFP.png'
  };
  const ERAS = [
    { id: 'founding', label: 'ยุคก่อตั้ง & แต่งตั้ง',      range: '2515–2520', min: 2515, max: 2520, color: '#8A97A3' },
    { id: 'palang',   label: 'ยุคพลังธรรม & กลุ่มอิสระ',   range: '2528–2539', min: 2528, max: 2539, color: '#F2A03D' },
    { id: 'million',  label: 'ยุคล้านคะแนน & ประชาธิปัตย์', range: '2543–2556', min: 2543, max: 2556, color: '#27AAE1' },
    { id: 'modern',   label: 'ยุค คสช. & อิสระสมัยใหม่',    range: '2557–2569', min: 2557, max: 2599, color: '#00A651' }
  ];
  function eraOf(o) {
    for (let i = 0; i < ERAS.length; i++) {
      if (o.y >= ERAS[i].min && o.y <= ERAS[i].max) return ERAS[i];
    }
    return ERAS[ERAS.length - 1];
  }

  const HIST = [
    { ev: 1, evKind: 'up', y: 2515, ic: '<svg class="mdico"><use href="#i-landmark"></use></svg>', c: '#00A6B8', t: 'กำเนิด "กรุงเทพมหานคร"',
      d: 'รวมนครหลวงกรุงเทพธนบุรีเป็นกรุงเทพมหานคร (พ.ศ. 2515) ผู้ว่าฯ 4 คนแรกมาจากการแต่งตั้ง — ชำนาญ ยุวบูรณ์ · อรรถ วิสูตรโยธาภิบาล · ศิริ สันติบุตร · สาย หุตะเจริญ' },
    { y: 2518, no: 1, date: '10 สิงหาคม 2518', win: 'ธรรมนูญ เทียนเงิน', ini: 'ธ', party: 'ประชาธิปัตย์',
      votes: 99247, pct: 39.21, turn: 13.35, cand: 5, run: 'อาทิตย์ อุไรรัตน์', runP: 'พลังใหม่', runV: 91678,
      note: 'เลือกตั้งผู้ว่าฯ กทม. ครั้งแรก ตาม พ.ร.บ. ระเบียบบริหารราชการกรุงเทพมหานคร พ.ศ. 2518 — ผู้มาใช้สิทธิต่ำที่สุดในประวัติศาสตร์เพียง 13.35%' },
    { ev: 1, evKind: 'coup', y: 2520, ic: '<svg class="mdico"><use href="#i-scale"></use></svg>', c: '#b23b3b', t: 'ปลดผู้ว่าฯ · กลับสู่ยุคแต่งตั้ง 8 ปี',
      d: '29 เม.ย. 2520 รัฐบาลปลดธรรมนูญ เทียนเงิน และยุบสภา กทม. หลังจากนั้นผู้ว่าฯ มาจากการแต่งตั้งอีก 4 คน — ชลอ ธรรมศิริ · เชาวน์วัศ สุดลาภา · เทียม มกรานนท์ · อาษา เมฆสวรรค์ จนถึง พ.ศ. 2528' },
    { y: 2528, no: 2, date: '14 พฤศจิกายน 2528', win: 'จำลอง ศรีเมือง', ini: 'จ', party: 'กลุ่มรวมพลัง',
      votes: 480233, pct: 50.51, turn: 34.65, cand: 10, run: 'ชนะ รุ่งแสง', runP: 'ประชาธิปัตย์', runV: 241001,
      note: 'กลับมาเลือกตั้งอีกครั้งตาม พ.ร.บ. ระเบียบบริหารราชการกรุงเทพมหานคร พ.ศ. 2528 — จำลองชนะในนามกลุ่มรวมพลัง แม้ไม่มีพรรคใหญ่หนุนหลัง' },
    { y: 2533, no: 3, date: '7 มกราคม 2533', win: 'จำลอง ศรีเมือง', ini: 'จ', party: 'พลังธรรม',
      votes: 703671, pct: 63.49, turn: 35.85, cand: 16, run: 'เดโช สวนานนท์', runP: 'ประชากรไทย', runV: 283895,
      note: 'จำลองชนะสมัยที่ 2 ในนามพรรคพลังธรรม ทิ้งห่างอันดับ 2 กว่า 4 แสนคะแนน' },
    { y: 2535, no: 4, date: '19 เมษายน 2535', win: 'กฤษฎา อรุณวงษ์ ณ อยุธยา', ini: 'ก', party: 'พลังธรรม',
      votes: 363668, pct: null, turn: 23.02, cand: 5, run: 'พิจิตต รัตตกุล', runP: 'ประชาธิปัตย์', runV: 305740,
      note: 'จำลองลาออกไปเล่นการเมืองระดับชาติ พรรคพลังธรรมส่งกฤษฎาลงแทนและรักษาเก้าอี้ไว้ได้ — ผู้ใช้สิทธิต่ำเป็นอันดับ 2' },
    { y: 2539, no: 5, date: '2 มิถุนายน 2539', win: 'พิจิตต รัตตกุล', ini: 'พ', party: 'กลุ่มมดงาน',
      votes: 764994, pct: 49.08, turn: 43.53, cand: 29, run: 'จำลอง ศรีเมือง', runP: 'พลังธรรม', runV: 514401,
      note: 'ผู้สมัครมากถึง 29 คน — พิจิตตลงในนามกลุ่มมดงานแบบอิสระ โค่นจำลองเจ้าของพื้นที่เดิมได้สำเร็จ' },
    { y: 2543, no: 6, date: '23 กรกฎาคม 2543', win: 'สมัคร สุนทรเวช', ini: 'ส', party: 'ประชากรไทย',
      votes: 1016096, pct: 45.85, turn: 58.87, cand: 23, run: 'สุดารัตน์ เกยุราพันธุ์', runP: 'ไทยรักไทย', runV: 521184,
      note: 'ครั้งแรกที่ผู้ชนะได้คะแนนทะลุ 1 ล้าน — สมัครชนะขาดเกือบ 2 เท่าของอันดับ 2' },
    { y: 2547, no: 7, date: '29 สิงหาคม 2547', win: 'อภิรักษ์ โกษะโยธิน', ini: 'อ', party: 'ประชาธิปัตย์',
      votes: 911441, pct: 38.20, turn: 62.50, cand: 22, run: 'ปวีณา หงสกุล', runP: 'อิสระ', runV: 619039,
      note: 'ประชาธิปัตย์กลับมาครองศาลาว่าการ กทม. อีกครั้งในรอบเกือบ 30 ปี ท่ามกลางผู้ใช้สิทธิสูงถึง 62.5%' },
    { y: 2551, no: 8, date: '5 ตุลาคม 2551', win: 'อภิรักษ์ โกษะโยธิน', ini: 'อ', party: 'ประชาธิปัตย์',
      votes: 991018, pct: 45.93, turn: 54.18, cand: 16, run: 'ประภัสร์ จงสงวน', runP: 'พลังประชาชน', runV: 543488,
      note: 'อภิรักษ์ชนะสมัยที่ 2 แต่อยู่ในตำแหน่งไม่ถึง 3 เดือน — ลาออก 19 พ.ย. 2551 หลัง ป.ป.ช. ชี้มูลคดีจัดซื้อรถและเรือดับเพลิง' },
    { y: 2552, no: 9, date: '11 มกราคม 2552', win: 'ม.ร.ว.สุขุมพันธุ์ บริพัตร', ini: 'ส', party: 'ประชาธิปัตย์',
      votes: 934602, pct: 45.41, turn: 51.10, cand: 14, run: 'ยุรนันท์ ภมรมนตรี', runP: 'เพื่อไทย', runV: 611669,
      note: 'เลือกตั้งใหม่หลังอภิรักษ์ลาออก — สุขุมพันธุ์รักษาเก้าอี้ไว้ให้ประชาธิปัตย์ได้' },
    { y: 2556, no: 10, date: '3 มีนาคม 2556', win: 'ม.ร.ว.สุขุมพันธุ์ บริพัตร', ini: 'ส', party: 'ประชาธิปัตย์',
      votes: 1256349, pct: 47.75, turn: 63.98, cand: 25, run: 'พงศพัศ พงษ์เจริญ', runP: 'เพื่อไทย', runV: 1077899,
      note: 'สูสีที่สุดครั้งหนึ่ง — ทั้งคู่ได้เกิน 1 ล้านคะแนน และเป็นครั้งที่คนกรุงเทพฯ ออกมาใช้สิทธิสูงที่สุด 63.98%' },
    { ev: 1, evKind: 'coup', y: 2557, ic: '<svg class="mdico"><use href="#i-shield"></use></svg>', c: '#b23b3b', t: 'รัฐประหาร 2557 · งดเลือกตั้งท้องถิ่น',
      d: '22 พ.ค. 2557 คสช. ยึดอำนาจและสั่งงดการเลือกตั้งท้องถิ่นทั่วประเทศ สมาชิกสภากรุงเทพมหานคร (ส.ก.) เปลี่ยนไปใช้วิธีแต่งตั้งแทนการเลือกตั้ง' },
    { ev: 1, evKind: 'coup', y: 2559, ic: '<svg class="mdico"><use href="#i-scroll"></use></svg>', c: '#b25a5a', t: 'ใช้ ม.44 เปลี่ยนตัวผู้ว่าฯ',
      d: '18 ต.ค. 2559 หัวหน้า คสช. ใช้อำนาจตามมาตรา 44 ให้ ม.ร.ว.สุขุมพันธุ์พ้นจากตำแหน่ง และแต่งตั้ง พล.ต.อ. อัศวิน ขวัญเมือง เป็นผู้ว่าฯ กทม. ยาวถึง 24 มี.ค. 2565' },
    { y: 2565, no: 11, ballot: 8, date: '22 พฤษภาคม 2565', win: 'ชัชชาติ สิทธิพันธุ์', ini: 'ช', party: 'อิสระ',
      votes: 1386215, pct: 51.85, turn: 60.73, cand: 31, run: 'สุชัชวีร์ สุวรรณสวัสดิ์', runP: 'ประชาธิปัตย์', runV: 254647,
      note: 'เลือกตั้งครั้งแรกในรอบ 9 ปี — ชัชชาติลงอิสระและทำสถิติคะแนนสูงสุดตลอดกาลในขณะนั้น 1,386,215 คะแนน' },
    { y: 2569, no: 12, ballot: 9, date: '28 มิถุนายน 2569', win: 'ชัชชาติ สิทธิพันธุ์', ini: 'ช', party: 'อิสระ',
      votes: 1537784, pct: 67.94, turn: 52.79, cand: 18, run: 'มัลลิกา มหาสุข', runP: 'กลุ่มเพื่อนมัลลิกา', runV: 304494,
      note: 'ชัชชาติชนะสมัยที่ 2 ทำลายสถิติคะแนนของตัวเอง กวาดชนะครบทั้ง 50 เขต ด้วยสัดส่วนสูงที่สุดเท่าที่เคยมีมา 67.94%', cur: 1 }
  ];

  const hc = o => HPC[o.party] || '#9AA3AE';
  const elections = HIST.filter(o => !o.ev);
  const eventsCount = HIST.filter(o => o.ev).length;
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const finePointer = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  function photoOf(o) {
    if (!o || o.ev || typeof window.bkkGovPhoto !== 'function') return '';
    return window.bkkGovPhoto({ name: o.win, no: o.ballot }, o.y) || '';
  }
  function partyLogoHtml(party) {
    const file = PARTY_LOGO[party];
    if (!file) return '';
    return '<span class="hpt-logo" title="พรรค' + esc(party) + '"><img src="logos/' + encodeURIComponent(file) + '" alt="" loading="lazy" onerror="this.parentNode.remove()"></span>';
  }
  function previewAttrs(o, col) {
    const pf = photoOf(o);
    const logo = PARTY_LOGO[o.party] ? ('logos/' + encodeURIComponent(PARTY_LOGO[o.party])) : '';
    const img = pf ? encodeURI(pf) : logo;
    if (!img) return '';
    return ' data-preview-img="' + esc(img) + '"'
      + ' data-preview-mode="' + (pf ? 'portrait' : 'logo') + '"'
      + ' data-preview-color="' + esc(col) + '"'
      + ' data-preview-tag="พ.ศ. ' + o.y + '"'
      + ' data-preview-title="' + esc(o.win) + '"'
      + ' data-preview-sub="' + esc(o.party + ' · ' + fmt(o.votes) + ' คะแนน · ผู้ใช้สิทธิ ' + o.turn + '%') + '"';
  }

  let histDone = false;
  let syncExternal = null; // ถูกตั้งค่าหลัง mount เพื่อเปิด/ปิด overlay ตอนสลับแท็บ

  function renderHist() {
    if (histDone) {
      if (syncExternal) syncExternal();
      return;
    }
    histDone = true;

    const hostView = el('histView');
    if (!hostView) return;

    const maxV = Math.max(...elections.map(o => o.votes));
    const maxT = Math.max(...elections.map(o => o.turn));
    const minT = Math.min(...elections.map(o => o.turn));
    const avgT = elections.reduce((s, o) => s + o.turn, 0) / elections.length;
    const CURY = Number(window.BKKYEAR || 2569);
    const HASMAP = !window.BKKOLD;
    const YMAP = window.BKKYMAP || {};
    const uniqueWinners = new Set(elections.map(o => o.win)).size;

    const BAR_MIN = 18, BAR_SPAN = 112;
    const barH = turn => Math.round(BAR_MIN + (turn / maxT) * BAR_SPAN);

    /* ---- 1. แท่งผู้มาใช้สิทธิข้ามยุค + ป้ายสูงสุด/ต่ำสุด/ปีปัจจุบัน + Hover Preview ---- */
    const ovHtml = elections.map((o, i) => {
      const c = hc(o);
      const isMax = o.turn === maxT;
      const isMin = o.turn === minT;
      const isCur = o.y === CURY;
      const cls = 'hovc' + (isMax ? ' is-max' : '') + (isMin ? ' is-min' : '') + (isCur ? ' is-cur' : '');
      const flag = isMax ? '<span class="hflag">★ สูงสุด</span>' : (isMin ? '<span class="hflag">ต่ำสุด</span>' : '');
      return '<button class="' + cls + '" type="button" data-y="' + o.y + '" data-party="' + esc(o.party) + '"'
        + ' style="--bc:' + c + ';--bd:' + (i * 42) + 'ms"'
        + ' aria-label="พ.ศ. ' + o.y + ' · ' + esc(o.win) + ' · ผู้ใช้สิทธิ ' + o.turn + '%"'
        + previewAttrs(o, c) + '>'
        + flag
        + '<span class="hv">' + o.turn + '%</span>'
        + '<span class="hb" style="height:' + barH(o.turn) + 'px"></span>'
        + '<span class="hy">' + o.y + '</span>'
        + '</button>';
    }).join('');

    // พรรค/กลุ่มที่เคยชนะ (เรียงตามจำนวนครั้งมาก→น้อย)
    const partyCounts = {};
    elections.forEach(o => { partyCounts[o.party] = (partyCounts[o.party] || 0) + 1; });
    const partyOrder = Object.keys(partyCounts).sort((a, b) => partyCounts[b] - partyCounts[a]);
    const partyChipsHtml = partyOrder.map(p => {
      const c = HPC[p] || '#9AA3AE';
      return '<button class="hov-pchip" type="button" data-p="' + esc(p) + '" style="--pc:' + c + '">'
        + '<i style="background:' + c + '"></i><span>' + esc(p) + '</span><b>' + partyCounts[p] + '</b></button>';
    }).join('');

    /* ---- 2. โครง HTML หลักของ #histView ---- */
    hostView.innerHTML =
      '<div class="statrow">'
      + '<div class="tile" style="--tc:#00E5FF"><div class="v" id="bk-st-count">0</div><div class="l">การเลือกตั้งผู้ว่าฯ กทม.</div><div class="ratio"><i data-r="100"></i></div></div>'
      + '<div class="tile" style="--tc:#27AAE1"><div class="v">2518–2569</div><div class="l">ช่วงปี พ.ศ. (51 ปี)</div><div class="ratio"><i data-r="84"></i></div></div>'
      + '<div class="tile alt" style="--tc:#00A651"><div class="v" id="bk-st-win">0</div><div class="l">ผู้ชนะ (ไม่นับซ้ำคน)</div><div class="ratio"><i data-r="67"></i></div></div>'
      + '<div class="tile" style="--tc:#F2A03D"><div class="v" id="bk-st-gap">0</div><div class="l">ปีที่เว้นว่างนานสุด (2556→2565)</div><div class="ratio"><i data-r="75"></i></div></div>'
      + '</div>'
      + '<p class="hintro">ประมวล<b>การเลือกตั้งผู้ว่าราชการกรุงเทพมหานครทุกครั้ง</b> ตั้งแต่ครั้งแรก พ.ศ. 2518 '
      + 'จนถึงครั้งล่าสุด พ.ศ. 2569 รวม ' + elections.length + ' ครั้ง พร้อมผู้ชนะ คะแนน คู่แข่งอันดับ 2 และเหตุการณ์การเมือง '
      + 'ที่ทำให้คนกรุงเทพฯ ต้องเว้นว่างจากการเลือกผู้ว่าฯ ของตัวเองไปหลายช่วง '
      + '(ยุคแต่งตั้ง 2520–2528 และยุค คสช. 2557–2565)</p>'

      + '<div class="sec-head">'
      + '<div><span class="kick">Turnout at a Glance</span><h1>ผู้มาใช้สิทธิ<span class="o">ข้ามยุค</span></h1></div>'
      + '<p>ความสูงของแท่ง = ร้อยละผู้มาใช้สิทธิ · สีตามพรรค/กลุ่มของผู้ชนะ · แตะแท่งเพื่อข้ามไปการ์ด หรือแตะชื่อพรรคเพื่อไฮไลต์</p>'
      + '</div>'
      + '<div class="panelbox hovbox">'
      + '  <div class="hov-stage" id="hovStage">'
      + '    <div class="hov-avg" id="hovAvg"><span>เฉลี่ย ' + avgT.toFixed(1) + '%</span></div>'
      + '    <div class="hov" id="hov">' + ovHtml + '</div>'
      + '  </div>'
      + '  <div class="hov-parties" id="hovParties">' + partyChipsHtml + '</div>'
      + '  <div class="hovlgd">ต่ำสุด <b>13.35%</b> (2518 · ครั้งแรก) → สูงสุด <b>63.98%</b> (2556 · สุขุมพันธุ์ vs พงศพัศ) · เฉลี่ยทั้ง 12 ครั้ง <b>' + avgT.toFixed(2) + '%</b> · ล่าสุด 2569 อยู่ที่ <b>52.79%</b></div>'
      + '</div>'

      + '<div class="sec-head">'
      + '<div><span class="kick">Trends &amp; Analysis</span><h1>แนวโน้ม<span class="o">&amp; วิเคราะห์</span></h1></div>'
      + '<p>เส้นแนวโน้มผู้ว่าฯ กทม. ข้ามยุค · กด <b>เล่นไล่ปี</b> หรือลากแถบเลื่อนเพื่อดูการเปลี่ยนแปลงทีละสมัย (กดจุดบนกราฟเพื่อไปการ์ด)</p>'
      + '</div>'
      + '<div class="panelbox bkk-anbox" id="bkkAnPanel">'
      + '  <div class="bkk-antabs" id="bkkAnTabs">'
      + '    <button class="bkk-antab is-on" type="button" data-k="turnout">ผู้มาใช้สิทธิ (%)</button>'
      + '    <button class="bkk-antab" type="button" data-k="votes">คะแนนผู้ชนะ (ล้าน)</button>'
      + '    <button class="bkk-antab" type="button" data-k="gap">ผู้ชนะ vs อันดับ 2</button>'
      + '  </div>'
      + '  <div class="bkk-anhead">'
      + '    <div class="bkk-anmetric"><span class="bkk-anbig" id="bkkAnBig">—</span><span class="bkk-ansub" id="bkkAnSub"></span></div>'
      + '    <div class="bkk-anyr" id="bkkAnYr"></div>'
      + '  </div>'
      + '  <div class="bkk-anchart" id="bkkAnChart"></div>'
      + '  <div class="bkk-anplay">'
      + '    <button class="bkk-anpbtn" id="bkkAnPlay" type="button"><svg class="mdico"><use href="#i-play"></use></svg> เล่นไล่ปี</button>'
      + '    <input class="bkk-anscrub" id="bkkAnScrub" type="range" min="0" max="' + (elections.length - 1) + '" value="' + (elections.length - 1) + '" aria-label="เลื่อนไล่ปีเลือกตั้ง กทม.">'
      + '    <span class="bkk-anhint">ลากเพื่อไล่ปีเอง</span>'
      + '  </div>'
      + '  <div class="bkk-anlgd" id="bkkAnLgd"></div>'
      + '</div>'

      + '<div class="sec-head">'
      + '<div><span class="kick">The Timeline</span><h1>ไทม์ไลน์<span class="o">ผู้ว่าฯ กทม.</span></h1></div>'
      + '<p>เรียงตามเวลา · แถบสองเส้นในการ์ดคือคะแนนผู้ชนะเทียบกับอันดับ 2 (อ้างอิงกับคะแนนสูงสุดตลอดกาล)</p>'
      + '</div>'
      + '<div class="bkk-toolbar" id="bkkToolbar"></div>'
      + '<div class="htl" id="htl"></div>'

      + '<p class="hintro" style="margin-top:20px">ที่มาข้อมูล: วิกิพีเดีย — <b>การเลือกตั้งผู้ว่าราชการกรุงเทพมหานคร</b> และ <b>รายชื่อผู้ว่าราชการกรุงเทพมหานคร</b> · '
      + 'ผลปี 2569 จากการนับคะแนนอย่างไม่เป็นทางการ · อยากดูไทม์ไลน์การเลือกตั้ง ส.ส. ทั้งประเทศ 2476–2569 '
      + 'ไปที่หน้า <a href="timeline.html" style="color:var(--orange-deep);text-decoration:underline">ประวัติการเลือกตั้ง</a></p>';

    /* ---- 3. Count-up ตัวเลขสถิติ + แถบสี + กราฟแท่งเด้งขึ้น + เส้นค่าเฉลี่ย ---- */
    function countUp(node, target) {
      if (!node) return;
      if (reducedMotion) { node.textContent = target; return; }
      const t0 = performance.now();
      (function step(t) {
        const p = Math.min(1, (t - t0) / 850), e = 1 - Math.pow(1 - p, 3);
        node.textContent = Math.round(target * e);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
      setTimeout(() => { node.textContent = target; }, 950);
    }
    countUp(el('bk-st-count'), elections.length);
    countUp(el('bk-st-win'), uniqueWinners);
    countUp(el('bk-st-gap'), 9);
    requestAnimationFrame(() => {
      hostView.querySelectorAll('.tile .ratio i[data-r]').forEach(bar => {
        bar.style.width = bar.getAttribute('data-r') + '%';
      });
      const hovEl = el('hov');
      if (hovEl) hovEl.classList.add('is-ready');
      alignAvgLine();
    });

    function alignAvgLine() {
      const stage = el('hovStage'), avgEl = el('hovAvg'), firstBar = hostView.querySelector('#hov .hovc .hb');
      if (!stage || !avgEl || !firstBar) return;
      const sr = stage.getBoundingClientRect();
      const br = firstBar.getBoundingClientRect();
      if (!sr.height || !br.height) return;
      const baseBottom = sr.bottom - br.bottom;
      avgEl.style.bottom = Math.round(baseBottom + barH(avgT)) + 'px';
    }
    setTimeout(alignAvgLine, 120);
    window.addEventListener('resize', alignAvgLine, { passive: true });

    /* ---- 4. กราฟเส้น "แนวโน้ม & วิเคราะห์" (OWID Playable SVG) ---- */
    (function initTrendChart() {
      const N = elections.length;
      const chart = el('bkkAnChart'), scrub = el('bkkAnScrub'), btn = el('bkkAnPlay');
      const elBig = el('bkkAnBig'), elSub = el('bkkAnSub'), elYr = el('bkkAnYr'), lg = el('bkkAnLgd');
      if (!chart || !scrub || !btn) return;

      const W = 880, H = 310, mL = 48, mR = 22, mT = 20, mB = 42;
      const plotW = W - mL - mR, plotH = H - mT - mB;
      const xAt = i => mL + (N <= 1 ? plotW / 2 : (i / (N - 1)) * plotW);
      const yAt = (v, tab) => {
        const f = Math.max(0, Math.min(1, (v - tab.ymin) / (tab.ymax - tab.ymin)));
        return mT + (1 - f) * plotH;
      };

      const TABS = {
        turnout: {
          ymin: 0, ymax: 75, ticks: [0, 15, 30, 45, 60, 75],
          ref: avgT, refLabel: 'เฉลี่ย ' + avgT.toFixed(1) + '%',
          fmtTick: t => t + '%',
          val: o => o.turn,
          readout: o => [o.turn.toFixed(2) + '%', 'ผู้มาใช้สิทธิ · ' + o.win + ' (' + o.party + ')']
        },
        votes: {
          ymin: 0, ymax: 1.7, ticks: [0, 0.4, 0.8, 1.0, 1.2, 1.6],
          ref: 1.0, refLabel: '1 ล้านคะแนน',
          fmtTick: t => t === 0 ? '0' : t.toFixed(1) + 'ล.',
          val: o => o.votes / 1e6,
          readout: o => [fmt(o.votes), 'คะแนนผู้ชนะ · ' + o.win + (o.pct ? ' (' + o.pct + '%)' : '')]
        },
        gap: {
          ymin: 0, ymax: 1.7, ticks: [0, 0.4, 0.8, 1.2, 1.6],
          ref: null, refLabel: '',
          fmtTick: t => t === 0 ? '0' : t.toFixed(1) + 'ล.',
          val: o => o.votes / 1e6,
          val2: o => (o.runV || 0) / 1e6,
          readout: o => {
            const diff = o.runV ? (o.votes - o.runV) : null;
            return [diff != null ? '+' + fmt(diff) : '—', 'นำอันดับ 2 (' + o.run + ' ' + fmt(o.runV) + ')'];
          }
        }
      };

      let curKey = 'turnout', curIdx = N - 1, raf = null, guard = null, playing = false;

      function buildSVG(key, upto) {
        const tab = TABS[key];
        const gid = 'bkkAnGrad_' + key;
        let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="กราฟแนวโน้มเลือกตั้งผู้ว่าฯ กทม.">'
          + '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">'
          + '<stop offset="0%" stop-color="var(--green)" stop-opacity="0.28"/>'
          + '<stop offset="100%" stop-color="var(--green)" stop-opacity="0.01"/>'
          + '</linearGradient></defs>';

        tab.ticks.forEach(tk => {
          const y = yAt(tk, tab);
          s += '<line class="ban-grid" x1="' + mL + '" y1="' + y.toFixed(1) + '" x2="' + (W - mR) + '" y2="' + y.toFixed(1) + '"/>';
          s += '<text class="ban-axis" x="' + (mL - 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end">' + tab.fmtTick(tk) + '</text>';
        });
        if (tab.ref != null) {
          const ry = yAt(tab.ref, tab);
          s += '<line class="ban-ref" x1="' + mL + '" y1="' + ry.toFixed(1) + '" x2="' + (W - mR) + '" y2="' + ry.toFixed(1) + '"/>';
          s += '<text class="ban-axis" x="' + (W - mR - 2) + '" y="' + (ry - 5).toFixed(1) + '" text-anchor="end" style="fill:var(--green)">' + tab.refLabel + '</text>';
        }
        elections.forEach((o, i) => {
          const x = xAt(i);
          s += '<text class="ban-yr" x="' + x.toFixed(1) + '" y="' + (H - mB + 20) + '" text-anchor="middle">' + o.y + '</text>';
        });

        const pts = [];
        for (let i = 0; i <= upto && i < N; i++) {
          const o = elections[i];
          pts.push({
            x: xAt(i), y: yAt(tab.val(o), tab),
            y2: tab.val2 ? yAt(tab.val2(o), tab) : null,
            o: o, col: hc(o)
          });
        }

        if (pts.length) {
          if (key === 'gap') {
            const poly = pts.map((p, j) => (j ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ')
              + ' ' + pts.slice().reverse().map(p => 'L' + p.x.toFixed(1) + ' ' + p.y2.toFixed(1)).join(' ') + ' Z';
            s += '<path d="' + poly + '" fill="url(#' + gid + ')"/>';
            const d2 = pts.map((p, j) => (j ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y2.toFixed(1)).join(' ');
            s += '<path class="ban-line2" d="' + d2 + '"/>';
          } else {
            const base = yAt(tab.ymin, tab);
            const area = 'M' + pts[0].x.toFixed(1) + ' ' + base.toFixed(1) + ' '
              + pts.map(p => 'L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ')
              + ' L' + pts[pts.length - 1].x.toFixed(1) + ' ' + base.toFixed(1) + ' Z';
            s += '<path d="' + area + '" fill="url(#' + gid + ')"/>';
          }

          const d1 = pts.map((p, j) => (j ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
          s += '<path class="ban-line" d="' + d1 + '"/>';

          pts.forEach(p => {
            if (key === 'gap') {
              s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y2.toFixed(1) + '" r="3.2" fill="var(--muted)" opacity=".85">'
                + '<title>พ.ศ. ' + p.o.y + ' อันดับ 2: ' + esc(p.o.run) + ' · ' + fmt(p.o.runV) + ' คะแนน</title></circle>';
            }
            s += '<circle class="ban-dot" data-jump-y="' + p.o.y + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.4" stroke="' + p.col + '">'
              + '<title>พ.ศ. ' + p.o.y + ' · ' + esc(p.o.win) + ' · ' + fmt(p.o.votes) + ' คะแนน (' + p.o.turn + '%)</title></circle>';
          });
          const last = pts[pts.length - 1];
          s += '<circle class="ban-head" data-jump-y="' + last.o.y + '" cx="' + last.x.toFixed(1) + '" cy="' + last.y.toFixed(1) + '" r="6.5" fill="' + last.col + '" style="cursor:pointer"/>';
        }
        return s + '</svg>';
      }

      function renderLegend(key) {
        if (!lg) return;
        if (key === 'gap') {
          lg.innerHTML = '<span><i style="background:var(--green)"></i>คะแนนผู้ชนะ</span>'
            + '<span><i style="background:var(--muted)"></i>คะแนนอันดับ 2</span>'
            + '<span><i style="background:color-mix(in srgb,var(--green) 35%,transparent)"></i>พื้นที่สี = ระยะห่างคะแนน</span>';
        } else if (key === 'votes') {
          lg.innerHTML = '<span><i style="background:var(--green)"></i>เส้นแนวโน้มคะแนนผู้ชนะ (จุดสีตามพรรค)</span>'
            + '<span><i style="background:color-mix(in srgb,var(--green) 55%,var(--muted))"></i>เส้นประ = หมุดหมาย 1 ล้านคะแนน</span>';
        } else {
          lg.innerHTML = '<span><i style="background:var(--green)"></i>ร้อยละผู้มาใช้สิทธิ (จุดสีตามพรรคผู้ชนะ)</span>'
            + '<span><i style="background:color-mix(in srgb,var(--green) 55%,var(--muted))"></i>เส้นประ = ค่าเฉลี่ย ' + avgT.toFixed(1) + '%</span>';
        }
      }

      function setFrame(idx) {
        curIdx = idx;
        if (+scrub.value !== idx) scrub.value = idx;
        chart.innerHTML = buildSVG(curKey, idx);
        const o = elections[idx], r = TABS[curKey].readout(o);
        elBig.textContent = r[0];
        elSub.textContent = r[1];
        elYr.textContent = 'พ.ศ. ' + o.y;
      }

      function setBtn() {
        const ic = typeof window.MDICO === 'function'
          ? window.MDICO(playing ? 'pause' : 'play')
          : (playing ? '⏸' : '▶');
        btn.innerHTML = ic + (playing ? ' หยุด' : ' เล่นไล่ปี');
      }
      function stopPlay() {
        if (raf) cancelAnimationFrame(raf);
        if (guard) clearTimeout(guard);
        raf = null; guard = null; playing = false; setBtn();
      }
      function play() {
        stopPlay(); playing = true; setBtn();
        const dur = 2400, t0 = performance.now();
        (function step(t) {
          const p = Math.min(1, (t - t0) / dur);
          setFrame(Math.round(p * (N - 1)));
          if (p < 1) raf = requestAnimationFrame(step);
          else { raf = null; playing = false; setBtn(); }
        })(t0);
        guard = setTimeout(() => { if (playing) { stopPlay(); setFrame(N - 1); } }, dur + 600);
      }

      hostView.querySelectorAll('#bkkAnTabs .bkk-antab').forEach(tb => {
        tb.addEventListener('click', () => {
          if (tb.classList.contains('is-on') && !playing) { play(); return; }
          hostView.querySelectorAll('#bkkAnTabs .bkk-antab').forEach(x => x.classList.remove('is-on'));
          tb.classList.add('is-on');
          curKey = tb.getAttribute('data-k');
          renderLegend(curKey);
          setFrame(N - 1);
          play();
        });
      });
      btn.addEventListener('click', () => { if (playing) stopPlay(); else play(); });
      scrub.addEventListener('input', () => { stopPlay(); setFrame(+scrub.value); });
      chart.addEventListener('click', e => {
        const dot = e.target.closest('[data-jump-y]');
        if (dot) jumpToYear(Number(dot.getAttribute('data-jump-y')));
      });

      renderLegend('turnout');
      setFrame(N - 1);
    })();

    /* ---- 5. State + Global Overlays (Ambient Glow, Scrubber, Compare, Auto-Tour) ---- */
    const host = el('htl');
    const state = {
      asc: true,
      era: 'all',
      kind: 'all',
      party: 'all',
      q: '',
      ambient: !reducedMotion,
      compare: [] // array of election years (max 2)
    };
    let rowObserver = null;
    let activeRowEl = null;

    // 5A. Ambient Glow
    const ambEl = document.createElement('div');
    ambEl.className = 'bkk-ambient';
    ambEl.setAttribute('aria-hidden', 'true');
    ambEl.innerHTML = '<div class="bkk-ambient-beam"></div>';
    document.body.insertBefore(ambEl, document.body.firstChild);

    // 5B. Side Scrubber (Desktop >= 1220px)
    const scrubEl = document.createElement('aside');
    scrubEl.className = 'bkk-scrubber';
    scrubEl.setAttribute('aria-label', 'แถบข้ามยุคไทม์ไลน์ กทม.');
    scrubEl.innerHTML =
      '<div class="bkk-sc-yr" id="bkk-sc-yr">2518</div>'
      + '<div class="bkk-sc-bar"><i id="bkk-sc-prog"></i></div>'
      + '<div class="bkk-sc-dots">'
      + ERAS.map(er =>
          '<button class="bkk-sc-dot" type="button" data-era="' + er.id + '" style="--dc:' + er.color + '" aria-label="' + er.label + '">'
          + '<span class="sc-tip">' + er.label + ' (' + er.range + ')</span></button>'
        ).join('')
      + '</div>'
      + '<button class="bkk-sc-nav" type="button" id="bkk-sc-top" title="ขึ้นต้นไทม์ไลน์">▲</button>'
      + '<button class="bkk-sc-nav" type="button" id="bkk-sc-bot" title="ลงท้ายไทม์ไลน์">▼</button>';
    document.body.appendChild(scrubEl);

    // 5C. Floating Compare Tray + Modal
    const cmpTray = document.createElement('div');
    cmpTray.className = 'bkk-cmptray';
    cmpTray.setAttribute('aria-live', 'polite');
    document.body.appendChild(cmpTray);

    const cmpModal = document.createElement('div');
    cmpModal.className = 'bkk-cmpmodal';
    cmpModal.innerHTML = '<div class="bkk-cmpbox" id="bkk-cmp-box"></div>';
    document.body.appendChild(cmpModal);
    cmpModal.addEventListener('click', e => {
      if (e.target === cmpModal || e.target.closest('.bkk-cmp-close')) closeCompareModal();
    });

    // 5D. Auto-Tour HUD
    const tourHud = document.createElement('div');
    tourHud.className = 'bkk-tourhud';
    tourHud.innerHTML =
      '<div class="th-top">'
      + '<span class="th-badge" id="bkk-th-badge">พ.ศ. 2515</span>'
      + '<div class="th-info"><div class="th-title" id="bkk-th-title"></div><div class="th-sub" id="bkk-th-sub"></div></div>'
      + '<div class="th-ctrls">'
      + '<button class="th-btn" type="button" id="bkk-th-prev" title="ก่อนหน้า">⏮</button>'
      + '<button class="th-btn primary" type="button" id="bkk-th-play" title="หยุด/เล่นต่อ">⏸</button>'
      + '<button class="th-btn" type="button" id="bkk-th-next" title="ถัดไป">⏭</button>'
      + '<button class="th-btn spd" type="button" id="bkk-th-spd" title="เปลี่ยนความเร็ว">1x</button>'
      + '<button class="th-btn" type="button" id="bkk-th-close" title="ปิดทัวร์">✕</button>'
      + '</div></div>'
      + '<div class="th-prog"><i id="bkk-th-prog-i"></i></div>';
    document.body.appendChild(tourHud);

    /* ---- 6. Toolbar ---- */
    const toolsEl = el('bkkToolbar');
    if (toolsEl) {
      toolsEl.innerHTML =
        '<div class="bkk-trow">'
        + '<div class="bkk-search">'
        + '<input type="text" id="bkk-q" placeholder="ค้นหาปี พ.ศ., ผู้ว่าฯ, คู่แข่ง, พรรค หรือเหตุการณ์ (เช่น ชัชชาติ, จำลอง, 1 ล้าน, ม.44)..." autocomplete="off">'
        + '<button class="bkk-sclr" id="bkk-q-clr" type="button" aria-label="ล้างคำค้น">×</button>'
        + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
        + '</div>'
        + '<select class="bkk-sel" id="bkk-kind" aria-label="กรองตามประเภท">'
        + '<option value="all">ทุกประเภท</option>'
        + '<option value="election">เฉพาะการเลือกตั้ง</option>'
        + '<option value="event">เฉพาะเหตุการณ์/แต่งตั้ง</option>'
        + '<option value="map">เฉพาะปีที่มีแผนที่รายเขต</option>'
        + '</select>'
        + '<select class="bkk-sel" id="bkk-party" aria-label="กรองตามพรรค/กลุ่มผู้ชนะ">'
        + '<option value="all">ผู้ชนะตามพรรค/กลุ่ม: ทั้งหมด</option>'
        + partyOrder.map(p => '<option value="' + esc(p) + '">' + esc(p) + ' (' + partyCounts[p] + ' ครั้ง)</option>').join('')
        + '</select>'
        + '<button class="bkk-sortbtn" id="bkk-sort" type="button" aria-label="สลับลำดับการเรียง">'
        + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4v16M7 4 4 7M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/></svg>'
        + '<span id="bkk-sort-lbl">เก่า → ใหม่</span>'
        + '</button>'
        + '<button class="bkk-tourbtn" id="bkk-tour-start" type="button">'
        + '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg><span>ทัวร์ประวัติศาสตร์</span>'
        + '</button>'
        + '<button class="bkk-cmp-preset" id="bkk-cmp-quick" type="button" title="เทียบการเลือกตั้ง 2565 vs 2569 ทันที">⚖ เทียบ 2565 vs 2569</button>'
        + '</div>'
        + '<div class="bkk-eras" id="bkk-eras">'
        + '<button class="bkk-erapill is-on" type="button" data-era="all">ทุกยุค (2515–2569)</button>'
        + ERAS.map(er => '<button class="bkk-erapill" type="button" data-era="' + er.id + '">' + er.label + ' (' + er.range + ')</button>').join('')
        + '<button class="bkk-reset" id="bkk-reset" type="button">↺ ล้างตัวกรอง</button>'
        + '</div>'
        + '<div class="bkk-meta-row">'
        + '<span id="bkk-tlcount"></span>'
        + '<button class="bkk-amb-toggle' + (state.ambient ? '' : ' is-off') + '" id="bkk-amb-btn" type="button" title="เปิด/ปิดแสงพื้นหลังเปลี่ยนสีตามยุค">'
        + '<i class="bkk-amb-dot"></i><span>แสงบรรยากาศตามยุค: ' + (state.ambient ? 'เปิด' : 'ปิด') + '</span></button>'
        + '</div>';
    }

    /* ---- 7. ตัวกรอง & เรนเดอร์การ์ดไทม์ไลน์ ---- */
    const IC_MAP = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 20 3 17V4l6 3 6-3 6 3v13l-6 3-6-3Z"/><path d="M9 7v13M15 4v13"/></svg>';
    function btnRow(o) {
      if (o.y === CURY && HASMAP) return '<div class="hbtnrow">'
        + '<button class="hbtn" type="button" onclick="setView(\'gov\')">' + IC_MAP + 'ดูแผนที่ผลปี ' + o.y + '</button>'
        + '<button class="hbtn" type="button" onclick="setView(\'sum\')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/></svg>สรุปคะแนน</button></div>';
      if (YMAP[o.y]) return '<div class="hbtnrow"><a class="hbtn" href="bangkok.html?y=' + o.y + '">' + IC_MAP + 'เปิดแผนที่รายเขตปี ' + o.y + '</a></div>';
      return '';
    }

    function matchFilter(o) {
      if (state.era !== 'all' && eraOf(o).id !== state.era) return false;
      if (state.kind === 'election' && o.ev) return false;
      if (state.kind === 'event' && !o.ev) return false;
      if (state.kind === 'map' && (o.ev || !YMAP[o.y])) return false;
      if (state.party !== 'all' && (o.ev || o.party !== state.party)) return false;
      if (state.q) {
        const q = state.q.toLowerCase();
        const hay = [o.y, o.date, o.win, o.party, o.run, o.runP, o.note, o.t, o.d].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }
    function hasActiveFilter() {
      return state.era !== 'all' || state.kind !== 'all' || state.party !== 'all' || !!state.q;
    }

    function attachCardTilt(card) {
      if (!card || !finePointer || reducedMotion) return;
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const rx = ((y / r.height) - 0.5) * -5.8;
        const ry = ((x / r.width) - 0.5) * 5.8;
        card.style.setProperty('--mx', x.toFixed(1) + 'px');
        card.style.setProperty('--my', y.toFixed(1) + 'px');
        card.classList.add('is-tilting');
        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-2px)';
      });
      card.addEventListener('mouseleave', () => {
        card.classList.remove('is-tilting');
        card.style.transform = '';
      });
    }

    function buildRowEl(o, lr) {
      const era = eraOf(o);
      const row = document.createElement('div');
      if (o.ev) {
        const isUp = o.evKind === 'up';
        row.className = 'hrow ev ' + lr;
        row.style.setProperty('--nc', o.c);
        row.setAttribute('data-y', o.y);
        row.setAttribute('data-era', era.id);
        row.setAttribute('data-col', o.c);
        row.setAttribute('data-title', o.t);
        row.setAttribute('data-sub', 'เหตุการณ์ พ.ศ. ' + o.y);
        row.innerHTML =
          '<div class="hyr"><b>' + o.y + '</b><small>เหตุการณ์</small></div>'
          + '<div class="hnode"></div>'
          + '<div class="hev ' + (isUp ? 'is-up' : 'is-coup') + '" id="hc-ev-' + o.y + '">'
          + '<div class="eic">' + o.ic + '</div>'
          + '<div><div class="et">' + esc(o.t) + '</div><div class="ed">' + esc(o.d) + '</div></div>'
          + '</div>';
        return row;
      }

      const c = hc(o);
      const wpc = (o.votes / maxV * 100).toFixed(1);
      const rpc = o.runV ? (o.runV / maxV * 100).toFixed(1) : 0;
      const diff = o.runV ? (o.votes - o.runV) : null;
      const ratio = o.runV ? (o.votes / o.runV) : null;
      const isClose = ratio != null && ratio < 1.25;
      const isCur = o.y === CURY;
      const pf = photoOf(o);
      const picked = state.compare.indexOf(o.y) >= 0;

      row.className = 'hrow ' + lr + (isCur ? ' is-cur-year' : '');
      row.style.setProperty('--nc', c);
      row.setAttribute('data-y', o.y);
      row.setAttribute('data-era', era.id);
      row.setAttribute('data-col', c);
      row.setAttribute('data-title', 'พ.ศ. ' + o.y + ' · ' + o.win + ' (' + o.party + ')');
      row.setAttribute('data-sub', fmt(o.votes) + ' คะแนน · ผู้ใช้สิทธิ ' + o.turn + '%');

      const marginHtml = diff != null
        ? '<div class="hmargin">'
          + '<span class="hm-pill' + (isClose ? ' is-close' : '') + '">'
          + (isClose ? 'สูสี! ' : '') + 'ห่างอันดับ 2: +' + fmt(diff) + ' คะแนน (' + ratio.toFixed(2) + 'x)</span>'
          + '<span>' + (o.pct ? 'ครองเสียง ' + o.pct + '%' : '') + '</span>'
          + '</div>'
        : '';

      row.innerHTML =
        '<div class="hyr"><b>' + o.y + '</b><small>ครั้งที่ ' + o.no + '</small></div>'
        + '<div class="hnode"></div>'
        + '<div class="hcard" id="hc-' + o.y + '" style="--wc:' + c + '">'
        + '  <div class="hch">'
        + '    <span class="hdt">' + esc(o.date) + '</span>'
        + '    <span class="hsys">' + (o.cand ? 'ผู้สมัคร ' + o.cand + ' คน' : 'ครั้งที่ ' + o.no) + '</span>'
        + (isCur ? '    <span class="hcur-badge"><i></i>กำลังดูปีนี้</span>' : '')
        + '    <span class="hturn">ผู้ใช้สิทธิ <b>' + o.turn + '%</b></span>'
        + '  </div>'
        + '  <div class="hwin" data-gov-name="' + esc(o.win) + '" data-gov-year="' + o.y + '" data-gov-party="' + esc(o.party) + '" data-gov-votes="' + o.votes + '" data-gov-pct="' + (o.pct || '') + '"'
        + (o.ballot ? ' data-gov-no="' + o.ballot + '"' : '')
        + previewAttrs(o, c)
        + ' style="cursor:pointer" title="แตะเพื่อดูการ์ดประวัติ ' + esc(o.win) + '">'
        + '    <div class="hav" style="background:' + c + '">' + esc(o.ini)
        + (pf ? '<img src="' + encodeURI(pf) + '" alt="' + esc(o.win) + '" loading="lazy" decoding="async" onerror="this.remove()">' : '')
        + '    </div>'
        + '    <div><div class="hwn">' + esc(o.win) + partyLogoHtml(o.party) + '<span class="hpt" style="background:' + c + '">' + esc(o.party) + '</span></div>'
        + '      <div class="hws">' + fmt(o.votes) + ' <em>คะแนน' + (o.pct ? ' · ' + o.pct + '%' : '') + '</em></div></div>'
        + '  </div>'
        + '  <div class="hbars">'
        + '    <div class="hbl is-win" title="ผู้ชนะ: ' + esc(o.win) + ' · ' + fmt(o.votes) + ' คะแนน"><span class="hbt"><i style="width:' + wpc + '%;background:' + c + ';--sd:60ms"></i></span><span class="hbn">' + fmt(o.votes) + '</span></div>'
        + '    <div class="hbl" title="อันดับ 2: ' + esc(o.run) + ' · ' + fmt(o.runV) + ' คะแนน"><span class="hbt"><i style="width:' + rpc + '%;background:var(--line-2);--sd:150ms"></i></span><span class="hbn">' + (o.runV ? fmt(o.runV) : '—') + '</span></div>'
        + '  </div>'
        + marginHtml
        + '  <div class="hrun"><span class="rl">อันดับ 2</span>'
        + '    <b data-gov-name="' + esc(o.run) + '" data-gov-year="' + o.y + '" data-gov-party="' + esc(o.runP) + '" data-gov-votes="' + (o.runV || '') + '" style="cursor:pointer;text-decoration:underline" title="แตะเพื่อดูการ์ดประวัติ ' + esc(o.run) + '">' + esc(o.run) + '</b>'
        + '    <span class="rl">· ' + esc(o.runP) + '</span>'
        + '    <button class="hcard-cmp' + (picked ? ' is-picked' : '') + '" type="button" data-cmp-y="' + o.y + '">' + (picked ? '✓ เลือกเทียบแล้ว' : '+ เทียบ') + '</button>'
        + '  </div>'
        + '  <p class="hnote">' + esc(o.note) + '</p>'
        + btnRow(o)
        + '</div>';

      attachCardTilt(row.querySelector('.hcard'));
      return row;
    }

    function initObserver() {
      if (rowObserver) rowObserver.disconnect();
      const rows = [].slice.call(host.querySelectorAll('.hrow'));
      if (!('IntersectionObserver' in window)) {
        rows.forEach(r => r.classList.add('is-visible'));
        return;
      }
      rowObserver = new IntersectionObserver(entries => {
        entries.forEach(x => { if (x.isIntersecting) x.target.classList.add('is-visible'); });
      }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
      rows.forEach(r => rowObserver.observe(r));
      setTimeout(() => {
        if (isHistVisible() && rows.length && !rows.some(r => r.classList.contains('is-visible'))) {
          rows.forEach(r => r.classList.add('is-visible'));
        }
      }, 900);
    }

    function renderTimeline() {
      const base = state.asc ? HIST.slice() : HIST.slice().reverse();
      const list = base.filter(matchFilter);

      host.innerHTML = '';
      const railBg = document.createElement('div');
      railBg.className = 'htl-rail-bg';
      const railFill = document.createElement('div');
      railFill.className = 'htl-rail-fill';
      railFill.id = 'htl-rail-fill';
      railFill.innerHTML = '<span class="htl-rail-spark"></span>';
      host.appendChild(railBg);
      host.appendChild(railFill);

      const nEl = list.filter(o => !o.ev).length;
      const nEv = list.filter(o => o.ev).length;
      const cntEl = el('bkk-tlcount');
      if (cntEl) {
        cntEl.textContent = hasActiveFilter()
          ? 'แสดง ' + nEl + ' การเลือกตั้ง · ' + nEv + ' เหตุการณ์ (จากทั้งหมด ' + HIST.length + ' รายการ)'
          : elections.length + ' การเลือกตั้ง · ' + eventsCount + ' เหตุการณ์สำคัญ';
      }
      const rstBtn = el('bkk-reset');
      if (rstBtn) rstBtn.classList.toggle('show', hasActiveFilter());

      if (!list.length) {
        const emp = document.createElement('div');
        emp.className = 'bkk-empty';
        emp.innerHTML = '<b>ไม่พบข้อมูลที่ตรงกับเงื่อนไข</b>ลองเปลี่ยนคำค้นหาหรือเลือกช่วงยุคอื่น<br>'
          + '<button type="button" id="bkk-emp-reset">แสดงทั้งหมด</button>';
        host.appendChild(emp);
        emp.querySelector('#bkk-emp-reset').addEventListener('click', resetFilters);
        updateScrollEffects();
        return;
      }

      let lastEraId = null;
      list.forEach((o, idx) => {
        const era = eraOf(o);
        if (era.id !== lastEraId) {
          lastEraId = era.id;
          const sep = document.createElement('div');
          sep.className = 'htl-era-sep';
          sep.setAttribute('data-era-sep', era.id);
          sep.innerHTML = '<div class="htl-era-chip" style="--ec:' + era.color + '">'
            + '<i class="era-dot"></i><span>' + era.label + '</span><small>' + era.range + '</small></div>';
          host.appendChild(sep);
        }
        host.appendChild(buildRowEl(o, idx % 2 === 0 ? 'left' : 'right'));
      });

      activeRowEl = null;
      setTimeout(() => {
        initObserver();
        updateScrollEffects();
      }, 40);
    }

    /* ---- 8. Helpers: Visibility, Filter Reset & Jump-to-Year ---- */
    function isHistVisible() {
      return hostView.style.display !== 'none' && hostView.offsetParent !== null;
    }

    function resetFilters() {
      state.era = 'all'; state.kind = 'all'; state.party = 'all'; state.q = '';
      const qEl = el('bkk-q'); if (qEl) qEl.value = '';
      const qClr = el('bkk-q-clr'); if (qClr) qClr.classList.remove('show');
      const kEl = el('bkk-kind'); if (kEl) kEl.value = 'all';
      const pEl = el('bkk-party'); if (pEl) pEl.value = 'all';
      hostView.querySelectorAll('#bkk-eras .bkk-erapill').forEach(p => {
        p.classList.toggle('is-on', p.getAttribute('data-era') === 'all');
      });
      syncBarPartyFilter('');
      renderTimeline();
    }

    function jumpToYear(y) {
      if (!el('hc-' + y)) resetFilters();
      setTimeout(() => {
        const card = el('hc-' + y);
        if (!card) return;
        const row = card.closest('.hrow');
        if (row) row.classList.add('is-visible');
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.remove('flash');
        void card.offsetWidth;
        card.classList.add('flash');
        setTimeout(() => card.classList.remove('flash'), 1600);
      }, 60);
    }

    function syncBarPartyFilter(party) {
      const hovEl = el('hov');
      if (!hovEl) return;
      hovEl.classList.toggle('has-pf', !!party);
      hovEl.querySelectorAll('.hovc').forEach(b => {
        b.classList.toggle('is-pf', !!party && b.getAttribute('data-party') === party);
      });
      hostView.querySelectorAll('#hovParties .hov-pchip').forEach(ch => {
        ch.classList.toggle('is-on', !!party && ch.getAttribute('data-p') === party);
      });
    }

    /* ---- 9. Scroll Engine: Progress Rail + Active Pulse + Scrubber + Ambient Glow ---- */
    let scrollTicking = false;
    function updateScrollEffects() {
      scrollTicking = false;
      const visible = isHistVisible();
      if (!visible) {
        scrubEl.classList.remove('is-shown');
        ambEl.classList.remove('is-on');
        cmpTray.classList.remove('show');
        if (tour.active) stopTour();
        return;
      }

      const rect = host.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const focusY = vh * 0.42;

      const railFill = el('htl-rail-fill');
      const totalH = Math.max(1, rect.height);
      const progPx = Math.max(0, Math.min(totalH, focusY - rect.top));
      const progPct = Math.max(0, Math.min(1, progPx / totalH));
      if (railFill) {
        railFill.style.height = progPx.toFixed(1) + 'px';
        railFill.classList.toggle('has-progress', progPx > 24 && progPx < totalH - 12);
      }

      const inTimeline = rect.top < vh * 0.68 && rect.bottom > 140;
      scrubEl.classList.toggle('is-shown', inTimeline);
      ambEl.classList.toggle('is-on', state.ambient);
      if (state.compare.length) cmpTray.classList.add('show');

      const scProg = el('bkk-sc-prog');
      if (scProg) scProg.style.height = (progPct * 100).toFixed(1) + '%';

      const rows = host.querySelectorAll('.hrow');
      let best = null, bestDist = Infinity;
      rows.forEach(r => {
        const rr = r.getBoundingClientRect();
        const cy = rr.top + Math.min(rr.height * 0.35, 90);
        const d = Math.abs(cy - focusY);
        if (d < bestDist) { bestDist = d; best = r; }
      });

      if (best && best !== activeRowEl) {
        if (activeRowEl) activeRowEl.classList.remove('is-active');
        activeRowEl = best;
        activeRowEl.classList.add('is-active', 'is-visible');

        const col = activeRowEl.getAttribute('data-col') || '#27AAE1';
        const yr = activeRowEl.getAttribute('data-y') || '';
        const eraId = activeRowEl.getAttribute('data-era') || '';
        const eraObj = ERAS.find(e => e.id === eraId);

        document.documentElement.style.setProperty('--bkk-rail-c', col);
        document.documentElement.style.setProperty('--bkk-amb', col);
        document.documentElement.style.setProperty('--bkk-amb-2', eraObj ? eraObj.color : '#0089A9');

        const scYr = el('bkk-sc-yr');
        if (scYr && yr) scYr.textContent = yr;
        scrubEl.querySelectorAll('.bkk-sc-dot').forEach(dot => {
          dot.classList.toggle('is-on', dot.getAttribute('data-era') === eraId);
        });
      }
    }

    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollEffects);
      }
    }, { passive: true });
    window.addEventListener('resize', updateScrollEffects, { passive: true });

    /* ---- 10. โหมดเทียบ 2 สมัยข้างกัน (Compare Mode) ---- */
    const findByY = y => elections.find(o => o.y === y) || null;

    function toggleCompare(y) {
      const idx = state.compare.indexOf(y);
      if (idx >= 0) state.compare.splice(idx, 1);
      else {
        if (state.compare.length >= 2) state.compare.shift();
        state.compare.push(y);
      }
      syncCompareUI();
    }

    function syncCompareUI() {
      host.querySelectorAll('.hcard-cmp[data-cmp-y]').forEach(btn => {
        const y = Number(btn.getAttribute('data-cmp-y'));
        const on = state.compare.indexOf(y) >= 0;
        btn.classList.toggle('is-picked', on);
        btn.textContent = on ? '✓ เลือกเทียบแล้ว' : '+ เทียบ';
      });
      if (!state.compare.length || !isHistVisible()) {
        cmpTray.classList.remove('show');
        return;
      }
      const a = findByY(state.compare[0]);
      const b = state.compare[1] ? findByY(state.compare[1]) : null;
      const slotA = a
        ? '<span class="cmp-slot"><i style="background:' + hc(a) + '"></i>พ.ศ. ' + a.y
          + ' <button type="button" data-rm="' + a.y + '" aria-label="เอาออก">×</button></span>'
        : '';
      const slotB = b
        ? '<span class="cmp-slot"><i style="background:' + hc(b) + '"></i>พ.ศ. ' + b.y
          + ' <button type="button" data-rm="' + b.y + '" aria-label="เอาออก">×</button></span>'
        : '<span class="cmp-slot empty">เลือกอีก 1 ปี...</span>';

      cmpTray.innerHTML =
        slotA + '<span class="cmp-vs">VS</span>' + slotB
        + '<button class="cmp-go" type="button" id="bkk-cmp-open"' + (b ? '' : ' disabled') + '>⚖ เทียบ 2 สมัยนี้</button>'
        + '<button class="cmp-clear" type="button" id="bkk-cmp-clr">ล้าง</button>';
      cmpTray.classList.add('show');

      cmpTray.querySelectorAll('[data-rm]').forEach(bEl => {
        bEl.addEventListener('click', () => toggleCompare(Number(bEl.getAttribute('data-rm'))));
      });
      const openBtn = el('bkk-cmp-open');
      if (openBtn) openBtn.addEventListener('click', openCompareModal);
      const clrBtn = el('bkk-cmp-clr');
      if (clrBtn) clrBtn.addEventListener('click', () => { state.compare = []; syncCompareUI(); });
    }

    function compareColHtml(o) {
      const c = hc(o), pf = photoOf(o);
      const diff = o.runV ? (o.votes - o.runV) : null;
      return '<div class="bkk-cmp-col" style="--cc:' + c + '">'
        + '<div class="bkk-cmp-yr"><b>พ.ศ. ' + o.y + '</b><span>ครั้งที่ ' + o.no + ' · ' + esc(o.date) + '</span></div>'
        + '<div class="bkk-cmp-win" data-gov-name="' + esc(o.win) + '" data-gov-year="' + o.y + '" data-gov-party="' + esc(o.party) + '" data-gov-votes="' + o.votes + '" data-gov-pct="' + (o.pct || '') + '"'
        + (o.ballot ? ' data-gov-no="' + o.ballot + '"' : '') + ' title="แตะเพื่อดูการ์ดประวัติ ' + esc(o.win) + '">'
        + '  <div class="bkk-cmp-av" style="background:' + c + '">' + esc(o.ini)
        + (pf ? '<img src="' + encodeURI(pf) + '" alt="' + esc(o.win) + '" onerror="this.remove()">' : '') + '</div>'
        + '  <div><div style="font-family:Kanit;font-weight:600;font-size:1rem;color:var(--ink)">' + esc(o.win) + partyLogoHtml(o.party) + '</div>'
        + '    <div style="font-size:.78rem;color:var(--muted)">' + esc(o.party) + ' · ' + fmt(o.votes) + ' คะแนน' + (o.pct ? ' (' + o.pct + '%)' : '') + '</div></div>'
        + '</div>'
        + '<div style="font-size:.79rem;color:var(--ink-2);padding-top:8px;border-top:1px dashed var(--line)">'
        + 'อันดับ 2: <b data-gov-name="' + esc(o.run) + '" data-gov-year="' + o.y + '" data-gov-party="' + esc(o.runP) + '" data-gov-votes="' + (o.runV || '') + '" style="cursor:pointer;text-decoration:underline">' + esc(o.run) + '</b> (' + esc(o.runP) + ' · ' + fmt(o.runV) + ')'
        + (diff != null ? '<div style="font-size:.74rem;color:var(--muted);margin-top:2px">ห่างอันดับ 2: +' + fmt(diff) + ' คะแนน</div>' : '')
        + '</div>'
        + '<p style="font-size:.8rem;color:var(--muted);line-height:1.55;margin:2px 0 0">' + esc(o.note) + '</p>'
        + (YMAP[o.y] ? '<div style="margin-top:auto"><a class="hbtn" href="bangkok.html?y=' + o.y + '">' + IC_MAP + 'เปิดแผนที่ปี ' + o.y + ' →</a></div>' : '')
        + '</div>';
    }

    function metricRowHtml(label, valA, valB, fmtA, fmtB, maxVal, colA, colB, deltaTxt) {
      const wA = valA == null ? 0 : Math.min(100, Math.max(4, (valA / (maxVal || 1)) * 100));
      const wB = valB == null ? 0 : Math.min(100, Math.max(4, (valB / (maxVal || 1)) * 100));
      return '<div class="bkk-cmp-mrow">'
        + '<div class="bkk-cmp-mval left"><b style="color:' + colA + '">' + fmtA + '</b>'
        + '<div class="bkk-cmp-mtrack"><i style="width:' + wA.toFixed(1) + '%;background:' + colA + '"></i></div></div>'
        + '<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><span class="bkk-cmp-mlabel">' + label + '</span>'
        + (deltaTxt ? '<span class="bkk-cmp-delta">' + deltaTxt + '</span>' : '') + '</div>'
        + '<div class="bkk-cmp-mval right"><b style="color:' + colB + '">' + fmtB + '</b>'
        + '<div class="bkk-cmp-mtrack"><i style="width:' + wB.toFixed(1) + '%;background:' + colB + '"></i></div></div>'
        + '</div>';
    }

    function openCompareModal() {
      if (state.compare.length < 2) return;
      let a = findByY(state.compare[0]), b = findByY(state.compare[1]);
      if (!a || !b) return;
      if (a.y > b.y) { const t = a; a = b; b = t; }

      const colA = hc(a), colB = hc(b);
      const tDiff = b.turn - a.turn;
      const vDiff = b.votes - a.votes;
      const mA = a.runV ? (a.votes - a.runV) : null;
      const mB = b.runV ? (b.votes - b.runV) : null;
      const mDiff = (mA != null && mB != null) ? (mB - mA) : null;
      const pDiff = (a.pct != null && b.pct != null) ? (b.pct - a.pct) : null;
      const cDiff = (b.cand || 0) - (a.cand || 0);

      const box = el('bkk-cmp-box');
      box.innerHTML =
        '<div class="bkk-cmp-head">'
        + '<h2>⚖ เทียบเลือกตั้งผู้ว่าฯ กทม. พ.ศ. ' + a.y + ' vs ' + b.y + '</h2>'
        + '<button class="bkk-cmp-close" type="button" aria-label="ปิด">✕</button>'
        + '</div>'
        + '<div class="bkk-cmp-grid">' + compareColHtml(a) + compareColHtml(b) + '</div>'
        + '<div class="bkk-cmp-metrics">'
        + metricRowHtml('ผู้มาใช้สิทธิ', a.turn, b.turn, a.turn.toFixed(2) + '%', b.turn.toFixed(2) + '%', 75, colA, colB, (tDiff >= 0 ? '+' : '') + tDiff.toFixed(2) + '%')
        + metricRowHtml('คะแนนผู้ชนะ', a.votes, b.votes, fmt(a.votes), fmt(b.votes), Math.max(a.votes, b.votes, maxV), colA, colB, (vDiff >= 0 ? '+' : '') + fmt(vDiff))
        + metricRowHtml('สัดส่วนคะแนนผู้ชนะ', a.pct, b.pct, a.pct != null ? a.pct + '%' : '—', b.pct != null ? b.pct + '%' : '—', 100, colA, colB, pDiff != null ? ((pDiff >= 0 ? '+' : '') + pDiff.toFixed(2) + '%') : '')
        + metricRowHtml('ระยะห่างอันดับ 2', mA, mB, fmt(mA), fmt(mB), Math.max(mA || 0, mB || 0, 1), colA, colB, mDiff != null ? ((mDiff >= 0 ? '+' : '') + fmt(mDiff)) : '')
        + metricRowHtml('จำนวนผู้สมัคร', a.cand, b.cand, (a.cand || '—') + ' คน', (b.cand || '—') + ' คน', Math.max(a.cand || 0, b.cand || 0, 31), colA, colB, cDiff === 0 ? 'เท่ากัน' : ((cDiff > 0 ? '+' : '') + cDiff + ' คน'))
        + '</div>';
      cmpModal.classList.add('open');
    }
    function closeCompareModal() { cmpModal.classList.remove('open'); }

    /* ---- 11. โหมดทัวร์ประวัติศาสตร์อัตโนมัติ (Auto-Tour) ---- */
    const tour = {
      active: false, paused: false, idx: 0,
      speeds: [{ label: '1x', ms: 4200 }, { label: '1.5x', ms: 2800 }, { label: '2x', ms: 1900 }],
      spdIdx: 0, t0: 0, elapsed: 0, raf: null, focusEl: null
    };
    const tourRows = () => [].slice.call(host.querySelectorAll('.hrow'));

    function startTour() {
      const rows = tourRows();
      if (!rows.length) return;
      tour.active = true; tour.paused = false;
      const curIdx = activeRowEl ? rows.indexOf(activeRowEl) : 0;
      tour.idx = (curIdx >= 0 && curIdx < rows.length - 1) ? curIdx : 0;
      tourHud.classList.add('show');
      cmpTray.classList.add('with-tour');
      const sb = el('bkk-tour-start');
      if (sb) { sb.classList.add('is-on'); sb.querySelector('span').textContent = 'หยุดทัวร์'; }
      focusTourStep(tour.idx);
    }

    function stopTour() {
      tour.active = false; tour.paused = false;
      if (tour.raf) cancelAnimationFrame(tour.raf);
      tour.raf = null;
      if (tour.focusEl) tour.focusEl.classList.remove('is-tour-focus');
      tour.focusEl = null;
      tourHud.classList.remove('show');
      cmpTray.classList.remove('with-tour');
      const sb = el('bkk-tour-start');
      if (sb) { sb.classList.remove('is-on'); sb.querySelector('span').textContent = 'ทัวร์ประวัติศาสตร์'; }
    }

    function focusTourStep(i) {
      const rows = tourRows();
      if (!rows.length) { stopTour(); return; }
      tour.idx = Math.max(0, Math.min(rows.length - 1, i));
      const row = rows[tour.idx];
      if (tour.focusEl) tour.focusEl.classList.remove('is-tour-focus');
      tour.focusEl = row;
      row.classList.add('is-visible', 'is-tour-focus');
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });

      const col = row.getAttribute('data-col') || '#27AAE1';
      const yr = row.getAttribute('data-y') || '';
      const badge = el('bkk-th-badge');
      badge.textContent = 'พ.ศ. ' + yr + ' · ' + (tour.idx + 1) + '/' + rows.length;
      badge.style.setProperty('--thc', col);
      el('bkk-th-title').textContent = row.getAttribute('data-title') || '';
      el('bkk-th-sub').textContent = row.getAttribute('data-sub') || '';
      el('bkk-th-play').textContent = tour.paused ? '▶' : '⏸';
      tourHud.style.setProperty('--thc', col);

      tour.elapsed = 0; tour.t0 = performance.now();
      if (tour.raf) cancelAnimationFrame(tour.raf);
      if (!tour.paused) tour.raf = requestAnimationFrame(tickTour);
      else el('bkk-th-prog-i').style.width = '0%';
    }

    function tickTour(now) {
      if (!tour.active || tour.paused) return;
      const dur = tour.speeds[tour.spdIdx].ms;
      tour.elapsed = now - tour.t0;
      const p = Math.min(1, tour.elapsed / dur);
      el('bkk-th-prog-i').style.width = (p * 100).toFixed(1) + '%';
      if (p >= 1) {
        const rows = tourRows();
        if (tour.idx + 1 < rows.length) focusTourStep(tour.idx + 1);
        else {
          tour.paused = true;
          el('bkk-th-play').textContent = '↻';
          el('bkk-th-sub').textContent = 'จบการทัวร์ประวัติผู้ว่าฯ กทม. แล้ว · กด ↻ เพื่อเริ่มใหม่';
        }
        return;
      }
      tour.raf = requestAnimationFrame(tickTour);
    }

    el('bkk-th-prev').addEventListener('click', () => focusTourStep(tour.idx - 1));
    el('bkk-th-next').addEventListener('click', () => focusTourStep(tour.idx + 1));
    el('bkk-th-close').addEventListener('click', stopTour);
    el('bkk-th-play').addEventListener('click', () => {
      const rows = tourRows();
      if (tour.paused && tour.idx >= rows.length - 1 && tour.elapsed >= tour.speeds[tour.spdIdx].ms) {
        tour.paused = false; focusTourStep(0); return;
      }
      tour.paused = !tour.paused;
      el('bkk-th-play').textContent = tour.paused ? '▶' : '⏸';
      if (!tour.paused) { tour.t0 = performance.now() - tour.elapsed; tour.raf = requestAnimationFrame(tickTour); }
      else if (tour.raf) cancelAnimationFrame(tour.raf);
    });
    el('bkk-th-spd').addEventListener('click', () => {
      tour.spdIdx = (tour.spdIdx + 1) % tour.speeds.length;
      el('bkk-th-spd').textContent = tour.speeds[tour.spdIdx].label;
    });
    window.addEventListener('wheel', () => {
      if (tour.active && !tour.paused) {
        tour.paused = true;
        el('bkk-th-play').textContent = '▶';
        if (tour.raf) cancelAnimationFrame(tour.raf);
      }
    }, { passive: true });

    /* ---- 12. Event Listeners ทั้งหมด ---- */
    // คลิกแท่งภาพรวม → เลื่อนไปการ์ดปีนั้น
    el('hov').addEventListener('click', e => {
      const b = e.target.closest('.hovc');
      if (b) jumpToYear(Number(b.getAttribute('data-y')));
    });

    // คลิกชิปพรรคใต้กราฟแท่ง → ไฮไลต์แท่ง + กรองไทม์ไลน์พร้อมกัน
    el('hovParties').addEventListener('click', e => {
      const ch = e.target.closest('.hov-pchip'); if (!ch) return;
      const p = ch.getAttribute('data-p');
      const next = state.party === p ? 'all' : p;
      state.party = next;
      const pSel = el('bkk-party'); if (pSel) pSel.value = next;
      syncBarPartyFilter(next === 'all' ? '' : next);
      if (tour.active) stopTour();
      renderTimeline();
    });

    // คลิกปุ่ม "+ เทียบ" ในการ์ด
    host.addEventListener('click', e => {
      const cmpBtn = e.target.closest('.hcard-cmp[data-cmp-y]');
      if (cmpBtn) toggleCompare(Number(cmpBtn.getAttribute('data-cmp-y')));
    });

    // Toolbar controls
    const qEl = el('bkk-q'), qClr = el('bkk-q-clr');
    if (qEl) {
      qEl.addEventListener('input', () => {
        state.q = qEl.value.trim();
        if (qClr) qClr.classList.toggle('show', !!state.q);
        if (tour.active) stopTour();
        renderTimeline();
      });
    }
    if (qClr) {
      qClr.addEventListener('click', () => {
        qEl.value = ''; state.q = ''; qClr.classList.remove('show'); renderTimeline(); qEl.focus();
      });
    }
    const kEl = el('bkk-kind');
    if (kEl) kEl.addEventListener('change', () => { state.kind = kEl.value; if (tour.active) stopTour(); renderTimeline(); });
    const pEl = el('bkk-party');
    if (pEl) pEl.addEventListener('change', () => {
      state.party = pEl.value;
      syncBarPartyFilter(state.party === 'all' ? '' : state.party);
      if (tour.active) stopTour();
      renderTimeline();
    });
    hostView.querySelectorAll('#bkk-eras .bkk-erapill').forEach(pill => {
      pill.addEventListener('click', () => {
        state.era = pill.getAttribute('data-era');
        hostView.querySelectorAll('#bkk-eras .bkk-erapill').forEach(x => x.classList.toggle('is-on', x === pill));
        if (tour.active) stopTour();
        renderTimeline();
      });
    });
    const resetBtn = el('bkk-reset');
    if (resetBtn) resetBtn.addEventListener('click', resetFilters);
    const sortBtn = el('bkk-sort'), sortLbl = el('bkk-sort-lbl');
    if (sortBtn) {
      sortBtn.addEventListener('click', () => {
        state.asc = !state.asc;
        if (sortLbl) sortLbl.textContent = state.asc ? 'เก่า → ใหม่' : 'ใหม่ → เก่า';
        if (tour.active) stopTour();
        renderTimeline();
      });
    }
    const tourStartBtn = el('bkk-tour-start');
    if (tourStartBtn) tourStartBtn.addEventListener('click', () => { if (tour.active) stopTour(); else startTour(); });
    const cmpQuickBtn = el('bkk-cmp-quick');
    if (cmpQuickBtn) {
      cmpQuickBtn.addEventListener('click', () => {
        state.compare = [2565, 2569];
        syncCompareUI();
        openCompareModal();
      });
    }
    const ambBtn = el('bkk-amb-btn');
    if (ambBtn) {
      ambBtn.addEventListener('click', () => {
        state.ambient = !state.ambient;
        ambBtn.classList.toggle('is-off', !state.ambient);
        ambBtn.querySelector('span').textContent = 'แสงบรรยากาศตามยุค: ' + (state.ambient ? 'เปิด' : 'ปิด');
        updateScrollEffects();
      });
    }

    // Scrubber controls
    scrubEl.querySelectorAll('.bkk-sc-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const targetEra = dot.getAttribute('data-era');
        const sep = host.querySelector('[data-era-sep="' + targetEra + '"]');
        if (!sep) {
          resetFilters();
          setTimeout(() => {
            const s2 = host.querySelector('[data-era-sep="' + targetEra + '"]');
            if (s2) s2.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 70);
        } else {
          sep.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
    el('bkk-sc-top').addEventListener('click', () => host.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    el('bkk-sc-bot').addEventListener('click', () => {
      const rows = host.querySelectorAll('.hrow');
      if (rows.length) rows[rows.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // Escape key
    window.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (cmpModal.classList.contains('open')) closeCompareModal();
      else if (tour.active) stopTour();
    });

    // เฝ้าดูการสลับแท็บ (เมื่อซ่อน #histView ให้ซ่อน Ambient/Scrubber/Tray และหยุด Tour ทันที)
    syncExternal = () => {
      alignAvgLine();
      updateScrollEffects();
      syncCompareUI();
    };
    if ('MutationObserver' in window) {
      new MutationObserver(() => {
        requestAnimationFrame(updateScrollEffects);
      }).observe(hostView, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    }

    /* เริ่มเรนเดอร์ครั้งแรก */
    renderTimeline();
  }

  window.BKKHIST = HIST;
  window.BKKHPC = HPC;
  window.BKKrenderHist = renderHist;
})();
