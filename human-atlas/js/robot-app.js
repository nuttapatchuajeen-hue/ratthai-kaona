/* ═══════════════════════════════════════════════════════════════════════════
   robot-app.js — Robo-Atlas 3D Main Controller (Unitree G1 · H1-2 · NASA Valkyrie)
   Mirrors Bio-Atlas 3D Cyber-Holographic HUD with real URDF kinematics,
   dual orbital arcs, hover beam, glowing telemetry dome, CAD/IR/FEA scanner,
   6 guided engineering lessons, 4 simulators, 3D quiz, and Human comparison!
   ═══════════════════════════════════════════════════════════════════════════ */

import { createRobotStudio } from './robot-engine.js?v=20261226_v7';
import { touchOrbit } from './touch-orbit.js?v=20261224_v1';

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const phone = () => !!window.bioPhone?.on;
const tr = s => window.MDI18N?.t(s) ?? s;   // English text while the page is in EN (../js/i18n.js), Thai otherwise
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

const STORAGE_KEY = 'robo_atlas_state_v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch (_) {}
function normTheme(t) { return (t === 'aurora' || t === 'folio') ? 'aurora' : 'cyber'; }

const state = {
  lang: (() => { try { return localStorage.getItem('md-lang') === 'en' ? 'en' : 'th'; } catch (_) { return 'th'; } })(),
  theme: saved.theme ? normTheme(saved.theme) : 'cyber',
  mode: 'academic',
  modelId: saved.modelId && window.ROBO_MODELS[saved.modelId] ? saved.modelId : 'g1',
  activePanel: 'systems',
  selectedId: null,
  selectedUrdfLink: null,
  selectedUrdfMeta: null,
  hoveredKey: null,
  zoomedKey: null,
  preZoomCam: null,
  dossierTab: 'overview',
  isolateId: null,
  dimOthers: false,
  pinnedIds: new Set(),
  explode: 0,
  hz: 60,
  animatePulse: true,
  poseMode: 'idle',
  showPowerFlow: true,
  showLidarCones: false,
  showHumanGhost: false,
  headlampOn: true,
  stethoOn: false,
  stethoNode: 'core',
  stethoFan: true,
  stethoVol: 0.65,
  dissectMode: false,
  dissectStack: [],
  spreadOn: false,
  spreadId: 'thermal',
  spreadProgress: 0,
  spreadPlaying: true,
  radialOpen: true,
  renderMode: 'anatomical',
  autoSpin: false,
  sliceAxis: 'none',
  sliceNorm: 0.72,
  sliceFlip: false,
  compareOpen: false,
  scanModality: 'cad',
  scanPlane: 'axial',
  scanLabels: true,
  scanPins: [],
  lessonId: null,
  lessonStep: 0,
  completedLessons: new Set(saved.completedLessons || []),
  activeSim: 'power',
  simValues: {
    power:   { loadKg: 5, speedMs: 1.4, slopeDeg: 4 },
    thermal: { ambientC: 26, dutyPct: 65, fanPct: 60 },
    zmp:     { comShiftCm: 2.5, slopeDeg: 6, cadence: 95 },
    vla:     { sensorHz: 30, paramsB: 7, quantBit: 4 }
  },
  quizMode: 'id3d',
  quizCurrent: null,
  quizAnswered: false,
  quizScore: saved.quizScore || { ok: 0, total: 0 },
  expandedSys: new Set(['actuator', 'power'])
};

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      modelId: state.modelId,
      completedLessons: Array.from(state.completedLessons),
      quizScore: state.quizScore
    }));
  } catch (_) {}
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ── Synthesized Web Audio Servo & Core Acoustic Monitor ────────────────── */
const audio = { ctx: null, gain: null, osc: null, osc2: null, noise: null, running: false };
function ensureAudio() {
  if (audio.ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  audio.ctx = new AC();
  audio.gain = audio.ctx.createGain();
  audio.gain.gain.value = 0;
  audio.gain.connect(audio.ctx.destination);
  // Subtle harmonic BLDC servo carrier + reactor hum
  audio.osc = audio.ctx.createOscillator();
  audio.osc.type = 'sine';
  audio.osc.frequency.value = 110;
  const g1 = audio.ctx.createGain(); g1.gain.value = 0.25;
  audio.osc.connect(g1).connect(audio.gain);
  audio.osc.start();

  audio.osc2 = audio.ctx.createOscillator();
  audio.osc2.type = 'triangle';
  audio.osc2.frequency.value = 220;
  const g2 = audio.ctx.createGain(); g2.gain.value = 0.08;
  audio.osc2.connect(g2).connect(audio.gain);
  audio.osc2.start();
  return true;
}
function updateAudio() {
  if (!state.stethoOn) {
    if (audio.gain && audio.ctx) audio.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.08);
    return;
  }
  if (!ensureAudio()) return;
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  const baseF = { core: 92, neural: 185, knee: 138, fan: 260 }[state.stethoNode] || 110;
  const mult = 0.6 + (state.hz / 60) * 0.55;
  audio.osc.frequency.setTargetAtTime(baseF * mult, audio.ctx.currentTime, 0.1);
  audio.osc2.frequency.setTargetAtTime(baseF * mult * (state.stethoFan ? 2.02 : 1.5), audio.ctx.currentTime, 0.1);
  audio.gain.gain.setTargetAtTime(state.stethoVol * 0.18, audio.ctx.currentTime, 0.08);
}

/* ── Telemetry Calculations from Real Robot Model + Hz Load ─────────────── */
function computeTelemetry() {
  const m = window.ROBO_MODELS[state.modelId];
  const f = Math.max(0, Math.min(1, (state.hz - 20) / 140));
  const watts = Math.round(m.nominalW * 0.55 + Math.pow(f, 1.45) * (m.peakW - m.nominalW * 0.55));
  const tempC = Math.round(28 + f * 48 + (state.spreadOn && state.spreadId === 'thermal' ? state.spreadProgress * 0.35 : 0));
  const volt = +(m.voltageV - f * 2.6 - (state.spreadOn && state.spreadId === 'sag' ? state.spreadProgress * 0.08 : 0)).toFixed(1);
  const loadPct = Math.round(12 + f * 86);
  const runtimeH = +(m.batteryWh / Math.max(80, watts)).toFixed(1);
  return { watts, tempC, volt, loadPct, runtimeH };
}

function getZone(hz) {
  if (hz < 45)  return { st: 'brady',    th: 'โหมดประหยัดพลังงาน',    en: 'Eco Standby',    short: 'Eco' };
  if (hz <= 85) return { st: 'live',     th: 'ทำงานปกติ · บัส 1 kHz',    en: 'Nominal 1kHz',   short: 'ปกติ' };
  if (hz <= 125)return { st: 'exercise', th: 'ทำงานแรงบิดสูง', en: 'High Torque',    short: 'โหลดสูง' };
  return              { st: 'tachy',     th: 'โหลดสูงสุด', en: 'Peak Overdrive', short: 'พีค' };
}

function hzToNorm(hz) { return hz <= 60 ? Math.max(-1, (hz - 60) / 40) : Math.min(1, (hz - 60) / 100); }
function normToHz(u) { const c = Math.max(-1, Math.min(1, u)); return Math.round(c <= 0 ? 60 + c * 40 : 60 + c * 100); }

async function boot() {
  document.documentElement.setAttribute('data-theme', state.theme);
  $('#btnLang').textContent = state.lang.toUpperCase();
  $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.remove('on'));

  const canvas = $('#glCanvas');
  const activeClipPlanes = [];
  const loaderEl = $('#modelLoader');
  const mlFill = $('#mlFill');
  const mlText = $('#mlText');

  const engine = await createRobotStudio(canvas, activeClipPlanes, (pct, msg) => {
    if (mlFill) mlFill.style.width = pct + '%';
    if (mlText) mlText.textContent = msg;
  });

  const T = engine.THREE;
  const { renderer, scene, camera, sliceFrame } = engine;
  const clipPlane = new T.Plane(new T.Vector3(0, -1, 0), 99);

  if (state.modelId !== 'g1') {
    await engine.loadModel(state.modelId);
  }
  engine.setThemeLights(state.theme);

  if (loaderEl) {
    loaderEl.classList.add('done');
    setTimeout(() => { loaderEl.hidden = true; }, 380);
  }

  /* Smooth Damped Orbit / Pan / Zoom Camera Controller */
  const camCtrl = {
    target: new T.Vector3(0, 0.66, 0),
    goalTarget: new T.Vector3(0, 0.66, 0),
    theta: 0.18, goalTheta: 0.18,
    phi: 1.48, goalPhi: 1.48,
    radius: 3.1, goalRadius: 3.1,
    dragging: false, panning: false, moved: 0, lx: 0, ly: 0
  };

  function getModelOverview() {
    const h = engine.getHeightM();
    const midY = h * 0.48;
    const dist = Math.max(2.65, h * 2.18);
    return { midY, dist };
  }

  function setCameraPreset(posArr, tgtArr) {
    const tgt = new T.Vector3(tgtArr[0], tgtArr[1], tgtArr[2]);
    const off = new T.Vector3(posArr[0] - tgt.x, posArr[1] - tgt.y, posArr[2] - tgt.z);
    const r = Math.max(0.10, off.length());
    camCtrl.goalTarget.copy(tgt);
    camCtrl.goalRadius = r;
    camCtrl.goalTheta = Math.atan2(off.x, off.z);
    camCtrl.goalPhi = Math.max(0.10, Math.min(Math.PI - 0.10, Math.acos(Math.max(-1, Math.min(1, off.y / r)))));
  }

  function applyStandardView(name) {
    state.autoSpin = false;
    state.zoomedKey = null;
    state.preZoomCam = null;
    $('#btnAutoSpin')?.classList.remove('on');
    $('#rrSpin')?.classList.remove('on');
    const { midY, dist } = getModelOverview();
    const d = phone() ? dist * 1.15 : dist;
    if (name === 'front') setCameraPreset([0, midY + 0.04, d], [0, midY, 0]);
    else if (name === 'back') setCameraPreset([0, midY + 0.04, -d], [0, midY, 0]);
    else if (name === 'side') setCameraPreset([d, midY + 0.04, 0.08], [0, midY, 0]);
    else if (name === 'top') setCameraPreset([0, midY + d * 0.95, 0.35], [0, midY, 0]);
    else setCameraPreset([d * 0.16, midY + 0.06, d], [0, midY, 0]);
  }
  applyStandardView('fit');

  function focusPart(partId, zaName = null) {
    const meta = window.ROBO_PART_MAP[partId];
    if (meta && !engine.getSystemVisible(meta.system)) {
      engine.setSystemVisible(meta.system, true);
      syncRadialHud();
    }
    const { center, radius } = engine.getWorldCenter(partId, zaName);
    const tanHalf = Math.tan((camera.fov * 0.5) * Math.PI / 180);
    const narrow = phone() ? Math.min(1, camera.aspect) : 1;
    const dist = Math.max(0.28, Math.min(1.45 / narrow, (radius / (tanHalf * narrow)) * 1.65));
    const dir = new T.Vector3(Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta), 0.12, Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta));
    if (dir.lengthSq() < 0.01) dir.set(0.22, 0.12, 1);
    dir.normalize();
    setCameraPreset([center.x + dir.x * dist, center.y + dir.y * dist, center.z + dir.z * dist], [center.x, center.y, center.z]);
  }

  /* Raycaster & Pointer Interactions */
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();
  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(engine.getPickables(), false);
    const ghostShell = engine.getSystemOpacity('armor') < 70 || state.renderMode === 'xray';
    let fallbackShell = null;
    for (const h of hits) {
      if (activeClipPlanes.length && activeClipPlanes[0].distanceToPoint(h.point) < 0) continue;
      const u = h.object.userData;
      if (!u || !u.structId) continue;
      const res = { partId: u.structId, zaName: u.zaName, urdfMeta: u, point: h.point.clone() };
      if (ghostShell && u.isShell && !state.dissectMode) {
        if (!fallbackShell) fallbackShell = res;
        continue;
      }
      return res;
    }
    return fallbackShell;
  }

  function orbitBy(dx, dy) {
    camCtrl.goalTheta -= dx * 0.0075;
    camCtrl.goalPhi = Math.max(0.10, Math.min(Math.PI - 0.10, camCtrl.goalPhi - dy * 0.0065));
  }
  function panBy(dx, dy) {
    const panScale = camCtrl.radius * 0.0014;
    const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0);
    const up = new T.Vector3().setFromMatrixColumn(camera.matrix, 1);
    camCtrl.goalTarget.addScaledVector(right, -dx * panScale);
    camCtrl.goalTarget.addScaledVector(up, dy * panScale);
  }
  function dollyBy(factor) { camCtrl.goalRadius = Math.max(0.20, Math.min(6.0, camCtrl.goalRadius * factor)); }
  function stopAutoSpin() { state.autoSpin = false; $('#btnAutoSpin')?.classList.remove('on'); $('#rrSpin')?.classList.remove('on'); }

  function pickOrPeelAt(clientX, clientY) {
    const hit = pickAt(clientX, clientY);
    if (!hit) return;
    // Check 3D Identification Quiz mode first!
    if (state.activePanel === 'quiz' && state.quizMode === 'id3d' && state.quizCurrent && !state.quizAnswered && !$('#workspace').classList.contains('drawer-closed')) {
      answerQuiz3D(hit.partId);
      return;
    }
    if (state.dissectMode) {
      const key = hit.zaName || hit.partId;
      engine.hidePart(key);
      state.dissectStack.push({ key, label: hit.zaName || hit.partId });
      syncDissectHud();
      toast(`ถอดชิ้นส่วน: ${key}`);
      return;
    }
    const hitKey = hit.zaName || hit.partId;
    if (state.zoomedKey && state.zoomedKey === hitKey) {
      clearSelection(true);
    } else {
      state.preZoomCam = { target: camCtrl.goalTarget.clone(), theta: camCtrl.goalTheta, phi: camCtrl.goalPhi, radius: camCtrl.goalRadius };
      state.zoomedKey = hitKey;
      selectPart(hit.partId, true, hit.zaName, hit.urdfMeta);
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
    camCtrl.moved = 0; camCtrl.lx = e.clientX; camCtrl.ly = e.clientY;
    stopAutoSpin();
  });
  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    if (camCtrl.dragging) {
      const dx = e.clientX - camCtrl.lx, dy = e.clientY - camCtrl.ly;
      camCtrl.moved += Math.hypot(dx, dy);
      camCtrl.lx = e.clientX; camCtrl.ly = e.clientY;
      if (camCtrl.panning) panBy(dx, dy); else orbitBy(dx, dy);
      $('#hoverTip').hidden = true;
      return;
    }
    const now = performance.now();
    if (now - hoverThrottle < 55) return;
    hoverThrottle = now;
    const hit = pickAt(e.clientX, e.clientY);
    const hk = hit ? (hit.zaName || hit.partId) : null;
    if (hk !== state.hoveredKey) {
      state.hoveredKey = hk;
      engine.setSelection(state.selectedUrdfLink || state.selectedId, state.hoveredKey);
    }
    const tip = $('#hoverTip');
    if (hit) {
      const meta = window.ROBO_PART_MAP[hit.partId];
      const sys = window.ROBO_SYS_MAP[meta?.system || 'chassis'];
      $('#htDot').style.background = state.dissectMode ? '#fb7185' : sys.color;
      $('#htTh').textContent = tr(state.dissectMode ? `ถอดชิ้นส่วน: ${meta ? meta.th : hit.zaName}` : (meta?.th || hit.zaName));   // tr() first: the tip is measured below
      const jTorque = hit.urdfMeta?.urdfJoint?.effort ? ` · ${hit.urdfMeta.urdfJoint.effort} N·m` : '';
      $('#htEn').textContent = tr(`${hit.zaName}${jTorque} · ${state.zoomedKey === hk ? 'คลิกซ้ำเพื่อซูมออก' : 'คลิกเพื่อดูรายละเอียด'}`);
      tip.hidden = false;
      const tipL = Math.max(8, Math.min(rect.width - tip.offsetWidth - 8, e.clientX - rect.left + 16));
      let tipT = Math.max(8, e.clientY - rect.top - 44);
      // Keep clear of the status pills at the top of the stage
      document.querySelectorAll('#stageMeta .meta-pill:not([hidden])').forEach(p => {
        const r = p.getBoundingClientRect();
        const pl = r.left - rect.left, pr = r.right - rect.left, pt = r.top - rect.top, pb = r.bottom - rect.top;
        if (tipL < pr + 6 && tipL + tip.offsetWidth > pl - 6 && tipT < pb + 6 && tipT + tip.offsetHeight > pt - 6) tipT = pb + 8;
      });
      tip.style.left = tipL + 'px';
      tip.style.top = tipT + 'px';
      canvas.style.cursor = state.dissectMode ? 'crosshair' : (state.zoomedKey === hk ? 'zoom-out' : 'zoom-in');
      // Update left height gauge dynamically to hovered point height!
      const hPct = Math.max(0, Math.min(100, (hit.point.y / Math.max(0.5, engine.getHeightM())) * 100));
      if ($('#hgMarker')) $('#hgMarker').style.bottom = hPct.toFixed(1) + '%';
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
  canvas.addEventListener('wheel', e => { e.preventDefault(); dollyBy(e.deltaY > 0 ? 1.11 : 0.90); }, { passive: false });
  /* ── Glowing Curved Semicircular Telemetry Dome (#bioArcConsole) ──────── */
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const BC_OFFSET = !!(window.CSS && CSS.supports && CSS.supports('offset-path', 'path("M0 0L1 1")'));
  const BC = { w: 0, h: 0, k: 0, P: null, S: 0, cx: 0, top: 0, fy: 0, a: 0, b: 0, s0: 0, sr: 0, angMin: -1, angMax: 1, reach: 1, unit: 1, amp: 0, speed: 0 };
  // Crisp synthetic telemetry pulse waveform along the curved dome arc
  const BEAT_SHAPE = [[-26, 0.16, 5], [-6, -0.18, 2.4], [0, 1.0, 2.8], [7, -0.32, 2.6], [30, 0.24, 8]];
  const beat = { pos: 0, amp: 0, u: 0, shownHz: state.hz };

  function beatHeight(x) {
    let y = 0;
    for (const [c, h, w] of BEAT_SHAPE) y += h * Math.exp(-((x - c) ** 2) / (2 * w * w));
    return y;
  }
  function bcAt(s) {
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
  function beatFade(s) {
    const p = bcAt(s), v = Math.max(0, Math.min(1, (0.8 - Math.hypot(p.x - BC.cx, p.y - BC.top) / BC.reach) / 0.45));
    return v * v * (3 - 2 * v);
  }
  function pulsePath(s0, s1, R, gap) {
    let wave = null, size = 0;
    const at = (s, j = 0) => {
      const n = Math.round((s - R) / gap), peak = R + gap * n;
      if (n !== wave) { wave = n; size = beat.amp * BC.amp * beatFade(peak); }
      const x = (s - peak) / BC.unit, h = size && Math.abs(x - 8) < 58 ? size * beatHeight(x) : 0;
      if (!h && j % 4) return null;
      const p = bcAt(s);
      return [p.x + p.nx * h, p.y + p.ny * h];
    };
    let a = at(s0), d = `M${a[0].toFixed(2)} ${a[1].toFixed(2)}`;
    const to = (b, end) => {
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
    if (!BC.P) return;
    const mid = BC.S / 2, gap = BC.speed * 60 / Math.max(20, beat.shownHz), off = beat.pos - Math.round(beat.pos), R = mid + off * gap;
    const svg = $('#bcSvg'), d = pulsePath(0, BC.S, R, gap);
    svg.querySelector('.tc-track').setAttribute('d', d);
    const ends = [mid, mid + beat.u * BC.sr].sort((p, q) => p - q);
    svg.querySelector('.tc-fill').setAttribute('d', Math.abs(beat.u) > 0.01 ? pulsePath(...ends, R, gap) : '');
    const lit = svg.querySelector('.tc-lit'), level = beat.amp * beatFade(R) * Math.min(1, (0.5 - Math.abs(off)) / 0.12);
    lit.style.opacity = level.toFixed(3);
    if (level < 0.004) return;
    const c = bcAt(R), g = $('#bcLitGrad');
    g.setAttribute('cx', c.x.toFixed(1));
    g.setAttribute('cy', c.y.toFixed(1));
    for (const p of lit.children) p.setAttribute('d', d);
  }
  function layoutBioArc() {
    const box = $('#bioArcBox'), knob = $('#bcKnob'), head = $('#bioDome .tc-head'), foot = $('#bioDome .tc-foot');
    if (!box || !knob || !head || !foot) return;
    const w = box.clientWidth, h = box.clientHeight, k = knob.offsetWidth || 26;
    if (!w || (w === BC.w && h === BC.h && k === BC.k)) return;
    BC.w = w; BC.h = h; BC.k = k;
    const hs = getComputedStyle(head);
    const side = parseFloat(hs.getPropertyValue('--tc-side')) || 124;
    const top = k / 2 + 16;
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
      p.nx = (r.y - q.y) / l; p.ny = (q.x - r.x) / l;
    });
    const S = P[N].s, mid = S / 2, unit = Math.max(0.6, Math.min(1, S / 380));
    const drop = a < 130 ? 28 : b, reach = Math.hypot(a * Math.sqrt(1 - (1 - drop / b) ** 2), drop);
    Object.assign(BC, { P, S, top, reach, unit, amp: 20 * unit, speed: S / 0.95 });
    const yLim = head.offsetTop + parseFloat(hs.paddingTop) + 6;
    let i = 0; while (i < N / 2 && P[i].y > yLim) i++;
    const sr = Math.max(64, mid - P[i].s);
    BC.s0 = mid - sr; BC.sr = sr;
    const pL = bcAt(mid - sr), pR = bcAt(mid + sr);
    BC.angMin = Math.atan2((pL.x - cx) / a, (fy - pL.y) / b);
    BC.angMax = Math.atan2((pR.x - cx) / a, (fy - pR.y) / b);
    const range = bcPath(mid - sr, mid + sr);
    const svg = $('#bcSvg');
    svg.querySelector('.tc-hit')?.setAttribute('d', bcPath(Math.max(0, mid - sr - 16), Math.min(S, mid + sr + 16)));
    for (const [id, attr, v] of [['#bcGrad', 'cx', cx], ['#bcGrad', 'cy', top], ['#bcGrad', 'r', reach], ['#bcLitGrad', 'r', 60 * unit]]) {
      $(id).setAttribute(attr, v.toFixed(1));
    }
    let ticks = '';
    for (let step = -10; step <= 10; step++) {
      const p = bcAt(mid + (step / 10) * sr);
      const r0 = k / 2 - 8, r1 = r0 + (step === 0 ? 7 : (step % 5 === 0 ? 4.5 : 2.5));
      ticks += `<line data-u="${(step / 10).toFixed(2)}" x1="${(p.x + p.nx * r0).toFixed(1)}" y1="${(p.y + p.ny * r0).toFixed(1)}" x2="${(p.x + p.nx * r1).toFixed(1)}" y2="${(p.y + p.ny * r1).toFixed(1)}"${step === 0 ? ' class="mid"' : ''}/>`;
    }
    svg.querySelector('.tc-ticks').innerHTML = ticks;
    if (BC_OFFSET) knob.style.offsetPath = `path('${range}')`;
    drawPulseLine();
    placeBioKnob();
  }
  function placeBioKnob() {
    if (!BC.P) return;
    const u = hzToNorm(state.hz), knob = $('#bcKnob'), f = (u + 1) / 2;
    if (BC_OFFSET) knob.style.offsetDistance = (f * 100).toFixed(3) + '%';
    else { const p = bcAt(BC.s0 + f * 2 * BC.sr); knob.style.transform = `translate(${(p.x - BC.k / 2).toFixed(1)}px,${(p.y - BC.k / 2).toFixed(1)}px)`; }
    const ticksEl = $('#bcSvg .tc-ticks');
    if (ticksEl) for (const c of ticksEl.children) {
      const cu = parseFloat(c.dataset.u);
      c.classList.toggle('on', Math.abs(u) > 0.01 && cu * u > 0 && Math.abs(cu) <= Math.abs(u) + 0.02);
    }
  }
  function setHz(hz) {
    state.hz = Math.max(20, Math.min(160, Math.round(hz)));
    if ($('#pulseRange')) $('#pulseRange').value = state.hz;
    syncHudStatus();
    placeBioKnob();
    updateAudio();
    if (state.compareOpen) drawScan();
  }
  function bcPickFromPointer(e) {
    if (!BC.P) return;
    const r = $('#bioArcBox').getBoundingClientRect();
    const ang = Math.atan2((e.clientX - r.left - BC.cx) / BC.a, (BC.fy - (e.clientY - r.top)) / BC.b);
    const norm = Math.max(0, Math.min(1, (ang - BC.angMin) / ((BC.angMax - BC.angMin) || 1)));
    let hz = normToHz(norm * 2 - 1);
    if (Math.abs(hz - 60) <= 3) hz = 60;
    if (!state.animatePulse) state.animatePulse = true;
    setHz(hz);
  }

  /* ── Sync All HUD Badges, Telemetry, Floor Color, & Radial Nodes ──────── */
  function syncHudStatus() {
    const m = window.ROBO_MODELS[state.modelId];
    const tel = computeTelemetry();
    const zone = getZone(state.hz);
    const hudSt = !state.animatePulse ? 'pause'
                : state.renderMode === 'xray' ? 'xray'
                : state.sliceAxis !== 'none' ? 'slice'
                : zone.st;
    document.documentElement.setAttribute('data-bio-st', hudSt);
    const ringCss = hudSt === 'tachy' ? '#fb7185' : hudSt === 'exercise' ? '#ffb454' : hudSt === 'brady' ? '#60a5fa' : hudSt === 'xray' ? '#a78bfa' : null;
    engine.setPulseTint(ringCss, !state.animatePulse);

    const visSys = window.ROBO_SYSTEMS.filter(s => engine.getSystemVisible(s.id)).length;
    const realCnt = engine.getActiveRig()?.urdfMeshCount || 0;
    $('#metaStats').textContent = `${m.nameTh} · ${visSys}/9 ระบบ · ${realCnt} ชิ้นส่วนจริง · ${m.activeDof} DOF`;
    if ($('#hgTop')) $('#hgTop').textContent = m.heightCm;

    $('#bcLeftStat').textContent = `PWR ${tel.watts} W`;
    $('#bcRightStat').textContent = `TEMP ${tel.tempC} °C`;
    $('#bcModeTag').textContent = state.renderMode === 'xray' ? 'X-Ray' : state.renderMode === 'wireframe' ? 'โครงเส้น' : 'สมจริง';

    const mainVal = $('#bcMainVal'), mainSub = $('#bcMainSub');
    if (!state.animatePulse) {
      mainVal.textContent = 'พักระบบ';
      mainSub.textContent = `${state.hz} Hz · คลิกเพื่อทำงานต่อ`;
      $('#tcBeat').style.opacity = '0';
    } else {
      mainVal.textContent = `${Math.round(beat.shownHz)} Hz`;
      mainSub.textContent = phone() ? zone.th : `${zone.th} · ${tel.volt}V · ${tel.loadPct}% โหลด`;
    }
    if ($('#bcMiniTxt')) $('#bcMiniTxt').textContent = state.animatePulse ? `${state.hz} Hz · ${tel.watts}W · ${tel.tempC}°C` : `พักระบบ (${state.hz} Hz)`;
    if ($('#stBpmLbl')) $('#stBpmLbl').textContent = `${state.hz} Hz · ${tel.watts}W`;

    $('#bcPulseDot')?.classList.toggle('on', state.animatePulse && state.hz === 60);
    $('#bcMiniPulse')?.classList.toggle('on', state.animatePulse);
    $('#btnAnimPulse')?.classList.toggle('on', state.animatePulse);
    $('#btnBloodFlow')?.classList.toggle('on', state.showPowerFlow);
    $('#rrBloodFlow')?.classList.toggle('on', state.showPowerFlow);
    $('#btnStetho')?.classList.toggle('on', state.stethoOn);
    $('#rrStetho')?.classList.toggle('on', state.stethoOn);
    $('#btnDissect')?.classList.toggle('on', state.dissectMode);
    $('#rrDissect')?.classList.toggle('on', state.dissectMode);
    $('#btnSpread')?.classList.toggle('on', state.spreadOn);
    $('#rrSpread')?.classList.toggle('on', state.spreadOn);
    $('#rrXray')?.classList.toggle('on', state.renderMode === 'xray');
    $('#rrSlice')?.classList.toggle('on', state.sliceAxis !== 'none');
    $('#rrRadial')?.classList.toggle('on', state.radialOpen);
    $('#radialHud')?.classList.toggle('hidden-hud', !state.radialOpen);
    $('#btnAutoSpin')?.classList.toggle('on', state.autoSpin);
    $('#rrSpin')?.classList.toggle('on', state.autoSpin);
    $('#btnHeadlamp')?.classList.toggle('on', state.headlampOn);
    $('#btnHumanGhost')?.classList.toggle('on', state.showHumanGhost);
    $('#btnLidarCones')?.classList.toggle('on', state.showLidarCones);
    $('#btnArmorGhost')?.classList.toggle('on', engine.getSystemOpacity('armor') < 70);
    $$('[data-hr-preset]').forEach(b => b.classList.toggle('on', Math.abs(Number(b.dataset.hrPreset) - state.hz) <= 2));
    $$('[data-pose]').forEach(b => b.classList.toggle('on', b.dataset.pose === state.poseMode));
    $$('[data-model-btn]').forEach(b => b.classList.toggle('on', b.dataset.modelBtn === state.modelId));
    $$('.dock-btn[data-render]').forEach(b => b.classList.toggle('on', b.dataset.render === state.renderMode));
    $('#btnUnhideAll').hidden = engine.getHiddenCount() === 0;
    syncRadialHud();
  }

  function syncRadialHud() {
    $$('#radialHud .r-node[data-rad-sys]').forEach(btn => {
      const id = btn.dataset.radSys.trim();
      const on = engine.getSystemVisible(id);
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ── Hover Spotlight Beam from Orbital Node to 3D Robot Subsystem ─────── */
  let beamNode = null, hoverTimer = 0;
  const beamVec = new T.Vector3();
  function placeSysBeam() {
    if (!beamNode) return;
    const box = $('#viewport3d').getBoundingClientRect();
    const dot = beamNode.querySelector('.r-node-dot').getBoundingClientRect();
    const sysId = beamNode.dataset.radSys.trim();
    beamVec.copy(engine.getSystemPoint(sysId)).project(camera);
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
        const id = btn.dataset.radSys.trim();
        const isVis = engine.getSystemVisible(id);
        svg.style.setProperty('--nc', nc);
        svg.classList.toggle('off-sys', !isVis);
        engine.setSystemFocus(isVis ? [id] : null, nc);
        placeSysBeam();
      } else {
        svg.classList.remove('on', 'off-sys');
        engine.setSystemFocus(null);
      }
    }, btn ? 100 : 60);
  }
  $$('#radialHud .r-node[data-rad-sys]').forEach(btn => {
    btn.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') spotlightSystem(btn); });
    btn.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') spotlightSystem(null); });
    btn.addEventListener('click', () => {
      const id = btn.dataset.radSys.trim();
      engine.setSystemVisible(id, !engine.getSystemVisible(id));
      syncHudStatus();
      if (state.activePanel === 'systems') renderDrawer();
      toast(`${engine.getSystemVisible(id) ? 'เปิด' : 'ซ่อน'}ระบบ: ${window.ROBO_SYS_MAP[id]?.th || id}`);
    });
  });

  /* ── Switch Between Real Open-Source Robots (Unitree G1 / H1-2 / Valkyrie) */
  async function switchRobotModel(modelId) {
    if (!window.ROBO_MODELS[modelId] || modelId === state.modelId) return;
    const loader = $('#modelLoader');
    if (loader) { loader.hidden = false; loader.classList.remove('done'); }
    state.modelId = modelId;
    clearSelection(false);
    state.dissectStack = [];
    syncDissectHud();
    await engine.loadModel(modelId);
    engine.setExplode(state.explode);
    engine.setPoseMode(state.poseMode);
    engine.setRenderMode(state.renderMode);
    engine.setHumanGhost(state.showHumanGhost);
    engine.setLidarCones(state.showLidarCones);
    engine.setPowerFlow(state.showPowerFlow);
    applyStandardView('fit');
    syncHudStatus();
    renderDrawer();
    if (state.compareOpen) drawScan();
    if (loader) { loader.classList.add('done'); setTimeout(() => { loader.hidden = true; }, 320); }
    persist();
    const m = window.ROBO_MODELS[modelId];
    toast(`สลับเป็น ${m.nameTh} (${m.heightCm} ซม. · ${m.weightKg} กก. · ${m.activeDof} DOF)`);
  }
  $$('[data-model-btn]').forEach(b => b.addEventListener('click', () => switchRobotModel(b.dataset.modelBtn)));

  /* ── Selection & Right Engineering Dossier ────────────────────────────── */
  function selectPart(partId, doFocus = true, zaName = null, urdfMeta = null) {
    const meta = window.ROBO_PART_MAP[partId];
    if (!meta) return;
    state.selectedId = partId;
    state.selectedUrdfLink = zaName || null;
    state.selectedUrdfMeta = urdfMeta || null;
    engine.setSelection(zaName || partId, state.hoveredKey);
    if (doFocus) focusPart(partId, zaName);
    renderDossier();
    $('#rightDossier').hidden = false;
    $('#ctxBar').hidden = false;
    $('#ctxName').textContent = zaName && zaName !== meta.th ? `${meta.th} (${zaName})` : meta.th;
    window.bioPhone?.info?.();
    onResize();
  }
  function clearSelection(doResetCam = false) {
    state.selectedId = null; state.selectedUrdfLink = null; state.selectedUrdfMeta = null;
    state.zoomedKey = null; state.isolateId = null; state.dimOthers = false;
    engine.setSelection(null, null); engine.setIsolate(null); engine.setDimOthers(false);
    $('#rightDossier').hidden = true;
    $('#ctxBar').hidden = true;
    if (doResetCam) {
      if (state.preZoomCam) {
        camCtrl.goalTarget.copy(state.preZoomCam.target);
        camCtrl.goalTheta = state.preZoomCam.theta;
        camCtrl.goalPhi = state.preZoomCam.phi;
        camCtrl.goalRadius = state.preZoomCam.radius;
        state.preZoomCam = null;
      } else applyStandardView('fit');
    }
    onResize();
  }

  function renderDossier() {
    const meta = window.ROBO_PART_MAP[state.selectedId];
    if (!meta) return;
    const sys = window.ROBO_SYS_MAP[meta.system];
    const m = window.ROBO_MODELS[state.modelId];
    const u = state.selectedUrdfMeta;

    $('#dosSysPill').textContent = sys.th;
    $('#dosSysPill').style.borderColor = sys.color;
    $('#dosSysPill').style.color = sys.color;
    const shortTag = u?.urdfJoint?.name || (!u?.isInternal && state.selectedUrdfLink) || meta.id;
    $('#dosFma').textContent = shortTag;
    $('#dosRegion').textContent = meta.region;
    $('#dosTh').textContent = meta.th;
    $('#dosEn').textContent = meta.en;
    $('#dosLa').textContent = u?.urdfJoint ? `Joint: ${u.urdfJoint.name} · ${m.nameTh}` : `${m.nameTh} · ${m.maker}`;

    const sub = $('#dosSubpart');
    if (u && (u.urdfJoint || u.urdfMass)) {
      const j = u.urdfJoint;
      const bits = [];
      if (u.urdfMass) bits.push(`มวล <b>${u.urdfMass} กก.</b>`);
      if (j) {
        if (j.effort) bits.push(`แรงบิดสูงสุด <b>${j.effort} N·m</b>`);
        if (j.velocity) bits.push(`ความเร็ว <b>${j.velocity} rad/s</b>`);
        if (j.motor) bits.push(`ชุดขับ <b>${j.motor}</b>`);
      }
      sub.innerHTML = bits.join(' · ');
      sub.hidden = !bits.length;
    } else sub.hidden = true;

    $$('#dosTabs button').forEach(b => b.classList.toggle('on', b.dataset.dtab === state.dossierTab));
    const body = $('#dosBody');
    const isCit = state.mode === 'citizen';

    if (state.dossierTab === 'overview') {
      const specItems = Object.entries(meta.specs || {}).map(([k, v]) => `<li><strong>${esc(k.toUpperCase())}</strong>${esc(v)}</li>`).join('');
      const jointBox = u?.urdfJoint ? `
        <div class="card teal">
          <h4>พารามิเตอร์ข้อต่อ · ${esc(m.nameTh)}</h4>
          <ul class="kv-list">
            <li><strong>ข้อต่อ</strong>${esc(u.urdfJoint.name)} (${esc(u.urdfJoint.type)})</li>
            <li><strong>แรงบิด / ความเร็ว</strong>${u.urdfJoint.effort ?? '—'} N·m · ${u.urdfJoint.velocity ?? '—'} rad/s</li>
            <li><strong>ช่วงมุมหมุน</strong>${u.urdfJoint.lower != null ? (u.urdfJoint.lower * 57.296).toFixed(1) + '° ถึง ' + (u.urdfJoint.upper * 57.296).toFixed(1) + '°' : 'Continuous'}</li>
            <li><strong>แกนหมุน</strong>[${(u.urdfJoint.axis || [0,0,1]).join(', ')}] · มอเตอร์: ${esc(u.urdfJoint.motor || 'PMSM')}</li>
          </ul>
        </div>` : '';
      body.innerHTML = `
        <div class="card" style="--pc:${sys.color}">
          <h4>${isCit ? 'คำอธิบายทั่วไป' : 'โครงสร้างและหลักการทำงาน'}</h4>
          <p>${esc(isCit ? meta.citizen : meta.overview)}</p>
        </div>
        ${jointBox}
        <div class="card" style="--pc:#38bdf8">
          <h4>สเปกทางเทคนิคหลัก</h4>
          <ul class="kv-list">${specItems}</ul>
        </div>`;
    } else if (state.dossierTab === 'vascular') {
      body.innerHTML = `
        <div class="card crimson">
          <h4>แหล่งจ่ายพลังงาน & สัญญาณ (${esc(m.nameTh)})</h4>
          <ul class="kv-list">
            <li><strong>ระบบไฟหลัก</strong>${esc(m.batterySpec)}</li>
            <li><strong>การสื่อสารบัส</strong>${esc(m.busSpec)}</li>
            <li><strong>กำลังไฟทำงาน</strong>ปกติ ${m.nominalW} W · พีคสูงสุด ${m.peakW} W</li>
            <li><strong>คอมพิวเตอร์ควบคุม</strong>${esc(m.computeSpec)}</li>
          </ul>
        </div>`;
    } else if (state.dossierTab === 'physio') {
      body.innerHTML = `
        <div class="card teal">
          <h4>จลนศาสตร์และการควบคุม</h4>
          <p>${esc(meta.kinematics)}</p>
        </div>
        <div class="card">
          <h4>ค่าของรุ่นปัจจุบัน (${esc(m.nameTh)})</h4>
          <ul class="kv-list">
            <li><strong>ความสูง / น้ำหนัก URDF</strong>${m.heightCm} ซม. / ${m.weightKg} กก.</li>
            <li><strong>จำนวนแกนอิสระ (DOF)</strong>${m.activeDof} แกนทั้งหมด (${m.bodyDof ? `${m.bodyDof} ตัว + มือ` : `ไฟล์ URDF แยกเป็น ${m.urdfJoints} ข้อต่อ · มือ`} ${esc(m.handDof)})</li>
            <li><strong>แรงบิดข้อเข่าสูงสุด</strong>${m.maxKneeTorqueNm} N·m · รับน้ำหนักบรรทุก ${m.payloadKg} กก.</li>
          </ul>
        </div>`;
    } else if (state.dossierTab === 'clinical') {
      body.innerHTML = `
        <div class="card teal">
          <h4>เทียบกับกายวิภาคมนุษย์ (Bio-Atlas 3D)</h4>
          <p><strong>อวัยวะที่เทียบเคียง:</strong> ${esc(meta.bioEq)}</p>
          <p>${esc(meta.bioNote)}</p>
          <a class="btn-sm primary" href="index.html" style="display:inline-flex;margin-top:6px">เปิดดูอวัยวะจริงใน Bio-Atlas →</a>
        </div>
        <div class="card amber">
          <h4>การบำรุงรักษาและข้อควรระวัง</h4>
          <p>${esc(meta.maintenance)}</p>
        </div>`;
    } else if (state.dossierTab === 'etym') {
      body.innerHTML = `
        <div class="card">
          <h4>คำศัพท์และรหัสวิศวกรรม</h4>
          <p>${esc(meta.etym)}</p>
          <p><strong>รหัสอ้างอิง:</strong> ${esc(meta.code)} · <strong>ระบบ:</strong> ${esc(sys.en)}</p>
        </div>`;
    } else {
      body.innerHTML = `
        <div class="card">
          <h4>แหล่งข้อมูลและไฟล์ URDF อ้างอิง</h4>
          <ul class="kv-list">
            <li><strong>ผู้ผลิต / โครงการ</strong>${esc(m.maker)}</li>
            <li><strong>Open-Source URDF</strong>${esc(m.origin)}</li>
            <li><strong>แหล่งอ้างอิงสาธารณะ</strong>Unitree Robotics (` + '`unitree_ros`' + ` BSD) &amp; NASA Johnson Space Center (` + '`val_description`' + ` Open Release)</li>
          </ul>
        </div>`;
    }
  }
  /* ── Left Collapsible Drawer (All 6 Panels!) ──────────────────────────── */
  const PANEL_META = {
    systems:    ['ROBOTICS LAYERS',  'ระบบหุ่นยนต์ 9 ระบบ & URDF'],
    lessons:    ['GUIDED TOURS',     'บทเรียนวิศวกรรม 6 ชุด'],
    physiology: ['PHYSICS SIMULATORS','ห้องจำลองวิศวกรรมเรียลไทม์'],
    imaging:    ['CAD / THERMAL IR', 'ภาพตัดขวาง CAD · IR · FEA'],
    quiz:       ['3D & CASE QUIZ',   'แบบทดสอบวิศวกรรมหุ่นยนต์'],
    reference:  ['BIO ↔ ROBOT REF',  'เทียบกายวิภาคคน & อ้างอิง URDF']
  };

  function openPanel(panelId) {
    const ws = $('#workspace');
    if (state.activePanel === panelId && !ws.classList.contains('drawer-closed')) {
      ws.classList.add('drawer-closed');
      $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.remove('on'));
      onResize();
      return;
    }
    state.activePanel = panelId;
    ws.classList.remove('drawer-closed');
    $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.toggle('on', b.dataset.panel === panelId));
    const [k, t] = PANEL_META[panelId] || ['ROBO-ATLAS', 'ข้อมูล'];
    $('#drawerKicker').textContent = k;
    $('#drawerTitle').textContent = t;
    renderDrawer();
    onResize();
  }

  function renderDrawer() {
    const body = $('#drawerBody');
    if (!body) return;
    const m = window.ROBO_MODELS[state.modelId];

    if (state.activePanel === 'systems') {
      const rig = engine.getActiveRig();
      const rows = window.ROBO_SYSTEMS.map((s, idx) => {
        const vis = engine.getSystemVisible(s.id);
        const op = engine.getSystemOpacity(s.id);
        const exp = state.expandedSys.has(s.id);
        const parts = window.ROBO_PARTS.filter(p => p.system === s.id);
        const cnt = parts.length;
        const pills = parts.map(p => `<button type="button" class="s-link${state.selectedId === p.id ? ' on' : ''}" data-pick-part="${p.id}">${esc(p.th.split(' (')[0])}</button>`).join('');
        return `
          <div class="sys-row holo-in${vis ? ' active' : ''}" style="--pc:${s.color};--hi:${idx}">
            <div class="sys-row-top">
              <input class="sys-chk" type="checkbox" data-sys-chk="${s.id}" ${vis ? 'checked' : ''} aria-label="เปิดปิด ${esc(s.th)}"/>
              <i class="sys-swatch" style="background:${s.color}"></i>
              <span class="sys-nm" data-sys-toggle="${s.id}">${esc(s.th)}</span>
              <span class="sys-cnt">${cnt}</span>
              <button class="sys-exp-btn" type="button" data-sys-exp="${s.id}">${exp ? '▾' : '▸'}</button>
            </div>
            ${exp ? `<div class="sys-controls">
              <div class="sys-op-row"><span>ทึบ</span><input type="range" min="8" max="100" value="${op}" data-sys-op="${s.id}"/><b>${op}%</b></div>
              <div class="sys-struct-list">${pills}</div>
            </div>` : ''}
          </div>`;
      }).join('');

      body.innerHTML = `
        <div class="card teal">
          <h4>${esc(m.nameTh)} <span class="sys-cnt">${m.heightCm} ซม. · ${m.weightKg} กก.</span></h4>
          <p>${esc(state.lang === 'en' ? m.summaryEn : m.summaryTh)}</p>
          <div class="sys-struct-list" style="margin-top:8px">
            <button type="button" class="s-link${state.modelId === 'g1' ? ' on' : ''}" data-sw-model="g1">Unitree G1 (43 DOF)</button>
            <button type="button" class="s-link${state.modelId === 'h1' ? ' on' : ''}" data-sw-model="h1">Unitree H1-2 (51 DOF)</button>
            <button type="button" class="s-link${state.modelId === 'valkyrie' ? ' on' : ''}" data-sw-model="valkyrie">NASA Valkyrie R5 (44 DOF)</button>
          </div>
        </div>
        ${rows}`;

      body.querySelectorAll('[data-sw-model]').forEach(b => b.onclick = () => switchRobotModel(b.dataset.swModel));
      body.querySelectorAll('[data-sys-chk]').forEach(chk => chk.onchange = () => {
        engine.setSystemVisible(chk.dataset.sysChk, chk.checked);
        syncHudStatus();
        renderDrawer();
      });
      body.querySelectorAll('[data-sys-toggle], [data-sys-exp]').forEach(el => el.onclick = () => {
        const id = el.dataset.sysToggle || el.dataset.sysExp;
        if (state.expandedSys.has(id)) state.expandedSys.delete(id); else state.expandedSys.add(id);
        renderDrawer();
      });
      body.querySelectorAll('[data-sys-op]').forEach(rng => rng.oninput = () => {
        engine.setSystemOpacity(rng.dataset.sysOp, Number(rng.value));
        rng.nextElementSibling.textContent = rng.value + '%';
        syncHudStatus();
      });
      body.querySelectorAll('[data-pick-part]').forEach(b => b.onclick = () => selectPart(b.dataset.pickPart, true));
    }

    else if (state.activePanel === 'lessons') {
      body.innerHTML = window.ROBO_LESSONS.map((l, i) => `
        <div class="lesson-card holo-in${state.completedLessons.has(l.id) ? ' done' : ''}" style="--hi:${i}" data-start-lesson="${l.id}">
          <div class="lc-head">
            <span class="lc-num">${l.num}</span>
            <span class="lc-meta">${esc(l.tag)} · ${l.steps.length} ขั้น</span>
          </div>
          <h4>${esc(l.title)}</h4>
          <p>${esc(l.summary)}</p>
        </div>`).join('');
      body.querySelectorAll('[data-start-lesson]').forEach(c => c.onclick = () => startLesson(c.dataset.startLesson));
    }

    else if (state.activePanel === 'physiology') {
      const tabs = [['power', 'แรงบิด / วัตต์'], ['thermal', 'อุณหภูมิ'], ['zmp', 'สมดุล ZMP'], ['vla', 'ความหน่วง AI']];
      const v = state.simValues[state.activeSim];
      let metricsHtml = '', ctrlsHtml = '', waveSvg = '';

      if (state.activeSim === 'power') {
        const totalMass = m.weightKg + v.loadKg;
        const slopeRad = v.slopeDeg * Math.PI / 180;
        const mechW = Math.round(totalMass * 9.81 * v.speedMs * (0.12 + Math.sin(slopeRad)));
        const elecW = Math.round(m.nominalW * 0.6 + mechW / 0.82);
        const kneeNm = Math.min(m.maxKneeTorqueNm, Math.round(totalMass * 0.36 * 9.81 * (0.28 + 0.08 * v.speedMs + Math.sin(slopeRad))));
        const hrs = +(m.batteryWh / Math.max(90, elecW)).toFixed(2);
        metricsHtml = `<div class="sim-m"><small>กำลังไฟรวม</small><b>${elecW} W</b></div>
          <div class="sim-m"><small>แรงบิดข้อเข่า</small><b>${kneeNm} / ${m.maxKneeTorqueNm} N·m</b></div>
          <div class="sim-m"><small>เวลาทำงานแบต</small><b>${hrs} ชม.</b></div>
          <div class="sim-m"><small>กระแสบัส (${m.voltageV}V)</small><b>${(elecW / m.voltageV).toFixed(1)} A</b></div>`;
        ctrlsHtml = `
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>น้ำหนักบรรทุก</span><b>${v.loadKg} kg</b></div><input type="range" min="0" max="20" step="1" value="${v.loadKg}" data-simk="loadKg"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>ความเร็วเดิน/วิ่ง</span><b>${v.speedMs.toFixed(1)} m/s</b></div><input type="range" min="0.2" max="3.5" step="0.1" value="${v.speedMs}" data-simk="speedMs"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>ความชันพื้น</span><b>${v.slopeDeg}°</b></div><input type="range" min="0" max="20" step="1" value="${v.slopeDeg}" data-simk="slopeDeg"/></div>`;
        const pts = Array.from({ length: 28 }, (_, i) => `${i * 10},${52 - Math.min(46, Math.round(12 + (elecW / m.peakW) * 32 + Math.sin(i * 0.7) * 6))}`).join(' ');
        waveSvg = `<svg viewBox="0 0 270 60" style="width:100%;height:60px"><polyline fill="none" stroke="#38f2c8" stroke-width="2" points="${pts}"/></svg>`;
      } else if (state.activeSim === 'thermal') {
        const heatW = Math.round(85 + (v.dutyPct / 100) * (m.peakW * 0.16));
        const coolW = Math.round(60 + (v.fanPct / 100) * 320);
        const statorC = Math.round(v.ambientC + (heatW / Math.max(60, coolW)) * 42);
        const derate = statorC > 90 ? 'จำกัดกำลังจากความร้อน (Thermal Derating 30%)' : statorC > 75 ? 'อุณหภูมิสูง — พัดลมเร่งรอบ' : 'อุณหภูมิปกติ';
        metricsHtml = `<div class="sim-m"><small>อุณหภูมิขดลวด</small><b>${statorC} °C</b></div>
          <div class="sim-m"><small>ความร้อนสะสม</small><b>${heatW} W</b></div>
          <div class="sim-m"><small>การระบายลม</small><b>${coolW} W</b></div>
          <div class="sim-m"><small>สถานะ</small><b>${statorC > 90 ? 'DERATE' : 'OK'}</b></div>`;
        ctrlsHtml = `
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>อุณหภูมิแวดล้อม</span><b>${v.ambientC} °C</b></div><input type="range" min="10" max="45" value="${v.ambientC}" data-simk="ambientC"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>ภาระงานต่อเนื่อง</span><b>${v.dutyPct}%</b></div><input type="range" min="15" max="100" value="${v.dutyPct}" data-simk="dutyPct"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>รอบพัดลมระบายความร้อน</span><b>${v.fanPct}%</b></div><input type="range" min="20" max="100" value="${v.fanPct}" data-simk="fanPct"/></div>
          <p style="font-size:11.5px;margin:6px 0 0">${derate}</p>`;
        waveSvg = `<svg viewBox="0 0 270 60" style="width:100%;height:60px"><rect x="8" y="22" width="${Math.min(254, statorC * 2.2)}" height="16" rx="8" fill="${statorC > 85 ? '#fb7185' : '#38bdf8'}"/></svg>`;
      } else if (state.activeSim === 'zmp') {
        const marginCm = +(11.5 - v.comShiftCm - v.slopeDeg * 0.35 - (v.cadence - 60) * 0.025).toFixed(1);
        const ankleNm = Math.round(m.weightKg * 9.81 * (v.comShiftCm / 100 + Math.sin(v.slopeDeg * Math.PI / 180) * 0.14));
        metricsHtml = `<div class="sim-m"><small>ระยะเผื่อสมดุล ZMP</small><b>${marginCm} cm</b></div>
          <div class="sim-m"><small>แรงบิดข้อเท้าต้านล้ม</small><b>${ankleNm} N·m</b></div>
          <div class="sim-m"><small>สถานะการทรงตัว</small><b>${marginCm > 3 ? 'STABLE' : marginCm > 0 ? 'MARGINAL' : 'FALL RISK'}</b></div>
          <div class="sim-m"><small>ลูปชดเชย WBC</small><b>1,000 Hz</b></div>`;
        ctrlsHtml = `
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>ระยะเยื้องศูนย์ถ่วง CoM</span><b>${v.comShiftCm} cm</b></div><input type="range" min="0" max="10" step="0.5" value="${v.comShiftCm}" data-simk="comShiftCm"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>ความชันพื้น</span><b>${v.slopeDeg}°</b></div><input type="range" min="0" max="18" value="${v.slopeDeg}" data-simk="slopeDeg"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>จังหวะก้าวเดิน</span><b>${v.cadence} ก้าว/นาที</b></div><input type="range" min="40" max="150" value="${v.cadence}" data-simk="cadence"/></div>`;
        waveSvg = `<svg viewBox="0 0 270 60" style="width:100%;height:60px"><rect x="45" y="18" width="180" height="24" rx="12" fill="none" stroke="#2dd4bf" stroke-dasharray="4 3"/><circle cx="${Math.max(52, Math.min(218, 135 + v.comShiftCm * 9))}" cy="30" r="8" fill="${marginCm > 2 ? '#38f2c8' : '#fb7185'}"/></svg>`;
      } else {
        const latMs = +(4.2 + (v.paramsB * (v.quantBit / 16)) * 5.8 + 1000 / Math.max(10, v.sensorHz) * 0.25).toFixed(1);
        const topsUsed = Math.round(v.paramsB * v.sensorHz * (v.quantBit / 8) * 0.45);
        const wTdp = Math.round(18 + Math.min(65, topsUsed * 0.28));
        metricsHtml = `<div class="sim-m"><small>ความหน่วง AI Policy</small><b>${latMs} ms</b></div>
          <div class="sim-m"><small>กำลังคำนวณที่ใช้</small><b>${topsUsed} TOPS</b></div>
          <div class="sim-m"><small>พลังงานชิป AI</small><b>${wTdp} W</b></div>
          <div class="sim-m"><small>ลูปข้อต่อจริง</small><b>1.0 ms (1kHz)</b></div>`;
        ctrlsHtml = `
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>ความถี่ภาพ/LiDAR</span><b>${v.sensorHz} Hz</b></div><input type="range" min="10" max="90" step="5" value="${v.sensorHz}" data-simk="sensorHz"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>ขนาดโมเดล VLA</span><b>${v.paramsB}B params</b></div><input type="range" min="1" max="14" step="1" value="${v.paramsB}" data-simk="paramsB"/></div>
          <div class="sim-ctrl"><div class="sim-ctrl-top"><span>Quantization</span><b>INT${v.quantBit} / FP${v.quantBit}</b></div><input type="range" min="4" max="16" step="4" value="${v.quantBit}" data-simk="quantBit"/></div>`;
        waveSvg = `<svg viewBox="0 0 270 60" style="width:100%;height:60px"><rect x="10" y="22" width="${Math.min(250, latMs * 4.5)}" height="16" rx="8" fill="#a78bfa"/></svg>`;
      }

      body.innerHTML = `
        <div class="sys-struct-list" style="margin-bottom:10px">
          ${tabs.map(([id, lbl]) => `<button type="button" class="s-link${state.activeSim === id ? ' on' : ''}" data-simtab="${id}">${lbl}</button>`).join('')}
        </div>
        <div class="sim-box">
          <div class="sim-canvas">${waveSvg}</div>
          <div class="sim-metrics">${metricsHtml}</div>
          ${ctrlsHtml}
        </div>`;
      body.querySelectorAll('[data-simtab]').forEach(b => b.onclick = () => { state.activeSim = b.dataset.simtab; renderDrawer(); });
      body.querySelectorAll('[data-simk]').forEach(r => r.oninput = () => {
        state.simValues[state.activeSim][r.dataset.simk] = Number(r.value);
        if (state.activeSim === 'power') setHz(Math.min(160, Math.max(25, Math.round(35 + state.simValues.power.speedMs * 32 + state.simValues.power.loadKg * 2))));
        renderDrawer();
      });
    }

    else if (state.activePanel === 'imaging') {
      body.innerHTML = `
        <div class="card teal">
          <h4>สแกนตัดขวาง CAD · Thermal IR · FEA</h4>
          <p>เปิดหน้าจอคู่เพื่อสแกนภาคตัดขวางซิงก์กับระนาบเลเซอร์ 3 มิติ คลิกจุดสีเขียวมิ้นต์บนภาพสแกนเพื่อซูมไปยังชิ้นส่วนหุ่นยนต์ทันที</p>
          <button type="button" class="btn-sm primary btn-full" id="btnOpenScanFromDrawer" style="margin-top:8px">${state.compareOpen ? 'ปิดหน้าจอเทียบสแกน' : 'เปิดหน้าจอคู่ 3D + สแกน CAD/IR'}</button>
        </div>
        <div class="card">
          <h4>จุดตัดสำคัญ (${esc(m.nameTh)})</h4>
          <div class="sys-struct-list">
            <button type="button" class="s-link" data-quick-slice="92">ศีรษะ / LiDAR</button>
            <button type="button" class="s-link" data-quick-slice="74">อก / AI Core &amp; พลังงาน</button>
            <button type="button" class="s-link" data-quick-slice="52">เอว / เชิงกราน Root</button>
            <button type="button" class="s-link" data-quick-slice="27">ข้อเข่า (${m.maxKneeTorqueNm} N·m)</button>
            <button type="button" class="s-link" data-quick-slice="8">ข้อเท้า &amp; ฝ่าเท้า</button>
          </div>
        </div>`;
      $('#btnOpenScanFromDrawer').onclick = () => toggleCompareSplit();
      body.querySelectorAll('[data-quick-slice]').forEach(b => b.onclick = () => {
        if (!state.compareOpen) toggleCompareSplit(true);
        state.sliceAxis = 'axial';
        state.sliceNorm = Number(b.dataset.quickSlice) / 100;
        $('#sliceAxisSel').value = 'axial';
        $('#cpLevelRange').value = b.dataset.quickSlice;
        $('#slicePosRange').value = b.dataset.quickSlice;
        updateSlicePlane();
        drawScan();
      });
    }

    else if (state.activePanel === 'quiz') {
      if (!state.quizCurrent) nextQuizQuestion();
      const q = state.quizCurrent;
      body.innerHTML = `
        <div class="card">
          <h4>คะแนนสะสม: ${state.quizScore.ok} / ${state.quizScore.total}</h4>
          <div class="sys-struct-list" style="margin-top:6px">
            <button type="button" class="s-link${state.quizMode === 'id3d' ? ' on' : ''}" data-qmode="id3d">ระบุตำแหน่งบน 3D</button>
            <button type="button" class="s-link${state.quizMode === 'case' ? ' on' : ''}" data-qmode="case">โจทย์วิศวกรรม</button>
          </div>
        </div>
        ${state.quizMode === 'id3d' ? `
          <div class="card teal">
            <h4>คลิกหาชิ้นส่วนนี้บนหุ่นยนต์ 3D:</h4>
            <p style="font-size:15px;font-weight:700;color:var(--ink)">${esc(q.th)}</p>
            <p>${esc(q.citizen)}</p>
            <div id="quizFeedback"></div>
            <button type="button" class="btn-sm primary btn-full" id="btnNextQ" style="margin-top:8px">ข้อถัดไป →</button>
          </div>` : `
          <div class="card">
            <h4>โจทย์วิศวกรรมหุ่นยนต์</h4>
            <p style="color:var(--ink);font-weight:600">${esc(q.q)}</p>
            <div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">
              ${q.choices.map((ch, idx) => `<button type="button" class="quiz-choice" data-qchoice="${idx}">${esc(ch)}</button>`).join('')}
            </div>
            <div id="quizFeedback" style="margin-top:8px"></div>
            <button type="button" class="btn-sm primary btn-full" id="btnNextQ" style="margin-top:8px">ข้อถัดไป →</button>
          </div>`}`;
      body.querySelectorAll('[data-qmode]').forEach(b => b.onclick = () => { state.quizMode = b.dataset.qmode; state.quizCurrent = null; renderDrawer(); });
      body.querySelectorAll('[data-qchoice]').forEach(b => b.onclick = () => answerQuizCase(Number(b.dataset.qchoice), body));
      $('#btnNextQ').onclick = () => { nextQuizQuestion(); renderDrawer(); };
    }

    else if (state.activePanel === 'reference') {
      const cmp = window.ROBO_BIO_COMPARE.map(r => `<li><strong>มนุษย์: ${esc(r.bio)}</strong>หุ่นยนต์: ${esc(r.robo)}</li>`).join('');
      const gls = window.ROBO_GLOSSARY.map(g => `<li><strong>${esc(g.term)}</strong>${esc(g.desc)}</li>`).join('');
      body.innerHTML = `
        <div class="card teal">
          <h4>เทียบระบบร่างกายคน ↔ หุ่นยนต์ฮิวแมนนอยด์</h4>
          <ul class="kv-list">${cmp}</ul>
          <a class="btn-sm primary btn-full" href="index.html" style="margin-top:9px">สลับไปยังกายวิภาคมนุษย์ (Bio-Atlas 3D) →</a>
        </div>
        <div class="card">
          <h4>พจนานุกรมวิศวกรรมหุ่นยนต์</h4>
          <ul class="kv-list">${gls}</ul>
        </div>
        <div class="card amber">
          <h4>แหล่งไฟล์ 3D &amp; URDF ทางการ</h4>
          <p>· <strong>Unitree G1 &amp; H1-2:</strong> Unitree Robotics Open-Source (unitree_ros, BSD License)</p>
          <p>· <strong>NASA Valkyrie (R5):</strong> NASA Johnson Space Center (val_description Open Release)</p>
        </div>`;
    }
  }
  /* ── Quiz Helpers ─────────────────────────────────────────────────────── */
  function nextQuizQuestion() {
    state.quizAnswered = false;
    if (state.quizMode === 'id3d') {
      const pool = window.ROBO_PARTS.filter(p => !['ai_compute_core', 'neural_spine_bus', 'hv_power_bus', 'thermal_cooling_loop'].includes(p.id));
      state.quizCurrent = pool[Math.floor(Math.random() * pool.length)];
    } else {
      state.quizCurrent = window.ROBO_QUIZ_CASES[Math.floor(Math.random() * window.ROBO_QUIZ_CASES.length)];
    }
  }
  function answerQuiz3D(clickedPartId) {
    state.quizAnswered = true;
    state.quizScore.total++;
    const ok = clickedPartId === state.quizCurrent.id;
    if (ok) state.quizScore.ok++;
    persist();
    const fb = $('#quizFeedback');
    if (fb) fb.innerHTML = `<p style="margin-top:8px;font-weight:700;color:${ok ? '#38f2c8' : '#fb7185'}">${ok ? 'ถูกต้อง' : `ยังไม่ตรง — คำตอบคือ ${esc(state.quizCurrent.th)}`}</p>`;
    selectPart(state.quizCurrent.id, true);
  }
  function answerQuizCase(idx, container) {
    if (state.quizAnswered) return;
    state.quizAnswered = true;
    state.quizScore.total++;
    const q = state.quizCurrent;
    const ok = idx === q.ans;
    if (ok) state.quizScore.ok++;
    persist();
    container.querySelectorAll('[data-qchoice]').forEach((b, i) => {
      b.disabled = true;
      if (i === q.ans) b.classList.add('correct');
      else if (i === idx && !ok) b.classList.add('wrong');
    });
    const fb = $('#quizFeedback');
    if (fb) fb.innerHTML = `<div class="card ${ok ? 'teal' : 'crimson'}" style="margin-top:8px"><p><strong>${ok ? 'ถูกต้อง · ' : 'คำตอบที่ถูกคือข้อ ' + (q.ans + 1)}</strong> ${esc(q.exp)}</p></div>`;
    if (q.partId) focusPart(q.partId);
  }

  /* ── Guided Engineering Lessons Runner ────────────────────────────────── */
  function startLesson(id) {
    state.lessonId = id;
    state.lessonStep = 0;
    $('#workspace').classList.add('drawer-closed');
    renderLessonStep();
  }
  async function renderLessonStep() {
    const l = window.ROBO_LESSONS.find(x => x.id === state.lessonId);
    const hud = $('#lessonHud');
    if (!l || !hud) return;
    const st = l.steps[state.lessonStep];
    if (st.model && st.model !== state.modelId) await switchRobotModel(st.model);
    if (st.systems) {
      window.ROBO_SYSTEMS.forEach(s => engine.setSystemVisible(s.id, st.systems.includes(s.id) || s.id === 'chassis'));
      syncHudStatus();
    }
    if (st.part) focusPart(st.part);
    $('#lhTag').textContent = `บทเรียน ${l.num} · ขั้น ${state.lessonStep + 1}/${l.steps.length}`;
    $('#lhTitle').textContent = st.title;
    $('#lhBody').textContent = st.body;
    $('#lhClinical').textContent = st.clinical;
    $('#lhPrompt').textContent = st.prompt;
    $('#lhDots').innerHTML = l.steps.map((_, i) => `<i class="${i === state.lessonStep ? 'on' : ''}"></i>`).join('');
    $('#lhPrev').disabled = state.lessonStep === 0;
    $('#lhNext').textContent = state.lessonStep === l.steps.length - 1 ? 'เสร็จสิ้น' : 'ถัดไป →';
    hud.hidden = false;
  }
  $('#lhClose').onclick = () => { $('#lessonHud').hidden = true; state.lessonId = null; window.ROBO_SYSTEMS.forEach(s => engine.setSystemVisible(s.id, true)); syncHudStatus(); };
  $('#lhPrev').onclick = () => { if (state.lessonStep > 0) { state.lessonStep--; renderLessonStep(); } };
  $('#lhNext').onclick = () => {
    const l = window.ROBO_LESSONS.find(x => x.id === state.lessonId);
    if (!l) return;
    if (state.lessonStep < l.steps.length - 1) { state.lessonStep++; renderLessonStep(); }
    else { state.completedLessons.add(l.id); persist(); $('#lhClose').click(); toast('จบบทเรียนแล้ว'); }
  };

  /* ── 3D Slicing Plane + Synchronized CAD / Thermal IR / FEA Split Pane ── */
  function updateSlicePlane() {
    const h = engine.getHeightM();
    const axis = state.sliceAxis;
    const show = axis !== 'none';
    $('#slicePosRange').hidden = !show;
    $('#btnSliceFlip').hidden = !show;
    $('#metaSliceBadge').hidden = !show;
    sliceFrame.visible = show;
    activeClipPlanes.length = 0;

    if (show) {
      const sign = state.sliceFlip ? 1 : -1;
      if (axis === 'axial') {
        const y = state.sliceNorm * h;
        clipPlane.set(new T.Vector3(0, sign, 0), -sign * y);
        sliceFrame.position.set(0, y, 0);
        sliceFrame.rotation.set(Math.PI / 2, 0, 0);
        $('#metaSliceBadge').textContent = `AXIAL · ${Math.round(state.sliceNorm * window.ROBO_MODELS[state.modelId].heightCm)} cm`;
        if ($('#hgMarker')) $('#hgMarker').style.bottom = (state.sliceNorm * 100).toFixed(1) + '%';
      } else if (axis === 'sagittal') {
        const x = (state.sliceNorm - 0.5) * 0.9;
        clipPlane.set(new T.Vector3(sign, 0, 0), -sign * x);
        sliceFrame.position.set(x, h * 0.5, 0);
        sliceFrame.rotation.set(0, Math.PI / 2, 0);
        $('#metaSliceBadge').textContent = `SAGITTAL · ${(x * 100).toFixed(0)} cm`;
      } else {
        const z = (state.sliceNorm - 0.5) * 0.7;
        clipPlane.set(new T.Vector3(0, 0, sign), -sign * z);
        sliceFrame.position.set(0, h * 0.5, z);
        sliceFrame.rotation.set(0, 0, 0);
        $('#metaSliceBadge').textContent = `CORONAL · ${(z * 100).toFixed(0)} cm`;
      }
      activeClipPlanes.push(clipPlane);
    }
    engine.refreshVisuals();
    syncHudStatus();
  }

  function drawScan() {
    const c = $('#scanCanvas');
    if (!c || !window.RoboScan) return;
    const mod = window.RoboScan.MODALITIES[state.scanModality];
    $('#cpModBadge').textContent = mod.badge;
    $('#cpWindowDesc').textContent = mod.title;
    $('#cpLevelVal').textContent = `${Math.round(state.sliceNorm * window.ROBO_MODELS[state.modelId].heightCm)} cm`;
    state.scanPins = window.RoboScan.drawCrossSection(c, {
      modality: state.scanModality, plane: state.scanPlane, levelNorm: state.sliceNorm,
      modelId: state.modelId, hz: state.hz, showLabels: state.scanLabels
    });
  }
  function toggleCompareSplit(force) {
    state.compareOpen = force != null ? !!force : !state.compareOpen;
    $('#comparePane').hidden = !state.compareOpen;
    $('#btnCompareSplit').classList.toggle('on', state.compareOpen);
    if (state.compareOpen) drawScan();
    onResize();
  }
  $('#scanCanvas')?.addEventListener('click', e => {
    const r = e.target.getBoundingClientRect();
    const x = (e.clientX - r.left) * (e.target.width / r.width);
    const y = (e.clientY - r.top) * (e.target.height / r.height);
    for (const pt of state.scanPins) {
      if (Math.hypot(pt.x - x, pt.y - y) < 20) {
        selectPart(pt.partId, true);
        toast(`เลือกจากภาพสแกน: ${pt.label}`);
        return;
      }
    }
  });

  /* ── Tool HUDs (Acoustic Servo / Dissect Peel / 3D Fault Cascade) ──────── */
  function setStethoOn(on) { state.stethoOn = !!on; $('#stethoHud').hidden = !state.stethoOn; updateAudio(); syncHudStatus(); }
  function syncDissectHud() {
    const n = state.dissectStack.length;
    $('#dsCountLbl').textContent = `ถอดแล้ว ${n} ชิ้น`;
    $('#dsLastLbl').textContent = n ? `ล่าสุด: ${state.dissectStack[n - 1].label}` : 'คลิกชิ้นส่วนบนหุ่น 3D เพื่อถอดออกทีละชิ้น';
    $('#btnDissectUndo').disabled = n === 0;
    $('#btnDissectReset').disabled = n === 0;
    $('#viewport3d').classList.toggle('dissect-active', state.dissectMode);
    syncHudStatus();
  }
  function setDissectMode(on) { state.dissectMode = !!on; $('#dissectHud').hidden = !state.dissectMode; syncDissectHud(); }

  const FAULT_DESC = {
    thermal:  ['ระยะ 1/4 · เซลล์แบต 54V ร้อนเกิน 65°C', 'ระยะ 2/4 · ความร้อนลามเข้าท่อระบายความร้อนและอก', 'ระยะ 3/4 · ขดลวดมอเตอร์ไหล่/สะโพกเริ่ม Derate 30%', 'ระยะ 4/4 · Thermal Cutoff ป้องกันระบบทำงานอัตโนมัติ'],
    jitter:   ['ระยะ 1/4 · สัญญาณ EMI กวนบัส EtherCAT 1kHz', 'ระยะ 2/4 · ค่า Jitter เกิน 250 µs ที่แกนสันหลัง', 'ระยะ 3/4 · ข้อต่อข้อมือและข้อเท้าเกิดการสั่นความถี่สูง', 'ระยะ 4/4 · สวิตช์เข้าสู่ Safe Damping Mode ฉุกเฉิน'],
    sag:      ['ระยะ 1/4 · กระแสพีค > 95A ขณะก้าวขึ้นทางชัน', 'ระยะ 2/4 · แรงดันบัสตกต่ำกว่า 44V (Voltage Sag)', 'ระยะ 3/4 · มอเตอร์เข่าลดแรงบิดสูงสุดเหลือ 65%', 'ระยะ 4/4 · BMS จำกัดกำลังจ่ายและแจ้งเตือนชาร์จแบต'],
    overload: ['ระยะ 1/4 · โหลดปลายมือเกินพิกัด Payload', 'ระยะ 2/4 · ข้อไหล่ Pitch ดึงกระแสค้างสูงต่อเนื่อง', 'ระยะ 3/4 · ถ่ายโหลดโมเมนต์ลงสู่ข้อเอวและข้อสะโพก', 'ระยะ 4/4 · ระบบ Torque Limiter คลายแขนลงสู่ท่าปลอดภัย']
  };
  function syncFaultHud() {
    $('#spreadHud').hidden = !state.spreadOn;
    $('#spPctLbl').textContent = Math.round(state.spreadProgress) + '%';
    $('#spProgressRange').value = Math.round(state.spreadProgress);
    const tel = computeTelemetry();
    $('#spVitals').textContent = `${tel.watts} W · ${tel.volt} V · ${tel.tempC}°C`;
    const list = FAULT_DESC[state.spreadId] || FAULT_DESC.thermal;
    $('#spStageDesc').textContent = list[Math.min(3, Math.floor(state.spreadProgress / 25))];
    engine.setFaultVisual(state.spreadOn, state.spreadId, state.spreadProgress);
    syncHudStatus();
  }

  /* ── Omnibox Search (/) ───────────────────────────────────────────────── */
  const sIn = $('#searchInput'), sPop = $('#searchPop');
  function runSearch(q) {
    const term = q.trim().toLowerCase();
    if (!term) { sPop.hidden = true; return; }
    const has = (...fields) => fields.some(v => [v ?? '', tr(String(v ?? ''))].some(s => String(s).toLowerCase().includes(term)));
    const sysOf = p => window.ROBO_SYS_MAP[p.system];
    // 1) part names  2) system names ("มอเตอร์" is a system, not a part)  3) descriptions and specs ("LiDAR", "กล้อง")
    const byName = window.ROBO_PARTS.filter(p => has(p.th, p.en, p.code, p.bioEq));
    const bySystem = window.ROBO_PARTS.filter(p => !byName.includes(p) && has(sysOf(p).shortTh, sysOf(p).shortEn));
    const hits = [...byName, ...bySystem].slice(0, 10);
    const related = window.ROBO_PARTS
      .filter(p => !byName.includes(p) && !bySystem.includes(p) && has(p.overview, ...Object.values(p.specs || {})))
      .slice(0, 10 - hits.length);
    const urdfHits = (engine.getActiveRig()?.parts || [])
      .filter(m => !m.userData.isInternal && m.userData.zaName.toLowerCase().includes(term))
      .slice(0, 6);
    if (!hits.length && !related.length && !urdfHits.length) {
      sPop.innerHTML = `<div class="sp-sec">ไม่พบ "${esc(q)}"</div>`;
      sPop.hidden = false; return;
    }
    const partRow = p => `<button type="button" class="sp-item" data-sp-part="${p.id}">
          <i class="sp-dot" style="background:${sysOf(p).color}"></i>
          <span class="sp-main"><b>${esc(p.th)}</b><span>${esc(p.en)}</span></span>
          <span class="sp-tag">${esc(sysOf(p).shortEn)}</span>
        </button>`;
    let html = '';
    if (hits.length) html += `<div class="sp-sec">ชุดระบบและชิ้นส่วนหลัก</div>` + hits.map(partRow).join('');
    if (related.length) html += `<div class="sp-sec">เกี่ยวข้องกับ "${esc(q.trim())}"</div>` + related.map(partRow).join('');
    if (urdfHits.length) {
      html += `<div class="sp-sec">ลิงก์ URDF จริง (${esc(window.ROBO_MODELS[state.modelId].nameTh)})</div>` + urdfHits.map(m => `
        <button type="button" class="sp-item" data-sp-part="${m.userData.structId}" data-sp-urdf="${esc(m.userData.zaName)}">
          <i class="sp-dot" style="background:#38f2c8"></i>
          <span class="sp-main"><b>${esc(m.userData.zaName)}</b><span>${m.userData.urdfJoint?.effort ? m.userData.urdfJoint.effort + ' N·m · ' : ''}${m.userData.urdfMass ? m.userData.urdfMass + ' kg' : 'URDF Link'}</span></span>
          <span class="sp-tag">URDF</span>
        </button>`).join('');
    }
    sPop.innerHTML = html;
    sPop.hidden = false;
    sPop.querySelectorAll('.sp-item').forEach(it => it.onclick = () => {
      sPop.hidden = true; sIn.value = '';
      selectPart(it.dataset.spPart, true, it.dataset.spUrdf || null);
    });
  }
  sIn?.addEventListener('input', () => runSearch(sIn.value));
  document.addEventListener('click', e => { if (!e.target.closest('#searchBox')) sPop.hidden = true; });

  /* ── Wire All UI Controls & Shortcuts ─────────────────────────────────── */
  $$('#activityRail .rail-btn[data-panel]').forEach(b => b.onclick = () => openPanel(b.dataset.panel));
  $('#btnToggleDrawer').onclick = () => { $('#workspace').classList.toggle('drawer-closed'); onResize(); };
  $('#btnCloseDrawerMobile').onclick = () => { $('#workspace').classList.add('drawer-closed'); $$('#activityRail .rail-btn[data-panel]').forEach(b => b.classList.remove('on')); onResize(); };
  $('#brandReset').onclick = () => { clearSelection(false); applyStandardView('fit'); };
  $('#modeAcademic').onclick = () => { state.mode = 'academic'; $('#modeAcademic').classList.add('on'); $('#modeCitizen').classList.remove('on'); if (state.selectedId) renderDossier(); };
  $('#modeCitizen').onclick = () => { state.mode = 'citizen'; $('#modeCitizen').classList.add('on'); $('#modeAcademic').classList.remove('on'); if (state.selectedId) renderDossier(); };
  $('#btnCompareSplit').onclick = () => toggleCompareSplit();
  $('#btnCloseCompare').onclick = () => toggleCompareSplit(false);
  $('#btnTheme').onclick = () => {
    state.theme = state.theme === 'cyber' ? 'aurora' : 'cyber';
    document.documentElement.setAttribute('data-theme', state.theme);
    engine.setThemeLights(state.theme);
    persist();
  };
  $('#btnLang').onclick = () => {
    state.lang = state.lang === 'th' ? 'en' : 'th';
    try { localStorage.setItem('md-lang', state.lang); } catch (_) {}
    window.MDI18N?.set(state.lang);   // the whole page: ../i18n/en/_robot.js
    $('#btnLang').textContent = state.lang.toUpperCase();
    // Phone labels that mobile.js writes once
    $$('.m-lbl').forEach(el => { el.textContent = el.dataset[state.lang]; });
    if ($('.m-page')) $('.m-page').textContent = $('.mod-pill.on').textContent.trim();
    if (state.activePanel === 'systems') renderDrawer();   // the only panel with its own English text (summaryEn)
    toast(state.lang === 'en' ? 'Switched to English' : 'สลับเป็นภาษาไทย');
  };
  window.addEventListener('md-langchange', () => { if (state.compareOpen) drawScan(); });   // labels painted on the canvas
  $('#btnFullscreen').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); };

  $('#rrRadial').onclick = () => { state.radialOpen = !state.radialOpen; syncHudStatus(); };
  $('#rrZoomIn').onclick = () => dollyBy(0.78);
  $('#rrZoomOut').onclick = () => dollyBy(1.24);
  $('#rrFit').onclick = () => applyStandardView('fit');
  $('#rrBloodFlow').onclick = $('#btnBloodFlow').onclick = () => { state.showPowerFlow = !state.showPowerFlow; engine.setPowerFlow(state.showPowerFlow); syncHudStatus(); };
  $('#rrStetho').onclick = $('#btnStetho').onclick = () => setStethoOn(!state.stethoOn);
  $('#rrDissect').onclick = $('#btnDissect').onclick = () => setDissectMode(!state.dissectMode);
  $('#rrSpread').onclick = $('#btnSpread').onclick = () => { state.spreadOn = !state.spreadOn; if (state.spreadOn && state.spreadProgress === 0) state.spreadProgress = 12; syncFaultHud(); };
  $('#rrXray').onclick = () => { state.renderMode = state.renderMode === 'xray' ? 'anatomical' : 'xray'; engine.setRenderMode(state.renderMode); syncHudStatus(); };
  $('#rrSlice').onclick = () => { state.sliceAxis = state.sliceAxis === 'none' ? 'axial' : 'none'; $('#sliceAxisSel').value = state.sliceAxis; updateSlicePlane(); };
  $('#rrSpin').onclick = $('#btnAutoSpin').onclick = () => { state.autoSpin = !state.autoSpin; syncHudStatus(); };
  $('#rrPng').onclick = $('#btnSnapshot').onclick = () => {
    renderer.render(scene, camera);
    const a = document.createElement('a'); a.download = `robo-atlas-${state.modelId}.png`; a.href = canvas.toDataURL('image/png'); a.click();
    toast('บันทึกภาพ PNG แล้ว');
  };
  $('#bioRrailToggle').onclick = () => {
    const closed = $('#bioRightRail').classList.toggle('closed');
    $('#bioRrailToggle').setAttribute('aria-expanded', closed ? 'false' : 'true');
  };

  const arcHit = $('#bcSvg .tc-hit');
  let arcDrag = false;
  arcHit?.addEventListener('pointerdown', e => { arcDrag = true; $('#bioArcConsole').classList.add('tc-drag'); arcHit.setPointerCapture(e.pointerId); bcPickFromPointer(e); });
  arcHit?.addEventListener('pointermove', e => { if (arcDrag) bcPickFromPointer(e); });
  arcHit?.addEventListener('pointerup', () => { arcDrag = false; $('#bioArcConsole').classList.remove('tc-drag'); });
  $('#pulseRange')?.addEventListener('input', e => setHz(Number(e.target.value)));
  $('#bcCenterBtn').onclick = $('#btnAnimPulse').onclick = $('#bcMiniPulse').onclick = () => { state.animatePulse = !state.animatePulse; syncHudStatus(); };
  $('#bcPulseDot').onclick = () => { state.animatePulse = true; setHz(60); };
  $('#bcLeftStat').onclick = () => { state.activeSim = 'power'; openPanel('physiology'); };
  $('#bcRightStat').onclick = () => { state.activeSim = 'thermal'; openPanel('physiology'); };
  $('#bcModeTag').onclick = () => {
    const next = state.renderMode === 'anatomical' ? 'xray' : state.renderMode === 'xray' ? 'wireframe' : 'anatomical';
    state.renderMode = next; engine.setRenderMode(next); syncHudStatus();
  };
  $('#bioArcToggle').onclick = () => {
    const open = $('#bioArcConsole').classList.toggle('open');
    $('#bioArcToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  $('#bioArcMin').onclick = () => $('#bioArcConsole').classList.add('minimized');
  $('#bioArcExpand').onclick = () => { $('#bioArcConsole').classList.remove('minimized'); setTimeout(layoutBioArc, 20); };

  $$('[data-cam]').forEach(b => b.onclick = () => applyStandardView(b.dataset.cam));
  $$('[data-hr-preset]').forEach(b => b.onclick = () => { state.animatePulse = true; setHz(Number(b.dataset.hrPreset)); });
  $$('[data-render]').forEach(b => b.onclick = () => { state.renderMode = b.dataset.render; engine.setRenderMode(state.renderMode); syncHudStatus(); });
  $$('[data-pose]').forEach(b => b.onclick = () => { state.poseMode = b.dataset.pose; engine.setPoseMode(state.poseMode); syncHudStatus(); toast(`ท่าทาง: ${b.textContent.trim()}`); });
  $$('[data-tcg]').forEach(tab => tab.onclick = () => {
    $('#bottomDock').dataset.tab = tab.dataset.tcg;
    $$('[data-tcg]').forEach(t => t.setAttribute('aria-selected', t === tab ? 'true' : 'false'));
  });

  $('#explodeRange').oninput = e => {
    state.explode = Number(e.target.value); engine.setExplode(state.explode);
    $('#explodeVal').textContent = state.explode + '%'; $('#exBubble').textContent = state.explode + '%';
    $('#explodeRange').parentElement.style.setProperty('--ex', (state.explode / 100).toFixed(3));
  };
  $('#explodeVal').onclick = () => { state.explode = 0; $('#explodeRange').value = 0; $('#explodeRange').dispatchEvent(new Event('input')); };
  $('#sliceAxisSel').onchange = e => { state.sliceAxis = e.target.value; updateSlicePlane(); };
  $('#slicePosRange').oninput = e => { state.sliceNorm = Number(e.target.value) / 100; $('#cpLevelRange').value = e.target.value; updateSlicePlane(); if (state.compareOpen) drawScan(); };
  $('#btnSliceFlip').onclick = () => { state.sliceFlip = !state.sliceFlip; updateSlicePlane(); };
  $('#btnHeadlamp').onclick = () => { state.headlampOn = !state.headlampOn; engine.setHeadlamp(state.headlampOn); syncHudStatus(); };
  $('#btnHumanGhost').onclick = () => {
    state.showHumanGhost = !state.showHumanGhost; engine.setHumanGhost(state.showHumanGhost); syncHudStatus();
    toast(state.showHumanGhost ? 'เปิดโครงเทียบสัดส่วนคน 175 ซม. ข้างตัวหุ่น' : 'ปิดโครงเทียบสัดส่วนคน');
  };
  $('#btnLidarCones').onclick = () => { state.showLidarCones = !state.showLidarCones; engine.setLidarCones(state.showLidarCones); syncHudStatus(); };
  $('#btnArmorGhost').onclick = () => {
    engine.setSystemOpacity('armor', engine.getSystemOpacity('armor') < 70 ? 98 : 22);
    syncHudStatus(); if (state.activePanel === 'systems') renderDrawer();
  };
  $('#btnUnhideAll').onclick = () => { engine.unhideAll(); state.dissectStack = []; syncDissectHud(); toast('คืนชิ้นส่วนทั้งหมดแล้ว'); };
  $('#btnShareLink').onclick = () => {
    const url = `${location.origin}${location.pathname}#model=${state.modelId}${state.selectedId ? '&part=' + state.selectedId : ''}`;
    navigator.clipboard?.writeText(url).catch(() => {}); toast('คัดลอกลิงก์มุมมองแล้ว');
  };

  $$('#stethoHud [data-valve]').forEach(b => b.onclick = () => {
    state.stethoNode = b.dataset.valve;
    $$('#stethoHud [data-valve]').forEach(x => x.classList.toggle('on', x === b));
    const notes = {
      core: 'Power Core (48–67V BMS) — เสียงความถี่ต่ำจากอินเวอร์เตอร์จ่ายกำลังหลัก',
      neural: 'AI Compute Core (Orin / i7) — เสียงสัญญาณนาฬิกาและวงจรควบคุม 1,000 Hz',
      knee: 'Knee Actuator (QDD / SEA) — เสียงขดลวด PMSM และเฟืองทดแรงบิดสูง',
      fan: 'Cooling Turbines — เสียงลมจากโบลเวอร์ระบายความร้อนลำตัว'
    };
    $('#stValveNote').textContent = notes[state.stethoNode] || '';
    updateAudio();
  });
  $('#stBreathChk').onchange = e => { state.stethoFan = e.target.checked; updateAudio(); };
  $('#stVolRange').oninput = e => { state.stethoVol = Number(e.target.value) / 100; updateAudio(); };
  $('#btnCloseStetho').onclick = () => setStethoOn(false);

  $('#btnDissectUndo').onclick = () => { const last = state.dissectStack.pop(); if (last) { engine.unhidePart(last.key); syncDissectHud(); } };
  $('#btnDissectReset').onclick = () => { engine.unhideAll(); state.dissectStack = []; syncDissectHud(); };
  $('#btnCloseDissect').onclick = () => setDissectMode(false);

  $$('#spreadHud [data-spread]').forEach(b => b.onclick = () => {
    state.spreadId = b.dataset.spread;
    $$('#spreadHud [data-spread]').forEach(x => x.classList.toggle('on', x === b));
    syncFaultHud();
  });
  $('#btnSpreadPlay').onclick = () => { state.spreadPlaying = !state.spreadPlaying; $('#btnSpreadPlay').textContent = state.spreadPlaying ? '⏸ หยุด' : '▶ เล่น'; };
  $('#spProgressRange').oninput = e => { state.spreadProgress = Number(e.target.value); syncFaultHud(); };
  $('#btnSpreadReset').onclick = () => { state.spreadProgress = 0; syncFaultHud(); };
  $('#btnCloseSpread').onclick = () => { state.spreadOn = false; syncFaultHud(); };

  $$('#comparePane [data-mod]').forEach(b => b.onclick = () => { state.scanModality = b.dataset.mod; $$('#comparePane [data-mod]').forEach(x => x.classList.toggle('on', x === b)); drawScan(); });
  $$('#comparePane [data-plane]').forEach(b => b.onclick = () => {
    state.scanPlane = b.dataset.plane; $$('#comparePane [data-plane]').forEach(x => x.classList.toggle('on', x === b));
    if (state.sliceAxis !== 'none') { state.sliceAxis = state.scanPlane; $('#sliceAxisSel').value = state.sliceAxis; updateSlicePlane(); }
    drawScan();
  });
  $('#cpLabelsChk').onchange = e => { state.scanLabels = e.target.checked; drawScan(); };
  $('#cpLevelRange').oninput = e => { state.sliceNorm = Number(e.target.value) / 100; $('#slicePosRange').value = e.target.value; if (state.sliceAxis !== 'none') updateSlicePlane(); drawScan(); };
  $$('#comparePane [data-preset-lvl]').forEach(b => b.onclick = () => { $('#cpLevelRange').value = b.dataset.presetLvl; $('#cpLevelRange').dispatchEvent(new Event('input')); });

  $$('#ctxBar [data-ctx]').forEach(b => b.onclick = () => {
    const act = b.dataset.ctx;
    if (act === 'focus') focusPart(state.selectedId, state.selectedUrdfLink);
    else if (act === 'isolate') { state.isolateId = state.isolateId ? null : state.selectedId; engine.setIsolate(state.isolateId); }
    else if (act === 'dim') { state.dimOthers = !state.dimOthers; engine.setDimOthers(state.dimOthers); }
    else if (act === 'hide') { const k = state.selectedUrdfLink || state.selectedId; engine.hidePart(k); state.dissectStack.push({ key: k, label: k }); clearSelection(false); syncDissectHud(); }
    else if (act === 'scan') toggleCompareSplit(true);
    else if (act === 'clear') clearSelection(true);
  });
  $$('#dosTabs button').forEach(b => b.onclick = () => { state.dossierTab = b.dataset.dtab; renderDossier(); });
  $('#btnCloseDossier').onclick = () => { $('#rightDossier').hidden = true; onResize(); };
  $('#btnExpandDossier').onclick = () => { $('#rightDossier').classList.toggle('wide'); onResize(); };
  $('#btnSpeak').onclick = () => {
    const meta = window.ROBO_PART_MAP[state.selectedId];
    if (!meta || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(state.lang === 'en' ? `${meta.en}. ${tr(meta.overview)}` : `${meta.th}. ${meta.citizen}`);
    u.lang = state.lang === 'en' ? 'en-US' : 'th-TH';
    window.speechSynthesis.speak(u);
  };

  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === '/') { e.preventDefault(); sIn?.focus(); }
    else if (e.key === ' ') { e.preventDefault(); state.animatePulse = !state.animatePulse; syncHudStatus(); }
    else if (e.key.toLowerCase() === 'r') applyStandardView('fit');
    else if (e.key.toLowerCase() === 'x') setDissectMode(!state.dissectMode);
    else if (e.key.toLowerCase() === 's') setStethoOn(!state.stethoOn);
    else if (e.key.toLowerCase() === 'd') { state.spreadOn = !state.spreadOn; syncFaultHud(); }
    else if (e.ctrlKey && e.key.toLowerCase() === 'z' && state.dissectStack.length) { e.preventDefault(); $('#btnDissectUndo').click(); }
    else if (e.key === 'Escape') clearSelection(false);
  });

  function onResize() {
    const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    layoutBioArc();
  }
  window.addEventListener('resize', onResize);
  onResize();
  syncHudStatus();

  if (location.hash.length > 1) {
    const hp = new URLSearchParams(location.hash.slice(1));
    if (hp.get('model') && window.ROBO_MODELS[hp.get('model')]) await switchRobotModel(hp.get('model'));
    if (hp.get('part') && window.ROBO_PART_MAP[hp.get('part')]) selectPart(hp.get('part'), true);
  }

  let lastT = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (state.autoSpin) camCtrl.goalTheta += dt * 0.42;
    const damp = 1 - Math.exp(-dt * 9.5);
    camCtrl.theta += (camCtrl.goalTheta - camCtrl.theta) * damp;
    camCtrl.phi += (camCtrl.goalPhi - camCtrl.phi) * damp;
    camCtrl.radius += (camCtrl.goalRadius - camCtrl.radius) * damp;
    camCtrl.target.lerp(camCtrl.goalTarget, damp);

    camera.position.set(
      camCtrl.target.x + camCtrl.radius * Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta),
      camCtrl.target.y + camCtrl.radius * Math.cos(camCtrl.phi),
      camCtrl.target.z + camCtrl.radius * Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta)
    );
    camera.lookAt(camCtrl.target);

    beat.shownHz += (state.hz - beat.shownHz) * (1 - Math.exp(-dt * 7));
    const on = state.animatePulse && !calm.matches;
    const u = hzToNorm(state.hz);
    beat.pos = (beat.pos + dt * beat.shownHz / 60) % 1;
    beat.amp += ((on ? 1 : 0) - beat.amp) * (1 - Math.exp(-dt * 8));
    beat.u += (u - beat.u) * ($('#bioArcConsole').classList.contains('tc-drag') ? 1 : (1 - Math.exp(-dt * 14)));
    drawPulseLine();

    if (state.spreadOn && state.spreadPlaying) {
      state.spreadProgress = (state.spreadProgress + dt * 11) % 100;
      syncFaultHud();
    }

    const pulse = engine.step(dt, beat.shownHz, state.animatePulse);
    if (state.animatePulse && $('#tcBeat')) {
      $('#tcBeat').style.opacity = (0.15 + pulse.pulseSpike * 0.72).toFixed(2);
      $('#bcMainVal').textContent = `${Math.round(beat.shownHz)} Hz`;
    }
    if (beamNode) placeSysBeam();
  }
  requestAnimationFrame(animate);
}

boot().catch(err => {
  console.error('[Robo-Atlas] Boot error:', err);
  const ml = document.getElementById('mlText');
  if (ml) ml.textContent = 'โหลดไม่สำเร็จ: ' + err.message;
});
