/* ═══════════════════════════════════════════════════════════════════════════
   app.js — Bio-Atlas 3D Main Controller (Realistic Z-Anatomy 2,827-Mesh Edition)
   ผสาน Z-Anatomy High-Res PBR GLB Engine (2,827 โครงสร้าง) · แฟ้มคลินิกไทย 114 โครงสร้าง ·
   15 ระบบ · 12 บทเรียนเชื่อมโยง · 5 Simulator สรีรวิทยาเรียลไทม์ ·
   CT/MRI ซิงก์ 3 มิติ · แบบทดสอบ SRS 3D/NL · โหมดวิชาการและประชาชน
   ═══════════════════════════════════════════════════════════════════════════ */

import { createRealisticStudio } from './realistic-engine.js?v=20261223_v22';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

/* ── 1. Application State ───────────────────────────────────────────────── */
const STORAGE_KEY = 'bio_atlas_state_v3';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch (_) {}
function normTheme(t) { return (t === 'aurora' || t === 'folio') ? 'aurora' : 'cyber'; }

const state = {
  lang: (() => { try { return localStorage.getItem('md-lang') === 'en' ? 'en' : 'th'; } catch (_) { return 'th'; } })(),
  theme: saved.theme ? normTheme(saved.theme) : 'cyber',
  mode: 'academic',
  sex: 'male',
  activePanel: 'systems',
  selectedId: null,
  selectedZaName: null,
  hoveredZaName: null,
  zoomedKey: null,
  preZoomCam: null,
  dossierTab: 'overview',
  isolateId: null,
  dimOthers: false,
  pinnedIds: new Set(),
  explode: 0,
  showCapillaries: true,
  showCapFine: true,
  showFatSub: false,
  showFatOrgan: true,
  radialOpen: true,
  renderMode: 'anatomical',
  animatePulse: true,
  autoSpin: false,
  sliceAxis: 'none',
  sliceNorm: 0.76,
  sliceFlip: false,
  compareOpen: false,
  scanModality: 'ct',
  scanWindow: 'soft',
  scanPlane: 'axial',
  scanLabels: true,
  scanPins: [],
  lessonId: null,
  lessonStep: 0,
  lessonFilter: 'all',
  completedLessons: new Set(saved.completedLessons || []),
  activeSim: 'cardiac',
  simValues: {
    cardiac:     { hr: 72, preload: 120, afterload: 100 },
    respiratory: { rr: 14, vt: 500, fio2: 21, ph: 7.40 },
    renal:       { map: 95, aff: 100, eff: 100, adh: 50 },
    endocrine:   { carb: 60, beta: 100, sens: 100 },
    neuro:       { stim: 22, kOut: 4.0, naBlk: 0 }
  },
  quizMode: 'id3d',
  quizSysFilter: 'all',
  quizRegFilter: 'all',
  quizCoreOnly: true,
  quizCurrent: null,
  quizAnswered: false,
  quizScore: saved.quizScore || { ok: 0, total: 0 },
  srs: saved.srs || {},
  expandedSys: new Set(['heart']),
  sysOpacity: {}
};
window.ATLAS_SYSTEMS.forEach(s => {
  state.sysOpacity[s.id] = s.id === 'integumentary' ? 16
                         : s.id === 'skeletal' ? 68
                         : s.id === 'respiratory' ? 36
                         : 100;
});

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      completedLessons: Array.from(state.completedLessons),
      quizScore: state.quizScore,
      srs: state.srs
    }));
  } catch (_) {}
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ── 2. Boot Realistic 3D Studio Engine ─────────────────────────────────── */
async function boot() {
  document.documentElement.setAttribute('data-theme', state.theme);
  $('#btnLang').textContent = state.lang.toUpperCase();
  $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.remove('on'));

  const canvas = $('#glCanvas');
  const activeClipPlanes = [];
  const loaderEl = $('#modelLoader');
  const mlFill = $('#mlFill');
  const mlText = $('#mlText');

  const engine = await createRealisticStudio(canvas, activeClipPlanes, (pct, msg) => {
    if (mlFill) mlFill.style.width = pct + '%';
    if (mlText) mlText.textContent = msg;
  });

  const T = engine.THREE;
  const { renderer, scene, camera, sliceFrame } = engine;
  const clipPlane = new T.Plane(new T.Vector3(0, -1, 0), 99);

  // Fade out loading overlay smoothly
  if (loaderEl) {
    loaderEl.classList.add('done');
    setTimeout(() => { loaderEl.hidden = true; }, 380);
  }

  // Re-sync stats when background Muscular (669) + Joints (349) GLBs finish loading
  engine.onBackgroundReady(() => {
    refreshBodyVisuals();
    if (state.activePanel === 'systems') renderDrawer();
  });

  /* Smooth Damped Orbit / Pan / Zoom Camera Controller */
  const camCtrl = {
    target: new T.Vector3(0, 0.72, 0),
    goalTarget: new T.Vector3(0, 0.72, 0),
    theta: 0.14,
    goalTheta: 0.14,
    phi: 1.50,
    goalPhi: 1.50,
    radius: 3.44,
    goalRadius: 3.44,
    dragging: false,
    panning: false,
    moved: 0,
    lx: 0, ly: 0
  };

  let needsRender = true;
  function requestRender() { needsRender = true; }

  function setCameraPreset(posArr, tgtArr) {
    const tgt = new T.Vector3(tgtArr[0], tgtArr[1], tgtArr[2]);
    const off = new T.Vector3(posArr[0] - tgt.x, posArr[1] - tgt.y, posArr[2] - tgt.z);
    const r = Math.max(0.06, off.length());
    camCtrl.goalTarget.copy(tgt);
    camCtrl.goalRadius = r;
    camCtrl.goalTheta = Math.atan2(off.x, off.z);
    camCtrl.goalPhi = Math.max(0.10, Math.min(Math.PI - 0.10, Math.acos(Math.max(-1, Math.min(1, off.y / r)))));
    requestRender();
  }

  function applyStandardView(name) {
    state.autoSpin = false;
    state.zoomedKey = null;
    state.preZoomCam = null;
    $('#btnAutoSpin')?.classList.remove('on');
    $('#rrSpin')?.classList.remove('on');
    if (name === 'front') setCameraPreset([0, 0.76, 3.44], [0, 0.72, 0]);
    else if (name === 'back') setCameraPreset([0, 0.76, -3.44], [0, 0.72, 0]);
    else if (name === 'side') setCameraPreset([3.28, 0.76, 0.1], [0, 0.72, 0]);
    else if (name === 'top') setCameraPreset([0, 3.35, 0.35], [0, 0.92, 0]);
    else setCameraPreset([0.46, 0.78, 3.42], [0, 0.72, 0]);
    refreshBodyVisuals();
  }

  function savePreZoomCam() {
    if (state.preZoomCam) return;
    state.preZoomCam = {
      target: camCtrl.goalTarget.clone(),
      theta: camCtrl.goalTheta,
      phi: camCtrl.goalPhi,
      radius: camCtrl.goalRadius
    };
  }

  function zoomOutToOverview() {
    const prev = state.preZoomCam;
    state.zoomedKey = null;
    state.preZoomCam = null;
    state.selectedId = null;
    state.selectedZaName = null;
    state.isolateId = null;
    state.dimOthers = false;
    $('#ctxBar').hidden = true;
    $('#rightDossier').hidden = true;
    if (prev && prev.radius > 1.8) {
      camCtrl.goalTarget.copy(prev.target);
      camCtrl.goalTheta = prev.theta;
      camCtrl.goalPhi = prev.phi;
      camCtrl.goalRadius = prev.radius;
    } else {
      setCameraPreset([0.46, 0.78, 3.42], [0, 0.72, 0]);
    }
    refreshBodyVisuals();
    updateUrlHash();
    onResize();
    toast('ซูมออกมุมมองเต็มตัว');
  }

  function focusStructure(canonId, zaName, hitPoint = null) {
    const meta = window.ATLAS_STRUCT_MAP[canonId];
    if (meta && !engine.systemGroups[meta.system].visible) {
      engine.setSystemVisible(meta.system, true);
      engine.ensureSystemLoaded(meta.system).then(() => {
        refreshBodyVisuals();
        if (state.activePanel === 'systems') renderDrawer();
      });
    }
    const { center, radius } = engine.getWorldCenter(canonId, zaName);
    const focusPt = center.clone();
    let effRadius = radius;
    // For very long/large single pieces (e.g. full femur, aorta trunk, sciatic nerve), focus tightly around the exact clicked spot!
    if (hitPoint && radius > 0.22) {
      focusPt.lerp(hitPoint, 0.72);
      effRadius = 0.10;
    }
    // Tight macro close-up distance calibrated to camera FOV (34 deg) so small individual parts sit cleanly above #ctxBar with breathing room!
    const tanHalf = Math.tan((camera.fov * 0.5) * Math.PI / 180);
    const dist = Math.max(0.15, Math.min(0.98, (effRadius / tanHalf) * 1.48));

    // Approach from the user's current viewing hemisphere (front/back/side) with a slight clean 3/4 offset
    const curDir = new T.Vector3(
      Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta),
      0.10,
      Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta)
    );
    if (curDir.lengthSq() < 0.01) curDir.set(0.22, 0.10, 1);
    curDir.normalize();
    const pos = [
      focusPt.x + curDir.x * dist,
      focusPt.y + curDir.y * dist,
      focusPt.z + curDir.z * dist
    ];
    setCameraPreset(pos, [focusPt.x, focusPt.y, focusPt.z]);
  }

  /* Pointer & Wheel Raycasting Across All 2,827 Realistic Meshes */
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();

  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const targets = engine.getPickables(raycaster.ray);
    const hits = raycaster.intersectObjects(targets, false);
    let firstValid = null;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (activeClipPlanes.length > 0 && activeClipPlanes[0].distanceToPoint(h.point) < 0) continue;
      if (h.object.userData && h.object.userData.structId) {
        const res = { canonId: h.object.userData.structId, zaName: h.object.userData.zaName, point: h.point.clone() };
        // When currently zoomed in on a small piece (with surrounding pieces ghosted), prioritize hitting it through ghosted foreground layers so repeat-click reliably zooms out!
        if (state.zoomedKey && (res.zaName === state.zoomedKey || (!state.selectedZaName && res.canonId === state.zoomedKey))) {
          return res;
        }
        if (!firstValid) firstValid = res;
      }
    }
    return firstValid;
  }

  let hoverThrottle = 0;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    camCtrl.dragging = true;
    camCtrl.panning = (e.button === 2 || e.shiftKey);
    camCtrl.moved = 0;
    camCtrl.lx = e.clientX;
    camCtrl.ly = e.clientY;
    state.autoSpin = false;
    $('#btnAutoSpin')?.classList.remove('on');
    $('#rrSpin')?.classList.remove('on');
  });

  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    if (camCtrl.dragging) {
      const dx = e.clientX - camCtrl.lx;
      const dy = e.clientY - camCtrl.ly;
      camCtrl.moved += Math.hypot(dx, dy);
      camCtrl.lx = e.clientX;
      camCtrl.ly = e.clientY;
      if (camCtrl.panning) {
        const panScale = camCtrl.radius * 0.0014;
        const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0);
        const up = new T.Vector3().setFromMatrixColumn(camera.matrix, 1);
        camCtrl.goalTarget.addScaledVector(right, -dx * panScale);
        camCtrl.goalTarget.addScaledVector(up, dy * panScale);
      } else {
        camCtrl.goalTheta -= dx * 0.0075;
        camCtrl.goalPhi = Math.max(0.10, Math.min(Math.PI - 0.10, camCtrl.goalPhi - dy * 0.0065));
      }
      requestRender();
      $('#hoverTip').hidden = true;
      return;
    }

    // Throttled hover raycast with bounding-sphere prefilter
    const now = performance.now();
    if (now - hoverThrottle < 55) return;
    hoverThrottle = now;

    const hit = pickAt(e.clientX, e.clientY);
    const hZa = hit ? hit.zaName : null;
    if (hZa !== state.hoveredZaName) {
      state.hoveredZaName = hZa;
      refreshBodyVisuals();
    }
    const tip = $('#hoverTip');
    if (hit) {
      const meta = window.ATLAS_STRUCT_MAP[hit.canonId];
      const sys = window.ATLAS_SYS_MAP[meta.system];
      const hitKey = hit.zaName || hit.canonId;
      const isZoomedSame = state.zoomedKey === hitKey;
      $('#htDot').style.background = sys.color;
      $('#htTh').textContent = state.lang === 'en' ? hit.zaName : `${meta.th}`;
      $('#htEn').textContent = `${hit.zaName} · ${isZoomedSame ? 'คลิกซ้ำเพื่อซูมออก' : 'คลิกเพื่อซูมดูใกล้'}`;
      tip.style.left = Math.min(rect.width - 260, e.clientX - rect.left + 16) + 'px';
      tip.style.top = Math.max(8, e.clientY - rect.top - 44) + 'px';
      tip.hidden = false;
      canvas.style.cursor = isZoomedSame ? 'zoom-out' : 'zoom-in';
    } else {
      tip.hidden = true;
      canvas.style.cursor = 'grab';
    }
  });

  canvas.addEventListener('pointerup', e => {
    const wasClick = camCtrl.moved < 6;
    camCtrl.dragging = false;
    if (wasClick && e.button === 0) {
      const hit = pickAt(e.clientX, e.clientY);
      if (hit) {
        const hitKey = hit.zaName || hit.canonId;
        if (state.zoomedKey && state.zoomedKey === hitKey) {
          zoomOutToOverview();
        } else {
          savePreZoomCam();
          state.zoomedKey = hitKey;
          selectStructure(hit.canonId, true, hit.zaName, hit.point);
        }
      }
    }
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.11 : 0.90;
    camCtrl.goalRadius = Math.max(0.06, Math.min(4.5, camCtrl.goalRadius * factor));
    requestRender();
  }, { passive: false });

  /* ── 3. Theme, Slicing, & Visual Synchronization ──────────────────────── */
  function applyTheme(theme) {
    state.theme = normTheme(theme);
    document.documentElement.setAttribute('data-theme', state.theme);
    engine.setThemeLights(state.theme);
    requestRender();
    persist();
  }

  function hrToNorm(hr) {
    // Non-linear mapping so 72 BPM (normal resting sinus) sits dead-center (0.0) at the dome crest!
    // Left half (-1..0): 35..72 BPM | Right half (0..+1): 72..180 BPM
    return hr <= 72 ? Math.max(-1, (hr - 72) / 37) : Math.min(1, (hr - 72) / 108);
  }
  function normToHr(u) {
    const c = Math.max(-1, Math.min(1, u));
    return Math.round(c <= 0 ? 72 + c * 37 : 72 + c * 108);
  }
  function getPulseZone(hr) {
    if (hr < 60)  return { st: 'brady',    th: 'ชีพจรช้า (Bradycardia)',   short: 'ช้า' };
    if (hr <= 100) return { st: 'live',     th: 'ชีพจรปกติ (Normal Sinus)',  short: 'ปกติ' };
    if (hr <= 140) return { st: 'exercise', th: 'ออกกำลังกาย (Exercise)',    short: 'เร็วปานกลาง' };
    return           { st: 'tachy',    th: 'ชีพจรเร็วมาก (Tachycardia)', short: 'เร็วมาก' };
  }

  function setPulseHr(hr, syncRr = true) {
    const clamped = Math.max(35, Math.min(180, Math.round(hr)));
    state.simValues.cardiac.hr = clamped;
    if (syncRr) {
      state.simValues.respiratory.rr = clamped <= 72
        ? Math.round(10 + ((clamped - 35) / 37) * 4)
        : Math.round(14 + ((clamped - 72) / 108) * 18);
    }
    const rng = $('#pulseRange');
    if (rng) rng.value = String(clamped);
    // Sync live physiology slider if the ECG lab drawer is currently open
    const simSlider = document.querySelector('[data-simkey="hr"]');
    if (simSlider && state.activeSim === 'cardiac') {
      simSlider.value = String(clamped);
      const sv = $('#sv_hr');
      if (sv) sv.textContent = `${clamped} bpm`;
    }
    placeBioKnob();
    syncHudStatus();
    requestRender();
  }

  function syncHudStatus() {
    const hr = state.simValues.cardiac.hr;
    const rr = state.simValues.respiratory.rr;
    const zone = getPulseZone(hr);
    const svMl = 70 * Math.max(0.65, 1 - Math.max(0, hr - 130) * 0.004);
    const coL = ((hr * svMl) / 1000).toFixed(1);

    const bioSt = !state.animatePulse ? 'pause'
                : (state.renderMode === 'xray' || state.renderMode === 'wireframe') ? 'xray'
                : state.sliceAxis !== 'none' ? 'slice'
                : zone.st;
    document.documentElement.setAttribute('data-bio-st', bioSt);

    const con = $('#bioArcConsole');
    if (con) {
      con.classList.toggle('is-live', state.animatePulse);
      con.classList.toggle('st-pause', !state.animatePulse);
      con.classList.toggle('st-brady', state.animatePulse && hr < 60);
      con.style.setProperty('--beat-dur', (60 / hr).toFixed(2) + 's');
      con.style.setProperty('--tc-spd', Math.max(2.0, Math.min(9.0, 460 / hr)).toFixed(2) + 's');
    }

    const mainVal = $('#bcMainVal');
    const mainSub = $('#bcMainSub');
    const miniTxt = $('#bcMiniTxt');
    const modeTag = $('#bcModeTag');
    const lStat = $('#bcLeftStat');
    const rStat = $('#bcRightStat');
    const modeLabel = state.renderMode === 'xray' ? 'X-Ray' : state.renderMode === 'wireframe' ? 'โครงเส้น' : 'สมจริง';

    if (modeTag) modeTag.textContent = modeLabel;
    if (lStat) lStat.textContent = `CO ${coL} ล./นาที`;
    if (rStat) rStat.textContent = `หายใจ ${rr}/นาที`;

    if (mainVal && mainSub) {
      if (!state.animatePulse) {
        mainVal.textContent = 'พักชีพจร';
        mainSub.textContent = `${hr} BPM · คลิกเพื่อเริ่มเต้นต่อ`;
      } else {
        mainVal.textContent = `${hr} BPM`;
        mainSub.textContent = `${zone.th} · หายใจ ${rr}/นาที`;
      }
    }
    if (miniTxt) {
      miniTxt.textContent = state.animatePulse ? `${hr} BPM · ${zone.short}` : `พักชีพจร (${hr} BPM)`;
    }

    $('#bcPulseDot')?.classList.toggle('on', state.animatePulse && hr === 72);
    $('#bcMiniPulse')?.classList.toggle('on', state.animatePulse);
    $('#btnAnimPulse')?.classList.toggle('on', state.animatePulse);
    $('#btnCapillaries')?.classList.toggle('on', state.showCapillaries);
    $('#btnCapFine')?.classList.toggle('on', state.showCapFine);
    $('#btnFatSub')?.classList.toggle('on', state.showFatSub);
    $('#btnFatOrgan')?.classList.toggle('on', state.showFatOrgan);
    $('#btnAutoSpin')?.classList.toggle('on', state.autoSpin);
    $('#rrSpin')?.classList.toggle('on', state.autoSpin);
    $('#rrXray')?.classList.toggle('on', state.renderMode === 'xray');
    $('#rrSlice')?.classList.toggle('on', state.sliceAxis !== 'none');
    $('#rrRadial')?.classList.toggle('on', state.radialOpen);
    $('#radialHud')?.classList.toggle('hidden-hud', !state.radialOpen);
    $$('[data-hr-preset]').forEach(b => b.classList.toggle('on', Math.abs(Number(b.dataset.hrPreset) - hr) <= 2));
    updateEcgDomeWave();
  }

  function syncRadialHud() {
    $$('#radialHud .r-node[data-rad-sys]').forEach(btn => {
      const ids = btn.dataset.radSys.split(',').map(x => x.trim()).filter(Boolean);
      const anyOn = ids.some(id => engine.systemGroups[id] && engine.systemGroups[id].visible);
      btn.classList.toggle('on', anyOn);
      btn.setAttribute('aria-pressed', anyOn ? 'true' : 'false');
    });
  }

  /* Sharp ECG Heartbeat Waveform modulated radially along the Curved Dome! */
  function ecgWave(phase) {
    // Sharp piecewise-linear QRS heartbeat monitor waveform matching reference Image 3
    const p = ((phase % 1) + 1) % 1;
    const pts = [
      [0.00,  0.00],
      [0.14,  0.00],
      [0.17, -0.15],
      [0.21,  0.27],
      [0.25,  0.00],
      [0.31,  0.00],
      [0.35, -0.38],   // Q dip
      [0.41,  1.00],   // Sharp R spike apex!
      [0.46, -0.54],   // Deep S dip
      [0.51,  0.34],   // T-wave peak
      [0.56,  0.00],
      [0.62,  0.00],
      [0.66, -0.22],   // Secondary cardiac ripple (matching ref Image 3)
      [0.70,  0.32],
      [0.74, -0.24],
      [0.78,  0.18],
      [0.83,  0.00],
      [1.00,  0.00]
    ];
    for (let i = 1; i < pts.length; i++) {
      if (p <= pts[i][0]) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        return y0 + ((p - x0) / ((x1 - x0) || 1)) * (y1 - y0);
      }
    }
    return 0;
  }

  function bcEcgPath(s0, s1, hr, paused) {
    const S = BC.P[BC.P.length - 1].s;
    // Dynamic beat frequency along the dome arc: 48 BPM -> ~2.6 complexes, 72 BPM -> ~3.6, 165 BPM -> ~6.6!
    const beats = Math.max(2.2, Math.min(7.2, 1.35 + (hr / 32)));
    const maxAmp = paused ? 3.5 : Math.min(22, Math.max(15, BC.b * 0.28));
    const samples = 260;
    let d = '';
    for (let j = 0; j <= samples; j++) {
      const f = j / samples;
      const s = s0 + f * (s1 - s0);
      const tFull = s / (S || 1);
      // Taper cleanly to 0 at both dome legs so the ends meet smoothly
      const env = Math.pow(Math.max(0, Math.sin(Math.PI * tFull)), 1.15);
      // Slight natural beat-to-beat height variation (organic ECG feel!)
      const beatIdx = Math.floor(tFull * beats);
      const vScale = 0.86 + 0.14 * Math.sin(beatIdx * 2.1 + 0.8);
      const phase = (tFull * beats) % 1;
      // Note: bcAt normal (nx, ny) points OUTWARD/UPWARD from the dome; negate if ny > 0 at crest!
      const p = bcAt(s);
      const dir = BC.outSign || -1;
      const disp = ecgWave(phase) * maxAmp * env * vScale * dir;
      const px = p.x + p.nx * disp;
      const py = p.y + p.ny * disp;
      d += (j === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1);
    }
    return d;
  }

  let lastEcgKey = '';
  function updateEcgDomeWave() {
    if (!BC.P) return;
    const hr = state.simValues.cardiac.hr;
    const paused = !state.animatePulse;
    const key = `${BC.w}x${BC.h}|${Math.round(hr / 3)}|${paused ? 1 : 0}`;
    if (key === lastEcgKey) return;
    lastEcgKey = key;

    const S = BC.P[BC.P.length - 1].s;
    const mid = S / 2;
    const ecgFull = bcEcgPath(0, S, hr, paused);
    const ecgRange = bcEcgPath(mid - BC.sr, mid + BC.sr, hr, paused);
    const svg = $('#bcSvg');
    if (!svg) return;
    svg.querySelector('.tc-halo')?.setAttribute('d', ecgFull);
    svg.querySelector('.tc-track')?.setAttribute('d', ecgFull);
    svg.querySelector('.tc-fill')?.setAttribute('d', ecgRange);
    svg.querySelectorAll('.tc-trail').forEach(p => p.setAttribute('d', ecgFull));
    if (BC_OFFSET) {
      const comet = $('#bioArcBox .tc-comet');
      if (comet) comet.style.offsetPath = `path('${ecgFull}')`;
    }
  }

  /* Glowing Curved SVG Pulse Dome Math (exact Solar-Atlas super-ellipse n=2.3) */
  const BC_OFFSET = !!(window.CSS && CSS.supports && CSS.supports('offset-path', 'path("M0 0L1 1")'));
  const BC = { w: 0, h: 0, k: 0, P: null, cx: 0, fy: 0, a: 0, b: 0, s0: 0, sr: 0, angMin: -1, angMax: 1, outSign: -1 };
  function bcAt(s) {
    const P = BC.P;
    let lo = 0, hi = P.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < s) lo = m; else hi = m; }
    const A = P[lo], B = P[hi], f = Math.max(0, Math.min(1, (s - A.s) / ((B.s - A.s) || 1)));
    const tx = B.x - A.x, ty = B.y - A.y, l = Math.hypot(tx, ty) || 1;
    return { x: A.x + tx * f, y: A.y + ty * f, nx: ty / l, ny: -tx / l };
  }
  function bcPath(s0, s1) {
    const f = p => p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    let d = 'M' + f(bcAt(s0));
    for (const q of BC.P) if (q.s > s0 && q.s < s1) d += 'L' + f(q);
    return d + 'L' + f(bcAt(s1));
  }
  function layoutBioArc() {
    const box = $('#bioArcBox'), knob = $('#bcKnob'), head = $('#bioDome .tc-head'), foot = $('#bioDome .tc-foot');
    if (!box || !knob || !head || !foot) return;
    const w = box.clientWidth, h = box.clientHeight, k = knob.offsetWidth || 26;
    if (!w || (w === BC.w && h === BC.h && k === BC.k)) return;
    BC.w = w; BC.h = h; BC.k = k;
    const hs = getComputedStyle(head);
    const side = parseFloat(hs.getPropertyValue('--tc-side')) || 124;
    const top = k / 2 + 16; // extra 14px headroom for tall curved ECG R-spikes above the crest!
    const cx = w / 2, fy = foot.offsetTop + foot.offsetHeight / 2;
    const a = Math.max(64, cx - side + 6), b = Math.max(24, fy - top);
    Object.assign(BC, { cx, fy, a, b });
    const N = 160, n = 2.3, P = [];
    for (let i = 0, s = 0; i <= N; i++) {
      const t = -Math.PI / 2 + Math.PI * i / N, st = Math.sin(t);
      const x = cx + a * Math.sign(st) * Math.pow(Math.abs(st), 2 / n);
      const y = fy - b * Math.pow(Math.max(0, Math.cos(t)), 2 / n);
      if (i) s += Math.hypot(x - P[i - 1].x, y - P[i - 1].y);
      P.push({ x, y, s });
    }
    BC.P = P;
    const S = P[N].s, mid = S / 2;
    // Detect outward normal direction at dome crest (want positive R-spikes pointing UP, i.e., negative Y!)
    const crestN = bcAt(mid);
    BC.outSign = crestN.ny < 0 ? 1 : -1;

    const yLim = head.offsetTop + parseFloat(hs.paddingTop) + 6;
    let i = 0;
    while (i < N / 2 && P[i].y > yLim) i++;
    const sr = Math.max(64, mid - P[i].s);
    BC.s0 = mid - sr; BC.sr = sr;
    const pLeft = bcAt(mid - sr), pRight = bcAt(mid + sr);
    BC.angMin = Math.atan2((pLeft.x - cx) / a, (fy - pLeft.y) / b);
    BC.angMax = Math.atan2((pRight.x - cx) / a, (fy - pRight.y) / b);

    const full = bcPath(0, S), range = bcPath(mid - sr, mid + sr);
    const svg = $('#bcSvg');
    svg.querySelector('.tc-base-arch')?.setAttribute('d', full);
    svg.querySelector('.tc-hit')?.setAttribute('d', bcPath(Math.max(0, mid - sr - 16), Math.min(S, mid + sr + 16)));
    for (const g of svg.querySelectorAll('linearGradient')) { g.setAttribute('y1', (top - 22).toFixed(1)); g.setAttribute('y2', fy.toFixed(1)); }

    let ticks = '';
    for (let step = -10; step <= 10; step++) {
      const p = bcAt(mid + (step / 10) * sr);
      const r0 = k / 2 - 8;
      const r1 = r0 + (step === 0 ? 7 : (step % 5 === 0 ? 4.5 : 2.5));
      ticks += `<line data-u="${(step / 10).toFixed(2)}" x1="${(p.x + p.nx * r0).toFixed(1)}" y1="${(p.y + p.ny * r0).toFixed(1)}" x2="${(p.x + p.nx * r1).toFixed(1)}" y2="${(p.y + p.ny * r1).toFixed(1)}"${step === 0 ? ' class="mid"' : ''}/>`;
    }
    svg.querySelector('.tc-ticks').innerHTML = ticks;

    if (BC_OFFSET) {
      knob.style.offsetPath = `path('${range}')`;
    }
    lastEcgKey = '';
    updateEcgDomeWave();
    placeBioKnob();
  }
  function placeBioKnob() {
    if (!BC.P) return;
    const u = hrToNorm(state.simValues.cardiac.hr); // -1..+1 (0 = 72 BPM crest)
    const knob = $('#bcKnob'), f = (u + 1) / 2;
    if (BC_OFFSET) knob.style.offsetDistance = (f * 100).toFixed(3) + '%';
    else {
      const p = bcAt(BC.s0 + f * 2 * BC.sr);
      knob.style.transform = `translate(${(p.x - BC.k / 2).toFixed(1)}px,${(p.y - BC.k / 2).toFixed(1)}px)`;
    }
    const fill = $('#bcSvg .tc-fill');
    if (fill) {
      const L = Math.abs(u) * 500; // pathLength=1000, center=500
      fill.style.strokeDasharray = `${L.toFixed(1)} 99999`;
      fill.style.strokeDashoffset = String(-(u < 0 ? 500 - L : 500));
      fill.style.opacity = Math.abs(u) > 0.01 ? '1' : '0';
    }
    const ticksEl = $('#bcSvg .tc-ticks');
    if (ticksEl) {
      for (const c of ticksEl.children) {
        const cu = parseFloat(c.dataset.u);
        c.classList.toggle('on', Math.abs(u) > 0.01 && cu * u > 0 && Math.abs(cu) <= Math.abs(u) + 0.02);
      }
    }
  }
  function bcPickFromPointer(e) {
    if (!BC.P) return;
    const r = $('#bioArcBox').getBoundingClientRect();
    const ang = Math.atan2((e.clientX - r.left - BC.cx) / BC.a, (BC.fy - (e.clientY - r.top)) / BC.b);
    const norm = Math.max(0, Math.min(1, (ang - BC.angMin) / ((BC.angMax - BC.angMin) || 1)));
    let hr = normToHr(norm * 2 - 1);
    if (Math.abs(hr - 72) <= 3) hr = 72; // magnetic snap to normal resting 72 BPM
    if (!state.animatePulse) state.animatePulse = true;
    if (hr !== state.simValues.cardiac.hr) setPulseHr(hr, true);
  }

  function updateSlicePlane() {
    const axis = state.sliceAxis;
    const badge = $('#metaSliceBadge');
    const flip = state.sliceFlip ? -1 : 1;

    if (axis === 'none') {
      activeClipPlanes.length = 0;
      sliceFrame.visible = false;
      badge.hidden = true;
      $('#slicePosRange').hidden = true;
      $('#btnSliceFlip').hidden = true;
    } else {
      if (activeClipPlanes.length === 0) activeClipPlanes.push(clipPlane);
      $('#slicePosRange').hidden = false;
      $('#btnSliceFlip').hidden = false;
      sliceFrame.visible = true;
      badge.hidden = false;

      if (axis === 'axial') {
        const y = 0.12 + state.sliceNorm * 1.60;
        clipPlane.normal.set(0, -1 * flip, 0);
        clipPlane.constant = y * flip;
        sliceFrame.rotation.set(Math.PI / 2, 0, 0);
        sliceFrame.position.set(0, y, 0);
        badge.textContent = `AXIAL · ${Math.round(y * 100)} cm`;
        $('#hgMarker').style.bottom = `${Math.min(100, Math.max(0, (y / 1.75) * 100))}%`;
      } else if (axis === 'sagittal') {
        const x = (state.sliceNorm - 0.5) * 0.42;
        clipPlane.normal.set(-1 * flip, 0, 0);
        clipPlane.constant = x * flip;
        sliceFrame.rotation.set(0, Math.PI / 2, 0);
        sliceFrame.position.set(x, 1.05, 0);
        badge.textContent = `SAGITTAL · ${Math.round(x * 100)} cm`;
      } else {
        const z = (state.sliceNorm - 0.5) * 0.26;
        clipPlane.normal.set(0, 0, -1 * flip);
        clipPlane.constant = z * flip;
        sliceFrame.rotation.set(0, 0, 0);
        sliceFrame.position.set(0, 1.05, z);
        badge.textContent = `CORONAL · ${Math.round(z * 100)} cm`;
      }
    }
    refreshBodyVisuals();
    if (state.compareOpen) renderScanCanvas();
  }

  function getLessonHighlights() {
    if (!state.lessonId) return [];
    const les = window.ATLAS_LESSONS.find(l => l.id === state.lessonId);
    if (!les) return [];
    const step = les.steps[state.lessonStep];
    return step ? (step.highlight || []) : [];
  }

  function refreshBodyVisuals() {
    const hl = getLessonHighlights();
    const softFocusZoom = !!(state.zoomedKey && state.selectedZaName && !state.lessonId);
    engine.applyVisuals(state.selectedId, state.selectedZaName, state.hoveredZaName, hl, state.dimOthers, state.isolateId, softFocusZoom);
    const anyHidden = Object.values(engine.canonGroups).some(g => g.hidden) || engine.zaParts.some(p => p.hidden);
    $('#btnUnhideAll').hidden = !anyHidden && !state.isolateId;
    const st = engine.getStats();
    $('#metaStats').textContent = `${state.sex === 'female' ? '♀ หญิง' : '♂ ชาย'} · ${st.onSys}/15 ระบบ · ${st.visCount.toLocaleString()} / ${st.totalParts.toLocaleString()} ชิ้นส่วนจริง`;
    syncRadialHud();
    syncHudStatus();
    requestRender();
  }

  /* ── 4. Selecting Structures & Right Clinical Dossier ─────────────────── */
  function setFat(kind, on) {
    const sub = kind === 'sub';
    state[sub ? 'showFatSub' : 'showFatOrgan'] = on;
    $(sub ? '#btnFatSub' : '#btnFatOrgan')?.classList.toggle('on', on);
    engine.setFatVisible(kind, on).then(ok => {
      refreshBodyVisuals();
      if (!ok) toast('โหลดชั้นไขมันไม่สำเร็จ ลองกดอีกครั้ง');
    });
    refreshBodyVisuals();
    const name = sub ? 'ไขมันใต้ผิวหนัง' : 'ไขมันรอบไต หัวใจ และลำไส้';
    toast(on ? `แสดง${name} (แบบจำลอง)` : `ซ่อน${name}`);
  }

  function selectStructure(canonId, shouldFocus, zaName = null, hitPoint = null) {
    const meta = window.ATLAS_STRUCT_MAP[canonId];
    if (!meta) return;
    if (canonId === 'adipose_tissue') { // opened from search while its layer is off
      const sub = /^Subcutaneous/.test(zaName || '');
      if (sub && !state.showFatSub) setFat('sub', true);
      else if (!sub && !state.showFatOrgan && (zaName || !state.showFatSub)) setFat('organ', true);
    }
    if (meta.sex !== 'both' && meta.sex !== state.sex) setSex(meta.sex);
    state.selectedId = canonId;
    state.selectedZaName = zaName;
    if (shouldFocus) {
      savePreZoomCam();
      state.zoomedKey = zaName || canonId;
    }

    engine.ensureSystemLoaded(meta.system).then(() => {
      if (shouldFocus) focusStructure(canonId, zaName, hitPoint);
      const { center } = engine.getWorldCenter(canonId, zaName);
      if (state.sliceAxis === 'none') {
        $('#hgMarker').style.bottom = `${Math.min(100, Math.max(0, (center.y / 1.75) * 100))}%`;
      }
      refreshBodyVisuals();
    });

    $('#ctxBar').hidden = false;
    $('#ctxName').textContent = zaName ? `${meta.th} · ${zaName}` : (state.lang === 'en' ? meta.en : meta.th);
    updateCtxButtons();

    $('#rightDossier').hidden = false;
    renderDossier();
    refreshBodyVisuals();
    if (state.compareOpen) renderScanCanvas();
    updateUrlHash();
    onResize();
  }

  function clearSelection() {
    const wasZoomed = !!state.zoomedKey;
    state.selectedId = null;
    state.selectedZaName = null;
    state.zoomedKey = null;
    state.preZoomCam = null;
    state.isolateId = null;
    state.dimOthers = false;
    $('#ctxBar').hidden = true;
    $('#rightDossier').hidden = true;
    if (wasZoomed) setCameraPreset([0.46, 0.78, 3.42], [0, 0.72, 0]);
    refreshBodyVisuals();
    updateUrlHash();
    onResize();
  }

  function updateCtxButtons() {
    const cg = state.selectedId ? engine.canonGroups[state.selectedId] : null;
    $$('#ctxBar button[data-ctx]').forEach(btn => {
      const k = btn.dataset.ctx;
      btn.classList.toggle('on',
        (k === 'isolate' && state.isolateId === state.selectedId) ||
        (k === 'dim' && state.dimOthers) ||
        (k === 'fade' && cg && cg.faded) ||
        (k === 'pin' && state.pinnedIds.has(state.selectedId))
      );
    });
  }

  function renderDossier() {
    const meta = window.ATLAS_STRUCT_MAP[state.selectedId];
    if (!meta) return;
    const sys = window.ATLAS_SYS_MAP[meta.system];
    const reg = window.ATLAS_REGIONS.find(r => r.id === meta.region);

    $('#dosSysPill').textContent = state.lang === 'en' ? sys.en : sys.th;
    $('#dosSysPill').style.borderLeft = `3px solid ${sys.color}`;
    $('#dosFma').textContent = meta.fma;
    $('#dosRegion').textContent = reg ? (state.lang === 'en' ? reg.en : reg.th) : meta.region;
    $('#dosTh').textContent = meta.th;
    $('#dosEn').textContent = meta.en;
    $('#dosLa').textContent = meta.la;

    const subEl = $('#dosSubpart');
    if (state.selectedZaName) {
      subEl.hidden = false;
      const src = (engine.zaByName.get(state.selectedZaName) || {}).source;
      const srcLabel = src === 'model' ? 'แบบจำลองตามตำรากายวิภาค (ไม่ใช่ข้อมูลสแกนจริง)' : `ชิ้นส่วนจริงที่คลิก (${src === 'hra' ? 'Human Reference Atlas' : 'Z-Anatomy'})`;
      subEl.textContent = `${srcLabel}: ${state.selectedZaName}`;
    } else {
      subEl.hidden = true;
    }

    const tabsEl = $('#dosTabs');
    const bodyEl = $('#dosBody');

    if (state.mode === 'citizen') {
      tabsEl.hidden = true;
      const ci = meta.citizenInfo || {
        where: meta.location,
        role: meta.summary,
        warnings: meta.clinical.conditions.slice(0, 3),
        care: 'ดูแลสุขภาพพื้นฐาน ออกกำลังกายสม่ำเสมอ พักผ่อนให้เพียงพอ และตรวจสุขภาพประจำปี'
      };
      bodyEl.innerHTML = `
        <div class="card teal"><h4>📍 อยู่ตรงไหนในร่างกาย?</h4><p>${esc(ci.where)}</p></div>
        <div class="card"><h4>⚙️ ทำหน้าที่สำคัญอย่างไร?</h4><p>${esc(ci.role)}</p></div>
        <div class="card crimson"><h4>⚠️ สัญญาณเตือนที่ควรปรึกษาแพทย์</h4><ul class="kv-list">${ci.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>
        <div class="card amber"><h4>💚 วิธีดูแลอวัยวะนี้ให้แข็งแรง</h4><p>${esc(ci.care)}</p></div>
        <button class="btn-sm btn-full" id="btnSwitchAcademicFromDos" type="button">เปิดข้อมูลเชิงลึกโหมดวิชาการ →</button>
        <p style="font-size:11px;color:var(--ink-3);margin-top:10px">หมายเหตุ: เพื่อความเข้าใจสุขภาพเบื้องต้นเท่านั้น ไม่ใช่การวินิจฉัยทางการแพทย์</p>
      `;
      const sw = $('#btnSwitchAcademicFromDos');
      if (sw) sw.onclick = () => setExperienceMode('academic');
      return;
    }

    tabsEl.hidden = false;
    $$('#dosTabs button').forEach(b => b.classList.toggle('on', b.dataset.dtab === state.dossierTab));

    if (state.dossierTab === 'overview') {
      const zaDef = state.selectedZaName ? engine.getZaDefinition(state.selectedZaName) : '';
      const zaDefHtml = zaDef
        ? `<details class="card za-en-details" ${state.lang === 'en' ? 'open' : ''}>
             <summary>📖 นิยามกายวิภาคสากล (Z-Anatomy · EN) — ${esc(state.selectedZaName)}</summary>
             <p>${esc(zaDef)}</p>
           </details>` : '';
      const relBtns = (meta.relations || []).map(rid => {
        const rm = window.ATLAS_STRUCT_MAP[rid];
        return rm ? `<button class="s-link" data-jump="${rid}" type="button">${esc(rm.th)}</button>` : '';
      }).join('');
      const cg = engine.canonGroups[meta.id];
      const sexParts = cg ? cg.parts.filter(p => p.sex === 'both' || p.sex === state.sex) : [];
      const realPartsList = sexParts.slice(0, 18);
      const realPartsHtml = realPartsList.length
        ? `<div class="sec-lbl">ชิ้นส่วน 3 มิติในกลุ่มนี้ (${sexParts.length} ชิ้น — คลิกเพื่อเน้นเฉพาะจุด)</div>
           <div class="sys-struct-list">${realPartsList.map(p => `<button class="s-link ${state.selectedZaName === p.zaName ? 'on' : ''}" data-pickza="${esc(p.zaName)}" type="button">${esc(p.zaName)}</button>`).join('')}</div>`
        : '';
      const actHtml = (meta.actions && meta.actions.length)
        ? `<div class="sec-lbl">การเคลื่อนไหวหลัก (Muscle Actions)</div><div class="chip-grid">${meta.actions.map(a => `<span class="chip">${esc(a)}</span>`).join('')}</div>` : '';

      const microCta = meta.microLink
        ? `<a class="btn-sm primary btn-full" href="${esc(meta.microLink.href)}" style="margin-bottom:10px"
              data-preview-img="../hub/images/showcase/bio-histology.jpg" data-preview-accent="orange"
              data-preview-tag="10 µm · เม็ดเลือดแดงไหลสด 3D" data-preview-title="โครงข่ายหลอดเลือดฝอยระดับเซลล์ (Microcirculation)"
              data-preview-sub="ซูมลงระดับกล้องจุลทรรศน์ดู Arteriole, หูรูดคุมเลือด, เม็ดเลือดแดงเรียงเดี่ยว และการแลกเปลี่ยน O₂/CO₂">${esc(meta.microLink.label)}</a>`
        : '';

      bodyEl.innerHTML = `
        ${microCta}
        <div class="card teal"><h4>สรุปภาพรวมทางกายวิภาค</h4><p>${esc(meta.summary)}</p></div>
        <div class="sec-lbl">ตำแหน่งและขอบเขตทางกายวิภาค</div>
        <div class="card"><p>${esc(meta.location)}</p><p style="font-family:var(--font-mono);font-size:11.5px;color:var(--accent)">${esc(meta.measurements)}</p></div>
        ${actHtml}
        ${realPartsHtml}
        <div class="sec-lbl">โครงสร้างย่อยสำคัญ (${meta.substructures.length})</div>
        <ul class="kv-list">${meta.substructures.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="sec-lbl">โครงสร้างข้างเคียงที่เชื่อมโยง (คลิกเพื่อดูใน 3D)</div>
        <div class="sys-struct-list">${relBtns || '-'}</div>
        ${zaDefHtml}
      `;
    } else if (state.dossierTab === 'vascular') {
      const v = meta.vascular;
      const linkBtns = (v.links || []).map(lid => {
        const lm = window.ATLAS_STRUCT_MAP[lid];
        return lm ? `<button class="s-link" data-jump="${lid}" type="button">↗ ${esc(lm.th)}</button>` : '';
      }).join('');
      bodyEl.innerHTML = `
        <ul class="kv-list">
          <li><strong>🔴 หลอดเลือดแดงเลี้ยง (Arterial Supply)</strong>${esc(v.arterial)}</li>
          <li><strong>🔵 หลอดเลือดดำระบาย (Venous Drainage)</strong>${esc(v.venous)}</li>
          <li><strong>🟢 ระบบน้ำเหลือง (Lymphatic Drainage)</strong>${esc(v.lymphatic)}</li>
          <li><strong>🟡 เส้นประสาทเลี้ยง (Innervation)</strong>${esc(v.nerve)}</li>
        </ul>
        <div class="sec-lbl">ไฮไลต์หลอดเลือดและเส้นประสาทใน 3 มิติ</div>
        <div class="sys-struct-list">${linkBtns || '-'}</div>
      `;
    } else if (state.dossierTab === 'physio') {
      const p = meta.physiology;
      const simBtn = p.simId
        ? `<button class="btn-sm primary btn-full" id="btnOpenOrganSim" type="button" style="margin-top:10px">⚡ เปิดห้องจำลองสรีรวิทยาเรียลไทม์ (${esc(window.ImagingAndSim.SIM_CONFIGS[p.simId].th)})</button>` : '';
      bodyEl.innerHTML = `
        <div class="card teal"><h4>กลไกการทำงาน (Physiology)</h4><p>${esc(p.summary)}</p></div>
        <div class="sec-lbl">ค่าอ้างอิงและจุดสำคัญทางสรีรวิทยา</div>
        <ul class="kv-list">${(p.values || []).map(x => `<li>${esc(x)}</li>`).join('') || '<li>ดูบทเรียนสรีรวิทยาประจำระบบ</li>'}</ul>
        ${simBtn}
      `;
      const sb = $('#btnOpenOrganSim');
      if (sb) sb.onclick = () => { state.activeSim = p.simId; openLeftPanel('physiology'); };
    } else if (state.dossierTab === 'clinical') {
      const c = meta.clinical;
      bodyEl.innerHTML = `
        <div class="sec-lbl">พยาธิสภาพและโรคที่พบบ่อย</div>
        <ul class="kv-list">${(c.conditions || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="sec-lbl">การตรวจร่างกายและหัตถการคลินิก</div>
        <div class="card"><p>${esc(c.exam)}</p></div>
        <div class="sec-lbl">ความเชื่อมโยงข้อสอบใบประกอบวิชาชีพ (NL Step 1–3)</div>
        <div class="card crimson"><p>${esc(c.nl)}</p></div>
      `;
    } else {
      const e = meta.etymology;
      bodyEl.innerHTML = `
        <div class="card amber">
          <h4>รากศัพท์ละติน / กรีกของ ${esc(meta.en)}</h4>
          <ul class="kv-list" style="margin-top:6px">${(e.roots || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        <div class="sec-lbl">คำศัพท์ทางการแพทย์ที่ใช้รากเดียวกัน</div>
        <div class="chip-grid">${(e.related || []).map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      `;
    }

    $$('#dosBody [data-jump]').forEach(btn => btn.onclick = () => selectStructure(btn.dataset.jump, true));
    $$('#dosBody [data-pickza]').forEach(btn => btn.onclick = () => selectStructure(state.selectedId, true, btn.dataset.pickza));
  }

  /* ── 5. Left Docked Drawer Renderers (6 Workspaces + Citizen Mode) ────── */
  const PANEL_META = {
    systems:    { k: 'ANATOMY LAYERS',       th: 'ระบบร่างกายทั้ง 15 ระบบ',     en: '15 Anatomical Systems' },
    lessons:    { k: 'CONNECTED LEARNING',   th: 'บทเรียนเชื่อมโยง 12 ชุด',      en: '12 Connected Lessons' },
    physiology: { k: 'PHYSIOLOGY LAB',       th: 'ห้องทดลองสรีรวิทยาเรียลไทม์', en: 'Live Physiology Lab' },
    imaging:    { k: 'CROSS-SECTIONAL PACS', th: 'สแกนตัดขวาง CT / MRI',        en: 'CT & MRI Cross-Sections' },
    quiz:       { k: 'ACTIVE RECALL & SRS',  th: 'แบบทดสอบ 3D & เตรียมสอบ NL',  en: '3D Quiz & Clinical Cases' },
    reference:  { k: 'ATLAS REFERENCE',      th: 'พื้นฐานกายวิภาคและที่มาโมเดล', en: 'Foundations & Attribution' }
  };

  function openLeftPanel(panelId) {
    state.activePanel = panelId;
    $('#workspace').classList.remove('drawer-closed');
    $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.toggle('on', b.dataset.panel === panelId));
    renderDrawer();
    onResize();
  }

  function renderDrawer() {
    const bodyEl = $('#drawerBody');
    if (state.mode === 'citizen' && state.activePanel === 'systems') {
      $('#drawerKicker').textContent = 'CITIZEN HEALTH ATLAS';
      $('#drawerTitle').textContent = 'อวัยวะสำคัญสำหรับประชาชน';
      const citizens = window.ATLAS_STRUCTURES.filter(s => s.citizen);
      bodyEl.innerHTML = `
        <div class="card teal">
          <h4>โหมดประชาชน (เข้าใจง่าย)</h4>
          <p>แตะชื่ออวัยวะด้านล่างหรือคลิกบนโมเดล 3 มิติสมจริง เพื่อดูตำแหน่ง หน้าที่ สัญญาณเตือน และวิธีดูแลสุขภาพด้วยภาษาเข้าใจง่าย</p>
        </div>
        ${citizens.map(s => {
          const sys = window.ATLAS_SYS_MAP[s.system];
          return `<div class="citizen-card ${state.selectedId === s.id ? 'on' : ''}" data-corg="${s.id}" style="--pc:${sys.color}">
            <span class="citizen-dot" style="background:${sys.color}"></span>
            <div><b>${esc(s.th)}</b><small>${esc(s.en)}</small></div>
          </div>`;
        }).join('')}
        <button class="btn-sm btn-full" id="btnCitShowAll" type="button" style="margin-top:8px">ดูอวัยวะทั้งหมดพร้อมกัน (รีเซ็ตมุมมอง)</button>
      `;
      $$('[data-corg]').forEach(el => el.onclick = () => { state.dimOthers = true; selectStructure(el.dataset.corg, true); renderDrawer(); });
      $('#btnCitShowAll').onclick = () => { clearSelection(); applyStandardView('front'); renderDrawer(); };
      return;
    }

    const pm = PANEL_META[state.activePanel] || PANEL_META.systems;
    $('#drawerKicker').textContent = pm.k;
    $('#drawerTitle').textContent = state.lang === 'en' ? pm.en : pm.th;

    if (state.activePanel === 'systems') renderSystemsPanel(bodyEl);
    else if (state.activePanel === 'lessons') renderLessonsPanel(bodyEl);
    else if (state.activePanel === 'physiology') renderPhysiologyPanel(bodyEl);
    else if (state.activePanel === 'imaging') renderImagingPanel(bodyEl);
    else if (state.activePanel === 'quiz') renderQuizPanel(bodyEl);
    else renderReferencePanel(bodyEl);
  }

  function renderSystemsPanel(el) {
    const presetsHtml = window.ATLAS_PRESETS.map(p =>
      `<button class="chip" data-preset="${p.id}" type="button">${esc(state.lang === 'en' ? p.en : p.th)}</button>`
    ).join('');
    const regionsHtml = window.ATLAS_REGIONS.map(r =>
      `<button class="chip" data-reg="${r.id}" type="button">${esc(state.lang === 'en' ? r.en : r.th)}</button>`
    ).join('');

    const rowsHtml = window.ATLAS_SYSTEMS.map(sys => {
      const isOn = engine.systemGroups[sys.id].visible;
      const isExp = state.expandedSys.has(sys.id);
      const list = window.ATLAS_STRUCTURES.filter(s => s.system === sys.id && (s.sex === 'both' || s.sex === state.sex));
      const realCnt = engine.zaParts.filter(p => p.sys15 === sys.id && (p.sex === 'both' || p.sex === state.sex)).length;
      const curOp = state.sysOpacity[sys.id] ?? 100;
      return `
        <div class="sys-row ${isOn ? 'active' : ''}" style="--pc:${sys.color}">
          <div class="sys-row-top">
            <input class="sys-chk" type="checkbox" data-systgl="${sys.id}" ${isOn ? 'checked' : ''} aria-label="เปิด/ปิด ${esc(sys.th)}"/>
            <span class="sys-swatch" style="background:${sys.color}"></span>
            <span class="sys-nm" data-sysexp="${sys.id}">${esc(state.lang === 'en' ? sys.en : sys.th)}</span>
            <span class="sys-cnt" title="ชิ้นส่วน 3D จริงในระบบนี้">${realCnt || list.length}</span>
            <button class="sys-exp-btn" data-sysexp="${sys.id}" type="button">${isExp ? '▾' : '▸'}</button>
          </div>
          ${isExp ? `
            <div class="sys-controls">
              <div class="sys-op-row">
                <span>ความทึบ</span>
                <input type="range" min="10" max="100" value="${curOp}" data-sysop="${sys.id}" />
                <span style="font-family:var(--font-mono)">${curOp}%</span>
              </div>
              <div class="sys-struct-list">
                ${list.map(s => `<button class="s-link ${state.selectedId === s.id ? 'on' : ''}" data-pick="${s.id}" type="button">${esc(state.lang === 'en' ? s.en : s.th)}</button>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    el.innerHTML = `
      <div class="sec-lbl">ชุดแสดงผลด่วน (Presets)</div>
      <div class="chip-grid">${presetsHtml}</div>
      <div class="sec-lbl">ซูมเจาะจง 7 เขตร่างกาย (Regions)</div>
      <div class="chip-grid">${regionsHtml}</div>
      <div class="sec-lbl">ชั้นระบบร่างกายทั้งหมด 15 ระบบ (ตัวเลข = ชิ้นส่วน 3D จริง)</div>
      ${rowsHtml}
    `;

    $$('[data-preset]').forEach(b => b.onclick = async () => {
      const p = window.ATLAS_PRESETS.find(x => x.id === b.dataset.preset);
      if (!p) return;
      const set = new Set(p.systems);
      const loads = [];
      window.ATLAS_SYSTEMS.forEach(s => {
        const on = set.has(s.id);
        engine.setSystemVisible(s.id, on);
        if (on) loads.push(engine.ensureSystemLoaded(s.id));
      });
      await Promise.all(loads);
      refreshBodyVisuals();
      renderDrawer();
    });
    $$('[data-reg]').forEach(b => b.onclick = () => {
      const r = window.ATLAS_REGIONS.find(x => x.id === b.dataset.reg);
      if (r) setCameraPreset(r.cam, r.target);
    });
    $$('[data-systgl]').forEach(chk => chk.onchange = async () => {
      const sid = chk.dataset.systgl;
      engine.setSystemVisible(sid, chk.checked);
      if (chk.checked) await engine.ensureSystemLoaded(sid);
      refreshBodyVisuals();
      renderDrawer();
    });
    $$('[data-sysexp]').forEach(btn => btn.onclick = () => {
      const id = btn.dataset.sysexp;
      if (state.expandedSys.has(id)) state.expandedSys.delete(id);
      else state.expandedSys.add(id);
      renderDrawer();
    });
    $$('[data-sysop]').forEach(rng => rng.oninput = () => {
      const sid = rng.dataset.sysop;
      state.sysOpacity[sid] = Number(rng.value);
      engine.setSystemOpacity(sid, Number(rng.value) / 100);
      rng.nextElementSibling.textContent = rng.value + '%';
      refreshBodyVisuals();
    });
    $$('[data-pick]').forEach(btn => btn.onclick = () => {
      selectStructure(btn.dataset.pick, true);
      renderDrawer();
    });
  }

  function renderLessonsPanel(el) {
    const dis = [
      { id: 'all', th: 'ทุกสาขา' }, { id: 'med', th: 'แพทยศาสตร์' },
      { id: 'nurse', th: 'พยาบาลศาสตร์' }, { id: 'pt', th: 'กายภาพบำบัด' }, { id: 'pharm', th: 'เภสัชศาสตร์' }
    ];
    const filtered = window.ATLAS_LESSONS.filter(l => state.lessonFilter === 'all' || l.disciplines.includes(state.lessonFilter));
    el.innerHTML = `
      <div class="card teal">
        <h4>ความก้าวหน้าบทเรียนเชื่อมโยง <span>${state.completedLessons.size} / ${window.ATLAS_LESSONS.length}</span></h4>
        <p>แต่ละบทเรียนจะซูมและเน้นอวัยวะจริงบนโมเดล Z-Anatomy ทีละขั้น พร้อมเชื่อมโยงสรีรวิทยาและคลินิก</p>
      </div>
      <div class="sec-lbl">กรองตามสาขาวิทยาศาสตร์สุขภาพ</div>
      <div class="chip-grid">${dis.map(d => `<button class="chip ${state.lessonFilter === d.id ? 'on' : ''}" data-lfil="${d.id}" type="button">${d.th}</button>`).join('')}</div>
      <div class="sec-lbl">บทเรียนแนะนำ (${filtered.length} ชุด)</div>
      ${filtered.map(l => {
        const firstSys = l.steps && l.steps[0] && l.steps[0].systems && l.steps[0].systems[0];
        const sc = (firstSys && window.ATLAS_SYS_MAP[firstSys]) ? window.ATLAS_SYS_MAP[firstSys].color : '#38f2c8';
        return `
        <div class="lesson-card ${state.completedLessons.has(l.id) ? 'done' : ''}" data-startles="${l.id}" style="--pc:${sc}">
          <div class="lc-head"><span class="lc-num">บทเรียน ${l.num} ${state.completedLessons.has(l.id) ? '✓' : ''}</span><span class="lc-meta">${esc(l.duration)}</span></div>
          <h4>${esc(l.th)}</h4>
          <p>${esc(l.summary)}</p>
        </div>
      `;
      }).join('')}
    `;
    $$('[data-lfil]').forEach(b => b.onclick = () => { state.lessonFilter = b.dataset.lfil; renderDrawer(); });
    $$('[data-startles]').forEach(c => c.onclick = () => startLesson(c.dataset.startles, 0));
  }

  async function startLesson(lessonId, stepIdx) {
    const les = window.ATLAS_LESSONS.find(l => l.id === lessonId);
    if (!les) return;
    if (window.innerWidth < 1440) $('#workspace').classList.add('drawer-closed');
    state.lessonId = lessonId;
    state.lessonStep = Math.max(0, Math.min(les.steps.length - 1, stepIdx));
    const step = les.steps[state.lessonStep];

    if (step.sex && step.sex !== state.sex) setSex(step.sex);
    const sysSet = new Set(step.systems || []);
    const loads = [];
    window.ATLAS_SYSTEMS.forEach(s => {
      const on = sysSet.has(s.id);
      engine.setSystemVisible(s.id, on);
      if (on) loads.push(engine.ensureSystemLoaded(s.id));
    });
    await Promise.all(loads);

    state.explode = step.explode || 0;
    $('#explodeRange').value = String(Math.round(state.explode * 100));
    if ($('#explodeVal')) $('#explodeVal').textContent = Math.round(state.explode * 100) + '%';
    engine.setExplode(state.explode);

    state.isolateId = null;
    state.dimOthers = false;
    if (step.focus) selectStructure(step.focus, true);
    if (step.cam && step.target) setCameraPreset(step.cam, step.target);

    const hud = $('#lessonHud');
    hud.hidden = false;
    $('#lhTag').textContent = `บทเรียน ${les.num} · ขั้น ${state.lessonStep + 1}/${les.steps.length}`;
    $('#lhTitle').textContent = step.title;
    $('#lhBody').textContent = step.body;
    $('#lhClinical').innerHTML = `<b>🩺 เชื่อมโยงคลินิก:</b> ${esc(step.clinical)}`;
    $('#lhPrompt').innerHTML = `<b>💭 ชวนคิดทบทวน:</b> ${esc(step.prompt)}`;
    $('#lhDots').innerHTML = les.steps.map((_, i) => `<i class="${i === state.lessonStep ? 'on' : ''}"></i>`).join('');
    $('#lhPrev').disabled = state.lessonStep === 0;
    $('#lhNext').textContent = state.lessonStep === les.steps.length - 1 ? 'จบบทเรียน ✓' : 'ถัดไป →';

    if (state.lessonStep === les.steps.length - 1) {
      state.completedLessons.add(les.id);
      persist();
    }
    refreshBodyVisuals();
    updateUrlHash();
  }

  function closeLesson() {
    state.lessonId = null;
    $('#lessonHud').hidden = true;
    refreshBodyVisuals();
    updateUrlHash();
    if (state.activePanel === 'lessons') renderDrawer();
  }

  let simCanvasRef = null;
  function renderPhysiologyPanel(el) {
    const sims = Object.values(window.ImagingAndSim.SIM_CONFIGS);
    const cfg = window.ImagingAndSim.SIM_CONFIGS[state.activeSim] || sims[0];
    const vals = state.simValues[cfg.id];
    const out = cfg.compute(vals);

    el.innerHTML = `
      <div class="sec-lbl">ห้องทดลองจำลองสรีรวิทยาเรียลไทม์ (5 โมเดล)</div>
      <div class="chip-grid">
        ${sims.map(s => `<button class="chip ${s.id === cfg.id ? 'on' : ''}" data-simpick="${s.id}" type="button">${esc(s.id === 'cardiac' ? 'หัวใจ/ECG' : s.id === 'respiratory' ? 'หายใจ/O₂' : s.id === 'renal' ? 'ไต/GFR' : s.id === 'endocrine' ? 'กลูโคส/อินซูลิน' : 'ประสาท/AP')}</button>`).join('')}
      </div>
      <div class="sim-box">
        <strong style="font-size:13px">${esc(cfg.th)}</strong>
        <canvas id="physSimCanvas" class="sim-canvas" width="290" height="152"></canvas>
        <div class="sim-metrics" id="simMetrics">
          ${out.metrics.map(m => `<div class="sim-m"><small>${esc(m.k)}</small><b>${esc(m.v)}</b></div>`).join('')}
        </div>
        ${cfg.controls.map(c => `
          <div class="sim-ctrl">
            <div class="sim-ctrl-top"><span>${esc(c.label)}</span><b id="sv_${c.key}">${vals[c.key]} ${c.unit}</b></div>
            <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${vals[c.key]}" data-simkey="${c.key}" data-unit="${c.unit}" />
          </div>
        `).join('')}
        <div class="sim-status" id="simStatus">${esc(out.status)}</div>
      </div>

      <div class="sec-lbl">ห้องเรียนสรีรวิทยาทั้ง 15 ระบบ</div>
      ${window.ATLAS_PHYSIOLOGY.map(ch => {
        const sys = window.ATLAS_SYS_MAP[ch.system];
        return `
          <details class="card" ${ch.simId === state.activeSim ? 'open' : ''}>
            <summary style="cursor:pointer;font-weight:700;font-size:12.5px;display:flex;align-items:center;gap:6px">
              <span class="sys-swatch" style="background:${sys.color}"></span>${esc(ch.title)}
            </summary>
            <ul class="kv-list" style="margin-top:8px">${ch.concepts.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            <div style="margin-top:7px;font-family:var(--font-mono);font-size:11px;color:var(--accent)">${ch.equations.map(eq => `<div>• ${esc(eq)}</div>`).join('')}</div>
            <div class="sys-struct-list" style="margin-top:8px">
              ${ch.structures.map(sid => {
                const sm = window.ATLAS_STRUCT_MAP[sid];
                return sm ? `<button class="s-link" data-jump="${sid}" type="button">ดู ${esc(sm.th)} ใน 3D</button>` : '';
              }).join('')}
            </div>
          </details>
        `;
      }).join('')}
    `;

    simCanvasRef = $('#physSimCanvas');
    $$('[data-simpick]').forEach(b => b.onclick = () => { state.activeSim = b.dataset.simpick; renderDrawer(); });
    $$('[data-simkey]').forEach(rng => rng.oninput = () => {
      const k = rng.dataset.simkey, v = Number(rng.value);
      state.simValues[cfg.id][k] = v;
      $('#sv_' + k).textContent = `${v} ${rng.dataset.unit}`;
      const res = cfg.compute(state.simValues[cfg.id]);
      $('#simMetrics').innerHTML = res.metrics.map(m => `<div class="sim-m"><small>${esc(m.k)}</small><b>${esc(m.v)}</b></div>`).join('');
      $('#simStatus').textContent = res.status;
      if (cfg.id === 'cardiac' && k === 'hr') { placeBioKnob(); syncHudStatus(); }
      else if (cfg.id === 'respiratory' && k === 'rr') { syncHudStatus(); }
    });
    $$('#drawerBody [data-jump]').forEach(b => b.onclick = () => selectStructure(b.dataset.jump, true));
  }

  function renderImagingPanel(el) {
    el.innerHTML = `
      <div class="card teal">
        <h4>โหมดเทียบภาพตัดขวาง CT / MRI ซิงก์ 3D</h4>
        <p>เปิดหน้าจอคู่เพื่อเลื่อนดูภาพตัดขวาง Axial / Sagittal / Coronal พร้อมแผ่นระนาบตัดจริงผ่านโมเดล Z-Anatomy 3 มิติแบบเรียลไทม์ คลิกจุดสีเขียวมิ้นต์บนภาพสแกนเพื่อซูมอวัยวะใน 3D</p>
        <button class="btn-sm primary btn-full" id="btnDrawerToggleCompare" type="button" style="margin-top:8px">
          ${state.compareOpen ? 'ซ่อนหน้าจอเทียบสแกน CT/MRI' : 'เปิดหน้าจอคู่ 3D + CT/MRI ทันที →'}
        </button>
      </div>
      <div class="sec-lbl">เลือกชุดระดับตัดกายวิภาคยอดนิยม</div>
      <div class="chip-grid">
        <button class="chip" data-impres="ct|brain|axial|95">CT Brain (สมอง)</button>
        <button class="chip" data-impres="mri|t2|axial|93">MRI T2 Brain (Ventricles)</button>
        <button class="chip" data-impres="mri|flair|sagittal|50">MRI FLAIR Sagittal</button>
        <button class="chip" data-impres="ct|lung|axial|76">CT Lung (ทรวงอก)</button>
        <button class="chip" data-impres="ct|soft|axial|74">CT Cardiac 4-Chamber</button>
        <button class="chip" data-impres="ct|soft|axial|65">CT Abdomen (ตับ/ไต/ม้าม)</button>
        <button class="chip" data-impres="mri|t1|axial|50">MRI Pelvis (${state.sex === 'female' ? 'มดลูก/รังไข่' : 'ต่อมลูกหมาก'})</button>
        <button class="chip" data-impres="ct|bone|coronal|42">CT Bone Coronal (สันหลัง)</button>
        <button class="chip" data-impres="mri|t1|axial|22">MRI Knee (ข้อเข่า)</button>
      </div>
      <div class="sec-lbl">หลักอ่านความเข้มสัญญาณ CT vs MRI</div>
      <ul class="kv-list">
        <li><strong>CT Hounsfield Units (HU)</strong>กระดูกขาวจ้า (+1000) · เลือด/เนื้อเยื่อเทา (+40..+80) · ไขมันเทาเข้ม (-100) · ลม/ปอดดำสนิท (-1000)</li>
        <li><strong>MRI T1-Weighted</strong>ไขมันสว่าง · น้ำ/CSF มืด · แยกขอบเขตกายวิภาคชัด</li>
        <li><strong>MRI T2-Weighted</strong>น้ำ/CSF/ภาวะบวมน้ำสว่างจ้า ("WW2: Water is bright")</li>
        <li><strong>MRI FLAIR</strong>กดน้ำ CSF ให้มืด แต่คงรอยโรคอักเสบ/ขาดเลือดให้สว่างเด่น</li>
      </ul>
      <div class="card amber" style="margin-top:10px">
        <h4>หมายเหตุขอบเขตภาพตัดขวาง</h4>
        <p>ภาพตัดขวาง 2 มิติสร้างขึ้นเชิงกายวิภาคเพื่อการศึกษาการเทียบระนาบและหลัก Windowing ไม่ใช่ภาพวินิจฉัยผู้ป่วยจริง</p>
      </div>
    `;
    $('#btnDrawerToggleCompare').onclick = () => toggleComparePane(!state.compareOpen);
    $$('[data-impres]').forEach(b => b.onclick = () => {
      const [mod, win, pl, lvl] = b.dataset.impres.split('|');
      state.scanModality = mod; state.scanWindow = win; state.scanPlane = pl;
      state.sliceAxis = pl; state.sliceNorm = Number(lvl) / 100;
      $('#sliceAxisSel').value = pl; $('#slicePosRange').value = lvl; $('#cpLevelRange').value = lvl;
      toggleComparePane(true); syncCompareControls(); updateSlicePlane(); renderDrawer();
    });
  }

  function toggleComparePane(open) {
    state.compareOpen = open;
    $('#comparePane').hidden = !open;
    $('#btnCompareSplit').classList.toggle('on', open);
    if (open) {
      if (state.sliceAxis === 'none') {
        state.sliceAxis = state.scanPlane;
        $('#sliceAxisSel').value = state.sliceAxis;
      }
      syncCompareControls(); updateSlicePlane(); renderScanCanvas();
    }
    onResize();
  }

  function syncCompareControls() {
    $('#cpModBadge').textContent = state.scanModality.toUpperCase();
    $$('.compare-pane [data-mod]').forEach(b => b.classList.toggle('on', b.dataset.mod === state.scanModality));
    $$('.compare-pane [data-plane]').forEach(b => b.classList.toggle('on', b.dataset.plane === state.scanPlane));
    const sel = $('#cpWindowSel');
    const map = state.scanModality === 'ct' ? window.ImagingAndSim.CT_PRESETS : window.ImagingAndSim.MRI_PRESETS;
    if (!map[state.scanWindow]) state.scanWindow = Object.keys(map)[0];
    sel.innerHTML = Object.entries(map).map(([k, v]) => `<option value="${k}" ${k === state.scanWindow ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
    $('#cpWindowDesc').textContent = map[state.scanWindow].desc;
    $('#cpLevelRange').value = Math.round(state.sliceNorm * 100);
    $('#cpLevelVal').textContent = state.scanPlane === 'axial' ? `${Math.round((0.12 + state.sliceNorm * 1.60) * 100)} cm`
      : state.scanPlane === 'sagittal' ? `${Math.round((state.sliceNorm - 0.5) * 36)} cm`
      : `${Math.round((state.sliceNorm - 0.5) * 20)} cm`;
  }

  function renderScanCanvas() {
    const sc = $('#scanCanvas');
    if (!sc) return;
    state.scanPins = window.ImagingAndSim.renderSlice(sc, {
      plane: state.scanPlane, levelNorm: state.sliceNorm, modality: state.scanModality,
      windowKey: state.scanWindow, sex: state.sex, showLabels: state.scanLabels, selectedId: state.selectedId
    });
  }

  /* Quiz Engine (3D Identification + 30 NL Clinical Cases + Spaced Repetition) */
  function pickNextQuestion() {
    state.quizAnswered = false;
    if (state.quizMode === 'case') {
      const pool = window.ATLAS_CASE_QUIZ.filter(q => state.quizSysFilter === 'all' || q.system === state.quizSysFilter);
      const q = pool[Math.floor(Math.random() * pool.length)] || window.ATLAS_CASE_QUIZ[0];
      state.quizCurrent = { type: 'case', data: q };
      if (q.structureId) focusStructure(q.structureId);
      return;
    }

    let pool = window.ATLAS_STRUCTURES.filter(s =>
      (s.sex === 'both' || s.sex === state.sex) &&
      (state.quizSysFilter === 'all' || s.system === state.quizSysFilter) &&
      (!state.quizCoreOnly || s.core) &&
      engine.canonGroups[s.id] && engine.canonGroups[s.id].parts.length > 0
    );
    if (pool.length < 4) pool = window.ATLAS_STRUCTURES.filter(s => engine.canonGroups[s.id] && engine.canonGroups[s.id].parts.length > 0);
    const now = Date.now();
    const due = pool.filter(s => !state.srs[s.id] || state.srs[s.id].nextTs <= now);
    const target = (due.length ? due : pool)[Math.floor(Math.random() * (due.length || pool.length))];
    const others = pool.filter(s => s.id !== target.id);
    others.sort((a, b) => ((b.system === target.system ? 2 : 0) + (b.region === target.region ? 1 : 0)) - ((a.system === target.system ? 2 : 0) + (a.region === target.region ? 1 : 0)));
    const choices = [target, ...others.slice(0, 8).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);

    state.quizCurrent = { type: 'id3d', target, choices };
    state.selectedId = target.id;
    state.selectedZaName = null;
    state.dimOthers = true;
    state.isolateId = null;
    $('#rightDossier').hidden = true;
    $('#ctxBar').hidden = true;
    engine.setSystemVisible(target.system, true);
    focusStructure(target.id);
    refreshBodyVisuals();
  }

  function recordSrs(id, ok) {
    const intervals = [1, 3, 7, 14, 30];
    const cur = state.srs[id] || { box: 0, nextTs: 0 };
    const nextBox = ok ? Math.min(intervals.length - 1, cur.box + 1) : 0;
    state.srs[id] = { box: nextBox, nextTs: Date.now() + intervals[nextBox] * 86400000 };
    state.quizScore.total++;
    if (ok) state.quizScore.ok++;
    persist();
  }

  function renderQuizPanel(el) {
    if (!state.quizCurrent) pickNextQuestion();
    const q = state.quizCurrent;
    const acc = state.quizScore.total ? Math.round((state.quizScore.ok / state.quizScore.total) * 100) : 0;
    const mastered = Object.values(state.srs).filter(x => x.box >= 2).length;

    const header = `
      <div class="seg" style="width:100%;margin-bottom:8px">
        <button class="seg-btn ${state.quizMode === 'id3d' ? 'on' : ''}" data-qmode="id3d" style="flex:1" type="button">ชี้โครงสร้าง 3D</button>
        <button class="seg-btn ${state.quizMode === 'case' ? 'on' : ''}" data-qmode="case" style="flex:1" type="button">โจทย์คลินิก / NL (${window.ATLAS_CASE_QUIZ.length})</button>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:8px">
        <select id="qSysSel" class="dock-select" style="flex:1">
          <option value="all">ทุกระบบ (15)</option>
          ${window.ATLAS_SYSTEMS.map(s => `<option value="${s.id}" ${state.quizSysFilter === s.id ? 'selected' : ''}>${esc(s.th)}</option>`).join('')}
        </select>
        ${state.quizMode === 'id3d' ? `<label style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;white-space:nowrap"><input type="checkbox" id="qCoreChk" ${state.quizCoreOnly ? 'checked' : ''} /> หลักเท่านั้น</label>` : ''}
      </div>
      <div class="sim-metrics" style="margin-bottom:10px">
        <div class="sim-m"><small>คะแนนสะสม</small><b id="qScoreVal">${state.quizScore.ok}/${state.quizScore.total} (${acc}%)</b></div>
        <div class="sim-m"><small>จำได้แม่น (SRS)</small><b id="qMasterVal">${mastered} โครงสร้าง</b></div>
      </div>
    `;

    let bodyHtml = '';
    if (q.type === 'id3d') {
      const t = q.target, sys = window.ATLAS_SYS_MAP[t.system];
      bodyHtml = `
        <div class="card teal">
          <h4>โครงสร้างจริงที่ไฮไลต์สีเขียวบนโมเดล 3 มิติคือข้อใด?</h4>
          <p>หมวดระบบ: <b>${esc(sys.th)}</b> · คำใบ้: ${esc(t.location.slice(0, 74))}…</p>
        </div>
        ${q.choices.map((c, idx) => {
          const cleanEn = c.th.toLowerCase().includes(c.en.toLowerCase().split(' ')[0]) ? '' : ` <span style="color:var(--ink-3);font-size:11.5px">(${esc(c.en)})</span>`;
          return `<button class="quiz-choice" data-qans="${idx}" type="button"><b>${String.fromCharCode(65 + idx)}.</b> ${esc(c.th)}${cleanEn}</button>`;
        }).join('')}
        <div id="quizFeedback"></div>
      `;
    } else {
      const d = q.data;
      bodyHtml = `
        <div class="card"><h4>โจทย์คลินิก / เตรียมสอบ NL</h4><p style="color:var(--ink);font-size:13px">${esc(d.q)}</p></div>
        ${d.choices.map((c, idx) => `<button class="quiz-choice" data-qans="${idx}" type="button"><b>${String.fromCharCode(65 + idx)}.</b> ${esc(c)}</button>`).join('')}
        <div id="quizFeedback"></div>
      `;
    }

    el.innerHTML = header + bodyHtml + `
      <div style="display:flex;gap:6px;margin-top:8px">
        <button class="btn-sm primary" id="btnNextQ" style="flex:1" type="button">ข้อถัดไป →</button>
        <button class="btn-sm" id="btnFocusQ" type="button">ซูม 3D</button>
      </div>
    `;

    $$('[data-qmode]').forEach(b => b.onclick = () => { state.quizMode = b.dataset.qmode; pickNextQuestion(); renderDrawer(); });
    $('#qSysSel').onchange = e => { state.quizSysFilter = e.target.value; pickNextQuestion(); renderDrawer(); };
    if ($('#qCoreChk')) $('#qCoreChk').onchange = e => { state.quizCoreOnly = e.target.checked; pickNextQuestion(); renderDrawer(); };
    $('#btnNextQ').onclick = () => { pickNextQuestion(); renderDrawer(); };
    $('#btnFocusQ').onclick = () => { const sid = q.type === 'id3d' ? q.target.id : q.data.structureId; if (sid) focusStructure(sid); };

    $$('[data-qans]').forEach(btn => btn.onclick = () => {
      if (state.quizAnswered) return;
      state.quizAnswered = true;
      const idx = Number(btn.dataset.qans);
      const okIdx = q.type === 'id3d' ? q.choices.findIndex(c => c.id === q.target.id) : q.data.ans;
      const isOk = idx === okIdx;
      $$('[data-qans]').forEach((b, i) => {
        b.disabled = true;
        if (i === okIdx) b.classList.add('correct');
        else if (i === idx && !isOk) b.classList.add('wrong');
      });
      const targetId = q.type === 'id3d' ? q.target.id : q.data.structureId;
      recordSrs(targetId, isOk);
      const newAcc = state.quizScore.total ? Math.round((state.quizScore.ok / state.quizScore.total) * 100) : 0;
      const newMastered = Object.values(state.srs).filter(x => x.box >= 2).length;
      if ($('#qScoreVal')) $('#qScoreVal').textContent = `${state.quizScore.ok}/${state.quizScore.total} (${newAcc}%)`;
      if ($('#qMasterVal')) $('#qMasterVal').textContent = `${newMastered} โครงสร้าง`;

      const exp = q.type === 'id3d' ? `${q.target.th} (${q.target.en} · ${q.target.la}) — ${q.target.summary}` : q.data.exp;
      $('#quizFeedback').innerHTML = `
        <div class="card ${isOk ? 'teal' : 'crimson'}" style="margin-top:8px">
          <h4>${isOk ? '✓ ถูกต้อง! (บันทึกรอบทบทวน SRS แล้ว)' : '✕ ยังไม่ตรง — ทบทวนซ้ำพรุ่งนี้'}</h4>
          <p>${esc(exp)}</p>
          <button class="btn-sm" id="btnInspectAns" type="button">เปิดแฟ้มข้อมูลโครงสร้างนี้ →</button>
        </div>
      `;
      $('#btnInspectAns').onclick = () => { state.dimOthers = false; selectStructure(targetId, true); };
    });
  }

  function renderReferencePanel(el) {
    const f = window.ATLAS_FOUNDATIONS;
    el.innerHTML = `
      <div class="card teal"><h4>${esc(f.position.th)}</h4><p>${esc(f.position.desc)}</p></div>
      <div class="sec-lbl">ระนาบกายวิภาค 3 แกน (คลิกเพื่อลองตัดบน 3D)</div>
      ${f.planes.map(p => `<div class="card"><h4>${esc(p.th)} <button class="s-link" data-tryslice="${p.sliceKey}" type="button">ลองตัด 3D</button></h4><p>${esc(p.desc)}</p></div>`).join('')}
      <div class="sec-lbl">คำบอกทิศทางมาตรฐาน 6 คู่</div>
      <ul class="kv-list">${f.directions.map(d => `<li><strong>${esc(d.pair)} (${esc(d.th)})</strong>${esc(d.ex)}</li>`).join('')}</ul>
      <div class="sec-lbl">พจนานุกรมรากศัพท์กรีก–ละตินที่พบบ่อย</div>
      <ul class="kv-list">${f.roots.map(r => `<li><strong>${esc(r.root)} · ${esc(r.origin)} = ${esc(r.meaning)}</strong>ตัวอย่าง: ${esc(r.ex)}</li>`).join('')}</ul>
      <div class="sec-lbl">แหล่งที่มาและลิขสิทธิ์โมเดล 3 มิติ (Attribution)</div>
      <div class="card amber">
        <h4>Z-Anatomy &amp; BodyParts3D (2,827 โครงสร้างจริง)</h4>
        <p>• <b>Z-Anatomy</b> (Gauthier Kervyn &amp; Lluís Vinent) — CC BY-SA 4.0<br/>
           • <b>BodyParts3D</b> (DBCLS, Japan) — CC BY-SA 2.1 Japan<br/>
           • <b>Web Draco GLB Exports</b> (nqwrc/3d-anatomy) — CC BY-NC-SA 4.0<br/>
           • <b>Human Reference Atlas</b> (HuBMAP · Kristen Browne, Heidi Schlehlein) — CC BY 4.0: มดลูก ท่อนำไข่ รังไข่ เต้านม (ลดความละเอียดและจัดตำแหน่งใหม่ เต้านมซ้ายกลับด้านจากข้างขวา)<br/>
           • ชิ้นที่ลงท้าย <b>(schematic)</b> เช่น ช่องคลอดและอวัยวะเพศภายนอก เป็นแบบจำลองที่ปั้นตามตำรา<br/>
           • ใช้งานเพื่อการศึกษาเท่านั้น (Non-commercial educational use) ไม่ใช่เครื่องมือทางการแพทย์สำหรับวินิจฉัยหรือรักษาโรค</p>
      </div>
    `;
    $$('[data-tryslice]').forEach(b => b.onclick = () => {
      state.sliceAxis = b.dataset.tryslice;
      state.sliceNorm = b.dataset.tryslice === 'axial' ? 0.74 : 0.50;
      $('#sliceAxisSel').value = state.sliceAxis;
      $('#slicePosRange').value = Math.round(state.sliceNorm * 100);
      updateSlicePlane();
      toast(`เปิดระนาบตัด ${state.sliceAxis.toUpperCase()} บนโมเดล 3 มิติจริง`);
    });
  }

  /* ── 6. Dual Omnibox Search (114 Thai Dossiers + 2,827 Real Z-Anatomy Meshes) */
  const searchInput = $('#searchInput');
  const searchPop = $('#searchPop');

  function renderSearchPop(query) {
    const q = (query || '').trim().toLowerCase();
    let html = '';
    if (!q) {
      const quickIds = ['heart_left_ventricle','frontal_lobe','right_lung','liver','stomach','pancreas','right_kidney','urinary_bladder','spleen','trachea','diaphragm','aortic_arch'];
      const list = quickIds.map(id => window.ATLAS_STRUCT_MAP[id]).filter(Boolean);
      html = `<div class="sp-sec">อวัยวะแนะนำยอดนิยม</div>` + list.map(s => {
        const sys = window.ATLAS_SYS_MAP[s.system];
        return `<button class="sp-item" data-spick="${s.id}" type="button">
          <span class="sp-dot" style="background:${sys.color}"></span>
          <span class="sp-main"><b>${esc(s.th)}</b><span>${esc(s.en)} · <i>${esc(s.la)}</i></span></span>
          <span class="sp-tag">${esc(s.fma)}</span>
        </button>`;
      }).join('');
    } else {
      const dList = window.ATLAS_STRUCTURES.filter(s =>
        s.th.toLowerCase().includes(q) || s.en.toLowerCase().includes(q) || s.la.toLowerCase().includes(q) ||
        s.fma.toLowerCase().includes(q) || (s.actions && s.actions.some(a => a.toLowerCase().includes(q)))
      ).slice(0, 8);
      const zList = engine.searchAllZa(q, 10);

      if (dList.length) {
        html += `<div class="sp-sec">แฟ้มโครงสร้างหลัก (${dList.length})</div>` + dList.map(s => {
          const sys = window.ATLAS_SYS_MAP[s.system];
          return `<button class="sp-item" data-spick="${s.id}" type="button">
            <span class="sp-dot" style="background:${sys.color}"></span>
            <span class="sp-main"><b>${esc(s.th)}</b><span>${esc(s.en)} · <i>${esc(s.la)}</i></span></span>
            <span class="sp-tag">${esc(s.fma)}</span>
          </button>`;
        }).join('');
      }
      if (zList.length) {
        html += `<div class="sp-sec">ชิ้นส่วน 3 มิติละเอียด (Z-Anatomy · ${zList.length})</div>` + zList.map(p => {
          const sys = window.ATLAS_SYS_MAP[p.sys15];
          const cm = window.ATLAS_STRUCT_MAP[p.canonId];
          return `<button class="sp-item" data-spick="${p.canonId}" data-sza="${esc(p.zaName)}" type="button">
            <span class="sp-dot" style="background:${sys.color}"></span>
            <span class="sp-main"><b>${esc(p.zaName)}</b><span>${cm ? esc(cm.th) : esc(sys.th)}</span></span>
            <span class="sp-tag">3D</span>
          </button>`;
        }).join('');
      }
      if (!html) html = `<div style="padding:14px;text-align:center;font-size:12.5px;color:var(--ink-3)">ไม่พบโครงสร้างที่ตรงกับ "${esc(query)}"</div>`;
    }
    searchPop.innerHTML = html;
    searchPop.hidden = false;
    $$('[data-spick]').forEach(b => b.onclick = () => {
      searchPop.hidden = true;
      searchInput.blur();
      selectStructure(b.dataset.spick, true, b.dataset.sza || null);
    });
  }

  searchInput.addEventListener('focus', () => renderSearchPop(searchInput.value));
  searchInput.addEventListener('input', () => renderSearchPop(searchInput.value));
  document.addEventListener('click', e => { if (!$('#searchBox').contains(e.target)) searchPop.hidden = true; });

  /* ── 7. Modes, Sex, Pins, Hash & Controls ─────────────────────────────── */
  function setExperienceMode(mode) {
    state.mode = mode === 'citizen' ? 'citizen' : 'academic';
    $('#modeAcademic').classList.toggle('on', state.mode === 'academic');
    $('#modeCitizen').classList.toggle('on', state.mode === 'citizen');
    if (state.mode === 'citizen') {
      const vis = new Set(['skeletal','heart','respiratory','digestive','urinary','nervous','lymphatic']);
      window.ATLAS_SYSTEMS.forEach(s => engine.setSystemVisible(s.id, vis.has(s.id)));
      openLeftPanel('systems');
      toast('สลับเป็นโหมดประชาชน — อธิบาย 10 อวัยวะหลักด้วยภาษาเข้าใจง่าย');
    } else {
      state.dimOthers = false;
      renderDrawer();
      toast('สลับเป็นโหมดวิชาการ (Z-Anatomy 2,827 โครงสร้าง)');
    }
    if (state.selectedId) renderDossier();
    refreshBodyVisuals();
  }

  function setSex(sex) {
    state.sex = sex === 'female' ? 'female' : 'male';
    $('#sexMale').classList.toggle('on', state.sex === 'male');
    $('#sexFemale').classList.toggle('on', state.sex === 'female');
    engine.setSex(state.sex);
    refreshBodyVisuals();
    renderDrawer();
    if (state.compareOpen) renderScanCanvas();
    updateUrlHash();
  }

  function updatePinnedLabels() {
    const layer = $('#pinLayer');
    if (state.pinnedIds.size === 0) { if (layer.childElementCount) layer.innerHTML = ''; return; }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const keep = new Set();
    state.pinnedIds.forEach(id => {
      const meta = window.ATLAS_STRUCT_MAP[id];
      if (!meta) return;
      const { center } = engine.getWorldCenter(id);
      const v = center.clone().project(camera);
      if (v.z > 1) return;
      keep.add(id);
      let el = layer.querySelector(`[data-pin="${id}"]`);
      if (!el) {
        el = document.createElement('div');
        el.className = 'pin-tag';
        el.dataset.pin = id;
        el.innerHTML = `<span>${esc(meta.th)}</span><span class="pin-x" title="เอาหมุดออก">✕</span>`;
        el.onclick = ev => {
          if (ev.target.classList.contains('pin-x')) { state.pinnedIds.delete(id); el.remove(); updateCtxButtons(); }
          else selectStructure(id, true);
        };
        layer.appendChild(el);
      }
      el.style.left = ((v.x * 0.5 + 0.5) * w) + 'px';
      el.style.top = ((-v.y * 0.5 + 0.5) * h) + 'px';
    });
    Array.from(layer.children).forEach(ch => { if (!keep.has(ch.dataset.pin)) ch.remove(); });
  }

  function updateUrlHash() {
    const p = new URLSearchParams();
    if (state.selectedId) p.set('structure', state.selectedId);
    if (state.sex !== 'male') p.set('sex', state.sex);
    if (state.mode === 'citizen') p.set('view', 'citizen');
    if (state.lessonId) { p.set('lesson', state.lessonId); p.set('step', state.lessonStep); }
    const str = p.toString();
    history.replaceState(null, '', str ? '#' + str : location.pathname);
  }

  function restoreFromHash() {
    const raw = location.hash.replace(/^#/, '') || location.search.replace(/^\?/, '');
    if (!raw) return;
    const p = new URLSearchParams(raw);
    if (p.get('sex') === 'female') setSex('female');
    if (p.get('view') === 'citizen') setExperienceMode('citizen');
    if (p.get('lesson')) startLesson(p.get('lesson'), Number(p.get('step') || 0));
    else if (p.get('structure') && window.ATLAS_STRUCT_MAP[p.get('structure')]) selectStructure(p.get('structure'), true);
  }

  // Event Listeners
  $('#modeAcademic').onclick = () => setExperienceMode('academic');
  $('#modeCitizen').onclick = () => setExperienceMode('citizen');
  $('#sexMale').onclick = () => setSex('male');
  $('#sexFemale').onclick = () => setSex('female');
  $('#btnCompareSplit').onclick = () => toggleComparePane(!state.compareOpen);
  $('#btnCloseCompare').onclick = () => toggleComparePane(false);
  $('#btnTheme').onclick = () => applyTheme(state.theme === 'cyber' ? 'aurora' : 'cyber');
  $('#btnLang').onclick = () => {
    state.lang = state.lang === 'th' ? 'en' : 'th';
    $('#btnLang').textContent = state.lang.toUpperCase();
    try { localStorage.setItem('md-lang', state.lang); } catch (_) {}
    renderDrawer();
    if (state.selectedId) renderDossier();
    toast(state.lang === 'en' ? 'Switched labels to English' : 'สลับป้ายชื่อเป็นภาษาไทย');
  };
  $('#btnFullscreen').onclick = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  $('#brandReset').onclick = () => { clearSelection(); applyStandardView('fit'); };

  $$('#activityRail .rail-btn[data-panel]').forEach(btn => btn.onclick = () => {
    if (state.activePanel === btn.dataset.panel && !$('#workspace').classList.contains('drawer-closed')) {
      $('#workspace').classList.add('drawer-closed');
      btn.classList.remove('on');
      onResize();
    } else openLeftPanel(btn.dataset.panel);
  });
  $('#btnToggleDrawer').onclick = () => {
    const closed = $('#workspace').classList.toggle('drawer-closed');
    $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.toggle('on', !closed && b.dataset.panel === state.activePanel));
    onResize();
  };
  $('#btnCloseDrawerMobile').onclick = () => {
    $('#workspace').classList.add('drawer-closed');
    $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.remove('on'));
    onResize();
  };

  // Dual Radial Orbital System Nodes (9 quick interactive organ arcs)
  $$('#radialHud .r-node[data-rad-sys]').forEach(btn => btn.onclick = async () => {
    const ids = btn.dataset.radSys.split(',').map(x => x.trim()).filter(Boolean);
    const anyOn = ids.some(id => engine.systemGroups[id] && engine.systemGroups[id].visible);
    const nextOn = !anyOn;
    const loads = [];
    ids.forEach(id => {
      engine.setSystemVisible(id, nextOn);
      if (nextOn) loads.push(engine.ensureSystemLoaded(id));
    });
    if (loads.length) await Promise.all(loads);
    refreshBodyVisuals();
    if (!$('#workspace').classList.contains('drawer-closed') && state.activePanel === 'systems') renderDrawer();
    const lbl = btn.querySelector('.r-node-lbl b')?.textContent || '';
    toast(`${nextOn ? 'เปิด' : 'ซ่อน'}ระบบ${lbl}`);
  });

  // Right-Edge Curved Circular Glass Rail (#bioRightRail)
  $('#rrRadial')?.addEventListener('click', () => {
    state.radialOpen = !state.radialOpen;
    syncHudStatus();
    toast(state.radialOpen ? 'แสดงวงแหวนระบบร่างกาย' : 'ซ่อนวงแหวนระบบร่างกาย');
  });
  $('#rrZoomIn')?.addEventListener('click', () => {
    camCtrl.goalRadius = Math.max(0.06, camCtrl.goalRadius * 0.78);
    requestRender();
  });
  $('#rrZoomOut')?.addEventListener('click', () => {
    camCtrl.goalRadius = Math.min(4.5, camCtrl.goalRadius * 1.24);
    requestRender();
  });
  $('#rrFit')?.addEventListener('click', () => applyStandardView('fit'));
  $('#rrXray')?.addEventListener('click', () => {
    setRenderModeState(state.renderMode === 'xray' ? 'anatomical' : 'xray');
  });
  $('#rrSlice')?.addEventListener('click', () => {
    state.sliceAxis = state.sliceAxis === 'none' ? 'axial' : 'none';
    $('#sliceAxisSel').value = state.sliceAxis;
    if (state.sliceAxis !== 'none') state.scanPlane = state.sliceAxis;
    updateSlicePlane();
  });
  $('#rrSpin')?.addEventListener('click', () => $('#btnAutoSpin').click());
  $('#rrPng')?.addEventListener('click', () => $('#btnSnapshot').click());
  $('#bioRrailToggle')?.addEventListener('click', () => {
    const rr = $('#bioRightRail');
    const closed = rr.classList.toggle('closed');
    $('#bioRrailToggle').setAttribute('aria-expanded', closed ? 'false' : 'true');
  });

  // Bottom Glowing Curved Dome Console (#bioArcConsole)
  function setRenderModeState(mode) {
    state.renderMode = mode;
    $$('.dock-btn[data-render]').forEach(x => x.classList.toggle('on', x.dataset.render === mode));
    engine.setRenderMode(state.renderMode);
    refreshBodyVisuals();
  }
  function togglePulseState() {
    state.animatePulse = !state.animatePulse;
    syncHudStatus();
    requestRender();
  }

  $$('[data-cam]').forEach(b => b.onclick = () => applyStandardView(b.dataset.cam));
  $('#explodeRange').oninput = e => {
    state.explode = Number(e.target.value) / 100;
    if ($('#explodeVal')) $('#explodeVal').textContent = e.target.value + '%';
    engine.setExplode(state.explode);
    requestRender();
  };
  $('#pulseRange')?.addEventListener('input', e => {
    if (!state.animatePulse) state.animatePulse = true;
    setPulseHr(Number(e.target.value), true);
  });
  $$('[data-hr-preset]').forEach(b => b.onclick = () => {
    state.animatePulse = true;
    setPulseHr(Number(b.dataset.hrPreset), true);
  });

  // Interactive SVG Pulse Dome Dragging (Mouse & Touch)
  const arcHit = $('#bcSvg .tc-hit');
  if (arcHit) {
    let draggingArc = false;
    arcHit.addEventListener('pointerdown', e => {
      draggingArc = true;
      arcHit.setPointerCapture(e.pointerId);
      $('#bioArcConsole')?.classList.add('tc-drag');
      bcPickFromPointer(e);
    });
    arcHit.addEventListener('pointermove', e => { if (draggingArc) bcPickFromPointer(e); });
    const stopArcDrag = () => {
      if (!draggingArc) return;
      draggingArc = false;
      $('#bioArcConsole')?.classList.remove('tc-drag');
    };
    arcHit.addEventListener('pointerup', stopArcDrag);
    arcHit.addEventListener('pointercancel', stopArcDrag);
  }

  $('#bcLeftStat')?.addEventListener('click', () => { state.activeSim = 'cardiac'; openLeftPanel('physiology'); });
  $('#bcRightStat')?.addEventListener('click', () => { state.activeSim = 'respiratory'; openLeftPanel('physiology'); });
  $('#bcCenterBtn')?.addEventListener('click', togglePulseState);
  $('#bcPulseDot')?.addEventListener('click', () => {
    state.animatePulse = true;
    setPulseHr(72, true);
    toast('กลับสู่ชีพจรปกติ 72 BPM · หายใจ 14 ครั้ง/นาที');
  });
  $('#bcMiniPulse')?.addEventListener('click', togglePulseState);
  $('#bcModeTag')?.addEventListener('click', () => {
    const order = ['anatomical', 'xray', 'wireframe'];
    const next = order[(order.indexOf(state.renderMode) + 1) % order.length];
    setRenderModeState(next);
  });
  $('#bioArcToggle')?.addEventListener('click', () => {
    const open = $('#bioArcConsole').classList.toggle('open');
    $('#bioArcToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    requestAnimationFrame(() => { BC.w = 0; layoutBioArc(); });
  });
  $('#bioArcMin')?.addEventListener('click', () => {
    $('#bioArcConsole').classList.remove('open');
    $('#bioArcConsole').classList.add('minimized');
  });
  $('#bioArcExpand')?.addEventListener('click', () => {
    $('#bioArcConsole').classList.remove('minimized');
    requestAnimationFrame(() => { BC.w = 0; layoutBioArc(); });
  });

  // Pointer-Tracking Specular Glass Sheen on Frosted Drawer & Dossier
  ['#leftDrawer', '#rightDossier'].forEach(sel => {
    const box = $(sel);
    const spot = box?.querySelector(':scope > .glass-spot');
    if (!box || !spot) return;
    let rect = null;
    box.addEventListener('pointerenter', () => { rect = box.getBoundingClientRect(); }, { passive: true });
    window.addEventListener('resize', () => { rect = null; });
    box.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if (!rect) rect = box.getBoundingClientRect();
      spot.style.setProperty('--mx', Math.round(e.clientX - rect.left) + 'px');
      spot.style.setProperty('--my', Math.round(e.clientY - rect.top) + 'px');
    }, { passive: true });
  });

  $('#sliceAxisSel').onchange = e => {
    state.sliceAxis = e.target.value;
    if (state.sliceAxis !== 'none') { state.scanPlane = state.sliceAxis; if (state.compareOpen) syncCompareControls(); }
    updateSlicePlane();
  };
  $('#slicePosRange').oninput = e => {
    state.sliceNorm = Number(e.target.value) / 100;
    if (state.compareOpen) syncCompareControls();
    updateSlicePlane();
  };
  $('#btnSliceFlip').onclick = () => { state.sliceFlip = !state.sliceFlip; updateSlicePlane(); };
  $$('.dock-btn[data-render]').forEach(b => b.onclick = () => setRenderModeState(b.dataset.render));
  $('#btnAnimPulse').onclick = togglePulseState;
  $('#btnCapillaries')?.addEventListener('click', () => {
    state.showCapillaries = !state.showCapillaries;
    engine.setCapillariesVisible(state.showCapillaries);
    refreshBodyVisuals();
    toast(state.showCapillaries ? 'แสดงข่ายหลอดเลือดแดงฝอย 6 เขตสำคัญ' : 'ซ่อนข่ายหลอดเลือดแดงฝอย');
  });
  $('#btnCapFine')?.addEventListener('click', () => {
    state.showCapFine = !state.showCapFine;
    engine.setFineCapillariesVisible(state.showCapFine);
    $('#btnCapFine').classList.toggle('on', state.showCapFine);
    refreshBodyVisuals();
    toast(state.showCapFine ? 'แสดงเส้นเลือดฝอยทั่วตัว (แบบจำลอง ขยายใหญ่กว่าจริง)' : 'ซ่อนเส้นเลือดฝอยทั่วตัว');
  });
  $('#btnFatSub')?.addEventListener('click', () => setFat('sub', !state.showFatSub));
  $('#btnFatOrgan')?.addEventListener('click', () => setFat('organ', !state.showFatOrgan));
  $('#btnAutoSpin').onclick = () => {
    state.autoSpin = !state.autoSpin;
    syncHudStatus();
    requestRender();
  };
  $('#btnUnhideAll').onclick = () => {
    Object.values(engine.canonGroups).forEach(g => { g.hidden = false; g.faded = false; });
    engine.zaParts.forEach(p => { p.hidden = false; p.faded = false; });
    state.isolateId = null; state.dimOthers = false;
    refreshBodyVisuals(); updateCtxButtons();
    toast('คืนโครงสร้างทั้งหมดที่ซ่อนไว้แล้ว');
  };
  $('#btnSnapshot').onclick = () => {
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.download = `bio-atlas-3d-${state.selectedId || state.sex}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    toast('บันทึกภาพหน้าจอ PNG เรียบร้อย');
  };
  $('#btnShareLink').onclick = () => {
    updateUrlHash();
    navigator.clipboard?.writeText(location.href).then(() => toast('คัดลอกลิงก์มุมมองนี้แล้ว'));
  };

  $$('#ctxBar button[data-ctx]').forEach(b => b.onclick = () => {
    const id = state.selectedId;
    if (!id) return;
    const cg = engine.canonGroups[id];
    const k = b.dataset.ctx;
    if (k === 'focus') focusStructure(id, state.selectedZaName);
    else if (k === 'isolate') state.isolateId = state.isolateId === id ? null : id;
    else if (k === 'dim') state.dimOthers = !state.dimOthers;
    else if (k === 'fade' && cg) cg.faded = !cg.faded;
    else if (k === 'hide' && cg) {
      if (state.selectedZaName && engine.zaByName.has(state.selectedZaName)) {
        engine.zaByName.get(state.selectedZaName).hidden = true;
        toast(`ซ่อน ${state.selectedZaName} ชั่วคราว`);
      } else {
        cg.hidden = true;
        toast(`ซ่อน ${cg.meta.th} ชั่วคราว`);
      }
    } else if (k === 'pin') {
      if (state.pinnedIds.has(id)) state.pinnedIds.delete(id);
      else state.pinnedIds.add(id);
    } else if (k === 'scan') {
      const { center } = engine.getWorldCenter(id, state.selectedZaName);
      state.scanPlane = 'axial'; state.sliceAxis = 'axial';
      state.sliceNorm = Math.max(0.05, Math.min(0.98, (center.y - 0.12) / 1.60));
      $('#sliceAxisSel').value = 'axial'; $('#slicePosRange').value = Math.round(state.sliceNorm * 100);
      toggleComparePane(true); syncCompareControls(); updateSlicePlane();
    } else if (k === 'clear') { clearSelection(); return; }
    updateCtxButtons(); refreshBodyVisuals();
  });

  $$('#dosTabs button').forEach(b => b.onclick = () => { state.dossierTab = b.dataset.dtab; renderDossier(); });
  $('#btnCloseDossier').onclick = () => clearSelection();
  $('#btnExpandDossier').onclick = () => { $('#rightDossier').classList.toggle('wide'); onResize(); };
  $('#btnSpeak').onclick = () => {
    const meta = window.ATLAS_STRUCT_MAP[state.selectedId];
    if (!meta || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(state.lang === 'en' ? `${state.selectedZaName || meta.en}. ${meta.la}` : meta.th);
    u.lang = state.lang === 'en' ? 'en-US' : 'th-TH';
    window.speechSynthesis.speak(u);
  };

  $('#lhClose').onclick = () => closeLesson();
  $('#lhPrev').onclick = () => startLesson(state.lessonId, state.lessonStep - 1);
  $('#lhNext').onclick = () => {
    const les = window.ATLAS_LESSONS.find(l => l.id === state.lessonId);
    if (!les) return;
    if (state.lessonStep >= les.steps.length - 1) { toast(`จบบทเรียน "${les.th}" เรียบร้อย!`); closeLesson(); }
    else startLesson(state.lessonId, state.lessonStep + 1);
  };

  $$('.compare-pane [data-mod]').forEach(b => b.onclick = () => {
    state.scanModality = b.dataset.mod;
    state.scanWindow = state.scanModality === 'ct' ? 'soft' : 't1';
    syncCompareControls(); renderScanCanvas();
  });
  $$('.compare-pane [data-plane]').forEach(b => b.onclick = () => {
    state.scanPlane = b.dataset.plane; state.sliceAxis = state.scanPlane;
    $('#sliceAxisSel').value = state.sliceAxis; syncCompareControls(); updateSlicePlane();
  });
  $('#cpWindowSel').onchange = e => { state.scanWindow = e.target.value; syncCompareControls(); renderScanCanvas(); };
  $('#cpLabelsChk').onchange = e => { state.scanLabels = e.target.checked; renderScanCanvas(); };
  $('#cpLevelRange').oninput = e => {
    state.sliceNorm = Number(e.target.value) / 100; $('#slicePosRange').value = e.target.value;
    syncCompareControls(); updateSlicePlane();
  };
  $$('.cp-presets button').forEach(b => b.onclick = () => {
    state.scanPlane = 'axial'; state.sliceAxis = 'axial';
    state.sliceNorm = Number(b.dataset.presetLvl) / 100;
    $('#sliceAxisSel').value = 'axial'; $('#slicePosRange').value = b.dataset.presetLvl;
    syncCompareControls(); updateSlicePlane();
  });
  $('#scanCanvas').addEventListener('click', e => {
    const rect = e.target.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (e.target.width / rect.width);
    const y = (e.clientY - rect.top) * (e.target.height / rect.height);
    let best = null, bestD = 38;
    (state.scanPins || []).forEach(p => { const d = Math.hypot(p.x - x, p.y - y); if (d < bestD) { bestD = d; best = p; } });
    if (best) selectStructure(best.id, true);
  });

  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
      if (e.key === 'Escape') { e.target.blur(); searchPop.hidden = true; }
      return;
    }
    if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); searchInput.focus(); }
    else if (e.key === 'Escape') clearSelection();
    else if (e.key === ' ') { e.preventDefault(); togglePulseState(); }
    else if (e.key.toLowerCase() === 'r') applyStandardView('fit');
    else if (e.key.toLowerCase() === 'f') $('#btnFullscreen').click();
    else if (['1','2','3','4','5','6'].includes(e.key)) {
      openLeftPanel(['systems','lessons','physiology','imaging','quiz','reference'][Number(e.key) - 1]);
    }
  });

  /* ResizeObserver & Smart On-Demand Render Loop (0% GPU Idle, 60fps Active!) */
  function onResize() {
    const vp = $('#viewport3d');
    const w = Math.max(100, vp.clientWidth), h = Math.max(100, vp.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.set(
      camCtrl.target.x + camCtrl.radius * Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta),
      camCtrl.target.y + camCtrl.radius * Math.cos(camCtrl.phi),
      camCtrl.target.z + camCtrl.radius * Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta)
    );
    camera.lookAt(camCtrl.target);
    renderer.render(scene, camera);
    layoutBioArc();
    requestRender();
  }
  window.addEventListener('resize', onResize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => onResize()).observe($('#viewport3d'));
    if ($('#bioArcBox')) new ResizeObserver(() => { BC.w = 0; layoutBioArc(); }).observe($('#bioArcBox'));
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { BC.w = 0; layoutBioArc(); });
  }

  let lastTs = performance.now();
  let lastAnimRender = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
    lastTs = now;

    if (state.autoSpin) { camCtrl.goalTheta += dt * 0.40; needsRender = true; }

    const camMoving =
      Math.abs(camCtrl.goalTheta - camCtrl.theta) > 0.0004 ||
      Math.abs(camCtrl.goalPhi - camCtrl.phi) > 0.0004 ||
      Math.abs(camCtrl.goalRadius - camCtrl.radius) > 0.0008 ||
      camCtrl.goalTarget.distanceToSquared(camCtrl.target) > 1e-7;

    if (camMoving) {
      const k = 1 - Math.exp(-dt * 10.0);
      camCtrl.theta += (camCtrl.goalTheta - camCtrl.theta) * k;
      camCtrl.phi += (camCtrl.goalPhi - camCtrl.phi) * k;
      camCtrl.radius += (camCtrl.goalRadius - camCtrl.radius) * k;
      camCtrl.target.lerp(camCtrl.goalTarget, k);
      needsRender = true;
    }

    // Throttle continuous physiological heartbeat/breathing animation to crisp 25fps so UI/compositor stays ultra-snappy!
    if (state.animatePulse && (now - lastAnimRender >= 40)) {
      engine.updateAnimation((now - lastAnimRender) / 1000, {
        animate: true,
        hr: state.simValues.cardiac.hr,
        rr: state.simValues.respiratory.rr,
        vt: state.simValues.respiratory.vt
      });
      lastAnimRender = now;
      needsRender = true;
    }

    if (needsRender) {
      needsRender = false;
      camera.position.set(
        camCtrl.target.x + camCtrl.radius * Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta),
        camCtrl.target.y + camCtrl.radius * Math.cos(camCtrl.phi),
        camCtrl.target.z + camCtrl.radius * Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta)
      );
      camera.lookAt(camCtrl.target);
      renderer.render(scene, camera);
      updatePinnedLabels();
    }

    // Live 2D Physiology Simulator Canvas (lightweight 2D canvas, runs smoothly whenever open!)
    if (state.activePanel === 'physiology' && simCanvasRef && document.body.contains(simCanvasRef)) {
      const cfg = window.ImagingAndSim.SIM_CONFIGS[state.activeSim];
      if (cfg) cfg.draw(simCanvasRef.getContext('2d'), simCanvasRef.width, simCanvasRef.height, state.simValues[cfg.id], now / 1000);
    }
  }

  applyTheme(state.theme);
  renderDrawer();
  refreshBodyVisuals();
  onResize();
  requestAnimationFrame(() => { BC.w = 0; layoutBioArc(); });
  restoreFromHash();
  requestAnimationFrame(animate);
}

boot().catch(err => {
  console.error('[Bio-Atlas] Fatal boot error:', err);
  const ml = $('#mlText');
  if (ml) ml.textContent = 'เกิดข้อผิดพลาดในการโหลดโมเดล 3 มิติ: ' + (err && err.message || err);
});
