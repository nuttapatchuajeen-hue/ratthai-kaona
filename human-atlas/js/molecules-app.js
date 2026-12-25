/* ═══════════════════════════════════════════════════════════════════════════
   molecules-app.js — Bio-Atlas 3D: Virus, Microbes & Biomolecules Lab
   สตรีมโครงสร้าง 3 มิติจริงระดับอะตอมจาก RCSB Protein Data Bank (CC0)
   เรนเดอร์ด้วย WebGL 3Dmol.js · รองรับทั้ง 20 รายการคัดสรรและโหลดรหัส PDB ใดก็ได้ในโลก!
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

(function () {
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

  const normTheme = t => (t === 'aurora' || t === 'folio') ? 'aurora' : 'cyber';
  const state = {
    theme: (() => { try { const t = JSON.parse(localStorage.getItem('bio_atlas_state_v3') || '{}').theme; return t ? normTheme(t) : 'cyber'; } catch (_) { return 'cyber'; } })(),
    cat: 'all',
    filter: '',
    current: window.ATLAS_MOLECULES[0],
    customEntry: null,
    style: 'hybrid',
    color: 'chain',
    glassSurface: false,
    spin: true,
    tab: 'struct',
    quizAnswered: false
  };

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  }

  /* ── 1. Initialize 3Dmol WebGL Viewer ─────────────────────────────────── */
  const viewerEl = $('#molViewer');
  const viewer = window.$3Dmol.createViewer(viewerEl, {
    backgroundColor: state.theme === 'cyber' ? '#040C18' : '#EBF3FA',
    antialias: true
  });

  // สองนิ้ว: ซูมตามระยะนิ้วจริงและเลื่อนภาพ เหมือนอีก 4 หน้า · ของ 3Dmol เองกางสุดมือยังเข้าใกล้ได้แค่ราวหนึ่งในสาม
  let pinch = null;
  const twoFingers = e => {
    if (e.targetTouches.length !== 2) return null;
    const [a, b] = e.targetTouches;
    return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, gap: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
  };
  viewerEl.addEventListener('touchstart', e => { pinch = twoFingers(e); }, { capture: true, passive: true });
  viewerEl.addEventListener('touchend', () => { pinch = null; }, { capture: true, passive: true });
  viewerEl.addEventListener('touchmove', e => {
    const now = twoFingers(e);
    if (!pinch || !now) return;
    e.preventDefault();
    e.stopPropagation(); // ไม่ให้ 3Dmol ซูมซ้ำ
    viewer.zoom(now.gap / pinch.gap);
    viewer.translateScene(now.x - pinch.x, now.y - pinch.y);
    pinch = now;
  }, { capture: true, passive: false });

  const pdbCache = new Map(); // pdb -> { data, fmt }

  function applyTheme(t) {
    state.theme = normTheme(t);
    document.documentElement.setAttribute('data-theme', state.theme);
    viewer.setBackgroundColor(state.theme === 'cyber' ? 0x040C18 : 0xEBF3FA);
    viewer.render();
    try {
      const prev = JSON.parse(localStorage.getItem('bio_atlas_state_v3') || '{}');
      prev.theme = state.theme;
      localStorage.setItem('bio_atlas_state_v3', JSON.stringify(prev));
    } catch (_) {}
  }

  function applyMolStyle() {
    viewer.removeAllSurfaces();
    viewer.setStyle({}, {});

    const colorSpec = () => {
      if (state.color === 'chain') return { colorscheme: 'chainHetatm' };
      if (state.color === 'spectrum') return { color: 'spectrum' };
      if (state.color === 'ss') return { colorfunc: atom => atom.ss === 'h' ? 0xD946EF : atom.ss === 's' ? 0x0EA5E9 : 0x94A3B8 };
      return { colorscheme: 'Jmol' };
    };

    const cs = colorSpec();
    const isDNA = (state.current.pdb === '1BNA' || state.current.pdb === '1EHZ');

    if (state.style === 'hybrid') {
      if (isDNA) {
        viewer.setStyle({}, { cartoon: Object.assign({ tubes: true, thickness: 0.4 }, cs), stick: { radius: 0.16, colorscheme: 'Jmol' } });
      } else {
        viewer.setStyle({}, { cartoon: Object.assign({ thickness: 0.45 }, cs) });
        // Nucleic acids (DNA/RNA inside CRISPR or Nucleosome) render as vivid colored sticks + rings
        viewer.setStyle({ resn: ['DA','DT','DG','DC','A','U','G','C'] }, { cartoon: { color: '#F59E0B', thickness: 0.55 }, stick: { radius: 0.14, colorscheme: 'Jmol' } });
        // Bound drugs, Heme, O2, Zn2+ (HETATM excluding water HOH) pop in high-contrast glowing Ball-and-Stick!
        viewer.setStyle({ hetflag: true, resn: ['HOH'], invert: false }, {});
        viewer.setStyle({ hetflag: true, not: { resn: ['HOH','WAT'] } }, { stick: { radius: 0.24, colorscheme: 'greenCarbon' }, sphere: { scale: 0.34, colorscheme: 'greenCarbon' } });
      }
    } else if (state.style === 'cartoon') {
      viewer.setStyle({}, { cartoon: Object.assign({ thickness: 0.45 }, cs) });
      viewer.setStyle({ hetflag: true, not: { resn: ['HOH','WAT'] } }, { stick: { radius: 0.20, colorscheme: 'Jmol' } });
    } else if (state.style === 'surface') {
      viewer.setStyle({}, { cartoon: Object.assign({ opacity: 0.4 }, cs) });
      viewer.addSurface(window.$3Dmol.SurfaceType.VDW, {
        opacity: 0.94,
        colorscheme: state.color === 'element' ? 'Jmol' : 'chainHetatm'
      }, { not: { resn: ['HOH','WAT'] } });
    } else if (state.style === 'stick') {
      viewer.setStyle({ not: { resn: ['HOH','WAT'] } }, { stick: Object.assign({ radius: 0.16 }, state.color === 'element' ? { colorscheme: 'Jmol' } : cs) });
    } else if (state.style === 'sphere') {
      viewer.setStyle({ not: { resn: ['HOH','WAT'] } }, { sphere: Object.assign({ scale: 0.92 }, state.color === 'element' ? { colorscheme: 'Jmol' } : cs) });
    }

    if (state.glassSurface && state.style !== 'surface') {
      viewer.addSurface(window.$3Dmol.SurfaceType.VDW, {
        opacity: 0.24,
        color: state.theme === 'obsidian' ? '#2DD4BF' : '#0F766E'
      }, { not: { resn: ['HOH','WAT'] } });
    }

    // Live Hover Atom Telemetry (Chain · Residue · Atom)
    viewer.setHoverable({}, true,
      atom => {
        if (!atom) return;
        const b = $('#atomHoverBadge');
        b.hidden = false;
        b.textContent = `Chain ${atom.chain || '-'} · ${atom.resn || ''} ${atom.resi || ''} · Atom ${atom.atom || ''} (${atom.elem || ''})`;
      },
      () => {
        $('#atomHoverBadge').hidden = true;
      }
    );

    viewer.render();
    viewer.spin(state.spin ? 'y' : false);
  }

  /* ── 2. Load Real Atomic Model from RCSB PDB ──────────────────────────── */
  async function loadMolecule(entry) {
    state.current = entry;
    state.style = entry.defaultStyle || 'hybrid';
    state.color = entry.defaultColor || 'chain';
    state.quizAnswered = false;
    syncDockButtons();
    renderCatalog();
    renderDossier();

    const loader = $('#molLoader');
    loader.hidden = false;
    loader.classList.remove('done');
    $('#mlTitle').textContent = `กำลังดึงโครงสร้างจริง PDB: ${entry.pdb}`;
    $('#mlSub').textContent = `${entry.th} (${entry.method} · ${entry.res})`;
    $('#mlBar').style.width = '45%';

    try {
      let cached = pdbCache.get(entry.pdb);
      if (!cached) {
        const fmt = entry.format || 'pdb';
        const url = `https://files.rcsb.org/download/${entry.pdb}.${fmt}`;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} จาก RCSB PDB`);
        const data = await resp.text();
        cached = { data, fmt };
        pdbCache.set(entry.pdb, cached);
      }

      $('#mlBar').style.width = '85%';
      viewer.clear();
      viewer.addModel(cached.data, cached.fmt);
      applyMolStyle();
      viewer.zoomTo();
      viewer.zoom(1.08);
      viewer.render();

      $('#molMetaBadge').textContent = `PDB: ${entry.pdb} · ${entry.method} ${entry.res} · ${entry.atoms.toLocaleString()} อะตอม`;
      history.replaceState(null, '', '#pdb=' + entry.pdb);

      $('#mlBar').style.width = '100%';
      loader.classList.add('done');
      setTimeout(() => { loader.hidden = true; }, 320);
    } catch (err) {
      console.error('[Bio-Atlas Molecules]', err);
      $('#mlTitle').textContent = `ไม่สามารถดึงรหัส ${entry.pdb} ได้`;
      $('#mlSub').textContent = err.message || 'ตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือรหัส PDB 4 หลัก';
      toast(`โหลด PDB ${entry.pdb} ไม่สำเร็จ`);
    }
  }

  async function loadCustomPdb(rawId) {
    const id = (rawId || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(id)) {
      toast('กรุณากรอกรหัส PDB 4 ตัวอักษร เช่น 6LU7, 1MBN, 7BNN');
      return;
    }
    const existing = window.ATLAS_MOLECULES.find(m => m.pdb === id);
    if (existing) { loadMolecule(existing); return; }

    toast(`กำลังค้นหาข้อมูล ${id} จาก RCSB PDB…`);
    try {
      const r = await fetch(`https://data.rcsb.org/rest/v1/core/entry/${id}`);
      if (!r.ok) throw new Error('ไม่พบรหัส PDB นี้ในฐานข้อมูล RCSB');
      const j = await r.json();
      const atoms = j.rcsb_entry_info?.deposited_atom_count || 0;
      const resA = j.rcsb_entry_info?.resolution_combined?.[0];
      const meth = j.exptl?.[0]?.method || 'Experimental 3D';
      const title = j.struct?.title || `RCSB PDB Structure ${id}`;
      const custom = {
        pdb: id, cat: 'human', format: atoms > 20000 ? 'cif' : 'pdb',
        th: `โครงสร้าง PDB: ${id}`,
        en: title,
        method: meth, res: resA ? `${resA} Å` : 'NMR/EM', atoms,
        organId: null, organLabel: null,
        defaultStyle: 'hybrid', defaultColor: 'chain',
        summary: `โครงสร้าง 3 มิติระดับอะตอมที่ดึงสดจากฐานข้อมูลโลก RCSB Protein Data Bank: "${title}"`,
        chains: 'สีแสดงสายโปรตีน/กรดนิวคลีอิกแต่ละสาย (Chain) และไฮไลต์ลิแกนด์/โมเลกุลยาเป็นก้านพันธะสีเขียว',
        mechanism: 'สามารถหมุน ซูม วางเมาส์บนอะตอมเพื่อดูชื่อสายโซ่และกรดอะมิโน (Residue) หรือเปลี่ยนโหมดพื้นผิว/ธาตุเคมีได้จากแถบเครื่องมือด้านล่าง',
        clinical: `ตรวจสอบบทความวิจัยต้นฉบับและรายละเอียดทางชีวเคมีเพิ่มเติมได้ที่ RCSB PDB (${id})`,
        quiz: null
      };
      state.customEntry = custom;
      loadMolecule(custom);
    } catch (e) {
      toast(e.message || 'โหลดรหัส PDB ไม่สำเร็จ');
    }
  }

  /* ── 3. Render Left Catalog & Right Molecular Dossier ─────────────────── */
  function renderCatalog() {
    $('#molCatChips').innerHTML = window.MOL_CATEGORIES.map(c =>
      `<button class="chip ${state.cat === c.id ? 'on' : ''}" data-mcat="${c.id}" type="button">${esc(c.th)}</button>`
    ).join('');
    $$('[data-mcat]').forEach(b => b.onclick = () => { state.cat = b.dataset.mcat; renderCatalog(); });

    const q = state.filter.trim().toLowerCase();
    const list = window.ATLAS_MOLECULES.filter(m =>
      (state.cat === 'all' || m.cat === state.cat) &&
      (!q || m.th.toLowerCase().includes(q) || m.en.toLowerCase().includes(q) || m.pdb.toLowerCase().includes(q))
    );

    const catColor = id => (window.MOL_CATEGORIES.find(c => c.id === id) || {}).color || '#0F766E';
    $('#molCardList').innerHTML = list.map(m => `
      <div class="lesson-card ${state.current && state.current.pdb === m.pdb ? 'done' : ''}" data-pickpdb="${m.pdb}" style="--pc:${catColor(m.cat)}">
        <div class="lc-head">
          <span class="lc-num" style="color:${catColor(m.cat)}">PDB: ${m.pdb} · ${esc(m.res)}</span>
          <span class="lc-meta">${esc(m.method.split(' ')[0])}</span>
        </div>
        <h4>${esc(m.th)}</h4>
        <p>${esc(m.en)}</p>
      </div>
    `).join('') || `<div style="padding:14px;text-align:center;font-size:12.5px;color:var(--ink-3)">ไม่พบรายการที่ตรงกับคำค้นหา</div>`;

    $$('[data-pickpdb]').forEach(c => c.onclick = () => {
      const m = window.ATLAS_MOLECULES.find(x => x.pdb === c.dataset.pickpdb);
      if (m) loadMolecule(m);
    });
  }

  function renderDossier() {
    const m = state.current;
    if (!m) return;
    const cat = window.MOL_CATEGORIES.find(c => c.id === m.cat) || window.MOL_CATEGORIES[0];
    $('#mdCatPill').textContent = cat.th.replace(/\s*\(\d+\)/, '');
    $('#mdCatPill').style.borderLeft = `3px solid ${cat.color}`;
    $('#mdPdbLink').textContent = `PDB: ${m.pdb} ↗`;
    $('#mdPdbLink').href = `https://www.rcsb.org/structure/${m.pdb}`;
    $('#mdResPill').textContent = m.res;
    $('#mdMethodBanner').textContent = `${m.method} · ${m.atoms.toLocaleString()} อะตอมจริง (RCSB PDB · CC0)`;
    $('#mdTh').textContent = m.th;
    $('#mdEn').textContent = m.en;

    $$('#mdTabs button').forEach(b => b.classList.toggle('on', b.dataset.mtab === state.tab));
    const el = $('#mdBody');

    if (state.tab === 'struct') {
      const jumpHtml = m.organId
        ? `<a class="btn-sm primary btn-full" href="index.html#structure=${m.organId}" style="margin-top:10px">↗ ดูอวัยวะเป้าหมายในร่างกาย 3 มิติ (${esc(m.organLabel)})</a>` : '';
      el.innerHTML = `
        <div class="card"><p>${esc(m.summary)}</p></div>
        <div class="sec-lbl">สายโซ่และองค์ประกอบในโมเดล 3 มิติ</div>
        <div class="card teal"><p>${esc(m.chains)}</p></div>
        <div class="sec-lbl">วิธีสำรวจระดับอะตอม</div>
        <ul class="kv-list">
          <li><strong>ลากเมาส์ / ล้อเลื่อน</strong>หมุนดู 360° และซูมลึกถึงระดับพันธะเคมี</li>
          <li><strong>วางเมาส์บนอะตอม</strong>แสดงชื่อสายโซ่ (Chain), กรดอะมิโน (Residue) และธาตุเคมีแบบเรียลไทม์</li>
          <li><strong>โหมดไฮบริด / พื้นผิว</strong>ดูโมเลกุลยา (Ligand) หรือหมู่ฮีมที่ซ่อนอยู่ภายในช่อง Active site</li>
        </ul>
        ${jumpHtml}
      `;
    } else if (state.tab === 'mech') {
      el.innerHTML = `
        <div class="card teal"><h4>กลไกระดับโมเลกุล (Molecular Mechanism)</h4><p>${esc(m.mechanism)}</p></div>
        <div class="sec-lbl">ข้อมูลการทดลอง (Experimental Metadata)</div>
        <ul class="kv-list">
          <li><strong>รหัสอ้างอิงสากล</strong>RCSB PDB: ${esc(m.pdb)} (CC0 Public Domain)</li>
          <li><strong>วิธีหาโครงสร้าง 3 มิติ</strong>${esc(m.method)} · ความละเอียด ${esc(m.res)}</li>
          <li><strong>จำนวนอะตอมในพิกัดผลึก</strong>${m.atoms.toLocaleString()} อะตอม</li>
        </ul>
      `;
    } else if (state.tab === 'clin') {
      el.innerHTML = `
        <div class="card crimson"><h4>ความสำคัญทางการแพทย์และเภสัชวิทยา</h4><p>${esc(m.clinical)}</p></div>
        <div class="card amber" style="margin-top:10px"><h4>หมายเหตุการศึกษา</h4><p>โครงสร้าง 3 มิติและคำอธิบายจัดทำเพื่อการศึกษาด้านชีววิทยา แพทยศาสตร์ และเภสัชศาสตร์เท่านั้น ไม่ใช่คำแนะนำการรักษาเฉพาะบุคคล</p></div>
      `;
    } else {
      if (!m.quiz) {
        el.innerHTML = `<div class="card"><p>รายการ PDB ที่โหลดเองยังไม่มีข้อสอบในคลัง เลือกรายการจาก 20 โครงสร้างหลักทางซ้ายเพื่อทำแบบทดสอบครับ</p></div>`;
        return;
      }
      el.innerHTML = `
        <div class="card teal"><h4>คำถามทบทวน: ${esc(m.pdb)}</h4><p style="color:var(--ink)">${esc(m.quiz.q)}</p></div>
        ${m.quiz.choices.map((c, i) => `<button class="quiz-choice" data-mq="${i}" type="button"><b>${String.fromCharCode(65 + i)}.</b> ${esc(c)}</button>`).join('')}
        <div id="mqFb"></div>
      `;
      $$('[data-mq]').forEach(btn => btn.onclick = () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const idx = Number(btn.dataset.mq);
        const ok = idx === m.quiz.ans;
        $$('[data-mq]').forEach((b, i) => {
          b.disabled = true;
          if (i === m.quiz.ans) b.classList.add('correct');
          else if (i === idx && !ok) b.classList.add('wrong');
        });
        $('#mqFb').innerHTML = `<div class="card ${ok ? 'teal' : 'crimson'}" style="margin-top:8px"><h4>${ok ? '✓ ถูกต้อง!' : '✕ ลองดูเฉลยครับ'}</h4><p>${esc(m.quiz.exp)}</p></div>`;
      });
    }
  }

  function syncDockButtons() {
    $$('[data-mstyle]').forEach(b => b.classList.toggle('on', b.dataset.mstyle === state.style));
    $$('[data-mcol]').forEach(b => b.classList.toggle('on', b.dataset.mcol === state.color));
    $('#btnMolGlassSurf').classList.toggle('on', state.glassSurface);
    $('#btnMolSpin').classList.toggle('on', state.spin);
  }

  /* ── 4. Wire Events & Boot ────────────────────────────────────────────── */
  $('#btnTheme').onclick = () => applyTheme(state.theme === 'cyber' ? 'aurora' : 'cyber');
  $('#btnFullscreen').onclick = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  $('#molFilterInput').oninput = e => { state.filter = e.target.value; renderCatalog(); };
  $('#btnLoadCustomPdb').onclick = () => loadCustomPdb($('#customPdbInput').value);
  $('#customPdbInput').addEventListener('keydown', e => { if (e.key === 'Enter') loadCustomPdb(e.target.value); });

  $$('[data-mstyle]').forEach(b => b.onclick = () => { state.style = b.dataset.mstyle; syncDockButtons(); applyMolStyle(); });
  $$('[data-mcol]').forEach(b => b.onclick = () => { state.color = b.dataset.mcol; syncDockButtons(); applyMolStyle(); });
  $('#btnMolGlassSurf').onclick = () => { state.glassSurface = !state.glassSurface; syncDockButtons(); applyMolStyle(); };
  $('#btnMolSpin').onclick = () => { state.spin = !state.spin; syncDockButtons(); viewer.spin(state.spin ? 'y' : false); };
  $('#btnMolReset').onclick = () => { viewer.zoomTo(); viewer.zoom(1.08); viewer.render(); };
  $('#btnMolPng').onclick = () => {
    const a = document.createElement('a');
    a.download = `bio-atlas-pdb-${state.current.pdb}.png`;
    a.href = viewer.pngURI();
    a.click();
    toast('บันทึกภาพโมเลกุล 3 มิติ PNG แล้ว');
  };
  $$('#mdTabs button').forEach(b => b.onclick = () => { state.tab = b.dataset.mtab; renderDossier(); });
  $('#btnMolExpand').onclick = () => { $('#molDossier').classList.toggle('wide'); setTimeout(() => viewer.resize(), 220); };

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => { viewer.resize(); viewer.render(); }).observe($('#molViewportWrap'));
  }

  // Boot from hash (#pdb=...) or default SARS-CoV-2 + ACE2 (6M0J)
  applyTheme(state.theme);
  const hashPdb = new URLSearchParams(location.hash.replace(/^#/, '')).get('pdb');
  if (hashPdb) loadCustomPdb(hashPdb);
  else loadMolecule(window.ATLAS_MOLECULES[0]);
})();
