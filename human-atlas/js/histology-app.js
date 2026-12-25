/* ═══════════════════════════════════════════════════════════════════════════
   histology-app.js — Bio-Atlas 3D: Micro-Histology Interactive Workstation
   ควบคุมฉากจำลองเนื้อเยื่อจุลภาค 3 มิติ 6 สเปซิเมน (57 โครงสร้าง)
   Orbit/Pan/Zoom ลื่นไหล · ป้ายชี้ 3D เรียลไทม์ · แยกชั้น Explode · ตัดระนาบ 3D
   เชื่อมโยงข้ามสเกลระหว่าง ร่างกาย 3D (index.html) ↔ จุลภาค ↔ อะตอม (molecules.html)
   ═══════════════════════════════════════════════════════════════════════════ */

import { createHistologyStudio } from './histology-meshes.js?v=20261222_v3';
import { touchOrbit } from './touch-orbit.js?v=20261224_v1';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

const SPECIMENS = window.ATLAS_HISTOLOGY || [];

const normTheme = t => (t === 'aurora' || t === 'folio') ? 'aurora' : 'cyber';
const state = {
  theme: (() => { try { const t = JSON.parse(localStorage.getItem('bio_atlas_state_v3') || '{}').theme; return t ? normTheme(t) : 'cyber'; } catch (_) { return 'cyber'; } })(),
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
  tab: 'hist',
  partFilter: '',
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

/* ── 1. Initialize 3D Micro-Histology Studio ────────────────────────────── */
const canvas = $('#histCanvas');
const viewport = $('#histViewport');
const clippingPlanes = [];
const studio = createHistologyStudio(canvas, clippingPlanes);
const { THREE, renderer, scene, camera } = studio;

// Smooth Damped Spherical Camera Controller
const cam = {
  theta: 0.56, phi: 1.18, radius: 5.8,
  target: new THREE.Vector3(0, 0, 0),
  dTheta: 0.56, dPhi: 1.18, dRadius: 5.8,
  dTarget: new THREE.Vector3(0, 0, 0)
};

const SPECIMEN_VIEWS = {
  skin:          { theta: 0.46, phi: 1.15, radius: 6.85, y: -0.14 },
  nephron:       { theta: 0.24, phi: 1.32, radius: 6.45, y: -0.22 },
  alveolus:      { theta: 0.38, phi: 1.28, radius: 5.65, y: -0.08 },
  synapse:       { theta: 0.34, phi: 1.24, radius: 5.85, y: -0.10 },
  cell:          { theta: 0.58, phi: 1.16, radius: 5.65, y: -0.08 },
  villi:         { theta: 0.44, phi: 1.18, radius: 6.25, y: -0.14 },
  capillary_bed: { theta: 0.16, phi: 1.34, radius: 6.15, y: -0.06 }
};

let needsRender = true;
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

function setCamPreset(mode) {
  const base = SPECIMEN_VIEWS[state.specimen.id] || { theta: 0.52, phi: 1.18, radius: 5.5, y: 0 };
  if (mode === 'iso' || mode === 'fit') {
    cam.dTheta = base.theta; cam.dPhi = base.phi; cam.dRadius = base.radius * stageCut;
    cam.dTarget.set(0, base.y, 0);
  } else if (mode === 'front') {
    cam.dTheta = 0.0; cam.dPhi = 1.46; cam.dRadius = base.radius * 0.94 * stageCut;
    cam.dTarget.set(0, base.y, 0);
  } else if (mode === 'side') {
    cam.dTheta = Math.PI * 0.5; cam.dPhi = 1.42; cam.dRadius = base.radius * 0.96 * stageCut;
    cam.dTarget.set(0, base.y, 0);
  } else if (mode === 'top') {
    cam.dTheta = 0.0; cam.dPhi = 0.24; cam.dRadius = base.radius * 1.02 * stageCut;
    cam.dTarget.set(0, base.y, 0);
  }
  $$('[data-hcam]').forEach(b => b.classList.toggle('on', b.dataset.hcam === mode));
  markDirty();
}

function focusPart(partId) {
  const parts = studio.getParts();
  const p = parts[partId];
  if (!p) return;
  const c = studio.getPartWorldCenter(partId);
  cam.dTarget.copy(c);
  cam.dRadius = Math.max(2.3, Math.min(4.6, p.radius * 3.1)) * stageCut;
  markDirty();
}

function onResize() {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitStage();
  renderer.setSize(w, h, false);
  updateCameraImmediate();
  renderer.render(scene, camera);
  updatePinsPosition();
}
new ResizeObserver(onResize).observe(viewport);
window.addEventListener('resize', onResize);

/* ── 2. Theme Sync ──────────────────────────────────────────────────────── */
function applyTheme(t) {
  state.theme = normTheme(t);
  document.documentElement.setAttribute('data-theme', state.theme);
  studio.setThemeLights(state.theme);
  markDirty();
  try {
    const prev = JSON.parse(localStorage.getItem('bio_atlas_state_v3') || '{}');
    prev.theme = state.theme;
    localStorage.setItem('bio_atlas_state_v3', JSON.stringify(prev));
  } catch (_) {}
}

/* ── 3. Clipping Plane Control ──────────────────────────────────────────── */
function applyClipping() {
  clippingPlanes.length = 0;
  const slider = $('#histClipPos');
  if (state.clipAxis !== 'off') {
    slider.hidden = false;
    const val = state.clipPos / 100; // -1.6 .. +1.6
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
  markDirty();
}

/* ── 4. 3D Floating Callout Labels (Pin Layer) ──────────────────────────── */
const pinEls = new Map(); // partId -> DOM button

function rebuildPinElements() {
  const layer = $('#histPinLayer');
  layer.innerHTML = '';
  pinEls.clear();
  if (!state.showPins) return;

  state.specimen.parts.forEach(part => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hist-pin' + (state.selectedPartId === part.id ? ' on' : '');
    const shortLabel = part.th.replace(/\s*\([^)]*\)\s*/g, '').trim();
    btn.innerHTML = `<i style="background:${part.color}"></i><span>${esc(shortLabel)}</span>`;
    btn.title = `${part.th} — ${part.en}`;
    btn.addEventListener('click', e => {
      e.stopPropagation();
      selectPart(part.id, false);
      window.bioPhone?.info();
    });
    layer.appendChild(btn);
    pinEls.set(part.id, btn);
  });
  updatePinsPosition();
}

const tmpV = new THREE.Vector3();
function updatePinsPosition() {
  if (!state.showPins || pinEls.size === 0) return;
  const w = viewport.clientWidth, h = viewport.clientHeight;
  if (w < 10 || h < 10) return;

  const parts = studio.getParts();
  const placed = [];

  state.specimen.parts.forEach(meta => {
    const el = pinEls.get(meta.id);
    const reg = parts[meta.id];
    if (!el || !reg) return;

    const visible = reg.group.visible;
    if (!visible) { el.style.display = 'none'; return; }

    tmpV.copy(studio.getPartWorldCenter(meta.id));
    tmpV.project(camera);
    if (tmpV.z > 1 || tmpV.z < -1) { el.style.display = 'none'; return; }

    let sx = (tmpV.x * 0.5 + 0.5) * w;
    let sy = (-tmpV.y * 0.5 + 0.5) * h;

    // Show briefly to measure exact rendered half-width for crisp clamping inside stage bounds
    el.style.display = 'inline-flex';
    const hw = Math.max(48, (el.offsetWidth || 100) * 0.5 + 8);
    if (sx < -40 || sx > w + 40 || sy < 30 || sy > h - 60) {
      el.style.display = 'none';
      return;
    }
    sx = Math.max(hw, Math.min(w - hw, sx));
    sy = Math.max(54, Math.min(h - 102, sy));

    // Multi-pass vertical & slight horizontal de-collision so zero pins overlap each other
    for (let pass = 0; pass < 3; pass++) {
      for (let k = 0; k < placed.length; k++) {
        const p = placed[k];
        if (Math.abs(sx - p.x) < (hw + p.hw - 8) && Math.abs(sy - p.y) < 25) {
          const dir = sy >= p.y ? 1 : -1;
          sy += dir * (26 - Math.abs(sy - p.y));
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

/* ── 5. Load Specimen & Select Micro-Structure ──────────────────────────── */
function loadSpecimen(spec, initialPartId = null) {
  state.specimen = spec;
  state.selectedPartId = null;
  state.hoveredPartId = null;
  state.isolateId = null;
  state.dimOthers = false;
  state.explode = 0;
  state.clipAxis = 'off';
  state.clipPos = 0;
  state.partFilter = '';
  state.quizAnswered = false;

  $('#histExplode').value = '0';
  $('#histExplodeVal').textContent = '0%';
  $('#histClipAxis').value = 'off';
  $('#histClipPos').value = '0';
  $('#histClipPos').hidden = true;
  $('#histPartFilter').value = '';
  clippingPlanes.length = 0;

  studio.loadSpecimen(spec.id);
  studio.setExplode(0);

  const base = SPECIMEN_VIEWS[spec.id] || { theta: 0.52, phi: 1.18, radius: 5.5, y: 0 };
  cam.theta = cam.dTheta = base.theta;
  cam.phi = cam.dPhi = base.phi;
  cam.radius = cam.dRadius = base.radius * stageCut;
  cam.target.set(0, base.y, 0);
  cam.dTarget.set(0, base.y, 0);
  $$('[data-hcam]').forEach(b => b.classList.toggle('on', b.dataset.hcam === 'iso'));

  $('#histMetaBadge').textContent = `${spec.th.replace(/\s*\([^)]*\)/g, '')} · ${spec.parts.length} โครงสร้าง`;
  $('#histAnimBadge').textContent = spec.animLabel;
  $('#histAnimBadge').hidden = !state.animOn;

  renderSpecimenList();
  renderPartList();
  rebuildPinElements();
  refreshVisuals();
  updateContextBar();
  renderDossier();

  if (initialPartId && spec.parts.some(p => p.id === initialPartId)) {
    selectPart(initialPartId, true);
  } else {
    history.replaceState(null, '', `#specimen=${spec.id}`);
  }

  onResize();
}

function selectPart(partId, doFocus = false) {
  if (state.selectedPartId === partId && !doFocus) {
    // Keep selected; allow quick focus via context bar or double click
  }
  state.selectedPartId = partId;
  if (partId) {
    const reg = studio.getParts()[partId];
    if (reg && reg.hidden) { reg.hidden = false; }
    if (state.isolateId && state.isolateId !== partId) state.isolateId = null;
    history.replaceState(null, '', `#specimen=${state.specimen.id}&part=${partId}`);
  } else {
    state.isolateId = null;
    state.dimOthers = false;
    history.replaceState(null, '', `#specimen=${state.specimen.id}`);
  }
  if (doFocus && partId) focusPart(partId);
  refreshVisuals();
  renderPartList();
  updateContextBar();
  updatePinsPosition();
  renderDossier();
}

/* ── 6. Left Drawer Renderers ───────────────────────────────────────────── */
function renderSpecimenList() {
  const el = $('#histSpecList');
  el.innerHTML = SPECIMENS.map(s => `
    <div class="hist-spec-card ${s.id === state.specimen.id ? 'on' : ''}" data-spec="${s.id}" style="--pc:${s.color}" role="button" tabindex="0">
      <span class="hist-swatch" style="background:${s.color}"></span>
      <div>
        <strong>${esc(s.th)}</strong>
        <small>${esc(s.scale)} · ${s.parts.length} ชิ้นส่วน</small>
      </div>
    </div>
  `).join('');

  el.querySelectorAll('.hist-spec-card').forEach(card => {
    const go = () => {
      const target = SPECIMENS.find(x => x.id === card.dataset.spec);
      if (target && target.id !== state.specimen.id) loadSpecimen(target);
    };
    card.addEventListener('click', go);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

function renderPartList() {
  const q = state.partFilter.trim().toLowerCase();
  const parts = studio.getParts();
  $('#histPartsHeading').textContent = `โครงสร้างย่อยในสเปซิเมนนี้ (${state.specimen.parts.length})`;

  const list = state.specimen.parts.filter(p =>
    !q || p.th.toLowerCase().includes(q) || p.en.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q)
  );

  const el = $('#histPartList');
  if (!list.length) {
    el.innerHTML = `<div class="card"><p>ไม่พบโครงสร้างที่ตรงกับ "${esc(state.partFilter)}"</p></div>`;
    return;
  }

  el.innerHTML = list.map(p => {
    const reg = parts[p.id];
    const isHidden = reg ? reg.hidden : false;
    return `
      <div class="hist-part-row ${state.selectedPartId === p.id ? 'on' : ''} ${isHidden ? 'is-hidden' : ''}" data-pid="${p.id}">
        <span class="sys-swatch" style="background:${p.color}"></span>
        <div class="hist-part-info">
          <strong>${esc(p.th)}</strong>
          <small>${esc(p.en)}</small>
        </div>
        <button class="hist-eye" type="button" data-eye="${p.id}" title="${isHidden ? 'แสดงส่วนนี้' : 'ซ่อนส่วนนี้'}">${isHidden ? '◌' : '👁'}</button>
      </div>
    `;
  }).join('');

  el.querySelectorAll('.hist-part-row').forEach(row => {
    row.addEventListener('click', e => {
      const eye = e.target.closest('[data-eye]');
      if (eye) {
        e.stopPropagation();
        const pid = eye.dataset.eye;
        const reg = studio.getParts()[pid];
        if (reg) {
          reg.hidden = !reg.hidden;
          refreshVisuals();
          renderPartList();
          updatePinsPosition();
        }
        return;
      }
      selectPart(row.dataset.pid, true);
    });
  });
}

function updateContextBar() {
  const bar = $('#histCtxBar');
  const part = state.specimen.parts.find(p => p.id === state.selectedPartId);
  if (!part) { bar.hidden = true; return; }
  bar.hidden = false;
  $('#ctxName').textContent = part.th.replace(/\s*\([^)]*\)/g, '').trim();
  const reg = studio.getParts()[part.id];
  $('#ctxIsolate').classList.toggle('on', state.isolateId === part.id);
  $('#ctxDim').classList.toggle('on', state.dimOthers);
  $('#ctxFade').classList.toggle('on', !!(reg && reg.faded));
}

/* ── 7. Right Clinical Histology Dossier ────────────────────────────────── */
function renderDossier() {
  const spec = state.specimen;
  const part = spec.parts.find(p => p.id === state.selectedPartId) || null;

  $('#hdSpecPill').textContent = spec.th.split('(')[0].trim();
  $('#hdScalePill').textContent = part ? part.scale : spec.scale;

  if (part) {
    $('#hdSubBanner').innerHTML = `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${part.color};margin-right:6px;vertical-align:middle"></span>โครงสร้างย่อยใน ${esc(spec.th.split('(')[0].trim())}`;
    $('#hdTh').textContent = part.th;
    $('#hdEn').textContent = part.en;
  } else {
    $('#hdSubBanner').textContent = `สเปซิเมน 3 มิติ · ${spec.parts.length} โครงสร้างคลิกแยกได้อิสระ`;
    $('#hdTh').textContent = spec.th;
    $('#hdEn').textContent = spec.en;
  }

  $$('#hdTabs button').forEach(b => b.classList.toggle('on', b.dataset.htab === state.tab));
  const body = $('#hdBody');

  if (state.tab === 'hist') {
    const activeHtml = part ? `
      <div class="card teal">
        <h4>รายละเอียดทางจุลกายวิภาค (Histology)</h4>
        <p>${esc(part.summary)}</p>
        <p style="margin-top:6px;font-family:var(--font-mono);font-size:11px;color:var(--accent)">สเกล/ลักษณะเด่น: ${esc(part.scale)}</p>
      </div>
      <div class="card crimson">
        <h4>ความเชื่อมโยงทางคลินิก (Clinical Note)</h4>
        <p>${esc(part.clinical)}</p>
      </div>
      <button class="btn-sm btn-full" id="btnBackSpecOverview" type="button" style="margin-bottom:10px">← กลับดูภาพรวมสเปซิเมนทั้งหมด</button>
    ` : `
      <div class="card teal">
        <h4>ภาพรวมสเปซิเมนจุลภาค</h4>
        <p>${esc(spec.summary)}</p>
      </div>
      <div class="card amber">
        <h4>แอนิเมชันสรีรวิทยาจุลภาค (Live)</h4>
        <p>${esc(spec.animLabel)}</p>
      </div>
    `;

    body.innerHTML = `
      ${activeHtml}
      <div class="sec-lbl">เชื่อมโยงข้ามสเกลใน Bio-Atlas 3D</div>
      <div class="x-scale-grid">
        <a class="x-scale-link" href="index.html#structure=${encodeURIComponent(spec.organId)}">
          <div>
            <small>MACRO ANATOMY 3D · ระดับอวัยวะ</small>
            <span>${esc(spec.organLabel)}</span>
          </div>
          <span>↗</span>
        </a>
        <a class="x-scale-link" href="molecules.html#pdb=${encodeURIComponent(spec.pdbId)}">
          <div>
            <small>ATOMIC 3D · RCSB PDB (${esc(spec.pdbId)})</small>
            <span>${esc(spec.pdbLabel)}</span>
          </div>
          <span>↗</span>
        </a>
      </div>

      <div class="sec-lbl">คลิกเจาะลึกทีละโครงสร้าง (${spec.parts.length} ส่วน)</div>
      <div class="chip-grid" id="dosPartChips">
        ${spec.parts.map(p => `
          <button type="button" class="chip ${state.selectedPartId === p.id ? 'on' : ''}" data-dpid="${p.id}">
            <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${p.color};margin-right:4px"></span>${esc(p.th.replace(/\s*\([^)]*\)/g, '').trim())}
          </button>
        `).join('')}
      </div>

      <div class="card" style="margin-top:10px">
        <h4>หมายเหตุด้านการศึกษา</h4>
        <p style="font-size:11.5px">แบบจำลองจุลภาค 3 มิตินี้ออกแบบเพื่อประกอบการเรียนรู้ด้านมิญชวิทยา (Histology) และสรีรวิทยาระดับเซลล์ ไม่ใช้แทนการตรวจชิ้นเนื้อทางพยาธิวิทยาหรือวินิจฉัยโรคทางคลินิก</p>
      </div>
    `;

    const backBtn = $('#btnBackSpecOverview');
    if (backBtn) backBtn.addEventListener('click', () => selectPart(null, false));
    body.querySelectorAll('[data-dpid]').forEach(btn => {
      btn.addEventListener('click', () => selectPart(btn.dataset.dpid, true));
    });
  } else if (state.tab === 'clin') {
    const primary = part ? `
      <div class="card crimson">
        <h4>จุดเน้นทางคลินิก: ${esc(part.th)}</h4>
        <p>${esc(part.clinical)}</p>
      </div>
    ` : '';

    body.innerHTML = `
      ${primary}
      <div class="sec-lbl">พยาธิสภาพและโรคที่เกี่ยวข้องทั้งหมดในสเปซิเมนนี้</div>
      ${spec.parts.map(p => `
        <div class="card ${state.selectedPartId === p.id ? 'crimson' : ''}" data-clin-pid="${p.id}" style="cursor:pointer">
          <h4>
            <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${p.color};margin-right:6px"></span>${esc(p.th.replace(/\s*\([^)]*\)/g, '').trim())}</span>
          </h4>
          <p>${esc(p.clinical)}</p>
        </div>
      `).join('')}
    `;

    body.querySelectorAll('[data-clin-pid]').forEach(c => {
      c.addEventListener('click', () => selectPart(c.dataset.clinPid, true));
    });
  } else if (state.tab === 'quiz') {
    const q = spec.quiz;
    body.innerHTML = `
      <div class="card teal">
        <h4>แบบทดสอบความเข้าใจ · ${esc(spec.th.split('(')[0].trim())}</h4>
        <p style="font-weight:600;color:var(--ink)">${esc(q.q)}</p>
      </div>
      <div id="histQuizChoices">
        ${q.choices.map((ch, idx) => `
          <button type="button" class="quiz-choice" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${esc(ch)}</button>
        `).join('')}
      </div>
      <div id="histQuizExp"></div>
      <button class="btn-sm primary btn-full" id="btnNextSpecQuiz" type="button" style="margin-top:10px">ลองสเปซิเมนถัดไป →</button>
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
        $('#histQuizExp').innerHTML = `
          <div class="card ${chosen === q.ans ? 'teal' : 'crimson'}" style="margin-top:8px">
            <h4>${chosen === q.ans ? '✓ ถูกต้อง! แม่นยำมาก' : '✗ ยังไม่ตรง — ดูเฉลยด้านล่าง'}</h4>
            <p>${esc(q.exp)}</p>
          </div>
        `;
      });
    });

    $('#btnNextSpecQuiz').addEventListener('click', () => {
      const idx = SPECIMENS.findIndex(s => s.id === spec.id);
      const next = SPECIMENS[(idx + 1) % SPECIMENS.length];
      loadSpecimen(next);
    });
  }
}

/* ── 8. Pointer Orbit / Pan / Zoom & Raycast Picking ────────────────────── */
const raycaster = new THREE.Raycaster();
const ptrNdc = new THREE.Vector2();
let dragMode = null; // 'orbit' | 'pan'
let downX = 0, downY = 0, lastX = 0, lastY = 0, movedPx = 0;

function pickPartAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  ptrNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ptrNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ptrNdc, camera);

  const visibleMeshes = [];
  Object.values(studio.getParts()).forEach(p => {
    if (p.group.visible) visibleMeshes.push(...p.meshes);
  });
  const hits = raycaster.intersectObjects(visibleMeshes, false);
  for (let i = 0; i < hits.length; i++) {
    const pid = hits[i].object.userData.partId;
    if (pid) return pid;
  }
  return null;
}

function orbitBy(dx, dy) {
  cam.dTheta -= dx * 0.0072;
  cam.dPhi = Math.max(0.14, Math.min(Math.PI - 0.14, cam.dPhi - dy * 0.0072));
  markDirty();
}
function panBy(dx, dy) {
  const panScale = cam.dRadius * 0.0014;
  const right = new THREE.Vector3(Math.cos(cam.theta), 0, -Math.sin(cam.theta));
  const up = new THREE.Vector3(0, 1, 0);
  cam.dTarget.addScaledVector(right, -dx * panScale);
  cam.dTarget.addScaledVector(up, dy * panScale);
  markDirty();
}
function dollyBy(factor) {
  cam.dRadius = Math.max(1.8, Math.min(11.0 * stageCut, cam.dRadius * factor));
  markDirty();
}
function pickOrClearAt(clientX, clientY) {
  const pid = pickPartAt(clientX, clientY);
  if (pid) { selectPart(pid, false); window.bioPhone?.info(); }
  else if (state.selectedPartId) selectPart(null, false);
}

touchOrbit(viewport, canvas, {
  start() { $('#histHoverTip').hidden = true; },
  rotate: orbitBy, pan: panBy, zoom: dollyBy, tap: pickOrClearAt
});

canvas.addEventListener('pointerdown', e => {
  dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
  downX = lastX = e.clientX;
  downY = lastY = e.clientY;
  movedPx = 0;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('contextmenu', e => e.preventDefault());

let hoverRaf = 0;
canvas.addEventListener('pointermove', e => {
  if (dragMode) {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    movedPx += Math.hypot(dx, dy);
    lastX = e.clientX; lastY = e.clientY;
    if (dragMode === 'orbit') orbitBy(dx, dy);
    else panBy(dx, dy);
    $('#histHoverTip').hidden = true;
    return;
  }

  const cx = e.clientX, cy = e.clientY;
  if (hoverRaf) return;
  hoverRaf = requestAnimationFrame(() => {
    hoverRaf = 0;
    const pid = pickPartAt(cx, cy);
    if (pid !== state.hoveredPartId) {
      state.hoveredPartId = pid;
      refreshVisuals();
    }
    const tip = $('#histHoverTip');
    if (pid) {
      const meta = state.specimen.parts.find(p => p.id === pid);
      if (meta) {
        const rect = viewport.getBoundingClientRect();
        $('#htDot').style.background = meta.color;
        $('#htTh').textContent = meta.th;
        $('#htEn').textContent = meta.en;
        tip.style.left = `${Math.min(rect.width - 250, Math.max(10, cx - rect.left + 14))}px`;
        tip.style.top = `${Math.min(rect.height - 70, Math.max(10, cy - rect.top - 12))}px`;
        tip.hidden = false;
      }
    } else {
      tip.hidden = true;
    }
  });
});

canvas.addEventListener('pointerup', e => {
  if (!dragMode) return;
  dragMode = null;
  if (movedPx < 6) pickOrClearAt(e.clientX, e.clientY);
});

canvas.addEventListener('dblclick', e => {
  const pid = pickPartAt(e.clientX, e.clientY);
  if (pid) selectPart(pid, true);
  else setCamPreset('fit');
});

canvas.addEventListener('pointerleave', () => {
  $('#histHoverTip').hidden = true;
  if (state.hoveredPartId) {
    state.hoveredPartId = null;
    refreshVisuals();
  }
});

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  dollyBy(1 + e.deltaY * 0.0011);
}, { passive: false });

/* ── 9. Wire Up UI Buttons & Controls ───────────────────────────────────── */
$('#btnTheme').addEventListener('click', () => applyTheme(state.theme === 'cyber' ? 'aurora' : 'cyber'));
$('#btnFullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});
$('#btnHistExpand').addEventListener('click', () => {
  $('#histDossier').classList.toggle('wide');
  setTimeout(onResize, 220);
});

$('#histPartFilter').addEventListener('input', e => {
  state.partFilter = e.target.value;
  renderPartList();
});

$$('#hdTabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    state.tab = btn.dataset.htab;
    renderDossier();
  });
});

$$('[data-hcam]').forEach(btn => {
  btn.addEventListener('click', () => setCamPreset(btn.dataset.hcam));
});

$('#histExplode').addEventListener('input', e => {
  const v = Number(e.target.value);
  state.explode = v / 100;
  $('#histExplodeVal').textContent = `${v}%`;
  studio.setExplode(state.explode);
  updatePinsPosition();
  markDirty();
});

$('#histClipAxis').addEventListener('change', e => {
  state.clipAxis = e.target.value;
  applyClipping();
});

$('#histClipPos').addEventListener('input', e => {
  state.clipPos = Number(e.target.value);
  applyClipping();
});

$('#btnHistPins').addEventListener('click', () => {
  state.showPins = !state.showPins;
  $('#btnHistPins').classList.toggle('on', state.showPins);
  rebuildPinElements();
});

$('#btnHistWire').addEventListener('click', () => {
  state.wireframe = !state.wireframe;
  $('#btnHistWire').classList.toggle('on', state.wireframe);
  refreshVisuals();
});

$('#btnHistAnim').addEventListener('click', () => {
  state.animOn = !state.animOn;
  $('#btnHistAnim').classList.toggle('on', state.animOn);
  $('#histAnimBadge').hidden = !state.animOn;
  markDirty();
});

$('#btnHistSpin').addEventListener('click', () => {
  state.spin = !state.spin;
  $('#btnHistSpin').classList.toggle('on', state.spin);
  markDirty();
});

$('#btnHistPng').addEventListener('click', () => {
  updateCameraImmediate();
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = `bio-atlas-histology-${state.specimen.id}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
  toast(`บันทึกภาพ ${state.specimen.id}.png แล้ว`);
});

// Context bar actions
$('#ctxFocus').addEventListener('click', () => { if (state.selectedPartId) focusPart(state.selectedPartId); });
$('#ctxIsolate').addEventListener('click', () => {
  if (!state.selectedPartId) return;
  state.isolateId = state.isolateId === state.selectedPartId ? null : state.selectedPartId;
  refreshVisuals(); updateContextBar(); updatePinsPosition();
});
$('#ctxDim').addEventListener('click', () => {
  state.dimOthers = !state.dimOthers;
  refreshVisuals(); updateContextBar();
});
$('#ctxFade').addEventListener('click', () => {
  const reg = studio.getParts()[state.selectedPartId];
  if (!reg) return;
  reg.faded = !reg.faded;
  refreshVisuals(); updateContextBar();
});
$('#ctxHide').addEventListener('click', () => {
  const reg = studio.getParts()[state.selectedPartId];
  if (!reg) return;
  reg.hidden = true;
  selectPart(null, false);
});
$('#ctxShowAll').addEventListener('click', () => {
  state.isolateId = null;
  state.dimOthers = false;
  Object.values(studio.getParts()).forEach(p => { p.hidden = false; p.faded = false; });
  refreshVisuals(); renderPartList(); updateContextBar(); updatePinsPosition();
  toast('แสดงโครงสร้างทั้งหมดครบแล้ว');
});
$('#ctxClear').addEventListener('click', () => selectPart(null, false));

/* ── 10. Efficient Render Loop (Smooth ~30fps micro-anim, 0% idle when paused!) ── */
let lastTs = performance.now();
let lastDrawTs = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
  lastTs = now;

  if (state.spin && !dragMode) {
    cam.dTheta += dt * 0.42;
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

  // Throttle idle micro-animation cleanly to ~20fps so Chromium compositor & UI clicks never stall
  const animDue = state.animOn && (now - lastDrawTs >= 50);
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

/* ── 11. Boot & URL Hash Routing (#specimen=skin&part=hair_follicle) ────── */
applyTheme(state.theme);

const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
const initSpecId = hashParams.get('specimen');
const initPartId = hashParams.get('part');
const initialSpec = SPECIMENS.find(s => s.id === initSpecId) || SPECIMENS[0];

loadSpecimen(initialSpec, initPartId);
requestAnimationFrame(animate);
