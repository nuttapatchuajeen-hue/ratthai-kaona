/* ═══════════════════════════════════════════════════════════════════════════
   pathology-app.js — Bio-Atlas 3D: Clinical Pathology Atlas Workstation
   ควบคุมฉาก 3 มิติเปรียบเทียบอวัยวะปกติ vs พยาธิสภาพ (8 โรคหลัก · Z-Anatomy GLB)
   ═══════════════════════════════════════════════════════════════════════════ */

import { createPathologyStudio } from './pathology-engine.js?v=20261222_v3';
import { touchOrbit } from './touch-orbit.js?v=20261224_v1';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

const DISEASES = window.ATLAS_PATHOLOGY || [];

const CATEGORIES = [
  { id: 'all', label: 'ทั้งหมด (8)' },
  { id: 'cardioneuro', label: 'หัวใจ–สมอง' },
  { id: 'visceral', label: 'ปอด–ตับ–กระเพาะ' },
  { id: 'renobone', label: 'ไต–กระดูกข้อ' }
];

const normTheme = t => (t === 'aurora' || t === 'folio') ? 'aurora' : 'cyber';
const state = {
  theme: (() => { try { const t = JSON.parse(localStorage.getItem('bio_atlas_state_v3') || '{}').theme; return t ? normTheme(t) : 'cyber'; } catch (_) { return 'cyber'; } })(),
  cat: 'all',
  filter: '',
  current: DISEASES[0],
  splitMode: true,
  severity: 0.85,
  treated: false,
  xray: false,
  spin: false,
  clipAxis: 'off',
  clipPos: 0,
  tab: 'path',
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

/* ── 1. Initialize 3D Pathology Studio ──────────────────────────────────── */
const canvas = $('#pathCanvas');
const viewport = $('#pathViewport');
const clippingPlanes = [];
const studio = createPathologyStudio(canvas, clippingPlanes);
const { THREE, renderer, scene, camera } = studio;

const cam = {
  theta: 0.0, phi: 1.44, radius: 8.6,
  target: new THREE.Vector3(0, -0.06, 0),
  dTheta: 0.0, dPhi: 1.44, dRadius: 8.6,
  dTarget: new THREE.Vector3(0, -0.06, 0)
};

let needsRender = true;
let lastDrawTs = 0;
function markDirty() { needsRender = true; }

function computeFitRadius(isSplit) {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  const aspect = Math.max(window.bioPhone?.on ? 0.40 : 0.60, w / h);
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  // Guarantee full horizontal clearance in narrow 1280x720 stages while filling widescreens cleanly
  const targetHalfW = isSplit ? 2.38 : 1.24;
  return Math.max(isSplit ? 6.6 : 4.2, targetHalfW / (tanHalf * Math.min(1.18, aspect)));
}

// จอมือถือ: แผ่นครึ่งจอเปิด/ปิดแล้วเวทีเปลี่ยนสัดส่วน → ขยับกล้องตาม ให้อวัยวะเต็มเวทีเท่าเดิม
let stageFit = 0;
function fitStage() {
  const fit = window.bioPhone?.on ? computeFitRadius(state.splitMode) : 0;
  if (fit && stageFit) { cam.radius *= fit / stageFit; cam.dRadius *= fit / stageFit; }
  stageFit = fit;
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
  needsRender = false;
  lastDrawTs = performance.now();
}

function setCamPreset(mode) {
  const dist = stageFit = computeFitRadius(state.splitMode);
  if (mode === 'front' || mode === 'fit') {
    cam.dTheta = 0.0; cam.dPhi = 1.44; cam.dRadius = dist;
    cam.dTarget.set(0, -0.06, 0);
  } else if (mode === 'back') {
    cam.dTheta = Math.PI; cam.dPhi = 1.44; cam.dRadius = dist;
    cam.dTarget.set(0, -0.06, 0);
  } else if (mode === 'side') {
    cam.dTheta = Math.PI * 0.5; cam.dPhi = 1.44; cam.dRadius = dist;
    cam.dTarget.set(0, -0.06, 0);
  }
  $$('[data-pcam]').forEach(b => b.classList.toggle('on', b.dataset.pcam === mode));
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

/* ── 3. Stage Helpers & Clipping ────────────────────────────────────────── */
function activeStageObj(disease, sevPct) {
  const st = disease.stages;
  let chosen = st[0];
  for (let i = 0; i < st.length; i++) {
    if (sevPct >= st[i].at - 10) chosen = st[i];
  }
  return chosen;
}

function syncStatusBadges() {
  const pct = Math.round(state.severity * 100);
  $('#pathSevVal').textContent = `${pct}%`;
  const st = activeStageObj(state.current, pct);
  const pill = $('#pathStagePill');
  const dTag = $('#psDiseaseTag');
  if (state.treated) {
    pill.textContent = `จำลองหลังการรักษา · ${state.current.treatLabel}`;
    dTag.innerHTML = `<i></i>หลังการรักษา (${pct}%)`;
    dTag.classList.add('treated');
  } else {
    pill.textContent = `${st.label} (${pct}%)`;
    dTag.innerHTML = `<i></i>พยาธิสภาพ · ${st.label}`;
    dTag.classList.remove('treated');
  }
  $('#pathSplitBar').hidden = !state.splitMode;
  $('#btnModeSplit').classList.toggle('on', state.splitMode);
  $('#btnModeSingle').classList.toggle('on', !state.splitMode);
  $('#btnTreatSim').classList.toggle('on', state.treated);
  $('#btnTreatSim').textContent = state.treated ? '✓ กำลังจำลองการรักษา' : 'จำลองการรักษา';
}

function applyClipping() {
  clippingPlanes.length = 0;
  const slider = $('#pathClipPos');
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
  renderNow();
}

/* ── 4. Load Clinical Disease Specimen ──────────────────────────────────── */
async function loadDisease(entry) {
  state.current = entry;
  state.treated = false;
  state.quizAnswered = false;
  state.clipAxis = 'off';
  state.clipPos = 0;
  clippingPlanes.length = 0;
  $('#pathClipAxis').value = 'off';
  $('#pathClipPos').hidden = true;
  $('#pathClipPos').value = '0';

  renderCatalog();
  renderDossier();
  syncStatusBadges();

  const loaderEl = $('#pathLoader');
  loaderEl.hidden = false;
  loaderEl.classList.remove('done');
  $('#plTitle').textContent = entry.th.split('(')[0].trim();
  $('#plSub').textContent = entry.organName;
  $('#plBar').style.width = '20%';

  try {
    const ctx = await studio.loadDisease(entry.id, (msg, pct) => {
      $('#plSub').textContent = msg;
      $('#plBar').style.width = `${pct}%`;
    });

    studio.setOptions({
      splitMode: state.splitMode,
      severity: state.severity,
      treated: state.treated,
      xray: state.xray
    });

    const dist = stageFit = computeFitRadius(state.splitMode);
    cam.theta = cam.dTheta = 0.0;
    cam.phi = cam.dPhi = 1.44;
    cam.radius = cam.dRadius = dist;
    cam.target.set(0, -0.06, 0);
    cam.dTarget.set(0, -0.06, 0);
    $$('[data-pcam]').forEach(b => b.classList.toggle('on', b.dataset.pcam === 'front'));

    $('#pathMetaBadge').textContent = `${entry.icd10} · ${ctx.meshCount} เมชกายวิภาคจริง`;
    history.replaceState(null, '', '#disease=' + entry.id);

    $('#plBar').style.width = '100%';
    loaderEl.classList.add('done');
    setTimeout(() => { loaderEl.hidden = true; }, 280);
    onResize();
    renderNow();
  } catch (err) {
    console.error('[Bio-Atlas Pathology]', err);
    $('#plTitle').textContent = 'ไม่สามารถโหลดโมเดลอวัยวะได้';
    $('#plSub').textContent = err.message || 'ตรวจสอบไฟล์ local GLB ในโฟลเดอร์ models/';
    toast('โหลดโมเดลพยาธิสภาพไม่สำเร็จ');
  }
}

/* ── 5. Left Drawer Catalog ─────────────────────────────────────────────── */
function renderCatChips() {
  const wrap = $('#pathCatChips');
  wrap.innerHTML = CATEGORIES.map(c => `
    <button type="button" class="chip ${state.cat === c.id ? 'on' : ''}" data-pcat="${c.id}">${esc(c.label)}</button>
  `).join('');
  wrap.querySelectorAll('[data-pcat]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.cat = btn.dataset.pcat;
      renderCatChips();
      renderCatalog();
    });
  });
}

function renderCatalog() {
  const q = state.filter.trim().toLowerCase();
  const list = DISEASES.filter(d => {
    if (state.cat !== 'all' && d.cat !== state.cat) return false;
    if (!q) return true;
    return d.th.toLowerCase().includes(q) || d.en.toLowerCase().includes(q)
      || d.icd10.toLowerCase().includes(q) || d.organName.toLowerCase().includes(q);
  });

  const el = $('#pathCardList');
  if (!list.length) {
    el.innerHTML = `<div class="card"><p>ไม่พบโรคที่ตรงกับ "${esc(state.filter)}"</p></div>`;
    return;
  }

  el.innerHTML = list.map(d => `
    <div class="hist-spec-card ${d.id === state.current.id ? 'on' : ''}" data-did="${d.id}" style="--pc:${d.color}" role="button" tabindex="0">
      <span class="hist-swatch" style="background:${d.color}"></span>
      <div>
        <strong>${esc(d.th)}</strong>
        <small>${esc(d.catLabel)} · ICD-10: ${esc(d.icd10)}</small>
      </div>
    </div>
  `).join('');

  el.querySelectorAll('.hist-spec-card').forEach(card => {
    const go = () => {
      const target = DISEASES.find(x => x.id === card.dataset.did);
      if (target && target.id !== state.current.id) loadDisease(target);
    };
    card.addEventListener('click', go);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

/* ── 6. Right Clinical Pathology Dossier ────────────────────────────────── */
function renderDossier() {
  const d = state.current;
  $('#pdCatPill').textContent = d.catLabel;
  $('#pdIcdPill').textContent = `ICD-10: ${d.icd10}`;
  $('#pdOrganBanner').textContent = d.organName;
  $('#pdTh').textContent = d.th;
  $('#pdEn').textContent = d.en;

  $$('#pdTabs button').forEach(b => b.classList.toggle('on', b.dataset.ptab === state.tab));
  const body = $('#pdBody');
  const pct = Math.round(state.severity * 100);
  const curStage = activeStageObj(d, pct);

  if (state.tab === 'path') {
    body.innerHTML = `
      ${state.treated ? `
        <div class="card teal">
          <h4>✓ จำลองผลหลังการรักษา: ${esc(d.treatLabel)}</h4>
          <p>${esc(d.treatNote)}</p>
        </div>
      ` : ''}
      <div class="card ${pct >= 65 && !state.treated ? 'crimson' : 'teal'}">
        <h4>กลไกพยาธิสภาพ (Pathophysiology)</h4>
        <p>${esc(d.summary)}</p>
      </div>

      <div class="sec-lbl">จุดสังเกตความผิดปกติในโมเดล 3 มิติ</div>
      <ul class="kv-list">
        ${d.markers.map(m => `
          <li>
            <strong><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${m.color};margin-right:6px;vertical-align:middle"></span>${esc(m.name)}</strong>
            ${esc(m.desc)}
          </li>
        `).join('')}
      </ul>

      <div class="sec-lbl">ลำดับการดำเนินโรค (คลิกเพื่อกระโดดไประยะนั้น!)</div>
      <div class="stage-timeline">
        ${d.stages.map(st => `
          <button type="button" class="stage-step ${curStage.at === st.at ? 'on' : ''}" data-setsev="${st.at}">
            <div class="st-top"><b>${esc(st.label)}</b><span>${st.at}%</span></div>
            <p>${esc(st.desc)}</p>
          </button>
        `).join('')}
      </div>

      <div class="sec-lbl">เชื่อมโยงข้ามสเกลใน Bio-Atlas 3D</div>
      <div class="x-scale-grid">
        <a class="x-scale-link" href="index.html#structure=${encodeURIComponent(d.organId)}">
          <div><small>MACRO ANATOMY 3D · กายวิภาคปกติ</small><span>${esc(d.organLabel)}</span></div>
          <span>↗</span>
        </a>
        <a class="x-scale-link" href="histology.html#specimen=${encodeURIComponent(d.histId)}">
          <div><small>MICRO-HISTOLOGY 3D · ระดับเนื้อเยื่อ</small><span>${esc(d.histLabel)}</span></div>
          <span>↗</span>
        </a>
        <a class="x-scale-link" href="molecules.html#pdb=${encodeURIComponent(d.pdbId)}">
          <div><small>ATOMIC 3D · โมเลกุลและยา (${esc(d.pdbId)})</small><span>${esc(d.pdbLabel)}</span></div>
          <span>↗</span>
        </a>
      </div>
    `;

    body.querySelectorAll('[data-setsev]').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = Number(btn.dataset.setsev);
        state.severity = v / 100;
        state.treated = false;
        $('#pathSeverity').value = String(v);
        studio.setOptions({ severity: state.severity, treated: false });
        syncStatusBadges();
        renderDossier();
        markDirty();
      });
    });
  } else if (state.tab === 'symp') {
    body.innerHTML = `
      <div class="card crimson">
        <h4>⚠ สัญญาณอันตรายฉุกเฉิน (Red Flags)</h4>
        <p>${esc(d.redFlags)}</p>
      </div>
      <div class="card">
        <h4>อาการแสดงสำคัญทางคลินิก</h4>
        <ul class="kv-list">
          ${d.symptoms.map(s => `<li>${esc(s)}</li>`).join('')}
        </ul>
      </div>
      <div class="card teal">
        <h4>การตรวจวินิจฉัยมาตรฐาน (Diagnostics)</h4>
        <ul class="kv-list">
          ${d.diagnostics.map(t => `<li>${esc(t)}</li>`).join('')}
        </ul>
      </div>
    `;
  } else if (state.tab === 'treat') {
    body.innerHTML = `
      <div class="card teal">
        <h4>แนวทางการรักษาและการป้องกัน</h4>
        <ul class="kv-list">
          ${d.treatment.map(t => `<li>${esc(t)}</li>`).join('')}
        </ul>
      </div>
      <button class="btn-sm primary btn-full" id="btnDosTreat" type="button" style="margin-bottom:10px">
        ${state.treated ? '← กลับดูสภาพก่อนรักษา' : `▶ จำลองผล 3 มิติ: ${esc(d.treatLabel)}`}
      </button>
      <div class="card amber">
        <h4>ข้อจำกัดทางการแพทย์ (Medical Disclaimer)</h4>
        <p style="font-size:11.5px">ข้อมูลและแบบจำลองพยาธิสภาพ 3 มิตินี้จัดทำเพื่อการศึกษาเท่านั้น ไม่ใช้แทนการตรวจวินิจฉัยหรือแผนการรักษาจากแพทย์ผู้เชี่ยวชาญ หากมีอาการผิดปกติหรือสัญญาณอันตรายควรพบแพทย์ทันที</p>
      </div>
    `;
    $('#btnDosTreat').addEventListener('click', toggleTreatment);
  } else if (state.tab === 'quiz') {
    const q = d.quiz;
    body.innerHTML = `
      <div class="card teal">
        <h4>แบบทดสอบพยาธิวิทยาคลินิก · ${esc(d.icd10)}</h4>
        <p style="font-weight:600;color:var(--ink)">${esc(q.q)}</p>
      </div>
      <div>
        ${q.choices.map((ch, idx) => `
          <button type="button" class="quiz-choice" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${esc(ch)}</button>
        `).join('')}
      </div>
      <div id="pathQuizExp"></div>
      <button class="btn-sm primary btn-full" id="btnNextDiseaseQuiz" type="button" style="margin-top:10px">ลองโรคถัดไป →</button>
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
        $('#pathQuizExp').innerHTML = `
          <div class="card ${chosen === q.ans ? 'teal' : 'crimson'}" style="margin-top:8px">
            <h4>${chosen === q.ans ? '✓ ถูกต้อง! แม่นยำมาก' : '✗ ยังไม่ตรง — ดูคำอธิบายด้านล่าง'}</h4>
            <p>${esc(q.exp)}</p>
          </div>
        `;
      });
    });

    $('#btnNextDiseaseQuiz').addEventListener('click', () => {
      const idx = DISEASES.findIndex(x => x.id === d.id);
      loadDisease(DISEASES[(idx + 1) % DISEASES.length]);
    });
  }
}

function toggleTreatment() {
  state.treated = !state.treated;
  if (state.treated && state.severity < 0.4) {
    state.severity = 0.85;
    $('#pathSeverity').value = '85';
  }
  studio.setOptions({ severity: state.severity, treated: state.treated });
  syncStatusBadges();
  renderDossier();
  renderNow();
  toast(state.treated ? `จำลอง: ${state.current.treatLabel}` : 'กลับสู่สภาพพยาธิสภาพก่อนรักษา');
}

/* ── 7. Pointer Orbit / Pan / Zoom & Hover Telemetry ────────────────────── */
const raycaster = new THREE.Raycaster();
const ptrNdc = new THREE.Vector2();
let dragMode = null, lastX = 0, lastY = 0, hoverRaf = 0;

function orbitBy(dx, dy) {
  cam.dTheta -= dx * 0.0072;
  cam.dPhi = Math.max(0.16, Math.min(Math.PI - 0.16, cam.dPhi - dy * 0.0072));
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
  cam.dRadius = Math.max(2.2, Math.min(13.0, cam.dRadius * factor));
  markDirty();
}

touchOrbit(viewport, canvas, {
  start() { $('#pathHoverTip').hidden = true; },
  rotate: orbitBy, pan: panBy, zoom: dollyBy, tap: nameAt // จอสัมผัสไม่มีการชี้ → แตะชิ้นส่วน = เห็นชื่อ
});

canvas.addEventListener('pointerdown', e => {
  dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
  lastX = e.clientX; lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

canvas.addEventListener('pointermove', e => {
  if (dragMode) {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    if (dragMode === 'orbit') orbitBy(dx, dy);
    else panBy(dx, dy);
    $('#pathHoverTip').hidden = true;
    return;
  }
  nameAt(e.clientX, e.clientY);
});

function nameAt(cx, cy) {
  if (hoverRaf) return;
  hoverRaf = requestAnimationFrame(() => {
    hoverRaf = 0;
    const rect = canvas.getBoundingClientRect();
    ptrNdc.x = ((cx - rect.left) / rect.width) * 2 - 1;
    ptrNdc.y = -((cy - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptrNdc, camera);
    const hits = raycaster.intersectObjects(studio.stageRoot.children, true);
    const hit = hits.find(h => h.object.visible && h.object.userData.organPart);
    const tip = $('#pathHoverTip');
    if (hit) {
      const isDis = hit.object.userData.side === 'disease';
      $('#phtDot').style.background = isDis ? '#DC2626' : '#0F766E';
      $('#phtName').textContent = hit.object.userData.organPart;
      $('#phtSide').textContent = isDis ? (state.treated ? 'ฝั่งจำลองหลังรักษา' : 'ฝั่งพยาธิสภาพ (Pathology)') : 'ฝั่งอวัยวะปกติ (Healthy)';
      tip.style.left = `${Math.min(rect.width - 250, Math.max(10, cx - rect.left + 14))}px`;
      tip.style.top = `${Math.min(rect.height - 64, Math.max(10, cy - rect.top - 12))}px`;
      tip.hidden = false;
    } else {
      tip.hidden = true;
    }
  });
}

canvas.addEventListener('pointerup', () => { dragMode = null; });
canvas.addEventListener('pointerleave', () => { $('#pathHoverTip').hidden = true; });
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
$('#btnPathExpand').addEventListener('click', () => {
  $('#pathDossier').classList.toggle('wide');
  setTimeout(onResize, 220);
});
$('#pathFilterInput').addEventListener('input', e => { state.filter = e.target.value; renderCatalog(); });

$$('#pdTabs button').forEach(btn => {
  btn.addEventListener('click', () => { state.tab = btn.dataset.ptab; renderDossier(); });
});

$('#btnModeSplit').addEventListener('click', () => {
  state.splitMode = true;
  studio.setOptions({ splitMode: true });
  syncStatusBadges();
  setCamPreset('fit');
  renderNow();
});
$('#btnModeSingle').addEventListener('click', () => {
  state.splitMode = false;
  studio.setOptions({ splitMode: false });
  syncStatusBadges();
  setCamPreset('fit');
  renderNow();
});

$('#pathSeverity').addEventListener('input', e => {
  state.severity = Number(e.target.value) / 100;
  studio.setOptions({ severity: state.severity });
  syncStatusBadges();
  if (state.tab === 'path') renderDossier();
  renderNow();
});

$('#btnTreatSim').addEventListener('click', toggleTreatment);

$$('[data-pcam]').forEach(btn => {
  btn.addEventListener('click', () => setCamPreset(btn.dataset.pcam));
});

$('#pathClipAxis').addEventListener('change', e => { state.clipAxis = e.target.value; applyClipping(); });
$('#pathClipPos').addEventListener('input', e => { state.clipPos = Number(e.target.value); applyClipping(); });

$('#btnPathXray').addEventListener('click', () => {
  state.xray = !state.xray;
  $('#btnPathXray').classList.toggle('on', state.xray);
  studio.setOptions({ xray: state.xray });
  renderNow();
});

$('#btnPathSpin').addEventListener('click', () => {
  state.spin = !state.spin;
  $('#btnPathSpin').classList.toggle('on', state.spin);
  markDirty();
});

$('#btnPathPng').addEventListener('click', () => {
  updateCameraImmediate();
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = `bio-atlas-pathology-${state.current.id}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
  toast(`บันทึกภาพ ${state.current.id}.png แล้ว`);
});

/* ── 9. Efficient Render Loop (~20fps idle heartbeat/pulse, 60fps orbit) ── */
let lastTs = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
  lastTs = now;

  if (state.spin && !dragMode) {
    cam.dTheta += dt * 0.40;
    needsRender = true;
  }

  const camDelta = Math.abs(cam.dTheta - cam.theta)
    + Math.abs(cam.dPhi - cam.phi)
    + Math.abs(cam.dRadius - cam.radius)
    + cam.dTarget.distanceTo(cam.target);

  if (camDelta > 0.0008) {
    const k = 1 - Math.exp(-10 * dt);
    cam.theta += (cam.dTheta - cam.theta) * k;
    cam.phi += (cam.dPhi - cam.phi) * k;
    cam.radius += (cam.dRadius - cam.radius) * k;
    cam.target.lerp(cam.dTarget, k);
    needsRender = true;
  }

  const hasPulseAnim = (state.current.id === 'coronary_mi' || state.current.id === 'lung_copd_ca' || state.current.id === 'ischemic_stroke' || state.current.id === 'disc_herniation');
  if (hasPulseAnim && (now - lastDrawTs >= 55)) {
    studio.tickAnimation(now * 0.001);
    needsRender = true;
  }

  if (needsRender) {
    updateCameraImmediate();
    renderer.render(scene, camera);
    needsRender = false;
    lastDrawTs = now;
  }
}

/* ── 10. Boot & URL Hash Routing (#disease=coronary_mi) ─────────────────── */
applyTheme(state.theme);
renderCatChips();

const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
const initId = hashParams.get('disease');
const initial = DISEASES.find(d => d.id === initId) || DISEASES[0];
loadDisease(initial);
requestAnimationFrame(animate);
