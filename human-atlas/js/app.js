/* ═══════════════════════════════════════════════════════════════════════════
   app.js — Bio-Atlas 3D Main Controller (Realistic Z-Anatomy 2,827-Mesh Edition)
   ผสาน Z-Anatomy High-Res PBR GLB Engine (2,827 โครงสร้าง) · แฟ้มคลินิกไทย 114 โครงสร้าง ·
   15 ระบบ · 12 บทเรียนเชื่อมโยง · 5 Simulator สรีรวิทยาเรียลไทม์ ·
   CT/MRI ซิงก์ 3 มิติ · แบบทดสอบ SRS 3D/NL · โหมดวิชาการและประชาชน
   ═══════════════════════════════════════════════════════════════════════════ */

import { createRealisticStudio } from './realistic-engine.js?v=20261223_v24';
import { touchOrbit } from './touch-orbit.js?v=20261224_v1';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const phone = () => !!window.bioPhone?.on; // js/mobile.js is running the phone layout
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
  showBloodFlow: true,
  stethoOn: false,
  stethoValve: 'mitral',
  stethoBreath: true,
  stethoVol: 0.75,
  dissectMode: false,
  dissectStack: [],
  spreadOn: false,
  spreadId: 'respiratory',
  spreadProgress: 0,
  spreadPlaying: true,
  spreadSavedHr: 72,
  showCapillaries: true,
  headlampOn: true,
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

  // On a phone the whole body stands a little further back and lower, so the head clears the status pill
  function overviewCam(pos, tgt) {
    if (phone()) {
      pos = pos.map((v, i) => tgt[i] + (v - tgt[i]) * 1.1 + (i === 1 ? 0.06 : 0));
      tgt = [tgt[0], tgt[1] + 0.06, tgt[2]];
    }
    setCameraPreset(pos, tgt);
  }

  function applyStandardView(name) {
    state.autoSpin = false;
    state.zoomedKey = null;
    state.preZoomCam = null;
    $('#btnAutoSpin')?.classList.remove('on');
    $('#rrSpin')?.classList.remove('on');
    if (name === 'front') overviewCam([0, 0.76, 3.44], [0, 0.72, 0]);
    else if (name === 'back') overviewCam([0, 0.76, -3.44], [0, 0.72, 0]);
    else if (name === 'side') overviewCam([3.28, 0.76, 0.1], [0, 0.72, 0]);
    else if (name === 'top') overviewCam([0, 3.35, 0.35], [0, 0.92, 0]);
    else overviewCam([0.46, 0.78, 3.42], [0, 0.72, 0]);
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
      overviewCam([0.46, 0.78, 3.42], [0, 0.72, 0]);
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
    const narrow = phone() ? Math.min(1, camera.aspect) : 1; // a phone stage cuts the sides first
    const dist = Math.max(0.15, Math.min(0.98 / narrow, (effRadius / (tanHalf * narrow)) * 1.48));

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

  function orbitBy(dx, dy) {
    camCtrl.goalTheta -= dx * 0.0075;
    camCtrl.goalPhi = Math.max(0.10, Math.min(Math.PI - 0.10, camCtrl.goalPhi - dy * 0.0065));
    requestRender();
  }
  function panBy(dx, dy) {
    const panScale = camCtrl.radius * 0.0014;
    const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0);
    const up = new T.Vector3().setFromMatrixColumn(camera.matrix, 1);
    camCtrl.goalTarget.addScaledVector(right, -dx * panScale);
    camCtrl.goalTarget.addScaledVector(up, dy * panScale);
    requestRender();
  }
  function dollyBy(factor) {
    camCtrl.goalRadius = Math.max(0.06, Math.min(4.5, camCtrl.goalRadius * factor));
    requestRender();
  }
  function stopAutoSpin() {
    state.autoSpin = false;
    $('#btnAutoSpin')?.classList.remove('on');
    $('#rrSpin')?.classList.remove('on');
  }
  function pickOrPeelAt(clientX, clientY) {
    const hit = pickAt(clientX, clientY);
    if (!hit) return;
    if (state.dissectMode) {
      peelPart(hit);
      return;
    }
    const hitKey = hit.zaName || hit.canonId;
    if (state.zoomedKey && state.zoomedKey === hitKey) {
      zoomOutToOverview();
    } else {
      savePreZoomCam();
      state.zoomedKey = hitKey;
      selectStructure(hit.canonId, true, hit.zaName, hit.point);
    }
  }

  touchOrbit($('#viewport3d'), canvas, {
    start() { stopAutoSpin(); $('#hoverTip').hidden = true; },
    rotate: orbitBy, pan: panBy, zoom: dollyBy, tap: pickOrPeelAt
  });

  let hoverThrottle = 0;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    camCtrl.dragging = true;
    camCtrl.panning = (e.button === 2 || e.shiftKey);
    camCtrl.moved = 0;
    camCtrl.lx = e.clientX;
    camCtrl.ly = e.clientY;
    stopAutoSpin();
  });

  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    if (camCtrl.dragging) {
      const dx = e.clientX - camCtrl.lx;
      const dy = e.clientY - camCtrl.ly;
      camCtrl.moved += Math.hypot(dx, dy);
      camCtrl.lx = e.clientX;
      camCtrl.ly = e.clientY;
      if (camCtrl.panning) panBy(dx, dy);
      else orbitBy(dx, dy);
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
      $('#htDot').style.background = state.dissectMode ? '#fb7185' : sys.color;
      $('#htTh').textContent = state.dissectMode
        ? `✂️ ลอกออก: ${state.lang === 'en' ? hit.zaName : meta.th}`
        : (state.lang === 'en' ? hit.zaName : `${meta.th}`);
      $('#htEn').textContent = state.dissectMode
        ? `${hit.zaName} · คลิกเพื่อลอกชิ้นนี้ออก`
        : `${hit.zaName} · ${isZoomedSame ? 'คลิกซ้ำเพื่อซูมออก' : 'คลิกเพื่อซูมดูใกล้'}`;
      tip.style.left = Math.min(rect.width - 260, e.clientX - rect.left + 16) + 'px';
      tip.style.top = Math.max(8, e.clientY - rect.top - 44) + 'px';
      tip.hidden = false;
      canvas.style.cursor = state.dissectMode ? 'crosshair' : (isZoomedSame ? 'zoom-out' : 'zoom-in');
    } else {
      tip.hidden = true;
      canvas.style.cursor = state.dissectMode ? 'crosshair' : 'grab';
    }
  });

  canvas.addEventListener('pointerup', e => {
    const wasClick = camCtrl.moved < 6;
    camCtrl.dragging = false;
    if (wasClick && e.button === 0) pickOrPeelAt(e.clientX, e.clientY);
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    dollyBy(e.deltaY > 0 ? 1.11 : 0.90);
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

  /* The BPM readout and ECG wave glide to a new rate instead of jumping */
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bpm = { shown: state.simValues.cardiac.hr, target: state.simValues.cardiac.hr, raf: 0 };
  function glideBpm(hr) {
    const snap = calm.matches || document.hidden || !state.animatePulse || $('#bioArcConsole')?.classList.contains('tc-drag');
    if (!snap && hr === bpm.target) return;
    cancelAnimationFrame(bpm.raf);
    bpm.raf = 0;
    bpm.target = hr;
    if (snap || Math.abs(hr - bpm.shown) < 2) { bpm.shown = hr; return; }
    const from = bpm.shown, t0 = performance.now();
    const step = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / 650));
      bpm.shown = k < 1 ? from + (hr - from) * (1 - Math.pow(1 - k, 3)) : hr;
      bpm.raf = k < 1 ? requestAnimationFrame(step) : 0;
      if (state.animatePulse) $('#bcMainVal').textContent = `${Math.round(bpm.shown)} BPM`;
    };
    bpm.raf = requestAnimationFrame(step);
  }

  let ringKey = '';
  function syncPulseTint(bioSt) {
    const key = `${bioSt}|${state.theme}|${calm.matches}`;
    if (key === ringKey) return;
    ringKey = key;
    const rgb = getComputedStyle(document.documentElement).getPropertyValue('--hud-rgb').trim();
    engine.setPulseTint(bioSt === 'live' ? null : `rgb(${rgb})`, bioSt === 'pause' || !state.animatePulse || calm.matches);
  }

  function syncSegThumbs() {
    $$('.seg-slide').forEach(seg => {
      const thumb = seg.querySelector('.seg-thumb'), on = seg.querySelector('.dock-btn.on');
      if (!on || !on.offsetWidth) { thumb.style.opacity = '0'; return; }
      thumb.style.width = on.offsetWidth + 'px';
      thumb.style.height = on.offsetHeight + 'px';
      thumb.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
      thumb.style.opacity = '1';
      if (!thumb.classList.contains('ready')) requestAnimationFrame(() => thumb.classList.add('ready'));
    });
  }

  function syncExplodeUi() {
    const pct = Math.round(state.explode * 100);
    $('#explodeRange').value = String(pct);
    $('#explodeVal').textContent = $('#exBubble').textContent = pct + '%';
    $('.ex-track').style.setProperty('--ex', String(state.explode));
  }

  function applyDockLang() {
    $$('[data-en]').forEach(el => {
      if (el.dataset.th === undefined) el.dataset.th = el.textContent;
      el.textContent = state.lang === 'en' ? el.dataset.en : el.dataset.th;
    });
    syncSegThumbs();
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
    syncPulseTint(bioSt);
    glideBpm(hr);

    const con = $('#bioArcConsole');
    if (con) {
      con.classList.toggle('is-live', state.animatePulse);
      con.classList.toggle('st-pause', !state.animatePulse);
      con.style.setProperty('--beat-dur', (60 / hr).toFixed(2) + 's');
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
        mainVal.style.transform = '';
        $('#tcBeat').style.opacity = '0';
        mainSub.textContent = `${hr} BPM · คลิกเพื่อเริ่มเต้นต่อ`;
      } else {
        mainVal.textContent = `${Math.round(bpm.shown)} BPM`;
        mainSub.textContent = phone() ? zone.th : `${zone.th} · หายใจ ${rr}/นาที`;
      }
    }
    if (miniTxt) {
      miniTxt.textContent = state.animatePulse ? `${hr} BPM · ${zone.short}` : `พักชีพจร (${hr} BPM)`;
    }

    $('#bcPulseDot')?.classList.toggle('on', state.animatePulse && hr === 72);
    $('#bcMiniPulse')?.classList.toggle('on', state.animatePulse);
    $('#btnAnimPulse')?.classList.toggle('on', state.animatePulse);
    $('#btnBloodFlow')?.classList.toggle('on', state.showBloodFlow);
    $('#rrBloodFlow')?.classList.toggle('on', state.showBloodFlow);
    $('#btnStetho')?.classList.toggle('on', state.stethoOn);
    $('#rrStetho')?.classList.toggle('on', state.stethoOn);
    $('#btnDissect')?.classList.toggle('on', state.dissectMode);
    $('#rrDissect')?.classList.toggle('on', state.dissectMode);
    $('#btnSpread')?.classList.toggle('on', state.spreadOn);
    $('#rrSpread')?.classList.toggle('on', state.spreadOn);
    $('#viewport3d')?.classList.toggle('dissect-active', state.dissectMode);
    if ($('#stBpmLbl')) $('#stBpmLbl').textContent = `${hr} BPM`;
    $('#btnCapillaries')?.classList.toggle('on', state.showCapillaries);
    $('#btnHeadlamp')?.classList.toggle('on', state.headlampOn);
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
    syncSegThumbs();
  }

  function syncRadialHud() {
    $$('#radialHud .r-node[data-rad-sys]').forEach(btn => {
      const ids = btn.dataset.radSys.split(',').map(x => x.trim()).filter(Boolean);
      const anyOn = ids.some(id => engine.systemGroups[id] && engine.systemGroups[id].visible);
      btn.classList.toggle('on', anyOn);
      btn.setAttribute('aria-pressed', anyOn ? 'true' : 'false');
    });
  }

  /* Pulse line: one smooth arc, and every heartbeat sends a single P-QRS-T wave along it from left to right */
  const BEAT_SHAPE = [[-33, 0.13, 6], [-7, -0.12, 2.4], [0, 1, 3], [7.5, -0.28, 2.8], [41, 0.25, 10]]; // P Q R S T: [px from R, height, width]
  const beat = { pos: 0, amp: 0, u: 0, key: '' }; // pos 0 = R peak on the crest, ±0.5 = halfway between two beats
  function beatHeight(x) {
    let y = 0;
    for (const [c, h, w] of BEAT_SHAPE) y += h * Math.exp(-((x - c) ** 2) / (2 * w * w));
    return y;
  }
  // 1 over the crest, 0 at the shoulders: waves rise out of the line and melt back into it before the line bends down
  function beatFade(s) {
    const p = bcAt(s), v = Math.max(0, Math.min(1, (0.8 - Math.hypot(p.x - BC.cx, p.y - BC.top) / BC.reach) / 0.45));
    return v * v * (3 - 2 * v);
  }
  // The arc from s0 to s1 with its waves. Points are counted from the R peak, so a moving wave keeps its shape:
  // one every 2px along a wave, one every 8px where the line is plain
  function pulsePath(s0, s1, R, gap) {
    let wave = null, size = 0;
    const at = (s, j = 0) => {
      const n = Math.round((s - R) / gap), peak = R + gap * n; // R peak of the nearest wave
      if (n !== wave) { wave = n; size = beat.amp * BC.amp * beatFade(peak); }
      const x = (s - peak) / BC.unit, h = size && Math.abs(x - 10) < 62 ? size * beatHeight(x) : 0;
      if (!h && j % 4) return null;
      const p = bcAt(s);
      return [p.x + p.nx * h, p.y + p.ny * h];
    };
    let a = at(s0), d = `M${a[0].toFixed(2)} ${a[1].toFixed(2)}`;
    const to = (b, end) => { // the points steer the curve and the midpoints lie on it, so there are no corners
      const e = end ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      d += `Q${a[0].toFixed(2)} ${a[1].toFixed(2)} ${e[0].toFixed(2)} ${e[1].toFixed(2)}`;
      a = b;
    };
    for (let j = Math.floor((s0 - R) / 2) + 1; R + j * 2 < s1; j++) {
      const p = at(R + j * 2, j);
      if (p) to(p);
    }
    to(at(s1), true);
    return d;
  }
  function drawPulseLine() {
    const mid = BC.S / 2, gap = BC.speed * 60 / bpm.shown, off = beat.pos - Math.round(beat.pos), R = mid + off * gap;
    const svg = $('#bcSvg'), d = pulsePath(0, BC.S, R, gap);
    svg.querySelector('.tc-track').setAttribute('d', d);
    // crest → orb, only while the rate is away from 72
    const ends = [mid, mid + beat.u * BC.sr].sort((p, q) => p - q);
    svg.querySelector('.tc-fill').setAttribute('d', Math.abs(beat.u) > 0.01 ? pulsePath(...ends, R, gap) : '');
    // light on the wave nearest the crest
    const lit = svg.querySelector('.tc-lit'), level = beat.amp * beatFade(R) * Math.min(1, (0.5 - Math.abs(off)) / 0.12);
    lit.style.opacity = level.toFixed(3);
    if (level < 0.004) return;
    const c = bcAt(R), g = $('#bcLitGrad');
    g.setAttribute('cx', c.x.toFixed(1));
    g.setAttribute('cy', c.y.toFixed(1));
    for (const p of lit.children) p.setAttribute('d', d);
  }
  function stepPulseLine(dt) {
    if (!BC.w) return;
    const on = state.animatePulse && !calm.matches;
    const u = hrToNorm(state.simValues.cardiac.hr), near = r => 1 - Math.exp(-dt * r);
    beat.pos = (beat.pos + dt * bpm.shown / 60) % 1;
    beat.amp += ((on ? 1 : 0) - beat.amp) * near(8);
    beat.u += (u - beat.u) * ($('#bioArcConsole').classList.contains('tc-drag') ? 1 : near(16));
    if (!on && beat.amp < 0.01) beat.amp = 0;
    if (Math.abs(u - beat.u) < 0.002) beat.u = u;
    const key = beat.amp ? '' : `${BC.w}|${BC.h}|${beat.u}`; // at rest, redraw only when the size or the orb changes
    if (key && key === beat.key) return;
    beat.key = key;
    drawPulseLine();
  }

  /* The arc itself: the upper half of an ellipse, measured by length from the left leg */
  const BC_OFFSET = !!(window.CSS && CSS.supports && CSS.supports('offset-path', 'path("M0 0L1 1")'));
  const BC = { w: 0, h: 0, k: 0, P: null, S: 0, cx: 0, top: 0, fy: 0, a: 0, b: 0, s0: 0, sr: 0, angMin: -1, angMax: 1, reach: 1, unit: 1, amp: 0, speed: 0 };
  function bcAt(s) { // point on the arc at length s + the normal, which points out of the dome
    const P = BC.P;
    let lo = 0, hi = P.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < s) lo = m; else hi = m; }
    const A = P[lo], B = P[hi], f = Math.max(0, Math.min(1, (s - A.s) / ((B.s - A.s) || 1)));
    const nx = A.nx + (B.nx - A.nx) * f, ny = A.ny + (B.ny - A.ny) * f, l = Math.hypot(nx, ny) || 1;
    return { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f, nx: nx / l, ny: ny / l };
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
    const top = k / 2 + 16; // extra 14px headroom for the R peak above the crest
    const cx = w / 2, fy = foot.offsetTop + foot.offsetHeight / 2;
    const a = Math.max(64, cx - side + 6), b = Math.max(24, fy - top);
    Object.assign(BC, { cx, fy, a, b });
    const N = 160, P = [];
    for (let i = 0, s = 0; i <= N; i++) {
      const t = -Math.PI / 2 + Math.PI * i / N;
      const x = cx + a * Math.sin(t), y = fy - b * Math.cos(t);
      if (i) s += Math.hypot(x - P[i - 1].x, y - P[i - 1].y);
      P.push({ x, y, s });
    }
    P.forEach((p, i) => {
      const q = P[Math.max(0, i - 1)], r = P[Math.min(N, i + 1)], l = Math.hypot(r.x - q.x, r.y - q.y) || 1;
      p.nx = (r.y - q.y) / l;
      p.ny = (q.x - r.x) / l;
    });
    const S = P[N].s, mid = S / 2;
    const unit = Math.max(0.6, Math.min(1, S / 380)); // smaller waves on a narrow dome
    // The line fades to nothing at `reach` px from the crest: at the feet, or on a phone (dome narrower than its text) before the text
    const drop = a < 130 ? 28 : b, reach = Math.hypot(a * Math.sqrt(1 - (1 - drop / b) ** 2), drop);
    Object.assign(BC, { P, S, top, reach, unit, amp: 21 * unit, speed: S / 0.95 });

    const yLim = head.offsetTop + parseFloat(hs.paddingTop) + 6;
    let i = 0;
    while (i < N / 2 && P[i].y > yLim) i++;
    const sr = Math.max(64, mid - P[i].s);
    BC.s0 = mid - sr; BC.sr = sr;
    const pLeft = bcAt(mid - sr), pRight = bcAt(mid + sr);
    BC.angMin = Math.atan2((pLeft.x - cx) / a, (fy - pLeft.y) / b);
    BC.angMax = Math.atan2((pRight.x - cx) / a, (fy - pRight.y) / b);

    const range = bcPath(mid - sr, mid + sr);
    const svg = $('#bcSvg');
    svg.querySelector('.tc-hit')?.setAttribute('d', bcPath(Math.max(0, mid - sr - 16), Math.min(S, mid + sr + 16)));
    for (const [id, attr, v] of [['#bcGrad', 'cx', cx], ['#bcGrad', 'cy', top], ['#bcGrad', 'r', reach], ['#bcLitGrad', 'r', 60 * unit]]) {
      $(id).setAttribute(attr, v.toFixed(1));
    }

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
    drawPulseLine();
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
    let hl = getLessonHighlights();
    let hlColor = '#f59e0b';
    if (!hl.length && state.spreadOn) {
      const sc = DISEASE_SPREADS[state.spreadId];
      if (sc) {
        hl = getSpreadOrgans(sc, state.spreadProgress);
        hlColor = sc.color;
      }
    }
    const softFocusZoom = !!(state.zoomedKey && state.selectedZaName && !state.lessonId);
    engine.applyVisuals(state.selectedId, state.selectedZaName, state.hoveredZaName, hl, state.dimOthers, state.isolateId, softFocusZoom, hlColor);
    const anyHidden = Object.values(engine.canonGroups).some(g => g.hidden) || engine.zaParts.some(p => p.hidden);
    $('#btnUnhideAll').hidden = !anyHidden && !state.isolateId;
    const st = engine.getStats();
    $('#metaStats').textContent = `${state.sex === 'female' ? '♀ หญิง' : '♂ ชาย'} · ${st.onSys}/15 ระบบ`
      + (phone() ? '' : ` · ${st.visCount.toLocaleString()} / ${st.totalParts.toLocaleString()} ชิ้นส่วนจริง`);
    syncRadialHud();
    syncHudStatus();
    requestRender();
  }

  /* ── 3B. Live Web Audio Stethoscope (S1/S2 Lub-Dub + Breath + 4 Valves) ── */
  const STETHO_VALVES = {
    aortic:    { pos: [-0.026, 1.362, 0.105], s1: 0.62, s2: 1.00, s1Hz: 62, s2Hz: 112, note: 'Aortic (2nd R ICS) — เสียง S2 “ตับ” คมชัดที่สุดจากลิ้นเอออร์ติกปิดตัว' },
    pulmonic:  { pos: [ 0.032, 1.362, 0.105], s1: 0.60, s2: 0.96, s1Hz: 60, s2Hz: 106, split: true, note: 'Pulmonic (2nd L ICS) — ได้ยินเสียง S2 แยกเล็กน้อย (Physiologic split) ช่วงหายใจเข้า' },
    tricuspid: { pos: [ 0.022, 1.298, 0.110], s1: 0.92, s2: 0.72, s1Hz: 64, s2Hz: 96,  note: 'Tricuspid (4th L ICS) — เสียง S1 “ตุบ” ชัดบริเวณขอบล่างด้านซ้ายของกระดูกสันอก' },
    mitral:    { pos: [ 0.068, 1.255, 0.105], s1: 1.00, s2: 0.68, s1Hz: 56, s2Hz: 92,  note: 'Mitral / Apex (5th L MCL) — เสียง S1 “ตุบ” ทุ้มชัดที่สุดที่ยอดหัวใจ (PMI)' }
  };

  let stAudioCtx = null;
  let stNoiseBuf = null;
  let stBreathSrc = null;
  let stBreathGain = null;
  let stPrevBeatPhase = 0;
  let stS1Fired = false;
  let stS2Fired = false;
  let stDotTimer = 0;

  function ensureStethoAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!stAudioCtx) {
      stAudioCtx = new AC();
      const len = stAudioCtx.sampleRate * 2;
      stNoiseBuf = stAudioCtx.createBuffer(1, len, stAudioCtx.sampleRate);
      const data = stNoiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 3.2;
      }
      // Continuous soft breath airflow generator (gain modulated smoothly by lung breath phase)
      const src = stAudioCtx.createBufferSource();
      src.buffer = stNoiseBuf;
      src.loop = true;
      const bp = stAudioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 340;
      bp.Q.value = 1.4;
      const g = stAudioCtx.createGain();
      g.gain.value = 0;
      src.connect(bp);
      bp.connect(g);
      g.connect(stAudioCtx.destination);
      src.start();
      stBreathSrc = src;
      stBreathGain = g;
    }
    if (stAudioCtx.state === 'suspended') stAudioCtx.resume().catch(() => {});
    return stAudioCtx;
  }

  function triggerHeartTone(kind, delaySec = 0) {
    const ctx = ensureStethoAudio();
    if (!ctx) return;
    const vc = STETHO_VALVES[state.stethoValve] || STETHO_VALVES.mitral;
    const isS1 = kind === 'S1';
    const gainLvl = (isS1 ? vc.s1 : vc.s2) * state.stethoVol * 0.55;
    if (gainLvl < 0.005) return;

    const t0 = ctx.currentTime + delaySec;
    const dur = isS1 ? 0.105 : 0.075;
    const baseHz = isS1 ? vc.s1Hz : vc.s2Hz;

    // 1. Damped resonant chest-wall thump (fundamental sine drop)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz * 1.28, t0);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.62, t0 + dur);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t0);
    og.gain.linearRampToValueAtTime(gainLvl, t0 + 0.012);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);

    // 2. Bandpass acoustic valve-closure transient
    if (stNoiseBuf) {
      const nsrc = ctx.createBufferSource();
      nsrc.buffer = stNoiseBuf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = isS1 ? 75 : 135;
      filt.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t0);
      ng.gain.linearRampToValueAtTime(gainLvl * 0.65, t0 + 0.009);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.9);
      nsrc.connect(filt);
      filt.connect(ng);
      ng.connect(ctx.destination);
      nsrc.start(t0, Math.random() * 1.2, dur + 0.02);
    }

    // Visual beat indicator pulse in #stethoHud
    if (delaySec === 0) {
      const dot = $('#stBeatDot');
      if (dot) {
        dot.classList.add('pulse');
        clearTimeout(stDotTimer);
        stDotTimer = setTimeout(() => dot.classList.remove('pulse'), isS1 ? 115 : 85);
      }
    }
  }

  function stepStethoscopeAudio(beatPhase, breath, hr) {
    if (!state.stethoOn || !state.animatePulse) {
      if (stBreathGain && stAudioCtx) stBreathGain.gain.setTargetAtTime(0, stAudioCtx.currentTime, 0.06);
      return;
    }
    if (beatPhase < stPrevBeatPhase) {
      stS1Fired = false;
      stS2Fired = false;
    }
    stPrevBeatPhase = beatPhase;

    // S2 occurs slightly later as a fraction of RR interval at higher HR (real QT/systole adaptation)
    const s2Threshold = Math.min(0.46, Math.max(0.30, 0.31 + ((hr - 60) / 120) * 0.11));
    if (!stS1Fired && beatPhase >= 0.02) {
      stS1Fired = true;
      triggerHeartTone('S1', 0);
    }
    if (!stS2Fired && beatPhase >= s2Threshold) {
      stS2Fired = true;
      triggerHeartTone('S2', 0);
      const vc = STETHO_VALVES[state.stethoValve];
      if (vc && vc.split && breath > 0.55) {
        triggerHeartTone('S2', 0.032); // Physiologic A2-P2 split during inspiration!
      }
    }

    if (stBreathGain && stAudioCtx) {
      const target = state.stethoBreath ? Math.sin(breath * Math.PI) * state.stethoVol * 0.085 : 0;
      stBreathGain.gain.setTargetAtTime(target, stAudioCtx.currentTime, 0.08);
    }
  }

  function setStethoValve(valveId) {
    if (!STETHO_VALVES[valveId]) return;
    state.stethoValve = valveId;
    const vc = STETHO_VALVES[valveId];
    $$('#stethoHud [data-valve]').forEach(b => b.classList.toggle('on', b.dataset.valve === valveId));
    if ($('#stValveNote')) $('#stValveNote').textContent = vc.note;
    engine.setStethoscopeTarget(state.stethoOn, vc.pos);
    requestRender();
  }

  function setStethoOn(on) {
    state.stethoOn = !!on;
    const hud = $('#stethoHud');
    if (hud) hud.hidden = !state.stethoOn;
    const vc = STETHO_VALVES[state.stethoValve] || STETHO_VALVES.mitral;
    engine.setStethoscopeTarget(state.stethoOn, vc.pos);
    if (state.stethoOn) {
      ensureStethoAudio();
      if (!state.animatePulse) state.animatePulse = true;
      setStethoValve(state.stethoValve);
      toast('เปิดหูฟังแพทย์ · เสียงหัวใจ Lub-Dub ซิงก์ตามชีพจรจริง');
    } else if (stBreathGain && stAudioCtx) {
      stBreathGain.gain.setTargetAtTime(0, stAudioCtx.currentTime, 0.05);
    }
    syncHudStatus();
    requestRender();
  }

  /* ── 3C. Interactive Dissection / Peel Scalpel Mode + Undo Stack ── */
  function syncDissectHud() {
    const hud = $('#dissectHud');
    if (hud) hud.hidden = !state.dissectMode;
    const n = state.dissectStack.length;
    if ($('#dsCountLbl')) $('#dsCountLbl').textContent = `ลอกแล้ว ${n} ชิ้น`;
    if ($('#dsLastLbl')) {
      $('#dsLastLbl').textContent = n
        ? `ล่าสุด: ${state.dissectStack[n - 1].zaName}`
        : 'คลิกจิ้มชิ้นส่วนบน 3D เพื่อลอกออกทีละชิ้น';
    }
    if ($('#btnDissectUndo')) $('#btnDissectUndo').disabled = n === 0;
    if ($('#btnDissectReset')) $('#btnDissectReset').disabled = n === 0;
    syncHudStatus();
  }

  function setDissectMode(on) {
    state.dissectMode = !!on;
    canvas.style.cursor = state.dissectMode ? 'crosshair' : 'grab';
    syncDissectHud();
    if (state.dissectMode) {
      toast('✂️ เปิดโหมดมีดผ่าตัด — คลิกชิ้นส่วนใดก็ได้เพื่อลอกออกทีละชิ้น (Ctrl+Z ย้อนกลับ)');
    }
  }

  function peelPart(hit) {
    const part = hit && hit.zaName ? engine.zaByName.get(hit.zaName) : null;
    if (!part || part.hidden) return;
    part.hidden = true;
    const meta = window.ATLAS_STRUCT_MAP[hit.canonId];
    state.dissectStack.push({ zaName: part.zaName, canonId: hit.canonId, th: meta ? meta.th : part.zaName });
    if (state.selectedZaName === part.zaName) {
      state.selectedZaName = null;
      state.zoomedKey = null;
    }
    $('#hoverTip').hidden = true;
    refreshBodyVisuals();
    syncDissectHud();
    toast(`✂️ ลอกออก: ${part.zaName} (รวม ${state.dissectStack.length} ชิ้น)`);
  }

  function undoPeel() {
    if (!state.dissectStack.length) return;
    const item = state.dissectStack.pop();
    const part = engine.zaByName.get(item.zaName);
    if (part) part.hidden = false;
    refreshBodyVisuals();
    syncDissectHud();
    toast(`↩ คืนชิ้นส่วน: ${item.zaName}`);
  }

  function resetPeel() {
    if (!state.dissectStack.length) return;
    while (state.dissectStack.length) {
      const item = state.dissectStack.pop();
      const part = engine.zaByName.get(item.zaName);
      if (part) part.hidden = false;
    }
    refreshBodyVisuals();
    syncDissectHud();
    toast('คืนชิ้นส่วนที่ลอกออกทั้งหมดแล้ว');
  }

  function toggleBloodFlow() {
    state.showBloodFlow = !state.showBloodFlow;
    engine.setBloodFlowVisible(state.showBloodFlow);
    if (state.showBloodFlow) {
      // Make sure arteries/veins are visible if user explicitly turns blood flow on
      if (!engine.systemGroups.arteries.visible && !engine.systemGroups.veins.visible) {
        engine.setSystemVisible('arteries', true);
        engine.setSystemVisible('veins', true);
      }
      if (!state.animatePulse) state.animatePulse = true;
    }
    refreshBodyVisuals();
    toast(state.showBloodFlow ? '🩸 เปิดการไหลเวียนเลือด 3 มิติตามชีพจร' : 'ปิดอนุภาคการไหลเวียนเลือด 3 มิติ');
  }

  /* ── 3D. Systemic 3D Disease Spread & Pathogenesis Simulator (5 Scenarios) ── */
  const DISEASE_SPREADS = {
    respiratory: {
      th: 'การติดเชื้อทางเดินหายใจ & ปอดอักเสบ (Viral Pneumonia)',
      color: '#22C55E', glow: '#86EFAC',
      peakHr: 118, peakRr: 28, peakSpo2: 88,
      ensureSystems: ['respiratory', 'heart', 'arteries'],
      routes: [
        { start: 0.00, end: 0.32, pts: [[0,1.595,0.068],[0,1.555,0.036],[0,1.495,0.020],[0,1.425,0.012],[0,1.365,0.008]] },
        { start: 0.25, end: 0.65, pts: [[0,1.365,0.008],[-0.045,1.350,0.006],[-0.088,1.320,0.012],[-0.095,1.255,0.014]] },
        { start: 0.25, end: 0.65, pts: [[0,1.365,0.008],[0.048,1.350,0.006],[0.090,1.320,0.012],[0.096,1.255,0.014]] },
        { start: 0.58, end: 0.92, pts: [[-0.080,1.315,0.012],[-0.030,1.310,0.025],[0.016,1.298,0.038],[0.006,1.170,-0.015],[0.064,1.084,-0.046]] }
      ],
      hotspots: [
        { at: 0.02, pos: [0, 1.565, 0.048] },
        { at: 0.22, pos: [0, 1.410, 0.018] },
        { at: 0.45, pos: [-0.085, 1.310, 0.026] },
        { at: 0.48, pos: [ 0.088, 1.310, 0.026] },
        { at: 0.78, pos: [ 0.018, 1.292, 0.056] }
      ],
      stages: [
        { at: 0.00, organs: ['olfactory_nasal','larynx','trachea'], desc: 'ระยะที่ 1/4 · เชื้อไวรัสเข้าสู่โพรงจมูก คอหอย และเกาะเยื่อบุหลอดลมใหญ่ (Upper Airway)' },
        { at: 0.30, organs: ['trachea','bronchial_tree','left_lung','right_lung'], desc: 'ระยะที่ 2/4 · แพร่ลงขั้วปอดและถุงลมทั้งสองข้าง เกิดการอักเสบและสารคัดหลั่งในปอด' },
        { at: 0.62, organs: ['left_lung','right_lung','heart_left_ventricle','heart_right_ventricle'], desc: 'ระยะที่ 3/4 · ภาวะพร่องออกซิเจน (Hypoxemia) กระตุ้นหัวใจเต้นเร็วและหายใจหอบ' },
        { at: 0.85, organs: ['left_lung','right_lung','heart_left_ventricle','right_kidney','left_kidney'], desc: 'ระยะที่ 4/4 · ไซโตไคน์สตอร์มและภาวะอักเสบหลายระบบ (Systemic Inflammatory Response)' }
      ]
    },
    dvt_pe: {
      th: 'ลิ่มเลือดหลุดจากขา → อุดตันปอด (DVT → Pulmonary Embolism)',
      color: '#F97316', glow: '#FDE047',
      peakHr: 136, peakRr: 30, peakSpo2: 85,
      ensureSystems: ['veins', 'heart', 'arteries', 'respiratory'],
      routes: [
        { start: 0.00, end: 0.55, pts: [[0.082,0.220,-0.024],[0.084,0.450,-0.018],[0.086,0.660,0.008],[0.072,0.825,0.012],[0.034,0.920,-0.006],[-0.014,1.025,-0.014],[-0.016,1.185,-0.006],[-0.014,1.290,0.024]] },
        { start: 0.50, end: 0.78, pts: [[-0.014,1.290,0.024],[0.012,1.288,0.044],[0.014,1.336,0.036]] },
        { start: 0.72, end: 1.00, pts: [[0.014,1.336,0.036],[-0.044,1.346,0.016],[-0.088,1.332,0.008]] },
        { start: 0.72, end: 1.00, pts: [[0.014,1.336,0.036],[0.056,1.346,0.014],[0.090,1.332,0.008]] }
      ],
      hotspots: [
        { at: 0.02, pos: [ 0.084, 0.360, -0.014] },
        { at: 0.22, pos: [ 0.078, 0.780,  0.016] },
        { at: 0.48, pos: [-0.014, 1.110, -0.004] },
        { at: 0.65, pos: [ 0.014, 1.298,  0.052] },
        { at: 0.82, pos: [-0.076, 1.335,  0.024] },
        { at: 0.84, pos: [ 0.082, 1.335,  0.024] }
      ],
      stages: [
        { at: 0.00, organs: ['lower_limb_veins'], desc: 'ระยะที่ 1/4 · ลิ่มเลือด (Thrombus) ก่อตัวในหลอดเลือดดำลึกน่องและ Femoral vein' },
        { at: 0.28, organs: ['lower_limb_veins','inferior_vena_cava'], desc: 'ระยะที่ 2/4 · ลิ่มเลือดหลุดลอย (Embolus) ไหลขึ้น Iliac vein เข้าสู่ Inferior Vena Cava' },
        { at: 0.56, organs: ['inferior_vena_cava','heart_right_atrium','heart_right_ventricle'], desc: 'ระยะที่ 3/4 · ลิ่มเลือดพุ่งเข้าสู่หัวใจห้องบนขวา → ห้องล่างขวา เกิดแรงดันห้องขวาสูง' },
        { at: 0.78, organs: ['pulmonary_artery','left_lung','right_lung','heart_right_ventricle'], desc: 'ระยะที่ 4/4 · อุดตันหลอดเลือดแดงปอด (PE) ปอดขาดเลือดกะทันหัน ชีพจรพุ่งและออกซิเจนตก!' }
      ]
    },
    sepsis: {
      th: 'ภาวะติดเชื้อในกระแสเลือด (Sepsis / Hematogenous Spread)',
      color: '#EC4899', glow: '#F9A8D4',
      peakHr: 142, peakRr: 32, peakSpo2: 87,
      ensureSystems: ['urinary', 'veins', 'heart', 'arteries', 'digestive'],
      routes: [
        { start: 0.00, end: 0.38, pts: [[-0.062,1.072,-0.044],[-0.024,1.080,-0.022],[-0.016,1.195,-0.006],[-0.012,1.295,0.024]] },
        { start: 0.35, end: 0.85, pts: [[0.012,1.315,0.028],[0.010,1.385,0.014],[0.024,1.495,0.004],[0.030,1.625,0.006]] },
        { start: 0.35, end: 0.85, pts: [[0.012,1.315,0.028],[-0.075,1.405,0.002],[-0.195,1.255,-0.018],[-0.258,0.920,0.002]] },
        { start: 0.35, end: 0.85, pts: [[0.012,1.315,0.028],[ 0.078,1.405,0.002],[ 0.198,1.255,-0.018],[ 0.258,0.920,0.002]] },
        { start: 0.35, end: 0.95, pts: [[0.010,1.345,0.016],[0.004,1.140,-0.018],[0.004,0.990,-0.012],[-0.078,0.780,0.012],[-0.076,0.340,-0.024]] },
        { start: 0.35, end: 0.95, pts: [[0.010,1.345,0.016],[0.004,1.140,-0.018],[0.004,0.990,-0.012],[ 0.080,0.780,0.012],[ 0.078,0.340,-0.024]] }
      ],
      hotspots: [
        { at: 0.02, pos: [-0.062, 1.072, -0.032] },
        { at: 0.32, pos: [ 0.016, 1.298,  0.052] },
        { at: 0.58, pos: [-0.055, 1.168,  0.056] },
        { at: 0.68, pos: [ 0.026, 1.630,  0.024] },
        { at: 0.80, pos: [-0.078, 0.650,  0.018] }
      ],
      stages: [
        { at: 0.00, organs: ['right_kidney','left_kidney'], desc: 'ระยะที่ 1/4 · การติดเชื้อตั้งต้นในไต/ทางเดินปัสสาวะ (Pyelonephritis / Primary Focus)' },
        { at: 0.28, organs: ['right_kidney','inferior_vena_cava','heart_right_atrium'], desc: 'ระยะที่ 2/4 · แบคทีเรียเข้าสู่กระแสเลือด (Bacteremia) ผ่าน Renal vein → IVC เข้าสู่หัวใจ' },
        { at: 0.55, organs: ['aortic_arch','thoracic_abdominal_aorta','liver','left_lung','right_lung'], desc: 'ระยะที่ 3/4 · เชื้อและสารพิษถูกสูบฉีดกระจายทั่วหลอดเลือดแดง (Systemic Sepsis)' },
        { at: 0.80, organs: ['heart_left_ventricle','liver','right_kidney','frontal_lobe','iliac_femoral_artery'], desc: 'ระยะที่ 4/4 · ภาวะช็อกจากการติดเชื้อ (Septic Shock) หลอดเลือดขยาย ชีพจรเต้นเร็วมาก' }
      ]
    },
    metastasis: {
      th: 'การแพร่กระจายของมะเร็งลำไส้ (Colorectal Cancer Metastasis)',
      color: '#A855F7', glow: '#E9D5FF',
      peakHr: 96, peakRr: 20, peakSpo2: 94,
      ensureSystems: ['digestive', 'veins', 'respiratory', 'nervous', 'skeletal'],
      routes: [
        { start: 0.00, end: 0.42, pts: [[0.030,1.020,0.038],[0.012,1.080,0.026],[-0.024,1.132,0.024],[-0.058,1.175,0.038]] },
        { start: 0.38, end: 0.72, pts: [[-0.058,1.175,0.038],[-0.020,1.225,0.002],[-0.010,1.298,0.024],[0.014,1.340,0.030],[-0.082,1.330,0.012]] },
        { start: 0.38, end: 0.72, pts: [[-0.058,1.175,0.038],[-0.020,1.225,0.002],[-0.010,1.298,0.024],[0.014,1.340,0.030],[ 0.084,1.330,0.012]] },
        { start: 0.68, end: 1.00, pts: [[0.084,1.330,0.012],[0.016,1.318,0.024],[0.022,1.460,0.006],[0.032,1.635,0.012]] }
      ],
      hotspots: [
        { at: 0.02, pos: [ 0.030, 1.020, 0.054] },
        { at: 0.36, pos: [-0.058, 1.175, 0.056] },
        { at: 0.62, pos: [-0.082, 1.330, 0.028] },
        { at: 0.64, pos: [ 0.084, 1.330, 0.028] },
        { at: 0.88, pos: [ 0.032, 1.640, 0.026] }
      ],
      stages: [
        { at: 0.00, organs: ['large_intestine'], desc: 'Stage I–II · ก้อนมะเร็งตั้งต้นในผนังลำไส้ใหญ่ (Primary Colorectal Tumor)' },
        { at: 0.32, organs: ['large_intestine','hepatic_portal_vein','liver'], desc: 'Stage III–IVa · เซลล์มะเร็งเข้าสู่หลอดเลือดดำพอร์ทัล (Portal Vein) → แพร่ไปตับ (ด่านแรก)' },
        { at: 0.60, organs: ['liver','inferior_vena_cava','left_lung','right_lung'], desc: 'Stage IVb · จากตับเข้าสู่ IVC → หัวใจขวา → แพร่กระจายสู่เนื้อปอดทั้งสองข้าง' },
        { at: 0.84, organs: ['liver','left_lung','right_lung','frontal_lobe','thoracic_spine'], desc: 'Stage IVc · แพร่กระจายระยะไกลผ่านกระแสเลือดแดงสู่สมองและกระดูกสันหลัง' }
      ]
    },
    stroke: {
      th: 'ลิ่มเลือดหัวใจ → อุดตันสมอง (Cardioembolic Stroke · AFib)',
      color: '#FACC15', glow: '#FEF08A',
      peakHr: 128, peakRr: 22, peakSpo2: 95,
      ensureSystems: ['heart', 'arteries', 'nervous'],
      routes: [
        { start: 0.00, end: 0.38, pts: [[0.024,1.312,0.016],[0.022,1.288,0.036],[0.014,1.355,0.024],[0.018,1.410,0.012]] },
        { start: 0.32, end: 0.72, pts: [[0.018,1.410,0.012],[0.026,1.480,0.006],[0.028,1.555,0.004],[0.026,1.610,0.010]] },
        { start: 0.66, end: 1.00, pts: [[0.026,1.610,0.010],[0.044,1.635,0.016],[0.052,1.655,0.022]] }
      ],
      hotspots: [
        { at: 0.02, pos: [0.024, 1.305, 0.052] },
        { at: 0.38, pos: [0.026, 1.485, 0.018] },
        { at: 0.68, pos: [0.028, 1.612, 0.024] },
        { at: 0.84, pos: [0.048, 1.652, 0.034] }
      ],
      stages: [
        { at: 0.00, organs: ['heart_left_atrium','heart_left_ventricle'], desc: 'ระยะที่ 1/4 · หัวใจห้องบนสั่นพลิ้ว (AFib) เลือดคั่งใน Left Atrial Appendage เกิดลิ่มเลือด' },
        { at: 0.32, organs: ['aortic_arch','carotid_arteries'], desc: 'ระยะที่ 2/4 · ลิ่มเลือดหลุดจากหัวใจซ้ายผ่าน Aortic Arch พุ่งขึ้น Left Internal Carotid Artery' },
        { at: 0.64, organs: ['carotid_arteries','circle_of_willis'], desc: 'ระยะที่ 3/4 · เดินทางเข้าวงหลอดเลือดสมอง Circle of Willis → Middle Cerebral Artery (MCA)' },
        { at: 0.84, organs: ['circle_of_willis','frontal_lobe','parietal_lobe'], desc: 'ระยะที่ 4/4 · อุดตัน MCA ซ้าย! เนื้อสมองพูหน้า-ข้างขาดเลือด (BE-FAST: ปากเบี้ยว แขนอ่อนแรง พูดไม่ชัด)' }
      ]
    }
  };

  function getSpreadStage(sc, progress) {
    let cur = sc.stages[0];
    for (let i = 0; i < sc.stages.length; i++) {
      if (progress >= sc.stages[i].at) cur = sc.stages[i];
    }
    return cur;
  }

  function getSpreadOrgans(sc, progress) {
    return getSpreadStage(sc, progress).organs || [];
  }

  let lastSpreadStageDesc = '';
  function syncSpreadUi(forceVisuals = false) {
    const sc = DISEASE_SPREADS[state.spreadId];
    const hud = $('#spreadHud');
    if (hud) {
      hud.hidden = !state.spreadOn;
      if (sc) hud.style.setProperty('--sp-c', sc.color);
    }
    if (!state.spreadOn || !sc) {
      syncHudStatus();
      return;
    }

    const p = Math.max(0, Math.min(1, state.spreadProgress));
    const pct = Math.round(p * 100);
    if ($('#spPctLbl')) $('#spPctLbl').textContent = `${pct}%`;
    if ($('#spProgressRange')) $('#spProgressRange').value = String(pct);
    if ($('#btnSpreadPlay')) $('#btnSpreadPlay').textContent = state.spreadPlaying ? '⏸ หยุด' : (p >= 0.99 ? '↺ เล่นซ้ำ' : '▶ เล่นต่อ');
    $$('#spreadHud [data-spread]').forEach(b => b.classList.toggle('on', b.dataset.spread === state.spreadId));

    // Dynamically couple Heart Rate, Respiratory Rate & SpO2 to disease severity!
    const hr = Math.round(72 + (sc.peakHr - 72) * p);
    const rr = Math.round(14 + (sc.peakRr - 14) * p);
    const spo2 = Math.round(99 - (99 - sc.peakSpo2) * p);
    if ($('#spVitals')) $('#spVitals').textContent = `HR ${hr} · RR ${rr} · SpO₂ ${spo2}%`;
    if (state.simValues.cardiac.hr !== hr) setPulseHr(hr, false);
    state.simValues.respiratory.rr = rr;

    const st = getSpreadStage(sc, p);
    if ($('#spStageDesc')) $('#spStageDesc').textContent = st.desc;
    if (forceVisuals || st.desc !== lastSpreadStageDesc) {
      lastSpreadStageDesc = st.desc;
      refreshBodyVisuals();
    } else {
      syncHudStatus();
    }
  }

  function selectSpreadScenario(id) {
    if (!DISEASE_SPREADS[id]) return;
    state.spreadId = id;
    state.spreadProgress = 0.04;
    state.spreadPlaying = true;
    lastSpreadStageDesc = '';
    const sc = DISEASE_SPREADS[id];
    (sc.ensureSystems || []).forEach(sid => {
      if (engine.systemGroups[sid] && !engine.systemGroups[sid].visible) {
        engine.setSystemVisible(sid, true);
        engine.ensureSystemLoaded(sid);
      }
    });
    engine.setDiseaseSpreadConfig(sc);
    engine.setDiseaseSpreadProgress(state.spreadProgress, state.simValues.cardiac.hr);
    if (!state.animatePulse) state.animatePulse = true;
    syncSpreadUi(true);
    requestRender();
  }

  function setSpreadOn(on) {
    state.spreadOn = !!on;
    if (state.spreadOn) {
      state.spreadSavedHr = state.simValues.cardiac.hr;
      selectSpreadScenario(state.spreadId);
      toast('🦠 เปิดโหมดจำลองการแพร่กระจายโรค 3 มิติ — สังเกตเส้นทางและสัญญาณชีพ');
    } else {
      engine.setDiseaseSpreadConfig(null);
      lastSpreadStageDesc = '';
      setPulseHr(state.spreadSavedHr || 72, true);
      syncSpreadUi(false);
      refreshBodyVisuals();
    }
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

    // On a phone the dossier is a half-screen sheet: it never covers a lesson or a scan by itself
    if (!(phone() && (state.lessonId || state.compareOpen))) $('#rightDossier').hidden = false;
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
    if (wasZoomed) overviewCam([0.46, 0.78, 3.42], [0, 0.72, 0]);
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

  /* แหล่งตำราออนไลน์ OpenStax Anatomy and Physiology 2e (Rice University, CC BY 4.0) แยกตามระบบ */
  const OPENSTAX_BY_SYS = {
    skeletal:      { ch: 'Ch. 7–8 · Axial & Appendicular Skeleton', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-introduction' },
    muscular:      { ch: 'Ch. 10–11 · The Muscular System',          url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/10-1-overview-of-muscle-tissues' },
    heart:         { ch: 'Ch. 19 · Cardiovascular System: The Heart', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy' },
    arteries:      { ch: 'Ch. 20 · Blood Vessels and Circulation',   url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/20-1-structure-and-function-of-blood-vessels' },
    veins:         { ch: 'Ch. 20 · Blood Vessels and Circulation',   url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/20-1-structure-and-function-of-blood-vessels' },
    nervous:       { ch: 'Ch. 12–16 · The Nervous System',           url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/12-1-basic-structure-and-function-of-the-nervous-system' },
    senses:        { ch: 'Ch. 14 · Special Senses & Perception',     url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/14-1-sensory-perception' },
    respiratory:   { ch: 'Ch. 22 · The Respiratory System',          url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-1-organs-and-structures-of-the-respiratory-system' },
    digestive:     { ch: 'Ch. 23 · The Digestive System',            url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/23-1-overview-of-the-digestive-system' },
    urinary:       { ch: 'Ch. 25 · The Urinary System',              url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney' },
    lymphatic:     { ch: 'Ch. 21 · Lymphatic and Immune System',     url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/21-1-anatomy-of-the-lymphatic-and-immune-systems' },
    endocrine:     { ch: 'Ch. 17 · The Endocrine System',            url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/17-1-an-overview-of-the-endocrine-system' },
    reproductive:  { ch: 'Ch. 27 · The Reproductive System',         url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/27-introduction' },
    integumentary: { ch: 'Ch. 5 · The Integumentary System',         url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/5-1-layers-of-the-skin' },
    connective:    { ch: 'Ch. 4 · Connective Tissue & Support',      url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/4-3-connective-tissue-supports-and-protects' }
  };

  function buildOrganRefs(meta, sys) {
    const fmaDigits = String(meta.fma || '').replace(/\D+/g, '');
    const cleanEn = (state.selectedZaName || meta.en || '')
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const baseEn = (meta.en || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    const wikiTerm = (cleanEn || baseEn || 'Human anatomy');
    const wikiSlug = wikiTerm.charAt(0).toUpperCase() + wikiTerm.slice(1).replace(/\s+/g, '_');
    const openstax = OPENSTAX_BY_SYS[meta.system] || { ch: 'Anatomy and Physiology 2e', url: 'https://openstax.org/details/books/anatomy-and-physiology-2e' };

    const fmaUrl = fmaDigits
      ? `https://ontobee.org/ontology/FMA?iri=http://purl.obolibrary.org/obo/FMA_${fmaDigits}`
      : 'https://ontobee.org/ontology/FMA';

    const apaCite = `Bio-Atlas 3D (รัฐไทยก้าวหน้า). ${meta.th} (${meta.en}; ${meta.la}, ${meta.fma})`
      + (state.selectedZaName ? ` — ชิ้นส่วน 3D: ${state.selectedZaName}` : '')
      + `. โมเดลกายวิภาคจาก Z-Anatomy (CC BY-SA 4.0) และ BodyParts3D (DBCLS, CC BY-SA 2.1 JP); ศัพท์มาตรฐานตาม Foundational Model of Anatomy (${meta.fma}) และ Terminologia Anatomica (TA2).`;

    return { fmaDigits, fmaUrl, cleanEn, wikiTerm, wikiSlug, openstax, apaCite };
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
      const ciRef = buildOrganRefs(meta, sys);
      bodyEl.innerHTML = `
        <div class="card teal"><h4>📍 อยู่ตรงไหนในร่างกาย?</h4><p>${esc(ci.where)}</p></div>
        <div class="card"><h4>⚙️ ทำหน้าที่สำคัญอย่างไร?</h4><p>${esc(ci.role)}</p></div>
        <div class="card crimson"><h4>⚠️ สัญญาณเตือนที่ควรปรึกษาแพทย์</h4><ul class="kv-list">${ci.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>
        <div class="card amber"><h4>💚 วิธีดูแลอวัยวะนี้ให้แข็งแรง</h4><p>${esc(ci.care)}</p></div>
        <div class="sec-lbl">📚 แหล่งอ้างอิงเพิ่มเติม</div>
        <div class="ref-link-list">
          <a class="ref-link-item" href="${esc(ciRef.openstax.url)}" target="_blank" rel="noopener">
            <div class="ref-link-main"><div class="ref-link-top"><span class="ref-badge">OPENSTAX 2E</span><span class="ref-title">ตำรากายวิภาคเปิด (${esc(ciRef.openstax.ch)})</span></div><span class="ref-sub">openstax.org · Rice University (CC BY 4.0)</span></div><span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="https://en.wikipedia.org/wiki/${encodeURIComponent(ciRef.wikiSlug)}" target="_blank" rel="noopener">
            <div class="ref-link-main"><div class="ref-link-top"><span class="ref-badge">WIKIPEDIA</span><span class="ref-title">${esc(ciRef.wikiTerm)}</span></div><span class="ref-sub">en.wikipedia.org · บทความสารานุกรมอ้างอิง</span></div><span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="${esc(ciRef.fmaUrl)}" target="_blank" rel="noopener">
            <div class="ref-link-main"><div class="ref-link-top"><span class="ref-badge">${esc(meta.fma)}</span><span class="ref-title">Foundational Model of Anatomy · ${esc(meta.la)}</span></div><span class="ref-sub">ontobee.org · รหัสโครงสร้างกายวิภาคสากล</span></div><span class="ref-arrow">↗</span>
          </a>
        </div>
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
    } else if (state.dossierTab === 'etym') {
      const e = meta.etymology;
      bodyEl.innerHTML = `
        <div class="card amber">
          <h4>รากศัพท์ละติน / กรีกของ ${esc(meta.en)}</h4>
          <ul class="kv-list" style="margin-top:6px">${(e.roots || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        <div class="sec-lbl">คำศัพท์ทางการแพทย์ที่ใช้รากเดียวกัน</div>
        <div class="chip-grid">${(e.related || []).map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      `;
    } else {
      const rf = buildOrganRefs(meta, sys);
      const zaPartNote = state.selectedZaName ? `ชิ้นส่วนที่คลิก: ${state.selectedZaName} · ` : '';
      const thWikiUrl = `https://th.wikipedia.org/w/index.php?search=${encodeURIComponent(meta.th)}`;
      const enWikiUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(rf.wikiSlug)}`;
      const ncbiUrl = `https://www.ncbi.nlm.nih.gov/books/?term=${encodeURIComponent(rf.cleanEn + ' anatomy')}`;
      const radioUrl = `https://radiopaedia.org/search?q=${encodeURIComponent(rf.cleanEn)}&scope=articles`;
      bodyEl.innerHTML = `
        <div class="sec-lbl">รหัสกายวิภาคมาตรฐานและโมเดล 3 มิติ</div>
        <div class="ref-link-list">
          <a class="ref-link-item" href="${esc(rf.fmaUrl)}" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">${esc(meta.fma)}</span><span class="ref-title">Foundational Model of Anatomy (FMA)</span></div>
              <span class="ref-sub">Ontobee · ศัพท์ละตินมาตรฐาน ${esc(meta.la)}</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="https://www.z-anatomy.com/" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">3D · CC BY-SA 4.0</span><span class="ref-title">Z-Anatomy Open 3D Human Atlas</span></div>
              <span class="ref-sub">${esc(zaPartNote)}Gauthier Kervyn &amp; Lluís Vinent</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">3D · CC BY-SA 2.1 JP</span><span class="ref-title">BodyParts3D / Anatomography</span></div>
              <span class="ref-sub">DBCLS, Japan · ฐานข้อมูลชิ้นส่วน 3D ต้นทาง</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
        </div>

        <div class="sec-lbl">แหล่งค้นคว้าออนไลน์เฉพาะอวัยวะนี้ (ชี้เมาส์ดูพรีวิวเว็บจริงได้)</div>
        <div class="ref-link-list">
          <a class="ref-link-item" href="${esc(rf.openstax.url)}" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">OPENSTAX 2E</span><span class="ref-title">${esc(rf.openstax.ch)}</span></div>
              <span class="ref-sub">Rice University · Anatomy &amp; Physiology 2e (CC BY 4.0)</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="${esc(enWikiUrl)}" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">WIKIPEDIA EN</span><span class="ref-title">${esc(rf.wikiTerm)}</span></div>
              <span class="ref-sub">en.wikipedia.org · รายละเอียดกายวิภาคและภาพประกอบ</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="${esc(thWikiUrl)}" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">วิกิพีเดีย ไทย</span><span class="ref-title">${esc(meta.th)}</span></div>
              <span class="ref-sub">th.wikipedia.org · ค้นหาบทความภาษาไทยที่เกี่ยวข้อง</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="${esc(ncbiUrl)}" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">NIH · STATPEARLS</span><span class="ref-title">NCBI Bookshelf — ${esc(rf.cleanEn)}</span></div>
              <span class="ref-sub">National Library of Medicine · บททบทวนวิชาการแพทย์</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
          <a class="ref-link-item" href="${esc(radioUrl)}" target="_blank" rel="noopener">
            <div class="ref-link-main">
              <div class="ref-link-top"><span class="ref-badge">CT / MRI</span><span class="ref-title">Radiopaedia — ${esc(rf.cleanEn)}</span></div>
              <span class="ref-sub">radiopaedia.org · ภาพรังสีและพยาธิสภาพทางคลินิก</span>
            </div>
            <span class="ref-arrow">↗</span>
          </a>
        </div>

        <div class="sec-lbl">ตำรามาตรฐานอ้างอิงทางวิชาการ (Textbooks)</div>
        <ul class="kv-list">
          <li><strong>Terminologia Anatomica (TA2 · FIPAT)</strong>ศัพท์ละตินสากล <em>${esc(meta.la)}</em> · รหัสอ้างอิง ${esc(meta.fma)}</li>
          <li><strong>Gray's Anatomy (42nd ed.)</strong>Standring S. <em>The Anatomical Basis of Clinical Practice</em>. Elsevier.</li>
          <li><strong>Clinically Oriented Anatomy (9th ed.)</strong>Moore KL, Dalley AF, Agur AMR. Wolters Kluwer.</li>
          <li><strong>Atlas of Human Anatomy (8th ed.)</strong>Netter FH. Elsevier.</li>
          <li><strong>Guyton &amp; Hall Medical Physiology (14th ed.)</strong>Hall JE, Hall ME. Elsevier.</li>
        </ul>

        <div class="sec-lbl">คัดลอกการอ้างอิงสำหรับรายงาน</div>
        <div class="card teal">
          <div class="ref-cite-text" id="refCiteText">${esc(rf.apaCite)}</div>
          <button class="btn-sm primary btn-full" id="btnCopyRefCite" type="button">📋 คัดลอกการอ้างอิงนี้</button>
        </div>
      `;
      const copyBtn = $('#btnCopyRefCite');
      if (copyBtn) {
        copyBtn.onclick = () => {
          if (navigator.clipboard) {
            navigator.clipboard.writeText(rf.apaCite).then(() => toast('คัดลอกข้อความอ้างอิงเรียบร้อยแล้ว'));
          } else {
            toast('ไม่สามารถเข้าถึงคลิปบอร์ดในเบราว์เซอร์นี้');
          }
        };
      }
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
    if (phone()) {
      $('#rightDossier').hidden = true;
      if (state.compareOpen) toggleComparePane(false);
      onResize(); // the stage must have its final size before the quiz aims the camera
    }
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
    syncExplodeUi();
    engine.setExplode(state.explode);

    state.isolateId = null;
    state.dimOthers = false;
    const hud = $('#lessonHud');
    if (phone()) { // the lesson sheet shares the screen: open it first so the camera aims at the final stage
      $('#rightDossier').hidden = true;
      if (state.compareOpen) toggleComparePane(false);
      hud.hidden = false;
      onResize();
    }
    if (step.focus) selectStructure(step.focus, true);
    if (step.cam && step.target) setCameraPreset(step.cam, step.target);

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
    if (open && phone()) { // the scan needs the lower half to itself
      $('#rightDossier').hidden = true;
      $('#btnCloseDrawerMobile').click();
      $('#lessonHud').classList.add('m-mini');
    }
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
        <p>• <a class="ref-inline-link" href="https://www.z-anatomy.com/" target="_blank" rel="noopener"><b>Z-Anatomy</b></a> (Gauthier Kervyn &amp; Lluís Vinent) — CC BY-SA 4.0<br/>
           • <a class="ref-inline-link" href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener"><b>BodyParts3D</b></a> (DBCLS, Japan) — CC BY-SA 2.1 Japan<br/>
           • <a class="ref-inline-link" href="https://ontobee.org/ontology/FMA" target="_blank" rel="noopener"><b>Foundational Model of Anatomy (FMA)</b></a> — University of Washington<br/>
           • <a class="ref-inline-link" href="https://openstax.org/details/books/anatomy-and-physiology-2e" target="_blank" rel="noopener"><b>OpenStax Anatomy &amp; Physiology 2e</b></a> (Rice University) — CC BY 4.0<br/>
           • <a class="ref-inline-link" href="https://www.ncbi.nlm.nih.gov/books/NBK430685/" target="_blank" rel="noopener"><b>NCBI StatPearls</b></a> (National Library of Medicine, NIH)<br/>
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
    applyDockLang();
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
    if (beamNode === btn) spotlightSystem(btn);
    refreshBodyVisuals();
    if (!$('#workspace').classList.contains('drawer-closed') && state.activePanel === 'systems') renderDrawer();
    const lbl = btn.querySelector('.r-node-lbl b')?.textContent || '';
    toast(`${nextOn ? 'เปิด' : 'ซ่อน'}ระบบ${lbl}`);
  });

  // Hovering a system button spotlights that system and sends a beam to it
  let beamNode = null, hoverTimer = 0;
  const BEAM_AT = { nervous: [0, 1.63, 0.04], muscular: [0.10, 0.72, 0.03], skeletal: [-0.09, 0.62, 0.02], integumentary: [-0.10, 0.36, 0.02],
    heart: [0.01, 1.33, 0.05], respiratory: [0.07, 1.36, 0.03], digestive: [0.03, 1.10, 0.06], urinary: [0.06, 1.12, -0.02], endocrine: [0.01, 1.46, 0.04] };
  const beamVec = camera.position.clone();
  function placeSysBeam() {
    if (!beamNode) return;
    const box = $('#viewport3d').getBoundingClientRect(), dot = beamNode.querySelector('.r-node-dot').getBoundingClientRect();
    beamVec.set(...BEAM_AT[beamNode.dataset.radSys.split(',')[0].trim()]).project(camera);
    const x0 = dot.left + dot.width / 2 - box.left, y0 = dot.top + dot.height / 2 - box.top;
    const x1 = (beamVec.x + 1) / 2 * box.width, y1 = (1 - beamVec.y) / 2 * box.height;
    const inView = beamVec.z < 1 && x1 > 0 && x1 < box.width && y1 > 0 && y1 < box.height;
    const svg = $('#sysBeam');
    svg.classList.toggle('on', inView);
    if (!inView) return;
    const mx = x0 + (x1 - x0) * 0.55;
    const d = `M${x0.toFixed(1)} ${y0.toFixed(1)}C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    svg.querySelectorAll('path').forEach(p => p.setAttribute('d', d));
    svg.querySelectorAll('circle').forEach(c => { c.setAttribute('cx', x1.toFixed(1)); c.setAttribute('cy', y1.toFixed(1)); });
  }
  function spotlightSystem(btn) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      beamNode = btn;
      const svg = $('#sysBeam');
      if (btn) {
        const nc = btn.style.getPropertyValue('--nc').trim();
        const ids = btn.dataset.radSys.split(',').map(x => x.trim()).filter(id => engine.systemGroups[id]?.visible);
        svg.style.setProperty('--nc', nc);
        svg.classList.toggle('off-sys', !ids.length);
        engine.setSystemFocus(ids, nc);
        placeSysBeam();
      } else {
        svg.classList.remove('on', 'off-sys');
        engine.setSystemFocus(null);
      }
      refreshBodyVisuals();
    }, btn ? 110 : 60);
  }
  $$('#radialHud .r-node[data-rad-sys]').forEach(btn => {
    btn.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') spotlightSystem(btn); });
    btn.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') spotlightSystem(null); });
    btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) spotlightSystem(btn); });
    btn.addEventListener('blur', () => { if (beamNode === btn) spotlightSystem(null); });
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
  $('#rrBloodFlow')?.addEventListener('click', toggleBloodFlow);
  $('#rrStetho')?.addEventListener('click', () => setStethoOn(!state.stethoOn));
  $('#rrDissect')?.addEventListener('click', () => setDissectMode(!state.dissectMode));
  $('#rrSpread')?.addEventListener('click', () => setSpreadOn(!state.spreadOn));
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
  let explodeRaf = 0, bubbleTimer = 0;
  function setExplodeValue(v) {
    state.explode = v;
    syncExplodeUi();
    engine.setExplode(v);
    requestRender();
    $('.ex-track').classList.add('live');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => $('.ex-track').classList.remove('live'), 900);
  }
  function resetExplode() {
    cancelAnimationFrame(explodeRaf);
    const from = state.explode, t0 = performance.now();
    if (!from) return;
    if (calm.matches) { setExplodeValue(0); return; }
    const step = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / 420));
      setExplodeValue(k < 1 ? from * Math.pow(1 - k, 3) : 0);
      if (k < 1) explodeRaf = requestAnimationFrame(step);
    };
    explodeRaf = requestAnimationFrame(step);
  }
  $('#explodeRange').oninput = e => { cancelAnimationFrame(explodeRaf); setExplodeValue(Number(e.target.value) / 100); };
  $('#explodeRange').ondblclick = resetExplode;
  $('#explodeVal').onclick = resetExplode;

  const dockTabs = $$('.tcg-tabs [data-tcg]');
  function setDockTab(btn) {
    $('#bottomDock').dataset.tab = btn.dataset.tcg;
    dockTabs.forEach(b => { b.setAttribute('aria-selected', String(b === btn)); b.tabIndex = b === btn ? 0 : -1; });
    syncSegThumbs();
  }
  dockTabs.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.onclick = () => setDockTab(b);
    b.onkeydown = e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      const next = dockTabs[(i + d + dockTabs.length) % dockTabs.length];
      setDockTab(next); next.focus();
    };
  });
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
  $('#btnBloodFlow')?.addEventListener('click', toggleBloodFlow);
  $('#btnStetho')?.addEventListener('click', () => setStethoOn(!state.stethoOn));
  $('#btnCloseStetho')?.addEventListener('click', () => setStethoOn(false));
  $$('#stethoHud [data-valve]').forEach(b => b.addEventListener('click', () => setStethoValve(b.dataset.valve)));
  $('#stBreathChk')?.addEventListener('change', e => { state.stethoBreath = !!e.target.checked; });
  $('#stVolRange')?.addEventListener('input', e => { state.stethoVol = Number(e.target.value) / 100; });
  $('#btnDissect')?.addEventListener('click', () => setDissectMode(!state.dissectMode));
  $('#btnCloseDissect')?.addEventListener('click', () => setDissectMode(false));
  $('#btnDissectUndo')?.addEventListener('click', undoPeel);
  $('#btnDissectReset')?.addEventListener('click', resetPeel);
  $('#btnSpread')?.addEventListener('click', () => setSpreadOn(!state.spreadOn));
  $('#btnCloseSpread')?.addEventListener('click', () => setSpreadOn(false));
  $$('#spreadHud [data-spread]').forEach(b => b.addEventListener('click', () => selectSpreadScenario(b.dataset.spread)));
  $('#btnSpreadPlay')?.addEventListener('click', () => {
    if (state.spreadProgress >= 0.99) state.spreadProgress = 0.02;
    state.spreadPlaying = !state.spreadPlaying;
    syncSpreadUi(false);
  });
  $('#btnSpreadReset')?.addEventListener('click', () => {
    state.spreadProgress = 0.02;
    state.spreadPlaying = true;
    engine.setDiseaseSpreadProgress(state.spreadProgress, state.simValues.cardiac.hr);
    syncSpreadUi(true);
    requestRender();
  });
  $('#spProgressRange')?.addEventListener('input', e => {
    state.spreadPlaying = false;
    state.spreadProgress = Number(e.target.value) / 100;
    engine.setDiseaseSpreadProgress(state.spreadProgress, state.simValues.cardiac.hr);
    syncSpreadUi(false);
    requestRender();
  });
  $('#btnCapillaries')?.addEventListener('click', () => {
    state.showCapillaries = !state.showCapillaries;
    engine.setCapillariesVisible(state.showCapillaries);
    refreshBodyVisuals();
    toast(state.showCapillaries ? 'แสดงข่ายหลอดเลือดแดงฝอย 6 เขตสำคัญ' : 'ซ่อนข่ายหลอดเลือดแดงฝอย');
  });
  $('#btnHeadlamp')?.addEventListener('click', () => {
    state.headlampOn = !state.headlampOn;
    engine.setHeadlampEnabled(state.headlampOn);
    syncHudStatus();
    requestRender();
    toast(state.headlampOn ? 'เปิดไฟส่องผ่าตัดและประกายเนื้อเยื่อชุ่มชื้น' : 'ปิดไฟส่องผ่าตัด');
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
    state.dissectStack.length = 0;
    state.isolateId = null; state.dimOthers = false;
    refreshBodyVisuals(); updateCtxButtons(); syncDissectHud();
    toast('คืนโครงสร้างทั้งหมดที่ซ่อนไว้แล้ว');
  };
  $('#btnSnapshot').onclick = () => {
    engine.updateCameraLights();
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
  $('#dosFma')?.addEventListener('click', () => {
    if (!state.selectedId) return;
    if (state.mode === 'citizen') setExperienceMode('academic');
    state.dossierTab = 'refs';
    renderDossier();
  });
  $('#btnCloseDossier').onclick = () => {
    if (!phone()) return clearSelection();
    $('#rightDossier').hidden = true; // phone: only the sheet leaves; ✕ on the bottom bar clears the organ
    onResize();
  };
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
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && state.dissectStack.length) { e.preventDefault(); undoPeel(); }
    else if (e.key === 'Escape') {
      if (state.dissectMode) setDissectMode(false);
      else clearSelection();
    }
    else if (e.key === ' ') { e.preventDefault(); togglePulseState(); }
    else if (e.key.toLowerCase() === 'b') toggleBloodFlow();
    else if (e.key.toLowerCase() === 's') setStethoOn(!state.stethoOn);
    else if (e.key.toLowerCase() === 'x') setDissectMode(!state.dissectMode);
    else if (e.key.toLowerCase() === 'd') setSpreadOn(!state.spreadOn);
    else if (e.key.toLowerCase() === 'r') applyStandardView('fit');
    else if (e.key.toLowerCase() === 'f') $('#btnFullscreen').click();
    else if (['1','2','3','4','5','6'].includes(e.key)) {
      openLeftPanel(['systems','lessons','physiology','imaging','quiz','reference'][Number(e.key) - 1]);
    }
  });

  /* ResizeObserver & Smart On-Demand Render Loop (0% GPU Idle, 60fps Active!) */
  let stageCut = 1; // phone: how much taller than wide the stage is (always 1 on a computer)
  let wasPhone = phone();
  function onResize() {
    const vp = $('#viewport3d');
    const w = Math.max(100, vp.clientWidth), h = Math.max(100, vp.clientHeight);
    const cut = phone() ? Math.max(1, h / w) : 1;
    if (cut !== stageCut) { // a sheet opened or closed: a close-up keeps its size on screen
      if (camCtrl.goalRadius < 2.2) { camCtrl.radius *= cut / stageCut; camCtrl.goalRadius *= cut / stageCut; }
      stageCut = cut;
    }
    if (phone() !== wasPhone) { wasPhone = phone(); refreshBodyVisuals(); } // status lines have a shorter phone wording
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position.set(
      camCtrl.target.x + camCtrl.radius * Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta),
      camCtrl.target.y + camCtrl.radius * Math.cos(camCtrl.phi),
      camCtrl.target.z + camCtrl.radius * Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta)
    );
    camera.lookAt(camCtrl.target);
    camera.updateMatrixWorld();
    engine.updateCameraLights();
    renderer.render(scene, camera);
    layoutBioArc();
    requestRender();
  }
  window.addEventListener('resize', onResize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => onResize()).observe($('#viewport3d'));
    if ($('#bioArcBox')) new ResizeObserver(() => { BC.w = 0; layoutBioArc(); }).observe($('#bioArcBox'));
  }
  new ResizeObserver(syncSegThumbs).observe($('#bottomDock'));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { BC.w = 0; layoutBioArc(); syncSegThumbs(); });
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
      const stepDt = (now - lastAnimRender) / 1000;
      if (state.spreadOn && state.spreadPlaying && state.spreadProgress < 1) {
        state.spreadProgress = Math.min(1, state.spreadProgress + stepDt * 0.095);
        if (state.spreadProgress >= 1) state.spreadPlaying = false;
        syncSpreadUi(false);
      }
      const phys = engine.updateAnimation(stepDt, {
        animate: true,
        hr: state.simValues.cardiac.hr,
        rr: state.simValues.respiratory.rr,
        vt: state.simValues.respiratory.vt,
        spreadProgress: state.spreadOn ? state.spreadProgress : 0
      });
      if (phys) stepStethoscopeAudio(phys.beatPhase, phys.breath, state.simValues.cardiac.hr);
      if (phys && !calm.matches) {
        $('#tcBeat').style.opacity = phys.systole.toFixed(2);
        $('#bcMainVal').style.transform = `scale(${(1 + phys.systole * 0.045).toFixed(3)})`;
        // The line runs at screen rate and leans on the 25fps heart: R reaches the crest as S1 sounds (phase 0.02)
        const lag = phys.beatPhase - 0.02 - beat.pos;
        beat.pos += (lag - Math.round(lag)) * 0.1;
      }
      lastAnimRender = now;
      needsRender = true;
    } else if (!state.animatePulse && state.stethoOn) {
      stepStethoscopeAudio(0, 0, state.simValues.cardiac.hr);
    }
    stepPulseLine(dt);

    if (needsRender) {
      needsRender = false;
      camera.position.set(
        camCtrl.target.x + camCtrl.radius * Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta),
        camCtrl.target.y + camCtrl.radius * Math.cos(camCtrl.phi),
        camCtrl.target.z + camCtrl.radius * Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta)
      );
      camera.lookAt(camCtrl.target);
      camera.updateMatrixWorld();
      engine.updateCameraLights();
      renderer.render(scene, camera);
      updatePinnedLabels();
      if (beamNode && camMoving) placeSysBeam();
    }

    // Live 2D Physiology Simulator Canvas (lightweight 2D canvas, runs smoothly whenever open!)
    if (state.activePanel === 'physiology' && simCanvasRef && document.body.contains(simCanvasRef)) {
      const cfg = window.ImagingAndSim.SIM_CONFIGS[state.activeSim];
      if (cfg) cfg.draw(simCanvasRef.getContext('2d'), simCanvasRef.width, simCanvasRef.height, state.simValues[cfg.id], now / 1000);
    }
  }

  applyTheme(state.theme);
  applyDockLang();
  renderDrawer();
  refreshBodyVisuals();
  onResize();
  requestAnimationFrame(() => { BC.w = 0; layoutBioArc(); });
  if (phone()) {
    applyStandardView('fit');
    camCtrl.target.copy(camCtrl.goalTarget);
    camCtrl.theta = camCtrl.goalTheta; camCtrl.phi = camCtrl.goalPhi; camCtrl.radius = camCtrl.goalRadius;
  }
  restoreFromHash();
  requestAnimationFrame(animate);
}

boot().catch(err => {
  console.error('[Bio-Atlas] Fatal boot error:', err);
  const ml = $('#mlText');
  if (ml) ml.textContent = 'เกิดข้อผิดพลาดในการโหลดโมเดล 3 มิติ: ' + (err && err.message || err);
});
