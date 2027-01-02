/* ============================================================================
   election/world/world-engine.js — เครื่องยนต์แผนที่โลก 2 ชั้น (World Layer + Country Lazy-Load)
   ชั้น 1 (World Layer)    : แผนที่โลกครบทุกประเทศ (~176 ประเทศ) ฉายพิกัดเดียวกับไทย
                             ประเทศที่เปิดข้อมูลแล้วจะเรืองแสง · ที่เหลือเป็นเงาภูมิศาสตร์
   ชั้น 2 (Country Detail) : โหลดแผนที่รายจังหวัด/รัฐ + ผลเลือกตั้งแบบ lazy เฉพาะประเทศที่กดเข้า
   ทำงานร่วมกับ election/index.html ผ่าน window.ELMAP โดยไม่แตะต้อง DOM/สถานะเดิมของฝั่งไทย
   ========================================================================== */
(function () {
  'use strict';

  const E = window.ELMAP;
  const REG = window.EWORLD_REGISTRY;
  if (!E || !REG) return;

  // พรรคเดียว / กองทัพคุมอำนาจ (world/regimes.js): มีแผนที่รายจังหวัด แต่ไม่มีผลเลือกตั้งให้แสดง → entry.regime · data.metric 'regime'
  const RGM = window.EWORLD_REGIME;
  if (RGM) Object.assign(REG, RGM.entries);

  // 17 ประเทศที่ไม่มีผลเลือกตั้งรายจังหวัด (world/special.js): หมุดสถานะบนแผนที่ + ที่มาของตำแหน่งและประวัติเลือกตั้งในการ์ด
  const SPC = window.EWORLD_SPECIAL;
  const enOf = c => (SPC && SPC.nameEn(c.id)) || ((window.EWORLD_PROFILES || {})[c.id] || {}).nameEn || c.en;   // ชื่ออังกฤษเต็ม (บนแผนที่ใช้ชื่อย่อ เช่น S. Sudan, W. Sahara)

  const EN = !!(window.MDI18N && window.MDI18N.lang === 'en');
  const NS = E.NS;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtN = n => (n == null ? '' : Number(n).toLocaleString('en-US'));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ช่องข้อมูลประเทศ: หน้าอังกฤษใช้ช่อง …En ถ้ามี (govDetailTh → govDetailEn · headGov → headGovEn)
  const profTx = (p, k) => (EN && p[k.replace(/Th$/, '') + 'En']) || p[k] || '';
  // ชื่อผู้นำแบบสั้นสำหรับแถวรายชื่อและป้ายชี้เมาส์: เอาเฉพาะบรรทัดแรก (บรรทัดหลัง \n เป็นคำขยายในการ์ด)
  /* ชื่อทับศัพท์ไทยไม่มีในพจนานุกรมของเบราว์เซอร์ จะถูกหักกลางชื่อ ("ฮุน มา / เนต") → หน้าไทยขึ้นบรรทัดใหม่ตรงช่องว่างเท่านั้น
     "· 5 ที่นั่ง" ท้ายชื่อนับเป็นคำเดียว ทั้งสองภาษา */
  const keepWords = s => esc(s).replace(EN ? /· [^·()]*\d[^·()]*$/ : /· [^·()]*\d[^·()]*$|[^ ]+/g, '<span class="wc-w">$&</span>');
  const leaderTx = p => (profTx(p, 'headGov') || profTx(p, 'headState')).split('\n')[0];

  const TH_FLAG_SVG = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24">' +
    '<rect width="36" height="24" fill="#A51931"/>' +
    '<rect y="4" width="36" height="16" fill="#F4F5F8"/>' +
    '<rect y="8" width="36" height="8" fill="#2D2A4A"/></svg>'
  );
  const GLOBE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
  const ARR_SVG = '<svg class="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 6 6 6-6 6"/></svg>';

  const MAJOR_WORLD_IDS = new Set([
    '840', '124', '484', '076', '032', '826', '250', '276', '380', '724', '643',
    '156', '356', '036', '360', '410', '158', '704', '104', '418', '116', '458',
    '608', '682', '792', '818', '710', '566', '554', '804', '616', '364', '586', '050'
  ]);

  const JP_BLOCK_TH = {
    'Hokkaido': 'ฮอกไกโด', 'Tohoku': 'โทโฮคุ', 'Northern Kanto': 'คันโตเหนือ',
    'Southern Kanto': 'คันโตใต้', 'Tokyo': 'โตเกียว', 'Hokuriku-Shinetsu': 'โฮคุริกุ-ชินเอ็ตสึ',
    'Tokai': 'โทไค', 'Kinki': 'คินกิ (คันไซ)', 'Chugoku': 'ชูโงคุ',
    'Shikoku': 'ชิโกกุ', 'Kyushu': 'คิวชู-โอกินาวะ'
  };

  let mode = 'th';
  let activeCode = null;
  let activeYear = null;
  let activeRegion = null;
  let worldLoaded = false;
  let worldGeo = null;
  let worldPathMap = {};
  let worldCountryById = {};
  let litByWorldId = {};
  let worldLabelEls = [];
  let pingEl = null;
  let worldViewMode = 'election';   // 'election' | 'gov' | 'turnout'
  let worldFilter = 'all';          // 'all' | 'maps' | 'asia' | 'europe' | 'americas' | 'africa' | 'oceania'
  let activeGovFilter = null;       // null | govType key
  let activeTurnoutFilter = null;   // null | turnout tier key
  let turnoutSortAsc = false;       // false = high -> low, true = low -> high
  let activeProfileId = null;       // worldId when viewing country profile card
  let coalitionSet = new Set();     // selected party codes in interactive Coalition Builder
  let comparePrev = false;          // previous-election flip/swing overlay
  let prevCompareData = null;       // loaded EWORLD_DATA of previous election year

  const TURNOUT_TIERS = [
    { k: 't85', min: 85, max: Infinity, th: '85% ขึ้นไป', en: '85%+', color: '#059669' },
    { k: 't75', min: 75, max: 85, th: '75–85%', en: '75–85%', color: '#0D9488' },
    { k: 't60', min: 60, max: 75, th: '60–75%', en: '60–75%', color: '#0284C7' },
    { k: 't45', min: 45, max: 60, th: '45–60%', en: '45–60%', color: '#D97706' },
    { k: 't0',  min: -1, max: 45, th: 'ต่ำกว่า 45%', en: '< 45%', color: '#E11D48' }
  ];
  const turnoutTierOf = v => (v == null ? null : TURNOUT_TIERS.find(b => v >= b.min && v < b.max) || null);
  const AI_SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>';

  const CONT_ORDER = ['asia', 'europe', 'americas', 'africa', 'oceania'];
  const CONT_META = {
    asia: {
      th: 'เอเชีย', en: 'Asia', bbox: [-6400, -3700, 4600, 2900],
      subOrder: ['เอเชียตะวันออกเฉียงใต้', 'เอเชียตะวันออก', 'เอเชียใต้', 'เอเชียกลาง', 'เอเชียตะวันตก', 'เอเชียตะวันตก (คอเคซัส)']
    },
    europe: {
      th: 'ยุโรป', en: 'Europe', bbox: [-10900, -7200, -3600, -1200],
      subOrder: ['ยุโรปตะวันตก', 'ยุโรปเหนือ', 'ยุโรปใต้', 'ยุโรปตะวันออก']
    },
    americas: {
      th: 'อเมริกา', en: 'Americas', bbox: [-21200, -6800, -11500, 7800],
      subOrder: ['อเมริกาเหนือ', 'อเมริกากลาง', 'แคริบเบียน', 'อเมริกาใต้']
    },
    africa: {
      th: 'แอฟริกา', en: 'Africa', bbox: [-11000, -1800, -3200, 5200],
      subOrder: ['แอฟริกาเหนือ', 'แอฟริกาตะวันตก', 'แอฟริกากลาง', 'แอฟริกาตะวันออก', 'แอฟริกาใต้']
    },
    oceania: {
      th: 'โอเชียเนีย', en: 'Oceania', bbox: [1200, 800, 8400, 6700],
      subOrder: ['ออสเตรเลียและนิวซีแลนด์', 'เมลานีเซีย', 'ไมโครนีเซีย', 'พอลินีเซีย']
    }
  };
  function getCont(c, prof) {
    if (prof && prof.cont) return prof.cont;
    if (c && c.id === '840') return 'americas';
    if (c && c.id === '276') return 'europe';
    if (c && c.asia) return 'asia';
    return null;
  }

  let curGeo = null;
  let curData = null;
  let regionPathEls = {};
  let regionLabelEls = [];
  let lastWcLabelScale = -1;
  let countryBaseScale = 0.45;
  let isTransitioning = false;
  let transTimer = 0;

  // ชั้นขอบเขตระดับอำเภอ/เทศบาล (ADM2) + ขอบเขตเลือกตั้งระดับเขต (subgeo) + หมุดหมายเลขเขต (.mk)
  const wcAdm2G = document.createElementNS(NS, 'g');
  wcAdm2G.setAttribute('class', 'wc-adm2-g');
  const wcSubG = document.createElementNS(NS, 'g');
  wcSubG.setAttribute('class', 'wc-sub-g');
  const wcAdm2LabelG = document.createElementNS(NS, 'g');
  wcAdm2LabelG.setAttribute('class', 'wc-adm2-label-g');
  const wcMkG = document.createElementNS(NS, 'g');
  wcMkG.setAttribute('class', 'wc-mkg');
  if (E.wcG && E.wcG.parentNode) {
    E.wcG.parentNode.insertBefore(wcAdm2G, E.wcLabelG || E.wcG.nextSibling);
    E.wcG.parentNode.insertBefore(wcSubG, E.wcLabelG || E.wcG.nextSibling);
    E.wcG.parentNode.insertBefore(wcAdm2LabelG, (E.wcLabelG && E.wcLabelG.nextSibling) || wcSubG.nextSibling);
    E.wcG.parentNode.insertBefore(wcMkG, wcAdm2LabelG.nextSibling);
  }
  let wcAdm2CountryOn = false;
  let wcAdm2RegionPref = false;
  let wcAdm2RenderSeq = 0;
  let wcAdm2LabelEls = [];
  let lastAdm2LabelScale = -1;
  let wcAdm2SavedFill = null;
  let wcAdm2HiddenLabel = null;
  let wcAdm2FlashTimer = 0;
  let wcAdm2FlashEls = [];
  let wcAdm2PendingFlashId = null;
  let wcFitScale = 1;
  const MAX_ZOOM = E.getMaxZoom ? E.getMaxZoom() : 40;   // เพดานซูมปกติของหน้า
  let wcActiveMkData = [];
  let wcSavedFill = null;
  let wcHiddenLabel = null;
  let wcPendingFlashNo = null;
  let wcDistRenderSeq = 0;
  let wcFlashCardTimer = 0;
  let wcFlashMkTimer = 0;
  let wcFlashEls = [];

  const scriptPromises = {};
  function loadScript(src) {
    if (scriptPromises[src]) return scriptPromises[src];
    scriptPromises[src] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => { delete scriptPromises[src]; reject(new Error('Failed to load ' + src)); };
      document.head.appendChild(s);
    });
    return scriptPromises[src];
  }

  Object.values(REG).forEach(entry => {
    if (entry.worldId) litByWorldId[entry.worldId] = entry;
  });

  const searchCard = document.querySelector('.searchcard');
  const searchBox = searchCard && searchCard.querySelector('.searchbox');
  const panelEl = document.getElementById('panel');
  const zworldBtn = document.getElementById('zworld');

  let wcBrand, wcQuick, wcLegend, wcScroll, wcFoot;
  let wcYearBtn, wcYearMenu, wcYearVeil;
  let savedThPh = E.search ? E.search.placeholder : '';

  function buildUI() {
    if (!searchCard || !panelEl) return;

    wcBrand = document.createElement('div');
    wcBrand.className = 'wc-brand';
    searchCard.insertBefore(wcBrand, searchBox);

    wcQuick = document.createElement('div');
    wcQuick.className = 'wc-quickbar';
    wcQuick.addEventListener('wheel', e => {
      if (wcQuick.scrollWidth > wcQuick.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        wcQuick.scrollLeft += e.deltaY;
      }
    }, { passive: false });
    searchCard.appendChild(wcQuick);

    wcLegend = document.createElement('div');
    wcLegend.className = 'wc-legend';
    panelEl.appendChild(wcLegend);

    wcScroll = document.createElement('div');
    wcScroll.addEventListener('click', e => {
      const ai = e.target.closest && e.target.closest('.cdai-btn[data-wai]');
      if (ai) { e.stopPropagation(); handleWorldAiClick(ai); return; }
      const clr = e.target.closest && e.target.closest('.wc-coal-clr');
      if (clr) { e.stopPropagation(); coalitionSet.clear(); syncCoalitionUI(); return; }
      const cItem = e.target.closest && e.target.closest('.wc-natitem[data-coal], .wc-hdot[data-code]');
      if (cItem) {
        e.stopPropagation();
        const code = cItem.dataset.coal || cItem.dataset.code;
        if (code) {
          if (coalitionSet.has(code)) coalitionSet.delete(code);
          else coalitionSet.add(code);
          syncCoalitionUI();
        }
        return;
      }
      const flp = e.target.closest && e.target.closest('.wc-flipbtn');
      if (flp) { e.stopPropagation(); toggleComparePrev(flp); return; }
      const b = e.target.closest && e.target.closest('.wc-more');
      if (b) { e.stopPropagation(); toggleDistrictMore(b); }
    }, true);
    wcScroll.className = 'wc-scroll';
    panelEl.appendChild(wcScroll);

    wcFoot = document.createElement('div');
    wcFoot.className = 'wc-foot';
    panelEl.appendChild(wcFoot);

    if (E.bindSheet) {
      E.bindSheet(wcLegend);
      E.bindSheet(wcScroll);
    }

    wcYearVeil = document.createElement('div');
    wcYearVeil.className = 'yearveil wc-yearveil';
    wcYearMenu = document.createElement('div');
    wcYearMenu.className = 'yearmenu wc-yearmenu';
    wcYearBtn = document.createElement('button');
    wcYearBtn.type = 'button';
    wcYearBtn.className = 'yearbtn wc-yearbtn';
    wcYearBtn.setAttribute('aria-expanded', 'false');
    wcYearBtn.innerHTML = `<span class="yl">${EN ? 'Election' : 'เลือกตั้ง'}</span><span class="yv"></span><span class="yc"></span>`;
    document.body.appendChild(wcYearVeil);
    document.body.appendChild(wcYearMenu);
    document.body.appendChild(wcYearBtn);

    const closeYr = () => {
      wcYearMenu.classList.remove('open');
      wcYearVeil.classList.remove('open');
      wcYearBtn.setAttribute('aria-expanded', 'false');
    };
    wcYearBtn.onclick = () => {
      const open = !wcYearMenu.classList.contains('open');
      wcYearMenu.classList.toggle('open', open);
      wcYearVeil.classList.toggle('open', open);
      wcYearBtn.setAttribute('aria-expanded', String(open));
    };
    wcYearVeil.onclick = closeYr;
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeYr(); });

    const revBtn = document.getElementById('revealBtn');
    if (revBtn && revBtn.parentNode === searchCard) {
      const row = document.createElement('div');
      row.className = 'wc-th-row';
      revBtn.parentNode.insertBefore(row, revBtn);
      row.appendChild(revBtn);
      const wb = document.createElement('button');
      wb.type = 'button';
      wb.className = 'wc-world-pill';
      wb.id = 'wcOpenWorldBtn';
      wb.title = EN ? 'Open World Election Map (195 UN states & governance)' : 'เปิดแผนที่เลือกตั้งโลก (ครบ 195 ประเทศ + ระบบการปกครอง)';
      wb.innerHTML = GLOBE_SVG + '<span>' + (EN ? 'World' : 'แผนที่โลก') + '</span>';
      wb.onclick = () => enterWorldOverview(true);
      row.appendChild(wb);
    }

    if (zworldBtn) {
      zworldBtn.onclick = () => {
        if (mode === 'world') enterThailand(true);
        else enterWorldOverview(true);
      };
    }

    const mkBtn = document.getElementById('mktoggle');
    if (mkBtn) {
      mkBtn.addEventListener('click', () => {
        if (mode === 'country') wcMkG.style.display = mkBtn.classList.contains('off') ? 'none' : '';
      });
    }
  }

  function computeFit(bb, fill) {
    const [x0, y0, x1, y1] = bb;
    const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const r = E.svg.getBoundingClientRect();
    const rs = (r.width && r.height) ? (Math.min(r.width / E.M.width, r.height / E.M.height) || 1) : 1;
    const visW = (r.width && r.height) ? r.width / rs : E.M.width;
    const visH = (r.width && r.height) ? r.height / rs : E.M.height;
    const topPx = E.isMobile() ? 16 : 86;
    const topVb = topPx / rs;
    const usableH = Math.max(200, visH - topVb);
    const f = fill != null ? fill : (E.isMobile() ? 0.70 : 0.78);
    const s = clamp(f / Math.max(bw / visW, bh / usableH), E.getMinZoom(), 40);
    return { s, tx: E.M.width / 2 - cx * s, ty: (E.M.height / 2 + topVb * 0.42) - cy * s };
  }

  function flyToBBox(bb, fill, dur) {
    markTransition(dur == null ? 820 : dur);
    const v = computeFit(bb, fill);
    E.flyTo(v.s, v.tx, v.ty, dur == null ? 820 : dur);
    return v.s;
  }

  function markTransition(ms) {
    isTransitioning = true;
    clearTimeout(transTimer);
    transTimer = setTimeout(() => { isTransitioning = false; }, (ms || 750) + 120);
  }

  function initWorldLayer() {
    return Promise.all([
      loadScript('world/world-geo.js'),
      loadScript('world/world-stats.js').catch(() => null),
      loadScript('world/world-history.js').catch(() => null),
      loadScript('world/subgeo/index.js').catch(() => null),
      loadScript('world/adm2/index.js').catch(() => null),
      loadScript('world/world-media.js').catch(() => null),
      loadScript('world/profiles-asia.js').catch(() => null),
      loadScript('world/profiles-europe.js').catch(() => null),
      loadScript('world/profiles-americas.js').catch(() => null),
      loadScript('world/profiles-africa.js').catch(() => null),
      loadScript('world/profiles-oceania.js').catch(() => null)
    ]).then(() => {
      if (worldLoaded || !window.EWORLD_GEO) return;
      worldGeo = window.EWORLD_GEO;
      worldLoaded = true;

      const b = worldGeo.bounds;
      const padX = 1600, padY = 1400;
      E.setWorldClamp([b[0] - padX, b[1] - padY, b[2] + padX, b[3] + padY]);
      E.setMinZoom(0.022);

      const frag = document.createDocumentFragment();
      const lFrag = document.createDocumentFragment();

      const PROFS = window.EWORLD_PROFILES || {};
      const GOVS = window.EWORLD_GOV_TYPES || {};
      const STATS = window.EWORLD_STATS || {};
      worldGeo.countries.forEach(c => {
        worldCountryById[c.id] = c;
        const lit = litByWorldId[c.id];
        const prof = PROFS[c.id];
        const govObj = prof && GOVS[prof.gov];
        const stat = STATS[c.id];
        const toTier = stat && stat.t != null ? turnoutTierOf(stat.t) : null;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', c.d);
        let cls = 'wco';
        if (lit) cls += ' wc-lit';
        if (lit && lit.regime) cls += ' wc-rg wc-rg-' + lit.regime;
        if (prof) cls += ' wc-prof wc-gov';
        if (toTier) cls += ' wc-to';
        if (c.micro) cls += ' wc-micro';
        if (SPC && SPC.has(c.id)) cls += ' wc-sp sp-' + SPC.group(c.id);
        if (c.id === '764' && mode === 'th') cls += ' wc-covered';
        p.setAttribute('class', cls);
        if (lit && lit.accent) p.style.setProperty('--wc-accent', lit.accent);
        if (govObj) p.style.setProperty('--gov-c', govObj.color);
        if (toTier) p.style.setProperty('--to-c', toTier.color);
        p.dataset.wid = c.id;
        if (lit) p.dataset.code = lit.id;
        if (prof) p.dataset.gov = prof.gov;
        if (toTier) p.dataset.to = toTier.k;

        if (E.canHover) {
          p.addEventListener('mouseenter', e => showWorldTip(c, e));
          p.addEventListener('mousemove', E.moveTip);
          p.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
        }
        frag.appendChild(p);
        worldPathMap[c.id] = p;

        if (lit) {
          const g = document.createElementNS(NS, 'g');
          g.setAttribute('class', 'wl-lit');
          g.dataset.code = lit.id;
          g.style.setProperty('--wc-accent', lit.accent || '#E63946');
          const dot = document.createElementNS(NS, 'circle');
          dot.setAttribute('class', 'wl-beacon');
          dot.setAttribute('cx', c.c[0]);
          dot.setAttribute('cy', c.c[1]);
          const t = document.createElementNS(NS, 'text');
          t.setAttribute('x', c.c[0]);
          t.setAttribute('y', c.c[1]);
          t.textContent = EN ? lit.nameEn : lit.nameTh;
          g.appendChild(dot);
          g.appendChild(t);
          if (E.canHover) {
            g.addEventListener('mouseenter', e => showWorldTip(c, e));
            g.addEventListener('mousemove', E.moveTip);
            g.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
          }
          lFrag.appendChild(g);
          worldLabelEls.push({ el: g, dot, txt: t, isLit: true, cx: c.c[0], cy: c.c[1], area: c.a || 0, id: c.id, off: lit.labelOffset || [0, 0] });
        } else if (SPC && SPC.has(c.id)) {
          const it = SPC.pin(c);
          if (E.canHover) {
            it.el.addEventListener('mouseenter', e => showWorldTip(c, e));
            it.el.addEventListener('mousemove', E.moveTip);
            it.el.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
          }
          lFrag.insertBefore(it.el, lFrag.firstChild);   // อยู่ใต้จุดของประเทศที่มีแผนที่เสมอ จะได้ไม่แย่งการแตะ
          worldLabelEls.push(it);
        } else if (MAJOR_WORLD_IDS.has(c.id)) {
          const t = document.createElementNS(NS, 'text');
          t.setAttribute('class', 'wl-name');
          t.setAttribute('x', c.c[0]);
          t.setAttribute('y', c.c[1]);
          t.textContent = EN ? c.en : c.th;
          lFrag.appendChild(t);
          worldLabelEls.push({ el: t, txt: t, isLit: false, cx: c.c[0], cy: c.c[1], area: c.a });
        }
      });

      E.worldG.appendChild(frag);
      E.worldLabelG.appendChild(lFrag);
      updateWorldLabels(E.getView().scale, true);
      // ฟอนต์ Kanit มาช้ากว่าป้าย → วัดความกว้างใหม่เมื่อฟอนต์พร้อม
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
        worldLabelEls.forEach(it => { it.w1 = 0; });
        updateWorldLabels(E.getView().scale, true);
      });
      addEventListener('resize', () => updateWorldLabels(E.getView().scale, true));

      const qs = new URLSearchParams(location.search);
      const qCountry = (qs.get('country') || '').toLowerCase();
      const qYear = qs.get('cy') || '';
      if (qs.get('view') === 'gov' || qs.get('view') === 'turnout') worldViewMode = qs.get('view');
      const qReg = (qs.get('region') || '').toLowerCase();
      if (['all', 'maps', 'special', 'asia', 'europe', 'americas', 'africa', 'oceania'].includes(qReg) && (qReg !== 'special' || SPC)) worldFilter = qReg;
      if (qCountry && REG[qCountry] && !REG[qCountry].native) {
        enterCountry(qCountry, qYear || null, true);
      } else if (qs.get('world') === '1') {
        enterWorldOverview(true);
      }
    }).catch(err => {
      console.warn('[world-engine] world-geo load skipped:', err);
    });
  }

  function showWorldTip(c, evt) {
    const lit = litByWorldId[c.id];
    const prof = (window.EWORLD_PROFILES || {})[c.id];
    const gov = prof && (window.EWORLD_GOV_TYPES || {})[prof.gov];
    const name = EN ? enOf(c) : c.th;
    const subName = EN ? '' : (c.en && c.en !== c.th ? ` <span style="opacity:.72;font-weight:400;font-size:.78rem">${esc(enOf(c))}</span>` : '');
    const stat = (window.EWORLD_STATS || {})[c.id];
    const toTier = stat && stat.t != null ? turnoutTierOf(stat.t) : null;
    if (worldViewMode === 'turnout') {
      if (toTier) {
        const diff = Math.round((stat.t - 71.42) * 10) / 10;
        const cmp = c.id === '764'
          ? (EN ? 'Thailand benchmark (2026)' : 'ค่าอ้างอิงประเทศไทย (2569)')
          : diff >= 0
            ? (EN ? `+${diff} pts vs Thailand (71.4%)` : `สูงกว่าไทย +${diff} จุด (ไทย 71.4%)`)
            : (EN ? `${diff} pts vs Thailand (71.4%)` : `ต่ำกว่าไทย ${Math.abs(diff)} จุด (ไทย 71.4%)`);
        E.tip.innerHTML = `<div class="tt-prov">${esc(name)}${subName}</div>` +
          `<div class="tt-win"><span class="sw" style="background:${toTier.color}"></span>${EN ? 'Turnout' : 'ผู้มาใช้สิทธิ'} <b>${stat.t}%</b> (${stat.y})</div>` +
          `<div class="tt-mix">${cmp}</div>`;
      } else {
        E.tip.innerHTML = `<div class="tt-prov">${esc(name)}${subName}</div>` +
          `<div class="tt-mix">${EN ? 'No national turnout figure' : 'ไม่มีข้อมูลอัตราผู้มาใช้สิทธิ'}</div>`;
      }
    } else if (worldViewMode === 'gov' && prof && gov) {
      E.tip.innerHTML = `<div class="tt-prov">${esc(name)}${subName}</div>` +
        `<div class="tt-win"><span class="sw" style="background:${gov.color}"></span>${esc(EN ? gov.en : gov.shortTh)}</div>` +
        `<div class="tt-mix">${esc(leaderTx(prof))}</div>`;
    } else if (lit) {
      const sub = EN ? lit.badgeEn : lit.badgeTh;
      const hint = prof && prof.detail
        ? (EN ? 'Click to view country profile →' : 'คลิกดูข้อมูลประเทศ →')
        : lit.regime ? (EN ? 'Click to open the map →' : `คลิกเพื่อเปิดแผนที่ราย${lit.regionUnitTh} →`)
        : (EN ? 'Click to explore election map →' : 'คลิกเพื่อเปิดแผนที่เลือกตั้งรายจังหวัด →');
      E.tip.innerHTML = `<div class="tt-prov">${esc(name)}${subName}</div>` +
        `<div class="tt-win"><span class="sw" style="background:${lit.accent || '#FF6A13'}"></span>${esc(sub)}</div>` +
        (gov ? `<div class="tt-mix">${esc(EN ? gov.en : gov.shortTh)} · ${hint}</div>` : `<div class="tt-mix">${hint}</div>`);
    } else if (SPC && SPC.has(c.id)) {
      E.tip.innerHTML = `<div class="tt-prov">${esc(name)}${subName}</div>` + SPC.tipHTML(c.id);
    } else if (prof && gov) {
      E.tip.innerHTML = `<div class="tt-prov">${esc(name)}${subName}</div>` +
        `<div class="tt-win"><span class="sw" style="background:${gov.color}"></span>${esc(EN ? gov.en : gov.shortTh)}</div>` +
        `<div class="tt-mix">${EN ? 'Click to view governance & election info →' : 'คลิกดูระบบการปกครองและการเลือกตั้งล่าสุด →'}</div>`;
    } else {
      const soon = EN ? 'Governance & election data coming soon' : 'กำลังทยอยเพิ่มข้อมูลระบบการปกครองและเลือกตั้ง';
      E.tip.innerHTML = `<div class="tt-prov">${esc(name)}${subName}</div>` +
        `<div style="font-size:.76rem;opacity:.8">${soon}</div>`;
    }
    E.tip.classList.add('on');
    E.moveTip(evt);
  }

  /* ส่วนของแผนที่ที่ตาเห็นจริง เป็นพิกเซลชุดเดียวกับป้าย: กรอบแผนที่ กับปุ่มที่ลอยทับอยู่ · whole = เห็นทั้งโลกในจอเดียว */
  const FLOATS = '.zoomctl, .bb8-toggle, .md-tgl-min, #mdai-fab, .md-ai-min, #md-rep-fab, #md-rep-min, #bgmPill';
  let floats = [];   // ค้นใหม่ทุกครั้งที่หยุดซูม ระหว่างซูมใช้ชุดเดิม (ค้นทั้งหน้าใช้เวลานาน)
  function viewFrame(px) {
    const r = E.svg.getBoundingClientRect(), v = E.getView(), w = worldGeo.bounds;
    const rs = Math.min(r.width / E.M.width, r.height / E.M.height);
    const x = (E.M.width * rs - r.width) / 2 - v.tx * rs, y = (E.M.height * rs - r.height) / 2 - v.ty * rs;
    return {
      whole: (w[2] - w[0]) / px <= r.width && (w[3] - w[1]) / px <= r.height,
      map: [x, y, x + r.width, y + r.height],
      over: floats.map(e => e.getBoundingClientRect()).filter(z => z.width)
        .map(z => [z.left - r.left + x, z.top - r.top + y, z.right - r.left + x, z.bottom - r.top + y])
    };
  }

  /* จัดป้ายชื่อประเทศไม่ให้ทับกัน (คิดเป็นพิกเซลจอ): ไทยก่อน → ประเทศที่มีแผนที่ → ประเทศใหญ่
     แต่ละชื่อลองตำแหน่งเดิม / บน / ล่าง / ขวา / ซ้าย / มุมทั้งสี่ ของจุด ถ้าชนทุกที่จึงซ่อนชื่อ (จุดสียังอยู่ แตะได้)
     ซูมเข้าแล้วระยะห่างบนจอมากขึ้น ชื่อที่ซ่อนจะกลับมาเอง */
  let lastWlPx = 0, lastWlSc = 0;
  function layoutWorldLabels(sc, px) {
    const LIT = 13.5, DIM = 10.5, R = 5.5, GAP = 2;
    const fr = viewFrame(px);
    const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const inside = (b, f) => b[0] >= f[0] - GAP && b[1] >= f[1] && b[2] <= f[2] + GAP && b[3] <= f[3];
    // 2 = เห็นเต็มคำ · 1 = อยู่หลังปุ่มทั้งคำ เลื่อนแผนที่แล้วโผล่เอง · 0 = เห็นแค่ครึ่งคำ
    const sight = b => !inside(b, fr.map) ? 0 : !fr.over.some(f => hit(b, f)) ? 2 : fr.over.some(f => inside(b, f)) ? 1 : 0;
    const boxes = [];
    const spOnly = document.body.classList.contains('world-sp-focus');   // ดูเฉพาะระบอบพิเศษ: ชื่อที่ซ่อนอยู่ไม่ต้องจองที่
    const free = (b, own, overDots) => {
      for (const k of boxes) {
        if (k.own !== own && !(overDots && k.dot) && b[0] < k.b[2] && b[2] > k.b[0] && b[1] < k.b[3] && b[3] > k.b[1]) return false;
      }
      return true;
    };
    for (const it of worldLabelEls) {
      if (!it.w1) {                       // ความกว้างต่อขนาดอักษร 1 หน่วย — วัดครั้งเดียว
        it.txt.style.display = '';
        it.txt.setAttribute('font-size', 100);
        it.w1 = it.txt.getComputedTextLength() / 100;
      }
      if (it.isLit && (it.sp || !spOnly)) {
        const x = it.cx / px, y = it.cy / px;
        boxes.push({ own: it, dot: true, b: [x - R + 1.5, y - R + 1.5, x + R - 1.5, y + R - 1.5] });
      }
    }
    const rank = it => it.id === '764' ? 2 : it.isLit ? 1 : 0;
    const order = worldLabelEls.slice().sort((p, q) => rank(q) - rank(p) || q.area - p.area);
    for (const it of order) {
      const fs = it.isLit ? LIT : DIM;
      const hw = (it.w1 || 4) * fs / 2 + GAP, hh = fs * 0.64;
      const x = it.cx / px, y = it.cy / px;
      const spots = it.isLit
        ? [[it.off[0], it.off[1] - 14], [0, -R - hh], [0, R + hh], [R + hw, 0], [-R - hw, 0],
           [R + hw, -hh], [-R - hw, -hh], [R + hw, hh], [-R - hw, hh]]
        : [[0, 0]];
      it.pos = null;
      if (it.isLit ? (it.sp || !spOnly) : (sc > 0.065 || it.area > 3500000)) {
        const on = inside([x, y, x, y], fr.map);   // จุดอยู่ในจอ = ชื่อควรเห็นเต็มคำ
        let top = null;                            // ที่ว่างแรกที่เห็นเต็มคำ ถ้าไม่มีเอาที่เห็นได้มากสุด
        for (let o of spots) {
          // ชื่อที่อยู่เหนือ/ใต้จุด เลื่อนเข้ามาให้พ้นขอบจอได้
          if (on && Math.abs(o[1]) > 13) o = [clamp(o[0], fr.map[0] + hw - x, fr.map[2] - hw - x), o[1]];
          const b = [x + o[0] - hw, y + o[1] - hh, x + o[0] + hw, y + o[1] + hh];
          if (!free(b, it)) continue;
          const s = on ? sight(b) : 2;
          if (!top || s > top.s) top = { o, b, s };
          if (s === 2) break;
        }
        // เห็นทั้งโลกอยู่ ชื่อที่เห็นได้แค่ครึ่งคำให้ซ่อนไว้ก่อน ซูมเข้าแล้วกลับมาเอง
        if (top && (top.s || !fr.whole)) { it.pos = top.o; boxes.push({ own: null, b: top.b }); }
        // ไทยต้องมีชื่อเสมอ: ถ้าไม่มีที่ว่างจริง ๆ ยอมทับจุดของเพื่อนบ้าน (แต่ไม่ทับชื่อ)
        if (!it.pos && it.id === '764') {
          let best = null, least = Infinity;
          for (const o of spots) {
            const b = [x + o[0] - hw, y + o[1] - hh, x + o[0] + hw, y + o[1] + hh];
            if (!free(b, it, true)) continue;
            const hits = boxes.filter(k => k.dot && k.own !== it && hit(b, k.b)).length + (on ? 2 - sight(b) : 0) * 99;
            if (hits < least) { least = hits; best = { o, b }; }
          }
          if (best) {
            it.pos = best.o; boxes.push({ own: null, b: best.b });
            if (it.el.nextSibling) it.el.parentNode.appendChild(it.el);   // วาดบนสุด จุดเพื่อนบ้านจะได้ไม่บังตัวหนังสือ
          }
        }
      }
      it.txt.style.display = it.pos ? '' : 'none';
    }
  }

  function updateWorldLabels(sc, force) {
    if (!worldLabelEls.length) return;
    const r = E.svg.getBoundingClientRect();
    const rs = (r.width && r.height) ? (Math.min(r.width / E.M.width, r.height / E.M.height) || 1) : 1;
    const px = 1 / (Math.max(sc, 0.01) * rs);
    if (RGM) RGM.onScale(sc, E);
    if (SPC) SPC.onScale(sc, E);
    // ระหว่างซูมจัดตำแหน่งใหม่เมื่อขนาดเปลี่ยนเกิน 6% เท่านั้น ชื่อจะได้ไม่กระโดดทุกเฟรม
    if (force || !lastWlPx || Math.abs(px / lastWlPx - 1) > 0.06) {
      lastWlPx = px;
      if (force || !floats.length) floats = [...document.querySelectorAll(FLOATS)];
      layoutWorldLabels(sc, px);
    }
    for (const item of worldLabelEls) {
      if (item.sp) SPC.movePin(item, px);
      else if (item.isLit) item.dot.setAttribute('r', 5.5 * px);
      if (!item.pos) continue;
      const fs = (item.isLit ? 13.5 : 10.5) * px;
      item.txt.setAttribute('font-size', fs);
      item.txt.setAttribute('stroke-width', fs * (item.isLit ? 0.24 : 0.22));
      item.txt.setAttribute('x', item.cx + item.pos[0] * px);
      item.txt.setAttribute('y', item.cy + item.pos[1] * px);
    }
  }

  function applyGovModeStyles() {
    const isGov = mode === 'world' && worldViewMode === 'gov';
    const isTo = mode === 'world' && worldViewMode === 'turnout';
    document.body.classList.toggle('world-gov-mode', isGov);
    document.body.classList.toggle('world-turnout-mode', isTo);
    const spOnly = !!SPC && mode === 'world' && worldFilter === 'special';
    if (document.body.classList.contains('world-sp-focus') !== spOnly) {
      document.body.classList.toggle('world-sp-focus', spOnly);
      updateWorldLabels(E.getView().scale, true);   // กลุ่มนี้ได้ที่วางชื่อก่อนเพื่อน
    }
    const thP = worldPathMap['764'];
    // หน้าแผนที่โลกและหน้าประเทศอื่น = ปิดแผนที่รายจังหวัดของไทย เหลือรูปประเทศทั้งผืนเหมือนเพื่อนบ้าน (คู่กับ path.pv ใน world.css)
    if (thP) thP.classList.toggle('wc-covered', mode === 'th');
    Object.values(worldPathMap).forEach(p => {
      if (!isGov || !activeGovFilter) p.classList.remove('wc-gov-dim');
      else p.classList.toggle('wc-gov-dim', p.dataset.gov !== activeGovFilter);
      if (!isTo || !activeTurnoutFilter) p.classList.remove('wc-to-dim');
      else p.classList.toggle('wc-to-dim', p.dataset.to !== activeTurnoutFilter);
    });
  }

  function setBodyMode(next) {
    mode = next;
    document.body.classList.toggle('world-mode', next !== 'th');
    document.body.classList.toggle('world-overview-mode', next === 'world');
    document.body.classList.toggle('world-country-mode', next === 'country');
    document.body.dataset.regime = (next === 'country' && REG[activeCode] && REG[activeCode].regime) || '';
    applyGovModeStyles();
    if (zworldBtn) {
      zworldBtn.classList.toggle('on', next === 'world');
      zworldBtn.title = next === 'world'
        ? (EN ? 'Back to Thailand' : 'กลับไปประเทศไทย')
        : (EN ? 'World Election Map' : 'ดูแผนที่โลก (ทุกประเทศ)');
    }
    syncMkToggle();
  }

  // ประเทศที่ใช้ชื่อเขตแทนเลข: คำและตัวอักษรบนปุ่มซ่อน/แสดงหมุดต้องตรงกับที่เห็น ออกจากประเทศนั้นแล้วคืนค่าเดิม
  function labelMkToggle(mkBtn) {
    const on = mode === 'country' && usesNamePins(), num = mkBtn.querySelector('.num');
    if (on === ('wTitle' in mkBtn.dataset)) return;
    if (on) {
      mkBtn.dataset.wTitle = mkBtn.title;
      mkBtn.dataset.wAria = mkBtn.getAttribute('aria-label') || '';
    }
    const lab = EN ? 'Hide/Show Constituency Names' : 'ซ่อน/แสดงชื่อเขต';
    mkBtn.title = on ? lab : mkBtn.dataset.wTitle;
    mkBtn.setAttribute('aria-label', on ? lab : mkBtn.dataset.wAria);
    if (num) num.textContent = on ? 'A' : '1';
    if (!on) { delete mkBtn.dataset.wTitle; delete mkBtn.dataset.wAria; }
  }

  function syncMkToggle() {
    const mkBtn = document.getElementById('mktoggle');
    if (!mkBtn) return;
    labelMkToggle(mkBtn);
    if (mode === 'th') {
      if ('wHide' in mkBtn.dataset) {
        mkBtn.style.display = mkBtn.dataset.wHide;
        delete mkBtn.dataset.wHide;
      }
      return;
    }
    if (!('wHide' in mkBtn.dataset)) mkBtn.dataset.wHide = mkBtn.style.display || '';
    const hasDist = mode === 'country' && !!(curData && curData.districts && curData.districts.length);
    mkBtn.style.display = hasDist ? '' : 'none';
    wcMkG.style.display = (hasDist && !mkBtn.classList.contains('off')) ? '' : 'none';
  }

  // ปุ่มลัดใต้ช่องค้นหา: ไทย + โลก + ประเทศที่ดูล่าสุด (จำใน localStorage) + ประเทศหลักคัดสรร (ไม่ยัดครบ 178 ปุ่ม)
  const RECENT_KEY = 'md-world-recent';
  const PINNED_QUICK = ['jp', 'us', 'gb', 'de', 'fr', 'kr', 'tw', 'sg', 'my', 'id', 'in', 'cn'];
  const QUICK_MAX = 10;
  function getRecentCodes() {
    try {
      const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(a) ? a.filter(c => REG[c] && !REG[c].native) : [];
    } catch (_) { return []; }
  }
  function rememberCountry(code) {
    if (!code || !REG[code] || REG[code].native) return;
    try {
      const next = [code, ...getRecentCodes().filter(c => c !== code)].slice(0, 4);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function renderQuickBar() {
    if (!wcQuick) return;
    const isW = mode === 'world';
    const picked = [];
    const pushCode = c => {
      if (c && REG[c] && !REG[c].native && !picked.includes(c) && picked.length < QUICK_MAX) picked.push(c);
    };
    if (mode === 'country' && activeCode) pushCode(activeCode);
    getRecentCodes().forEach(pushCode);
    PINNED_QUICK.forEach(pushCode);
    const others = picked.map(c => REG[c]);
    wcQuick.innerHTML =
      `<button type="button" class="wc-qbtn" data-go="th"><img src="${TH_FLAG_SVG}" alt="">${EN ? 'TH' : 'ไทย'}</button>` +
      `<button type="button" class="wc-qbtn${isW ? ' active' : ''}" data-go="world">${GLOBE_SVG}<span>${EN ? 'World' : 'โลก'}</span></button>` +
      others.map(r => {
        const on = mode === 'country' && activeCode === r.id;
        const lbl = EN ? (r.shortEn || r.nameEn) : (r.shortTh || r.nameTh);
        return `<button type="button" class="wc-qbtn${on ? ' active' : ''}" data-go="${r.id}" title="${esc(EN ? r.nameEn : r.nameTh)}">${r.flag ? `<img src="${r.flag}" alt="">` : ''}${esc(lbl)}</button>`;
      }).join('');
    wcQuick.querySelectorAll('.wc-qbtn').forEach(btn => {
      btn.onclick = () => {
        const g = btn.dataset.go;
        if (g === 'th') enterThailand(true);
        else if (g === 'world') enterWorldOverview(true);
        else if (REG[g]) enterCountry(g, null, true);
      };
    });
    const act = wcQuick.querySelector('.wc-qbtn.active');
    if (act && act.scrollIntoView) act.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }

  function enterThailand(animate) {
    clearPing();
    clearCountryLayer();
    activeCode = null;
    activeYear = null;
    activeRegion = null;
    setBodyMode('th');
    if (E.search) {
      E.search.value = '';
      E.search.placeholder = savedThPh;
    }
    E.tip.classList.remove('on');
    updateUrl(null, null);
    if (animate) {
      markTransition(780);
      E.flyTo(1, 0, 0, 780);
    }
    E.expandSheet(false);
  }

  function enterWorldOverview(animate) {
    if (!worldLoaded) {
      initWorldLayer().then(() => enterWorldOverview(animate));
      return;
    }
    clearCountryLayer();
    activeCode = null;
    activeYear = null;
    activeRegion = null;
    if (mode === 'th' && E.search) savedThPh = E.search.placeholder;
    setBodyMode('world');

    activeProfileId = null;
    const unTotal = worldGeo ? worldGeo.countries.filter(c => c.un).length : 195;
    const litCount = Object.values(REG).length;
    const profCount = Object.keys(window.EWORLD_PROFILES || {}).length;
    wcBrand.innerHTML =
      `<div class="wc-globe-ico">${GLOBE_SVG}</div>` +
      `<div class="bt">${EN ? 'World Election Atlas' : 'แผนที่เลือกตั้งโลก'}<small>${EN
        ? `${unTotal}/${unTotal} UN Gov Systems · ${litCount} subnational maps`
        : `ระบบการปกครองครบ ${unTotal}/${unTotal} ประเทศ · แผนที่รายรัฐ ${litCount}`}</small></div>` +
      `<span class="wc-pill-tag">${EN ? `${unTotal}/${unTotal} UN` : `ครบ ${unTotal}`}</span>`;

    renderQuickBar();
    if (E.search) {
      E.search.value = '';
      E.search.placeholder = EN ? 'Search any country (e.g. Japan, Thailand, USA)...' : 'ค้นหาประเทศบนแผนที่โลก (เช่น ญี่ปุ่น, ไทย, สหรัฐ)...';
    }
    renderWorldPanel('');
    updateUrl('world', null);

    if (animate && worldGeo) {
      const targetBB = (CONT_META[worldFilter] && CONT_META[worldFilter].bbox) || worldGeo.bounds;
      flyToBBox(targetBB, E.isMobile() ? 0.90 : 0.92, 850);
    }
    E.expandSheet(false);
  }

  function renderProfileCard(wid) {
    const c = worldCountryById[wid];
    const prof = (window.EWORLD_PROFILES || {})[wid];
    const GOVS = window.EWORLD_GOV_TYPES || {};
    if (!c || !prof) return;
    activeProfileId = wid;
    const gov = GOVS[prof.gov] || { th: prof.gov, shortTh: prof.gov, en: prof.gov, color: '#64748B' };
    const lit = (typeof prof.hasMap === 'string' && REG[prof.hasMap]) || litByWorldId[wid] || null;
    const flagSrc = c.id === '764' ? TH_FLAG_SVG : (prof.flag || (lit && lit.flag) || '');
    const title = EN ? enOf(c) : c.th;
    const sub = EN ? prof.subEn : `${enOf(c)} · ${prof.subTh}`;
    // การ์ดละเอียด: ใช้ไฟล์เฉพาะ (prof.detail) ถ้ามี หรือสร้างอัตโนมัติจากผลเลือกตั้ง/ระบอบของประเทศนั้น (ครบทั้ง 179 ประเทศที่มีแผนที่)
    const det = !!prof.detail;
    const autoDet = !det && !!lit;
    const hasRich = det || autoDet;
    const spc = !!SPC && SPC.has(wid);
    const field = k => { const t = esc(profTx(prof, k)).split('\n'); return t[0] + (t[1] ? `<small>${t[1]}</small>` : ''); };
    const ctaTx = prof.mapTh ? `${EN ? prof.mapEn : prof.mapTh} →`
      : lit ? (EN ? `Open ${lit.nameEn} Province Election Map →` : `เปิดแผนที่ผลเลือกตั้งรายจังหวัด (${lit.nameTh}) →`) : '';
    const ctaHTML = lit ? `<button type="button" class="wc-profcta" id="wcProfOpenMap"${hasRich ? ' style="margin-top:12px"' : ''}>${ctaTx}</button>` : '';

    wcScroll.innerHTML =
      `<div class="dback" id="wcProfBack">‹ ${EN ? 'Back to country list' : 'กลับไปรายชื่อประเทศ'}</div>` +
      `<div class="wc-profcard" style="--gov-c:${gov.color}">
        <div class="wc-profbanner"><span>${esc(EN ? gov.en : gov.th)}</span></div>
        <div class="wc-profhead">
          ${flagSrc ? `<img src="${flagSrc}" alt="">` : ''}
          <div class="ptit">${esc(title)}<small>${esc(sub)}</small></div>
        </div>
        ${window.EWORLD_MEDIA ? window.EWORLD_MEDIA.leaderCardHTML(wid, EN) : ''}
        ${spc ? SPC.statusHTML(wid) : ''}
        ${hasRich ? ctaHTML + `<div class="wcd-links" id="wcdLinks"${det ? ' style="min-height:50px"' : ''}></div>` : ''}
        <div class="wc-profgrid">
          <div class="wc-profi"><label>${EN ? 'Constitutional System' : 'รูปแบบการปกครอง'}</label>${field('govDetailTh')}</div>
          <div class="wc-profi"><label>${EN ? 'Head of State' : 'ประมุขแห่งรัฐ'}</label>${field('headState')}</div>
          <div class="wc-profi"><label>${EN ? 'Head of Government' : 'ผู้นำรัฐบาล'}</label>${field('headGov')}</div>
          <div class="wc-profi"><label>${EN ? 'Ruling Party / Bloc' : 'พรรค / กลุ่มผู้ปกครอง'}</label>${field('ruling')}</div>
          <div class="wc-profi"><label>${EN ? 'Legislature' : 'โครงสร้างรัฐสภา'}</label>${field('legislature')}</div>
          <div class="wc-profi"><label>${EN ? 'Latest Election' : 'การเลือกตั้งล่าสุด'}</label>${field('lastElection')}</div>
        </div>
        <div class="wc-profsum">${field('summary')}</div>
        ${worldAiBarHTML('prof', { wid })}
        ${spc ? SPC.moreHTML(wid) : ''}
        ${hasRich ? '<div id="wcdBody"></div>' : ctaHTML}
      </div>`;

    const back = document.getElementById('wcProfBack');
    if (back) back.onclick = () => { activeProfileId = null; clearPing(); renderWorldPanel(E.search ? E.search.value : ''); };
    const cta = document.getElementById('wcProfOpenMap');
    if (cta && lit) cta.onclick = () => {
      if (!lit.native) enterCountry(lit.id, null, true);
      // การ์ดไทยเป็นผลของปี mapYear: หน้าเปิดค้างอยู่ปีอื่นหรือแท็บท้องถิ่น → เปิดแผนที่ของปีเดียวกับการ์ด
      else if (prof.mapYear && (String(window.EYID) !== prof.mapYear || (window.ELLOCAL && window.ELLOCAL.active))) location.href = `index.html?y=${prof.mapYear}&mode=mp`;
      else enterThailand(true);
    };
    wcScroll.scrollTop = 0;
    if (det) mountDetail(wid, prof);
    else if (autoDet) mountAutoDetail(wid, lit, prof);
  }

  /* ส่วนละเอียดของการ์ด: โหลดตอนเปิดการ์ดเท่านั้น · โหลดไม่ได้ = เหลือการ์ดสั้นที่วาดไว้แล้ว */
  function mountDetail(wid, prof) {
    // เปิดการ์ดประเทศอื่นไปแล้วระหว่างรอโหลด = ไม่แตะอะไร
    const part = id => (activeProfileId === wid ? document.getElementById(id) : null);
    Promise.all([loadScript('world/detail/card.js'), loadScript(prof.detail)])
      .then(() => window.EWORLD_CARD.load(wid))
      .then(d => { if (part('wcdBody')) window.EWORLD_CARD.mount(d, part('wcdLinks'), part('wcdBody')); })
      .catch(err => {
        const links = part('wcdLinks');
        if (links) links.remove();
        console.warn('[world-engine] detail card skipped:', err);
      });
  }

  /* การ์ดละเอียดอัตโนมัติสำหรับทุกประเทศที่มีผลเลือกตั้ง/ระบอบ (ไม่ต้องสร้างไฟล์แยกทีละประเทศ) */
  function mountAutoDetail(wid, lit, prof) {
    const part = id => (activeProfileId === wid ? document.getElementById(id) : null);
    const jobs = [loadScript('world/detail/card.js')];
    const key = lit.id + '-' + lit.defaultYear;
    if (!lit.regime && !(window.EWORLD_DATA && window.EWORLD_DATA[key])) jobs.push(loadScript(lit.dataSrc(lit.defaultYear)));
    Promise.all(jobs)
      .then(() => window.EWORLD_CARD && window.EWORLD_CARD.ensureCss ? window.EWORLD_CARD.ensureCss() : null)
      .then(() => {
        if (!part('wcdBody') || !window.EWORLD_CARD) return;
        const d = lit.regime
          ? window.EWORLD_CARD.fromRegime(wid, lit, prof)
          : (window.EWORLD_DATA && window.EWORLD_DATA[key] ? window.EWORLD_CARD.fromElectionData(wid, lit, window.EWORLD_DATA[key], prof) : null);
        if (d) window.EWORLD_CARD.mount(d, part('wcdLinks'), part('wcdBody'));
        else { const lk = part('wcdLinks'); if (lk) lk.remove(); }
      })
      .catch(err => {
        const lk = part('wcdLinks');
        if (lk) lk.remove();
        console.warn('[world-engine] auto detail skipped:', err);
      });
  }

  /* เปิดการ์ดของประเทศ: บินไปที่ประเทศนั้น + กางแผ่นข้อมูลบนมือถือ */
  function openProfile(wid) {
    const c = worldCountryById[wid];
    if (!c) return;
    if (mode !== 'world') enterWorldOverview(false);
    pingCountry(wid);
    flyToBBox(c.bb, 0.45, 720);
    renderProfileCard(wid);
    if (E.isMobile()) E.expandSheet(true);
  }

  /* แตะประเทศที่มีแผนที่รายจังหวัด: มีการ์ดละเอียด = เปิดการ์ดก่อน แล้วค่อยกดปุ่มเข้าแผนที่ · ไม่มี = เข้าแผนที่เลยแบบเดิม */
  function openCountry(code) {
    const r = REG[code];
    const p = r && (window.EWORLD_PROFILES || {})[r.worldId];
    if (p && p.detail && !(r.native && mode === 'th')) openProfile(r.worldId);
    else enterCountry(code, null, true);   // ไทย (native) → enterThailand อยู่ข้างในแล้ว
  }

  function renderWorldPanel(q) {
    applyGovModeStyles();
    const query = (q || '').trim().toLowerCase();
    const PROFS = window.EWORLD_PROFILES || {};
    const GOVS = window.EWORLD_GOV_TYPES || {};
    const litEntries = Object.values(REG).filter(r => !r.regime);
    const rgEntries = Object.values(REG).filter(r => r.regime);
    const mapTotal = litEntries.length + rgEntries.length;
    const allCountries = (worldGeo ? worldGeo.countries : []).slice();
    const unTotal = allCountries.filter(c => c.un).length || 195;
    const asiaAll = allCountries.filter(c => c.asia);

    // 1) จัดกลุ่มประเทศตามทวีป
    const contBuckets = { asia: [], europe: [], americas: [], africa: [], oceania: [] };
    allCountries.forEach(c => {
      const p = PROFS[c.id];
      const ct = getCont(c, p);
      if (ct && contBuckets[ct]) contBuckets[ct].push(c);
    });
    const profiledAll = allCountries.filter(c => PROFS[c.id]);
    const territories = allCountries.filter(c => !PROFS[c.id]);

    // 2) LegendBar: โหมดระบบการปกครอง แสดงเลเจนด์ทุกระบอบพร้อมจำนวนตามทวีปที่เลือก
    const spAll = SPC ? profiledAll.filter(c => SPC.has(c.id)) : [];
    const scopeList = CONT_META[worldFilter] ? contBuckets[worldFilter] : worldFilter === 'special' ? spAll : profiledAll;
    const STATS = window.EWORLD_STATS || {};
    if (worldViewMode === 'turnout') {
      const tCounts = {};
      scopeList.forEach(c => {
        const s = STATS[c.id];
        const tr = s && s.t != null ? turnoutTierOf(s.t) : null;
        if (tr) tCounts[tr.k] = (tCounts[tr.k] || 0) + 1;
      });
      wcLegend.innerHTML = TURNOUT_TIERS
        .filter(tr => tCounts[tr.k] > 0)
        .map(tr =>
          `<span class="li gov-f${activeTurnoutFilter === tr.k ? ' on' : ''}" data-to="${tr.k}"><span class="sw" style="background:${tr.color}"></span>${esc(EN ? tr.en : tr.th)}<b>${tCounts[tr.k]}</b></span>`
        ).join('');
      wcLegend.querySelectorAll('.li.gov-f[data-to]').forEach(el => {
        el.onclick = () => {
          activeTurnoutFilter = (activeTurnoutFilter === el.dataset.to) ? null : el.dataset.to;
          renderWorldPanel(E.search ? E.search.value : '');
        };
      });
    } else if (worldViewMode === 'gov') {
      const counts = {};
      scopeList.forEach(c => {
        const p = PROFS[c.id];
        if (p) counts[p.gov] = (counts[p.gov] || 0) + 1;
      });
      wcLegend.innerHTML = Object.entries(GOVS)
        .filter(([k]) => counts[k] > 0)
        .map(([k, g]) =>
          `<span class="li gov-f${activeGovFilter === k ? ' on' : ''}" data-gov="${k}" title="${esc(g.th)}"><span class="sw" style="background:${g.color}"></span>${esc(EN ? g.en : g.shortTh)}<b>${counts[k]}</b></span>`
        ).join('');
      wcLegend.querySelectorAll('.li.gov-f').forEach(el => {
        el.onclick = () => {
          activeGovFilter = (activeGovFilter === el.dataset.gov) ? null : el.dataset.gov;
          renderWorldPanel(E.search ? E.search.value : '');
        };
      });
    } else {
      const plainUn = profiledAll.filter(c => c.un && !litByWorldId[c.id] && !spAll.includes(c));
      const terrProfiled = profiledAll.filter(c => !c.un && !litByWorldId[c.id] && !spAll.includes(c));
      wcLegend.innerHTML =
        `<span class="li"><span class="sw" style="background:#E63946"></span>${EN ? `Election maps (${litEntries.length})` : `แผนที่ผลเลือกตั้ง (${litEntries.length})`}</span>` +
        (RGM ? RGM.legendHTML(rgEntries) : '') +
        (SPC ? SPC.legendHTML() : '') +
        (plainUn.length ? `<span class="li"><span class="sw" style="background:#1F4B6E"></span>${EN ? `Gov Profiles (${plainUn.length})` : `ระบบปกครอง (${plainUn.length})`}</span>` : '') +
        (terrProfiled.length ? `<span class="li"><span class="sw" style="background:#5c7686"></span>${EN ? `Territories & non-UN (${terrProfiled.length})` : `ดินแดน/นอก UN (${terrProfiled.length})`}</span>` : '') +
        (territories.length ? `<span class="li"><span class="sw" style="background:#5c7686;opacity:.45"></span>${EN ? `Other territories (${territories.length})` : `ดินแดนอื่น (${territories.length})`}</span>` : '');
    }

    if (activeProfileId && !query) {
      renderProfileCard(activeProfileId);
      return;
    }

    // 3) สวิตช์โหมด + แถบกรอง 5 ทวีปครบโลก
    let html =
      `<div class="wc-viewseg">
        <button type="button" class="${worldViewMode === 'election' ? 'on' : ''}" data-vm="election">${EN ? 'Elections' : 'ผลเลือกตั้ง'}</button>
        <button type="button" class="${worldViewMode === 'gov' ? 'on' : ''}" data-vm="gov">${EN ? 'Gov Systems' : 'ระบอบปกครอง'}</button>
        <button type="button" class="${worldViewMode === 'turnout' ? 'on' : ''}" data-vm="turnout">${EN ? 'Turnout' : 'ผู้มาใช้สิทธิ'}</button>
      </div>
      <div class="wc-filterbar">
        <button type="button" class="wc-fchip${worldFilter === 'all' ? ' on' : ''}" data-wf="all">${EN ? `All (${profiledAll.length})` : `ทั้งโลก (${profiledAll.length})`}</button>
        <button type="button" class="wc-fchip${worldFilter === 'maps' ? ' on' : ''}" data-wf="maps">${EN ? `Maps (${mapTotal})` : `รายจังหวัด (${mapTotal})`}</button>
        ${spAll.length ? `<button type="button" class="wc-fchip${worldFilter === 'special' ? ' on' : ''}" data-wf="special">${SPC.chip()}</button>` : ''}
        ${CONT_ORDER.map(ct => `<button type="button" class="wc-fchip${worldFilter === ct ? ' on' : ''}" data-wf="${ct}">${EN ? CONT_META[ct].en : CONT_META[ct].th} (${contBuckets[ct].length})</button>`).join('')}
      </div>`;

    const matchQ = c => {
      if (!query) return true;
      const p = PROFS[c.id];
      const g = p && GOVS[p.gov];
      const ct = getCont(c, p);
      return c.th.toLowerCase().includes(query) ||
        c.en.toLowerCase().includes(query) ||
        enOf(c).toLowerCase().includes(query) ||
        (c.iso2 && c.iso2.includes(query)) ||
        (ct && (CONT_META[ct].th.toLowerCase().includes(query) || CONT_META[ct].en.toLowerCase().includes(query))) ||
        (p && (p.subTh.toLowerCase().includes(query) || p.subEn.toLowerCase().includes(query) || p.headState.toLowerCase().includes(query) || p.headGov.toLowerCase().includes(query) || p.ruling.toLowerCase().includes(query) ||
          [p.headStateEn, p.headGovEn, p.rulingEn].some(v => v && v.toLowerCase().includes(query)))) ||
        (g && (g.th.toLowerCase().includes(query) || g.en.toLowerCase().includes(query))) ||
        (!!SPC && SPC.match(c.id, query));
    };

    const govRowHTML = c => {
      const p = PROFS[c.id];
      const g = GOVS[p.gov] || { shortTh: '', en: '', color: '#64748B' };
      const hasM = !!p.hasMap;
      const nm = EN ? enOf(c) : c.th;
      const spc = !!SPC && SPC.has(c.id);
      const tag = hasM ? (EN ? 'Map' : 'รายจังหวัด')
        : spc ? SPC.tag(c.id)
        : (p.territory && worldViewMode !== 'gov') ? (EN ? (p.tagEn || 'Territory') : (p.tagTh || 'ดินแดน'))
        : (EN ? g.en.split(' ')[0] : g.shortTh);
      return `<div class="wc-gov-row" data-wid="${esc(c.id)}">
        ${spc && worldViewMode !== 'gov' ? SPC.icon(c.id) : `<span class="gdot" style="background:${g.color}"></span>`}
        <span class="gnm">${esc(nm)}<small>${esc(EN ? g.en : g.shortTh)} · ${keepWords(leaderTx(p))}</small></span>
        <span class="gtag${hasM ? ' map' : ''}">${esc(tag)}</span>
      </div>`;
    };

    const litCardHTML = r => {
      const flagSrc = r.native ? TH_FLAG_SVG : (r.flag || '');
      const title = EN ? r.nameEn : r.nameTh;
      const badge = EN ? r.badgeEn : r.badgeTh;
      const sub = EN ? r.headlineEn : r.headlineTh;
      return `<div class="wc-lit-card" data-code="${r.id}" style="--wc-c:${r.accent || '#0089A9'}">
        ${flagSrc ? `<img class="wc-lit-flag" src="${flagSrc}" alt="">` : ''}
        <div class="wc-lit-info">
          <div class="wc-lit-top"><span class="wc-lit-name">${esc(title)}</span><span class="wc-lit-badge">${esc(badge)}</span></div>
          <div class="wc-lit-sub">${esc(sub)}</div>
        </div>
        ${ARR_SVG}
      </div>`;
    };

    const rgListHTML = list => (list.length ? `<div class="list-head">${RGM.listHead()} <span class="cnt">${list.length}</span></div>` + list.map(litCardHTML).join('') : '');

    const spListHTML = () => (SPC ? SPC.groups() : []).map(grp => {
      const list = spAll.filter(c => grp.ids.includes(c.id) && !(worldViewMode === 'gov' && activeGovFilter && PROFS[c.id].gov !== activeGovFilter))
        .sort((a, b) => (EN ? a.en.localeCompare(b.en) : a.th.localeCompare(b.th, 'th')));
      return list.length ? `<div class="list-head">${esc(grp.title)} <span class="cnt">${list.length}</span></div>` + list.map(govRowHTML).join('') : '';
    }).join('');

    if (worldViewMode === 'turnout') {
      const allRanked = allCountries
        .filter(c => STATS[c.id] && STATS[c.id].t != null)
        .sort((a, b) => STATS[b.id].t - STATS[a.id].t);
      const rankOf = {};
      allRanked.forEach((c, i) => { rankOf[c.id] = i + 1; });
      const avg = allRanked.length ? (allRanked.reduce((s, c) => s + STATS[c.id].t, 0) / allRanked.length).toFixed(1) : '–';
      const thRank = rankOf['764'] || '–';
      const scoped = (CONT_META[worldFilter] ? contBuckets[worldFilter] : allCountries)
        .filter(c => {
          const s = STATS[c.id];
          if (!s || s.t == null) return false;
          if (!matchQ(c)) return false;
          if (activeTurnoutFilter && (turnoutTierOf(s.t) || {}).k !== activeTurnoutFilter) return false;
          return true;
        })
        .sort((a, b) => turnoutSortAsc ? (STATS[a.id].t - STATS[b.id].t) : (STATS[b.id].t - STATS[a.id].t));
      html += `<div class="wc-tobox">
        <div class="wc-tobox-top">
          <h4>${EN ? `Global Turnout (${allRanked.length} countries)` : `อัตราผู้มาใช้สิทธิ (${allRanked.length} ประเทศ)`}</h4>
          <button type="button" class="wc-tosort" id="wcToSort">${turnoutSortAsc ? (EN ? 'Low → High ↑' : 'ต่ำ → สูง ↑') : (EN ? 'High → Low ↓' : 'สูง → ต่ำ ↓')}</button>
        </div>
        <div class="wc-tokpis">
          <div class="wc-tokpi"><span>${EN ? 'Global average' : 'ค่าเฉลี่ยทั่วโลก'}</span><b>${avg}%</b></div>
          <div class="wc-tokpi th"><span>${EN ? 'Thailand (2026)' : 'ไทย (เลือกตั้ง 2569)'}</span><b>71.42% · #${thRank}/${allRanked.length}</b></div>
        </div>
      </div>`;
      if (!scoped.length) {
        html += `<div class="empty">${EN ? 'No countries match this turnout filter' : 'ไม่พบประเทศที่ตรงช่วงผู้มาใช้สิทธิที่เลือก'}</div>`;
      } else {
        html += scoped.map(c => {
          const s = STATS[c.id], tr = turnoutTierOf(s.t), isTh = c.id === '764';
          return `<div class="wc-torow${isTh ? ' is-th' : ''}" data-wid="${esc(c.id)}">
            <span class="wc-torank">#${rankOf[c.id]}</span>
            <div class="wc-toinfo">
              <div class="wc-totop">
                <span class="wc-tonm">${esc(EN ? enOf(c) : c.th)}<small>${esc(s.y)}</small></span>
                <span class="wc-toval" style="color:${tr.color}">${s.t}%</span>
              </div>
              <div class="wc-tobar"><i style="width:${clamp(s.t, 0, 100)}%;background:${tr.color}"></i></div>
            </div>
          </div>`;
        }).join('');
      }
    } else if (worldFilter === 'special' && !query) {
      html += spListHTML() || `<div class="empty">${EN ? 'No matching countries' : 'ไม่พบประเทศที่ตรงเงื่อนไข'}</div>`;
    } else if (worldFilter === 'maps' && !query) {
      html += `<div class="list-head">${EN ? 'Detailed Province/State Maps' : 'แผนที่ผลเลือกตั้งรายจังหวัด/รัฐ'} <span class="cnt">${litEntries.length} ${EN ? 'live' : 'ประเทศ'}</span></div>`;
      html += litEntries.map(litCardHTML).join('') + rgListHTML(rgEntries);
    } else if (CONT_META[worldFilter] && !query) {
      // จัดกลุ่มตามอนุภูมิภาคของทวีปนั้นๆ
      const cm = CONT_META[worldFilter];
      const groups = {};
      contBuckets[worldFilter].forEach(c => {
        const p = PROFS[c.id];
        if (!p) return;
        if (worldViewMode === 'gov' && activeGovFilter && p.gov !== activeGovFilter) return;
        (groups[p.subTh] = groups[p.subTh] || []).push(c);
      });
      const keys = cm.subOrder.concat(Object.keys(groups).filter(k => !cm.subOrder.includes(k)));
      let any = false;
      keys.forEach(subKey => {
        const list = (groups[subKey] || []).sort((a, b) => (EN ? a.en.localeCompare(b.en) : a.th.localeCompare(b.th, 'th')));
        if (!list.length) return;
        any = true;
        const headLbl = EN ? (PROFS[list[0].id].subEn || subKey) : subKey;
        html += `<div class="list-head">${esc(headLbl)} <span class="cnt">${list.length}</span></div>`;
        html += list.map(govRowHTML).join('');
      });
      if (!any) html += `<div class="empty">${EN ? 'No countries match this governance filter' : 'ไม่มีประเทศในทวีปนี้ที่ใช้ระบอบการปกครองที่เลือก'}</div>`;
    } else if (!query) {
      // โหมดทั้งโลก 195/195 ประเทศ (ไม่ค้นหา): โชว์แผนที่รายรัฐ (ในโหมดผลเลือกตั้ง) + จัดกลุ่มครบ 5 ทวีป!
      if (worldViewMode === 'election') {
        html += `<div class="list-head">${EN ? 'Province/State Election Maps' : 'เปิดไฟแผนที่เลือกตั้งรายจังหวัด'} <span class="cnt">${litEntries.length}</span></div>`;
        html += litEntries.map(litCardHTML).join('') + rgListHTML(rgEntries) + spListHTML();
      }
      let any = false;
      CONT_ORDER.forEach(ct => {
        const list = contBuckets[ct].filter(c => {
          const p = PROFS[c.id];
          if (!p) return false;
          if (worldViewMode === 'gov' && activeGovFilter && p.gov !== activeGovFilter) return false;
          return true;
        }).sort((a, b) => (EN ? a.en.localeCompare(b.en) : a.th.localeCompare(b.th, 'th')));
        if (!list.length) return;
        any = true;
        html += `<div class="list-head">${esc(EN ? CONT_META[ct].en : CONT_META[ct].th)} <span class="cnt">${list.length}</span></div>`;
        html += list.map(govRowHTML).join('');
      });
      if (!any) html += `<div class="empty">${EN ? 'No matching countries' : 'ไม่พบประเทศที่ตรงเงื่อนไข'}</div>`;
    } else {
      // กำลังพิมพ์ค้นหาทั่วโลกทั้ง 195 ประเทศ + ผู้นำ + พรรค + ระบอบการปกครอง
      const filtered = allCountries.filter(c => {
        if (!matchQ(c)) return false;
        if (worldViewMode === 'gov' && activeGovFilter) {
          const p = PROFS[c.id];
          return p && p.gov === activeGovFilter;
        }
        return true;
      });
      const litIds = new Set(Object.keys(litByWorldId));
      const inHits = r => {
        const c = worldCountryById[r.worldId];
        return c && filtered.includes(c);
      };
      const litList = litEntries.filter(inHits), rgList = rgEntries.filter(inHits);
      const profOnly = filtered.filter(c => !litIds.has(c.id) && PROFS[c.id])
        .sort((a, b) => (EN ? a.en.localeCompare(b.en) : a.th.localeCompare(b.th, 'th')));
      const unprof = filtered.filter(c => !litIds.has(c.id) && !PROFS[c.id])
        .sort((a, b) => (EN ? a.en.localeCompare(b.en) : a.th.localeCompare(b.th, 'th')));

      if (litList.length) {
        html += `<div class="list-head">${EN ? 'Province/State Election Maps' : 'มีแผนที่เลือกตั้งรายจังหวัด'} <span class="cnt">${litList.length}</span></div>`;
        html += litList.map(litCardHTML).join('');
      }
      html += rgListHTML(rgList);
      if (profOnly.length) {
        html += `<div class="list-head">${EN ? 'World Governance Profiles' : 'ข้อมูลระบบการปกครองทั่วโลก'} <span class="cnt">${profOnly.length}</span></div>`;
        html += profOnly.map(govRowHTML).join('');
      }
      if (unprof.length) {
        html += `<div class="list-head">${EN ? 'Non-UN Territories' : 'ดินแดน / เขตปกครองพิเศษ'} <span class="cnt">${unprof.length}</span></div>`;
        html += unprof.map(c => {
          const nm = EN ? c.en : c.th;
          const sub = (!EN && c.en && c.en !== c.th) ? `<small>${esc(c.en)}</small>` : '';
          return `<div class="wc-dim-row" data-wid="${esc(c.id)}">
            <span class="wc-dim-dot"></span>
            <span class="wc-dim-nm">${esc(nm)}${sub}</span>
            <span class="wc-dim-soon">${EN ? 'Territory' : 'ดินแดน'}</span>
          </div>`;
        }).join('');
      }
      if (!litList.length && !rgList.length && !profOnly.length && !unprof.length) {
        html += `<div class="empty">${EN ? 'No matching countries' : 'ไม่พบประเทศที่ตรงกับคำค้น'}</div>`;
      }
    }

    wcScroll.innerHTML = html;
    const extraTerr = profiledAll.filter(c => !c.un && c.id !== '158').length;
    wcFoot.innerHTML = EN
      ? `Complete World Governance Atlas: ${unTotal}/${unTotal} UN states + Taiwan${extraTerr ? ` & ${extraTerr} territories` : ''} (5 continents · Updated 2026–2027).`
      : `ฐานข้อมูลระบบการปกครองครบ ${unTotal}/${unTotal} ประเทศ UN + ไต้หวัน${extraTerr ? `และ ${extraTerr} ดินแดน` : ''} (ครบทั้ง 5 ทวีป · อัปเดต 2026–2027)`;

    // Bind segmented view toggle
    wcScroll.querySelectorAll('.wc-viewseg button').forEach(b => {
      b.onclick = () => {
        worldViewMode = b.dataset.vm;
        activeGovFilter = null;
        activeTurnoutFilter = null;
        activeProfileId = null;
        renderWorldPanel(E.search ? E.search.value : '');
      };
    });
    const toSortBtn = document.getElementById('wcToSort');
    if (toSortBtn) toSortBtn.onclick = () => { turnoutSortAsc = !turnoutSortAsc; renderWorldPanel(E.search ? E.search.value : ''); };
    wcScroll.querySelectorAll('.wc-torow').forEach(row => {
      row.onclick = () => {
        const wid = row.dataset.wid;
        const lit = litByWorldId[wid];
        if (lit) openCountry(lit.id);
        else openProfile(wid);
      };
      row.onmouseenter = () => { const el = worldPathMap[row.dataset.wid]; if (el) el.classList.add('wc-ping'); };
      row.onmouseleave = () => { const el = worldPathMap[row.dataset.wid]; if (el) el.classList.remove('wc-ping'); };
    });
    // Bind continent filter chips
    wcScroll.querySelectorAll('.wc-fchip').forEach(b => {
      b.onclick = () => {
        worldFilter = b.dataset.wf;
        activeProfileId = null;
        if (CONT_META[worldFilter]) flyToBBox(CONT_META[worldFilter].bbox, E.isMobile() ? 0.88 : 0.88, 780);
        else if ((worldFilter === 'all' || worldFilter === 'special') && worldGeo) flyToBBox(worldGeo.bounds, E.isMobile() ? 0.94 : 0.92, 780);
        renderWorldPanel(E.search ? E.search.value : '');
      };
    });

    wcScroll.querySelectorAll('.wc-lit-card').forEach(card => {
      card.onclick = () => {
        const code = card.dataset.code;
        if (worldViewMode === 'gov') {
          const r = REG[code];
          if (r) { pingCountry(r.worldId); flyToBBox(r.bbox, 0.55, 720); renderProfileCard(r.worldId); }
        } else {
          openCountry(code);
        }
      };
      card.onmouseenter = () => {
        const r = REG[card.dataset.code];
        const el = r && worldPathMap[r.worldId];
        if (el) el.classList.add('wc-ping');
      };
      card.onmouseleave = () => {
        const r = REG[card.dataset.code];
        const el = r && worldPathMap[r.worldId];
        if (el) el.classList.remove('wc-ping');
      };
    });

    wcScroll.querySelectorAll('.wc-gov-row').forEach(row => {
      row.onclick = () => {
        const wid = row.dataset.wid;
        const c = worldCountryById[wid];
        const p = PROFS[wid];
        if (!c || !p) return;
        const mapCode = (typeof p.hasMap === 'string' && REG[p.hasMap]) ? p.hasMap : (litByWorldId[wid] && litByWorldId[wid].id);
        if (worldViewMode === 'election' && mapCode) {
          openCountry(mapCode);
          return;
        }
        pingCountry(wid);
        flyToBBox(c.bb, 0.45, 720);
        renderProfileCard(wid);
        if (E.isMobile()) E.expandSheet(true);
      };
    });

    wcScroll.querySelectorAll('.wc-dim-row').forEach(row => {
      row.onclick = () => {
        const c = worldCountryById[row.dataset.wid];
        if (!c) return;
        pingCountry(c.id);
        flyToBBox(c.bb, 0.55, 750);
        if (E.isMobile()) E.expandSheet(false);
      };
    });
  }

  function clearPing() {
    if (pingEl) { pingEl.classList.remove('wc-ping'); pingEl = null; }
  }
  function pingCountry(wid) {
    clearPing();
    const el = worldPathMap[wid];
    if (el) { el.classList.add('wc-ping'); pingEl = el; }
  }

  function clearCountryLayer() {
    clearWcDistricts();
    clearWcAdm2();
    wcAdm2CountryOn = false;
    wcAdm2RegionPref = false;
    wcAdm2PendingFlashId = null;
    if (activeCode && REG[activeCode]) {
      const wp = worldPathMap[REG[activeCode].worldId];
      if (wp) wp.classList.remove('wc-covered');
    }
    E.wcG.textContent = '';
    E.wcLabelG.textContent = '';
    regionPathEls = {};
    regionLabelEls = [];
    curGeo = null;
    curData = null;
    lastWcLabelScale = -1;
    coalitionSet.clear();
    comparePrev = false;
    prevCompareData = null;
    E.wcG.classList.remove('wc-flip-mode');
  }

  function enterCountry(code, yearId, animate) {
    const entry = REG[code];
    if (!entry) return;
    if (entry.native) { enterThailand(animate); return; }

    if (!worldLoaded) {
      initWorldLayer().then(() => enterCountry(code, yearId, animate));
      return;
    }

    clearPing();
    if (mode === 'th' && E.search) savedThPh = E.search.placeholder;
    const yr = (yearId && entry.years.some(y => y.id === String(yearId))) ? String(yearId) : entry.defaultYear;
    const sameCountry = (mode === 'country' && activeCode === code && curGeo);

    // สลับประเทศตรง ๆ: คืนรูปประเทศเดิมบนแผนที่โลกก่อน (ต้องเรียกก่อนเปลี่ยน activeCode)
    if (!sameCountry) clearCountryLayer();
    activeCode = code;
    activeYear = yr;
    if (!sameCountry) activeRegion = null;
    coalitionSet.clear();
    comparePrev = false;
    prevCompareData = null;
    E.wcG.classList.remove('wc-flip-mode');
    rememberCountry(code);

    setBodyMode('country');
    renderCountryHeader(entry, yr);
    renderQuickBar();
    renderCountryYearMenu(entry, yr);
    updateUrl(code, yr);

    if (E.search) {
      E.search.value = '';
      E.search.placeholder = EN
        ? `Search ${entry.nameEn} ${(entry.regionUnitEn || 'regions').toLowerCase()}${entry.regime ? '' : ' or parties'}...`
        : entry.regime ? `ค้นหา${entry.regionUnitTh}ใน${entry.nameTh}...` : `ค้นหา${entry.regionUnitTh || 'พื้นที่'} ผู้สมัคร หรือพรรคใน${entry.nameTh}...`;
    }

    countryBaseScale = computeFit(entry.bbox, E.isMobile() ? 0.70 : 0.78).s;
    if (animate && !sameCountry) {
      flyToBBox(entry.bbox, E.isMobile() ? 0.70 : 0.78, 850);
    }

    if (!sameCountry) {
      wcScroll.innerHTML = `<div class="wc-loading">${entry.regime ? (EN ? 'Loading map…' : `กำลังโหลดแผนที่${entry.nameTh}…`) : EN ? 'Loading map & election data…' : `กำลังโหลดแผนที่และผลเลือกตั้ง${entry.nameTh}…`}</div>`;
      wcLegend.innerHTML = '';
    }

    const needGeo = !(window.EWORLD_COUNTRY_GEO && window.EWORLD_COUNTRY_GEO[code]);
    const dataKey = code + '-' + yr;
    const needData = !(window.EWORLD_DATA && window.EWORLD_DATA[dataKey]);

    Promise.all([
      needGeo ? loadScript(entry.geoSrc) : Promise.resolve(),
      needData ? loadScript(entry.dataSrc(yr)) : Promise.resolve()
    ]).then(() => {
      if (mode !== 'country' || activeCode !== code || activeYear !== yr) return;
      const geo = window.EWORLD_COUNTRY_GEO && window.EWORLD_COUNTRY_GEO[code];
      const data = window.EWORLD_DATA && window.EWORLD_DATA[dataKey];
      if (!geo || !data) throw new Error('Missing geo/data');

      curGeo = geo;
      curData = data;
      // บางชุดเก็บชื่ออังกฤษของพรรคไว้ใน nameEn ไม่ใช่ en: เติมให้ครบตรงนี้ที่เดียว (ชื่อบนหน้าอังกฤษและช่องค้นหาใช้ en)
      for (const m of Object.values(data.partyMeta || {})) m.en = m.en || m.nameEn || m.short;
      // การ์ดเขตเท่ากับที่นั่งครบทุกพื้นที่ = 1 เขต 1 ที่นั่ง · ไม่เท่า (เช่น อันดาลูเซียของสเปน 8 จังหวัด 60 ที่นั่ง) = แถวพื้นที่ต้องบอกเป็น "ที่นั่ง" ไม่ใช่ "เขต"
      if (data.oneSeat == null && data.districts && data.districts.length) {
        const n = {};
        for (const d of data.districts) n[d.region] = (n[d.region] || 0) + 1;
        data.oneSeat = Object.entries(data.regionStats).every(([id, st]) => st.seats == null || st.seats === (n[id] || 0));
      }
      for (const s of data.standings || []) if (s.total == null) s.total = s.seats;   // บางชุดตั้งชื่อช่องว่า seats

      const wp = worldPathMap[entry.worldId];
      if (wp) wp.classList.add('wc-covered');

      clearWcDistricts();
      clearWcAdm2();
      syncMkToggle();
      if (!sameCountry && geo.regions.length === 1 && !geo.sub && hasAdm2Index(code)) {
        wcAdm2CountryOn = true;
      }
      if (!sameCountry || !Object.keys(regionPathEls).length) {
        drawCountryGeo(entry, geo, data);
      } else {
        recolorCountryGeo(data);
      }
      renderCountryLegend(data);
      if (activeRegion) {
        const regObj = geo.regions.find(r => r.id === activeRegion);
        if (regObj) wcFitScale = computeFit(regObj.bb, E.isMobile() ? 0.56 : 0.72).s;
        renderRegionDetail(activeRegion);
        applyRegionLayers(activeRegion);
      } else {
        renderCountryList('');
        if (wcAdm2CountryOn && hasAdm2Index(code)) renderCountryAdm2();
      }
      updateCountryLabels(true);
    }).catch(err => {
      console.error('[world-engine]', err);
      wcScroll.innerHTML = `<div class="empty">${EN ? 'Failed to load election data.' : 'โหลดข้อมูลเลือกตั้งไม่สำเร็จ'}</div>`;
    });
  }

  /* id ของชุดมีตัวอักษรต่อท้ายได้ (2024h = ชุดสภาของปีที่มีชุด ปธน. ด้วย) ห้ามเอาขึ้นจอ ใช้ y4 */
  const y4 = y => y.id.slice(0, 4);
  const setName = y => (EN ? y.label.replace('ปธน.', 'Pres.').replace('สภา', 'Leg.') : y.label).replace(' ', '\u00a0');   // กันตัดบรรทัดกลางชื่อชุด

  function renderCountryHeader(entry, yr) {
    const yObj = entry.years.find(y => y.id === yr) || entry.years[0];
    const title = `${EN ? entry.nameEn : entry.nameTh} · ${y4(yObj)}`;
    const sub = EN ? yObj.dateEn : yObj.dateTh;
    const tag = EN ? entry.badgeEn : entry.badgeTh;
    wcBrand.innerHTML =
      (entry.flag ? `<img class="wc-flag" src="${entry.flag}" alt="">` : `<div class="wc-globe-ico">${GLOBE_SVG}</div>`) +
      `<div class="bt">${esc(title)}<small>${esc(sub)}</small></div>` +
      `<button type="button" class="wc-pill-tag wc-infobtn" id="wcOpenProfBtn" title="${esc(EN ? 'Open full country profile & election overview' : 'เปิดการ์ดข้อมูลประเทศและกติกาเลือกตั้ง')}">${EN ? 'Profile' : 'ข้อมูลประเทศ'}</button>`;
    const ib = document.getElementById('wcOpenProfBtn');
    if (ib) ib.onclick = () => openProfile(entry.worldId);
  }

  function renderCountryYearMenu(entry, yr) {
    const yv = wcYearBtn.querySelector('.yv'), cur = entry.years.find(y => y.id === yr) || entry.years[0];
    // ปีเดียวกันมีสองชุด → บอกชื่อชุดด้วย (ปธน. 2024 / สภา 2024)
    if (yv) yv.textContent = entry.years.filter(y => y4(y) === y4(cur)).length > 1 ? setName(cur) : y4(cur);
    const hObj = window.EWORLD_HISTORY && window.EWORLD_HISTORY[entry.id];
    const hFoot = hObj && hObj.items && hObj.items.length
      ? `<button type="button" class="wc-yhist" id="wcYHistBtn">${EN
          ? `Historical timeline: ${hObj.items.length} elections (${hObj.items[0][0]}–${hObj.items[hObj.items.length - 1][0]}) ↓`
          : `เส้นเวลาย้อนหลัง ${hObj.items.length} สมัย (${hObj.items[0][0]}–${hObj.items[hObj.items.length - 1][0]}) ↓`}</button>`
      : '';
    wcYearMenu.innerHTML = `<div class="yhead">${EN ? `Select ${entry.nameEn} Election (${entry.years.length})` : `เลือกปีแผนที่${entry.nameTh} (${entry.years.length} ชุด · ค.ศ.)`}</div>` +
      entry.years.map(y =>
        `<button type="button" class="yb${y.id === yr ? ' on' : ''}" data-y="${y.id}">
          <div class="y1">${esc(setName(y))}<em>${esc(EN ? y.dateEn : y.dateTh)}</em></div>
          <div class="y2">${esc(EN ? y.subEn : y.subTh)}</div>
        </button>`
      ).join('') + hFoot;
    wcYearMenu.querySelectorAll('.yb').forEach(b => {
      b.onclick = () => {
        wcYearMenu.classList.remove('open');
        wcYearVeil.classList.remove('open');
        wcYearBtn.setAttribute('aria-expanded', 'false');
        if (b.dataset.y !== activeYear) enterCountry(entry.id, b.dataset.y, false);
      };
    });
    const yh = document.getElementById('wcYHistBtn');
    if (yh) yh.onclick = () => {
      wcYearMenu.classList.remove('open');
      wcYearVeil.classList.remove('open');
      wcYearBtn.setAttribute('aria-expanded', 'false');
      if (activeRegion) backToCountryAll();
      setTimeout(() => {
        const box = document.getElementById('wcHistBox');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    };
  }

  const pColor = (data, code) => (data.partyMeta[code] && data.partyMeta[code].color) || '#94A3B8';
  const pName = (data, code) => {
    const m = data.partyMeta[code];
    if (!m) return code;
    return EN ? m.en : m.short;
  };
  const pCodeShort = (data, code) => {
    const m = data.partyMeta[code];
    if (!m) return code;
    return (EN ? m.codeEn : m.codeTh) || (EN ? code : (code === 'IND' ? 'อิสระ' : code));   // codeTh/codeEn = ชื่อย่อที่อยากให้เห็นแทนรหัส เช่น NMA → NaMA
  };
  const pctTxt = v => v == null ? '–' : `${v}%`;   // แหล่งไม่มี % ของคนนี้ = ขีด
  // ตัวเลขของแต่ละพื้นที่นับเป็นที่นั่ง เว้นชุดที่บอกหน่วยเองใน seatUnitTh/En (โกตดิวัวร์นับเป็นเขต เพราะบางเขตมี ส.ส. หลายคน)
  const seatUnit = data => EN ? (data.seatUnitEn || 'seats') : (data.seatUnitTh || 'ที่นั่ง');

  /* ชื่อบนการ์ดคะแนน · หน้าอังกฤษไล่ตามนี้: nameEn ที่พิมพ์ไว้ → เปลี่ยนชื่อพรรคเป็น en แล้วแปลคำที่ต่อท้าย (· 5 ที่นั่ง)
     → ยังเหลืออักษรไทย (ชื่อผู้สมัครที่ทับศัพท์) = ใช้ en ของพรรค/ผู้สมัครทั้งชื่อ + จำนวนที่นั่งท้ายชื่อ */
  const count = (one, many) => (_, n) => `${n} ${+n === 1 ? one : many}`;
  const CARD_WORDS = [
    [/(\d+) ที่นั่งภูมิภาค/g, count('regional seat', 'regional seats')], [/(\d+) ที่นั่ง/g, count('seat', 'seats')],
    [/ผู้ชนะทั้ง 1 เขต \(นำโดย /, 'Constituency winner ('], [/ผู้ชนะทั้ง (\d+) เขต/, 'Winners in $1 constituencies'],
    [/(\d+) เขต/g, count('constituency', 'constituencies')], [/ผู้ได้รับเลือก (\d+) คน/, '$1 elected'],
    [/(\d+) คน/g, count('candidate', 'candidates')], [/ส\.ส\. ที่ได้รับเลือก/, 'Elected MPs'], [/ได้รับเลือก/, 'elected'],
    [/ไร้คู่แข่ง/, 'unopposed'], [/กวาดครบ/, 'won all'], [/นำโดย/, 'led by'], [/นายกฯ/, 'PM'], [/ ฯลฯ/, ', etc.'],
    [/พันธมิตร PRM/, 'PRM ally'], [/บัญชีท้องถิ่น\/สายกลางรวม/, 'Local & centrist lists']
  ];
  function candName(data, c) {
    const party = pName(data, c.code);
    if (!EN || !c.name) return c.name || party;
    if (c.nameEn) return c.nameEn;
    const { short } = data.partyMeta[c.code] || {}, rest = short && c.name.startsWith(short) ? c.name.slice(short.length) : null;
    const nm = CARD_WORDS.reduce((s, [re, to]) => s.replace(re, to), rest === '' || /^ /.test(rest) ? party + rest : c.name);
    return /[ก-๙]/.test(nm) ? party + ((nm.match(/ · [\d/]+ (?:regional )?seats?.*$/) || [''])[0]) : nm;
  }

  /* ที่นั่งเสมอกัน: คืนรหัสพรรคที่ได้ที่นั่งมากสุดเท่ากันในพื้นที่ พรรคที่ใช้ลงสีขึ้นก่อน (ไม่เสมอ = ลิสต์ว่าง)
     คิดจาก mix เองทุกประเทศ ไม่ต้องพิมพ์ tie ในไฟล์ข้อมูล ยกเว้น 3 กรณีที่เลขใน mix บอกไม่ได้ ต้องพิมพ์ tie: [รหัส, …] ยืนยัน
     1) OTH/IND/LOC (หลายพรรคหรือหลายคนรวมกัน) ที่จริงเป็นพรรคเดียว  2) กลุ่มพวกนี้ได้มากกว่าพรรคที่เสมอกัน
     3) ประเทศไม่มีพรรคที่แบ่งเป็น INC/NEW (คนเดิม/หน้าใหม่)
     tie ที่พิมพ์ไว้มีผลเฉพาะรหัสที่เลขใน mix เท่ากันจริง · VAC = ที่นั่งว่าง ไม่นับ */
  const MANY_CODES = ['OTH', 'IND', 'LOC'];
  function mixList(st) { return Array.isArray(st && st.mix) ? st.mix : Object.entries((st && st.mix) || {}).map(([code, seats]) => ({ code, seats })); }
  // พื้นที่ที่ยังไม่มีผล (ไม่มีที่นั่ง คะแนน หรือ % ของพรรคไหนเลย เช่น เซาตูเม 2026 ที่ประกาศแค่ยอดทั้งประเทศ) = บอกตรง ๆ ไม่ขึ้นว่า "ชนะ"
  const noResult = st => !!st.none || (!mixList(st).length && !(st.candidates || []).some(c => c.pct || c.votes || c.seats));
  function tiedCodes(data, st) {
    const mix = mixList(st)
      .filter(m => m.seats > 0 && m.code !== 'VAC');
    const win = mix.find(m => m.code === st.winner);
    if (!win) return [];
    const same = mix.filter(m => m.seats === win.seats).map(m => m.code);
    const typed = [].concat(st.tie || []).filter(c => same.includes(c));
    const sure = typed.length > 1 && typed.includes(st.winner);
    if (!sure && (mix.some(m => m.seats > win.seats) || (data.partyMeta.INC && data.partyMeta.NEW))) return [];
    const tied = same.filter(c => win.seats === 1 || !MANY_CODES.includes(c) || typed.includes(c));
    return tied.length > 1 && tied.includes(st.winner) ? [st.winner, ...tied.filter(c => c !== st.winner)] : [];
  }

  // ป้ายหัวแผงพื้นที่: "ชนะ PAP" ถ้าที่นั่งเท่ากันเป็น "ที่นั่งเสมอกัน PAP WP" (มือถือไม่มีกล่องชี้เมาส์ เห็นจากตรงนี้ที่เดียว)
  function winPillHTML(st, word) {
    const tied = tiedCodes(curData, st);
    const one = c => `<span class="sw" style="background:${pColor(curData, c)}"></span>`;
    if (noResult(st)) return `<span class="dwin">${one(st.winner)}<b>${esc(pName(curData, st.winner))}</b></span>`;
    return tied.length
      ? `<span class="dwin wc-tie">${EN ? 'Tied in seats' : 'ที่นั่งเสมอกัน'} ${tied.map(c => `<span class="wc-tiep">${one(c)}<b>${esc(pCodeShort(curData, c))}</b></span>`).join(' ')}</span>`
      : `<span class="dwin">${one(st.winner)}${word} <b>${esc(pCodeShort(curData, st.winner))}</b></span>`;
  }

  function drawCountryGeo(entry, geo, data) {
    E.wcG.textContent = '';
    E.wcLabelG.textContent = '';
    regionPathEls = {};
    regionLabelEls = [];

    const pFrag = document.createDocumentFragment();
    const lFrag = document.createDocumentFragment();

    geo.regions.slice().sort((a, b) => (b.a || 0) - (a.a || 0)).forEach(reg => {
      const st = data.regionStats[reg.id];
      if (geo.sub && geo.regions.length === 1) { drawSubAreas(geo, reg, st ? pColor(data, st.winner) : '#CBD5E1', pFrag, lFrag); return; }
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', reg.d);
      p.setAttribute('class', 'wcpv');
      p.setAttribute('fill', st ? pColor(data, st.winner) : '#CBD5E1');
      p.dataset.reg = reg.id;

      if (E.canHover) {
        p.addEventListener('mouseenter', e => showRegionTip(reg, e));
        p.addEventListener('mousemove', E.moveTip);
        p.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
      }
      pFrag.appendChild(p);
      regionPathEls[reg.id] = p;

      const base = clamp(Math.sqrt(Math.max(100, reg.a)) / 3.4, 8, 22);
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'wclabel');
      t.setAttribute('x', reg.c[0]);
      t.setAttribute('y', reg.c[1]);
      t.textContent = EN ? reg.en : reg.th;
      lFrag.appendChild(t);
      regionLabelEls.push({ id: reg.id, el: t, base, area: reg.a, cx: reg.c[0], cy: reg.c[1] });
    });

    E.wcG.appendChild(pFrag);
    E.wcLabelG.appendChild(lFrag);
    lastWcLabelScale = -1;
  }

  /* ประเทศที่มีแต่ผลรวมทั้งประเทศ: วาดเส้นแคว้น (geo.sub จาก build-admin-lines.js) ด้วยสีผลรวมสีเดียว
     ทุกแคว้นยังเป็นพื้นที่เดียวกัน (data-reg เดียว) แตะตรงไหนก็เปิดผลรวมทั้งประเทศ */
  function drawSubAreas(geo, reg, fill, pFrag, lFrag) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('fill', fill);
    geo.sub.forEach(s => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', s.d);
      p.setAttribute('class', 'wcpv');
      p.setAttribute('fill-rule', 'evenodd');
      p.dataset.reg = reg.id;
      if (E.canHover) {
        p.addEventListener('mouseenter', e => showSubTip(s, reg, e));
        p.addEventListener('mousemove', E.moveTip);
        p.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
      }
      g.appendChild(p);
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'wclabel');
      t.setAttribute('x', s.c[0]);
      t.setAttribute('y', s.c[1]);
      t.textContent = EN ? s.en : s.th;
      lFrag.appendChild(t);
      regionLabelEls.push({ id: s.id, el: t, area: s.a, cx: s.c[0], cy: s.c[1] });
    });
    pFrag.appendChild(g);
    regionPathEls[reg.id] = g;
  }

  function showSubTip(s, reg, evt) {
    const st = curData && curGeo && curGeo.sub && curData.regionStats[reg.id];
    if (!st) return;
    const top = (st.candidates || [])[0];
    const val = curData.metric === 'seats' ? `${(mixList(st).find(m => m.code === st.winner) || {}).seats}/${st.seats} ${seatUnit(curData)}` : pctTxt(top && top.pct);
    E.tip.innerHTML =
      `<div class="tt-prov">${esc(EN ? s.en : s.th)}</div>` +
      `<div class="tt-mix">${EN ? `No results by ${curGeo.subUnitEn} here` : `ยังไม่มีผลแยกราย${curGeo.subUnitTh}`}</div>` +
      `<div class="tt-win"><span class="sw" style="background:${pColor(curData, st.winner)}"></span>${EN ? 'Nationwide' : 'ทั้งประเทศ'}: ${esc(pName(curData, st.winner))} · ${val}</div>`;
    E.tip.classList.add('on');
    E.moveTip(evt);
  }

  // บอกใต้รายชื่อด้วย เพราะมือถือไม่มีกล่องชี้เมาส์
  function subNoteHTML() {
    const g = curGeo;
    if (!g.sub) return '';
    return `<div class="wc-natnote wc-subnote">${esc(EN
      ? `Lines on the map: ${g.subSumEn} (${g.subYear} boundaries). All share the colour of the national result, because this page has no results by ${g.subUnitEn}.`
      : `เส้นบนแผนที่: ${g.subSumTh} (เส้นเขตปี ${g.subYear}) · ใช้สีเดียวกันตามผลรวมทั้งประเทศ เพราะยังไม่มีผลแยกราย${g.subUnitTh}`)}</div>`;
  }

  function recolorCountryGeo(data) {
    Object.entries(regionPathEls).forEach(([id, p]) => {
      const st = data.regionStats[id];
      p.setAttribute('fill', st ? pColor(data, st.winner) : '#CBD5E1');
    });
    wcAdm2G.querySelectorAll('.wcadm2:not(.wc-adm2-all)').forEach(p => {
      const st = data.regionStats[p.dataset.reg];
      p.setAttribute('fill', st ? pColor(data, st.winner) : '#CBD5E1');
    });
  }

  function showRegionTip(reg, evt) {
    if (!curData) return;
    const st = curData.regionStats[reg.id];
    const isTie = !!st && curData.metric !== 'regime' && tiedCodes(curData, st).length > 0;
    const prevSt = comparePrev && prevCompareData && prevCompareData.regionStats && prevCompareData.regionStats[reg.id];
    const flipped = !!(st && prevSt && prevSt.winner && st.winner && prevSt.winner !== st.winner);
    const flipLine = flipped ? `<div class="tt-mix">${EN ? 'Flipped from ' + pCodeShort(prevCompareData, prevSt.winner) + ' (' + prevCompareData.year + ')' : 'พลิกสีจาก ' + pCodeShort(prevCompareData, prevSt.winner) + ' (ปี ' + prevCompareData.year + ')'}</div>` : '';
    const tieLine = (isTie ? `<div class="tt-mix">${EN ? 'Tied in seats' : 'ที่นั่งเสมอกัน'}</div>` : '') + flipLine;
    const loc = reg.local || reg.ja || '';
    const title = EN ? (loc && loc !== reg.en ? `${reg.en} (${loc})` : reg.en) : (loc ? `${reg.th} · ${loc}` : reg.th);
    if (curData.metric === 'regime') {
      E.tip.innerHTML = RGM.tipHTML(activeCode, reg);
    } else if (!st) {
      E.tip.innerHTML = `<div class="tt-prov">${esc(title)}</div>`;
    } else if (noResult(st)) {
      E.tip.innerHTML = `<div class="tt-prov">${esc(title)}</div><div class="tt-win"><span class="sw" style="background:${pColor(curData, st.winner)}"></span>${esc(pName(curData, st.winner))}</div>`;
    } else if (curData.metric === 'seats' && st.seats != null && mixList(st).length) {
      const ml = mixList(st);
      const mixStr = ml.map(m => `${pCodeShort(curData, m.code)} ${m.seats}`).join(' · ');
      const unitLbl = curData.oneSeat ? (EN ? (curData.distUnitEn || 'SMDs') : 'เขต') : seatUnit(curData);
      E.tip.innerHTML =
        `<div class="tt-prov">${esc(title)}</div>` +
        `<div class="tt-win"><span class="sw" style="background:${pColor(curData, st.winner)}"></span>` +
        `${esc(pName(curData, st.winner))} · ${st.seats} ${unitLbl}</div>` +
        (ml.length > 1 ? `<div class="tt-mix">${esc(mixStr)}</div>` : '') + tieLine;
    } else if (st.candidates && st.candidates.length) {
      const top = st.candidates[0];
      const top2 = st.candidates.slice(0, 3).map(c => `${pCodeShort(curData, c.code)} ${pctTxt(c.pct)}`).join(' · ');
      const evStr = st.ev != null ? ` · ${st.ev} EV` : '';
      E.tip.innerHTML =
        `<div class="tt-prov">${esc(title)}</div>` +
        `<div class="tt-win"><span class="sw" style="background:${pColor(curData, st.winner)}"></span>` +
        `${esc(pName(curData, st.winner))} (${pctTxt(top.pct)})${evStr}</div>` +
        `<div class="tt-mix">${esc(top2)}</div>` + tieLine;
    } else {
      const ml = mixList(st);
      const mixStr = ml.map(m => `${pCodeShort(curData, m.code)} ${m.seats}`).join(' · ');
      E.tip.innerHTML =
        `<div class="tt-prov">${esc(title)}</div>` +
        `<div class="tt-win"><span class="sw" style="background:${pColor(curData, st.winner)}"></span>` +
        `${esc(pName(curData, st.winner))} · ${st.seats} ${EN ? 'SMDs' : 'เขต'}</div>` +
        (ml.length > 1 ? `<div class="tt-mix">${esc(mixStr)}</div>` : '') +
        (isTie ? `<div class="tt-mix">${EN ? 'Tied in seats (colored by vote share)' : 'ที่นั่งเสมอกัน (ลงสีตามคะแนนรวมในจังหวัด)'}</div>` : '');
    }
    E.tip.classList.add('on');
    E.moveTip(evt);
  }

  function updateCountryLabels(force) {
    if (mode !== 'country' || !regionLabelEls.length) return;
    const sc = E.getView().scale;
    if (!force && lastWcLabelScale > 0 && Math.abs(sc / lastWcLabelScale - 1) < 0.06) return;
    lastWcLabelScale = sc;
    const r = E.svg.getBoundingClientRect();
    const rs = (r.width && r.height) ? (Math.min(r.width / E.M.width, r.height / E.M.height) || 1) : 1;
    const px = 1 / (Math.max(sc, 0.02) * rs);
    const sorted = regionLabelEls.slice().sort((a, b) => b.area - a.area);
    const kept = [];
    for (const l of sorted) {
      const screenPx = l.id === activeRegion ? 14.5 : clamp(10.5 + Math.log10(Math.max(100, l.area)) * 0.7, 10.5, 13.5);
      const fs = screenPx * px;
      l.el.setAttribute('font-size', fs);
      l.el.setAttribute('stroke-width', fs * 0.22);
      const b = l.el.getBBox(), pad = fs * 0.28;
      const x0 = b.x - pad, y0 = b.y - pad, x1 = b.x + b.width + pad, y1 = b.y + b.height + pad;
      let ok = true;
      for (const k of kept) {
        if (!(x1 < k[0] || x0 > k[2] || y1 < k[1] || y0 > k[3])) { ok = false; break; }
      }
      if (ok) { kept.push([x0, y0, x1, y1]); l.el.classList.add('show'); }
      else l.el.classList.remove('show');
    }
  }

  function renderCountryLegend(data) {
    const winCounts = {};
    Object.values(data.regionStats).forEach(st => {
      winCounts[st.winner] = (winCounts[st.winner] || 0) + 1;
    });
    wcLegend.innerHTML = Object.entries(winCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([code, cnt]) =>
        `<span class="li"><span class="sw" style="background:${pColor(data, code)}"></span>${esc(data.metric === 'regime' ? pName(data, code) : pCodeShort(data, code))}<b>${cnt}</b></span>`
      ).join('');
  }

  /* ---- แถบถาม AI (MDAI) สำหรับฝั่งโลก (สวิตช์เดียวกับฝั่งไทย window.EASKAI) ---- */
  function worldAiBarHTML(scope, opts) {
    if (!window.EASKAI) return '';
    const o = opts || {};
    const attr = (k, v) => (v != null && v !== '' ? ' data-' + k + '="' + esc(v) + '"' : '');
    const extra = attr('wid', o.wid) + attr('reg', o.reg) + attr('no', o.no);
    const hd = '<span class="cdai-hd">' + AI_SPARK + (EN ? 'Ask AI' : 'ถาม AI') + '</span>';
    if (scope === 'prof') {
      return '<div class="cdai">' + hd +
        '<button type="button" class="cdai-btn pri" data-wai="prof-sum"' + extra + '>' + (EN ? 'Summarize politics' : 'สรุปการเมืองประเทศนี้') + '</button>' +
        (o.wid !== '764' ? '<button type="button" class="cdai-btn" data-wai="prof-cmp"' + extra + '>' + (EN ? 'Compare with Thailand' : 'เทียบกับไทย') + '</button>' : '') +
        '<button type="button" class="cdai-btn" data-wai="prof-ask"' + extra + '>' + (EN ? 'Ask…' : 'ถามเอง…') + '</button></div>';
    }
    if (scope === 'nat') {
      return '<div class="cdai">' + hd +
        '<button type="button" class="cdai-btn pri" data-wai="nat-sum">' + (EN ? 'Summarize result' : 'สรุปผลเลือกตั้งนี้') + '</button>' +
        (o.isSeats ? '<button type="button" class="cdai-btn" data-wai="nat-coal">' + (EN ? 'Coalition scenarios' : 'วิเคราะห์จับขั้วรัฐบาล') + '</button>' : '') +
        '<button type="button" class="cdai-btn" data-wai="nat-ask">' + (EN ? 'Ask…' : 'ถามเอง…') + '</button></div>';
    }
    if (scope === 'reg') {
      return '<div class="cdai">' + hd +
        '<button type="button" class="cdai-btn pri" data-wai="reg-sum"' + extra + '>' + (EN ? 'Summarize area' : 'สรุปผลพื้นที่นี้') + '</button>' +
        '<button type="button" class="cdai-btn" data-wai="reg-ask"' + extra + '>' + (EN ? 'Ask…' : 'ถามเอง…') + '</button></div>';
    }
    return '<div class="cdai">' + hd +
      '<button type="button" class="cdai-btn pri" data-wai="dist-sum"' + extra + '>' + (EN ? 'Summarize district' : 'สรุปผลเขตนี้') + '</button>' +
      '<button type="button" class="cdai-btn" data-wai="dist-ask"' + extra + '>' + (EN ? 'Ask…' : 'ถามเอง…') + '</button></div>';
  }

  function handleWorldAiClick(btn) {
    if (!window.MDAI) return;
    const kind = btn.dataset.wai;
    if (kind.startsWith('prof-')) {
      const wid = btn.dataset.wid, c = worldCountryById[wid], p = (window.EWORLD_PROFILES || {})[wid];
      if (!c || !p) return;
      const nm = EN ? enOf(c) : c.th;
      const ctx = ['ประเทศ: ' + c.th + ' (' + enOf(c) + ')', 'รูปแบบการปกครอง: ' + p.govDetailTh, 'ประมุข: ' + p.headState, 'ผู้นำรัฐบาล: ' + p.headGov, 'พรรค/กลุ่มผู้ปกครอง: ' + p.ruling, 'รัฐสภา: ' + p.legislature, 'เลือกตั้งล่าสุด: ' + p.lastElection, 'สรุป: ' + p.summary].join('\n');
      if (kind === 'prof-ask') window.MDAI.prefill(EN ? 'About politics in ' + nm + ': ' : 'เกี่ยวกับการเมืองและการเลือกตั้งของ' + nm + ': ', ctx);
      else if (kind === 'prof-cmp') window.MDAI.ask(EN ? 'Compare the political and electoral system of ' + nm + ' with Thailand in 3-4 concise points.' : 'ช่วยเปรียบเทียบระบบการปกครองและระบบเลือกตั้งของ' + nm + ' กับประเทศไทย แบบกระชับ 3–4 ข้อ', ctx);
      else window.MDAI.ask(EN ? 'Summarize the political system and latest election of ' + nm + ' in 3-4 concise points.' : 'ช่วยสรุประบบการปกครอง ผู้นำ และผลเลือกตั้งล่าสุดของ' + nm + ' แบบกระชับ 3–4 ข้อ', ctx);
      return;
    }
    if (!curData || !activeCode || !REG[activeCode]) return;
    const entry = REG[activeCode], cNm = EN ? entry.nameEn : entry.nameTh;
    if (kind.startsWith('nat-')) {
      const rows = (curData.standings || []).slice(0, 10).map((s, i) => (i + 1) + '. ' + pName(curData, s.code) + ': ' + (curData.metric === 'votes' ? s.pct + '%' : s.total + (curData.metric === 'ev' ? ' EV' : ' ที่นั่ง') + (s.pct != null ? ' (' + s.pct + '%)' : '')));
      const coal = coalitionSet.size ? 'ขั้วที่ผู้ใช้กำลังจำลอง: ' + [...coalitionSet].map(k => pCodeShort(curData, k)).join(' + ') : '';
      const ctx = ['การเลือกตั้ง: ' + curData.titleTh + ' (' + curData.year + ')', 'ระบบ: ' + (curData.systemTh || ''), curData.turnout != null ? 'ผู้มาใช้สิทธิ: ' + curData.turnout + '%' : '', curData.majority ? 'เกณฑ์เสียงข้างมาก: ' + curData.majority : '', coal, 'อันดับคะแนน/ที่นั่ง:\n' + rows.join('\n'), curData.noteTh ? 'หมายเหตุ: ' + curData.noteTh : ''].filter(Boolean).join('\n');
      if (kind === 'nat-ask') window.MDAI.prefill(EN ? 'About ' + cNm + ' ' + curData.year + ' election: ' : 'เกี่ยวกับผลเลือกตั้ง' + cNm + ' ปี ' + curData.year + ': ', ctx);
      else if (kind === 'nat-coal') window.MDAI.ask(EN ? 'Analyze the government formation and coalition possibilities from the ' + curData.year + ' ' + cNm + ' election results.' : 'ช่วยวิเคราะห์สูตรจับขั้วจัดตั้งรัฐบาลและเสถียรภาพสภาจากผลเลือกตั้ง' + cNm + ' ปี ' + curData.year + ' แบบกระชับ 3–4 ข้อ', ctx);
      else window.MDAI.ask(EN ? 'Summarize the key takeaways from the ' + curData.year + ' ' + cNm + ' election in 3-4 concise points.' : 'ช่วยสรุปผลและจุดน่าสนใจของการเลือกตั้ง' + cNm + ' ปี ' + curData.year + ' แบบกระชับ 3–4 ข้อ', ctx);
      return;
    }
    if (kind.startsWith('reg-')) {
      const regId = btn.dataset.reg, reg = curGeo && curGeo.regions.find(r => r.id === regId), st = curData.regionStats[regId];
      if (!reg || !st) return;
      const rNm = EN ? reg.en : reg.th;
      const cands = (st.candidates || []).slice(0, 8).map((c, i) => (i + 1) + '. ' + candName(curData, c) + ' (' + pName(curData, c.code) + '): ' + (c.pct != null ? c.pct + '%' : '') + (c.votes ? ' / ' + fmtN(c.votes) : ''));
      const mix = mixList(st).map(m => pCodeShort(curData, m.code) + ' ' + m.seats).join(' · ');
      const ctx = ['การเลือกตั้ง: ' + curData.titleTh, 'พื้นที่: ' + reg.th + ' (' + reg.en + ')', 'ผู้ชนะ: ' + pName(curData, st.winner), mix ? 'สัดส่วนที่นั่ง: ' + mix : '', st.turnout != null ? 'ผู้มาใช้สิทธิ: ' + st.turnout + '%' : '', cands.length ? 'ผู้สมัคร/พรรค:\n' + cands.join('\n') : ''].filter(Boolean).join('\n');
      if (kind === 'reg-ask') window.MDAI.prefill(EN ? 'About ' + rNm + ' in ' + cNm + ' ' + curData.year + ': ' : 'เกี่ยวกับผลเลือกตั้งพื้นที่ ' + rNm + ' (' + cNm + ' ปี ' + curData.year + '): ', ctx);
      else window.MDAI.ask(EN ? 'Summarize the ' + curData.year + ' election results in ' + rNm + ', ' + cNm + ' concisely.' : 'ช่วยสรุปผลเลือกตั้งพื้นที่ ' + rNm + ' ของ' + cNm + ' ปี ' + curData.year + ' แบบกระชับ 3 ข้อ', ctx);
      return;
    }
    if (kind.startsWith('dist-')) {
      const regId = btn.dataset.reg, no = +btn.dataset.no;
      const d = (curData.districts || []).find(x => x.region === regId && x.no === no);
      if (!d) return;
      const cand = (window.EWORLD_CAND || {})[activeCode + '-' + curData.year];
      const x = cand && cand.d && cand.d[regId + '|' + no];
      const dNm = d.name || ((EN ? 'District ' : 'เขต ') + d.no);
      const rows = x && x.c ? x.c.slice(0, 8).map((r, i) => (i + 1) + '. ' + r[0] + ' (' + r[2] + '): ' + fmtN(Math.floor(r[3])) + ' (' + (x.v ? (r[3] / x.v * 100).toFixed(1) + '%' : '') + ')') : [];
      const ctx = ['การเลือกตั้ง: ' + curData.titleTh, 'เขต: ' + dNm, 'ผู้ชนะ: ' + d.winner + ' (' + pName(curData, d.code) + ')' + (d.votes != null ? ' ' + fmtN(d.votes) + ' คะแนน' : '') + (d.pct != null ? ' ' + d.pct + '%' : ''), x && x.t ? 'ผู้มาใช้สิทธิ: ' + x.t.toFixed(2) + '%' : '', rows.length ? 'ผู้สมัครทั้งหมด:\n' + rows.join('\n') : ''].filter(Boolean).join('\n');
      if (kind === 'dist-ask') window.MDAI.prefill(EN ? 'About ' + dNm + ' (' + cNm + ' ' + curData.year + '): ' : 'เกี่ยวกับผลเลือกตั้ง ' + dNm + ' (' + cNm + ' ปี ' + curData.year + '): ', ctx);
      else window.MDAI.ask(EN ? 'Summarize the ' + curData.year + ' election result for ' + dNm + ' in ' + cNm + ' concisely.' : 'ช่วยสรุปและวิเคราะห์ผลเลือกตั้ง ' + dNm + ' ของ' + cNm + ' ปี ' + curData.year + ' แบบกระชับ 3 ข้อ', ctx);
    }
  }

  /* ---- ผังที่นั่งครึ่งวงกลม (Hemicycle SVG) + จำลองจับขั้วตั้งรัฐบาล (Coalition Builder) ---- */
  function hemicycleSVGHTML(data) {
    const list = (data.standings || []).filter(s => (s.total || 0) > 0);
    const realTotal = data.totalSeats || list.reduce((a, s) => a + (s.total || 0), 0);
    if (!realTotal || !list.length) return '';
    // ถ้ารัฐสภาใหญ่เกิน 700 ที่นั่ง ให้ย่อจำนวนจุดเหลือ 300 ตามสัดส่วน (ตัวเลขจริงยังแสดงครบ)
    const scaleDots = realTotal > 700 ? 300 : realTotal;
    const rawCounts = list.map(s => (s.total || 0) * scaleDots / realTotal);
    const dotCounts = rawCounts.map(v => Math.max(v > 0 ? 1 : 0, Math.floor(v)));
    let diff = scaleDots - dotCounts.reduce((a, b) => a + b, 0);
    if (diff > 0) {
      rawCounts.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f).slice(0, diff).forEach(o => { dotCounts[o.i]++; });
    }
    const seatCodes = [];
    list.forEach((s, idx) => { for (let i = 0; i < dotCounts[idx]; i++) seatCodes.push(s.code); });
    const N = seatCodes.length;
    const CX = 160, CY = 156, A0 = Math.PI, A1 = 0, r0 = 58, r1 = 142;
    const rows = clamp(Math.round(Math.sqrt(N / 4.2)), 4, 9);
    const radii = [];
    for (let i = 0; i < rows; i++) radii.push(r0 + i * (r1 - r0) / (rows - 1));
    const rSum = radii.reduce((a, b) => a + b, 0);
    const tRows = radii.map(r => N * r / rSum);
    const cRows = tRows.map(Math.floor);
    let rem = N - cRows.reduce((a, b) => a + b, 0);
    tRows.map((t, i) => ({ i, f: t - Math.floor(t) })).sort((a, b) => b.f - a.f).slice(0, rem).forEach(o => { cRows[o.i]++; });
    const pts = [];
    cRows.forEach((n, row) => {
      const r = radii[row];
      for (let j = 0; j < n; j++) {
        const th = A0 - (j + 0.5) * (A0 - A1) / n;
        pts.push({ x: CX + r * Math.cos(th), y: CY - r * Math.sin(th), th, r });
      }
    });
    pts.sort((a, b) => b.th - a.th || a.r - b.r);
    const gap = (r1 - r0) / Math.max(1, rows - 1);
    const arcSp = Math.PI * r0 / Math.max(1, cRows[0]);
    const dotR = clamp(Math.min(gap * 0.42, arcSp * 0.42), 2.1, 7.2);
    const dots = pts.map((pt, i) => {
      const code = seatCodes[i];
      const stObj = list.find(s => s.code === code);
      const tip = pName(data, code) + ': ' + (stObj ? stObj.total : '') + ' ' + seatUnit(data);
      return '<circle class="wc-hdot" data-code="' + esc(code) + '" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + dotR.toFixed(2) + '" fill="' + pColor(data, code) + '"><title>' + esc(tip) + '</title></circle>';
    }).join('');
    const majLine = data.majority ? (EN ? 'Majority ' + data.majority : 'เกณฑ์ข้างมาก ' + data.majority) : seatUnit(data);
    return '<div class="wc-hemi-wrap"><svg class="wc-hemi" viewBox="0 0 320 168" role="img" aria-label="' + esc(EN ? 'Parliament hemicycle' : 'ผังที่นั่งรัฐสภา') + '">' +
      dots + '<text class="wc-hnum" x="160" y="135">' + realTotal + '</text>' +
      '<text class="wc-hsub" x="160" y="153">' + esc(majLine) + '</text></svg></div>';
  }

  function syncCoalitionUI() {
    if (!curData) return;
    const hemi = wcScroll.querySelector('.wc-hemi');
    const bar = wcScroll.querySelector('.wc-coalbar');
    if (!hemi || !bar) return;
    const has = coalitionSet.size > 0;
    const total = curData.totalSeats || (curData.standings || []).reduce((a, s) => a + (s.total || 0), 0);
    const maj = curData.majority || (Math.floor(total / 2) + 1);
    let sum = 0;
    const names = [];
    (curData.standings || []).forEach(s => {
      if (coalitionSet.has(s.code)) { sum += (s.total || 0); names.push(pCodeShort(curData, s.code)); }
    });
    hemi.classList.toggle('has-coal', has);
    hemi.querySelectorAll('.wc-hdot').forEach(d => d.classList.toggle('on', coalitionSet.has(d.dataset.code)));
    wcScroll.querySelectorAll('.wc-natitem[data-coal]').forEach(el => el.classList.toggle('coal-on', coalitionSet.has(el.dataset.coal)));
    const hnum = hemi.querySelector('.wc-hnum'), hsub = hemi.querySelector('.wc-hsub');
    if (hnum && hsub) {
      hsub.classList.remove('ok', 'no');
      if (!has) {
        hnum.textContent = String(total);
        hsub.textContent = curData.majority ? (EN ? 'Majority ' + curData.majority : 'เกณฑ์ข้างมาก ' + curData.majority) : seatUnit(curData);
      } else {
        hnum.textContent = String(sum);
        const pass = sum >= maj;
        hsub.classList.add(pass ? 'ok' : 'no');
        hsub.textContent = pass
          ? (EN ? 'Majority +' + (sum - maj + 1) + ' (' + sum + '/' + total + ')' : 'เกินกึ่งหนึ่ง +' + (sum - maj + 1) + ' (' + sum + '/' + total + ')')
          : (EN ? 'Need ' + (maj - sum) + ' more' : 'ขาดอีก ' + (maj - sum) + ' ที่นั่ง');
      }
    }
    bar.classList.toggle('on', has);
    bar.classList.toggle('pass', has && sum >= maj);
    if (!has) {
      bar.innerHTML = '<span class="wc-coal-tx">' + (EN ? 'Tap parties below or dots above to simulate a coalition' : 'แตะชื่อพรรคด้านล่างหรือจุดบนผังเพื่อจำลองจับขั้วตั้งรัฐบาล') + '</span>';
    } else {
      const pass = sum >= maj;
      const verdict = pass
        ? (EN ? 'Majority (' + sum + '/' + total + ')' : 'เกินกึ่งหนึ่ง (' + sum + '/' + total + ')')
        : (EN ? 'Short by ' + (maj - sum) : 'ขาดอีก ' + (maj - sum) + ' ที่นั่ง');
      bar.innerHTML = '<span class="wc-coal-tx"><b>' + esc(names.join(' + ')) + '</b> · ' + verdict + '</span>' +
        '<button type="button" class="wc-coal-clr">' + (EN ? 'Clear' : 'ล้าง') + '</button>';
    }
  }

  /* ---- เทียบปีก่อนหน้า (พลิกสีรายจังหวัด/รัฐ) ---- */
  function comparablePrevYear(code, curYr) {
    const entry = REG[code];
    if (!entry || entry.years.length < 2 || entry.regime) return null;
    const curObj = entry.years.find(y => y.id === String(curYr));
    const isPres = o => /ปธน\.|ประธานาธิบดี|Presidential|Pres\./i.test((o && [o.label, o.dateTh, o.dateEn, o.subTh, o.subEn].join(' ')) || '');
    const curPres = isPres(curObj);
    const cands = entry.years.filter(y => y.id !== String(curYr) && parseInt(y.id, 10) < parseInt(curYr, 10) && isPres(y) === curPres);
    return cands.sort((a, b) => parseInt(b.id, 10) - parseInt(a.id, 10))[0]?.id || null;
  }
  function applyFlipStyles() {
    const on = !!(comparePrev && prevCompareData && curData && curGeo);
    E.wcG.classList.toggle('wc-flip-mode', on);
    Object.entries(regionPathEls).forEach(([id, p]) => {
      if (!on) { p.classList.remove('wc-flipped', 'wc-same'); return; }
      const s1 = curData.regionStats[id], s0 = prevCompareData.regionStats && prevCompareData.regionStats[id];
      const flip = !!(s1 && s0 && s1.winner && s0.winner && s1.winner !== s0.winner);
      p.classList.toggle('wc-flipped', flip);
      p.classList.toggle('wc-same', !flip);
    });
  }
  function toggleComparePrev(btn) {
    if (!curData || !activeCode || !REG[activeCode]) return;
    if (comparePrev) {
      comparePrev = false;
      applyFlipStyles();
      renderCountryList(E.search ? E.search.value : '');
      return;
    }
    const prevY = comparablePrevYear(activeCode, curData.year);
    if (!prevY) return;
    const entry = REG[activeCode], key = activeCode + '-' + prevY;
    const cached = (window.EWORLD_DATA || {})[key];
    const activate = prev => {
      if (!prev || prev.type !== curData.type) return;
      prevCompareData = prev;
      comparePrev = true;
      applyFlipStyles();
      renderCountryList(E.search ? E.search.value : '');
    };
    if (cached) { activate(cached); return; }
    if (btn) btn.textContent = EN ? 'Loading…' : 'กำลังโหลด…';
    loadScript(entry.dataSrc(prevY)).then(() => activate((window.EWORLD_DATA || {})[key])).catch(() => {});
  }

﻿  /* ---- เส้นเวลาเลือกตั้งย้อนหลังหลายทศวรรษในแผงประเทศ (เชื่อมสลับแผนที่จริงทันที) ---- */
  function countryTimelineHTML(code) {
    const h = window.EWORLD_HISTORY && window.EWORLD_HISTORY[code];
    if (!h || !h.items || h.items.length < 2) return '';
    const items = h.items, n = items.length;
    const mappedCnt = items.filter(x => !!x[8]).length;
    const maxPct = Math.max(85, ...items.map(x => Number(x[3]) || 0));
    const ticks = [0, 1, 2, 3, 4].map(i => Math.round(i * (n - 1) / 4)).filter((v, i, a) => a.indexOf(v) === i);
    const bars = items.map((it, idx) => {
      const ht = clamp(((Number(it[3]) || 55) / maxPct) * 100, 14, 100).toFixed(1);
      const hasMap = !!it[8];
      const isCur = hasMap && String(it[8]) === String(activeYear);
      return `<span class="wc-tbar${hasMap ? ' has-map' : ''}${isCur ? ' cur-yr' : ''}" data-idx="${idx}" title="${esc(it[0] + ' · ' + (EN ? (it[5] || it[4]) : it[4]))}"><i style="height:${ht}%;background:${esc(it[2])}"></i>${hasMap ? '<em></em>' : ''}</span>`;
    }).join('');
    const axis = ticks.map((i, k) =>
      `<span class="${k === 0 ? 'first' : k === ticks.length - 1 ? 'last' : ''}" style="left:${((i + 0.5) / n * 100).toFixed(2)}%">${items[i][0]}</span>`
    ).join('');
    return `<div class="wc-tbox" id="wcHistBox">
      <div class="wc-thd">
        <span>${EN ? 'Election History' : 'เส้นเวลาเลือกตั้งย้อนหลัง'}</span>
        <b>${items[0][0]}–${items[n - 1][0]} · ${n} ${EN ? 'elections' : 'สมัย'}${mappedCnt > 1 ? (EN ? ` (${mappedCnt} maps)` : ` (แผนที่ ${mappedCnt} ปี)`) : ''}</b>
      </div>
      <div class="wc-tstrip" tabindex="0" role="slider" aria-label="${esc(EN ? h.spanEn : h.spanTh)}" aria-valuemin="1" aria-valuemax="${n}">${bars}</div>
      <div class="wc-taxis" aria-hidden="true">${axis}</div>
      <div class="wc-tread">
        <div class="wc-tstep">
          <button type="button" data-step="-1" aria-label="${EN ? 'Earlier' : 'ก่อนหน้า'}">‹</button>
          <span class="wc-tyr"></span>
          <button type="button" data-step="1" aria-label="${EN ? 'Later' : 'ถัดไป'}">›</button>
        </div>
        <div class="wc-tinfo"></div>
      </div>
    </div>`;
  }

  function bindCountryTimeline(code) {
    const box = document.getElementById('wcHistBox');
    const h = window.EWORLD_HISTORY && window.EWORLD_HISTORY[code];
    if (!box || !h || !h.items || !h.items.length) return;
    const items = h.items;
    const strip = box.querySelector('.wc-tstrip');
    const bars = strip.children;
    const yrEl = box.querySelector('.wc-tyr');
    const infoEl = box.querySelector('.wc-tinfo');
    const steps = box.querySelectorAll('.wc-tstep button');
    let cur = -1;
    function pick(i) {
      i = clamp(i, 0, items.length - 1);
      if (i === cur) return;
      if (cur >= 0 && bars[cur]) bars[cur].classList.remove('on');
      cur = i;
      if (bars[i]) bars[i].classList.add('on');
      const it = items[i];
      yrEl.textContent = String(it[0]);
      strip.setAttribute('aria-valuenow', i + 1);
      steps[0].disabled = i === 0;
      steps[1].disabled = i === items.length - 1;
      const title = EN ? (it[5] || it[4]) : it[4];
      const sub = EN ? (it[7] || it[6]) : it[6];
      const to = it[3] ? (EN ? ` · Turnout ${it[3]}%` : ` · ใช้สิทธิ ${it[3]}%`) : '';
      const mapId = it[8];
      const isActiveMap = mapId && String(mapId) === String(activeYear);
      const act = mapId
        ? (isActiveMap
            ? `<span class="wc-tcur">${EN ? 'Viewing this map' : 'กำลังดูแผนที่ปีนี้'}</span>`
            : `<button type="button" class="wc-tjump" data-my="${esc(mapId)}">${EN ? `Open ${it[0]} map →` : `เปิดแผนที่ปี ${it[0]} →`}</button>`)
        : '';
      infoEl.innerHTML = `<div class="wc-ttit"><span class="sw" style="background:${esc(it[2])}"></span>${esc(title)}</div>` +
        `<div class="wc-tsub">${esc(sub)}${esc(to)}</div>` + act;
      const jb = infoEl.querySelector('.wc-tjump');
      if (jb) jb.onclick = () => enterCountry(code, jb.dataset.my, false);
    }
    const at = e => {
      const r = strip.getBoundingClientRect();
      return Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * items.length);
    };
    strip.addEventListener('pointerdown', e => {
      e.stopPropagation();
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
    const matchIdx = items.findIndex(it => it[8] && String(it[8]) === String(activeYear));
    pick(matchIdx >= 0 ? matchIdx : items.length - 1);
  }


  function nationalSummaryHTML(data) {
    const isVotes = data.metric === 'votes';
    const isEV = data.metric === 'ev';
    const isSeats = !isVotes && !isEV;
    const total = isVotes ? 100 : (data.totalSeats || 465);
    const majPct = (!isVotes && data.majority) ? (data.majority / total * 100).toFixed(2) : null;
    const segs = data.standings.map(s => {
      const val = isVotes ? (s.pct || 0) : (s.total || 0);
      const w = (val / total * 100).toFixed(2);
      const tip = isVotes ? `${s.pct}%` : (isEV ? `${s.total} EV` : `${s.total}`);
      return `<div class="seg" style="width:${w}%;background:${pColor(data, s.code)}" title="${esc(pName(data, s.code))}: ${tip}"></div>`;
    }).join('');
    const items = data.standings.slice(0, 8).map(s => {
      const val = isVotes ? `${s.pct}%` : String(s.total);
      const sub = isVotes
        ? (s.votes ? `${(s.votes / 1e6).toFixed(2)}M` : '')
        : (isEV ? (s.pct != null ? `${s.pct}%` : '') : (s.smd != null ? `(${s.smd}+${s.pr})` : (s.pct != null ? `${s.pct}%` : '')));
      const canPick = isSeats && (s.total || 0) > 0;
      return `<div class="wc-natitem${canPick ? ' coal-pick' : ''}${coalitionSet.has(s.code) ? ' coal-on' : ''}"${canPick ? ` data-coal="${esc(s.code)}"` : ''}>
        ${window.EWORLD_MEDIA ? window.EWORLD_MEDIA.partyBadgeHTML(activeCode, s.code, pColor(data, s.code), 16) : `<span class="sw" style="background:${pColor(data, s.code)}"></span>`}
        <span class="nm" title="${esc(pName(data, s.code))}">${esc(isEV || isVotes ? pName(data, s.code) : pCodeShort(data, s.code))}</span>
        <span class="val">${val}</span>
        ${sub ? `<span class="dl">${sub}</span>` : ''}
      </div>`;
    }).join('');
    const hdLeft = isEV
      ? (EN ? `Electoral College (${total} EV)` : `คณะผู้เลือกตั้ง (${total} EV)`)
      : isVotes
        ? (EN ? 'National Vote Share' : 'คะแนนนิยมทั้งประเทศ')
        : (EN ? `National Seats (${total})` : `ภาพรวมทั้งประเทศ (${total} ที่นั่ง)`);
    const hdRight = majPct
      ? (EN ? `Majority ${data.majority}` : `เกณฑ์ชนะ ${data.majority}`)
      : (data.turnout ? (EN ? `Turnout ${data.turnout}%` : `ใช้สิทธิ ${data.turnout}%`) : '');
    const hemi = isSeats ? hemicycleSVGHTML(data) : '';
    const prevY = activeCode ? comparablePrevYear(activeCode, data.year) : null;
    let flipInfo = '';
    if (comparePrev && prevCompareData && curGeo) {
      let fl = 0, tot = 0;
      curGeo.regions.forEach(r => {
        const s1 = data.regionStats[r.id], s0 = prevCompareData.regionStats && prevCompareData.regionStats[r.id];
        if (s1 && s0) { tot++; if (s1.winner !== s0.winner) fl++; }
      });
      flipInfo = `<span class="wc-flipnote">${EN ? `Flipped ${fl}/${tot} vs ${prevCompareData.year}` : `พลิกสี ${fl}/${tot} พื้นที่ เทียบปี ${prevCompareData.year}`}</span>`;
    }
    const revHref = activeCode ? `reveal.html?country=${encodeURIComponent(activeCode)}&cy=${encodeURIComponent(data.year)}` : '';
    const anHref = activeCode ? `world-analytics.html?country=${encodeURIComponent(activeCode)}&cy=${encodeURIComponent(data.year)}` : '';
    const flipBtn = `<div class="wc-natacts">` +
      (prevY ? `<button type="button" class="wc-flipbtn${comparePrev ? ' on' : ''}">${comparePrev ? (EN ? `Showing flips vs ${prevY}` : `กำลังแสดงพื้นที่พลิกสีเทียบปี ${prevY}`) : (EN ? `Compare flips vs ${prevY}` : `เทียบปี ${prevY} (พลิกสี)`)}</button>` : '') +
      (revHref ? `<a class="wc-flipbtn wc-natlink" href="${revHref}">▶ ${EN ? 'Reveal' : 'ไล่เผยผล'}</a>` : '') +
      (anHref ? `<a class="wc-flipbtn wc-natlink" href="${anHref}">${EN ? 'Full Analytics ↗' : 'วิเคราะห์เต็มจอ ↗'}</a>` : '') +
      flipInfo + `</div>`;
    return `<div class="wc-natbox">
      <div class="wc-nathd">${hdLeft}<span>${hdRight}</span></div>
      ${hemi}
      ${hemi ? `<div class="wc-coalbar"></div>` : ''}
      <div class="wc-seatbar">${segs}${majPct ? `<div class="maj" style="left:${majPct}%" title="${EN ? 'Majority line' : 'เกณฑ์เสียงข้างมาก'}"></div>` : ''}</div>
      <div class="wc-natgrid" style="${isEV || isVotes ? 'grid-template-columns:1fr' : ''}">${items}</div>
      ${flipBtn}
      <div class="wc-natnote">${esc(EN ? data.noteEn : data.noteTh)}</div>
      ${worldAiBarHTML('nat', { isSeats })}
    </div>`;
  }

  function renderCountryList(q) {
    if (!curGeo || !curData) return;
    const query = (q || '').trim().toLowerCase();
    const entry = REG[activeCode];
    const unitTh = curData.regionUnitTh || entry.regionUnitTh || 'จังหวัด';
    const unitEn = curData.regionUnitEn || entry.regionUnitEn || 'Regions';

    if (query) {
      const regHits = curGeo.regions.filter(r => {
        const loc = (r.local || r.ja || '').toLowerCase();
        const st = curData.regionStats[r.id];
        const winMeta = st && curData.partyMeta[st.winner];
        return r.th.toLowerCase().includes(query) ||
          r.en.toLowerCase().includes(query) ||
          loc.includes(query) ||
          (curGeo.sub || []).some(s => s.th.includes(query) || s.en.toLowerCase().includes(query)) ||
          (JP_BLOCK_TH[r.block] || '').toLowerCase().includes(query) ||
          (st && st.winner && st.winner.toLowerCase().includes(query)) ||
          (winMeta && (winMeta.short.toLowerCase().includes(query) || winMeta.en.toLowerCase().includes(query)));
      });
      const distHits = (curData.districts || []).filter(d => {
        const pm = curData.partyMeta[d.code];
        return d.winner.toLowerCase().includes(query) ||
          (d.name || '').toLowerCase().includes(query) ||
          (d.party || '').toLowerCase().includes(query) ||
          d.code.toLowerCase().includes(query) ||
          (pm && (pm.short.toLowerCase().includes(query) || pm.en.toLowerCase().includes(query)));
      });
      let html = '';
      if (regHits.length) {
        html += `<div class="list-head">${EN ? unitEn : `${unitTh}ที่ตรงคำค้น`} <span class="cnt">${regHits.length}</span></div>`;
        html += regHits.map(regionRowHTML).join('');
      }
      if (distHits.length) {
        html += `<div class="list-head">${EN ? (curData.distUnitEn ? 'Matching constituencies' : 'Elected MPs (SMD)') : 'ส.ส. เขตที่ตรงคำค้น'} <span class="cnt">${distHits.length}</span></div>`;
        html += distHits.slice(0, 60).map(d => districtCardHTML(d, true)).join('');
      }
      const admLoaded = window.EWORLD_ADM2 && window.EWORLD_ADM2[activeCode];
      if (admLoaded && admLoaded.byReg) {
        const admHits = [];
        for (const [rid, arr] of Object.entries(admLoaded.byReg)) {
          const rObj = curGeo.regions.find(r => r.id === rid);
          for (const it of arr) {
            if (it.n.toLowerCase().includes(query)) admHits.push({ it, rid, rObj });
          }
        }
        if (admHits.length) {
          html += `<div class="list-head">${EN ? admLoaded.uEn : admLoaded.uTh} <span class="cnt">${admHits.length}</span></div>`;
          html += admHits.slice(0, 35).map(({ it, rid, rObj }) => {
            const st = curData.regionStats[rid];
            const col = st ? pColor(curData, st.winner) : '#94A3B8';
            const rLabel = rObj ? (EN ? rObj.en : rObj.th) : rid;
            return `<div class="prow wc-adm2-hit" data-reg="${esc(rid)}" data-adm2="${it.i}"><span class="dot" style="background:${col}"></span><span class="pn">${esc(it.n)}<small>${esc(rLabel)}</small></span>${ARR_SVG}</div>`;
          }).join('');
        }
      }
      if (!html) html = `<div class="empty">${EN ? 'No matching region or candidate' : 'ไม่พบพื้นที่หรือรายชื่อที่ตรงคำค้น'}</div>`;
      wcScroll.innerHTML = html;
      bindCountryListEvents();
      return;
    }

    const isRg = curData.metric === 'regime';
    wcScroll.innerHTML = (isRg ? RGM.summaryHTML(activeCode) : nationalSummaryHTML(curData)) +
      (isRg ? '' : countryTimelineHTML(activeCode)) +
      adm2CountryBarHTML(activeCode, unitTh, unitEn) +
      `<div class="list-head">${EN ? `Select ${unitEn}` : `เลือก${unitTh} (${entry.nameTh})`} <span class="cnt">${curGeo.regions.length} ${EN ? unitEn.toLowerCase() : unitTh}</span></div>` +
      curGeo.regions.map(regionRowHTML).join('') + subNoteHTML() + (isRg ? RGM.sourcesHTML(activeCode) : '');

    const mapCred = curGeo.subCredit || curData.mapCredit || 'dataofjapan/land';
    wcFoot.innerHTML = `${EN ? 'Source' : 'ที่มาข้อมูล'}: <a href="${esc(curData.sourceUrl)}" target="_blank" rel="noopener">${esc(EN ? curData.sourceLabelEn : curData.sourceLabelTh)}</a> · ${EN ? 'Map' : 'แผนที่'}: ${esc(mapCred)}`;

    syncCoalitionUI();
    applyFlipStyles();
    bindCountryTimeline(activeCode);
    bindCountryListEvents();
    wcScroll.scrollTop = 0;
  }

  function regionRowHTML(r) {
    const st = curData.regionStats[r.id];
    const col = st ? pColor(curData, st.winner) : '#CBD5E1';
    const loc = r.local || r.ja || '';
    const sub = EN ? (loc && loc !== r.en ? loc : '') : (loc && loc !== r.en ? `${r.en} · ${loc}` : r.en);
    let badge = '';
    if (st && curData.metric === 'regime') {
      badge = `<span class="wc-rgkind">${esc(RGM.kindName(activeCode, r))}</span>`;
    } else if (st) {
      if (noResult(st) && !st.seats) badge = '<b>–</b>';
      else if (st.ev != null) badge = `<b>${st.ev}</b> EV`;
      else if (curData.metric === 'seats' && st.seats != null) {
        const u = curData.oneSeat ? (EN ? (curData.distUnitEn || 'SMD') : 'เขต') : seatUnit(curData);
        badge = `<b>${st.seats}</b> ${u}`;
      } else if (st.candidates && st.candidates.length) badge = `<b>${pctTxt(st.candidates[0].pct)}</b>`;
      else badge = `<b>${st.seats || 0}</b> ${EN ? 'SMD' : 'เขต'}`;
    }
    const prevSt = comparePrev && prevCompareData && prevCompareData.regionStats && prevCompareData.regionStats[r.id];
    const flipTag = (st && prevSt && st.winner && prevSt.winner && st.winner !== prevSt.winner)
      ? `<span class="wc-flipbadge">${EN ? 'from ' + pCodeShort(prevCompareData, prevSt.winner) : 'พลิกจาก ' + pCodeShort(prevCompareData, prevSt.winner)}</span>` : '';
    return `<div class="prow wc-prow" data-reg="${esc(r.id)}">
      <span class="dot" style="background:${col}"></span>
      <span class="pn">${esc(EN ? r.en : r.th)}${flipTag}${sub ? `<small>${esc(sub)}</small>` : ''}</span>
      <span class="zc">${badge}</span>
      ${ARR_SVG}
    </div>`;
  }

  /* สถานะเขตจากวิกิพีเดีย ("LDP gain from CRA") → ข้อความสั้นตามภาษาของหน้า */
  const JP_STATUS_CODE = { DPFP: 'DPP', Ishin: 'ISHIN', Komei: 'KOMEI', Genyu: 'GENYU', Reiwa: 'REIWA' };
  function districtStatus(raw) {
    const m = /^\S+ (hold|win|gain from (.+))$/.exec(raw || '');
    if (!m) return null;
    if (m[1] === 'hold') return { gain: false, t: EN ? 'Hold' : 'รักษาที่นั่ง' };
    if (m[1] === 'win') return { gain: false, t: EN ? 'New seat' : 'เขตใหม่' };
    const from = m[2] === 'Ind.' ? (EN ? 'Ind.' : 'อิสระ') : (JP_STATUS_CODE[m[2]] || m[2]);
    const fromTx = m[2] === 'Ind.' ? from : pCodeShort(curData, from);
    return { gain: true, t: EN ? `Gain from ${fromTx}` : `พลิกจาก ${fromTx}` };
  }
  const ppGap = (a, b) => (a != null && b != null) ? (Math.round((a - b) * 10) / 10).toFixed(1) : null;

  // ปีก่อนหน้า = ปีใกล้ที่สุดที่เก่ากว่าปีที่กำลังดู (ไม่มี = แสดงแค่ผลปีนี้)
  const prevYearOf = (code, year) => REG[code].years.map(y => y.id).filter(y => +y < +year).sort((a, b) => b - a)[0];

  function districtCardHTML(d, showPref) {
    const col = pColor(curData, d.code);
    const regObj = curGeo.regions.find(r => r.id === d.region);
    const prefLabel = regObj ? (EN ? regObj.en : regObj.th) : d.region;
    const status = districtStatus(d.status);
    const gap = ppGap(d.pct, d.runnerPct);
    const init = (d.winner || '•').trim().charAt(0).toUpperCase();
    const lMatch = window.EWORLD_MEDIA ? window.EWORLD_MEDIA.leaderForCandidate(activeCode, d.winner) : null;
    const avInner = lMatch
      ? `<img class="cav-img" src="${esc(lMatch.src)}" alt="${esc(d.winner)}" loading="lazy" onerror="this.remove()">`
      : (window.EWORLD_MEDIA ? window.EWORLD_MEDIA.partyBadgeHTML(activeCode, d.code, col, 34) : esc(init));
    return `<div class="ccard wc-dcard" data-reg="${esc(d.region)}" data-no="${d.no}">
      <div class="cav${lMatch ? ' has-photo' : ''}" style="background:${col};box-shadow:0 0 0 3px var(--paper),0 0 0 4px ${col}">${avInner}${d.name ? '' : `<span class="cavno">${d.no}</span>`}</div>
      <div class="cinfo">
        <div class="ctop">
          <span class="cname">${esc(d.winner)}</span>
          ${d.name ? '' : `<span class="cdist">${showPref ? esc(prefLabel) + ' ' : ''}${EN ? 'Dist. ' : 'เขต '}${d.no}</span>`}
        </div>
        ${d.name ? `<div class="wc-dname">${EN ? '' : 'เขต '}${esc(d.name)}${showPref ? ` · ${esc(prefLabel)}` : ''}</div>` : ''}
        <div class="cbot">
          <span class="cpt"><span class="sw" style="background:${col}"></span>${esc(pName(curData, d.code))}${d.party ? ` · ${esc(d.party)}` : ''}</span>
          ${d.votes != null ? `<span class="cvt">${fmtN(d.votes)} ${EN ? 'votes' : 'คะแนน'}${d.pct != null ? ` · ${d.pct}%` : ''}</span>` : ''}
        </div>
        ${(gap != null || status || d.un) ? `<div class="crunner">
          <span>${d.un ? (EN ? 'Elected unopposed' : 'ได้รับเลือกโดยไม่มีคู่แข่ง') : d.lead != null ? (EN ? `Won by ${fmtN(d.lead)} vote${d.lead === 1 ? '' : 's'}` : `ชนะห่าง ${fmtN(d.lead)} คะแนน`) : gap != null ? (EN ? `Won by ${gap} points` : `ชนะห่าง ${gap} จุด`) : ''}</span>
          ${status ? `<span class="cstatus${status.gain ? ' gain' : ''}">${esc(status.t)}</span>` : ''}
        </div>` : ''}
        <button type="button" class="cmore wc-more" aria-expanded="false">${EN ? 'All candidates & district stats' : 'ดูผู้สมัครทุกคน & สถิติเขต'}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
      </div>
    </div>`;
  }

  /* แถวผู้สมัคร 1 คนพร้อมแท่ง % (ใช้ทั้งผลปีนี้และผลครั้งก่อน) */
  function districtBarHTML(data, name, code, votes, pct) {
    const col = pColor(data, code);
    return `<div class="wc-dbar">
      <div class="wc-dbar-t"><b>${esc(name)}</b><span>${pct != null ? pct + '%' : ''}</span></div>
      <div class="wc-dbar-s"><span class="sw" style="background:${col}"></span>${esc(pName(data, code))}${votes != null ? ` · ${fmtN(votes)} ${EN ? 'votes' : 'คะแนน'}` : ''}</div>
      <div class="wc-dbar-b"><i style="width:${clamp(pct || 0, 0, 100)}%;background:${col}"></i></div>
    </div>`;
  }
  /* ผู้สมัครทุกคนในเขต + สถิติเขต (ข้อมูลจาก candSrc ในทะเบียนประเทศ) */
  const CAND_INC = EN ? ['newcomer', 'incumbent', 'former member'] : ['หน้าใหม่', 'ส.ส. เดิม', 'อดีต ส.ส.'];
  function districtCandHTML(data, d, cand) {
    const x = cand.d[d.region + '|' + d.no];
    if (x.un) return '';   // ไม่มีคู่แข่ง จึงไม่มีการลงคะแนน (อธิบายในหมายเหตุเขต)
    const cell = (k, v) => `<div class="cdst"><span>${k}</span><b>${v}</b></div>`;
    const rows = x.c.map(([name, local, code, votes, age, inc, mark], i) => {
      const p = cand.parties[code], col = p ? p.color : pColor(data, code);  // พรรคเล็กไม่มีสีประจำ แสดงชื่อญี่ปุ่นกำกับแทน
      const none = p && p.none;  // ช่องไม่เลือกใคร (NOTA) ไม่นับอันดับ
      const dot = col ? `<span class="sw" style="background:${col}"></span>` : '';
      // ป้ายพรรคที่เขียนไว้เป็นไทยอย่างเดียว หน้าอังกฤษใช้รหัสพรรคแทน
      const lab = esc(p && !(EN && /[ก-๙]/.test(p.s)) ? p.s : pCodeShort(data, code)).replace(/^\S+/, w => `<span class="wc-pl">${dot}${w}</span>`);  // จุดสีติดกับคำแรกเสมอ
      const info = [local && `<span lang="ja">${esc(local)}</span>`, age && (EN ? 'age ' + age : age + ' ปี'), p && p.fn && esc(p.fn),
        (local || inc || cand.showNew) && CAND_INC[inc]].filter(Boolean).join(' · ');
      return `<tr${i === 0 ? ' class="win"' : ''}>
        <td class="n">${none ? '–' : i + 1}</td>
        <td class="nm">${none ? (EN ? 'None of the above' : 'ไม่เลือกใคร') : esc(name)}${info ? `<small>${info}</small>` : ''}${mark === 1 ? `<span class="wc-pr">${EN ? 'Elected via party list' : 'แพ้เขตแต่ได้เข้าสภา'}</span>` : ''}</td>
        <td class="pt">${lab}${!col && p.ja ? `<small lang="ja">${esc(p.ja)}</small>` : ''}${p && p.sub ? `<small>${esc(p.sub)}</small>` : ''}</td>
        <td class="v">${fmtN(Math.floor(votes))}</td>
        <td class="p">${(Math.round(votes / x.v * 1000) / 10).toFixed(1)}%</td>
      </tr>`;
    }).join('');
    const castTot = x.vt || ((x.b || x.nv) ? (Math.round(x.v || 0) + (x.b || 0) + (x.nv || 0)) : 0);
    const pctOfCast = n => (castTot > 0 ? ` <small>(${(n / castTot * 100).toFixed(2)}%)</small>` : '');
    return `<div class="cdstats">` +
      (x.e ? cell(EN ? 'Eligible voters' : 'ผู้มีสิทธิเลือกตั้ง', fmtN(x.e)) : '') +
      (x.t || x.vt ? cell(EN ? 'Turnout' : 'ผู้มาใช้สิทธิ', (x.t ? x.t.toFixed(2) + '%' : '') + (x.vt ? (x.t ? ` <small>(${fmtN(x.vt)})</small>` : fmtN(x.vt)) : '')) : '') +
      cell((EN ? cand.validEn : cand.validTh) || (EN ? 'Valid votes' : 'บัตรดี'), fmtN(Math.round(x.v))) +
      (x.b != null && x.b > 0 ? cell(EN ? 'Invalid ballots' : 'บัตรเสีย', fmtN(x.b) + pctOfCast(x.b)) : '') +
      (x.nv != null && x.nv > 0 ? cell(EN ? 'Blank / No vote' : 'โหวตโน / บัตรเปล่า', fmtN(x.nv) + pctOfCast(x.nv)) : '') +
      (x.ps != null && x.ps > 0 ? cell(EN ? 'Polling stations' : 'หน่วยเลือกตั้ง', fmtN(x.ps)) : '') + '</div>' +
      `<table class="cdtab"><thead><tr><th class="n">#</th><th>${EN ? 'Candidate' : 'ผู้สมัคร'}</th><th>${EN ? 'Party' : 'พรรค'}</th><th class="v">${EN ? 'Votes' : 'คะแนน'}</th><th class="p">%</th></tr></thead><tbody>${rows}</tbody></table>` +
      (x.c[0][6] === 2 ? `<div class="wc-dn">${EN ? 'Ran as an independent; the LDP admitted the winner right after the vote, so the seat counts as LDP.' : 'ลงสมัครอิสระ แล้ว LDP รับเข้าพรรคทันทีหลังชนะ ที่นั่งนี้จึงนับเป็นของ LDP'}</div>` : '');
  }
  function districtPrevHTML(d, prevYear, prev) {
    if (prev && (!(prev.districts && prev.districts.length) || prev.type !== curData.type)) return '';
    let html = `<div class="wc-dh">${EN ? `${prevYear}: winner` : `ปี ${prevYear} · ผู้ชนะ`}</div>`;
    const o = prev && (prev.districts || []).find(x => x.region === d.region && x.no === d.no);
    if (!o) return html + `<div class="cdmiss">${EN ? 'Could not load that result.' : 'โหลดผลครั้งก่อนไม่สำเร็จ'}</div>`;
    html += districtBarHTML(prev, o.winner, o.code, o.votes, o.pct);
    if (o.winner === d.winner) html += `<div class="wc-dn">${EN ? 'Same winner in both elections.' : 'ผู้ชนะรายเดิมทั้งสองครั้ง'}</div>`;   // ผู้ชนะเป็นคนหรือพรรคก็ได้
    if (/from CRA$/.test(d.status || '') || d.code === 'CRA') {
      html += `<div class="wc-dn">${EN ? 'CRA was formed before the 2026 election by the CDP and Komeito.' : 'CRA ตั้งขึ้นก่อนเลือกตั้งปี 2026 จากการรวมกันของ CDP กับ Komeito'}</div>`;
    }
    return html;
  }
  /* หมายเหตุรายเขต (n) + ผู้ชนะครั้งก่อนที่เก็บไว้ในไฟล์ผู้สมัครเลย (p) — ประเทศที่ยังไม่มีแผนที่ของปีก่อน เช่น มาเลเซีย */
  function districtExtraHTML(data, d, cand) {
    const x = cand.d[d.region + '|' + d.no];
    let html = x.n ? `<div class="wc-dn">${esc(x.n[EN ? 1 : 0])}</div>` : '';
    if (x.p) {
      const [name, key, votes, pct, sameWinner] = x.p, p = cand.parties[key];
      const label = p ? p.s + (p.sub ? ` (${p.sub})` : '') : pName(data, key);
      const meta = { partyMeta: { [key]: { short: label, en: label, color: p ? p.color : pColor(data, key) } } };
      html += `<div class="wc-dh">${EN ? `${cand.prevYear}: winner` : `ปี ${cand.prevYear} · ผู้ชนะ`}</div>` + districtBarHTML(meta, name, key, votes, pct) +
        (sameWinner ? `<div class="wc-dn">${EN ? 'Same winner in both elections.' : 'คนเดิมชนะทั้งสองครั้ง'}</div>` : '');
    }
    return html;
  }
  function districtSrcHTML(d, cand) {
    if (cand.page) {  // ประเทศที่มีหน้าผลทางการรายเขต (เช่น สหราชอาณาจักร)
      const x = cand.d[d.region + '|' + d.no], u = x.u || '', lab = x.s || [cand.srcTh, cand.srcEn];
      const href = /^https:/.test(u) ? u : cand.page + u;   // u = ส่วนต่อท้ายของ page หรือลิงก์เต็มของเขตที่ไม่มีในรายงานหลัก
      const note = x.un ? '' : EN ? curData.districtNoteEn : curData.districtNoteTh;
      return `${note ? `<div class="wc-dn">${esc(note)}</div>` : ''}<div class="wc-dn wc-dsrc">${EN ? 'Source' : 'ที่มา'}: <a href="${esc(href)}" target="_blank" rel="noopener">${esc(lab[EN ? 1 : 0])}</a></div>`;
    }
    const reg = curGeo.regions.find(r => r.id === d.region);
    const page = 'https://ja.wikipedia.org/wiki/' + encodeURIComponent(`${reg.ja}第${d.no}区`);
    const link = (href, t) => `<a href="${esc(href)}" target="_blank" rel="noopener">${t}</a>`;
    return `<div class="wc-dn wc-dsrc">${EN
      ? `Sources: ${link(cand.src, 'official results, Japan’s interior ministry')} · voters and turnout: ${link(page, 'Japanese Wikipedia')}`
      : `ที่มา: ${link(cand.src, 'รายงานผลทางการ กระทรวงมหาดไทยญี่ปุ่น')} · ผู้มีสิทธิและผู้มาใช้สิทธิ: ${link(page, 'วิกิพีเดียญี่ปุ่น')}`}</div>`;
  }
  function districtMoreHTML(data, d, cand, prevYear, prev) {
    const top = cand ? districtCandHTML(data, d, cand) :
      `<div class="cdmiss">${EN ? 'Could not load the full candidate list.' : 'โหลดรายชื่อผู้สมัครทุกคนไม่สำเร็จ'}</div>` +
      districtBarHTML(data, d.winner, d.code, d.votes, d.pct) +
      (d.runner ? districtBarHTML(data, d.runner, d.runnerCode, null, d.runnerPct) : '');
    return top + (cand ? districtExtraHTML(data, d, cand) : '') + (prevYear ? districtPrevHTML(d, prevYear, prev) : '') + (cand ? districtSrcHTML(d, cand) : '') + worldAiBarHTML('dist', { reg: d.region, no: d.no });
  }
  function toggleDistrictMore(btn) {
    const card = btn.closest('.wc-dcard');
    const open = btn.nextElementSibling;
    if (open) { open.remove(); btn.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); return; }
    const data = curData, code = activeCode, entry = REG[code];
    const d = (data.districts || []).find(x => x.region === card.dataset.reg && x.no === +card.dataset.no);
    if (!d) return;
    const prevYear = prevYearOf(code, data.year);
    const box = document.createElement('div');
    box.className = 'cdet wc-ddet';
    box.onclick = e => e.stopPropagation();
    btn.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    btn.after(box);
    const cand = () => (window.EWORLD_CAND || {})[code + '-' + data.year];
    const prev = () => (window.EWORLD_DATA || {})[code + '-' + prevYear];
    const need = [];
    if (entry.candSrc && !cand()) need.push(entry.candSrc(data.year));
    if (prevYear && !prev()) need.push(entry.dataSrc(prevYear));
    const show = () => { if (box.isConnected) box.innerHTML = districtMoreHTML(data, d, cand(), prevYear, prev()); };
    if (!need.length) { show(); return; }
    box.innerHTML = `<div class="cdmiss">${EN ? 'Loading…' : 'กำลังโหลด…'}</div>`;
    Promise.allSettled(need.map(src => loadScript(src))).then(show);
  }

﻿  /* ---- ขอบเขตเลือกตั้งระดับเขต (official subgeo) + หมุดหมายเลขเขต (.mk) + ไฮไลต์สองทาง ---- */
  function ensureSubGeo(code) {
    const cache = window.EWORLD_SUBGEO && window.EWORLD_SUBGEO[code];
    if (cache) return Promise.resolve(cache);
    const idx = window.EWORLD_SUBGEO_INDEX || {};
    if (!idx[code]) return Promise.resolve(null);
    return loadScript(idx[code])
      .then(() => (window.EWORLD_SUBGEO && window.EWORLD_SUBGEO[code]) || null)
      .catch(() => null);
  }

  function clearWcDistricts() {
    wcDistRenderSeq++;
    if (E.setMaxZoom) E.setMaxZoom(MAX_ZOOM);
    clearTimeout(wcFlashCardTimer);
    clearTimeout(wcFlashMkTimer);
    wcFlashEls.forEach(el => el && el.classList && el.classList.remove('flash'));
    wcFlashEls = [];
    wcSubG.textContent = '';
    wcMkG.textContent = '';
    wcActiveMkData = [];
    if (wcSavedFill) {
      wcSavedFill.el.setAttribute('fill', wcSavedFill.fill);
      wcSavedFill.el.classList.remove('wc-has-sub');
      wcSavedFill = null;
    }
    if (wcHiddenLabel) {
      wcHiddenLabel.style.display = '';
      wcHiddenLabel = null;
    }
  }

  function mkRadiusPx(n) {
    return n <= 1 ? 11 : n <= 4 ? 10 : n <= 10 ? 9 : n <= 22 ? 8 : n <= 45 ? 7 : n <= 75 ? 6 : 5.2;
  }

  function getSvgResScale() {
    const r = E.svg.getBoundingClientRect();
    return (r.width && r.height) ? (Math.min(r.width / E.M.width, r.height / E.M.height) || 1) : 1;
  }

  /* ---- ชื่อเขตแทนเลขบนหมุด (namePins ในทะเบียนประเทศ) ----
     ใช้เมื่อ no เป็นแค่ลำดับในไฟล์ ไม่ใช่เลขเขตจริง: หมุดเป็นจุดเปล่า ซูมจนมีที่พอเมื่อไร ชื่อจะขึ้นแทนจุด
     คิดไว้ครั้งเดียวตอนเปิดภาคว่าแต่ละชื่อเริ่มขึ้นที่ซูมเท่าไร (k) ตอนซูมจึงแค่เทียบตัวเลข ไม่ต้องตรวจชนกันทุกเฟรม */
  const NAME_PX = 11.5, NAME_LH = 1.1, NAME_DOT = 3.2;   // ขนาดอักษร · ระยะบรรทัด (เท่าของอักษร) · รัศมีจุด
  let nameCtx = null;
  function usesNamePins() { return !!(REG[activeCode] && REG[activeCode].namePins); }

  // แบ่งชื่อเป็น 1–4 บรรทัด แต่ละแบบเลือกที่บรรทัดยาวสุดสั้นที่สุด · w = ความกว้าง (เท่าของขนาดอักษร)
  function nameWraps(name) {
    if (!nameCtx) nameCtx = document.createElement('canvas').getContext('2d');
    nameCtx.font = '500 100px Kanit, sans-serif';
    const wide = t => nameCtx.measureText(t).width / 100;
    // ตัดบรรทัดที่ช่องว่าง และหลังขีดของคำที่มีขีดหลายตัว (Newcastle-under-Lyme) แต่ไม่ตัด Ross-shire
    // ให้ St อยู่กับคำถัดไป (St Pancras) และไม่ปล่อยคำเชื่อมอย่าง and ไว้บรรทัดเดียวโดด ๆ
    const parts = name.replace(/\bSt /g, 'St\u00A0').split(' ').flatMap(p => /-.*-/.test(p) ? p.match(/[^-]+-?/g) : p);
    const ws = parts.map(wide), gap = parts.map(p => p.endsWith('-') ? 0 : wide(' '));
    const best = [];
    for (let cut = 0; cut < 1 << (parts.length - 1); cut++) {
      const lines = [parts[0]];
      let w = ws[0], max = 0;
      for (let i = 1; i < parts.length; i++) {
        if (cut >> (i - 1) & 1) { max = Math.max(max, w); lines.push(parts[i]); w = ws[i]; }
        else { lines[lines.length - 1] += (gap[i - 1] ? ' ' : '') + parts[i]; w += gap[i - 1] + ws[i]; }
      }
      max = Math.max(max, w);
      const n = lines.length;
      if (n <= 4 && (!best[n] || max < best[n].w) && !lines.some(t => /^(and|of|the|upon)$/i.test(t))) best[n] = { lines, w: max };
    }
    return best.filter(Boolean);
  }

  // มุมของรูปเขต [x,y,x,y,…] ต่อวง · path ใช้ M L Z แบบพิกัดเต็ม หรือ l แบบระยะต่อจากจุดก่อน
  function pathRings(d) {
    const rings = [];
    let rel = false, start = true, x = 0, y = 0, half = null, ring = null;
    for (const t of d.match(/[a-zA-Z]|-?\d*\.?\d+/g) || []) {
      const ch = t.charCodeAt(0);
      if (ch > 64) {                        // ตัวคำสั่ง
        rel = ch > 96; start = t === 'M' || t === 'm';
        if (/z/i.test(t) && ring) { x = ring[0]; y = ring[1]; }
      } else if (half == null) half = +t;
      else {
        x = half + (rel ? x : 0); y = +t + (rel ? y : 0); half = null;
        if (start) { rings.push(ring = []); start = false; }
        ring.push(x, y);
      }
    }
    return rings;
  }

  // กล่องกว้าง 2hw สูง 2hh ที่มีจุดกลางอยู่ที่ x,y ขยายได้กี่เท่าจึงชนเส้นเขต (0 = อยู่นอกเขต หรือไม่ดีกว่า floor)
  function boxRoom(rings, x, y, hw, hh, floor) {
    let inside = false, room = Infinity;
    for (const r of rings) {
      let px = (r[r.length - 2] - x) / hw, py = (r[r.length - 1] - y) / hh;
      for (let i = 0; i < r.length; i += 2) {
        const qx = (r[i] - x) / hw, qy = (r[i + 1] - y) / hh, dx = qx - px, dy = qy - py;
        if ((qy > 0) !== (py > 0) && px - py * dx / dy > 0) inside = !inside;
        let m = Math.max(Math.abs(qx), Math.abs(qy));
        let t = (py - px) / (dx - dy);      // จุดที่เส้นเขตตัดแนวทแยงของกล่อง
        if (t > 0 && t < 1) m = Math.min(m, Math.abs(px + t * dx));
        t = -(px + py) / (dx + dy);
        if (t > 0 && t < 1) m = Math.min(m, Math.abs(px + t * dx));
        if (m < room) { room = m; if (room <= floor) return 0; }
        px = qx; py = qy;
      }
    }
    return inside ? room : 0;
  }

  // ที่วางชื่อซึ่งขึ้นได้เร็วสุดเมื่อซูมเข้า · k = ต้องมีกี่พิกเซลจอต่อ 1 หน่วยแผนที่ ชื่อจึงลงในเขตได้ทั้งคำ
  function fitName(name, d, c) {
    const parts = pathRings(d).map(r => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < r.length; i += 2) {
        x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]);
      }
      return { r, x0, y0, x1, y1, size: Math.max(x1 - x0, y1 - y0) };
    }).sort((a, b) => b.size - a.size);
    const { x0, y0, x1, y1, size } = parts[0];                            // แผ่นดินผืนใหญ่สุดของเขต
    const rings = parts.filter(p => p.size > size * 0.12).map(p => p.r);   // เกาะเล็ก ๆ ไม่มีผลกับที่วางชื่อ
    let top = null;
    for (const w of nameWraps(name)) {
      const hw = (w.w * NAME_PX + 5) / 2, hh = (((w.lines.length - 1) * NAME_LH + 0.95) * NAME_PX + 3) / 2;
      let room = 0, bx = c[0], by = c[1];
      const look = (x, y) => {
        const r = boxRoom(rings, x, y, hw, hh, room);
        if (r) { room = r; bx = x; by = y; }
      };
      look(c[0], c[1]);
      const N = 7;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) look(x0 + (i + 0.5) / N * (x1 - x0), y0 + (j + 0.5) / N * (y1 - y0));
      for (let sx = (x1 - x0) / N / 2, sy = (y1 - y0) / N / 2, n = 0; n < 4; n++, sx /= 2, sy /= 2) {
        const ox = bx, oy = by;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) look(ox + i * sx, oy + j * sy);
      }
      // ได้ที่พอ ๆ กันให้เลือกแบบบรรทัดน้อย แต่ไม่เอาบรรทัดเดียวที่ยาวมาก เพราะจะล้นไปเขตข้าง ๆ
      const score = room * [1, 1, 0.93, 0.85][w.lines.length - 1] * (w.w > 8 ? 0.75 : 1);
      if (room && (!top || score > top.score)) top = { score, k: 1 / room, lines: w.lines, x: bx, y: by, hw, hh };
    }
    return top;
  }

  // ชื่อยาวในเขตแคบ: ให้ล้นเส้นเขตได้บ้างเมื่อไม่ทับชื่อหรือจุดของเขตอื่น จะได้ขึ้นครบแม้บนจอมือถือ
  // สองกล่องห่างพอเมื่อ k ≥ (ครึ่งกว้างรวมกัน ÷ ระยะแนวนอน) หรือ (ครึ่งสูงรวมกัน ÷ ระยะแนวตั้ง) และซูมลึกกว่านั้นก็ไม่ชนอีก
  function easeNames(names, dots) {
    const SPILL = 0.6, R = NAME_DOT + 2, all = [...names].filter(([, n]) => n);
    const apart = (a, x, y, hw, hh) => Math.min((a.hw + hw) / Math.abs(a.x - x), (a.hh + hh) / Math.abs(a.y - y));
    const ks = all.map(([no, a]) => {
      let k = a.k * SPILL;
      for (const [o, b] of all) {
        if (o === no) continue;
        const d = dots.get(o);
        k = Math.max(k, apart(a, b.x, b.y, b.hw, b.hh), apart(a, d[0], d[1], R, R));
      }
      return Math.min(a.k, k);
    });
    all.forEach(([, a], i) => { a.k = ks[i]; });
    // จอเล็กซูมสุดแล้วยังตื้นกว่าจอคอม → ขยายเพดานซูมให้ชื่อขึ้นครบทุกเขตของภาคนี้ (คืนค่าเดิมใน clearWcDistricts)
    if (E.setMaxZoom) E.setMaxZoom(Math.max(MAX_ZOOM, 1.05 * Math.max(...ks) / getSvgResScale()));
  }

  function scaleWcMarkers() {
    if (!wcActiveMkData.length) return;
    const sc = E.getView().scale;
    const rs = getSvgResScale();
    const effSc = Math.max(sc, wcFitScale);
    const px = 1 / (Math.max(effSc, 0.01) * rs);
    const k = Math.max(sc, 0.01) * rs;      // พิกเซลจอต่อ 1 หน่วยแผนที่
    for (const m of wcActiveMkData) {
      const r = Math.min(m.rPx * px, m.rcap);
      m.c.setAttribute('r', r);
      if (m.nm) {
        const on = k >= m.nm.k;
        m.g.classList.toggle('named', on);
        if (on) m.t.setAttribute('transform', `translate(${m.nm.x} ${m.nm.y}) scale(${1 / k})`);   // ขนาดบนจอคงที่
      } else m.t.setAttribute('font-size', r * (m.digits >= 3 ? 0.80 : m.digits === 2 ? 1.00 : 1.18));
    }
  }

  function showDistrictTip(d, evt) {
    if (!curData || !curGeo) return;
    const reg = curGeo.regions.find(r => r.id === d.region);
    const regName = reg ? (EN ? reg.en : reg.th) : d.region;
    const col = pColor(curData, d.code);
    const title = d.name
      ? (usesNamePins() || String(d.name).startsWith(String(d.no)) ? d.name : `${d.name} (#${d.no})`)
      : `${regName} ${EN ? 'Dist.' : 'เขต'} ${d.no}`;
    const pctStr = d.pct != null ? ` · ${d.pct}%` : '';
    const runStr = d.runner
      ? `<div class="tt-mix">${EN ? '2nd' : 'อันดับ 2'}: ${esc(d.runner)}${d.runnerCode ? ` (${esc(pCodeShort(curData, d.runnerCode))}${d.runnerPct != null ? ' ' + d.runnerPct + '%' : ''})` : ''}</div>`
      : (d.lead != null ? `<div class="tt-mix">${EN ? 'Lead' : 'ชนะห่าง'} +${fmtN(d.lead)}</div>` : '');
    E.tip.innerHTML =
      `<div class="tt-prov">${esc(title)}</div>` +
      `<div class="tt-win"><span class="sw" style="background:${col}"></span>${esc(d.winner)} <span style="opacity:.78">(${esc(pCodeShort(curData, d.code))}${pctStr})</span></div>` +
      runStr;
    E.tip.classList.add('on');
    E.moveTip(evt);
  }

  function spreadPts(pts, n, cx, cy) {
    if (pts.length <= n) return pts.map(p => [p[0], p[1]]);
    let bestI = 0, bestD = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = (pts[i][0] - cx) ** 2 + (pts[i][1] - cy) ** 2;
      if (d < bestD) { bestD = d; bestI = i; }
    }
    const sel = [[pts[bestI][0], pts[bestI][1]]];
    const minD2 = new Float64Array(pts.length);
    for (let i = 0; i < pts.length; i++) {
      minD2[i] = (pts[i][0] - sel[0][0]) ** 2 + (pts[i][1] - sel[0][1]) ** 2;
    }
    while (sel.length < n) {
      let farI = 0, farD = -1;
      for (let i = 0; i < pts.length; i++) {
        if (minD2[i] > farD) { farD = minD2[i]; farI = i; }
      }
      const p = [pts[farI][0], pts[farI][1]];
      sel.push(p);
      for (let i = 0; i < pts.length; i++) {
        const d2 = (pts[i][0] - p[0]) ** 2 + (pts[i][1] - p[1]) ** 2;
        if (d2 < minD2[i]) minD2[i] = d2;
      }
    }
    return sel;
  }

  function placeFallbackMarkers(reg, regPath, recs, fitPx, rPx) {
    const N = recs.length;
    const [x0, y0, x1, y1] = reg.bb;
    const bw = Math.max(1e-3, x1 - x0), bh = Math.max(1e-3, y1 - y0);
    const cols = clamp(Math.ceil(Math.sqrt(N * 7)), 14, 32);
    const rows = clamp(Math.ceil(cols * bh / bw), 12, 32);
    const cand = [];
    const pt = E.svg.createSVGPoint ? E.svg.createSVGPoint() : null;
    const hasHit = !!(pt && regPath && typeof regPath.isPointInFill === 'function');
    if (hasHit) {
      for (let r = 0; r < rows; r++) {
        const py = y0 + ((r + 0.5) / rows) * bh;
        for (let c = 0; c < cols; c++) {
          const px = x0 + ((c + 0.5) / cols) * bw;
          pt.x = px; pt.y = py;
          if (regPath.isPointInFill(pt)) cand.push([px, py]);
        }
      }
    }
    let pos;
    if (!cand.length) {
      pos = recs.map((_, i) => {
        if (N === 1) return [reg.c[0], reg.c[1]];
        const ang = (i / N) * Math.PI * 2;
        const rad = Math.min(bw, bh) * 0.24;
        return [reg.c[0] + Math.cos(ang) * rad, reg.c[1] + Math.sin(ang) * rad];
      });
    } else if (N === 1) {
      pos = spreadPts(cand, 1, reg.c[0], reg.c[1]);
    } else {
      pos = spreadPts(cand, N, reg.c[0], reg.c[1]);
      while (pos.length < N) {
        const base = cand[pos.length % cand.length];
        const a = pos.length * 2.39996;
        pos.push([base[0] + Math.cos(a) * fitPx * 4, base[1] + Math.sin(a) * fitPx * 4]);
      }
      const rBase = rPx * fitPx;
      const minD = Math.max(rBase * 2.35, Math.sqrt((bw * bh) / Math.max(N, 1)) * 0.42);
      const iters = N > 80 ? 24 : N > 40 ? 40 : 56;
      for (let it = 0; it < iters; it++) {
        let moved = false;
        for (let i = 0; i < N; i++) {
          for (let j = i + 1; j < N; j++) {
            let dx = pos[j][0] - pos[i][0], dy = pos[j][1] - pos[i][1];
            const d = Math.hypot(dx, dy) || 1e-4;
            if (d < minD) {
              const push = (minD - d) * 0.48;
              dx = (dx / d) * push; dy = (dy / d) * push;
              const nx1 = pos[i][0] - dx, ny1 = pos[i][1] - dy;
              const nx2 = pos[j][0] + dx, ny2 = pos[j][1] + dy;
              if (!hasHit || (pt.x = nx1, pt.y = ny1, regPath.isPointInFill(pt))) { pos[i][0] = nx1; pos[i][1] = ny1; moved = true; }
              if (!hasHit || (pt.x = nx2, pt.y = ny2, regPath.isPointInFill(pt))) { pos[j][0] = nx2; pos[j][1] = ny2; moved = true; }
            }
          }
        }
        if (!moved) break;
      }
      pos.sort((a, b) => Math.round((a[1] - b[1]) / (rBase * 2.2 || 1)) || (a[0] - b[0]));
    }
    return pos;
  }

  function renderRegionDistricts(regId) {
    clearWcDistricts();
    if (!curGeo || !curData || !curData.districts || !curData.districts.length) return;
    const recs = curData.districts.filter(d => d.region === regId).sort((a, b) => a.no - b.no);
    if (!recs.length) return;
    const reg = curGeo.regions.find(r => r.id === regId);
    const regPath = regionPathEls[regId];
    if (!reg || !regPath) return;

    const seq = wcDistRenderSeq;
    const code = activeCode;
    const finish = sub => {
      if (seq !== wcDistRenderSeq || mode !== 'country' || activeCode !== code || activeRegion !== regId || !curData) return;
      const rs = getSvgResScale();
      const fitPx = 1 / (Math.max(wcFitScale, 0.01) * rs);
      const byName = usesNamePins(), names = new Map();
      const rPx = byName ? NAME_DOT : mkRadiusPx(recs.length);
      const recByNo = new Map(recs.map(d => [d.no, d]));
      const rawPolys = sub && sub.regions && sub.regions[regId];
      const matchedPolys = Array.isArray(rawPolys) ? rawPolys.filter(p => recByNo.has(p.no)) : [];
      const useSub = matchedPolys.length >= Math.max(1, Math.floor(recs.length * 0.85));

      const mkCoords = new Map();
      if (useSub) {
        wcSavedFill = { el: regPath, fill: regPath.getAttribute('fill') };
        regPath.setAttribute('fill', 'var(--paper)');
        regPath.classList.add('wc-has-sub');
        const sFrag = document.createDocumentFragment();
        for (const poly of matchedPolys) {
          const d = recByNo.get(poly.no);
          const p = document.createElementNS(NS, 'path');
          p.setAttribute('d', poly.d);
          p.setAttribute('class', 'wctam');
          p.setAttribute('fill', pColor(curData, d.code));
          p.dataset.no = String(d.no);
          if (E.canHover) {
            p.addEventListener('mouseenter', e => showDistrictTip(d, e));
            p.addEventListener('mousemove', E.moveTip);
            p.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
          }
          sFrag.appendChild(p);
          mkCoords.set(d.no, [poly.c[0], poly.c[1]]);
          if (byName) names.set(d.no, fitName(d.name, poly.d, poly.c));
        }
        wcSubG.appendChild(sFrag);
        const pts = recs.map(d => {
          const c = mkCoords.get(d.no) || [reg.c[0], reg.c[1]];
          return { no: d.no, x: c[0], y: c[1], ox: c[0], oy: c[1] };
        });
        const rBase = rPx * fitPx;
        const minD = rBase * 1.95;
        const maxDrift = rBase * 1.35;
        for (let it = 0; it < 16; it++) {
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y;
              const dist = Math.hypot(dx, dy) || 1e-4;
              if (dist < minD) {
                const push = (minD - dist) * 0.25;
                const ux = (dx / dist) * push, uy = (dy / dist) * push;
                const clampDrift = (p, nx, ny) => {
                  const ddx = nx - p.ox, ddy = ny - p.oy, dd = Math.hypot(ddx, ddy);
                  if (dd > maxDrift) { p.x = p.ox + (ddx / dd) * maxDrift; p.y = p.oy + (ddy / dd) * maxDrift; }
                  else { p.x = nx; p.y = ny; }
                };
                clampDrift(pts[i], pts[i].x - ux, pts[i].y - uy);
                clampDrift(pts[j], pts[j].x + ux, pts[j].y + uy);
              }
            }
          }
        }
        pts.forEach(p => mkCoords.set(p.no, [p.x, p.y]));
        if (byName) easeNames(names, mkCoords);
        if (sub.credit && wcFoot && !wcFoot.textContent.includes(sub.credit)) {
          wcFoot.innerHTML += ` · ${EN ? 'Constituencies' : 'ขอบเขตเขต'}: ${esc(sub.credit)}`;
        }
      } else {
        const placed = placeFallbackMarkers(reg, regPath, recs, fitPx, rPx);
        recs.forEach((d, i) => mkCoords.set(d.no, placed[i]));
      }

      const allPos = recs.map(d => mkCoords.get(d.no) || [reg.c[0], reg.c[1]]);
      const mFrag = document.createDocumentFragment();
      wcActiveMkData = [];
      recs.forEach((d, idx) => {
        const [x, y] = allPos[idx];
        let near = Infinity;
        for (let j = 0; j < allPos.length; j++) {
          if (j === idx) continue;
          const dist = Math.hypot(allPos[j][0] - x, allPos[j][1] - y);
          if (dist < near) near = dist;
        }
        const fitR = rPx * fitPx;
        const rcap = Number.isFinite(near) ? Math.max(fitR * 0.58, Math.min(fitR * 1.45, near * 0.48)) : fitR * 1.45;
        const g = document.createElementNS(NS, 'g');
        const nm = names.get(d.no);
        g.setAttribute('class', nm ? 'mk nm' : 'mk');
        g.dataset.no = String(d.no);
        g.style.setProperty('--c', pColor(curData, d.code));
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', x);
        c.setAttribute('cy', y);
        const t = document.createElementNS(NS, 'text');
        if (nm) t.setAttribute('font-size', NAME_PX);
        else {
          t.setAttribute('x', x);
          t.setAttribute('y', y);
        }
        const lbl = String(d.no);
        if (nm) nm.lines.forEach((line, i) => {
          const ts = document.createElementNS(NS, 'tspan');
          ts.setAttribute('x', 0);
          ts.setAttribute('dy', (i ? NAME_LH : 0.32 - (nm.lines.length - 1) * NAME_LH / 2) + 'em');
          ts.textContent = line;
          t.appendChild(ts);
        });
        else if (!byName) t.textContent = lbl;
        g.appendChild(c);
        g.appendChild(t);
        if (E.canHover) {
          g.addEventListener('mouseenter', e => showDistrictTip(d, e));
          g.addEventListener('mousemove', E.moveTip);
          g.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
        }
        mFrag.appendChild(g);
        wcActiveMkData.push({ g, c, t, rPx, rcap, digits: lbl.length, no: d.no, nm });
      });
      wcMkG.appendChild(mFrag);

      const lblObj = regionLabelEls.find(l => l.id === regId);
      if (lblObj && lblObj.el) {
        lblObj.el.style.display = 'none';
        wcHiddenLabel = lblObj.el;
      }

      syncMkToggle();
      scaleWcMarkers();

      if (wcPendingFlashNo != null) {
        const targetNo = wcPendingFlashNo;
        wcPendingFlashNo = null;
        setTimeout(() => flashWcCard(targetNo), 160);
      }
    };

    const idx = window.EWORLD_SUBGEO_INDEX || {};
    if (idx[code]) ensureSubGeo(code).then(finish);
    else finish(null);
  }

  // การ์ดของเขตนี้ในภาคที่เปิดอยู่ (ผลค้นหามีการ์ดหลายภาคปนกัน เลขเขตจึงซ้ำกันได้)
  const wcCardOf = no => [...wcScroll.querySelectorAll(`.wc-dcard[data-no="${no}"]`)].find(c => c.dataset.reg === activeRegion);

  function flashWcMarker(no) {
    clearTimeout(wcFlashMkTimer);
    wcFlashEls.forEach(el => el && el.classList && el.classList.remove('flash'));
    wcFlashEls = [];
    const mk = wcMkG.querySelector(`.mk[data-no="${no}"]`);
    const tam = wcSubG.querySelector(`.wctam[data-no="${no}"]`);
    const card = wcCardOf(no);
    if (tam) { tam.parentNode.appendChild(tam); tam.classList.add('flash'); wcFlashEls.push(tam); }
    if (mk) { mk.parentNode.appendChild(mk); mk.classList.add('flash'); wcFlashEls.push(mk); }
    if (card) { card.classList.add('flash'); wcFlashEls.push(card); }
    wcFlashMkTimer = setTimeout(() => {
      wcFlashEls.forEach(el => el && el.classList && el.classList.remove('flash'));
      wcFlashEls = [];
    }, 1600);
  }

  function flashWcCard(no) {
    if (activeRegion && !wcCardOf(no)) {   // แผงค้างอยู่ที่ผลค้นหาซึ่งไม่มีเขตนี้ → กลับไปรายการของภาค
      if (E.search) E.search.value = '';
      renderRegionDetail(activeRegion);
    }
    flashWcMarker(no);
    const card = wcCardOf(no);
    if (!card) return;
    if (E.isMobile()) E.expandSheet(true);
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    clearTimeout(wcFlashCardTimer);
    card.classList.add('flash');
    wcFlashCardTimer = setTimeout(() => card.classList.remove('flash'), 1600);
  }


  function bindCountryListEvents() {
    wcScroll.querySelectorAll('.wc-prow').forEach(row => {
      row.onclick = () => selectRegion(row.dataset.reg);
      row.onmouseenter = () => {
        const p = regionPathEls[row.dataset.reg];
        if (p && !activeRegion) p.classList.add('sel');
      };
      row.onmouseleave = () => {
        const p = regionPathEls[row.dataset.reg];
        if (p && !activeRegion) p.classList.remove('sel');
      };
    });
    wcScroll.querySelectorAll('.wc-dcard[data-reg]').forEach(card => {
      card.onclick = () => {
        const no = +card.dataset.no;
        if (card.dataset.reg !== activeRegion) {   // ยังไม่เปิดภาค หรือเป็นผลค้นหาของภาคอื่น → เปิดภาคนั้นก่อน
          wcPendingFlashNo = Number.isFinite(no) ? no : null;
          if (E.search) E.search.value = '';
          selectRegion(card.dataset.reg);
        } else if (Number.isFinite(no)) {
          flashWcMarker(no);
          if (E.isMobile()) E.expandSheet(false);
        }
      };
    });
    wcScroll.querySelectorAll('.wc-adm2-hit').forEach(row => {
      row.onclick = () => {
        const rid = row.dataset.reg, aid = +row.dataset.adm2;
        wcAdm2RegionPref = true;
        wcAdm2PendingFlashId = Number.isFinite(aid) ? aid : null;
        if (E.search) E.search.value = '';
        selectRegion(rid);
      };
    });
    const tgl = document.getElementById('wcAdm2ToggleBtn');
    if (tgl) tgl.onclick = () => toggleCountryAdm2(tgl);
  }

  function highlightRegion(regId) {
    Object.entries(regionPathEls).forEach(([id, p]) => {
      const m = regId && id === regId;
      p.classList.toggle('sel', !!regId && m);
      p.classList.toggle('dim', !!regId && !m);
    });
  }

  /* ---- ชั้นขอบเขตระดับอำเภอ/เทศบาล (ADM2 lazy-load: world/adm2/<รหัส>.js) ---- */
  function hasAdm2Index(code) {
    return !!((window.EWORLD_ADM2_INDEX || {})[code]);
  }
  function hasSubGeoFor(code) {
    return !!((window.EWORLD_SUBGEO_INDEX || {})[code]);
  }
  function ensureAdm2(code) {
    const cache = window.EWORLD_ADM2 && window.EWORLD_ADM2[code];
    if (cache) return Promise.resolve(cache);
    const info = (window.EWORLD_ADM2_INDEX || {})[code];
    if (!info || !info.src) return Promise.resolve(null);
    return loadScript(info.src)
      .then(() => (window.EWORLD_ADM2 && window.EWORLD_ADM2[code]) || null)
      .catch(() => null);
  }
  function clearWcAdm2() {
    wcAdm2RenderSeq++;
    clearTimeout(wcAdm2FlashTimer);
    wcAdm2FlashEls.forEach(el => el && el.classList && el.classList.remove('flash'));
    wcAdm2FlashEls = [];
    wcAdm2G.textContent = '';
    wcAdm2LabelG.textContent = '';
    wcAdm2LabelEls = [];
    lastAdm2LabelScale = -1;
    if (wcAdm2SavedFill) {
      wcAdm2SavedFill.el.classList.remove('wc-has-adm2');
      wcAdm2SavedFill = null;
    }
    if (wcAdm2HiddenLabel) {
      if (wcAdm2HiddenLabel !== wcHiddenLabel) wcAdm2HiddenLabel.style.display = '';
      wcAdm2HiddenLabel = null;
    }
  }
  function adm2CountryBarHTML(code, unitTh, unitEn) {
    const info = (window.EWORLD_ADM2_INDEX || {})[code];
    if (!info) return '';
    const uLbl = EN ? info.uEn : info.uTh;
    const btnTxt = wcAdm2CountryOn
      ? (EN ? `Showing ${fmtN(info.n)} ${uLbl} · Hide` : `กำลังแสดง ${fmtN(info.n)} ${uLbl} · ซ่อน`)
      : (EN ? `Show ${uLbl} (${fmtN(info.n)})` : `แสดงเส้น${uLbl}ทั้งประเทศ (${fmtN(info.n)})`);
    const hint = EN
      ? `Tap any ${unitEn.toLowerCase()} to zoom into its ${uLbl.toLowerCase()}.`
      : `แตะ${unitTh}บนแผนที่เพื่อซูมดูราย${info.uTh}`;
    return `<div class="wc-adm2-bar">
      <button type="button" class="wc-adm2-toggle${wcAdm2CountryOn ? ' on' : ''}" id="wcAdm2ToggleBtn">
        <span class="wc-adm2-ico" aria-hidden="true">⊞</span>
        <span>${esc(btnTxt)}</span>
      </button>
      <div class="wc-adm2-hint">${esc(hint)}</div>
    </div>`;
  }
  function adm2SwitchHTML(code, regId) {
    if (!hasAdm2Index(code) || !hasSubGeoFor(code)) return '';
    if (!(curData && curData.districts && curData.districts.some(d => d.region === regId))) return '';
    const info = window.EWORLD_ADM2_INDEX[code];
    return `<div class="wc-adm2-sw" role="tablist">
      <button type="button" class="wc-adm2-swb${!wcAdm2RegionPref ? ' on' : ''}" data-mode="sub">${EN ? 'Constituencies' : 'เขตเลือกตั้ง'}</button>
      <button type="button" class="wc-adm2-swb${wcAdm2RegionPref ? ' on' : ''}" data-mode="adm2">${esc(EN ? info.uEn : info.uTh)}</button>
    </div>`;
  }
  function showAdm2Tip(item, reg, adm, evt) {
    if (!curData || !curGeo) return;
    const entry = REG[activeCode];
    const unitTh = curData.regionUnitTh || (entry && entry.regionUnitTh) || 'จังหวัด';
    const unitEn = curData.regionUnitEn || (entry && entry.regionUnitEn) || 'region';
    const rName = reg ? (EN ? reg.en : reg.th) : '';
    const st = reg && curData.regionStats && curData.regionStats[reg.id];
    let subLine = '';
    if (curData.metric === 'regime') {
      subLine = `<div class="tt-mix">${esc(EN ? `${rName} · ${adm.u1En}` : `${rName} · เส้นเขตระดับ${adm.u1Th}`)}</div>`;
    } else if (st) {
      subLine =
        `<div class="tt-win"><span class="sw" style="background:${pColor(curData, st.winner)}"></span>${esc(rName)} · ${esc(pName(curData, st.winner))}</div>` +
        `<div class="tt-mix">${esc(EN ? `ADM2 ${adm.u1En} boundary · coloured by ${unitEn.toLowerCase()} result` : `ขอบเขตระดับ${adm.u1Th} · สีตามผลระดับ${unitTh} (ยังไม่มีผลราย${adm.u1Th})`)}</div>`;
    } else {
      subLine = `<div class="tt-mix">${esc(rName)}</div>`;
    }
    E.tip.innerHTML = `<div class="tt-prov">${esc(item.n)}</div>` + subLine;
    E.tip.classList.add('on');
    if (evt) E.moveTip(evt);
  }
  function updateAdm2Labels(force) {
    if (mode !== 'country' || !wcAdm2LabelEls.length) return;
    const sc = E.getView().scale;
    if (!force && lastAdm2LabelScale > 0 && Math.abs(sc / lastAdm2LabelScale - 1) < 0.06) return;
    lastAdm2LabelScale = sc;
    const rs = getSvgResScale();
    const px = 1 / (Math.max(sc, 0.02) * rs);
    const kept = [];
    for (const l of wcAdm2LabelEls) {
      const screenPx = clamp(9.2 + Math.log10(Math.max(10, l.area)) * 0.55, 9.2, 11.8);
      const fs = screenPx * px;
      l.el.setAttribute('font-size', fs);
      l.el.setAttribute('stroke-width', fs * 0.24);
      const b = l.el.getBBox(), pad = fs * 0.24;
      const x0 = b.x - pad, y0 = b.y - pad, x1 = b.x + b.width + pad, y1 = b.y + b.height + pad;
      let ok = true;
      for (const k of kept) {
        if (!(x1 < k[0] || x0 > k[2] || y1 < k[1] || y0 > k[3])) { ok = false; break; }
      }
      if (ok) { kept.push([x0, y0, x1, y1]); l.el.classList.add('show'); }
      else l.el.classList.remove('show');
    }
  }
  function flashAdm2(admId, fromMap) {
    clearTimeout(wcAdm2FlashTimer);
    wcAdm2FlashEls.forEach(el => el && el.classList && el.classList.remove('flash'));
    wcAdm2FlashEls = [];
    const pathEl = wcAdm2G.querySelector(`.wcadm2[data-adm2="${admId}"]`);
    const chipEl = wcScroll.querySelector(`.wc-adm2-chip[data-adm2="${admId}"]`);
    if (pathEl) {
      pathEl.parentNode.appendChild(pathEl);
      pathEl.classList.add('flash');
      wcAdm2FlashEls.push(pathEl);
    }
    if (chipEl) {
      chipEl.classList.add('flash');
      wcAdm2FlashEls.push(chipEl);
      if (fromMap) chipEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (!E.canHover && pathEl && pathEl._admItem) {
      const adm = window.EWORLD_ADM2 && window.EWORLD_ADM2[activeCode];
      const reg = curGeo && curGeo.regions.find(r => r.id === pathEl.dataset.reg);
      if (adm) {
        showAdm2Tip(pathEl._admItem, reg, adm, null);
        E.tip.style.left = '50%';
        E.tip.style.top = '88px';
        E.tip.style.transform = 'translateX(-50%)';
      }
    }
    wcAdm2FlashTimer = setTimeout(() => {
      wcAdm2FlashEls.forEach(el => el && el.classList && el.classList.remove('flash'));
      wcAdm2FlashEls = [];
      if (!E.canHover) { E.tip.classList.remove('on'); E.tip.style.transform = ''; }
    }, 1800);
  }
  function renderAdm2PanelBox(adm, regId, items) {
    const box = document.getElementById('wcAdm2Box');
    if (!box || !items.length) return;
    const entry = REG[activeCode];
    const unitTh = curData.regionUnitTh || (entry && entry.regionUnitTh) || 'จังหวัด';
    const unitEn = curData.regionUnitEn || (entry && entry.regionUnitEn) || 'region';
    const sorted = items.slice().sort((a, b) => a.n.localeCompare(b.n, 'en'));
    const limit = 60;
    let expanded = false;
    let qStr = '';

    const drawChips = () => {
      const q = qStr.trim().toLowerCase();
      const filtered = q ? sorted.filter(it => it.n.toLowerCase().includes(q)) : sorted;
      const shown = (expanded || q) ? filtered : filtered.slice(0, limit);
      const listEl = box.querySelector('.wc-adm2-chips');
      const moreBtn = box.querySelector('.wc-adm2-more');
      if (listEl) {
        listEl.innerHTML = shown.length
          ? shown.map(it => `<button type="button" class="wc-adm2-chip" data-adm2="${it.i}">${esc(it.n)}</button>`).join('')
          : `<span class="wc-adm2-none">${EN ? 'No match' : 'ไม่พบชื่อที่ตรงคำค้น'}</span>`;
        listEl.querySelectorAll('.wc-adm2-chip').forEach(btn => {
          btn.onclick = () => {
            flashAdm2(+btn.dataset.adm2, false);
            if (E.isMobile()) E.expandSheet(false);
          };
          if (E.canHover) {
            btn.onmouseenter = () => {
              const p = wcAdm2G.querySelector(`.wcadm2[data-adm2="${btn.dataset.adm2}"]`);
              if (p) p.classList.add('hov');
            };
            btn.onmouseleave = () => {
              const p = wcAdm2G.querySelector(`.wcadm2[data-adm2="${btn.dataset.adm2}"]`);
              if (p) p.classList.remove('hov');
            };
          }
        });
      }
      if (moreBtn) {
        const rem = filtered.length - shown.length;
        moreBtn.style.display = rem > 0 ? '' : 'none';
        moreBtn.textContent = EN ? `Show all ${filtered.length}` : `แสดงครบทั้งหมด ${filtered.length} แห่ง (+${rem})`;
      }
    };

    const noteTxt = curData.metric === 'regime'
      ? (EN ? `Official ${adm.year} ADM2 boundaries (${adm.credit}). Tap a name to highlight on the map.` : `เส้นเขตปกครองระดับ${adm.u1Th} ปี ${adm.year} (${adm.credit}) · แตะชื่อเพื่อไฮไลต์บนแผนที่`)
      : (EN ? `Official ${adm.year} ADM2 boundaries (${adm.credit}) · coloured by ${unitEn.toLowerCase()} result. Tap a name to highlight on the map.` : `เส้นเขตระดับ${adm.u1Th} ปี ${adm.year} (${adm.credit}) · สีตามผลระดับ${unitTh} · แตะชื่อเพื่อไฮไลต์บนแผนที่`);

    box.innerHTML = `<div class="wc-adm2-sec">
      <div class="wc-adm2-hd">
        <span>${esc(EN ? adm.uEn : adm.uTh)}</span>
        <span class="cnt">${items.length}</span>
      </div>
      ${items.length > 12 ? `<input type="search" class="wc-adm2-q" placeholder="${esc(EN ? `Filter ${adm.uEn.toLowerCase()}...` : `ค้นหา${adm.u1Th}ใน${unitTh}นี้...`)}" autocomplete="off">` : ''}
      <div class="wc-adm2-chips"></div>
      <button type="button" class="wc-adm2-more" style="display:none"></button>
      <div class="wc-adm2-note">${esc(noteTxt)}</div>
    </div>`;

    const inp = box.querySelector('.wc-adm2-q');
    if (inp) inp.oninput = () => { qStr = inp.value; drawChips(); };
    const moreBtn = box.querySelector('.wc-adm2-more');
    if (moreBtn) moreBtn.onclick = () => { expanded = true; drawChips(); };
    drawChips();
  }
  function renderRegionAdm2(regId) {
    clearWcAdm2();
    if (!curGeo || !curData || !hasAdm2Index(activeCode)) return;
    const reg = curGeo.regions.find(r => r.id === regId);
    const regPath = regionPathEls[regId];
    if (!reg || !regPath) return;

    const seq = ++wcAdm2RenderSeq;
    const code = activeCode;
    ensureAdm2(code).then(adm => {
      if (seq !== wcAdm2RenderSeq || mode !== 'country' || activeCode !== code || activeRegion !== regId || !curData || !adm) return;
      const items = (adm.byReg && adm.byReg[regId]) || [];
      if (!items.length) return;

      const st = curData.regionStats && curData.regionStats[regId];
      const fill = st ? pColor(curData, st.winner) : '#CBD5E1';
      wcAdm2SavedFill = { el: regPath };
      regPath.classList.add('wc-has-adm2');

      const pFrag = document.createDocumentFragment();
      const lFrag = document.createDocumentFragment();
      wcAdm2LabelEls = [];

      for (const it of items) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', it.d);
        p.setAttribute('class', 'wcadm2');
        p.setAttribute('fill-rule', 'evenodd');
        p.setAttribute('fill', fill);
        p.dataset.reg = regId;
        p.dataset.adm2 = String(it.i);
        p._admItem = it;
        if (E.canHover) {
          p.addEventListener('mouseenter', e => showAdm2Tip(it, reg, adm, e));
          p.addEventListener('mousemove', E.moveTip);
          p.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
        }
        pFrag.appendChild(p);

        const t = document.createElementNS(NS, 'text');
        t.setAttribute('class', 'wcadm2lbl');
        t.setAttribute('x', it.c[0]);
        t.setAttribute('y', it.c[1]);
        t.textContent = it.n;
        lFrag.appendChild(t);
        wcAdm2LabelEls.push({ id: it.i, el: t, area: it.a || 1 });
      }
      wcAdm2G.appendChild(pFrag);
      wcAdm2LabelG.appendChild(lFrag);

      const lblObj = regionLabelEls.find(l => l.id === regId);
      if (lblObj && lblObj.el) {
        lblObj.el.style.display = 'none';
        wcAdm2HiddenLabel = lblObj.el;
      }

      if (adm.credit && wcFoot && !wcFoot.textContent.includes(adm.credit)) {
        wcFoot.innerHTML += ` · ${EN ? 'ADM2' : 'ขอบเขต' + adm.u1Th}: ${esc(adm.credit)}`;
      }
      renderAdm2PanelBox(adm, regId, items);
      updateAdm2Labels(true);

      if (wcAdm2PendingFlashId != null) {
        const tid = wcAdm2PendingFlashId;
        wcAdm2PendingFlashId = null;
        setTimeout(() => flashAdm2(tid, true), 180);
      }
    });
  }
  function renderCountryAdm2() {
    clearWcAdm2();
    if (!curGeo || !curData || !hasAdm2Index(activeCode) || activeRegion) return;
    const seq = ++wcAdm2RenderSeq;
    const code = activeCode;
    ensureAdm2(code).then(adm => {
      if (seq !== wcAdm2RenderSeq || mode !== 'country' || activeCode !== code || activeRegion || !wcAdm2CountryOn || !adm) return;
      const regById = new Map(curGeo.regions.map(r => [r.id, r]));
      const singleFill = curGeo.regions.length === 1 && !curGeo.sub;
      if (singleFill) {
        const onlyPath = regionPathEls[curGeo.regions[0].id];
        if (onlyPath) { wcAdm2SavedFill = { el: onlyPath }; onlyPath.classList.add('wc-has-adm2'); }
      }
      const pFrag = document.createDocumentFragment();
      for (const [rid, items] of Object.entries(adm.byReg || {})) {
        const reg = regById.get(rid);
        const st = singleFill && curData.regionStats && curData.regionStats[rid];
        const col = singleFill ? (st ? pColor(curData, st.winner) : '#CBD5E1') : 'transparent';
        for (const it of items) {
          const p = document.createElementNS(NS, 'path');
          p.setAttribute('d', it.d);
          p.setAttribute('class', singleFill ? 'wcadm2' : 'wcadm2 wc-adm2-all');
          p.setAttribute('fill-rule', 'evenodd');
          p.setAttribute('fill', col);
          p.dataset.reg = rid;
          p.dataset.adm2 = String(it.i);
          p._admItem = it;
          if (E.canHover) {
            p.addEventListener('mouseenter', e => showAdm2Tip(it, reg, adm, e));
            p.addEventListener('mousemove', E.moveTip);
            p.addEventListener('mouseleave', () => E.tip.classList.remove('on'));
          }
          pFrag.appendChild(p);
        }
      }
      wcAdm2G.appendChild(pFrag);
      if (adm.credit && wcFoot && !wcFoot.textContent.includes(adm.credit)) {
        wcFoot.innerHTML += ` · ${EN ? 'ADM2' : 'ขอบเขต' + adm.u1Th}: ${esc(adm.credit)}`;
      }
      const tgl = document.getElementById('wcAdm2ToggleBtn');
      const info = (window.EWORLD_ADM2_INDEX || {})[code];
      if (tgl && info) {
        tgl.classList.add('on');
        const sp = tgl.querySelector('span:last-child');
        if (sp) sp.textContent = EN ? `Showing ${fmtN(info.n)} ${info.uEn} · Hide` : `กำลังแสดง ${fmtN(info.n)} ${info.uTh} · ซ่อน`;
      }
    });
  }
  function toggleCountryAdm2(btn) {
    if (!hasAdm2Index(activeCode)) return;
    wcAdm2CountryOn = !wcAdm2CountryOn;
    const info = window.EWORLD_ADM2_INDEX[activeCode];
    if (wcAdm2CountryOn) {
      if (btn) {
        btn.classList.add('on');
        const sp = btn.querySelector('span:last-child');
        if (sp) sp.textContent = EN ? 'Loading boundaries…' : 'กำลังโหลดขอบเขต…';
      }
      renderCountryAdm2();
    } else {
      clearWcAdm2();
      if (btn && info) {
        btn.classList.remove('on');
        const sp = btn.querySelector('span:last-child');
        if (sp) sp.textContent = EN ? `Show ${info.uEn} (${fmtN(info.n)})` : `แสดงเส้น${info.uTh}ทั้งประเทศ (${fmtN(info.n)})`;
      }
    }
  }
  function applyRegionLayers(regId) {
    const useSubGeoOnly = hasSubGeoFor(activeCode) && curData && curData.districts && curData.districts.some(d => d.region === regId);
    if (useSubGeoOnly && !wcAdm2RegionPref) {
      clearWcAdm2();
      renderRegionDistricts(regId);
    } else if (useSubGeoOnly && wcAdm2RegionPref) {
      clearWcDistricts();
      renderRegionAdm2(regId);
    } else {
      renderRegionDistricts(regId);
      if (hasAdm2Index(activeCode)) renderRegionAdm2(regId);
      else clearWcAdm2();
    }
  }

  function selectRegion(regId) {
    if (!curGeo || !curData) return;
    const reg = curGeo.regions.find(r => r.id === regId);
    if (!reg) return;
    activeRegion = regId;
    highlightRegion(regId);
    wcFitScale = flyToBBox(reg.bb, E.isMobile() ? 0.56 : 0.72, 720);
    renderRegionDetail(regId);
    applyRegionLayers(regId);
    if (E.isMobile()) E.expandSheet(true);
  }

  function backToCountryAll() {
    const entry = REG[activeCode];
    clearWcDistricts();
    clearWcAdm2();
    activeRegion = null;
    highlightRegion(null);
    if (entry) flyToBBox(entry.bbox, E.isMobile() ? 0.70 : 0.78, 720);
    renderCountryList('');
    if (wcAdm2CountryOn && hasAdm2Index(activeCode)) renderCountryAdm2();
    E.expandSheet(false);
  }

  function candidateBarCardHTML(c, idx, data) {
    const col = pColor(data, c.code);
    const isWin = idx === 0;
    const barW = clamp(c.pct || 0, 0, 100);
    return `<div class="wc-candcard${isWin ? ' win' : ''}" style="--wc-c:${col}">
      <div class="wc-candrow">
        <div class="wc-candrank">${idx + 1}</div>
        <div class="wc-candinfo">
          <div class="wc-candtop">
            <span class="wc-candnm">${keepWords(candName(data, c))}</span>
            <span class="wc-candpct">${pctTxt(c.pct)}</span>
          </div>
          <div class="wc-candsub">
            <span>${esc(pName(data, c.code))}${c.votes ? ` · ${fmtN(c.votes)} ${EN ? 'votes' : 'คะแนน'}` : ''}</span>
            ${c.ev > 0 ? `<span class="wc-candev">${c.ev} EV</span>` : ''}
          </div>
        </div>
      </div>
      <div class="wc-candbar"><i style="width:${barW}%"></i></div>
    </div>`;
  }

  function renderRegionDetail(regId) {
    if (!curGeo || !curData) return;
    const entry = REG[activeCode];
    const reg = curGeo.regions.find(r => r.id === regId);
    const st = curData.regionStats[regId];
    if (!reg || !st) return;

    const unitTh = curData.regionUnitTh || entry.regionUnitTh || 'จังหวัด';
    const unitEn = curData.regionUnitEn || entry.regionUnitEn || 'regions';
    const loc = reg.local || reg.ja || '';

    const admSw = adm2SwitchHTML(activeCode, regId);
    const admBox = hasAdm2Index(activeCode) ? '<div id="wcAdm2Box"></div>' : '';
    if (curData.metric === 'regime') {
      wcScroll.innerHTML = `<div class="dback" id="wcDback">‹ ${EN ? `All ${curGeo.regions.length} ${unitEn.toLowerCase()}` : `กลับไปทุก${unitTh} (${curGeo.regions.length})`}</div>` +
        RGM.regionHTML(activeCode, reg) + admBox;
    } else if (curData.districts && curData.districts.some(d => d.region === regId)) {
      const recs = curData.districts.filter(d => d.region === regId).sort((a, b) => a.no - b.no);
      const blockLabel = EN ? reg.block : (JP_BLOCK_TH[reg.block] || reg.block);
      const pills = mixList(st).map(m =>
        `<span class="wc-mpill"><span class="sw" style="background:${pColor(curData, m.code)}"></span>${esc(pCodeShort(curData, m.code))} <b>${m.seats}</b></span>`
      ).join('');
      const hasSubMap = !!((window.EWORLD_SUBGEO_INDEX || {})[activeCode]);
      const subBadge = hasSubMap ? `<span class="wc-subbadge">${EN ? 'Constituency map' : 'แผนที่รายเขต'}</span>` : '';
      const distHint = EN
        ? (usesNamePins() ? 'Tap a constituency on the map, or tap a card below to highlight it. Zoom in to see constituency names.' : hasSubMap ? 'Tap a constituency or numbered marker on the map, or tap a card below to highlight it.' : 'Tap a numbered marker on the map, or tap a card below to flash its marker.')
        : (usesNamePins() ? 'แตะเขตบนแผนที่ หรือแตะการ์ดด้านล่างเพื่อกะพริบตำแหน่งเขต · ซูมเข้าเพื่อดูชื่อเขต' : hasSubMap ? 'แตะเขตหรือวงหมายเลขบนแผนที่ หรือแตะการ์ดด้านล่างเพื่อกระพริบตำแหน่งเขตบนแผนที่' : 'แตะวงหมายเลขเขตบนแผนที่ หรือแตะการ์ดด้านล่างเพื่อกระพริบจุดบนแผนที่');
      wcScroll.innerHTML =
        `<div class="dback" id="wcDback">‹ ${EN ? `All ${curGeo.regions.length} ${unitEn.toLowerCase()}` : `กลับไปทุก${unitTh} (${curGeo.regions.length} ${unitTh})`}</div>` +
        `<div class="dhead">
          <div class="dn">${esc(EN ? reg.en : reg.th)} <span style="font-size:.82rem;font-weight:400;color:var(--muted)">${esc(loc)}</span>${subBadge}</div>
          <div class="dmeta">
            <span>${recs.length} ${EN ? (curData.distUnitEn || 'SMDs') : 'เขตเลือกตั้ง'}${blockLabel ? ` · ${esc(EN ? `${blockLabel} block` : `กลุ่มสัดส่วน ${blockLabel}`)}` : ''}</span>
            ${winPillHTML(st, EN ? 'Lead' : 'นำ')}
          </div>
        </div>` +
        `<div class="wc-mixpills">${pills}</div>` +
        admSw +
        `<div class="dnote">${distHint}</div>` +
        worldAiBarHTML('reg', { reg: regId }) +
        (hasSubGeoFor(activeCode) && wcAdm2RegionPref ? admBox : recs.map(d => districtCardHTML(d, false)).join('') + admBox);
    } else {
      const pills = [];
      if (st.ev != null) pills.push(`<span class="wc-mpill">${EN ? 'Electoral Votes' : 'คณะผู้เลือกตั้ง'} <b>${st.ev} EV</b></span>`);
      if (st.seats != null) pills.push(`<span class="wc-mpill">${curData.seatUnitTh ? (EN ? 'Total' : 'จำนวน') : (EN ? 'Total Seats' : 'จำนวนที่นั่ง')} <b>${st.seats} ${seatUnit(curData)}</b></span>`);
      if (st.marginPct != null) pills.push(`<span class="wc-mpill">${EN ? 'Margin' : 'ส่วนต่าง'} <b>+${st.marginPct}%</b></span>`);
      if (st.turnout != null) pills.push(`<span class="wc-mpill">${EN ? 'Turnout' : 'ผู้มาใช้สิทธิ'} <b>${st.turnout}%</b></span>`);
      if (st.totalVotes) pills.push(`<span class="wc-mpill">${EN ? 'Total votes' : 'รวมคะแนน'} <b>${fmtN(st.totalVotes)}</b></span>`);
      wcScroll.innerHTML =
        `<div class="dback" id="wcDback">‹ ${EN ? `All ${curGeo.regions.length} ${unitEn.toLowerCase()}` : `กลับไปทุก${unitTh} (${curGeo.regions.length} ${unitTh})`}</div>` +
        `<div class="dhead">
          <div class="dn">${esc(EN ? reg.en : reg.th)} ${loc && loc !== reg.en ? `<span style="font-size:.82rem;font-weight:400;color:var(--muted)">${esc(loc)}</span>` : ''}</div>
          <div class="dmeta">
            <span>${esc(EN ? curData.titleEn : curData.titleTh)}</span>
            ${winPillHTML(st, EN ? 'Winner' : 'ชนะ')}
          </div>
        </div>` +
        (pills.length ? `<div class="wc-statpills">${pills.join('')}</div>` : '') +
        ((EN ? (st.noteEn || st.note || st.noteTh) : (st.noteTh || st.note || st.noteEn)) ? `<div class="dnote">${esc(EN ? (st.noteEn || st.note || st.noteTh) : (st.noteTh || st.note || st.noteEn))}</div>` : '') +
        (st.candidates || []).map((c, idx) => candidateBarCardHTML(c, idx, curData)).join('') +
        worldAiBarHTML('reg', { reg: regId }) + admBox;
    }

    wcScroll.querySelectorAll('.wc-adm2-swb').forEach(btn => {
      btn.onclick = () => {
        const wantAdm2 = btn.dataset.mode === 'adm2';
        if (wantAdm2 === wcAdm2RegionPref) return;
        wcAdm2RegionPref = wantAdm2;
        renderRegionDetail(regId);
        applyRegionLayers(regId);
      };
    });
    const backBtn = document.getElementById('wcDback');
    if (backBtn) backBtn.onclick = () => backToCountryAll();
    wcScroll.querySelectorAll('.wc-dcard[data-no]').forEach(card => {
      card.onclick = e => {
        if (e.target.closest && e.target.closest('button, a, .wc-ddet')) return;
        const no = +card.dataset.no;
        if (Number.isFinite(no)) {
          flashWcMarker(no);
          if (E.isMobile()) E.expandSheet(false);
        }
      };
    });
    wcScroll.scrollTop = 0;
  }

  function updateUrl(c, yr) {
    try {
      const u = new URL(location.href);
      u.searchParams.delete('world');
      u.searchParams.delete('country');
      u.searchParams.delete('cy');
      if (c === 'world') u.searchParams.set('world', '1');
      else if (c) {
        u.searchParams.set('country', c);
        if (yr) u.searchParams.set('cy', yr);
      }
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (_) {}
  }

  function pointInBB(x, y, bb, pad) {
    const p = pad || 0;
    return x >= bb[0] - p && x <= bb[2] + p && y >= bb[1] - p && y <= bb[3] + p;
  }

  // ระยะจากจุดถึงรูปประเทศบนแผนที่โลก (หน่วยแผนที่) อยู่ข้างใน = 0 · path มีแต่ M L Z
  function distToShape(c, x, y) {
    c.rings = c.rings || c.d.split('M').slice(1).map(r => r.replace('Z', '').split('L').map(p => p.split(',').map(Number)));
    let inside = false, best = Infinity;
    for (const ring of c.rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ax, ay] = ring[j], dx = ring[i][0] - ax, dy = ring[i][1] - ay;
        if ((ay > y) !== (ay + dy > y) && x < dx * (y - ay) / dy + ax) inside = !inside;
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
      }
    }
    return inside ? 0 : best;
  }

  // ประเทศที่จุดนี้ชี้อยู่: จุดบอกตำแหน่ง → รูปประเทศ (ประเทศจิ๋ววาดทับเพื่อนบ้าน จึงมาก่อน) → ในทะเลใช้ประเทศที่ใกล้สุด
  // กรอบสี่เหลี่ยมใช้ตัดสินไม่ได้: กรอบของรัสเซียคลุมครึ่งโลก · ข้ามวาติกัน ซูมเข้าโรมต้องได้แผนที่อิตาลี
  function countryAt(x, y) {
    let hit = null, best = 8 * lastWlPx;
    for (const it of worldLabelEls) {
      const d = it.isLit && it.id !== '336' ? Math.hypot(x - it.cx, y - it.cy) : Infinity;
      if (d < best) { best = d; hit = worldCountryById[it.id]; }
    }
    if (hit) return hit;
    best = Infinity;
    for (const c of worldGeo.countries) {
      const b = c.bb;
      if (c.id === '336' || Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])) > best) continue;
      const d = distToShape(c, x, y) - (c.micro ? 1 : 0);
      if (d < best) { best = d; hit = c; }
    }
    return hit;
  }

  let prevSc = 0;
  E.onViewChange((sc, tx, ty, light, aim) => {
    if (!worldLoaded) return;
    const zoomingOut = sc < prevSc - 1e-6;
    prevSc = sc;
    if (mode === 'world' || sc < 0.48) updateWorldLabels(sc, !light && Math.abs(sc - lastWlSc) > 1e-6);
    else if (RGM) RGM.onScale(sc, E);
    if (!light) lastWlSc = sc;
    if (mode === 'country') {
      if (wcActiveMkData.length) scaleWcMarkers();
      if (!light) {
        updateCountryLabels(false);
        if (wcAdm2LabelEls.length) updateAdm2Labels(false);
      }
    }

    if (isTransitioning || light) return;

    if (mode === 'th') {
      if (sc < 0.40) {
        enterWorldOverview(false);
      }
    } else if (mode === 'country') {
      const exitTh = Math.min(countryBaseScale * 0.45, 0.35);
      if (sc < exitTh) {
        enterWorldOverview(false);
      }
    } else if (mode === 'world' && worldViewMode === 'election' && worldFilter !== 'special' && !zoomingOut) {   // ดูเฉพาะระบอบพิเศษอยู่ = ซูมได้อิสระ
      // ซูมเข้า = ดูตรงที่ชี้ (เคอร์เซอร์/กลางสองนิ้ว) · ลากแผนที่ = ดูกลางจอ · ซูมออกไม่เปิดประเทศไหนเลย
      const x = ((aim ? aim[0] : E.M.width / 2) - tx) / sc;
      const y = ((aim ? aim[1] : E.M.height / 2) - ty) / sc;
      // การ์ดละเอียดเปิดอยู่และแผนที่ยังอยู่แถวประเทศนั้น: ขยับนิดเดียวอย่าเพิ่งกระโดดเข้าประเทศข้าง ๆ
      const pc = activeProfileId && worldCountryById[activeProfileId];
      const hold = !!pc && (!!((window.EWORLD_PROFILES || {})[activeProfileId] || {}).detail || (!!SPC && SPC.has(activeProfileId))) && pointInBB(x, y, pc.bb, 280);
      const c = countryAt(x, y);
      const entry = c && litByWorldId[c.id];          // ไม่มีแผนที่ให้เข้า (ระบอบพิเศษ ดินแดน) = อยู่หน้าโลกต่อ
      if (!entry || (hold && c !== pc)) return;
      // ประเทศจิ๋ววาดบนแผนที่โลกเป็นหกเหลี่ยม ±46×40 ใหญ่กว่าตัวจริงมาก: วัดจากรูปนั้น แล้วค่อยพาไปที่ตัวประเทศ
      const box = c.micro ? [c.c[0] - 46, c.c[1] - 40, c.c[0] + 46, c.c[1] + 40] : entry.bbox;
      if (sc <= Math.max(entry.native ? 0.65 : 0.14, computeFit(box, 0.78).s * 0.65)) return;
      // ดินแดนไกลที่แผนที่ของประเทศนั้นไม่ได้วาด (อะแลสกา เฟรนช์เกียนา สฟาลบาร์) = อยู่หน้าโลกต่อ
      if (!pointInBB(x, y, box, Math.max(120, (box[2] - box[0]) * 0.12))) return;
      if (entry.native) { enterThailand(false); return; }
      enterCountry(entry.id, null, false);
      if (c.micro) {                                  // ไปทันที ไม่บิน: การหมุนล้อครั้งถัดไปจะตัดการบินกลางทาง
        const v = computeFit(entry.bbox, E.isMobile() ? 0.70 : 0.78);
        E.flyTo(v.s, v.tx, v.ty, 0);
      }
    }
  });

  function handleTap(downEl) {
    if (!downEl) return false;

    const wl = downEl.closest && downEl.closest('.wl-lit');
    if (wl && wl.dataset.code) {
      openCountry(wl.dataset.code);
      return true;
    }
    if (wl && wl.dataset.wid) {   // หมุดสถานะของ special.js
      openProfile(wl.dataset.wid);
      return true;
    }

    const wmk = downEl.closest && downEl.closest('.wc-mkg .mk');
    if (wmk && wmk.dataset.no) {
      flashWcCard(+wmk.dataset.no);
      return true;
    }
    if (downEl.classList && downEl.classList.contains('wctam') && downEl.dataset.no) {
      flashWcCard(+downEl.dataset.no);
      return true;
    }

    if (downEl.classList && downEl.classList.contains('wcadm2')) {
      const rid = downEl.dataset.reg;
      const aid = +downEl.dataset.adm2;
      if (!activeRegion && rid && curGeo && curGeo.regions.length > 1) {
        selectRegion(rid);
        return true;
      }
      if (Number.isFinite(aid)) {
        flashAdm2(aid, true);
        return true;
      }
    }

    if (downEl.classList && downEl.classList.contains('wcpv')) {
      const regId = downEl.dataset.reg;
      if (regId) {
        if (activeRegion === regId) backToCountryAll();
        else selectRegion(regId);
        return true;
      }
    }

    if (downEl.classList && downEl.classList.contains('wco')) {
      const wid = downEl.dataset.wid;
      const code = downEl.dataset.code;
      const prof = (window.EWORLD_PROFILES || {})[wid];
      if (worldViewMode === 'gov' && mode === 'world' && prof) {
        const c = worldCountryById[wid];
        pingCountry(wid);
        if (c) flyToBBox(c.bb, 0.45, 720);
        renderProfileCard(wid);
        if (E.isMobile()) E.expandSheet(true);
        return true;
      }
      if (code && REG[code]) {
        openCountry(code);
        return true;
      }
      const c = worldCountryById[wid];
      if (c && prof) {
        pingCountry(wid);
        if (mode !== 'world') enterWorldOverview(false);
        flyToBBox(c.bb, 0.45, 720);
        renderProfileCard(wid);
        if (E.isMobile()) E.expandSheet(true);
        return true;
      }
      if (c) {
        pingCountry(c.id);
        if (mode !== 'world') enterWorldOverview(false);
        if (!E.canHover) {
          E.tip.innerHTML = `<div class="tt-prov">${esc(EN ? c.en : c.th)}</div>` +
            `<div style="font-size:.76rem;opacity:.82">${EN ? 'Election data coming soon' : 'ยังไม่เปิดข้อมูลเลือกตั้ง · ทยอยเพิ่มทีละประเทศ'}</div>`;
          E.tip.style.left = '50%';
          E.tip.style.top = '88px';
          E.tip.style.transform = 'translateX(-50%)';
          E.tip.classList.add('on');
          setTimeout(() => { E.tip.classList.remove('on'); E.tip.style.transform = ''; }, 2400);
        }
        return true;
      }
    }

    if (mode !== 'th' && downEl.classList && downEl.classList.contains('pv')) {
      openCountry('th');
      return true;
    }

    return false;
  }

  window.EWORLD = {
    isActive: () => mode !== 'th',
    getMode: () => mode,
    handleTap,
    renderSearch: q => {
      if (mode === 'world') renderWorldPanel(q);
      else if (mode === 'country') renderCountryList(q);
    },
    onReset: () => {
      if (mode === 'country') {
        if (activeRegion) backToCountryAll();
        else if (REG[activeCode]) flyToBBox(REG[activeCode].bbox, E.isMobile() ? 0.70 : 0.78, 720);
        return true;
      }
      if (mode === 'world') {
        if (worldGeo) flyToBBox(worldGeo.bounds, E.isMobile() ? 0.94 : 0.92, 780);
        return true;
      }
      return false;
    },
    onSheetSwipeOut: () => {
      if (mode === 'country' && activeRegion) { backToCountryAll(); return true; }
      return false;
    },
    enterWorld: () => enterWorldOverview(true),
    setWorldView: v => { worldViewMode = v; activeGovFilter = null; activeTurnoutFilter = null; activeProfileId = null; if (mode !== 'world') enterWorldOverview(false); else renderWorldPanel(''); },
    focusRegion: ct => {
      if (CONT_META[ct] || ct === 'all' || ct === 'maps' || (ct === 'special' && SPC)) worldFilter = ct;
      activeProfileId = null;
      if (mode !== 'world') enterWorldOverview(false); else renderWorldPanel('');
      const bb = (CONT_META[worldFilter] && CONT_META[worldFilter].bbox) || (worldGeo && worldGeo.bounds);
      if (bb) flyToBBox(bb, E.isMobile() ? 0.90 : 0.88, 780);
    },
    focusAsia: () => window.EWORLD.focusRegion('asia'),
    enterCountry: (code, yr) => enterCountry(code, yr || null, true),
    enterThailand: () => enterThailand(true)
  };

  buildUI();

  const startLoad = () => initWorldLayer();
  if ('requestIdleCallback' in window) requestIdleCallback(startLoad, { timeout: 600 });
  else setTimeout(startLoad, 80);
})();


