/* local.js — แท็บ "ท้องถิ่น" ในหน้ารายเขต (index.html)
   นายก อบจ. · นายกเทศมนตรี · นายก อบต. + ทีมบริหาร/สภา ของทุก อปท. ในจังหวัด

   ใช้แผนที่ ซูม แผง และแผ่นล่าง (มือถือ) ชุดเดียวกับโหมด ส.ส. ผ่าน window.ELMAP ที่ index.html เปิดไว้
   ตอนเปิดแท็บนี้ ELLOCAL.active = true → index.html ส่งการวาดรายการ/รายละเอียด/ค้นหา/ทูลทิป/การแตะแผนที่มาที่นี่
   ข้อมูล (สร้างด้วย fetch-local.js):
   - local/pao.js       นายก อบจ. 76 จังหวัด (ผลเลือกตั้ง ไทยพีบีเอส + นายกปัจจุบัน NLC) — ใช้ลงสีแผนที่ประเทศ
   - local/pao-team.js  ทีมบริหาร/สภา อบจ. — โหลดตอนกดกางครั้งแรก
   - local/pao-hist.js  นายก อบจ. ย้อนหลัง 2547–2563 จากวิกิพีเดีย (สร้างด้วย fetch-pao-hist.js) — โหลดตอนเลือกรอบเก่า/เปิดจังหวัด/ค้นหา
   - local/index.js + local/<Slug>.js  เทศบาล/อบต. ทุกแห่ง เฉพาะจังหวัดที่ทำแล้ว (โหลดตอนกดเข้าไป) */
(function () {
  const E = window.ELMAP; if (!E) return;          // ปีเก่า (ผังที่นั่ง) ไม่มีแผนที่รายจังหวัด → ไม่มีแท็บนี้
  const IDX = window.LOCAL_INDEX || {};
  const MODE_KEY = 'md-election-mode', CB_KEY = 'md-local-colorby';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  /* โหมดอังกฤษ (js/i18n.js แปลทีละก้อนข้อความด้วยชุด election): ชื่อคน ชื่อกลุ่มการเมืองท้องถิ่น และชื่ออำเภอ/ตำบล/อปท.
     คงเป็นภาษาไทย (translate="no" — ยังไม่มีชื่ออังกฤษที่ตรวจแล้ว) · ข้อความที่มีตัวเลข/วันที่/ชื่อปนอยู่ห่อเป็น <span> แยกก้อน
     ให้คำแปลตรงทั้งก้อน · หน้านี้โหลดใหม่ตอนสลับภาษา (data-switch="reload") จึงเช็กภาษาครั้งเดียวได้ */
  const EN = !!(window.MDI18N && window.MDI18N.lang === 'en');
  const SP = EN ? ' ' : '';                          // ไทยเขียนติดกัน (อ.เกาะลันตา) · อังกฤษต้องเว้นวรรคก่อนชื่อที่คงเป็นไทย
  const nm = s => `<span translate="no">${esc(s)}</span>`;
  const gname = g => !g ? '' : /^(กลุ่ม|ทีม)/.test(g) ? nm(g) : `<span>${esc(g)}</span>`;   // ชื่อกลุ่ม = ชื่อเฉพาะ · พรรค/"อิสระ" แปลได้
  const MK = EN ? 'M' : 'ท';                          // วงกลมที่ตั้งเทศบาล (Municipality)
  const NODATA = '#D9E5EC';                         // = สีจังหวัดไม่มีข้อมูลของโหมด ส.ส. (style.css มีสีโหมดมืดให้แล้ว)
  const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m6 9 6 6 6-6"/></svg>';
  const ARR = '<svg class="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 6 6 6-6 6"/></svg>';
  const AI_SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>';
  const pctOf = (n, d) => (n != null && d > 0) ? ((n * 100) / d).toFixed(2) + '%' : '';
  function aiBarHTML(attrs, hasBallot) {
    if (!window.EASKAI) return ''; // สวิตช์อยู่ใน index.html
    return `<div class="cdai"><span class="cdai-hd">${AI_SPARK}ถาม AI</span>` +
      `<button type="button" class="cdai-btn pri" data-ai="sum"${attrs}>สรุปผลนี้</button>` +
      (hasBallot ? `<button type="button" class="cdai-btn" data-ai="ballot"${attrs}>บัตรเสีย &amp; โหวตโน</button>` : '') +
      `<button type="button" class="cdai-btn" data-ai="ask"${attrs}>ถามเอง…</button></div>`;
  }

  /* ── ประเภท อปท. ── */
  const SPX = 'ท้องถิ่นรูปแบบพิเศษ';   // ประเภทของเมืองพัทยาตามที่ NLC บันทึก (กทม. อยู่หน้า กทม. ไม่อยู่ในข้อมูลนี้)
  const TYPES = {
    อบจ: { s: 'อบจ.', l: 'องค์การบริหารส่วนจังหวัด', c: '#6B7F92', r: 0 },
    ทน: { s: 'ทน.', l: 'เทศบาลนคร', c: '#B2457A', r: 1 },
    ทม: { s: 'ทม.', l: 'เทศบาลเมือง', c: '#D08A1E', r: 2 },
    ทต: { s: 'ทต.', l: 'เทศบาลตำบล', c: '#4F86B8', r: 3 },
    อบต: { s: 'อบต.', l: 'องค์การบริหารส่วนตำบล', c: '#7DAF8C', r: 4 },
    [SPX]: { s: 'พิเศษ', l: 'องค์กรปกครองส่วนท้องถิ่นรูปแบบพิเศษ', c: '#7B5EA7', r: 0.5, ttl: 'นายกเมืองพัทยา' },   // ttl = คำเรียกนายกบนการ์ด
  };
  /* NLC เขียนชื่อพัทยาเป็น "ท้องถิ่นรูปแบบพิเศษเมืองพัทยา" → ตัดชื่อประเภทออกตอนแสดง เหลือ "เมืองพัทยา" */
  const orgN = o => o.t === SPX && o.n.startsWith(SPX) ? o.n.slice(SPX.length) : o.n;
  const isMuni = o => o.t === 'ทต' || o.t === 'ทม' || o.t === 'ทน';
  /* วันเลือกตั้งทั่วไปรอบล่าสุด — นายกที่เริ่มวาระวันอื่น = ได้ตำแหน่ง "นอกรอบ"
     (เลือกตั้งใหม่หลังนายกคนเดิมพ้นตำแหน่ง / อปท. ที่เพิ่งยกฐานะ / พื้นที่ที่เลื่อนวันเลือกตั้ง) */
  const GENERAL = { อบจ: ['2568-02-01'], ทน: ['2568-05-11'], ทม: ['2568-05-11'], ทต: ['2568-05-11'], อบต: ['2569-01-11', '2569-01-18'], [SPX]: ['2569-06-28'] };   // พัทยาเลือกตั้งตามวาระของตัวเอง ไม่พร้อมเทศบาลทั่วประเทศ
  const GEN_LABEL = { อบจ: '1 ก.พ. 2568', ทน: '11 พ.ค. 2568', ทม: '11 พ.ค. 2568', ทต: '11 พ.ค. 2568', อบต: '11 ม.ค. 2569' };
  const termOf = o => !o.m ? 'none' : (GENERAL[o.t] || []).includes(o.m.s) ? 'gen' : 'off';
  /* เพศจากคำนำหน้า: ยศของผู้หญิงมีคำว่า "หญิง" ต่อท้ายเสมอ — ยศที่ไม่มีจึงนับเป็นชาย · ดร./ไม่มีคำนำหน้า = ระบุไม่ได้ */
  function sexOf(n) {
    if (!n) return 'na';
    const w = n.split(/\s/)[0];
    if (/^(นางสาว|นาง)/.test(w)) return 'f';
    if (/^นาย/.test(w)) return 'm';
    if (/หญิง/.test(w)) return 'f';
    if (/^(พล|พัน|ร้อย|นาวา|เรือ|จ่า|ดาบ|สิบ|ว่าที่|จ\.|ส\.|พ\.|ร\.|น\.)/.test(w)) return 'm';
    return 'na';
  }
  const SCHEMES = {
    type: { b: 'ประเภท', key: o => o.t,
      cats: [['อบต', 'อบต.', TYPES.อบต.c], ['ทต', 'เทศบาลตำบล', TYPES.ทต.c], ['ทม', 'เทศบาลเมือง', TYPES.ทม.c], ['ทน', 'เทศบาลนคร', TYPES.ทน.c], [SPX, 'เมืองพัทยา (รูปแบบพิเศษ)', TYPES[SPX].c]],
      note: 'สีพื้นตำบล = อปท. ที่ดูแลทั้งตำบล (ส่วนใหญ่คือ อบต.) · วงกลม ท = ที่ตั้งเทศบาล ซึ่งมักดูแลเฉพาะย่านชุมชน ขอบเขตจริงจึงเล็กกว่ารูปตำบล' },
    term: { b: 'ที่มาของวาระ', key: termOf,
      cats: [['gen', 'เลือกตั้งทั่วไป', '#8FA9BD'], ['off', 'ได้ตำแหน่งนอกรอบ', '#E3B341'], ['none', 'ไม่มีชื่อนายกในระบบ', '#C9CED3']],
      note: 'เลือกตั้งทั่วไปรอบล่าสุด: เทศบาล 11 พ.ค. 2568 · อบต. 11 ม.ค. 2569 — "นอกรอบ" คือเริ่มวาระวันอื่น เช่น เลือกตั้งใหม่หลังนายกคนเดิมพ้นตำแหน่ง หรือ อปท. ที่เพิ่งยกฐานะ' },
    sex: { b: 'เพศนายก', key: o => o.m ? sexOf(o.m.n) : 'na',
      cats: [['m', 'ชาย', '#6E8FB5'], ['f', 'หญิง', '#D0749A'], ['na', 'ระบุจากคำนำหน้าไม่ได้', '#C9CED3']],
      note: 'ดูจากคำนำหน้าชื่อ (นาย / นาง / นางสาว / ยศ) ตามที่บันทึกในระบบ NLC' },
  };
  let colorBy = SCHEMES[lsGet(CB_KEY)] ? lsGet(CB_KEY) : 'type';
  const schemeColor = o => { const S = SCHEMES[colorBy], k = S.key(o), c = S.cats.find(x => x[0] === k); return c ? c[2] : '#C9CED3'; };

  /* ── แผนที่ประเทศ: ลงสีตามนายก อบจ. 76 จังหวัด (local/pao.js) ──
     R = ผลเลือกตั้งนายก อบจ. ครั้งล่าสุดที่ไทยพีบีเอสมีคะแนน + R.nlc = นายกคนปัจจุบันในระบบ NLC
     ถ้านายกปัจจุบันไม่ใช่ผู้ชนะครั้งนั้น (เลือกตั้งใหม่ภายหลัง) → จัดเป็น "เปลี่ยนตัวหลังเลือกตั้ง" ไม่ลงสีตามผลเก่า */
  const PCB_KEY = 'md-local-pcolorby';
  const winOf = R => R && R.cands.find(c => c.win);
  const changed = R => !!(R && R.nlc && R.nlc.n && !R.nlc.same);
  const CHG = ['chg', 'เปลี่ยนตัวหลังเลือกตั้ง', '#B9A6CF'];
  const marginOf = R => R.cands.length < 2 ? null : (R.cands[0].pct || 0) - (R.cands[1].pct || 0);
  const PSCHEMES = {
    aff: { b: 'กลุ่ม/พรรคที่ส่ง', key: R => changed(R) ? 'chg' : (winOf(R).aff ? winOf(R).aff.n : 'local'),
      cats: () => {
        const seen = {}; Object.values(PAO || {}).forEach(R => { const w = winOf(R); if (!changed(R) && w && w.aff) (seen[w.aff.n] = seen[w.aff.n] || { a: w.aff, n: 0 }).n++; });
        return Object.values(seen).sort((a, b) => b.n - a.n).map(x => [x.a.n, x.a.n, x.a.c])
          .concat([['local', 'กลุ่มท้องถิ่น / อิสระ', '#8FA9BD'], CHG]);
      },
      note: 'ตามที่ไทยพีบีเอสระบุว่าผู้ชนะลงสมัครในนามพรรคหรือกลุ่มใด — นายก อบจ. ลงในนามกลุ่มได้ ไม่บังคับสังกัดพรรค' },
    inc: { b: 'แชมป์เก่า', key: R => changed(R) ? 'chg' : R.inc,
      cats: [['win', 'แชมป์เก่าชนะ', '#4D6B85'], ['conn', 'เครือข่าย/เครือญาติแชมป์เก่าชนะ', '#8FB0C8'], ['out', 'คนนอกเครือข่ายเดิมชนะ', '#E3B341'], CHG],
      note: 'แชมป์เก่า = นายก อบจ. คนก่อนหน้า · จัดกลุ่มตามไทยพีบีเอส' },
    margin: { b: 'ส่วนต่างคะแนน', key: R => { if (changed(R)) return 'chg'; const m = marginOf(R); return m == null ? 'single' : m < 5 ? 'm5' : m < 15 ? 'm15' : m < 30 ? 'm30' : 'm99'; },
      cats: [['m5', 'สูสี (ต่างไม่ถึง 5 จุด)', '#E9C46A'], ['m15', 'ต่าง 5–15 จุด', '#9CC3DF'], ['m30', 'ต่าง 15–30 จุด', '#5B95C2'], ['m99', 'นำขาด 30 จุดขึ้นไป', '#2E6A9E'], ['single', 'ผู้สมัครคนเดียว', '#C9CED3'], CHG],
      note: 'ส่วนต่าง = % คะแนนของอันดับ 1 ลบอันดับ 2 (คิดจากผู้มาใช้สิทธิ)' },
    round: { b: 'วันเลือกตั้ง', key: R => changed(R) ? 'chg' : R.held ? 'held' : 'early',
      cats: [['held', 'เลือกพร้อมกัน 1 ก.พ. 2568', '#7FA7C4'], ['early', 'เลือกไปก่อน (พ.ศ. 2565–2567)', '#C9A86A'], CHG],
      note: 'จังหวัดที่นายกคนก่อนลาออกก่อนครบวาระ ได้เลือกนายกใหม่ไปก่อนแล้ว จึงไม่ได้เลือกพร้อมกันเมื่อ 1 ก.พ. 2568' },
    sex: { b: 'เพศ', key: R => sexOf(R.nlc && R.nlc.n),
      cats: [['m', 'ชาย', '#6E8FB5'], ['f', 'หญิง', '#D0749A'], ['na', 'ระบุจากคำนำหน้าไม่ได้', '#C9CED3']],
      note: 'นายก อบจ. คนปัจจุบัน ดูจากคำนำหน้าชื่อในระบบ NLC' },
  };
  let pcolorBy = PSCHEMES[lsGet(PCB_KEY)] ? lsGet(PCB_KEY) : 'aff';
  const catsOf = S => typeof S.cats === 'function' ? S.cats() : S.cats;
  /* สีตามรอบล่าสุด (pao.js) — การ์ดนายกคนปัจจุบันใช้สีนี้เสมอ แม้แผนที่กำลังดูรอบย้อนหลัง */
  const pColorNow = th => { const R = PAO && PAO[th]; if (!R) return NODATA; const S = PSCHEMES[pcolorBy], k = S.key(R), c = catsOf(S).find(x => x[0] === k); return c ? c[2] : '#C9CED3'; };
  const pColor = th => isHist() ? hColor(th) : pColorNow(th);
  /* ป้ายสีแผนที่ประเทศของรอบที่เลือก: เฉพาะหมวดที่มีอย่างน้อย 1 จังหวัด */
  function pLegendHTML() {
    if (!PAO) return '';
    const hist = isHist(), S = hist ? HSCHEMES[hKey()] : PSCHEMES[pcolorBy], cnt = {};
    Object.values(hist ? HIST.r[round] : PAO).forEach(R => { const k = S.key(R); cnt[k] = (cnt[k] || 0) + 1; });
    return (hist ? hCats(S) : catsOf(S)).filter(c => cnt[c[0]]).map(c => `<span class="li"><span class="sw" style="background:${c[2]}"></span>${esc(c[1])}<b>${cnt[c[0]]}</b></span>`).join('');
  }

  /* ── ไฟล์ข้อมูล อบจ.: pao.js (ผล + นายกปัจจุบัน ~70KB) ตอนเปิดแท็บ · pao-team.js (ทีมบริหาร/สภา อบจ. ~380KB) ตอนกดกางครั้งแรก ── */
  let PAO = window.LOCAL_PAO || null, TEAM = window.LOCAL_PAO_TEAM || null;
  const reqs = {};
  function loadScript(src, get) {
    if (!reqs[src]) reqs[src] = new Promise(res => {
      const s = document.createElement('script'); s.src = src;
      s.onload = () => res(get()); s.onerror = () => { delete reqs[src]; res(null); };
      document.head.appendChild(s);
    });
    return reqs[src];
  }
  const ensurePao = () => PAO ? Promise.resolve(PAO) : loadScript('local/pao.js', () => (PAO = window.LOCAL_PAO || null));
  const ensureTeam = () => TEAM ? Promise.resolve(TEAM) : loadScript('local/pao-team.js', () => (TEAM = window.LOCAL_PAO_TEAM || null));
  // ดัชนีค้นหา อปท. ทุกจังหวัด (โหลดตอนพิมพ์ค้นหาครั้งแรก) · ทีมบริหาร/สภาของเทศบาล-อบต. ทีละจังหวัด (โหลดตอนกดกาง)
  const ensureSearch = () => window.LOCAL_SEARCH ? Promise.resolve(window.LOCAL_SEARCH) : loadScript('local/search.js', () => window.LOCAL_SEARCH || null);
  const provTeam = th => (window.LOCAL_TEAM || {})[th];
  const ensureProvTeam = th => provTeam(th) ? Promise.resolve(provTeam(th))
    : IDX[th] ? loadScript('local/' + IDX[th].s + '-team.js', () => provTeam(th) || null) : Promise.resolve(null);

  /* ── วันที่ (ต้นทางเก็บ พ.ศ. แบบ 2569-01-11) ── */
  const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function fmtDate(s, short) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); if (!m) return '';
    const y = +m[1] < 2400 ? +m[1] + 543 : +m[1];          // รับ ค.ศ. (ข้อมูลไทยพีบีเอส) ได้ด้วย
    return `${+m[3]} ${MON[+m[2] - 1]} ${short ? String(y).slice(-2) : y}`;
  }
  /* วันที่ไม่ครบของข้อมูลวิกิพีเดีย: บางจังหวัดมีแค่ปี (2551) หรือปี-เดือน (2550-06) */
  function fmtPart(s, short) {
    s = String(s || '');
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return fmtDate(s, short);
    const m = /^(\d{4})(?:-(\d{2}))?$/.exec(s); if (!m) return '';
    return m[2] ? `${MON[+m[2] - 1]} ${short ? m[1].slice(-2) : m[1]}` : short ? m[1] : 'ปี ' + m[1];
  }

  /* ── นายก อบจ. ย้อนหลัง 4 รอบ: local/pao-hist.js (fetch-pao-hist.js สร้างจากวิกิพีเดียภาษาไทย — แหล่งรอง) ──
     round = 'now' (รอบล่าสุดจาก pao.js) หรือ '2547' | '2551' | '2555' | '2563' — จำไว้แค่ในหน้านี้ ไม่เก็บลงเครื่อง
     1 รอบ = 1 วาระ 4 ปี: จังหวัดที่เลือกไม่พร้อมกันนับการเลือกตั้งครั้งแรกในช่วงนั้น
     e.none = รอบนั้นจังหวัดนี้ไม่มีเลือกตั้ง (นายกคนเดิมอยู่ต่อ) · e.next = คนที่ได้รับเลือกแทนระหว่างวาระ */
  const HROUNDS = [['2547', '2547'], ['2551', '2551'], ['2555', '2555–57'], ['2563', '2563']];
  const WIKI = 'https://th.wikipedia.org/wiki/การเลือกตั้งนายกองค์การบริหารส่วนจังหวัดในประเทศไทย_พ.ศ._';
  const HPAGES = { 2547: [2547], 2551: [2551], 2555: [2555, 2556, 2557], 2563: [2563] };
  const HCB_KEY = 'md-local-hcolorby';
  let HIST = window.LOCAL_PAO_HIST || null, round = 'now', hcolorBy = lsGet(HCB_KEY) || 'aff';
  const ensureHist = () => HIST ? Promise.resolve(HIST) : loadScript('local/pao-hist.js', () => (HIST = window.LOCAL_PAO_HIST || null));
  const isHist = () => round !== 'now' && !!HIST;
  const hLabel = rk => (HROUNDS.find(r => r[0] === rk) || [rk, rk])[1];
  const hEntry = th => (isHist() && HIST.r[round][th]) || null;
  const partyCol = p => (HIST && HIST.meta.parties[p]) || '#8FA9BD';
  const hWin = e => (e.c || []).find(c => c.win);
  const hRanked = e => (e.c || []).filter(c => c.v != null).sort((a, b) => b.v - a.v);
  const grpOf = x => x.g && x.g !== 'พรรค' + x.p && x.g !== x.p ? x.g : '';      // กลุ่ม "พรรคเพื่อไทย" ซ้ำกับชิปพรรค → ไม่แสดงซ้ำ
  const endTxt = s => String(s || '').replace(/พ\.ศ\.\s*/g, '').replace(/\s+/g, ' ').trim();
  const HNONE = ['none', 'ไม่มีเลือกตั้งในรอบนี้', '#D6C9AE'];
  const HSCHEMES = {
    aff: { b: 'พรรคที่หนุน', has: e => e.p || e.ind, key: e => e.none ? 'none' : e.p || (e.ind ? 'ind' : 'na'),
      cats: R => { const n = {}; Object.values(R).forEach(e => { if (!e.none && e.p) n[e.p] = (n[e.p] || 0) + 1; });
        return Object.keys(n).sort((a, b) => n[b] - n[a]).map(p => [p, 'พรรค' + p, partyCol(p)])
          .concat([['ind', 'อิสระ ไม่สังกัดพรรค', '#8FA9BD'], ['na', 'ไม่มีข้อมูลพรรค', '#C9CED3'], HNONE]); },
      note: 'พรรคที่วิกิพีเดียระบุว่าผู้ชนะสังกัดหรือได้รับการสนับสนุน — นายก อบจ. ลงในนามกลุ่มได้ ไม่บังคับสังกัดพรรค และหลายจังหวัดไม่มีข้อมูลพรรค' },
    inc: { b: 'แชมป์เก่า', has: e => e.inc, key: e => e.none ? 'none' : e.inc || 'na',
      cats: [['same', 'นายกคนเดิมได้อีกสมัย', '#4D6B85'], ['fam', 'นามสกุลเดียวกับนายกคนก่อน', '#8FB0C8'], ['back', 'อดีตนายกกลับมา', '#7FA88A'],
        ['new', 'นายกคนใหม่', '#E3B341'], ['first', 'จังหวัดตั้งใหม่ เลือกครั้งแรก', '#A98BC7'], ['na', 'ไม่มีข้อมูล', '#C9CED3'], HNONE],
      note: 'เทียบกับนายก อบจ. คนสุดท้ายก่อนเลือกตั้งรอบนี้ (รวมคนที่ได้รับเลือกแทนระหว่างวาระ) · นามสกุลเดียวกันไม่ได้แปลว่าเป็นญาติเสมอไป' },
    margin: { b: 'ส่วนต่างคะแนน', has: e => hRanked(e).length,
      key: e => { if (e.none) return 'none'; const v = hRanked(e); if (!v.length) return 'nov'; if (v.length < 2) return 'single';
        const m = (v[0].pct || 0) - (v[1].pct || 0); return m < 5 ? 'm5' : m < 15 ? 'm15' : m < 30 ? 'm30' : 'm99'; },
      cats: [['m5', 'สูสี (ต่างไม่ถึง 5 จุด)', '#E9C46A'], ['m15', 'ต่าง 5–15 จุด', '#9CC3DF'], ['m30', 'ต่าง 15–30 จุด', '#5B95C2'], ['m99', 'นำขาด 30 จุดขึ้นไป', '#2E6A9E'],
        ['single', 'ผู้สมัครคนเดียว', '#A9B4BE'], ['nov', 'ไม่มีข้อมูลคะแนน', '#C9CED3'], HNONE],
      note: 'ส่วนต่าง = % คะแนนของอันดับ 1 ลบอันดับ 2 (คิดจากคะแนนรวมของผู้สมัคร) · วิกิพีเดียมีคะแนนเฉพาะบางจังหวัด' },
    tenure: { b: 'ได้รับเลือกกี่รอบ', has: e => e.t, key: e => e.none ? 'none' : !e.t ? 'na' : e.t >= 4 ? 't4' : 't' + e.t,
      cats: [['t1', '1 รอบ', '#C6DBEA'], ['t2', '2 รอบ', '#8DB4D2'], ['t3', '3 รอบ', '#5687B3'], ['t4', '4–5 รอบ', '#2B5683'], ['na', 'ไม่มีข้อมูล', '#C9CED3'], HNONE],
      note: 'ผู้ชนะรอบนี้ได้เป็นนายก อบจ. จังหวัดเดียวกันกี่รอบ จากทั้งหมด 5 รอบ (2547 · 2551 · 2555–57 · 2563 · 2568) — นับการเลือกตั้งแทนระหว่างวาระด้วย' },
  };
  /* แบบลงสีที่ใช้ได้ในแต่ละรอบ = มีข้อมูลอย่างน้อย 5 จังหวัด (เช่น รอบ 2547 วิกิพีเดียแทบไม่มีพรรคและคะแนน) */
  const availMemo = {};
  const hAvail = rk => {
    if (!HIST || !HIST.r[rk]) return [];
    if (!availMemo[rk]) { const es = Object.values(HIST.r[rk]).filter(e => !e.none);
      availMemo[rk] = Object.keys(HSCHEMES).filter(k => es.filter(e => HSCHEMES[k].has(e)).length >= 5); }
    return availMemo[rk];
  };
  const hKey = () => { const av = hAvail(round); return av.includes(hcolorBy) ? hcolorBy : av.includes('aff') ? 'aff' : 'tenure'; };
  const hCats = S => typeof S.cats === 'function' ? S.cats(HIST.r[round]) : S.cats;
  const hColor = th => { const e = hEntry(th); if (!e) return NODATA; const S = HSCHEMES[hKey()], k = S.key(e), c = hCats(S).find(x => x[0] === k); return c ? c[2] : '#C9CED3'; };
  /* วันเลือกตั้งที่พบบ่อยที่สุดของรอบ (ใช้บอกว่าจังหวัดไหนเลือก "วันอื่น") */
  function hCommon(rk) {
    const f = {}; Object.values(HIST.r[rk]).forEach(e => { if (!e.none && e.d) f[e.d] = (f[e.d] || 0) + 1; });
    const d = Object.keys(f).sort((a, b) => f[b] - f[a])[0];
    return { d, n: f[d] || 0 };
  }

  /* ── โหลดข้อมูลทีละจังหวัด ── */
  const cache = {}, loading = {};
  function ensureLocal(th) {
    if (cache[th]) return Promise.resolve(cache[th]);
    if (!IDX[th]) return Promise.resolve(null);
    if (!loading[th]) loading[th] = new Promise(res => {
      const s = document.createElement('script'); s.src = 'local/' + IDX[th].s + '.js';
      s.onload = () => { cache[th] = (window.LOCAL_DATA || {})[th] || null; res(cache[th]); };
      s.onerror = () => { delete loading[th]; res(null); };
      document.head.appendChild(s);
    });
    return loading[th];
  }
  const byId = (D, id) => D.orgs.find(o => o.id === +id);
  const primaryOrg = (D, key) => { const ids = D.tam[key]; return ids ? byId(D, ids[0]) : null; };
  const tamsOf = (D, id) => Object.keys(D.tam).filter(k => D.tam[k].includes(+id));

  const L = { active: false };
  window.ELLOCAL = L;
  let curD = null, pendingFlash = null;

  /* ── ปุ่มสลับ ส.ส. | ท้องถิ่น (บนสุดของแผง — มือถือเห็นตั้งแต่แผ่นล่างยังย่ออยู่) ── */
  const panel = document.getElementById('panel'), foot = panel.querySelector('.panel-foot');
  const seg = document.createElement('div');
  seg.className = 'modeseg'; seg.setAttribute('role', 'tablist');
  seg.innerHTML = `<button type="button" role="tab" data-m="mp">ส.ส. ${esc(window.EYEAR || '')}</button>` +
    `<button type="button" role="tab" data-m="local">ท้องถิ่น<span class="new" translate="no">${EN ? 'New' : 'ใหม่'}</span></button>`;   // "ใหม่" ในพจนานุกรม = พรรคใหม่
  (document.getElementById('grabber') || panel.firstChild).after(seg);
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); });
  // ช่องค้นหาฝั่ง ส.ส.: หน้าอังกฤษเก็บต้นฉบับไทยที่ js/i18n.js จำไว้ (แก้ "ว่าที่" ตามปีได้ + ใส่คืนแล้วระบบแปลใหม่ให้)
  const phOf = el => (window.MDI18N && MDI18N.src && MDI18N.src(el, 'placeholder')) || el.placeholder;
  let mpPh = phOf(E.search), mpFoot = foot ? foot.innerHTML : '';   // ข้อความฝั่ง ส.ส. — เก็บใหม่ทุกครั้งที่สลับไปท้องถิ่น (ดู setMode)
  let mpLegend = null;
  const SRC_FOOT = 'ผู้ดำรงตำแหน่ง: <a href="https://nlc.dla.go.th/public/appointment.do" target="_blank" rel="noopener">NLC กรมส่งเสริมการปกครองท้องถิ่น</a> · ผลนายก อบจ.: <a href="https://www.thaipbs.or.th/LocalElection/result" target="_blank" rel="noopener">ไทยพีบีเอส</a> (ไม่เป็นทางการ)';
  // .lm-src = ป้ายว่าท้ายแผงตอนนี้เป็นของท้องถิ่น (ดูตอนเริ่มต้นท้ายไฟล์)
  const srcFoot = () => '<span class="lm-src">' + SRC_FOOT + (isHist() ? ` · นายก อบจ. รอบ ${hLabel(round)}: <a href="${WIKI}${HPAGES[round][0]}" target="_blank" rel="noopener">วิกิพีเดีย</a> (แหล่งรอง)` : '') + '</span>';

  function recolor() {
    Object.entries(E.pathEls).forEach(([en, p]) => {
      if (!('mpFill' in p.dataset)) p.dataset.mpFill = p.getAttribute('fill') || '';
      p.setAttribute('fill', L.active ? pColor(E.en2th[en]) : p.dataset.mpFill);
    });
  }
  function legend() {
    if (mpLegend == null) mpLegend = E.legendbar.innerHTML;
    if (!L.active) { E.legendbar.innerHTML = mpLegend; return; }
    const lb = `<span>นายก อบจ.${isHist() ? ' รอบ ' + hLabel(round) : ''}</span> · <span>${(isHist() ? HSCHEMES[hKey()] : PSCHEMES[pcolorBy]).b}</span>`;
    E.legendbar.innerHTML = PAO ? `<span class="li lm-lb">${lb}</span>` + pLegendHTML() : '<span class="li">กำลังโหลดข้อมูลนายก อบจ.…</span>';
  }
  /* ── ปุ่ม/เมนูเลือกรอบนายก อบจ. มุมขวาบน (แทนที่ปุ่มปี ส.ส. ของ year-switch.js ตอนอยู่แท็บท้องถิ่น) ── */
  const PROUNDS = [
    { k: 'now',  y: '2568',    date: '1 กุมภาพันธ์ 2568',  sub: 'รอบล่าสุด · 76 จังหวัด (ผลไทยพีบีเอส + NLC)' },
    { k: '2563', y: '2563',    date: '20 ธันวาคม 2563',    sub: 'เลือกตั้งท้องถิ่นครั้งแรกหลังปี 2557 · 76 จังหวัด' },
    { k: '2555', y: '2555–57', date: 'พ.ศ. 2555–2557',     sub: 'ทยอยเลือกตั้งตามวาระ (ก่อนงดเลือกตั้ง พ.ค. 2557)' },
    { k: '2551', y: '2551',    date: 'พ.ศ. 2551–2554',     sub: 'ทยอยเลือกตั้งตามวาระ · บึงกาฬตั้งปี 2554' },
    { k: '2547', y: '2547',    date: '14 มีนาคม 2547',     sub: 'เลือกนายก อบจ. โดยตรงครั้งแรก · 75 จังหวัด' },
  ];
  const yBtn = document.createElement('button');
  yBtn.type = 'button';
  yBtn.className = 'yearbtn lm-yearbtn';
  yBtn.setAttribute('aria-expanded', 'false');
  yBtn.setAttribute('aria-haspopup', 'listbox');
  yBtn.setAttribute('aria-label', 'เลือกรอบเลือกตั้งนายก อบจ.');
  yBtn.innerHTML = '<span class="yl">นายก อบจ.</span><span class="yv">2568</span><span class="yc"></span>';
  const yVeil = document.createElement('div'); yVeil.className = 'yearveil lm-yearveil';
  const yMenu = document.createElement('div');
  yMenu.className = 'yearmenu lm-yearmenu';
  yMenu.setAttribute('role', 'listbox');
  yMenu.innerHTML = '<div class="yhead">รอบเลือกตั้งนายก อบจ.</div>' + PROUNDS.map(o =>
    `<button type="button" class="yb${o.k === 'now' ? ' on' : ''}" role="option" data-round="${o.k}"${o.k === 'now' ? ' aria-selected="true"' : ''}>` +
    `<span class="y1">${o.y}<em>${o.date}</em></span><span class="y2">${o.sub}</span></button>`
  ).join('');
  function toggleRoundMenu(on) {
    yMenu.classList.toggle('open', on);
    yVeil.classList.toggle('open', on);
    yBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function syncRoundUI() {
    const cur = isHist() ? round : 'now';
    const item = PROUNDS.find(o => o.k === cur) || PROUNDS[0];
    const yv = yBtn.querySelector('.yv'); if (yv) yv.textContent = item.y;
    yMenu.querySelectorAll('.yb').forEach(b => {
      const on = b.dataset.round === cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
  }
  yBtn.addEventListener('click', () => toggleRoundMenu(!yMenu.classList.contains('open')));
  yVeil.addEventListener('click', () => toggleRoundMenu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleRoundMenu(false); });
  yMenu.addEventListener('click', e => {
    const b = e.target.closest('.yb'); if (!b) return;
    const rk = b.dataset.round;
    if (rk === (isHist() ? round : 'now')) { toggleRoundMenu(false); return; }
    setRound(rk);
  });
  document.body.append(yVeil, yBtn, yMenu);

  function setMode(m, init) {
    const on = m === 'local';
    if (on === L.active && !init) return;
    toggleRoundMenu(false);
    document.querySelectorAll('.yearmenu.open,.yearveil.open').forEach(el => el.classList.remove('open'));
    document.querySelectorAll('.yearbtn[aria-expanded="true"]').forEach(el => el.setAttribute('aria-expanded', 'false'));
    // ออกจากแท็บ ส.ส. → เก็บช่องค้นหา/ท้ายแผงที่เห็นอยู่ (year-switch.js ปรับตามปีแล้ว) ไว้ใส่คืนตอนกลับมา
    if (on && !init) { mpPh = phOf(E.search); if (foot) mpFoot = foot.innerHTML; }
    L.active = on; curD = null;
    if (!init) lsSet(MODE_KEY, on ? 'local' : 'mp');
    document.body.classList.toggle('local-mode', on);
    seg.querySelectorAll('button').forEach(b => { const s = (b.dataset.m === 'local') === on; b.classList.toggle('on', s); b.setAttribute('aria-selected', String(s)); });
    E.search.value = ''; E.search.placeholder = on ? 'ค้นหา ชื่อนายก อปท. ตำบล หรืออำเภอ' : mpPh;
    if (foot) foot.innerHTML = on ? srcFoot() : mpFoot;
    recolor(); legend();
    E.tip.classList.remove('on');
    E.backToAll();                       // วาดรายการใหม่ (renderList → ฮุก) + บินกลับมุมมองทั้งประเทศ
    // เปิดแท็บครั้งแรก: โหลดผลนายก อบจ. แล้วค่อยลงสีแผนที่ประเทศ + วาดรายการใหม่
    if (on && !PAO) ensurePao().then(() => { if (!L.active) return; recolor(); legend(); if (!E.curProvince && !E.search.value) L.renderList(); });
  }
  // สลับธีมสว่าง/มืด → ลงสีใหม่ (สีจังหวัดไม่มีข้อมูลต้องตามธีม)
  new MutationObserver(() => { if (L.active) { recolor(); legend(); } })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  /* ปุ่มลงสีแผนที่ประเทศ — รอบล่าสุดกับรอบย้อนหลังจำแบบที่เลือกแยกกัน */
  function setScheme(k) {
    if (isHist()) { hcolorBy = k; lsSet(HCB_KEY, k); } else { pcolorBy = k; lsSet(PCB_KEY, k); }
    recolor(); legend();
    const sk = isHist() ? hKey() : pcolorBy, S = (isHist() ? HSCHEMES : PSCHEMES)[sk];
    E.panelScroll.querySelectorAll('.lm-pcb button').forEach(b => b.classList.toggle('on', b.dataset.pcb === sk));
    const lg = E.panelScroll.querySelector('.lm-plegend'); if (lg) lg.innerHTML = pLegendHTML() + `<div class="lm-lnote">${S.note}</div>`;
    E.panelScroll.querySelectorAll('.prow .dot').forEach(d => { d.style.background = pColor(d.closest('.prow').dataset.prov); });
  }
  /* ปุ่มรอบเลือกตั้ง: เลือกรอบเก่าครั้งแรก → โหลด pao-hist.js ก่อน แล้วลงสีแผนที่ + วาดรายการของรอบนั้น */
  function setRound(rk) {
    if (rk === (isHist() ? round : 'now')) { toggleRoundMenu(false); return; }
    if (rk !== 'now' && !HIST) {
      const b = yMenu.querySelector(`.yb[data-round="${rk}"]`); if (b) b.classList.add('busy');
      ensureHist().then(H => {
        if (b) b.classList.remove('busy');
        if (H) { if (L.active) setRound(rk); return; }
        toggleRoundMenu(false);
        const lg = E.panelScroll.querySelector('.lm-plegend'); if (lg) lg.innerHTML = '<div class="lm-lnote">โหลดข้อมูลนายก อบจ. ย้อนหลังไม่สำเร็จ ลองกดใหม่อีกครั้ง</div>';
      });
      return;
    }
    round = rk;
    syncRoundUI();
    toggleRoundMenu(false);
    if (foot) foot.innerHTML = srcFoot();
    recolor(); legend(); E.tip.classList.remove('on');
    if (!E.search.value.trim()) {
      const P = E.panelScroll;
      if (!E.curProvince) { const st = P.scrollTop; L.renderList(); P.scrollTop = st; }
      else {
        if (curD) drawPanel(E.curProvince, curD);
        else if (PAO && PAO[E.curProvince]) drawPaoOnly(E.curProvince);
        const hr = isHist() && P.querySelector('.lm-hrow.on');
        if (hr) P.scrollTop += hr.getBoundingClientRect().top - P.getBoundingClientRect().top - 56;
      }
    }
  }

  /* ── ฮุกที่ index.html เรียก ── */
  L.canSelect = th => !!((PAO && PAO[th]) || IDX[th]);
  L.provTip = th => {
    if (isHist()) return hTip(th);
    const R = PAO && PAO[th];
    if (!R) return `<div class="tt-prov">${esc(th)}</div><div style="font-size:.78rem;opacity:.85">${th === 'กรุงเทพมหานคร' ? 'ไม่มี อบจ./เทศบาล/อบต. — ดูหน้า กทม.' : PAO ? 'ไม่มีข้อมูลนายก อบจ.' : 'กำลังโหลด…'}</div>`;
    const w = winOf(R), cur = R.nlc && R.nlc.n;
    return `<div class="tt-prov">${esc(th)}</div><div class="tt-win"><span class="sw" style="background:${pColor(th)}"></span>นายก อบจ. ${nm(cur || (w && w.n))}</div>` +
      `<div class="tt-mix">${changed(R) ? '<span>เปลี่ยนตัวหลังเลือกตั้ง</span> · <span>เริ่มวาระ ' + fmtDate(R.nlc.s) + '</span>' : gname(w.aff ? w.aff.n : w.g) + (w.badge ? ' · <span>' + esc(w.badge) + '</span>' : '')}${IDX[th] ? ` · <span>มีครบ ${IDX[th].n} อปท.</span>` : ''}</div>`;
  };

  /* EN: ชื่อจังหวัดในรายการแสดงเป็นอังกฤษ → เรียงตามชื่อที่ผู้อ่านเห็น
     (ชื่อคน/อำเภอ/อปท. คงเป็นไทยด้วย translate="no" จึงยังเรียงแบบไทยเหมือนเดิม) */
  const sortProv = list => {
    if (!EN) return list.sort((a, b) => a.localeCompare(b, 'th'));
    const k = {}; list.forEach(p => { k[p] = String(window.MDI18N.t(p)); });
    return list.sort((a, b) => k[a].localeCompare(k[b], 'en'));
  };

  L.renderList = function () {
    curD = null;
    const P = E.panelScroll;
    if (!PAO) { P.innerHTML = '<div class="empty">กำลังโหลดข้อมูลนายก อบจ.…</div>'; return; }
    const provs = sortProv(Object.keys(PAO));
    const full = sortProv(Object.keys(IDX));
    const allFull = provs.every(th => IDX[th]);                 // ครบทุกจังหวัดแล้ว → ไม่ต้องติดป้าย "ครบทุก อปท." ทีละแถว
    const nOrg = Object.values(IDX).reduce((a, x) => a + x.n, 0);
    const hist = isHist(), SS = hist ? HSCHEMES : PSCHEMES, sk = hist ? hKey() : pcolorBy;
    P.innerHTML = `<div class="lm-intro"><b>การเมืองท้องถิ่น</b>` + (allFull
      ? `<span>นายก อบจ. · นายกเทศมนตรี · นายก อบต. ครบ</span> <span>${E.fmtN(nOrg)}</span> <span>แห่งใน 76 จังหวัด พร้อมทีมบริหารและสภาท้องถิ่น — แตะจังหวัดเพื่อดูทุกแห่ง</span>`
      : `นายก อบจ. ครบ 76 จังหวัด พร้อมผลเลือกตั้งและสภา อบจ. · จังหวัดที่ขึ้น "ครบทุก อปท." ดูนายกเทศมนตรีและนายก อบต. ได้ทุกแห่ง`) + `</div>
      <div class="lm-colorby lm-pcb"><span>ลงสีแผนที่ตาม</span>${(hist ? hAvail(round) : Object.keys(PSCHEMES)).map(k =>
        `<button type="button" data-pcb="${k}"${k === sk ? ' class="on"' : ''}>${SS[k].b}</button>`).join('')}</div>
      <div class="lm-legend lm-plegend">${pLegendHTML()}<div class="lm-lnote">${SS[sk].note}</div></div>` + (hist ? histListHTML(provs) :
      `<div class="list-head">นายก อบจ. <span class="cnt">${provs.length} จังหวัด</span></div>` +
      provs.map(th => { const R = PAO[th], w = winOf(R), cur = (R.nlc && R.nlc.n) || (w && w.n) || '';
        const sub = changed(R) ? '<span>เปลี่ยนตัวหลังเลือกตั้ง</span>' : !w ? '' : w.aff ? `<span>${esc(w.aff.s)}</span>` : gname(w.g);
        return `<div class="prow lm-prow" data-prov="${esc(th)}"><span class="dot" style="background:${pColor(th)}"></span>` +
          `<span class="pn">${esc(th)}<small>${cur ? nm(cur) : ''}${sub ? ' · ' + sub : ''}</small></span>` +
          `${IDX[th] ? (allFull ? `<span class="zc"><b>${IDX[th].n}</b> อปท.</span>` : `<span class="lm-full">ครบทุก อปท.</span>`) : ''}${ARR}</div>`; }).join('')) +
      `<div class="dnote">${allFull ? '' : `<span>เทศบาล &amp; อบต. ครบทุกแห่ง:</span> ${full.map(th => `<span>${esc(th)}</span>`).join(', ') || '—'} · `}` +
      `<span>กรุงเทพมหานครไม่มี อบจ./เทศบาล/อบต. (ดูผู้ว่าฯ และ ส.ก. ที่<a href="bangkok.html">หน้า กทม.</a>)</span></div>` + (hist ? histNotesHTML() :
      `<div class="dnote"><span>ผลเลือกตั้งนายก อบจ.: ไทยพีบีเอส (ไม่เป็นทางการ) · นายกคนปัจจุบันและสภา: ระบบ NLC ของกรมส่งเสริมการปกครองท้องถิ่น</span> ` +
      `<span>ข้อมูล ณ ${fmtDate((window.LOCAL_PAO_META || {}).updated)}</span> — <span>เทศบาลและ อบต. ยังไม่มีแหล่งคะแนนที่เป็นตาราง</span></div>`);
    P.querySelectorAll('.prow').forEach(r => {
      r.onclick = () => E.selectProvince(r.dataset.prov);
      r.onmouseenter = () => { const p = E.pathEls[E.th2en[r.dataset.prov]]; if (p && !E.curProvince) p.classList.add('sel'); };
      r.onmouseleave = () => { const p = E.pathEls[E.th2en[r.dataset.prov]]; if (p && !E.curProvince) p.classList.remove('sel'); };
    });
  };

  L.renderDetail = function (th) {
    const P = E.panelScroll;
    P.innerHTML = `<div class="dback lm-back">‹ กลับไปทุกจังหวัด</div><div class="empty">กำลังโหลดข้อมูลท้องถิ่น…</div>`;
    P.querySelector('.lm-back').onclick = () => E.backToAll();
    E.clearMarkers(); curD = null;
    Promise.all([ensurePao(), ensureLocal(th), ensureHist()]).then(([, D]) => {
      if (!L.active || E.curProvince !== th) return;           // เปลี่ยนจังหวัด/แท็บระหว่างโหลด → ทิ้ง
      if (D) { curD = D; drawPanel(th, D); drawMap(th, D); }
      else if (PAO && PAO[th]) drawPaoOnly(th);
      else { P.querySelector('.empty').textContent = 'โหลดข้อมูลท้องถิ่นของจังหวัดนี้ไม่สำเร็จ'; return; }
      // แผนที่กำลังดูรอบย้อนหลัง → เลื่อนแผงไปที่แถวรอบนั้น (ไฮไลต์ + กางผลคะแนนไว้แล้ว)
      const hr = isHist() && P.querySelector('.lm-hrow.on');
      if (hr) P.scrollTop += hr.getBoundingClientRect().top - P.getBoundingClientRect().top - 56;
      if (pendingFlash) { const id = pendingFlash; pendingFlash = null; setTimeout(() => flashOrg(id), 420); }
    });
  };

  L.renderSearch = function (q) {
    q = q.trim().toLowerCase();
    if (!q) { E.curProvince ? L.renderDetail(E.curProvince) : L.renderList(); return; }
    E.clearMarkers(); curD = null;
    Promise.all([ensurePao(), ensureSearch(), ensureHist()]).then(([, S]) => {
      if (!L.active || E.search.value.trim().toLowerCase() !== q) return;
      const hits = [];
      /* นายก อบจ. + ผู้สมัครนายก อบจ. ทุกจังหวัด (ค้นด้วยชื่อจังหวัดก็เจอ) */
      Object.entries(PAO || {}).forEach(([th, R]) => {
        const cur = (R.nlc && R.nlc.n) || '';
        if ((th + ' ' + cur).toLowerCase().includes(q)) { hits.push({ th, pao: true, why: '' }); return; }
        const c = R.cands.find(c => c.n.toLowerCase().includes(q) || (c.g || '').toLowerCase().includes(q));
        if (c) hits.push({ th, pao: true, why: `<span>ผู้สมัครนายก อบจ. ${fmtDate(R.date)}</span> · ${nm(c.n)}${c.v != null ? ` · <span>${E.fmtN(c.v)} คะแนน</span>` : ''}${c.win ? ' <span>(ชนะ)</span>' : ''}` });
      });
      /* นายก อบจ. และผู้สมัครรอบก่อน ๆ (วิกิพีเดีย) — 1 การ์ดต่อจังหวัด รวมทุกรอบที่เจอชื่อ
         จังหวัดที่ขึ้นแล้วเพราะชื่อจังหวัด/นายกปัจจุบันตรง ไม่ต้องซ้ำ · ขึ้นแล้วจากผู้สมัครรอบล่าสุด → ต่อท้ายเหตุผลเดิม */
      if (HIST) {
        const had = {}, found = {};
        hits.forEach(h => { had[h.th] = h; });
        HROUNDS.slice().reverse().forEach(([rk, lab]) => Object.entries(HIST.r[rk] || {}).forEach(([th, e]) => {
          if (e.none || (had[th] && !had[th].why)) return;
          const ppl = [e, ...(e.next || [])], hitIn = s => String(s || '').toLowerCase().includes(q);
          let p = ppl.find(x => hitIn(x.n)), name = p && p.n, win = !!p;
          if (!p) for (const x of ppl) { const c = (x.c || []).find(c => hitIn(c.n)); if (c) { name = c.n; win = !!c.win; break; } }
          if (!name) return;
          const f = found[th] = found[th] || { n: name, won: [], ran: [] };
          (win ? f.won : f.ran).push(lab);
        }));
        Object.entries(found).forEach(([th, f]) => {
          const why = [f.won.length ? `<span>นายก อบจ. รอบ</span> ${f.won.join(', ')}` : '', f.ran.length ? `<span>ผู้สมัครนายก อบจ. รอบ</span> ${f.ran.join(', ')}` : '']
            .filter(Boolean).join(' · ') + ' · ' + nm(f.n);
          if (had[th]) had[th].why += ' · ' + why; else if (PAO && PAO[th]) hits.push({ th, pao: true, why });
        });
      }
      /* เทศบาล/อบต. ทุกจังหวัดที่มีข้อมูล (ดัชนี search.js) — ชื่อ อปท. ทั้งแบบย่อ/เต็ม อำเภอ ตำบล ชื่อนายก */
      const seen = new Set();
      if (S) S.r.forEach(r => {
        const T = TYPES[r[2]] || TYPES.อบต, th = S.p[r[0]];
        const hay = [T.s + r[3], T.l + r[3], r[4], r[5], r[6], th].join(' ').toLowerCase();
        if (!hay.includes(q)) return;
        seen.add(r[1]);
        hits.push({ th, o: { id: r[1], t: r[2], n: r[3], amp: r[4], tam: r[5], m: r[6] ? { n: r[6], s: r[7] } : null }, why: '' });
      });
      /* ชื่อทีมบริหาร/สมาชิกสภา: ค้นได้เฉพาะจังหวัดที่เปิดดู (โหลดไฟล์ทีมแล้ว) */
      Object.entries(window.LOCAL_TEAM || {}).forEach(([th, TM]) => { const D = cache[th]; if (!D) return;
        D.orgs.forEach(o => { const t = TM[o.id]; if (!t || seen.has(o.id) || o.t === 'อบจ') return;
          const p = [...t.x, ...t.c].find(p => p.n.toLowerCase().includes(q)); if (p) hits.push({ th, o, why: `<span>${esc(p.p)}</span> · ${nm(p.n)}` }); }); });
      const P = E.panelScroll;
      if (!hits.length) { P.innerHTML = '<div class="empty">ไม่พบชื่อหรือพื้นที่ที่ตรงกับคำค้น · เทศบาล/อบต. ค้นได้เฉพาะจังหวัดที่มีข้อมูลครบแล้ว</div>'; return; }
      P.innerHTML = `<div class="list-head">ผลการค้นหา <span class="cnt">${hits.length} แห่ง</span></div>` +
        hits.slice(0, 120).map(h => h.pao ? paoCard(h.th, h.why) : orgCard(h.o, h.th, h.why)).join('') +
        (hits.length > 120 ? `<div class="empty">แสดง 120 แห่งแรกจาก ${hits.length}</div>` : '');
      P.querySelectorAll('.lm-org').forEach(c => c.onclick = () => {
        E.search.value = ''; pendingFlash = +c.dataset.org; E.selectProvince(c.dataset.prov);
      });
    });
  };

  L.tapTambon = function (el) {
    if (!curD) return;
    const ids = curD.tam[el.dataset.key] || [];
    if (ids.length) { if (E.isMobile()) E.expandSheet(true); flashOrg(ids[0]); }
  };
  L.tapMarker = function (id) { if (curD) { if (E.isMobile()) E.expandSheet(true); flashOrg(+id); } };

  /* ── แผงรายละเอียดจังหวัด ── */
  const byType = (a, b) => (TYPES[a.t].r - TYPES[b.t].r) || a.n.localeCompare(b.n, 'th');
  function drawPanel(th, D) {
    const P = E.panelScroll, C = D.counts;
    const rest = D.orgs.filter(o => o.t !== 'อบจ');
    const amps = {}; rest.forEach(o => (amps[o.amp] = amps[o.amp] || []).push(o));
    const ampNames = Object.keys(amps).sort((a, b) => a.startsWith('เมือง') ? -1 : b.startsWith('เมือง') ? 1 : a.localeCompare(b, 'th'));
    P.innerHTML = `<div class="dback lm-back">‹ กลับไปทุกจังหวัด</div>
      <div class="dhead"><div class="dn">${esc(th)}</div>
        <div class="dmeta"><span>${D.orgs.length} องค์กรปกครองส่วนท้องถิ่น</span></div>
        <div class="lm-cnts">${['อบจ', SPX, 'ทน', 'ทม', 'ทต', 'อบต'].filter(k => C[k]).map(k =>
          `<span class="lm-cnt"><i style="background:${TYPES[k].c}"></i>${TYPES[k].s} <b>${C[k]}</b></span>`).join('')}</div></div>
      <div class="lm-colorby"><span>ลงสีแผนที่ตาม</span>${Object.entries(SCHEMES).map(([k, S]) =>
        `<button type="button" data-cb="${k}"${k === colorBy ? ' class="on"' : ''}>${S.b}</button>`).join('')}</div>
      <div class="lm-legend"></div>
      ${PAO && PAO[th] ? `<div class="lm-sec">องค์การบริหารส่วนจังหวัด</div>${paoCard(th)}` : ''}${histHTML(th)}
      <div class="lm-sec">เทศบาล &amp; อบต. <span>${rest.length} แห่ง · ${ampNames.length} อำเภอ</span></div>
      ${ampNames.map(a => `<div class="lm-amp"><bdi>อ.${SP}<bdi translate="no">${esc(a)}</bdi></bdi><span>${amps[a].length} แห่ง</span></div>` +   /* bdi ไม่ใช่ span: .lm-amp span คือป้ายจำนวนชิดขวา */
        amps[a].sort(byType).map(o => orgCard(o)).join('')).join('')}
      <div class="dnote"><span>ข้อมูล ณ ${fmtDate(D.updated)}</span> <span>จากระบบ NLC ของกรมส่งเสริมการปกครองท้องถิ่น — แต่ละ อปท. บันทึกเอง ` +
      `อาจคลาดจากประกาศ กกต. ได้ · ชื่อที่ไม่มีรูปแสดงเป็นอักษรย่อ</span></div>`;
    P.querySelector('.lm-back').onclick = () => E.backToAll();
    paintLegend();
    P.scrollTop = 0;
  }
  function paintLegend() {
    const el = E.panelScroll.querySelector('.lm-legend'); if (!el || !curD) return;
    const S = SCHEMES[colorBy], cnt = {};
    curD.orgs.filter(o => o.t !== 'อบจ').forEach(o => { const k = S.key(o); cnt[k] = (cnt[k] || 0) + 1; });
    el.innerHTML = S.cats.filter(c => cnt[c[0]]).map(c =>
      `<span class="li"><span class="sw" style="background:${c[2]}"></span>${c[1]}<b>${cnt[c[0]]}</b></span>`).join('') +
      `<span class="li"><span class="lm-mkdot">${MK}</span>ที่ตั้งเทศบาล</span><div class="lm-lnote">${S.note}</div>`;
    E.panelScroll.querySelectorAll('.lm-colorby button').forEach(b => b.classList.toggle('on', b.dataset.cb === colorBy));
  }
  function orgCard(o, prov, why) {
    const T = TYPES[o.t] || TYPES.อบต, m = o.m, st = termOf(o);
    // จำนวนทีมอยู่ในไฟล์หลัก (nx/nc) — รายชื่อเต็มอยู่ใน <Slug>-team.js · o.x/o.c = ไฟล์รูปแบบเก่าที่ยังรวมรายชื่อไว้
    const nx = o.x ? o.x.length : (o.nx || 0), seats = o.c ? o.c.filter(p => p.p !== 'เลขานุการสภา').length : (o.nc || 0);
    return `<div class="ccard lm-org" data-org="${o.id}"${prov ? ` data-prov="${esc(prov)}"` : ''}>
      <div class="cav" translate="no" style="background:${schemeColor(o)}">${m ? esc(E.initialOf(m.n)) : '–'}</div>
      <div class="cinfo">
        <div class="ctop"><span class="cname">${m ? nm(m.n) : '<i>ไม่มีชื่อนายกในระบบ</i>'}</span><span class="cdist">${prov ? esc(prov) : T.ttl || 'นายก ' + T.s}</span></div>
        <div class="cbot"><span class="lm-tb" style="--c:${T.c}">${T.s}</span><span class="lm-on" translate="no">${esc(orgN(o))}</span>${m && m.s ? `<span class="cvt">ตั้งแต่ ${fmtDate(m.s, true)}</span>` : ''}</div>
        ${why ? `<div class="lm-why">${why}</div>` : ''}
        ${!prov && st === 'off' ? `<div class="lm-flag">ได้ตำแหน่ง ${fmtDate(m.s)} · ไม่ได้มาจากรอบเลือกตั้งทั่วไป (${T.s === 'อบต.' ? 'อบต.' : 'เทศบาล'} ทั่วประเทศเลือกตั้งเมื่อ ${GEN_LABEL[o.t]})</div>` : ''}
        ${!prov && (nx || seats) ? `<div class="lm-more" data-org="${o.id}">ทีมบริหาร ${nx} · สภา ${seats} คน${CHEV}</div>` : ''}
      </div></div>`;
  }
  /* การ์ดนายก อบจ. — why != null = ใช้ในผลการค้นหา (แตะแล้วพาไปจังหวัดนั้น) */
  function paoCard(th, why) {
    const R = PAO[th], w = winOf(R), cur = R.nlc || {}, chg = changed(R), search = why != null;
    const name = cur.n || (w && w.n) || '';
    const grp = w && (w.aff ? `<span class="lm-grp"><span class="sw" style="background:${w.aff.c}"></span>${esc(w.aff.n)}</span>` : w.g ? `<span class="lm-grp">${gname(w.g)}</span>` : '');
    return `<div class="ccard lm-org lm-pao" data-org="${cur.id || ''}"${search ? ` data-prov="${esc(th)}"` : ''}>
      <div class="cav" translate="no" style="background:${pColorNow(th)}">${name ? esc(E.initialOf(name)) : '–'}</div>
      <div class="cinfo">
        <div class="ctop"><span class="cname">${name ? nm(name) : '<i>ไม่มีชื่อนายกในระบบ</i>'}</span><span class="cdist">นายก อบจ.${esc(th)}</span></div>
        <div class="cbot">${!chg ? grp : ''}${!chg && w && w.badge ? `<span class="lm-badge">${esc(w.badge)}</span>` : ''}${cur.s ? `<span class="cvt">ตั้งแต่ ${fmtDate(cur.s, true)}</span>` : ''}</div>
        ${why ? `<div class="lm-why">${why}</div>` : ''}
        ${!search && !chg && w && w.v != null ? `<div class="lm-paov">${E.fmtN(w.v)} คะแนน · ${w.pct}% ของผู้มาใช้สิทธิ<span class="lm-unof">ไม่เป็นทางการ</span></div>` : ''}
        ${!search && chg ? `<div class="lm-flag"><span>นายกคนปัจจุบันเริ่มวาระ ${fmtDate(cur.s)} — ไม่ใช่ผู้ชนะการเลือกตั้ง ${fmtDate(R.date)}</span> (${nm(w.n)}) <span>ที่มีคะแนนด้านล่าง · ยังไม่มีคะแนนของการเลือกตั้งครั้งใหม่</span></div>` : ''}
        ${!search && !chg && !R.held ? `<div class="lm-why">เลือกตั้ง ${fmtDate(R.date)} — ก่อนรอบใหญ่ 1 ก.พ. 2568 เพราะนายกคนก่อนลาออกก่อนครบวาระ</div>` : ''}
        ${!search ? `<div class="lm-more" data-pao="${esc(th)}">ผลเลือกตั้ง ${fmtDate(R.date)} · ทีมบริหาร · สภา อบจ.${CHEV}</div>` : ''}
      </div></div>`;
  }
  /* จังหวัดที่ยังไม่มีข้อมูลเทศบาล/อบต.: แสดงเฉพาะนายก อบจ. (แผนที่ลงสีทั้งจังหวัดตามโหมดสีประเทศ) */
  function drawPaoOnly(th) {
    const P = E.panelScroll;
    P.innerHTML = `<div class="dback lm-back">‹ กลับไปทุกจังหวัด</div>
      <div class="dhead"><div class="dn">${esc(th)}</div><div class="dmeta"><span>องค์การบริหารส่วนจังหวัด</span></div></div>
      ${paoCard(th)}${histHTML(th)}
      <div class="dnote">นายกเทศมนตรีและนายก อบต. ของจังหวัดนี้ยังไม่มีในเว็บ</div>`;
    P.querySelector('.lm-back').onclick = () => E.backToAll();
    P.scrollTop = 0;
  }
  function teamHTML(o) {
    const rows = list => list.map(p => `<div class="lm-p"><span class="lm-pp">${esc(p.p)}</span><span class="lm-pn" translate="no">${esc(p.n)}</span>${p.s ? `<span class="lm-ps">${fmtDate(p.s, true)}</span>` : ''}</div>`).join('');
    const heads = o.c.filter(p => p.p !== 'สมาชิกสภา'), mem = o.c.filter(p => p.p === 'สมาชิกสภา');
    const info = [o.area ? `พื้นที่ ${o.area} ตร.กม.` : '', o.vil ? `${o.vil} หมู่บ้าน` : '', o.year ? `จัดตั้ง พ.ศ. ${o.year}` : ''].filter(Boolean).join(' · ');
    return (o.x.length ? `<div class="lm-tg"><div class="lm-th">ฝ่ายบริหาร (นายกแต่งตั้ง)</div>${rows(o.x)}</div>` : '') +
      (o.c.length ? `<div class="lm-tg"><div class="lm-th">ฝ่ายสภา</div>${rows(heads)}` +
        (mem.length ? `<div class="lm-mh">สมาชิกสภาอีก ${mem.length} คน</div><div class="lm-mem" translate="no">${mem.map(p => `<span>${esc(p.n)}</span>`).join('')}</div>` : '') + `</div>` : '') +
      (info ? `<div class="lm-info">${info}</div>` : '');
  }
  function paoResultHTML(R, th) {
    if (!R) return '';
    const s = R.stats || {}, cell = (k, v) => v == null ? '' : `<div class="cdst"><span>${k}</span><b>${E.fmtN(v)}</b></div>`;
    const rows = R.cands.map(c => `<tr${c.win ? ' class="win"' : ''}><td class="n">${c.b}</td>
        <td class="nm">${nm(c.n)}${c.badge ? `<span class="gp">${esc(c.badge)}</span>` : ''}</td>
        <td class="pt">${c.aff ? `<span class="sw" style="background:${c.aff.c}"></span>${esc(c.aff.s)}` : c.g ? gname(c.g) : '–'}</td>
        <td class="v">${c.v == null ? '–' : E.fmtN(c.v)}</td><td class="p">${c.pct == null ? '' : c.pct + '%'}</td></tr>`).join('');
    const hasBallot = (s.invalid > 0) || (s.blank > 0);
    return `<div class="lm-th">ผลเลือกตั้งนายก อบจ. ${fmtDate(R.date)}${changed(R) ? ' (ครั้งก่อน)' : ''}</div>
      <div class="cdstats">${cell('ผู้มาใช้สิทธิ', s.turnout)}${cell('บัตรดี', s.valid)}${cell('บัตรเสีย', s.invalid)}${cell('ไม่ประสงค์ลงคะแนน', s.blank)}</div>
      <table class="cdtab"><thead><tr><th>เบอร์</th><th>ผู้สมัคร</th><th>พรรค/กลุ่มที่ส่ง</th><th>คะแนน</th><th>%</th></tr></thead><tbody>${rows}</tbody></table>
      ${th ? aiBarHTML(` data-ai-src="pao" data-prov="${esc(th)}"`, hasBallot) : ''}
      <div class="lm-note"><span>คะแนนอย่างไม่เป็นทางการ รวบรวมโดยไทยพีบีเอส · % คิดจากผู้มาใช้สิทธิ · พรรค/กลุ่มที่ส่ง ตามที่ไทยพีบีเอสระบุ</span>` +
      `${R.src === 'counting' ? ' · <span>⚠ ไทยพีบีเอสยังบันทึกจังหวัดนี้ไว้เป็น "ระหว่างนับคะแนน"</span>' : ''}</div>`;
  }

  /* ── สร้างบริบทตัวเลขที่คำนวณแล้วให้ AI (ไม่ให้โมเดลคิดเลขเองหรือเดาข้อมูลที่ไม่มี) ── */
  function paoContext(th, R) {
    const s = R.stats || {}, to = s.turnout || 0, inv = s.invalid || 0, blk = s.blank || 0, nonValid = inv + blk;
    const lines = [
      `ประเภท: ผลเลือกตั้งนายก อบจ. จังหวัด${th} (เลือกตั้ง ${fmtDate(R.date)}${R.held ? ' รอบพร้อมกันทั่วประเทศ' : ' เลือกก่อนรอบใหญ่เพราะนายกคนก่อนลาออกก่อนครบวาระ'})`,
      `แหล่งข้อมูล: คะแนนไม่เป็นทางการ ไทยพีบีเอส (% คิดจากผู้มาใช้สิทธิ)${R.src === 'counting' ? ' · สถานะ: ระหว่างนับคะแนน' : ''}`,
    ];
    if (changed(R)) lines.push(`หมายเหตุปัจจุบัน (ระบบ NLC): มีการเปลี่ยนตัวหลังเลือกตั้ง — นายกคนปัจจุบันคือ ${R.nlc.n} (เริ่มวาระ ${fmtDate(R.nlc.s)})`);
    const st = [
      s.turnout != null ? `ผู้มาใช้สิทธิ ${E.fmtN(s.turnout)}` : '',
      s.valid != null ? `บัตรดี ${E.fmtN(s.valid)}${to ? ' (' + pctOf(s.valid, to) + ')' : ''}` : '',
      s.invalid != null ? `บัตรเสีย ${E.fmtN(s.invalid)}${to ? ' (' + pctOf(s.invalid, to) + ')' : ''}` : '',
      s.blank != null ? `ไม่ประสงค์ลงคะแนน ${E.fmtN(s.blank)}${to ? ' (' + pctOf(s.blank, to) + ')' : ''}` : '',
    ].filter(Boolean);
    if (st.length) lines.push('สถิติบัตร: ' + st.join(' · '));
    if (to > 0 && nonValid > 0) {
      const gt2 = R.cands[1] && R.cands[1].v != null && nonValid > R.cands[1].v ? ' (มากกว่าคะแนนอันดับ 2)' : '';
      lines.push(`รวมบัตรเสีย+ไม่ประสงค์ลงคะแนน: ${E.fmtN(nonValid)} ใบ (${pctOf(nonValid, to)} ของผู้มาใช้สิทธิ)${gt2}`);
    }
    const top = R.cands.slice(0, 8).map((c, i) => {
      const grp = c.aff ? c.aff.n : (c.g || 'ไม่ระบุกลุ่ม');
      const bd = c.badge ? ', ' + c.badge : '';
      const sc = c.v == null ? 'ไม่ระบุคะแนน' : `${E.fmtN(c.v)} คะแนน${c.pct == null ? '' : ' (' + c.pct + '%)'}`;
      return `${i + 1}. เบอร์ ${c.b} ${c.n} (${grp}${bd}): ${sc}`;
    });
    if (R.cands.length > 8) top.push(`…และผู้สมัครอื่นอีก ${R.cands.length - 8} คน (รวม ${R.cands.length} คน)`);
    lines.push('ผลคะแนนผู้สมัคร:\n' + top.join('\n'));
    if (R.cands.length >= 2 && R.cands[0].v != null && R.cands[1].v != null) {
      const dv = R.cands[0].v - R.cands[1].v;
      const dp = R.cands[0].pct != null && R.cands[1].pct != null ? ` (${(R.cands[0].pct - R.cands[1].pct).toFixed(2)} จุด)` : '';
      lines.push(`ส่วนต่างอันดับ 1–2: ${E.fmtN(dv)} คะแนน${dp}`);
    } else if (R.cands.length === 1) {
      lines.push('ผู้สมัครคนเดียวในจังหวัดนี้');
    }
    if (HIST && HIST.r) {
      const h = HROUNDS.map(([rk]) => {
        const e = HIST.r[rk] && HIST.r[rk][th];
        if (!e) return '';
        if (e.none) return `${hLabel(rk)}: ไม่มีเลือกตั้ง (${e.n} อยู่ต่อ)`;
        const w = hWin(e);
        return `${hLabel(rk)}: ${e.n}${w && w.v != null ? ` (${E.fmtN(w.v)} คะแนน, ${w.pct}%)` : ''}`;
      }).filter(Boolean);
      if (h.length) lines.push('นายก อบจ. ย้อนหลัง (วิกิพีเดีย): ' + h.join(' | '));
    }
    return lines.join('\n');
  }

  function histContext(th, rk, x) {
    const s = x.s || {}, to = s.to || 0, inv = s.in || 0, blk = s.bl || 0, nonValid = inv + blk;
    const lines = [
      `ประเภท: ผลเลือกตั้งนายก อบจ. ย้อนหลัง จังหวัด${th} รอบ ${hLabel(rk)}${x.d ? ' (' + fmtPart(x.d) + ')' : ''}`,
      'แหล่งข้อมูล: วิกิพีเดียภาษาไทย (แหล่งรอง · % คิดจากคะแนนรวมของผู้สมัคร)',
    ];
    const st = [
      s.el != null ? `ผู้มีสิทธิ ${E.fmtN(s.el)}` : '',
      s.to != null ? `ผู้มาใช้สิทธิ ${E.fmtN(s.to)}${s.el ? ' (' + pctOf(s.to, s.el) + ')' : ''}` : '',
      s.va != null ? `บัตรดี ${E.fmtN(s.va)}${to ? ' (' + pctOf(s.va, to) + ')' : ''}` : '',
      s.in != null ? `บัตรเสีย ${E.fmtN(s.in)}${to ? ' (' + pctOf(s.in, to) + ')' : ''}` : '',
      s.bl != null ? `ไม่ประสงค์ลงคะแนน ${E.fmtN(s.bl)}${to ? ' (' + pctOf(s.bl, to) + ')' : ''}` : '',
    ].filter(Boolean);
    if (st.length) lines.push('สถิติบัตร: ' + st.join(' · '));
    if (to > 0 && nonValid > 0) lines.push(`รวมบัตรเสีย+ไม่ประสงค์ลงคะแนน: ${E.fmtN(nonValid)} ใบ (${pctOf(nonValid, to)} ของผู้มาใช้สิทธิ)`);
    const list = x.c || [];
    const top = list.slice(0, 8).map((c, i) => {
      const grp = c.p ? 'พรรค' + c.p : (c.g || 'ไม่ระบุกลุ่ม');
      const sc = c.v == null ? 'ไม่ระบุคะแนน' : `${E.fmtN(c.v)} คะแนน${c.pct == null ? '' : ' (' + c.pct + '%)'}`;
      return `${i + 1}. ${c.b != null ? 'เบอร์ ' + c.b + ' ' : ''}${c.n} (${grp}${c.inc ? ', แชมป์เก่า' : ''}): ${sc}`;
    });
    if (list.length > 8) top.push(`…และผู้สมัครอื่นอีก ${list.length - 8} คน (รวม ${list.length} คน)`);
    if (top.length) lines.push('ผลคะแนนผู้สมัคร:\n' + top.join('\n'));
    if (list.length >= 2 && list[0].v != null && list[1].v != null) {
      const dp = list[0].pct != null && list[1].pct != null ? ` (${(list[0].pct - list[1].pct).toFixed(2)} จุด)` : '';
      lines.push(`ส่วนต่างอันดับ 1–2: ${E.fmtN(list[0].v - list[1].v)} คะแนน${dp}`);
    }
    return lines.join('\n');
  }

  function askLocalAI(kind, th, dateLabel, ctx) {
    if (!window.MDAI) return;
    if (kind === 'ask') {
      const pre = EN ? `About the ${th} PAO election (${dateLabel}): ` : `เกี่ยวกับผลเลือกตั้งนายก อบจ. ${th} (${dateLabel}): `;
      window.MDAI.prefill(pre, ctx);
      return;
    }
    const q = kind === 'ballot'
      ? (EN
          ? `Analyze the invalid ballots and "no vote" figures in the ${th} PAO election (${dateLabel}), and explain how "no vote" works under Thai local election rules.`
          : `ช่วยวิเคราะห์ตัวเลขบัตรเสียและไม่ประสงค์ลงคะแนน (โหวตโน) ของเลือกตั้งนายก อบจ. ${th} (${dateLabel}) ว่าสัดส่วนนี้สูงหรือน่าสังเกตแค่ไหน และโหวตโนมีผลตามกติกาเลือกตั้งท้องถิ่นอย่างไร`)
      : (EN
          ? `Summarize and analyze the ${th} PAO chief executive election results (${dateLabel}) in 3–4 concise points (winner, margin, historical continuity, and notable figures).`
          : `ช่วยสรุปและวิเคราะห์ผลเลือกตั้งนายก อบจ. ${th} (${dateLabel}) แบบกระชับ 3–4 ข้อ (ผู้ชนะ ส่วนต่างคะแนน แนวโน้มเทียบกับรอบก่อน และตัวเลขที่น่าสังเกต)`);
    window.MDAI.ask(q, ctx);
  }

  /* ── นายก อบจ. ย้อนหลัง (วิกิพีเดีย): แถวละรอบ ใหม่ → เก่า · รอบที่แผนที่กำลังดู = ไฮไลต์ + กางผลคะแนนไว้ ── */
  const HINC = { same: 'นายกคนเดิม', back: 'อดีตนายกกลับมา', fam: 'นามสกุลเดียวกับนายกคนก่อน', new: 'นายกคนใหม่', first: 'เลือกครั้งแรกของจังหวัด' };
  const HCARD = { y: 'ใบเหลือง', r: 'ใบแดง' };
  const partyChip = x => x.p ? `<span class="lm-grp"><span class="sw" style="background:${partyCol(x.p)}"></span>พรรค${esc(x.p)}</span>` : x.ind ? '<span class="lm-grp">อิสระ</span>' : '';
  const cardBadge = x => x.card ? `<span class="lm-hcard ${x.card}">${HCARD[x.card]}</span>` : '';
  /* หมายเหตุ "ไม่มีเลือกตั้งในปี … เนื่องจาก<ชื่อ> ได้รับเลือกตั้ง…" — แยกชื่อออกมาไม่ให้แปล */
  const preHTML = s => { const m = /^(.*?เนื่องจาก)(\S.*?)( ได้รับเลือก.*)$/.exec(s || '');
    return m ? `<span>${esc(m[1])}</span>${SP}${nm(m[2])}<span>${esc(m[3])}</span>` : esc(s); };
  const hMore = (rk, i, x, open, th) => !(x.c && x.c.length) ? ''
    : `<div class="lm-hmore${open ? ' open' : ''}" data-hr="${rk}" data-i="${i}">ผลคะแนน ${x.c.length} ผู้สมัคร${CHEV}</div>` + (open ? `<div class="cdet">${hResultHTML(x, th, rk, i)}</div>` : '');
  function hRowHTML(rk, e, th) {
    const on = isHist() && round === rk;
    const open = `<div class="lm-hrow${e.none ? ' none' : ''}${on ? ' on' : ''}" data-hr="${rk}"><div class="lm-hy">${hLabel(rk)}</div><div class="lm-hb">`;
    if (e.none) return open + `<div class="lm-hl1 lm-hno">ไม่มีเลือกตั้งในรอบนี้</div>` +
      `<div class="lm-hm"><span>นายกคนเดิมอยู่ต่อ</span><span class="lm-hpn" translate="no">${esc(e.n)}</span>${e.d ? `<span>ได้รับเลือก <span>${fmtPart(e.d)}</span></span>` : ''}</div></div></div>`;
    const w = hWin(e), g = grpOf(e);
    return open +
      `<div class="lm-hl1"><span class="lm-hnm" translate="no">${esc(e.n)}</span>${e.inc ? `<span class="lm-hinc ${e.inc}">${HINC[e.inc]}</span>` : ''}${cardBadge(e)}</div>` +
      `<div class="lm-hm">${partyChip(e)}${gname(g)}${e.d ? `<span>เลือกตั้ง <span>${fmtPart(e.d)}</span></span>` : ''}` +
        `${w && w.v != null ? `<span>${E.fmtN(w.v)} คะแนน <small>(${w.pct}%)</small></span>` : ''}</div>` +
      (e.why ? `<div class="lm-why">${esc(e.why)}</div>` : '') + (e.pre ? `<div class="lm-why">${preHTML(e.pre)}</div>` : '') +
      hMore(rk, -1, e, on, th) +
      (e.end ? `<div class="lm-hend">${esc(endTxt(e.end))}</div>` : '') +
      (e.next || []).map((x, i) => `<div class="lm-hnext"><div class="lm-hl1"><span class="lm-hd">${x.d ? `เลือกตั้งใหม่ <span>${fmtPart(x.d)}</span>` : 'ต่อมา'}</span>` +
          `<span class="lm-hnm" translate="no">${esc(x.n)}</span>${cardBadge(x)}</div>` +
        (x.p || x.ind || grpOf(x) ? `<div class="lm-hm">${partyChip(x)}${gname(grpOf(x))}</div>` : '') +
        (x.why ? `<div class="lm-why">${esc(x.why)}</div>` : '') + hMore(rk, i, x, false, th) +
        (x.end ? `<div class="lm-hend">${esc(endTxt(x.end))}</div>` : '') + `</div>`).join('') +
      `</div></div>`;
  }
  function hResultHTML(x, th, rk, idx) {
    const s = x.s || {}, cell = (k, v) => v == null ? '' : `<div class="cdst"><span>${k}</span><b>${E.fmtN(v)}</b></div>`;
    const pt = c => { const g = c.g && c.g !== 'พรรค' + c.p ? gname(c.g) : '';
      return c.p ? `<span class="sw" style="background:${partyCol(c.p)}"></span>พรรค${esc(c.p)}${g ? `<span class="gp">${g}</span>` : ''}` : g || '–'; };
    const rows = x.c.map(c => `<tr${c.win ? ' class="win"' : ''}><td class="n">${c.b == null ? '' : c.b}</td>
        <td class="nm">${nm(c.n)}${c.inc ? '<span class="gp">แชมป์เก่า</span>' : ''}</td><td class="pt">${pt(c)}</td>
        <td class="v">${c.v == null ? '–' : E.fmtN(c.v)}</td><td class="p">${c.pct == null ? '' : c.pct + '%'}</td></tr>`).join('');
    const hasBallot = (s.in > 0) || (s.bl > 0);
    return `<div class="cdstats">${cell('ผู้มีสิทธิ', s.el)}${cell('ผู้มาใช้สิทธิ', s.to)}${cell('บัตรดี', s.va)}${cell('บัตรเสีย', s.in)}${cell('ไม่ประสงค์ลงคะแนน', s.bl)}</div>
      <table class="cdtab lm-htab"><thead><tr><th>เบอร์</th><th>ผู้สมัคร</th><th>พรรค/กลุ่ม</th><th>คะแนน</th><th>%</th></tr></thead><tbody>${rows}</tbody></table>
      ${th && rk ? aiBarHTML(` data-ai-src="hist" data-prov="${esc(th)}" data-hr="${esc(rk)}" data-i="${idx == null ? -1 : idx}"`, hasBallot) : ''}
      <div class="lm-note">คะแนนตามวิกิพีเดีย (แหล่งรอง) อาจคลาดจากประกาศ กกต. เล็กน้อย · % คิดจากคะแนนรวมของผู้สมัคร</div>`;
  }
  const HSRC_YEARS = [2547, 2551, 2555, 2556, 2557, 2563];
  function histHTML(th) {
    if (!HIST) return '';
    const rows = HROUNDS.slice().reverse().map(([rk]) => { const e = HIST.r[rk] && HIST.r[rk][th]; return e ? hRowHTML(rk, e, th) : ''; }).join('');
    return !rows ? '' : `<div class="lm-sec">นายก อบจ. ย้อนหลัง <span>2547–2563</span></div><div class="lm-hist" data-prov="${esc(th)}">${rows}</div>` +
      `<div class="lm-hsrc">ที่มา: วิกิพีเดียภาษาไทย ${HSRC_YEARS.map(y => `<a href="${WIKI}${y}" target="_blank" rel="noopener">${y}</a>`).join(' · ')} และหน้ารายจังหวัด ` +
      `— เป็นแหล่งรองที่รวบรวมจากข่าว คะแนนมีเฉพาะบางจังหวัดบางรอบ และอาจคลาดจากประกาศ กกต. เล็กน้อย</div>`;
  }
  /* รายการจังหวัดของรอบย้อนหลัง: แถวที่เลือกตั้งคนละวันกับส่วนใหญ่ขึ้นวันที่ไว้ท้ายแถว */
  function histListHTML(provs) {
    const R = HIST.r[round], cm = hCommon(round), nEl = Object.values(R).filter(e => !e.none).length;
    return `<div class="list-head">นายก อบจ. รอบ ${hLabel(round)}<span class="cnt">${nEl} จังหวัดมีเลือกตั้ง</span></div>` +
      provs.map(th => {
        const e = R[th];
        const sub = !e ? `<span>${th === 'บึงกาฬ' ? 'ยังไม่ได้ตั้งจังหวัด (ตั้ง พ.ศ. 2554)' : 'ไม่มีข้อมูลรอบนี้'}</span>`
          : e.none ? `<span>ไม่มีเลือกตั้งรอบนี้</span> · ${nm(e.n)} <span>อยู่ต่อ</span>`
          : nm(e.n) + (e.p ? ` · <span>${esc(e.p)}</span>` : e.ind ? ' · <span>อิสระ</span>' : grpOf(e) ? ' · ' + gname(grpOf(e)) : '');
        const dt = e && !e.none && e.d && String(e.d) !== String(cm.d) ? fmtPart(e.d, true) : '';
        return `<div class="prow lm-prow" data-prov="${esc(th)}"><span class="dot" style="background:${pColor(th)}"></span>` +
          `<span class="pn">${esc(th)}<small>${sub}</small></span>${dt ? `<span class="zc">${dt}</span>` : ''}${ARR}</div>`;
      }).join('');
  }
  function histNotesHTML() {
    const rk = round, all = Object.values(HIST.r[rk]), es = all.filter(e => !e.none), none = all.filter(e => e.none);
    const cm = hCommon(rk), full = /^\d{4}-\d{2}-\d{2}$/.test(cm.d || ''), span = (a, b) => a === b ? a : `${a}–${b}`;
    const ys = es.map(e => String(e.d || '').slice(0, 4)).filter(Boolean).sort(), ny = none.map(e => String(e.d || '').slice(0, 4)).filter(Boolean).sort();
    const nYear = es.filter(e => /^\d{4}$/.test(String(e.d || ''))).length, nNext = es.filter(e => e.next && e.next.length).length, nV = es.filter(e => hRanked(e).length).length;
    const facts = [
      full && cm.n === es.length ? `เลือกตั้งพร้อมกันทั้ง ${es.length} จังหวัด ${fmtPart(cm.d)}`
        : full && cm.n > es.length / 2 ? `${cm.n} จังหวัดเลือกตั้งพร้อมกัน ${fmtPart(cm.d)} อีก ${es.length - cm.n} จังหวัดเลือกวันอื่น`
        : `${es.length} จังหวัดเลือกตั้งในช่วงปี ${span(ys[0], ys[ys.length - 1])}`,
      nYear ? `วิกิพีเดียระบุแค่ปีที่เลือกตั้ง ${nYear} จังหวัด` : '',
      none.length ? `${none.length} จังหวัดไม่มีเลือกตั้งในรอบนี้ เพราะนายกที่ได้รับเลือกปี ${span(ny[0], ny[ny.length - 1])} ยังอยู่ในวาระ` : '',
      nNext ? `${nNext} จังหวัดมีการเลือกตั้งนายกใหม่ระหว่างวาระ` : '',
      { 2547: 'เป็นรอบแรกที่ประชาชนเลือกนายก อบจ. โดยตรง · บึงกาฬยังไม่ได้ตั้งจังหวัด',
        2555: 'หลังรัฐประหาร 22 พ.ค. 2557 คสช. สั่งงดเลือกตั้งท้องถิ่น รอบถัดไปจึงเป็น 20 ธ.ค. 2563',
        2563: 'เป็นการเลือกตั้งท้องถิ่นครั้งแรกหลังรัฐประหาร 2557' }[rk] || ''].filter(Boolean);
    return `<div class="dnote">${facts.map(t => `<span>${t}</span>`).join(' · ')}</div>` +
      `<div class="dnote">ที่มา: วิกิพีเดียภาษาไทย หน้าการเลือกตั้งนายก อบจ. ${HPAGES[rk].map(y => `<a href="${WIKI}${y}" target="_blank" rel="noopener">พ.ศ. ${y}</a>`).join(' · ')} และหน้ารายจังหวัด ` +
      `— เป็นแหล่งรองที่รวบรวมจากข่าว มีคะแนนเฉพาะ ${nV} จังหวัด อาจคลาดจากประกาศ กกต. เล็กน้อย · ชื่อที่ขัดกับหน้ารายจังหวัดหรือข่าว แก้ตามแหล่งนั้นแล้ว</div>`;
  }
  function hTip(th) {
    const e = hEntry(th), head = `<div class="tt-prov">${esc(th)} <span class="lm-ttr">รอบ ${hLabel(round)}</span></div>`;
    if (!e) return head + `<div style="font-size:.78rem;opacity:.85">${th === 'กรุงเทพมหานคร' ? 'ไม่มี อบจ./เทศบาล/อบต. — ดูหน้า กทม.'
      : th === 'บึงกาฬ' ? 'ยังไม่ได้ตั้งจังหวัด (ตั้ง พ.ศ. 2554)' : 'ไม่มีข้อมูลรอบนี้'}</div>`;
    const sw = `<span class="sw" style="background:${pColor(th)}"></span>`;
    if (e.none) return head + `<div class="tt-win">${sw}ไม่มีเลือกตั้งในรอบนี้</div>` +
      `<div class="tt-mix"><span>นายกคนเดิมอยู่ต่อ</span>: ${nm(e.n)}${e.d ? ` · <span>ได้รับเลือก <span>${fmtPart(e.d)}</span></span>` : ''}</div>`;
    const w = hWin(e), g = grpOf(e);
    const mix = [e.p ? '<span>พรรค' + esc(e.p) + '</span>' : e.ind ? '<span>อิสระ</span>' : '', gname(g), e.d ? `<span>เลือกตั้ง <span>${fmtPart(e.d)}</span></span>` : '',
      w && w.v != null ? `<span>${E.fmtN(w.v)} คะแนน (${w.pct}%)</span>` : ''].filter(Boolean).join(' · ');
    const later = [e.end ? `<span>${esc(endTxt(e.end))}</span>` : '', ...(e.next || []).filter(x => x.n).map(x => `→ ${nm(x.n)}${x.d ? ` (${fmtPart(x.d, true)})` : ''}`)].filter(Boolean).join(' ');
    return head + `<div class="tt-win">${sw}นายก อบจ. ${nm(e.n)}</div>` +
      (mix || later ? `<div class="tt-mix">${mix}${mix && later ? '<br>' : ''}${later}</div>` : '');
  }

  /* แตะการ์ด = ชี้ตำแหน่งบนแผนที่ · แตะแถบ "ทีมบริหาร & สภา" = กาง/พับ · ปุ่มลงสี = เปลี่ยนสีแผนที่ */
  E.panelScroll.addEventListener('click', e => {
    if (!L.active) return;
    const pcb = e.target.closest('.lm-pcb button');
    if (pcb) { setScheme(pcb.dataset.pcb); return; }
    const cb = e.target.closest('.lm-colorby button');
    if (cb) { if (curD) { colorBy = cb.dataset.cb; lsSet(CB_KEY, colorBy); applyScheme(); } return; }
    const hm = e.target.closest('.lm-hmore');                // นายก อบจ. ย้อนหลัง: กาง/พับตารางคะแนนของรอบนั้น
    if (hm) {
      const box = hm.nextElementSibling;
      if (box && box.classList.contains('cdet')) { box.remove(); hm.classList.remove('open'); return; }
      const hl = hm.closest('.lm-hist'), ent = HIST && hl && (HIST.r[hm.dataset.hr] || {})[hl.dataset.prov];
      const x = ent && (+hm.dataset.i < 0 ? ent : (ent.next || [])[+hm.dataset.i]);
      if (!x || !x.c) return;
      hm.classList.add('open');
      const el = document.createElement('div'); el.className = 'cdet'; el.innerHTML = hResultHTML(x, hl.dataset.prov, hm.dataset.hr, +hm.dataset.i);
      hm.after(el);
      return;
    }
    const aiBtn = e.target.closest('.cdai-btn[data-ai-src]');
    if (aiBtn) {
      e.stopPropagation();
      const src = aiBtn.dataset.aiSrc, th = aiBtn.dataset.prov, kind = aiBtn.dataset.ai;
      if (src === 'pao' && PAO && PAO[th]) {
        const R = PAO[th];
        askLocalAI(kind, th, fmtDate(R.date), paoContext(th, R));
      } else if (src === 'hist' && HIST && HIST.r) {
        const rk = aiBtn.dataset.hr, idx = +aiBtn.dataset.i;
        const ent = (HIST.r[rk] || {})[th];
        const x = ent && (idx < 0 ? ent : (ent.next || [])[idx]);
        if (x) askLocalAI(kind, th, x.d ? fmtPart(x.d) : 'รอบ ' + hLabel(rk), histContext(th, rk, x));
      }
      return;
    }
    const more = e.target.closest('.lm-more');
    if (more) {
      const box = more.nextElementSibling;
      if (box && box.classList.contains('cdet')) { box.remove(); more.classList.remove('open'); return; }
      const th = more.dataset.pao, o = !th && curD && byId(curD, more.dataset.org);
      if (!th && !o) return;
      more.classList.add('open');
      const el = document.createElement('div'); el.className = 'cdet';
      if (o && o.x) el.innerHTML = teamHTML(o);
      else if (o) {
        el.innerHTML = '<div class="cdmiss">กำลังโหลดทีมบริหารและสภา…</div>';
        ensureProvTeam(curD.prov).then(TM => { const t = TM && TM[o.id];
          el.innerHTML = t ? teamHTML({ ...o, x: t.x, c: t.c }) : '<div class="cdmiss">โหลดรายชื่อทีมบริหาร/สภาไม่สำเร็จ</div>'; });
      }
      else {                                            // อบจ.: ผลเลือกตั้งขึ้นทันที · ทีมบริหาร/สภา รอไฟล์ pao-team.js
        el.innerHTML = paoResultHTML(PAO[th], th) + '<div class="cdmiss lm-teamwait">กำลังโหลดทีมบริหารและสภา อบจ.…</div>';
        ensureTeam().then(T => { const w = el.querySelector('.lm-teamwait'); if (!w) return;
          const t = T && T[th]; w.outerHTML = t ? teamHTML({ x: t.x, c: t.c }) : '<div class="cdmiss">โหลดรายชื่อทีมบริหาร/สภา อบจ. ไม่สำเร็จ</div>'; });
      }
      more.after(el);
      return;
    }
    if (e.target.closest('.cdet')) return;
    const card = e.target.closest('.lm-org');
    if (card && !card.dataset.prov && curD) pointOrg(+card.dataset.org);
  });
  function applyScheme() {
    if (!curD) return;
    E.dg.querySelectorAll('.lm-tam').forEach(p => { const o = primaryOrg(curD, p.dataset.key); p.setAttribute('fill', o ? schemeColor(o) : '#c2b8ac'); });
    E.mkG.querySelectorAll('.lm-mk').forEach(g => { const o = byId(curD, g.dataset.no); if (o) g.style.setProperty('--c', schemeColor(o)); });
    E.panelScroll.querySelectorAll('.lm-org:not(.lm-pao)').forEach(c => { const o = byId(curD, c.dataset.org), av = c.querySelector('.cav'); if (o && av) av.style.background = schemeColor(o); });
    paintLegend();
  }
  function pointOrg(id) {
    if (!curD) return;                                   // หน้าที่มีแค่ อบจ. ไม่มีโมเสกตำบลให้ชี้
    const keys = tamsOf(curD, id);
    E.dg.querySelectorAll('.lm-tam').forEach(p => p.classList.toggle('lm-hl', keys.includes(p.dataset.key)));
    const mk = E.mkG.querySelector(`.lm-mk[data-no="${id}"]`); if (mk) { mk.classList.add('flash'); setTimeout(() => mk.classList.remove('flash'), 1500); }
    clearTimeout(pointOrg.t); pointOrg.t = setTimeout(() => E.dg.querySelectorAll('.lm-hl').forEach(p => p.classList.remove('lm-hl')), 1800);
  }
  function flashOrg(id) {
    const c = E.panelScroll.querySelector(`.lm-org[data-org="${id}"]`);
    if (c) { c.classList.add('flash'); c.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => c.classList.remove('flash'), 1500); }
    pointOrg(id);
  }

  /* ── แผนที่: โมเสกตำบลลงสีตาม อปท. เจ้าของตำบล + วงกลม "ท" ที่ตั้งเทศบาล ── */
  function insidePoint(p) {
    const bb = p.getBBox(), cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
    const inF = (x, y) => { const pt = E.svg.createSVGPoint(); pt.x = x; pt.y = y; try { return p.isPointInFill(pt); } catch (_) { return true; } };
    if (inF(cx, cy)) return [cx, cy];
    let best = null, bd = Infinity; const g = 9;           // รูปตำบลเว้า/เป็นเกาะ → หาจุดในรูปที่ใกล้กึ่งกลางที่สุด
    for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) {
      const x = bb.x + bb.width * (i + .5) / g, y = bb.y + bb.height * (j + .5) / g;
      if (inF(x, y)) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; best = [x, y]; } }
    }
    return best || [cx, cy];
  }
  function tamTip(t) {
    const key = t.amp + '|' + t.tam, ids = curD.tam[key] || [];
    return `<div class="tt-prov"><span>ต.</span>${SP}${nm(t.tam)} · <span>อ.</span>${SP}${nm(t.amp)}</div>` + ids.map(id => { const o = byId(curD, id);
      return `<div class="tt-win"><span class="sw" style="background:${schemeColor(o)}"></span><span>${TYPES[o.t].s}</span>${SP}${nm(orgN(o))} — ${o.m ? nm(o.m.n) : '<span>ไม่มีชื่อนายก</span>'}</div>`; }).join('') +
      (!ids.length ? '<div class="tt-mix">ยังระบุ อปท. ที่ดูแลตำบลนี้ไม่ได้</div>'
        : (curD.approx || []).includes(key) ? '<div class="tt-mix">ไม่มี อปท. ตั้งสำนักงานในตำบลนี้ — โดยประมาณคืออยู่ในเขตเทศบาลข้างต้น</div>' : '');
  }
  /* รูปตำบล: ใช้ไฟล์ของปีที่เลือกถ้ามี (เส้นตำบลเหมือนกันทุกปี ต่างกันแค่เลขเขต)
     ปีที่ไม่มีรูปเขต (เช่น 2495) โหลดไฟล์ฐานเอง แล้ว "ไม่" ทิ้งไว้ใน DISTRICT_SHAPES
     — ไม่งั้นโหมด ส.ส. ของปีที่แบ่งเขตต่างไปจะหยิบไปลงสีผิดเขต */
  const baseShapes = {};
  function ensureShapes(th, cb) {
    E.ensureDistrict(th, ok => {
      if (ok && E.getDist(th)) return cb(E.getDist(th));
      if (th in baseShapes) return cb(baseShapes[th]);
      const sl = (window.DISTRICT_INDEX || {})[th]; if (!sl) return cb(null);
      const s = document.createElement('script'); s.src = 'district-shapes/' + sl + '.js';
      s.onload = () => { const DS = window.DISTRICT_SHAPES || {}; baseShapes[th] = DS[th] || null; delete DS[th]; cb(baseShapes[th]); };
      s.onerror = () => cb(null);
      document.head.appendChild(s);
    });
  }
  function drawMap(th, D) {
    ensureShapes(th, S => {
      if (!S || !L.active || E.curProvince !== th || curD !== D) return;
      E.prepDistrict(th);
      const frag = document.createDocumentFragment(), tamEls = {};
      S.tambons.forEach(t => {
        const key = t.amp + '|' + t.tam, o = primaryOrg(D, key);
        const p = document.createElementNS(E.NS, 'path');
        p.setAttribute('d', t.d); p.setAttribute('class', 'tam lm-tam');
        p.setAttribute('fill', o ? schemeColor(o) : '#c2b8ac'); p.dataset.key = key;
        if (E.canHover) {
          p.addEventListener('mouseenter', e => { E.tip.innerHTML = tamTip(t); E.tip.classList.add('on'); E.moveTip(e); });
          p.addEventListener('mousemove', E.moveTip);
          p.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
        }
        frag.appendChild(p); tamEls[key] = p;
      });
      E.dg.appendChild(frag);
      const muni = D.orgs.filter(isMuni), r = E.mkRadius(muni.length), used = {};
      muni.forEach(o => {
        const key = tamsOf(D, o.id)[0], p = key && tamEls[key]; if (!p) return;
        let [x, y] = insidePoint(p);
        const k = used[key] = (used[key] || 0) + 1; if (k > 1) x += r * 2.2 * (k - 1);   // หลายเทศบาลในตำบลเดียว → เรียงข้างกัน
        const g = document.createElementNS(E.NS, 'g'); g.setAttribute('class', 'mk lm-mk'); g.dataset.no = o.id;
        g.style.setProperty('--c', schemeColor(o));
        const c = document.createElementNS(E.NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', r);
        const tx = document.createElementNS(E.NS, 'text'); tx.setAttribute('x', x); tx.setAttribute('y', y); tx.setAttribute('font-size', r * 1.05); tx.textContent = MK; tx.setAttribute('translate', 'no');
        g.appendChild(c); g.appendChild(tx);
        if (E.canHover) {
          g.addEventListener('mouseenter', e => { E.tip.innerHTML = `<div class="tt-prov"><span>${TYPES[o.t].l}</span>${SP}${nm(o.n)}</div><div class="tt-win"><span class="sw" style="background:${schemeColor(o)}"></span>${EN ? 'Mayor' : 'นายก'} ${o.m ? nm(o.m.n) : '—'}</div>`; E.tip.classList.add('on'); E.moveTip(e); });
          g.addEventListener('mousemove', E.moveTip);
          g.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
        }
        E.mkG.appendChild(g);
      });
      E.mkG.dataset.n = muni.length; delete E.mkG.dataset.rcap;
      E.scaleMarkers(); E.updateLabels(true);
    });
  }

  /* ── เริ่มต้น: ?mode=local|mp มาก่อน แล้วค่อยดูแท็บที่เปิดค้างไว้ครั้งก่อน ── */
  const qm = new URLSearchParams(location.search).get('mode');
  const start = qm === 'local' || qm === 'mp' ? qm : (lsGet(MODE_KEY) === 'local' ? 'local' : 'mp');
  if (start === 'local') setMode('local', true);
  else seg.querySelector('[data-m="mp"]').classList.add('on');
  /* เปิดหน้ามาที่แท็บท้องถิ่น: year-switch.js ปรับข้อความตามปีตอน DOMContentLoaded ซึ่งมาหลังบรรทัดข้างบน
     → ปีย้อนหลัง ท้ายแผงโดนเขียนทับเป็นที่มาของ ส.ส. และข้อความฝั่ง ส.ส. ที่เก็บไว้ตอนโหลดยังเป็นของปี 2569
     → รับท้ายแผงนั้นไว้เป็นของ ส.ส. แล้วใส่ของท้องถิ่นกลับ · ช่องค้นหาใช้คำตามปี (window.EYMP: "ว่าที่ ส.ส." เฉพาะปี 2569) */
  if (start === 'local' && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => {
    if (!L.active) return;
    mpPh = mpPh.replace('ว่าที่ ส.ส.', window.EYMP || 'ว่าที่ ส.ส.');
    if (foot && !foot.querySelector('.lm-src')) { mpFoot = foot.innerHTML; foot.innerHTML = srcFoot(); }
  });
})();
