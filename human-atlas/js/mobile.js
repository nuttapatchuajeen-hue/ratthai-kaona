/* ═══ mobile.js — ชั้นมือถือของ Bio-Atlas ทั้ง 5 หน้า ═══
   ทำงานเฉพาะตอนเงื่อนไข media ของ <link href="mobile.css"> เป็นจริง · จอคอมไม่ถูกแตะ และพอจอกว้างขึ้นทุกอย่างกลับที่เดิม
   · หัวเว็บแถวเดียว ปุ่มที่ล้นย้ายไปอยู่ในเมนู ⋯
   · แผงซ้าย แฟ้ม และบทเรียน = แผ่นครึ่งจอที่เลื่อนขึ้นจากล่าง โมเดลอยู่ครึ่งบน
   ตัวแอปถามสถานะผ่าน window.bioPhone?.on · เอาออก = ลบ <link> mobile.css กับ <script> mobile.js ใน 5 หน้า */
(() => {
  const css = document.querySelector('link[href^="mobile.css"]');
  const ws = document.getElementById('workspace'), bar = document.getElementById('topbar');
  if (!css || !ws || !bar) return;

  const $ = (s, el = document) => el.querySelector(s);
  const root = document.documentElement, mq = matchMedia(css.media);
  const home = !!$('#activityRail');
  const isRobot = document.body?.dataset?.atlas === 'robot';            // index.html มีแถบซ้าย + สลับภาษา · อีก 4 หน้าเป็นไทยล้วน
  const drawer = $('.drawer', ws), dossier = $('.dossier', ws), lesson = $('#lessonHud');
  const stack = $('.stage-bottom-stack', ws), ctx = $('.ctx-bar', ws);
  let on = false, ctl = null;
  const undo = [];

  /* ── เครื่องมือย่อย: ทุกอย่างที่ย้าย/เพิ่ม จดวิธีคืนไว้ใน undo ── */
  const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const add = (to, el, before = null) => { to.insertBefore(el, before); undo.push(() => el.remove()); return el; };
  const move = (el, to, before = null) => { const mark = document.createComment(''); el.before(mark); to.insertBefore(el, before); undo.push(() => mark.replaceWith(el)); return el; };
  const svg = d => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
  const en = () => { try { return home && localStorage.getItem('md-lang') === 'en'; } catch (_) { return false; } };
  const say = (th, eng) => `<span class="m-lbl" data-th="${th}" data-en="${eng}">${en() ? eng : th}</span>`;   // app.js สลับข้อความให้ตอนกด TH/EN

  const ICON = {
    more: '<circle cx="4.5" cy="10" r="1.6" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1.6" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10" r="1.6" fill="currentColor" stroke="none"/>',
    find: '<circle cx="9" cy="9" r="5.6"/><path d="M13.2 13.2 17 17"/>',
    list: '<path d="M7.5 5.5H17M7.5 10H17M7.5 14.5H17"/><path d="M3.4 5.5h.1M3.4 10h.1M3.4 14.5h.1" stroke-width="2.6"/>',
    info: '<circle cx="10" cy="10" r="7"/><path d="M10 9.2v4.4M10 6.4v.1"/>',
    'index.html': '<circle cx="10" cy="4.6" r="2.2"/><path d="M10 7.4v5.4M5.2 9.4 10 8.2l4.8 1.2M7 17.4l3-4.6 3 4.6"/>',
    'molecules.html': '<circle cx="10" cy="10" r="3.8"/><path d="M10 2.6v3.6M10 13.8v3.6M2.6 10h3.6M13.8 10h3.6M4.8 4.8l2.5 2.5M12.7 12.7l2.5 2.5M15.2 4.8l-2.5 2.5M7.3 12.7l-2.5 2.5"/>',
    'histology.html': '<path d="M3 5.8c2.3-1.7 4.7-1.7 7 0s4.7 1.7 7 0M3 10.3c2.3-1.7 4.7-1.7 7 0s4.7 1.7 7 0M3 14.8c2.3-1.7 4.7-1.7 7 0s4.7 1.7 7 0"/>',
    'pathology.html': '<path d="M2.6 10.6h3.2l1.9-5.2 3.3 9.6 2-4.4h4.4"/>',
    'life.html': '<path d="M5.4 14.6C3 9 7.6 3.8 16.6 3.6c.2 8.6-4.6 13.4-11.2 11z"/><path d="M3.4 17c1.6-4 4.4-6.8 8-8.6"/>',
    'robot.html': '<rect x="5" y="4.5" width="10" height="8" rx="2.5"/><path d="M10 2v2.5M7.8 8.5h.1M12.2 8.5h.1M6.5 12.5v4.5M13.5 12.5v4.5M4 15h12"/>'
  };

  /* ── หัวเว็บ: เมนู ⋯ และช่องค้นหาเต็มแถว ── */
  let menu, more, find;
  function showMenu(show) {
    if (!menu || menu.hidden === !show) return;
    menu.hidden = !show;
    more.classList.toggle('on', show);
    more.setAttribute('aria-expanded', String(show));
  }
  function showFind(show) {
    if (!find || bar.classList.contains('m-finding') === show) return;
    bar.classList.toggle('m-finding', show);
    const input = $('#searchInput');
    if (show) { input.focus(); input.select(); }
    else { input.blur(); $('#searchPop').hidden = true; }
  }
  function showTools(show) {
    const rail = $('#bioRightRail');
    if (!rail) return;
    rail.classList.toggle('closed', !show);
    $('#bioRrailToggle').setAttribute('aria-expanded', String(show));
  }

  function buildHeader() {
    const nav = $('.mod-nav', bar), here = $('.mod-pill.on', nav);
    add($('.brand-text', bar), make(`<span class="m-page">${here ? here.textContent.trim() : ''}</span>`));

    if (home) {
      find = add(bar, make(`<button class="m-ico" id="mFind" type="button" title="ค้นหาอวัยวะ" aria-label="ค้นหาอวัยวะ">${svg(ICON.find)}</button>`));
      find.onclick = () => { showMenu(false); showFind(true); };
      const input = $('#searchInput'), hint = window.MDI18N?.src(input, 'placeholder') ?? input.placeholder;   // จำข้อความไทยไว้ แม้ตอนนั้นหน้าเป็น EN (robot.html)
      input.placeholder = isRobot ? 'ค้นหาชิ้นส่วนหุ่นยนต์ URDF · มอเตอร์' : 'ค้นหาอวัยวะ ไทย · อังกฤษ · ละติน';
      undo.push(() => { input.placeholder = hint; });
      add($('#searchBox'), make(`<button id="mFindX" type="button">${say('ปิด', 'Close')}</button>`)).onclick = () => showFind(false);
      $('#searchPop').addEventListener('click', e => { if (e.target.closest('.sp-item')) showFind(false); }, { signal: ctl.signal });
    }

    more = add(bar, make(`<button class="m-ico" id="mMore" type="button" title="เมนูเพิ่มเติม" aria-label="เมนูเพิ่มเติม" aria-expanded="false" aria-controls="mMenu">${svg(ICON.more)}</button>`));
    more.onclick = () => { showFind(false); showTools(false); showMenu(menu.hidden); };
    menu = add(bar, make('<div class="m-menu" id="mMenu" hidden></div>'));

    move(nav, menu);
    nav.querySelectorAll('.mod-pill').forEach(a => add(a, make(svg(ICON[a.getAttribute('href')] || '')), a.firstChild));

    const line = () => menu.append(make('<i class="m-line"></i>'));
    const row = (th, eng, el) => { const r = make(`<div class="m-row">${say(th, eng)}</div>`); menu.append(r); move(el, r); };
    const item = (el, th, eng) => { move(el, menu); if (th) add(el, make(say(th, eng))); };
    line();
    if (home) {
      row('โหมด', 'Mode', $('#modeAcademic').parentElement);
      const bodySeg = $('#sexMale')?.parentElement || $('#robotVariantSeg');
      if (bodySeg) row(isRobot ? 'คน / หุ่นยนต์' : 'แบบจำลอง', isRobot ? 'Model' : 'Body', bodySeg);
      row('ภาษา', 'Language', $('#btnLang'));
      line();
      item($('#btnCompareSplit'));
    }
    item($('#btnTheme'), 'สลับธีมมืด / สว่าง', 'Dark / light theme');
    if (document.fullscreenEnabled) item($('#btnFullscreen'), 'เต็มจอ', 'Full screen');   // iPhone ไม่รองรับ → ไม่แสดงปุ่มที่กดแล้วเงียบ
    menu.addEventListener('click', e => { if (e.target.closest('a, button')) showMenu(false); });
  }

  /* ── แผ่นครึ่งจอ ── */
  const isOpen = el => el === drawer ? !ws.classList.contains('drawer-closed') : !!el && !el.hidden;
  function hide(el) {
    el.classList.remove('wide');
    if (el === drawer) home ? $('#btnCloseDrawerMobile').click() : ws.classList.add('drawer-closed');
    else if (home) $('#btnCloseDossier').click();
    else el.hidden = true;
  }
  function show(el) {
    el.classList.remove('wide');
    if (el === drawer) { ws.classList.remove('drawer-closed'); if (!home) hide(dossier); }
    else {
      el.hidden = false; el.scrollTop = 0; drawer.classList.remove('wide');
      if (!home) ws.classList.add('drawer-closed');
      else if (!$('#comparePane').hidden) el.classList.add('wide');
    }
  }
  const down = el => {
    if (el.classList.contains('wide')) el.classList.remove('wide');
    else if (el === lesson) el.classList.add('m-mini');       // บทเรียน: ปัดลง = เหลือหัวกับปุ่มถัดไป ไม่ออกจากบทเรียน
    else hide(el);
  };
  const up = el => { if (el.classList.contains('m-mini')) el.classList.remove('m-mini'); else el.classList.add('wide'); };

  function buildSheet(el, head) {
    const grab = add(head, make('<button class="m-grab" type="button" aria-label="ขยายหรือย่อแผ่น"><i></i></button>'), head.firstChild);
    let y0 = 0, t0 = 0, dy = 0, id = null, moved = false;
    grab.onclick = () => (el.classList.contains('wide') ? down : up)(el);
    head.addEventListener('click', e => { if (moved && e.isTrusted) { e.stopPropagation(); e.preventDefault(); } }, { capture: true, signal: ctl.signal });
    head.addEventListener('pointerdown', e => {
      moved = false;
      if (id !== null || !e.isPrimary) return;
      id = e.pointerId; y0 = e.clientY; t0 = e.timeStamp; dy = 0;
    }, { signal: ctl.signal });
    addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      dy = e.clientY - y0;
      if (!moved && Math.abs(dy) < 6) return;
      moved = true;
      el.classList.add('m-drag');
      el.style.transform = `translateY(${Math.round(dy > 0 ? dy : dy * 0.2)}px)`;
    }, { signal: ctl.signal });
    const end = e => {
      if (e.pointerId !== id) return;
      id = null;
      el.classList.remove('m-drag');
      el.style.transform = '';
      setTimeout(() => { moved = false; }, 350);   // คลิกที่ตามมาหลังลากไม่นับเป็นการกด
      if (!moved || e.type === 'pointercancel') return;
      const v = dy / Math.max(1, e.timeStamp - t0);
      if (dy > 70 || (dy > 24 && v > 0.45)) down(el);
      else if (dy < -44 || (dy < -18 && v < -0.45)) up(el);
    };
    addEventListener('pointerup', end, { signal: ctl.signal });
    addEventListener('pointercancel', end, { signal: ctl.signal });
    undo.push(() => { el.classList.remove('wide', 'm-mini', 'm-drag'); el.style.transform = ''; });
  }

  function buildSheets() {
    buildSheet(drawer, $('.drawer-head', drawer));
    buildSheet(dossier, $('.dos-head', dossier));
    const opt = { signal: ctl.signal };

    // เลื่อนทั้งแผ่น: เปลี่ยนเรื่อง = กลับไปบนสุด · เปลี่ยนแท็บ = เริ่มอ่านจากต้นแท็บ
    const topOnNew = (label, box) => {
      let last = label.textContent;
      const seen = new MutationObserver(() => { if (label.textContent !== last) { last = label.textContent; box.scrollTop = 0; } });
      seen.observe(label, { childList: true, characterData: true, subtree: true });
      undo.push(() => seen.disconnect());
    };
    topOnNew($('h2', dossier), dossier);
    topOnNew($('.drawer-title', drawer), $('.drawer-body', drawer));
    ws.addEventListener('click', e => {
      if (!e.target.closest('.quiz-choice')) return;
      setTimeout(() => {
        const exp = $('#quizFeedback, #mqFb, [id$="QuizExp"]', ws);
        exp?.nextElementSibling?.scrollIntoView({ block: 'nearest' });   // เห็นปุ่มข้อถัดไป
        exp?.scrollIntoView({ block: 'nearest' });                       // แต่หัวเฉลยต้องไม่หลุดจอ
      }, 60);
    }, opt);
    const tabs = $('.dos-tabs', dossier);
    tabs.addEventListener('click', () => { dossier.scrollTop = Math.min(dossier.scrollTop, Math.max(0, tabs.offsetTop - $('.dos-head', dossier).offsetHeight)); }, opt);

    // พิมพ์ค้นหาในแผ่น → เต็มจอ (แป้นพิมพ์กินครึ่งล่าง) · เลือกรายการแล้ว → กลับครึ่งจอให้เห็นโมเดล
    ws.addEventListener('focusin', e => { if (e.target.matches('input[type="search"], input[type="text"]')) e.target.closest('.drawer, .dossier')?.classList.add('wide'); }, opt);
    drawer.addEventListener('click', e => { if (e.target.closest('.hist-spec-card, .hist-part-row, .citizen-card, .s-link, .lesson-card, #btnLoadCustomPdb')) drawer.classList.remove('wide'); }, opt);

    if (ctx) {   // แฟ้มปิดอยู่แต่ยังเลือกอวัยวะค้างไว้ → เปิดกลับจากแถบล่าง
      const info = add(ctx, make(`<button class="m-info" type="button">${say('ข้อมูล', 'Details')}</button>`), $('.ctx-name', ctx).nextSibling);
      info.onclick = () => show(dossier);
      $('.ctx-name', ctx).addEventListener('click', () => show(dossier), opt);
    }

    if (home) {
      move(lesson, ws);
      buildSheet(lesson, $('.lh-top', lesson));
      const next = new MutationObserver(() => { lesson.scrollTop = 0; if (lesson.hidden) lesson.classList.remove('m-mini', 'wide'); });
      next.observe($('#lhTag'), { childList: true });
      next.observe(lesson, { attributes: true, attributeFilter: ['hidden'] });
      undo.push(() => next.disconnect());
      return;
    }

    // หน้าย่อย: เข้ามาเห็นโมเดลก่อน แล้วเลือกเปิดแผงเอง
    const pick = ({ histDrawer: 'เลือกเนื้อเยื่อ', pathDrawer: 'เลือกโรค', lifeDrawer: 'เลือกตัวอย่าง', molDrawer: 'เลือกโมเลกุล' })[drawer.id] || 'เลือก';
    ws.classList.add('drawer-closed');
    dossier.hidden = true;
    undo.push(() => { ws.classList.remove('drawer-closed'); dossier.hidden = false; });
    const swap = make(`<div class="m-switch"><button type="button">${svg(ICON.list)}<span>${pick}</span></button><button type="button">${svg(ICON.info)}<span>ข้อมูล</span></button></div>`);
    add(stack, swap, $('.dock', stack));
    swap.children[0].onclick = () => show(drawer);
    swap.children[1].onclick = () => show(dossier);

    const dHead = $('.drawer-head', drawer), dAct = $('.dos-actions', dossier);
    add(dHead, make(`<button class="btn-sm m-swap" type="button">ข้อมูล</button>`)).onclick = () => show(dossier);
    add(dHead, make('<button class="icon-mini" type="button" title="ปิดแผง" aria-label="ปิดแผง">✕</button>')).onclick = () => hide(drawer);
    add(dAct, make(`<button class="icon-mini" type="button" title="${pick}" aria-label="${pick}">${svg(ICON.list)}</button>`), dAct.firstChild).onclick = () => show(drawer);
    add(dAct, make('<button class="icon-mini" type="button" title="ปิดแฟ้มข้อมูล" aria-label="ปิดแฟ้มข้อมูล">✕</button>')).onclick = () => hide(dossier);
  }

  /* ── เครื่องมือบนเวที (index.html): แถบขวากลายเป็นตารางมีชื่อ · กล่องเครื่องมือลงไปอยู่ล่าง ── */
  const TOOLS = {
    rrRadial: ['วงแหวน', 'Rings'], rrZoomIn: ['ซูมเข้า', 'Zoom in'], rrZoomOut: ['ซูมออก', 'Zoom out'], rrFit: ['พอดีจอ', 'Fit'],
    rrBloodFlow: ['เลือดไหล', 'Blood flow'], rrStetho: ['หูฟัง', 'Listen'], rrDissect: ['ผ่าลอก', 'Dissect'], rrSpread: ['แพร่โรค', 'Spread'],
    rrXray: ['X-Ray', 'X-Ray'], rrSlice: ['ตัดขวาง', 'Slice'], rrSpin: ['หมุน', 'Spin'], rrPng: ['บันทึกภาพ', 'Save PNG']
  };
  function buildTools() {
    const robLbl = { rrBloodFlow: ['กระแสไฟ', 'Power'], rrStetho: ['เสียงกล', 'Audio'], rrDissect: ['ถอดชิ้น', 'Strip'], rrSpread: ['โอเวอร์โหลด', 'Fault'] };
    Object.entries(TOOLS).forEach(([id, [th, eng]]) => { const el = $('#' + id); if (!el) return; const [t, e] = (isRobot && robLbl[id]) || [th, eng]; add(el, make(say(t, e))); });
    add($('#bioRrailToggle'), make(say('เครื่องมือ', 'Tools')));
    showTools(false);
    undo.push(() => showTools(true));
    $('#bioRrailItems').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b && !/^rrZoom/.test(b.id)) showTools(false);
    }, { signal: ctl.signal });
    move($('#toolHudStack'), stack, stack.firstChild);

    // เปิดหูฟัง/ผ่าลอก/แพร่โรคตอนมีแผ่นอยู่ → เก็บแผ่นก่อน กล่องเครื่องมือจึงมีที่แสดง
    const huds = new MutationObserver(list => {
      if (!list.some(m => m.oldValue !== null && !m.target.hidden)) return;
      [drawer, dossier].forEach(el => isOpen(el) && hide(el));
      if (isOpen(lesson)) lesson.classList.add('m-mini');
      if (!$('#comparePane').hidden) $('#btnCloseCompare').click();
    });
    huds.observe($('#toolHudStack'), { subtree: true, attributes: true, attributeFilter: ['hidden'], attributeOldValue: true });
    undo.push(() => huds.disconnect());
  }

  /* ── เข้า/ออกโหมดมือถือ ── */
  function enter() {
    on = true;
    ctl = new AbortController();
    root.classList.add('m-on');
    root.classList.toggle('m-home', home);
    buildHeader();
    buildSheets();
    if (home) buildTools();

    // แตะข้างนอก = ปิดเมนู/ค้นหา/เครื่องมืออย่างเดียว · นิ้วนั้นไม่ส่งต่อให้โมเดลหรือปุ่มบนเวทีข้างใต้
    const cap = { capture: true, signal: ctl.signal };
    let spent = null, at = 0;
    addEventListener('pointerdown', e => {
      const rail = $('#bioRightRail'), t = e.target;
      spent = null;
      const out = (!menu.hidden && !menu.contains(t) && !more.contains(t) && (showMenu(false), 1)) ||
        (bar.classList.contains('m-finding') && !$('#searchBox').contains(t) && (showFind(false), 1)) ||
        (rail && !rail.classList.contains('closed') && !rail.contains(t) && (showTools(false), 1));
      if (!out) return;
      e.stopPropagation();
      if (t.closest?.('.stage-wrap')) { spent = e.pointerId; at = e.timeStamp; }
    }, cap);
    ['pointermove', 'pointerup', 'pointercancel'].forEach(k => addEventListener(k, e => { if (e.pointerId === spent) e.stopPropagation(); }, cap));
    addEventListener('click', e => {
      if (spent === null || !e.isTrusted) return;
      if (e.timeStamp - at < 900) { e.stopPropagation(); e.preventDefault(); }
      spent = null;
    }, cap);
    addEventListener('keydown', e => { if (e.key === 'Escape') { showMenu(false); showFind(false); showTools(false); } }, { signal: ctl.signal });
    addEventListener('orientationchange', () => showMenu(false), { signal: ctl.signal });

    // แป้นพิมพ์ขึ้น → ผลค้นหาสูงไม่เกินส่วนที่ยังเห็น · iPhone ชอบเลื่อนทั้งหน้าค้างไว้หลังพิมพ์เสร็จ
    const vv = window.visualViewport, fit = () => root.style.setProperty('--m-vh', Math.round(vv.height) + 'px');
    if (vv) { fit(); vv.addEventListener('resize', fit, { signal: ctl.signal }); undo.push(() => root.style.removeProperty('--m-vh')); }
    addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 60), { signal: ctl.signal });
  }
  function leave() {
    showMenu(false); showFind(false);
    on = false;
    ctl.abort();
    while (undo.length) undo.pop()();
    root.classList.remove('m-on', 'm-home');
    menu = more = find = null;
  }

  window.bioPhone = {
    get on() { return on; },
    info() { if (on && !isOpen(dossier)) show(dossier); }   // หน้าย่อย: แตะชิ้นส่วนบนโมเดล → เปิดแฟ้ม
  };
  const sync = () => { if (mq.matches !== on) (on ? leave : enter)(); };
  mq.addEventListener('change', sync);
  sync();
})();
