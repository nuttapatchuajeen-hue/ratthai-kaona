/* ═══════════════════════════════════════════════════════════════════════════
   life-app.js — Bio-Atlas 3D: Life on Earth Interactive Workstation
   ควบคุมฉาก 3 มิติ 9 สเปซิเมน (พฤกษศาสตร์ PBR Cutaway + พิพิธภัณฑ์ Smithsonian CC0)
   ═══════════════════════════════════════════════════════════════════════════ */

import { createLifeStudio } from './life-engine.js?v=20261222_v3';
import { touchOrbit } from './touch-orbit.js?v=20261224_v1';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

const SPECIMENS = window.ATLAS_LIFE || [];
const CATEGORIES = [
  { id: 'all', label: 'ทั้งหมด (9)' },
  { id: 'botany', label: 'พฤกษศาสตร์' },
  { id: 'zoology', label: 'สัตววิทยา' },
  { id: 'evolution', label: 'วิวัฒนาการ' }
];

const normTheme = t => (t === 'aurora' || t === 'folio') ? 'aurora' : 'cyber';
const state = {
  theme: (() => { try { const t = JSON.parse(localStorage.getItem('bio_atlas_state_v3') || '{}').theme; return t ? normTheme(t) : 'cyber'; } catch (_) { return 'cyber'; } })(),
  cat: 'all',
  filter: '',
  specimen: SPECIMENS[0],
  selectedPartId: null,
  hoveredPartId: null,
  isolateId: null,
  dimOthers: false,
  wireframe: false,
  showPins: true,
  animOn: true,
  spin: false,
  explode: 0,
  clipAxis: 'off',
  clipPos: 0,
  tab: 'bio',
  quizAnswered: false
};

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2500);
}

/* ── 1. Initialize 3D Life Studio ───────────────────────────────────────── */
const canvas = $('#lifeCanvas');
const viewport = $('#lifeViewport');
const clippingPlanes = [];
const studio = createLifeStudio(canvas, clippingPlanes);
const { THREE, renderer, scene, camera } = studio;

const cam = {
  theta: 0.48, phi: 1.18, radius: 6.4,
  target: new THREE.Vector3(0, -0.10, 0),
  dTheta: 0.48, dPhi: 1.18, dRadius: 6.4,
  dTarget: new THREE.Vector3(0, -0.10, 0)
};

const SPECIMEN_VIEWS = {
  leaf_cross_section: { theta: 0.44, phi: 1.18, radius: 6.6, y: -0.10 },
  plant_cell:         { theta: 0.52, phi: 1.14, radius: 6.2, y: -0.06 },
  orchid_bloom:       { theta: 0.35, phi: 1.32, radius: 5.2, y: -0.15 },
  staghorn_coral:     { theta: 0.45, phi: 1.18, radius: 5.5, y: -0.35 },
  blue_crab:          { theta: 0.35, phi: 0.92, radius: 5.4, y: -0.45 },
  bignose_shark:      { theta: 0.85, phi: 1.32, radius: 5.6, y: -0.30 },
  devonian_trilobite: { theta: 0.32, phi: 0.85, radius: 5.3, y: -0.45 },
  triceratops:        { theta: 0.72, phi: 1.32, radius: 5.6, y: -0.25 },
  woolly_mammoth:     { theta: 0.68, phi: 1.32, radius: 5.6, y: -0.18 }
};

let needsRender = true;
let lastDrawTs = 0;
function markDirty() { needsRender = true; }

// จอมือถือ: เวทีแคบกว่าสูง ภาพจึงโดนตัดข้างก่อน → ถอยกล้องตามสัดส่วนเวที (จอคอม = 1 เสมอ)
let stageCut = 1;
function fitStage() {
  const cut = window.bioPhone?.on ? Math.max(1, 0.95 / camera.aspect) : 1;
  cam.radius *= cut / stageCut;
  cam.dRadius *= cut / stageCut;
  stageCut = cut;
}

function updateCameraImmediate() {
  const sinPhi = Math.sin(cam.phi);
  camera.position.set(
    cam.target.x + cam.radius * sinPhi * Math.sin(cam.theta),
    cam.target.y + cam.radius * Math.cos(cam.phi),
    cam.target.z + cam.radius * sinPhi * Math.cos(cam.theta)
  );
  camera.lookAt(cam.target);
}

function renderNow() {
  updateCameraImmediate();
  renderer.render(scene, camera);
  updatePinsPosition();
  needsRender = false;
  lastDrawTs = performance.now();
}

function setCamPreset(mode) {
  const base = SPECIMEN_VIEWS[state.specimen.id] || { theta: 0.48, phi: 1.24, radius: 5.6, y: -0.2 };
  if (mode === 'iso' || mode === 'fit') {
    cam.dTheta = base.theta; cam.dPhi = base.phi; cam.dRadius = base.radius * stageCut;
    cam.dTarget.set(0, base.y, 0);
  } else if (mode === 'front') {
    cam.dTheta = 0.0; cam.dPhi = 1.44; cam.dRadius = base.radius * 0.96 * stageCut;
    cam.dTarget.set(0, base.y, 0);
  } else if (mode === 'side') {
    cam.dTheta = Math.PI * 0.5; cam.dPhi = 1.40; cam.dRadius = base.radius * 0.96 * stageCut;
    cam.dTarget.set(0, base.y, 0);
  } else if (mode === 'top') {
    cam.dTheta = 0.0; cam.dPhi = 0.24; cam.dRadius = base.radius * 1.02 * stageCut;
    cam.dTarget.set(0, base.y, 0);
  }
  $$('[data-lcam]').forEach(b => b.classList.toggle('on', b.dataset.lcam === mode));
  markDirty();
}

function focusPart(partId) {
  const p = studio.getParts()[partId];
  if (!p) return;
  cam.dTarget.copy(studio.getPartWorldCenter(partId));
  cam.dRadius = Math.max(2.4, Math.min(4.8, p.radius * 3.1)) * stageCut;
  markDirty();
}

function onResize() {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitStage();
  renderer.setSize(w, h, false);
  renderNow();
}
new ResizeObserver(onResize).observe(viewport);
window.addEventListener('resize', onResize);

/* ── 2. Theme Sync & Clipping ───────────────────────────────────────────── */
function applyTheme(t) {
  state.theme = normTheme(t);
  document.documentElement.setAttribute('data-theme', state.theme);
  studio.setThemeLights(state.theme);
  renderNow();
  try {
    const prev = JSON.parse(localStorage.getItem('bio_atlas_state_v3') || '{}');
    prev.theme = state.theme;
    localStorage.setItem('bio_atlas_state_v3', JSON.stringify(prev));
  } catch (_) {}
}

function applyClipping() {
  clippingPlanes.length = 0;
  const slider = $('#lifeClipPos');
  if (state.clipAxis !== 'off') {
    slider.hidden = false;
    const val = state.clipPos / 100;
    const n = state.clipAxis === 'x' ? new THREE.Vector3(-1, 0, 0)
            : state.clipAxis === 'y' ? new THREE.Vector3(0, -1, 0)
            : new THREE.Vector3(0, 0, -1);
    clippingPlanes.push(new THREE.Plane(n, val));
  } else {
    slider.hidden = true;
  }
  studio.syncClipping(clippingPlanes);
  refreshVisuals();
}

function refreshVisuals() {
  studio.applyVisuals(state.selectedPartId, state.hoveredPartId, state.dimOthers, state.isolateId, state.wireframe);
  renderNow();
}

/* ── 3. Floating 3D Pins (for Cutaway Botanical Dioramas) ───────────────── */
const pinEls = new Map();
function rebuildPinElements() {
  const layer = $('#lifePinLayer');
  layer.innerHTML = '';
  pinEls.clear();
  if (!state.showPins || state.specimen.kind !== 'diorama' || !state.specimen.parts) return;

  state.specimen.parts.forEach(part => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hist-pin' + (state.selectedPartId === part.id ? ' on' : '');
    const shortLabel = part.th.replace(/\s*\([^)]*\)\s*/g, '').trim();
    btn.innerHTML = `<i style="background:${part.color}"></i><span>${esc(shortLabel)}</span>`;
    btn.title = `${part.th} — ${part.en}`;
    btn.addEventListener('click', e => { e.stopPropagation(); selectPart(part.id, false); window.bioPhone?.info(); });
    layer.appendChild(btn);
    pinEls.set(part.id, btn);
  });
  updatePinsPosition();
}

const tmpV = new THREE.Vector3();
function updatePinsPosition() {
  if (!state.showPins || pinEls.size === 0 || state.specimen.kind !== 'diorama') return;
  const w = viewport.clientWidth, h = viewport.clientHeight;
  if (w < 10 || h < 10) return;

  const parts = studio.getParts();
  const placed = [];

  (state.specimen.parts || []).forEach(meta => {
    const el = pinEls.get(meta.id);
    const reg = parts[meta.id];
    if (!el || !reg) return;
    if (!reg.group.visible) { el.style.display = 'none'; return; }

    tmpV.copy(studio.getPartWorldCenter(meta.id));
    tmpV.project(camera);
    if (tmpV.z > 1 || tmpV.z < -1) { el.style.display = 'none'; return; }

    let sx = (tmpV.x * 0.5 + 0.5) * w;
    let sy = (-tmpV.y * 0.5 + 0.5) * h;

    el.style.display = 'inline-flex';
    const hw = Math.max(48, (el.offsetWidth || 100) * 0.5 + 8);
    if (sx < -40 || sx > w + 40 || sy < 30 || sy > h - 60) {
      el.style.display = 'none';
      return;
    }
    sx = Math.max(hw, Math.min(w - hw, sx));
    sy = Math.max(54, Math.min(h - 102, sy));

    for (let pass = 0; pass < 3; pass++) {
      for (let k = 0; k < placed.length; k++) {
        const p = placed[k];
        if (Math.abs(sx - p.x) < (hw + p.hw - 8) && Math.abs(sy - p.y) < 25) {
          sy += (sy >= p.y ? 1 : -1) * (26 - Math.abs(sy - p.y));
          sy = Math.max(54, Math.min(h - 102, sy));
        }
      }
    }
    placed.push({ x: sx, y: sy, hw });
    el.style.left = `${sx.toFixed(1)}px`;
    el.style.top = `${sy.toFixed(1)}px`;
    el.classList.toggle('on', state.selectedPartId === meta.id);
  });
}

/* ── 4. Load Specimen (Diorama OR Smithsonian 3D CC0 GLB) ───────────────── */
async function loadSpecimen(spec) {
  state.specimen = spec;
  state.selectedPartId = null;
  state.hoveredPartId = null;
  state.isolateId = null;
  state.dimOthers = false;
  state.explode = 0;
  state.clipAxis = 'off';
  state.clipPos = 0;
  state.quizAnswered = false;
  clippingPlanes.length = 0;

  $('#lifeExplode').value = '0';
  $('#lifeExplodeVal').textContent = '0%';
  $('#lifeClipAxis').value = 'off';
  $('#lifeClipPos').value = '0';
  $('#lifeClipPos').hidden = true;

  const isDio = spec.kind === 'diorama';
  $('#lifeExplodeWrap').hidden = !isDio;
  $('#lifeExplodeSep').hidden = !isDio;
  $('#btnLifePins').hidden = !isDio;
  $('#btnLifeAnim').hidden = !isDio;
  $('#lifePartsSection').hidden = !isDio;

  // Auto-enable gentle turntable spin for real Smithsonian 3D museum specimens!
  state.spin = !isDio;
  $('#btnLifeSpin').classList.toggle('on', state.spin);

  renderSpecimenList();
  renderDossier();
  updateContextBar();

  const loaderEl = $('#lifeLoader');
  if (!isDio) {
    loaderEl.hidden = false;
    loaderEl.classList.remove('done');
    $('#llTitle').textContent = spec.th.split('(')[0].trim();
    $('#llSub').textContent = spec.source;
    $('#llBar').style.width = '25%';
  }

  try {
    await studio.loadSpecimen(spec, (msg, pct) => {
      $('#llSub').textContent = msg;
      $('#llBar').style.width = `${pct}%`;
    });

    const base = SPECIMEN_VIEWS[spec.id] || { theta: 0.48, phi: 1.24, radius: 5.6, y: -0.2 };
    cam.theta = cam.dTheta = base.theta;
    cam.phi = cam.dPhi = base.phi;
    cam.radius = cam.dRadius = base.radius * stageCut;
    cam.target.set(0, base.y, 0);
    cam.dTarget.set(0, base.y, 0);
    $$('[data-lcam]').forEach(b => b.classList.toggle('on', b.dataset.lcam === 'iso'));

    $('#lifeMetaBadge').textContent = isDio
      ? `${spec.th.split('(')[0].trim()} · ${spec.parts.length} โครงสร้าง`
      : `${spec.sci} · สแกนเลเซอร์จริง 3D`;
    $('#lifeSubBadge').textContent = isDio ? spec.animLabel : spec.source;

    if (isDio) renderPartList();
    rebuildPinElements();
    refreshVisuals();
    history.replaceState(null, '', '#specimen=' + spec.id);

    if (!isDio) {
      $('#llBar').style.width = '100%';
      loaderEl.classList.add('done');
      setTimeout(() => { loaderEl.hidden = true; }, 280);
    }
    onResize();
  } catch (err) {
    console.error('[Bio-Atlas Life]', err);
    $('#llTitle').textContent = 'โหลดสแกน 3 มิติไม่สำเร็จ';
    $('#llSub').textContent = err.message || 'ตรวจสอบไฟล์ใน models/life/';
    toast(`โหลด ${spec.th} ไม่สำเร็จ`);
  }
}

function selectPart(partId, doFocus = false) {
  state.selectedPartId = partId;
  if (partId) {
    const reg = studio.getParts()[partId];
    if (reg && reg.hidden) reg.hidden = false;
    if (state.isolateId && state.isolateId !== partId) state.isolateId = null;
  } else {
    state.isolateId = null;
    state.dimOthers = false;
  }
  if (doFocus && partId) focusPart(partId);
  refreshVisuals();
  renderPartList();
  updateContextBar();
  renderDossier();
}

/* ── 5. Left Drawer Catalog & Sub-Part List ─────────────────────────────── */
function renderCatChips() {
  const wrap = $('#lifeCatChips');
  wrap.innerHTML = CATEGORIES.map(c => `
    <button type="button" class="chip ${state.cat === c.id ? 'on' : ''}" data-lcat="${c.id}">${esc(c.label)}</button>
  `).join('');
  wrap.querySelectorAll('[data-lcat]').forEach(btn => {
    btn.addEventListener('click', () => { state.cat = btn.dataset.lcat; renderCatChips(); renderSpecimenList(); });
  });
}

function renderSpecimenList() {
  const q = state.filter.trim().toLowerCase();
  const list = SPECIMENS.filter(s => {
    if (state.cat !== 'all' && s.cat !== state.cat) return false;
    if (!q) return true;
    return s.th.toLowerCase().includes(q) || s.en.toLowerCase().includes(q)
      || s.sci.toLowerCase().includes(q) || s.catLabel.toLowerCase().includes(q);
  });

  const el = $('#lifeSpecList');
  if (!list.length) {
    el.innerHTML = `<div class="card"><p>ไม่พบสเปซิเมนที่ตรงกับ "${esc(state.filter)}"</p></div>`;
    return;
  }

  el.innerHTML = list.map(s => `
    <div class="hist-spec-card ${s.id === state.specimen.id ? 'on' : ''}" data-lspec="${s.id}" style="--pc:${s.color}" role="button" tabindex="0">
      <span class="hist-swatch" style="background:${s.color}"></span>
      <div>
        <strong>${esc(s.th)}</strong>
        <small>${esc(s.catLabel)} · ${s.kind === 'glb' ? 'Smithsonian CC0' : s.parts.length + ' โครงสร้างผ่าซีก'}</small>
      </div>
    </div>
  `).join('');

  el.querySelectorAll('.hist-spec-card').forEach(card => {
    const go = () => {
      const target = SPECIMENS.find(x => x.id === card.dataset.lspec);
      if (target && target.id !== state.specimen.id) loadSpecimen(target);
    };
    card.addEventListener('click', go);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

function renderPartList() {
  if (state.specimen.kind !== 'diorama' || !state.specimen.parts) return;
  const parts = studio.getParts();
  $('#lifePartsHeading').textContent = `โครงสร้างย่อย (${state.specimen.parts.length} ส่วน)`;
  const el = $('#lifePartList');
  el.innerHTML = state.specimen.parts.map(p => {
    const reg = parts[p.id];
    const isHidden = reg ? reg.hidden : false;
    return `
      <div class="hist-part-row ${state.selectedPartId === p.id ? 'on' : ''} ${isHidden ? 'is-hidden' : ''}" data-lpid="${p.id}">
        <span class="sys-swatch" style="background:${p.color}"></span>
        <div class="hist-part-info">
          <strong>${esc(p.th)}</strong>
          <small>${esc(p.en)}</small>
        </div>
        <button class="hist-eye" type="button" data-leye="${p.id}" title="${isHidden ? 'แสดง' : 'ซ่อน'}">${isHidden ? '◌' : '👁'}</button>
      </div>
    `;
  }).join('');

  el.querySelectorAll('.hist-part-row').forEach(row => {
    row.addEventListener('click', e => {
      const eye = e.target.closest('[data-leye]');
      if (eye) {
        e.stopPropagation();
        const reg = studio.getParts()[eye.dataset.leye];
        if (reg) { reg.hidden = !reg.hidden; refreshVisuals(); renderPartList(); }
        return;
      }
      selectPart(row.dataset.lpid, true);
    });
  });
}

function updateContextBar() {
  const bar = $('#lifeCtxBar');
  const part = (state.specimen.parts || []).find(p => p.id === state.selectedPartId);
  if (!part) { bar.hidden = true; return; }
  bar.hidden = false;
  $('#lCtxName').textContent = part.th.replace(/\s*\([^)]*\)/g, '').trim();
  $('#lCtxIsolate').classList.toggle('on', state.isolateId === part.id);
  $('#lCtxDim').classList.toggle('on', state.dimOthers);
}

/* ── 6. Right Natural History & Evolution Dossier ───────────────────────── */
function renderDossier() {
  const s = state.specimen;
  const part = (s.parts || []).find(p => p.id === state.selectedPartId) || null;

  $('#ldCatPill').textContent = s.catLabel;
  $('#ldSourcePill').textContent = s.kind === 'glb' ? 'Smithsonian CC0' : 'PBR Cutaway 3D';

  if (part) {
    $('#ldEraBanner').innerHTML = `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${part.color};margin-right:6px;vertical-align:middle"></span>${esc(s.th.split('(')[0].trim())}`;
    $('#ldTh').textContent = part.th;
    $('#ldEn').textContent = part.en;
  } else {
    $('#ldEraBanner').textContent = `${s.sci} · ${s.era}`;
    $('#ldTh').textContent = s.th;
    $('#ldEn').textContent = s.en;
  }

  $$('#ldTabs button').forEach(b => b.classList.toggle('on', b.dataset.ltab === state.tab));
  const body = $('#ldBody');

  if (state.tab === 'bio') {
    const partCard = part ? `
      <div class="card teal">
        <h4>รายละเอียดโครงสร้างย่อย</h4>
        <p>${esc(part.summary)}</p>
        <p style="margin-top:6px;font-family:var(--font-mono);font-size:11px;color:var(--accent)">${esc(part.scale)}</p>
      </div>
      <div class="card amber">
        <h4>เกร็ดชีววิทยาและการปรับตัว</h4>
        <p>${esc(part.clinical)}</p>
      </div>
      <button class="btn-sm btn-full" id="btnBackLifeSpec" type="button" style="margin-bottom:10px">← กลับดูภาพรวมสเปซิเมนทั้งหมด</button>
    ` : `
      <div class="card teal">
        <h4>ข้อมูลชีววิทยาและโครงสร้าง 3 มิติ</h4>
        <p>${esc(s.summary)}</p>
      </div>
    `;

    const taxRows = Object.entries(s.taxonomy || {}).map(([k, v]) => `<li><strong>${esc(k.replace(/_/g, ' '))}</strong>${esc(v)}</li>`).join('');
    const partChips = (s.kind === 'diorama' && s.parts) ? `
      <div class="sec-lbl">คลิกเจาะลึกโครงสร้างย่อย (${s.parts.length} ส่วน)</div>
      <div class="chip-grid">
        ${s.parts.map(p => `
          <button type="button" class="chip ${state.selectedPartId === p.id ? 'on' : ''}" data-ldpid="${p.id}">
            <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${p.color};margin-right:4px"></span>${esc(p.th.replace(/\s*\([^)]*\)/g, '').trim())}
          </button>
        `).join('')}
      </div>
    ` : '';

    body.innerHTML = `
      ${partCard}
      <div class="sec-lbl">อนุกรมวิธานและข้อมูลจำเพาะ (Taxonomy)</div>
      <ul class="kv-list">${taxRows}</ul>
      ${partChips}
      <div class="sec-lbl">เปรียบเทียบข้ามสเกลใน Bio-Atlas 3D</div>
      <div class="x-scale-grid">
        <a class="x-scale-link" href="index.html#structure=${encodeURIComponent(s.organId)}">
          <div><small>COMPARATIVE ANATOMY · ร่างกายมนุษย์ 3D</small><span>${esc(s.organLabel)}</span></div>
          <span>↗</span>
        </a>
        <a class="x-scale-link" href="histology.html#specimen=${encodeURIComponent(s.histId)}">
          <div><small>MICRO-HISTOLOGY · เนื้อเยื่อจุลภาค</small><span>${esc(s.histLabel)}</span></div>
          <span>↗</span>
        </a>
        <a class="x-scale-link" href="molecules.html#pdb=${encodeURIComponent(s.pdbId)}">
          <div><small>ATOMIC 3D · ชีวโมเลกุล (${esc(s.pdbId)})</small><span>${esc(s.pdbLabel)}</span></div>
          <span>↗</span>
        </a>
      </div>
    `;

    const backBtn = $('#btnBackLifeSpec');
    if (backBtn) backBtn.addEventListener('click', () => selectPart(null, false));
    body.querySelectorAll('[data-ldpid]').forEach(btn => btn.addEventListener('click', () => selectPart(btn.dataset.ldpid, true)));
  } else if (state.tab === 'evo') {
    body.innerHTML = `
      <div class="card teal">
        <h4>วิวัฒนาการและการปรับตัว (Evolutionary Biology)</h4>
        <p>${esc(s.evolution)}</p>
      </div>
      <div class="card amber">
        <h4>บทบาทในระบบนิเวศและการอนุรักษ์ (Ecology)</h4>
        <p>${esc(s.ecology)}</p>
      </div>
      <div class="card">
        <h4>แหล่งที่มาและลิขสิทธิ์เปิด (Open Access)</h4>
        <p style="font-size:11.5px">${s.kind === 'glb'
          ? 'แบบจำลองสแกนเลเซอร์ 3 มิติจริงจาก Smithsonian Institution Open Access (3d.si.edu) เผยแพร่ภายใต้สัญญาอนุญาตสาธารณสมบัติ CC0 1.0 Universal เพื่อการศึกษาและวิทยาศาสตร์'
          : 'แบบจำลองผ่าซีก PBR 3 มิติออกแบบเพื่อการศึกษาด้านพฤกษศาสตร์และชีววิทยาระดับเซลล์ในชุด Bio-Atlas 3D'}</p>
      </div>
    `;
  } else if (state.tab === 'quiz') {
    const q = s.quiz;
    body.innerHTML = `
      <div class="card teal">
        <h4>แบบทดสอบชีววิทยา · ${esc(s.th.split('(')[0].trim())}</h4>
        <p style="font-weight:600;color:var(--ink)">${esc(q.q)}</p>
      </div>
      <div>
        ${q.choices.map((ch, idx) => `
          <button type="button" class="quiz-choice" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${esc(ch)}</button>
        `).join('')}
      </div>
      <div id="lifeQuizExp"></div>
      <button class="btn-sm primary btn-full" id="btnNextLifeQuiz" type="button" style="margin-top:10px">สำรวจสิ่งมีชีวิตถัดไป →</button>
    `;

    body.querySelectorAll('.quiz-choice').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const chosen = Number(btn.dataset.qidx);
        body.querySelectorAll('.quiz-choice').forEach((b, i) => {
          b.disabled = true;
          if (i === q.ans) b.classList.add('correct');
          else if (i === chosen) b.classList.add('wrong');
        });
        $('#lifeQuizExp').innerHTML = `
          <div class="card ${chosen === q.ans ? 'teal' : 'crimson'}" style="margin-top:8px">
            <h4>${chosen === q.ans ? '✓ ถูกต้อง! ยอดเยี่ยมมาก' : '✗ ยังไม่ตรง — ดูคำอธิบายด้านล่าง'}</h4>
            <p>${esc(q.exp)}</p>
          </div>
        `;
      });
    });

    $('#btnNextLifeQuiz').addEventListener('click', () => {
      const idx = SPECIMENS.findIndex(x => x.id === s.id);
      loadSpecimen(SPECIMENS[(idx + 1) % SPECIMENS.length]);
    });
  }
}

/* ── 7. Pointer Orbit / Pan / Zoom & Picking ────────────────────────────── */
const raycaster = new THREE.Raycaster();
const ptrNdc = new THREE.Vector2();
let dragMode = null, lastX = 0, lastY = 0, movedPx = 0, hoverRaf = 0;

function pickPartAt(clientX, clientY) {
  if (state.specimen.kind !== 'diorama') return null;
  const rect = canvas.getBoundingClientRect();
  ptrNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ptrNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ptrNdc, camera);
  const visibleMeshes = [];
  Object.values(studio.getParts()).forEach(p => { if (p.group.visible) visibleMeshes.push(...p.meshes); });
  const hits = raycaster.intersectObjects(visibleMeshes, false);
  return hits.length ? hits[0].object.userData.partId : null;
}

function orbitBy(dx, dy) {
  cam.dTheta -= dx * 0.0072;
  cam.dPhi = Math.max(0.14, Math.min(Math.PI - 0.14, cam.dPhi - dy * 0.0072));
  markDirty();
}
function panBy(dx, dy) {
  const s = cam.dRadius * 0.0014;
  const right = new THREE.Vector3(Math.cos(cam.theta), 0, -Math.sin(cam.theta));
  cam.dTarget.addScaledVector(right, -dx * s);
  cam.dTarget.y += dy * s;
  markDirty();
}
function dollyBy(factor) {
  cam.dRadius = Math.max(1.8, Math.min(12.0 * stageCut, cam.dRadius * factor));
  markDirty();
}
function pickOrClearAt(clientX, clientY) {
  if (state.specimen.kind !== 'diorama') return;
  const pid = pickPartAt(clientX, clientY);
  if (pid) { selectPart(pid, false); window.bioPhone?.info(); }
  else if (state.selectedPartId) selectPart(null, false);
}

touchOrbit(viewport, canvas, {
  start() { $('#lifeHoverTip').hidden = true; },
  rotate: orbitBy, pan: panBy, zoom: dollyBy, tap: pickOrClearAt
});

canvas.addEventListener('pointerdown', e => {
  dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
  lastX = e.clientX; lastY = e.clientY; movedPx = 0;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

canvas.addEventListener('pointermove', e => {
  if (dragMode) {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    movedPx += Math.hypot(dx, dy);
    lastX = e.clientX; lastY = e.clientY;
    if (dragMode === 'orbit') orbitBy(dx, dy);
    else panBy(dx, dy);
    $('#lifeHoverTip').hidden = true;
    return;
  }

  if (state.specimen.kind !== 'diorama') return;
  const cx = e.clientX, cy = e.clientY;
  if (hoverRaf) return;
  hoverRaf = requestAnimationFrame(() => {
    hoverRaf = 0;
    const pid = pickPartAt(cx, cy);
    if (pid !== state.hoveredPartId) { state.hoveredPartId = pid; refreshVisuals(); }
    const tip = $('#lifeHoverTip');
    if (pid) {
      const meta = (state.specimen.parts || []).find(p => p.id === pid);
      if (meta) {
        const rect = viewport.getBoundingClientRect();
        $('#lhtDot').style.background = meta.color;
        $('#lhtTh').textContent = meta.th;
        $('#lhtEn').textContent = meta.en;
        tip.style.left = `${Math.min(rect.width - 250, Math.max(10, cx - rect.left + 14))}px`;
        tip.style.top = `${Math.min(rect.height - 64, Math.max(10, cy - rect.top - 12))}px`;
        tip.hidden = false;
      }
    } else tip.hidden = true;
  });
});

canvas.addEventListener('pointerup', e => {
  if (!dragMode) return;
  dragMode = null;
  if (movedPx < 6) pickOrClearAt(e.clientX, e.clientY);
});
canvas.addEventListener('pointerleave', () => { $('#lifeHoverTip').hidden = true; });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  dollyBy(1 + e.deltaY * 0.0011);
}, { passive: false });

/* ── 8. Wire UI Controls ────────────────────────────────────────────────── */
$('#btnTheme').addEventListener('click', () => applyTheme(state.theme === 'cyber' ? 'aurora' : 'cyber'));
$('#btnFullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});
$('#btnLifeExpand').addEventListener('click', () => { $('#lifeDossier').classList.toggle('wide'); setTimeout(onResize, 220); });
$('#lifeFilterInput').addEventListener('input', e => { state.filter = e.target.value; renderSpecimenList(); });

$$('#ldTabs button').forEach(btn => btn.addEventListener('click', () => { state.tab = btn.dataset.ltab; renderDossier(); }));
$$('[data-lcam]').forEach(btn => btn.addEventListener('click', () => setCamPreset(btn.dataset.lcam)));

$('#lifeExplode').addEventListener('input', e => {
  const v = Number(e.target.value);
  state.explode = v / 100;
  $('#lifeExplodeVal').textContent = `${v}%`;
  studio.setExplode(state.explode);
  renderNow();
});

$('#lifeClipAxis').addEventListener('change', e => { state.clipAxis = e.target.value; applyClipping(); });
$('#lifeClipPos').addEventListener('input', e => { state.clipPos = Number(e.target.value); applyClipping(); });

$('#btnLifePins').addEventListener('click', () => {
  state.showPins = !state.showPins;
  $('#btnLifePins').classList.toggle('on', state.showPins);
  rebuildPinElements();
});
$('#btnLifeWire').addEventListener('click', () => {
  state.wireframe = !state.wireframe;
  $('#btnLifeWire').classList.toggle('on', state.wireframe);
  refreshVisuals();
});
$('#btnLifeAnim').addEventListener('click', () => {
  state.animOn = !state.animOn;
  $('#btnLifeAnim').classList.toggle('on', state.animOn);
  markDirty();
});
$('#btnLifeSpin').addEventListener('click', () => {
  state.spin = !state.spin;
  $('#btnLifeSpin').classList.toggle('on', state.spin);
  markDirty();
});
$('#btnLifePng').addEventListener('click', () => {
  renderNow();
  const a = document.createElement('a');
  a.download = `bio-atlas-life-${state.specimen.id}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
  toast(`บันทึกภาพ ${state.specimen.id}.png แล้ว`);
});

$('#lCtxFocus').addEventListener('click', () => { if (state.selectedPartId) focusPart(state.selectedPartId); });
$('#lCtxIsolate').addEventListener('click', () => {
  if (!state.selectedPartId) return;
  state.isolateId = state.isolateId === state.selectedPartId ? null : state.selectedPartId;
  refreshVisuals(); updateContextBar();
});
$('#lCtxDim').addEventListener('click', () => { state.dimOthers = !state.dimOthers; refreshVisuals(); updateContextBar(); });
$('#lCtxShowAll').addEventListener('click', () => {
  state.isolateId = null; state.dimOthers = false;
  Object.values(studio.getParts()).forEach(p => { p.hidden = false; p.faded = false; });
  refreshVisuals(); renderPartList(); updateContextBar();
});
$('#lCtxClear').addEventListener('click', () => selectPart(null, false));

/* ── 9. Efficient Render Loop (~20fps idle animation/turntable, 60fps drag) ─ */
let lastTs = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
  lastTs = now;

  if (state.spin && !dragMode && (now - lastDrawTs >= 45)) {
    cam.dTheta += 0.014;
    needsRender = true;
  }

  const camDelta = Math.abs(cam.dTheta - cam.theta)
    + Math.abs(cam.dPhi - cam.phi)
    + Math.abs(cam.dRadius - cam.radius)
    + cam.dTarget.distanceTo(cam.target);

  const camMoving = camDelta > 0.0008;
  if (camMoving) {
    const k = 1 - Math.exp(-10 * dt);
    cam.theta += (cam.dTheta - cam.theta) * k;
    cam.phi += (cam.dPhi - cam.phi) * k;
    cam.radius += (cam.dRadius - cam.radius) * k;
    cam.target.lerp(cam.dTarget, k);
    needsRender = true;
  }

  const animDue = state.specimen.kind === 'diorama' && state.animOn && (now - lastDrawTs >= 50);
  if (animDue) {
    studio.tickAnimation(now * 0.001, Math.min(0.06, (now - lastDrawTs) / 1000 || 0.05));
    needsRender = true;
  }

  if (needsRender) {
    updateCameraImmediate();
    renderer.render(scene, camera);
    if (camMoving || !lastDrawTs) updatePinsPosition();
    needsRender = false;
    lastDrawTs = now;
  }
}

/* ── 10. Boot & URL Hash Routing ────────────────────────────────────────── */
applyTheme(state.theme);
renderCatChips();
const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
const initSpec = SPECIMENS.find(s => s.id === hashParams.get('specimen')) || SPECIMENS[0];
loadSpecimen(initSpec);
requestAnimationFrame(animate);
