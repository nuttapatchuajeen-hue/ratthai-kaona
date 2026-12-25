/* ══════════════════════════════════════════════════════════════════════
   app.js — เครื่องยนต์ของแผนที่ระบบสุริยะ
     · คำนวณตำแหน่งจากองค์ประกอบวงโคจรเคปเลอร์ (ไม่ดาวน์โหลดตำแหน่งจากใคร)
     · วาดด้วย three.js โดยเลื่อนจุดกำเนิดของฉากไปที่วัตถุเป้าหมายทุกเฟรม
       เพื่อให้ตัวเลข float ไม่สั่นเวลาซูมเข้าไปใกล้ผิวดาว
   ══════════════════════════════════════════════════════════════════════ */
'use strict';

/* ── สถานะ ─────────────────────────────────────────────────────────── */
const S = {
  // ภาษาเริ่มต้นตามที่เลือกไว้ทั้งเว็บ (localStorage 'md-lang' — ปุ่ม TH|EN ของหน้าอื่น ๆ)
  lang: (() => { try { return localStorage.getItem('md-lang') === 'en' ? 'en' : 'th'; } catch (e) { return 'th'; } })(),
  time: Date.now(),
  tzMode: 'local',
  live: true,
  playing: true,
  rateIdx: 0,
  sign: 1,
  focus: 'earth',
  orbits: true, labels: true, moons: true, belt: true, kuiper: true, oort: true,
  stars: true, galaxy: true, grid: false, trails: false,
  asteroids: false, comets: false, dwarfs: false, craft: true, sats: true, starlink: false, figures: false, deep: true, exo: true,
  shadows: true, cosmic: true, cmb: true, ism: true, darkmatter: false, helio: false,
  enlarge: false,
  lightMode: 0,                      // 0 = ธรรมชาติ (Natural) · 1 = สว่างทั่ว (Flood) · 2 = เงาจริง (Shadow)
  measureA: 'earth', measureB: 'mars'
};
const L = () => UI[S.lang];

/* ── มาตราส่วนใหญ่: จากผิวดาวถึงกาแล็กซี ───────────────────────────── */
const LY = 9.4607304726e12;        // กิโลเมตรต่อหนึ่งปีแสง
const GAL_U = 0.001;               // 1 หน่วยในฉากกาแล็กซี = 1,000 ปีแสง
const SUN_R_GAL = 26.0;            // ดวงอาทิตย์ห่างใจกลางทางช้างเผือก 26,000 ปีแสง
const MAX_DIST = 150000e6 * LY;    // ซูมออกได้ไกลสุด: เห็นขอบเอกภพที่สังเกตได้ทั้งวง
const log10 = Math.log10 || (x => Math.log(x) / Math.LN10);
const step01 = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const RINGS = {
  saturn: { in: 1.24, out: 2.35, gaps: [[0.702, 0.045], [0.949, 0.012]], col: [230, 214, 184], alpha: 1.0 },
  uranus: { in: 1.62, out: 2.02, gaps: [[0.34, 0.30], [0.72, 0.14]], col: [148, 164, 176], alpha: 0.55 }
};

const REG = {};                 // ทะเบียนวัตถุทั้งหมด keyed by id
const ORDER = [];               // ลำดับสำหรับเมนู
const $ = s => document.querySelector(s);
const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };

/* ══ ดาราศาสตร์ ══════════════════════════════════════════════════════ */
const days = ms => (ms - J2000) / 86400000;
const norm2pi = a => { a %= 2 * Math.PI; return a < 0 ? a + 2 * Math.PI : a; };

function kepler(M, e) {
  M = norm2pi(M + Math.PI) - Math.PI;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 8; k++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}

/* ตำแหน่งดาวเคราะห์ในระบบพิกัดสุริยวิถี J2000 (หน่วย: กม.) */
function planetPos(id, ms, out) {
  const E = ELEMENTS[id], T = days(ms) / 36525;
  const a = E.a[0] + E.a[1] * T;
  const e = E.e[0] + E.e[1] * T;
  const inc = (E.i[0] + E.i[1] * T) * DEG;
  const Lo = (E.L[0] + E.L[1] * T) * DEG;
  const pi = (E.w[0] + E.w[1] * T) * DEG;
  const nd = (E.n[0] + E.n[1] * T) * DEG;
  const om = pi - nd;
  const Ecc = kepler(Lo - pi, e);
  const xp = a * (Math.cos(Ecc) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(Ecc);
  const cw = Math.cos(om), sw = Math.sin(om), cn = Math.cos(nd), sn = Math.sin(nd),
        ci = Math.cos(inc), si = Math.sin(inc);
  out.x = ((cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp) * AU;
  out.y = ((cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp) * AU;
  out.z = ((sw * si) * xp + (cw * si) * yp) * AU;
  return out;
}

/* วัตถุขนาดเล็กบางดวงรีเกือบเป็นเส้นตรง (ดาวหาง e ถึง 0.999) วิธีนิวตันแบบ
   ปล่อยอิสระจะกระโดดข้ามคำตอบ จึงจำกัดความยาวก้าวไว้ให้ลู่เข้าแน่นอน */
function keplerE(M, e) {
  M = norm2pi(M + Math.PI) - Math.PI;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 60; k++) {
    let d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    if (Math.abs(d) > 0.6) d = Math.sign(d) * 0.6;
    E -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return E;
}

/* วงโคจรไฮเพอร์โบลา (e > 1): M = e·sinh H − H  — วัตถุจากนอกระบบสุริยะ */
function keplerH(M, e) {
  let H = Math.asinh(M / e);
  for (let k = 0; k < 80; k++) {
    let d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1);
    if (Math.abs(d) > 1) d = Math.sign(d);
    H -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return H;
}

/* หมุนพิกัดในระนาบวงโคจร (x ชี้ไปจุดใกล้ที่สุด) เข้าสู่พิกัดสุริยวิถี */
function perifocal(xp, yp, wDeg, iDeg, omDeg, out) {
  const w = wDeg * DEG, i = iDeg * DEG, n = omDeg * DEG;
  const cw = Math.cos(w), sw = Math.sin(w), cn = Math.cos(n), sn = Math.sin(n),
        ci = Math.cos(i), si = Math.sin(i);
  out.x = ((cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp) * AU;
  out.y = ((cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp) * AU;
  out.z = ((sw * si) * xp + (cw * si) * yp) * AU;
  return out;
}

/* ตำแหน่งวัตถุขนาดเล็ก: นับมุมจากเวลาที่ผ่านจุดใกล้ดวงอาทิตย์สุด (tp)
   M = n × (JD − tp) ใช้ได้ทั้งวงรีและไฮเพอร์โบลา */
function smallPos(def, ms, out) {
  const E = def.el;
  const M = E.n * (2451545 + days(ms) - E.tp) * DEG;
  let xp, yp;
  if (E.e < 1) {
    const Ecc = keplerE(M, E.e);
    xp = E.a * (Math.cos(Ecc) - E.e);
    yp = E.a * Math.sqrt(1 - E.e * E.e) * Math.sin(Ecc);
  } else {
    const A = Math.abs(E.a), H = keplerH(M, E.e);
    xp = A * (E.e - Math.cosh(H));
    yp = A * Math.sqrt(E.e * E.e - 1) * Math.sinh(H);
  }
  return perifocal(xp, yp, E.w, E.i, E.om, out);
}

/* ยานอวกาศ: ปกติใช้สูตรเดียวกับวัตถุขนาดเล็ก ยกเว้นลำที่ประจำอยู่จุดสมดุล L2
   ของระบบดวงอาทิตย์–โลก ซึ่งต้องอ้างจากตำแหน่งโลกโดยตรง (จึงต้องเรียกหลังโลก) */
function craftPos(def, ms, out) {
  if (def.special !== 'l2') return smallPos(def, ms, out);
  const e = worldOf('earth');
  const r = Math.sqrt(e.x * e.x + e.y * e.y + e.z * e.z);
  const k = 1 + 1.5e6 / r;                   // L2 ไกลจากดวงอาทิตย์กว่าโลก 1.5 ล้าน กม.
  out.x = e.x * k; out.y = e.y * k; out.z = e.z * k;
  // ของจริงไม่ได้นิ่งอยู่ที่จุดนั้น แต่วนรอบจุดเป็นวงกว้างราว 8 แสน กม. คาบราวครึ่งปี
  const a = days(ms) / 182.6 * 2 * Math.PI;
  out.x += (-e.y / r) * 4.0e5 * Math.cos(a);
  out.y += (e.x / r) * 4.0e5 * Math.cos(a);
  out.z += 2.0e5 * Math.sin(a);
  return out;
}

/* ดวงจันทร์ของโลก — ทฤษฎี ELP-2000/82 ฉบับย่อของ Jean Meeus
   (Astronomical Algorithms ฉบับที่ 2 บทที่ 47): 60 พจน์สำหรับลองจิจูดและระยะทาง
   อีก 60 พจน์สำหรับละติจูด แม่นราว 10″ ในลองจิจูด และ 4″ ในละติจูด
   ผลของสูตรอ้างกับวิษุวัตเฉลี่ย "ของวันนั้น" แต่ดาวเคราะห์ทุกดวงในแผนที่อ้างกรอบ J2000
   จึงต้องหมุนกลับด้วยการหมุนควง (precession) ก่อนใช้ — ถ้าไม่หมุน ปี 2570 จะคลาดกัน 0.38°
   ซึ่งเท่ากับดวงจันทร์เดินราว 40 นาที เงาสุริยุปราคาจะเลื่อนไปทั้งทวีป
   ตัวเลขตรวจกับตัวอย่าง 47.a ของ Meeus และกับ JPL Horizons แล้ว                          */

/* ต่อแถว: D, M, M′, F, Σl (หน่วย 10⁻⁶ องศา), Σr (หน่วย เมตร) */
const MOON_LR = [
  0, 0, 1, 0, 6288774, -20905355,    2, 0, -1, 0, 1274027, -3699111,
  2, 0, 0, 0, 658314, -2955968,      0, 0, 2, 0, 213618, -569925,
  0, 1, 0, 0, -185116, 48888,        0, 0, 0, 2, -114332, -3149,
  2, 0, -2, 0, 58793, 246158,        2, -1, -1, 0, 57066, -152138,
  2, 0, 1, 0, 53322, -170733,        2, -1, 0, 0, 45758, -204586,
  0, 1, -1, 0, -40923, -129620,      1, 0, 0, 0, -34720, 108743,
  0, 1, 1, 0, -30383, 104755,        2, 0, 0, -2, 15327, 10321,
  0, 0, 1, 2, -12528, 0,             0, 0, 1, -2, 10980, 79661,
  4, 0, -1, 0, 10675, -34782,        0, 0, 3, 0, 10034, -23210,
  4, 0, -2, 0, 8548, -21636,         2, 1, -1, 0, -7888, 24208,
  2, 1, 0, 0, -6766, 30824,          1, 0, -1, 0, -5163, -8379,
  1, 1, 0, 0, 4987, -16675,          2, -1, 1, 0, 4036, -12831,
  2, 0, 2, 0, 3994, -10445,          4, 0, 0, 0, 3861, -11650,
  2, 0, -3, 0, 3665, 14403,          0, 1, -2, 0, -2689, -7003,
  2, 0, -1, 2, -2602, 0,             2, -1, -2, 0, 2390, 10056,
  1, 0, 1, 0, -2348, 6322,           2, -2, 0, 0, 2236, -9884,
  0, 1, 2, 0, -2120, 5751,           0, 2, 0, 0, -2069, 0,
  2, -2, -1, 0, 2048, -4950,         2, 0, 1, -2, -1773, 4130,
  2, 0, 0, 2, -1595, 0,              4, -1, -1, 0, 1215, -3958,
  0, 0, 2, 2, -1110, 0,              3, 0, -1, 0, -892, 3258,
  2, 1, 1, 0, -810, 2616,            4, -1, -2, 0, 759, -1897,
  0, 2, -1, 0, -713, -2117,          2, 2, -1, 0, -700, 2354,
  2, 1, -2, 0, 691, 0,               2, -1, 0, -2, 596, 0,
  4, 0, 1, 0, 549, -1423,            0, 0, 4, 0, 537, -1117,
  4, -1, 0, 0, 520, -1571,           1, 0, -2, 0, -487, -1739,
  2, 1, 0, -2, -399, 0,              0, 0, 2, -2, -381, -4421,
  1, 1, 1, 0, 351, 0,                3, 0, -2, 0, -340, 0,
  4, 0, -3, 0, 330, 0,               2, -1, 2, 0, 327, 0,
  0, 2, 1, 0, -323, 1165,            1, 1, -1, 0, 299, 0,
  2, 0, 3, 0, 294, 0,                2, 0, -1, -2, 0, 8752
];

/* ต่อแถว: D, M, M′, F, Σb (หน่วย 10⁻⁶ องศา) */
const MOON_B = [
  0, 0, 0, 1, 5128122,    0, 0, 1, 1, 280602,     0, 0, 1, -1, 277693,
  2, 0, 0, -1, 173237,    2, 0, -1, 1, 55413,     2, 0, -1, -1, 46271,
  2, 0, 0, 1, 32573,      0, 0, 2, 1, 17198,      2, 0, 1, -1, 9266,
  0, 0, 2, -1, 8822,      2, -1, 0, -1, 8216,     2, 0, -2, -1, 4324,
  2, 0, 1, 1, 4200,       2, 1, 0, -1, -3359,     2, -1, -1, 1, 2463,
  2, -1, 0, 1, 2211,      2, -1, -1, -1, 2065,    0, 1, -1, -1, -1870,
  4, 0, -1, -1, 1828,     0, 1, 0, 1, -1794,      0, 0, 0, 3, -1749,
  0, 1, -1, 1, -1565,     1, 0, 0, 1, -1491,      0, 1, 1, 1, -1475,
  0, 1, 1, -1, -1410,     0, 1, 0, -1, -1344,     1, 0, 0, -1, -1335,
  0, 0, 3, 1, 1107,       4, 0, 0, -1, 1021,      4, 0, -1, 1, 833,
  0, 0, 1, -3, 777,       4, 0, -2, 1, 671,       2, 0, 0, -3, 607,
  2, 0, 2, -1, 596,       2, -1, 1, -1, 491,      2, 0, -2, 1, -451,
  0, 0, 3, -1, 439,       2, 0, 2, 1, 422,        2, 0, -3, -1, 421,
  2, 1, -1, 1, -366,      2, 1, 0, 1, -351,       4, 0, 0, 1, 331,
  2, -1, 1, 1, 315,       2, -2, 0, -1, 302,      0, 0, 1, 3, -283,
  2, 1, 1, -1, -229,      1, 1, 0, -1, 223,       1, 1, 0, 1, 223,
  0, 1, -2, -1, -220,     2, 1, -1, -1, -220,     1, 0, 1, 1, -185,
  2, -1, -2, -1, 181,     0, 1, 2, 1, -177,       4, 0, -2, -1, 176,
  4, -1, -1, -1, 166,     1, 0, 1, -1, -164,      4, 0, 1, -1, 132,
  1, 0, -1, -1, -119,     4, -1, 0, -1, 115,      2, -2, 0, 1, 107
];

/* ΔT = TT − UT (วินาที) — นาฬิกาปรมาณูเดินเร็วกว่าการหมุนของโลก
   ดวงจันทร์เดินราว 1 กม./วินาที ถ้าไม่ชดเชย 69 วินาที เงาจะคลาดราว 70 กม.
   ค่า 1950–2025 จากการวัดจริง (IERS) หลังจากนั้นเป็นการประมาณ ก่อนหน้าใช้สูตรระยะยาวของ Espenak–Meeus */
const DELTA_T = [1950, 29.1, 1955, 31.1, 1960, 33.2, 1965, 35.7, 1970, 40.2, 1975, 45.5, 1980, 50.5,
                 1985, 54.3, 1990, 56.9, 1995, 60.8, 2000, 63.8, 2005, 64.7, 2010, 66.1, 2015, 67.6,
                 2020, 69.4, 2025, 69.2];
function deltaT(ms) {
  const y = 2000 + days(ms) / 365.25;
  const n = DELTA_T.length;
  if (y <= DELTA_T[0]) { const u = (y - 1820) / 100; return -20 + 32 * u * u - 4.98; }
  if (y >= DELTA_T[n - 2]) { const k = y - DELTA_T[n - 2]; return DELTA_T[n - 1] + 0.3 * k + 0.004 * k * k; }
  for (let i = 0; i < n - 2; i += 2) {
    if (y < DELTA_T[i + 2]) {
      const f = (y - DELTA_T[i]) / (DELTA_T[i + 2] - DELTA_T[i]);
      return DELTA_T[i + 1] + (DELTA_T[i + 3] - DELTA_T[i + 1]) * f;
    }
  }
  return DELTA_T[n - 1];
}

/* T = ศตวรรษจูเลียนนับจาก J2000 ในเวลา TT → ลองจิจูด/ละติจูด (เรเดียน) กับวิษุวัตของวันนั้น + ระยะ (กม.) */
function moonEclDate(T) {
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  const Lp = (218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000) * DEG;
  const D  = (297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000) * DEG;
  const M  = (357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000) * DEG;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000) * DEG;
  const F  = (93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000) * DEG;
  const A1 = (119.75 + 131.849 * T) * DEG;
  const A2 = (53.09 + 479264.290 * T) * DEG;
  const A3 = (313.45 + 481266.484 * T) * DEG;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const ecc = [1, E, E * E];                   // พจน์ที่มี M ต้องคูณ E ตามจำนวนเท่าของ M
  let sl = 0, sr = 0, sb = 0;
  for (let i = 0; i < MOON_LR.length; i += 6) {
    const m = MOON_LR[i + 1];
    const a = MOON_LR[i] * D + m * M + MOON_LR[i + 2] * Mp + MOON_LR[i + 3] * F;
    const e = ecc[m < 0 ? -m : m];
    sl += MOON_LR[i + 4] * e * Math.sin(a);
    sr += MOON_LR[i + 5] * e * Math.cos(a);
  }
  for (let i = 0; i < MOON_B.length; i += 5) {
    const m = MOON_B[i + 1];
    const a = MOON_B[i] * D + m * M + MOON_B[i + 2] * Mp + MOON_B[i + 3] * F;
    sb += MOON_B[i + 4] * ecc[m < 0 ? -m : m] * Math.sin(a);
  }
  sl += 3958 * Math.sin(A1) + 1962 * Math.sin(Lp - F) + 318 * Math.sin(A2);
  sb += -2235 * Math.sin(Lp) + 382 * Math.sin(A3) + 175 * Math.sin(A1 - F) + 175 * Math.sin(A1 + F)
      + 127 * Math.sin(Lp - Mp) - 115 * Math.sin(Lp + Mp);
  return { lon: Lp + sl * 1e-6 * DEG, lat: sb * 1e-6 * DEG, r: 385000.56 + sr / 1000, sl, sb, sr };
}

/* หมุนพิกัดสุริยวิถีจากวิษุวัตของวันนั้น (T) กลับไปกรอบ J2000 — Meeus สมการ 21.5–21.6
   โดยตั้งยุคเริ่ม = วันนั้น และช่วงเวลา t = −T                                         */
const ARCSEC = DEG / 3600;
function eclDateToJ2000(lon, lat, T) {
  const t = -T, TT = T * T;
  const eta = ((47.0029 - 0.06603 * T + 0.000598 * TT) * t + (-0.03302 + 0.000598 * T) * t * t + 0.00006 * t * t * t) * ARCSEC;
  const Pi = 174.876384 * DEG + (3289.4789 * T + 0.60622 * TT - (869.8089 + 0.50491 * T) * t + 0.03536 * t * t) * ARCSEC;
  const p = ((5029.0966 + 2.22226 * T - 0.000042 * TT) * t + (1.11113 - 0.000042 * T) * t * t - 0.000006 * t * t * t) * ARCSEC;
  const ce = Math.cos(eta), se = Math.sin(eta), cb = Math.cos(lat), sb = Math.sin(lat);
  const s = Math.sin(Pi - lon), c = Math.cos(Pi - lon);
  return [p + Pi - Math.atan2(ce * cb * s - se * sb, cb * c), Math.asin(ce * sb + se * cb * s)];
}

function lunarPos(ms, out) {
  const T = (days(ms) + deltaT(ms) / 86400) / 36525;
  const m = moonEclDate(T);
  const [lon, lat] = eclDateToJ2000(m.lon, m.lat, T);
  const cb = Math.cos(lat);
  out.x = m.r * cb * Math.cos(lon);
  out.y = m.r * cb * Math.sin(lon);
  out.z = m.r * Math.sin(lat);
  return out;
}

/* แกนหมุนของดาว: เวกเตอร์หนึ่งหน่วยในระบบสุริยวิถี */
function axisVector(tiltDeg, nodeDeg) {
  const t = tiltDeg * DEG, n = nodeDeg * DEG;
  return new THREE.Vector3(Math.sin(t) * Math.cos(n), Math.sin(t) * Math.sin(n), Math.cos(t));
}

/* ฐานพิกัดของระนาบศูนย์สูตร [i, j, k] โดย k คือแกนหมุน — ใช้วางวงโคจรของดวงจันทร์ */
function equatorBasis(tiltDeg, nodeDeg) {
  const k = axisVector(tiltDeg || 0, nodeDeg || 0);
  const i = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 0, 1), k);
  if (i.lengthSq() < 1e-9) i.set(1, 0, 0);                 // แกนหมุนตั้งฉากกับสุริยวิถีพอดี
  i.normalize();
  const j = new THREE.Vector3().crossVectors(k, i).normalize();
  return [i, j, k];
}

/* ดวงจันทร์ทั่วไป: วงรีเคปเลอร์ในระนาบศูนย์สูตรของดาวแม่ */
function satellitePos(m, ms, out) {
  const d = days(ms);
  const n = 2 * Math.PI / m.period;
  const Ecc = kepler(n * d + m._phase, m.e);
  const xp = m.a * (Math.cos(Ecc) - m.e), yp = m.a * Math.sqrt(1 - m.e * m.e) * Math.sin(Ecc);
  const ci = Math.cos(m.inc * DEG), si = Math.sin(m.inc * DEG);
  const cn = Math.cos(m.node * DEG), sn = Math.sin(m.node * DEG);
  // หมุนด้วยความเอียงและโหนดภายในระนาบศูนย์สูตรของดาวแม่
  const x1 = xp * cn - yp * ci * sn;
  const y1 = xp * sn + yp * ci * cn;
  const z1 = yp * si;
  const B = m._basis;                       // [i, j, k] ของระนาบศูนย์สูตรดาวแม่
  out.x = B[0].x * x1 + B[1].x * y1 + B[2].x * z1;
  out.y = B[0].y * x1 + B[1].y * y1 + B[2].y * z1;
  out.z = B[0].z * x1 + B[1].z * y1 + B[2].z * z1;
  return out;
}

/* ══ ฉาก 3 มิติ ══════════════════════════════════════════════════════ */
let renderer, scene, camera, skyScene, skyCam, sunLight, craftLight, ambLight, labelLayer;
let starFade = 1, galFade = 0;
const origin = { x: 0, y: 0, z: 0 };          // จุดกำเนิดฉาก = ตำแหน่งเป้าหมาย (กม.)
const camState = { dist: 0, az: 0.9, el: 0.42, tDist: 0 };
const trans = { on: false, from: null, to: null, t: 0, dur: 1.5, d0: 0, d1: 0 };
const tmp = new THREE.Vector3();
const V = () => ({ x: 0, y: 0, z: 0 });

function toScene(w, v) {
  v.set((w.x - origin.x) / KMU, (w.y - origin.y) / KMU, (w.z - origin.z) / KMU);
  return v;
}

function initScene() {
  const canvas = $('#gl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x05070c, 1);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.autoClear = false;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(48, 1, 0.001, 1e10);
  camera.up.set(0, 0, 1);

  skyScene = new THREE.Scene();
  skyCam = new THREE.PerspectiveCamera(48, 1, 1, 4000);
  skyCam.up.set(0, 0, 1);

  // ฉากดาวฤกษ์จริง: 1 หน่วย = 1 ปีแสง กล้องยืนที่ตำแหน่งจริงเทียบดวงอาทิตย์
  starScene = new THREE.Scene();
  starCam = new THREE.PerspectiveCamera(48, 1, 1e-4, 24000);
  starCam.up.set(0, 0, 1);

  sunLight = new THREE.PointLight(0xfff3e0, 2.1, 0, 0);
  scene.add(sunLight);
  // ไฟนุ่ม ๆ จากทางกล้อง เปิดเฉพาะตอนเข้าไปดูยานใกล้ ๆ ไม่งั้นด้านที่หันหนีดวงอาทิตย์จะมืดสนิท
  craftLight = new THREE.DirectionalLight(0xdfe8f5, 0);
  scene.add(craftLight);
  scene.add(craftLight.target);
  ambLight = new THREE.AmbientLight(0x2d3a56, 0.52);
  scene.add(ambLight);

  labelLayer = $('#labels');
  buildSky();
  buildRealStars();
  buildConstellations();
  buildGalaxy();
  buildGalaxyMarks();
  buildDeep();
  buildExo();
  buildGrid();
  buildBelt();
  buildHelio();                     // ฟองเฮลิโอสเฟียร์ + เครื่องหมายจุดที่วอยเอเจอร์ข้ามขอบ
  buildSignal();                    // แถบสัญญาณวิทยุยาน → โลก (ซ่อนไว้จนกว่าจะเปิด)
  resize();
  addEventListener('resize', resize);
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = skyCam.aspect = galCam.aspect = w / h;
  _lastOffX = -1;
  camera.updateProjectionMatrix();
  skyCam.updateProjectionMatrix();
  galCam.updateProjectionMatrix();
  markHudDirty();
}

/* ── ดาวฤกษ์พื้นหลัง + แถบทางช้างเผือก (สร้างเองทั้งหมด) ───────────── */
function buildSky() {
  const N = 7000, MW = 5200;
  const pos = new Float32Array((N + MW) * 3), col = new Float32Array((N + MW) * 3), siz = new Float32Array(N + MW);
  let s = 991;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff);
  // ขั้วของระนาบกาแล็กซีในพิกัดสุริยวิถี (โดยประมาณ)
  const pl = 180.02 * DEG, pb = 29.81 * DEG;
  const P = new THREE.Vector3(Math.cos(pb) * Math.cos(pl), Math.cos(pb) * Math.sin(pl), Math.sin(pb));
  const A = new THREE.Vector3().crossVectors(P, new THREE.Vector3(0, 0, 1)).normalize();
  const Bv = new THREE.Vector3().crossVectors(P, A).normalize();
  const put = (i, dir, bright, size) => {
    pos[i * 3] = dir.x * 1200; pos[i * 3 + 1] = dir.y * 1200; pos[i * 3 + 2] = dir.z * 1200;
    const warm = rnd();
    const r = bright * (warm > 0.72 ? 1 : warm > 0.34 ? 0.96 : 0.86);
    const g = bright * (warm > 0.72 ? 0.88 : 0.95);
    const b = bright * (warm > 0.72 ? 0.74 : warm > 0.34 ? 0.94 : 1);
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    siz[i] = size;
  };
  for (let i = 0; i < N; i++) {
    const u = rnd() * 2 - 1, th = rnd() * 2 * Math.PI, k = Math.sqrt(1 - u * u);
    const dir = new THREE.Vector3(k * Math.cos(th), k * Math.sin(th), u);
    const m = Math.pow(rnd(), 2.6);
    put(i, dir, 0.30 + m * 0.70, 1.1 + m * 3.4);
  }
  for (let i = 0; i < MW; i++) {                       // แถบสว่างรอบระนาบกาแล็กซี
    const ang = rnd() * 2 * Math.PI;
    let g = 0; for (let k = 0; k < 4; k++) g += rnd();
    const off = (g / 2 - 1) * 0.30 * (0.5 + rnd());
    const dir = new THREE.Vector3()
      .addScaledVector(A, Math.cos(ang)).addScaledVector(Bv, Math.sin(ang))
      .addScaledVector(P, off).normalize();
    put(N + i, dir, 0.10 + Math.pow(rnd(), 3) * 0.42, 0.9 + rnd() * 1.7);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  const pts = new THREE.Points(geo, starMaterial());
  pts.frustumCulled = false;
  pts.name = 'stars';
  skyScene.add(pts);
}

/* จุดดาวใช้เชเดอร์เดียวกันทั้งท้องฟ้ารอบตัวและกาแล็กซี — ขนาดคงที่เป็นพิกเซล
   และมีตัวคูณ fade ไว้ไล่สลับกันตอนซูมออกจากย่านดวงอาทิตย์ */
let starSprite = null;
function starMaterial() {
  if (!starSprite) starSprite = new THREE.CanvasTexture(glowTexture([
    [0, 'rgba(255,255,255,1)'], [0.28, 'rgba(255,255,255,.72)'],
    [0.6, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']], 64));
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: starSprite }, scale: { value: 1 }, fade: { value: 1 } },
    vertexShader: `attribute float size; varying vec3 vC; uniform float scale;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_PointSize = size * scale; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float fade; varying vec3 vC;
      void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC,1.0) * t * fade; }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true
  });
}

/* ── ระนาบสุริยวิถี: วงกลมอ้างอิงทุก ๆ ระยะ ────────────────────────── */
let gridGroup;
function buildGrid() {
  gridGroup = new THREE.Group();
  gridGroup.visible = false;
  const rings = [1, 5, 10, 20, 30, 40];
  for (const r of rings) {
    const pts = [];
    for (let i = 0; i <= 128; i++) {
      const a = i / 128 * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r * AU / KMU, Math.sin(a) * r * AU / KMU, 0));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    gridGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({
      color: 0x2a3d55, transparent: true, opacity: r === 1 ? 0.55 : 0.34 })));
  }
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, R = 40 * AU / KMU;
    const g = new THREE.BufferGeometry().setFromPoints(
      [new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0)]);
    gridGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({
      color: 0x22334a, transparent: true, opacity: 0.26 })));
  }
  scene.add(gridGroup);
}

/* ── วงแหวนวัตถุเล็กแบบ Style 1 (ละอองฝุ่นโปร่งแสง + เม็ดนุ่มหลายสี/หลายขนาด · โทรจัน L4/L5 · เมฆออร์ต) ──
   คำนวณวงโคจรเคปเลอร์บน GPU ทั้งหมด (ลื่น 60 FPS) · แสงนุ่มสม่ำเสมอรอบวง ไม่กระพริบ
   เม็ดหิน/น้ำแข็งเป็นจุดกลมนุ่ม (soft bokeh) แยกสีตามองค์ประกอบจริง + แผ่นฝุ่นไล่จางขอบ + รองรับ logdepthbuf */
function beltParticleMaterial(cfg) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uDays:     { value: 0.0 },
      uTime:     { value: 0.0 },
      uFade:     { value: 1.0 },
      uScale:    { value: 1.0 },
      uCamHelio: { value: new THREE.Vector3(0, 0, 5) },
      uRefR:     { value: cfg.refR },
      uJupAng:   { value: 0.0 },
      uIsTrojan: { value: cfg.isTrojan ? 1.0 : 0.0 },
      uStatic:   { value: cfg.isStatic ? 1.0 : 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec4 aOrb;    // (r_scene, th0, meanMotion, z_scene) หรือ (x,y,z,r) ถ้า static
      attribute vec4 aStyle;  // (size_px, bright, seed, tempShift)
      attribute vec3 aCol;
      uniform float uDays;
      uniform float uTime;
      uniform float uFade;
      uniform float uScale;
      uniform vec3 uCamHelio;
      uniform float uRefR;
      uniform float uJupAng;
      uniform float uIsTrojan;
      uniform float uStatic;
      varying vec3 vCol;
      varying float vAlpha;
      void main() {
        vec3 p;
        float rNorm;
        if (uStatic > 0.5) {
          p = aOrb.xyz;
          rNorm = clamp(length(p) / max(1e-6, uRefR), 0.15, 2.5);
        } else {
          float th = uIsTrojan > 0.5 ? (uJupAng + aOrb.y + sin(uDays * 0.0005 + aStyle.z * 6.283) * 0.06) : (aOrb.y + aOrb.z * uDays);
          p = vec3(cos(th) * aOrb.x, sin(th) * aOrb.x, aOrb.w);
          rNorm = clamp(aOrb.x / max(1e-6, uRefR), 0.5, 2.0);
        }

        // โทนสีนุ่มสม่ำเสมอรอบวง (Style 1: ไม่วูบวาบ ไม่หรี่มืดตามมุมเฟส)
        float rSoft = mix(1.08, 0.88, smoothstep(0.60, 1.45, rNorm));
        vCol = aCol * rSoft;
        vAlpha = aStyle.y * uFade;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aStyle.x * uScale, 1.4, 11.5);
        gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec3 vCol;
      varying float vAlpha;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float r2 = dot(q, q) * 4.0;
        if (r2 > 1.0) discard;
        // แกนกลมนุ่ม + รัศมีฟุ้งละมุน (Soft Bokeh)
        float core = exp(-r2 * 4.4) * 0.85;
        float halo = pow(1.0 - r2, 1.8) * 0.42;
        float a = (core + halo) * vAlpha;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vCol * a, a);
        #include <logdepthbuf_fragment>
      }`
  });
}

function makeDustDisc(cfg) {
  const geo = new THREE.RingGeometry(cfg.rIn * AU / KMU, cfg.rOut * AU / KMU, 160, 1);
  const pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
  const r0 = cfg.rIn * AU / KMU, r1 = cfg.rOut * AU / KMU;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - r0) / (r1 - r0), (Math.atan2(v.y, v.x) + Math.PI) / (2 * Math.PI));
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uFade:   { value: 1.0 },
      uTime:   { value: 0.0 },
      uColIn:  { value: new THREE.Vector3(...cfg.colIn) },
      uColOut: { value: new THREE.Vector3(...cfg.colOut) },
      uAlpha:  { value: cfg.alpha },
      uGaps:   { value: cfg.gaps ? 1.0 : 0.0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uFade;
      uniform float uTime;
      uniform vec3 uColIn;
      uniform vec3 uColOut;
      uniform float uAlpha;
      uniform float uGaps;
      varying vec2 vUv;
      void main() {
        float t = vUv.x;
        // ไล่จางนุ่มที่ขอบในและขอบนอก + แน่นช่วงกลางแถบ
        float env = smoothstep(0.0, 0.24, t) * (1.0 - smoothstep(0.68, 1.0, t));
        float core = exp(-pow((t - 0.44) * 2.5, 2.0));
        float d = env * (0.45 + 0.55 * core);
        // ร่องช่องว่างเคิร์กวูดจาง ๆ ในแถบดาวเคราะห์น้อยหลัก
        if (uGaps > 0.5) {
          float g1 = 1.0 - 0.55 * exp(-pow((t - 0.36) * 42.0, 2.0));
          float g2 = 1.0 - 0.45 * exp(-pow((t - 0.54) * 48.0, 2.0));
          float g3 = 1.0 - 0.55 * exp(-pow((t - 0.78) * 38.0, 2.0));
          d *= g1 * g2 * g3;
        }
        // ริ้วฝุ่นบาง ๆ หมุนช้า ๆ ให้ผิวแถบไม่เรียบเป็นพลาสติก
        float ang = vUv.y * 6.28318;
        float streak = 0.86 + 0.14 * sin(t * 26.0 + sin(ang * 3.0 + uTime * 0.04) * 1.4);
        vec3 col = mix(uColIn, uColOut, t);
        float a = d * streak * uAlpha * uFade;
        if (a < 0.002) discard;
        gl_FragColor = vec4(col * a, a);
        #include <logdepthbuf_fragment>
      }`
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  scene.add(mesh);
  return mesh;
}

function makeRing(cfg) {
  const N = cfg.count;
  const pos = new Float32Array(N * 3);
  const orb = new Float32Array(N * 4);
  const sty = new Float32Array(N * 4);
  const col = new Float32Array(N * 3);
  let s = cfg.seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 0.92;
  let i = 0;
  while (i < N) {
    let a, th, z;
    if (cfg.isTrojan) {
      // กระจุกโทรจัน L4 (+60°) และ L5 (−60°) รอบวงโคจรดาวพฤหัสบดี (5.20 AU)
      const side = (i & 1) ? 1 : -1;
      a = 5.203 + gauss() * 0.24;
      th = side * (Math.PI / 3) + gauss() * 0.28;
      z = gauss() * 0.42 * AU / KMU;
    } else {
      // กระจายตัวแบบหนาแน่นช่วงกลางแถบ ค่อย ๆ จางที่ขอบใน–นอก
      const u = (rnd() * 0.65 + (rnd() + rnd()) * 0.175);
      a = cfg.aMin + u * (cfg.aMax - cfg.aMin);
      let ok = true;
      for (const g of (cfg.gaps || [])) if (Math.abs(a - g[0]) < g[1]) { ok = false; break; }
      if (!ok) continue;
      th = rnd() * 2 * Math.PI;
      z = gauss() * cfg.thick * a * AU / KMU;
    }
    const rScene = a * AU / KMU;
    orb[i * 4]     = rScene;
    orb[i * 4 + 1] = th;
    orb[i * 4 + 2] = 2 * Math.PI / (365.25 * Math.pow(a, 1.5));
    orb[i * 4 + 3] = z;

    // หลากหลายขนาด (เม็ดฝุ่นจิ๋วจำนวนมาก + ก้อนใหญ่เด่นเป็นระยะ)
    const big = Math.pow(rnd(), 4.2);
    sty[i * 4]     = cfg.sizeMin + big * cfg.sizeSpan;
    sty[i * 4 + 1] = (cfg.alphaMin + Math.pow(rnd(), 1.6) * cfg.alphaSpan) * (0.75 + 0.45 * big);
    sty[i * 4 + 2] = rnd();
    sty[i * 4 + 3] = rnd();

    const c = cfg.pickColor(a, rnd);
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    i++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aOrb', new THREE.BufferAttribute(orb, 4));
  geo.setAttribute('aStyle', new THREE.BufferAttribute(sty, 4));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const mat = beltParticleMaterial({
    refR: ((cfg.aMin + cfg.aMax) * 0.5) * AU / KMU,
    isTrojan: !!cfg.isTrojan,
    isStatic: false
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
  return { pts, mat };
}

let belt, trojans, kuiper, oort, oortShell;
function buildBelt() {
  // 1) แถบดาวเคราะห์น้อยหลัก (2.0–3.45 AU): แผ่นฝุ่นอุ่น-เทาโปร่งแสง + เม็ดนุ่ม S/C/M-type ชัดละมุน
  belt = makeRing({
    count: 5200, seed: 4242, aMin: 2.02, aMax: 3.42, thick: 0.13,
    gaps: [[2.502, 0.024], [2.825, 0.018], [2.958, 0.014], [3.279, 0.025]],
    sizeMin: 1.7, sizeSpan: 3.8, alphaMin: 0.18, alphaSpan: 0.52,
    pickColor: (a, r) => {
      const k = r();
      if (a < 2.65 && k < 0.62) return [0.92, 0.79, 0.62];   // S-type หินซิลิเกตสีทรายอุ่น
      if (k > 0.86) return [0.88, 0.91, 0.96];               // M-type โลหะเงิน
      return [0.70, 0.73, 0.80];                             // C-type หินคาร์บอน
    }
  });
  belt.disc = makeDustDisc({
    rIn: 1.88, rOut: 3.62, gaps: true, alpha: 0.27,
    colIn: [0.64, 0.52, 0.38], colOut: [0.38, 0.44, 0.56]
  });

  // 1b) กลุ่มดาวเคราะห์น้อยโทรจันของดาวพฤหัสบดี (L4 +60° และ L5 −60°)
  trojans = makeRing({
    count: 950, seed: 6161, aMin: 4.9, aMax: 5.5, thick: 0.1, isTrojan: true,
    sizeMin: 1.6, sizeSpan: 3.2, alphaMin: 0.18, alphaSpan: 0.44,
    pickColor: (_, r) => r() < 0.65 ? [0.90, 0.72, 0.52] : [0.74, 0.68, 0.64]
  });

  // 2) แถบไคเปอร์ (30–55 AU): แผ่นหมอกน้ำแข็งฟ้าคราม + เม็ดน้ำแข็งนุ่มโทนฟ้า–ขาว–ชมพูทอลิน
  kuiper = makeRing({
    count: 4200, seed: 8181, aMin: 30.5, aMax: 54.0, thick: 0.16,
    sizeMin: 1.7, sizeSpan: 3.6, alphaMin: 0.16, alphaSpan: 0.46,
    pickColor: (_, r) => {
      const k = r();
      if (k < 0.56) return [0.58, 0.80, 1.00];               // น้ำแข็งฟ้าคราม
      if (k < 0.84) return [0.88, 0.94, 1.00];               // น้ำแข็งขาวเย็น
      return [0.90, 0.70, 0.66];                             // Tholins โทนชมพู-ส้มอ่อน
    }
  });
  kuiper.disc = makeDustDisc({
    rIn: 28.5, rOut: 58.0, gaps: false, alpha: 0.23,
    colIn: [0.28, 0.48, 0.76], colOut: [0.18, 0.28, 0.54]
  });

  // 3) เมฆออร์ต (2,000–100,000 AU): เปลือกหมอกทรงกลม 3 มิติ + จุดดาวหางน้ำแข็งนุ่มหลายระดับ
  const N = 6400;
  const pos = new Float32Array(N * 3), orb = new Float32Array(N * 4);
  const sty = new Float32Array(N * 4), col = new Float32Array(N * 3);
  let s = 31337;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff);
  for (let i = 0; i < N; i++) {
    const t = Math.pow(rnd(), 2.2);
    const r = (2200 + t * 94000) * AU / KMU;
    const u = rnd() * 2 - 1, th = rnd() * 2 * Math.PI, k = Math.sqrt(1 - u * u);
    const x = r * k * Math.cos(th), y = r * k * Math.sin(th), z = r * u;
    orb[i * 4] = x; orb[i * 4 + 1] = y; orb[i * 4 + 2] = z; orb[i * 4 + 3] = r;
    const big = Math.pow(rnd(), 3.6);
    sty[i * 4]     = 1.6 + big * 3.4;
    sty[i * 4 + 1] = (0.14 + 0.36 * (1 - t * 0.62)) * (0.72 + 0.5 * big);
    sty[i * 4 + 2] = rnd();
    sty[i * 4 + 3] = t;
    const ice = rnd();
    col[i * 3]     = ice < 0.65 ? 0.54 : 0.80;
    col[i * 3 + 1] = ice < 0.65 ? 0.74 : 0.88;
    col[i * 3 + 2] = ice < 0.65 ? 0.98 : 1.00;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aOrb', new THREE.BufferAttribute(orb, 4));
  geo.setAttribute('aStyle', new THREE.BufferAttribute(sty, 4));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const oMat = beltParticleMaterial({ refR: 26000 * AU / KMU, isStatic: true });
  oort = new THREE.Points(geo, oMat);
  oort.frustumCulled = false;
  scene.add(oort);

  // เปลือกหมอกทรงกลมจาง ๆ ของเมฆออร์ต (Volumetric Fresnel Mist)
  const oR = 46000 * AU / KMU;
  oortShell = new THREE.Mesh(new THREE.SphereGeometry(oR, 48, 32), new THREE.ShaderMaterial({
    uniforms: { uFade: { value: 0.0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uFade;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float ndv = abs(dot(normalize(vN), normalize(vV)));
        float shell = pow(1.0 - ndv, 1.7) * smoothstep(0.0, 0.24, ndv);
        float a = (0.06 + 0.21 * shell) * uFade;
        if (a < 0.002) discard;
        gl_FragColor = vec4(vec3(0.36, 0.58, 0.90) * a, a);
        #include <logdepthbuf_fragment>
      }`
  }));
  oortShell.frustumCulled = false;
  oortShell.renderOrder = -3;
  scene.add(oortShell);
}

const _camHelio = new THREE.Vector3();
function updateBelts(atHome) {
  const d = days(S.time);
  const nowSec = performance.now() * 0.001;
  const px = Math.min(2, (innerHeight / 900) * (renderer.getPixelRatio() || 1));
  const ox = -origin.x / KMU, oy = -origin.y / KMU, oz = -origin.z / KMU;
  _camHelio.set(camera.position.x - ox, camera.position.y - oy, camera.position.z - oz);

  const dAU = camState.dist / AU;
  const dLY = camState.dist / LY;
  const jw = worldOf('jupiter');
  const jupAng = Math.atan2(jw.y, jw.x);

  // เฟดแถบดาวเคราะห์น้อยอย่างนุ่มนวล: ซูมชิดโลกค่อย ๆ เบาลง ไม่รบกวน · ภาพรวมระบบสว่างสวย
  const beltShow = S.belt && atHome && dAU < 3500;
  const beltFade = beltShow ? step01(0.012, 0.35, dAU) * (1 - step01(120, 1200, dAU)) : 0;
  const beltDiscFade = beltShow ? step01(0.25, 1.8, dAU) * (1 - step01(28, 180, dAU)) : 0;
  belt.pts.visible = beltFade > 0.005;
  if (belt.pts.visible) {
    belt.pts.position.set(ox, oy, oz);
    belt.mat.uniforms.uDays.value = d;
    belt.mat.uniforms.uTime.value = nowSec;
    belt.mat.uniforms.uFade.value = beltFade;
    belt.mat.uniforms.uScale.value = px;
    belt.mat.uniforms.uCamHelio.value.copy(_camHelio);
  }
  belt.disc.visible = beltDiscFade > 0.005;
  if (belt.disc.visible) {
    belt.disc.position.set(ox, oy, oz);
    belt.disc.material.uniforms.uFade.value = beltDiscFade;
    belt.disc.material.uniforms.uTime.value = nowSec;
  }

  // กลุ่มโทรจันดาวพฤหัสบดี L4/L5
  const trojFade = beltShow ? step01(0.18, 1.6, dAU) * (1 - step01(120, 1200, dAU)) : 0;
  trojans.pts.visible = trojFade > 0.005;
  if (trojans.pts.visible) {
    trojans.pts.position.set(ox, oy, oz);
    trojans.mat.uniforms.uDays.value = d;
    trojans.mat.uniforms.uTime.value = nowSec;
    trojans.mat.uniforms.uFade.value = trojFade;
    trojans.mat.uniforms.uScale.value = px;
    trojans.mat.uniforms.uJupAng.value = jupAng;
    trojans.mat.uniforms.uCamHelio.value.copy(_camHelio);
  }

  // แถบไคเปอร์
  const kuiperShow = S.kuiper && atHome && dAU < 4500;
  const kuiperFade = kuiperShow ? step01(1.2, 16, dAU) * (1 - step01(700, 3800, dAU)) : 0;
  const kuiperDiscFade = kuiperShow ? step01(8, 36, dAU) * (1 - step01(380, 1900, dAU)) : 0;
  kuiper.pts.visible = kuiperFade > 0.005;
  if (kuiper.pts.visible) {
    kuiper.pts.position.set(ox, oy, oz);
    kuiper.mat.uniforms.uDays.value = d;
    kuiper.mat.uniforms.uTime.value = nowSec;
    kuiper.mat.uniforms.uFade.value = kuiperFade;
    kuiper.mat.uniforms.uScale.value = px;
    kuiper.mat.uniforms.uCamHelio.value.copy(_camHelio);
  }
  kuiper.disc.visible = kuiperDiscFade > 0.005;
  if (kuiper.disc.visible) {
    kuiper.disc.position.set(ox, oy, oz);
    kuiper.disc.material.uniforms.uFade.value = kuiperDiscFade;
    kuiper.disc.material.uniforms.uTime.value = nowSec;
  }

  // เมฆออร์ต + เปลือกหมอกทรงกลม
  const oortShow = S.oort && atHome && dAU > 20 && dLY < 24;
  const oortFade = oortShow ? step01(25, 450, dAU) * (1 - step01(4, 22, dLY)) : 0;
  oort.visible = oortFade > 0.005;
  if (oort.visible) {
    oort.position.set(ox, oy, oz);
    oort.material.uniforms.uTime.value = nowSec;
    oort.material.uniforms.uFade.value = oortFade;
    oort.material.uniforms.uScale.value = px;
    oort.material.uniforms.uCamHelio.value.copy(_camHelio);
  }
  const oortShellFade = oortShow ? step01(220, 2600, dAU) * (1 - step01(3.5, 16, dLY)) : 0;
  oortShell.visible = oortShellFade > 0.005;
  if (oortShell.visible) {
    oortShell.position.set(ox, oy, oz);
    oortShell.material.uniforms.uFade.value = oortShellFade;
  }
}

/* ── ทางช้างเผือก: กาแล็กซีกังหันที่ปั่นขึ้นจากสูตร ไม่ใช่ภาพถ่าย ───────
   วาดในฉากของตัวเองที่ย่อมาตราส่วนลง (1 หน่วย = 1,000 ปีแสง)
   ทำให้ระยะระดับแสนปีแสงอยู่ในช่วงที่ตัวเลข float รับไหว                */
let galScene, galCam, galPts, galGlow, galDisc, galSunPos;
let galDust = null, galHii = null, galHalo = null;
function buildGalaxy() {
  galScene = new THREE.Scene();
  galCam = new THREE.PerspectiveCamera(48, 1, 0.02, 6000);
  galCam.up.set(0, 0, 1);

  // ขั้วเหนือกาแล็กซี และทิศไปยังใจกลาง — แปลงเป็นพิกัดสุริยวิถีแล้ว
  const P = new THREE.Vector3(
    Math.cos(29.81 * DEG) * Math.cos(180.02 * DEG),
    Math.cos(29.81 * DEG) * Math.sin(180.02 * DEG),
    Math.sin(29.81 * DEG));
  const C = new THREE.Vector3(
    Math.cos(-5.54 * DEG) * Math.cos(266.84 * DEG),
    Math.cos(-5.54 * DEG) * Math.sin(266.84 * DEG),
    Math.sin(-5.54 * DEG));
  C.addScaledVector(P, -C.dot(P)).normalize();
  const Q = new THREE.Vector3().crossVectors(P, C).normalize();
  const group = new THREE.Group();
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(C, Q, P));
  galScene.add(group);
  galSunPos = C.clone().multiplyScalar(-SUN_R_GAL);

  const ARMS = 4, PITCH = 0.235, N_DISC = 42000, N_BULGE = 14000, N_HAZE = 18000;
  const N = N_DISC + N_BULGE + N_HAZE;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
  let s = 20260910;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.75;
  let i = 0;
  const put = (x, y, z, r, g, b, sz) => {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    siz[i] = sz; i++;
  };
  // ดาว 3 มิติกระจายนุ่มรอบจาน (ไม่มีขอบตัดวงกลมแข็ง — เสริมมิติความหนาเวลาเอียงกล้องมองด้านข้าง)
  for (let k = 0; k < N_DISC; k++) {
    const r = 3.0 - 13.5 * Math.log(1 - rnd() * 0.985);
    if (r > 56) { k--; continue; }
    const arm = (rnd() * ARMS) | 0;
    const spread = 0.32 + 2.4 / (r + 3);
    const th = Math.log(r / 2.6) / PITCH + arm * (2 * Math.PI / ARMS) + gauss() * spread;
    const z = gauss() * (0.65 + 0.026 * r) * Math.exp(-r / 30);
    const warm = Math.exp(-r / 14);
    let R = 0.54 + warm * 0.46, G = 0.62 + warm * 0.28, B = 0.92 - warm * 0.26;
    if (rnd() > 0.88) { R = 0.68; G = 0.80; B = 1.0; }
    const edgeFade = 1 - step01(34, 56, r);
    const dim = (0.18 + 0.52 * Math.pow(rnd(), 2.0)) * (0.25 + 0.75 * edgeFade);
    put(r * Math.cos(th), r * Math.sin(th), z, R * dim, G * dim, B * dim, 0.75 + rnd() * 1.45);
  }
  // ดุมคานกลางแบบ Barred Spiral เอียง 27° ตรงกับคานจริงในแผนที่ NASA/JPL
  const barAng = 153 * DEG, cb = Math.cos(barAng), sb = Math.sin(barAng);
  for (let k = 0; k < N_BULGE; k++) {
    const bx = gauss() * 6.8, by = gauss() * 2.4, bz = gauss() * 1.55;
    const x = bx * cb - by * sb, y = bx * sb + by * cb;
    const rr = Math.hypot(x, y);
    const dim = (0.28 + 0.56 * Math.pow(rnd(), 1.6)) * Math.exp(-rr / 14);
    put(x, y, bz, 1.0 * dim, 0.87 * dim, 0.60 * dim, 0.75 + rnd() * 1.35);
  }
  // ดาวฮาโลบาง ๆ กระจาย 3 มิติรอบนอก
  for (let k = 0; k < N_HAZE; k++) {
    const r = 4 + Math.pow(rnd(), 0.75) * 58;
    const th = rnd() * 2 * Math.PI;
    const z = gauss() * (1.2 + 0.06 * r) * Math.exp(-r / 36);
    const edgeFade = 1 - step01(36, 62, r);
    const dim = (0.04 + 0.11 * rnd()) * edgeFade;
    put(r * Math.cos(th), r * Math.sin(th), z, 0.66 * dim, 0.74 * dim, 0.94 * dim, 0.7 + rnd() * 1.15);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(siz, 1));
  galPts = new THREE.Points(geo, starMaterial());
  galPts.frustumCulled = false;
  group.add(galPts);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowTexture([
      [0, 'rgba(255,244,214,.58)'], [0.18, 'rgba(255,214,150,.22)'],
      [0.52, 'rgba(255,186,120,.05)'], [1, 'rgba(255,180,120,0)']], 256)),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(26);
  group.add(glow);
  galGlow = glow;

  /* จานทางช้างเผือกหลัก: แผนที่จริงจาก NASA/JPL-Caltech (Spitzer — R. Hurt, สาธารณสมบัติ)
     หมุน −90° ให้ตำแหน่งดวงอาทิตย์ (6 นาฬิกาในภาพ) ตรงกับ galSunPos (−26, 0, 0) และคานกลางเอียงตรง 27° เป๊ะ
     มีเชเดอร์กังหันมีคานสำรองในตัวระหว่างรอภาพโหลด (ออฟไลน์หรือ standalone.html จึงยังสวยเสมอ) */
  const mwDummy = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
  mwDummy.needsUpdate = true;
  galDisc = new THREE.Mesh(new THREE.PlaneGeometry(114, 114, 1, 1), new THREE.ShaderMaterial({
    uniforms: {
      fade:    { value: 0 },
      uMap:    { value: mwDummy },
      uHasMap: { value: 0.0 }
    },
    vertexShader: `varying vec2 vUv; varying vec2 vP;
      void main(){ vUv = uv; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `precision highp float;
      uniform float fade;
      uniform sampler2D uMap;
      uniform float uHasMap;
      varying vec2 vUv;
      varying vec2 vP;
      void main(){
        float r = length(vP);
        float edge = 1.0 - smoothstep(42.0, 56.0, r);
        if (edge < 0.002) discard;
        vec3 col;
        if (uHasMap > 0.5) {
          vec3 raw = texture2D(uMap, vUv).rgb;
          // รักษาริ้วฝุ่นน้ำตาลและขับความใสของแขนฟ้า + คานทองให้คมสะอาดบนพื้นอวกาศดำ
          vec3 lin = pow(max(raw, vec3(0.0)), vec3(1.12));
          float lum = dot(lin, vec3(0.299, 0.587, 0.114));
          col = lin * (1.08 + 0.28 * smoothstep(0.35, 0.95, lum)) * edge;
        } else {
          // สำรองแบบ Barred Spiral ระหว่างโหลดภาพ
          float th = atan(vP.y, vP.x);
          float disc = exp(-r / 14.0);
          float bulge = exp(-r / 3.5) * 1.4;
          float phase = th - log(max(r, 1.8) / 2.6) / 0.24;
          float arm = pow(0.5 + 0.5 * cos(2.0 * phase), 2.2) * 0.8 + pow(0.5 + 0.5 * cos(4.0 * phase), 2.0) * 0.25;
          float I = (disc * (0.35 + 0.85 * arm * smoothstep(2.0, 8.0, r)) + bulge) * edge;
          col = mix(vec3(0.52, 0.68, 1.0), vec3(1.0, 0.86, 0.58), exp(-r / 12.0)) * I;
        }
        gl_FragColor = vec4(col * fade * 1.05, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  }));
  galDisc.rotation.z = -Math.PI / 2;   // จัด 6 นาฬิกาของภาพ NASA → 9 นาฬิกา (−X = ตำแหน่งดวงอาทิตย์)
  galDisc.renderOrder = 2;
  group.add(galDisc);

  new THREE.TextureLoader().load('textures/milkyway.jpg', tx => {
    tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    tx.needsUpdate = true;
    galDisc.material.uniforms.uMap.value = tx;
    galDisc.material.uniforms.uHasMap.value = 1.0;
  }, undefined, () => {});

  /* สสารระหว่างดาว (ISM) แบบละเอียดนุ่ม — เสริมมิติ 3 มิติเหนือจาน NASA โดยไม่เป็นเส้นชมพู/ดำแข็ง */
  {
    let sd = 424242;
    const rn = () => ((sd = (sd * 1103515245 + 12345) & 0x7fffffff), sd / 0x7fffffff);
    const gs = () => (rn() + rn() + rn() + rn() - 2) * 0.75;
    const ND = 7500, NH = 480;
    const dp = new Float32Array(ND * 3), ds = new Float32Array(ND), da = new Float32Array(ND);
    for (let k = 0; k < ND; k++) {
      const r = 4.5 + Math.pow(rn(), 0.85) * 36;
      const arm = (rn() * ARMS) | 0;
      const th = Math.log(r / 2.6) / PITCH + arm * (2 * Math.PI / ARMS) + gs() * (0.26 + 1.1 / (r + 4));
      dp[k * 3] = r * Math.cos(th); dp[k * 3 + 1] = r * Math.sin(th); dp[k * 3 + 2] = gs() * 0.32;
      ds[k] = 2.6 + rn() * 4.2;
      da[k] = (0.006 + 0.014 * rn()) * Math.exp(-r / 32);
    }
    const hp = new Float32Array(NH * 3), hs = new Float32Array(NH), ha = new Float32Array(NH);
    for (let k = 0; k < NH; k++) {
      const r = 6.0 + Math.pow(rn(), 0.9) * 34;
      const arm = (rn() * ARMS) | 0;
      const th = Math.log(r / 2.6) / PITCH + arm * (2 * Math.PI / ARMS) + gs() * (0.24 + 0.9 / (r + 4));
      hp[k * 3] = r * Math.cos(th); hp[k * 3 + 1] = r * Math.sin(th); hp[k * 3 + 2] = gs() * 0.22;
      hs[k] = 1.6 + rn() * 2.8;
      ha[k] = 0.12 + 0.22 * rn();
    }
    const pointsMat = (fragBody, blend) => new THREE.ShaderMaterial({
      uniforms: { fade: { value: 0 }, scale: { value: 1 } },
      vertexShader: `attribute float size; attribute float alpha; uniform float scale; uniform float fade; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale; vA = alpha * fade; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ float q = length(gl_PointCoord - 0.5); if (q > 0.5) discard; ${fragBody} }`,
      transparent: true, depthWrite: false, depthTest: false, ...blend
    });
    const mkPts = (p, s, a, mat, order) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('size', new THREE.BufferAttribute(s, 1));
      g.setAttribute('alpha', new THREE.BufferAttribute(a, 1));
      const pts = new THREE.Points(g, mat);
      pts.frustumCulled = false;
      pts.renderOrder = order;
      group.add(pts);
      return pts;
    };
    galDust = mkPts(dp, ds, da, pointsMat(
      'float a = smoothstep(0.5, 0.0, q) * vA; gl_FragColor = vec4(vec3(0.32, 0.42, 0.54) * a, a);',
      { blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }), 5);
    galHii = mkPts(hp, hs, ha, pointsMat(
      'float a = exp(-q * q * 16.0) * vA; gl_FragColor = vec4(vec3(1.0, 0.42, 0.56) * a, 1.0);',
      { blending: THREE.AdditiveBlending }), 6);
  }

  /* ฮาโลสสารมืด: หมอกสีม่วงจางละมุนไม่กลบความดำลึกของอวกาศ */
  galHalo = new THREE.Mesh(new THREE.SphereGeometry(650, 64, 32), new THREE.ShaderMaterial({
    uniforms: { fade: { value: 0 }, rs: { value: 65.0 }, camPos: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float fade; uniform float rs; uniform vec3 camPos; varying vec3 vW;
      void main(){
        vec3 dir = normalize(vW - camPos);
        float t = dot(-camPos, dir);
        float b = length(-camPos - dir * t);
        float I = pow(1.0 + (b * b) / (rs * rs), -0.95);
        gl_FragColor = vec4(vec3(0.30, 0.22, 0.72) * I * fade * 0.34, 1.0);
      }`,
    transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending
  }));
  galHalo.renderOrder = -5;
  galHalo.frustumCulled = false;
  group.add(galHalo);
}

/* ══ สร้างวัตถุ ══════════════════════════════════════════════════════ */
/* ผ้าใบหนึ่งผืน = พื้นผิวหนึ่งชิ้นใน GPU แม้จะมีหลายวัตถุใช้ร่วมกัน */
const texCache = new WeakMap();
function texShared(canvas) {
  let t = texCache.get(canvas);
  if (!t) { t = tex(canvas); texCache.set(canvas, t); }
  return t;
}

function tex(canvas, srgb) {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (srgb !== false) t.encoding = THREE.sRGBEncoding;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* หัวฟุ้งของดาวหาง: จุดสว่างฟุ้งกลม ๆ สร้างครั้งเดียวใช้ร่วมกันทุกดวง */
let _comaTex = null;
function comaTex() {
  if (!_comaTex) _comaTex = new THREE.CanvasTexture(glowTexture([
    [0, 'rgba(220,255,250,.95)'], [0.14, 'rgba(150,230,225,.55)'],
    [0.45, 'rgba(110,200,210,.14)'], [1, 'rgba(90,180,200,0)']], 128));
  return _comaTex;
}

/* หางดาวหาง: ไล่จางจากโคนไปปลาย และบานออกตามความยาว (อบไว้ในภาพ) */
let _tailTex = null;
function tailTex() {
  if (_tailTex) return _tailTex;
  const w = 256, h = 96, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = (y / (h - 1)) * 2 - 1;
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const sig = 0.05 + 0.34 * Math.pow(u, 0.75);          // โคนแคบ ปลายบาน
      const across = Math.exp(-(v * v) / (2 * sig * sig));
      const edge = Math.max(0, 1 - Math.pow(Math.abs(v) / 0.95, 4));   // กันขอบตรงของแผ่นภาพ
      const along = Math.pow(1 - u, 1.35);
      // ริ้วจาง ๆ ตามยาว ให้ดูเป็นสายฝุ่นไม่ใช่แผ่นทึบ
      const streak = 0.80 + 0.20 * Math.sin(v * 13 + u * 2.5) * Math.sin(v * 5.5 - 1.1);
      const a = across * edge * along * streak * 0.85;
      const i = (y * w + x) * 4;
      img.data[i] = 150 + 90 * (1 - u);                     // โคนออกขาว ปลายออกฟ้า
      img.data[i + 1] = 215 + 35 * (1 - u);
      img.data[i + 2] = 235;
      img.data[i + 3] = Math.max(0, Math.min(255, a * 255)) | 0;
    }
  }
  g.putImageData(img, 0, 0);
  _tailTex = new THREE.CanvasTexture(c);
  _tailTex.wrapS = _tailTex.wrapT = THREE.ClampToEdgeWrapping;
  return _tailTex;
}

const cometRecs = [];

/* ── โมเดลยานอวกาศ ─────────────────────────────────────────────────────
   ปั้นจากรูปทรงพื้นฐานของ three.js ทั้งหมด ไม่มีไฟล์โมเดลจากที่ไหน
   สร้างด้วยหน่วย "เมตร" แล้วค่อยย่อ/ขยายตอนแสดง (ดู craftPose)          */
function craftModel(kind) {
  const g = new THREE.Group();
  const M = {
    white: new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide }),
    foil:  new THREE.MeshStandardMaterial({ color: 0xc9a961, roughness: 0.5, metalness: 0.8 }),
    dark:  new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.9 }),
    gold:  new THREE.MeshStandardMaterial({ color: 0xe0b040, roughness: 0.3, metalness: 0.95, side: THREE.DoubleSide }),
    shield: new THREE.MeshBasicMaterial({ color: 0xb9c4d4, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  };
  const put = (mesh, x, y, z, rx, ry, rz) => {
    mesh.position.set(x, y, z);
    if (rx) mesh.rotation.x = rx;
    if (ry) mesh.rotation.y = ry;
    if (rz) mesh.rotation.z = rz;
    g.add(mesh);
    return mesh;
  };
  const cyl = (rt, rb, h, seg, mat, open) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!open), mat);
  const HALF = Math.PI / 2;                    // หมุนแกนทรงกระบอกจาก +Y ไป +Z

  if (kind === 'probe' || kind === 'nh') {
    const R = kind === 'nh' ? 1.05 : 1.85;     // รัศมีจานสื่อสาร (เมตร)
    put(cyl(R, R * 0.14, R * 0.5, 28, M.white, true), 0, 0, R * 0.25, HALF);
    put(cyl(R * 0.05, R * 0.05, R * 0.55, 6, M.white), 0, 0, R * 0.62, HALF);
    put(new THREE.Mesh(new THREE.SphereGeometry(R * 0.09, 10, 8), M.dark), 0, 0, R * 0.88);
    if (kind === 'probe') {
      put(cyl(R * 0.62, R * 0.62, R * 0.34, 10, M.foil), 0, 0, -R * 0.3, HALF);
      // คานยาวสองข้าง: ข้างหนึ่งคือเครื่องวัดสนามแม่เหล็ก อีกข้างคือเครื่องกำเนิดไฟฟ้า
      put(cyl(0.05, 0.05, R * 5.2, 6, M.white), R * 2.6, 0, -R * 0.3, 0, 0, HALF);
      const rtg = cyl(0.22, 0.22, 1.5, 8, M.dark);
      put(rtg, -R * 1.5, 0, -R * 0.3, 0, 0, HALF);
      put(cyl(0.22, 0.22, 1.5, 8, M.dark), -R * 2.4, 0, -R * 0.3, 0, 0, HALF);
      put(cyl(0.04, 0.04, R * 2.6, 6, M.white), -R * 1.0, 0, -R * 0.3, 0, 0, HALF);
      put(cyl(0.04, 0.04, R * 1.6, 6, M.white), 0, -R * 1.0, -R * 0.3, HALF);
    } else {
      put(new THREE.Mesh(new THREE.BoxGeometry(R * 1.5, R * 1.3, R * 0.7), M.foil), 0, 0, -R * 0.45);
      put(cyl(0.28, 0.28, 2.4, 10, M.dark), -R * 1.5, 0, -R * 0.45, 0, 0, HALF);
    }
  } else if (kind === 'parker') {
    put(cyl(1.15, 1.15, 0.11, 6, M.white), 0, 0, 1.25, HALF);        // โล่กันความร้อน
    put(cyl(0.5, 0.62, 1.0, 8, M.foil), 0, 0, 0.4, HALF);            // ตัวยาน
    put(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.04), M.dark), 1.15, 0, 0.35);
    put(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.04), M.dark), -1.15, 0, 0.35);
    put(cyl(0.06, 0.06, 1.1, 6, M.white), 0, 0, -0.5, HALF);
    put(cyl(0.62, 0.05, 0.3, 16, M.white, true), 0, 0, -1.0, HALF);   // จานสื่อสารด้านหลังโล่
  } else if (kind === 'jwst') {
    const dia = (hx, hy) => {                                        // ม่านกันแดดรูปว่าว
      const s = new THREE.Shape();
      s.moveTo(0, hy); s.lineTo(hx, 0); s.lineTo(0, -hy); s.lineTo(-hx, 0); s.closePath();
      return new THREE.ShapeGeometry(s);
    };
    for (let k = 0; k < 5; k++) {
      const f = 1 - k * 0.06;
      put(new THREE.Mesh(dia(10.5 * f, 7.0 * f), M.shield), 0, 0, 1.2 + k * 0.42);
    }
    put(cyl(3.3, 3.3, 0.22, 6, M.gold), 0, 0, -1.4, HALF, 0, Math.PI / 6);   // กระจกหลัก 18 แผ่นรวมเป็นหกเหลี่ยม
    put(new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.5, 0.9), M.dark), 0, -3.0, -1.9);
    put(cyl(0.75, 0.75, 0.12, 12, M.gold), 0, 0, -7.2, HALF);                // กระจกรอง
    for (const sx of [-1, 1]) put(cyl(0.07, 0.07, 6.2, 5, M.white), sx * 1.6, -0.9, -4.4, 0.28 * sx * 0, sx * 0.26);
    put(cyl(0.07, 0.07, 6.0, 5, M.white), 0, 2.6, -4.4, -0.42);
  }
  return g;
}

/* ทะเบียนยาน: หน้าตาต่างจากดาว (ไม่ใช่ลูกกลม ไม่มีพื้นผิว ไม่หมุนรอบตัวเอง) */
function makeCraft(def) {
  const holder = new THREE.Group();
  const spin = new THREE.Group();
  holder.add(spin);
  const model = craftModel(def.model);
  spin.add(model);
  scene.add(holder);
  return {
    def, isMoon: false, craft: true, holder, spin, mesh: model,
    R: def.radius / KMU, world: V(), parent: null,
    axis: new THREE.Vector3(0, 0, 1)
  };
}

/* ภาพวงกลมเล็กในแผงข้อมูล — ยานไม่มีพื้นผิวให้ตัดมาโชว์ จึงวาดสัญลักษณ์แทน */
function craftDisc(color, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const hex = '#' + color.toString(16).padStart(6, '0');
  const grd = g.createRadialGradient(size * 0.4, size * 0.34, size * 0.04, size * 0.5, size * 0.5, size * 0.58);
  grd.addColorStop(0, hex);
  grd.addColorStop(1, '#141a24');
  g.fillStyle = grd;
  g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, 6.2832); g.fill();
  g.strokeStyle = 'rgba(12,16,22,.75)'; g.lineWidth = size * 0.055;
  g.beginPath(); g.arc(size * 0.5, size * 0.60, size * 0.27, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
  g.beginPath(); g.moveTo(size * 0.5, size * 0.33); g.lineTo(size * 0.5, size * 0.72); g.stroke();
  return c;
}

/* ── โลกความละเอียดสูง 4K (NASA Blue Marble + Black Marble + เมฆดาวเทียม + บรรยากาศ Rayleigh) ──
   เริ่มแสดงผลทันทีด้วยผิวจาก textures.js ระหว่างโหลดภาพจริง 4K จาก textures/ (ถ้าโหลดไม่ได้ก็ใช้ผิวโค้ดเดิมต่อได้ 100%)
   รองรับเงาสุริยุปราคาจากดวงจันทร์ (uMoons) + logarithmicDepthBuffer + โหมดแสง 3 แบบ (ธรรมชาติ / สว่างทั่ว / เงาจริง) */
function createEarthMaterials(fallbackDay, fallbackClouds) {
  const eclipseGlsl = `
float earthEclipse(vec3 posL, vec3 sunL, vec4 moons[${MAX_SHADOW_MOONS}], int moonN, float sunA) {
  float shade = 1.0;
  for (int i = 0; i < ${MAX_SHADOW_MOONS}; i++) {
    if (i >= moonN) break;
    vec3 m = moons[i].xyz;
    float rad = moons[i].w;
    float tm = dot(m - posL, sunL);
    if (tm > 0.0) {
      float d = length((posL + sunL * tm) - m);
      float spread = tm * sunA;
      float umb = rad - spread, pen = rad + spread;
      float core = umb > 0.0 ? 0.05 : 1.0 - 0.94 * clamp((rad * rad) / max(spread * spread, 1e-12), 0.0, 1.0);
      shade *= mix(core, 1.0, smoothstep(max(umb, 0.0), pen, d));
    }
  }
  return shade;
}`;

  const shared = {
    uSunL:      { value: new THREE.Vector3(1, 0, 0) },
    uCamL:      { value: new THREE.Vector3(0, 0, 5) },
    uMoons:     { value: Array.from({ length: MAX_SHADOW_MOONS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uMoonN:     { value: 0 },
    uSunA:      { value: 0.0047 },
    uLightMode: { value: S.lightMode || 0 },
    uCloudOff:  { value: 0.0 },
    uBrcMap:    { value: fallbackDay },
    uHasBrc:    { value: 0.0 }
  };

  const surfMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, shared, {
      uDayMap:   { value: fallbackDay },
      uNightMap: { value: fallbackDay },
      uHasNight: { value: 0.0 }
    }),
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vUv;
      varying vec3 vPosL;
      void main() {
        vUv = uv;
        vPosL = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D uDayMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uBrcMap;
      uniform float uHasNight;
      uniform float uHasBrc;
      uniform vec3 uSunL;
      uniform vec3 uCamL;
      uniform vec4 uMoons[${MAX_SHADOW_MOONS}];
      uniform int uMoonN;
      uniform float uSunA;
      uniform float uLightMode;
      uniform float uCloudOff;
      varying vec2 vUv;
      varying vec3 vPosL;
      ${eclipseGlsl}
      void main() {
        vec3 N0 = normalize(vPosL);
        vec3 L  = normalize(uSunL);
        vec3 V  = normalize(uCamL - vPosL);
        vec3 T  = normalize(vec3(N0.z, 0.0, -N0.x) + vec3(1e-6, 0.0, 0.0));
        vec3 B  = normalize(cross(N0, T));

        vec3 dayCol = pow(texture2D(uDayMap, vUv).rgb, vec3(2.2));
        vec3 brc = texture2D(uBrcMap, vUv).rgb;
        float ocean = uHasBrc * (1.0 - smoothstep(0.18, 0.54, brc.g));

        // ยกเฉดมหาสมุทรให้ใสและเป็นธรรมชาติคล้ายภาพถ่ายดาวเทียม NASA Eyes
        dayCol = mix(dayCol, dayCol * vec3(1.12, 1.24, 1.38) + vec3(0.006, 0.018, 0.042), ocean * 0.65);

        // นูนภูมิประเทศเบา ๆ เฉพาะแผ่นดินจากช่อง R ของ BRC
        vec3 N = N0;
        if (uHasBrc > 0.5) {
          float hC = brc.r;
          float hU = texture2D(uBrcMap, vec2(fract(vUv.x + 0.00045), vUv.y)).r;
          float hV = texture2D(uBrcMap, vec2(vUv.x, clamp(vUv.y + 0.0009, 0.001, 0.999))).r;
          N = normalize(N0 + (T * (hC - hU) + B * (hC - hV)) * (2.2 * (1.0 - ocean)));
        }

        float GdotL = dot(N0, L);
        float NdotL = dot(N, L);
        float eclipse = earthEclipse(vPosL, L, uMoons, uMoonN, uSunA);

        // เงาเมฆอ่อน ๆ บนผิวโลก (เลื่อนไปทางดวงอาทิตย์เล็กน้อยเพื่อให้เมฆดูลอยมีมิติ)
        float cHere = 0.0;
        float cDark = 1.0;
        if (uHasBrc > 0.5) {
          vec2 cUv = vec2(fract(vUv.x + uCloudOff), vUv.y);
          cHere = smoothstep(0.08, 0.78, texture2D(uBrcMap, cUv).b);
          vec2 shUv = vec2(fract(cUv.x + dot(L, T) * 0.0022), clamp(cUv.y + dot(L, B) * 0.0022, 0.002, 0.998));
          float cSh = smoothstep(0.16, 0.78, texture2D(uBrcMap, shUv).b);
          cDark = 1.0 - cSh * 0.24 * smoothstep(-0.08, 0.35, GdotL);
        }

        // โหมดแสง 3 แบบ: 0 = ธรรมชาติ (Natural), 1 = สว่างทั่ว (Flood), 2 = เงาจริง (Shadow)
        float isFlood  = 1.0 - step(0.5, abs(uLightMode - 1.0));
        float isShadow = step(1.5, uLightMode);

        float diffNat  = smoothstep(-0.14, 0.85, NdotL) * 1.18 + 0.038;
        float diffFld  = mix(0.68, 1.15, 0.5 + 0.5 * NdotL);
        float diffShd  = max(NdotL, 0.0) * 1.32 + 0.008;
        float diff = mix(mix(diffNat, diffFld, isFlood), diffShd, isShadow);

        float sunLit = smoothstep(-0.12, 0.22, GdotL) * eclipse;
        float lit = mix(diff * eclipse, diff * mix(1.0, eclipse, 0.55), isFlood);
        vec3 col = dayCol * lit * cDark;

        // แสงแดดสะท้อนผิวมหาสมุทร (Ocean Specular Glint)
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float spec = (pow(ndh, 22.0) * 0.14 + pow(ndh, 88.0) * 0.36) * ocean * sunLit * (1.0 - cHere * 0.85);
        col += vec3(1.0, 0.96, 0.88) * spec * mix(1.0, 0.55, isFlood);

        // ไฟเมืองฝั่งกลางคืน (NASA Black Marble)
        if (uHasNight > 0.5 && isFlood < 0.5) {
          float nightMask = smoothstep(0.10, -0.18, GdotL);
          vec3 city = pow(texture2D(uNightMap, vUv).rgb, vec3(2.0));
          float cityBoost = mix(1.15, 1.55, isShadow);
          col += city * vec3(1.35, 1.05, 0.68) * nightMask * cityBoost * (1.0 - cHere * 0.42);
        }

        // ชั้นบรรยากาศ Rayleigh ภายใน + แนวสนธยาสีส้มทองเฉพาะขอบฟ้า (ไม่เป็นแถบน้ำตาลทึบกลางลูก)
        float fres = pow(1.0 - max(dot(N0, V), 0.0), 2.65);
        float daySide = mix(smoothstep(-0.20, 0.32, GdotL), 0.90, isFlood * 0.80);
        float termBand = exp(-pow((GdotL - 0.01) * 9.0, 2.0)) * (1.0 - isFlood * 0.75);

        // เติมสีอุ่นบาง ๆ บนผิวตรงแนวรอยต่อกลางวัน-กลางคืนโดยไม่กลบรายละเอียดทะเล/แผ่นดิน
        col = mix(col, col * vec3(1.16, 0.88, 0.70), termBand * 0.32 * eclipse);

        vec3 skyHaze = vec3(0.36, 0.62, 0.98);
        vec3 sunsetCol = vec3(0.80, 0.42, 0.18);
        vec3 limbCol = mix(skyHaze, sunsetCol, clamp(termBand * 0.85, 0.0, 0.78));

        // หมอกบรรยากาศฟ้าอ่อนทั่วซีกกลางวัน (Aerial perspective) + ขอบฟ้าเรืองนุ่มแบบ NASA Eyes
        col += vec3(0.024, 0.056, 0.115) * daySide * (0.24 + 0.76 * fres) * eclipse;
        col = mix(col, limbCol, clamp(fres * 0.68 * max(daySide, termBand * 0.55) * eclipse, 0.0, 0.76));
        col += sunsetCol * termBand * pow(fres, 1.45) * 0.34 * eclipse;

        // Soft filmic highlight rolloff แล้วแปลงกลับเป็น sRGB
        col = col / (1.0 + col * 0.16);
        gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
        #include <logdepthbuf_fragment>
      }`
  });
  surfMat.userData.sh = shared;
  surfMat.map = fallbackDay;

  const cloudMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, shared, {
      uFallback: { value: fallbackClouds }
    }),
    transparent: true,
    depthWrite: false,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vUv;
      varying vec3 vPosL;
      void main() {
        vUv = uv;
        vPosL = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D uBrcMap;
      uniform sampler2D uFallback;
      uniform float uHasBrc;
      uniform vec3 uSunL;
      uniform vec3 uCamL;
      uniform vec4 uMoons[${MAX_SHADOW_MOONS}];
      uniform int uMoonN;
      uniform float uSunA;
      uniform float uLightMode;
      uniform float uCloudOff;
      varying vec2 vUv;
      varying vec3 vPosL;
      ${eclipseGlsl}
      void main() {
        vec2 cUv = vec2(fract(vUv.x + uCloudOff), vUv.y);
        float cAlpha = uHasBrc > 0.5
          ? smoothstep(0.05, 0.70, texture2D(uBrcMap, cUv).b)
          : texture2D(uFallback, cUv).a * 0.85;
        if (cAlpha < 0.008) discard;

        vec3 N = normalize(vPosL);
        vec3 L = normalize(uSunL);
        vec3 V = normalize(uCamL - vPosL);
        float NdotL = dot(N, L);
        float eclipse = earthEclipse(vPosL, L, uMoons, uMoonN, uSunA);

        float isFlood  = 1.0 - step(0.5, abs(uLightMode - 1.0));
        float isShadow = step(1.5, uLightMode);

        float litNat = smoothstep(-0.14, 0.68, NdotL) * 1.14 + 0.024;
        float litFld = mix(0.74, 1.10, 0.5 + 0.5 * NdotL);
        float litShd = smoothstep(-0.06, 0.52, NdotL) * 1.16 + 0.005;
        float lit = mix(mix(litNat, litFld, isFlood), litShd, isShadow) * mix(eclipse, mix(1.0, eclipse, 0.55), isFlood);

        float termBand = exp(-pow((NdotL - 0.01) * 9.0, 2.0)) * (1.0 - isFlood * 0.75);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);
        vec3 col = vec3(0.98, 0.99, 1.0) * lit;
        col = mix(col, vec3(0.94, 0.58, 0.34) * max(lit, 0.16), termBand * 0.28);
        col = mix(col, vec3(0.58, 0.78, 1.0) * max(lit, 0.18), fres * 0.34 * smoothstep(-0.16, 0.3, NdotL));

        float a = clamp(cAlpha * mix(0.92, 0.96, isFlood), 0.0, 0.96);
        gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), a);
        #include <logdepthbuf_fragment>
      }`
  });
  cloudMat.userData.sh = shared;
  cloudMat.map = fallbackClouds;

  // ชั้นบรรยากาศภายนอก (Outer Rayleigh Limb Halo — ทรงกลม BackSide โปร่งแสงรอบขอบโลก)
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunL:      shared.uSunL,
      uCamL:      shared.uCamL,
      uLightMode: shared.uLightMode
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vPosL;
      void main() {
        vPosL = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uSunL;
      uniform vec3 uCamL;
      uniform float uLightMode;
      varying vec3 vPosL;
      void main() {
        vec3 N = normalize(vPosL);
        vec3 L = normalize(uSunL);
        vec3 V = normalize(uCamL - vPosL * 1.046);
        float d = clamp(-dot(N, V), 0.0, 1.0);
        float rim = pow(smoothstep(0.0, 0.34, d), 2.5);
        float GdotL = dot(N, L);
        float isFlood = 1.0 - step(0.5, abs(uLightMode - 1.0));
        float dayMask = mix(smoothstep(-0.24, 0.32, GdotL), 0.86, isFlood * 0.78);
        float termBand = exp(-pow((GdotL - 0.01) * 7.5, 2.0)) * (1.0 - isFlood * 0.75);
        vec3 col = mix(vec3(0.36, 0.64, 1.0), vec3(0.86, 0.44, 0.18), termBand * 0.62);
        float alpha = rim * max(dayMask, termBand * 0.45) * 0.72;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <logdepthbuf_fragment>
      }`
  });

  return { surfMat, cloudMat, atmoMat, shared };
}

function loadEarthHDTextures(rec) {
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const prep = tx => {
    tx.anisotropy = maxAniso;
    tx.wrapS = THREE.RepeatWrapping;
    tx.wrapT = THREE.ClampToEdgeWrapping;
    tx.needsUpdate = true;
    return tx;
  };
  const sm = rec.mesh.material, sh = sm.userData.sh;
  loader.load('textures/earth_day_4096.jpg', tx => {
    prep(tx);
    sm.uniforms.uDayMap.value = tx;
    sm.map = tx;
    rec.def._map = tx;
    rec.def._hdLoaded = true;
    try {
      const mini = document.createElement('canvas');
      mini.width = 256; mini.height = 128;
      mini.getContext('2d').drawImage(tx.image, 0, 0, 256, 128);
      rec.def._disc = discPreview(mini, 96, DISC_LON.earth);
      delete MODEL_THUMB_CACHE.earth;
      rec.def._discURL = renderModelThumb('earth') || rec.def._disc.toDataURL('image/png');
      document.querySelectorAll('img[data-thumb-id="earth"]').forEach(im => { im.src = rec.def._discURL; });
    } catch (e) {}
  }, undefined, () => {});
  loader.load('textures/earth_night_4096.jpg', tx => {
    prep(tx);
    sm.uniforms.uNightMap.value = tx;
    sm.uniforms.uHasNight.value = 1.0;
  }, undefined, () => {});
  loader.load('textures/earth_bump_roughness_clouds_4096.jpg', tx => {
    prep(tx);
    sh.uBrcMap.value = tx;
    sh.uHasBrc.value = 1.0;
  }, undefined, () => {});
}

/* ── แผนที่ภาพถ่ายยานอวกาศจริง 2K (NASA / USGS / Solar System Scope) ──────────
   โหลดแบบ Lazy เฉพาะตอนเจาะจงหรือเข้าใกล้ (และทยอยโหลด 10 ดวงหลัก+ดวงจันทร์เบื้องหลังหลังบูต)
   ระหว่างยังไม่โหลดจะแสดงพื้นผิวจาก textures.js ทันที — ออฟไลน์หรือ standalone.html ไม่พัง */
const HD_TEX = {
  sun:       'textures/sun.jpg',
  mercury:   'textures/mercury.jpg',
  venus:     'textures/venus.jpg',
  mars:      'textures/mars.jpg',
  jupiter:   'textures/jupiter.jpg',
  saturn:    'textures/saturn.jpg',
  uranus:    'textures/uranus.jpg',
  neptune:   'textures/neptune.jpg',
  pluto:     'textures/pluto.jpg',
  moon:      'textures/moon.jpg',
  phobos:    'textures/phobos.jpg',
  deimos:    'textures/deimos.jpg',
  io:        'textures/io.jpg',
  europa:    'textures/europa.jpg',
  ganymede:  'textures/ganymede.jpg',
  callisto:  'textures/callisto.jpg',
  enceladus: 'textures/enceladus.jpg',
  rhea:      'textures/rhea.jpg',
  titan:     'textures/titan.jpg',
  titania:   'textures/titania.jpg',
  oberon:    'textures/oberon.jpg',
  triton:    'textures/triton.jpg',
  dimorphos: 'textures/dimorphos.jpg',
  charon:    'textures/charon.jpg',
  ceres:     'textures/ceres.jpg',
  vesta:     'textures/vesta.jpg'
};
const HD_RINGS = {
  saturn: 'textures/saturn-rings.png',
  uranus: 'textures/uranus-rings.png'
};
// ความนูนหลุม/ภูเขาและค่า roughness ของดาวแต่ละประเภท
const HD_BUMP = {
  mercury: [0.022, 0.92], mars: [0.018, 0.88], moon: [0.024, 0.94],
  phobos: [0.024, 0.94], deimos: [0.022, 0.94], dimorphos: [0.024, 0.95],
  io: [0.010, 0.86], europa: [0.008, 0.72], ganymede: [0.014, 0.84], callisto: [0.018, 0.90],
  enceladus: [0.009, 0.68], rhea: [0.016, 0.88], titania: [0.016, 0.88], oberon: [0.016, 0.90],
  triton: [0.012, 0.80], pluto: [0.012, 0.84], charon: [0.018, 0.90],
  ceres: [0.020, 0.92], vesta: [0.022, 0.92]
};
// ชั้นบรรยากาศเรืองแสงรอบขอบดาว (สีหลัก · สีขอบสนธยา · รัศมี · ความสว่าง · ความคมของขอบ)
const ATMO_CFG = {
  venus:   { col: [0.96, 0.80, 0.44], twi: [0.96, 0.56, 0.20], sc: 1.055, str: 0.76, pow: 2.15 },
  mars:    { col: [0.90, 0.50, 0.30], twi: [0.80, 0.36, 0.22], sc: 1.036, str: 0.56, pow: 2.60 },
  jupiter: { col: [0.90, 0.78, 0.60], twi: [0.84, 0.54, 0.32], sc: 1.034, str: 0.40, pow: 2.85 },
  saturn:  { col: [0.94, 0.84, 0.58], twi: [0.88, 0.62, 0.32], sc: 1.038, str: 0.44, pow: 2.75 },
  uranus:  { col: [0.46, 0.88, 0.96], twi: [0.34, 0.68, 0.88], sc: 1.044, str: 0.60, pow: 2.45 },
  neptune: { col: [0.26, 0.54, 1.00], twi: [0.22, 0.38, 0.88], sc: 1.046, str: 0.66, pow: 2.40 },
  titan:   { col: [0.96, 0.64, 0.20], twi: [0.90, 0.38, 0.10], sc: 1.072, str: 0.84, pow: 1.95 },
  pluto:   { col: [0.44, 0.72, 1.00], twi: [0.56, 0.76, 1.00], sc: 1.042, str: 0.44, pow: 2.80 }
};

function createSunMaterial(fallbackMap) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap:  { value: fallbackMap },
      uCamL: { value: new THREE.Vector3(0, 0, 5) },
      uTime: { value: 0.0 }
    },
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vUv;
      varying vec3 vPosL;
      void main() {
        vUv = uv;
        vPosL = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D uMap;
      uniform vec3 uCamL;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vPosL;
      void main() {
        vec3 N = normalize(vPosL);
        vec3 V = normalize(uCamL - vPosL);
        float ndv = clamp(dot(N, V), 0.0, 1.0);

        // พลาสมาไหลเอื่อย ๆ สองชั้นบนผิวดวงอาทิตย์
        vec2 uv1 = vec2(fract(vUv.x + uTime * 0.0014), vUv.y);
        vec2 uv2 = vec2(fract(vUv.x * 1.0 - uTime * 0.0009 + 0.37), clamp(vUv.y + sin(uTime * 0.15 + vUv.x * 12.56) * 0.002, 0.002, 0.998));
        vec3 t1 = pow(texture2D(uMap, uv1).rgb, vec3(2.2));
        vec3 t2 = pow(texture2D(uMap, uv2).rgb, vec3(2.2));
        vec3 surf = mix(t1, t2, 0.22);

        // Limb darkening ทางฟิสิกส์: กลางดวงร้อนขาวทอง · ขอบดวงเข้มเป็นส้มแดง + โครโมสเฟียร์เรืองขอบ
        float limb = pow(ndv, 0.48);
        float rim = pow(1.0 - ndv, 3.2);
        vec3 col = surf * mix(vec3(1.18, 0.42, 0.10), vec3(1.38, 1.24, 1.02), limb);
        col += vec3(1.15, 0.56, 0.14) * rim * 0.85;
        col = col / (1.0 + col * 0.22);
        gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
        #include <logdepthbuf_fragment>
      }`
  });
  mat.map = fallbackMap;
  return mat;
}

function createPlanetAtmoMaterial(cfg) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uSunL:      { value: new THREE.Vector3(1, 0, 0) },
      uCamL:      { value: new THREE.Vector3(0, 0, 5) },
      uLightMode: { value: S.lightMode || 0 },
      uCol:       { value: new THREE.Vector3(...cfg.col) },
      uTwi:       { value: new THREE.Vector3(...cfg.twi) },
      uScale:     { value: cfg.sc },
      uStr:       { value: cfg.str },
      uPow:       { value: cfg.pow }
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vPosL;
      void main() {
        vPosL = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uSunL;
      uniform vec3 uCamL;
      uniform float uLightMode;
      uniform vec3 uCol;
      uniform vec3 uTwi;
      uniform float uScale;
      uniform float uStr;
      uniform float uPow;
      varying vec3 vPosL;
      void main() {
        vec3 N = normalize(vPosL);
        vec3 L = normalize(uSunL);
        vec3 V = normalize(uCamL - vPosL * uScale);
        float d = clamp(-dot(N, V), 0.0, 1.0);
        float edgeMax = sqrt(max(0.02, 1.0 - 1.0 / (uScale * uScale))) + 0.06;
        float rim = pow(smoothstep(0.0, edgeMax, d), uPow);
        float GdotL = dot(N, L);
        float isFlood = 1.0 - step(0.5, abs(uLightMode - 1.0));
        float dayMask = mix(smoothstep(-0.26, 0.34, GdotL), 0.86, isFlood * 0.80);
        float term = exp(-pow((GdotL - 0.02) * 7.0, 2.0)) * (1.0 - isFlood * 0.72);
        vec3 col = mix(uCol, uTwi, term * 0.55);
        float alpha = rim * max(dayMask, term * 0.42) * uStr;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * alpha, alpha);
        #include <logdepthbuf_fragment>
      }`
  });
  return mat;
}

let hdTexLoader = null;
const hdRequested = new Set();
const atmoRecs = [];

function refreshBodyThumb(id, imgEl) {
  const rec = REG[id];
  if (!rec) return;
  try {
    if (imgEl && imgEl.width && !rec.rockGeo && !rec.usingShape) {
      const mini = document.createElement('canvas');
      mini.width = 256; mini.height = 128;
      mini.getContext('2d').drawImage(imgEl, 0, 0, 256, 128);
      rec.def._disc = discPreview(mini, 96, DISC_LON[id]);
    }
    delete MODEL_THUMB_CACHE[id];
    const url = renderModelThumb(id) || (rec.def._disc ? rec.def._disc.toDataURL('image/png') : null);
    if (url) {
      rec.def._discURL = url;
      document.querySelectorAll(`img[data-thumb-id="${id}"]`).forEach(im => { im.src = url; });
    }
  } catch (e) {}
}

function requestBodyHD(id, includeFamily) {
  if (!id || id === 'earth') return;
  const rec = REG[id];
  if (!rec) return;

  if (includeFamily !== false) {
    // ดาวแม่ → โหลดดวงจันทร์บริวารไปด้วย · ดวงจันทร์ → โหลดดาวแม่ด้วย
    if (rec.parent) requestBodyHD(rec.parent, false);
    for (const m of MOONS) if (m.parent === id) requestBodyHD(m.id, false);
  }

  if (hdRequested.has(id)) return;
  const url = HD_TEX[id];
  if (!url && !HD_RINGS[id]) return;
  hdRequested.add(id);

  if (!hdTexLoader) hdTexLoader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  if (url) {
    hdTexLoader.load(url, tx => {
      tx.anisotropy = maxAniso;
      tx.wrapS = THREE.RepeatWrapping;
      tx.wrapT = THREE.ClampToEdgeWrapping;
      const mat = rec.mesh.material;
      if (id === 'sun' && mat.uniforms && mat.uniforms.uMap) {
        mat.uniforms.uMap.value = tx;
        mat.map = tx;
      } else {
        tx.encoding = THREE.sRGBEncoding;
        mat.map = tx;
        const bp = HD_BUMP[id];
        if (bp) {
          mat.bumpMap = tx;
          rec._bumpK = bp[0] * 0.35;
          mat.bumpScale = rec._bumpK * rec.R * ((S.enlarge && id !== 'sun') ? 25 : 1);
          mat.roughness = bp[1];
        } else {
          mat.bumpMap = null;
          rec._bumpK = 0;
          mat.roughness = 0.86;
        }
        mat.needsUpdate = true;
      }
      tx.needsUpdate = true;
      rec.def._map = tx;
      rec.def._hdLoaded = true;
      refreshBodyThumb(id, tx.image);
    }, undefined, () => { hdRequested.delete(id); });
  }

  if (HD_RINGS[id] && rec.ring) {
    hdTexLoader.load(HD_RINGS[id], tx => {
      tx.anisotropy = maxAniso;
      tx.encoding = THREE.sRGBEncoding;
      tx.wrapS = THREE.ClampToEdgeWrapping;
      tx.wrapT = THREE.ClampToEdgeWrapping;
      tx.needsUpdate = true;
      rec.ring.material.map = tx;
      rec.ring.material.opacity = id === 'saturn' ? 0.96 : 0.65;
      rec.ring.material.needsUpdate = true;
      refreshBodyThumb(id, null);
    }, undefined, () => {});
  }
}

function preloadMainHD() {
  const queue = ['moon', 'mars', 'jupiter', 'saturn', 'venus', 'mercury', 'sun', 'uranus', 'neptune', 'pluto'];
  let idx = 0;
  const next = () => {
    if (idx >= queue.length) return;
    requestBodyHD(queue[idx++], false);
    setTimeout(next, 240);
  };
  next();
}

function applyLightMode() {
  const m = S.lightMode;
  if (REG.earth && REG.earth.mesh && REG.earth.mesh.material.userData.sh) {
    REG.earth.mesh.material.userData.sh.uLightMode.value = m;
  }
  for (const rec of atmoRecs) {
    if (rec.atmo && rec.atmo.material.uniforms && rec.atmo.material.uniforms.uLightMode) {
      rec.atmo.material.uniforms.uLightMode.value = m;
    }
  }
  if (sunLight && ambLight) {
    sunLight.color.setHex(0xfff5e6);
    if (m === 1) {                     // สว่างทั่ว (Flood)
      sunLight.intensity = 1.5;
      ambLight.intensity = 1.85;
      ambLight.color.setHex(0xdce6f5);
    } else if (m === 2) {              // เงาจริง (Shadow)
      sunLight.intensity = 2.6;
      ambLight.intensity = 0.08;
      ambLight.color.setHex(0x162033);
    } else {                           // ธรรมชาติ (Natural)
      sunLight.intensity = 2.25;
      ambLight.intensity = 0.56;
      ambLight.color.setHex(0x32415c);
    }
  }
  const btn = $('#btnLight');
  if (btn) {
    btn.classList.toggle('on', m !== 0);
    btn.dataset.mode = String(m);
    const names = S.lang === 'en'
      ? ['Lighting: Natural', 'Lighting: Flood', 'Lighting: Shadow']
      : ['โหมดแสง: ธรรมชาติ', 'โหมดแสง: สว่างทั่ว', 'โหมดแสง: เงาจริง'];
    btn.title = names[m] + (S.lang === 'en' ? ' (click to cycle)' : ' (คลิกเพื่อสลับ)');
  }
}

function makeBody(def, isMoon) {
  const R = def.radius / KMU;
  const holder = new THREE.Group();            // ตำแหน่งในฉาก
  const spin = new THREE.Group();              // แกนเอียง + การหมุนรอบตัวเอง
  holder.add(spin);

  const small = !!def.el;
  // วัตถุจิ๋วกับดวงจันทร์เล็กไม่ใช่ทรงกลม — ปั้นเป็นก้อนหินไว้ก่อน แล้วค่อยสลับเป็น
  // รูปทรงจริงตอนเจาะจงดวงนั้น (ดู SHAPE_SRC / requestShapeModel)
  const rocky = ROCK[def.id] || (small && ['asteroid', 'comet', 'ism'].includes(def.kind));
  const geo = rocky ? rockGeometry(def)
    : def.id === 'earth' ? new THREE.SphereGeometry(1, 96, 64)
    : !small ? new THREE.SphereGeometry(1, isMoon ? 64 : 80, isMoon ? 40 : 56)
    : new THREE.SphereGeometry(1, 24, 16);
  const map = small ? texShared(def._tex) : tex(def._tex);
  def._map = map;                       // เก็บไว้สลับตอนวาดฉบับเต็ม
  let mat, earthPack = null, bumpK = 0;
  if (def.id === 'sun') {
    mat = createSunMaterial(map);
  } else if (def.id === 'earth') {
    earthPack = createEarthMaterials(map, tex(def._clouds));
    mat = earthPack.surfMat;
  } else {
    mat = new THREE.MeshStandardMaterial({ map, roughness: 0.94, metalness: 0 });
    if (def.kind !== 'planet' || ['mercury', 'mars', 'venus'].includes(def.id)) {
      mat.bumpMap = map;
      bumpK = rocky ? 0.0055 : 0.0065;
      mat.bumpScale = bumpK * R;
    }
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(R);
  spin.add(mesh);

  const rec = {
    def, isMoon, holder, spin, mesh, R, rockGeo: !!rocky, _bumpK: bumpK,
    world: V(), parent: def.parent || null,
    axis: axisVector(def.tilt != null ? def.tilt : 0, def.axisNode || 0)
  };
  spin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rec.axis);

  if (def.id === 'earth' && earthPack) {        // ชั้นเมฆดาวเทียม 4K + ชั้นบรรยากาศเรืองแสง Rayleigh
    const cm = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), earthPack.cloudMat);
    cm.scale.setScalar(R * 1.007);
    cm.renderOrder = 2;
    spin.add(cm);
    rec.clouds = cm;

    const am = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), earthPack.atmoMat);
    am.scale.setScalar(R * 1.046);
    am.renderOrder = 3;
    spin.add(am);
    rec.atmo = am;
    rec.atmoScale = 1.046;

    loadEarthHDTextures(rec);
  } else if (ATMO_CFG[def.id]) {                // ชั้นบรรยากาศเรืองแสงสำหรับดาวเคราะห์และไททัน/พลูโต
    const cfg = ATMO_CFG[def.id];
    const am = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 44), createPlanetAtmoMaterial(cfg));
    am.scale.setScalar(R * cfg.sc);
    am.renderOrder = 3;
    spin.add(am);
    rec.atmo = am;
    rec.atmoScale = cfg.sc;
    atmoRecs.push(rec);
  }

  if (def.id === 'sun') {                      // แสงเรือง 2 ชั้น: โคโรนาชั้นในตอนซูมใกล้ + แสงฟุ้งขาว–ทองนุ่มคลีนตอนมองไกล (สไตล์ NASA Eyes)
    const gt = new THREE.CanvasTexture(glowTexture([
      [0, 'rgba(255,244,218,.96)'], [0.15, 'rgba(255,204,116,.62)'],
      [0.38, 'rgba(255,152,62,.20)'], [0.68, 'rgba(255,118,38,.05)'], [1, 'rgba(255,100,30,0)']], 256));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: gt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.setScalar(R * 6.5);
    holder.add(sp);
    rec.glow = sp;

    const dg = new THREE.CanvasTexture(glowTexture([
      [0, 'rgba(255,253,246,1)'], [0.07, 'rgba(255,246,216,.95)'],
      [0.18, 'rgba(255,222,150,.62)'], [0.36, 'rgba(255,184,88,.24)'],
      [0.64, 'rgba(255,146,56,.06)'], [1, 'rgba(255,130,40,0)']], 256));
    const glare = new THREE.Sprite(new THREE.SpriteMaterial({
      map: dg, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    glare.renderOrder = 6;
    glare.frustumCulled = false;
    holder.add(glare);
    rec.glare = glare;
  }

  if (def.active) {                            // ดาวหาง: หัวฟุ้ง + หางชี้ออกจากดวงอาทิตย์
    const cm = new THREE.Sprite(new THREE.SpriteMaterial({
      map: comaTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    holder.add(cm);
    rec.coma = cm;
    const tg = new THREE.PlaneGeometry(1, 1, 1, 1);
    tg.translate(0.5, 0, 0);                   // ให้โคนหางอยู่ที่ตัวดาวหาง ปลายหางที่ x = 1
    const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({
      map: tailTex(), transparent: true, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    tm.matrixAutoUpdate = false;
    tm.frustumCulled = false;
    holder.add(tm);
    rec.tail = tm;
    cometRecs.push(rec);
  }

  const ringCfg = RINGS[def.id];
  if (ringCfg) {
    const inner = R * ringCfg.in, outer = R * ringCfg.out;
    const rg = new THREE.RingGeometry(inner, outer, 192, 1);
    const p = rg.attributes.position, uv = rg.attributes.uv, v3 = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i);
      uv.setXY(i, (v3.length() - inner) / (outer - inner), 0.5);
    }
    const rt = tex(ringTexture(1024, ringCfg.gaps, ringCfg.col));
    const rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({
      map: rt, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: ringCfg.alpha }));
    rm.rotation.x = Math.PI / 2;               // RingGeometry อยู่ระนาบ XY → หมุนให้ตรงศูนย์สูตร
    spin.add(rm);
    rec.ring = rm;
  }

  scene.add(holder);
  return rec;
}

/* ── ร่องรอยการเคลื่อนที่ ───────────────────────────────────────────────
   เก็บตำแหน่งย้อนหลังเป็นพิกัด "เทียบกับดาวแม่" แล้วเลื่อนเส้นทั้งเส้นไปวาง
   ที่ดาวแม่ทุกเฟรม (วิธีเดียวกับเส้นวงโคจร) จึงเขียนจุดลง GPU เฉพาะตอน
   เก็บตัวอย่างใหม่ ไม่ใช่ทุกเฟรม — และร่องรอยของดวงจันทร์จะเป็นวงรอบดาวแม่
   ไม่ใช่เส้นยาวที่ลากตามดาวแม่ไปทั่วระบบ                                  */
const TRAIL_MAX = 200;
const ZERO = { x: 0, y: 0, z: 0 };

function trailLine(rec) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_MAX * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_MAX * 3), 3));
  geo.setDrawRange(0, 0);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  line.frustumCulled = false;
  line.visible = false;
  scene.add(line);
  const c = new THREE.Color(rec.def.color);
  rec.trail = { line, n: 0, pts: new Float64Array(TRAIL_MAX * 3), rgb: [c.r, c.g, c.b], last: null };
  return line;
}

function clearTrails() {
  for (const id in REG) {
    const t = REG[id] && REG[id].trail;
    if (!t) continue;
    t.n = 0; t.last = null;
    t.line.geometry.setDrawRange(0, 0);
    t.line.visible = false;
  }
}

/* ต้องขยับไปได้เท่าไรก่อนจะเก็บจุดใหม่ — วงโคจรใหญ่ก็เก็บห่างได้ */
function trailStep(rec) {
  if (rec.isMoon) return rec.def.a / 90;
  return Math.max(1, rec.def._ref || (rec.def.aAU || 1) * AU) / 90;
}

function pushTrail(t, x, y, z) {
  const P = t.pts;
  if (t.n === TRAIL_MAX) { P.copyWithin(0, 3); t.n--; }   // เต็มแล้ว: ทิ้งจุดเก่าสุด
  P[t.n * 3] = x; P[t.n * 3 + 1] = y; P[t.n * 3 + 2] = z;
  t.n++;
  const g = t.line.geometry, pos = g.attributes.position.array, col = g.attributes.color.array;
  const n = t.n, r = t.rgb;
  for (let k = 0; k < n; k++) {
    pos[k * 3] = P[k * 3] / KMU;
    pos[k * 3 + 1] = P[k * 3 + 1] / KMU;
    pos[k * 3 + 2] = P[k * 3 + 2] / KMU;
    // หัวสว่างเท่าสีดาว หางไล่จางลงจนกลืนกับพื้นหลัง
    const f = Math.pow(n < 2 ? 1 : k / (n - 1), 1.7) * 0.9;
    col[k * 3] = r[0] * f; col[k * 3 + 1] = r[1] * f; col[k * 3 + 2] = r[2] * f;
  }
  g.attributes.position.needsUpdate = true;
  g.attributes.color.needsUpdate = true;
  g.setDrawRange(0, n);
}

function updateTrails() {
  for (const id in REG) {
    const rec = REG[id], t = rec.trail;
    if (!t) continue;
    if (!S.trails || (rec.isMoon && !S.moons) || (rec.def.el && !rec.holder.visible)) {
      t.line.visible = false; continue;
    }
    const pw = rec.parent ? worldOf(rec.parent) : ZERO;
    const x = rec.world.x - pw.x, y = rec.world.y - pw.y, z = rec.world.z - pw.z;
    const L0 = t.last;
    if (!L0 || Math.hypot(x - L0[0], y - L0[1], z - L0[2]) > trailStep(rec)) {
      pushTrail(t, x, y, z);
      t.last = [x, y, z];
    }
    toScene(pw, t.line.position);
    t.line.visible = t.n > 1;
  }
}

/* ── เส้นวงโคจร ────────────────────────────────────────────────────── */
function orbitLine(rec) {
  const seg = rec.isMoon ? 180 : 420;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((seg + 1) * 3), 3));
  const mat = new THREE.LineBasicMaterial({
    color: rec.def.color, transparent: true, opacity: rec.isMoon ? 0.30 : 0.42, depthWrite: false });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  scene.add(line);
  rec.line = line;
  rec._baseOp = mat.opacity;
  rec._hl = 0;
  rec.lineSeg = seg;
  rec.lineT = -1e9;
  return line;
}

function refreshOrbit(rec, ms) {
  const seg = rec.lineSeg, arr = rec.line.geometry.attributes.position.array;
  if (rec.isMoon) {
    const m = rec.def;
    if (m.ecl) {                                  // ดวงจันทร์ของโลก: เส้นทางจริงตลอดหนึ่งเดือนดาราคติ
      const P = 27.321661 * 86400000, q = {};    // ครึ่งเดือนก่อน–หลังเวลาปัจจุบัน ดวงจันทร์จึงอยู่บนเส้นพอดี
      for (let i = 0; i <= seg; i++) {
        lunarPos(ms + (i / seg - 0.5) * P, q);
        arr[i * 3] = q.x / KMU;
        arr[i * 3 + 1] = q.y / KMU;
        arr[i * 3 + 2] = q.z / KMU;
      }
    } else {
      const ci = Math.cos(m.inc * DEG), si = Math.sin(m.inc * DEG);
      const cn = Math.cos(m.node * DEG), sn = Math.sin(m.node * DEG), B = m._basis;
      for (let i = 0; i <= seg; i++) {
        const E = i / seg * 2 * Math.PI;
        const xp = m.a * (Math.cos(E) - m.e), yp = m.a * Math.sqrt(1 - m.e * m.e) * Math.sin(E);
        const x1 = xp * cn - yp * ci * sn, y1 = xp * sn + yp * ci * cn, z1 = yp * si;
        arr[i * 3] = (B[0].x * x1 + B[1].x * y1 + B[2].x * z1) / KMU;
        arr[i * 3 + 1] = (B[0].y * x1 + B[1].y * y1 + B[2].y * z1) / KMU;
        arr[i * 3 + 2] = (B[0].z * x1 + B[1].z * y1 + B[2].z * z1) / KMU;
      }
    }
  } else if (rec.def.el) {
    const E = rec.def.el, k = AU / KMU;
    if (E.e < 1) {
      for (let i = 0; i <= seg; i++) {
        const Ecc = i / seg * 2 * Math.PI;
        const xp = E.a * (Math.cos(Ecc) - E.e), yp = E.a * Math.sqrt(1 - E.e * E.e) * Math.sin(Ecc);
        perifocal(xp, yp, E.w, E.i, E.om, tmpV);
        arr[i * 3] = tmpV.x / KMU; arr[i * 3 + 1] = tmpV.y / KMU; arr[i * 3 + 2] = tmpV.z / KMU;
      }
    } else {
      // ไฮเพอร์โบลา: เส้นเปิด ลากให้เลยตำแหน่งปัจจุบันของวัตถุออกไปอีกหน่อย
      const A = Math.abs(E.a);
      const rNow = Math.sqrt(rec.world.x ** 2 + rec.world.y ** 2 + rec.world.z ** 2) / AU;
      const far = Math.max(60, rNow * 1.4);
      const Hmax = Math.acosh(Math.max(1.0001, (far / A + 1) / E.e));
      for (let i = 0; i <= seg; i++) {
        const H = (i / seg * 2 - 1) * Hmax;
        const xp = A * (E.e - Math.cosh(H)), yp = A * Math.sqrt(E.e * E.e - 1) * Math.sinh(H);
        perifocal(xp, yp, E.w, E.i, E.om, tmpV);
        arr[i * 3] = tmpV.x / KMU; arr[i * 3 + 1] = tmpV.y / KMU; arr[i * 3 + 2] = tmpV.z / KMU;
      }
    }
  } else {
    const E = ELEMENTS[rec.def.id], T = days(ms) / 36525;
    const a = E.a[0] + E.a[1] * T, e = E.e[0] + E.e[1] * T;
    const inc = (E.i[0] + E.i[1] * T) * DEG, pi = (E.w[0] + E.w[1] * T) * DEG, nd = (E.n[0] + E.n[1] * T) * DEG;
    const om = pi - nd;
    const cw = Math.cos(om), sw = Math.sin(om), cn = Math.cos(nd), sn = Math.sin(nd),
          ci = Math.cos(inc), si = Math.sin(inc), k = AU / KMU;
    for (let i = 0; i <= seg; i++) {
      const Ecc = i / seg * 2 * Math.PI;
      const xp = a * (Math.cos(Ecc) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(Ecc);
      arr[i * 3] = ((cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp) * k;
      arr[i * 3 + 1] = ((cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp) * k;
      arr[i * 3 + 2] = ((sw * si) * xp + (cw * si) * yp) * k;
    }
  }
  rec.line.geometry.attributes.position.needsUpdate = true;
  rec.line.geometry.computeBoundingSphere();
  rec.lineT = ms;
}

/* ══ วงรอบจำลอง ══════════════════════════════════════════════════════ */
const tmpV = { x: 0, y: 0, z: 0 };

function updatePositions(ms) {
  const sun = REG.sun;
  sun.world.x = sun.world.y = sun.world.z = 0;
  for (const id in ELEMENTS) planetPos(id, ms, REG[id].world);
  for (const s of SMALL) smallPos(s, ms, REG[s.id].world);
  for (const c of CRAFT) craftPos(c, ms, REG[c.id].world);   // หลังโลก เพราะลำที่อยู่ L2 อ้างจากโลก
  satUpdate(ms);                                             // ดาวเทียมรอบโลก: อ้างจากตำแหน่งโลกเหมือนกัน
  for (const m of MOONS) {
    const rec = REG[m.id], p = REG[m.parent].world;
    if (m.ecl) lunarPos(ms, rec.world); else satellitePos(m, ms, rec.world);
    rec.world.x += p.x; rec.world.y += p.y; rec.world.z += p.z;
  }
}

function worldOf(id) { return REG[id].world; }
function dist(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function updateOrigin(dt) {
  if (trans.on) {
    trans.t = Math.min(1, trans.t + dt / trans.dur);
    const e = trans.t < 0.5 ? 4 * trans.t ** 3 : 1 - Math.pow(-2 * trans.t + 2, 3) / 2;
    const A = worldOf(trans.from), B = worldOf(trans.to);
    let eo = e, w = 0;
    if (trans.peak > 0) {
      // บินข้ามหลายปีแสง: ช่วงแรกถอยกล้องออก (เป้ายังไม่ขยับ) · ช่วงกลางเลื่อนข้ามไปขณะมองจากไกล · ช่วงท้ายพุ่งเข้าหาเป้า
      const u = Math.min(1, Math.max(0, (trans.t - 0.22) / 0.56));
      eo = u < 0.5 ? 4 * u ** 3 : 1 - Math.pow(-2 * u + 2, 3) / 2;
      w = step01(0, 0.24, trans.t) * (1 - step01(0.76, 1, trans.t));
    }
    origin.x = A.x + (B.x - A.x) * eo;
    origin.y = A.y + (B.y - A.y) * eo;
    origin.z = A.z + (B.z - A.z) * eo;
    const lg = Math.log(trans.d0) + (Math.log(trans.d1) - Math.log(trans.d0)) * e;
    camState.dist = Math.exp(w > 0 ? lg + (Math.log(trans.peak) - lg) * w : lg);
    if (trans.elGoal != null) camState.el = trans.el0 + (trans.elGoal - trans.el0) * e;
    if (trans.azGoal != null) camState.az = trans.az0 + angTo(trans.az0, trans.azGoal) * e;   // มุมกล้องที่การ์ดสัญญาณสั่ง
    if (trans.t >= 1) { trans.on = false; S.focus = trans.to; syncCrumb(); if (isGoto(S.focus)) renderInfo(); }
  } else {
    const w = worldOf(S.focus);
    origin.x = w.x; origin.y = w.y; origin.z = w.z;
  }
}

/* ดวงจันทร์ทุกดวงในแอตลาสหมุนรอบตัวเองพอดีหนึ่งรอบต่อหนึ่งวงโคจร จึงหันด้านเดิมเข้าหาดาวแม่เสมอ
   ของเดิมหมุนตามคาบเฉย ๆ โดยเฟสเริ่มต้นสุ่ม ด้านที่หันเข้าดาวแม่จึงไม่ตรง — พอโฟบอส ไดมอส
   และไดมอร์ฟอสมีรูปทรงจริงแล้วก็เห็นชัด ตรงนี้จึงบังคับให้แกน +X (ลองจิจูด 0° ของแผนที่ผิว
   ซึ่งสหพันธ์ดาราศาสตร์นิยามให้เป็นจุดที่หันเข้าดาวแม่) ชี้ไปที่ดาวแม่ทุกเฟรม */
const _fpA = new THREE.Vector3(), _fpE = new THREE.Vector3(), _fpF = new THREE.Vector3();
function faceParent(rec) {
  const p = REG[rec.parent].world, w = rec.world;
  _fpA.set(p.x - w.x, p.y - w.y, p.z - w.z);
  _fpA.addScaledVector(rec.axis, -_fpA.dot(rec.axis));      // หมุนได้รอบแกนตัวเองอย่างเดียว
  if (_fpA.lengthSq() < 1e-12) return;
  _fpA.normalize();
  // ทิศของแกน +X และ +Z หลังเอียงแกนแล้ว: rotateY(θ) ส่ง +X ไปที่ cosθ·E − sinθ·F
  _fpE.set(1, 0, 0).applyQuaternion(rec.spin.quaternion);
  _fpF.set(0, 0, 1).applyQuaternion(rec.spin.quaternion);
  rec.spin.rotateY(Math.atan2(-_fpA.dot(_fpF), _fpA.dot(_fpE)));
}

const UP_Y = new THREE.Vector3(0, 1, 0);
const _tDirScaled = new THREE.Vector3();
let hoverId = null;
function updateScene(dt) {
  const d = days(S.time);
  const hlAlpha = dt > 0 ? 1 - Math.exp(-dt / 0.085) : 1;
  const curFoc = trans.on ? trans.to : S.focus;
  for (const id in REG) {
    const rec = REG[id], def = rec.def;
    if (rec.goto) { toScene(rec.world, rec.holder.position); gotoPose(rec); continue; }
    toScene(rec.world, rec.holder.position);
    const scale = (S.enlarge && id !== 'sun') ? 25 : 1;
    if (!rec.craft && !rec.far) {
      rec.mesh.scale.setScalar(rec.R * scale);
      if (rec._bumpK && rec.mesh.material && rec.mesh.material.bumpMap) {
        rec.mesh.material.bumpScale = rec._bumpK * rec.R * scale;
      }
    }
    if (rec.clouds) rec.clouds.scale.setScalar(rec.R * scale * 1.007);
    if (rec.atmo) rec.atmo.scale.setScalar(rec.R * scale * (rec.atmoScale || 1.046));
    if (rec.ring) rec.ring.scale.setScalar(scale);
    if (rec.glow) rec.glow.scale.setScalar(rec.R * 6.5);
    const rotH = def.rotH != null ? def.rotH : (def.period != null ? def.period * 24 : null);
    if (id === 'earth') earthOrient(S.time, rec.spin.quaternion);
    else if (!rec.craft && !rec.far) {
      rec.spin.quaternion.setFromUnitVectors(UP_Y, rec.axis);
      if (rec.isMoon && rec.parent) faceParent(rec);        // หันด้านเดิมเข้าหาดาวแม่
      else if (rotH) rec.spin.rotateY((2 * Math.PI * d / (rotH / 24)) % (2 * Math.PI));
    }
    const shown = rec.sat ? satShown(rec)
                : rec.craft ? craftShown(rec)
                : rec.far ? farShown(rec)
                : def.el ? smallShown(rec)
                : (!rec.isMoon || S.moons);
    if (rec.sat) { if (shown) satPose(rec); }
    else if (rec.craft && shown) craftPose(rec);
    if (rec.far && shown) farPose(rec);
    if (rec.kerrSky) rec.mesh.visible = shown;         // ทรงกลมไม่ได้อยู่ใต้ holder ต้องซ่อนตามเอง
    if (rec.line) {
      const pw = rec.parent ? worldOf(rec.parent) : ZERO;
      toScene(pw, rec.line.position);
      // วงรีของวัตถุเล็กไม่เปลี่ยนตามเวลา วาดครั้งเดียวพอ ส่วนวงโคจรไฮเพอร์โบลา
      // เป็นเส้นเปิดที่ต้องยืดตามตัววัตถุซึ่งวิ่งออกไปเรื่อย ๆ
      const openPath = def.el && def.el.e >= 1;
      if ((!def.el || openPath) && Math.abs(S.time - rec.lineT) > (def.ecl ? 1.7e8 : rec.isMoon ? 3.15e10 : 1.6e11)) refreshOrbit(rec, S.time);
      const isHov = id === hoverId;
      const isFoc = def.id === curFoc;
      rec.line.visible = S.orbits && (isHov ? true : rec.craft ? shown : def.el ? smallLineShown(rec) : shown);
      // ไฮไลต์เส้นวงโคจรแบบนุ่มเมื่อชี้เมาส์ (hover) หรือกำลังโฟกัส (สไตล์ NASA Eyes)
      if (rec.line.visible) {
        const base = (def.el && !rec.craft) ? 0.095 : (rec._baseOp != null ? rec._baseOp : 0.42);
        const goal = isHov ? Math.min(0.95, Math.max(0.78, base * 2.2))
                   : isFoc ? Math.min(0.76, Math.max(0.56, base * 1.48))
                   : base;
        rec._hl = (rec._hl || base) + (goal - (rec._hl || base)) * hlAlpha;
        rec.line.material.opacity = rec._hl;
      }
    }
    rec.holder.visible = shown;
  }
  updateComets();
  satScene();                       // เส้นวงโคจรดาวเทียม + ฝูงสตาร์ลิงก์
  updateShadows();
  toScene(worldOf('sun'), sunLight.position);
  // ไฟส่องยาน: แรงขึ้นเมื่อเข้าใกล้ ดับสนิทเมื่อถอยออกไปไกลกว่าราวหนึ่งกิโลเมตร
  const fo = REG[trans.on ? trans.to : S.focus];
  if (fo && fo.craft) {
    const k = 1 - step01(-1, 0.3, log10(Math.max(1e-9, camState.dist)));
    craftLight.intensity = 1.35 * k;
    craftLight.position.copy(camera.position).multiplyScalar(1.4);
    craftLight.target.position.set(0, 0, 0);
  } else craftLight.intensity = 0;
  const atHome = !(fo && fo.far);                // ไปดูหลุมดำ/ซากซูเปอร์โนวาอยู่: ของในระบบสุริยะไม่เกี่ยวแล้ว
  // อัปเดตแสงฟุ้งระยะไกลของดวงอาทิตย์ (สไตล์นุ่มคลีนแบบ NASA Eyes: คงประกายขาว–ทองในทุกระยะระบบสุริยะ และจางเมื่อออกสู่อวกาศระหว่างดาว)
  const sunRec = REG.sun;
  if (sunRec && sunRec.glare) {
    const sunCamDist = Math.max(1e-6, sunRec.holder.position.distanceTo(camera.position));
    const sunKm = sunCamDist * KMU;
    const farK = step01(log10(12 * R_SUN), log10(75 * R_SUN), log10(Math.max(1, sunKm)));
    const outFade = (1 - step01(log10(600 * AU), log10(25000 * AU), log10(Math.max(1, sunKm)))) * (1 - galFade) * (1 - deepFade);
    const op = atHome ? farK * outFade * 0.96 : 0;
    if (op > 0.01) {
      const fovK = innerHeight / (2 * Math.tan(camera.fov * DEG / 2));
      const sunAU = Math.max(0.35, sunKm / AU);
      const px = Math.max(20, Math.min(92, 78 - 16 * log10(sunAU)));
      sunRec.glare.visible = true;
      sunRec.glare.material.opacity = op;
      sunRec.glare.scale.setScalar(Math.max(sunRec.R * 7.2, (px / fovK) * sunCamDist));
    } else {
      sunRec.glare.visible = false;
    }
  }
  gridGroup.visible = S.grid && atHome && camState.dist < 900 * AU;
  gridGroup.position.set(-origin.x / KMU, -origin.y / KMU, -origin.z / KMU);
  updateHelio(atHome);
  updateBelts(atHome);

  // ไล่สลับ: ท้องฟ้าที่มองจากย่านดวงอาทิตย์ ⇄ ทางช้างเผือกทั้งใบ
  const dly = camState.dist / LY;
  // ใช้ระยะของตัวกล้องจากดวงอาทิตย์ด้วย — ไปดูหลุมดำใจกลางกาแล็กซี ฉากหลังต้องเป็นกาแล็กซีแม้กล้องจะอยู่ชิดเป้า
  const dEye = Math.max(dly, eyeLy());
  const f = step01(log10(5), log10(3200), log10(Math.max(1e-12, dEye)));
  const px = Math.min(2, (innerHeight / 900) * (renderer.getPixelRatio() || 1));
  starFade = S.stars ? (1 - f) * 0.5 : 0;      // ดาวสุ่มเหลือไว้เป็นฝุ่นดาวพื้นหลังเท่านั้น
  starFadeR = S.stars ? 1 - f : 0;            // ดาวฤกษ์จริงเป็นตัวหลักแล้ว
  // พ้นกาแล็กซีไปแล้ว แบบจำลองแขนกังหันไม่มีความหมาย ปล่อยให้ฉากไกลรับช่วงต่อ
  const galOut = 1 - step01(log10(0.3), log10(4), log10(Math.max(1e-12, dEye / 1e6)));
  galFade = S.galaxy ? f * galOut : 0;
  const st = skyScene.getObjectByName('stars');
  st.visible = starFade > 0.01;
  st.material.uniforms.scale.value = px;
  st.material.uniforms.fade.value = starFade;
  galPts.material.uniforms.scale.value = px * 1.7;
  galPts.material.uniforms.fade.value = galFade;
  // จานแบนดูดีเมื่อมองจากนอกกาแล็กซีเท่านั้น ใกล้กว่านั้นขอบแผ่นจะเป็นรอยตัดขวางจอ
  const discFade = step01(log10(150), log10(2600), log10(Math.max(1e-12, dly)));
  galGlow.material.opacity = galFade * 0.85 * discFade;
  if (galDust) {
    const im = S.ism ? galFade : 0;
    galDust.visible = galHii.visible = im > 0.01;
    galDust.material.uniforms.fade.value = im;
    galDust.material.uniforms.scale.value = px * 1.7;
    galHii.material.uniforms.fade.value = im;
    galHii.material.uniforms.scale.value = px * 1.7;
  }
  if (galHalo) {
    // ในกาแล็กซีจาง ๆ พอให้รู้ว่าอยู่ในฮาโล พอถอยออกไปจนเห็นทั้งฮาโลค่อยเข้มขึ้น
    const hf = S.darkmatter ? galFade * (0.1 + 0.45 * step01(log10(6e4), log10(6e5), log10(Math.max(1e-12, dly)))) : 0;
    galHalo.visible = hf > 0.004;
    galHalo.material.uniforms.fade.value = hf;
  }
  galDisc.material.uniforms.fade.value = galFade * discFade;
  starPts.visible = starFadeR > 0.01;
  starPts.material.uniforms.scale.value = px * 1.2;
  starPts.material.uniforms.fade.value = starFadeR;
}

/* วัตถุเล็กมี 33 ดวง ถ้าโชว์หมดทุกระยะมองจะรกจนอ่านไม่ได้
   จึงให้โผล่เฉพาะเมื่อระยะมองใกล้เคียงขนาดวงโคจรของมันเอง
   (เป้าหมายที่กำลังเจาะจงอยู่ให้โชว์เสมอ) */
function smallShown(rec) {
  const def = rec.def;
  if (!S[def.layer]) return false;
  if (def.id === (trans.on ? trans.to : S.focus)) return true;
  return camState.dist > def._ref * 0.05 && camState.dist < def._ref * 14;
}

/* เส้นวงโคจรกินพื้นที่ทั้งจอ ต่างจากตัววัตถุที่เป็นแค่จุด จึงต้องเข้มงวดกว่า
   ไม่งั้นวงรีของวัตถุ 20 ดวงจะพันกันเป็นเส้นสปาเกตตีทับฉากทั้งหมด */
function smallLineShown(rec) {
  const def = rec.def;
  if (!S[def.layer]) return false;
  if (def.id === (trans.on ? trans.to : S.focus)) return true;
  return camState.dist > def._ref * 0.45 && camState.dist < def._ref * 8;
}

/* ยานอวกาศ: แสดงโมเดลสามมิติตามสเกลจริง 1:1 (หน่วยของ spin: 1 เมตร = 1e-6 หน่วยฉาก)
   เมื่อซูมเข้าจะขยายใหญ่ขึ้นตามจริง และเมื่อซูมออกจะเล็กลงตามระยะทางจริง
   หากอยู่ไกลเกินระยะสายตามองเห็นตัวยานจริง ให้ป้ายชื่อและมาร์กเกอร์เพชรทำหน้าที่แทน */
function craftShown(rec) {
  if (!S.craft) return false;
  eyeWorld(_eye);
  const dKm = Math.hypot(rec.world.x - _eye.x, rec.world.y - _eye.y, rec.world.z - _eye.z);
  return dKm < rec.def.span * 2.5;
}

/* ท่าของยาน: จานสื่อสารหันเข้าหาโลก (หรือโล่กันความร้อนหันเข้าหาดวงอาทิตย์) */
const cpDir = new THREE.Vector3(), cpZ = new THREE.Vector3(0, 0, 1);
function craftPose(rec) {
  const def = rec.def;
  const TRUE = 1e-6;                                  // 1 เมตร = 1e-6 หน่วยฉาก
  rec.spin.scale.setScalar(TRUE);
  const tgt = def.point === 'sun' ? ZERO : worldOf('earth');
  cpDir.set(tgt.x - rec.world.x, tgt.y - rec.world.y, tgt.z - rec.world.z);
  if (cpDir.lengthSq() > 0) rec.spin.quaternion.setFromUnitVectors(cpZ, cpDir.normalize());
}

/* หางดาวหาง: ยาวขึ้นเมื่อเข้าใกล้ดวงอาทิตย์ และชี้ออกจากดวงอาทิตย์เสมอ
   (ลมสุริยะกับแรงดันแสงพัดฝุ่นและไอออนออกไปทางตรงข้ามดวงอาทิตย์) */
const tDir = new THREE.Vector3(), tSide = new THREE.Vector3(), tUp = new THREE.Vector3();
function updateComets() {
  const fovK = innerHeight / (2 * Math.tan(camera.fov * DEG / 2));
  for (const rec of cometRecs) {
    const t = rec.tail, c = rec.coma;
    if (!rec.holder.visible) { t.visible = c.visible = false; continue; }
    const rAU = Math.sqrt(rec.world.x ** 2 + rec.world.y ** 2 + rec.world.z ** 2) / AU;
    const act = Math.max(0, Math.min(1, (3.6 - rAU) / 3.0));      // เริ่มคุกรุ่นราว 3.6 AU
    if (act < 0.02) { t.visible = c.visible = false; continue; }
    const camDist = Math.max(1e-6, rec.holder.position.distanceTo(camera.position));
    // หัวฟุ้ง: สเกลตามขนาดจริงและย่อเล็กลงตามระยะทางกล้อง
    let comaR = (0.0008 + 0.006 * act) * AU / KMU;
    comaR = Math.min(comaR, camDist * 0.06);
    const comaPx = comaR / camDist * fovK;
    if (comaPx < 0.25) {
      c.visible = false;
    } else {
      c.visible = true;
      c.scale.setScalar(comaR);
      c.material.opacity = (0.35 + 0.5 * act) * Math.min(1, comaPx / 1.5);
    }
    // หาง: สเกลตามความยาวจริงและย่อเล็กลงตามระยะทางกล้อง เมื่อไกลจนเล็กกว่าหนึ่งพิกเซลให้จางหาย
    let len = (0.02 + 0.30 * act * act) * AU / KMU;
    len = Math.min(len, camDist * 0.30);
    const tailPx = len / camDist * fovK;
    if (tailPx < 0.6) {
      t.visible = false;
    } else {
      tDir.set(rec.world.x, rec.world.y, rec.world.z).normalize();  // ออกจากดวงอาทิตย์
      tUp.subVectors(camera.position, rec.holder.position).normalize();
      tSide.crossVectors(tDir, tUp);
      if (tSide.lengthSq() < 1e-10) tSide.set(0, 0, 1).cross(tDir);  // หางชี้ตรงเข้ากล้อง
      tSide.normalize().multiplyScalar(len * 0.42);
      tUp.crossVectors(tDir, tSide).normalize();
      t.visible = true;
      t.material.opacity = (0.30 + 0.55 * act) * Math.min(1, tailPx / 3);
      t.matrix.makeBasis(_tDirScaled.copy(tDir).multiplyScalar(len), tSide, tUp);
      t.matrix.setPosition(0, 0, 0);
      t.matrixWorldNeedsUpdate = true;
    }
  }
}

/* ══ ดาวเทียมรอบโลก ══════════════════════════════════════════════════
   รายชื่อ 35 ดวง + TLE ชุดสำรองอยู่ใน sats.js · สตาร์ลิงก์ทั้งฝูงอยู่ใน starlink.js (โหลดตอนเปิดชั้นนั้น)
   · ตำแหน่ง: SGP4/SDP4 ของ satellite.js (สัญญาอนุญาต MIT · โหลดจาก CDN ตอนใช้ครั้งแรก) ให้พิกัด TEME
     (เส้นศูนย์สูตรของวันนั้น) แล้วหมุนกลับเข้าสุริยวิถี J2000 ด้วยการหมุนควงชุดเดียวกับที่หมุนตัวโลก
     (earthOrient) ดาวเทียมจึงลอยอยู่เหนือประเทศที่ถูกต้องบนผิวโลกในฉาก (คลาดไม่ถึงหนึ่งกิโลเมตร)
   · TLE ล่าสุดถามผ่าน /api/tle (เซิร์ฟเวอร์ไปถาม CelesTrak ให้) ถามไม่ได้ก็ใช้ชุดที่อบไว้ใน sats.js
   · TLE แม่นแค่ช่วงใกล้วันที่ของข้อมูล: ห่างเกิน 3 วันขึ้นว่า "โดยประมาณ" · ห่างเกิน 30 วัน
     (วงโคจรสูง 365 วัน) หรือก่อนวันปล่อย → ไม่วาดเลย ดีกว่าวาดตำแหน่งที่แต่งขึ้นเอง
   · ท่าของตัวดาวเทียม: +Z ของโมเดล = ด้านเครื่องมือ (หันลงโลก / ออกจากโลก / เข้าหาดวงอาทิตย์ ตาม def.point)
     +Y = ทิศที่กำลังบินไป · โมเดลใช้หน่วยเมตรเหมือนยานอวกาศ (1 เมตร = 1e-6 หน่วยฉาก)                */
const SAT_LIST = typeof SATS !== 'undefined' ? SATS : [];
const SAT_LIB = 'https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/dist/satellite.min.js';
// หน้าเว็บบน Vercel (และเครื่องที่ทดสอบ) ถาม /api ของตัวเอง · ที่อื่น (GitHub Pages / ไฟล์เดียวจบ) ถามของ Vercel
const SAT_API = (() => {
  const h = location.hostname;
  return (h === 'localhost' || h === '127.0.0.1' || h === 'ratthai-kaona.vercel.app') ? '' : 'https://ratthai-kaona.vercel.app';
})();
const SAT_RE = 6378.135;                 // รัศมีโลกของ WGS-72 (ค่าที่ SGP4 ใช้)
const SAT_MU = 398600.4418;              // GM ของโลก (กม.³/วินาที²)
const SAT_HP = Math.PI / 2;              // HALF_PI ประกาศไว้ทีหลัง (ตรง GLTF_SRC) ใช้ตรงนี้ไม่ได้
const SAT_GLTF = {                       // โมเดลของ NASA ต่อ def.model (ที่มา · สิ่งที่แก้ · วิธีหาค่า rot ดู models/README.md)
  // rot หมุนไฟล์ให้ +Z = ด้านที่หันเข้าเป้าหมายตาม def.point (โลก · ฟ้า · ดวงอาทิตย์) และ +Y = ทิศเคลื่อนที่
  // ตรวจทุกไฟล์จากภาพที่วาดในแกนนี้: เครื่องมือ/จานหันลงโลก · แผงปีกเดียวยื่นขวางทางโคจร · หน้าเซลล์หันฟ้าหรือหันดวงอาทิตย์
  iss:       { file: 'models/sat-iss.glb',       rot: [0, -SAT_HP, 0] },          // โมดูลใต้โครงถัก · Kibo อยู่กราบซ้าย
  hubble:    { file: 'models/sat-hubble.glb',    rot: [0, 0, 0] },                // ปีกพับให้ขนานตัวกล้องแล้ว (ดู README)
  chandra:   { file: 'models/sat-chandra.glb',   rot: [-0.877337, SAT_HP, 0] },   // หน้าเซลล์หันดวงอาทิตย์ · ปากกล้องห่างดวงอาทิตย์ 50°
  fermi:     { file: 'models/sat-fermi.glb',     rot: [SAT_HP, 0, 0] },           // กล่อง LAT หันฟ้า
  terra:     { file: 'models/sat-terra.glb',     rot: [-SAT_HP, SAT_HP, 0] },
  aqua:      { file: 'models/sat-aqua.glb',      rot: [0, 0, SAT_HP] },
  landsat8:  { file: 'models/sat-landsat8.glb',  rot: [SAT_HP, Math.PI / 4, SAT_HP] },
  landsat9:  { file: 'models/sat-landsat9.glb',  rot: [SAT_HP, 0, Math.PI] },
  snpp:      { file: 'models/sat-snpp.glb',      rot: [0, SAT_HP, 0] },           // NOAA-20 ใช้ไฟล์นี้ด้วย
  jason:     { file: 'models/sat-jason.glb',     rot: [SAT_HP, SAT_HP, 0] },      // โมเดล Jason-2 (บัส Proteus เดียวกับ Jason-3)
  sentinel6: { file: 'models/sat-sentinel6.glb', rot: [-SAT_HP, -SAT_HP, 0] },
  icesat2:   { file: 'models/sat-icesat2.glb',   rot: [SAT_HP, SAT_HP, 0] },
  gpm:       { file: 'models/sat-gpm.glb',       rot: [-SAT_HP, -SAT_HP, 0] },
  oco2:      { file: 'models/sat-oco2.glb',      rot: [SAT_HP, SAT_HP, 0] },
  cygnss:    { file: 'models/sat-cygnss.glb',    rot: [0, 0, 0] },
  ssl1300:   { file: 'models/sat-ssl1300.glb',   rot: [SAT_HP, 0, 0] }            // ไทยคม 4 · 7 (แพลตฟอร์ม SSL-1300) · แผงชี้เหนือ–ใต้
};
const satRecs = [];
const SAT = { lib: null, p: null, failed: false, live: false, liveTried: false, retried: false };
/* ครั้งแรกหลังเซิร์ฟเวอร์ตื่น /api/tle ต้องดึงรายการดาวเทียมทั้งหมดจาก CelesTrak (~2–3 MB ราว 15 วินาที)
   จึงรอได้ถึง 45 วินาที (ฟังก์ชันบน Vercel ทำงานได้นานสุด 60) · ไม่ได้ก็ใช้ชุดที่ฝังไว้ไปก่อน แล้วลองใหม่อีกครั้งเดียว */
const SAT_LIVE_MS = 45000, SAT_RETRY_MS = 30000;

/* prepareData: เติมช่องที่ส่วนอื่นของแอปคาดหวังจากทุกวัตถุ */
function satPrepare() {
  for (const s of SAT_LIST) {
    const G = SAT_GROUPS[s.grp];
    ORDER.push(s.id);
    s.kind = 'sat'; s.layer = 'sats';
    s.radius = s.span / 2000;            // ครึ่งหนึ่งของขนาดตัว หน่วยกิโลเมตร (ระยะซูมเข้าใกล้สุด)
    s.color = G.color;
    s.glow = '#' + G.color.toString(16).padStart(6, '0');
  }
}

function makeSat(def) {
  const holder = new THREE.Group(), spin = new THREE.Group();
  holder.add(spin);
  const model = satModel(def.shape, def.span);
  spin.add(model);
  holder.visible = false;
  scene.add(holder);
  // เส้นวงโคจร: วงรีแบบออสคูเลต (คิดจากตำแหน่ง + ความเร็วตอนนั้น) ยึดกับใจกลางโลก
  const seg = 160, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((seg + 1) * 3), 3));
  const sline = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: def.color, transparent: true, opacity: 0.3, depthWrite: false }));
  sline.frustumCulled = false;
  sline.visible = false;
  scene.add(sline);
  const rec = {
    def, isMoon: false, craft: true, sat: true, holder, spin, mesh: model,
    R: def.radius / KMU, world: V(), parent: null, axis: new THREE.Vector3(0, 0, 1),
    sline, slineSeg: seg, slineMs: NaN,
    satrec: null, ep: 0, per: 0, deep: false, src: '',
    launchMs: Date.parse(def.launch + 'T00:00Z'),
    ok: false, why: 'load', approx: false, hasRel: false,
    rel: V(), vel: V(), teme: V()             // rel/vel = สุริยวิถีเทียบใจกลางโลก (กม., กม./วินาที) · teme = ผลดิบของ SGP4
  };
  satRecs.push(rec);
  return rec;
}

/* ── โมเดลที่ปั้นด้วยโค้ด ─────────────────────────────────────────────
   ใช้กับดวงที่ไม่มีโมเดลของ NASA และใช้ระหว่างรอไฟล์ของ NASA โหลด · ปั้นตามสัดส่วนคร่าว ๆ ของของจริง
   แล้วย่อ/ขยายให้ด้านที่ยาวที่สุดเท่ากับ def.span                                                    */
let SAT_MAT = null;
function satMats() {
  if (SAT_MAT) return SAT_MAT;
  const std = (color, roughness, metalness, side) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: side || THREE.FrontSide });
  return (SAT_MAT = {
    white: std(0xe6eaf0, 0.8, 0.05),
    foil: std(0xc9a961, 0.45, 0.85),
    silver: std(0xb7bfca, 0.35, 0.8),
    dark: std(0x2a2f38, 0.85, 0.2),
    cell: std(0x1c2b4d, 0.32, 0.55, THREE.DoubleSide),
    dish: std(0xeef1f4, 0.7, 0.1, THREE.DoubleSide),
    mesh: std(0xd9b45a, 0.5, 0.85, THREE.DoubleSide)       // ตาข่ายทองของจานขนาดใหญ่ (SMAP / NISAR)
  });
}
function satModel(shape, span) {
  const M = satMats(), g = new THREE.Group(), HP = Math.PI / 2;
  const put = (mesh, x, y, z, rx, ry, rz) => {
    mesh.position.set(x, y, z);
    if (rx) mesh.rotation.x = rx;
    if (ry) mesh.rotation.y = ry;
    if (rz) mesh.rotation.z = rz;
    g.add(mesh);
    return mesh;
  };
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const cyl = (rt, rb, h, seg, m, open) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!open), m);
  // แผงโซลาร์: กว้าง w ตามแกน X ยาว l ตามแกน Y (ผิวเซลล์หัน ±Z)
  const panel = (w, l, x, y, z, rx) => put(box(w, l, 0.06, M.cell), x, y, z, rx);
  // จาน: ปากจานหัน +Z (หมุนแกนทรงกระบอกจาก +Y ไป +Z)
  const dish = (r, depth, x, y, z, m) => put(cyl(r, r * 0.18, depth, 24, m || M.dish, true), x, y, z, HP);

  if (shape === 'station') {                       // แบบ ISS: โครงยาวขวางทิศบิน + แผงโซลาร์แปดปีก
    put(box(100, 2.6, 2.6, M.silver), 0, 0, 0);
    put(cyl(2.1, 2.1, 38, 16, M.white), 0, 7, 3.6);                 // โมดูลฝั่งสหรัฐฯ ยุโรป ญี่ปุ่น
    put(cyl(2.2, 2.2, 22, 16, M.white), 0, 20, 3.6, 0, 0, HP);      // โคลัมบัส–ฮาร์โมนี–คิโบะ
    put(cyl(2.0, 2.0, 33, 16, M.white), 0, -28.5, 3.6);             // ฝั่งรัสเซีย
    panel(10, 3, 7.5, -36, 3.6); panel(10, 3, -7.5, -36, 3.6);
    for (const x of [-49, -35, 35, 49]) {
      panel(11.5, 34, x, 19, 0); panel(11.5, 34, x, -19, 0);
      put(cyl(0.5, 0.5, 4, 8, M.silver), x, 0, 0);
    }
    for (const x of [-22, 22]) put(box(3, 0.12, 22, M.white), x, 0, 13);   // แผงระบายความร้อน
  } else if (shape === 'tiangong') {               // แบบเทียนกง: รูปตัว T
    put(cyl(2.1, 2.1, 16.6, 16, M.white), 0, -3.3, 0);              // เทียนเหอ
    put(new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), M.white), 0, 5.6, 0);
    put(cyl(2.1, 2.1, 17.9, 16, M.white), -10.5, 5.6, 0, 0, 0, HP);  // เวิ่นเทียน
    put(cyl(2.1, 2.1, 17.9, 16, M.white), 10.5, 5.6, 0, 0, 0, HP);   // เมิ่งเทียน
    for (const x of [-17.5, 17.5]) { panel(4.2, 25, x, 19.6, 0); panel(4.2, 25, x, -8.4, 0); }
    panel(9, 2.6, -7, -8, 0); panel(9, 2.6, 7, -8, 0);
    put(cyl(1.4, 1.4, 9, 12, M.white), 0, -16, 0);                  // ยานเสินโจว/เทียนโจวที่จอดอยู่
  } else if (shape === 'scope') {                  // กล้องโทรทรรศน์: ลำกล้องตามแกน X แผงโซลาร์หัน +Z (เข้าดวงอาทิตย์)
    put(cyl(2.1, 2.1, 9.2, 24, M.silver), 1.9, 0, 0, 0, 0, HP);
    put(cyl(2.2, 2.2, 4, 24, M.silver), -4.6, 0, 0, 0, 0, HP);
    put(cyl(1.9, 1.9, 0.05, 24, M.dark), 6.52, 0, 0, 0, 0, HP);    // ปากลำกล้อง
    panel(2.5, 4.1, -1.5, 4.25, 0); panel(2.5, 4.1, -1.5, -4.25, 0);
    put(cyl(0.6, 0.1, 0.25, 16, M.dish, true), 0.5, 0, -2.9, -HP);
  } else if (shape === 'smallsat') {               // ดาวเทียมจิ๋ว (CYGNSS)
    put(box(0.52, 0.64, 0.28, M.foil), 0, 0, 0);
    panel(0.55, 0.52, 0.55, 0, -0.1); panel(0.55, 0.52, -0.55, 0, -0.1);
    put(box(0.36, 0.22, 0.02, M.white), 0, 0, 0.15);
  } else if (shape === 'smap') {                   // SMAP: จานตาข่าย 6 ม. หมุนอยู่เหนือตัวดาวเทียม
    put(box(1.6, 1.6, 2.0, M.foil), 0, 0, 0);
    put(cyl(0.4, 0.25, 1.0, 12, M.white), 0, 0, -1.5, HP);
    put(cyl(0.05, 0.05, 5.2, 6, M.white), 0, 1.2, -3.6, 0.5);
    put(cyl(3.0, 0.4, 0.6, 32, M.mesh, true), 0, 2.4, -5.9, HP - 0.6);
    panel(4.5, 1.8, -3.4, 0, 0);
  } else if (shape === 'swot') {                   // SWOT: คานยาว 10 ม. ปลายสองข้างเป็นเสาอากาศเรดาร์ KaRIn
    put(box(2.5, 3, 2.5, M.foil), 0, 0, 0);
    put(box(10, 0.4, 0.4, M.white), 0, 0, 1.6);
    put(box(0.6, 5, 0.3, M.silver), 5, 0, 1.85); put(box(0.6, 5, 0.3, M.silver), -5, 0, 1.85);
    panel(4.6, 2.6, 3.9, 0, -1.7, 0.3); panel(4.6, 2.6, -3.9, 0, -1.7, 0.3);
  } else if (shape === 'nisar') {                  // NISAR: จานตาข่าย 12 ม. ปลายคาน 9 ม.
    put(box(2, 2, 3, M.foil), 0, 0, 0);
    put(cyl(0.1, 0.1, 9, 8, M.white), 0, 5.5, -1.2);
    put(cyl(6, 1, 1.5, 40, M.mesh, true), 0, 10.3, -1.2, Math.PI);
    panel(4, 2.5, 3.6, 0, -0.5); panel(4, 2.5, -3.6, 0, -0.5);
  } else if (shape === 'theos') {                  // ธีออส: ตัวหกเหลี่ยม กล้องถ่ายภาพหันลงโลก
    put(cyl(1.0, 1.0, 2.2, 6, M.foil), 0, 0, 0, HP);
    put(cyl(0.35, 0.35, 0.6, 16, M.dark), 0, 0, 1.4, HP);
    panel(1.5, 1.2, 1.8, 0, -0.8); panel(1.5, 1.2, -1.8, 0, -0.8);
  } else if (shape === 'geo') {                    // ดาวเทียมสื่อสารวงโคจรค้างฟ้า: ปีกยาวชี้เหนือ–ใต้ จานหันลงโลก
    put(box(2.6, 2.4, 3.2, M.foil), 0, 0, 0);
    for (const s of [-1, 1]) {
      put(cyl(0.05, 0.05, 1.4, 6, M.white), s * 2.0, 0, 0, 0, 0, HP);
      panel(9, 2.3, s * 7.2, 0, 0);
      put(cyl(1.25, 0.25, 0.4, 28, M.dish, true), 0, s * 2.1, 1.1, HP + s * 0.35);
    }
    dish(0.5, 0.2, 0, 0, 1.75);
  } else if (shape === 'bus2') {                   // ตัวกล่อง + ปีกโซลาร์สองข้าง
    put(box(2.4, 2.4, 2.8, M.foil), 0, 0, 0);
    panel(4.2, 1.6, 3.8, 0, -0.3); panel(4.2, 1.6, -3.8, 0, -0.3);
    put(cyl(0.05, 0.05, 0.8, 6, M.white), 1.5, 0, -0.3, 0, 0, HP);
    put(cyl(0.05, 0.05, 0.8, 6, M.white), -1.5, 0, -0.3, 0, 0, HP);
    dish(0.6, 0.3, 0, 0, 1.6);
  } else {                                         // 'bus': ตัวกล่อง + ปีกโซลาร์ข้างเดียว (ดาวเทียมสำรวจโลกส่วนใหญ่)
    put(box(2.6, 4.4, 2.8, M.foil), 0, 0, 0);
    put(box(2.0, 2.2, 1.0, M.white), 0, 0.8, 1.9);
    put(cyl(0.4, 0.4, 0.8, 12, M.dark), 0.6, -1.3, 1.8, HP);
    put(cyl(0.06, 0.06, 1.2, 6, M.white), -1.9, 0, -0.6, 0, 0, HP);
    panel(8, 3.2, -6.5, 0, -0.6, 0.35);
    put(cyl(0.45, 0.08, 0.2, 16, M.dish, true), 0.8, -2.4, -1.8, -HP);
  }
  // จัดกึ่งกลาง + ย่อ/ขยายให้ด้านที่ยาวที่สุด = span เมตร
  const box3 = new THREE.Box3().setFromObject(g), size = new THREE.Vector3(), ctr = new THREE.Vector3();
  box3.getSize(size); box3.getCenter(ctr);
  g.position.copy(ctr).multiplyScalar(-1);
  const out = new THREE.Group();
  out.add(g);
  out.scale.setScalar(span / (Math.max(size.x, size.y, size.z) || 1));
  return out;
}

/* ── ตัวคำนวณ + ข้อมูลวงโคจร ─────────────────────────────────────────── */
function satFetchJSON(url, ms) {
  if (typeof fetch !== 'function') return Promise.resolve(null);
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), ms || 15000) : 0;
  return fetch(url, ac ? { signal: ac.signal } : undefined)
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null)
    .then(j => { clearTimeout(timer); return j; });
}

/* โหลดตอนต้องใช้ครั้งแรก (เปิดหน้าโดยที่ชั้นดาวเทียมเปิดอยู่ · เปิดชั้น · เลือกดาวเทียม) */
function satEnsure() {
  if (SAT.p) return SAT.p;
  return (SAT.p = (window.satellite ? Promise.resolve(true) : addScript(SAT_LIB)).then(ok => {
    if (!ok || !window.satellite || !window.satellite.sgp4) { SAT.p = null; SAT.failed = true; return false; }
    SAT.failed = false;
    SAT.lib = window.satellite;
    if (typeof SAT_TLE !== 'undefined') satApplyTle(SAT_TLE.tle, 'baked');
    satRefreshInfo();
    satFetchLive();
    return true;
  }));
}
/* ข้อมูลวงโคจรเพิ่งมาถึง: แผงข้อมูลของดาวเทียมที่เปิดอยู่ต้องวาดใหม่ (แถววงโคจร/ความสูง/คาบ) */
function satRefreshInfo() {
  const f = REG[trans.on ? trans.to : S.focus];
  if (f && f.sat) renderInfo();
}

/* map = { "รหัส NORAD": [บรรทัด 1, บรรทัด 2] } · ใช้ชุดที่ epoch ใหม่กว่าเสมอ */
function satApplyTle(map, src) {
  let n = 0;
  for (const rec of satRecs) {
    const L2 = map && map[rec.def.norad];
    if (!L2 || !L2[0] || !L2[1]) continue;
    let sr = null;
    try { sr = SAT.lib.twoline2satrec(L2[0], L2[1]); } catch (e) { sr = null; }
    if (!sr || sr.error || !(sr.no > 0)) continue;
    const ep = (sr.jdsatepoch - 2440587.5) * 86400000;
    if (rec.satrec && ep < rec.ep) continue;
    rec.satrec = sr; rec.ep = ep; rec.src = src;
    rec.per = 2 * Math.PI / sr.no;               // นาที
    rec.deep = rec.per >= 225;                   // SGP4 สลับไปใช้สูตรห้วงอวกาศลึก (SDP4) เอง
    rec.slineMs = NaN;
    n++;
  }
  return n;
}

function satFetchLive() {
  if (SAT.liveTried || !satRecs.length) return;
  SAT.liveTried = true;
  satFetchJSON(SAT_API + '/api/tle?ids=' + satRecs.map(r => r.def.norad).join(','), SAT_LIVE_MS).then(j => {
    if (!j || !j.tle) {
      if (!SAT.retried) { SAT.retried = true; setTimeout(() => { SAT.liveTried = false; satFetchLive(); }, SAT_RETRY_MS); }
      return;
    }
    if (!satApplyTle(j.tle, 'live')) return;     // ชุดที่ฝังไว้ใหม่กว่าอยู่แล้ว
    SAT.live = true;
    satRefreshInfo();
  });
}

/* เมทริกซ์ TEME → สุริยวิถี J2000 (ทรานสโพสของการหมุนควง แล้วเอียงตามความเอียงของแกนโลก)
   ตรงกับฟังก์ชัน put ใน earthOrient ทุกตัว · คิดใหม่วันละครั้งตาม precessMatrix */
const _satM = new Float64Array(9);
let _satMday = NaN;
function satMatrix(ms) {
  const P = precessMatrix(ms);
  if (_satMday === _prec.day) return _satM;
  _satMday = _prec.day;
  const ce = Math.cos(OBLIQ), se = Math.sin(OBLIQ), m = _satM;
  m[0] = P[0]; m[1] = P[3]; m[2] = P[6];
  m[3] = ce * P[1] + se * P[2]; m[4] = ce * P[4] + se * P[5]; m[5] = ce * P[7] + se * P[8];
  m[6] = -se * P[1] + ce * P[2]; m[7] = -se * P[4] + ce * P[5]; m[8] = -se * P[7] + ce * P[8];
  return m;
}
function satRot(m, a, b, c, out) {
  out.x = m[0] * a + m[1] * b + m[2] * c;
  out.y = m[3] * a + m[4] * b + m[5] * c;
  out.z = m[6] * a + m[7] * b + m[8] * c;
  return out;
}

/* updatePositions: ทุกเฟรม หลังคิดตำแหน่งโลกแล้ว */
function satUpdate(ms) {
  if (!satRecs.length) return;
  const E = REG.earth.world, m = satMatrix(ms), lib = SAT.lib;
  for (const rec of satRecs) {
    let why = !lib ? (SAT.failed ? 'nolib' : 'load') : !rec.satrec ? 'none' : ms < rec.launchMs ? 'pre' : '';
    if (!why && Math.abs(ms - rec.ep) > (rec.deep ? 365 : 30) * 86400000) why = 'range';
    if (!why) {
      const pv = lib.sgp4(rec.satrec, (ms - rec.ep) / 60000);
      const p = pv && pv.position, v = pv && pv.velocity;
      if (!p || !v || !isFinite(p.x) || p.x * p.x + p.y * p.y + p.z * p.z < (SAT_RE + 80) * (SAT_RE + 80)) why = 'decay';
      else {
        rec.teme.x = p.x; rec.teme.y = p.y; rec.teme.z = p.z;
        satRot(m, p.x, p.y, p.z, rec.rel);
        satRot(m, v.x, v.y, v.z, rec.vel);
        rec.hasRel = true;
      }
    }
    rec.why = why;
    rec.ok = !why;
    rec.approx = rec.ok && Math.abs(ms - rec.ep) > 3 * 86400000;
    if (!rec.hasRel) {                             // ยังไม่เคยมีตำแหน่ง: วางไว้ฝั่งกลางวันของโลกก่อน (ซ่อนอยู่)
      const k = (SAT_RE + 420) / Math.max(1, Math.hypot(E.x, E.y, E.z));
      rec.rel.x = -E.x * k; rec.rel.y = -E.y * k; rec.rel.z = -E.z * k;
    }
    rec.world.x = E.x + rec.rel.x; rec.world.y = E.y + rec.rel.y; rec.world.z = E.z + rec.rel.z;
  }
}

/* โมเดลสามมิติ: เห็นเมื่อกล้องอยู่ใกล้พอที่ตัวดาวเทียมจะกว้างเกินราวสองพิกเซล (ไกลกว่านั้นป้ายชื่อทำหน้าที่แทน)
   ดวงที่เจาะจงอยู่แสดงเสมอ แม้ปิดชั้นดาวเทียมไว้ */
function satShown(rec) {
  if (!rec.ok) return false;
  if (!S.sats && rec.def.id !== (trans.on ? trans.to : S.focus)) return false;
  eyeWorld(_eye);
  return Math.hypot(rec.world.x - _eye.x, rec.world.y - _eye.y, rec.world.z - _eye.z) < rec.def.span * 0.6;
}

/* ท่าของดาวเทียม: +Z ชี้เป้า (โลก / ฟ้าเหนือหัว / ดวงอาทิตย์) และ +Y ชี้ไปทางที่บิน */
const _spX = new THREE.Vector3(), _spY = new THREE.Vector3(), _spZ = new THREE.Vector3(), _spM = new THREE.Matrix4();
function satPose(rec) {
  rec.spin.scale.setScalar(1e-6);                  // 1 เมตร = 1e-6 หน่วยฉาก
  const r = rec.rel, v = rec.vel, pt = rec.def.point;
  if (pt === 'sun') _spZ.set(-rec.world.x, -rec.world.y, -rec.world.z);
  else if (pt === 'zenith') _spZ.set(r.x, r.y, r.z);
  else _spZ.set(-r.x, -r.y, -r.z);
  _spZ.normalize();
  _spY.set(v.x, v.y, v.z).addScaledVector(_spZ, -(v.x * _spZ.x + v.y * _spZ.y + v.z * _spZ.z));
  if (_spY.lengthSq() < 1e-12) _spY.set(1, 0, 0).addScaledVector(_spZ, -_spZ.x);
  _spY.normalize();
  _spX.crossVectors(_spY, _spZ);
  rec.spin.quaternion.setFromRotationMatrix(_spM.makeBasis(_spX, _spY, _spZ));
}

/* วงรีออสคูเลต: วงโคจรเคปเลอร์ที่ผ่านตำแหน่งและความเร็วตอนนี้พอดี (ดาวเทียมจึงอยู่บนเส้นเสมอ) */
function satOrbitLine(rec) {
  const r = rec.rel, v = rec.vel;
  const rr = Math.hypot(r.x, r.y, r.z), vv = v.x * v.x + v.y * v.y + v.z * v.z;
  const hx = r.y * v.z - r.z * v.y, hy = r.z * v.x - r.x * v.z, hz = r.x * v.y - r.y * v.x;
  const h = Math.hypot(hx, hy, hz), rv = r.x * v.x + r.y * v.y + r.z * v.z;
  const a = 1 / (2 / rr - vv / SAT_MU);
  const k1 = vv - SAT_MU / rr;
  const ex = (k1 * r.x - rv * v.x) / SAT_MU, ey = (k1 * r.y - rv * v.y) / SAT_MU, ez = (k1 * r.z - rv * v.z) / SAT_MU;
  const e = Math.hypot(ex, ey, ez);
  if (!(a > 0) || !(h > 0) || e >= 0.99) return false;
  let px, py, pz;
  if (e > 1e-7) { px = ex / e; py = ey / e; pz = ez / e; } else { px = r.x / rr; py = r.y / rr; pz = r.z / rr; }
  const wx = hx / h, wy = hy / h, wz = hz / h;
  const qx = wy * pz - wz * py, qy = wz * px - wx * pz, qz = wx * py - wy * px;
  const b = a * Math.sqrt(1 - e * e), n = rec.slineSeg;
  const arr = rec.sline.geometry.attributes.position.array;
  for (let i = 0; i <= n; i++) {
    const E = i / n * 2 * Math.PI, xp = a * (Math.cos(E) - e), yp = b * Math.sin(E);
    arr[i * 3] = (xp * px + yp * qx) / KMU;
    arr[i * 3 + 1] = (xp * py + yp * qy) / KMU;
    arr[i * 3 + 2] = (xp * pz + yp * qz) / KMU;
  }
  rec.sline.geometry.attributes.position.needsUpdate = true;
  rec.slineMs = S.time;
  return true;
}

/* updateScene: เส้นวงโคจรของดาวเทียม + ฝูงสตาร์ลิงก์ */
function satScene() {
  if (!satRecs.length) return;
  const fid = trans.on ? trans.to : S.focus;
  const far = !!(REG[fid] && REG[fid].far);
  const E = REG.earth.world;
  eyeWorld(_eye);
  const dE = Math.max(1, dist(_eye, E));
  const fovK = innerHeight / (2 * Math.tan(camera.fov * DEG / 2));
  for (const rec of satRecs) {
    const L0 = rec.sline, isF = rec.def.id === fid;
    let on = S.orbits && rec.ok && !far && (S.sats || isF);
    // วงโคจรเล็กกว่าราว 25 พิกเซลบนจอ (มองจากไกลมาก) ไม่ต้องวาด
    if (on) on = Math.hypot(rec.rel.x, rec.rel.y, rec.rel.z) / dE * fovK > 25;
    // ดวงที่เจาะจงคิดเส้นใหม่ทุกเฟรม (ซูมเข้าใกล้แล้วเส้นต้องผ่านตัวดาวเทียมพอดี) ดวงอื่นคิดใหม่ทุก 1/90 รอบ
    if (on && (isF || !(Math.abs(S.time - rec.slineMs) < rec.per * 60000 / 90))) on = satOrbitLine(rec);
    if (on) {
      toScene(E, L0.position);
      let op = isF ? 0.7 : (rec.approx ? 0.12 : 0.2);
      // เข้าไปดูตัวดาวเทียมใกล้ ๆ: เส้นค่อย ๆ จางไป ไม่ให้แทงทะลุโมเดลกลางจอ
      if (isF) op *= step01(log10(rec.def.span * 2e-3), log10(rec.def.span * 3e-2), log10(Math.max(1e-9, camState.dist)));
      L0.material.opacity = op;
      on = op > 0.01;
    }
    L0.visible = on;
  }
  slUpdate(far, dE);
}

/* ── ป้ายชื่อดาวเทียม ─────────────────────────────────────────────────
   เรียกหลังป้ายดาวทุกดวง: วางเฉพาะที่ที่ยังว่าง ยกเว้นทับ "จานดาว" ได้ (ดาวเทียมลอยอยู่หน้าโลก)
   ซ่อนเมื่อลับหลังโลก และเมื่อมองจากไกลจนวงโคจรเล็กกว่าราว 30 พิกเซล (ไม่ให้ป้ายกองกันที่จุดโลก) */
function satClaim(x, y, hw, hh) {
  let j = 0;
  for (let i = 0; i < labelBoxes.length; i += 4) {
    if (j < labelDiscs.length && labelDiscs[j] === i) { j++; continue; }
    if (Math.abs(labelBoxes[i] - x) < hw + labelBoxes[i + 2] &&
        Math.abs(labelBoxes[i + 1] - y) < hh + labelBoxes[i + 3]) return false;
  }
  labelBoxes.push(x, y, hw, hh);
  return true;
}
function satBehindEarth(w, ox, oy, oz, E) {
  const dx = w.x - ox, dy = w.y - oy, dz = w.z - oz;
  const cx = E.x - ox, cy = E.y - oy, cz = E.z - oz;
  const t = (cx * dx + cy * dy + cz * dz) / (dx * dx + dy * dy + dz * dz);
  if (!(t > 0 && t < 1)) return false;
  const px = dx * t - cx, py = dy * t - cy, pz = dz * t - cz, R = EARTH_R * 0.995;
  return px * px + py * py + pz * pz < R * R;
}
function satLabels(W, H, fid, fovK, hideAll) {
  if (!satRecs.length) return;
  const E = REG.earth.world;
  // ตำแหน่งกล้องจริง (กม.) — applyCamera ทำงานไปแล้วในเฟรมนี้
  const ox = origin.x + camera.position.x * KMU, oy = origin.y + camera.position.y * KMU, oz = origin.z + camera.position.z * KMU;
  const dE = Math.max(1, Math.hypot(E.x - ox, E.y - oy, E.z - oz));
  const fRec = REG[fid] && REG[fid].sat ? REG[fid] : null;
  const one = (rec, isF) => {
    const node = rec.label;
    if (!node) return;
    if (hideAll || !S.labels || !rec.ok || (!S.sats && !isF)) { setNodeHidden(node, true); return; }
    toScene(rec.world, projV);
    const camDist = projV.distanceTo(camera.position);
    projV.project(camera);
    if (projV.z > 1 || projV.x < -1.25 || projV.x > 1.25 || projV.y < -1.25 || projV.y > 1.25) { setNodeHidden(node, true); return; }
    const sx = (projV.x * 0.5 + 0.5) * W, sy = (-projV.y * 0.5 + 0.5) * H;
    const rpx = rec.R / Math.max(1e-12, camDist) * fovK;
    const ly = sy - Math.max(9, rpx + 11);
    const hw = labelWidth(rec.def.nm[S.lang], 6.2) / 2 + 4;
    if (isF) labelBoxes.push(sx, ly, hw, 9);
    else if (Math.hypot(rec.rel.x, rec.rel.y, rec.rel.z) / dE * fovK < 30 ||
             satBehindEarth(rec.world, ox, oy, oz, E) || !satClaim(sx, ly, hw, 9)) { setNodeHidden(node, true); return; }
    setNodeHidden(node, false);
    posLabel(node, sx, ly);
    node.classList.toggle('on', isF);
    node.classList.toggle('dim', rec.approx && !isF);
    node.classList.toggle('hovered', rec.def.id === hoverId);
    const hideRing = rpx > 16;
    if (rec._ringHidden !== hideRing) { rec._ringHidden = hideRing; rec.labelRing.style.display = hideRing ? 'none' : ''; }
  };
  if (fRec) one(fRec, true);                       // ดวงที่เจาะจงจองที่ก่อน
  for (const rec of satRecs) if (rec !== fRec) one(rec, false);
}

/* กล้องตอนบินไปหาดาวเทียม: อยู่ด้านหลังเยื้องขึ้นบน มองไปทางที่ดาวเทียมบิน โลกจึงเป็นฉากหลัง */
function satCamGoal(rec) {
  if (!rec.ok) return;
  const r = rec.rel, v = rec.vel, rl = Math.hypot(r.x, r.y, r.z), vl = Math.hypot(v.x, v.y, v.z);
  if (!(rl > 0 && vl > 0)) return;
  const rx = r.x / rl, ry = r.y / rl, rz = r.z / rl, vx = v.x / vl, vy = v.y / vl, vz = v.z / vl;
  const nx = ry * vz - rz * vy, ny = rz * vx - rx * vz, nz = rx * vy - ry * vx;
  _cbV.set(0.45 * rx - 0.8 * vx + 0.4 * nx, 0.45 * ry - 0.8 * vy + 0.4 * ny, 0.45 * rz - 0.8 * vz + 0.4 * nz).normalize();
  trans.az0 = camState.az;
  trans.azGoal = Math.atan2(_cbV.dot(camB[1]), _cbV.dot(camB[0]));
  trans.elGoal = clampEl(Math.asin(Math.max(-1, Math.min(1, _cbV.dot(camB[2])))));
}

/* ── แผงข้อมูลของดาวเทียม ───────────────────────────────────────────── */
function satSunlit(rec) {
  const E = REG.earth.world, el = Math.max(1, Math.hypot(E.x, E.y, E.z));
  const sx = -E.x / el, sy = -E.y / el, sz = -E.z / el, p = rec.rel;
  const ps = p.x * sx + p.y * sy + p.z * sz;
  if (ps > 0) return true;
  return p.x * p.x + p.y * p.y + p.z * p.z - ps * ps > EARTH_R * EARTH_R;   // เงาโลกแบบทรงกระบอก
}
function satAgo(ms) {
  const t = L(), d = Math.abs(ms) / 86400000;
  return d < 1 ? `${nf(d * 24, 1)} ${t.hr}` : `${nf(d, 1)} ${t.day}`;
}
function satWhyText(rec) {
  const t = L();
  if (rec.why === 'load') return t.satWhyLoad;
  if (rec.why === 'nolib') return t.satWhyNoLib;
  if (rec.why === 'pre') return t.satWhyPre;
  if (rec.why === 'range') return t.satWhyRange.replace('{d}', `${nf(rec.deep ? 365 : 30)} ${t.day}`);
  if (rec.why === 'decay') return t.satWhyDecay;
  return t.satWhyNone;
}
function satOrbitType(rec) {
  const t = L(), sr = rec.satrec, e = sr.ecco, inc = sr.inclo / DEG;
  if (rec.per > 1400 && rec.per < 1500 && e < 0.01) return sr.a * SAT_RE - 42164 > 200 ? t.orbGrave : t.orbGEO;
  if (e > 0.25) return t.orbHEO;
  if (sr.alta * SAT_RE < 2000) return inc > 95 && inc < 102 ? t.orbSSO : t.orbLEO;
  return t.orbMEO;
}
function satPeriodText(min) {
  const t = L();
  return min < 120 ? `${nf(min, 1)}<u>${t.min}</u>` : `${nf(min / 60, 2)}<u>${t.hr}</u>`;
}

function renderSatInfo(rec) {
  const t = L(), def = rec.def, id = def.id, pane = $('#pane-info');
  pane.innerHTML = '';
  const head = el('div', 'sec');
  const hd = el('div', 'obj-head');
  const sw = el('div', 'obj-swatch');
  sw.style.setProperty('--glow', def.glow);
  const swImg = el('img');
  swImg.src = renderModelThumb(id) || def._discURL; swImg.alt = '';
  swImg.setAttribute('data-thumb-id', id);
  swImg.style.cssText = 'width:100%;height:100%;display:block;object-fit:contain';
  sw.appendChild(swImg);
  const ti = el('div', 'obj-title');
  ti.innerHTML = `<h2></h2><div class="kind"><em></em><span></span></div>`;
  ti.querySelector('h2').textContent = def.nm[S.lang];
  ti.querySelector('.kind em').style.background = def.glow;
  ti.querySelector('.kind span').textContent = SAT_GROUPS[def.grp].nm[S.lang];
  hd.append(sw, ti);
  head.appendChild(hd);
  appendDesc(head, def.desc[S.lang]);
  pane.appendChild(head);

  const live = el('div', 'sec');
  live.innerHTML = `<h3>${t.secLive}</h3><dl class="readout live" id="liveOut"></dl>`;
  pane.appendChild(live);

  const rows = [[t.satFull, def.full[S.lang]], [t.satOp, def.op[S.lang]],
    [t.launch, fmtDate(rec.launchMs)], [t.mass, fmtMass(def.mass)]];
  if (!def.spanEst) rows.push([t.craftSpan, `${nf(def.span, def.span < 10 ? 2 : 1)}<u>${t.metre}</u>`]);
  const sr = rec.satrec;
  if (sr) {
    rows.push([t.satOrbit, satOrbitType(rec)]);
    rows.push([t.satAlt, `${nf(sr.altp * SAT_RE, 0)}–${nf(sr.alta * SAT_RE, 0)}<u>${t.km}</u>`]);
    rows.push([t.period, satPeriodText(rec.per)]);
    rows.push([t.satInc, `${nf(sr.inclo / DEG, 2)}<u>${t.deg}</u>`]);
  }
  rows.push([t.satNorad, String(def.norad)]);
  if (sr) rows.push([t.satTle, `${fmtDate(rec.ep)}<u>${rec.src === 'live' ? t.satSrcLive : t.satSrcBaked}</u>`]);
  rows.push([t.model, rec.usingGltf ? t.modelNasa : t.satModelMade]);
  const phys = el('div', 'sec');
  phys.innerHTML = `<h3>${t.secPhys}</h3><dl class="readout">` +
    rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('') + `</dl>`;
  if (def.origin) {
    const note = el('div', 'note');
    note.innerHTML = `<span></span><p></p>`;
    note.querySelector('span').textContent = t.origin;
    note.querySelector('p').textContent = def.origin[S.lang];
    phys.appendChild(note);
  }
  pane.appendChild(phys);
  updateLive();
}

/* ค่าตามเวลาที่แสดง (เรียกทุก 0.25 วินาที) */
function satLive(box, rec) {
  const t = L(), out = [];
  if (!rec.ok) out.push([t.status, satWhyText(rec)]);
  else {
    let g = null;
    try { g = SAT.lib.eciToGeodetic(rec.teme, SAT.lib.gstime(new Date(S.time))); } catch (e) { g = null; }
    if (g && isFinite(g.height)) {
      out.push([t.satAltNow, `${nf(g.height, 0)}<u>${t.km}</u>`]);
      const la = g.latitude / DEG, lo = norm180(g.longitude / DEG);
      out.push([t.satSub, `${nf(Math.abs(la), 2)}° ${la >= 0 ? t.satN : t.satS} · ${nf(Math.abs(lo), 2)}° ${lo >= 0 ? t.satE : t.satW}`]);
    }
    const v = rec.vel;
    out.push([t.speed, `${nf(Math.hypot(v.x, v.y, v.z), 2)}<u>${t.kms}</u>`]);
    out.push([t.satLight, satSunlit(rec) ? t.satSunlit : t.satShadow]);
    out.push([t.satAcc, (rec.approx ? t.satAccApprox : t.satAccGood).replace('{d}', satAgo(S.time - rec.ep))]);
  }
  const html = out.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  if (html !== box._lastHtml) { box.innerHTML = html; box._lastHtml = html; }
}

/* ── ฝูงสตาร์ลิงก์: จุดละหนึ่งดวง ────────────────────────────────────────
   หมื่นกว่าดวงคิดด้วย SGP4 เต็มทุกเฟรมไม่ไหว จึงคิดแบบย่อเอง: วงโคจรวงกลม + การส่ายของวงโคจร
   จากโลกป่อง (J2, J4) + แรงต้านอากาศชุดเดียวกับ SGP4 (B*) — สตาร์ลิงก์โคจรเกือบเป็นวงกลม
   (e ≈ 0.0001–0.0003) การตัดความรีทิ้งจึงคลาดแค่ระดับกิโลเมตร
   ตรวจกับ SGP4 เต็มครบทุกดวงแล้ว: คลาดกลาง ๆ 10–13 กม. · 99% ไม่เกิน 28 กม. ภายใน ±14 วันจากวันที่ของข้อมูล
   (ที่คลาดมากกว่านั้นมีราว 40 ดวง คือดวงที่ลดระดับต่ำกว่า ~300 กม. กำลังจะตกกลับสู่บรรยากาศ)
   ข้อมูลต่อดวง 6 ค่า (ดู /api/tle): [นาทีจาก ref, ความเอียง, โหนดขึ้น, ω+M, การเคลื่อนที่เฉลี่ย, B*] */
const SL_XKE = 60 / Math.sqrt(6378.135 * 6378.135 * 6378.135 / 398600.8), SL_J2 = 0.001082616, SL_J4 = -0.00000165597, SL_RE = 6378.135;
const SL = { pts: null, n: 0, D: null, K: null, ref: 0, tLo: 0, tHi: 0, p: null, lastMs: NaN, src: '', retried: false };

/* สัมประสิทธิ์ต่อดวง (คิดครั้งเดียวตอนโหลด) → K[o … o+11] — ตัดจาก sgp4init ของ Vallado เหลือเฉพาะ e = 0 */
function slInit(inc, nk, bstar, K, o) {
  const cosio = Math.cos(inc), c2 = cosio * cosio, c4 = c2 * c2;
  const ak = Math.pow(SL_XKE / nk, 2 / 3), d1 = 0.75 * SL_J2 * (3 * c2 - 1);
  let del = d1 / (ak * ak);
  const adel = ak * (1 - del * del - del * (1 / 3 + 134 * del * del / 81));
  del = d1 / (adel * adel);
  const no = nk / (1 + del), ao = Math.pow(SL_XKE / no, 2 / 3), pinvsq = 1 / (ao * ao);
  const con41 = 3 * c2 - 1, con42 = 1 - 5 * c2;
  const t1 = 1.5 * SL_J2 * pinvsq * no, t2 = 0.5 * t1 * SL_J2 * pinvsq, t3 = -0.46875 * SL_J4 * pinvsq * pinvsq * no;
  const mdot = no + 0.5 * t1 * con41 + 0.0625 * t2 * (13 - 78 * c2 + 137 * c4);
  const argpdot = -0.5 * t1 * con42 + 0.0625 * t2 * (7 - 114 * c2 + 395 * c4) + t3 * (3 - 36 * c2 + 49 * c4);
  const xhdot1 = -t1 * cosio, nodedot = xhdot1 + (0.5 * t2 * (4 - 19 * c2) + 2 * t3 * (3 - 7 * c2)) * cosio;
  let sfour = 78 / SL_RE + 1, qz = Math.pow((120 - 78) / SL_RE, 4);
  const perige = (ao - 1) * SL_RE;
  if (perige < 156) {
    let s = perige - 78;
    if (perige < 98) s = 20;
    qz = Math.pow((120 - s) / SL_RE, 4); sfour = s / SL_RE + 1;
  }
  const tsi = 1 / (ao - sfour), coef1 = qz * Math.pow(tsi, 4);
  const cc1 = bstar * coef1 * no * (ao + 0.375 * SL_J2 * tsi * con41 * 8), nodecf = 3.5 * xhdot1 * cc1;
  let d2 = 0, d3 = 0, d4 = 0, t3cof = 0, t4cof = 0, t5cof = 0;
  if (ao >= 220 / SL_RE + 1) {
    const c1s = cc1 * cc1;
    d2 = 4 * ao * tsi * c1s;
    const tp = d2 * tsi * cc1 / 3;
    d3 = (17 * ao + sfour) * tp;
    d4 = 0.5 * tp * ao * tsi * (221 * ao + 31 * sfour) * cc1;
    t3cof = d2 + 2 * c1s;
    t4cof = 0.25 * (3 * d3 + cc1 * (12 * d2 + 10 * c1s));
    t5cof = 0.2 * (3 * d4 + 12 * cc1 * d3 + 6 * d2 * d2 + 15 * c1s * (2 * d2 + c1s));
  }
  K[o] = no; K[o + 1] = ao; K[o + 2] = mdot + argpdot; K[o + 3] = nodedot; K[o + 4] = cc1; K[o + 5] = nodecf;
  K[o + 6] = d2; K[o + 7] = d3; K[o + 8] = d4; K[o + 9] = t3cof; K[o + 10] = t4cof; K[o + 11] = t5cof;
}

/* ใส่ฉากตั้งแต่ตอนสร้าง (ว่างไว้) ให้เชเดอร์ของจุดถูกคอมไพล์พร้อมฉากอื่น ไม่ไปกระตุกตอนเปิดชั้น */
function slBuild() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3), 3));
  SL.pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
  SL.pts.frustumCulled = false;
  SL.pts.visible = false;
  scene.add(SL.pts);
}

function starlinkEnsure() {
  if (SL.p) return SL.p;
  const t = L();
  toast(t.slLoading);
  return (SL.p = satFetchJSON(SAT_API + '/api/tle?set=starlink', SAT_LIVE_MS)
    .then(j => (j && j.d && j.n > 0) ? Object.assign(j, { src: 'live' })
      : (slRetryLive(), addScript('starlink.js').then(() => (window.STARLINK ? Object.assign(window.STARLINK, { src: 'baked' }) : null))))
    .then(j => {
      if (!j) { SL.p = null; toast(L().slFail); return false; }
      slLoad(j);
      toast(L().slLoaded.replace('{n}', nf(SL.n)).replace('{d}', fmtDate(SL.ref + (SL.tLo + SL.tHi) / 2 * 60000)));
      return true;
    }));
}

/* ชุดสดของสตาร์ลิงก์ไม่มา: แสดงชุดที่ฝังไว้ไปก่อน แล้วลองใหม่อีกครั้งเดียว ได้เมื่อไรก็สลับเป็นชุดสด */
function slRetryLive() {
  if (SL.retried) return;
  SL.retried = true;
  setTimeout(() => {
    satFetchJSON(SAT_API + '/api/tle?set=starlink', SAT_LIVE_MS).then(j => {
      if (!j || !j.d || !(j.n > 0)) return;
      slLoad(Object.assign(j, { src: 'live' }));
      SL.p = Promise.resolve(true);
    });
  }, SAT_RETRY_MS);
}

function slLoad(j) {
  const bin = atob(j.d), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const f = j.f || 6, n = Math.min(j.n, Math.floor(u8.length / 4 / f));
  const raw = new Float32Array(u8.buffer, 0, n * f);
  const D = new Float32Array(n * 6), K = new Float64Array(n * 12);
  let lo = Infinity, hi = -Infinity, m = 0;
  for (let i = 0; i < n; i++) {
    const s = i * f;
    if (!(raw[s + 4] > 0) || !isFinite(raw[s + 5])) continue;   // ข้อมูลเสีย
    for (let k = 0; k < 6; k++) D[m * 6 + k] = raw[s + k];
    slInit(raw[s + 1], raw[s + 4], raw[s + 5], K, m * 12);
    if (raw[s] < lo) lo = raw[s];
    if (raw[s] > hi) hi = raw[s];
    m++;
  }
  Object.assign(SL, { D, K, n: m, ref: +j.ref, tLo: lo, tHi: hi, src: j.src, lastMs: NaN });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m * 3), 3));
  SL.pts.geometry.dispose();
  SL.pts.geometry = geo;
}

/* ทุกเฟรมที่เปิดชั้นอยู่: ~10,000 ดวง ใช้เวลาราว 1 มิลลิวินาที · เวลาหยุดอยู่ก็ไม่คิดซ้ำ */
function slUpdate(far, dE) {
  const P = SL.pts;
  if (!P) return;
  const WIN = 14 * 1440, tNow = (S.time - SL.ref) / 60000;
  if (!S.starlink || !SL.n || far || dE > 3e6 || tNow < SL.tLo - WIN || tNow > SL.tHi + WIN) { P.visible = false; return; }
  const E = REG.earth.world;
  P.visible = true;
  toScene(E, P.position);
  if (S.time === SL.lastMs) return;
  SL.lastMs = S.time;
  const m = satMatrix(S.time), D = SL.D, K = SL.K;
  const pos = P.geometry.attributes.position, col = P.geometry.attributes.color, pa = pos.array, ca = col.array;
  const el0 = Math.max(1, Math.hypot(E.x, E.y, E.z)), sx = -E.x / el0, sy = -E.y / el0, sz = -E.z / el0;
  const R2 = EARTH_R * EARTH_R, LOW = (SL_RE + 100) * (SL_RE + 100);
  for (let i = 0; i < SL.n; i++) {
    const o6 = i * 6, o = i * 12, i3 = i * 3;
    const t = tNow - D[o6];
    let x = 0, y = 0, z = 0;
    if (t > -WIN && t < WIN) {
      const t2 = t * t, t3 = t2 * t, t4 = t3 * t, cc1 = K[o + 4];
      const tempa = 1 - cc1 * t - K[o + 6] * t2 - K[o + 7] * t3 - K[o + 8] * t4;
      const u = D[o6 + 3] + K[o + 2] * t + K[o] * (1.5 * cc1 * t2 + K[o + 9] * t3 + t4 * (K[o + 10] + t * K[o + 11]));
      const W = D[o6 + 2] + K[o + 3] * t + K[o + 5] * t2, r = K[o + 1] * tempa * tempa * SL_RE;
      if (tempa > 0 && r * r > LOW) {
        const inc = D[o6 + 1], cu = Math.cos(u), su = Math.sin(u), cW = Math.cos(W), sW = Math.sin(W);
        const ci = Math.cos(inc), si = Math.sin(inc);
        const a = r * (cW * cu - sW * su * ci), b = r * (sW * cu + cW * su * ci), c = r * su * si;
        x = m[0] * a + m[1] * b + m[2] * c;
        y = m[3] * a + m[4] * b + m[5] * c;
        z = m[6] * a + m[7] * b + m[8] * c;
      }
    }
    pa[i3] = x / KMU; pa[i3 + 1] = y / KMU; pa[i3 + 2] = z / KMU;
    const ps = x * sx + y * sy + z * sz;
    const lit = ps > 0 || x * x + y * y + z * z - ps * ps > R2;
    ca[i3] = lit ? 0.8 : 0.2; ca[i3 + 1] = lit ? 0.88 : 0.25; ca[i3 + 2] = lit ? 1 : 0.34;
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
}
/* ══ กล้อง ═══════════════════════════════════════════════════════════ */
function focusRadius(id) {
  if (!REG[id] || !REG[id].def) return 1;
  const r = REG[id].def.radius || (REG[id].def.span ? REG[id].def.span / 2000 : 1);
  return r * (S.enlarge && id !== 'sun' && !REG[id].far ? 25 : 1);
}
function defaultDist(id) {
  const rec = REG[id];
  if (rec && rec.goto) return rec.def.viewDist;
  if (kerrBh(id)) return rec.def.rs * 22;          // หลุมดำเคอร์: ยืนห่าง ~44 M (มีจาน = จานเต็มจอเกือบทั้งหมด แบบในหนัง)
  if (rec && (rec.craft || rec.far)) return rec.def.span * 1.6e-3;   // ขนาดตัวยาน (เมตร) → กิโลเมตร × 1.6
  return focusRadius(id) * (id === 'sun' ? 9 : 6.2);
}

function setFocus(id, instant) {
  zoomAnim.on = false;                               // การบินไปหาเป้าคุมระยะเอง
  starSel = -1; exoSel = -1; deepSel = -1;
  if (REG[id] && REG[id].craft) requestCraftModel(id);
  if (REG[id] && REG[id].sat) satEnsure();                // ตัวคำนวณวงโคจร (โหลดครั้งแรก)
  requestBodyHD(id, true);                                // ภาพดาวเทียม 2K จริงของดาวและบริวาร
  requestShapeModel(id);                               // รูปทรงจริงของวัตถุจิ๋ว
  if (REG[id] && REG[id].far) requestFarModel(id);      // โมเดลจริงโหลดตอนนี้
  if (id === S.focus && !trans.on) {
    const dd = defaultDist(id);
    if (instant || lessMotion()) camState.dist = dd;
    else zoomToDist(dd);
    return;
  }
  if (instant) {
    S.focus = id; camState.dist = defaultDist(id); trans.on = false;
  } else {
    trans.from = trans.on ? trans.to : S.focus;
    trans.to = id; trans.t = 0; trans.on = true;
    trans.d0 = camState.dist;
    trans.d1 = defaultDist(id);
    const sep = dist(worldOf(trans.from), worldOf(id));
    trans.dur = Math.min(2.6, 0.9 + Math.log10(1 + sep / 1e6) * 0.42);
    trans.peak = 0;
    if (sep > 0.5 * LY) {
      trans.peak = Math.max(sep * 0.55, trans.d0, trans.d1);
      trans.dur = Math.min(6, 3 + Math.log10(1 + sep / LY) * 0.5);
    }
    // บินไปหาหลุมดำที่มีจาน: ระหว่างทางค่อย ๆ ลดมุมลงมาใกล้ระนาบจาน ไปถึงก็เห็นจานม้วนข้ามหัว
    syncCamBasis();
    trans.el0 = camState.el;
    trans.elGoal = kerrBh(id) ? BH_SIDE_EL : null;
    trans.azGoal = null;
    if (REG[id] && REG[id].sat) satCamGoal(REG[id]);     // ดาวเทียม: กล้องไปอยู่ด้านหลังเยื้องบน เห็นโลกเป็นฉากหลัง
  }
  syncCrumb();
  renderInfo();
}

/* ── กรอบของมุมกล้อง ─────────────────────────────────────────────────
   ปกติ az/el วัดในพิกัดสุริยวิถี (z ชี้ขั้วเหนือของสุริยวิถี)
   แต่เมื่อโฟกัสหลุมดำเคอร์ (ทั้ง 7 ดวง) az/el จะวัดรอบแกนหมุนของหลุมดำแทน
   ลากซ้าย–ขวาจึงเดินวนรอบจาน ลากขึ้น–ลงคือก้ม/เงยจากระนาบจาน และจานวางแนวนอนบนจอเสมอ
   (ถ้าใช้กรอบสุริยวิถี มุมข้างจานของ M87* อยู่แถวขั้วสุริยวิถีพอดี ซึ่ง el ถูกจำกัดไว้ ไปไม่ถึง) */
const CAM_E = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const camB = CAM_E.map(v => v.clone());
const camUp = new THREE.Vector3(0, 0, 1);
const _cbV = new THREE.Vector3();
const BH_SIDE_EL = 0.17;                          // มุมเงยจากระนาบจานตอนไปถึง (~10°)
let camBId = null;                                // null = ยังไม่เคยตั้งกรอบ (มุมจากลิงก์ใช้ได้เลย ไม่ต้องแปลง)
// หลุมดำเคอร์ทุกดวง (มีจานหรือไม่ก็ตาม — Gaia BH ใช้กล้องแบบเดียวกัน ตามที่ผู้ใช้ขอ 2026-09-17)
function kerrBh(id) {
  const r = REG[id];
  return r && r.far && r.def.kerr ? r.def : null;
}
const clampEl = e => Math.max(-1.5, Math.min(1.5, e));
/* เปลี่ยนกรอบตามเป้าปัจจุบัน โดยกล้องยังอยู่ที่เดิม (แปลง az/el จากกรอบเก่าเป็นกรอบใหม่) */
function syncCamBasis() {
  const id = trans.on ? trans.to : S.focus;
  const bh = kerrBh(id);
  const key = bh ? id : '';
  if (key === camBId) return;
  const nb = bh ? [bh._ax, bh._ay, bh._axis] : CAM_E;
  if (camBId !== null) {
    camDirOut(_cbV);
    camState.az = Math.atan2(_cbV.dot(nb[1]), _cbV.dot(nb[0]));
    camState.el = clampEl(Math.asin(Math.max(-1, Math.min(1, _cbV.dot(nb[2])))));
  } else {
    camUp.copy(nb[2]);
  }
  camB.forEach((v, i) => v.copy(nb[i]));
  camBId = key;
}
/* ทิศจากเป้าไปหากล้อง (เวกเตอร์หนึ่งหน่วย พิกัดสุริยวิถี) */
function camDirOut(out) {
  const ce = Math.cos(camState.el);
  return out.set(0, 0, 0)
    .addScaledVector(camB[0], ce * Math.cos(camState.az))
    .addScaledVector(camB[1], ce * Math.sin(camState.az))
    .addScaledVector(camB[2], Math.sin(camState.el));
}
/* วางกล้องไว้ทางทิศ (x, y, z) ของเป้า — ทิศในพิกัดสุริยวิถี แปลงเข้ากรอบปัจจุบันให้เอง
   smooth = true → หมุนไหลนุ่มด้วย camMoveTo แทนการดีดมุมทันที */
function camAnglesForDir(x, y, z) {
  _cbV.set(x, y, z).normalize();
  return {
    az: Math.atan2(_cbV.dot(camB[1]), _cbV.dot(camB[0])),
    el: clampEl(Math.asin(Math.max(-1, Math.min(1, _cbV.dot(camB[2])))))
  };
}
function setCamDir(x, y, z, smooth, targetDist) {
  const { az, el } = camAnglesForDir(x, y, z);
  const d = targetDist != null ? targetDist : camState.dist;
  if (smooth && !trans.on && !lessMotion()) {
    camMoveTo(d, az, el);
  } else {
    camState.az = az;
    camState.el = el;
    if (targetDist != null) camState.dist = d;
  }
}

const camDir = new THREE.Vector3();
let railShift = 0, _lastOffX = -1;
function applyCamOffset(cam, W, H, offX) {
  if (offX > 0.25) cam.setViewOffset(W, H, -offX, 0, W, H);
  else if (cam.view && cam.view.enabled) cam.clearViewOffset();
}
function applyCamera(dt) {
  const d = Math.max(1e-9, camState.dist / KMU);   // 1e-9 หน่วย = 1 มิลลิเมตร
  syncCamBasis();
  camera.position.copy(camDirOut(_cbV)).multiplyScalar(d);
  camera.near = Math.max(1e-9, d * 2e-4);      // 1e-9 หน่วย ≈ 1 มิลลิเมตร
  camera.far = Math.max(1e7, d * 1e6);
  // เลื่อนกึ่งกลางฉากไปทางขวาเล็กน้อยเมื่อแผงซ้ายเปิดบนจอคอม (ยกเว้นหลุมดำเคอร์ที่ใช้ raymarch เต็มจอ)
  const W = innerWidth, H = innerHeight;
  const railEl = $('#rail');
  const wantShift = (W > 900 && railEl && !railEl.classList.contains('closed') &&
    !document.body.classList.contains('zen') && !kerrBh(trans.on ? trans.to : S.focus)) ? 1 : 0;
  const sa = (dt > 0 && !lessMotion()) ? (1 - Math.exp(-dt / 0.14)) : 1;
  railShift += (wantShift - railShift) * sa;
  if (Math.abs(wantShift - railShift) < 0.002) railShift = wantShift;
  const offX = Math.round(railShift * Math.min(148, W * 0.115) * 4) * 0.25;
  const offChanged = Math.abs(offX - _lastOffX) > 0.05;
  if (offChanged) {
    _lastOffX = offX;
    applyCamOffset(camera, W, H, offX);
    applyCamOffset(skyCam, W, H, offX);
    applyCamOffset(galCam, W, H, offX);
    applyCamOffset(starCam, W, H, offX);
    applyCamOffset(deepCam, W, H, offX);
  }
  camera.updateProjectionMatrix();
  // ทิศ "บน" ของจอค่อย ๆ หมุนตามกรอบใหม่แบบไม่ขึ้นกับ FPS (60Hz/120Hz/144Hz ลื่นเท่ากัน)
  if (camUp.dot(camB[2]) < -0.98) camUp.add(camB[0]);
  const upAlpha = dt > 0 ? 1 - Math.exp(-dt / 0.24) : 1;
  camUp.lerp(camB[2], upAlpha).normalize();
  if (camUp.distanceToSquared(camB[2]) < 1e-8) camUp.copy(camB[2]);
  camera.up.copy(camUp);
  camera.lookAt(0, 0, 0);
  skyCam.quaternion.copy(camera.quaternion);

  // กล้องของฉากกาแล็กซี: ทิศเดียวกัน แต่ยืนอยู่ที่ตำแหน่งดวงอาทิตย์ในกาแล็กซี
  const dg = (camState.dist / LY) * GAL_U;
  // ตำแหน่งจริงของกล้องเทียบดวงอาทิตย์ (ปีแสง) — ไปดูหลุมดำใจกลางกาแล็กซี กล้องในฉากนี้ก็ต้องตามไปอยู่ตรงนั้นด้วย
  starCameraPos(camDir);
  galCam.position.copy(galSunPos).addScaledVector(camDir, GAL_U);
  galCam.quaternion.copy(camera.quaternion);
  galCam.near = Math.max(0.004, dg * 0.02);
  galCam.far = Math.max(2000, dg * 40);
  galCam.updateProjectionMatrix();
  updateStarCam();
  updateDeepCam();
}

function initControls() {
  const cv = $('#gl');
  // รวมทั้งลากหมุน (1 นิ้ว/เมาส์) และบีบซูม (2 นิ้ว) ไว้ใน Pointer Events ชุดเดียว — ลื่นและไม่กระโดดตอนวาง/ยกนิ้ว
  const ptrs = new Map();
  let drag = false, px = 0, py = 0, moved = 0, lastT = 0, pinch = 0, lastHoverCheck = 0;
  const pinchDist = () => {
    const it = ptrs.values();
    const a = it.next().value, b = it.next().value;
    return (a && b) ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  cv.addEventListener('pointerdown', e => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    camGlide.on = false;                          // แตะฉาก = หยุดไหลทันที เหมือนเอามือจับลูกโลกที่หมุนอยู่
    camMove.on = false; camMove.pend = null;      // ผู้ใช้จับกล้อง = คืนการควบคุมทันที ไม่ดึงมือกลับ
    glideSamples.length = 0;
    if (ptrs.size === 1) {
      drag = true; moved = 0; px = e.clientX; py = e.clientY; lastT = e.timeStamp; pinch = 0;
      camDrag.active = true; camDrag.tAz = camState.az; camDrag.tEl = camState.el;
      camDrag.vAz = 0; camDrag.vEl = 0;
    } else {
      drag = false; moved = 99; camDrag.active = false;
      pinch = ptrs.size === 2 ? pinchDist() : 0;  // นิ้วที่สองลง = เริ่มบีบซูม
    }
    cv.setPointerCapture(e.pointerId); cv.classList.add('dragging'); cv.classList.remove('hover');
  });
  cv.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) {
      // ชี้เมาส์บนฉาก (ไม่ได้ลาก) → ตรวจหาวัตถุใกล้เคอร์เซอร์แบบประหยัด (30Hz) เพื่อเปลี่ยนเมาส์และไฮไลต์วงโคจร
      if (e.pointerType !== 'touch' && e.timeStamp - lastHoverCheck > 32) {
        lastHoverCheck = e.timeStamp;
        const hid = hoverPickAt(e.clientX, e.clientY);
        if (hid !== hoverId) {
          hoverId = hid;
          cv.classList.toggle('hover', !!hid);
        }
      }
      return;
    }
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2) {
      const d = pinchDist();
      if (pinch > 2 && d > 2) zoomEaseBy(pinch / d);
      pinch = d;
      return;
    }
    if (!drag || ptrs.size !== 1) return;
    const dx = e.clientX - px, dy = e.clientY - py;
    px = e.clientX; py = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 3 && trans.on) {
      // ระหว่างบินไปหาเป้า: ผู้ใช้ลากหมุนดูรอบ ๆ ได้อย่างอิสระโดยไม่โดนมุมปลายทางเขียนทับ
      trans.azGoal = null; trans.elGoal = null;
    }
    const dAz = -dx * 0.0052, dElRaw = dy * 0.0052;
    if (lessMotion()) {
      const el0 = camState.el;
      camState.az += dAz;
      camState.el = clampEl(el0 + dElRaw);
      glideSample(e.timeStamp, e.timeStamp - lastT, dAz, camState.el - el0);
    } else {
      const el0 = camDrag.tEl;
      camDrag.tAz += dAz;
      camDrag.tEl = clampEl(el0 + dElRaw);
      glideSample(e.timeStamp, e.timeStamp - lastT, dAz, camDrag.tEl - el0);
    }
    lastT = e.timeStamp;
  });
  cv.addEventListener('pointerleave', () => {
    if (!ptrs.size) { hoverId = null; cv.classList.remove('hover'); }
  });
  const end = e => {
    if (!ptrs.has(e.pointerId)) return;
    const solo = ptrs.size === 1;
    ptrs.delete(e.pointerId);
    if (e.type === 'pointerup' && drag && solo) {
      camDrag.active = false;
      if (moved < 4) pickAt(e.clientX, e.clientY);
      else glideStart(e.timeStamp);               // ปล่อยระหว่างลาก = ฉากไหลต่อแล้วค่อย ๆ ช้าลง
    }
    if (ptrs.size === 2) {
      pinch = pinchDist();
      drag = false; camDrag.active = false;
    } else if (ptrs.size === 1) {                 // ยกนิ้วหนึ่งจากสองนิ้ว: นิ้วที่เหลือหมุนต่อได้โดยภาพไม่กระโดด
      const q = ptrs.values().next().value;
      drag = true; moved = 99; pinch = 0; px = q.x; py = q.y; lastT = e.timeStamp; glideSamples.length = 0;
      camDrag.active = true; camDrag.tAz = camState.az; camDrag.tEl = camState.el;
      camDrag.vAz = 0; camDrag.vEl = 0;
    } else if (!ptrs.size) {
      drag = false; pinch = 0; camDrag.active = false; cv.classList.remove('dragging');
    }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  // ผูก wheel บน #stage (คลุมทั้ง #gl และ #labels) เพื่อไม่ให้ป้ายชื่อที่ลอยผ่านเคอร์เซอร์มาบังการเลื่อนล้อซูม
  ($('#stage') || cv).addEventListener('wheel', e => {
    e.preventDefault();
    // ล้อเมาส์ปกติส่ง deltaY ทีละ ~100 พิกเซล · จำกัดเพดานไม่ให้สะบัด trackpad พุ่งข้ามหลาย AU
    const k = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1;
    const dy = Math.max(-260, Math.min(260, e.deltaY * k));
    zoomEaseBy(Math.exp(dy * 0.0018));
  }, { passive: false });
}

function hoverPickAt(cx, cy) {
  let best = null, bestD = 26;
  for (const rec of labelRecs) {
    const node = rec.label;
    if (!node || node.hidden) continue;
    const lx = node._lx, ly = node._ly;
    if (lx != null && ly != null && Math.hypot(lx - cx, ly - cy) < bestD) {
      bestD = Math.hypot(lx - cx, ly - cy); best = rec.def.id;
    }
    toScene(rec.world, projV).project(camera);
    if (projV.z > 1) continue;
    const x = (projV.x * 0.5 + 0.5) * innerWidth, y = (-projV.y * 0.5 + 0.5) * innerHeight;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestD) { bestD = d; best = rec.def.id; }
  }
  return best;
}

function zoomBy(f) {
  const minD = focusRadius(trans.on ? trans.to : S.focus) * 1.22;
  zoomAnim.on = false; viewWish = null; camMove.on = false;
  camState.dist = Math.max(minD, Math.min(MAX_DIST, camState.dist * f));
}

/* ── กล้องลื่นแบบ NASA Eyes ─────────────────────────────────────────────
   · ระหว่างลาก: เป้ามุม (camDrag.tAz/tEl) ถูกหน่วงด้วย τ = 0.042 วิ → ตัดอาการขั้นบันไดของเมาส์ 125Hz
   · หลังปล่อยมือ: ส่งต่อความเร็วเข้า camGlide (τ = 0.34 วิ) ให้ฉากไหลเนียนแล้วค่อย ๆ หยุด
   · ซูมด้วยล้อ/ปุ่ม +−/บีบนิ้ว: ตั้งระยะเป้าหมายในสเกลลอการิทึม แล้วไหลตามด้วย τ = 0.135 วิ
   · เครื่องที่ตั้ง "ลดการเคลื่อนไหว" → ตอบสนองตรงทันทีโดยไม่ไหลต่อ */
const DRAG_TAU = 0.042, GLIDE_TAU = 0.34, GLIDE_VMAX = 5.2, ZOOM_TAU = 0.135;
const camDrag = { active: false, tAz: 0, tEl: 0, vAz: 0, vEl: 0 };
const camGlide = { on: false, vAz: 0, vEl: 0, az: 0, el: 0 };    // az/el = ค่าที่เขียนไว้เฟรมก่อน ไว้จับว่ามีใครแทรก
const zoomEase = { on: false, goal: 0, last: 0 };                 // goal = ln(ระยะเป้าหมาย กม.)
const glideSamples = [];                                          // [เวลา ms, ห่างจากครั้งก่อน ms, Δaz, Δel] ต่อกันเป็นแถวเดียว
const lessMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

function glideSample(t, dt, dAz, dEl) {
  glideSamples.push(t, dt, dAz, dEl);
  if (glideSamples.length > 96) glideSamples.splice(0, glideSamples.length - 96);
}
function glideStart(tUp) {
  // ความเร็วเฉลี่ยช่วง 90 ms สุดท้ายก่อนปล่อย ผสานกับความเร็วจริงของตัวหน่วงตอนปล่อย
  let sAz = 0, sEl = 0, sT = 0, lastT = -Infinity;
  for (let i = 0; i < glideSamples.length; i += 4) {
    if (tUp - glideSamples[i] > 90) continue;
    sT += glideSamples[i + 1]; sAz += glideSamples[i + 2]; sEl += glideSamples[i + 3];
    lastT = glideSamples[i];
  }
  glideSamples.length = 0;
  if (lessMotion() || tUp - lastT > 65 || !(sT > 0)) return;
  const k = 1000 / Math.max(sT, 16);
  let vAz = sAz * k * 0.65 + camDrag.vAz * 0.35;
  let vEl = sEl * k * 0.65 + camDrag.vEl * 0.35;
  const v = Math.hypot(vAz, vEl);
  if (v < 0.04) return;
  if (v > GLIDE_VMAX) { vAz *= GLIDE_VMAX / v; vEl *= GLIDE_VMAX / v; }
  Object.assign(camGlide, { on: true, vAz, vEl, az: camState.az, el: camState.el });
}
function zoomEaseBy(f) {
  if (lessMotion()) { zoomBy(f); return; }
  const targetId = trans.on ? trans.to : S.focus;
  const minD = focusRadius(targetId) * 1.22;
  // ระหว่างบินไปหาเป้า: ปรับระยะปลายทาง (trans.d1) ให้ตอบสนองล้อเมาส์ทันที แทนการโดนเขียนทับ
  if (trans.on) {
    trans.d1 = Math.max(minD, Math.min(MAX_DIST, trans.d1 * f));
    if (trans.t > 0.78) {
      S.focus = trans.to; trans.on = false; syncCrumb();
      zoomEase.goal = Math.log(trans.d1); zoomEase.on = true; zoomEase.last = camState.dist;
    }
    return;
  }
  zoomAnim.on = false; viewWish = null; camMove.on = false;
  const from = zoomEase.on ? zoomEase.goal : Math.log(camState.dist);
  zoomEase.goal = Math.max(Math.log(minD), Math.min(Math.log(MAX_DIST), from + Math.log(f)));
  if (!zoomEase.on) { zoomEase.on = true; zoomEase.last = camState.dist; }
}
function updateCamGlide(dt) {
  if (camDrag.active && !lessMotion() && dt > 0) {
    const a = 1 - Math.exp(-dt / DRAG_TAU);
    const dAz = (camDrag.tAz - camState.az) * a;
    const dEl = (camDrag.tEl - camState.el) * a;
    camState.az += dAz;
    camState.el = clampEl(camState.el + dEl);
    camDrag.vAz = dAz / dt;
    camDrag.vEl = dEl / dt;
  }
  if (camGlide.on) {
    if (camDrag.active || trans.on || camState.az !== camGlide.az || camState.el !== camGlide.el) camGlide.on = false;
    else {
      const k = Math.exp(-dt / GLIDE_TAU), s = GLIDE_TAU * (1 - k);   // ไหลในเฟรมนี้ = ∫ v·e^(−t/τ) ช่วง dt
      const el = camState.el + camGlide.vEl * s;
      camState.az += camGlide.vAz * s;
      camState.el = clampEl(el);
      if (camState.el !== el) camGlide.vEl = 0;           // ชนขีดก้ม/เงยสุดแล้ว ไม่ไหลต่อในแนวตั้ง
      camGlide.vAz *= k; camGlide.vEl *= k;
      camGlide.az = camState.az; camGlide.el = camState.el;
      if (Math.abs(camGlide.vAz) + Math.abs(camGlide.vEl) < 0.003) camGlide.on = false;
    }
  }
  if (zoomEase.on) {
    if (trans.on || zoomAnim.on || camState.dist !== zoomEase.last) zoomEase.on = false;
    else {
      const l = Math.log(camState.dist);
      let nl = l + (zoomEase.goal - l) * (1 - Math.exp(-dt / ZOOM_TAU));
      if (Math.abs(zoomEase.goal - nl) < 2e-4) { nl = zoomEase.goal; zoomEase.on = false; }
      camState.dist = Math.exp(nl);
      zoomEase.last = camState.dist;
    }
  }
}

/* ── พาไปดูสิ่งที่ไม่ใช่เป้าโฟกัส ────────────────────────────────────────
   ระบบดาวเคราะห์นอกระบบกับกาแล็กซีไม่มีทะเบียนใน REG จึงใช้ setFocus() บินไปไม่ได้
   ของสองอย่างนี้โผล่เฉพาะเมื่อกล้องอยู่ในมาตราส่วนที่ถูก — กาแล็กซีเริ่มเห็นตอนกล้อง
   ออกพ้นห้าหมื่นปีแสง ถ้ายืนอยู่ในระบบสุริยะแล้วกดเลือกจากช่องค้นหา จอจึงไม่มีอะไรขึ้นเลย
   ตรงนี้เลยค่อย ๆ เลื่อน "ระยะกล้อง" ไปยังช่วงที่มองเห็นวัตถุนั้น โดยไม่ย้ายเป้าโฟกัส   */
const zoomAnim = { on: false, d0: 1, d1: 1, t: 0, dur: 1 };
let viewWish = null;                                   // เป้าที่ขอไปดูไว้ ระหว่างกล้องยังบินกลับ

function zoomToDist(d) {
  const minD = focusRadius(trans.on ? trans.to : S.focus) * 1.22;
  d = Math.max(minD, Math.min(MAX_DIST, d));
  const gap = Math.abs(log10(d / camState.dist));
  if (gap < 0.05) { zoomAnim.on = false; return; }     // อยู่ในระยะนั้นอยู่แล้ว
  zoomAnim.d0 = camState.dist; zoomAnim.d1 = d; zoomAnim.t = 0;
  zoomAnim.dur = Math.min(2.8, 0.75 + gap * 0.3);
  zoomAnim.on = true;
}

function updateZoomAnim(dt) {
  if (!zoomAnim.on) return;
  if (trans.on) { zoomAnim.on = false; return; }       // กำลังบินไปหาเป้า ระยะถูกคุมอยู่แล้ว
  zoomAnim.t = Math.min(1, zoomAnim.t + dt / zoomAnim.dur);
  const t = zoomAnim.t;
  const e = t < 0.5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const l0 = Math.log(zoomAnim.d0), l1 = Math.log(zoomAnim.d1);
  camState.dist = Math.exp(l0 + (l1 - l0) * e);
  if (t >= 1) zoomAnim.on = false;
}

/* กล้องยังบินกลับมาที่ดวงอาทิตย์อยู่ — หันหน้าตามเป้าไปเรื่อย ๆ แล้วค่อยถอยออกตอนถึง */
function updateViewWish() {
  if (!viewWish) return;
  if (viewWish.kind === "exo") aimAtExo(viewWish.i);
  else aimAtDeep(deepSprites[viewWish.i].o);
  if (trans.on) return;
  zoomToDist(viewWish.dist);
  viewWish = null;
}

const EXO_VIEW = 0.3 * LY;                             // พ้นวงโคจรดาวเคราะห์ออกมา แต่ดาวฤกษ์ยังสว่างเต็มที่
const EXO_BAND = [3000 * AU, 60 * LY];                 // อยู่ในช่วงนี้ = เห็นอยู่แล้ว ไม่ต้องขยับกล้อง
const eyeMly = () => Math.max(camState.dist / LY, eyeLy()) / MLY;
/* เป้าโฟกัสอยู่นอกย่านดวงอาทิตย์หรือเปล่า (หลุมดำใจกลางกาแล็กซี · M87*) — วัดจากตัวเป้า
   ไม่ใช่ระยะซูม เพราะซูมออกไกลแค่ไหนก็ยังโคจรรอบดวงอาทิตย์อยู่ */
const focusLy = () => Math.hypot(origin.x, origin.y, origin.z) / LY;

/* ถอยออกไปเท่าไรก็ยิ่ง "ห่าง" กาแล็กซีเป้าหมาย (กล้องโคจรรอบดวงอาทิตย์ ไม่ได้บินเข้าหามัน)
   จึงถอยแค่พอให้ฉากกาแล็กซีสว่างเต็ม ไม่ถอยตามระยะจริงของมัน */
/* มุมที่ต้องเบนออกจากกึ่งกลาง: รัศมีทางช้างเผือกบนจอ + รัศมีเป้า + เผื่ออีกสององศา */
function deepAimOffset(g, distKm) {
  const d = distKm / LY / MLY, D = Math.max(0.02, g.mly || 1);
  const home = deepSprites[0] && deepSprites[0].o.home ? (deepSprites[0].o.dly || 1e5) / MLY / 2 : 0.053;
  const half = ((g.dly || 3000) / MLY) / 2;
  // มุมที่อยากให้เห็นบนจอ = รัศมีทางช้างเผือก + รัศมีเป้า + เผื่ออีกสององศา (ไม่เกิน 13°)
  const want = Math.min(0.22, Math.atan(home / d) + Math.atan(half / (d + D)) + 0.035);
  // หมุนกล้องไป δ ภาพเป้าเลื่อนแค่ D/(d+D) ของ δ จึงต้องหมุนเกินไว้เท่านั้นเท่า
  return Math.min(0.35, want * (d + D) / D);
}

function deepViewDist(o) {
  // โครงสร้างขนาดใหญ่ต้องถอยออกไปไกลพอให้เส้นขอบโผล่ (ดู updateDeep) · กระจุกต้องพ้นระยะที่แผนที่จุดเริ่มชัด
  if (LSS_TYPES.has(o.t)) return (o.dly / MLY) * 0.7 * MLY * LY;
  if (o.t === 'cluster') return Math.min(300, Math.max(20, (o.mly || 1) * 0.25)) * MLY * LY;
  return Math.min(1.8, Math.max(0.35, (o.mly || 1) * 0.45)) * MLY * LY;
}

/* เลือกระบบดาวเคราะห์นอกระบบแล้วพาไปดู · opt.aim === false = คลิกจุดบนแผนที่ (ไม่ต้องหันกล้องซ้ำ) */
function viewExo(i, opt) {
  const o = opt || {};
  if (!S.exo || !S.stars) { S.exo = true; S.stars = true; renderView(); }   // ชั้นที่ปิดอยู่ = กดแล้วไม่มีอะไรขึ้น
  // ออกไปไกลถึงกาแล็กซีอื่นแล้ว ดาวฤกษ์ในแอตลาสไม่โผล่ ต้องบินกลับย่านดวงอาทิตย์ก่อน
  const away = focusLy() > 2;
  if (away) setFocus("sun");
  selectExo(i);
  if (away) {
    if (o.aim !== false) aimAtExo(i, false);
    viewWish = { kind: "exo", i: i, dist: EXO_VIEW };
    return;
  }
  const need = o.aim === false ? starFadeR < 0.25      // คลิกบนแผนที่: ขยับให้เฉพาะตอนจุดจางจนดูไม่ออก
                               : camState.dist < EXO_BAND[0] || camState.dist > EXO_BAND[1];
  if (o.aim !== false) {
    const h = EXO[i];
    const dx = h.x - starEye.x, dy = h.y - starEye.y, dz = h.z - starEye.z;
    const r = Math.hypot(dx, dy, dz) || 1;
    setCamDir(-dx / r, -dy / r, -dz / r, true, need ? EXO_VIEW : camState.dist);
  } else if (need) {
    zoomToDist(EXO_VIEW);
  }
}

/* เลือกกาแล็กซีแล้วพาไปดู — ไม่ต้องบินกลับ เพราะฉากไกลอิงตำแหน่งจริงของกล้อง */
function viewDeep(i, opt) {
  const o = opt || {}, g = deepSprites[i].o;
  if (!S.deep) { S.deep = true; renderView(); }
  selectDeep(i);
  if (focusLy() / MLY >= 0.2) {                        // จอดอยู่นอกกาแล็กซีแล้ว เห็นฉากไกลอยู่แล้ว
    if (o.aim !== false) aimAtDeep(g, true);
    return;
  }
  const cur = eyeMly();
  const d = deepViewDist(g), dm = d / LY / MLY;
  const big = dm > 2;                                  // กระจุก/โครงสร้างขนาดใหญ่ ต้องถอยไกลกว่ากาแล็กซีเดี่ยว
  const need = o.aim === false ? cur < (big ? dm * 0.5 : 0.5)
                               : cur < (big ? dm * 0.5 : 0.8) || cur > Math.max(4, (g.mly || 1) * 1.2, dm * 3);
  if (o.aim !== false) {
    const p = deepEye;
    const dx = g.x - p.x, dy = g.y - p.y, dz = g.z - p.z;
    const r = Math.hypot(dx, dy, dz) || 1;
    const ang = camAnglesForDir(-dx / r, -dy / r, -dz / r);
    if (need) {
      const off = deepAimOffset(g, d);                 // เบนให้พ้นวงทางช้างเผือก ไม่งั้นเป้าไปซ่อนอยู่ข้างหลัง
      ang.el = clampEl(ang.el + (ang.el > 0 ? -off : off));
      camMoveTo(d, ang.az, ang.el);
    } else {
      camMoveTo(camState.dist, ang.az, ang.el);
    }
  } else if (need) {
    zoomToDist(d);
  }
}

/* ── บินไปยืนข้างดาวดวงอื่น ────────────────────────────────────────────
   ดาวฤกษ์ · ระบบนอกระบบ · กาแล็กซี ไม่มีทะเบียนใน REG จึงสั่ง setFocus ไม่ได้
   ทำ "เป้าเสมือน" ไว้สองช่องแล้วสลับกันใช้ (setFocus ไม่ทำอะไรถ้าเป้าซ้ำของเดิม
   และของเดิมต้องคงตำแหน่งไว้จนบินจบ) พอตั้งตำแหน่งจริงลงไปก็ได้ท่าบินของเอนจินมาฟรี   */
const GOTO_IDS = ['goto1', 'goto2'];
const isGoto = id => id === 'goto1' || id === 'goto2';
let gotoRef = null;                                    // { kind, i, home } ของที่ไปยืนอยู่

/* รัศมีดาวโดยประมาณจากความสว่างสัมบูรณ์ + ชนิดสเปกตรัม (L = 4πR²σT⁴ และแก้ค่าโบโลเมตริก)
   ใช้ตั้งขนาดดวงที่เห็นตอนไปถึงเท่านั้น ไม่ได้เอาไปแสดงเป็นตัวเลขที่ไหน
   เทียบของจริง: ซิริอุส 1.7 (จริง 1.71) · อาร์คทูรัส 19 (จริง 25) · พร็อกซิมา 0.12 (จริง 0.15) */
const R_SUN = 696340;                                  // กม.
const SP_TEFF = { O: [42000, 30000], B: [30000, 10000], A: [10000, 7300], F: [7300, 6000], G: [6000, 5300],
                  K: [5300, 3900], M: [3900, 2300], L: [2300, 1300], T: [1300, 600], Y: [600, 400],
                  D: [25000, 5000], C: [3600, 2600], S: [3600, 2600], W: [70000, 30000] };
const SP_BC = { O: [-4.4, -3.3], B: [-3.2, -0.9], A: [-0.3, -0.15], F: [-0.09, -0.16], G: [-0.18, -0.4],
                K: [-0.31, -1.0], M: [-1.4, -4.1], L: [-4.2, -5.5], T: [-5.5, -6.5], Y: [-6.5, -7],
                D: [-0.3, -0.6], C: [-2, -3.5], S: [-2, -3], W: [-4, -5] };
function spParts(sp, cls) {
  const m = /([OBAFGKMLTYDCSW])\s*(\d+(?:\.\d+)?)?/.exec(String(sp || '')) || [];
  const L = SP_TEFF[m[1]] ? m[1] : (SP_TEFF[cls] ? cls : 'G');
  return { L, sub: m[2] != null ? Math.max(0, Math.min(9.9, parseFloat(m[2]))) : 5 };
}
const spLerp = (tab, p) => tab[p.L][0] + (tab[p.L][1] - tab[p.L][0]) * (p.sub / 10);
function starRadiusKm(absMagV, sp, cls) {
  const p = spParts(sp, cls);
  const teff = spLerp(SP_TEFF, p);
  const lum = Math.pow(10, (4.74 - (absMagV + spLerp(SP_BC, p))) / 2.5);
  const r = Math.sqrt(Math.max(1e-12, lum)) * Math.pow(5772 / teff, 2);
  return Math.max(0.006, Math.min(1400, r)) * R_SUN;
}
const teffTint = t => SP_TINT[t > 30000 ? "O" : t > 10000 ? "B" : t > 7300 ? "A" : t > 6000 ? "F" : t > 5300 ? "G" : t > 3900 ? "K" : "M"];

/* ดวงดาวที่ไปถึงวาดเป็นแผ่นภาพหันเข้าหากล้อง — ดาวฤกษ์เป็นทรงกลมเรียบไม่มีลวดลาย
   แผ่นภาพจึงแยกไม่ออกจากทรงกลมจริง และไม่ต้องเพิ่มเชเดอร์ใหม่ (กันอาการกระตุกตอนวาดครั้งแรก) */
let gotoDisc = null, gotoHalo = null;
function gotoTextures() {
  if (gotoDisc) return;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.55, 'rgba(255,252,244,1)');
  gr.addColorStop(0.9, 'rgba(255,240,220,1)');          // ขอบหรี่ลงเล็กน้อยแบบ limb darkening
  gr.addColorStop(0.99, 'rgba(255,232,206,1)');
  gr.addColorStop(1, 'rgba(255,232,206,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 64, 0, Math.PI * 2); g.fill();
  gotoDisc = new THREE.CanvasTexture(c);
  gotoHalo = new THREE.CanvasTexture(glowTexture([[0, 'rgba(255,255,255,.8)'], [0.16, 'rgba(255,240,215,.4)'],
    [0.45, 'rgba(255,205,155,.1)'], [1, 'rgba(255,180,120,0)']], 128));
}

function makeGotoRec(id) {
  gotoTextures();
  const holder = new THREE.Group();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: gotoDisc, transparent: true, depthWrite: false, depthTest: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: gotoHalo, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  halo.renderOrder = 20; core.renderOrder = 21;
  core.frustumCulled = halo.frustumCulled = false;
  holder.add(halo, core);
  holder.visible = false;
  scene.add(holder);
  return {
    def: { id, nm: { th: '', en: '' }, kind: 'star', color: 0xffd9a0, glow: '#ffd9a0', radius: R_SUN, viewDist: R_SUN * 6.2, span: 0 },
    far: true, goto: true, show: false, holder, spin: holder, mesh: core, core, halo,
    R: R_SUN / KMU, world: { x: 0, y: 0, z: 0 }, parent: null, axis: new THREE.Vector3(0, 0, 1)
  };
}

function gotoPose(rec) {
  const on = rec.show && (S.focus === rec.def.id || (trans.on && trans.to === rec.def.id));
  rec.holder.visible = on;
  if (!on) return;
  const s = rec.def.radius / KMU;
  rec.core.scale.setScalar(s * 2);
  rec.halo.scale.setScalar(s * 9);
}

/* kind: s = ดาวฤกษ์ · x = ระบบดาวเคราะห์นอกระบบ · g = กาแล็กซี */
function flyTo(kind, i, opt) {
  const o = opt || {};
  const id = GOTO_IDS[S.focus === GOTO_IDS[0] ? 1 : 0];
  const rec = REG[id], def = rec.def;
  const home = isGoto(S.focus) ? ((gotoRef && gotoRef.home) || 'sun') : S.focus;
  let tint = 0xffd9a0;
  if (kind === 's') {
    const s = STARS[i];
    if (!S.stars) { S.stars = true; renderView(); }
    rec.world = { x: s.x * LY, y: s.y * LY, z: s.z * LY };
    def.radius = starRadiusKm(starAbsMag(s), s.sp, s.c);
    def.nm = { th: s.th || s.n, en: s.n };
    tint = SP_TINT[s.c] || 0xffd9a0;
    rec.show = true;
  } else if (kind === 'x') {
    const h = EXO[i];
    if (!S.exo || !S.stars) { S.exo = true; S.stars = true; renderView(); }
    rec.world = { x: h.x * LY, y: h.y * LY, z: h.z * LY };
    const lum = exoLum(h);
    def.radius = (h.sr != null ? h.sr
      : lum != null && h.teff ? Math.sqrt(lum) * Math.pow(5772 / h.teff, 2) : 1) * R_SUN;
    def.nm = { th: exoName(h), en: exoName(h) };
    tint = h.teff ? teffTint(h.teff) : 0xffd9a0;
    rec.show = true;
  } else {
    const g = deepSprites[i].o;
    if (!S.deep) { S.deep = true; renderView(); }
    rec.world = { x: g.x * MLY * LY, y: g.y * MLY * LY, z: g.z * MLY * LY };
    def.radius = ((g.dly || 3000) / 2) * LY;            // ยืนดูจากนอกตัวกาแล็กซี
    def.nm = { th: g.th, en: g.en };
    rec.show = false;                                   // ตัวกาแล็กซีวาดอยู่ในฉากไกลแล้ว
  }
  def.radius = Math.max(1, def.radius);
  def.viewDist = def.radius * (kind === 'g' ? 6.2 : 7);
  def.color = tint;
  def.glow = '#' + tint.toString(16).padStart(6, '0');
  rec.R = def.radius / KMU;
  rec.core.material.color.setHex(tint);
  rec.halo.material.color.setHex(tint);
  gotoRef = { kind, i, home };
  zoomAnim.on = false; viewWish = null;
  setFocus(id, !!o.instant);
  // setFocus ล้างสิ่งที่เลือกไว้ทิ้ง — เลือกใหม่ให้แผงข้อมูลกับป้ายชื่อรู้ว่ากำลังดูอะไร
  if (kind === 's') selectStar(i); else if (kind === 'x') selectExo(i); else selectDeep(i);
}

/* กลุ่มดาวไม่ใช่ "ที่" แต่เป็นรูปที่มองจากตรงนี้ — พาถอยออกไปพอให้เห็นเป็นโครงสามมิติแทน */
function flyToCons(i) {
  if (!S.figures || !S.stars) { S.figures = true; S.stars = true; renderView(); }
  const c = CONSTELLATIONS[i];
  const dx = c.x - starEye.x, dy = c.y - starEye.y, dz = c.z - starEye.z;
  const r = Math.hypot(dx, dy, dz) || 1;
  setCamDir(-dx / r, -dy / r, -dz / r, true, 45 * LY);
}

function goHome() {
  const back = (gotoRef && gotoRef.home) || 'sun';
  gotoRef = null;
  starSel = -1; exoSel = -1; deepSel = -1;
  setFocus(REG[back] && !isGoto(back) ? back : 'sun');
}

/* บันไดมาตราส่วน: ระยะกล้อง (กม.) ของแต่ละขั้น */
function ladderDist(k) {
  const id = trans.on ? trans.to : S.focus;
  switch (k) {
    case 0: return focusRadius(id) * 1.45;
    case 1: return defaultDist(id);
    case 2: return 34 * AU;
    case 3: return 120 * AU;
    case 4: return 90000 * AU;
    case 5: return 70 * LY;
    case 6: return 125000 * LY;
    case 7: return 12e6 * LY;          // กลุ่มท้องถิ่น
    case 8: return 700e6 * LY;         // กระจุกและกลุ่มกระจุกกาแล็กซี
    default: return 120000e6 * LY;     // เอกภพที่สังเกตได้ทั้งใบ
  }
}
function gotoScale(k) {
  const prevD = camState.dist;
  zoomAnim.on = false; viewWish = null;
  if (k >= 2 && S.focus !== 'sun' && !trans.on) setFocus('sun');
  const d = ladderDist(k);
  let targetAz = camState.az, targetEl = camState.el;
  if (k === 2 || k === 3) targetEl = Math.max(targetEl, 0.42);
  // ขั้นกาแล็กซี: หันกล้องไปทางขั้วเหนือของทางช้างเผือก จะได้เห็นแขนกังหันเต็มใบ
  if (k === 6) { targetAz = Math.PI; targetEl = 0.90; }
  if (k >= 7) targetEl = Math.max(targetEl, 0.35);
  if (Math.abs(log10(Math.max(1, d) / Math.max(1, prevD))) > 1.15) triggerWarpPulse(0.65);
  if (trans.on) {
    trans.d1 = d;
    trans.az0 = camState.az; trans.azGoal = targetAz;
    trans.el0 = camState.el; trans.elGoal = targetEl;
  } else if (lessMotion()) {
    camState.dist = d; camState.az = targetAz; camState.el = targetEl;
  } else {
    camMoveTo(d, targetAz, targetEl);
  }
}

/* ── ป้ายชื่อ ──────────────────────────────────────────────────────── */
const labelRecs = [];
function buildLabels() {
  for (const id of ORDER) {
    const rec = REG[id];
    const node = el('button', 'lbl' + (rec.isMoon ? ' moon' : rec.def.craft ? ' craft' : rec.far ? ' bhn' : rec.sat ? ' sat' : (rec.def.el ? ' small' : '')));
    node.style.color = '#' + rec.def.color.toString(16).padStart(6, '0');
    node.innerHTML = `<span class="ring"></span><span class="nm"></span>`;
    const nm = node.querySelector('.nm');
    nm.textContent = rec.def.nm[S.lang];
    node.addEventListener('click', ev => { ev.stopPropagation(); setFocus(id); });
    node.addEventListener('pointerenter', () => { hoverId = id; });
    node.addEventListener('pointerleave', () => { if (hoverId === id) hoverId = null; });
    labelLayer.appendChild(node);
    rec.label = node;
    rec.labelName = nm;
    rec.labelRing = node.querySelector('.ring');
    labelRecs.push(rec);
  }
}

const projV = new THREE.Vector3();
function updateLabels() {
  const W = innerWidth, H = innerHeight;
  const focus = trans.on ? trans.to : S.focus;
  const fovK = H / (2 * Math.tan(camera.fov * DEG / 2));
  const wide = camState.dist > 2600 * AU;      // ไกลจนดาวเคราะห์ทั้งระบบทับกันเป็นจุดเดียว
  const farFoc = !!(REG[focus] && REG[focus].far);   // ไปดูของไกลอยู่: ป้ายในระบบสุริยะไม่เกี่ยว

  // จัดลำดับความสำคัญ: เป้าที่เลือก → ดาวเคราะห์หลัก/ดวงอาทิตย์ → ดวงจันทร์/ยาน → ดาวเคราะห์น้อย/ดาวหาง
  // ป้องกันป้ายดาวเคราะห์น้อยซ้อนทับดวงอาทิตย์ โลก และดาวเคราะห์หลัก
  const place = (rec, checkOverlap) => {
    const node = rec.label;
    if (!S.labels || (rec.isMoon && !S.moons)) { setNodeHidden(node, true); return; }
    if (rec.def.el && !rec.holder.visible) { setNodeHidden(node, true); return; }
    if ((wide || farFoc) && rec.def.id !== 'sun') { setNodeHidden(node, true); return; }
    if (rec.def.id === 'sun' && (galFade > 0.5 || deepFade > 0.3)) { setNodeHidden(node, true); return; }
    toScene(rec.world, projV);
    const camDist = projV.distanceTo(camera.position);
    projV.project(camera);
    if (projV.z > 1 || projV.x < -1.25 || projV.x > 1.25 || projV.y < -1.25 || projV.y > 1.25) {
      setNodeHidden(node, true); return;
    }
    const scale = (S.enlarge && rec.def.id !== 'sun') ? 25 : 1;
    const rpx = (rec.R * scale) / Math.max(1e-9, camDist) * fovK;
    if (rec.isMoon && rec.def.id !== focus) {                 // ซ่อนดวงจันทร์เมื่ออยู่ชิดดาวแม่เกินไป
      toScene(worldOf(rec.parent), tmp).project(camera);
      const sep = Math.hypot((projV.x - tmp.x) * W * 0.5, (projV.y - tmp.y) * H * 0.5);
      if (sep < 24) { setNodeHidden(node, true); return; }
    }
    const lx = (projV.x * 0.5 + 0.5) * W, ly = (-projV.y * 0.5 + 0.5) * H - Math.max(11, rpx + 13);
    const lw = labelWidth(rec.def.nm[S.lang], 7.6) + 18;
    if (checkOverlap && !claimLabel(lx, ly, lw, 20)) {
      setNodeHidden(node, true); return;
    }
    if (!checkOverlap) {
      labelBoxes.push(lx, ly, lw / 2, 10);
    }
    setNodeHidden(node, false);
    posLabel(node, lx, ly);
    if (rpx > 14) { labelDiscs.push(labelBoxes.length); labelBoxes.push(lx, (-projV.y * 0.5 + 0.5) * H, rpx, rpx); }   // จานดาวบังดาวฤกษ์ข้างหลัง
    node.classList.toggle('on', rec.def.id === focus);
    node.classList.toggle('dim', rpx < 0.7 && rec.def.id !== focus);
    node.classList.toggle('hovered', rec.def.id === hoverId);
    const hideRing = rpx > 16;
    if (rec._ringHidden !== hideRing) { rec._ringHidden = hideRing; rec.labelRing.style.display = hideRing ? 'none' : ''; }
  };

  // รอบ 1: เป้าหมายที่เลือก (ขึ้นเสมอ) + ดาวเคราะห์หลักและดวงอาทิตย์ (เช็กการชนกันเองเมื่อซูมออกไกล ไม่ให้ทับเป็นก้อน)
  const focusRec = REG[focus];
  if (focusRec && !focusRec.far && !focusRec.sat) place(focusRec, false);
  const farView = camState.dist > 18 * AU;
  const majors = [];
  for (const rec of labelRecs) {
    if (rec.far || rec.sat || rec.def.id === focus) continue;
    if (!rec.def.el && !rec.isMoon && !rec.craft) majors.push(rec);
  }
  // ซูมออกระดับเฮลิโอสเฟียร์/ไคเปอร์: ให้ดวงอาทิตย์และดาววงนอก (เนปจูน/พลูโต/เสาร์/พฤหัส) จองที่ก่อนดาววงในที่หดชิดกัน
  if (farView) {
    majors.sort((a, b) => {
      if (a.def.id === 'sun') return -1;
      if (b.def.id === 'sun') return 1;
      return (b.def.aAU || 0) - (a.def.aAU || 0);
    });
  }
  for (const rec of majors) place(rec, true);
  // รอบ 2: ดวงจันทร์และยานอวกาศ (หลบป้ายดาวเคราะห์หลัก)
  for (const rec of labelRecs) {
    if (rec.far || rec.sat || rec.def.id === focus) continue;
    if (rec.isMoon || rec.craft) place(rec, true);
  }
  // รอบ 3: ดาวเคราะห์น้อยและดาวหาง (แสดงเฉพาะจุดที่โปร่งไม่ซ้อนทับ)
  for (const rec of labelRecs) {
    if (rec.far || rec.sat || rec.def.id === focus) continue;
    if (rec.def.el && !rec.craft) place(rec, true);
  }
  satLabels(W, H, focus, fovK, wide || farFoc);
}

function pickAt(cx, cy) {
  let best = null, bestD = 30;
  for (const rec of labelRecs) {
    if (rec.label.hidden) continue;
    toScene(rec.world, projV).project(camera);
    const x = (projV.x * 0.5 + 0.5) * innerWidth, y = (-projV.y * 0.5 + 0.5) * innerHeight;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestD) { bestD = d; best = rec.def.id; }
  }
  if (best) setFocus(best);
  else if (!pickExo(cx, cy) && !pickDeep(cx, cy)) pickStar(cx, cy);
}

/* ── ท้องฟ้าจากจุดที่ยืนอยู่บนโลก ────────────────────────────────────────
   แปลงพิกัดสุริยวิถี (ที่ทั้งแผนที่ใช้) → พิกัดศูนย์สูตร → มุมเงย/ทิศ ของผู้สังเกต
   คิดพารัลแลกซ์จากการที่ผู้สังเกตยืนบนผิวโลก ไม่ใช่ที่ใจกลางโลกด้วย
   (สำคัญกับดวงจันทร์ ซึ่งเยื้องได้ถึงราวหนึ่งองศา)                        */
const OBLIQ = 23.4392911 * DEG;
const EARTH_R = 6378.14;
const norm360 = a => { a %= 360; return a < 0 ? a + 360 : a; };
const norm180 = a => { a = norm360(a); return a > 180 ? a - 360 : a; };

/* เวลาดาราคติที่กรีนิช (องศา) */
function gmstDeg(ms) { return norm360(280.46061837 + 360.98564736629 * days(ms)); }

/* ตำแหน่งโลกในพิกัดสุริยวิถี (กม.) — ผู้สังเกตทุกคนอ้างจากจุดนี้ */
const _e = V(), _o = V(), _m = V();
function earthAt(ms) { return planetPos('earth', ms, _e); }

/* เมทริกซ์หมุนควงพิกัดศูนย์สูตร J2000 → วิษุวัตของวันนั้น (IAU 1976, Meeus สมการ 21.2–21.3)
   เวลาดาราคติวัดจากวิษุวัตของวันนั้น แต่ทั้งแผนที่อ้างกรอบ J2000 ถ้าไม่หมุน ปี 2570 จะคลาด 0.38°
   (เวลาขึ้น–ตกคลาดราว 1–2 นาที) · หมุนควงวันละ 0.14″ จึงคิดใหม่วันละครั้งพอ              */
const _prec = { day: NaN, m: new Float64Array(9) };
function precessMatrix(ms) {
  const dd = Math.floor(days(ms));
  if (dd === _prec.day) return _prec.m;
  _prec.day = dd;
  const t = dd / 36525, t2 = t * t, t3 = t2 * t;
  const zeta = (2306.2181 * t + 0.30188 * t2 + 0.017998 * t3) * ARCSEC;
  const zz = (2306.2181 * t + 1.09468 * t2 + 0.018203 * t3) * ARCSEC;
  const th = (2004.3109 * t - 0.42665 * t2 - 0.041833 * t3) * ARCSEC;
  const cz = Math.cos(zeta), sz = Math.sin(zeta), cZ = Math.cos(zz), sZ = Math.sin(zz);
  const ct = Math.cos(th), st = Math.sin(th), m = _prec.m;
  m[0] = cZ * ct * cz - sZ * sz;  m[1] = -cZ * ct * sz - sZ * cz;  m[2] = -cZ * st;
  m[3] = sZ * ct * cz + cZ * sz;  m[4] = -sZ * ct * sz + cZ * cz;  m[5] = -sZ * st;
  m[6] = st * cz;                 m[7] = -st * sz;                 m[8] = ct;
  return m;
}

/* การหันของโลกในฉาก — ขั้วเหนือชี้ตามแกนหมุนจริง และเมริเดียนกรีนิชหันตามเวลาดาราคติ
   พื้นผิวโลก (textures.js) วางลองจิจูด 0° ไว้กลางภาพ ซึ่ง SphereGeometry หันไปทาง +X ของตัวเอง
   และตะวันออก 90° ไปทาง −Z จึงประกอบแกนทั้งสามตรง ๆ แทนการเอียงแกนแล้วหมุนแบบดาวดวงอื่น
   ผลคือกลางวัน–กลางคืนบนโลกตรงกับเวลาจริง และเงาสุริยุปราคาตกลงบนประเทศที่ถูกต้อง       */
const _gX = new THREE.Vector3(), _gY = new THREE.Vector3(), _gZ = new THREE.Vector3(), _gM = new THREE.Matrix4();
function earthOrient(ms, q) {
  const P = precessMatrix(ms), g = gmstDeg(ms) * DEG;
  const ce = Math.cos(OBLIQ), se = Math.sin(OBLIQ);
  // เวกเตอร์ในกรอบศูนย์สูตรของวันนั้น → J2000 (ทรานสโพสของ P) → สุริยวิถี J2000
  const put = (v, a, b, c) => {
    const x = P[0] * a + P[3] * b + P[6] * c, y = P[1] * a + P[4] * b + P[7] * c, z = P[2] * a + P[5] * b + P[8] * c;
    return v.set(x, y * ce + z * se, -y * se + z * ce);
  };
  const cg = Math.cos(g), sg = Math.sin(g);
  put(_gX, cg, sg, 0);                         // ลองจิจูด 0° บนเส้นศูนย์สูตร
  put(_gY, 0, 0, 1);                           // ขั้วเหนือ
  put(_gZ, sg, -cg, 0);                        // ลองจิจูด 90° ตะวันตก
  return q.setFromRotationMatrix(_gM.makeBasis(_gX, _gY, _gZ));
}

/* วัตถุอยู่ตรงไหนบนท้องฟ้าของผู้สังเกต
   vec = ตำแหน่งวัตถุในพิกัดสุริยวิถี (กม.) · lat/lon = องศา (ตะวันออกเป็นบวก) */
function horizonOf(vec, ms, lat, lon, out) {
  const e = earthAt(ms);
  // เวกเตอร์จากใจกลางโลกไปยังวัตถุ แล้วเอียงเข้าระนาบศูนย์สูตร
  const x0 = vec.x - e.x, y0 = vec.y - e.y, z0 = vec.z - e.z;
  const ce = Math.cos(OBLIQ), se = Math.sin(OBLIQ);
  let x = x0, y = y0 * ce - z0 * se, z = y0 * se + z0 * ce;
  const P = precessMatrix(ms);
  const xq = P[0] * x + P[1] * y + P[2] * z, yq = P[3] * x + P[4] * y + P[5] * z;
  z = P[6] * x + P[7] * y + P[8] * z; x = xq; y = yq;
  const lst = norm360(gmstDeg(ms) + lon) * DEG;
  const la = lat * DEG, cla = Math.cos(la), sla = Math.sin(la);
  // ย้ายจุดอ้างอิงจากใจกลางโลกมาที่ตัวผู้สังเกตบนผิวโลก
  x -= EARTH_R * cla * Math.cos(lst);
  y -= EARTH_R * cla * Math.sin(lst);
  z -= EARTH_R * sla;
  const r = Math.sqrt(x * x + y * y + z * z);
  const ra = Math.atan2(y, x), dec = Math.asin(z / r);
  const ha = lst - ra;
  const alt = Math.asin(sla * Math.sin(dec) + cla * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * sla - Math.tan(dec) * cla);
  out.alt = alt / DEG;
  out.az = norm360(az / DEG + 180);          // นับจากทิศเหนือ วนตามเข็ม
  out.ra = norm360(ra / DEG);
  out.dec = dec / DEG;
  out.dist = r;
  return out;
}

/* ตำแหน่งของวัตถุที่แผนที่รู้จัก ณ เวลาใดก็ได้ (ใช้กับตัวไล่หาเหตุการณ์) */
function bodyAt(id, ms, out) {
  if (id === 'sun') { out.x = out.y = out.z = 0; return out; }
  if (id === 'moon') {
    lunarPos(ms, out);
    const e = earthAt(ms);
    out.x += e.x; out.y += e.y; out.z += e.z;
    return out;
  }
  return planetPos(id, ms, out);
}

/* มุมระหว่างวัตถุสองดวงเมื่อมองจากโลก (องศา) */
const _a1 = V(), _a2 = V();
function sepDeg(idA, idB, ms) {
  const e = earthAt(ms);
  bodyAt(idA, ms, _a1); bodyAt(idB, ms, _a2);
  const ax = _a1.x - e.x, ay = _a1.y - e.y, az = _a1.z - e.z;
  const bx = _a2.x - e.x, by = _a2.y - e.y, bz = _a2.z - e.z;
  const da = Math.sqrt(ax * ax + ay * ay + az * az), db = Math.sqrt(bx * bx + by * by + bz * bz);
  const c = (ax * bx + ay * by + az * bz) / (da * db);
  return Math.acos(Math.max(-1, Math.min(1, c))) / DEG;
}

/* ลองจิจูดสุริยวิถีของดวงจันทร์เทียบดวงอาทิตย์ (0 = จันทร์ดับ, 180 = จันทร์เต็มดวง)
   และละติจูดสุริยวิถีของดวงจันทร์ ซึ่งเป็นตัวชี้ว่าจะเกิดอุปราคาหรือไม่ */
function moonPhaseAngle(ms) {
  const e = earthAt(ms);
  lunarPos(ms, _m);
  const sunLon = Math.atan2(-e.y, -e.x) / DEG;         // ดวงอาทิตย์เมื่อมองจากโลก
  const moonLon = Math.atan2(_m.y, _m.x) / DEG;
  const moonLat = Math.asin(_m.z / Math.sqrt(_m.x * _m.x + _m.y * _m.y + _m.z * _m.z)) / DEG;
  return { d: norm180(moonLon - sunLon), lat: moonLat };
}

/* ส่วนสว่างของดวงจันทร์ที่เห็นจากโลก 0–1 และข้างขึ้น/ข้างแรม */
function moonIllum(ms) {
  const el = sepDeg('sun', 'moon', ms);
  const p = moonPhaseAngle(ms);
  return { frac: (1 - Math.cos(el * DEG)) / 2, waxing: p.d > 0, elong: el };
}

/* เวลาขึ้น–ตกของวัตถุ: ไล่มุมเงยทีละ 6 นาทีตลอด 24 ชั่วโมง แล้วบีบหาจุดตัดขอบฟ้า
   h0 = มุมเงยที่ถือว่า “ขึ้น” (ดวงอาทิตย์กับดวงจันทร์ใช้ −0.833° เผื่อการหักเหและขนาดจาน) */
const _h1 = {}, _h2 = {};
function riseSet(id, ms0, lat, lon, h0) {
  const step = 360000;                     // 6 นาที
  let prev = null, rise = null, set = null;
  const tmp = V();
  for (let k = 0; k <= 240; k++) {
    const t = ms0 + k * step;
    bodyAt(id, t, tmp);
    horizonOf(tmp, t, lat, lon, _h1);
    const cur = _h1.alt - h0;
    if (prev !== null && prev.v <= 0 && cur > 0 && rise === null) rise = refineCross(id, prev.t, t, lat, lon, h0);
    if (prev !== null && prev.v > 0 && cur <= 0 && set === null) set = refineCross(id, prev.t, t, lat, lon, h0);
    prev = { t, v: cur };
  }
  return { rise, set };
}
function refineCross(id, t0, t1, lat, lon, h0) {
  const tmp = V();
  for (let i = 0; i < 22; i++) {
    const tm = (t0 + t1) / 2;
    bodyAt(id, tm, tmp);
    horizonOf(tmp, tm, lat, lon, _h2);
    const vm = _h2.alt - h0;
    bodyAt(id, t0, tmp);
    horizonOf(tmp, t0, lat, lon, _h1);
    if ((_h1.alt - h0) * vm <= 0) t1 = tm; else t0 = tm;
  }
  return (t0 + t1) / 2;
}

/* ── ตัวไล่หาเหตุการณ์บนท้องฟ้า ──────────────────────────────────────────
   ไม่ได้เปิดตารางสำเร็จรูปจากที่ไหน แต่ไล่คำนวณตำแหน่งจริงไปข้างหน้าทีละ 6 ชั่วโมง
   แล้วจับ "จังหวะที่ค่าพลิก" เช่น ตอนที่ดวงจันทร์แซงดวงอาทิตย์พอดี (จันทร์ดับ)
   หรือตอนที่มุมห่างของดาวสองดวงแคบที่สุด แล้วบีบหาเวลาให้ละเอียดขึ้นด้วยการแบ่งครึ่ง
   ยกเว้นฝนดาวตกที่ใช้วันที่ประกาศไว้ เพราะขึ้นกับธารฝุ่นไม่ใช่ตำแหน่งดาว     */

const MET_SHOWERS = [
  { m: 1,  d: 3,  zhr: 110, id: 'quadrantids', nm:{th:'ควอดรานติดส์', en:'Quadrantids'},
    parent:{th:'ดาวเคราะห์น้อย 2003 EH1', en:'asteroid 2003 EH1'} },
  { m: 4,  d: 22, zhr: 18,  id: 'lyrids', nm:{th:'ไลริดส์', en:'Lyrids'},
    parent:{th:'ดาวหางแทตเชอร์', en:'comet Thatcher'} },
  { m: 5,  d: 6,  zhr: 50,  id: 'etaaquariids', nm:{th:'อีตาอควาริดส์', en:'Eta Aquariids'},
    parent:{th:'ดาวหางฮัลเลย์', en:'comet Halley'}, body:'halley' },
  { m: 8,  d: 12, zhr: 100, id: 'perseids', nm:{th:'เพอร์เซอิดส์', en:'Perseids'},
    parent:{th:'ดาวหางสวิฟต์–ทัตเทิล', en:'comet Swift–Tuttle'}, body:'swifttuttle' },
  { m: 10, d: 21, zhr: 20,  id: 'orionids', nm:{th:'โอไรออนิดส์', en:'Orionids'},
    parent:{th:'ดาวหางฮัลเลย์', en:'comet Halley'}, body:'halley' },
  { m: 11, d: 17, zhr: 15,  id: 'leonids', nm:{th:'ลีโอนิดส์', en:'Leonids'},
    parent:{th:'ดาวหางเทมเพล–ทัตเทิล', en:'comet Tempel–Tuttle'}, body:'tempeltuttle' },
  { m: 12, d: 14, zhr: 120, id: 'geminids', nm:{th:'เจมินิดส์', en:'Geminids'},
    parent:{th:'ดาวเคราะห์น้อยเฟธอน', en:'asteroid Phaethon'} }
];

const PAIRS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
const OUTER = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const INNER = ['mercury', 'venus'];

/* หาเวลาที่ค่าจากฟังก์ชัน f พลิกจากลบเป็นบวก ระหว่าง t0 กับ t1 */
function bisect(f, t0, t1) {
  for (let i = 0; i < 34; i++) {
    const m = (t0 + t1) / 2;
    if (f(m) < 0) t0 = m; else t1 = m;
  }
  return (t0 + t1) / 2;
}

/* เฟสของดวงจันทร์: d = 0 คือจันทร์ดับ, 180 คือจันทร์เต็มดวง */
function phaseDiff(ms, target) { return norm180(moonPhaseAngle(ms).d - target); }

/* อุปราคาเกิดจริงไหม: หาเวลาที่ดวงจันทร์เข้าใกล้ดวงอาทิตย์ (หรือจุดตรงข้ามดวงอาทิตย์) ที่สุดในช่วง ±4 ชม.
   แล้วเทียบกับขนาดจานและกรวยเงาของคืนนั้นจริง ๆ (แนวทาง Meeus บทที่ 54)
   · สุริยุปราคา: มีสักจุดบนผิวโลกที่เห็นจานซ้อนกัน → ระยะ < พารัลแลกซ์จันทร์ − พารัลแลกซ์ดวงอาทิตย์ + รัศมีจานทั้งสอง
   · จันทรุปราคา: ดวงจันทร์แตะเงามืดของโลก (ขยาย 2% เผื่อบรรยากาศ) ไม่นับเงามัวที่ตาแทบมองไม่ออก */
const _ecm = V();
function eclipseHappens(tm, kind) {
  const sep = ms => { const d = sepDeg('sun', 'moon', ms); return kind === 'new' ? d : 180 - d; };
  let a = tm - 4 * 3600000, b = tm + 4 * 3600000;
  for (let i = 0; i < 36; i++) {                     // ค้นแบบอัตราส่วนทอง
    const m1 = b - (b - a) * 0.618, m2 = a + (b - a) * 0.618;
    if (sep(m1) < sep(m2)) b = m2; else a = m1;
  }
  const t = (a + b) / 2, d = sep(t);
  const e = earthAt(t), rs = Math.hypot(e.x, e.y, e.z);
  lunarPos(t, _ecm);
  const rm = Math.hypot(_ecm.x, _ecm.y, _ecm.z);
  const pm = Math.asin(EARTH_R / rm) / DEG, ps = Math.asin(EARTH_R / rs) / DEG;
  const sm = Math.asin(REG.moon.def.radius / rm) / DEG, ss = Math.asin(REG.sun.def.radius / rs) / DEG;
  if (kind === 'new') return d < pm - ps + sm + ss;
  return d < 1.02 * (pm - ss + ps) + sm;
}

function scanEvents(fromMs, days) {
  const out = [];
  const STEP = 6 * 3600000;
  const N = Math.ceil(days * 86400000 / STEP);
  const toMs = fromMs + days * 86400000;

  /* ── จันทร์ดับ · จันทร์เต็มดวง · อุปราคา ── */
  for (const [target, kind] of [[0, 'new'], [180, 'full']]) {
    let prev = phaseDiff(fromMs, target);
    for (let k = 1; k <= N; k++) {
      const t = fromMs + k * STEP;
      const cur = phaseDiff(t, target);
      if (prev < 0 && cur >= 0 && cur - prev < 90) {
        const tm = bisect(x => phaseDiff(x, target), t - STEP, t);
        const lat = Math.abs(moonPhaseAngle(tm).lat);
        // ดวงจันทร์ต้องอยู่ใกล้ระนาบสุริยวิถีพอ เงาถึงจะพาดถึงกัน — กรองหยาบด้วยละติจูด แล้วคิดกรวยเงาจริง
        const ecl = lat < 1.7 && eclipseHappens(tm, kind);
        out.push({
          t: tm,
          type: ecl ? (kind === 'new' ? 'eclipseSun' : 'eclipseMoon') : (kind === 'new' ? 'newMoon' : 'fullMoon'),
          body: 'moon',
          beta: lat
        });
      }
      prev = cur;
    }
  }

  /* ── ดาวเคราะห์วงนอกอยู่ตรงข้ามดวงอาทิตย์ (คืนที่สว่างและอยู่บนฟ้าทั้งคืน) ── */
  for (const id of OUTER) {
    let p2 = sepDeg('sun', id, fromMs - STEP), p1 = sepDeg('sun', id, fromMs);
    for (let k = 1; k <= N; k++) {
      const t = fromMs + k * STEP;
      const p0 = sepDeg('sun', id, t);
      if (p1 > p2 && p1 >= p0 && p1 > 168) out.push({ t: t - STEP, type: 'opposition', body: id, val: p1 });
      p2 = p1; p1 = p0;
    }
  }

  /* ── ดาวพุธ/ดาวศุกร์ ห่างดวงอาทิตย์มากที่สุด (ช่วงที่หาดูง่ายที่สุด) ── */
  for (const id of INNER) {
    let p2 = sepDeg('sun', id, fromMs - STEP), p1 = sepDeg('sun', id, fromMs);
    for (let k = 1; k <= N; k++) {
      const t = fromMs + k * STEP;
      const p0 = sepDeg('sun', id, t);
      if (p1 > p2 && p1 >= p0 && p1 > 15) {
        // ตะวันออกของดวงอาทิตย์ = เห็นหัวค่ำ · ตะวันตก = เห็นเช้ามืด
        const e = earthAt(t - STEP);
        const sunLon = Math.atan2(-e.y, -e.x) / DEG;
        const pv = V(); planetPos(id, t - STEP, pv);
        const pl = Math.atan2(pv.y - e.y, pv.x - e.x) / DEG;
        out.push({ t: t - STEP, type: 'elongation', body: id, val: p1, evening: norm180(pl - sunLon) < 0 });
      }
      p2 = p1; p1 = p0;
    }
  }

  /* ── ดาวเคราะห์สองดวงเข้าใกล้กันบนท้องฟ้า ── */
  for (let i = 0; i < PAIRS.length; i++) {
    for (let j = i + 1; j < PAIRS.length; j++) {
      const A = PAIRS[i], B = PAIRS[j];
      let p2 = sepDeg(A, B, fromMs - STEP), p1 = sepDeg(A, B, fromMs);
      for (let k = 1; k <= N; k++) {
        const t = fromMs + k * STEP;
        const p0 = sepDeg(A, B, t);
        if (p1 < p2 && p1 <= p0 && p1 < 3.5) {
          // บีบหาจุดต่ำสุดให้ละเอียดขึ้น
          let a = t - 2 * STEP, b = t, best = p1, bt = t - STEP;
          for (let s = 0; s <= 24; s++) {
            const tt = a + (b - a) * s / 24, v = sepDeg(A, B, tt);
            if (v < best) { best = v; bt = tt; }
          }
          out.push({ t: bt, type: 'conjunction', body: A, body2: B, val: best });
        }
        p2 = p1; p1 = p0;
      }
    }
  }

  /* ── ฝนดาวตกประจำปี ── */
  const y0 = new Date(fromMs).getUTCFullYear();
  for (let y = y0; y <= y0 + Math.ceil(days / 365) + 1; y++) {
    for (const s of MET_SHOWERS) {
      const t = Date.UTC(y, s.m - 1, s.d, 20, 0);      // คืนที่มักตกชุกที่สุด
      if (t >= fromMs && t <= toMs) out.push({ t, type: 'meteor', shower: s, body: s.body || null });
    }
  }

  /* ── ดาวหางเข้าใกล้ดวงอาทิตย์ที่สุด ── */
  for (const s of (typeof SMALL !== 'undefined' ? SMALL : [])) {
    if (s.kind !== 'comet' && s.kind !== 'ism') continue;
    let tp = s.el.tp;
    if (s.orbitDays) {
      const from = 2451545 + (fromMs - J2000) / 86400000;
      const k = Math.ceil((from - tp) / s.orbitDays);
      tp += Math.max(0, k) * s.orbitDays;
    }
    const ms = (tp - 2451545) * 86400000 + J2000;
    if (ms >= fromMs && ms <= toMs) out.push({ t: ms, type: 'perihelion', body: s.id });
  }

  out.sort((a, b) => a.t - b.t);
  return out;
}

/* ── ดาวฤกษ์จริงรอบดวงอาทิตย์ ──────────────────────────────────────────
   วาดในฉากของตัวเอง (starScene) ที่ 1 หน่วย = 1 ปีแสง โดยวางกล้องไว้ที่
   ตำแหน่งจริงของผู้ชมเทียบดวงอาทิตย์ วิธีเดียวกับฉากกาแล็กซี — ทำให้
   ตัวเลขที่เข้า GPU ไม่บานปลาย และได้ "พารัลแลกซ์จริง" คือพอบินออกไป
   ไม่กี่ปีแสง ดาวใกล้จะเลื่อนแซงดาวไกล รูปกลุ่มดาวจะค่อย ๆ บิดเบี้ยว
   ความสว่างคำนวณในเชเดอร์จากความสว่างสัมบูรณ์ + ระยะถึงกล้อง จึงหรี่/สว่าง
   ตามจริงเมื่อเข้าใกล้หรือถอยห่าง                                         */
const PC_PER_LY = 1 / 3.2615638;
const SUN_ABSMAG = 4.83;
let starScene, starCam, starPts, starFadeR = 1;
const starLabels = [];
let starSel = -1;                       // ดาวที่กำลังเลือกดูข้อมูล (−1 = ไม่ได้เลือก)

function buildRealStars() {
  const n = STARS.length + 1;                       // +1 = ดวงอาทิตย์ (มองจากนอกระบบ)
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const amag = new Float32Array(n);
  const c = new THREE.Color();
  for (let i = 0; i < STARS.length; i++) {
    const s = STARS[i];
    pos[i * 3] = s.x; pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = s.z;
    c.setHex(SP_TINT[s.c] || 0xffd9a0);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    amag[i] = starAbsMag(s);
  }
  // ดวงอาทิตย์เอง: จากระยะ 10 ปีแสงจะเห็นเป็นดาวธรรมดาดวงหนึ่งเท่านั้น
  const k = STARS.length;
  pos[k * 3] = pos[k * 3 + 1] = pos[k * 3 + 2] = 0;
  c.setHex(SP_TINT.G);
  col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  amag[k] = SUN_ABSMAG;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('absMag', new THREE.BufferAttribute(amag, 1));
  starPts = new THREE.Points(geo, realStarMaterial());
  starPts.frustumCulled = false;
  starScene.add(starPts);
}

/* ความสว่างสัมบูรณ์: ความสว่างที่จะเห็นถ้าดาวดวงนั้นอยู่ห่าง 10 พาร์เซก */
function starAbsMag(s) {
  const V = s.V == null ? 17 : s.V;
  return V + 5 - 5 * Math.log10(Math.max(1e-4, s.d * PC_PER_LY));
}

/* ความสว่างปรากฏเมื่อมองจากระยะ r ปีแสง (ใช้ทั้งกับป้ายชื่อและการคลิก) */
function starAppMag(absMag, rLy) {
  return absMag - 5 + 5 * Math.log10(Math.max(1e-4, rLy * PC_PER_LY));
}

function realStarMaterial() {
  if (!starSprite) starMaterial();                  // ให้สร้างสไปรต์ร่วมกันไว้ก่อน
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: starSprite }, scale: { value: 1 }, fade: { value: 1 } },
    vertexShader: `attribute float absMag; varying vec3 vC; varying float vB;
      uniform float scale;
      void main(){
        vC = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dLy = max(0.05, length(mv.xyz));
        float dPc = dLy * 0.30660139;
        float m = absMag - 5.0 + 5.0 * (log(dPc) / 2.302585093);
        // อันดับความสว่างเป็นสเกลลอการิทึมอยู่แล้ว ไล่ขนาดกับความเข้มตามอันดับตรง ๆ
        // จะได้ภาพใกล้เคียงที่ตาเห็น: อันดับ 6.5 คือขีดจำกัดตาเปล่า อันดับติดลบคือดาวเด่น
        float t = clamp((6.6 - m) / 3.0, 0.0, 3.4);
        gl_PointSize = clamp(scale * (0.9 + 4.4 * t), 0.7, 30.0);
        vB = clamp((7.2 - m) / 5.6, 0.03, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float fade; varying vec3 vC; varying float vB;
      void main(){
        vec4 t = texture2D(map, gl_PointCoord);
        gl_FragColor = vec4(vC, 1.0) * t * (vB * fade);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true
  });
}

/* ตำแหน่งจริงของกล้องเทียบดวงอาทิตย์ (หน่วยปีแสง) */
const starEye = new THREE.Vector3();
function starCameraPos(out) {
  out.set(
    (origin.x + camera.position.x * KMU) / LY,
    (origin.y + camera.position.y * KMU) / LY,
    (origin.z + camera.position.z * KMU) / LY
  );
  return out;
}

function updateStarCam() {
  starCameraPos(starEye);
  starCam.position.copy(starEye);
  starCam.quaternion.copy(camera.quaternion);
  const d = Math.max(1e-4, camState.dist / LY);
  starCam.near = Math.max(1e-5, d * 1e-4);
  starCam.far = Math.max(24000, d * 60);
  starCam.aspect = camera.aspect;
  starCam.updateProjectionMatrix();
}

/* ── ป้ายชื่อดาว ────────────────────────────────────────────────────────
   ป้ายมีจำนวนจำกัด เลือกให้ดาวที่ "สว่างที่สุดเมื่อมองจากตรงนี้" ก่อน
   พอบินออกไปไกล ๆ ดาวที่เคยจางจะกลายเป็นดาวเด่นแทน ป้ายก็สลับตามเอง   */
const STAR_LABELS = 22;
function buildStarLabels() {
  for (let i = 0; i < STAR_LABELS; i++) {
    const node = el('button', 'lbl star');
    node.innerHTML = `<span class="ring"></span><span class="nm"></span>`;
    node._nm = node.querySelector('.nm');
    node.hidden = true;
    node.addEventListener('click', ev => {
      ev.stopPropagation();
      if (node._si != null) flyTo('s', node._si);
    });
    labelLayer.appendChild(node);
    starLabels.push(node);
  }
}

const _sv = new THREE.Vector3();
function updateStarLabels() {
  const W = innerWidth, H = innerHeight;
  // ซ่อนป้ายดาวฤกษ์พื้นหลังขณะอยู่ในระบบสุริยะ (ไม่ให้ทับวงโคจรดาวเคราะห์) แล้วค่อยเฟดขึ้นเมื่อซูมออกไกลกว่า 60 AU
  const starLblFade = (focusLy() > 0.05) ? 1
    : step01(log10(60 * AU), log10(380 * AU), log10(Math.max(1, camState.dist)));
  const showAny = S.stars && S.labels && starFadeR >= 0.05 && (starLblFade > 0.02 || starSel >= 0);
  if (!showAny) {
    for (const n of starLabels) setNodeHidden(n, true);
    return;
  }
  const farOut = camState.dist / LY > 20;
  const cand = [];
  if (starLblFade > 0.02) {
    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      if (!s.th && !s.named2) {
        if (!/^[A-Za-z’' .-]+$/.test(s.n)) continue;      // ข้ามดาวที่มีแต่รหัสแคตาล็อก
        s.named2 = true;
      }
      if (farOut && !s.th && bayerOf(s)) continue;            // ออกไปไกลแล้ว ป้ายรหัสดาวมีแต่รก
      const r = Math.hypot(s.x - starEye.x, s.y - starEye.y, s.z - starEye.z);
      const m = starAppMag(starAbsMag(s), r);
      if (m > 4.4) continue;                                   // จางเกินกว่าจะเขียนชื่อ
      _sv.set(s.x, s.y, s.z).project(starCam);
      if (_sv.z > 1 || Math.abs(_sv.x) > 1.05 || Math.abs(_sv.y) > 1.05) continue;
      cand.push({ i, m, x: (_sv.x * 0.5 + 0.5) * W, y: (-_sv.y * 0.5 + 0.5) * H });
    }
    cand.sort((a, b) => a.m - b.m);
  }
  if (starSel >= 0 && !cand.some(c => c.i === starSel)) {     // ดวงที่เลือกไว้ต้องเห็นเสมอ
    const s = STARS[starSel];
    _sv.set(s.x, s.y, s.z).project(starCam);
    if (_sv.z <= 1) cand.unshift({ i: starSel, m: -99, x: (_sv.x * 0.5 + 0.5) * W, y: (-_sv.y * 0.5 + 0.5) * H });
  }
  let k = 0;
  for (const c of cand) {
    if (k >= STAR_LABELS) break;
    const s = STARS[c.i];
    const bay = !(S.lang === 'th' && s.th) && bayerOf(s);
    const txt = (S.lang === 'th' && s.th) ? s.th : (bay || s.n);
    // กันป้ายทับกันเอง และทับป้ายของระบบอื่นที่จองที่ไว้ก่อน
    if (!claimLabel(c.x, c.y - 13, labelWidth(txt, 6.7), 17)) continue;
    const node = starLabels[k++];
    node._si = c.i;
    setNodeHidden(node, false);
    posLabel(node, c.x, c.y - 13);
    const col = '#' + (SP_TINT[s.c] || 0xffd9a0).toString(16).padStart(6, '0');
    if (node._col !== col) { node._col = col; node.style.color = col; }
    if (node._txt !== txt) { node._txt = txt; node._nm.textContent = txt; }
    node.classList.toggle('bay', !!bay);
    node.classList.toggle('on', c.i === starSel);
    const op = ((c.i === starSel ? 1 : Math.max(0.3, Math.min(1, (4.6 - c.m) / 3)) * starLblFade) * starFadeR).toFixed(2);
    if (node._op !== op) { node._op = op; node.style.opacity = op; }
  }
  for (; k < STAR_LABELS; k++) setNodeHidden(starLabels[k], true);
}

/* คลิกที่ว่าง ๆ แล้วโดนดาวดวงไหน */
function pickStar(cx, cy) {
  if (!S.stars || starFadeR < 0.05) return false;
  let best = -1, bestD = 16;
  for (let i = 0; i < STARS.length; i++) {
    const s = STARS[i];
    const r = Math.hypot(s.x - starEye.x, s.y - starEye.y, s.z - starEye.z);
    if (starAppMag(starAbsMag(s), r) > 6.5) continue;
    _sv.set(s.x, s.y, s.z).project(starCam);
    if (_sv.z > 1) continue;
    const x = (_sv.x * 0.5 + 0.5) * innerWidth, y = (-_sv.y * 0.5 + 0.5) * innerHeight;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestD) { bestD = d; best = i; }
  }
  if (best < 0) return false;
  selectStar(best);
  return true;
}

function selectStar(i) {
  starSel = i; exoSel = -1; deepSel = -1;
  syncCrumb();
  renderInfo();
}

/* หันกล้องไปทางดาวดวงนั้น (กล้องยังโคจรรอบเป้าหมายเดิม แค่หันหน้าไปอีกทาง) */
function aimAtStar(i) {
  const s = STARS[i];
  const dx = s.x - starEye.x, dy = s.y - starEye.y, dz = s.z - starEye.z;
  const r = Math.hypot(dx, dy, dz) || 1;
  setCamDir(-dx / r, -dy / r, -dz / r, true);
}

/* ── แผงข้อมูลของดาว ─────────────────────────────────────────────────── */
function renderStarInfo() {
  const t = L(), s = STARS[starSel], pane = $('#pane-info');
  pane.innerHTML = '';
  const hex = '#' + (SP_TINT[s.c] || 0xffd9a0).toString(16).padStart(6, '0');

  const head = el('div', 'sec');
  const hd = el('div', 'obj-head');
  const sw = el('div', 'obj-swatch');
  sw.style.setProperty('--glow', hex);
  sw.style.background = `radial-gradient(circle at 42% 38%, ${hex}, rgba(10,15,24,.95) 68%)`;
  const ti = el('div', 'obj-title');
  ti.innerHTML = `<h2></h2><div class="kind"><em></em><span></span></div>`;
  ti.querySelector('h2').textContent = (S.lang === 'th' && s.th) ? s.th : s.n;
  ti.querySelector('.kind em').style.background = hex;
  ti.querySelector('.kind span').textContent =
    t.kind.star + ' · ' + ((SP_CLASS[s.c] || { th: '', en: '' })[S.lang] || '');
  hd.append(sw, ti);
  head.appendChild(hd);
  if (s.de) {
    const p = el('p', 'desc');
    p.textContent = s.de[S.lang];
    head.appendChild(p);
  }
  pane.appendChild(head);

  const rNow = Math.hypot(s.x - starEye.x, s.y - starEye.y, s.z - starEye.z);
  const abs = starAbsMag(s);
  const rows = [
    [t.stDist, `${nf(s.d, s.d < 100 ? 2 : 0)}<u>${t.ly}</u>`],
    // ไปยืนข้างดาวแล้วบอกเป็นปีแสงจะเหลือ 0.00 — ใกล้กว่าหนึ่งปีแสงจึงเปลี่ยนไปบอกเป็น AU/กม.
    [t.stFromHere, rNow >= 1 ? `${nf(rNow, rNow < 100 ? 2 : 0)}<u>${t.ly}</u>` : fmtKm(rNow * LY)]
  ];
  if (s.V != null) rows.push([t.stMagApp, `${nf(starAppMag(abs, rNow), 2)}`]);
  rows.push([t.stMagAbs, `${nf(abs, 2)}`]);
  // ความสว่างจริงเทียบดวงอาทิตย์ จากผลต่างความสว่างสัมบูรณ์
  rows.push([t.stLum, `${fmtLum(Math.pow(10, (SUN_ABSMAG - abs) / 2.5))}<u>${t.timesSun}</u>`]);
  if (s.sp) rows.push([t.stSpec, s.sp]);
  rows.push([t.stNaked, starAppMag(abs, rNow) < 6.0 ? t.yes : t.no]);

  const phys = el('div', 'sec');
  phys.innerHTML = `<h3>${t.secStar}</h3><dl class="readout">` +
    rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('') + `</dl>`;

  // แสงที่เห็นตอนนี้ออกเดินทางมาตั้งแต่เมื่อไร
  const leftYear = new Date(S.time).getFullYear() - Math.round(s.d);
  const note = el('div', 'note');
  note.innerHTML = `<span></span><p></p>`;
  note.querySelector('span').textContent = t.stLight;
  note.querySelector('p').textContent = t.stLightNote
    .replace('{ly}', nf(s.d, s.d < 100 ? 1 : 0))
    // ปีไม่ใส่เครื่องหมายคั่นหลักพัน
    .replace('{year}', S.lang === 'th' ? (leftYear + 543) + ' (พ.ศ.)' : String(leftYear));
  phys.appendChild(note);

  // ถ้าเดินทางด้วยความเร็วของวอยเอเจอร์ 1 จะใช้เวลาเท่าไร
  const yrs = s.d * 9.4607304726e12 / 16.92 / 3.15576e7;
  const note2 = el('div', 'note');
  note2.innerHTML = `<span></span><p></p>`;
  note2.querySelector('span').textContent = t.stTravel;
  note2.querySelector('p').textContent = t.stTravelNote.replace('{yr}', nf(Math.round(yrs / 1000) * 1000));
  phys.appendChild(note2);
  pane.appendChild(phys);

  const act = el('div', 'sec');
  const b1 = el('button', 'chip');
  b1.textContent = t.goFly;
  b1.addEventListener('click', () => flyTo('s', starSel));
  const b2 = el('button', 'chip');
  const away1 = isGoto(trans.on ? trans.to : S.focus);
  b2.textContent = away1 ? t.goHome : t.stBack;
  b2.addEventListener('click', away1 ? goHome : () => { starSel = -1; syncCrumb(); renderInfo(); });
  const chips = el('div', 'chips');
  chips.append(b1, b2);
  act.appendChild(chips);
  pane.appendChild(act);
}

function fmtLum(x) {
  if (x >= 1000) return nf(Math.round(x / 100) * 100);
  if (x >= 10) return nf(x, 0);
  if (x >= 0.1) return nf(x, 2);
  return x.toExponential(1).replace('e-', ' × 10⁻');
}

/* ── กันป้ายต่างระบบวางทับกัน ─────────────────────────────────────────────
   ป้ายวัตถุ ป้ายกาแล็กซี ป้ายกลุ่มดาว และป้ายดาวฤกษ์ ต่างคนต่างคำนวณ จึงเคยซ้อนกันกลางจอ
   ทุกเฟรมล้างรายการกล่องครั้งเดียว แล้วให้แต่ละระบบ "จองที่" ตามลำดับความสำคัญ
   กล่องเก็บเป็น [x กลาง, y กลาง, ครึ่งกว้าง, ครึ่งสูง] เรียงต่อกันในอาร์เรย์เดียว       */
const labelBoxes = [];
const labelDiscs = [];                // ตำแหน่ง (ในอาร์เรย์ข้างบน) ของกล่องที่เป็น "จานดาว" — ป้ายดาวเทียมวางทับได้ (ดู satClaim)
/* ตำแหน่งป้ายแบบ GPU Compositor (translate3d) — ไม่กระตุ้น Layout/Reflow และเก็บ _lx/_ly ไว้ให้ snapshot() ใช้ */
function setNodeHidden(node, hide) {
  if (node.hidden !== hide) node.hidden = hide;
}
function posLabel(node, x, y, leftAnchor) {
  const rx = Math.round(x * 2) * 0.5, ry = Math.round(y * 2) * 0.5;
  node._lx = rx; node._ly = ry;
  if (node._px !== rx || node._py !== ry || node._la !== !!leftAnchor) {
    node._px = rx; node._py = ry; node._la = !!leftAnchor;
    node.style.transform = leftAnchor
      ? `translate3d(${rx}px,${ry}px,0) translate(-5px,-50%)`
      : `translate3d(${rx}px,${ry}px,0) translate(-50%,-50%)`;
  }
}
/* แคชขอบเขตของ HUD (Topbar · แถบเวลา · มาตราส่วน · แผงข้าง · ปุ่มขวา) อัปเดตเฉพาะตอนย่อ/ขยายหรือ resize — ไม่เรียก getBoundingClientRect ในลูปเฟรม */
const hudRects = { boxes: [], topSafe: 66, botSafe: 9999, dirty: true };
function markHudDirty() { hudRects.dirty = true; }
function refreshHudRects() {
  hudRects.dirty = false;
  const W = innerWidth, H = innerHeight;
  const boxes = hudRects.boxes;
  boxes.length = 0;
  hudRects.topSafe = 66;
  hudRects.botSafe = H - 64;
  if (document.body.classList.contains('zen')) return;
  const addRect = (elNode, padX, padY) => {
    if (!elNode || elNode.hidden) return null;
    const r = elNode.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    if (r.right <= 0 || r.left >= W || r.bottom <= 0 || r.top >= H) return null;
    boxes.push((r.left + r.right) * 0.5, (r.top + r.bottom) * 0.5, r.width * 0.5 + padX, r.height * 0.5 + padY);
    return r;
  };
  const tb = addRect($('#topbar'), 4, 4);
  if (tb) hudRects.topSafe = tb.bottom + 20;   // แถบหัวสูง 46 → 66 เท่าเดิม · แถบน้อมรำลึกเปิดอยู่ = เลื่อนลงตามหัวเว็บ
  const cr = addRect($('#console'), 8, 6);
  if (cr && cr.height > 10) {
    if (cr.top < H * 0.45) hudRects.topSafe = Math.max(hudRects.topSafe, cr.bottom + 14);
    else hudRects.botSafe = Math.min(hudRects.botSafe, cr.top - 14);
  }
  addRect($('#scaleBar'), 10, 8);
  addRect($('#rrail'), 8, 8);
  const rail = $('#rail');
  if (rail && !rail.classList.contains('closed')) addRect(rail, 6, 4);
  else addRect($('#railPill'), 6, 4);
  const pop = $('#layersPop');
  if (pop && pop.classList.contains('open')) addRect(pop, 6, 6);
}
function resetLabelBoxes() {
  if (hudRects.dirty) refreshHudRects();
  labelBoxes.length = 0;
  labelDiscs.length = 0;
  const hb = hudRects.boxes;
  for (let i = 0; i < hb.length; i++) labelBoxes.push(hb[i]);
}
function labelWidth(txt, perChar) { return 18 + txt.length * perChar; }
function claimLabel(x, y, w, h) {
  const hw = w / 2, hh = h / 2;
  for (let i = 0; i < labelBoxes.length; i += 4) {
    if (Math.abs(labelBoxes[i] - x) < hw + labelBoxes[i + 2] &&
        Math.abs(labelBoxes[i + 1] - y) < hh + labelBoxes[i + 3]) return false;
  }
  labelBoxes.push(x, y, hw, hh);
  return true;
}

/* ชื่อดาวที่มีแต่รหัสไบเออร์จาก SIMBAD ("gam Lup") → อักษรกรีกแบบที่นักดาราศาสตร์เขียน ("γ Lup") */
const GREEK = { alf: 'α', bet: 'β', gam: 'γ', del: 'δ', eps: 'ε', zet: 'ζ', eta: 'η', tet: 'θ',
  iot: 'ι', kap: 'κ', lam: 'λ', mu: 'μ', nu: 'ν', ksi: 'ξ', omi: 'ο', pi: 'π', rho: 'ρ',
  sig: 'σ', tau: 'τ', ups: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', ome: 'ω' };
function bayerOf(s) {
  if (s._bay === undefined) {
    // ตัวย่อกลุ่มดาวมีตัวใหญ่ปน (TrA, CMa) · ดาวบางดวงใช้อักษรละตินแทนกรีก (d Cen)
    const m = /^([a-z]{1,3})\.?\s+([A-Z][A-Za-z]{2})$/.exec(s.n);
    s._bay = m ? (GREEK[m[1]] || m[1]) + ' ' + m[2] : null;
  }
  return s._bay;
}

/* ── เส้นกลุ่มดาว ────────────────────────────────────────────────────────
   ลากเส้นเชื่อมดาวจริงในฉากเดียวกับดาว (starScene) จุดปลายเส้นคือตำแหน่งดาวจริง
   ไม่ใช่รูปที่แปะไว้บนทรงกลมท้องฟ้า — พอบินออกจากดวงอาทิตย์ เส้นจะยืดและ
   รูปกลุ่มดาวจะบิดเบี้ยวไปเองตามจริง
   มองจากนอกระบบสุริยะจึงเห็นแบบเดียวกับ NASA Eyes: เส้นสีฟ้าพุ่งกระจายรอบดวงอาทิตย์
   เพราะดาวในกลุ่มเดียวกันอยู่ห่างเราต่างกันเป็นร้อยปีแสง ส่วนที่อยู่ใกล้กล้องจะสว่างกว่า
   ส่วนที่ลึกเข้าไปด้านหลัง เส้นคงอยู่จนดาวจริงจางหายตอนเข้าสู่ฉากกาแล็กซี             */
let consLines = null, consBase = null;
const consLast = { x: NaN, y: NaN, z: NaN, o: NaN };
const consLabels = [];
const CONS_LABELS = 30;
const CONS_RGB = [0.33, 0.62, 1.0];

function buildConstellations() {
  const segs = [];
  for (const c of CONSTELLATIONS) {
    for (let i = 0; i < c.s.length; i += 2) segs.push(c.s[i], c.s[i + 1]);
  }
  const pos = new Float32Array(segs.length * 3);
  for (let i = 0; i < segs.length; i++) {
    const s = STARS[segs[i]];
    pos[i * 3] = s.x; pos[i * 3 + 1] = s.y; pos[i * 3 + 2] = s.z;
  }
  consBase = pos;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
  consLines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false, depthTest: false,
    blending: THREE.AdditiveBlending }));
  consLines.frustumCulled = false;
  starScene.add(consLines);
}

/* ความสว่างรายจุด: ใกล้กล้องสว่าง ลึกเข้าไปจางลง (คิดใหม่เฉพาะตอนกล้องขยับ) */
function shadeConsLines(out, dly) {
  if (consLast.x === starEye.x && consLast.y === starEye.y && consLast.z === starEye.z &&
      Math.abs(consLast.o - out) < 0.002) return;
  consLast.x = starEye.x; consLast.y = starEye.y; consLast.z = starEye.z; consLast.o = out;
  const col = consLines.geometry.attributes.color, a = col.array, p = consBase;
  const ref = Math.max(3, dly);
  for (let i = 0; i < a.length; i += 3) {
    const dv = Math.hypot(p[i] - starEye.x, p[i + 1] - starEye.y, p[i + 2] - starEye.z);
    const near = Math.min(1, 1.35 / (1 + 0.45 * dv / ref));
    const k = 1 - out + out * near;
    a[i] = CONS_RGB[0] * k; a[i + 1] = CONS_RGB[1] * k; a[i + 2] = CONS_RGB[2] * k;
  }
  col.needsUpdate = true;
}

function buildConsLabels() {
  for (let i = 0; i < CONS_LABELS; i++) {
    const node = el('button', 'lbl cons');
    node.innerHTML = `<span class="ring"></span><span class="nm"></span>`;
    node._nm = node.querySelector('.nm');
    node.hidden = true;
    node.addEventListener('click', ev => {
      ev.stopPropagation();
      if (node._ci != null) flyToCons(node._ci);
    });
    labelLayer.appendChild(node);
    consLabels.push(node);
  }
}

function aimAtCons(i) {
  const c = CONSTELLATIONS[i];
  const dx = c.x - starEye.x, dy = c.y - starEye.y, dz = c.z - starEye.z;
  const r = Math.hypot(dx, dy, dz) || 1;
  setCamDir(-dx / r, -dy / r, -dz / r, true);
}

const _cv = new THREE.Vector3();
function updateConstellations() {
  const dly = camState.dist / LY;
  // 0 = อยู่ในระบบสุริยะ เห็นเป็นรูปบนท้องฟ้า · 1 = ออกมามองจากข้างนอก เห็นเป็นโครงสามมิติ
  const out = step01(log10(0.05), log10(3), log10(Math.max(1e-12, dly)));
  const reach = Math.min(1, starFadeR * 1.6);
  const on = S.figures && reach > 0.03;
  if (consLines) {
    consLines.visible = on;
    consLines.material.opacity = (0.24 + 0.61 * out) * reach;
    if (on) shadeConsLines(out, dly);
  }
  if (!on || !S.labels) {
    for (const n of consLabels) setNodeHidden(n, true);
    return;
  }
  const W = innerWidth, H = innerHeight;
  const far = out > 0.5, th = S.lang === 'th';
  const cand = [];
  for (let i = 0; i < CONSTELLATIONS.length; i++) {
    const c = CONSTELLATIONS[i];
    _cv.set(c.x, c.y, c.z).project(starCam);
    if (_cv.z > 1 || Math.abs(_cv.x) > 0.96 || Math.abs(_cv.y) > 0.94) continue;
    cand.push({ i, b: c.b, x: (_cv.x * 0.5 + 0.5) * W, y: (-_cv.y * 0.5 + 0.5) * H });
  }
  cand.sort((a, b) => a.b - b.b);
  const limit = far ? CONS_LABELS : 16;
  const perChar = far ? (th ? 6.4 : 11.2) : (th ? 5.2 : 7.2);
  const alpha = ((0.62 + 0.3 * out) * reach).toFixed(2);
  let k = 0;
  for (const c of cand) {
    if (k >= limit) break;
    const C = CONSTELLATIONS[c.i];
    const txt = th ? C.th : C.la;
    if (!claimLabel(c.x, c.y, labelWidth(txt, perChar), far ? 22 : 16)) continue;
    const node = consLabels[k++];
    node._ci = c.i;
    setNodeHidden(node, false);
    node.classList.toggle('far', far);
    node.classList.toggle('th', th);
    posLabel(node, c.x, c.y);
    if (node._txt !== txt) { node._txt = txt; node._nm.textContent = txt; }
    if (node._op !== alpha) { node._op = alpha; node.style.opacity = alpha; }
  }
  for (; k < CONS_LABELS; k++) setNodeHidden(consLabels[k], true);
}

/* ลำดับการจองที่ของป้าย: ในระบบสุริยะให้ชื่อดาวฤกษ์มาก่อน
   ออกมานอกระบบแล้วให้ชื่อกลุ่มดาวมาก่อน (แบบ Eyes) */
function updateSkyLabels() {
  if (camState.dist / LY > 0.3) { updateConstellations(); updateStarLabels(); }
  else { updateStarLabels(); updateConstellations(); }
}

/* ── ป้ายบอกตำแหน่งในกาแล็กซี ─────────────────────────────────────────
   ฉากกาแล็กซีเป็นแบบจำลองเชิงศิลป์: จานเอ็กซ์โพเนนเชียล + ดุมกลาง + แขนกังหัน
   ลอการิทึม 4 แขน (pitch 0.235) แต่ "ตำแหน่งของเรา" เป็นค่าจริง คือดวงอาทิตย์
   อยู่ห่างใจกลาง 26,000 ปีแสง — และเมื่อไล่รัศมีที่แขนตัดผ่านแนวเดียวกับดวงอาทิตย์
   จะได้ราว 9,600 · 13,900 · 20,100 · 29,200 ปีแสง ซึ่งเรียงตรงกับโครงสร้างจริง
   (นอร์มา → สคูตัม–เซนทอรัส → ซาจิตทาเรียส–คารินา → ดวงอาทิตย์ → เพอร์ซิอัส)
   จึงติดชื่อแขนตามลำดับนั้นได้ โดยระบุไว้ชัดว่ารูปร่างเป็นแบบจำลอง ไม่ใช่แผนที่สำรวจ */
const GAL_PITCH = 0.235;
const galMarks = [];
const galMarkNodes = [];

function buildGalaxyMarks() {
  // r ที่แขนแต่ละเส้นตัดผ่านแนวอะซิมุทของดวงอาทิตย์ (th = π ในพิกัดของกลุ่มกาแล็กซี)
  const at = (rSun, dth) => {
    const th = Math.PI + dth;
    const r = rSun * Math.exp(GAL_PITCH * dth);
    return { r, th };
  };
  const marks = [
    { key: 'gCentre',      r: 0,         th: 0,             big: true },
    { key: 'gNorma',       r: 17.5,      th: 0.72 },
    { key: 'gScutum',      r: 21.0,      th: -1.15 },
    { key: 'gSagittarius', r: 22.0,      th: Math.PI - 0.85 },
    { key: 'gPerseus',     r: 33.5,      th: Math.PI + 0.65 },
    { key: 'gSun',         r: SUN_R_GAL, th: Math.PI,       big: true }
  ];
  const P = new THREE.Vector3(
    Math.cos(29.81 * DEG) * Math.cos(180.02 * DEG),
    Math.cos(29.81 * DEG) * Math.sin(180.02 * DEG),
    Math.sin(29.81 * DEG));
  const C = new THREE.Vector3(
    Math.cos(-5.54 * DEG) * Math.cos(266.84 * DEG),
    Math.cos(-5.54 * DEG) * Math.sin(266.84 * DEG),
    Math.sin(-5.54 * DEG));
  C.addScaledVector(P, -C.dot(P)).normalize();
  const Q = new THREE.Vector3().crossVectors(P, C).normalize();
  for (const m of marks) {
    const x = m.r * Math.cos(m.th), y = m.r * Math.sin(m.th);
    galMarks.push({
      key: m.key, big: !!m.big,
      v: new THREE.Vector3().addScaledVector(C, x).addScaledVector(Q, y)
    });
  }
  galMarks.push({ key: 'gHalo', big: false, v: P.clone().multiplyScalar(230) });   // ป้ายฮาโลสสารมืด ลอยเหนือระนาบกาแล็กซี

  // วงโคจรของดวงอาทิตย์รอบใจกลางกาแล็กซี (รอบละราว 230 ล้านปี)
  const pts = [];
  for (let i = 0; i <= 180; i++) {
    const a = i / 180 * Math.PI * 2;
    pts.push(new THREE.Vector3()
      .addScaledVector(C, SUN_R_GAL * Math.cos(a))
      .addScaledVector(Q, SUN_R_GAL * Math.sin(a)));
  }
  const ring = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xffb454, transparent: true, opacity: 0.2, depthWrite: false }));
  ring.frustumCulled = false;
  galScene.add(ring);
  galSunRing = ring;

  for (let i = 0; i < galMarks.length; i++) {
    const node = el('button', 'lbl gal' + (galMarks[i].big ? ' big' : ''));
    node.innerHTML = `<span class="ring"></span><span class="nm"></span>`;
    node._nm = node.querySelector('.nm');
    node.hidden = true;
    labelLayer.appendChild(node);
    node.addEventListener('click', ev => { ev.stopPropagation(); selectDeep(0); });   // กดป้ายในกาแล็กซี = ดูข้อมูลทางช้างเผือก
    galMarkNodes.push(node);
  }
}

let galSunRing = null;
const _gv = new THREE.Vector3();
function updateGalaxyMarks() {
  const t = L();
  if (galHalo) galHalo.material.uniforms.camPos.value.copy(galCam.position);
  const show = S.galaxy && galFade > 0.12;
  if (galSunRing) {
    galSunRing.visible = show;
    // วงนี้ผ่านตัวเราพอดี มองจากใกล้ ๆ จึงกลายเป็นเส้นตรงพาดทั้งจอ ให้โผล่เมื่อถอยไกลจนเห็นเป็นวง
    galSunRing.material.opacity = 0.22 * galFade * step01(log10(800), log10(5000), log10(Math.max(1e-12, camState.dist / LY)));
  }
  if (!show || !S.labels) {
    for (const n of galMarkNodes) setNodeHidden(n, true);
    return;
  }
  const W = innerWidth, H = innerHeight;
  const gOp = Math.min(1, galFade * 1.5).toFixed(2);
  for (let i = 0; i < galMarks.length; i++) {
    const m = galMarks[i], node = galMarkNodes[i];
    if (m.key === 'gHalo' && (!galHalo || galHalo.material.uniforms.fade.value < 0.08)) { setNodeHidden(node, true); continue; }
    _gv.copy(m.v).project(galCam);
    if (_gv.z > 1 || _gv.z < -1 || Math.abs(_gv.x) > 1 || Math.abs(_gv.y) > 1) { setNodeHidden(node, true); continue; }
    const gx = (_gv.x * 0.5 + 0.5) * W, gy = (-_gv.y * 0.5 + 0.5) * H;
    const txt = t[m.key];
    if (!claimLabel(gx, gy, labelWidth(txt, 7.6) + 14, 18)) { setNodeHidden(node, true); continue; }
    setNodeHidden(node, false);
    posLabel(node, gx, gy);
    if (node._txt !== txt) { node._txt = txt; node._nm.textContent = txt; }
    if (node._op !== gOp) { node._op = gOp; node.style.opacity = gOp; }
  }
}

/* ── ไกลกว่าทางช้างเผือก ────────────────────────────────────────────────
   ฉากที่ห้า: 1 หน่วย = 1 ล้านปีแสง ในพิกัดสุริยวิถี · กล้องยืนที่ตำแหน่งจริงของผู้ชม
   · กาแล็กซีมีชื่อ (deep.js) — ภาพปั้นตามชนิดด้วยโค้ด ขนาดตามเส้นผ่านศูนย์กลางจริง
     จานของกาแล็กซีกังหันวางเอียงในสามมิติ ตามมุมแกนยาวบนท้องฟ้าและอัตราส่วนแกนที่วัดได้
   · แผนที่กาแล็กซีจริง 43,439 แห่งจาก 2MASS Redshift Survey (cosmic.js โหลดตอนซูมออกไกลครั้งแรก)
   · ขอบเอกภพที่สังเกตได้ เคลือบด้วยแผนที่รังสีไมโครเวฟพื้นหลังจากข้อมูล WMAP ของ NASA (cmb.jpg)       */
const MLY = 1e6;                      // ปีแสงต่อหนึ่งหน่วยของฉากนี้
const OBS_RADIUS = 46500;             // รัศมีเอกภพที่สังเกตได้ (ล้านปีแสง)
let deepScene, deepCam, deepFade = 0, obsShell = null;
let cosmicPts = null, cosmicState = 0, cmbState = 0;
let webPts = null, webState = 0, cosmicRaw = null;   // ใยสสารมืด: 0 ยังไม่สร้าง · 1 กำลังคำนวณ · 2 พร้อม
const deepNodes = [];
const deepSprites = [];
const deepHalos = [];
let deepSel = -1;                     // ลำดับใน deepSprites ที่กำลังดูข้อมูล (0 = ทางช้างเผือก · −1 = ไม่ได้เลือก)

/* แกนของทางช้างเผือกในพิกัดสุริยวิถี: C = ทิศใจกลาง · Q = ทิศ l = 90° · P = ขั้วเหนือกาแล็กซี */
function galBasis() {
  const P = new THREE.Vector3(Math.cos(29.81 * DEG) * Math.cos(180.02 * DEG),
    Math.cos(29.81 * DEG) * Math.sin(180.02 * DEG), Math.sin(29.81 * DEG));
  const C = new THREE.Vector3(Math.cos(-5.54 * DEG) * Math.cos(266.84 * DEG),
    Math.cos(-5.54 * DEG) * Math.sin(266.84 * DEG), Math.sin(-5.54 * DEG));
  C.addScaledVector(P, -C.dot(P)).normalize();
  const Q = new THREE.Vector3().crossVectors(P, C).normalize();
  return { P, C, Q };
}

function deepGlowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,252,240,.95)');
  gr.addColorStop(0.18, 'rgba(226,232,246,.55)');
  gr.addColorStop(0.48, 'rgba(150,175,220,.16)');
  gr.addColorStop(1, 'rgba(120,150,200,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ภาพกาแล็กซีตามชนิด — ปั้นจากสูตรแบบฟลอกคิวเลนต์/อินทรีย์สำหรับกาแล็กซีทั่วไปและโหมดออฟไลน์ · เก็บผ้าใบไว้ใช้ทำรูปในแผงข้อมูลด้วย */
const GAL_TEX = {};
/* โครงสร้างขนาดใหญ่ (มหากระจุก · กำแพง · ช่องว่าง) วาดเป็นเส้นประบอกขอบเขตโดยประมาณ ไม่ใช่ภาพของวัตถุ */
const LSS_TYPES = new Set(['supercluster', 'wall', 'void']);
function galaxyTex(type) {
  if (GAL_TEX[type]) return GAL_TEX[type];
  const N = LSS_TYPES.has(type) ? 512 : 384, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data;
  let seed = 977 + type.length * 7919;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed / 0x7fffffff);
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy), c1 = hash(ix, iy + 1), d1 = hash(ix + 1, iy + 1);
    return (a + (b - a) * ux) * (1 - uy) + (c1 + (d1 - c1) * ux) * uy;
  };
  const fbm = (x, y) => vnoise(x, y) * 0.54 + vnoise(x * 2.07 + 13.1, y * 2.07 + 7.7) * 0.30 + vnoise(x * 4.19 + 29.3, y * 4.19 + 19.4) * 0.16;

  const blobs = [];
  const nBlob = type === 'irregular' ? 68 : type === 'cluster' ? 92 : type === 'ring' ? 54 : type === 'dwarf' ? 42 : 0;
  for (let k = 0; k < nBlob; k++) {
    const a = rnd() * Math.PI * 2;
    const rr = type === 'ring' ? 0.60 + (rnd() - 0.5) * 0.11
      : type === 'dwarf' ? Math.pow(rnd(), 0.55) * 0.52
      : Math.pow(rnd(), 0.72) * 0.74;
    blobs.push([Math.cos(a) * rr * (type === 'irregular' ? 1.05 : 1), Math.sin(a) * rr * (type === 'irregular' ? 0.72 : 1),
      (type === 'dwarf' ? 0.014 : 0.024) + rnd() * (type === 'cluster' ? 0.042 : type === 'dwarf' ? 0.025 : 0.062),
      0.35 + rnd() * 0.85, rnd()]);
  }
  const knots = [];
  if (type === 'spiral' || type === 'barred' || type === 'merger') {
    const nK = type === 'merger' ? 32 : 42;
    for (let k = 0; k < nK; k++) {
      const r0 = type === 'barred' ? 0.27 : 0.11;
      const rr = r0 + Math.pow(rnd(), 0.82) * (0.72 - r0);
      const armIdx = k % 2;
      const thBase = Math.log(Math.max(rr, r0) / r0) / 0.29 + armIdx * Math.PI + (rnd() - 0.5) * 0.34;
      knots.push([Math.cos(thBase) * rr, Math.sin(thBase) * rr, 0.015 + rnd() * 0.024, 0.45 + rnd() * 0.75, rnd()]);
    }
  }

  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1;
    const r = Math.hypot(u, v), th = Math.atan2(v, u);
    let R = 0, G = 0, B = 0;
    const add = (i, cr, cg, cb) => { R += i * cr; G += i * cg; B += i * cb; };
    const edge = 1 - sm(0.76, 0.985, r);
    if (type === 'spiral' || type === 'barred') {
      const n1 = fbm(u * 4.5 + 3.2, v * 4.5 + 1.8);
      const n2 = fbm(u * 9.2 - 5.1, v * 9.2 + 4.3);
      const bulge = Math.exp(-Math.pow(r / 0.115, 1.7)) * 1.35 + Math.exp(-r / 0.22) * 0.28;
      const disc = Math.exp(-r / 0.31);
      const r0 = type === 'barred' ? 0.27 : 0.07;
      const warp = (n1 - 0.5) * 0.55;
      const ph = th - Math.log(Math.max(r, r0) / r0) / 0.29 + warp;
      const arm1 = Math.pow(0.5 + 0.5 * Math.cos(2 * ph), 2.6);
      const arm2 = Math.pow(0.5 + 0.5 * Math.cos(4 * ph + 0.8), 2.8) * 0.34;
      const floc = 0.58 + 0.85 * n2;
      const amt = sm(type === 'barred' ? 0.22 : 0.07, 0.32, r) * (1 - sm(0.66, 0.96, r));
      const dustLane = Math.pow(0.5 + 0.5 * Math.cos(2 * (ph + 0.34)), 7.0) * (0.55 + 0.75 * n2) * amt;
      const dust = 1 - 0.68 * dustLane;
      const warmMix = Math.exp(-r / 0.34);
      const armI = disc * (0.18 + (0.98 * arm1 + arm2) * floc * amt) * dust * edge;
      add(armI, 0.60 + 0.34 * warmMix, 0.75 + 0.14 * warmMix, 1.0 - 0.24 * warmMix);
      // ฝุ่นอุ่นอ่อน ๆ แนวขอบด้านในของแขน
      add(disc * dustLane * 0.14 * edge, 0.75, 0.48, 0.28);
      add(bulge * edge, 1.0, 0.89, 0.70);
      if (type === 'barred') {
        const ca = Math.cos(0.32), sa = Math.sin(0.32);
        const bu = u * ca + v * sa, bv = -u * sa + v * ca;
        const bar = Math.exp(-((bu / 0.31) ** 2) - (bv / 0.068) ** 2) * (0.85 + 0.25 * n1);
        add(bar * edge, 1.0, 0.87, 0.68);
      }
      for (const [kx, ky, ks, ki, kc] of knots) {
        const d2 = (u - kx) ** 2 + (v - ky) ** 2;
        if (d2 > ks * ks * 8) continue;
        const q = Math.exp(-d2 / (ks * ks)) * ki * 0.42 * edge;
        if (kc > 0.52) add(q, 1.0, 0.44, 0.66); else add(q, 0.68, 0.86, 1.0);
      }
    } else if (type === 'elliptical') {
      const n1 = fbm(u * 5.0 + 1.1, v * 5.0 + 2.3);
      const I = Math.min(1.65, 0.048 * Math.exp(-7.45 * (Math.pow(Math.max(r, 0.004) / 0.40, 0.25) - 1)));
      const outerWarm = 1 - Math.min(1, r * 0.9);
      add(I * (0.92 + 0.14 * n1) * edge, 1.0, 0.84 + 0.07 * outerWarm, 0.60 + 0.14 * outerWarm);
      const gc = hash(Math.floor(u * 95), Math.floor(v * 95)) > 0.9965 ? Math.exp(-r / 0.42) * 0.55 * edge : 0;
      add(gc, 1.0, 0.92, 0.80);
    } else if (type === 'lenticular') {
      const n1 = fbm(u * 6.0, v * 6.0);
      add(Math.exp(-Math.pow(r / 0.14, 1.7)) * 1.28 * edge, 1.0, 0.90, 0.72);
      const ringDust = 1 - 0.42 * Math.exp(-(((r - 0.39) / 0.048) ** 2)) * (0.65 + 0.55 * n1);
      add(Math.exp(-r / 0.27) * 0.46 * edge * ringDust, 0.96, 0.89, 0.78);
    } else if (type === 'irregular') {
      const n1 = fbm(u * 3.8 + 4.1, v * 3.8 - 2.2);
      const n2 = fbm(u * 8.5 - 1.7, v * 8.5 + 3.6);
      const env = Math.exp(-Math.hypot(u * 0.92, v * 1.32) / 0.33) * (0.35 + 0.95 * n1) * (0.65 + 0.55 * n2);
      add(env * 0.46 * edge, 0.68, 0.80, 1.0);
      for (const [bx, by, bs, bi, bc] of blobs) {
        const d2 = (u - bx) ** 2 + (v - by) ** 2;
        if (d2 > bs * bs * 8) continue;
        const q = Math.exp(-d2 / (bs * bs)) * bi * 0.68 * edge;
        if (bc > 0.78) add(q, 1.0, 0.42, 0.64); else if (bc > 0.55) add(q, 0.96, 0.90, 0.80); else add(q, 0.62, 0.80, 1.0);
      }
    } else if (type === 'dwarf') {
      const n1 = fbm(u * 6.5 + 2.4, v * 6.5 - 1.9);
      add(Math.exp(-((r / 0.38) ** 2)) * (0.48 + 0.26 * n1) * edge, 0.94, 0.89, 0.80);
      for (const [bx, by, bs, bi] of blobs) {
        const d2 = (u - bx) ** 2 + (v - by) ** 2;
        if (d2 > bs * bs * 7) continue;
        add(Math.exp(-d2 / (bs * bs)) * bi * 0.22 * edge, 0.96, 0.92, 0.85);
      }
    } else if (type === 'ring') {
      const n1 = fbm(u * 6.0 + 1.5, v * 6.0 - 2.1);
      add(Math.exp(-Math.pow(r / 0.125, 1.8)) * 1.25 * edge, 1.0, 0.86, 0.58);
      const spoke = (0.5 + 0.5 * Math.cos(th * 7 + r * 6)) * sm(0.14, 0.25, r) * (1 - sm(0.52, 0.62, r)) * 0.16 * n1;
      add(spoke * edge, 0.92, 0.78, 0.66);
      const ringW = Math.exp(-(((r - 0.60) / (0.068 + 0.02 * n1)) ** 2)) * (0.62 + 0.68 * n1);
      add(ringW * 0.82 * edge, 0.58, 0.78, 1.0);
      for (const [bx, by, bs, bi, bc] of blobs) {
        const d2 = (u - bx) ** 2 + (v - by) ** 2;
        if (d2 > bs * bs * 7) continue;
        const q = Math.exp(-d2 / (bs * bs * 0.38)) * bi * 0.52 * edge;
        if (bc > 0.72) add(q, 1.0, 0.45, 0.64); else add(q, 0.68, 0.84, 1.0);
      }
    } else if (type === 'merger') {
      const n1 = fbm(u * 5.2 + 2.7, v * 5.2 - 1.3);
      for (const [cx, cy, sgn] of [[-0.21, -0.06, 1], [0.22, 0.07, -1]]) {
        const du = u - cx, dv = v - cy, rc = Math.hypot(du, dv), tc = Math.atan2(dv, du);
        add(Math.exp(-Math.pow(rc / 0.095, 1.7)) * 1.18 * edge, 1.0, 0.89, 0.72);
        add(Math.exp(-rc / 0.17) * (0.38 + 0.28 * n1) * edge, 0.76, 0.84, 1.0);
        let dph = (tc - sgn * Math.log(Math.max(rc, 0.08) / 0.08) / 0.52 + (n1 - 0.5) * 0.4) % (Math.PI * 2);
        if (dph < -Math.PI) dph += Math.PI * 2; else if (dph > Math.PI) dph -= Math.PI * 2;
        const tail = Math.exp(-(dph * dph) / 0.065) * sm(0.09, 0.28, rc) * (1 - sm(0.56, 0.94, rc)) * (0.55 + 0.65 * n1);
        add(tail * 0.70 * edge, 0.64, 0.80, 1.0);
      }
      // จุดกำเนิดดาวสว่างตรงเขตชนกัน
      add(Math.exp(-((u / 0.18) ** 2 + (v / 0.11) ** 2)) * n1 * 0.42 * edge, 1.0, 0.52, 0.72);
    } else if (type === 'quasar') {
      add(Math.exp(-((r / 0.032) ** 2)) * 2.3 + Math.exp(-r / 0.12) * 0.36, 0.82, 0.95, 1.0);
      add(Math.exp(-((r / 0.22) ** 2)) * 0.22 * edge, 1.0, 0.85, 0.68);
      add((Math.exp(-Math.abs(u) / 0.011) * Math.exp(-Math.abs(v) / 0.44) + Math.exp(-Math.abs(v) / 0.011) * Math.exp(-Math.abs(u) / 0.44)) * 0.48 * edge, 0.80, 0.95, 1.0);
      // ลำเจ็ตเอียงจาง ๆ
      const ju = u * 0.82 + v * 0.57, jv = -u * 0.57 + v * 0.82;
      add(Math.exp(-Math.abs(jv) / 0.018) * Math.exp(-Math.abs(ju) / 0.55) * sm(0.05, 0.18, Math.abs(ju)) * 0.32 * edge, 0.56, 0.84, 1.0);
    } else if (type === 'distant') {
      const n1 = fbm(u * 8.0, v * 8.0);
      add(Math.exp(-((r / 0.16) ** 2)) * 1.15 * edge, 1.0, 0.62, 0.42);
      add(Math.exp(-r / 0.26) * (0.28 + 0.16 * n1) * edge, 1.0, 0.38, 0.24);
    } else if (type === 'supercluster' || type === 'void') {
      // เส้นประรอบวงที่ขอบ (รัศมี 0.96) · มหากระจุกสีทอง ช่องว่างสีฟ้า — ไม่ระบายข้างใน ไม่งั้นเป็นแผ่นเทาบังแผนที่จุด
      const dash = sm(-0.3, 0.3, Math.cos(th * 48));
      const rim = Math.exp(-(((r - 0.96) / 0.006) ** 2)) * (0.2 + 0.8 * dash);
      if (type === 'void') add(rim * 0.85, 0.6, 0.72, 1.0);
      else add(rim * 0.85, 1.0, 0.86, 0.6);
    } else if (type === 'wall') {
      // แถบยาว: แกนยาวตามแนวนอนของภาพ (หมุนไปตามมุม pa บนท้องฟ้า)
      const q = Math.hypot(u / 0.94, v / 0.3), qa = Math.atan2(v / 0.3, u / 0.94);
      const dash = sm(-0.3, 0.3, Math.cos(qa * 48));
      add(Math.exp(-(((q - 1) / 0.022) ** 2)) * (0.2 + 0.8 * dash) * 0.85, 1.0, 0.86, 0.6);
    } else {                                                         // กระจุกกาแล็กซี
      add(Math.exp(-r / 0.34) * 0.24 * edge, 0.96, 0.90, 0.80);
      add(Math.exp(-((r / 0.08) ** 2)) * 0.85 * edge, 1.0, 0.88, 0.68);
      for (const [bx, by, bs, bi, bc] of blobs) {
        const d2 = (u - bx) ** 2 + (v - by) ** 2;
        if (d2 > bs * bs * 6) continue;
        const q = Math.exp(-d2 / (bs * bs * 0.22)) * bi * 0.92 * edge;
        if (bc > 0.75) add(q, 0.72, 0.84, 1.0); else add(q, 1.0, 0.88, 0.68);
      }
    }
    const i = (y * N + x) * 4;
    d[i] = Math.min(255, R * 255); d[i + 1] = Math.min(255, G * 255); d[i + 2] = Math.min(255, B * 255); d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  GAL_TEX[type] = t;
  return t;
}

/* ภาพถ่ายจริงจาก NASA / ESA Hubble / JWST / ESO / Gemini สำหรับกาแล็กซีเด่น 25 แห่ง (รวมทางช้างเผือก)
   mode 'plane' = ภาพหน้าตรง วางบนระนาบเอียงสามมิติจริง · 'sprite' = ภาพเอียง/ตะแคงมาแล้ว หันรับกล้องไม่ให้บีบซ้ำ */
const DEEP_HD = {
  home:            { file: 'textures/milkyway.jpg',             mode: 'plane',  rotZ: -Math.PI / 2, scale: 1.14, preload: true },
  m31:             { file: 'textures/gal_m31.jpg',              mode: 'sprite', scale: 1.24, preload: true },
  m33:             { file: 'textures/gal_m33.jpg',              mode: 'sprite', scale: 1.22, preload: true },
  lmc:             { file: 'textures/gal_lmc.jpg',              mode: 'sprite', scale: 1.18, preload: true },
  smc:             { file: 'textures/gal_smc.jpg',              mode: 'sprite', scale: 1.18, preload: true },
  m51:             { file: 'textures/gal_m51.jpg',              mode: 'plane',  scale: 1.22 },
  m101:            { file: 'textures/gal_m101.jpg',             mode: 'plane',  scale: 1.18 },
  m104:            { file: 'textures/gal_m104.jpg',             mode: 'sprite', scale: 1.26 },
  m81:             { file: 'textures/gal_m81.jpg',              mode: 'sprite', scale: 1.24 },
  m82:             { file: 'textures/gal_m82.jpg',              mode: 'sprite', scale: 1.24 },
  ngc5128:         { file: 'textures/gal_ngc5128.jpg',          mode: 'sprite', scale: 1.20 },
  m83:             { file: 'textures/gal_m83.jpg',              mode: 'plane',  scale: 1.16 },
  ngc253:          { file: 'textures/gal_ngc253.jpg',           mode: 'sprite', scale: 1.26 },
  m64:             { file: 'textures/gal_m64.jpg',              mode: 'sprite', scale: 1.20 },
  m63:             { file: 'textures/gal_m63.jpg',              mode: 'sprite', scale: 1.20 },
  m74:             { file: 'textures/gal_m74.jpg',              mode: 'plane',  scale: 1.18 },
  ngc1300:         { file: 'textures/gal_ngc1300.jpg',          mode: 'sprite', scale: 1.24 },
  ngc4038:         { file: 'textures/gal_ngc4038.jpg',          mode: 'sprite', scale: 1.22 },
  cartwheelgalaxy: { file: 'textures/gal_cartwheelgalaxy.jpg',  mode: 'sprite', scale: 1.22 },
  hoagsobject:     { file: 'textures/gal_hoagsobject.jpg',      mode: 'plane',  scale: 1.18 },
  m87:             { file: 'textures/gal_m87.jpg',              mode: 'sprite', scale: 1.22 },
  ngc6946:         { file: 'textures/gal_ngc6946.jpg',          mode: 'plane',  scale: 1.18 },
  ngc7318:         { file: 'textures/gal_ngc7318.jpg',          mode: 'sprite', scale: 1.24 },
  arp273:          { file: 'textures/gal_arp273.jpg',           mode: 'sprite', scale: 1.24 },
  ugc10214:        { file: 'textures/gal_ugc10214.jpg',         mode: 'sprite', scale: 1.28 },
};
const deepHdState = {};   // key -> 0/undef ยังไม่โหลด · 1 กำลังโหลด · 2 พร้อม · -1 ล้มเหลว (ใช้ภาพสูตรต่อ)
const deepHdByKey = {};   // key -> { sp, o }
let deepHdLoader = null;
let deepLocalPreloaded = false;

function requestDeepHD(key) {
  const cfg = DEEP_HD[key];
  if (!cfg || deepHdState[key]) return;
  const entry = deepHdByKey[key];
  if (!entry) return;
  deepHdState[key] = 1;
  if (!deepHdLoader) deepHdLoader = new THREE.TextureLoader();
  deepHdLoader.load(cfg.file, tx => {
    tx.encoding = THREE.sRGBEncoding;
    tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    tx.needsUpdate = true;
    const sp = entry.sp;
    sp.material.map = tx;
    sp.material.needsUpdate = true;
    sp.userData.hdReady = true;
    sp.userData.hdScale = cfg.scale || 1.18;
    if (cfg.rotZ && !sp.userData.rotApplied) {
      sp.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), cfg.rotZ));
      sp.userData.rotApplied = true;
    }
    deepHdState[key] = 2;
    // อัปเดตรูปย่อในแผงข้อมูลทันทีถ้ากำลังเปิดดูกาแล็กซีนี้
    if (deepSel >= 0) {
      const selO = deepSprites[deepSel].o;
      const selKey = selO.home ? 'home' : selO.id;
      if (selKey === key) {
        const sw = $('#pane-info .obj-swatch');
        if (sw) sw.style.background = `#04060a url("${cfg.file}") center/cover`;
      }
    }
  }, undefined, () => {
    deepHdState[key] = -1;
  });
}

/* จานกาแล็กซีเอียงในสามมิติ: แกนยาวตามมุมบนท้องฟ้า (pa) · มุมเอียงจากอัตราส่วนแกน (ar = cos i) */
const FLAT_TYPES = new Set(['spiral', 'barred', 'lenticular', 'ring', 'irregular', 'merger', 'wall']);
function discQuat(o, north) {
  const l = new THREE.Vector3(o.x, o.y, o.z).normalize();
  const n = north.clone().addScaledVector(l, -north.dot(l)).normalize();     // ทิศเหนือบนท้องฟ้า ณ ตำแหน่งนั้น
  const e = new THREE.Vector3().crossVectors(n, l);                          // ทิศตะวันออก
  const pa = (o.pa || 0) * DEG, inc = Math.acos(Math.max(0.12, Math.min(1, o.ar || 1)));
  const m = n.clone().multiplyScalar(Math.cos(pa)).addScaledVector(e, Math.sin(pa));
  const s = n.clone().multiplyScalar(-Math.sin(pa)).addScaledVector(e, Math.cos(pa));
  const nrm = l.clone().multiplyScalar(Math.cos(inc)).addScaledVector(s, Math.sin(inc));
  const v = new THREE.Vector3().crossVectors(nrm, m);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(m, v, nrm));
}

function buildDeep() {
  deepScene = new THREE.Scene();
  deepCam = new THREE.PerspectiveCamera(48, 1, 1e-4, 4e6);
  deepCam.up.set(0, 0, 1);
  const GB = galBasis();
  const north = new THREE.Vector3(0, Math.sin(OBLIQ), Math.cos(OBLIQ));      // ขั้วฟ้าเหนือในพิกัดสุริยวิถี
  const plane = new THREE.PlaneGeometry(1, 1);

  // ทางช้างเผือกเอง อยู่ที่จุดกำเนิดของฉากนี้ วางจานตามระนาบกาแล็กซีจริง
  const home = { th: null, en: null, x: 0, y: 0, z: 0, dly: 100000, t: 'barred', home: true };
  const all = [home].concat(DEEP);
  for (const o of all) {
    const hdKey = o.home ? 'home' : o.id;
    const hdCfg = DEEP_HD[hdKey];
    const flat = hdCfg ? hdCfg.mode === 'plane' : (o.home || FLAT_TYPES.has(o.t));
    const matOpt = { map: galaxyTex(o.home ? 'barred' : o.t), transparent: true, blending: THREE.AdditiveBlending,
      depthWrite: false, depthTest: false, opacity: 0 };
    let obj;
    if (flat) {
      obj = new THREE.Mesh(plane, new THREE.MeshBasicMaterial(Object.assign(matOpt, { side: THREE.DoubleSide })));
      if (o.home) obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(GB.C, GB.Q, GB.P));
      else obj.quaternion.copy(discQuat(o, north));
    } else {
      obj = new THREE.Sprite(new THREE.SpriteMaterial(matOpt));
    }
    obj.position.set(o.x, o.y, o.z);
    obj.frustumCulled = false;
    deepScene.add(obj);
    const entry = { sp: obj, o };
    deepSprites.push(entry);
    if (hdCfg) deepHdByKey[hdKey] = entry;
    const idx = deepSprites.length - 1;
    const node = el('button', 'lbl deep' + (o.home || o.de || o.t === 'cluster' || LSS_TYPES.has(o.t) ? ' big' : ''));
    node.innerHTML = `<span class="ring"></span><span class="nm"></span>`;
    node._nm = node.querySelector('.nm');
    node.hidden = true;
    node.addEventListener('click', ev => { ev.stopPropagation(); flyTo('g', idx); });
    labelLayer.appendChild(node);
    deepNodes.push(node);
  }

  // ฮาโลสสารมืดของทางช้างเผือกและแอนดรอเมดา (สีม่วงสมมุติ) กว้างราว 1.3 และ 1.6 ล้านปีแสง — ขอบเกือบแตะกัน
  const haloTex = new THREE.CanvasTexture(glowTexture([[0, 'rgba(150,110,255,.5)'], [0.35, 'rgba(120,90,240,.2)'],
    [0.75, 'rgba(100,80,220,.05)'], [1, 'rgba(90,70,200,0)']], 128));
  for (const o of all) {
    if (!(o.home || o.id === 'm31')) continue;
    const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 }));
    hs.position.set(o.x, o.y, o.z);
    hs.scale.setScalar(o.home ? 1.3 : 1.6);
    hs.frustumCulled = false;
    deepScene.add(hs);
    deepHalos.push(hs);
  }

  // กาแล็กซีใกล้ที่วัดระยะจริงแต่ไม่มีป้ายชื่อ (UNGC ใน deep.js) — มากับหน้าเว็บเลย จึงสร้างตอนบูต
  // ซึ่งพลอยคอมไพล์เชเดอร์ของแผนที่จุดทุกชุดไว้ด้วย (2MRS กับ SDSS/6dF ใช้โปรแกรมเดียวกัน)
  {
    const LV = typeof LOCALV !== 'undefined' ? LOCALV : { n: 0, scale: 1, pos: '', cm: '' };
    const p16 = new Int16Array(b64u8(LV.pos).buffer, 0, LV.n * 3), cm = b64u8(LV.cm);
    const pos = new Float32Array(Math.max(1, LV.n) * 3), col = new Float32Array(Math.max(1, LV.n) * 3), lum = new Float32Array(Math.max(1, LV.n));
    for (let i = 0; i < LV.n; i++) {
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = p16[i * 3 + k] * LV.scale;
      const pc = GAL_PAL[cm[i * 2]] || GAL_PAL[0];
      col.set(pc, i * 3);
      lum[i] = Math.pow(10, -0.4 * (cm[i * 2 + 1] / 25 - 27 + 24));
    }
    localPts = galPoints(pos, col, lum, 1);
  }


  /* ใยสสารมืด — กลุ่มอนุภาคที่สุ่มตามสนามความหนาแน่นซึ่งคำนวณจากกาแล็กซีจริงใน 2MRS (ดู buildWeb)
     สร้างวัตถุเปล่าไว้ตั้งแต่ต้น เชเดอร์จะได้ถูกคอมไพล์พร้อมฉากอื่นตอนโหลด แล้วค่อยสลับบัฟเฟอร์เมื่อคำนวณเสร็จ
     สีเทาขาวเป็นสีสมมุติ — สสารมืดไม่เปล่งแสงและไม่บังแสง จึงมองไม่เห็นด้วยกล้องใด ๆ */
  {
    const g0 = new THREE.BufferGeometry();
    g0.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    g0.setAttribute('dens', new THREE.BufferAttribute(new Float32Array(1), 1));
    webPts = new THREE.Points(g0, new THREE.ShaderMaterial({
      uniforms: { fade: { value: 0 }, scale: { value: 1 } },
      vertexShader: `attribute float dens; uniform float fade; uniform float scale;
        varying float vA;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float d = max(-mv.z, 1.0);
          // ขนาดที่ควรเป็นตามระยะ แล้วบีบให้อยู่ในช่วง 1.8–5 พิกเซล: เล็กกว่านี้จะเห็นเป็นเม็ดทราย
          // ใหญ่กว่านี้เปลืองการวาดเกินจำเป็น · จุดที่ถูกบีบให้เล็กลงต้องหรี่ตามพื้นที่ที่หายไปด้วย
          // ความสว่างพื้นผิวของโครงสร้างจึงคงเดิมไม่ว่าอยู่ใกล้หรือไกล
          float ideal = scale * 900.0 / d;
          float sz = clamp(ideal, 1.8, 4.0);
          float k = min(1.0, ideal / sz);
          gl_PointSize = sz;
          vA = fade * dens * k * k;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA;
        void main(){
          float q = length(gl_PointCoord - 0.5);
          if (q > 0.5) discard;
          gl_FragColor = vec4(vec3(0.70, 0.73, 0.82) * smoothstep(0.5, 0.0, q) * vA, 1.0);
        }`,
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
    }));
    webPts.frustumCulled = false;
    webPts.renderOrder = -8;
    webPts.visible = false;
    deepScene.add(webPts);
  }
  const obsNode = el('button', 'lbl deep big');
  obsNode.id = 'obsLabel';
  obsNode.innerHTML = '<span class="ring"></span><span class="nm"></span>';
  obsNode._nm = obsNode.querySelector('.nm');
  obsNode.hidden = true;
  labelLayer.appendChild(obsNode);

  // ขอบเอกภพที่สังเกตได้: ทรงกลมเคลือบแผนที่รังสีไมโครเวฟพื้นหลัง
  // ภาพเก็บเป็นพิกัดกาแล็กซี (u = l/360, v = b) จึงแปลงทิศในเชเดอร์ด้วยแกน C Q P
  obsShell = new THREE.Mesh(new THREE.SphereGeometry(OBS_RADIUS, 96, 48), new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, opacity: { value: 0 }, uHas: { value: 0 },
      uC: { value: GB.C }, uQ: { value: GB.Q }, uP: { value: GB.P } },
    vertexShader: `varying vec3 vDir;
      void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform float opacity; uniform float uHas;
      uniform vec3 uC; uniform vec3 uQ; uniform vec3 uP; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float l = atan(dot(uQ, d), dot(uC, d));
        float b = asin(clamp(dot(uP, d), -1.0, 1.0));
        vec2 uv = vec2(fract(l / 6.2831853), 0.5 + b / 3.1415927);
        gl_FragColor = vec4(texture2D(map, uv).rgb * uHas, opacity * uHas);
      }`,
    transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide
  }));
  obsShell.renderOrder = -10;
  obsShell.frustumCulled = false;
  obsShell.visible = false;
  deepScene.add(obsShell);
}

function loadCmb() {
  cmbState = 1;
  new THREE.TextureLoader().load('cmb.jpg', tx => {
    tx.minFilter = THREE.LinearFilter;        // ไม่ใช้ mipmap — ไม่งั้นรอยต่อ l = 0/360 จะเป็นเส้น
    tx.generateMipmaps = false;
    tx.wrapS = THREE.RepeatWrapping;
    obsShell.material.uniforms.map.value = tx;
    obsShell.material.uniforms.uHas.value = 1;
    cmbState = 2;
  }, undefined, () => { cmbState = -1; });
}

/* ── แผนที่จุดกาแล็กซีจริง ──────────────────────────────────────────────
   สามชุด ใช้เชเดอร์ตัวเดียวกัน: จุดละกาแล็กซี สีตามชนิด/สีจริง ขนาดตามความสว่างจริง
   · กาแล็กซีใกล้ (UNGC, ใน deep.js) ระยะวัดจริงถึงราว 36 ล้านปีแสง — เห็นตั้งแต่ถอยพ้นกลุ่มท้องถิ่น
   · 2MRS (cosmic.js) ทั้งท้องฟ้า ถึงราว 1,400 ล้านปีแสง — โหลดเมื่อถอยพ้น 8 ล้านปีแสง
   · SDSS + 6dF (survey.js) ฟ้าเหนือ/ใต้ ถึงราว 2,700 ล้านปีแสง — โหลดเมื่อถอยพ้น 60 ล้านปีแสง            */
// ไม่ทราบชนิด · รี (หรือสีแดง) · เลนส์ · กังหัน (หรือสีฟ้า) · ไร้รูปร่าง · เควซาร์
const GAL_PAL = [[0.84, 0.86, 0.92], [1.0, 0.78, 0.55], [1.0, 0.87, 0.7], [0.62, 0.76, 1.0], [0.55, 0.7, 1.0], [0.5, 1.0, 0.95]];
let localPts = null, surveyPts = null, surveyState = 0;
const SURVEY_GAIN = 1.6;              // จุด SDSS/6dF ส่วนใหญ่อยู่ไกลจึงเล็กสุดที่ 1.3 px — เร่งให้เห็นใยเอกภพ (ปรับเทียบที่ 1,800 ล้านปีแสง)
function b64u8(s) {
  const bin = atob(s), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
function galPoints(pos, col, lum, gain) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('lum', new THREE.BufferAttribute(lum, 1));
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { fade: { value: 0 }, scale: { value: 1 }, gain: { value: gain } },
    vertexShader: `attribute float lum; attribute vec3 color; uniform float fade; uniform float scale; uniform float gain;
      varying vec3 vCol; varying float vA;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float s = scale * sqrt(lum) * 900.0 / max(-mv.z, 0.5);
        gl_PointSize = clamp(s, 1.3, 6.5);
        vA = min(1.0, fade * gain * clamp(s / 2.0, 0.28, 1.0));
        vCol = color;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vCol; varying float vA;
      void main(){
        float q = length(gl_PointCoord - 0.5);
        if (q > 0.5) discard;
        gl_FragColor = vec4(vCol * smoothstep(0.5, 0.05, q) * vA, 1.0);
      }`,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
  }));
  pts.frustumCulled = false;
  pts.visible = false;
  deepScene.add(pts);
  return pts;
}

function loadCosmic() {
  cosmicState = 1;
  addScript('cosmic.js').then(ok => {
    const CM = window.COSMIC;
    if (!ok || !CM) { cosmicState = -1; return; }
    const cls = b64u8(CM.cls), mag = b64u8(CM.mag);
    const p16 = new Int16Array(b64u8(CM.pos).buffer, 0, CM.n * 3);
    const pos = new Float32Array(CM.n * 3), col = new Float32Array(CM.n * 3), lum = new Float32Array(CM.n);
    for (let i = 0; i < CM.n; i++) {
      pos[i * 3] = p16[i * 3] * CM.scale; pos[i * 3 + 1] = p16[i * 3 + 1] * CM.scale; pos[i * 3 + 2] = p16[i * 3 + 2] * CM.scale;
      col.set(GAL_PAL[cls[i]] || GAL_PAL[0], i * 3);
      lum[i] = Math.pow(10, -0.4 * (mag[i] / 25 - 27 + 24));          // เทียบกาแล็กซีที่ M_K = −24
    }
    cosmicRaw = { pos, lum, n: CM.n };          // เก็บไว้ให้ชั้นใยสสารมืดคำนวณต่อ
    cosmicPts = galPoints(pos, col, lum, 1);
    cosmicState = 2;
  });
}

/* SDSS + 6dF: สี 2 บิต (แดง = ใกล้ลำดับแดงของกาแล็กซีดาวแก่ · ฟ้า = ยังสร้างดาว) + ความสว่าง 6 บิต */
function loadSurvey() {
  surveyState = 1;
  addScript('survey.js').then(ok => {
    const SV = window.SURVEY;
    if (!ok || !SV) { surveyState = -1; return; }
    const cm = b64u8(SV.cm);
    const p16 = new Int16Array(b64u8(SV.pos).buffer, 0, SV.n * 3);
    // เครื่องเบาใช้ครึ่งเดียว (เว้นตัว) — โครงสร้างยังเห็นเหมือนเดิม แค่บางลง
    const step = (innerWidth <= 900 || (navigator.hardwareConcurrency || 4) <= 4) ? 2 : 1;
    const n = Math.ceil(SV.n / step);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), lum = new Float32Array(n);
    const SC = [GAL_PAL[0], GAL_PAL[1], GAL_PAL[3]];
    for (let j = 0, i = 0; i < SV.n; i += step, j++) {
      pos[j * 3] = p16[i * 3] * SV.scale; pos[j * 3 + 1] = p16[i * 3 + 1] * SV.scale; pos[j * 3 + 2] = p16[i * 3 + 2] * SV.scale;
      col.set(SC[cm[i] >> 6] || SC[0], j * 3);
      lum[j] = Math.pow(10, -0.4 * ((cm[i] & 63) * 0.16 - 27 + 24));
    }
    surveyPts = galPoints(pos, col, lum, SURVEY_GAIN * (step === 2 ? 1.9 : 1));
    surveyState = 2;
  });
}


/* ══ ใยสสารมืด ═══════════════════════════════════════════════════════════
   สสารมืดมองไม่เห็นโดยตรง แต่กาแล็กซีจะเกาะอยู่ตรงที่มันหนาแน่น แผนที่นี้จึงคำนวณย้อนกลับจากกาแล็กซี:

   1. โปะกาแล็กซี 43,439 แห่งจาก 2MRS ลงกริด 128³ คลุม ±420 ล้านปีแสง (ช่องละ 6.6 ล้านปีแสง)
      ถ่วงน้ำหนักด้วยความสว่างย่านอินฟราเรดใกล้ ซึ่งแปรตามมวลดาวของกาแล็กซี และกระจายแบบไตรลิเนียร์
   2. เกลี่ยแบบเกาส์เซียนกว้าง 10 ล้านปีแสง (แยกทำทีละแกน) ได้สนามความหนาแน่นต่อเนื่อง
      ที่เผยเส้นใย แผ่น และโพรงว่าง — คือโครงสร้างขนาดใหญ่ของเอกภพ
   3. หารด้วยความหนาแน่นเฉลี่ยของแต่ละเปลือกทรงกลม (ฟังก์ชันคัดเลือกของการสำรวจ) เพราะ 2MRS
      จำกัดด้วยความสว่างปรากฏ ยิ่งไกลยิ่งเห็นเฉพาะกาแล็กซีสว่าง ถ้าไม่ปรับขอบนอกจะโล่งทั้งที่ของจริงไม่โล่ง
   4. สุ่มอนุภาคตามความหนาแน่นที่ได้ ช่องไหนหนาก็ได้อนุภาคมาก — ออกมาเป็นก้อนควันเรืองแสงตามภาพ

   ข้อจำกัดที่ต้องรู้: ช่องว่างบาง ๆ ตามแนวระนาบทางช้างเผือก (|b| < 5°) คือส่วนที่ 2MRS มองไม่ทะลุฝุ่น
   ของกาแล็กซีเราเอง · เกิน 300 ล้านปีแสงข้อมูลเริ่มบางจึงค่อย ๆ จางทิ้ง · สีเทาขาวเป็นสีสมมุติ
   ที่มา: 2MASS Redshift Survey (Huchra et al. 2012, ApJS 199, 26)                             */
const WEB_R = 420;                    // รัศมีกล่องคำนวณ (ล้านปีแสง)
const WEB_N = 128;                    // จำนวนช่องกริดต่อด้าน
const WEB_SIG = 10;                   // ความกว้างเกลี่ยเกาส์เซียน (ล้านปีแสง)

function buildWeb() {
  if (!cosmicRaw || webState !== 0) return;
  webState = 1;
  const { pos, lum, n } = cosmicRaw;
  const N = WEB_N, R = WEB_R, cell = 2 * R / N, NC = N * N * N, N2 = N * N;
  // เครื่องเบาลดจำนวนอนุภาคลงครึ่ง เพื่อไม่ให้เฟรมตก
  const target = (innerWidth <= 900 || (navigator.hardwareConcurrency || 4) <= 4) ? 140000 : 300000;
  let g = new Float32Array(NC), h = new Float32Array(NC), wgt = new Float32Array(NC);

  const sig = WEB_SIG / cell;
  const kr = Math.max(1, Math.ceil(2.4 * sig));
  const kw = [];
  { let s = 0;
    for (let i = -kr; i <= kr; i++) { const v = Math.exp(-0.5 * (i / sig) * (i / sig)); kw.push(v); s += v; }
    for (let i = 0; i < kw.length; i++) kw[i] /= s; }

  // เกลี่ยตามแกนเดียว เดินทีละเส้น (มี N² เส้น) — ทำแยกแกนได้เพราะเกาส์เซียนแยกตัวประกอบได้
  function blurAxis(srcA, dstA, axis, l0, l1) {
    const stride = axis === 0 ? 1 : axis === 1 ? N : N2;
    for (let li = l0; li < l1; li++) {
      const p = li % N, q = (li / N) | 0;
      const base = axis === 0 ? p * N + q * N2 : axis === 1 ? p + q * N2 : p + q * N;
      for (let i = 0; i < N; i++) {
        let s = 0;
        for (let k = -kr; k <= kr; k++) {
          const j = i + k;
          if (j >= 0 && j < N) s += srcA[base + j * stride] * kw[k + kr];
        }
        dstA[base + i * stride] = s;
      }
    }
  }

  const NS = 96, dsh = R * 1.7321 / NS;      // เปลือกทรงกลมถึงมุมกล่อง
  const prof = new Float64Array(NS);
  let totalV = 0;

  const jobs = [];

  // ① โปะกาแล็กซีลงกริดแบบไตรลิเนียร์
  jobs.push(() => {
    for (let i = 0; i < n; i++) {
      const x = (pos[i * 3] + R) / cell - 0.5, y = (pos[i * 3 + 1] + R) / cell - 0.5, z = (pos[i * 3 + 2] + R) / cell - 0.5;
      if (x < 0 || y < 0 || z < 0 || x >= N - 1 || y >= N - 1 || z >= N - 1) continue;
      const ix = x | 0, iy = y | 0, iz = z | 0, fx = x - ix, fy = y - iy, fz = z - iz;
      const w = Math.min(30, lum[i]);        // กันไม่ให้กาแล็กซีสว่างจัดหนึ่งแห่งกลบโครงสร้างรอบตัว
      for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++)
        g[(ix + dx) + (iy + dy) * N + (iz + dz) * N2] +=
          w * (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
    }
  });

  // ② เกลี่ยทีละแกน แบ่งเป็นช่วงละ 4,096 เส้น ไม่ให้เฟรมค้าง
  for (let axis = 0; axis < 3; axis++) for (let c = 0; c < 4; c++) {
    const a = axis, l0 = c * (N2 / 4), l1 = (c + 1) * (N2 / 4);
    jobs.push(() => { blurAxis(a % 2 === 0 ? g : h, a % 2 === 0 ? h : g, a, l0, l1); });
  }
  // หลังเกลี่ยสามรอบ ผลอยู่ใน h (g→h→g→h)

  // ③ ความหนาแน่นเฉลี่ยของแต่ละเปลือก = ฟังก์ชันคัดเลือกของการสำรวจ
  jobs.push(() => {
    const cnt = new Float64Array(NS);
    for (let z = 0; z < N; z++) {
      const pz = -R + (z + 0.5) * cell;
      for (let y = 0; y < N; y++) {
        const py = -R + (y + 0.5) * cell, row = y * N + z * N2;
        for (let x = 0; x < N; x++) {
          const px = -R + (x + 0.5) * cell;
          const si = Math.min(NS - 1, Math.sqrt(px * px + py * py + pz * pz) / dsh | 0);
          prof[si] += h[row + x]; cnt[si]++;
        }
      }
    }
    let mx = 0;
    for (let i = 0; i < NS; i++) { prof[i] = cnt[i] ? prof[i] / cnt[i] : 0; if (prof[i] > mx) mx = prof[i]; }
    // เกลี่ยโพรไฟล์เบา ๆ แล้วตั้งพื้น กันหารด้วยค่าใกล้ศูนย์ตรงเปลือกที่แทบไม่มีกาแล็กซี
    const sm = new Float64Array(NS);
    for (let i = 0; i < NS; i++) {
      let s = 0, w = 0;
      for (let k = -2; k <= 2; k++) { const j = i + k; if (j >= 0 && j < NS) { s += prof[j]; w++; } }
      sm[i] = Math.max(s / w, mx * 0.04);
    }
    prof.set(sm);
  });

  // ④ ปรับค่าตามระยะ + ค่อย ๆ ตัดขอบที่ข้อมูลเริ่มบาง แล้วคิดน้ำหนักสุ่มของแต่ละช่อง
  //    น้ำหนัก = ความหนาแน่น / r² เพราะผู้ชมยืนอยู่กลางแผนที่: จำนวนอนุภาคที่ตกในหนึ่งพิกเซล
  //    แปรตามระยะยกกำลังสอง ถ้าสุ่มตามความหนาแน่นเปล่า ๆ อนุภาคเกือบทั้งหมดจะไปกองที่เปลือกนอก
  //    (ปริมาตรมากกว่า) จนย่านใกล้ตัวโล่ง — หารด้วย r² แล้วความละเอียดที่เห็นจะเท่ากันทุกระยะ
  jobs.push(() => {
    totalV = 0;
    for (let z = 0; z < N; z++) {
      const pz = -R + (z + 0.5) * cell;
      for (let y = 0; y < N; y++) {
        const py = -R + (y + 0.5) * cell, row = y * N + z * N2;
        for (let x = 0; x < N; x++) {
          const px = -R + (x + 0.5) * cell, i = row + x;
          const r = Math.sqrt(px * px + py * py + pz * pz);
          const trust = 1 - step01(300, 430, r);
          if (trust <= 0) { h[i] = wgt[i] = 0; continue; }
          const v = h[i] / prof[Math.min(NS - 1, r / dsh | 0)] * trust;
          h[i] = v > 0.02 ? v : 0;             // ทิ้งพื้นหลังจาง ๆ เพื่อเก็บอนุภาคไว้ให้โครงสร้างจริง
          if (h[i] > 0) {
            const rr = Math.max(r, 45);        // พื้นระยะ กันอนุภาคกระจุกแน่นตรงตำแหน่งเราเอง
            wgt[i] = h[i] / (rr * rr);
            totalV += wgt[i];
          }
        }
      }
    }
  });

  // ⑤ สุ่มอนุภาคตามความหนาแน่น — ปัดเศษแบบสุ่มทีละช่อง จึงไม่ต้องทำตารางความน่าจะเป็นสะสม
  jobs.push(() => {
    const cap = target + 8192;
    const P = new Float32Array(cap * 3), A = new Float32Array(cap);
    const k = totalV > 0 ? target / totalV : 0;
    let m = 0;
    for (let z = 0; z < N && m < cap; z++) {
      const pz = -R + (z + 0.5) * cell;
      for (let y = 0; y < N && m < cap; y++) {
        const py = -R + (y + 0.5) * cell, row = y * N + z * N2;
        for (let x = 0; x < N && m < cap; x++) {
          const w = wgt[row + x];
          if (w <= 0) continue;
          const f = w * k;
          let c = f | 0;
          if (Math.random() < f - c) c++;
          if (!c) continue;
          const px = -R + (x + 0.5) * cell, v = h[row + x];
          // ความสว่างต่ออนุภาค: ยกกำลัง 0.55 ให้ใจกลางกระจุกเด่นกว่าเส้นใยบาง ๆ แต่ไม่ถึงกับกลบ
          // ค่า 0.13 ได้จากการปรับเทียบให้พิกเซลสว่างสุดไม่ล้นจอตลอดช่วงซูม (ดู test-web3.js)
          const a = Math.min(2.4, Math.pow(v, 0.55)) * 0.13;
          for (let j = 0; j < c && m < cap; j++, m++) {
            // กระจายในช่องแบบสามเหลี่ยม (ผลรวมสองสุ่ม) เทียบเท่าการอ่านค่าแบบไตรลิเนียร์ ไม่เห็นรอยช่อง
            P[m * 3] = px + (Math.random() + Math.random() - 1) * cell;
            P[m * 3 + 1] = py + (Math.random() + Math.random() - 1) * cell;
            P[m * 3 + 2] = pz + (Math.random() + Math.random() - 1) * cell;
            A[m] = a;
          }
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P.subarray(0, m * 3), 3));
    geo.setAttribute('dens', new THREE.BufferAttribute(A.subarray(0, m), 1));
    const old = webPts.geometry;
    webPts.geometry = geo;
    old.dispose();
    g = h = wgt = null;
    webState = 2;
  });

  const run = () => { const f = jobs.shift(); if (f) { f(); setTimeout(run, 0); } };
  setTimeout(run, 0);
}

function aimAtDeep(o, smooth) {
  const p = deepEye;
  const dx = o.x - p.x, dy = o.y - p.y, dz = o.z - p.z;
  const r = Math.hypot(dx, dy, dz) || 1;
  setCamDir(-dx / r, -dy / r, -dz / r, smooth);
}

function selectDeep(i) {
  deepSel = i; starSel = -1; exoSel = -1;
  const o = deepSprites[i] && deepSprites[i].o;
  if (o) requestDeepHD(o.home ? 'home' : o.id);
  syncCrumb();
  renderInfo();
}

function pickDeep(cx, cy) {
  if (!S.deep || deepFade < 0.05) return false;
  let best = -1, bestD = 18;
  for (let i = 0; i < deepSprites.length; i++) {
    const o = deepSprites[i].o;
    _dv.set(o.x, o.y, o.z).project(deepCam);
    if (_dv.z > 1) continue;
    const d = Math.hypot((_dv.x * 0.5 + 0.5) * innerWidth - cx, (-_dv.y * 0.5 + 0.5) * innerHeight - cy);
    if (d < bestD) { bestD = d; best = i; }
  }
  if (best < 0) return false;
  viewDeep(best, { aim: false });
  return true;
}

const deepEye = new THREE.Vector3();
function updateDeepCam() {
  // ผู้ชมอยู่ห่างจากดวงอาทิตย์เท่าไร แปลงเป็นหน่วยล้านปีแสง
  starCameraPos(deepEye);
  deepEye.multiplyScalar(1 / MLY);
  deepCam.position.copy(deepEye);
  deepCam.quaternion.copy(camera.quaternion);
  const d = Math.max(1e-6, camState.dist / LY / MLY);
  deepCam.near = Math.max(1e-6, d * 1e-4);
  deepCam.far = Math.max(2e5, d * 80);
  deepCam.aspect = camera.aspect;
  deepCam.updateProjectionMatrix();
}

const _dv = new THREE.Vector3();
function updateDeep() {
  const dMly = Math.max(camState.dist / LY, eyeLy()) / MLY;   // ไปดู M87* ก็เห็นกระจุกกาแล็กซีหญิงสาวรอบตัว
  const ld = log10(Math.max(1e-12, dMly));
  // เริ่มเห็นเพื่อนบ้านตอนออกพ้นทางช้างเผือก (ราวห้าหมื่นปีแสง) และเต็มที่ที่หนึ่งล้านปีแสง
  deepFade = S.deep ? step01(log10(0.05), log10(1.2), ld) : 0;
  const on = deepFade > 0.01;
  const fovK = innerHeight / (2 * Math.tan(camera.fov * DEG / 2));
  const homeFade = step01(log10(0.4), log10(3), ld);        // ทางช้างเผือกละเอียดในฉากกาแล็กซีจางไปก่อน แล้วค่อยเป็นภาพนี้
  const zoomLd = log10(Math.max(1e-12, camState.dist / LY / MLY));
  if (on && !deepLocalPreloaded) {
    deepLocalPreloaded = true;
    for (const k in DEEP_HD) if (DEEP_HD[k].preload) requestDeepHD(k);
  }
  for (const { sp, o } of deepSprites) {
    if (!on) { sp.visible = false; continue; }
    sp.visible = true;
    const camDist = Math.max(1e-9, sp.position.distanceTo(deepCam.position));
    if (LSS_TYPES.has(o.t)) {
      // เส้นขอบโครงสร้างขนาดใหญ่: ขนาดจริงเสมอ · โผล่เมื่อซูมออกกว้างพอเทียบกับขนาดของมัน
      // (วัดจากระยะซูม ไม่ใช่ระยะจากบ้าน — บินไปยืนข้างกาแล็กซีไกล ๆ แล้วต้องไม่มีวงยักษ์บังจอ)
      // หายเมื่อกล้องอยู่ข้างใน และจางลงเมื่อใหญ่ล้นจอ
      const real = o.dly / MLY, px = real / camDist * fovK;
      const a = step01(0.6, 0.9, camDist / real) * step01(log10(real * 0.2), log10(real * 0.5), zoomLd)
        * (1 - step01(innerHeight * 1.2, innerHeight * 2.6, px));
      sp.userData.lssA = a;
      sp.visible = a > 0.01;
      sp.scale.setScalar(real);
      // หลายวงซ้อนกันที่ระยะหลายร้อยล้านปีแสง — ปกติให้จาง ตัวที่เลือกอยู่จึงเด่นขึ้น
      const selO = deepSel > 0 && deepSprites[deepSel].o === o;
      sp.material.opacity = deepFade * (selO ? 0.8 : 0.22) * a;
      continue;
    }
    const baseMinPx = o.t === 'quasar' || o.t === 'distant' ? 9 : o.t === 'dwarf' ? 11 : 16;
    // เมื่อถอยออกไกลถึงระดับใยเอกภพ (วัดจากระยะซูม ไม่ใช่ระยะจากบ้าน — บินไปยืนข้างกาแล็กซีไกล ๆ อย่าง Cartwheel/Hoag จึงยังสว่างเต็มร้อย)
    const cosmicTaper = 1 - step01(log10(30), log10(400), zoomLd);
    const minPx = baseMinPx * (o.home ? 1 : Math.max(0, cosmicTaper));
    const trueReal = (o.dly || 3000) / MLY;
    const real = trueReal * (sp.userData.hdScale || 1);
    if (camDist < trueReal * 0.55) { sp.visible = false; continue; }   // กล้องอยู่ในกาแล็กซีนั้นเอง
    const px = real / camDist * fovK;
    const hdKey = o.home ? 'home' : o.id;
    if (DEEP_HD[hdKey] && !deepHdState[hdKey] && px >= 16) requestDeepHD(hdKey);
    sp.scale.setScalar(Math.max(real, minPx * camDist / fovK));
    // เล็กกว่าขนาดขั้นต่ำบนจอ = ดูไม่ออกว่าหน้าตาอย่างไร จึงหรี่ลง (เควซาร์/กาแล็กซียุคแรกเป็นเครื่องหมาย ไม่หรี่มาก)
    const floor = o.home ? 0.35 : (o.t === 'quasar' || o.t === 'distant') ? 0.7 : 0.14;
    const res = minPx > 0.1 ? Math.min(1, Math.max(floor, px / minPx)) : Math.min(1, px / baseMinPx);
    const baseAlpha = o.home ? deepFade * homeFade * 0.94
      : deepFade * (sp.userData.hdReady ? 0.96 : o.t === 'dwarf' ? 0.6 : 0.86);
    sp.material.opacity = baseAlpha * res * (o.home ? 1 : Math.max(0.12, cosmicTaper));
  }

  for (const hs of deepHalos) {
    hs.visible = on && S.darkmatter;
    // ถอยพ้น 20 ล้านปีแสงก็หมดความหมายที่จะวาดฮาโลรายตัว ปล่อยให้ใยสสารมืดรับช่วงต่อ
    hs.material.opacity = deepFade * 0.55 * step01(log10(0.25), log10(1.5), ld) * (1 - step01(log10(20), log10(80), ld));
  }

  // แผนที่กาแล็กซี 2MRS
  if ((S.cosmic || S.darkmatter) && on && cosmicState === 0 && dMly > 8) loadCosmic();
  if (cosmicPts) {
    const cf = S.cosmic ? deepFade * step01(log10(15), log10(250), ld) : 0;
    cosmicPts.visible = cf > 0.01;
    cosmicPts.material.uniforms.fade.value = cf;
    cosmicPts.material.uniforms.scale.value = Math.min(2, innerHeight / 900);
  }
  // กาแล็กซีใกล้ (UNGC) — โผล่ตั้งแต่ถอยพ้นกลุ่มท้องถิ่น และอยู่ต่อไปเป็นส่วนหนึ่งของแผนที่
  if (localPts) {
    const lf = S.cosmic ? deepFade * step01(log10(0.25), log10(1.5), ld) : 0;
    localPts.visible = lf > 0.01;
    localPts.material.uniforms.fade.value = lf;
    localPts.material.uniforms.scale.value = Math.min(2, innerHeight / 900);
  }
  // SDSS + 6dF — ไกลกว่า 2MRS จึงค่อยโผล่ตอนถอยออกไปหลายร้อยล้านปีแสง
  if (S.cosmic && on && surveyState === 0 && dMly > 60) loadSurvey();
  if (surveyPts) {
    const sf = S.cosmic ? deepFade * step01(log10(120), log10(700), ld) : 0;
    surveyPts.visible = sf > 0.01;
    surveyPts.material.uniforms.fade.value = sf;
    surveyPts.material.uniforms.scale.value = Math.min(2, innerHeight / 900);
  }


  // ใยสสารมืด — คำนวณครั้งเดียวเมื่อข้อมูล 2MRS มาถึงและผู้ชมถอยออกมาไกลพอ
  if (S.darkmatter && on && webState === 0 && cosmicRaw && dMly > 8) buildWeb();
  if (webPts) {
    // ถอยเข้ามาใกล้ กรอบภาพจะกินเนื้อใยน้อยลงเรื่อย ๆ จึงต้องเร่งความสว่างชดเชย
    // (ค่า 196 และเพดาน 5.5 มาจากการปรับเทียบที่ระยะ 30/60/196/600/1500 ล้านปีแสง)
    const wf = webState === 2 && S.darkmatter
      ? deepFade * step01(log10(10), log10(45), ld) * (1 - step01(log10(1500), log10(5000), ld))
        * Math.min(5.5, Math.max(1, 196 / dMly)) : 0;
    webPts.visible = wf > 0.004;
    webPts.material.uniforms.fade.value = wf;
    webPts.material.uniforms.scale.value = Math.min(2, innerHeight / 900);
  }
  // ขอบเอกภพที่สังเกตได้ + รังสีไมโครเวฟพื้นหลัง
  if (obsShell) {
    const sh = step01(log10(800), log10(20000), ld);
    if (S.cmb && on && sh > 0.01 && cmbState === 0) loadCmb();
    const u = obsShell.material.uniforms;
    u.opacity.value = S.cmb ? 0.95 * sh * deepFade : 0;
    obsShell.visible = on && u.opacity.value > 0.004 && u.uHas.value > 0;
    obsShell.material.side = deepEye.length() < OBS_RADIUS ? THREE.BackSide : THREE.FrontSide;
    const node = $('#obsLabel');
    if (node) {
      if (!on || !S.labels || sh < 0.01) setNodeHidden(node, true);
      else {
        _dv.set(0, 0, OBS_RADIUS).project(deepCam);
        if (_dv.z > 1 || Math.abs(_dv.x) > 1 || Math.abs(_dv.y) > 1) setNodeHidden(node, true);
        else {
          const x = (_dv.x * 0.5 + 0.5) * innerWidth, y = (-_dv.y * 0.5 + 0.5) * innerHeight;
          const obsTxt = L().obsEdge;
          const ok = claimLabel(x, y, labelWidth(obsTxt, 6.4) + 14, 18);
          setNodeHidden(node, !ok);
          if (ok) {
            posLabel(node, x, y);
            if (node._txt !== obsTxt) { node._txt = obsTxt; (node._nm || node.querySelector('.nm')).textContent = obsTxt; }
            const op = sh.toFixed(2);
            if (node._op !== op) { node._op = op; node.style.opacity = op; }
          }
        }
      }
    }
  }
  if (!on || !S.labels || deepFade < 0.3) { for (const n of deepNodes) setNodeHidden(n, true); return; }

  // ป้ายชื่อ: เรียงความสำคัญ (ที่เลือกอยู่ · ทางช้างเผือก · มีคำบรรยาย · ใหญ่บนจอ) แล้วจองที่ร่วมกับป้ายอื่น
  const W = innerWidth, H = innerHeight, t = L();
  const cand = [];
  for (let i = 0; i < deepNodes.length; i++) {
    const o = deepSprites[i].o;
    _dv.set(o.x, o.y, o.z).project(deepCam);
    if (_dv.z > 1 || Math.abs(_dv.x) > 0.98 || Math.abs(_dv.y) > 0.96) continue;
    const camDist = Math.max(1e-9, deepSprites[i].sp.position.distanceTo(deepCam.position));
    if (camDist < ((o.dly || 3000) / MLY) * 0.6) continue;
    const lss = LSS_TYPES.has(o.t);
    if (lss && i !== deepSel && !(deepSprites[i].sp.userData.lssA > 0.3)) continue;
    const px = lss ? 0 : ((o.dly || 3000) / MLY) / camDist * fovK;
    // ของที่อยู่ไกลเกินมาตราส่วนที่กำลังดู (เช่นกระจุกที่ไกลหลายพันล้านปีแสงขณะดูกลุ่มท้องถิ่น) ไม่ได้คะแนนพิเศษ
    const rel = o.home ? 1 : 1 - step01(log10(dMly * 3), log10(dMly * 12), log10(Math.max(1e-6, o.mly)));
    const score = (i === deepSel ? 1e9 : 0) + (o.home ? 1e8 : 0)
      + ((o.de ? 2000 : 0) + (o.t === 'cluster' ? 800 : 0) + (lss ? 1500 : 0)) * rel + px;
    cand.push({ i, x: (_dv.x * 0.5 + 0.5) * W, y: (-_dv.y * 0.5 + 0.5) * H, score });
  }
  cand.sort((a, b) => b.score - a.score);
  const vis = new Uint8Array(deepNodes.length);
  let shown = 0;
  for (const c of cand) {
    if (shown >= 36) break;
    const o = deepSprites[c.i].o, node = deepNodes[c.i];
    const txt = o.home ? mwName(t) : (S.lang === 'th' ? o.th : o.en);
    const bw = labelWidth(txt, 6.4) + 12;
    let ok = claimLabel(c.x, c.y, bw, 16);
    // ที่เพิ่งเลือกต้องได้ป้ายเสมอ — กลางจอมีป้าย "ใจกลางกาแล็กซี" จองไว้ก่อนแล้ว ขยับลงมาหลบ
    if (!ok && c.i === deepSel) {
      for (const dy of [26, 44, -24, -42, 62]) if (claimLabel(c.x, c.y + dy, bw, 16)) { c.y += dy; ok = true; break; }
      if (!ok) { c.y += 26; ok = true; }
    }
    if (!ok) continue;
    vis[c.i] = 1; shown++;
    setNodeHidden(node, false);
    posLabel(node, c.x, c.y);
    if (node._txt !== txt) { node._txt = txt; node._nm.textContent = txt; }
    node.classList.toggle('on', c.i === deepSel);
    const op = (o.home ? Math.max(deepFade * homeFade, 0.35 * deepFade)
      : LSS_TYPES.has(o.t) && c.i !== deepSel ? deepFade * deepSprites[c.i].sp.userData.lssA : deepFade).toFixed(2);
    if (node._op !== op) { node._op = op; node.style.opacity = op; }
  }
  for (let i = 0; i < deepNodes.length; i++) if (!vis[i]) setNodeHidden(deepNodes[i], true);
}

/* ── แผงข้อมูลกาแล็กซี ── */
const DEEP_COL = { spiral: '#9fc0ff', barred: '#a8c4ff', lenticular: '#f2dcb8', elliptical: '#ffd49a', irregular: '#8fb4ff',
  dwarf: '#d8d2c4', ring: '#9fd0ff', merger: '#c8b8ff', quasar: '#7ff0ff', distant: '#ff9a7a', cluster: '#e8d8b8',
  supercluster: '#f2d49a', wall: '#f2d49a', void: '#9fb6ee' };
const UNIVERSE_AGE_GYR = 13.79;                      // Planck 2018: 13.787 ± 0.020
const escHtml2 = s => String(s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
function fmtLy(ly) {
  const t = L();
  if (ly >= 1e9) return `${nf(ly / 1e9, 2)}<u>${t.gly}</u>`;
  if (ly >= 1e6) return `${nf(ly / 1e6, ly >= 1e8 ? 0 : ly >= 1e7 ? 1 : 2)}<u>${t.mly}</u>`;
  return `${nf(ly, 0)}<u>${t.ly}</u>`;
}
function fmtYears(gyr) {
  const t = L();
  return gyr >= 1 ? `${nf(gyr, 2)}<u>${t.gyr}</u>` : `${nf(gyr * 1000, 0)}<u>${t.myr}</u>`;
}

/* ออกไปยืนนอกกาแล็กซีแล้วจะบอกว่า "เราอยู่ที่นี่" ไม่ได้ */
const mwName = t => (eyeLy() > 1e5 ? t.milkyWayHome : t.milkyWay);

function renderDeepInfo() {
  const t = L(), o = deepSprites[deepSel].o, pane = $('#pane-info');
  pane.innerHTML = '';
  const type = o.home ? 'barred' : o.t;
  const col = DEEP_COL[type] || '#cfd8e8';

  const head = el('div', 'sec');
  const hd = el('div', 'obj-head');
  const sw = el('div', 'obj-swatch');
  sw.style.setProperty('--glow', col);
  const hdKey = o.home ? 'home' : o.id;
  if (DEEP_HD[hdKey] && deepHdState[hdKey] === 2) {
    sw.style.background = `#04060a url("${DEEP_HD[hdKey].file}") center/cover`;
  } else {
    sw.style.background = `#04060a url(${galaxyTex(type).image.toDataURL('image/png')}) center/cover`;
    if (DEEP_HD[hdKey]) requestDeepHD(hdKey);
  }
  const ti = el('div', 'obj-title');
  ti.innerHTML = `<h2></h2><div class="kind"><em></em><span></span></div>`;
  ti.querySelector('h2').textContent = o.home ? mwName(t) : (S.lang === 'th' ? o.th : o.en);
  ti.querySelector('.kind em').style.background = col;
  ti.querySelector('.kind span').textContent = t.galType[type] + (o.g && t.galGroup[o.g] ? ' · ' + t.galGroup[o.g] : '');
  hd.append(sw, ti);
  head.appendChild(hd);
  const desc = o.home ? t.mwDesc : (o.de ? o.de[S.lang] : '');
  if (desc) { const p = el('p', 'desc'); p.textContent = desc; head.appendChild(p); }
  pane.appendChild(head);

  const hereMly = Math.hypot(o.x - deepEye.x, o.y - deepEye.y, o.z - deepEye.z);
  const rows = [];
  if (!o.home) rows.push([t.stDist, fmtLy(o.mly * MLY)]);
  rows.push([t.stFromHere, fmtLy(hereMly * MLY)]);
  // กระจุกและโครงสร้างขนาดใหญ่ไม่มีขอบชัด ขนาดเป็นค่าประมาณ · กำแพงบอกเป็นความยาว
  if (o.dly) rows.push([o.t === 'wall' ? t.galLength : t.galDiam,
    (o.home || o.t === 'cluster' || LSS_TYPES.has(o.t) ? '~' : '') + fmtLy(o.dly)]);
  if (o.m) rows.push([t.galMorph, escHtml2(o.m)]);
  if (o.zr != null) {
    rows.push([t.galZ, nf(o.zr, o.zr < 1 ? 4 : 2)]);
    rows.push([t.galLookback, fmtYears(o.lb)]);
    rows.push([t.galAgeThen, fmtYears(Math.max(0.01, UNIVERSE_AGE_GYR - o.lb))]);
  }
  const sec = el('div', 'sec');
  sec.innerHTML = `<h3>${t.secGalaxy}</h3><dl class="readout">` + rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('') + `</dl>`;
  if (!o.home && o.t !== 'void') {                    // ช่องว่างไม่มีแสงให้พูดถึง
    const note = el('div', 'note');
    note.innerHTML = '<span></span><p></p>';
    if (o.zr != null) {
      note.querySelector('span').textContent = t.galComovTitle;
      note.querySelector('p').textContent = t.galComovNote;
    } else {
      note.querySelector('span').textContent = t.galLightTitle;
      // ระยะใกล้ ๆ แสงเดินทางมาเกือบเท่าระยะ (หน่วยปีแสง = ปี) · th: "2.5 ล้านปีก่อน" / "163,000 ปีก่อน"
      const n = o.mly >= 1 ? nf(o.mly, o.mly >= 100 ? 0 : 1) + (S.lang === 'th' ? ' ล้าน' : ' million')
                           : nf(o.mly * MLY, 0) + (S.lang === 'th' ? ' ' : '');
      note.querySelector('p').textContent = t.galLightNote.replace('{n}', n);
    }
    sec.appendChild(note);
  }
  const act = el('div', 'chips');
  const aim = el('button', 'chip', t.goFly);
  aim.addEventListener('click', () => flyTo('g', deepSel));
  act.appendChild(aim);
  if (isGoto(trans.on ? trans.to : S.focus)) {
    const back = el('button', 'chip', t.goHome);
    back.addEventListener('click', goHome);
    act.appendChild(back);
  }
  // หลุมดำ/ซากซูเปอร์โนวาในกาแล็กซีนี้ — บินไปดูได้
  const farId = o.home ? 'sgra' : o.id === 'm87' ? 'm87bh' : o.id === 'lmc' ? 'sn1987a' : null;
  if (farId && REG[farId]) {
    const go = el('button', 'chip');
    go.textContent = t.farGo.replace('{n}', REG[farId].def.nm[S.lang]);
    go.addEventListener('click', () => setFocus(farId));
    act.appendChild(go);
  }
  sec.appendChild(act);
  pane.appendChild(sec);
  if (o.home) mwExtraSections(pane);
}

/* ── ทางช้างเผือก: มวลส่วนใหญ่มองไม่เห็น ─────────────────────────────────
   แผงข้อมูลเสริมเมื่อเลือกทางช้างเผือก: สัดส่วนมวล + กราฟความเร็วการหมุนรอบใจกลาง
   ตัวเลขประมาณจาก Licquia & Newman 2015 (ดาว 6.1×10¹⁰) · Kalberla & Kerp 2009 (ก๊าซ ~1×10¹⁰)
   Cautun et al. 2020 (มวลรวม ~1.1×10¹²) · ความเร็ววัดจริงอิง Eilers et al. 2019 (229 กม./วิ ที่ดวงอาทิตย์)
   เส้น "ถ้ามีแต่สสารที่มองเห็น" เป็นค่าประมาณเพื่อการเปรียบเทียบ ไม่ใช่ค่าวัด                          */
const SUP_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function fmtSolar(m) {
  const e = Math.floor(Math.log10(m)), mant = m / Math.pow(10, e);
  return `${nf(mant, 1)} × 10${String(e).split('').map(ch => SUP_DIGITS[+ch]).join('')}<u>${L().timesSun}</u>`;
}

function mwExtraSections(pane) {
  const t = L();
  const parts = [[t.mwDark, 1.0e12, '#8a6cff'], [t.mwStars, 6.1e10, '#ffd49a'], [t.mwGas, 1.0e10, '#ff7aa8']];
  const total = parts.reduce((a, p) => a + p[1], 0);
  let x = 0, bars = '';
  for (const [, m, col] of parts) {
    const w = m / total * 100;
    bars += `<rect x="${x.toFixed(3)}" y="0" width="${w.toFixed(3)}" height="10" fill="${col}"/>`;
    x += w;
  }
  const mass = el('div', 'sec');
  mass.innerHTML = `<h3>${t.mwMassTitle}</h3>
    <svg viewBox="0 0 100 10" preserveAspectRatio="none" style="width:100%;height:12px;display:block;border-radius:3px;margin:4px 0 8px">${bars}</svg>
    <dl class="readout">` + parts.map(([nm, m, col]) =>
      `<dt><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${col};margin-right:6px"></i>${nm}</dt>` +
      `<dd>${fmtSolar(m)} · ${nf(m / total * 100, m / total < 0.02 ? 1 : 0)}%</dd>`).join('') +
    `</dl><p class="desc" style="font-size:11.5px">${t.mwMassNote}</p>`;
  pane.appendChild(mass);

  const W = 300, H = 178, X0 = 34, Y0 = 150, XS = (W - X0 - 12) / 80, YS = (Y0 - 14) / 300;
  const P = pts => pts.map(([r, v]) => `${(X0 + r * XS).toFixed(1)},${(Y0 - v * YS).toFixed(1)}`).join(' ');
  const obs = [[1, 170], [2, 200], [4, 215], [6, 222], [10, 228], [15, 230], [20, 230], [26.7, 229], [35, 225], [45, 219], [60, 212], [80, 201]];
  const vis = [[1, 170], [2, 200], [4, 215], [6, 222], [10, 224], [15, 214], [20, 200], [26.7, 185], [35, 168], [45, 150], [60, 132], [80, 115]];
  let grid = '';
  for (const v of [0, 100, 200, 300]) grid += `<line x1="${X0}" x2="${W - 12}" y1="${(Y0 - v * YS).toFixed(1)}" y2="${(Y0 - v * YS).toFixed(1)}" stroke="#223246" stroke-width="0.6"/><text x="${X0 - 5}" y="${(Y0 - v * YS + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#7f90a8">${v}</text>`;
  for (const r of [0, 20, 40, 60, 80]) grid += `<text x="${(X0 + r * XS).toFixed(1)}" y="${Y0 + 12}" text-anchor="middle" font-size="8.5" fill="#7f90a8">${r}</text>`;
  const sx = (X0 + 26.7 * XS).toFixed(1), sy = (Y0 - 229 * YS).toFixed(1);
  const chart = el('div', 'sec');
  chart.innerHTML = `<h3>${t.mwRotTitle}</h3>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${grid}
      <polyline points="${P(vis)}" fill="none" stroke="#7fb0ff" stroke-width="1.6" stroke-dasharray="4 3"/>
      <polyline points="${P(obs)}" fill="none" stroke="#ffb454" stroke-width="2.2"/>
      <circle cx="${sx}" cy="${sy}" r="3.6" fill="#ffb454"/>
      <text x="${sx}" y="${(+sy - 8).toFixed(1)}" text-anchor="middle" font-size="8.5" fill="#ffd49a">${t.mwSun}</text>
      <text x="${W - 12}" y="${H - 2}" text-anchor="end" font-size="8.5" fill="#7f90a8">${t.mwAxisR}</text>
      <text x="4" y="10" font-size="8.5" fill="#7f90a8">${t.mwAxisV}</text>
    </svg>
    <div class="chips" style="margin:6px 0 2px">
      <span class="chip" style="pointer-events:none"><em style="background:#ffb454"></em>${t.mwObs}</span>
      <span class="chip" style="pointer-events:none"><em style="background:#7fb0ff"></em>${t.mwVis}</span>
    </div>
    <p class="desc" style="font-size:11.5px">${t.mwRotNote}</p>`;
  pane.appendChild(chart);
}

/* ── หลุมดำและซากซูเปอร์โนวา: เป้าหมายที่บินไปดูได้ ─────────────────────
   อยู่ในทะเบียนเดียวกับดาวเคราะห์ (REG) แต่ตำแหน่งคงที่ในพิกัดสุริยวิถี (กม.) ห่างไปหลายพันถึงหลายสิบล้านปีแสง
   ระบบเลื่อนจุดกำเนิดของฉากทำให้ตัวเลขที่เข้า GPU ยังเล็กอยู่แม้ห่างขนาดนั้น (double มีความละเอียดพอ)
   · หลุมดำ: วาดในเชเดอร์บนแผ่นที่หันเข้ากล้องเสมอ — เงาหลุมดำ (รัศมี √27/2 Rs) วงแหวนโฟตอน
     และจานพอกพูนมวล (เฉพาะดวงที่กำลังกลืนก๊าซ) ด้านหลังของจานถูกแรงโน้มถ่วงดัดแสงให้โค้งข้ามเหนือและใต้เงา
     ด้านที่หมุนเข้าหาผู้ชมสว่างกว่า (Doppler beaming) — ภาพเชิงคุณภาพ ไม่ใช่การจำลองรังสีตามสัมพัทธภาพเต็มรูป
   · ซากซูเปอร์โนวา: โมเดลสามมิติที่ NASA เผยแพร่ ขยายเท่าขนาดจริง (เนบิวลาปู 11 ปีแสง · วงแหวน SN 1987A 1.3 ปีแสง)
   · ฉากหลังอิงระยะของ "ตัวกล้อง" จากดวงอาทิตย์ (eyeLy) ไม่ใช่ระยะมอง — ไปถึงใจกลางกาแล็กซีจึงเห็นกาแล็กซีรอบตัว */
const farRecs = [];
const _eye = { x: 0, y: 0, z: 0 };

/* ตำแหน่งจริงของกล้องในพิกัดสุริยวิถี (กม.) คิดจากสถานะกล้องโดยตรง ใช้ได้ก่อน applyCamera */
const _eyeV = new THREE.Vector3();
function eyeWorld(out) {
  const d = camState.dist;
  camDirOut(_eyeV);                    // az/el อาจวัดรอบแกนหลุมดำ — แปลงผ่านกรอบกล้องเสมอ
  out.x = origin.x + d * _eyeV.x;
  out.y = origin.y + d * _eyeV.y;
  out.z = origin.z + d * _eyeV.z;
  return out;
}
function eyeLy() {
  eyeWorld(_eye);
  return Math.hypot(_eye.x, _eye.y, _eye.z) / LY;
}

/* ขั้วฟ้าเหนือในพิกัดสุริยวิถี */
function celNorth() { return new THREE.Vector3(0, Math.sin(OBLIQ), Math.cos(OBLIQ)); }

/* หันภาพเข้าหาโลก ทิศเหนือขึ้นบน ตะวันออกไปทางซ้าย แบบภาพถ่ายดาราศาสตร์ */
function skyQuat(w) {
  const l = new THREE.Vector3(w.x, w.y, w.z).normalize();
  const nn = celNorth();
  const n = nn.addScaledVector(l, -nn.dot(l)).normalize();
  const e = new THREE.Vector3().crossVectors(n, l);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e.negate(), n, l.negate()));
}

function farPrepare() {
  const ce = Math.cos(OBLIQ), se = Math.sin(OBLIQ);
  for (const f of FAR) {
    ORDER.push(f.id);
    f.far = true;
    f.nm = { th: f.th, en: f.en };
    f.kind = f.t;
    f.color = f.t === 'bh' ? 0xffb070 : f.t === 'pulsar' ? 0x21e6c8 : 0x9fd0ff;
    f.glow = f.t === 'bh' ? '#ffb070' : f.t === 'pulsar' ? '#21e6c8' : '#9fd0ff';
    f.desc = f.de || { th: '', en: '' };
    if (f.t === 'bh') {
      f.rs = 2.953 * f.mass;                        // รัศมีชวาร์สชิลด์ (กม.) = 2GM/c²
      f.ext = f.ext || (f.acc ? 30 : 9);            // ครึ่งความกว้างของแผ่นภาพ (หน่วย M)
      f.span = f.rs * f.ext * 1000;                 // ความกว้างของแผ่นภาพ (เมตร)
      f.radius = f.rs * 4;                          // กม. — ซูมเข้าได้จนเงาเกือบเต็มจอ
    } else if (f.t === 'pulsar') {
      f.span = f.size * LY * 1000;
      f.radius = f.size * LY * 0.005;
    } else {
      f.span = f.size * LY * 1000;                  // แสงฟุ้ง = ขนาดเนบิวลาทั้งก้อน
      f.radius = f.size * LY * 0.3;
      // โมเดลเนบิวลาปูของ NASA คือโครงสร้างที่เห็นในรังสีเอกซ์ ซึ่งกว้างราว 40% ของเนบิวลาในแสงปกติ (Chandra)
      if (f.id === 'crab') f.modelFrac = 0.4;
    }
    f.tilt = 0; f.axisNode = 0;
    // RA/Dec (J2000) → พิกัดสุริยวิถี ห่างจากดวงอาทิตย์ตามระยะจริง
    const ra = f.ra * DEG, de = f.dec * DEG, d = f.dly * LY;
    const x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de);
    f._world = { x: x * d, y: (y * ce + z * se) * d, z: (-y * se + z * ce) * d };
    if (f.kerr) kerrFrame(f);
  }
}

// ความกว้างขั้นต่ำบนจอเมื่ออยู่ไกล — วัตถุจริงต้องไม่ค้างเป็นก้อนใหญ่ตอนซูมออก ให้มาร์กเกอร์ระบุจุดแทน
const farMinPx = def => 0;

function blackHoleMaterial(def) {
  return new THREE.ShaderMaterial({
    uniforms: { uExt: { value: def.ext }, uAcc: { value: def.acc ? 1 : 0 },
      uIncl: { value: (def.incl || 0) * DEG }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uExt; uniform float uAcc; uniform float uIncl; uniform float uTime; varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * uExt;                       // หน่วย = รัศมีชวาร์สชิลด์
        float r = length(p);
        const float SH = 2.598;                            // ขอบเงา √27/2
        float inShadow = 1.0 - smoothstep(SH - 0.07, SH + 0.07, r);
        float ring = exp(-pow((r - 2.64) / 0.075, 2.0));   // วงแหวนโฟตอน
        vec3 col = vec3(0.0);
        float alpha = 0.0;
        if (uAcc > 0.5) {
          float ci = max(cos(uIncl), 0.12), si = sin(uIncl);
          float yd = p.y / ci;
          float rd = length(vec2(p.x, yd));                // รัศมีบนจาน
          float near = step(p.y, 0.0);                     // ครึ่งล่าง = ด้านใกล้ผู้ชม ทับหน้าเงาได้
          float disk = smoothstep(2.7, 3.3, rd) * (1.0 - smoothstep(8.5, 13.5, rd));
          float temp = 1.0 / (0.55 + rd * 0.17);
          float dop = 1.0 + 0.8 * si * clamp(p.x / max(rd, 0.001), -1.0, 1.0);
          float swirl = 0.78 + 0.22 * sin(atan(yd, p.x) * 3.0 - uTime * 0.7 + rd * 1.5);
          float direct = disk * temp * dop * swirl;
          direct *= mix(1.0 - inShadow, 1.0, near);        // ด้านไกลที่อยู่หลังเงาถูกบัง
          float band = smoothstep(2.75, 3.1, r) * (1.0 - smoothstep(5.0, 8.0, r));
          float lens = band * (0.3 + 0.7 * abs(p.y) / max(r, 0.001)) / (0.6 + r * 0.22)
                     * (1.0 + 0.5 * si * clamp(p.x / max(r, 0.001), -1.0, 1.0));
          vec3 hot = vec3(1.0, 0.93, 0.78), warm = vec3(1.0, 0.52, 0.16);
          vec3 dc = mix(warm, hot, clamp(temp * 1.25 - 0.35, 0.0, 1.0));
          col = dc * (direct * 1.5 + lens * 0.95) + vec3(1.0, 0.86, 0.62) * ring * 1.3;
          float glow = clamp(max(max(direct, lens), ring) * 1.6, 0.0, 1.0);
          alpha = max(inShadow * (1.0 - near * clamp(direct * 2.0, 0.0, 1.0)), glow);
        } else {
          float halo = exp(-max(r - 2.6, 0.0) * 1.8) * step(2.6, r) * 0.3;   // แสงดาวข้างหลังที่ถูกเลนส์รวม
          col = vec3(0.82, 0.88, 1.0) * (ring * 0.8 + halo * 0.35);
          alpha = max(inShadow, clamp(ring * 0.9 + halo, 0.0, 1.0));
        }
        float edge = 1.0 - smoothstep(0.4, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
        gl_FragColor = vec4(col * edge, alpha * edge);
      }`,
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide
  });
}

/* ── หลุมดำวาดแยกลงเป้าหมายย่อ แล้วค่อยซ้อนกลับ ──────────────────────────
   การเดินรังสีกินแรงตามจำนวนพิกเซลตรง ๆ — วัดจริงได้ 25 ms/เฟรมตอนอยู่ไกล
   แต่พอบินเข้าไปใกล้จนหลุมดำเต็มจอกลายเป็น 322 ms (3 เฟรม/วินาที)
   จึงวาดมันลงเป้าหมายที่ย่อส่วน (ปรับอัตราส่วนเองตามความลื่นของเฟรม) แล้วขยายกลับมาซ้อน
   ภาพหลุมดำไล่สีนุ่มอยู่แล้ว ย่อแล้วแทบไม่เห็นต่าง ต่างจากการลดจำนวนก้าวซึ่งทำให้ฟิสิกส์เพี้ยน
   และได้แสงฟุ้ง (bloom) มาฟรีจากเป้าหมายเดียวกัน: ตัดส่วนสว่าง → เบลอสองแกน → บวกทับ
   หลุมดำจึงไม่อยู่ใน layer 0 อีกต่อไป ฉากหลักไม่วาดมัน — ท่อนี้เป็นคนวาดและซ้อนเอง */
const BH_LAYER = 3;
// วาดเต็มความละเอียดจอในเฟรมเดียวเสมอ (ผู้ใช้ยืนยันว่าการ์ดจอรับได้ 2026-09-16)
// ของเดิมวาดใหญ่กว่าจอแบบซอยทีละช่องหลายเฟรม + ตรึงลายจานแล้วกระโดดเป็นจังหวะ → ผู้ใช้เห็นเป็น "ภาพตัด ๆ ขยับไว"
const BH_ORB_MAX = 4;                       // ความเร็วลายจานที่แสดงสูงสุด (t_g ต่อวินาทีจริง) — หลุมดำมวลดาวฤกษ์หมุนจริงหลายร้อยรอบ/วินาที
// โหมด "เร่งให้เห็น" (ค่าเริ่มต้น): ก๊าซหมุนด้วยความเร็วคงที่ต่อวินาทีจริงเสมอ ไม่ขึ้นกับความเร็วเวลาจำลอง
// ของจริง M87* ขอบในโคจรรอบละ ~9 วัน ที่เวลาปกติจานจึงนิ่งสนิท ผู้ใช้เห็นเป็นภาพนิ่ง 2 มิติ (2026-09-16)
const BH_ORB_SHOW = 4;
let bhSwirl = true;
// พัลซาร์หมุนจริงหลายรอบต่อวินาที (Vela 11.2) — ที่ 60 ภาพ/วินาที ลำแสงกระโดดครั้งละ ~67° ดูกระตุกมั่ว
// ค่าเริ่มต้นจึงแสดงช้าลง VELA_SLOW เท่า · ผู้ใช้สลับเป็นความเร็วจริงได้ในแผงข้อมูล (2026-09-17)
const VELA_SLOW = 20;
let velaSlow = true;
let glowRec = null, bhCamStill = 0, bhDrawn = false, bhDirty = true, bhNeedDraw = true,
    _bhOrb = 0, _bhOrbVis = 0, _bhTPrev = 0, _bhNowPrev = 0, glowScene = null, glowCam = null, glowQuad = null,
    bhRT = null, glowA = null, glowB = null, glowC = null, glowD = null, glowE = null, glowF = null,
    glowCut = null, glowBlur = null, glowAdd = null, bhW = 0, bhH = 0,
    bgRT = null, bhLens = null, bgMid = null, bgLow = null, bgDown = null;

function glowInit() {
  // เข้ารหัสสีตามจอ: ไม่มีผลกับค่าที่เก็บ (เชเดอร์ของเราเขียนค่าดิบ) แต่ทำให้คีย์โปรแกรมตรงกับตอนวาดลงจอ
  // วัสดุที่คอมไพล์ไว้ตอนบูตจึงใช้ซ้ำได้ ไม่ไปคอมไพล์ใหม่ (ค้าง) ตอนเห็นหลุมดำครั้งแรก
  const rtOpt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false, encoding: renderer.outputEncoding };
  bhRT = new THREE.WebGLRenderTarget(4, 4, rtOpt);
  glowA = new THREE.WebGLRenderTarget(4, 4, rtOpt);    // ชั้นละเอียด 1/2
  glowB = new THREE.WebGLRenderTarget(4, 4, rtOpt);
  glowC = new THREE.WebGLRenderTarget(4, 4, rtOpt);
  glowD = new THREE.WebGLRenderTarget(4, 4, rtOpt);    // ชั้นกลาง 1/4
  glowE = new THREE.WebGLRenderTarget(4, 4, rtOpt);
  glowF = new THREE.WebGLRenderTarget(4, 4, rtOpt);    // ชั้นหยาบ 1/8
  // ฉากหลังทั้งจอ ให้หลุมดำดึงไปดัด · เข้ารหัสสีแบบเดียวกับจอ วัสดุทุกชิ้นจึงใช้โปรแกรมเดิม ไม่ต้องคอมไพล์ใหม่
  bgRT = new THREE.WebGLRenderTarget(4, 4, Object.assign({}, rtOpt, { depthBuffer: true }));
  // ฉากหลังย่อจนเหลือแต่สีเฉลี่ย ใช้เติมทิศที่แสงวนรอบหลุมดำจนชี้ออกนอกจอ (ไม่มีภาพจริงให้ดึง)
  bgMid = new THREE.WebGLRenderTarget(4, 4, rtOpt);
  bgLow = new THREE.WebGLRenderTarget(32, 32, rtOpt);
  const vs = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  bgDown = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null }, uTexel: { value: new THREE.Vector2() } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D uTex; uniform vec2 uTexel; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(uTex, vUv + uTexel * vec2(1.0, -1.0)).rgb
               + texture2D(uTex, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(uTex, vUv + uTexel * vec2(1.0, 1.0)).rgb;
        gl_FragColor = vec4(c * 0.25, 1.0);
      }`,
    depthTest: false, depthWrite: false });
  // ซ้อนภาพหลุมดำแบบทึบทั้งจอ ทีละพิกเซล:
  //   พิกเซลที่เชเดอร์เดินรังสีจริง (อัลฟาในเป้าหมาย ≥ 1/255) → ใช้ผลนั้น
  //   ที่เหลือ (อัลฟา 0: รังสีเฉียดห่าง หรืออยู่นอกแผ่นภาพ) → คิดดัดแสงสนามอ่อนตรงนี้ที่ความละเอียดจอ
  // ตัดสินรายพิกเซล ไม่อิงขอบแผ่นภาพ จึงไม่มีรอยต่อเป็นกรอบสี่เหลี่ยม
  bhLens = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null }, uBg: { value: null },
      uCam: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
      uFwd: { value: new THREE.Vector3() }, uTanH: { value: new THREE.Vector2(1, 1) } },
    vertexShader: vs,
    fragmentShader: `precision highp float;
      uniform sampler2D uTex, uBg;
      uniform vec3 uCam, uRight, uUp, uFwd;
      uniform vec2 uTanH;
      varying vec2 vUv;
${BH_LENS_GLSL}
      void main(){
        vec4 bh = texture2D(uTex, vUv);
        float w = clamp(bh.a * 255.0, 0.0, 1.0);          // สัดส่วนที่เดินรังสีแล้ว
        vec3 col = bh.rgb;
        if (w < 1.0) {
          vec2 p = vUv * 2.0 - 1.0;
          vec3 d0 = normalize(uFwd + uRight * (p.x * uTanH.x) + uUp * (p.y * uTanH.y));
          col += (1.0 - w) * lensSky(bendRay(uCam, d0), vec3(vUv, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
    depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  glowCut = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null }, uCut: { value: 0.60 } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D uTex; uniform float uCut; varying vec2 vUv;
      void main(){ vec4 t = texture2D(uTex, vUv);
        // อัลฟา = (1 + 254 × สัดส่วนแสงของจาน/ลำ) / 255 — ดาวฉากหลังที่ถูกดัดมาจึงไม่ฟุ้งตาม
        vec3 c = t.rgb * max(t.a * 255.0 - 1.0, 0.0) / 254.0;
        gl_FragColor = vec4(max(c - uCut, 0.0) / max(1.0 - uCut, 1e-3), 1.0); }`,
    depthTest: false, depthWrite: false });
  glowBlur = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D uTex; uniform vec2 uDir; varying vec2 vUv;
      void main(){
        vec3 s = texture2D(uTex, vUv).rgb * 0.2270270;
        s += (texture2D(uTex, vUv + uDir * 1.3846154).rgb + texture2D(uTex, vUv - uDir * 1.3846154).rgb) * 0.3162162;
        s += (texture2D(uTex, vUv + uDir * 3.2307692).rgb + texture2D(uTex, vUv - uDir * 3.2307692).rgb) * 0.0702703;
        gl_FragColor = vec4(s, 1.0);
      }`,
    depthTest: false, depthWrite: false });
  glowAdd = new THREE.ShaderMaterial({
    uniforms: { uT1: { value: null }, uT2: { value: null }, uT3: { value: null },
      uW: { value: new THREE.Vector3(0.32, 0.24, 0.16) } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D uT1, uT2, uT3; uniform vec3 uW; varying vec2 vUv;
      void main(){ gl_FragColor = vec4(texture2D(uT1, vUv).rgb * uW.x
                                     + texture2D(uT2, vUv).rgb * uW.y
                                     + texture2D(uT3, vUv).rgb * uW.z, 1.0); }`,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending });
  glowQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bhLens);
  glowQuad.frustumCulled = false;
  glowScene = new THREE.Scene();
  glowScene.add(glowQuad);
  glowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}

function glowPass(mat, target) {
  glowQuad.material = mat;
  renderer.setRenderTarget(target);
  renderer.clear(true, false, false);
  renderer.render(glowScene, glowCam);
}

/* ขนาดของภาพหลุมดำที่แสดงอยู่เปลี่ยน → ชั้นแสงฟุ้งย่อตาม */
function bhRTsized(w, h) {
  bhW = w; bhH = h;
  const sz2 = (rt, d) => rt.setSize(Math.max(8, Math.floor(w / d)), Math.max(8, Math.floor(h / d)));
  sz2(glowA, 2); sz2(glowB, 2); sz2(glowC, 4); sz2(glowD, 4); sz2(glowE, 8); sz2(glowF, 8);
}

/* คืนค่า true ถ้ามีหลุมดำรอซ้อนอยู่ · เรียกหลังวาดฉากหลังลง bgRT แล้ว (เชเดอร์ดึงไปดัด) */
function bhRender() {
  if (!glowRec || !glowRec.holder.visible) return false;
  if (!glowScene) glowInit();
  if (!bhDirty && bhW) return true;          // ไม่มีอะไรเปลี่ยน — ซ้อนภาพเดิมไปเลย ไม่ต้องเดินรังสีใหม่
  // เต็มความละเอียดจอ วาดจบในเฟรมเดียว (ขนาดเท่าจอพอดี ตัวซ้อนภาพอ่านตรงพิกเซลต่อพิกเซล)
  const sz = renderer.getDrawingBufferSize(_bhV2);
  const w = Math.max(16, sz.x), h = Math.max(16, sz.y);
  if (w !== bhW || h !== bhH) { bhRT.setSize(w, h); bhRTsized(w, h); }
  glowRec.mesh.material.uniforms.uBg.value = bgRT.texture;
  // ย่อฉากหลังสองขั้น (1/8 แล้ว 32×32) เหลือสีเฉลี่ยไว้เติมทิศที่หลุดนอกจอ
  bgMid.setSize(Math.max(8, w >> 3), Math.max(8, h >> 3));
  bgDown.uniforms.uTex.value = bgRT.texture;
  bgDown.uniforms.uTexel.value.set(2 / w, 2 / h);
  glowPass(bgDown, bgMid);
  bgDown.uniforms.uTex.value = bgMid.texture;
  bgDown.uniforms.uTexel.value.set(1 / bgMid.width, 1 / bgMid.height);
  glowPass(bgDown, bgLow);
  glowRec.mesh.material.uniforms.uBgLow.value = bgLow.texture;
  const keep = camera.layers.mask;
  camera.layers.set(BH_LAYER);                 // เฉพาะหลุมดำ ไม่มีอย่างอื่นในเป้าหมายนี้
  renderer.setRenderTarget(bhRT);
  renderer.setClearColor(0x000000, 0);
  renderer.clear(true, true, false);
  renderer.render(scene, camera);
  camera.layers.mask = keep;
  renderer.setClearColor(0x05070c, 1);
  // ตัดเก็บเฉพาะส่วนสว่าง แล้วเบลอลงไปทีละชั้น ชั้นถัดไปย่อครึ่งหนึ่งเสมอ
  // การอ่านภาพชั้นก่อนหน้าที่ความละเอียดต่ำกว่าเท่ากับย่อและเบลอไปในตัว แสงจึงฟุ้งไกลขึ้นทุกชั้น
  glowCut.uniforms.uTex.value = bhRT.texture;
  glowPass(glowCut, glowA);
  const blurTo = (src, mid, dst) => {
    glowBlur.uniforms.uTex.value = src.texture;
    glowBlur.uniforms.uDir.value.set(1.4 / mid.width, 0);
    glowPass(glowBlur, mid);
    glowBlur.uniforms.uTex.value = mid.texture;
    glowBlur.uniforms.uDir.value.set(0, 1.4 / dst.height);
    glowPass(glowBlur, dst);
  };
  blurTo(glowA, glowB, glowA);          // ชั้น 1/2
  blurTo(glowA, glowC, glowD);          // ชั้น 1/4
  blurTo(glowD, glowE, glowF);          // ชั้น 1/8
  renderer.setRenderTarget(null);
  bhDrawn = true;
  bhNeedDraw = false;
  return true;
}

/* ดัดแสงทั้งจอ: ฉากหลังวาดลงภาพพักก่อน แล้วหลุมดำกับตัวซ้อนภาพค่อยดึงไปใช้ */
function bgTarget() {
  if (!glowScene) glowInit();
  const sz = renderer.getDrawingBufferSize(_bhV2);
  if (bgRT.width !== sz.x || bgRT.height !== sz.y) bgRT.setSize(sz.x, sz.y);
  renderer.setRenderTarget(bgRT);
}

function bhComposite() {
  const L = bhLens.uniforms, u = glowRec.mesh.material.uniforms;
  L.uTex.value = bhRT.texture;
  L.uBg.value = bgRT.texture;
  L.uCam.value = u.uCam.value; L.uRight.value = u.uRight.value; L.uUp.value = u.uUp.value;
  L.uFwd.value = u.uFwd.value; L.uTanH.value = u.uTanH.value;
  // เฟรมที่ใช้ภาพหลุมดำเดิม bhRender คืนค่าทันทีโดยยังค้างเป้าหมายไว้ที่ bgRT — ต้องกลับมาวาดลงจอเอง
  // (ถ้าวาดลง bgRT ขณะอ่าน bgRT อยู่ WebGL ปฏิเสธทั้งคำสั่ง จอไม่อัปเดต)
  renderer.setRenderTarget(null);
  glowQuad.material = bhLens;
  renderer.render(glowScene, glowCam);
  glowAdd.uniforms.uT1.value = glowA.texture;
  glowAdd.uniforms.uT2.value = glowD.texture;
  glowAdd.uniforms.uT3.value = glowF.texture;
  glowQuad.material = glowAdd;
  renderer.render(glowScene, glowCam);
}

/* ── ท้องฟ้าของกาแล็กซีแม่ (ใช้กับหลุมดำที่อยู่นอกทางช้างเผือก) ──────────
   ทรงกลมกลับด้านที่เกาะไปกับกล้อง ดาวคิดจากทิศในพิกัดโลกจึงอยู่นิ่งบนฟ้าเวลาหมุนกล้อง
   เป็นภาพจำลอง ไม่ใช่ตำแหน่งดาวจริง — กาแล็กซีทรงรีอย่าง M87 ยังไม่มีแคตาล็อกดาวรายดวง */
let hostSky = null, _hostV = new THREE.Vector3();

function hostSkyInit() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uFade: { value: 0 }, uCore: { value: new THREE.Vector3(0, 0, 1) }, uCoreAmt: { value: 1 } },
    vertexShader: `varying vec3 vDir;
      void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uFade, uCoreAmt; uniform vec3 uCore; varying vec3 vDir;
      float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float layer(vec3 d, float sc, float thr, float rad){
        vec3 p = d * sc, ip = floor(p), fp = p - ip;
        float h = h31(ip);
        if (h < thr) return 0.0;
        vec3 c = vec3(h31(ip + 11.3), h31(ip + 27.7), h31(ip + 41.1)) * 0.5 + 0.25;
        return smoothstep(rad, 0.0, length(fp - c)) * (0.35 + fract(h * 91.0));
      }
      void main(){
        vec3 d = normalize(vDir);
        // ใจกลางกาแล็กซีแน่นกว่าขอบ — ยิ่งหันเข้าหาแกนกลาง ดาวยิ่งเยอะและมีแสงเรืองรวม
        float toCore = max(dot(d, uCore), 0.0);
        float dens = mix(0.55, 1.0, pow(toCore, 1.5)) * uCoreAmt;
        float s = layer(d, 210.0, 0.9955 - 0.003 * dens, 0.12) * 1.0
                + layer(d, 95.0, 0.9975 - 0.002 * dens, 0.10) * 0.7;
        // ประชากรดาวเก่าของกาแล็กซีทรงรี = เหลืองส้ม ไม่ใช่ฟ้าขาวแบบดาวเกิดใหม่
        vec3 col = vec3(1.0, 0.86, 0.66) * s * 1.6;
        col += vec3(0.30, 0.22, 0.14) * pow(toCore, 6.0) * 0.5 * dens;   // แสงเรืองรวมของใจกลาง
        gl_FragColor = vec4(col * uFade, 1.0);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.BackSide
  });
  hostSky = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
  hostSky.scale.setScalar(1e7);
  hostSky.frustumCulled = false;
  hostSky.renderOrder = -100;
  hostSky.visible = false;
  scene.add(hostSky);
}

/* เรียกจาก farPose ของหลุมดำที่อยู่นอกทางช้างเผือก */
function hostSkyPose(rec) {
  if (!hostSky) hostSkyInit();
  // ห่างจากหลุมดำกี่ปีแสง — เข้าใกล้กว่าขนาดกาแล็กซีเมื่อไรถึงเปิดฟ้าชุดนี้
  const ly = rec.holder.position.distanceTo(camera.position) * KMU / LY;
  const fade = 1 - smoothClamp(ly, 20000, 90000);
  hostSky.visible = fade > 0.004;
  if (!hostSky.visible) return;
  hostSky.position.copy(camera.position);
  hostSky.material.uniforms.uFade.value = fade;
  hostSky.material.uniforms.uCoreAmt.value = 1;
  _hostV.copy(rec.holder.position).sub(camera.position);
  if (_hostV.lengthSq() > 0) hostSky.material.uniforms.uCore.value.copy(_hostV.normalize());
}

const smoothClamp = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ตัวแปรร่วมของหลุมดำเคอร์ — งบการเดินรังสีปรับตามความลื่นของเฟรม */
// ก้าวสูงสุดต่อรังสี — รังสีที่วิ่งข้ามแกนหมุนต้องกวาดมุม φ ครึ่งรอบ ใช้ก้าวเพิ่มอีกราว 50
// งบ 170 เดิมไม่พอ รังสีแถวแกนเดินไม่จบกลายเป็นเส้นดำตั้งกลางภาพ (วัดแล้ว 600 ไม่เหลือพิกเซลค้างเลยแม้ซูมใกล้)
// รังสีส่วนใหญ่จบเองก่อนถึงงบ จึงเพิ่มงานเฉพาะรังสีที่ยากจริง
const bhSteps = 600;
const _bhV = new THREE.Vector3(), _bhR = new THREE.Vector3(), _bhU = new THREE.Vector3();
const _bhV2 = new THREE.Vector2();
const _qVela = new THREE.Quaternion(), _vVela = new THREE.Vector3(), _cVela = new THREE.Vector3(), _sVela = new THREE.Vector3();
const _bhSig = [0, 0, 0, 0, 0, 0, 0, 0, 0]; // สภาพของภาพเฟรมก่อน ใช้ดูว่ามีอะไรเปลี่ยนไหม

/* วางแกนหมุนของหลุมดำในพิกัดจริง: เอียง incl องศาจากแนวสายตา ไปทางมุมตำแหน่ง axisPA บนท้องฟ้า
   (มุมตำแหน่งวัดจากทิศเหนือของท้องฟ้าไปทางตะวันออก) แล้วสร้างฐานตั้งฉากไว้ให้เชเดอร์ใช้
   M87*: EHT 2019 (Paper V) สรุปว่าโมเมนตัมเชิงมุมชี้ออกจากโลก บนท้องฟ้าจึงเห็นก๊าซหมุนตามเข็มนาฬิกา
   ทำให้ขอบด้านใต้ของวงสว่างกว่า ตรงกับภาพที่ EHT ถ่ายได้ */
function kerrFrame(f) {
  const los = new THREE.Vector3(f._world.x, f._world.y, f._world.z).normalize();   // จากโลกออกไปหาหลุมดำ
  const nn = celNorth();
  const north = nn.clone().addScaledVector(los, -nn.dot(los)).normalize();
  const east = new THREE.Vector3().crossVectors(north, los).normalize();           // ตะวันออกบนท้องฟ้า
  const pa = (f.axisPA || 0) * DEG, inc = (f.incl || 0) * DEG;
  const onSky = north.clone().multiplyScalar(Math.cos(pa)).addScaledVector(east, Math.sin(pa));
  f._axis = los.clone().multiplyScalar(Math.cos(inc)).addScaledVector(onSky, Math.sin(inc)).normalize();
  const seed = Math.abs(f._axis.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  f._ax = new THREE.Vector3().crossVectors(seed, f._axis).normalize();
  f._ay = new THREE.Vector3().crossVectors(f._axis, f._ax).normalize();
}

/* ── M87*: คำนวณเส้นทางแสงจริงในเมตริกเคอร์ ─────────────────────────────
   ยิงรังสีย้อนกลับจากกล้องทีละพิกเซล แล้วเดินสมการจีโอเดสิกไร้มวลในกาลอวกาศของหลุมดำหมุน
   (พิกัด Boyer–Lindquist · หน่วย M = GM/c² · พลังงานที่อนันต์ E = 1 · L = p_φ คงที่)
   ด้วยรูปแบบแฮมิลโทเนียน H = ½ g^{μν} p_μ p_ν = 0 และวิธีรุงเง-คุตตาอันดับสี่ ก้าวยาวปรับเอง
   สิ่งที่โผล่มาเองจากการคำนวณ ไม่ได้วาดเพิ่ม:
     · เงาหลุมดำที่เบี้ยวไม่กลม (สปินดันขอบเงาไปข้างหนึ่ง)
     · วงแหวนโฟตอน = ภาพอันดับสูงของจานที่วนรอบหลุมดำก่อนหลุดออกมา
     · จานด้านหลังที่ถูกดัดแสงให้โค้งข้ามเหนือเงา และผิวล่างของจานที่โผล่ใต้เงา
     · ดอปเพลอร์บีมมิง + เรดชิฟต์จากแรงโน้มถ่วง (I ∝ g⁴ · อุณหภูมิที่เห็น ∝ g) — ด้านที่วิ่งเข้าหาเราจึงสว่างกว่ามาก
   วางแกนหมุนตามของจริง: เอียง 17° จากแนวสายตา มุมตำแหน่งบนท้องฟ้าตามลำอนุภาคของ M87
   ดูจากโลกจึงเห็นเป็นวงแบบภาพ EHT — บินไปดูจากด้านข้างถึงจะเห็นจานม้วนแบบในหนัง */
/* ── ดัดแสงทั้งจอ: ชิ้นเชเดอร์ที่ใช้ร่วมกันระหว่างหลุมดำกับตัวซ้อนภาพ (bhLens) ─────────
   หน่วย M = GM/c² · เวกเตอร์ทุกตัวอยู่ในกรอบหลุมดำ (แกนหมุน = z)
   ผู้ใช้ต้องประกาศ uRight uUp uFwd uTanH uBg ไว้ก่อนแทรกชิ้นนี้
   ฉากหลัง (uBg) คือภาพที่ renderFrame วาดไว้แล้วทั้งจอ จึงดัดได้ทุกอย่างที่อยู่ในฉาก ทั้งดาว กาแล็กซี และฟ้าของกาแล็กซีแม่ */
const BH_LENS_GLSL = `
      /* แรงดัดที่เหลือตั้งแต่จุด P (ทิศ D) ออกไปถึงอนันต์ — สนามอ่อนของชวาร์สชิลด์ถึงพจน์อันดับสอง
         ทั้งเส้นดัด 4/b + 15π/(4b²) · เริ่มกลางทางได้สัดส่วน (1 − P·D/|P|)/2 ของทั้งหมด */
      vec3 bendRay(vec3 P, vec3 D){
        float rP = length(P), s = dot(P, D);
        vec3 perp = P - s * D;
        float b = length(perp);
        if (b < 1e-3) return D;
        float al = min((4.0 / b + 11.780972 / (b * b)) * 0.5 * (1.0 - s / rP), 3.0);
        return normalize(D * cos(al) - perp * (sin(al) / b));
      }
      /* ทิศ → ตำแหน่งบนจอ (xy) กับน้ำหนัก z (1 = อยู่ในจอ · 0 = นอกจอหรืออยู่หลังกล้อง) */
      vec3 lensScreen(vec3 d){
        float z = dot(d, uFwd);
        if (z < 1e-3) return vec3(0.5, 0.5, 0.0);
        vec2 p = vec2(dot(d, uRight), dot(d, uUp)) / (z * uTanH);
        return vec3(p * 0.5 + 0.5, 1.0 - smoothstep(0.93, 1.0, max(abs(p.x), abs(p.y))));
      }
      /* ฟ้าตามทิศที่ถูกดัด (สนามอ่อน) — ถ้าหลุดขอบจอ ใช้ภาพเดิมของพิกเซลนั้น (ทิศต่างกันไม่กี่องศา) */
      vec3 lensSky(vec3 dE, vec3 scr0){
        vec3 base = texture2D(uBg, scr0.xy).rgb;
        vec3 sc = lensScreen(dE);
        return sc.z > 0.0 ? mix(base, texture2D(uBg, sc.xy).rgb, sc.z) : base;
      }
`;

function kerrBlackHoleMaterial(def) {
  const a = Math.min(Math.max(def.spin != null ? def.spin : 0.9, 0), 0.998);
  // รัศมีวงโคจรเสถียรวงในสุด (ISCO) ของเคอร์ — Bardeen, Press & Teukolsky 1972
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const isco = 3 + z2 - Math.sqrt(Math.max((3 - z1) * (3 + z1 + 2 * z2), 0));
  return new THREE.ShaderMaterial({
    uniforms: {
      uA: { value: a },
      uCam: { value: new THREE.Vector3(0, 0, 60) },      // ตำแหน่งกล้องในกรอบหลุมดำ (M)
      uRight: { value: new THREE.Vector3(1, 0, 0) },     // แกนของแผ่นภาพในกรอบหลุมดำ
      uUp: { value: new THREE.Vector3(0, 1, 0) },
      uRin: { value: isco }, uRout: { value: def.rout != null ? def.rout : 18 },
      uSteps: { value: 170 }, uOrb: { value: 0 }, uFlick: { value: 0 },
      uExpo: { value: 1.92 }, uStars: { value: def.acc ? 0.55 : 1.1 }, uStarSc: { value: 400 },
      uJet: { value: def.jet || 0 },
      // ดัดแสงทั้งจอ: ภาพฉากหลังที่วาดไว้แล้ว + ทิศกล้อง/มุมรับภาพ (กรอบหลุมดำ) ไว้ฉายทิศที่ถูกดัดกลับลงจอ
      uBg: { value: null }, uBgLow: { value: null }, uFwd: { value: new THREE.Vector3(0, 0, -1) }, uTanH: { value: new THREE.Vector2(1, 1) },
      uToWorld: { value: new THREE.Matrix3() }, uHost: { value: 0 }, uCoreW: { value: new THREE.Vector3(0, 0, 1) }
    },
    // ทรงกลมหนึ่งหน่วยล้อมกล้อง ไม่หมุน → ตำแหน่งบนผิว = ทิศของรังสี (พิกัดฉาก)
    vertexShader: `varying vec3 vDir;
      void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float;
      uniform float uA, uRin, uRout, uSteps, uOrb, uFlick, uExpo, uStars, uStarSc, uJet, uHost;
      uniform vec3 uCam, uRight, uUp, uFwd, uCoreW;
      uniform vec2 uTanH;
      uniform mat3 uToWorld;
      uniform sampler2D uBg, uBgLow;
      varying vec3 vDir;
      #define MAXSTEP 600
      #define JBETA 0.95                      // ความเร็วพลาสมาในลำ (เท่าความเร็วแสง)
      #define JGAM 3.2026                     // แฟกเตอร์ลอเรนซ์ที่ความเร็วนั้น
${BH_LENS_GLSL}
      /* ดาวของกาแล็กซีแม่ — สูตรเดียวกับทรงกลม hostSky ทุกตัวอักษร ส่วนที่ต่อจากภาพฉากหลังจึงไม่มีรอยต่อ */
      float hsh(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float hostLayer(vec3 d, float sc, float thr, float rad){
        vec3 p = d * sc, ip = floor(p), fp = p - ip;
        float h = hsh(ip);
        if (h < thr) return 0.0;
        vec3 c = vec3(hsh(ip + 11.3), hsh(ip + 27.7), hsh(ip + 41.1)) * 0.5 + 0.25;
        return smoothstep(rad, 0.0, length(fp - c)) * (0.35 + fract(h * 91.0));
      }
      vec3 hostStars(vec3 d){
        float toCore = max(dot(d, uCoreW), 0.0);
        float dens = mix(0.55, 1.0, pow(toCore, 1.5));
        float s = hostLayer(d, 210.0, 0.9955 - 0.003 * dens, 0.12) + hostLayer(d, 95.0, 0.9975 - 0.002 * dens, 0.10) * 0.7;
        return (vec3(1.0, 0.86, 0.66) * s * 1.6 + vec3(0.30, 0.22, 0.14) * pow(toCore, 6.0) * 0.5 * dens) * uHost;
      }

      float hash31(vec3 p){
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float hash21(vec2 p){
        vec3 q = fract(vec3(p.x, p.y, p.x) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      /* พิกัด Boyer–Lindquist → คาร์ทีเซียน (ทรงรีแบน) */
      vec3 blCart(float r, float th, float ph, float a){
        float sr = sqrt(r * r + a * a), s = sin(th);
        return vec3(sr * s * cos(ph), sr * s * sin(ph), r * cos(th));
      }
/* สีของวัตถุดำโดยประมาณ: t = 0 แดงถ่านเข้ม · 0.5 อำพันทอง · 1 งาช้างขาว · เกิน 1 ขาวอมฟ้า
         ขอบนอกจานเย็นกว่ามาก ต้องมีปลายแดงเข้มด้วย และรักษาเฉดทองร้อนก่อนม้วนเข้าขาวอมฟ้า */
      vec3 bbCol(float t){
        t = clamp(t, 0.0, 1.85);
        vec3 c = mix(vec3(0.48, 0.06, 0.015), vec3(0.96, 0.28, 0.04), smoothstep(0.0, 0.24, t));
        c = mix(c, vec3(1.0, 0.56, 0.14), smoothstep(0.18, 0.50, t));
        c = mix(c, vec3(1.0, 0.86, 0.58), smoothstep(0.45, 0.90, t));
        c = mix(c, vec3(1.0, 0.96, 0.88), smoothstep(0.84, 1.25, t));
        return mix(c, vec3(0.84, 0.92, 1.0), smoothstep(1.18, 1.75, t));
      }
      /* ดาวฉากหลังแบบสุ่มตามทิศทาง — ใช้เฉพาะบริเวณที่แสงถูกดัดแรง ๆ จึงไม่ซ้อนกับดาวจริงในฉาก */
      float starField(vec3 d, float sc){
        float acc = 0.0;
        vec3 p = d * sc, ip = floor(p), fp = p - ip;
        float h = hash31(ip);
        if (h > 0.88) {
          vec3 c = vec3(hash31(ip + 11.3), hash31(ip + 27.7), hash31(ip + 41.1)) * 0.5 + 0.25;
          acc += smoothstep(0.14, 0.0, length(fp - c)) * (0.25 + fract(h * 91.0));
        }
        p = d * sc * 2.3; ip = floor(p); fp = p - ip;
        h = hash31(ip + 5.0);
        if (h > 0.93) {
          vec3 c = vec3(hash31(ip + 3.1), hash31(ip + 7.7), hash31(ip + 13.1)) * 0.5 + 0.25;
          acc += smoothstep(0.10, 0.0, length(fp - c)) * (0.2 + fract(h * 57.0)) * 0.7;
        }
        return acc;
      }
      /* เมฆพลาสมา 3 มิติแบบมีปริมาตรจริง (Fast Stratified 3D Volumetric MHD Torus):
         เลื่อนเฟสลายตามความสูง zn = z/H ทั้ง 3 ชั้น → ได้พารัลแลกซ์เมฆ 3 มิติจริงและเร็วกว่า vnoise3 8 เท่า ไม่กระตุก */
      float diskCloud(float rho, float zn, float ph, float orb, float flick){
        float shear1 = ph - orb * 0.16 + 2.35 * log(max(rho, 1.0));
        vec2 b1 = vec2(cos(shear1), sin(shear1)) * 1.55 + vec2(rho * 0.42 + zn * 0.92, -zn * 0.68 + flick * 0.018);
        float n1 = vnoise(b1) * 0.62 + vnoise(b1 * 2.35 + vec2(3.7, -2.1)) * 0.38;
        // ริ้วเส้นใยแม่เหล็กเส้นเล็กที่หมุนเร็วขึ้นในชั้นในและแยกชั้นตามความสูง zn
        float shear2 = ph * 2.0 - orb * 0.29 + 3.65 * log(max(rho, 1.0));
        vec2 b2 = vec2(cos(shear2), sin(shear2)) * 1.25 + vec2(rho * 2.15 - zn * 1.15, zn * 1.55 - flick * 0.03);
        float n2 = vnoise(b2);
        return clamp(n1 * 0.68 + n2 * 0.36, 0.0, 1.0);
      }
      /* ACES filmic tone mapping (สูตรย่อของ Narkowicz) — ไฮไลต์ม้วนเข้าหาขาวอย่างนุ่ม
         ไม่แบนเป็นแผ่นขาวเหมือน 1 − exp(−x) จึงยังเห็นลายในส่วนที่สว่างจัด */
      vec3 aces(vec3 x){
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }
      /* อนุพันธ์ของเส้นจีโอเดสิกไร้มวลในเมตริกเคอร์ (M = 1, E = 1, L = p_φ คงที่)
         ได้จาก dx/dλ = ∂H/∂p, dp/dλ = −∂H/∂x กับ H = F/(2Σ)
         รูปแบบนี้ผ่านจุดกลับตัวได้เองโดยไม่ต้องคอยสลับเครื่องหมายรากอย่างสมการของคาร์เตอร์ */
      void deriv(float a, float a2, float L, float L2, float r, float th, float pr, float pth,
                 out float dr, out float dth, out float dph, out float dpr, out float dpth){
        float s = sin(th), c = cos(th);
        s = (s < 0.0 ? -1.0 : 1.0) * max(abs(s), 1e-4);      // กันหารศูนย์บนแกนหมุน (1e-4 ป้องกัน L²/sin³θ พุ่งล้น float32)
        float r2 = r * r;
        float Sig = r2 + a2 * c * c;
        float Del = max(r2 - 2.0 * r + a2, 1e-3);             // การเดินหยุดก่อนถึงขอบฟ้าอยู่แล้ว
        float iS = 1.0 / s, iSig = 1.0 / Sig, iDel = 1.0 / Del;   // หารสามครั้ง ที่เหลือคูณส่วนกลับ
        float s2 = s * s, iS2 = iS * iS;
        float rr = r2 + a2;
        float das = Del - a2 * s2;
        float N = -(rr * rr - a2 * Del * s2) + 4.0 * a * r * L + das * L2 * iS2;
        float F = Del * pr * pr + pth * pth + N * iDel;
        dr  = Del * pr * iSig;
        dth = pth * iSig;
        dph = (4.0 * a * r + 2.0 * L * das * iS2) * (0.5 * iSig * iDel);
        float Delr = 2.0 * r - 2.0;
        float Nr = -(4.0 * r * rr - a2 * s2 * Delr) + 4.0 * a * L + Delr * L2 * iS2;
        float Pr = (Nr * Del - N * Delr) * iDel * iDel;
        float sc = s * c;
        dpr = -(Delr * pr * pr + Pr) * (0.5 * iSig) + F * r * iSig * iSig;
        float Pth = 2.0 * a2 * sc - 2.0 * L2 * c * iS2 * iS;
        dpth = -Pth * (0.5 * iSig) - F * a2 * sc * iSig * iSig;
      }

      void main(){
        float a = uA, a2 = uA * uA;
        float rh = 1.0 + sqrt(max(1.0 - a2, 0.0));            // ขอบฟ้าเหตุการณ์ของเคอร์

        // ทิศของรังสีที่เข้ากล้องพิกเซลนี้ (พิกัดฉาก) → หมุนเข้ากรอบหลุมดำ (แกนหมุน = z)
        // uToWorld มีคอลัมน์เป็นแกนของกรอบหลุมดำ ส่วนกลับจึงคือการดอตกับแต่ละคอลัมน์
        vec3 dw = normalize(vDir);
        vec3 d0 = normalize(vec3(dot(dw, uToWorld[0]), dot(dw, uToWorld[1]), dot(dw, uToWorld[2])));

        // รังสีที่เฉียดห่างมากและไม่ตัดระนาบจาน — ไม่ต้องเดิน ปล่อยให้ตัวซ้อนภาพ (bhLens) ดัดด้วยสูตรสนามอ่อน
        // อัลฟา 0 = "ยังไม่ได้คิด" · พิกเซลที่เดินรังสีแล้วอัลฟาอย่างน้อย 1/255 เสมอ
        float bImp = length(cross(uCam, d0));
        float tPl = abs(d0.z) > 1e-6 ? -uCam.z / d0.z : -1.0;
        float rPl = tPl > 0.0 ? length(uCam + d0 * tPl) : 1e9;
        float bAxis = abs(uCam.x * d0.y - uCam.y * d0.x) / max(length(d0.xy), 1e-4);
        bool nearJet = uJet > 0.0 && bAxis < 7.5 && bImp < 42.0;
        if (!nearJet && bImp > uRout + 6.0 && rPl > uRout + 2.0) { gl_FragColor = vec4(0.0); return; }

        // กล้อง → พิกัด Boyer–Lindquist
        float R2 = dot(uCam, uCam), dd = R2 - a2;
        float r0 = sqrt(max(0.5 * (dd + sqrt(dd * dd + 4.0 * a2 * uCam.z * uCam.z)), 1e-4));
        float th0 = acos(clamp(uCam.z / r0, -1.0, 1.0));
        float ph0 = atan(uCam.y, uCam.x);
        float s0 = sin(th0), c0 = cos(th0), sr0 = sqrt(r0 * r0 + a2);

        // ฐานตั้งฉากท้องถิ่น แล้วแตกทิศของรังสีลงบนฐานนั้น
        vec3 er = normalize(vec3(r0 * s0 * cos(ph0) / sr0, r0 * s0 * sin(ph0) / sr0, c0));
        vec3 eth = normalize(vec3(sr0 * c0 * cos(ph0), sr0 * c0 * sin(ph0), -r0 * s0));
        vec3 eph = vec3(-sin(ph0), cos(ph0), 0.0);
        float nr = dot(d0, er), nt = dot(d0, eth), np = dot(d0, eph);

        // โมเมนตัมเริ่มต้นผ่านผู้สังเกตแบบ ZAMO (กรอบที่ไม่หมุนเทียบท้องถิ่น) แล้วปรับให้ E = 1
        float Sig0 = r0 * r0 + a2 * c0 * c0;
        float Del0 = max(r0 * r0 - 2.0 * r0 + a2, 1e-4);
        float A0 = (r0 * r0 + a2) * (r0 * r0 + a2) - a2 * Del0 * s0 * s0;
        float om0 = 2.0 * a * r0 / A0;
        float al0 = sqrt(max(Sig0 * Del0 / A0, 1e-9));
        float L = np * sqrt(A0 / Sig0) * s0;
        float E = al0 + om0 * L;
        L /= E;
        // รังสีที่วิ่งเฉียดแกนหมุนมาก (L เล็กจิ๋ว): ในพิกัด Boyer–Lindquist φ ต้องกวาดครึ่งรอบในช่วงสั้นมาก
        // ตัวกันหารศูนย์ข้างบนทำให้กวาดไม่ครบ ทิศปลายทางเพี้ยน → เป็นเส้นดำตามแนวแกนกลางภาพ
        // ให้รังสีกลุ่มนี้ผ่านแกนพอดี (L = 0) แทน — รังสีที่ L ใหญ่กว่านี้เข้าใกล้แกนไม่ถึง 3 เท่าของตัวกัน
        // เกณฑ์ต้องเล็กกว่าหนึ่งพิกเซลแม้กล้องอยู่ใกล้ขั้ว (ตอนมองจากบน L ต่อพิกเซลเล็กลงมาก)
        // เคยใช้ 6e-4 → มองจากบนแล้วเห็นแถบตั้งกว้าง ~5 px ที่ทุกแถวเป็นสีเดียว
        if (abs(L) < 1.2e-4 * max(r0, max(uRout * 1.6, 30.0))) L = 0.0;
        float pr = nr * sqrt(Sig0 / Del0) / E;
        float pth = nt * sqrt(Sig0) / E;
        float Ecam = (1.0 - om0 * L) / al0;                   // พลังงานที่กล้องวัดได้

        float r = r0, th = th0, ph = ph0;
        float rPrev = r, thPrev = th, phPrev = ph;
        float rEsc = max(uRout * 1.6, uJet > 0.0 ? 45.0 : 30.0);
        vec3 col = vec3(0.0);
        float trans = 1.0, fate = 0.0;                        // 1 = ตกลงหลุม · 2 = หลุดออกไป
        float totalAng = 0.0;                                 // มุมที่แสงถูกดัดสะสม (สูง = วนรอบทรงกลมโฟตอน)

        float L2 = L * L;
        float camZn = uCam.z / max(length(uCam), 1e-6);      // cos ของมุมระหว่างแกนหมุนกับแนวสายตา
        for (int i = 0; i < MAXSTEP; i++) {
          if (float(i) >= uSteps) break;
          float k1r, k1t, k1p, k1a, k1b;
          deriv(a, a2, L, L2, r, th, pr, pth, k1r, k1t, k1p, k1a, k1b);

          // ก้าวยาวปรับเอง: จำกัดทั้งมุมที่กวาดต่อก้าว สัดส่วนรัศมี และการเข้าใกล้ขั้วแกนหมุน (sin θ → 0)
          float wd = smoothstep(rh + 0.02, rh + 0.9, r);
          float h = min(0.060 / max(abs(k1t) + abs(k1p) * wd, 1e-9), 0.30 * r / max(abs(k1r), 1e-9));
          h = min(h, 0.30 * (r - rh) + 0.006);
          // กันก้าว RK4 กระโดดข้ามขั้วแกนหมุนและคุมแรงหนีศูนย์ L²/sin³θ ไม่ให้ระเบิดเป็นเส้นประดำแนวตั้ง
          float sinT = abs(sin(th));
          if (cos(th) * k1t < 0.0 && sinT < 0.38) {
            h = min(h, max(0.32 * sinT / max(abs(k1t), 1e-9), 0.002));
          }
          h = min(h, 0.28 * (abs(pth) + 0.40) / max(abs(k1b), 1e-9));
          float rhoNow = sqrt(r * r + a2) * sinT;
          float azNow = abs(r * cos(th));
          // บีบก้าวเฉพาะภายในปริมาตรเมฆพลาสมา 3 มิติ และท่อลำเจ็ต เพื่อให้ชั้นเมฆเนียนละเอียดและยังคงลื่น 60 FPS
          if (uRout > uRin && rhoNow < uRout * 1.08 && azNow < 4.4) {
            h = min(h, 0.46 + 0.085 * rhoNow);
          }
          if (uJet > 0.0 && r < 44.0 && rhoNow < 7.0) h = min(h, 0.85);
          h = min(h, 50.0);

          // สะสมผลถ่วงน้ำหนักไปทีละขั้น แล้วนำ k ชุดเก่ามาใช้ซ้ำ — k ที่ต้องอยู่พร้อมกันจึงเหลือสองชุด
          float sr = k1r, st = k1t, sp = k1p, sa = k1a, sb = k1b;
          float hh = 0.5 * h;
          float k2r, k2t, k2p, k2a, k2b;
          deriv(a, a2, L, L2, r + hh * k1r, th + hh * k1t, pr + hh * k1a, pth + hh * k1b, k2r, k2t, k2p, k2a, k2b);
          sr += 2.0 * k2r; st += 2.0 * k2t; sp += 2.0 * k2p; sa += 2.0 * k2a; sb += 2.0 * k2b;
          deriv(a, a2, L, L2, r + hh * k2r, th + hh * k2t, pr + hh * k2a, pth + hh * k2b, k1r, k1t, k1p, k1a, k1b);
          sr += 2.0 * k1r; st += 2.0 * k1t; sp += 2.0 * k1p; sa += 2.0 * k1a; sb += 2.0 * k1b;
          deriv(a, a2, L, L2, r + h * k1r, th + h * k1t, pr + h * k1a, pth + h * k1b, k2r, k2t, k2p, k2a, k2b);
          sr += k2r; st += k2t; sp += k2p; sa += k2a; sb += k2b;

          rPrev = r; thPrev = th; phPrev = ph;
          float h6 = h / 6.0;
          float rNext = r + h6 * sr, thNext = th + h6 * st, phNext = ph + h6 * sp;
          float prNext = pr + h6 * sa, pthNext = pth + h6 * sb;
          if (!(rNext > 0.0) || rNext > 1e6) {
            fate = rPrev < rh + 1.2 ? 1.0 : 2.0;
            break;
          }
          totalAng += abs(h6 * st) + abs(h6 * sp) * sinT;
          r = rNext; th = thNext; ph = phNext; pr = prNext; pth = pthNext;

          float zj = r * cos(th), az = abs(zj);
          float sinCur = abs(sin(th));
          float rho = sqrt(r * r + a2) * sinCur;

          // ── ลำอนุภาคสัมพัทธภาพ (Blandford–Znajek MHD Jet): พุ่งขึ้น–ลงจากปล่องขั้วแม่เหล็กตรงกลางเมฆ 3 มิติ
          if (uJet > 0.0 && az > rh + 0.12 && az < 44.0 && rho < 7.0) {
            float w = 0.34 * pow(max(az - 0.55, 0.08), 0.52);     // ฐานพาราโบลาเรียวคมแบบ VLBI/GMVA ของ M87*
            float rn = rho / max(w, 0.05);
            if (rn < 2.5) {
              float sheath = exp(-pow((rn - 0.76) / 0.25, 2.0)) * 0.78;   // ปลอกขอบสว่างคู่ (edge-brightened rail)
              float spine  = exp(-pow(rn / 0.34, 2.0)) * 0.65;            // แกนพลาสมาความเร็วสัมพัทธภาพตรงกลาง
              float envBase = smoothstep(rh + 0.12, rh + 2.6, az);
              float envTip  = exp(-az * 0.072) * (1.0 - smoothstep(30.0, 44.0, az));
              float twist = ph - sign(zj) * (az * 0.42 - uOrb * 0.08);
              vec2 jp = vec2(cos(twist), sin(twist)) * (1.15 + 0.05 * az) + vec2(az * 0.58 - uOrb * 0.14, rn * 1.35);
              float jn = 0.55 * vnoise(jp) + 0.30 * vnoise(jp * 2.35 + 4.1) + 0.15 * vnoise(jp * 5.2 - 2.7);
              float helix = pow(clamp(jn * 1.32, 0.0, 1.0), 1.80);
              float knots = 0.70 + 0.55 * pow(0.5 + 0.5 * sin(az * 1.12 - uOrb * 0.22 + jn * 2.4), 4.0);
              float prof = (sheath * (0.42 + 1.15 * helix) + spine * (0.65 + 0.65 * helix) * smoothstep(rh + 0.05, rh + 1.8, az)) * knots;
              float dens = prof * envBase * envTip;
              if (dens > 0.0015) {
                float cosJet = sign(zj) * camZn;
                float dop = 1.0 / (1.44 * (1.0 - 0.72 * cosJet));
                float beam = pow(clamp(dop, 0.18, 2.35), 2.05);
                vec3 jCol = mix(vec3(0.28, 0.46, 0.98), vec3(0.68, 0.88, 1.0), clamp(spine * 1.15 + 0.28 * max(cosJet, 0.0), 0.0, 1.0));
                col += trans * dens * beam * h * (0.044 * uJet) * jCol;
              }
            }
          }

          // ── จานพอกพูนมวล 3 มิติแบบมีปริมาตร (3D Volumetric Flared Plasma Torus)
          // เรย์มาร์ชผ่านความหนาจริง H(ρ) ทุกก้าว RK4 → เห็นชั้นเมฆซ้อนลึก 3 มิติและขอบนอกโปร่งแสงให้ดาวทะลุได้ ไร้แผ่นตัดดำ!
          if (uRout > uRin && rho > rh * 1.02 && rho < uRout * 1.08) {
            float H = 0.24 + 0.135 * pow(max(rho - uRin * 0.75, 0.0), 0.78);
            if (az < H * 3.1) {
              float zn = zj / H;
              float vert = exp(-0.55 * zn * zn);
              // ขอบในค่อย ๆ ไหลวนลงขอบฟ้า (plunging inflow) · ขอบนอกจางนุ่มละลายไปกับอวกาศไร้ขอบกระดาษ
              float innerFade = smoothstep(rh * 1.04, uRin * 1.18, rho);
              float outerFade = pow(1.0 - smoothstep(uRout * 0.24, uRout * 1.06, rho), 1.95);
              float env = vert * innerFade * outerFade;
              if (env > 0.002) {
                float rEff = max(rho, uRin * 0.92);
                float om = 1.0 / (pow(rEff, 1.5) + a);
                float turb = diskCloud(rho, zn, ph, uOrb, uFlick);
                float cl = pow(clamp(turb * 1.32, 0.0, 1.0), 2.1);
                float dens = env * (0.20 + 1.55 * cl);

                float em = pow(uRin / rEff, 1.26) * (0.30 + 0.70 * smoothstep(uRin * 0.75, uRin * 1.45, rho));
                // ดอปเพลอร์บีมมิง + เรดชิฟต์จากแรงโน้มถ่วง
                float gtt = -(1.0 - 2.0 / rEff), gtp = -2.0 * a / rEff, gpp = rEff * rEff + a2 + 2.0 * a2 / rEff;
                float ut = inversesqrt(max(-(gtt + 2.0 * om * gtp + om * om * gpp), 1e-6));
                float g = Ecam / max(ut * (1.0 - om * L), 1e-4);
                // คุมช่วงไดนามิกด้วย soft-knee 0.32 ให้ฝั่งขวาเห็นเมฆ 3 มิติสีทองสว่างชัดเจน ไม่ขาวตันเสียรายละเอียด
                float gPow = pow(clamp(g, 0.14, 2.5), 2.40);
                float gBoost = gPow / (1.0 + 0.32 * gPow);

                // ขับวงแหวนโฟตอนเส้นบางคมกริบจากรังสีที่วนโค้งชิดทรงกลมโฟตอน
                float phNear = exp(-pow((r - (rh + 0.95)) / 0.58, 2.0));
                float phBoost = 1.0 + 1.15 * smoothstep(2.85, 3.85, totalAng) * (0.35 + 0.65 * phNear);
                // แกนกลางจานร้อนสว่าง เปลือกเมฆบน–ล่างโทนอำพันเข้มกว่า ช่วยเน้นความนูนลึก 3 มิติชัดเจน
                float midHeat = 0.68 + 0.38 * exp(-1.7 * zn * zn);
                float temp = clamp(pow(max(em, 1e-4), 0.32) * pow(max(g, 0.1), 0.72) * midHeat * (0.82 + 0.28 * cl), 0.0, 1.55);

                // Beer–Lambert absorption ผูกกับความหนาแน่นพลาสมา: ขอบนอกโปร่งใส >94% ดาวทะลุเนียน · ใจกลางบังกันเองเกิดมิติความลึก 3 มิติ
                float sigma = 0.08 + 0.30 * exp(-rho / (uRin * 2.6));
                float dTau = dens * sigma * h;
                col += trans * dens * (0.45 * h * em * gBoost * phBoost) * bbCol(temp);
                trans *= exp(-dTau);
                if (trans < 0.015) { fate = 3.0; break; }
              }
            }
          }
          if (r < rh + 0.035) { fate = 1.0; break; }
          if (r > rEsc && pr > 0.0) { fate = 2.0; break; }
        }

        // หลุดออกไป: ดาวฉากหลังที่ถูกเลนส์ดัด · ตกลงไป: ดำสนิท (บังฉากหลัง)
        // เดินจนหมดงบ: ถ้าไม่ได้กำลังตกลงชิดขอบฟ้า ให้ถือว่าหลุดออกไป จะได้ไม่ทิ้งจุดดำตามแนวแกนหมุน
        if (fate == 0.0 && (pr > 0.0 || r > rh + 1.8)) fate = 2.0;
        vec3 sky = vec3(0.0);
        if (fate == 2.0) {
          if (trans > 0.01) {
            // ทิศตอนพ้นย่านที่เดินรังสี + แรงดัดที่เหลือจากตรงนั้นถึงอนันต์ (สูตรเดียวกับรังสีที่ไม่ได้เดิน รอยต่อจึงเนียน)
            vec3 pE = blCart(r, th, ph, a);
            vec3 dEsc = bendRay(pE, normalize(pE - blCart(rPrev, thPrev, phPrev, a)));
            vec3 sc = lensScreen(dEsc);
            vec3 far = vec3(0.0);
            if (sc.z < 1.0) {
              // ทิศนั้นอยู่นอกจอ (แสงวนรอบหลุมดำมา) — ไม่มีภาพฉากหลังให้ดึง
              // ใช้สีเฉลี่ยของฉากหลังตรงขอบจอฝั่งเดียวกับทิศนั้น + ดาวสุ่ม (นอกกาแล็กซีใช้ดาวของกาแล็กซีแม่)
              vec2 q = vec2(dot(dEsc, uRight) / uTanH.x, dot(dEsc, uUp) / uTanH.y);
              float qm = max(abs(q.x), abs(q.y));
              vec3 amb = texture2D(uBgLow, qm > 1e-4 ? 0.5 + 0.47 * q / qm : vec2(0.5)).rgb;
              far = hostStars(uToWorld * dEsc)
                  + (1.0 - uHost) * (amb + uStars * min(starField(dEsc, uStarSc), 1.2) * vec3(0.72, 0.74, 0.78));
            }
            sky = trans * (sc.z > 0.0 ? mix(far, texture2D(uBg, sc.xy).rgb, sc.z) : far);
          }
        }
        // ตกลงหลุม · จานบังหมด · เดินไม่จบ = ดำสนิท (sky = 0)

        vec3 em = aces(col * uExpo);
        float le = dot(em, vec3(0.299, 0.587, 0.114)), ls = dot(sky, vec3(0.299, 0.587, 0.114));
        // อัลฟา = (1 + 254 × สัดส่วนแสงของจาน/ลำ) / 255 → ≥ 1/255 บอกตัวซ้อนภาพว่าพิกเซลนี้คิดแล้ว
        // และบอกชั้นแสงฟุ้งว่าส่วนไหนเป็นแสงของจาน (ดาวฉากหลังที่ถูกดัดมาไม่ฟุ้งตาม)
        gl_FragColor = vec4(em + sky, (1.0 + 254.0 * le / max(le + ls, 1e-4)) / 255.0);
      }`,
    // ซ้อนเองใน bhComposite (ทึบทั้งผืน) — อัลฟาในเป้าหมายไม่ใช่ความทึบ
    transparent: false, blending: THREE.NoBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide
  });
}

/* ── แบบจำลอง 3 มิติของ Vela Pulsar (ถอดแบบจากโมเดลฟิสิกส์ 3 มิติ) ────────── */
let _velaSpriteTex = null;
function velaSpriteTexture() {
  if (!_velaSpriteTex) {
    _velaSpriteTex = new THREE.CanvasTexture(glowTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(255,255,255,0.6)'],
      [0.55, 'rgba(255,255,255,0.18)'],
      [1, 'rgba(255,255,255,0)']
    ], 128));
  }
  return _velaSpriteTex;
}

function buildVelaPulsar3D(def) {
  const root = new THREE.Group();
  // สเกลอิงตามความกว้าง def.span (8 ปีแสง) โดยในพิกัดจำลอง 80 หน่วยเทียบเท่า def.span
  root.scale.setScalar(def.span / 80);

  // แกนหมุน (+Y ของโมเดล) หันตามค่าที่วัดจากทอรัสในภาพจันทรา (Ng & Romani 2004):
  // spinPA = มุมของแกนบนท้องฟ้า (ค่าตีพิมพ์ 130.6° ชี้ SE) · spinInc = มุมเอียงจากแนวสายตา
  // ให้ฝั่ง +Y (วงแหวนคู่ + เจ็ตยาว) อยู่ทาง NW ตามภาพ = spinPA + 180° และเอียงเข้าหาโลก
  // เฟรมแม่คือ skyQuat(): +X ตะวันตก · +Y เหนือ · +Z ชี้กลับมาหาโลก
  if (def.spinPA != null && def.spinInc != null) {
    const pa = (def.spinPA + 180) * DEG, inc = def.spinInc * DEG;
    root.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(
      -Math.sin(pa) * Math.sin(inc), Math.cos(pa) * Math.sin(inc), Math.cos(inc)));
  }

  const spriteTex = velaSpriteTexture();

  // 1) แกนกลาง: ดาวนิวตรอน + ฮาโลเรืองแสง 2 ชั้น
  const core = new THREE.Group();
  const coreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  core.add(coreMesh);

  const haloA = new THREE.Sprite(new THREE.SpriteMaterial({
    map: spriteTex, color: 0xbfe9ff,
    transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  haloA.scale.set(7, 7, 1);
  core.add(haloA);

  const haloB = new THREE.Sprite(new THREE.SpriteMaterial({
    map: spriteTex, color: 0x6fd0ff,
    transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  haloB.scale.set(18, 18, 1);
  core.add(haloB);
  root.add(core);

  // 2) เส้นสนามแม่เหล็กไดโพล (Magnetic dipole field lines: r = L·sin²θ)
  const fieldGroup = new THREE.Group();
  fieldGroup.rotation.set(-18 * DEG, 0, -30 * DEG);
  [2.2, 3.4, 4.8, 6.4, 8.2, 10.2].forEach((L, li) => {
    const pts = [];
    for (let d = 3; d <= 177; d += 2) {
      const th = d * DEG, r = L * Math.sin(th) ** 2;
      if (r < 0.6) continue;
      pts.push(new THREE.Vector3(r * Math.sin(th), r * Math.cos(th), 0));
    }
    if (pts.length < 2) return;
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const copies = 8 + li * 2;
    for (let k = 0; k < copies; k++) {
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
        color: 0xe8f2ff, transparent: true, opacity: 0.16 + (k % 3) * 0.08,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      line.rotation.y = k * (Math.PI * 2 / copies) + li * 0.21;
      fieldGroup.add(line);
    }
  });
  root.add(fieldGroup);

  // 3) แกนหมุนพัลซาร์ (= +Y ของ root) + ลำแสงเจ็ตเชิงสัมพัทธภาพเอียง 35° พร้อมกรวยกวาด
  const spinAxis = new THREE.Group();
  const jetTilt = (def.jetAngle || 35) * DEG;

  const magTilt = new THREE.Group();
  magTilt.rotation.z = jetTilt;
  spinAxis.add(magTilt);

  // ลำแสงสว่างเต็มช่วงแรก แล้วค่อย ๆ จางจนหายที่ปลาย (t = 0 ที่ดาว → 1 ที่ปลาย) ไม่ตัดกุด
  const BEAM_LEN = 260;
  const beamFade = t => {
    const s = Math.min(1, Math.max(0, (t - 0.25) / 0.75));
    return 1 - s * s * (3 - 2 * s);
  };
  function beamCylinder(r, color, opacity, side) {
    const geo = new THREE.CylinderGeometry(r, r, BEAM_LEN, 16, 16, true);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const f = beamFade(Math.abs(p.getY(i)) / (BEAM_LEN / 2));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity,
      side, blending: THREE.AdditiveBlending, depthWrite: false }));
  }
  const beamMain = new THREE.Group();
  const beamCore = beamCylinder(0.12, 0xeafffb, 1, THREE.FrontSide);
  beamMain.add(beamCore,
    beamCylinder(0.45, 0x21e6c8, 0.34, THREE.DoubleSide),
    beamCylinder(1.2, 0x12c9b4, 0.10, THREE.DoubleSide));
  magTilt.add(beamMain);

  // พัดแสงตามหลังลำแสง: ผิวกรวยบางส่วนที่จางลงตามมุมที่เลยไป (แทนลำแสงเงา 5 เส้นที่เว้นระยะคงที่จนดูเป็นซี่หวี)
  // หมุนไปกับ spinAxis · ลำแสงหมุนมุมเพิ่มขึ้น หางจึงอยู่ฝั่งมุมน้อยกว่า
  const WAKE_SPAN = 40 * DEG, WA = 24, WR = 16, halfLen = BEAM_LEN / 2;
  const up = new THREE.Vector3(0, 1, 0), tip = new THREE.Vector3(-Math.sin(jetTilt), Math.cos(jetTilt), 0);
  const tint = new THREE.Color(0x21e6c8), d = new THREE.Vector3();
  const wPos = [], wCol = [], wIdx = [];
  for (const sgn of [1, -1]) {
    const base = wPos.length / 3;
    for (let i = 0; i <= WA; i++) {
      const u = i / WA;                                        // 0 = ชิดลำแสง → 1 = ปลายหาง
      d.copy(tip).applyAxisAngle(up, -u * WAKE_SPAN).multiplyScalar(sgn);
      for (let j = 0; j <= WR; j++) {
        const r = 0.6 + (j / WR) * (halfLen - 0.6);
        const k = 0.22 * (1 - u) * (1 - u) * beamFade(r / halfLen);
        wPos.push(d.x * r, d.y * r, d.z * r);
        wCol.push(tint.r * k, tint.g * k, tint.b * k);
      }
    }
    for (let i = 0; i < WA; i++) {
      for (let j = 0; j < WR; j++) {
        const a = base + i * (WR + 1) + j, b = a + WR + 1;
        wIdx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const wakeGeo = new THREE.BufferGeometry();
  wakeGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
  wakeGeo.setAttribute('color', new THREE.Float32BufferAttribute(wCol, 3));
  wakeGeo.setIndex(wIdx);
  const beamWake = new THREE.Mesh(wakeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  spinAxis.add(beamWake);

  // กรวยกวาดลำแสง (Sweep cones)
  const sweepCone = new THREE.Group();
  spinAxis.add(sweepCone);
  [1, -1].forEach(s => {
    const h = 80, R = h * Math.tan((def.jetAngle || 35) * DEG);
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(R, h, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x16d9bd, transparent: true, opacity: 0.035,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    c.position.y = s * h / 2;
    c.rotation.z = s > 0 ? 0 : Math.PI;
    sweepCone.add(c);
  });
  sweepCone.visible = false;
  root.add(spinAxis);

  // สไปรต์วาบแสงของลำแสง (Flash flare)
  const beamFlare = new THREE.Sprite(new THREE.SpriteMaterial({
    map: spriteTex, color: 0x9bfff0,
    transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  beamFlare.scale.set(9, 9, 1);
  core.add(beamFlare);

  // 4) วงแหวนคู่รังสีเอกซ์ (Vela X-ray Arcs)
  const arcGroup = new THREE.Group();
  [[4.2, 2.2], [6.6, 3.6]].forEach(([R, y]) => {
    const t = new THREE.Mesh(
      new THREE.TorusGeometry(R, 0.13, 12, 80),
      new THREE.MeshBasicMaterial({ color: 0xff7ad1, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false })
    );
    t.rotation.x = Math.PI / 2; t.position.y = y; arcGroup.add(t);
    const g = new THREE.Mesh(
      new THREE.TorusGeometry(R, 0.45, 10, 60),
      new THREE.MeshBasicMaterial({ color: 0xff4fb0, transparent: true, opacity: 0.18,
        blending: THREE.AdditiveBlending, depthWrite: false })
    );
    g.rotation.x = Math.PI / 2; g.position.y = y; arcGroup.add(g);
  });
  root.add(arcGroup);

  // 5) เจ็ตเกลียว (Helical jets จากการสังเกตการณ์ของกล้องจันทรา)
  const helixGroup = new THREE.Group();
  function helixJet(len, rad, turns, dir) {
    const pts = [];
    for (let i = 0; i <= 100; i++) {
      const t = i / 100, a = turns * Math.PI * 2 * t, r = rad * (0.15 + 0.85 * t);
      pts.push(new THREE.Vector3(Math.cos(a) * r, dir * t * len, Math.sin(a) * r));
    }
    return new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.09, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false })
    );
  }
  const helixA = helixJet(20, 1.9, 2.4, 1);
  const helixB = helixJet(9, 1.2, 1.4, -1);
  helixGroup.add(helixA, helixB);
  root.add(helixGroup);

  // 6) เนบิวลาซากซูเปอร์โนวาสีแดง 3 ชั้น (Supernova remnant particle clouds)
  const nebula = new THREE.Group();
  nebula.rotation.set(6 * DEG, 0, -4 * DEG);
  function buildNebulaLayer(count, rMin, rMax, thick, size, opacity, hueA, hueB) {
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const arm = Math.floor(Math.random() * 3) * (Math.PI * 2 / 3);
      const t = Math.pow(Math.random(), 0.65);
      const r = rMin + (rMax - rMin) * t;
      const a = arm + t * 3.1 + (Math.random() - 0.5) * 1.15;
      const puff = (Math.random() - 0.5) * thick * (0.35 + t);
      pos[i * 3]     = Math.cos(a) * r + (Math.random() - 0.5) * 2.2;
      pos[i * 3 + 1] = puff + (Math.random() - 0.5) * 1.1;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.92 + (Math.random() - 0.5) * 2.2;
      c.setHSL(hueA + Math.random() * (hueB - hueA), 0.95, 0.18 + Math.random() * 0.36);
      col[i * 3]     = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      size, map: spriteTex, vertexColors: true, transparent: true, opacity,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    // ขนาดจุดไม่ย่อ/ขยายตามโหนดแม่ — farPose() คูณสเกลรวมให้ทุกเฟรม (ไม่งั้นจุดเล็กกว่าพิกเซล เนบิวลาหายทั้งก้อน)
    pts.userData.size = size;
    nebLayers.push(pts);
    return pts;
  }
  const nebLayers = [];
  nebula.add(buildNebulaLayer(5000, 4.5, 19, 5.0, 2.5, 0.55, 0.985, 1.02));
  nebula.add(buildNebulaLayer(3500, 9.0, 26, 7.5, 4.5, 0.30, 0.965, 1.00));
  nebula.add(buildNebulaLayer(1500, 15.0, 34, 9.0, 7.0, 0.14, 0.955, 0.995));

  // 14 เส้นใยฟิลาเมนต์เรืองแสง (Glowing filaments)
  const filaments = new THREE.Group();
  nebula.add(filaments);
  for (let k = 0; k < 14; k++) {
    const R0 = 5 + Math.random() * 13, turns = 0.9 + Math.random() * 1.5;
    const off = Math.random() * Math.PI * 2, lift = (Math.random() - 0.5) * 4.5;
    const pts = [];
    for (let i = 0; i <= 50; i++) {
      const t = i / 50, a = off + turns * Math.PI * 2 * t, r = R0 + t * 7.5;
      pts.push(new THREE.Vector3(
        Math.cos(a) * r,
        lift * Math.sin(t * Math.PI) + (Math.random() - 0.5) * 0.4,
        Math.sin(a) * r * 0.92
      ));
    }
    filaments.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, 0.085 + Math.random() * 0.06, 6, false),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(0.99, 0.95, 0.55),
        transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false
      })
    ));
  }
  root.add(nebula);

  return {
    root, core, haloA, haloB, fieldGroup, spinAxis, magTilt, beamMain,
    beamCore, beamFlare, beamWake,
    sweepCone, arcGroup, helixGroup, helixA, helixB, nebula, nebLayers, filaments,
    def
  };
}

function makeFar(def) {
  const holder = new THREE.Group();
  const spin = new THREE.Group();
  holder.add(spin);
  let mesh;
  if (def.t === 'bh' && def.kerr) {
    // โครงสร้างแบบเดโม dgreenheck/webgpu-black-hole: ทรงกลมกลับด้านล้อมกล้อง ทุกพิกเซลยิงรังสีจากตำแหน่งกล้องจริง
    // (แทนแผ่นภาพที่หันเข้ากล้อง) · kerrCamPose() ย้ายทรงกลมไปอยู่ที่กล้องทุกเฟรม
    mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), kerrBlackHoleMaterial(def));
    mesh.layers.set(BH_LAYER);                         // ไม่อยู่ในฉากหลัก วาดในเป้าหมายแยกแล้วซ้อน
  } else if (def.t === 'bh') {
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blackHoleMaterial(def));
  } else {
    // แสงฟุ้งรอบซาก · ระหว่างรอโมเดลของ NASA ก็เป็นตัวแทนไปก่อน
    mesh = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(glowTexture(def.id === 'crab'
        ? [[0, 'rgba(210,232,255,.85)'], [0.3, 'rgba(140,190,255,.35)'], [0.7, 'rgba(110,160,240,.08)'], [1, 'rgba(90,140,220,0)']]
        : [[0, 'rgba(255,220,200,.7)'], [0.3, 'rgba(255,160,130,.3)'], [0.7, 'rgba(220,120,110,.06)'], [1, 'rgba(200,100,100,0)']], 128)),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  }
  mesh.renderOrder = 20;
  mesh.frustumCulled = false;
  if (def.kerr) scene.add(mesh);                      // ทรงกลมล้อมกล้อง ไม่ผูกกับตำแหน่งหลุมดำ
  else { mesh.scale.setScalar(def.span); spin.add(mesh); }
  scene.add(holder);
  const rec = {
    def, isMoon: false, far: true, holder, spin, mesh, kerrSky: !!def.kerr,
    R: def.radius / KMU, world: { x: def._world.x, y: def._world.y, z: def._world.z }, parent: null,
    axis: new THREE.Vector3(0, 0, 1)
  };
  if (def.id === 'sn1987a') {
    // วงแหวนเอียง 42.85° จากแนวสายตา แกนยาวห่างทิศตะวันตก 6.24° (ภาพกล้องฮับเบิล 1994–2022) — จากโลกจึงเห็นเป็นวงรีแบบในภาพถ่าย
    rec.fixedQuat = discQuat({ x: def._world.x, y: def._world.y, z: def._world.z, pa: 83.76, ar: Math.cos(42.85 * DEG) }, celNorth());
  } else if (def.t !== 'bh') {
    rec.fixedQuat = skyQuat(def._world);
  }
  if (def.id === 'vela' || def.t === 'pulsar') {
    rec.vela = buildVelaPulsar3D(def);
    spin.add(rec.vela.root);
    mesh.visible = false;
  } else if (def.t !== 'bh') {
    // ตัวแทนที่ซ่อนไว้: ให้วัสดุของโมเดลถูกคอมไพล์ตั้งแต่หน้าโหลด โมเดลมาถึงระหว่างบินจะได้ไม่สะดุด
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3));
    const M = nebulaMats();
    for (const m of def.id === 'crab' ? [M.rim] : [M.flatRed]) {
      const d = new THREE.Mesh(g, m);
      d.visible = false;
      holder.add(d);
    }
  }
  return rec;
}


/* ภาพวงกลมเล็กในแผงข้อมูล */
function farDisc(def, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), m = size / 2;
  if (def.t === 'bh') {
    const gr = g.createRadialGradient(m, m, size * 0.12, m, m, m);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.28, '#000');
    gr.addColorStop(0.34, 'rgba(255,214,150,1)'); gr.addColorStop(0.5, 'rgba(255,140,50,.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  } else if (def.id === 'vela' || def.t === 'pulsar') {
    const gr = g.createRadialGradient(m, m, 0, m, m, m);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.18, 'rgba(126,240,216,1)');
    gr.addColorStop(0.42, 'rgba(33,230,200,0.7)');
    gr.addColorStop(0.70, 'rgba(255,80,120,0.3)');
    gr.addColorStop(1, 'rgba(255,60,100,0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  } else {
    const gr = g.createRadialGradient(m, m, 0, m, m, m);
    gr.addColorStop(0, 'rgba(230,240,255,1)'); gr.addColorStop(0.35, 'rgba(120,180,255,.65)'); gr.addColorStop(1, 'rgba(80,120,220,0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  }
  return c;
}

function farShown(rec) {
  // หลุมดำ พัลซาร์ และเนบิวลา ไม่ถูกขยายเป็นเครื่องหมายขนาดคงที่อีกแล้ว
  // มองจากไกลจึงต้องไม่เห็นตัวมัน ปล่อยให้ป้ายชื่อกับวงกลมบอกตำแหน่ง (labelRing) ทำหน้าที่แทน
  // วาดตัวโมเดลเฉพาะเมื่อเข้าใกล้จริง ๆ (ไม่เกิน 400 เท่าของขนาด · span เป็นเมตร)
  eyeWorld(_eye);
  return Math.hypot(rec.world.x - _eye.x, rec.world.y - _eye.y, rec.world.z - _eye.z) < rec.def.span * 0.4;
}

/* หลุมดำเคอร์: ค่าที่ขึ้นกับกล้อง — เรียกจาก renderFrame() หลัง applyCamera() ภาพจึงตรงกับกล้องเฟรมเดียวกัน
   ทรงกลมกลับด้านย้ายไปอยู่ที่กล้อง (แบบเดโม dgreenheck/webgpu-black-hole) ทุกพิกเซลได้ทิศจากตำแหน่งกล้องจริง */
function kerrCamPose(rec) {
  const def = rec.def, u = rec.mesh.material.uniforms;
  // เชเดอร์คิดในหน่วย M = GM/c² (ครึ่งหนึ่งของรัศมีชวาร์สชิลด์)
  const spm = 0.5 * def.span * rec.spin.scale.x / def.ext;          // หน่วยฉากต่อ 1 M
  _bhV.copy(camera.position).sub(rec.holder.position).divideScalar(spm);
  const ax = def._ax, ay = def._ay, az = def._axis;
  u.uCam.value.set(_bhV.dot(ax), _bhV.dot(ay), _bhV.dot(az));
  _bhR.set(1, 0, 0).applyQuaternion(camera.quaternion);
  _bhU.set(0, 1, 0).applyQuaternion(camera.quaternion);
  u.uRight.value.set(_bhR.dot(ax), _bhR.dot(ay), _bhR.dot(az));
  u.uUp.value.set(_bhU.dot(ax), _bhU.dot(ay), _bhU.dot(az));
  u.uFwd.value.crossVectors(u.uUp.value, u.uRight.value);
  const tanY = Math.tan(camera.fov * DEG / 2);
  u.uTanH.value.set(tanY * camera.aspect, tanY);
  // ดาวฉากหลังต้องละเอียดขึ้นตามกำลังขยาย (ตอนอยู่ไกล ภาพถูกขยายเหมือนมองผ่านกล้องโทรทรรศน์)
  u.uStarSc.value = Math.min(3000, Math.max(26, 26 * _bhV.length() / def.ext));
  // ทรงกลมล้อมกล้อง: รัศมีอยู่ระหว่าง near กับ far ของกล้องเสมอ (ทิศคิดจากตำแหน่งบนทรงกลม ขนาดไม่มีผล)
  rec.mesh.position.copy(camera.position);
  rec.mesh.scale.setScalar(Math.max(camera.near * 20, Math.min(camera.far * 0.05, camera.position.length())));
  // กล้องขยับไปจากเฟรมก่อนไหม → ต้องเดินรังสีใหม่ · ขนาดจอ/มุมรับภาพเปลี่ยนก็เช่นกัน
  const cv = u.uCam.value, rv = u.uRight.value;
  const camMoved = Math.abs(cv.x - _bhSig[0]) + Math.abs(cv.y - _bhSig[1]) + Math.abs(cv.z - _bhSig[2])
                 + 60 * (Math.abs(rv.x - _bhSig[3]) + Math.abs(rv.y - _bhSig[4]) + Math.abs(rv.z - _bhSig[5]))
                 + 1e3 * (Math.abs(camera.aspect - _bhSig[7]) + Math.abs(camera.fov - _bhSig[8]));
  if (camMoved > 1e-3 + cv.length() * 2e-4) {
    _bhSig[0] = cv.x; _bhSig[1] = cv.y; _bhSig[2] = cv.z;
    _bhSig[3] = rv.x; _bhSig[4] = rv.y; _bhSig[5] = rv.z;
    _bhSig[7] = camera.aspect; _bhSig[8] = camera.fov;
    bhCamStill = 0; bhNeedDraw = true;
  } else {
    bhCamStill++;
  }
  // ภาพนิ่ง (กล้องไม่ขยับ ลายจานไม่เปลี่ยน) = ใช้ภาพเดิม ไม่เดินรังสีซ้ำ
  bhDirty = bhNeedDraw || !bhDrawn;
}

function farPose(rec) {
  const def = rec.def;
  const camDist = Math.max(1e-12, rec.holder.position.distanceTo(camera.position));
  const fovK = innerHeight / (2 * Math.tan(camera.fov * DEG / 2));
  // ขนาดจริงเมื่อเข้าใกล้ · จากไกลขยายให้เห็นเป็นเครื่องหมาย (หน่วยของ spin: 1 เมตร = 1e-6 หน่วยฉาก)
  rec.spin.scale.setScalar(Math.max(1e-6, farMinPx(def) * camDist / (fovK * def.span)));
  if (def.t === 'bh') {
    rec.spin.quaternion.copy(camera.quaternion);
    const u = rec.mesh.material.uniforms;
    if (def.kerr) {
      // ค่าที่ขึ้นกับกล้อง (ตำแหน่ง ทิศ ทรงกลมล้อมกล้อง) คิดใน kerrCamPose() ตอนวาด — หลัง applyCamera แล้ว
      // ถ้าคิดตรงนี้จะช้ากว่ากล้องหนึ่งเฟรม: ลากเมาส์แล้วฉากหลังขยับทันทีแต่หลุมดำตามทีหลัง ดูเหมือนติดจอ
      const ax = def._ax, ay = def._ay, az = def._axis;
      u.uToWorld.value.set(ax.x, ay.x, az.x, ax.y, ay.y, az.y, ax.z, ay.z, az.z);
      // ลายจานหมุนตามเวลาจำลอง หน่วย t_g = GM/c³ (M87* ราว 8.9 ชั่วโมงต่อหนึ่งหน่วย)
      // ลายขยับเมื่อไรก็วาดใหม่เฟรมนั้นเลย ก๊าซจึงหมุนลื่นต่อเนื่อง (แบบเดิมตรึงลายแล้วกระโดดเป็นจังหวะ ดูกระตุก)
      // หลุมดำมวลดาวฤกษ์ วงในหมุนจริงหลายร้อยรอบต่อวินาที ถ้าตามนั้นลายจะสั่นเป็นสัญญาณรบกวนทั้งจาน
      // จึงจำกัดความเร็วที่แสดงไว้ไม่เกิน BH_ORB_MAX t_g ต่อวินาทีจริง
      const nowS = performance.now() / 1000;
      const dtReal = Math.min(0.1, Math.max(0, nowS - _bhNowPrev));
      const lim = BH_ORB_MAX * dtReal;
      let dOrb = (S.time - _bhTPrev) / 1000 / (def.mass * 4.9255e-6);
      if (!(Math.abs(dOrb) <= lim)) dOrb = dOrb < 0 ? -lim : lim;
      if (bhSwirl) dOrb = (S.sign < 0 ? -1 : 1) * BH_ORB_SHOW * dtReal;   // เร่งให้เห็น: หมุนตลอด ตามทิศเวลา
      _bhTPrev = S.time; _bhNowPrev = nowS;
      _bhOrbVis = (_bhOrbVis + dOrb) % 6000;                   // 6000 = 100 รอบของวงสลับลาย (60) ต่อกันเนียน
      if (Math.abs(_bhOrbVis - _bhOrb) > 1e-3) { _bhOrb = _bhOrbVis; bhNeedDraw = true; }
      u.uOrb.value = _bhOrb;
      u.uFlick.value = performance.now() / 1000;
      u.uSteps.value = bhSteps;
      glowRec = rec;
      if (def.dly > 2e5) hostSkyPose(rec);      // อยู่นอกทางช้างเผือก → ต้องมีฟ้าของกาแล็กซีแม่ให้
      // ทิศที่แสงวนรอบหลุมดำจนหลุดนอกจอ เชเดอร์วาดดาวของกาแล็กซีแม่ต่อเองด้วยสูตรเดียวกัน
      u.uHost.value = hostSky && hostSky.visible ? hostSky.material.uniforms.uFade.value : 0;
      if (u.uHost.value > 0) u.uCoreW.value.copy(hostSky.material.uniforms.uCore.value);
    } else {
      u.uTime.value = performance.now() / 1000;
    }
  } else if (rec.fixedQuat) {
    rec.spin.quaternion.copy(rec.fixedQuat);
  }
  if (rec.vela) {
    const v = rec.vela;
    const rps = def.freq || 11.2;

    // นาฬิกาของพัลซาร์เอง: เดินเฉพาะตอนแถบเวลาเล่นอยู่ ตามทิศเวลา (กดหยุด = หยุดทั้งก้อน)
    // ความเร็วบนจอคงที่ไม่ขึ้นกับความเร็วเวลาจำลอง (เร่งไปก็แสดงไม่ได้อยู่แล้ว) — แบบเดียวกับก๊าซรอบหลุมดำ
    const nowS = performance.now() / 1000;
    const dtReal = v.nowPrev == null ? 0 : Math.min(0.1, Math.max(0, nowS - v.nowPrev));
    v.nowPrev = nowS;
    const step = S.playing ? dtReal * (S.sign < 0 ? -1 : 1) : 0;
    v.ambT = (v.ambT || 0) + step;
    const tSec = v.ambT;

    // หมุนแกนพัลซาร์ด้วยความถี่จริง 11.2 รอบ/วินาที (คาบ 89.33 ms) หรือช้าลง VELA_SLOW เท่า
    v.phase = ((v.phase || 0) + step * Math.PI * 2 * rps / (velaSlow ? VELA_SLOW : 1)) % (Math.PI * 2);
    v.spinAxis.rotation.y = v.phase;

    // จุดของเนบิวลา: ขนาดเป็นหน่วยฉาก ไม่ตามสเกลของโหนดแม่ → คูณสเกลรวม (spin เปลี่ยนตามระยะกล้องทุกเฟรม)
    const ws = v.root.getWorldScale(_sVela).x;
    for (const p of v.nebLayers) p.material.size = p.userData.size * ws;

    // ส่วนโครงสร้างแวดล้อมหมุนช้าๆ
    v.nebula.rotation.y     = (tSec * 0.045) % (Math.PI * 2);
    v.filaments.rotation.y  = (tSec * 0.020) % (Math.PI * 2);
    v.fieldGroup.rotation.y = (tSec * 0.280) % (Math.PI * 2);
    v.arcGroup.rotation.y   = (tSec * 0.050) % (Math.PI * 2);
    v.helixA.rotation.y     = (tSec * 0.250) % (Math.PI * 2);
    v.helixB.rotation.y     = (-tSec * 0.180) % (Math.PI * 2);

    // วาบแสงเมื่อลำแสงเจ็ตกวาดผ่านแนวสายตากล้อง (Lighthouse pulse flash)
    v.beamCore.getWorldQuaternion(_qVela);
    _vVela.set(0, 1, 0).applyQuaternion(_qVela);
    _cVela.copy(camera.position).sub(rec.holder.position).normalize();
    const flash = Math.pow(Math.abs(_vVela.dot(_cVela)), 12);

    const pulse = 0.82 + 0.18 * Math.sin(tSec * 7);
    v.haloA.scale.setScalar(7 * pulse + flash * 6);
    v.haloB.material.opacity = 0.32 + 0.18 * Math.sin(tSec * 3.1) + flash * 0.35;
    v.beamCore.material.opacity = 0.8 + 0.2 * Math.sin(tSec * 9);
    v.beamFlare.material.opacity = 0.35 + flash * 0.85;
    v.beamFlare.scale.setScalar(9 + flash * 14);
  }
}

/* โมเดลของ NASA เป็นไฟล์สำหรับพิมพ์สามมิติ (สีเดียว) — วาดให้เรืองแสงแบบโปร่ง
   เนบิวลาปูมีทิศผิว จึงให้ขอบที่ผิวเอียงหนีสายตาสว่างกว่า เห็นโครงสร้างเป็นชั้น ๆ */
let nebMats = null;
function nebulaMats() {
  if (nebMats) return nebMats;
  nebMats = {
    rim: new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color(0x6fa8ff) } },
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uCol; varying vec3 vN; varying vec3 vV;
        void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uCol * (0.03 + 0.2 * f * f), 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide
    }),
    flatBlue: new THREE.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0.12,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }),
    flatRed: new THREE.MeshBasicMaterial({ color: 0xff7050, transparent: true, opacity: 0.3,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
  };
  return nebMats;
}

function nebulaLook(model, def) {
  const crab = def.id === 'crab', M = nebulaMats();
  model.traverse(o => {
    if (!o.isMesh) return;
    o.material = crab ? (o.geometry.attributes.normal ? M.rim : M.flatBlue) : M.flatRed;
    o.renderOrder = 21;
    o.frustumCulled = false;
  });
  if (!crab) return null;
  // พัลซาร์ใจกลาง: ดาวนิวตรอนหมุนรอบตัวเอง 30 รอบต่อวินาที เป็นแหล่งพลังงานของทั้งเนบิวลา
  const p = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowTexture([[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(215,235,255,.65)'], [1, 'rgba(160,200,255,0)']], 64)),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  p.scale.setScalar(def.span * 0.03);
  p.renderOrder = 22;
  return p;
}

/* โหลดโมเดลตอนที่กลายเป็นเป้าหมาย (ใช้ตัวโหลด glTF + Draco ชุดเดียวกับยานอวกาศ) */
function requestFarModel(id) {
  const rec = REG[id];
  if (!rec || !rec.def.model || rec.gltfDone) return;
  rec.gltfDone = true;
  ensureGltfLoader().then(loader => {
    if (!loader) { rec.gltfDone = false; return; }
    const file = rec.def.model;
    if (!gltfCache[file]) gltfCache[file] = new Promise((res, rej) => loader.load(file, g => res(g.scene), undefined, rej));
    gltfCache[file].then(sc => {
      const model = fitCraftModel(sc, { span: rec.def.span * (rec.def.modelFrac || 1) }, null);
      const extra = nebulaLook(model, rec.def);
      if (extra) model.add(extra);
      rec.spin.add(model);
      rec.model = model;
      rec.mesh.material.opacity = 0.45;             // แสงฟุ้งเดิมเหลือเป็นเรืองรอบ ๆ
      if (typeof updateModelThumb === 'function') updateModelThumb(id);
      if ((trans.on ? trans.to : S.focus) === id) renderInfo();
    }).catch(() => { rec.gltfDone = false; });
  });
}

/* ภาพของหลุมดำ/ซากซูเปอร์โนวาที่อยู่บนจอบังป้ายอื่น — จองที่ไว้ก่อนป้ายในกาแล็กซี กลุ่มดาว และชื่อกาแล็กซี */
function reserveFarImages() {
  const W = innerWidth, H = innerHeight;
  const fovK = H / (2 * Math.tan(camera.fov * DEG / 2));
  for (const rec of farRecs) {
    rec.scr = null;
    if (!rec.holder.visible) continue;
    toScene(rec.world, projV);
    const camDist = projV.distanceTo(camera.position);
    projV.project(camera);
    if (projV.z > 1 || projV.z < -1) continue;
    const def = rec.def;
    const wpx = Math.max(farMinPx(def), def.span * 1e-6 / Math.max(1e-12, camDist) * fovK);
    const half = wpx * (def.t === 'bh' ? (def.acc ? 0.43 : 0.3) : def.modelFrac ? def.modelFrac / 2 : 0.5);
    const cx = (projV.x * 0.5 + 0.5) * W, cy = (-projV.y * 0.5 + 0.5) * H;
    if (Math.abs(cx - W / 2) < W && Math.abs(cy - H / 2) < H) labelBoxes.push(cx, cy, Math.min(half, W), Math.min(half, H));
    rec.scr = { off: Math.min(half, H * 0.32) + 12 };
  }
}

/* ป้ายชื่อ: โผล่เมื่อเป็นเป้าหมาย · อยู่ใกล้ · หรือกำลังดูทั้งกาแล็กซี (เฉพาะที่อยู่ในทางช้างเผือกและเมฆแมกเจลแลน)
   จองที่ต่อจากป้ายในกาแล็กซี จะได้ไม่ทับชื่อแขนกังหันกับตำแหน่งดวงอาทิตย์ */
function updateFarLabels() {
  const W = innerWidth, H = innerHeight, focus = trans.on ? trans.to : S.focus;
  const galView = galFade > 0.35 && deepFade < 0.5;
  // ใช้ระยะปลอดภัยที่แคชไว้ใน hudRects แทนการเรียก getBoundingClientRect ทุกเฟรม (ลด layout thrashing)
  const topSafe = hudRects.topSafe, botSafe = hudRects.botSafe;
  for (const rec of farRecs) {
    const node = rec.label, def = rec.def, isF = def.id === focus;
    if (!node) continue;
    if (!S.labels || !(isF || rec.holder.visible || (galView && def.dly < 2e5))) { setNodeHidden(node, true); continue; }
    toScene(rec.world, projV).project(camera);
    if (projV.z > 1 || projV.z < -1 || Math.abs(projV.x) > 1.1 || Math.abs(projV.y) > 1.1) { setNodeHidden(node, true); continue; }
    const off = rec.scr ? rec.scr.off : 11;
    const cy = (-projV.y * 0.5 + 0.5) * H;
    let lx = (projV.x * 0.5 + 0.5) * W, ly = cy - off;
    if (ly < topSafe) {
      const below = cy + Math.min(off, H * 0.28);
      ly = below <= botSafe ? below : Math.min(botSafe, topSafe);
    } else if (ly > botSafe) {
      ly = botSafe;
    }
    const w = labelWidth(def.nm[S.lang], 6.6) + 10;
    if (isF) labelBoxes.push(lx, ly, w / 2, 9);
    else if (!claimLabel(lx, ly, w, 18)) { setNodeHidden(node, true); continue; }
    setNodeHidden(node, false);
    posLabel(node, lx, ly);
    node.classList.toggle('on', isF);
    node.classList.toggle('hovered', def.id === hoverId);
    const hideRing = !!rec.holder.visible;
    if (rec._ringHidden !== hideRing) { rec._ringHidden = hideRing; rec.labelRing.style.display = hideRing ? 'none' : ''; }
  }
}

/* ── แผงข้อมูล ── */
function renderFarInfo(rec) {
  const t = L(), def = rec.def, pane = $('#pane-info');
  pane.innerHTML = '';
  const head = el('div', 'sec');
  const hd = el('div', 'obj-head');
  const sw = el('div', 'obj-swatch');
  sw.style.setProperty('--glow', def.glow);
  const img = el('img');
  const thumbUrl = renderModelThumb(def.id) || def._discURL;
  img.src = thumbUrl; img.alt = '';
  img.setAttribute('data-thumb-id', def.id);
  img.style.cssText = 'width:100%;height:100%;display:block;object-fit:contain';
  sw.appendChild(img);
  const ti = el('div', 'obj-title');
  ti.innerHTML = `<h2></h2><div class="kind"><em></em><span></span></div>`;
  ti.querySelector('h2').textContent = def.nm[S.lang];
  ti.querySelector('.kind em').style.background = def.glow;
  ti.querySelector('.kind span').textContent = t.kind[def.kind];
  hd.append(sw, ti);
  head.appendChild(hd);
  if (def.desc[S.lang]) { const p = el('p', 'desc'); p.textContent = def.desc[S.lang]; head.appendChild(p); }
  // หลุมดำที่มีจาน: สลับมุมดูได้ทันที (มุมข้างจานแบบในหนัง · มุมที่โลกเห็นจริง · มองจากขั้ว)
  if (def.t === 'bh' && def.kerr && def.acc) {
    const act = el('div', 'chips');
    for (const [k, label] of [['edge', t.bhViewSide], ['earth', t.bhViewEarth], ['top', t.bhViewTop]]) {
      const b = el('button', 'chip', label);
      b.addEventListener('click', () => camPreset(k));
      act.appendChild(b);
    }
    head.appendChild(act);
  }
  pane.appendChild(head);

  eyeWorld(_eye);
  const hereKm = Math.hypot(def._world.x - _eye.x, def._world.y - _eye.y, def._world.z - _eye.z);
  const rows = [[t.stDist, fmtLy(def.dly)], [t.stFromHere, hereKm >= LY ? fmtLy(hereKm / LY) : fmtKm(hereKm)]];
  if (def.t === 'bh') {
    rows.push([t.bhMass, def.mass < 1000 ? `${nf(def.mass, 1)}<u>${t.timesSun}</u>` : fmtSolar(def.mass)]);
    rows.push([t.bhRs, fmtKm(def.rs)]);
    // ขนาดเชิงมุมของเงาเมื่อมองจากโลก = 2 × 2.598 Rs ÷ ระยะ → ไมโครพิลิปดา
    const muas = 2 * 2.598 * def.rs / (def.dly * LY) * 206264.806e6;
    rows.push([t.bhShadow, `${muas >= 1 ? nf(muas, 1) : muas >= 0.001 ? nf(muas, 4) : muas.toExponential(1)}<u>${t.muas}</u>`]);
    rows.push([t.bhAcc, def.acc ? t.bhAccYes : t.bhAccNo]);
  } else if (def.t === 'pulsar') {
    rows.push([t.pulsarPeriod, `${nf(def.period, 2)}<u>ms</u>`]);
    rows.push([t.pulsarFreq, `${nf(def.freq, 1)}<u>rev/s</u>`]);
    rows.push([t.pulsarBField, `${def.bfield}`]);
    rows.push([t.pulsarJetAngle, `${def.jetAngle || 35}°`]);
    rows.push([t.nebSize, `${nf(def.size, 1)}<u>${t.ly}</u>`]);
  } else {
    rows.push([t.nebSize, `${nf(def.size, def.size < 10 ? 1 : 0)}<u>${t.ly}</u>`]);
    rows.push([t.modelSrc, t.modelNasa]);
  }
  rows.push([t.refSrc, escHtml2(def.ref || '')]);
  const sec = el('div', 'sec');
  sec.innerHTML = `<h3>${def.t === 'bh' ? t.secBh : def.t === 'pulsar' ? t.secPulsar : t.secNeb}</h3><dl class="readout">` +
    rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('') + `</dl>`;
  const addNote = (title, text) => {
    const note = el('div', 'note');
    note.innerHTML = '<span></span><p></p>';
    note.querySelector('span').textContent = title;
    note.querySelector('p').textContent = text;
    sec.appendChild(note);
  };
  if (def.t === 'bh') addNote(t.bhNoteTitle, def.kerr ? t.bhNoteKerr : t.bhNote);
  if (def.t === 'bh' && def.kerr && def.acc) {
    // ความเร็วของก๊าซ: เร่งให้เห็น ↔ ตามเวลาจำลองจริง + คาบวงโคจรจริงของขอบในจาน
    const a = Math.min(Math.max(def.spin != null ? def.spin : 0.9, 0), 0.998);
    const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
    const z2 = Math.sqrt(3 * a * a + z1 * z1);
    const isco = 3 + z2 - Math.sqrt(Math.max((3 - z1) * (3 + z1 + 2 * z2), 0));
    const ps = 2 * Math.PI * (Math.pow(isco, 1.5) + a) * def.mass * 4.9255e-6;   // คาบวงโคจรที่ ISCO (วินาที)
    const th = S.lang === 'th';
    const per = ps < 1 ? nf(ps * 1000, 1) + (th ? ' มิลลิวินาที' : ' ms')
              : ps < 120 ? nf(ps, 1) + (th ? ' วินาที' : ' s')
              : ps < 7200 ? nf(ps / 60, 0) + (th ? ' นาที' : ' min')
              : ps < 172800 ? nf(ps / 3600, 1) + (th ? ' ชั่วโมง' : ' h')
              : nf(ps / 86400, 1) + (th ? ' วัน' : ' days');
    addNote(t.bhSwirlTitle, (bhSwirl ? t.bhSwirlShow : t.bhSwirlReal).replace('{p}', per));
    const row = el('div', 'chips');
    row.style.marginTop = '8px';
    for (const [on, label] of [[true, t.bhSwirlBtnShow], [false, t.bhSwirlBtnReal]]) {
      const b = el('button', 'chip' + (bhSwirl === on ? ' on' : ''), label);
      b.addEventListener('click', () => { bhSwirl = on; renderInfo(); });
      row.appendChild(b);
    }
    sec.appendChild(row);
  }
  if (def.t === 'pulsar') {
    // ความเร็วการหมุน: ภาพช้า ↔ ความเร็วจริง (ที่ 60 ภาพ/วินาที ลำแสงกระโดดครั้งละ 360° × f ÷ 60)
    const f = def.freq || 11.2;
    addNote(t.pulsarSpeedTitle, (velaSlow ? t.pulsarSlowNote : t.pulsarRealNote)
      .replace('{f}', nf(f, 1)).replace('{s}', nf(f / VELA_SLOW, 2)).replace('{d}', nf(360 * f / 60, 0)).replace('{k}', VELA_SLOW));
    const row = el('div', 'chips');
    row.style.marginTop = '8px';
    for (const [on, label] of [[true, t.pulsarBtnSlow.replace('{k}', VELA_SLOW)], [false, t.pulsarBtnReal]]) {
      const b = el('button', 'chip' + (velaSlow === on ? ' on' : ''), label);
      b.addEventListener('click', () => { velaSlow = on; renderInfo(); });
      row.appendChild(b);
    }
    sec.appendChild(row);
  }
  const n = def.dly >= 1e6 ? nf(def.dly / 1e6, 1) + (S.lang === 'th' ? ' ล้าน' : ' million')
                           : nf(def.dly, 0) + (S.lang === 'th' ? ' ' : '');
  addNote(t.galLightTitle, t.galLightNote.replace('{n}', n));
  if (def.t !== 'bh') addNote(t.modelSrc, t['nebNote_' + def.id] || t.nebNote);
  pane.appendChild(sec);
}

/* ── ดาวเคราะห์นอกระบบ ──────────────────────────────────────────────────
   ดาวแม่วาดเป็น "วงแหวนเล็ก" ซ้อนอยู่ในฉากดาวฤกษ์ (พิกัดเดียวกัน หน่วยปีแสง)
   จึงอ่านได้ว่าเป็นเครื่องหมายกำกับว่าดาวดวงนี้มีดาวเคราะห์ ไม่ใช่ดาวอีกดวง
   กดแล้วได้ "แผนผังระบบ" ที่วางดาวเคราะห์บนแกนลอการิทึมพร้อมแถบเขตอาศัยได้
   และแถวเทียบกับระบบสุริยะของเราไว้ข้างล่าง                                 */
let exoPts = null, exoSel = -1;
const exoLabels = [];
const EXO_LABELS = 12;

function exoRingTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(120,240,200,.95)';
  g.lineWidth = 5;
  g.beginPath(); g.arc(32, 32, 20, 0, 6.2832); g.stroke();
  g.strokeStyle = 'rgba(120,240,200,.28)';
  g.lineWidth = 9;
  g.beginPath(); g.arc(32, 32, 20, 0, 6.2832); g.stroke();
  return new THREE.CanvasTexture(c);
}

function buildExo() {
  const pos = new Float32Array(EXO.length * 3);
  for (let i = 0; i < EXO.length; i++) {
    pos[i * 3] = EXO[i].x; pos[i * 3 + 1] = EXO[i].y; pos[i * 3 + 2] = EXO[i].z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  exoPts = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { map: { value: exoRingTex() }, scale: { value: 1 }, fade: { value: 0 } },
    vertexShader: `uniform float scale;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_PointSize = clamp(scale * 9.0, 5.0, 22.0);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float fade;
      void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = t * fade; }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  exoPts.frustumCulled = false;
  starScene.add(exoPts);

  for (let i = 0; i < EXO_LABELS; i++) {
    const node = el('button', 'lbl exo');
    node.innerHTML = `<span class="ring"></span><span class="nm"></span>`;
    node._nm = node.querySelector('.nm');
    node.hidden = true;
    node.addEventListener('click', ev => { ev.stopPropagation(); if (node._ei != null) flyTo('x', node._ei); });
    labelLayer.appendChild(node);
    exoLabels.push(node);
  }
}

function exoName(h) { return h.alt || h.n; }

const _ev = new THREE.Vector3();
function updateExo() {
  // ซ่อนวงและป้ายดาวเคราะห์นอกระบบขณะอยู่ในระบบสุริยะ (ไม่ให้ทับวงโคจรดาวเคราะห์) แล้วค่อยเฟดขึ้นเมื่อซูมออกพ้นขอบระบบสุริยะ
  const exoVis = (focusLy() > 0.05) ? 1
    : step01(log10(140 * AU), log10(1000 * AU), log10(Math.max(1, camState.dist)));
  const on = S.exo && starFadeR > 0.05 && (exoVis > 0.02 || exoSel >= 0);
  if (exoPts) {
    exoPts.visible = on;
    if (on) {
      exoPts.material.uniforms.fade.value = starFadeR * 0.9 * (exoSel >= 0 ? Math.max(0.55, exoVis) : exoVis);
      exoPts.material.uniforms.scale.value = Math.min(2, (innerHeight / 900) * (renderer.getPixelRatio() || 1));
    }
  }
  if (!on || !S.labels) { for (const n of exoLabels) setNodeHidden(n, true); return; }
  const W = innerWidth, H = innerHeight;
  const cand = [];
  if (exoVis > 0.02) {
    for (let i = 0; i < EXO.length; i++) {
      const h = EXO[i];
      _ev.set(h.x, h.y, h.z).project(starCam);
      if (_ev.z > 1 || Math.abs(_ev.x) > 1 || Math.abs(_ev.y) > 1) continue;
      // เรียงความสำคัญ: ดาวเคราะห์เยอะก่อน แล้วค่อยใกล้ก่อน
      cand.push({ i, k: -h.p.length * 100 + h.d, x: (_ev.x * 0.5 + 0.5) * W, y: (-_ev.y * 0.5 + 0.5) * H });
    }
    cand.sort((a, b) => a.k - b.k);
  }
  if (exoSel >= 0 && !cand.some(c => c.i === exoSel)) {
    const h = EXO[exoSel];
    _ev.set(h.x, h.y, h.z).project(starCam);
    if (_ev.z <= 1) cand.unshift({ i: exoSel, k: -1e9, x: (_ev.x * 0.5 + 0.5) * W, y: (-_ev.y * 0.5 + 0.5) * H });
  }
  let k = 0;
  for (const c of cand) {
    if (k >= EXO_LABELS) break;
    const txt = exoName(EXO[c.i]) + ' · ' + EXO[c.i].p.length;
    // ป้ายของระบบที่เพิ่งเลือกต้องได้ที่เสมอ ไม่งั้นกดจากช่องค้นหาแล้วหาไม่เจอว่าจุดไหน
    const bw = labelWidth(txt, 5.9);
    let ly = c.y + 13, ok = claimLabel(c.x, ly, bw, 14);
    if (!ok && c.i === exoSel) {
      for (const dy of [28, 44, -14, -32]) if (claimLabel(c.x, c.y + dy, bw, 14)) { ly = c.y + dy; ok = true; break; }
      if (!ok) { ly = c.y + 28; ok = true; }
    }
    if (!ok) continue;
    const node = exoLabels[k++];
    node._ei = c.i;
    setNodeHidden(node, false);
    posLabel(node, c.x, ly);
    if (node._txt !== txt) { node._txt = txt; node._nm.textContent = txt; }
    node.classList.toggle('on', c.i === exoSel);
    const op = ((c.i === exoSel ? 1 : exoVis) * starFadeR).toFixed(2);
    if (node._op !== op) { node._op = op; node.style.opacity = op; }
  }
  for (; k < EXO_LABELS; k++) setNodeHidden(exoLabels[k], true);
}

function pickExo(cx, cy) {
  if (!S.exo || starFadeR < 0.05) return false;
  let best = -1, bestD = 16;
  for (let i = 0; i < EXO.length; i++) {
    const h = EXO[i];
    _ev.set(h.x, h.y, h.z).project(starCam);
    if (_ev.z > 1) continue;
    const x = (_ev.x * 0.5 + 0.5) * innerWidth, y = (-_ev.y * 0.5 + 0.5) * innerHeight;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestD) { bestD = d; best = i; }
  }
  if (best < 0) return false;
  viewExo(best, { aim: false });
  return true;
}

function selectExo(i) {
  exoSel = i;
  starSel = -1; deepSel = -1;
  syncCrumb();
  renderInfo();
}

function aimAtExo(i, smooth) {
  const h = EXO[i];
  const dx = h.x - starEye.x, dy = h.y - starEye.y, dz = h.z - starEye.z;
  const r = Math.hypot(dx, dy, dz) || 1;
  setCamDir(-dx / r, -dy / r, -dz / r, smooth);
}

/* กำลังส่องสว่างของดาวแม่ เทียบดวงอาทิตย์ */
function exoLum(h) {
  if (h.lum != null) return Math.pow(10, h.lum);
  if (h.sr != null && h.teff != null) return h.sr * h.sr * Math.pow(h.teff / 5772, 4);
  return null;
}

/* แผนผังระบบ: แกนนอนเป็นลอการิทึมของระยะจากดาวแม่ */
function exoChart(h) {
  const t = L();
  const W = 292, H = 132, pad = 16;
  const As = h.p.map(p => p.a).filter(a => a != null && a > 0);
  const lo = Math.min(0.008, As.length ? Math.min(...As) / 2 : 0.01);
  const hi = Math.max(2.2, As.length ? Math.max(...As) * 1.8 : 3);
  const L0 = Math.log10(lo), L1 = Math.log10(hi);
  const X = a => pad + (Math.log10(Math.max(a, lo)) - L0) / (L1 - L0) * (W - 2 * pad);
  const yStar = 52, ySol = 104;
  let s = `<svg class="exochart" viewBox="0 0 ${W} ${H}" role="img">`;

  // เขตที่น้ำอาจเป็นของเหลวได้
  const lum = exoLum(h);
  if (lum) {
    const hin = 0.95 * Math.sqrt(lum), hout = 1.37 * Math.sqrt(lum);
    if (hout > lo && hin < hi) {
      const x0 = X(Math.max(hin, lo)), x1 = X(Math.min(hout, hi));
      s += `<rect x="${x0.toFixed(1)}" y="${yStar - 22}" width="${Math.max(1.5, x1 - x0).toFixed(1)}" height="44" class="hz"/>`;
      s += `<text x="${((x0 + x1) / 2).toFixed(1)}" y="${yStar - 27}" class="hzt" text-anchor="middle">${t.exoHZ}</text>`;
    }
  }
  // แกนของระบบนี้
  s += `<line x1="${pad}" y1="${yStar}" x2="${W - pad}" y2="${yStar}" class="axis"/>`;
  for (const tick of [0.01, 0.1, 1, 10]) {
    if (tick < lo || tick > hi) continue;
    s += `<line x1="${X(tick).toFixed(1)}" y1="${yStar - 5}" x2="${X(tick).toFixed(1)}" y2="${yStar + 5}" class="axis"/>`;
    s += `<text x="${X(tick).toFixed(1)}" y="${yStar + 16}" class="tick" text-anchor="middle">${tick} AU</text>`;
  }
  s += `<circle cx="${pad - 6}" cy="${yStar}" r="4.5" class="host"/>`;
  for (const p of h.p) {
    if (p.a == null) continue;
    const r = p.re ? Math.max(2.2, Math.min(8.5, 2.3 * Math.pow(p.re, 0.42))) : 3;
    const cls = p.re == null ? 'pl' : p.re < 1.6 ? 'pl rocky' : p.re < 4 ? 'pl mid' : 'pl giant';
    s += `<circle cx="${X(p.a).toFixed(1)}" cy="${yStar}" r="${r.toFixed(1)}" class="${cls}"><title>${p.n}</title></circle>`;
    s += `<text x="${X(p.a).toFixed(1)}" y="${yStar - r - 4}" class="pn" text-anchor="middle">${p.n}</text>`;
  }
  // แถวเทียบกับระบบสุริยะ
  s += `<line x1="${pad}" y1="${ySol}" x2="${W - pad}" y2="${ySol}" class="axis dim"/>`;
  s += `<text x="${pad}" y="${ySol + 17}" class="tick">${t.exoOurs}</text>`;
  for (const [nm, a, r] of [['☿', 0.387, 2.4], ['♀', 0.723, 3], ['⊕', 1, 3.1], ['♂', 1.524, 2.6], ['♃', 5.204, 6.5]]) {
    if (a < lo || a > hi) continue;
    s += `<circle cx="${X(a).toFixed(1)}" cy="${ySol}" r="${r}" class="pl sol"/>`;
    s += `<text x="${X(a).toFixed(1)}" y="${ySol - r - 4}" class="pn" text-anchor="middle">${nm}</text>`;
  }
  s += `</svg>`;
  return s;
}

function renderExoInfo() {
  const t = L(), h = EXO[exoSel], pane = $('#pane-info');
  pane.innerHTML = '';

  const head = el('div', 'sec');
  const hd = el('div', 'obj-head');
  const sw = el('div', 'obj-swatch');
  sw.style.setProperty('--glow', '#78f0c8');
  sw.style.background = 'radial-gradient(circle at 42% 38%, #ffe6a8, rgba(10,15,24,.95) 70%)';
  const ti = el('div', 'obj-title');
  ti.innerHTML = `<h2></h2><div class="kind"><em></em><span></span></div>`;
  ti.querySelector('h2').textContent = exoName(h);
  ti.querySelector('.kind em').style.background = '#78f0c8';
  ti.querySelector('.kind span').textContent = t.exoSystem + ' · ' + h.p.length + ' ' + t.exoPlanets;
  hd.append(sw, ti);
  head.appendChild(hd);
  if (h.de) {
    const p = el('p', 'desc');
    p.textContent = h.de[S.lang];
    head.appendChild(p);
  }
  pane.appendChild(head);

  const chart = el('div', 'sec');
  chart.innerHTML = `<h3>${t.exoChart}</h3>` + exoChart(h) +
    `<p class="desc" style="font-size:11.5px">${t.exoChartNote}</p>`;
  pane.appendChild(chart);

  const rows = [[t.stDist, `${nf(h.d, h.d < 100 ? 2 : 0)}<u>${t.ly}</u>`]];
  if (h.sp) rows.push([t.stSpec, h.sp]);
  if (h.teff != null) rows.push([t.exoTeff, `${nf(h.teff, 0)}<u>K</u>`]);
  const lum = exoLum(h);
  if (lum != null) rows.push([t.stLum, `${fmtLum(lum)}<u>${t.timesSun}</u>`]);
  if (h.sm != null) rows.push([t.exoSmass, `${nf(h.sm, 2)}<u>${t.timesSun}</u>`]);
  const star = el('div', 'sec');
  star.innerHTML = `<h3>${t.exoHost}</h3><dl class="readout">` +
    rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('') + `</dl>`;
  pane.appendChild(star);

  const tab = el('div', 'sec');
  let html = `<h3>${t.exoList}</h3><div class="exotab">`;
  for (const p of h.p) {
    const bits = [];
    if (p.a != null) bits.push(nf(p.a, p.a < 0.1 ? 3 : 2) + ' AU');
    if (p.per != null) bits.push(nf(p.per, p.per < 10 ? 2 : 0) + ' ' + t.day);
    if (p.re != null) bits.push(nf(p.re, 2) + ' R⊕');
    if (p.me != null) bits.push(nf(p.me, p.me < 10 ? 2 : 0) + ' M⊕');
    if (p.t != null) bits.push(nf(p.t, 0) + ' K');
    html += `<div class="exorow"><b>${p.n}</b><span>${bits.join(' · ')}</span>` +
            `<small>${p.y ? p.y + (p.m ? ' · ' + p.m : '') : ''}</small></div>`;
  }
  html += `</div>`;
  tab.innerHTML = html;
  pane.appendChild(tab);

  const act = el('div', 'sec');
  const chips = el('div', 'chips');
  const b1 = el('button', 'chip');
  b1.textContent = t.goFly;
  b1.addEventListener('click', () => flyTo('x', exoSel));
  const b2 = el('button', 'chip');
  const away2 = isGoto(trans.on ? trans.to : S.focus);
  b2.textContent = away2 ? t.goHome : t.stBack;
  b2.addEventListener('click', away2 ? goHome : () => { exoSel = -1; syncCrumb(); renderInfo(); });
  chips.append(b1, b2);
  act.appendChild(chips);
  pane.appendChild(act);
}

/* ── โมเดลยานจากไฟล์ glTF ของ NASA ────────────────────────────────────
   ยานสามลำมีโมเดลสามมิติที่ NASA เผยแพร่ให้ใช้ได้ (ดู models/README.md)
   โหลด "เมื่อผู้ใช้เจาะจงยานลำนั้น" เท่านั้น ไม่ได้โหลดตอนเปิดหน้า
   ระหว่างรอ (หรือถ้าโหลดไม่ได้) ใช้โมเดลที่ปั้นด้วยโค้ดไปก่อน — ไฟล์เดียวจบ
   ที่ไม่มีโฟลเดอร์ models/ จึงยังทำงานได้ตามปกติ
   ไฟล์ต้นทางวางแกนกันคนละแบบ จึงต้องจัดกึ่งกลาง ปรับมาตราส่วนตามขนาดจริง
   และหมุนให้ด้านที่ต้อง "หันเข้าหาเป้าหมาย" ชี้ไปทาง +Z เหมือนโมเดลที่ปั้นเอง */
const HALF_PI = Math.PI / 2;
const GLTF_SRC = {
  // ค่าการหมุนหาจากการลองวางจริง: หมุนแล้วด้านที่ต้องหันเข้าเป้าหมาย (จานสื่อสาร
  // หรือโล่กันความร้อน) ต้องมาอยู่ทาง +Z เหมือนโมเดลที่ปั้นเอง
  // รอบ 16 ตรวจซ้ำทุกไฟล์: ทิศเฉลี่ยของผิว (NORMAL) + ตำแหน่งจานเทียบตัวยาน + ภาพที่มองจากทิศเป้าหมายตรง ๆ
  voyager1:    { file: 'models/voyager.glb',      rot: [-HALF_PI, 0, 0] },
  voyager2:    { file: 'models/voyager.glb',      rot: [-HALF_PI, 0, 0] },
  newhorizons: { file: 'models/new-horizons.glb', rot: [HALF_PI, 0, 0] },    // จานอยู่ด้าน +Y ของไฟล์
  parker:      { file: 'models/parker.glb',       rot: [Math.PI, 0, 0] },
  pioneer10:   { file: 'models/pioneer.glb',      rot: [Math.PI, 0, 0] }, // จานหัน −Z · 10 กับ 11 หน้าตาเหมือนกัน ใช้ไฟล์เดียว
  pioneer11:   { file: 'models/pioneer.glb',      rot: [Math.PI, 0, 0] },
  jwst:        { file: 'models/jwst.glb',         rot: [-HALF_PI, 0, 0] },
  clipper:     { file: 'models/europa-clipper.glb', rot: [0, 0, 0] }     // ผิวแผงโซลาร์หัน +Z อยู่แล้ว
};
/* ── รูปทรงสามมิติของจริง ─────────────────────────────────────────────
   ดาวเคราะห์น้อย ดาวหาง และดวงจันทร์เล็กไม่ใช่ทรงกลม การวาดเป็นลูกกลม
   เกลี้ยงจึงผิดตั้งแต่ต้น ไฟล์ในตารางนี้คือรูปทรงที่วัดได้จริง — จากยานที่บิน
   ผ่าน จากเรดาร์ หรือจากการกลับด้านเส้นโค้งแสง — แปลงจากคลัง PDS/JAXA/DAMIT
   ทุกไฟล์ปรับให้ "รัศมีเทียบเท่าปริมาตร = 1" แล้ว หน้าเว็บจึงคูณด้วย def.radius
   ได้ตรง ๆ เหมือนทรงกลมเดิม และหมุนแกนมาให้ขั้วเหนืออยู่ทาง +Y เรียบร้อย
   โหลดตอนเจาะจงวัตถุนั้นครั้งแรกเท่านั้น (ไฟล์ละ 5–90 KB บีบแบบ Draco)
   rot = หมุนเพิ่มเฉพาะดวงที่คลังวางแกนยาวไว้ที่ Z แทนแกนหมุน (พวกที่ตีลังกา) */
const SHAPE_SRC = {
  eros:       { f: 'eros',       cr: { th: 'ยานเนียร์ ชูเมกเกอร์ · PDS', en: 'NEAR Shoemaker · PDS' } },
  itokawa:    { f: 'itokawa',    cr: { th: 'ยานฮายาบูสะ · PDS', en: 'Hayabusa · PDS' } },
  bennu:      { f: 'bennu',      cr: { th: 'ยานโอไซริส-เรกซ์ · PDS', en: 'OSIRIS-REx · PDS' } },
  ryugu:      { f: 'ryugu',      cr: { th: 'ยานฮายาบูสะ 2 · JAXA', en: 'Hayabusa2 · JAXA' } },
  vesta:      { f: 'vesta',      cr: { th: 'ยานดอว์น · PDS', en: 'Dawn · PDS' } },
  ceres:      { f: 'ceres',      cr: { th: 'ยานดอว์น · PDS', en: 'Dawn · PDS' } },
  didymos:    { f: 'didymos',    cr: { th: 'ยานดาร์ท · PDS', en: 'DART · PDS' } },
  arrokoth:   { f: 'arrokoth',   cr: { th: 'ยานนิวฮอไรซันส์ · PDS', en: 'New Horizons · PDS' } },
  apophis:    { f: 'apophis',    cr: { th: 'เรดาร์ · JPL · PDS', en: 'radar · JPL · PDS' } },
  toutatis:   { f: 'toutatis',   cr: { th: 'เรดาร์ · PDS', en: 'radar · PDS' }, rot: [Math.PI / 2, 0, 0] },
  geographos: { f: 'geographos', cr: { th: 'เรดาร์ · PDS', en: 'radar · PDS' } },
  ida:        { f: 'ida',        cr: { th: 'ยานกาลิเลโอ · PDS', en: 'Galileo · PDS' } },
  mathilde:   { f: 'mathilde',   cr: { th: 'ยานเนียร์ ชูเมกเกอร์ · PDS', en: 'NEAR Shoemaker · PDS' } },
  pallas:     { f: 'pallas',     cr: { th: 'เส้นโค้งแสง + การบัง · DAMIT', en: 'light curves + occultations · DAMIT' } },
  hygiea:     { f: 'hygiea',     cr: { th: 'เส้นโค้งแสง + กล้อง VLT · DAMIT', en: 'light curves + VLT · DAMIT' } },
  psyche:     { f: 'psyche',     cr: { th: 'เส้นโค้งแสง + การบัง · DAMIT', en: 'light curves + occultations · DAMIT' } },
  phaethon:   { f: 'phaethon',   cr: { th: 'เส้นโค้งแสง + เรดาร์ · DAMIT', en: 'light curves + radar · DAMIT' } },
  leucus:     { f: 'leucus',     cr: { th: 'เส้นโค้งแสง · DAMIT', en: 'light curves · DAMIT' } },
  churyumov:  { f: 'churyumov',  cr: { th: 'ยานโรเซตตา · PDS', en: 'Rosetta · PDS' } },
  wild2:      { f: 'wild2',      cr: { th: 'ยานสตาร์ดัสต์ · PDS', en: 'Stardust · PDS' } },
  tempel1:    { f: 'tempel1',    cr: { th: 'ยานดีปอิมแพกต์ + สตาร์ดัสต์ · PDS', en: 'Deep Impact + Stardust · PDS' } },
  hartley2:   { f: 'hartley2',   cr: { th: 'ยานอีพอกซี · PDS', en: 'EPOXI · PDS' }, rot: [Math.PI / 2, 0, 0] },
  halley:     { f: 'halley',     cr: { th: 'ยานเวกา + จอตโต · PDS', en: 'Vega + Giotto · PDS' }, rot: [Math.PI / 2, 0, 0] },
  phobos:     { f: 'phobos',     cr: { th: 'ยานไวกิง + MGS · PDS', en: 'Viking + MGS · PDS' } },
  deimos:     { f: 'deimos',     cr: { th: 'ยานไวกิง · PDS', en: 'Viking · PDS' } },
  dimorphos:  { f: 'dimorphos',  cr: { th: 'ยานดาร์ท · PDS', en: 'DART · PDS' } }
};
const shapeCache = {};                 // ไฟล์ → Promise ของรูปทรงที่โหลดแล้ว

const gltfCache = {};          // ไฟล์ → Promise ของฉากที่โหลดแล้ว
let gltfLoader = null, gltfLoaderTried = false;

const THREE_EX = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
function addScript(src) {
  return new Promise(res => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.head.appendChild(s);
  });
}

let gltfLoaderP = null;
function ensureGltfLoader() {
  // ทุกคนรอ Promise ตัวเดียวกัน: เลือกยานหลายลำติดกันระหว่างที่ตัวโหลดยังมาไม่ถึง ทุกลำต้องได้โมเดล
  if (gltfLoaderP) return gltfLoaderP;
  gltfLoaderTried = true;
  return (gltfLoaderP = (THREE.GLTFLoader ? Promise.resolve(true) : addScript(THREE_EX + 'loaders/GLTFLoader.js'))
    .then(ok => (ok && !THREE.DRACOLoader ? addScript(THREE_EX + 'loaders/DRACOLoader.js') : ok))
    .then(() => {
      if (!THREE.GLTFLoader) return (gltfLoader = null);
      gltfLoader = new THREE.GLTFLoader();
      // ไฟล์โมเดลทุกไฟล์บีบแบบ Draco (เล็กลง 5–25 เท่า) ตัวถอดรหัส (~350 KB) โหลดจาก CDN เดียวกันตอนใช้ครั้งแรก
      if (THREE.DRACOLoader) gltfLoader.setDRACOLoader(new THREE.DRACOLoader().setDecoderPath(THREE_EX + 'libs/draco/'));
      return gltfLoader;
    }));
}

/* จัดโมเดลให้อยู่กึ่งกลาง ขนาดเท่าของจริง และหันหน้าถูกทาง */
function fitCraftModel(obj, def, rot) {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(obj);
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3(), ctr = new THREE.Vector3();
  box.getSize(size); box.getCenter(ctr);
  obj.position.sub(ctr);                                   // ย้ายจุดกึ่งกลางมาที่ศูนย์
  const longest = Math.max(size.x, size.y, size.z) || 1;
  inner.scale.setScalar(def.span / longest);               // โมเดลของเราใช้หน่วยเมตร
  if (rot) inner.rotation.set(rot[0], rot[1], rot[2]);
  g.add(inner);
  obj.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const m = o.material;
    if (m && m.map) m.map.encoding = THREE.sRGBEncoding;
    if (m && m.emissive) m.emissiveIntensity = 0.35;
  });
  return g;
}

/* เรียกตอนที่ยานลำนี้กลายเป็นเป้าหมาย */
function requestCraftModel(id) {
  const rec = REG[id];
  // ดาวเทียมอ้างไฟล์ผ่าน def.model จึงใช้ไฟล์ร่วมกันได้ (NOAA-20 ใช้ของ Suomi NPP · Sentinel-6 สองดวงใช้ไฟล์เดียว)
  const src = GLTF_SRC[id] || (rec && rec.sat && rec.def.model ? SAT_GLTF[rec.def.model] : null);
  if (!src || !rec || rec.gltfDone) return;
  rec.gltfDone = true;                                     // ขอครั้งเดียวพอ
  ensureGltfLoader().then(loader => {
    if (!loader) { rec.gltfDone = false; return; }        // ไม่มีตัวโหลด (ออฟไลน์) — ปล่อยให้ขอใหม่ได้
    if (!gltfCache[src.file]) {
      gltfCache[src.file] = new Promise((res, rej) =>
        loader.load(src.file, gltf => res(gltf.scene), undefined, rej));
    }
    gltfCache[src.file].then(scene => {
      const model = fitCraftModel(scene.clone(true), rec.def, src.rot);
      rec.spin.remove(rec.mesh);
      rec.spin.add(model);
      rec.mesh = model;
      rec.usingGltf = true;
      if (typeof updateModelThumb === 'function') updateModelThumb(id);
      if ((trans.on ? trans.to : S.focus) === id) renderInfo();
    }).catch(() => { rec.gltfDone = false; });              // โหลดไม่ได้ก็ใช้ของเดิมต่อไป
  });
}

/* ── เงาที่ทอดลงบนดาวจริง ─────────────────────────────────────────────
   สามอย่างที่คำนวณในเชเดอร์ ไม่ได้ใช้ shadow map (ซึ่งรับช่วงมาตราส่วน
   ตั้งแต่เมตรถึงพันล้านกิโลเมตรไม่ไหว):
     1. เงาวงแหวนทาบลงบนตัวดาว — แถบมืดพาดดาวเสาร์ที่ทุกคนจำได้
     2. เงาตัวดาวทาบลงบนวงแหวน — ส่วนของวงแหวนที่ลับหลังดาวจะมืดลง
     3. เงาดวงจันทร์ทาบลงบนดาวแม่ — คือสุริยุปราคาเมื่อมองจากอวกาศ
   ทุกอย่างคิดในพิกัดของตัวดาวเอง โดยใช้ "รัศมีดาว" เป็นหน่วย ทำให้ตัวเลข
   ในเชเดอร์อยู่ราว ๆ 1 เสมอ ไม่ว่าดาวจะใหญ่แค่ไหน                        */
/* ── ก้อนหินที่ปั้นด้วยโค้ด ────────────────────────────────────────────
   วัตถุที่ยังไม่มีใครวัดรูปทรงไว้ ถ้าวาดเป็นทรงกลมเกลี้ยงก็ผิดพอ ๆ กัน
   จึงดันผิวทรงกลมด้วยเสียงรบกวนสามชั้นแล้วเจาะหลุมอุกกาบาตทับ
   ค่า elong (แกนยาว ÷ แกนสั้น) มาจากที่วัดได้จริงเท่าที่มี ไม่ได้เดาเอาเอง
   ตัวเลขสุ่มผูกกับชื่อวัตถุ รูปร่างจึงเหมือนเดิมทุกครั้งที่เปิดหน้าเว็บ    */
const ROCK = {
  dinkinesh:   { elong: 1.45, rough: 0.10 },   // 790 × 760 × 640 ม. (ยานลูซี 2566)
  eurybates:   { elong: 1.30, rough: 0.09 },
  polymele:    { elong: 1.35, rough: 0.10 },
  orus:        { elong: 1.25, rough: 0.09 },
  patroclus:   { elong: 1.10, rough: 0.06 },   // คู่แฝดเกือบกลมทั้งสองก้อน
  midas:       { elong: 1.60, rough: 0.12 },
  adonis:      { elong: 1.50, rough: 0.13 },
  hermes:      { elong: 1.15, rough: 0.11 },
  braille:     { elong: 2.10, rough: 0.13 },   // 2.1 × 1 × 1 กม. (ยานดีปสเปซ 1)
  icarus:      { elong: 1.10, rough: 0.10 },
  encke:       { elong: 1.80, rough: 0.12 },
  tempeltuttle:{ elong: 1.40, rough: 0.12 },
  swifttuttle: { elong: 1.60, rough: 0.12 },
  halebopp:    { elong: 1.30, rough: 0.10 },
  neowise:     { elong: 1.35, rough: 0.12 },
  borrelly:    { elong: 2.10, rough: 0.14 },   // ทรงลูกโบว์ลิ่ง 8 × 3.2 กม. (ยานดีปสเปซ 1)
  oumuamua:    { elong: 6.00, rough: 0.05 },   // ยาวผิดปกติ — จากความสว่างที่แกว่งถึง 2.5 เท่า
  borisov:     { elong: 1.30, rough: 0.10 },
  atlas3i:     { elong: 1.40, rough: 0.10 },
  haumea:      { axes: [1161, 513, 852], rough: 0.004, smooth: true },  // ไข่หมุนเร็ว วัดจากการบังดาว (กม.)
  // สามดวงนี้มีรูปทรงจริงอยู่แล้ว ก้อนที่ปั้นไว้ใช้ระหว่างรอไฟล์โหลดเท่านั้น
  phobos:      { axes: [27, 18, 22], rough: 0.09 },
  deimos:      { axes: [15, 10.4, 12.2], rough: 0.08 },
  dimorphos:   { axes: [177, 116, 174], rough: 0.07 }   // ม. · ยานดาร์ทวัดไว้ก่อนชน
};

function rockRand(seed) {              // ตัวสุ่มที่ให้ผลเดิมทุกครั้ง (mulberry32)
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rockHash(x, y, z, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1103515245) + seed | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function rockNoise(x, y, z, seed) {    // เสียงรบกวนแบบค่าจุดกริด ไล่ระดับด้วยเส้นโค้งนุ่ม
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const c = (i, j, k) => rockHash(xi + i, yi + j, zi + k, seed);
  const lx = (a, b) => a + (b - a) * u;
  const ly = (a, b) => a + (b - a) * v;
  return ly(lx(c(0, 0, 0), c(1, 0, 0)) + (lx(c(0, 0, 1), c(1, 0, 1)) - lx(c(0, 0, 0), c(1, 0, 0))) * w,
            lx(c(0, 1, 0), c(1, 1, 0)) + (lx(c(0, 1, 1), c(1, 1, 1)) - lx(c(0, 1, 0), c(1, 1, 0))) * w);
}

/* ปริมาตรของรูปทรงหลายหน้า (ผลรวมเทตระฮีดรอนจากจุดกำเนิด) ใช้ปรับขนาดให้ตรงกับ def.radius */
function meshVolume(pos, idx) {
  let V = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    V += (pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1])
        - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c])
        + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c])) / 6;
  }
  return Math.abs(V);
}

function rockGeometry(def) {
  const cfg = ROCK[def.id] || { elong: 1.3, rough: 0.11 };
  let seed = 0;
  for (let i = 0; i < def.id.length; i++) seed = (Math.imul(seed, 131) + def.id.charCodeAt(i)) | 0;
  const rnd = rockRand(seed ^ 0x9e3779b9);
  const geo = new THREE.SphereGeometry(1, 48, 28);
  const p = geo.attributes.position, n = p.count;

  // หลุมอุกกาบาต: ยิ่งก้อนใหญ่ยิ่งเก่า หลุมยิ่งเยอะ
  const nCrater = cfg.smooth ? 0 : Math.round(4 + rnd() * 5);
  const craters = [];
  for (let i = 0; i < nCrater; i++) {
    const z = rnd() * 2 - 1, a = rnd() * 6.2832, s = Math.sqrt(1 - z * z);
    craters.push({ x: s * Math.cos(a), y: z, z: s * Math.sin(a),
                   R: 0.18 + rnd() * 0.35, d: (0.05 + rnd() * 0.09) * (cfg.rough / 0.11) });
  }

  const rough = cfg.rough != null ? cfg.rough : 0.11;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);      // อยู่บนทรงกลมหนึ่งหน่วยอยู่แล้ว
    let r = 1, amp = rough, f = 1.7;
    for (let k = 0; k < 3; k++) {
      r += amp * (rockNoise(x * f, y * f, z * f, seed + k * 7919) * 2 - 1);
      amp *= 0.48; f *= 2.4;
    }
    for (const c of craters) {
      const dot = Math.max(-1, Math.min(1, x * c.x + y * c.y + z * c.z));
      const t = Math.acos(dot) / c.R;
      if (t < 1) r -= c.d * (1 - t * t);                    // แอ่งก้นหลุม
      else if (t < 1.6) r += c.d * 0.3 * Math.exp(-(((t - 1) / 0.22) ** 2));   // ขอบหลุมที่ยกขึ้น
    }
    p.setXYZ(i, x * r, y * r, z * r);
  }

  // อัตราส่วนแกน: X = แกนยาว · Y = แกนหมุน · Z = แกนกลาง
  const ax = cfg.axes || [cfg.elong || 1.3, 0.85, 1];
  const g = Math.cbrt(ax[0] * ax[1] * ax[2]);
  for (let i = 0; i < n; i++)
    p.setXYZ(i, p.getX(i) * ax[0] / g, p.getY(i) * ax[1] / g, p.getZ(i) * ax[2] / g);

  // ปรับให้ปริมาตรเท่าทรงกลมรัศมี 1 พอดี — def.radius จึงยังหมายถึงรัศมีเฉลี่ยเหมือนเดิม
  const k = Math.cbrt((4 * Math.PI / 3) / meshVolume(p.array, geo.index.array));
  for (let i = 0; i < n; i++) p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/* เรียกตอนที่วัตถุดวงนี้กลายเป็นเป้าหมาย — สลับเฉพาะ "รูปทรง" ไม่แตะวัสดุ
   (วัสดุเดิมคอมไพล์เชเดอร์ไปตั้งแต่ตอนบูตแล้ว เปลี่ยนแค่รูปทรงจึงไม่กระตุก) */
function requestShapeModel(id) {
  const src = SHAPE_SRC[id];
  const rec = REG[id];
  if (!src || !rec || rec.shapeDone) return;
  rec.shapeDone = true;
  ensureGltfLoader().then(loader => {
    if (!loader) { rec.shapeDone = false; return; }        // ออฟไลน์ — ให้ขอใหม่ได้
    const file = 'models/shapes/' + src.f + '.glb';
    if (!shapeCache[file]) {
      shapeCache[file] = new Promise((res, rej) => loader.load(file, gltf => {
        let geo = null;
        gltf.scene.traverse(o => { if (!geo && o.isMesh) geo = o.geometry; });
        geo ? res(geo) : rej(new Error('ไม่มีรูปทรงในไฟล์'));
      }, undefined, rej));
    }
    shapeCache[file].then(geo => {
      const g = geo.clone();
      if (src.rot) {
        // บางคลังวางแกนยาวไว้ที่ Z (วัตถุที่ตีลังกาไม่มีแกนหมุนเดียว) — จับให้นอนลง
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(src.rot[0], src.rot[1], src.rot[2]));
        g.applyMatrix4(m);
      }
      if (rec.mesh.geometry) rec.mesh.geometry.dispose();
      rec.mesh.geometry = g;
      rec.usingShape = true;
      if (typeof updateModelThumb === 'function') updateModelThumb(id);
      if ((trans.on ? trans.to : S.focus) === id) renderInfo();
    }).catch(() => { rec.shapeDone = false; });             // โหลดไม่ได้ก็ใช้ก้อนที่ปั้นเองต่อ
  });
}

const MAX_SHADOW_MOONS = 4;

function injectShadowShader(mat, hasRing) {
  mat.userData.sh = {
    uSunL:   { value: new THREE.Vector3(1, 0, 0) },
    uRing:   { value: new THREE.Vector2(hasRing ? hasRing[0] : 0, hasRing ? hasRing[1] : 0) },
    uMoons:  { value: Array.from({ length: MAX_SHADOW_MOONS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uMoonN:  { value: 0 },
    uSunA:   { value: 0.0047 }               // รัศมีเชิงมุมของดวงอาทิตย์เมื่อมองจากดาวดวงนี้ (เรเดียน)
  };
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, mat.userData.sh);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPosL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosL = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPosL;
        uniform vec3 uSunL;
        uniform vec2 uRing;
        uniform vec4 uMoons[${MAX_SHADOW_MOONS}];
        uniform int uMoonN;
        uniform float uSunA;`)
      .replace('#include <tonemapping_fragment>', `
        float shade = 1.0;
        if (uRing.y > 0.0 && abs(uSunL.y) > 0.0001) {
          float t = -vPosL.y / uSunL.y;                 // เดินจากผิวดาวไปหาดวงอาทิตย์ จนตัดระนาบวงแหวน
          if (t > 0.0) {
            vec3 q = vPosL + uSunL * t;
            float r = length(q.xz);
            float edge = smoothstep(0.0, 0.06, min(r - uRing.x, uRing.y - r));
            if (r > uRing.x && r < uRing.y) shade *= mix(1.0, 0.30, edge);
          }
        }
        for (int i = 0; i < ${MAX_SHADOW_MOONS}; i++) {
          if (i >= uMoonN) break;
          vec3 m = uMoons[i].xyz;
          float rad = uMoons[i].w;
          float tm = dot(m - vPosL, uSunL);             // ดวงจันทร์ต้องอยู่ "ระหว่าง" จุดนี้กับดวงอาทิตย์
          if (tm > 0.0) {
            float d = length((vPosL + uSunL * tm) - m);
            // ดวงอาทิตย์ไม่ใช่จุด เงาจึงบานออกตามระยะ: ขอบเงามัว = รัศมีจันทร์ + ระยะ × รัศมีเชิงมุมดวงอาทิตย์
            float spread = tm * uSunA;
            float umb = rad - spread, pen = rad + spread;
            float core = umb > 0.0 ? 0.05 : 1.0 - 0.94 * clamp((rad * rad) / max(spread * spread, 1e-12), 0.0, 1.0);
            shade *= mix(core, 1.0, smoothstep(max(umb, 0.0), pen, d));
          }
        }
        gl_FragColor.rgb *= shade;
        #include <tonemapping_fragment>`);
  };
  mat.needsUpdate = true;
}

/* วงแหวน: ส่วนที่ลับหลังดาวต้องมืดลง */
function injectRingShadow(mat, Rscene) {
  mat.userData.sh = {
    uSunL: { value: new THREE.Vector3(1, 0, 0) },
    uPr:   { value: Rscene }                      // รัศมีดาวในหน่วยฉาก ใช้แปลงพิกัดวงแหวนให้เป็นหน่วยรัศมีดาว
  };
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, mat.userData.sh);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRingP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRingP = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRingP;\nuniform vec3 uSunL;\nuniform float uPr;')
      .replace('#include <tonemapping_fragment>', `
        vec3 rp = vec3(vRingP.x, 0.0, vRingP.y) / uPr;  // RingGeometry อยู่ระนาบ XY จึงสลับแกน แล้วหารด้วยรัศมีดาว
        float tp = dot(-rp, uSunL);
        if (tp > 0.0) {
          float d = length(rp + uSunL * tp);
          gl_FragColor.rgb *= mix(0.18, 1.0, smoothstep(0.94, 1.06, d));
        }
        #include <tonemapping_fragment>`);
  };
  mat.needsUpdate = true;
}

/* อัปเดตทิศดวงอาทิตย์และตำแหน่งดวงจันทร์ (หน่วย = รัศมีดาว) ทุกเฟรม */
const _sw = new THREE.Vector3(), _sq = new THREE.Quaternion(), _mv = new THREE.Vector3(), _shCam = new THREE.Vector3();
function updateShadows() {
  for (const rec of shadowRecs) {
    const sh = rec.mesh.material.userData.sh;
    if (!sh) continue;
    const isEarth = rec.def.id === 'earth';
    if (!S.shadows && !isEarth) continue;
    const w = rec.world;
    _sw.set(-w.x, -w.y, -w.z).normalize();               // ดวงอาทิตย์อยู่ที่จุดกำเนิดของพิกัดโลก
    rec.spin.getWorldQuaternion(_sq).invert();
    _sw.applyQuaternion(_sq);
    sh.uSunL.value.copy(_sw);
    sh.uSunA.value = REG.sun.def.radius / Math.max(1, Math.hypot(w.x, w.y, w.z));
    if (rec.ringMat && rec.ringMat.userData.sh) rec.ringMat.userData.sh.uSunL.value.copy(_sw);

    const Rscale = (S.enlarge && rec.def.id !== 'sun') ? 25 : 1;
    if (sh.uCamL) {
      const Rscene = Math.max(1e-9, rec.R * Rscale);
      _shCam.copy(camera.position).sub(rec.holder.position).applyQuaternion(_sq).divideScalar(Rscene);
      sh.uCamL.value.copy(_shCam);
      // เมฆลอยช้า ๆ ตามกระแสลมโลก (1 รอบราว 18 วัน) และเงาเมฆซิงก์ตามค่าเดียวกัน
      sh.uCloudOff.value = ((days(S.time) / 18) % 1 + 1) % 1;
    }

    let n = 0;
    const Rkm = rec.def.radius * Rscale;
    if (S.shadows && S.moons) {
      for (const mid of rec.shadowMoons) {
        if (n >= MAX_SHADOW_MOONS) break;
        const mw = worldOf(mid), md = REG[mid].def;
        _mv.set(mw.x - w.x, mw.y - w.y, mw.z - w.z).multiplyScalar(1 / Rkm).applyQuaternion(_sq);
        sh.uMoons.value[n].set(_mv.x, _mv.y, _mv.z, md.radius / Rkm);
        n++;
      }
    }
    sh.uMoonN.value = n;
    if (rec.clouds && rec.clouds.material.userData.sh && rec.clouds.material.userData.sh !== sh) {
      const cs = rec.clouds.material.userData.sh;
      cs.uSunL.value.copy(sh.uSunL.value); cs.uSunA.value = sh.uSunA.value; cs.uMoonN.value = sh.uMoonN.value;
      for (let i = 0; i < MAX_SHADOW_MOONS; i++) cs.uMoons.value[i].copy(sh.uMoons.value[i]);
    }
  }
  // อัปเดตทิศดวงอาทิตย์และกล้องสำหรับชั้นบรรยากาศของดาวเคราะห์ + ไททัน + พลูโต
  for (const rec of atmoRecs) {
    if (!rec.holder.visible || !rec.atmo) continue;
    const u = rec.atmo.material.uniforms;
    const w = rec.world;
    _sw.set(-w.x, -w.y, -w.z).normalize();
    rec.spin.getWorldQuaternion(_sq).invert();
    _sw.applyQuaternion(_sq);
    u.uSunL.value.copy(_sw);
    const Rscene = Math.max(1e-9, rec.R * (S.enlarge ? 25 : 1));
    _shCam.copy(camera.position).sub(rec.holder.position).applyQuaternion(_sq).divideScalar(Rscene);
    u.uCamL.value.copy(_shCam);
  }
  // อัปเดตกล้องและเวลาสำหรับเชเดอร์พลาสม่าของดวงอาทิตย์
  if (REG.sun && REG.sun.mesh && REG.sun.mesh.material.uniforms && REG.sun.mesh.material.uniforms.uCamL) {
    const su = REG.sun.mesh.material.uniforms;
    REG.sun.spin.getWorldQuaternion(_sq).invert();
    _shCam.copy(camera.position).sub(REG.sun.holder.position).applyQuaternion(_sq).divideScalar(Math.max(1e-9, REG.sun.R));
    su.uCamL.value.copy(_shCam);
    su.uTime.value = performance.now() * 0.001;
  }
}

const shadowRecs = [];
function setupShadows() {
  for (const b of BODIES) {
    if (b.id === 'sun') continue;
    const rec = REG[b.id];
    const ring = RINGS[b.id];
    const moons = MOONS.filter(m => m.parent === b.id).map(m => m.id).slice(0, MAX_SHADOW_MOONS);
    if (!ring && !moons.length) continue;
    if (!rec.mesh.material.userData.sh) injectShadowShader(rec.mesh.material, ring ? [ring.in, ring.out] : null);
    if (rec.clouds && !rec.clouds.material.userData.sh) injectShadowShader(rec.clouds.material, null);   // ชั้นเมฆก็ต้องมืดตามเงาดวงจันทร์
    if (rec.ring) { injectRingShadow(rec.ring.material, rec.R); rec.ringMat = rec.ring.material; }
    rec.shadowMoons = moons;
    shadowRecs.push(rec);
  }
}

/* ══ รูปแบบตัวเลข ════════════════════════════════════════════════════ */
const nf = (v, d) => v.toLocaleString(S.lang === 'th' ? 'th-TH' : 'en-US',
  { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 0 : d });

function fmtKm(km) {
  const t = L();
  if (km < 1e6) return `${nf(km, 0)}<u>${t.km}</u>`;
  const au = km / AU;
  if (au < 0.01) return `${nf(km / 1e6, 2)}<u>ล้าน ${t.km}</u>`.replace('ล้าน', S.lang === 'th' ? 'ล้าน' : 'M');
  return `${nf(au, au < 1 ? 4 : 3)}<u>${t.au}</u>`;
}
/* ระยะแบบสั้น ใช้กับบันไดมาตราส่วนและแถบบอกระยะมอง */
function fmtSpan(km) {
  const t = L();
  if (km < 1) return nf(km * 1000, km < 0.01 ? 1 : 0) + (S.lang === 'th' ? ' ม.' : ' m');   // ซูมเข้ายานได้ใกล้ถึง ~3 เมตร
  if (km < 1e6) return nf(km, 0) + ' ' + t.km;
  const au = km / AU;
  if (au < 0.02) return nf(km / 1e6, 2) + (S.lang === 'th' ? ' ล้าน กม.' : ' M km');
  if (au < 9000) return nf(au, au < 10 ? 2 : 0) + ' ' + t.au;
  const ly = km / LY;
  if (ly >= 1e9) return nf(ly / 1e9, ly < 1e10 ? 1 : 0) + ' ' + t.gly;
  if (ly >= 1e6) return nf(ly / 1e6, ly < 1e7 ? 1 : 0) + ' ' + t.mly;
  return nf(ly, ly < 10 ? 2 : 0) + ' ' + t.ly;
}
function fmtLight(km) {
  const t = L(), s = km / 299792.458;
  if (s < 90) return `${nf(s, 1)}<u>${t.sec}</u>`;
  if (s < 5400) return `${nf(s / 60, 1)}<u>${t.min}</u>`;
  return `${nf(s / 3600, 2)}<u>${t.hr}</u>`;
}
function fmtMass(kg) {
  if (kg < 1e7) return `${nf(kg, 0)}<u>${S.lang === 'th' ? 'กก.' : 'kg'}</u>`;
  const e = Math.floor(Math.log10(kg));
  const m = kg / Math.pow(10, e);
  return `${nf(m, 3)} × 10<sup>${e}</sup><u>${S.lang === 'th' ? 'กก.' : 'kg'}</u>`;
}
function fmtRot(h) {
  const t = L(), a = Math.abs(h);
  const s = a < 48 ? `${nf(a, 2)}<u>${t.hr}</u>` : `${nf(a / 24, 2)}<u>${t.day}</u>`;
  return h < 0 ? `${s} <u>(${t.retro})</u>` : s;
}
/* วันแบบจูเลียน (JD) → วันที่อ่านได้ */
function fmtJD(jd) {
  return fmtDate((jd - 2451545) * 86400000 + J2000);
}

/* ไล่เวลาผ่านจุดใกล้ดวงอาทิตย์สุดไปข้างหน้าทีละคาบจนเลยเวลาที่กำลังแสดง */
function nextPerihelion(def) {
  const now = 2451545 + days(S.time);
  let tp = def.el.tp;
  if (!def.orbitDays) return tp > now ? tp : null;
  const k = Math.ceil((now - tp) / def.orbitDays);
  return tp + Math.max(0, k) * def.orbitDays;
}

function fmtPeriod(days) {
  const t = L();
  return days < 700 ? `${nf(days, days < 10 ? 3 : 2)}<u>${t.day}</u>` : `${nf(days / 365.25, 2)}<u>${t.yr}</u>`;
}

/* ══ ส่วนติดต่อผู้ใช้ ════════════════════════════════════════════════ */
function syncRailPill(name, color) {
  const nm = $('#railPillNm'), dot = $('#railPillDot');
  if (nm) nm.textContent = name || '';
  if (dot) {
    const c = color || '#ffb454';
    dot.style.background = c;
    dot.style.color = c;
  }
}

/* ย่อคำอธิบายยาวให้เหลือ 3 บรรทัดพร้อมปุ่ม "อ่านเพิ่มเติม / ย่อลง" แบบ NASA Eyes */
function appendDesc(parent, text) {
  if (!text) return;
  const p = el('p', 'desc');
  p.textContent = text;
  parent.appendChild(p);
  if (text.length > 130) {
    p.classList.add('clamped');
    const btn = el('button', 'desc-more');
    btn.type = 'button';
    const setLbl = () => {
      const clamped = p.classList.contains('clamped');
      btn.textContent = S.lang === 'th' ? (clamped ? 'อ่านเพิ่มเติม' : 'ย่อลง') : (clamped ? 'Read More' : 'Read Less');
      btn.setAttribute('aria-expanded', String(!clamped));
    };
    setLbl();
    btn.addEventListener('click', () => { p.classList.toggle('clamped'); setLbl(); });
    parent.appendChild(btn);
  }
}

function syncCrumb() {
  if (deepSel >= 0) {
    const o = deepSprites[deepSel].o, t0 = L();
    const nm = o.home ? mwName(t0) : (S.lang === 'th' ? o.th : o.en);
    $('#crumb').innerHTML = '<i>▸</i><b></b><i>·</i><span></span>';
    $('#crumb b').textContent = nm;
    $('#crumb span').textContent = t0.galType[o.home ? 'barred' : o.t];
    syncRailPill(nm, '#9db4ff');
    return;
  }
  if (exoSel >= 0) {
    const h = EXO[exoSel], t0 = L();
    const nm = exoName(h);
    $('#crumb').innerHTML = '<i>▸</i><b></b><i>·</i><span></span>';
    $('#crumb b').textContent = nm;
    $('#crumb span').textContent = t0.exoSystem;
    syncRailPill(nm, '#78f0c8');
    return;
  }
  if (starSel >= 0) {
    const s = STARS[starSel], t0 = L();
    const nm = (S.lang === 'th' && s.th) ? s.th : s.n;
    $('#crumb').innerHTML = '<i>▸</i><b></b><i>·</i><span></span>';
    $('#crumb b').textContent = nm;
    $('#crumb span').textContent = t0.kind.star;
    syncRailPill(nm, '#ffd88a');
    return;
  }
  const rec = REG[trans.on ? trans.to : S.focus];
  const t = L();
  const kind = rec.isMoon ? t.kind.moon : rec.sat ? SAT_GROUPS[rec.def.grp].nm[S.lang] : t.kind[rec.def.kind];
  const nm = rec.def.nm[S.lang];
  $('#crumb').innerHTML = `<i>▸</i><b></b><i>·</i><span></span>`;
  $('#crumb b').textContent = nm;
  $('#crumb span').textContent = kind;
  const col = rec.def.glow || (rec.def.color != null ? '#' + rec.def.color.toString(16).padStart(6, '0') : '#ffb454');
  syncRailPill(nm, col);
}

function renderInfo() {
  // การ์ดสัญญาณเปิดอยู่ แล้วผู้ใช้ไปเลือกอย่างอื่นที่ไม่ใช่ยานลำนั้นหรือโลก → ปิดการ์ด (นาฬิกาคงไว้ที่เดิม ไม่กระโดด)
  if (SIG.on) {
    const fid = trans.on ? trans.to : S.focus;
    if (deepSel >= 0 || exoSel >= 0 || starSel >= 0 || (fid !== SIG.craft && fid !== 'earth')) closeSignal(false, true);
  }
  if (deepSel >= 0) return renderDeepInfo();
  if (exoSel >= 0) return renderExoInfo();
  if (starSel >= 0) return renderStarInfo();
  const frec = REG[trans.on ? trans.to : S.focus];
  if (frec && frec.goto) {
    if (!gotoRef) return;
    if (gotoRef.kind === 's') { starSel = gotoRef.i; return renderStarInfo(); }
    if (gotoRef.kind === 'x') { exoSel = gotoRef.i; return renderExoInfo(); }
    deepSel = gotoRef.i; return renderDeepInfo();
  }
  if (frec && frec.far) return renderFarInfo(frec);
  if (frec && frec.sat) return renderSatInfo(frec);
  const t = L();
  const id = trans.on ? trans.to : S.focus;
  const rec = REG[id], def = rec.def;
  const pane = $('#pane-info');
  pane.innerHTML = '';

  const head = el('div', 'sec');
  const hd = el('div', 'obj-head');
  const sw = el('div', 'obj-swatch');
  sw.style.setProperty('--glow', def.glow || '#' + def.color.toString(16).padStart(6, '0'));
  const swImg = el('img');
  const thumbUrl = renderModelThumb(id) || def._discURL;
  swImg.src = thumbUrl; swImg.alt = '';
  swImg.setAttribute('data-thumb-id', id);
  swImg.style.cssText = 'width:100%;height:100%;display:block;object-fit:contain';
  sw.appendChild(swImg);
  const ti = el('div', 'obj-title');
  ti.innerHTML = `<h2></h2><div class="kind"><em></em><span></span></div>`;
  ti.querySelector('h2').textContent = def.nm[S.lang];
  ti.querySelector('.kind em').style.background = def.glow || '#888';
  ti.querySelector('.kind span').textContent =
    (rec.isMoon ? `${t.kind.moon} · ${REG[rec.parent].def.nm[S.lang]}` : t.kind[def.kind]);
  hd.append(sw, ti);
  head.appendChild(hd);
  appendDesc(head, def.desc[S.lang]);
  pane.appendChild(head);

  const live = el('div', 'sec');
  live.innerHTML = `<h3>${t.secLive}</h3><dl class="readout live" id="liveOut"></dl>`;
  pane.appendChild(live);

  const phys = el('div', 'sec');
  const rows = [];
  if (def.craft) {
    rows.push([t.craftSpan, `${nf(def.span, 0)}<u>${t.metre} · ${t.rApprox}</u>`]);
    rows.push([t.launch, fmtDate(Date.parse(def.launch + 'T00:00Z'))]);
    rows.push([t.status, def.status[S.lang]]);
    if (rec.usingGltf) rows.push([t.model, t.modelNasa]);
  } else {
    rows.push([t.radius, `${nf(def.radius, def.radius < 100 ? (def.radius < 1 ? 3 : 1) : 0)}<u>${t.km}${def.rEst ? ' · ' + t.rApprox : ''}</u>`]);
    // รูปทรงที่เห็นมาจากไหน: วัดมาจริง หรือปั้นด้วยโค้ด
    if (rec.usingShape && SHAPE_SRC[def.id]) rows.push([t.shapeSrc, SHAPE_SRC[def.id].cr[S.lang]]);
    else if (rec.rockGeo) rows.push([t.shapeSrc, t.shapeMade]);
  }
  if (def.mass != null) rows.push([t.mass, fmtMass(def.mass)]);
  if (def.gravity != null) rows.push([t.grav, `${nf(def.gravity, def.gravity < 0.01 ? 5 : 2)}<u>m/s²</u>`]);
  if (def.rotH != null) rows.push([t.rot, fmtRot(def.rotH)]);
  if (def.tilt != null && !def.el) rows.push([t.tilt, `${nf(def.tilt, 2)}<u>${t.deg}</u>`]);
  if (rec.isMoon) rows.push([t.period, fmtPeriod(Math.abs(def.period))]);
  else if (def.orbitDays) rows.push([t.period, fmtPeriod(def.orbitDays)]);
  if (!rec.isMoon && def.aAU) rows.push([t.semi, `${nf(def.aAU, 3)}<u>${t.au}</u>`]);
  const escaping = def.el && def.el.e >= 1;
  // ยานที่ถูกเหวี่ยงหนีระบบไปแล้ว จุดใกล้ดวงอาทิตย์สุดเป็นแค่จุดทางเรขาคณิต ไม่มีความหมาย
  if (def.q != null && !(def.craft && escaping)) rows.push([t.peri, `${nf(def.q, 3)}<u>${t.au}</u>`]);
  if (def.ad != null) rows.push([t.apo, `${nf(def.ad, def.ad < 100 ? 3 : 1)}<u>${t.au}</u>`]);
  // ความเร็วที่เหลือเมื่อพ้นแรงดึงของดวงอาทิตย์ไปแล้ว: v∞ = √(GM/|a|)
  if (escaping) rows.push([t.vInf, `${nf(29.7847 / Math.sqrt(Math.abs(def.el.a)), 2)}<u>${t.kms}</u>`]);
  if (def.cls) rows.push([t.sbClass, (SBCLASS[def.cls] || { th: def.cls, en: def.cls })[S.lang]]);
  if (def.el && def.special !== 'l2') {
    rows.push([t.elEpoch, fmtJD(def.epoch)]);
    if (!(def.craft && escaping)) {
      const next = def.orbitDays ? nextPerihelion(def) : (def.el.tp > 2451545 + days(S.time) ? def.el.tp : null);
      if (next) rows.push([t.nextPeri, fmtJD(next)]);
      else rows.push([t.lastPeri, fmtJD(def.el.tp)]);
    }
  }
  if (def.moons !== undefined) rows.push([t.nmoons, def.moons === '—' ? '—' : nf(def.moons)]);
  if (def.temp) rows.push([t.temp, S.lang === 'th' ? def.temp : (def.tempEn || def.temp)]);
  phys.innerHTML = `<h3>${t.secPhys}</h3><dl class="readout">` +
    rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('') + `</dl>`;
  if (def.special === 'l2') {
    const n2 = el('div', 'note');
    n2.innerHTML = `<span></span><p></p>`;
    n2.querySelector('span').textContent = t.sbClass;
    n2.querySelector('p').textContent = t.l2note;
    phys.appendChild(n2);
  }
  // ยานที่ยังจุดเครื่องอยู่: บอกให้ชัดว่าวิถีตรงเฉพาะช่วงใกล้ยุคของข้อมูล
  if (def.powered) {
    const pw = el('div', 'note');
    pw.innerHTML = `<span></span><p></p>`;
    pw.querySelector('span').textContent = t.poweredTitle;
    pw.querySelector('p').textContent = t.poweredNote.replace('{d}', fmtJD(def.epoch));
    phys.appendChild(pw);
  }
  if (def.origin) {
    const note = el('div', 'note');
    note.innerHTML = `<span></span><p></p>`;
    note.querySelector('span').textContent = t.origin;
    note.querySelector('p').textContent = def.origin[S.lang];
    phys.appendChild(note);
  }
  pane.appendChild(phys);

  // สัญญาณวิทยุจากยานถึงโลก (ระยะจริง ณ เวลาที่แสดงอยู่) + เรื่องเล่าที่ผูกกับยานลำนี้
  if (def.craft) {
    const sg = el('div', 'sec');
    sg.innerHTML = `<h3>${t.sigSec}</h3>`;
    const chips = el('div', 'chips');
    const c = el('button', 'chip', '<em style="background:var(--live)"></em>');
    c.type = 'button';
    c.append(t.sigChip);
    c.addEventListener('click', () => openSignal(id));
    chips.appendChild(c);
    for (const k in STORIES) {
      if (STORIES[k].craft !== id) continue;
      const s = el('button', 'chip', '<em style="background:var(--amber)"></em>');
      s.type = 'button';
      s.append(STORIES[k].chip[S.lang]);
      s.addEventListener('click', () => openSignal(null, k));
      chips.appendChild(s);
    }
    sg.appendChild(chips);
    const d = el('p', 'desc');
    d.style.cssText = 'font-size:12px;margin-top:8px';
    d.textContent = t.sigChipNote;
    sg.appendChild(d);
    pane.appendChild(sg);
  }

  const kids = MOONS.filter(m => m.parent === id);
  if (kids.length) {
    const sec = el('div', 'sec');
    sec.innerHTML = `<h3>${t.secMoons}</h3>`;
    const chips = el('div', 'chips');
    for (const m of kids) {
      const c = el('button', 'chip', `<em style="background:#${m.color.toString(16).padStart(6, '0')}"></em>`);
      c.append(m.nm[S.lang]);
      c.addEventListener('click', () => setFocus(m.id));
      chips.appendChild(c);
    }
    sec.appendChild(chips);
    pane.appendChild(sec);
  }
  updateLive();
}

let liveT = 0;
function updateLive() {
  const rail = $('#rail'), pane = $('#pane-info');
  if (!rail || rail.classList.contains('closed') || !pane || pane.hidden) return;
  const box = $('#liveOut');
  if (!box) return;
  const t = L();
  const id = trans.on ? trans.to : S.focus;
  const rec = REG[id], def = rec.def;
  if (rec.sat) return satLive(box, rec);
  const w = rec.world, sun = worldOf('sun'), earth = worldOf('earth');
  const out = [];
  if (id !== 'sun') out.push([t.dSun, fmtKm(dist(w, sun))]);
  if (rec.isMoon) out.push([t.dParent, fmtKm(dist(w, worldOf(rec.parent)))]);
  if (id !== 'earth') {
    const de = dist(w, earth);
    out.push([t.dEarth, fmtKm(de)]);
    out.push([t.light, fmtLight(de)]);
    if (def.craft) out.push([t.lightRT, fmtLight(de * 2)]);
  } else {
    out.push([t.light, `${nf(dist(w, sun) / 299792.458 / 60, 2)}<u>${t.min} ${S.lang === 'th' ? 'จากดวงอาทิตย์' : 'from Sun'}</u>`]);
  }
  if (id !== 'sun') {                        // ความเร็วในวงโคจร: หาจากผลต่างตำแหน่ง 120 วินาที
    const a = V(), b = V();
    if (rec.isMoon) {
      const m = def;
      if (m.ecl) { lunarPos(S.time, a); lunarPos(S.time + 120000, b); }
      else { satellitePos(m, S.time, a); satellitePos(m, S.time + 120000, b); }
    } else if (def.craft) {
      craftPos(def, S.time, a); craftPos(def, S.time + 120000, b);
    } else if (def.el) {
      // วัตถุจิ๋วไม่มีอยู่ใน ELEMENTS (ตารางของดาวเคราะห์เท่านั้น) ต้องคิดจากองค์ประกอบวงโคจรของตัวเอง
      smallPos(def, S.time, a); smallPos(def, S.time + 120000, b);
    } else {
      planetPos(id, S.time, a); planetPos(id, S.time + 120000, b);
    }
    // วัตถุวงโคจรไฮเพอร์โบลาไม่ได้ “โคจร” รอบดวงอาทิตย์ จึงเรียกแค่ความเร็ว
    const vLabel = (def.el && def.el.e >= 1) ? t.speedNow : t.speed;
    out.push([vLabel, `${nf(dist(a, b) / 120, 2)}<u>${t.kms}</u>`]);
  }
  const html = out.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  if (html !== box._lastHtml) { box.innerHTML = html; box._lastHtml = html; }
}

/* ── เครื่องมือ ────────────────────────────────────────────────────── */
function renderTools() {
  const t = L(), pane = $('#pane-tools');
  pane.innerHTML = '';

  // เรื่องเล่า: เปิดแล้วนาฬิกากระโดดไปวันเวลาของเรื่อง แสดงการ์ดในแท็บข้อมูล
  const sto = el('div', 'sec');
  sto.innerHTML = `<h3>${t.sigStories}</h3>`;
  const stc = el('div', 'chips');
  for (const k in STORIES) {
    const b = el('button', 'chip', '<em style="background:var(--amber)"></em>');
    b.type = 'button';
    b.append(STORIES[k].title[S.lang]);
    b.addEventListener('click', () => openSignal(null, k));
    stc.appendChild(b);
  }
  sto.appendChild(stc);
  const stn = el('p', 'desc');
  stn.style.cssText = 'font-size:12px;margin-top:8px';
  stn.textContent = t.sigStoriesNote;
  sto.appendChild(stn);
  pane.appendChild(sto);

  const cmp = el('div', 'sec');
  cmp.innerHTML = `<h3>${t.tCompare}</h3><div class="cmp" id="cmpBox"></div><dl class="readout" id="cmpOut"></dl>`;
  pane.appendChild(cmp);

  const ms = el('div', 'sec');
  ms.innerHTML = `<h3>${t.tMeasure}</h3>
    <div class="seg" style="margin-bottom:8px">
      <select id="mA" style="flex:1;height:30px;background:#0c121c;border:0;color:var(--ink);font-size:12px;padding:0 8px"></select>
      <select id="mB" style="flex:1;height:30px;background:#0c121c;border:0;color:var(--ink);font-size:12px;padding:0 8px"></select>
    </div>
    <dl class="readout live" id="mOut"></dl>`;
  pane.appendChild(ms);

  for (const sel of ['#mA', '#mB']) {
    const s = $(sel);
    for (const id of ORDER) {
      if (REG[id].far) continue;                 // วัดระยะเฉพาะในระบบสุริยะ
      const o = el('option'); o.value = id; o.textContent = REG[id].def.nm[S.lang];
      s.appendChild(o);
    }
    s.value = sel === '#mA' ? S.measureA : S.measureB;
    s.addEventListener('change', () => {
      S.measureA = $('#mA').value; S.measureB = $('#mB').value; updateTools();
    });
  }
  updateTools();
}

function updateTools() {
  const t = L(), box = $('#cmpBox');
  if (!box) return;
  const id = trans.on ? trans.to : S.focus;
  const a0 = REG[id].def, b = REG[id === 'earth' ? 'sun' : 'earth'].def;
  // หลุมดำเทียบขนาดขอบฟ้าเหตุการณ์ · ซากซูเปอร์โนวาเทียบครึ่งหนึ่งของความกว้าง
  const a = a0.far ? Object.assign({}, a0, { radius: a0.t === 'bh' ? a0.rs : a0.size * LY / 2 }) : a0;
  const big = Math.max(a.radius, b.radius), MAXPX = 86;
  box.innerHTML = '';
  for (const d of [a, b]) {
    const px = Math.max(1.5, (d.radius / big) * MAXPX);
    const f = el('figure');
    const disc = el('div', 'disc');
    disc.style.cssText = `width:${px}px;height:${px}px;background-image:url(${d._discURL});background-size:cover`;
    const cap = el('figcaption');
    cap.innerHTML = `<b></b>${nf(d.radius, 0)} ${t.km}`;
    cap.querySelector('b').textContent = d.nm[S.lang];
    f.append(disc, cap);
    box.appendChild(f);
  }
  const ratio = a.radius / b.radius;
  $('#cmpOut').innerHTML =
    `<dt>${a.nm[S.lang]} ${t.cmpWith} ${b.nm[S.lang]}</dt><dd>${nf(ratio, ratio < 10 ? 2 : 1)} ×</dd>` +
    `<dt>${S.lang === 'th' ? 'ปริมาตรโดยประมาณ' : 'Volume ratio'}</dt><dd>${nf(Math.pow(ratio, 3), 2)} ×</dd>`;

  const A = worldOf(S.measureA), B = worldOf(S.measureB);
  const dkm = dist(A, B);
  $('#mOut').innerHTML =
    `<dt>${t.sep}</dt><dd>${fmtKm(dkm)}</dd>` +
    `<dt>${S.lang === 'th' ? 'เป็นกิโลเมตร' : 'In kilometres'}</dt><dd>${nf(dkm, 0)}<u>${t.km}</u></dd>` +
    `<dt>${t.lightTime}</dt><dd>${fmtLight(dkm)}</dd>`;
}

/* ── มุมมอง ────────────────────────────────────────────────────────── */
function renderView() {
  const t = L(), pane = $('#pane-view');
  pane.innerHTML = '';

  const lad = el('div', 'sec');
  lad.innerHTML = `<h3>${t.vScale}</h3><div class="ladder" id="ladder"></div>
    <p class="desc" style="font-size:12px">${t.ladderNote}</p>`;
  const lbox = lad.querySelector('#ladder');
  t.ladder.forEach((name, k) => {
    const b = el('button', 'rung');
    b.innerHTML = `<i></i><span></span><small class="num"></small>`;
    b.querySelector('span').textContent = name;
    b.querySelector('small').textContent = fmtSpan(ladderDist(k));
    b.addEventListener('click', () => gotoScale(k));
    lbox.appendChild(b);
  });
  pane.appendChild(lad);

  const cam = el('div', 'sec');
  cam.innerHTML = `<h3>${t.vCam}</h3><div class="seg" id="camSeg">
    <button data-c="near" class="on">${t.camNear}</button>
    <button data-c="top">${t.camTop}</button>
    <button data-c="edge">${t.camEdge}</button></div>`;
  pane.appendChild(cam);
  const camSeg = cam.querySelector('#camSeg');
  camSeg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    camSeg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    syncSegPill(camSeg);
    camPreset(b.dataset.c);
  }));
  attachSegPill(camSeg);

  const toggles = [
    ['orbits', t.vOrbits], ['labels', t.vLabels], ['moons', t.vMoons],
    ['belt', t.vBelt], ['kuiper', t.vKuiper], ['oort', t.vOort], ['helio', t.vHelio],
    ['shadows', t.vShadows], ['craft', t.vCraft], ['sats', t.vSats], ['starlink', t.vStarlink], ['asteroids', t.vAsteroids], ['comets', t.vComets], ['dwarfs', t.vDwarfs],
    ['stars', t.vStars], ['figures', t.vFigures], ['exo', t.vExo], ['galaxy', t.vGalaxy], ['ism', t.vIsm], ['darkmatter', t.vDark], ['deep', t.vDeep], ['cosmic', t.vCosmic], ['cmb', t.vCmb], ['grid', t.vGrid], ['trails', t.vTrails]
  ];
  const show = el('div', 'sec');
  show.innerHTML = `<h3>${t.vShow}</h3>`;
  const rows = el('div', 'rows');
  for (const [key, label] of toggles) {
    const r = el('div', 'row');
    const lb = el('label', null, label);
    const sw = el('button', 'sw' + (S[key] ? ' on' : ''));
    sw.setAttribute('aria-pressed', String(!!S[key]));
    const flip = () => {
      S[key] = !S[key];
      sw.classList.toggle('on', S[key]);
      sw.setAttribute('aria-pressed', String(S[key]));
      if (key === 'orbits') $('#tglOrb').classList.toggle('on', S.orbits);
      if (key === 'labels') $('#tglLbl').classList.toggle('on', S.labels);
      if (key === 'trails' && !S.trails) clearTrails();
      if (key === 'sats' && S.sats) satEnsure();
      if (key === 'starlink' && S.starlink) starlinkEnsure();
    };
    lb.addEventListener('click', flip);
    sw.addEventListener('click', flip);
    r.append(lb, sw);
    rows.appendChild(r);
  }
  show.appendChild(rows);
  const sn = el('p', 'desc');
  sn.style.fontSize = '12px';
  sn.textContent = t.smallNote;
  show.appendChild(sn);
  const cn = el('p', 'desc');
  cn.style.fontSize = '11.5px';
  cn.textContent = t.consNote;
  show.appendChild(cn);
  const gn = el('p', 'desc');
  gn.style.fontSize = '11.5px';
  gn.textContent = t.galNote;
  show.appendChild(gn);
  const hn = el('p', 'desc');
  hn.style.fontSize = '11.5px';
  hn.textContent = t.helioNote;
  show.appendChild(hn);
  const satn = el('p', 'desc');
  satn.style.fontSize = '11.5px';
  satn.textContent = t.satNote.replace('{n}', nf(SAT_LIST.length));
  show.appendChild(satn);
  pane.appendChild(show);

  const size = el('div', 'sec');
  size.innerHTML = `<h3>${t.vSize}</h3><div class="seg" id="szSeg">
      <button data-e="0" class="${S.enlarge ? '' : 'on'}">${t.sizeReal}</button>
      <button data-e="1" class="${S.enlarge ? 'on' : ''}">${t.sizeBig}</button></div>
    <p class="desc" style="font-size:12.5px">${t.sizeNote}</p>`;
  pane.appendChild(size);
  const szSeg = size.querySelector('#szSeg');
  szSeg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    S.enlarge = b.dataset.e === '1';
    szSeg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    syncSegPill(szSeg);
    camState.dist = Math.max(camState.dist, focusRadius(S.focus) * 1.3);
  }));
  attachSegPill(szSeg);
}

function camPreset(kind) {
  const bh = kerrBh(trans.on ? trans.to : S.focus);
  if (kind === 'near') gotoScale(1);
  else if (kind === 'top') {
    if (lessMotion()) camState.el = 1.45;
    else camMoveTo(camState.dist, camState.az, 1.45);
  }
  else if (kind === 'earth' && bh) {
    // มุมจากโลก: กล้องอยู่ฝั่งเดียวกับโลก เห็นจานเกือบตรงหน้าแบบภาพของ EHT
    syncCamBasis();
    setCamDir(-bh._world.x, -bh._world.y, -bh._world.z, true);
  }
  else {
    const goalEl = bh ? BH_SIDE_EL : 0.05;             // หลุมดำ: เงยจากระนาบจานนิดหน่อย จะเห็นจานด้านหลังม้วนข้ามหัว
    if (lessMotion()) camState.el = goalEl;
    else camMoveTo(camState.dist, camState.az, goalEl);
  }
}

/* ── แท็บ “ท้องฟ้า”: มองจากจุดที่ยืนอยู่บนโลก + ปฏิทินเหตุการณ์ ────────── */
const SKY_PLACES = [
  { id:'bkk',    lat:13.7563, lon:100.5018, nm:{th:'กรุงเทพมหานคร', en:'Bangkok'} },
  { id:'cnx',    lat:18.7883, lon:98.9853,  nm:{th:'เชียงใหม่', en:'Chiang Mai'} },
  { id:'kkc',    lat:16.4419, lon:102.8360, nm:{th:'ขอนแก่น', en:'Khon Kaen'} },
  { id:'ubon',   lat:15.2448, lon:104.8473, nm:{th:'อุบลราชธานี', en:'Ubon Ratchathani'} },
  { id:'korat',  lat:14.9799, lon:102.0978, nm:{th:'นครราชสีมา', en:'Nakhon Ratchasima'} },
  { id:'hky',    lat:7.0086,  lon:100.4747, nm:{th:'หาดใหญ่', en:'Hat Yai'} },
  { id:'hkt',    lat:7.8804,  lon:98.3923,  nm:{th:'ภูเก็ต', en:'Phuket'} }
];
const SKY_BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const skyState = { lat: 13.7563, lon: 100.5018, place: 'bkk', events: null, evFrom: 0, evBusy: false };

function compass8(azDeg) {
  const k = Math.round(norm360(azDeg) / 45) % 8;
  return L().compass[k];
}

/* วงกลมท้องฟ้าทั้งใบ: กลางวง = เหนือหัว ขอบวง = ขอบฟ้า เหนืออยู่บน */
function domeSVG(rows) {
  const R = 86, C = 96;
  const pt = (alt, az) => {
    const r = (90 - alt) / 90 * R;
    return [C + r * Math.sin(az * DEG), C - r * Math.cos(az * DEG)];
  };
  let s = `<svg class="dome" viewBox="0 0 192 192" role="img">`;
  s += `<circle cx="${C}" cy="${C}" r="${R}" class="d-edge"/>`;
  s += `<circle cx="${C}" cy="${C}" r="${R * 2 / 3}" class="d-ring"/>`;
  s += `<circle cx="${C}" cy="${C}" r="${R / 3}" class="d-ring"/>`;
  s += `<line x1="${C - R}" y1="${C}" x2="${C + R}" y2="${C}" class="d-ring"/>`;
  s += `<line x1="${C}" y1="${C - R}" x2="${C}" y2="${C + R}" class="d-ring"/>`;
  const cd = L().cardinal;
  s += `<text x="${C}" y="${C - R - 4}" class="d-card" text-anchor="middle">${cd[0]}</text>`;
  s += `<text x="${C + R + 4}" y="${C + 4}" class="d-card" text-anchor="start">${cd[1]}</text>`;
  s += `<text x="${C}" y="${C + R + 12}" class="d-card" text-anchor="middle">${cd[2]}</text>`;
  s += `<text x="${C - R - 4}" y="${C + 4}" class="d-card" text-anchor="end">${cd[3]}</text>`;
  for (const r of rows) {
    if (r.alt <= 0) continue;
    const [x, y] = pt(r.alt, r.az);
    const rad = r.id === 'sun' ? 7 : r.id === 'moon' ? 6 : 3.4;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}" fill="${r.col}" opacity="${r.dim ? 0.55 : 1}"/>`;
    s += `<text x="${x.toFixed(1)}" y="${(y - rad - 3).toFixed(1)}" class="d-lbl" text-anchor="middle" fill="${r.col}">${r.nm}</text>`;
  }
  s += `</svg>`;
  return s;
}

function skyRows() {
  const t = L(), rows = [], p = V(), o = {};
  const ids = SKY_BODIES.slice();
  const focus = trans.on ? trans.to : S.focus;
  if (REG[focus] && ids.indexOf(focus) < 0 && focus !== 'earth') ids.push(focus);
  for (const id of ids) {
    const rec = REG[id];
    if (!rec) continue;
    p.x = rec.world.x; p.y = rec.world.y; p.z = rec.world.z;
    horizonOf(p, S.time, skyState.lat, skyState.lon, o);
    rows.push({
      id, nm: rec.def.nm[S.lang], col: '#' + rec.def.color.toString(16).padStart(6, '0'),
      alt: o.alt, az: o.az, dim: o.alt < 10
    });
  }
  return rows;
}

function renderSky() {
  const t = L(), pane = $('#pane-sky');
  pane.innerHTML = '';

  const where = el('div', 'sec');
  where.innerHTML = `<h3>${t.skyWhere}</h3>
    <div class="seg" style="margin-bottom:8px">
      <select id="skyPlace" style="flex:1;height:30px;background:#0c121c;border:0;color:var(--ink);font-size:12px;padding:0 8px"></select>
      <button id="skyGeo" style="flex:none;padding:0 12px;height:30px;background:rgba(255,255,255,.04);font-size:11px">${t.skyHere}</button>
    </div>
    <p class="desc" id="skyCoord" style="font-size:12px;margin-top:0"></p>`;
  pane.appendChild(where);
  const sel = where.querySelector('#skyPlace');
  for (const pl of SKY_PLACES) {
    const op = el('option');
    op.value = pl.id; op.textContent = pl.nm[S.lang];
    sel.appendChild(op);
  }
  if (skyState.place === 'me') {
    const op = el('option');
    op.value = 'me'; op.textContent = t.skyMine;
    sel.appendChild(op);
  }
  sel.value = skyState.place;
  sel.addEventListener('change', () => {
    const pl = SKY_PLACES.find(x => x.id === sel.value);
    if (pl) { skyState.place = pl.id; skyState.lat = pl.lat; skyState.lon = pl.lon; updateSky(); }
  });
  where.querySelector('#skyGeo').addEventListener('click', () => {
    if (!navigator.geolocation) { toast(t.skyNoGeo); return; }
    navigator.geolocation.getCurrentPosition(pos => {
      skyState.lat = pos.coords.latitude;
      skyState.lon = pos.coords.longitude;
      skyState.place = 'me';
      renderSky();
    }, () => toast(t.skyNoGeo), { timeout: 8000 });
  });

  const now = el('div', 'sec');
  now.innerHTML = `<h3>${t.skyNow}</h3><div id="skyDome"></div><dl class="readout live" id="skyList"></dl>
    <p class="desc" style="font-size:11.5px">${t.skyDomeNote}</p>`;
  pane.appendChild(now);

  const sm = el('div', 'sec');
  sm.innerHTML = `<h3>${t.skySunMoon}</h3><dl class="readout" id="skySM"></dl>`;
  pane.appendChild(sm);

  const evs = el('div', 'sec');
  evs.innerHTML = `<h3>${t.skyEvents}</h3><div id="skyEvents"><p class="desc">${t.skyCalc}</p></div>
    <p class="desc" style="font-size:11.5px">${t.skyEventNote}</p>`;
  pane.appendChild(evs);

  updateSky();
  // คำนวณปฏิทินหลังจากวาดหน้าเสร็จ จะได้ไม่ค้างตอนกดแท็บ
  setTimeout(() => renderEvents(), 30);
}

function updateSky() {
  const t = L();
  if (!$('#skyList')) return;
  $('#skyCoord').textContent =
    `${Math.abs(skyState.lat).toFixed(2)}° ${skyState.lat >= 0 ? t.latN : t.latS} · ` +
    `${Math.abs(skyState.lon).toFixed(2)}° ${skyState.lon >= 0 ? t.lonE : t.lonW}`;

  const rows = skyRows();
  $('#skyDome').innerHTML = domeSVG(rows);
  const sunAlt = rows[0].alt;
  const dark = sunAlt < -6;
  $('#skyList').innerHTML = rows.map(r => {
    const up = r.alt > 0;
    const good = up && dark && r.id !== 'sun';
    const mark = good ? ` <em class="up"></em>` : '';
    return `<dt${up ? '' : ' style="opacity:.45"'}>${r.nm}${mark}</dt>` +
      `<dd${up ? '' : ' style="opacity:.45;color:var(--muted)"'}>` +
      (up ? `${nf(r.alt, 0)}°<u>${compass8(r.az)} ${nf(r.az, 0)}°</u>` : `<u>${t.belowHorizon}</u>`) + `</dd>`;
  }).join('');

  // ดวงอาทิตย์ขึ้น–ตก และเฟสดวงจันทร์
  const key = Math.floor(S.time / 86400000) + '|' + skyState.lat.toFixed(3) + '|' + skyState.lon.toFixed(3);
  if (skyState.rsKey !== key) {
    const dayStart = S.time - 14 * 3600000;
    skyState.rsKey = key;
    skyState.su = riseSet('sun', dayStart, skyState.lat, skyState.lon, -0.833);
    skyState.mo = riseSet('moon', dayStart, skyState.lat, skyState.lon, -0.833);
  }
  const su = skyState.su, mo = skyState.mo;
  if (Math.abs(S.time - skyState.evFrom) > 30 * 86400000 &&
      performance.now() - (skyState.lastScan || 0) > 4000) renderEvents();

  const mi = moonIllum(S.time);
  const hm = ms => ms ? fmtClock(ms) : '—';
  const dur = (a, b) => (a && b) ? nf(Math.abs(b - a) / 3600000, 2) + '<u>' + t.hr + '</u>' : '—';
  $('#skySM').innerHTML =
    `<dt>${t.sunRise}</dt><dd>${hm(su.rise)}</dd>` +
    `<dt>${t.sunSet}</dt><dd>${hm(su.set)}</dd>` +
    `<dt>${t.dayLen}</dt><dd>${dur(su.rise, su.set)}</dd>` +
    `<dt>${t.moonRise}</dt><dd>${hm(mo.rise)}</dd>` +
    `<dt>${t.moonSet}</dt><dd>${hm(mo.set)}</dd>` +
    `<dt>${t.moonPhase}</dt><dd>${nf(mi.frac * 100, 0)}%<u>${mi.waxing ? t.waxing : t.waning}</u></dd>` +
    `<dt>${t.skyTwilight}</dt><dd>${sunAlt > -0.833 ? t.isDay : sunAlt > -18 ? t.isTwilight : t.isNight}</dd>`;
}

/* เวลาเฉพาะชั่วโมง:นาที ตามเขตเวลาที่คอนโซลกำลังใช้ */
function fmtClock(ms) {
  const d = new Date(ms), p = n => String(n).padStart(2, '0');
  return S.tzMode === 'utc'
    ? `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`
    : `${p(d.getHours())}:${p(d.getMinutes())}`;
}

const EV_ICON = {
  newMoon: '●', fullMoon: '○', eclipseSun: '◉', eclipseMoon: '◐',
  opposition: '◆', elongation: '◇', conjunction: '⊕', meteor: '✦', perihelion: '☄'
};

function eventText(e) {
  const t = L(), nm = id => (REG[id] ? REG[id].def.nm[S.lang] : id);
  switch (e.type) {
    case 'newMoon': return [t.evNewMoon, ''];
    case 'fullMoon': return [t.evFullMoon, ''];
    case 'eclipseSun': return [t.evEclipseSun, t.evBeta + ' ' + nf(e.beta, 2) + '°'];
    case 'eclipseMoon': return [t.evEclipseMoon, t.evBeta + ' ' + nf(e.beta, 2) + '°'];
    case 'opposition': return [nm(e.body) + ' ' + t.evOpposition, t.evOppNote];
    case 'elongation': return [nm(e.body) + ' ' + t.evElongation,
      nf(e.val, 1) + '° · ' + (e.evening ? t.evEvening : t.evMorning)];
    case 'conjunction': return [nm(e.body) + ' + ' + nm(e.body2), t.evSeparation + ' ' + nf(e.val, 2) + '°'];
    case 'meteor': return [t.evMeteor + ' ' + e.shower.nm[S.lang],
      '~' + e.shower.zhr + t.evPerHour + ' · ' + t.evFrom + ' ' + e.shower.parent[S.lang]];
    case 'perihelion': return [nm(e.body) + ' ' + t.evPerihelion, ''];
  }
  return ['', ''];
}

function renderEvents() {
  const box = $('#skyEvents');
  if (!box) return;
  const t = L();
  if (!skyState.events || Math.abs(S.time - skyState.evFrom) > 30 * 86400000) {
    skyState.evFrom = S.time;
    skyState.lastScan = performance.now();
    skyState.events = scanEvents(S.time, 400);
  }
  const p = V(), o = {};
  box.innerHTML = '';
  const list = el('div', 'events');
  for (const e of skyState.events.slice(0, 26)) {
    const [title, sub] = eventText(e);
    const row = el('button', 'ev');
    let vis = '';
    if (e.type === 'eclipseMoon' || e.type === 'eclipseSun') {
      const id = e.type === 'eclipseSun' ? 'sun' : 'moon';
      bodyAt(id, e.t, p);
      horizonOf(p, e.t, skyState.lat, skyState.lon, o);
      vis = o.alt > 0 ? t.evAboveHere : t.evBelowHere;
    }
    row.innerHTML = `<i>${EV_ICON[e.type] || '·'}</i><span class="when"></span><span class="what"><b></b><small></small></span>`;
    row.querySelector('.when').textContent = fmtDate(e.t) + ' ' + fmtClock(e.t);
    row.querySelector('b').textContent = title;
    row.querySelector('small').textContent = [sub, vis].filter(Boolean).join(' · ');
    row.addEventListener('click', () => {
      S.time = e.t; S.live = false; S.playing = false;
      if (e.body && REG[e.body]) setFocus(e.body);
      else if (e.type !== 'meteor') setFocus('earth');
      clearTrails();
      syncConsole();
      updateSky();
    });
    list.appendChild(row);
  }
  box.appendChild(list);
}

/* ── คอนโซลเวลา ────────────────────────────────────────────────────── */
const PLAY_ICON = '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 16 16"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg>';

/* แถบเวลาแบบ HUD: "โดม" โค้งคร่อมตัวเลขอัตราเวลา ลูกแก้ววิ่งบนช่วงบนของโดม (ค่า −9…+9 ของ #scrub)
   โดม = ซูเปอร์อิลลิปส์ (n = 2.3 ไหล่อิ่มกว่าครึ่งวงรีนิดหน่อย) ยอดอยู่เหนือตัวเลขอัตรา ขาลงมาจบกลางแถวล่าง
   ตรงรอยต่อคอลัมน์ข้าง (--tc-side) กับคอลัมน์กลาง · เก็บเป็นจุด 160 จุด + ความยาวสะสม (TC.P)
   ช่วงที่ลูกแก้ววิ่ง = จากยอดลงไปถึงระดับบนของตัวหนังสือแถวบน (ไม่ทับตัวเลข) แบ่ง 18 ขั้นเท่ากันตามความยาวเส้น
   ลูกแก้ว/ดาวหางเดินตามเส้นด้วย CSS offset-path → เปลี่ยนค่าแล้วไหลไปตามโค้ง ไม่ตัดตรงกลางโดม
   ลาก = มุมของตัวชี้รอบจุดกลางฐานโดม (ปรับสเกลด้วยกว้าง a / สูง b) → ขั้นที่มุมใกล้ที่สุด (TC.ang) */
const TC = { w: 0, h: 0, k: 28, v: null, st: '', spd: '', P: null, cx: 0, fy: 0, a: 1, b: 1, s0: 0, sr: 1, ang: [] };
const TC_OFFSET = !!(window.CSS && CSS.supports && CSS.supports('offset-path', 'path("M0 0L1 1")'));
function tcAt(s) {                        // จุดบนโดมที่ระยะ s (ตามความยาวเส้น) + เส้นตั้งฉากชี้ออกนอกโดม
  const P = TC.P;
  let lo = 0, hi = P.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s < s) lo = m; else hi = m; }
  const A = P[lo], B = P[hi], f = Math.max(0, Math.min(1, (s - A.s) / ((B.s - A.s) || 1)));
  const tx = B.x - A.x, ty = B.y - A.y, l = Math.hypot(tx, ty) || 1;
  return { x: A.x + tx * f, y: A.y + ty * f, nx: ty / l, ny: -tx / l };
}
function tcPath(s0, s1) {                 // ส่วนของโดมจากระยะ s0 ถึง s1 เป็นสตริง path
  const f = p => p.x.toFixed(1) + ' ' + p.y.toFixed(1);
  let d = 'M' + f(tcAt(s0));
  for (const q of TC.P) if (q.s > s0 && q.s < s1) d += 'L' + f(q);
  return d + 'L' + f(tcAt(s1));
}
function layoutTimeArc() {
  const box = $('.tc-arc'), knob = $('#tcKnob'), head = $('.tc-head'), foot = $('.tc-foot');
  if (!box || !knob || !head || !foot) return;
  const w = box.clientWidth, h = box.clientHeight, k = knob.offsetWidth || 28;
  if (!w || (w === TC.w && h === TC.h && k === TC.k)) return;
  TC.w = w; TC.h = h; TC.k = k;
  const hs = getComputedStyle(head);
  const side = parseFloat(hs.getPropertyValue('--tc-side')) || 118;
  const top = k / 2 + 2;                                   // ยอดโดม = ศูนย์กลางลูกแก้วตอนเวลาจริง
  const cx = w / 2, fy = foot.offsetTop + foot.offsetHeight / 2;
  const a = Math.max(60, cx - side + 2), b = Math.max(24, fy - top);
  Object.assign(TC, { cx, fy, a, b });
  const N = 160, n = 2.3, P = [];
  for (let i = 0, s = 0; i <= N; i++) {
    const t = -Math.PI / 2 + Math.PI * i / N, st = Math.sin(t);
    const x = cx + a * Math.sign(st) * Math.pow(Math.abs(st), 2 / n);
    const y = fy - b * Math.pow(Math.max(0, Math.cos(t)), 2 / n);
    if (i) s += Math.hypot(x - P[i - 1].x, y - P[i - 1].y);
    P.push({ x, y, s });
  }
  TC.P = P;
  const S = P[N].s, mid = S / 2;
  // ช่วงลูกแก้ว: จากยอดลงมาถึงขอบบนของแถวตัวหนังสือ (+4 px)
  const yLim = head.offsetTop + parseFloat(hs.paddingTop) + 4;
  let i = 0;
  while (i < N / 2 && P[i].y > yLim) i++;
  const sr = Math.max(60, mid - P[i].s);
  TC.s0 = mid - sr; TC.sr = sr;
  const full = tcPath(0, S), range = tcPath(mid - sr, mid + sr);
  const svg = $('#tcSvg');
  svg.querySelector('.tc-halo').setAttribute('d', full);
  svg.querySelector('.tc-track').setAttribute('d', full);
  svg.querySelector('.tc-fill').setAttribute('d', range);
  svg.querySelector('.tc-hit').setAttribute('d', tcPath(Math.max(0, mid - sr - 16), Math.min(S, mid + sr + 16)));
  for (const g of svg.querySelectorAll('linearGradient')) { g.setAttribute('y1', (top - 12).toFixed(1)); g.setAttribute('y2', fy.toFixed(1)); }
  // ขีดบอกระดับความเร็ว 19 ขีด ชี้ออกนอกโดม: กลาง (เวลาจริง) ยาวสุด · ทุก 3 ขั้นยาวกลาง
  let s = '';
  TC.ang = [];
  for (let v = -9; v <= 9; v++) {
    const p = tcAt(mid + v / 9 * sr), r0 = k / 2 - 9, r1 = r0 + (v ? (v % 3 ? 3.5 : 5.5) : 8);
    s += `<line data-v="${v}" x1="${(p.x + p.nx * r0).toFixed(1)}" y1="${(p.y + p.ny * r0).toFixed(1)}" ` +
         `x2="${(p.x + p.nx * r1).toFixed(1)}" y2="${(p.y + p.ny * r1).toFixed(1)}"${v ? '' : ' class="mid"'}/>`;
    TC.ang.push(Math.atan2((p.x - cx) / a, (fy - p.y) / b));
  }
  svg.querySelector('.tc-ticks').innerHTML = s;
  if (TC_OFFSET) {
    knob.style.offsetPath = `path('${range}')`;
    $('.tc-comet').style.offsetPath = `path('${full}')`;
  }
  TC.v = null;                            // ขนาดเปลี่ยน → วางลูกแก้วใหม่
  placeTimeKnob();
}
function placeTimeKnob() {
  const v = S.sign * S.rateIdx;
  if (v === TC.v || !TC.P) return;
  TC.v = v;
  const knob = $('#tcKnob'), f = (v + 9) / 18;
  if (TC_OFFSET) knob.style.offsetDistance = (f * 100).toFixed(3) + '%';
  else {
    const p = tcAt(TC.s0 + f * 2 * TC.sr);
    knob.style.transform = `translate(${(p.x - TC.k / 2).toFixed(1)}px,${(p.y - TC.k / 2).toFixed(1)}px)`;
  }
  // เส้นพลังงานจากยอดโดม (เวลาจริง) ถึงลูกแก้ว = ทิศและขนาดของความเร็ว (pathLength 1800 → ขั้นละ 100)
  const fill = $('#tcSvg .tc-fill'), L = Math.abs(v) * 100;
  fill.style.strokeDasharray = `${L} 99999`;
  fill.style.strokeDashoffset = String(-(v < 0 ? 900 - L : 900));
  fill.style.opacity = v ? '1' : '0';
  for (const c of $('#tcSvg .tc-ticks').children) {
    const cv = +c.dataset.v;
    c.classList.toggle('on', v !== 0 && cv * v > 0 && Math.abs(cv) <= Math.abs(v));
  }
}
function tcPick(e) {                      // ตำแหน่งตัวชี้ → ขั้นความเร็ว −9…+9
  if (!TC.P || !TC.ang.length) return;
  const r = $('.tc-arc').getBoundingClientRect();
  const ang = Math.atan2((e.clientX - r.left - TC.cx) / TC.a, (TC.fy - (e.clientY - r.top)) / TC.b);
  let best = 0, bd = Infinity;
  TC.ang.forEach((g, j) => { const d = Math.abs(g - ang); if (d < bd) { bd = d; best = j - 9; } });
  if (best !== S.sign * S.rateIdx) setRate(best);
}

/* เส้นแสงโค้งบางบนหัวแผงซ้าย (จอคอม) — พิกัดของแผงเอง (0,0 = มุมซ้ายบนของ #rail)
   กระชับพอดีกับขอบบนของแผง ไม่ยื่นล้ำเข้าฉาก 3 มิติ · สีตามสถานะเวลา (--hud-rgb) */
const RG = { w: 0, h: 0 };
function layoutRailGlow() {
  const rail = $('#rail'), svg = $('#railGlow');
  if (!rail || !svg || innerWidth <= 900) return;
  const W = rail.offsetWidth, H = rail.offsetHeight;
  if (!W || !H || (W === RG.w && H === RG.h)) return;
  RG.w = W; RG.h = H;
  const f = n => n.toFixed(1);
  const y0 = Math.min(88, H * 0.16);
  const top = `M-4 ${f(y0)}C-5 ${f(y0 * 0.25)} 4 -4 26 -5Q${f(W * 0.5)} -10 ${f(W - 18)} -4C${f(W - 8)} -3.5 ${f(W - 2)} -1 ${f(W - 1)} 2`;
  for (const id of ['rgHaloTop', 'rgLineTop']) $('#' + id).setAttribute('d', top);
  const gt = $('#rgTop');
  gt.setAttribute('y1', f(y0)); gt.setAttribute('x2', f(W));
  if (TC_OFFSET) $('#railComet').style.offsetPath = `path('${top}')`;
}

const TZ_IANA = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
function getTzDisplay(d, lang) {
  const tzId = TZ_IANA;
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const hrs = Math.floor(Math.abs(off) / 60);
  const mins = Math.abs(off) % 60;
  const gmt = `GMT${sign}${hrs}${mins ? ':' + String(mins).padStart(2, '0') : ''}`;

  if (tzId === 'Asia/Bangkok' || (sign === '+' && hrs === 7 && mins === 0)) {
    return lang === 'th' ? 'เวลาไทย' : 'Thai Time';
  }
  if (tzId.startsWith('Europe/')) {
    return lang === 'th' ? `เวลายุโรป (${gmt})` : `Europe (${gmt})`;
  }
  if (tzId.startsWith('America/')) {
    return lang === 'th' ? `อเมริกา (${gmt})` : `US (${gmt})`;
  }
  if (tzId.startsWith('Asia/Tokyo')) {
    return lang === 'th' ? 'เวลาญี่ปุ่น (JST)' : 'Japan (JST)';
  }
  return gmt;
}

function fmtDate(ms) {
  const d = new Date(ms);
  if (S.tzMode === 'utc') {
    const M = MONTHS[S.lang][d.getUTCMonth()];
    return `${d.getUTCDate()} ${M} ${d.getUTCFullYear()}`;
  }
  const M = MONTHS[S.lang][d.getMonth()];
  return `${d.getDate()} ${M} ${d.getFullYear()}`;
}

function fmtTime(ms) {
  const d = new Date(ms);
  const p = n => String(n).padStart(2, '0');
  if (S.tzMode === 'utc') {
    return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} <span class="tz-tag">UTC</span>`;
  }
  const tz = getTzDisplay(d, S.lang);
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} <span class="tz-tag">${tz}</span>`;
}

/* ── แถบมาตราส่วน |←— 10 ปีแสง —→| (มุมขวาล่าง) ───────────────────────
   กล้องมุมมองแนวตั้ง 48° → ณ ระยะของวัตถุที่เจาะจง (camState.dist กม.) จอสูง innerHeight พิกเซล = 2·tan(24°)·dist กม.
   เลือกเลขกลม 1–2–5 × 10ⁿ ที่ยาวไม่เกิน 150 พิกเซล (มือถือ 96) แล้วเลือกหน่วยตามขนาด
   ม. → กม. → ล้าน กม. → AU → ปีแสง → ล้านปีแสง → พันล้านปีแสง · เรียกทุกเฟรม แต่เขียน DOM เฉพาะตอนค่าเปลี่ยน */
const SB = { w: -1, txt: '', svg: null, path: null, val: null };
function updateScaleBar() {
  if (!camera || !(camState.dist > 0)) return;
  if (!SB.svg) { SB.svg = $('#sbSvg'); SB.path = $('#sbPath'); SB.val = $('#sbVal'); }
  const t = L(), th = S.lang === 'th';
  const kmPx = 2 * Math.tan(camera.fov * DEG / 2) * camState.dist / innerHeight;   // กม. ต่อ 1 พิกเซล
  const span = (innerWidth <= 900 ? 96 : 150) * kmPx;                             // ระยะที่ยาวที่สุดที่แถบรับได้
  let u, unit;
  if (span < 1)             { u = 1e-3;     unit = th ? 'ม.' : 'm'; }
  else if (span < 1e6)      { u = 1;        unit = t.km; }
  else if (span < 0.1 * AU) { u = 1e6;      unit = th ? 'ล้าน กม.' : 'M km'; }
  else if (span < 0.5 * LY) { u = AU;       unit = t.au; }
  else if (span < 1e6 * LY) { u = LY;       unit = t.ly; }
  else if (span < 1e9 * LY) { u = 1e6 * LY; unit = t.mly; }
  else                      { u = 1e9 * LY; unit = t.gly; }
  const x = span / u, e = Math.floor(Math.log10(x)), p = Math.pow(10, e), m = x / p;
  const nice = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p;
  const w = Math.max(1, Math.round(nice * u / kmPx));
  if (w !== SB.w) {
    SB.w = w;
    const R = w + 1.5;                     // ขีดปลายซ้ายอยู่ที่ x = 1.5 · ขวาอยู่ห่างไป w พิกเซลพอดี
    SB.svg.setAttribute('width', w + 3);
    SB.path.setAttribute('d', `M1.5 1.5V11.5M${R} 1.5V11.5M2 6.5H${R - 0.5}` +
      `M6 3L2.1 6.5L6 10M${R - 4.5} 3L${R - 0.6} 6.5L${R - 4.5} 10`);
  }
  const num = nf(nice, Math.max(0, -e));
  if (num + unit !== SB.txt) { SB.txt = num + unit; SB.val.innerHTML = `<b>${num}</b><span>${unit}</span>`; }
}

const HUD_RGB_MAP = { 'st-live': '84,224,182', 'st-fwd': '255,180,84', 'st-rev': '180,146,255', 'st-pause': '150,164,184' };
let hudRgbStr = '84,224,182';
const _scCache = {};
function _setTxt(id, val) {
  if (_scCache[id] !== val) { _scCache[id] = val; const n = $(id); if (n) n.textContent = val; }
}
function syncConsole() {
  const t = L(), r = RATES[S.rateIdx];
  const d = new Date(S.time);
  const utc = S.tzMode === 'utc', p2 = n => String(n).padStart(2, '0');
  const neg = S.sign < 0 && S.rateIdx > 0 ? '− ' : '';
  const dateStr = fmtDate(S.time);
  const timeStr = utc ? `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`
                      : `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
  const tzDesc = getTzDisplay(d, S.lang);
  _setTxt('#cDate', dateStr);
  _setTxt('#cTime', timeStr);
  _setTxt('#cTz', utc ? 'UTC' : tzDesc);
  // เล่นอยู่: ตัวใหญ่ = อัตรา · หยุด: ตัวใหญ่ = "หยุด" แล้วบอกอัตราที่จะเดินต่อไว้ตัวเล็ก
  _setTxt('#rateVal', S.playing ? neg + r[S.lang][0] : t.paused);
  _setTxt('#rateUnit', S.playing ? r[S.lang][1] : neg + r[S.lang][0] + (S.rateIdx ? ' ' + r[S.lang][1] : ''));
  const liveOn = S.live && S.playing && S.rateIdx === 0 && S.sign > 0;
  if (_scCache.liveOn !== liveOn) {
    _scCache.liveOn = liveOn;
    $('#liveDot').classList.toggle('on', liveOn);
    const mDot = $('#miniLiveDot');
    if (mDot) mDot.classList.toggle('on', liveOn);
    $('#console').classList.toggle('is-live', liveOn);
  }
  _setTxt('#liveDot span', t.live);
  _setTxt('#miniLiveLbl', t.live);
  const rateNote = !S.playing ? ` · ${t.paused}` : (S.rateIdx ? ` · ${neg}${r[S.lang][0]}` : '');
  _setTxt('#tcMiniTxt', `${dateStr} · ${timeStr.slice(0, 5)}${rateNote}`);
  // สีทั้งแถบตามสถานะ: มิ้นต์ = เวลาจริง · ส้ม = เร่งไปข้างหน้า · ม่วง = ย้อน · เทา = หยุด
  const con = $('#console');
  const st = !S.playing ? 'st-pause' : S.sign < 0 ? 'st-rev' : S.rateIdx > 0 ? 'st-fwd' : 'st-live';
  if (st !== TC.st) {
    con.classList.remove('st-live', 'st-fwd', 'st-rev', 'st-pause'); con.classList.add(st);
    document.documentElement.dataset.tc = st.slice(3);
    hudRgbStr = HUD_RGB_MAP[st] || '84,224,182';
    const halo = $('#tcSvg .tc-halo');
    if (TC.st && halo && halo.animate) {
      halo.animate([{ opacity: 1, strokeWidth: '20px' }, { strokeWidth: '9px' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' });
      document.querySelectorAll('.hud-halo').forEach(h => h.animate([{ opacity: .9, strokeWidth: '12px' }, { strokeWidth: '5.5px' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' }));
    }
    TC.st = st;
  }
  // ความเร็วดาวหางบนโดม: เวลาจริงช้าสงบ 6.5 วิ/รอบ · ยิ่งเร่งยิ่งเร็ว (ขั้น 9 = 1.3 วิ) · เส้นข้างจอใช้ค่าเดียวกัน ×2.4
  const spd = (S.rateIdx ? Math.max(1.3, 5.2 - 0.44 * S.rateIdx) : 6.5).toFixed(2) + 's';
  if (spd !== TC.spd) { con.style.setProperty('--tc-spd', spd); document.documentElement.style.setProperty('--hud-spd', spd); TC.spd = spd; }
  if (_scCache.playing !== S.playing) {
    _scCache.playing = S.playing;
    $('#play').innerHTML = S.playing ? PAUSE_ICON : PLAY_ICON;
  }
  const scrubVal = String(S.sign * S.rateIdx);
  if (_scCache.scrub !== scrubVal) { _scCache.scrub = scrubVal; $('#scrub').value = scrubVal; }
  placeTimeKnob();
  _setTxt('#scaleTxt', fmtSpan(camState.dist));
  _setTxt('#viewLbl', t.viewDist);
  const jumpEl = $('#jump');
  if (jumpEl && document.activeElement !== jumpEl) {
    const jv = utc
      ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (_scCache.jump !== jv) { _scCache.jump = jv; jumpEl.value = jv; }
  }
  const tzTitle = S.tzMode === 'utc'
    ? (S.lang === 'th' ? `เวลาสากล (UTC) · คลิกเพื่อสลับเป็นเวลาเครื่อง (${tzDesc})` : `UTC · Click to switch to local time (${tzDesc})`)
    : (S.lang === 'th' ? `เวลาเครื่องผู้ใช้: ${tzDesc}${TZ_IANA ? ' · ' + TZ_IANA : ''} · คลิกเพื่อสลับเป็นเวลาสากล (UTC)` : `Device Local Time: ${tzDesc}${TZ_IANA ? ' · ' + TZ_IANA : ''} · Click to switch to UTC`);
  if (_scCache.tzTitle !== tzTitle) {
    _scCache.tzTitle = tzTitle;
    document.querySelectorAll('.clock').forEach(el => { el.title = tzTitle; });
  }
}
function setRate(v) {
  S.sign = v < 0 ? -1 : 1;
  S.rateIdx = Math.min(RATES.length - 1, Math.abs(v));
  if (S.rateIdx !== 0 || S.sign < 0) S.live = false;
  syncConsole();
}
function goNow() { S.time = Date.now(); S.live = true; S.sign = 1; S.rateIdx = 0; S.playing = true; syncConsole(); }

/* ── เรนเดอร์รูปโมเดล 3 มิติสำหรับบัตรค้นหา (Offscreen 3D Model Thumbnail) ── */
let thumbRenderer = null, thumbScene = null, thumbCamera = null;
const MODEL_THUMB_CACHE = {};

function initThumbRenderer() {
  if (thumbRenderer) return;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  thumbRenderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true
  });
  thumbRenderer.setPixelRatio(1);
  thumbRenderer.setSize(128, 128, false);
  thumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  thumbRenderer.toneMappingExposure = 1.25;

  thumbScene = new THREE.Scene();

  const key = new THREE.DirectionalLight(0xffffff, 1.45);
  key.position.set(2.4, 2.8, 3.2).normalize();
  thumbScene.add(key);

  const fill = new THREE.DirectionalLight(0x8fa8d6, 0.45);
  fill.position.set(-2.5, -1.2, 1.2).normalize();
  thumbScene.add(fill);

  thumbScene.add(new THREE.AmbientLight(0x283040, 0.4));

  thumbCamera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
}

function renderModelThumb(id) {
  if (MODEL_THUMB_CACHE[id]) return MODEL_THUMB_CACHE[id];
  const rec = REG[id];
  if (!rec) return null;
  initThumbRenderer();

  const group = new THREE.Group();
  const def = rec.def;
  const toDispose = [];

  if (rec.craft) {
    if (rec.mesh) {
      const craftClone = rec.mesh.clone(true);
      craftClone.position.set(0, 0, 0);
      craftClone.rotation.set(0.32, -0.62, 0.18);
      group.add(craftClone);
    }
  } else if (rec.far) {
    if (def.kerr) return null;          // หลุมดำเป็นทรงกลมรอบกล้อง ย่อเป็นรูปเล็กไม่ได้ — ใช้ภาพนิ่ง (_discURL)
    if (rec.model) {
      const farClone = rec.model.clone(true);
      farClone.position.set(0, 0, 0);
      farClone.rotation.set(0.25, -0.42, 0.15);
      group.add(farClone);
    } else if (rec.mesh && rec.mesh.geometry) {
      const farClone = rec.mesh.clone(true);
      farClone.position.set(0, 0, 0);
      farClone.rotation.set(0.25, -0.42, 0.15);
      group.add(farClone);
    } else {
      return def._discURL || null;
    }
  } else if (rec.mesh && rec.mesh.geometry) {
    let mat;
    if (def.id === 'sun') {
      mat = new THREE.MeshBasicMaterial({
        map: rec.mesh.material ? rec.mesh.material.map : null,
        color: 0xffd27d
      });
    } else {
      let map = (rec.mesh.material && rec.mesh.material.map) || def._map;
      if (!map && def._tex && typeof texShared === 'function') {
        map = texShared(def._tex);
      }
      mat = new THREE.MeshStandardMaterial({
        map: map,
        roughness: (def.kind === 'asteroid' || def.kind === 'comet' || def.kind === 'tno' || def.kind === 'dwarf') ? 0.92 : 0.85,
        metalness: 0.04
      });
      if (rec.mesh.material && rec.mesh.material.bumpMap) {
        mat.bumpMap = rec.mesh.material.bumpMap;
        mat.bumpScale = rec._bumpK || 0.006;
      }
    }
    toDispose.push(mat);

    const meshClone = new THREE.Mesh(rec.mesh.geometry, mat);
    meshClone.scale.set(1, 1, 1);

    if (rec.rockGeo || rec.usingShape || (def && (def.kind === 'asteroid' || def.kind === 'comet' || def.kind === 'tno' || def.kind === 'dwarf'))) {
      meshClone.rotation.set(0.38, -0.72, 0.25);
    } else {
      meshClone.rotation.set(0.2, -0.3, 0);
    }
    group.add(meshClone);

    if (rec.clouds && rec.clouds.material) {
      const cloudMat = new THREE.MeshStandardMaterial({
        map: rec.clouds.material.map,
        transparent: true,
        roughness: 1,
        opacity: 0.85
      });
      const cloudGeo = new THREE.SphereGeometry(1.02, 28, 18);
      toDispose.push(cloudMat, cloudGeo);
      const cm = new THREE.Mesh(cloudGeo, cloudMat);
      cm.rotation.set(0.2, -0.15, 0);
      group.add(cm);
    }

    if (rec.ring && rec.ring.material) {
      const ringMat = new THREE.MeshStandardMaterial({
        map: rec.ring.material.map,
        transparent: true,
        side: THREE.DoubleSide,
        opacity: 0.95
      });
      const ringGeo = rec.ring.geometry.clone();
      if (rec.R && rec.R > 0) ringGeo.scale(1 / rec.R, 1 / rec.R, 1 / rec.R);
      toDispose.push(ringMat, ringGeo);
      const rm = new THREE.Mesh(ringGeo, ringMat);
      rm.rotation.set(Math.PI * 0.38, 0, 0.22);
      group.add(rm);
    }
  }

  if (!group.children.length) {
    for (const o of toDispose) o.dispose();
    return null;
  }

  thumbScene.add(group);

  const box = new THREE.Box3().setFromObject(group);
  const sphere = new THREE.Sphere();
  box.getBoundingSphere(sphere);

  let dataUrl = null;
  if (sphere.radius > 0) {
    group.position.sub(sphere.center);
    const radius = Math.max(sphere.radius || 1, 0.001);
    const fov = thumbCamera.fov * (Math.PI / 180);
    const dist = (radius / Math.sin(fov / 2)) * 1.18;
    thumbCamera.position.set(0, 0, dist);
    thumbCamera.lookAt(0, 0, 0);

    thumbRenderer.setClearColor(0x000000, 0);
    thumbRenderer.clear();
    thumbRenderer.render(thumbScene, thumbCamera);

    dataUrl = thumbRenderer.domElement.toDataURL('image/png');
    MODEL_THUMB_CACHE[id] = dataUrl;
    if (rec && rec.def) rec.def._discURL = dataUrl;
  }

  thumbScene.remove(group);
  for (const o of toDispose) o.dispose();
  return dataUrl;
}

/* คิวเรนเดอร์รูปโมเดล 3 มิติแบบไม่บล็อกเฟรม: ทยอยทำทีละ 1 วัตถุตอนกล้องนิ่งในเวลาว่าง */
const _thumbQueue = [];
let _thumbTimer = 0;
function enqueueThumb(id) {
  if (!id || MODEL_THUMB_CACHE[id] || _thumbQueue.includes(id)) return;
  _thumbQueue.push(id);
  pumpThumbQueue();
}
function pumpThumbQueue() {
  if (_thumbTimer || !_thumbQueue.length) return;
  const sched = window.requestIdleCallback || (fn => setTimeout(fn, 48));
  _thumbTimer = sched(() => {
    _thumbTimer = 0;
    if (!_thumbQueue.length) return;
    // ถ้ากำลังลาก ซูม หรือบินอยู่ → เลื่อนไปก่อนเพื่อรักษา 60–120fps
    if (trans.on || camGlide.on || zoomEase.on || camMove.on || (typeof camDrag !== 'undefined' && camDrag.active)) {
      _thumbTimer = setTimeout(() => { _thumbTimer = 0; pumpThumbQueue(); }, 180);
      return;
    }
    const id = _thumbQueue.shift();
    if (id && !MODEL_THUMB_CACHE[id]) {
      const url = renderModelThumb(id);
      if (url) {
        document.querySelectorAll(`img[data-thumb-id="${id}"]`).forEach(img => { img.src = url; });
      }
    }
    if (_thumbQueue.length) pumpThumbQueue();
  }, { timeout: 220 });
}

function updateModelThumb(id) {
  delete MODEL_THUMB_CACHE[id];
  const url = renderModelThumb(id);
  if (url) {
    if (REG[id] && REG[id].def) REG[id].def._discURL = url;
    document.querySelectorAll(`img[data-thumb-id="${id}"]`).forEach(img => {
      img.src = url;
    });
  }
}

/* ทยอยโหลดโมเดล 3 มิติตามจริงทั้งหมดเบื้องหลัง เพื่อให้ทุกวัตถุมีรูปตามจริงทันที */
function preloadAllShapes() {
  ensureGltfLoader().then(loader => {
    if (!loader) return;
    const sKeys = Object.keys(SHAPE_SRC);
    let sIdx = 0;
    function nextShape() {
      if (sIdx < sKeys.length) {
        requestShapeModel(sKeys[sIdx++]);
        setTimeout(nextShape, 25);
      } else {
        const cKeys = Object.keys(GLTF_SRC);
        let cIdx = 0;
        function nextCraft() {
          if (cIdx < cKeys.length) {
            requestCraftModel(cKeys[cIdx++]);
            setTimeout(nextCraft, 35);
          } else {
            for (const rec of farRecs) {
              if (rec.def && rec.def.model && !rec.gltfDone) requestFarModel(rec.def.id);
            }
          }
        }
        nextCraft();
      }
    }
    nextShape();
  });
}

/* ── ค้นหา ─────────────────────────────────────────────────────────── */
function renderFind(filter) {
  const t = L(), body = $('#findBody');
  const q = (filter || '').trim().toLowerCase();
  const match = id => {
    const d = REG[id].def;
    return !q || d.nm.th.toLowerCase().includes(q) || d.nm.en.toLowerCase().includes(q) || id.includes(q) ||
      !!(d.full && (d.full.th.toLowerCase().includes(q) || d.full.en.toLowerCase().includes(q) || String(d.norad) === q));
  };
  const groups = [
    [t.gPlanets, BODIES.filter(b => b.kind === 'planet').map(b => b.id)],
    [t.gOther, BODIES.filter(b => b.kind !== 'planet').map(b => b.id)],
    [t.gMoons, MOONS.map(m => m.id)],
    [t.gCraft, CRAFT.map(c => c.id)],
    [t.gSatStation, SAT_LIST.filter(s => s.grp === 'station' || s.grp === 'scope').map(s => s.id)],
    [t.gSatEarth, SAT_LIST.filter(s => s.grp === 'earth').map(s => s.id)],
    [t.gSatThai, SAT_LIST.filter(s => s.grp === 'thai').map(s => s.id)],
    [t.gFar, FAR.map(f => f.id)],
    [t.gDwarfs, SMALL.filter(s => s.layer === 'dwarfs').map(s => s.id)],
    [t.gAsteroids, SMALL.filter(s => s.layer === 'asteroids').map(s => s.id)],
    [t.gComets, SMALL.filter(s => s.layer === 'comets').map(s => s.id)]
  ];
  body.innerHTML = '';
  let any = false;
  // ดาวฤกษ์อยู่คนละทะเบียนกับวัตถุในระบบสุริยะ จึงทำเป็นหมวดของตัวเอง
  const stHits = [];
  for (let i = 0; i < STARS.length; i++) {
    const s = STARS[i];
    if (!s.th && !/^[A-Za-z’' .-]+$/.test(s.n)) continue;
    if (q && !(s.n.toLowerCase().includes(q) || (s.th || '').toLowerCase().includes(q))) continue;
    stHits.push(i);
    if (stHits.length > 40) break;
  }
  const exHits = [];
  for (let i = 0; i < EXO.length; i++) {
    const h = EXO[i];
    if (q && !exoName(h).toLowerCase().includes(q) && !h.n.toLowerCase().includes(q)) continue;
    exHits.push(i);
    if (exHits.length > 30) break;
  }
  if (exHits.length) {
    any = true;
    const g = el('div', 'group', '<h4>' + t.gExo + '</h4>');
    const grid = el('div', 'hits');
    for (const i of exHits) {
      const h = EXO[i];
      const b = el('button', 'hit');
      const info = el('span', 'hit-info');
      const bName = el('b');
      bName.textContent = exoName(h);
      const sKind = el('small');
      sKind.textContent = h.p.length + ' ' + t.exoPlanets + ' · ' + nf(h.d, h.d < 100 ? 1 : 0) + ' ' + t.ly;
      info.append(bName, sKind);
      const thumb = el('span', 'hit-thumb');
      const icon = el('span', 'exo-icon');
      thumb.appendChild(icon);
      b.append(info, thumb);
      b.addEventListener('click', () => { viewExo(i); closeSheets(); });
      grid.appendChild(b);
    }
    g.appendChild(grid);
    body.appendChild(g);
  }
  // กาแล็กซีและกระจุกกาแล็กซี (ลำดับ 0 คือทางช้างเผือกเอง ข้ามไป)
  const dpHits = [];
  for (let i = 1; i < deepSprites.length; i++) {
    const o = deepSprites[i].o;
    if (q && !(o.en.toLowerCase().includes(q) || o.th.toLowerCase().includes(q) || String(o.m || '').toLowerCase().includes(q))) continue;
    dpHits.push(i);
    if (dpHits.length > 40) break;
  }
  if (dpHits.length) {
    any = true;
    const g = el('div', 'group', '<h4>' + t.gGalaxies + '</h4>');
    const grid = el('div', 'hits');
    for (const i of dpHits) {
      const o = deepSprites[i].o, col = DEEP_COL[o.t] || '#cfd8e8';
      const b = el('button', 'hit');
      const info = el('span', 'hit-info');
      const bName = el('b');
      bName.textContent = S.lang === 'th' ? o.th : o.en;
      const sKind = el('small');
      sKind.textContent = t.galType[o.t] + ' · ' + fmtLy(o.mly * MLY).replace(/<\/?u>/g, ' ').replace(/\s+/g, ' ').trim();
      info.append(bName, sKind);
      const thumb = el('span', 'hit-thumb');
      const thumbUrl = o.id ? renderModelThumb(o.id) : null;
      if (thumbUrl) {
        const img = el('img');
        img.src = thumbUrl;
        img.alt = '';
        img.setAttribute('data-thumb-id', o.id);
        thumb.appendChild(img);
      } else {
        const icon = el('span', 'deep-icon');
        icon.style.color = col;
        thumb.appendChild(icon);
      }
      b.append(info, thumb);
      b.addEventListener('click', () => { viewDeep(i); closeSheets(); });
      grid.appendChild(b);
    }
    g.appendChild(grid);
    body.appendChild(g);
  }
  const cnHits = [];
  for (let i = 0; i < CONSTELLATIONS.length; i++) {
    const c = CONSTELLATIONS[i];
    if (q && !(c.la.toLowerCase().includes(q) || c.th.toLowerCase().includes(q) || c.ab.toLowerCase() === q)) continue;
    cnHits.push(i);
    if (cnHits.length > 24) break;
  }
  if (cnHits.length) {
    any = true;
    const g = el('div', 'group', '<h4>' + t.gCons + '</h4>');
    const grid = el('div', 'hits');
    for (const i of cnHits) {
      const c = CONSTELLATIONS[i];
      const b = el('button', 'hit');
      const info = el('span', 'hit-info');
      const bName = el('b');
      bName.textContent = S.lang === 'th' ? c.th : c.la;
      const sKind = el('small');
      sKind.textContent = S.lang === 'th' ? c.la : c.th;
      info.append(bName, sKind);
      const thumb = el('span', 'hit-thumb');
      const icon = el('span', 'cons-icon');
      icon.innerHTML = `<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor"><path d="M10 2l1.8 5.5H17.5l-4.6 3.4 1.8 5.5-4.7-3.4-4.7 3.4 1.8-5.5L2.5 7.5h5.7z"/></svg>`;
      thumb.appendChild(icon);
      b.append(info, thumb);
      b.addEventListener('click', () => { aimAtCons(i); closeSheets(); });
      grid.appendChild(b);
    }
    g.appendChild(grid);
    body.appendChild(g);
  }
  if (stHits.length) {
    any = true;
    const g = el('div', 'group', '<h4>' + t.gStars + '</h4>');
    const grid = el('div', 'hits');
    for (const i of stHits) {
      const s = STARS[i];
      const hex = '#' + (SP_TINT[s.c] || 0xffd9a0).toString(16).padStart(6, '0');
      const b = el('button', 'hit');
      const info = el('span', 'hit-info');
      const bName = el('b');
      bName.textContent = (S.lang === 'th' && s.th) ? s.th : s.n;
      const sKind = el('small');
      sKind.textContent = nf(s.d, s.d < 100 ? 1 : 0) + ' ' + t.ly;
      info.append(bName, sKind);
      const thumb = el('span', 'hit-thumb');
      const icon = el('span', 'star-icon');
      icon.style.cssText = `color:${hex};background:${hex}`;
      thumb.appendChild(icon);
      b.append(info, thumb);
      b.addEventListener('click', () => { selectStar(i); aimAtStar(i); closeSheets(); });
      grid.appendChild(b);
    }
    g.appendChild(grid);
    body.appendChild(g);
  }
  for (const [title, ids] of groups) {
    const hits = ids.filter(match);
    if (!hits.length) continue;
    any = true;
    const g = el('div', 'group', `<h4>${title}</h4>`);
    const grid = el('div', 'hits');
    for (const id of hits) {
      const d = REG[id].def;
      // โหลดโมเดล 3 มิติของ NASA เบื้องหลังหากยังไม่ได้โหลด
      if (SHAPE_SRC[id] && !REG[id].shapeDone) requestShapeModel(id);
      if (GLTF_SRC[id] && !REG[id].gltfDone) requestCraftModel(id);

      const thumbUrl = MODEL_THUMB_CACHE[id] || d._discURL;
      if (!MODEL_THUMB_CACHE[id]) enqueueThumb(id);
      const b = el('button', 'hit');
      b.setAttribute('data-id', id);

      const info = el('span', 'hit-info');
      const bName = el('b');
      bName.textContent = d.nm[S.lang];
      const sKind = el('small');
      sKind.textContent = REG[id].isMoon
        ? REG[REG[id].parent].def.nm[S.lang] : REG[id].sat ? SAT_GROUPS[d.grp].nm[S.lang] : t.kind[d.kind];
      info.append(bName, sKind);

      const thumb = el('span', 'hit-thumb');
      if (thumbUrl) {
        const img = el('img');
        img.src = thumbUrl;
        img.alt = '';
        img.setAttribute('data-thumb-id', id);
        img.loading = 'lazy';
        thumb.appendChild(img);
      } else {
        const hex = '#' + d.color.toString(16).padStart(6, '0');
        const dot = el('span', 'hit-dot');
        dot.style.cssText = `color:${hex};background:${hex}`;
        thumb.appendChild(dot);
      }

      b.append(info, thumb);
      b.addEventListener('click', () => { setFocus(id); closeSheets(); });
      grid.appendChild(b);
    }
    g.appendChild(grid);
    body.appendChild(g);
  }
  if (!any) body.innerHTML = `<p class="prose">${t.noHit}</p>`;
}
function closeSheets() { $('#findSheet').hidden = true; $('#aboutSheet').hidden = true; }

/* ── สลับภาษา ──────────────────────────────────────────────────────── */
function applyLang() {
  const t = L();
  document.documentElement.lang = S.lang;
  $('#btnLang').textContent = S.lang === 'th' ? 'EN' : 'ไทย';
  $('#btnFind').querySelector('span').textContent = t.find;
  $('#btnHome').querySelector('span').textContent = t.home;
  $('#btnHome').title = t.homeTip;
  $('#btnShare').querySelector('span').textContent = t.share;
  $('#btnShare').title = t.shareTip;
  $('#btnShot').title = t.shotTip;
  $('#q').placeholder = t.findPh;
  document.querySelectorAll('[data-close]').forEach(b => b.textContent = t.close);
  // เปลี่ยนแค่ชื่อแท็บ (.tab-lbl) — ไอคอนของปุ่มกลมจอคอมอยู่ในปุ่มเดียวกัน ห้ามทับทั้งปุ่ม
  document.querySelectorAll('.tabs button').forEach((b, i) => { (b.querySelector('.tab-lbl') || b).textContent = t.tabs[i]; });
  $('#btnNow').textContent = t.now;
  $('#btnFrame').textContent = t.frame;
  $('#tcLbl').textContent = t.tcCtl;
  if ($('#tcExpLbl')) $('#tcExpLbl').textContent = t.tcCtl;
  if ($('#btnZen')) $('#btnZen').title = S.lang === 'th' ? 'ซ่อน/แสดง UI ทั้งหมด (H)' : 'Hide / show all UI (H)';
  if ($('#zenRestoreLbl')) $('#zenRestoreLbl').textContent = S.lang === 'th' ? 'แสดง UI' : 'Show UI';
  if ($('#zenRestore')) $('#zenRestore').title = S.lang === 'th' ? 'แสดง UI กลับมา (H)' : 'Show UI (H)';
  if ($('#btnLayers')) $('#btnLayers').title = S.lang === 'th' ? 'ชั้นข้อมูลด่วน' : 'Quick Layers';
  if ($('#layersPopTitle')) $('#layersPopTitle').textContent = S.lang === 'th' ? 'ชั้นข้อมูล' : 'Layers';
  if ($('#consoleMin')) $('#consoleMin').title = S.lang === 'th' ? 'ย่อแถบเวลา' : 'Minimize timeline';
  if ($('#consoleExpand')) $('#consoleExpand').title = S.lang === 'th' ? 'ขยายแถบเวลา' : 'Expand timeline';
  if ($('#railPill')) $('#railPill').title = S.lang === 'th' ? 'ขยายแผงข้อมูล' : 'Expand info panel';
  $('#liveDot').title = t.tcLiveTip;
  if ($('#miniLiveDot')) $('#miniLiveDot').title = t.tcLiveTip;
  $('#rateBtn').title = t.tcRateTip;
  $('#cDate').title = t.tcDateTip;
  $('#scrub').title = t.tcScrubTip;
  $('#tcSvg .tc-hit title').textContent = t.tcScrubTip;
  $('#aboutTitle').textContent = t.about;
  $('#aboutBody').innerHTML = ABOUT[S.lang];
  $('#hint').textContent = t.hint;
  for (const rec of labelRecs) rec.labelName.textContent = rec.def.nm[S.lang];
  syncCrumb(); syncConsole(); renderInfo(); renderTools(); renderView(); renderLayersPop();
  if (!$('#findSheet').hidden) renderFind($('#q').value);
  if (!$('#pane-sky').hidden) renderSky(); else $('#pane-sky').innerHTML = '';
  if (SIG.on) renderSignalCard();
  updateRailToggle();
  updateRrailToggle();
  updateConsoleToggle();
  applyLightMode();
  requestAnimationFrame(syncTabPill);
}

/* ── กล่องแจ้งเตือนชั่วคราว ─────────────────────────────────────────── */
let toastTimer = 0;
function toast(msg) {
  const n = $('#toast');
  n.textContent = msg;
  n.hidden = false;
  requestAnimationFrame(() => n.classList.add('on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    n.classList.remove('on');
    setTimeout(() => { n.hidden = true; }, 260);
  }, 2800);
}

/* ── สถานะในลิงก์: แชร์มุมมองนี้ให้คนอื่นเปิดเห็นภาพเดียวกัน ────────────
   รูปแบบ  #/earth?t=2026-09-10T15:45Z&d=39500&a=0.900,0.420
   ค่าที่ยังเป็นค่าเริ่มต้นจะไม่ถูกเขียนลงลิงก์ ลิงก์จึงสั้นเท่าที่สั้นได้     */
const LAYER_KEYS = ['orbits', 'labels', 'moons', 'belt', 'kuiper', 'oort', 'stars', 'galaxy', 'grid', 'trails',
                    'asteroids', 'comets', 'dwarfs', 'craft', 'sats', 'starlink', 'figures', 'deep', 'exo', 'shadows', 'cosmic', 'cmb', 'ism', 'darkmatter', 'helio'];
const LAYER_DEF = { orbits: 1, labels: 1, moons: 1, belt: 1, kuiper: 1, oort: 1, stars: 1, galaxy: 1, grid: 0, trails: 0,
                    asteroids: 0, comets: 0, dwarfs: 0, craft: 1, sats: 1, starlink: 0, figures: 0, deep: 1, exo: 1, shadows: 1, cosmic: 1, cmb: 1, ism: 1, darkmatter: 0, helio: 0 };
let hashDist = 0;
let pendingGo = null;                 // เป้าที่ลิงก์สั่งให้ไปยืน
let pendingSig = null;                // ลิงก์ที่แชร์ตอนการ์ดสัญญาณเปิดอยู่: id เรื่องเล่า หรือ id ยาน

function buildHash() {
  const q = [];
  q.push('t=' + (S.live && S.rateIdx === 0 && S.sign > 0
    ? 'live'
    : new Date(S.time).toISOString().slice(0, 16) + 'Z'));
  q.push('d=' + Number(camState.dist.toPrecision(5)));
  q.push('a=' + camState.az.toFixed(3) + ',' + camState.el.toFixed(3));
  if (S.rateIdx) q.push('r=' + S.sign * S.rateIdx);
  if (!S.playing) q.push('stop=1');
  if (S.enlarge) q.push('big=1');
  if (S.lang !== 'th') q.push('lang=' + S.lang);
  const off = LAYER_KEYS.filter(k => LAYER_DEF[k] && !S[k]);
  const on = LAYER_KEYS.filter(k => !LAYER_DEF[k] && S[k]);
  if (off.length) q.push('off=' + off.join(','));
  if (on.length) q.push('on=' + on.join(','));
  if (SIG.on) q.push('sig=' + (SIG.story || SIG.craft));     // เปิดลิงก์แล้วการ์ดสัญญาณ/เรื่องเล่าขึ้นเลย
  // ยืนอยู่ที่เป้าเสมือน: เก็บว่าเป็นดาว/ระบบ/กาแล็กซีดวงไหน แล้วให้ id เป็นที่ที่ออกมา
  const f = trans.on ? trans.to : S.focus;
  if (isGoto(f) && gotoRef) q.push('go=' + gotoRef.kind + gotoRef.i);
  return '#/' + (isGoto(f) ? ((gotoRef && gotoRef.home) || 'sun') : f) + '?' + q.join('&');
}

let hashPrev = '', hashT = 0;
function writeHash(force) {
  const h = buildHash();
  if (h === hashPrev && !force) return;
  hashPrev = h;
  // เขียนแบบไม่เพิ่มประวัติ และไม่ถี่เกินไป — บางเบราว์เซอร์จำกัดจำนวนครั้ง
  try { history.replaceState(null, '', h); } catch (e) {}
}

function readHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  if (!raw) return;
  const cut = raw.indexOf('?');
  const id = decodeURIComponent(cut < 0 ? raw : raw.slice(0, cut));
  const p = new URLSearchParams(cut < 0 ? '' : raw.slice(cut + 1));
  if (p.get('lang') === 'en') S.lang = 'en';
  const t = p.get('t');
  if (t && t !== 'live') {
    const ms = Date.parse(t);
    if (!isNaN(ms)) { S.time = ms; S.live = false; }
  }
  const r = parseInt(p.get('r') || '0', 10);
  if (r) { S.sign = r < 0 ? -1 : 1; S.rateIdx = Math.min(RATES.length - 1, Math.abs(r)); S.live = false; }
  if (p.get('stop') === '1') S.playing = false;
  if (p.get('big') === '1') S.enlarge = true;
  for (const k of (p.get('off') || '').split(',')) if (LAYER_DEF[k] !== undefined) S[k] = false;
  for (const k of (p.get('on') || '').split(',')) if (LAYER_DEF[k] !== undefined) S[k] = true;
  const ae = (p.get('a') || '').split(',').map(Number);
  if (ae.length === 2 && isFinite(ae[0]) && isFinite(ae[1])) {
    camState.az = ae[0];
    camState.el = Math.max(-1.5, Math.min(1.5, ae[1]));
  }
  const go = /^([sxg])(\d+)$/.exec(p.get('go') || '');
  if (go) pendingGo = { kind: go[1], i: +go[2] };
  const sg = p.get('sig');
  if (sg && (STORIES[sg] || CRAFT.some(c => c.id === sg))) pendingSig = sg;
  const d = parseFloat(p.get('d'));
  if (isFinite(d) && d > 0) hashDist = d;
  if (id && ORDER.indexOf(id) >= 0) S.focus = id;
}

function shareLink() {
  writeHash(true);
  const url = location.href;
  const ok = () => toast(L().shareOk);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(ok, () => copyFallback(url, ok));
  } else copyFallback(url, ok);
}

function copyFallback(text, ok) {
  const ta = el('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:-2000px;left:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  let done = false;
  try { done = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  if (done) ok(); else toast(L().shareFail);
}

/* ── บันทึกภาพหน้าจอเป็นไฟล์ PNG ───────────────────────────────────────
   ต้องวาดใหม่แล้วอ่านภาพในจังหวะเดียวกัน เพราะบัฟเฟอร์ของ WebGL
   จะถูกล้างหลังคอมโพสิต (จึงไม่ต้องเปิด preserveDrawingBuffer ให้เปลืองแรม)
   ป้ายชื่อวัตถุเป็น DOM ไม่ได้อยู่ในบัฟเฟอร์ จึงวาดซ้ำลงผ้าใบ 2 มิติเอง     */
function snapshot() {
  const gl = renderer.domElement;
  renderFrame();
  const out = document.createElement('canvas');
  out.width = gl.width; out.height = gl.height;
  const g = out.getContext('2d');
  g.drawImage(gl, 0, 0);
  const k = gl.width / Math.max(1, innerWidth);
  drawLabelsOnto(g, k);
  drawSigTagsOnto(g, k);              // ป้ายสัญญาณ + เฮลิโอสเฟียร์ (มีสวิตช์ของตัวเอง ไม่ขึ้นกับป้ายชื่อวัตถุ)
  drawStampOnto(g, k, out.width, out.height);
  const nm = REG[trans.on ? trans.to : S.focus].def.nm.en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const stamp = new Date(S.time).toISOString().slice(0, 16).replace('T', '_').replace(':', '');
  const a = el('a');
  a.download = `solar-atlas_${nm}_${stamp}.png`;
  a.href = out.toDataURL('image/png');
  a.click();
  toast(L().shotOk);
}

function drawLabelsOnto(g, k) {
  if (!S.labels) return;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.lineWidth = 1.5 * k;
  for (const rec of labelRecs) {
    const node = rec.label;
    if (node.hidden) continue;
    const cx = (node._lx != null ? node._lx : parseFloat(node.style.left)) * k;
    const cy = (node._ly != null ? node._ly : parseFloat(node.style.top)) * k;
    if (!isFinite(cx) || !isFinite(cy)) continue;
    const moon = rec.isMoon;
    const size = (moon ? 9.5 : 11) * k;
    g.font = `400 ${size.toFixed(2)}px "IBM Plex Mono", ui-monospace, monospace`;
    try { g.letterSpacing = (size * 0.09).toFixed(2) + 'px'; } catch (e) {}
    const txt = rec.def.nm[S.lang].toUpperCase();
    const tw = g.measureText(txt).width;
    const rr = (moon ? 3.5 : 5.5) * k;                     // รัศมีวงกลมนำหน้าชื่อ
    const showRing = rec.labelRing.style.display !== 'none';
    const gap = 7 * k;
    const total = (showRing ? rr * 2 + gap : 0) + tw;
    const x0 = cx - total / 2;
    g.globalAlpha = node.classList.contains('dim') ? 0.45 : 1;
    const col = '#' + rec.def.color.toString(16).padStart(6, '0');
    if (showRing) {
      g.strokeStyle = col;
      g.beginPath();
      g.arc(x0 + rr, cy, rr, 0, 6.2832);
      g.stroke();
    }
    g.shadowColor = '#000'; g.shadowBlur = 6 * k; g.shadowOffsetY = 1 * k;
    g.fillStyle = node.classList.contains('on') ? '#ffb454' : (moon ? '#a7b7cc' : '#e8eef7');
    g.fillText(txt, x0 + (showRing ? rr * 2 + gap : 0), cy);
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.globalAlpha = 1;
  }
  drawStarLabelsOnto(g, k);
  try { g.letterSpacing = '0px'; } catch (e) {}
}

/* ป้ายชื่อดาวฤกษ์อยู่คนละชุดกับป้ายวัตถุในระบบสุริยะ ต้องวาดลงภาพแยก */
function drawStarLabelsOnto(g, k) {
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  for (const node of starLabels.concat(consLabels, galMarkNodes, deepNodes)) {
    if (node.hidden) continue;
    const cx = (node._lx != null ? node._lx : parseFloat(node.style.left)) * k;
    const cy = (node._ly != null ? node._ly : parseFloat(node.style.top)) * k;
    if (!isFinite(cx) || !isFinite(cy)) continue;
    const far = node.classList.contains('far'), th = node.classList.contains('th');
    const size = (far ? (th ? 12.5 : 12) : 9.5) * k;
    g.font = `400 ${size.toFixed(2)}px "IBM Plex Mono", ui-monospace, monospace`;
    try { g.letterSpacing = (size * (far && !th ? 0.34 : 0.1)).toFixed(2) + 'px'; } catch (e) {}
    g.globalAlpha = Math.max(0.25, Math.min(1, parseFloat(node.style.opacity) || 1));
    g.fillStyle = far ? '#5d9ee8' : (node.style.color || '#e8eef7');
    g.shadowColor = '#000'; g.shadowBlur = 6 * k;
    const tx = node.querySelector('.nm').textContent;
    g.fillText(far && !th ? tx.toUpperCase() : tx, cx, cy);
    g.shadowBlur = 0;
    g.globalAlpha = 1;
  }
  g.textAlign = 'left';
}

function drawStampOnto(g, k, W, H) {
  const pad = 20 * k;
  const focus = REG[trans.on ? trans.to : S.focus].def.nm[S.lang];
  const clock = fmtTime(S.time).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const line2 = `${focus} · ${fmtDate(S.time)} ${clock} · ${L().viewDist} ${fmtSpan(camState.dist)}`;
  g.save();
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 10 * k;
  g.font = `600 ${(14 * k).toFixed(2)}px "IBM Plex Sans Thai", system-ui, sans-serif`;
  g.fillStyle = 'rgba(232,238,247,.95)';
  g.fillText(S.lang === 'th' ? 'แผนที่ระบบสุริยะ' : 'Solar Atlas', pad, H - pad - 17 * k);
  g.font = `400 ${(10.5 * k).toFixed(2)}px "IBM Plex Mono", ui-monospace, monospace`;
  g.fillStyle = 'rgba(255,180,84,.92)';
  g.fillText(line2, pad, H - pad);
  g.restore();
}

function updateRailToggle() {
  const r = $('#rail');
  if (!r) return;
  const closed = r.classList.contains('closed');
  const isMobile = window.innerWidth <= 900;
  const btn = $('#railToggle');
  if (btn) {
    btn.setAttribute('aria-expanded', String(!closed));
    if (S.lang === 'en') {
      btn.title = closed ? (isMobile ? 'Expand panel' : 'Expand panel (»)') : (isMobile ? 'Collapse panel' : 'Collapse panel («)');
    } else {
      btn.title = closed ? (isMobile ? 'ขยายแผง' : 'ขยายแผง (»)') : (isMobile ? 'ย่อแผง' : 'ย่อแผง («)');
    }
  }
}

function updateRrailToggle() {
  const rr = $('#rrail'), btn = $('#rrailToggle');
  if (!rr || !btn) return;
  const closed = rr.classList.contains('closed');
  btn.setAttribute('aria-expanded', String(!closed));
  btn.title = S.lang === 'en'
    ? (closed ? 'Show toolbar' : 'Hide toolbar')
    : (closed ? 'ขยายแถบเครื่องมือขวา' : 'ย่อแถบเครื่องมือขวา');
}

function renderLayersPop() {
  const list = $('#layersPopList');
  if (!list) return;
  const t = L();
  const quick = [
    ['orbits', t.vOrbits], ['labels', t.vLabels], ['moons', t.vMoons],
    ['craft', t.vCraft], ['sats', t.vSats], ['asteroids', t.vAsteroids],
    ['comets', t.vComets], ['dwarfs', t.vDwarfs], ['figures', t.vFigures],
    ['starlink', t.vStarlink], ['trails', t.vTrails]
  ];
  list.innerHTML = '';
  for (const [key, label] of quick) {
    const r = el('div', 'lp-row');
    const lb = el('label', null, label);
    const sw = el('button', 'sw' + (S[key] ? ' on' : ''));
    sw.type = 'button';
    sw.setAttribute('aria-pressed', String(!!S[key]));
    const flip = () => {
      S[key] = !S[key];
      sw.classList.toggle('on', S[key]);
      sw.setAttribute('aria-pressed', String(S[key]));
      if (key === 'orbits') $('#tglOrb').classList.toggle('on', S.orbits);
      if (key === 'labels') $('#tglLbl').classList.toggle('on', S.labels);
      if (key === 'trails' && !S.trails) clearTrails();
      if (key === 'sats' && S.sats) satEnsure();
      if (key === 'starlink' && S.starlink) starlinkEnsure();
      renderView();
    };
    lb.addEventListener('click', flip);
    sw.addEventListener('click', flip);
    r.append(lb, sw);
    list.appendChild(r);
  }
}

let _layersHideT = 0;
function setLayersPop(open) {
  const pop = $('#layersPop'), btn = $('#btnLayers');
  if (!pop || !btn) return;
  clearTimeout(_layersHideT);
  btn.classList.toggle('on', open);
  btn.setAttribute('aria-expanded', String(open));
  if (open) {
    renderLayersPop();
    pop.hidden = false;
    requestAnimationFrame(() => {
      pop.classList.add('open');
      markHudDirty();
      holoReveal($('#layersPopList'));
    });
  } else {
    pop.classList.remove('open');
    markHudDirty();
    _layersHideT = setTimeout(() => { if (!pop.classList.contains('open')) pop.hidden = true; }, 230);
  }
}

function updateConsoleToggle() {
  const c = $('#console');
  const btn = $('#consoleToggle');
  if (!c || !btn) return;
  const open = c.classList.contains('open');
  btn.setAttribute('aria-expanded', String(open));
  if (S.lang === 'en') {
    btn.title = open ? 'Hide time controls' : 'Show time controls';
  } else {
    btn.title = open ? 'ซ่อนตัวควบคุมเวลา' : 'แสดงตัวควบคุมเวลา';
  }
}

/* ── ผูกปุ่มทั้งหมด ────────────────────────────────────────────────── */
function initUI() {
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    const r = $('#rail');
    const isClosed = r.classList.contains('closed');
    const wasActive = b.classList.contains('on');

    if (wasActive && !isClosed && window.innerWidth <= 900) {
      r.classList.add('closed');
      updateRailToggle();
      markHudDirty();
      return;
    }

    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    for (const k of ['info', 'tools', 'view', 'sky']) $('#pane-' + k).hidden = (k !== b.dataset.tab);
    syncSigPane();                  // การ์ดสัญญาณเปิดอยู่: แท็บข้อมูลแสดงการ์ดแทนแผงข้อมูล
    if (b.dataset.tab === 'sky' && !$('#skyList')) renderSky();
    r.classList.remove('closed');
    updateRailToggle();
    markHudDirty();
    if (b.dataset.tab === 'info') updateLive();
    syncTabPill();
    holoReveal($('#pane-' + b.dataset.tab));
  }));

  const rToggle = $('#railToggle');
  if (rToggle) {
    rToggle.addEventListener('click', () => {
      const r = $('#rail');
      const willOpen = r.classList.contains('closed');
      r.classList.toggle('closed');
      updateRailToggle();
      markHudDirty();
      if (willOpen) {
        updateLive();
        syncTabPill();
        const act = document.querySelector('.tabs button.on');
        if (act) holoReveal($('#pane-' + act.dataset.tab));
      }
    });
  }
  const rPill = $('#railPill');
  if (rPill) {
    rPill.addEventListener('click', () => {
      $('#rail').classList.remove('closed');
      updateRailToggle();
      markHudDirty();
      updateLive();
      syncTabPill();
      const act = document.querySelector('.tabs button.on');
      if (act) holoReveal($('#pane-' + act.dataset.tab));
    });
  }
  initWowMotion();

  // ปัดขึ้น/ลงบนแถบหัวแผงเพื่อกาง/ย่อแผงบนมือถือ
  let touchStartY = 0;
  let touchStartX = 0;
  const tabsEl = $('.rail-head') || $('.tabs');
  if (tabsEl) {
    tabsEl.addEventListener('touchstart', e => {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    tabsEl.addEventListener('touchend', e => {
      const deltaY = e.changedTouches[0].clientY - touchStartY;
      const deltaX = Math.abs(e.changedTouches[0].clientX - touchStartX);
      if (Math.abs(deltaY) > 30 && Math.abs(deltaY) > deltaX) {
        const r = $('#rail');
        if (deltaY > 0 && !r.classList.contains('closed')) {
          r.classList.add('closed');
          updateRailToggle();
        } else if (deltaY < 0 && r.classList.contains('closed')) {
          r.classList.remove('closed');
          updateRailToggle();
        }
      }
    }, { passive: true });
  }

  // แถบเวลา HUD: ลิ้นชัก "ตัวควบคุมเวลา" + ย่อทั้งโดมเป็นแถบบาง (.minimized)
  const con = $('#console');
  $('#consoleToggle').addEventListener('click', () => { con.classList.toggle('open'); updateConsoleToggle(); setTimeout(markHudDirty, 280); markHudDirty(); });
  if ($('#consoleMin')) {
    $('#consoleMin').addEventListener('click', () => {
      con.classList.remove('open');
      con.classList.add('minimized');
      updateConsoleToggle();
      markHudDirty();
    });
  }
  if ($('#consoleExpand')) {
    $('#consoleExpand').addEventListener('click', () => {
      con.classList.remove('minimized');
      requestAnimationFrame(() => { TC.w = 0; layoutTimeArc(); markHudDirty(); });
    });
  }
  if ($('#miniLiveDot')) $('#miniLiveDot').addEventListener('click', goNow);
  $('#rateBtn').addEventListener('click', () => { S.playing = !S.playing; syncConsole(); });
  $('#liveDot').addEventListener('click', goNow);
  $('#cDate').addEventListener('click', () => {
    if (!con.classList.contains('open')) { con.classList.add('open'); updateConsoleToggle(); }
    const j = $('#jump');
    setTimeout(() => { try { j.focus(); if (j.showPicker) j.showPicker(); } catch (e) {} }, 80);
  });
  // จอสัมผัสไม่มี hover → แตะที่แถบแล้วให้ปุ่ม ⏪⏯⏩ โผล่ค้างไว้ 5 วินาที
  let peekT = 0;
  con.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    con.classList.add('peek');
    clearTimeout(peekT);
    peekT = setTimeout(() => con.classList.remove('peek'), 5000);
  });
  // ลากลูกแก้วไปตามโดม: กดที่เส้นใส .tc-hit แล้วลาก (จับตัวชี้ไว้ ลากออกนอกเส้นได้)
  const hit = $('#tcSvg .tc-hit');
  hit.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault();
    try { hit.setPointerCapture(e.pointerId); } catch (_) {}
    con.classList.add('tc-drag');
    tcPick(e);
  });
  hit.addEventListener('pointermove', e => { if (con.classList.contains('tc-drag')) tcPick(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) hit.addEventListener(ev, () => con.classList.remove('tc-drag'));
  layoutTimeArc();
  if (window.ResizeObserver) new ResizeObserver(layoutTimeArc).observe($('.tc-arc'));
  else addEventListener('resize', layoutTimeArc);
  // ฟอนต์เว็บโหลดเสร็จทีหลัง → ความสูงแถวตัวหนังสือเปลี่ยน ต้องคำนวณโดมใหม่
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { TC.w = 0; layoutTimeArc(); });
  // เส้นแสงโค้งรอบแผงซ้าย: คำนวณใหม่เมื่อแผงเปลี่ยนขนาด (จอสูงขึ้น/ลง · สลับมือถือ↔คอม)
  layoutRailGlow();
  if (window.ResizeObserver) new ResizeObserver(layoutRailGlow).observe($('#rail'));
  addEventListener('resize', layoutRailGlow);

  updateRailToggle();
  if (window.innerWidth <= 900 && $('#rrail')) $('#rrail').classList.add('closed');
  updateRrailToggle();
  updateConsoleToggle();
  applyLightMode();
  requestAnimationFrame(syncTabPill);
  addEventListener('resize', updateRailToggle);
  $('#play').addEventListener('click', () => { S.playing = !S.playing; syncConsole(); });
  $('#slower').addEventListener('click', () => setRate(S.sign * S.rateIdx - 1));
  $('#faster').addEventListener('click', () => setRate(S.sign * S.rateIdx + 1));
  $('#scrub').addEventListener('input', e => setRate(parseInt(e.target.value, 10)));
  $('#btnNow').addEventListener('click', goNow);
  $('#btnFrame').addEventListener('click', () => camPreset('near'));
  $('#jump').addEventListener('change', e => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split('-').map(Number);
    const cur = new Date(S.time);
    if (S.tzMode === 'utc') {
      S.time = Date.UTC(y, m - 1, d, cur.getUTCHours(), cur.getUTCMinutes());
    } else {
      const next = new Date(cur.getTime());
      next.setFullYear(y, m - 1, d);
      S.time = next.getTime();
    }
    S.live = false;
    syncConsole();
  });
  document.querySelectorAll('.clock').forEach(el => el.addEventListener('click', () => {
    S.tzMode = S.tzMode === 'local' ? 'utc' : 'local';
    syncConsole();
  }));
  $('#zin').addEventListener('click', () => zoomEaseBy(0.45));
  $('#zout').addEventListener('click', () => zoomEaseBy(2.2));
  $('#topView').addEventListener('click', () => camPreset('top'));
  $('#tglLbl').addEventListener('click', () => { S.labels = !S.labels; $('#tglLbl').classList.toggle('on', S.labels); renderView(); if ($('#layersPop').classList.contains('open')) renderLayersPop(); });
  $('#tglOrb').addEventListener('click', () => { S.orbits = !S.orbits; $('#tglOrb').classList.toggle('on', S.orbits); renderView(); if ($('#layersPop').classList.contains('open')) renderLayersPop(); });
  if ($('#btnLayers')) {
    $('#btnLayers').addEventListener('click', e => {
      e.stopPropagation();
      setLayersPop(!$('#layersPop').classList.contains('open'));
    });
  }
  if ($('#btnLight')) {
    $('#btnLight').addEventListener('click', () => {
      S.lightMode = (S.lightMode + 1) % 3;
      applyLightMode();
      const labels = S.lang === 'en'
        ? ['Lighting · Natural', 'Lighting · Flood', 'Lighting · Shadow']
        : ['โหมดแสง · ธรรมชาติ', 'โหมดแสง · สว่างทั่ว', 'โหมดแสง · เงาจริง'];
      toast(labels[S.lightMode]);
    });
  }
  if ($('#layersPopClose')) $('#layersPopClose').addEventListener('click', () => setLayersPop(false));
  if ($('#rrailToggle')) {
    $('#rrailToggle').addEventListener('click', () => {
      const rr = $('#rrail');
      rr.classList.toggle('closed');
      if (rr.classList.contains('closed')) setLayersPop(false);
      updateRrailToggle();
      setTimeout(markHudDirty, 280);
      markHudDirty();
    });
  }
  document.addEventListener('pointerdown', e => {
    const pop = $('#layersPop');
    if (pop && pop.classList.contains('open') && !pop.contains(e.target) && !$('#btnLayers').contains(e.target)) {
      setLayersPop(false);
    }
  });
  const toggleZen = () => {
    const on = document.body.classList.toggle('zen');
    if (on) setLayersPop(false);
    if ($('#btnZen')) $('#btnZen').classList.toggle('on', on);
    markHudDirty();
  };
  // อัปเดตขอบเขต HUD อัตโนมัติหลัง transition ของแผงจบ (เพื่อไม่ให้ป้ายลอยทับ UI)
  for (const sel of ['#rail', '#console', '#rrail']) {
    const node = $(sel);
    if (node) node.addEventListener('transitionend', markHudDirty);
  }
  if (window.ResizeObserver) {
    const hudRO = new ResizeObserver(markHudDirty);
    for (const sel of ['#topbar', '#console', '#scaleBar', '#rrail', '#rail']) {
      const node = $(sel);
      if (node) hudRO.observe(node);
    }
  }
  if ($('#btnZen')) $('#btnZen').addEventListener('click', toggleZen);
  if ($('#zenRestore')) $('#zenRestore').addEventListener('click', toggleZen);
  $('#full').addEventListener('click', () => {
    const p = document.fullscreenElement
      ? document.exitFullscreen()
      : (document.documentElement.requestFullscreen && document.documentElement.requestFullscreen());
    if (p && p.catch) p.catch(() => {});      // บางบริบท เช่นใน iframe จะไม่อนุญาต
  });
  $('#btnFind').addEventListener('click', () => {
    $('#findSheet').hidden = false; renderFind(''); $('#q').value = ''; $('#q').focus();
  });
  $('#btnAbout').addEventListener('click', () => { $('#aboutSheet').hidden = false; });
  // ถูกฝังอยู่ในหน้าอื่น: หน้าแม่มีเมนูของตัวเองแล้ว ไม่ต้องมีปุ่มกลับซ้อน
  if (window.top !== window.self) $('#btnHome').hidden = true;
  $('#btnShare').addEventListener('click', shareLink);
  $('#btnShot').addEventListener('click', snapshot);
  $('#q').addEventListener('input', e => renderFind(e.target.value));
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeSheets));
  document.querySelectorAll('.overlay').forEach(o => o.addEventListener('click', e => { if (e.target === o) closeSheets(); }));
  $('#btnLang').addEventListener('click', () => {
    S.lang = S.lang === 'th' ? 'en' : 'th';
    try { localStorage.setItem('md-lang', S.lang); } catch (e) {}   // จำไว้ให้หน้าอื่นของเว็บใช้ภาษาเดียวกัน
    applyLang();
  });

  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
      if (e.key === 'Escape') { closeSheets(); e.target.blur(); }
      return;
    }
    if (e.key === ' ') { e.preventDefault(); S.playing = !S.playing; syncConsole(); }
    else if (e.key === 'ArrowRight') setRate(S.sign * S.rateIdx + 1);
    else if (e.key === 'ArrowLeft') setRate(S.sign * S.rateIdx - 1);
    else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); $('#btnFind').click(); }
    else if (e.key === 'n' || e.key === 'N') goNow();
    else if (e.key === 'l' || e.key === 'L') shareLink();
    else if (e.key === 'p' || e.key === 'P') snapshot();
    else if (e.key === 't' || e.key === 'T') {
      S.trails = !S.trails;
      if (!S.trails) clearTrails();
      renderView();
      toast(L().vTrails + ' · ' + (S.trails ? (S.lang === 'th' ? 'เปิด' : 'on') : (S.lang === 'th' ? 'ปิด' : 'off')));
    }
    else if (e.key === 'h' || e.key === 'H') { e.preventDefault(); toggleZen(); }
    else if (e.key === 'Escape') {
      if (document.body.classList.contains('zen')) toggleZen();
      else { setLayersPop(false); closeSheets(); }
    }
  });
}

/* ══ สัญญาณวิทยุจากยานถึงโลก · เรื่องเล่า "1 วันแสง" ═════════════════════════
   ได้แนวคิดจากเรื่องเล่า Voyager One Light-Day ของ NASA Eyes — เขียนเองทั้งหมด ทั้งโค้ด ข้อความ และภาพ
   · หยุดนาฬิกาของแผนที่ไว้ แล้วปล่อยแถบสัญญาณจากยานไปยังจานรับของ DSN แห่งที่เห็นยานสูงที่สุดตอนนั้น
     แถบยาว 4 ชั่วโมงแสง (ทางที่สั้นกว่า ~22 ชั่วโมงแสงใช้ 18% ของทาง) เดินตามนาฬิกาของมันเอง เร่งได้ 1–10,000 เท่า
   · ปลายทั้งสองคิดใหม่ทุกเฟรม — ผู้ใช้กดเดินเวลาต่อ เส้นก็ขยับตามดาวจริง
   · เส้นเป็นแถบกว้างคงที่บนจอ: ใช้ทิศกล้องของเฟรมนี้ (camera.quaternion ใหม่แล้ว แต่ matrixWorld ยังเป็นของเฟรมก่อน)
     ตัดส่วนที่อยู่หลังกล้อง/เลยระนาบไกลทิ้ง แล้วขยายด้านข้างตาม "ความลึก" ของแต่ละปลาย
     ความลึกเปลี่ยนเป็นเส้นตรงตามแนวเส้น ความกว้างบนจอจึงเท่ากันทุกจุดพอดี ไม่ใช่แค่ที่ปลาย
   · วัสดุทุกชิ้นอยู่ในฉากตั้งแต่บูต (ซ่อนไว้) ให้ renderer.compile() คอมไพล์ไว้ก่อน ไม่กระตุกตอนเปิดครั้งแรก */
const C_KMS = 299792.458;
const SIG_SPEEDS = [1, 10, 100, 1000, 10000];
const SIG_PULSE = 4 * 3600;
const SIG = {
  on: false, craft: null, story: null, prevClock: null,
  simT: 0, speedIdx: 3, playing: true, done: false, view: 'top', tags: true,
  st: null, stAlt: 0, D: 0, tau: 0, pulse: 0, t: 0,
  A: { x: 0, y: 0, z: 0 }, B: { x: 0, y: 0, z: 0 }, n: new THREE.Vector3(), obj: null, ui: null
};
// สีกลางแถบ (ค่าเชิงเส้น — จอแปลงเป็น sRGB ให้ตอนวาด) · บวกแสง: ดำ = โปร่งใส
const SIG_PATH_C = [0.05, 0.085, 0.12], SIG_HEAD_C = [0.3, 1.0, 0.7], SIG_TAIL_C = [0.025, 0.24, 0.16];
const _sgQ = new THREE.Quaternion();
const _cR = new THREE.Vector3(), _cU = new THREE.Vector3(), _cF = new THREE.Vector3(), _sgV = new THREE.Vector3();
const _sA = new THREE.Vector3(), _sB = new THREE.Vector3(), _sH = new THREE.Vector3(), _sT = new THREE.Vector3(), _sM = new THREE.Vector3();
const _s0 = new THREE.Vector3(), _s1 = new THREE.Vector3(), _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sSide = new THREE.Vector3();
const _sW = { x: 0, y: 0, z: 0 }, _sc = { x: 0, y: 0, z: 0 };
let camFovK = 1;

/* มุมกล้องของเฟรมนี้ — เรียกหลัง applyCamera ทุกเฟรม */
function camBasisNow() {
  const q = camera.quaternion;
  _cR.set(1, 0, 0).applyQuaternion(q);
  _cU.set(0, 1, 0).applyQuaternion(q);
  _cF.set(0, 0, -1).applyQuaternion(q);
  camFovK = innerHeight / (2 * Math.tan(camera.fov * DEG / 2));
}
/* จุดในพิกัดฉาก → ตำแหน่งบนจอ (พิกเซล) · คืน false ถ้าอยู่หลังกล้อง */
function scrOf(p, out) {
  _sgV.subVectors(p, camera.position);
  const z = _sgV.dot(_cF);
  if (!(z > 0)) return false;
  out.x = innerWidth / 2 + _sgV.dot(_cR) / z * camFovK;
  out.y = innerHeight / 2 - _sgV.dot(_cU) / z * camFovK;
  out.z = z;
  return true;
}

function buildSignal() {
  const strip = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(18), 3));
    g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 30;
    scene.add(m);
    return m;
  };
  const glow = stops => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowTexture(stops, 64)),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, sizeAttenuation: false }));
    s.frustumCulled = false; s.visible = false; s.renderOrder = 31;
    scene.add(s);
    return s;
  };
  const tag = cls => {
    const n = el('div', 'sig-tag ' + cls, '<b></b><small></small>');
    n.hidden = true;
    labelLayer.appendChild(n);
    return { n, b: n.querySelector('b'), s: n.querySelector('small'), tb: null, ts: null };
  };
  SIG.obj = {
    path: strip(), pulse: strip(),
    head: glow([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(190,255,228,.85)'], [0.5, 'rgba(84,224,182,.28)'], [1, 'rgba(84,224,182,0)']]),
    st: glow([[0, 'rgba(230,255,244,1)'], [0.3, 'rgba(84,224,182,.75)'], [1, 'rgba(84,224,182,0)']]),
    tags: { src: tag('src'), head: tag('head'), st: tag('st'), tail: tag('tail'), mid: tag('mid') },
    shown: false
  };
}

/* วางแถบจาก P ถึง Q (พิกัดฉาก) กว้างข้างละ hw พิกเซล · cP/cQ = สีกลางแถบที่ปลาย P/Q · edge = สัดส่วนสีที่ขอบ */
function setStrip(mesh, P, Q, hw, cP, cQ, edge) {
  const cam = camera.position;
  _s0.subVectors(P, cam); _s1.subVectors(Q, cam);
  const zp = _s0.dot(_cF), zq = _s1.dot(_cF);
  const zmin = camera.near * 4, zmax = camera.far * 0.9;
  let t0 = 0, t1 = 1;
  if (Math.abs(zq - zp) < 1e-30) {
    if (zp < zmin || zp > zmax) { mesh.visible = false; return; }
  } else {
    const ta = (zmin - zp) / (zq - zp), tb = (zmax - zp) / (zq - zp);
    t0 = Math.max(0, Math.min(ta, tb)); t1 = Math.min(1, Math.max(ta, tb));
    if (!(t1 > t0)) { mesh.visible = false; return; }
  }
  _sa.copy(_s0).lerp(_s1, t0); _sb.copy(_s0).lerp(_s1, t1);
  const za = zp + (zq - zp) * t0, zb = zp + (zq - zp) * t1;
  let dx = _sb.dot(_cR) / zb - _sa.dot(_cR) / za, dy = _sb.dot(_cU) / zb - _sa.dot(_cU) / za;
  const len = Math.hypot(dx, dy);
  if (len < 1e-12) { dx = 1; dy = 0; } else { dx /= len; dy /= len; }
  _sSide.copy(_cR).multiplyScalar(-dy).addScaledVector(_cU, dx);          // ตั้งฉากกับเส้นบนจอ (ขนานกับจอ)
  const wa = hw * za / camFovK, wb = hw * zb / camFovK;
  const pa = mesh.geometry.attributes.position.array, ca = mesh.geometry.attributes.color.array;
  const put = (i, v, w) => {
    pa[i * 3] = cam.x + v.x + _sSide.x * w;
    pa[i * 3 + 1] = cam.y + v.y + _sSide.y * w;
    pa[i * 3 + 2] = cam.z + v.z + _sSide.z * w;
  };
  put(0, _sa, -wa); put(1, _sa, 0); put(2, _sa, wa);
  put(3, _sb, -wb); put(4, _sb, 0); put(5, _sb, wb);
  for (let k = 0; k < 3; k++) {
    const a = cP[k] + (cQ[k] - cP[k]) * t0, b = cP[k] + (cQ[k] - cP[k]) * t1;
    ca[k] = ca[6 + k] = a * edge; ca[3 + k] = a;
    ca[9 + k] = ca[15 + k] = b * edge; ca[12 + k] = b;
  }
  mesh.geometry.attributes.position.needsUpdate = true;
  mesh.geometry.attributes.color.needsUpdate = true;
  mesh.visible = true;
}

/* แสงเรืองขนาดคงที่ px พิกเซล · ถ้าเลยระนาบไกล ดึงเข้ามาตามแนวสายตา (ตำแหน่งบนจอเท่าเดิม) */
function glowAt(sp, p, px) {
  _sgV.subVectors(p, camera.position);
  const z = _sgV.dot(_cF), zmax = camera.far * 0.9;
  if (!(z > camera.near * 4)) { sp.visible = false; return; }
  if (z > zmax) sp.position.copy(camera.position).addScaledVector(_sgV, zmax / z);
  else sp.position.copy(p);
  const s = px / camFovK;
  sp.scale.set(s, s, 1);
  sp.visible = true;
}

/* ป้าย DOM: ลองวางเหนือจุด → ใต้จุด → ขวา → ซ้าย ตามลำดับ จองที่ด้วย claimLabel
   force = ที่ว่างไม่มีเลยก็วางเหนือจุดอยู่ดี (ป้ายจานรับบนผิวโลก: กล่อง "จานดาว" ของโลกกันไว้ทั้งแผ่น) */
function tagText(tg, b, s) {
  if (b !== tg.tb) { tg.b.textContent = b; tg.tb = b; }
  if (s !== tg.ts) { tg.s.textContent = s; tg.s.hidden = !s; tg.ts = s; }
}
function placeTag(tg, p, show, force) {
  const n = tg.n;
  if (!show || !scrOf(p, _sc) || _sc.x < -60 || _sc.y < -60 || _sc.x > innerWidth + 60 || _sc.y > innerHeight + 60) {
    setNodeHidden(n, true); return false;
  }
  const w = Math.max(labelWidth(tg.tb || '', 6.6), tg.ts ? labelWidth(tg.ts, 6) : 0), h = tg.ts ? 28 : 16;
  const alts = [0, -(h / 2 + 10), 0, h / 2 + 12, w / 2 + 14, 0, -(w / 2 + 14), 0];
  for (let i = 0; i < alts.length; i += 2) {
    const x = _sc.x + alts[i], y = _sc.y + alts[i + 1];
    if (claimLabel(x, y, w, h)) {
      setNodeHidden(n, false);
      posLabel(n, x, y);
      return true;
    }
  }
  if (force) {
    const x = _sc.x + alts[0], y = _sc.y + alts[1];
    labelBoxes.push(x, y, w / 2, h / 2);
    setNodeHidden(n, false);
    posLabel(n, x, y);
    return true;
  }
  setNodeHidden(n, true);
  return false;
}

/* เวลาแบบนาฬิกา 23:59:59 · ต่ำกว่านาทีบอกเป็นวินาทีมีทศนิยม (ยานใกล้โลกอย่างกล้องเจมส์ เว็บบ์ ใช้ ~5 วินาที) */
function fmtSigClock(s) {
  s = Math.max(0, s);
  const p = n => String(n).padStart(2, '0');
  if (s < 59.95) return nf(s, 1) + (S.lang === 'th' ? ' วิ' : ' s');
  s = Math.round(s);
  if (s < 3600) return `${Math.floor(s / 60)}:${p(s % 60)}`;
  return `${Math.floor(s / 3600)}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`;
}
/* ช่วงเวลาเป็นคำ: 1 นาที 26 วินาที · 24 ชม. 0 นาที */
function fmtWall(s) {
  const t = L();
  s = Math.max(0, s);
  if (s < 9.95) return `${nf(s, 1)} ${t.sec}`;
  s = Math.round(s);
  if (s < 60) return `${s} ${t.sec}`;
  if (s < 3600) return `${Math.floor(s / 60)} ${t.min} ${s % 60} ${t.sec}`;
  if (s < 172800) return `${Math.floor(s / 3600)} ${t.hr} ${Math.floor(s % 3600 / 60)} ${t.min}`;
  return `${nf(s / 86400, 1)} ${t.day}`;
}
/* ความยาวเป็นเวลาแสง: 4 ชั่วโมงแสง */
function lightLen(s) {
  const t = L();
  if (s >= 3600) return `${nf(s / 3600, Math.abs(s / 3600 - Math.round(s / 3600)) < 0.05 ? 0 : 1)} ${t.sigLightH}`;
  if (s >= 60) return `${nf(s / 60, 1)} ${t.sigLightM}`;
  return `${nf(s, 1)} ${t.sigLightS}`;
}
function sigKmText(km) {
  if (km < 1e6) return `${nf(km, 0)} ${L().km}`;
  return `${nf(km / 1e6, km < 1e8 ? 2 : 0)} ${L().sigMkm}`;
}
function sigWhen() {
  const d = new Date(S.time), p = n => String(n).padStart(2, '0'), utc = S.tzMode === 'utc';
  const hms = utc ? `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`
                  : `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  return `${fmtDate(S.time)} · ${hms} ${utc ? 'UTC' : getTzDisplay(d, S.lang)}`;
}

/* จานรับ: แห่งที่เห็นยานสูงที่สุด ณ เวลาที่แสดงอยู่ */
function sigPickStation() {
  const c = worldOf(SIG.craft), o = {};
  let best = DSN[0], hi = -999;
  for (const st of DSN) {
    horizonOf(c, S.time, st.lat, st.lon, o);
    if (o.alt > hi) { hi = o.alt; best = st; }
  }
  SIG.st = best; SIG.stAlt = hi;
}
/* ปลายทั้งสองของเส้นทาง: ตัวยาน → จานรับบนผิวโลก (กม. พิกัดสุริยวิถี) */
function sigEnds() {
  const c = worldOf(SIG.craft), e = worldOf('earth'), st = SIG.st;
  SIG.A.x = c.x; SIG.A.y = c.y; SIG.A.z = c.z;
  earthOrient(S.time, _sgQ);
  const la = st.lat * DEG, lo = st.lon * DEG;
  SIG.n.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).applyQuaternion(_sgQ);
  const R = EARTH_R * (S.enlarge ? 25 : 1);
  SIG.B.x = e.x + SIG.n.x * R; SIG.B.y = e.y + SIG.n.y * R; SIG.B.z = e.z + SIG.n.z * R;
  SIG.D = dist(SIG.A, SIG.B);
  SIG.tau = SIG.D / C_KMS;
  SIG.pulse = Math.min(SIG_PULSE, SIG.tau * 0.18);
}
/* ความเร็วเริ่มต้น: ช้าที่สุดที่หัวสัญญาณถึงโลกภายใน ~100 วินาทีจริง */
function sigAutoSpeed(tau) {
  for (let i = 0; i < SIG_SPEEDS.length; i++) if (tau / SIG_SPEEDS[i] <= 100) return i;
  return SIG_SPEEDS.length - 1;
}

function openSignal(craftId, storyId, opt) {
  const story = storyId ? STORIES[storyId] : null;
  if (story) craftId = story.craft;
  if (!REG[craftId] || !REG[craftId].craft) return;
  // นาฬิกาเดิมไว้คืนตอนกด ✕ · เปิดจากลิงก์ (ลิงก์มี stop=1 เสมอเพราะการ์ดหยุดนาฬิกา จึงไม่รู้ว่าเดิมเดินอยู่ไหม):
  // เรื่องเล่า → กลับมาเวลาจริง · ยาน → เวลาตามลิงก์ (t=live = เวลาจริง) แล้วให้นาฬิกาเดินต่อ
  if (!SIG.on) {
    const link = !!(opt && opt.link), liveNow = S.live && S.rateIdx === 0 && S.sign > 0;
    SIG.prevClock = { live: link ? (!!story || liveNow) : (liveNow && S.playing), lv: S.live,
      time: S.time, playing: link ? true : S.playing, rateIdx: S.rateIdx, sign: S.sign };
  }
  if (story) { S.time = story.t; S.live = false; }
  S.playing = false;                              // นาฬิกาของแผนที่หยุด — สัญญาณเดินตามนาฬิกาของมันเอง
  syncConsole();
  updatePositions(S.time);
  Object.assign(SIG, { on: true, craft: craftId, story: story ? storyId : null, simT: 0, done: false, playing: true, view: 'top' });
  sigPickStation();
  sigEnds();
  SIG.speedIdx = story ? 3 : sigAutoSpeed(SIG.tau);
  showSigTab();
  renderSignalCard();
  sigView('top');
}
/* restore = คืนนาฬิกาเดิม (ปุ่ม ✕) · fromInfo = ถูกเรียกจาก renderInfo (ผู้ใช้เลือกของอื่น) */
function closeSignal(restore, fromInfo) {
  if (!SIG.on) return;
  SIG.on = false;
  camMove.on = false; camMove.pend = null;
  sigHide();
  const c = SIG.prevClock;
  SIG.prevClock = null;
  if (restore && c) {
    if (c.live) goNow();
    else { S.time = c.time; S.live = c.lv; S.playing = c.playing; S.rateIdx = c.rateIdx; S.sign = c.sign; syncConsole(); }
  }
  SIG.ui = null;
  $('#pane-sig').innerHTML = '';
  syncSigPane();
  if (!fromInfo) renderInfo();
}
function sigReplay() {
  SIG.simT = 0; SIG.done = false; SIG.playing = true;
  sigPickStation();
}
function sigHide() {
  const o = SIG.obj;
  if (!o) return;
  o.path.visible = o.pulse.visible = o.head.visible = o.st.visible = false;
  for (const k in o.tags) o.tags[k].n.hidden = true;
  o.shown = false;
}

/* แผงซ้าย: การ์ดสัญญาณแทนที่แผงข้อมูลชั่วคราว (แท็บ "ข้อมูล" แสดง #pane-sig แทน #pane-info) */
function syncSigPane() {
  const b = document.querySelector('.tabs button.on');
  const info = !b || b.dataset.tab === 'info';
  $('#pane-sig').hidden = !(SIG.on && info);
  $('#pane-info').hidden = !info || SIG.on;
}
function showSigTab() {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'info'));
  for (const k of ['tools', 'view', 'sky']) $('#pane-' + k).hidden = true;
  $('#rail').classList.remove('closed');
  updateRailToggle();
  syncSigPane();
  syncTabPill();
  const ps = $('.panes');
  if (ps) ps.scrollTop = 0;
}

/* ── มุมกล้องสามแบบ ─────────────────────────────────────────────────────
   ภาพรวม: มองลงจากเหนือระนาบสุริยวิถี โลกกลางจอ ยานอยู่ด้านบน (ระยะพอให้ยานอยู่ราว 68% ของครึ่งจอ)
   จากยาน: ยืนหลังยาน 16° นอกแนวเส้น มองผ่านยานไปทางโลก · จากโลก: มองโลกจากด้านข้างของลำสัญญาณ เห็นสัญญาณพุ่งเข้าจานรับ */
function sigView(kind) {
  if (!SIG.on) return;
  SIG.view = kind;
  const c = worldOf(SIG.craft), e = worldOf('earth');
  const D = dist(c, e);
  const u = new THREE.Vector3(c.x - e.x, c.y - e.y, c.z - e.z).divideScalar(D);    // โลก → ยาน
  const perp = ref => { const w = ref.clone().addScaledVector(u, -ref.dot(u)); return w.lengthSq() < 1e-8 ? null : w.normalize(); };
  const goDir = (id, d, v) => sigCamGo(id, d, Math.atan2(v.y, v.x), Math.asin(Math.max(-1, Math.min(1, v.z))));
  if (kind === 'craft') {
    const w = perp(new THREE.Vector3(0, 0, 1)) || perp(new THREE.Vector3(1, 0, 0)), a = 16 * DEG;
    goDir(SIG.craft, REG[SIG.craft].def.span * 2.2e-3, u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)));
  } else if (kind === 'earth') {
    sigEnds();
    const w = perp(SIG.n) || perp(new THREE.Vector3(0, 0, 1)), b = 18 * DEG;
    goDir('earth', EARTH_R * (S.enlarge ? 25 : 1) * 4, w.clone().multiplyScalar(Math.cos(b)).addScaledVector(u, -Math.sin(b)).normalize());
  } else {
    const horiz = D * Math.hypot(u.x, u.y), hz = D * u.z;
    const Dc = Math.max(1.6 * D, hz + horiz / (0.68 * Math.tan(camera.fov * DEG / 2)));
    sigCamGo('earth', Dc, Math.atan2(-u.y, -u.x), 1.45);
  }
}

/* พากล้องไปยัง (เป้า, ระยะ, az, el)
   · เป้าใหม่ = เริ่มบินแบบปกติ (t = 0) แล้วบังคับระยะ/มุมปลายทางของการบินนั้น
   · กำลังบินไปเป้านี้อยู่แล้ว (ผู้ใช้กดมุมมองซ้ำระหว่างบิน) = รอให้ถึงก่อนแล้วค่อยเลื่อนกล้อง
     (แก้มุมปลายทางกลางทางไม่ได้ — มุมตั้งต้นของการบินไม่ได้เก็บไว้ ภาพจะกระโดด)
   · ยืนอยู่ที่เป้านี้แล้ว = เลื่อนกล้องอย่างเดียว */
const camMove = { on: false, t: 0, dur: 1, d0: 1, d1: 1, a0: 0, a1: 0, e0: 0, e1: 0, ld: 0, la: 0, le: 0, pend: null };
const angTo = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
function sigCamGo(id, d, az, el) {
  el = clampEl(el);
  camGlide.on = false; zoomEase.on = false; zoomAnim.on = false; viewWish = null; camMove.on = false; camMove.pend = null;
  if (lessMotion()) {
    if (id !== S.focus || trans.on) setFocus(id, true);
    camState.dist = d; camState.az = az; camState.el = el;
    return;
  }
  if (id !== (trans.on ? trans.to : S.focus)) {
    setFocus(id);
    trans.d1 = d; trans.elGoal = el; trans.azGoal = az; trans.az0 = camState.az;    // el0 ตั้งไว้แล้วใน setFocus
    return;
  }
  if (trans.on) { camMove.pend = { d, az, el }; return; }
  camMoveTo(d, az, el);
}
function camMoveTo(d, az, el) {
  el = clampEl(el);
  zoomAnim.on = false; zoomEase.on = false; camGlide.on = false;
  const dA = angTo(camState.az, az), dE = el - camState.el;
  const logGap = Math.abs(log10(Math.max(1e-9, d) / Math.max(1e-9, camState.dist)));
  const angGap = Math.hypot(dA, dE);
  if (lessMotion() || (logGap < 0.005 && angGap < 0.005)) {
    camState.dist = d; camState.az = az; camState.el = el;
    camMove.on = false;
    return;
  }
  Object.assign(camMove, { on: true, t: 0, d0: camState.dist, d1: d, a0: camState.az, a1: camState.az + dA,
    e0: camState.el, e1: el, ld: camState.dist, la: camState.az, le: camState.el });
  camMove.dur = Math.min(2.2, Math.max(0.48, 0.42 + 0.22 * logGap + 0.28 * angGap));
}
/* หยุดเองเมื่อมีใครเขียนทับ camState (ผู้ใช้ลาก/ซูม · บินไปที่อื่น) — เทียบกับค่าที่เขียนไว้เฟรมก่อน */
function updateCamMove(dt) {
  if (camMove.pend && !trans.on) { const p = camMove.pend; camMove.pend = null; camMoveTo(p.d, p.az, p.el); }
  if (!camMove.on) return;
  if (trans.on || camState.dist !== camMove.ld || camState.az !== camMove.la || camState.el !== camMove.le) { camMove.on = false; return; }
  camMove.t = Math.min(1, camMove.t + dt / camMove.dur);
  const t = camMove.t, e = t < 0.5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2;
  camState.dist = Math.exp(Math.log(camMove.d0) + (Math.log(camMove.d1) - Math.log(camMove.d0)) * e);
  camState.az = camMove.a0 + (camMove.a1 - camMove.a0) * e;
  camState.el = camMove.e0 + (camMove.e1 - camMove.e0) * e;
  camMove.ld = camState.dist; camMove.la = camState.az; camMove.le = camState.el;
  if (t >= 1) camMove.on = false;
}

/* ทุกเฟรม หลัง applyCamera และหลังป้ายวัตถุ (ป้ายวัตถุจองที่ก่อน ป้ายสัญญาณหลบเอา) */
function updateSignal(dt) {
  camBasisNow();
  const o = SIG.obj;
  if (!o) return;
  if (!SIG.on) { if (o.shown) sigHide(); return; }
  o.shown = true;
  if (SIG.playing) SIG.simT += dt * SIG_SPEEDS[SIG.speedIdx];
  SIG.t += dt;
  sigEnds();
  const D = SIG.D, end = SIG.tau + SIG.pulse;
  if (SIG.simT >= end && !SIG.done) { SIG.simT = end; SIG.playing = false; SIG.done = true; }
  const T = SIG.simT;
  const h = Math.min(D, C_KMS * T), tl = Math.max(0, Math.min(D, C_KMS * (T - SIG.pulse)));
  toScene(SIG.A, _sA); toScene(SIG.B, _sB);
  _sH.copy(_sA).lerp(_sB, h / D); _sT.copy(_sA).lerp(_sB, tl / D); _sM.copy(_sA).lerp(_sB, 0.5);
  setStrip(o.path, _sA, _sB, 1.4, SIG_PATH_C, SIG_PATH_C, 0.3);
  if (h > tl) setStrip(o.pulse, _sT, _sH, 4.5, SIG_TAIL_C, SIG_HEAD_C, 0); else o.pulse.visible = false;
  if (h < D) glowAt(o.head, _sH, 22); else o.head.visible = false;
  // จานรับ: ซ่อนเมื่อหมุนไปอยู่หลังโลก (ยกเว้นโลกเล็กจนเป็นจุด ให้จุดนี้บอกตำแหน่งโลกแทน)
  const rx = h >= D && tl < D;
  _sgV.subVectors(camera.position, _sB);
  toScene(worldOf('earth'), _s0);
  const ePx = EARTH_R * (S.enlarge ? 25 : 1) / KMU / Math.max(1e-12, _s0.distanceTo(camera.position)) * camFovK;
  const stVis = _sgV.dot(SIG.n) > 0 || ePx < 3;
  if (stVis) glowAt(o.st, _sB, rx ? 12 + 8 * (0.5 + 0.5 * Math.sin(SIG.t * 5)) : 9); else o.st.visible = false;

  const t = L(), tg = o.tags, show = SIG.tags, st = SIG.st, story = SIG.story ? STORIES[SIG.story] : null;
  // ชื่อยานที่ต้นทาง: ป้ายปกติของยานโผล่เฉพาะตอนกล้องอยู่ใกล้ (craftShown) ภาพรวมจึงเห็นเส้นเริ่มจากที่ว่าง
  const src = REG[SIG.craft];
  tagText(tg.src, src.def.nm[S.lang], '');
  placeTag(tg.src, _sA, show && !!src.label && src.label.hidden);
  tagText(tg.head, t.sigHead, `${t.sigToEarth} ${fmtSigClock(SIG.tau - T)}`);
  placeTag(tg.head, _sH, show && h < D);
  tagText(tg.st, `DSN · ${st.nm[S.lang]}`, rx ? t.sigRx : st.at[S.lang]);
  placeTag(tg.st, _sB, show && stVis, ePx > 20);
  tagText(tg.tail, t.sigTail, lightLen(SIG.pulse));
  placeTag(tg.tail, _sT, show && T > 0 && h > tl && tl < D);
  if (story) tagText(tg.mid, t.sigOneLD, sigKmText(D));
  else tagText(tg.mid, sigKmText(D), `${t.sigLT} ${fmtWall(SIG.tau)}`);
  placeTag(tg.mid, _sM, show);
  if (SIG.ui && !$('#pane-sig').hidden) sigTick(false);
}

/* ── การ์ดในแผงซ้าย ─────────────────────────────────────────────────── */
function renderSignalCard() {
  const pane = $('#pane-sig');
  if (!pane || !SIG.on) return;
  const t = L(), story = SIG.story ? STORIES[SIG.story] : null;
  const def = REG[SIG.craft].def, nm = def.nm[S.lang];
  pane.innerHTML = '';

  const top = el('div', 'sec sig-top',
    '<div class="sig-kicker"></div><button class="sig-x" type="button">✕</button><h2 class="sig-title"></h2><p class="sig-when"></p>');
  top.querySelector('.sig-kicker').textContent = story ? t.sigKickerStory : t.sigKicker;
  const x = top.querySelector('.sig-x');
  x.title = t.sigClose; x.setAttribute('aria-label', t.sigClose);
  x.addEventListener('click', () => closeSignal(true));
  top.querySelector('.sig-title').textContent = story ? story.title[S.lang] : t.sigTitle.replace('{c}', nm);
  pane.appendChild(top);

  const run = el('div', 'sec',
    '<span class="sig-cap"></span><b class="sig-clock"></b>' +
    '<div class="sig-track"><i></i></div><div class="sig-ends"><span></span><span></span></div>' +
    '<small class="sig-sub"></small><div class="seg sig-speed"></div>' +
    '<div class="sig-ctl"><button class="ghost" type="button" data-k="play"></button>' +
    '<button class="ghost" type="button" data-k="again"></button><button class="ghost" type="button" data-k="share"></button></div>');
  const ends = run.querySelectorAll('.sig-ends span');
  ends[0].textContent = nm; ends[1].textContent = REG.earth.def.nm[S.lang];
  const spd = run.querySelector('.sig-speed');
  SIG_SPEEDS.forEach((v, i) => {
    const b = el('button', i === SIG.speedIdx ? 'on' : null, nf(v) + '×');
    b.type = 'button';
    b.addEventListener('click', () => {
      SIG.speedIdx = i;
      spd.querySelectorAll('button').forEach((q, k) => q.classList.toggle('on', k === i));
      sigTick(true);
    });
    spd.appendChild(b);
  });
  const btn = k => run.querySelector(`[data-k="${k}"]`);
  btn('play').addEventListener('click', () => { if (SIG.done) sigReplay(); else SIG.playing = !SIG.playing; sigTick(true); });
  btn('again').textContent = t.sigReplay;
  btn('again').addEventListener('click', () => { sigReplay(); sigTick(true); });
  btn('share').textContent = t.share;
  btn('share').addEventListener('click', shareLink);
  pane.appendChild(run);

  const cam = el('div', 'sec',
    '<h3></h3><div class="seg sig-view"><button type="button" data-v="top"></button><button type="button" data-v="craft"></button>' +
    '<button type="button" data-v="earth"></button></div>' +
    '<div class="rows" style="margin-top:8px"><div class="row"><label></label><button class="sw" type="button"></button></div></div>');
  cam.querySelector('h3').textContent = t.vCam;
  const vn = { top: t.sigVTop, craft: t.sigVCraft, earth: t.sigVEarth };
  const vb = cam.querySelectorAll('.sig-view button');
  vb.forEach(b => {
    b.textContent = vn[b.dataset.v];
    b.classList.toggle('on', b.dataset.v === SIG.view);
    b.addEventListener('click', () => { sigView(b.dataset.v); vb.forEach(q => q.classList.toggle('on', q === b)); });
  });
  const lb = cam.querySelector('.row label'), sw = cam.querySelector('.row .sw');
  lb.textContent = t.sigTags;
  const paint = () => { sw.classList.toggle('on', SIG.tags); sw.setAttribute('aria-pressed', String(SIG.tags)); };
  const flip = () => { SIG.tags = !SIG.tags; paint(); };
  paint();
  lb.addEventListener('click', flip); sw.addEventListener('click', flip);
  pane.appendChild(cam);

  const facts = el('div', 'sec', '<h3></h3><dl class="readout live"></dl><div class="note" hidden><span></span><p></p></div>');
  facts.querySelector('h3').textContent = t.sigPath;
  const below = facts.querySelector('.note');
  below.querySelector('span').textContent = t.sigStation;
  below.querySelector('p').textContent = t.sigBelowNote;
  pane.appendChild(facts);

  const sto = el('div', 'sec sig-story', '<h3></h3>');
  sto.querySelector('h3').textContent = story ? t.sigStoryHead : t.sigHow;
  for (const s of (story ? story.body[S.lang] : [t.sigAbout])) { const p = el('p'); p.textContent = s; sto.appendChild(p); }
  const notes = [];
  if (SIG_SILENT.indexOf(SIG.craft) >= 0) notes.push([def.status[S.lang], t.sigSilent]);
  notes.push([t.sigClockT, t.sigFrozen]);
  for (const [a, b] of notes) {
    const n = el('div', 'note', '<span></span><p></p>');
    n.querySelector('span').textContent = a; n.querySelector('p').textContent = b;
    sto.appendChild(n);
  }
  pane.appendChild(sto);

  SIG.ui = {
    cap: run.querySelector('.sig-cap'), clock: run.querySelector('.sig-clock'), seg: run.querySelector('.sig-track i'),
    sub: run.querySelector('.sig-sub'), play: btn('play'), out: facts.querySelector('dl'), below,
    whenN: top.querySelector('.sig-when'), k: '', facts: '', when: ''
  };
  sigFacts();
  sigTick(true);
}

/* ตัวนับถอยหลัง + แถบความคืบหน้า (ทุกเฟรมตอนการ์ดเปิดอยู่ เขียน DOM เฉพาะตอนเปลี่ยน) */
function sigTick(force) {
  const u = SIG.ui;
  if (!u) return;
  const t = L(), T = SIG.simT, tau = SIG.tau, end = tau + SIG.pulse, D = SIG.D || 1;
  let cap, clk, sub;
  const spd = SIG_SPEEDS[SIG.speedIdx];
  if (T >= end) { cap = t.sigCapDone; clk = '✓'; sub = t.sigSubDone.replace('{a}', fmtWall(tau)); }
  else {
    const goal = T < tau ? tau : end;
    cap = T < tau ? t.sigCapGo : t.sigCapRx;
    clk = fmtSigClock(goal - T);
    sub = (SIG.playing ? '' : t.paused + ' · ') + t.sigSubT.replace('{a}', fmtSigClock(T)).replace('{b}', fmtWall((goal - T) / spd));
  }
  const pl = SIG.done ? t.sigReplay : SIG.playing ? t.sigPause : t.sigPlay;
  const h = Math.min(D, C_KMS * T), tl = Math.max(0, Math.min(D, C_KMS * (T - SIG.pulse)));
  const L0 = (tl / D * 100).toFixed(2), W0 = (Math.max(0, h - tl) / D * 100).toFixed(2);
  const key = cap + '|' + clk + '|' + sub + '|' + pl + '|' + L0 + '|' + W0;
  if (!force && key === u.k) return;
  u.k = key;
  u.cap.textContent = cap;
  u.clock.textContent = clk;
  u.clock.classList.toggle('done', T >= end);
  u.sub.textContent = sub;
  u.play.textContent = pl;
  u.play.classList.toggle('on', !SIG.playing && !SIG.done);
  u.seg.style.left = L0 + '%';
  u.seg.style.width = W0 + '%';
}
/* ตัวเลขของเส้นทาง (ทุก 0.25 วินาที — เวลาแผนที่เดินต่อได้ ระยะและมุมเงยจึงเปลี่ยน) */
function sigFacts() {
  const u = SIG.ui;
  if (!u || !SIG.st) return;
  const t = L(), st = SIG.st, o = {};
  horizonOf(worldOf(SIG.craft), S.time, st.lat, st.lon, o);
  SIG.stAlt = o.alt;
  const km = SIG.D, mk = t.sigMkm;
  const rows = [
    [t.sigDist, km < 1e6 ? `${nf(km, 0)}<u>${t.km}</u>` : `${nf(km / 1e6, km < 1e8 ? 2 : 0)}<u>${mk}</u>`],
    [t.sigDistAU, `${nf(km / AU, km < 1.5e8 ? 4 : 2)}<u>${t.au}</u>`],
    [t.sigLT, fmtWall(SIG.tau)],
    [t.sigRT, fmtWall(SIG.tau * 2)],
    [t.sigLen, lightLen(SIG.pulse)],
    [t.sigStation, `${st.nm[S.lang]}<u>${st.at[S.lang]}</u>`],
    [t.sigAlt, o.alt > 0 ? `${nf(o.alt, 1)}<u>°</u>` : t.sigBelow]
  ];
  const html = rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  if (html !== u.facts) { u.out.innerHTML = html; u.facts = html; }
  const w = sigWhen();
  if (w !== u.when) { u.whenN.textContent = w; u.when = w; }
  u.below.hidden = o.alt > 0;
}

/* ป้ายสัญญาณ + ป้ายเฮลิโอสเฟียร์ (DOM) วาดลงภาพที่บันทึก */
function drawSigTagsOnto(g, k) {
  g.save();
  g.textBaseline = 'middle';
  g.shadowColor = '#000'; g.shadowBlur = 6 * k;
  const mono = px => `${(px * k).toFixed(2)}px "IBM Plex Mono", ui-monospace, monospace`;
  for (const n of labelLayer.querySelectorAll('.sig-tag')) {
    if (n.hidden) continue;
    const cx = (n._lx != null ? n._lx : parseFloat(n.style.left)) * k;
    const cy = (n._ly != null ? n._ly : parseFloat(n.style.top)) * k;
    if (!isFinite(cx) || !isFinite(cy)) continue;
    if (n.classList.contains('hx')) {
      const sp = n.querySelector('span');
      g.strokeStyle = getComputedStyle(n).color; g.lineWidth = 1.5 * k;
      g.beginPath(); g.arc(cx, cy, 4.25 * k, 0, 6.2832); g.stroke();
      g.textAlign = 'left'; g.font = '400 ' + mono(9);
      g.fillStyle = getComputedStyle(sp).color;
      g.fillText(sp.textContent, cx + 11 * k, cy);
      continue;
    }
    const b = n.querySelector('b'), s = n.querySelector('small');
    const two = !!(s && !s.hidden && s.textContent);
    g.textAlign = 'center';
    g.font = '500 ' + mono(n.classList.contains('hs') ? 9.5 : 10.5);
    g.fillStyle = getComputedStyle(b).color;
    g.fillText(b.textContent, cx, two ? cy - 6.5 * k : cy);
    if (two) {
      g.font = '400 ' + mono(9.5);
      g.fillStyle = getComputedStyle(s).color;
      g.fillText(s.textContent, cx, cy + 7 * k);
    }
  }
  g.restore();
}

/* ══ เฮลิโอสเฟียร์ — พลาสมาสนามแม่เหล็ก MHD 3 ชั้น (สไตล์ภาพจำลอง NASA / Voyager) ═══
   ยังคงรูปทรงทางดาราศาสตร์ที่แก้สมการผ่านตำแหน่งข้ามจริงทั้ง 4 จุดของวอยเอเจอร์ 1–2 (94 / 83.7 / 121.6 / 119 AU)
   3 ชั้นพลาสมาไหลเคลื่อนไหวด้วย GLSL 3D Domain-Warped Ridged Turbulence (ไร้รอยต่อ 360°):
   1) bow   — คลื่นกระแทกลมระหว่างดาวสีน้ำเงิน–ไซแอนอ่อน ห่อโค้งด้านหัวแล้วพัดสยายไปด้านหลัง
   2) hp    — เฮลิโอพอสสีฟ้าเทอร์ควอยซ์–มิ้นต์ มีริ้วพลาสมาไหลลู่เป็นหางยาวด้านหลัง
   3) ts/hs — แนวกระแทกปลายและเฮลิโอชีธสีส้ม–ทอง–อำพันเดือดพล่านไหลลงแกนกลางหาง + อนุภาคพลาสมาไหล */
let helio = null;
function helioR(f, kind, th, s) {
  if (kind === 'bow') {
    // คลื่นกระแทกชั้นนอก (Bow Wave) เปิดกว้างห่อด้านหัว ~1.34× เฮลิโอพอส
    const c = Math.max(0.22, Math.cos(th * 0.56));
    return f.a * 1.34 / c * (1 + f.eps * 0.65 * s);
  }
  if (kind === 'hs') {
    // แกนพลาสมาเฮลิโอชีธสีส้มทองไหลต่อจากแนวกระแทกปลายลงไปตามหางเฮลิโอพอส
    const c = Math.max(0.24, Math.cos(th * 0.51));
    return f.a * 0.72 / c * (1 + f.eps * 0.85 * s);
  }
  const g = kind === 'hp' ? 1 / Math.cos(th / 2) : 1 / (1 - 0.5 * Math.sin(th / 2) ** 2);
  return f.a * g * (1 + f.eps * s);
}

const HELIO_NOISE_GLSL = `
float hHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float hNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hHash(i), hHash(i + vec3(1,0,0)), f.x),
        mix(hHash(i + vec3(0,1,0)), hHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hHash(i + vec3(0,0,1)), hHash(i + vec3(1,0,1)), f.x),
        mix(hHash(i + vec3(0,1,1)), hHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float hFbm(vec3 p) {
  float v = 0.0, a = 0.52;
  for (int i = 0; i < 4; i++) {
    v += a * hNoise(p);
    p = p * 2.04 + vec3(13.7, -7.3, 5.1);
    a *= 0.5;
  }
  return v;
}
float hRidge(vec3 p) {
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 3; i++) {
    float n = 1.0 - abs(hNoise(p) * 2.0 - 1.0);
    v += a * n * n;
    p = p * 2.15 + vec3(7.1, 11.3, -4.9);
    a *= 0.52;
  }
  return v;
}`;

function helioPlasmaMat(mode) {
  // mode: 0 = Termination Shock (ส้มทองเดือด), 1 = Heliopause (ฟ้าเทอร์ควอยซ์), 2 = Bow Wave (คลื่นฟ้าอ่อนชั้นนอก), 3 = Heliosheath Tail (หางพลาสมาส้มทอง)
  return new THREE.ShaderMaterial({
    uniforms: {
      uA:    { value: 0.0 },
      uTime: { value: 0.0 },
      uMode: { value: mode }
    },
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float fade;
      attribute vec3 aParam;   // (thNorm, sin(ph), cos(ph)) — ไร้รอยต่อ 360°
      varying float vF;
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = -mv.xyz;
        vN = normalMatrix * normal;
        vF = fade;
        vP = aParam;
        gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uA;
      uniform float uTime;
      uniform float uMode;
      varying float vF;
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vV;
      ${HELIO_NOISE_GLSL}
      void main() {
        float ndv = abs(dot(normalize(vN), normalize(vV)));
        float fres = pow(1.0 - ndv, 2.1);
        float softEdge = smoothstep(0.0, 0.16, ndv);
        float th = vP.x;          // 0 = หัวแนวกระแทก · 1 = ปลายหาง
        vec2 ring = vP.yz;        // (sin(ph), cos(ph)) ไร้รอยต่อ

        // พิกัดพลาสมาไหลจากหัวไปทางหางตามเวลา + domain warp ให้เป็นเกลียวลมสุริยะ
        float spd = uMode < 0.5 ? 0.20 : (uMode < 1.5 ? 0.16 : (uMode < 2.5 ? 0.10 : 0.24));
        vec3 base = vec3(ring * (2.4 + th * 1.4), th * 4.4 - uTime * spd);
        vec3 warp = vec3(
          hFbm(base + vec3(2.1, -1.4, 0.0)) - 0.5,
          hFbm(base + vec3(-3.3, 4.2, 1.7)) - 0.5,
          hFbm(base * 0.8 + vec3(0.0, 2.5, -2.2)) - 0.5
        );
        vec3 q = base + warp * 1.45;
        float turb = hFbm(q);
        float fil  = hRidge(q * 1.35 + vec3(0.0, 0.0, -uTime * spd * 0.7));

        vec3 col = vec3(0.0);
        float intensity = 0.0;

        if (uMode < 0.5) {
          // 0) แนวกระแทกปลาย (Termination Shock): ใจกลางหัวสีน้ำเงินลึกเล็กน้อย → ขอบส้มทองเดือดพล่าน
          float hot = clamp(fil * 0.85 + turb * 0.45, 0.0, 1.35);
          vec3 cDeep = vec3(0.62, 0.14, 0.02);
          vec3 cMid  = vec3(1.00, 0.48, 0.07);
          vec3 cCore = vec3(1.00, 0.90, 0.46);
          col = mix(cDeep, cMid, smoothstep(0.18, 0.66, hot));
          col = mix(col, cCore, smoothstep(0.66, 1.05, hot));
          float noseBlue = (1.0 - smoothstep(0.0, 0.28, th)) * (1.0 - fres);
          col = mix(col, vec3(0.16, 0.52, 0.98), noseBlue * 0.48);
          intensity = (0.04 + 0.26 * pow(fil, 1.4) + 0.44 * fres * (0.55 + 0.72 * turb));
        } else if (uMode < 1.5) {
          // 1) เฮลิโอพอส (Heliopause): พลาสมาสีฟ้าไซแอน–เทอร์ควอยซ์–มิ้นต์ ไหลลู่เป็นหางยาว
          float wave = clamp(fil * 0.82 + turb * 0.45, 0.0, 1.35);
          vec3 cOut  = vec3(0.06, 0.30, 0.82);
          vec3 cCyan = vec3(0.12, 0.84, 0.98);
          vec3 cMint = vec3(0.52, 1.00, 0.90);
          col = mix(cOut, cCyan, smoothstep(0.20, 0.68, wave));
          col = mix(col, cMint, smoothstep(0.68, 1.04, wave));
          float noseGlow = 1.0 - smoothstep(0.0, 0.42, th);
          col = mix(col, vec3(0.36, 0.98, 0.86), noseGlow * 0.38 * fres);
          intensity = (0.036 + 0.22 * pow(fil, 1.5) + 0.46 * fres * (0.55 + 0.75 * turb));
        } else if (uMode < 2.5) {
          // 2) คลื่นกระแทกชั้นนอก (Bow Wave): ริ้วคลื่นสีน้ำเงิน–ฟ้าอ่อนห่อโค้งด้านหน้าแล้วจางหายไปในอวกาศ
          float ribbon = sin(th * 16.0 - uTime * 0.55 + turb * 4.5) * 0.5 + 0.5;
          float wisps = clamp(turb * 0.62 + ribbon * 0.38, 0.0, 1.0);
          vec3 cOuter = vec3(0.08, 0.28, 0.68);
          vec3 cMidB  = vec3(0.26, 0.72, 1.00);
          vec3 cFront = vec3(0.52, 0.96, 0.96);
          col = mix(cOuter, cMidB, smoothstep(0.22, 0.72, wisps));
          col = mix(col, cFront, (1.0 - smoothstep(0.0, 0.38, th)) * wisps * 0.68);
          intensity = (0.028 + 0.36 * pow(fres, 1.25) * (0.50 + 0.80 * wisps)) * softEdge;
        } else {
          // 3) หางพลาสมาเฮลิโอชีธสีส้มทอง (Heliosheath Core Tail): เปลวพลาสมาส้ม–ทองปั่นป่วนลากยาวในแกนหาง
          float flame = clamp(fil * 0.95 + turb * 0.38, 0.0, 1.35);
          vec3 cRed  = vec3(0.74, 0.16, 0.02);
          vec3 cOrg  = vec3(1.00, 0.48, 0.06);
          vec3 cGold = vec3(1.00, 0.88, 0.42);
          col = mix(cRed, cOrg, smoothstep(0.22, 0.68, flame));
          col = mix(col, cGold, smoothstep(0.68, 1.06, flame));
          intensity = (0.05 + 0.34 * pow(fil, 1.5) + 0.28 * fres) * (0.50 + 0.60 * turb);
        }

        float a = intensity * vF * uA;
        if (a < 0.002) discard;
        gl_FragColor = vec4(col * a, a);
        #include <logdepthbuf_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide
  });
}

function buildHelio() {
  const lam = HELIO.nose[0] * DEG, bet = HELIO.nose[1] * DEG;
  const N = new THREE.Vector3(Math.cos(bet) * Math.cos(lam), Math.cos(bet) * Math.sin(lam), Math.sin(bet));
  const marks = HELIO.cross.map(([id, kind, ymd, au]) => {
    const def = CRAFT.find(c => c.id === id), w = { x: 0, y: 0, z: 0 }, ms = Date.parse(ymd + 'T00:00Z');
    smallPos(def, ms, w);
    const r = Math.hypot(w.x, w.y, w.z);
    const th = Math.acos(Math.max(-1, Math.min(1, (w.x * N.x + w.y * N.y + w.z * N.z) / r)));
    return { id, kind, ms, au, w, r: r / AU, th, s: w.z / r, n: null, span: null, txt: null };
  });
  const fit = kind => {
    const [m1, m2] = marks.filter(m => m.kind === kind);
    const unit = { a: 1, eps: 0 };
    const q1 = m1.r / helioR(unit, kind, m1.th, 0), q2 = m2.r / helioR(unit, kind, m2.th, 0);
    const eps = (q2 - q1) / (q1 * m2.s - q2 * m1.s);
    return { a: q1 / (1 + eps * m1.s), eps };
  };
  const E1 = new THREE.Vector3(0, 0, 1).cross(N).normalize(), E2 = new THREE.Vector3().crossVectors(N, E1);
  const group = new THREE.Group();
  group.visible = false;

  const shell = (kind, f, thMin, thMax, mode, order) => {
    const nT = 76, nP = 88, nv = (nT + 1) * (nP + 1);
    const pos = new Float32Array(nv * 3), fade = new Float32Array(nv), param = new Float32Array(nv * 3), idx = [];
    for (let i = 0, k = 0; i <= nT; i++) {
      const uT = i / nT;
      const th = thMin + (thMax - thMin) * uT, ct = Math.cos(th), st = Math.sin(th);
      for (let j = 0; j <= nP; j++, k++) {
        const ph = 2 * Math.PI * j / nP, cp = Math.cos(ph) * st, sp = Math.sin(ph) * st;
        const dx = N.x * ct + E1.x * cp + E2.x * sp, dy = N.y * ct + E1.y * cp + E2.y * sp, dz = N.z * ct + E1.z * cp + E2.z * sp;
        const r = helioR(f, kind, th, dz) * AU / KMU;
        pos[k * 3] = dx * r; pos[k * 3 + 1] = dy * r; pos[k * 3 + 2] = dz * r;
        param[k * 3] = th / Math.PI; param[k * 3 + 1] = Math.sin(ph); param[k * 3 + 2] = Math.cos(ph);
        if (kind === 'hp') fade[k] = 1 - step01(thMax * 0.45, thMax, th);
        else if (kind === 'bow') fade[k] = 1 - step01(thMax * 0.25, thMax, th);
        else if (kind === 'hs') fade[k] = step01(thMin, thMin + 0.42, th) * (1 - step01(thMax * 0.48, thMax, th));
        else fade[k] = 1 - 0.35 * step01(0.55 * Math.PI, Math.PI, th);
      }
    }
    for (let i = 0; i < nT; i++) for (let j = 0; j < nP; j++) {
      const a = i * (nP + 1) + j, b = a + nP + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('fade', new THREE.BufferAttribute(fade, 1));
    geo.setAttribute('aParam', new THREE.BufferAttribute(param, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, helioPlasmaMat(mode));
    m.frustumCulled = false; m.renderOrder = order;
    group.add(m);
    return m;
  };

  const fTS = fit('ts'), fHP = fit('hp');

  // อนุภาคกระแสพลาสมาไหลจากหัวไปหางตามผิวเฮลิโอพอสและเฮลิโอชีธ (คำนวณบน GPU)
  const SN = 460;
  const sPos = new Float32Array(SN * 3), sPh = new Float32Array(SN), sSeed = new Float32Array(SN * 3), sCol = new Float32Array(SN * 3);
  let ss = 9001;
  const sr = () => ((ss = (ss * 1103515245 + 12345) & 0x7fffffff), ss / 0x7fffffff);
  for (let i = 0; i < SN; i++) {
    const isHot = i < SN * 0.42;
    sPh[i] = sr() * 2 * Math.PI;
    sSeed[i * 3] = sr();                                   // เฟสเริ่มต้นตามความยาวหาง
    sSeed[i * 3 + 1] = isHot ? 0.72 + sr() * 0.14 : 0.96 + sr() * 0.14;  // ตัวคูณรัศมีเทียบ fHP
    sSeed[i * 3 + 2] = 1.6 + sr() * 2.4;                   // ขนาดจุด
    if (isHot) { sCol[i * 3] = 1.0; sCol[i * 3 + 1] = 0.58; sCol[i * 3 + 2] = 0.16; }
    else { sCol[i * 3] = 0.24; sCol[i * 3 + 1] = 0.88; sCol[i * 3 + 2] = 0.98; }
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('aPh', new THREE.BufferAttribute(sPh, 1));
  sGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 3));
  sGeo.setAttribute('aCol', new THREE.BufferAttribute(sCol, 3));
  const stream = new THREE.Points(sGeo, new THREE.ShaderMaterial({
    uniforms: {
      uA: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 },
      uN: { value: N }, uE1: { value: E1 }, uE2: { value: E2 },
      uRad: { value: fHP.a * AU / KMU }, uEps: { value: fHP.eps }
    },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float aPh;
      attribute vec3 aSeed;
      attribute vec3 aCol;
      uniform float uA, uTime, uScale, uRad, uEps;
      uniform vec3 uN, uE1, uE2;
      varying vec3 vC;
      varying float vAl;
      void main() {
        float t = fract(aSeed.x + uTime * 0.045);
        float th = 0.08 + t * 2.55;
        vec3 dir = uN * cos(th) + (uE1 * cos(aPh) + uE2 * sin(aPh)) * sin(th);
        float r = uRad * aSeed.y / max(0.24, cos(th * 0.5)) * (1.0 + uEps * dir.z);
        vec4 mv = modelViewMatrix * vec4(dir * r, 1.0);
        vC = aCol;
        vAl = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.55, 1.0, t)) * 0.52 * uA;
        gl_PointSize = clamp(aSeed.z * uScale, 1.4, 6.0);
        gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec3 vC;
      varying float vAl;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float r2 = dot(q, q) * 4.0;
        if (r2 > 1.0) discard;
        float a = exp(-r2 * 4.2) * vAl;
        if (a < 0.002) discard;
        gl_FragColor = vec4(vC * a, a);
        #include <logdepthbuf_fragment>
      }`
  }));
  stream.frustumCulled = false; stream.renderOrder = 22;
  group.add(stream);

  const mk = (cls, html) => { const n = el('div', 'sig-tag ' + cls, html); n.hidden = true; labelLayer.appendChild(n); return n; };
  for (const m of marks) { m.n = mk('hx ' + m.kind, '<i></i><span></span>'); m.span = m.n.querySelector('span'); }
  helio = {
    group, N, marks, k: 0, fit: { ts: fTS, hp: fHP },
    bow: shell('bow', fHP, 0, 126 * DEG, 2, 18),
    hp:  shell('hp',  fHP, 0, 158 * DEG, 1, 19),
    hs:  shell('hs',  fHP, 24 * DEG, 154 * DEG, 3, 20),
    ts:  shell('ts',  fTS, 0, Math.PI,   0, 21),
    stream,
    names: { ts: { n: mk('hs ts', '<b></b>'), txt: null }, hp: { n: mk('hs hp', '<b></b>'), txt: null } }
  };
  scene.add(group);
}
/* ใน updateScene: จางเข้าเมื่อระยะมอง 10→40 AU · จางออก 4,000→20,000 AU (ของในระบบสุริยะเท่านั้น) */
function updateHelio(atHome) {
  if (!helio) return;
  const lg = log10(Math.max(1e-9, camState.dist / AU));
  const k = (S.helio && atHome) ? step01(1, log10(40), lg) * (1 - step01(log10(4000), log10(20000), lg)) : 0;
  helio.k = k;
  helio.group.visible = k > 0.003;
  if (!helio.group.visible) return;
  helio.group.position.set(-origin.x / KMU, -origin.y / KMU, -origin.z / KMU);
  const nowSec = performance.now() * 0.001;
  const px = Math.min(2, (innerHeight / 900) * (renderer.getPixelRatio() || 1));
  for (const m of [helio.ts, helio.hs, helio.hp, helio.bow]) {
    m.material.uniforms.uA.value = k;
    m.material.uniforms.uTime.value = nowSec;
  }
  helio.stream.material.uniforms.uA.value = k;
  helio.stream.material.uniforms.uTime.value = nowSec;
  helio.stream.material.uniforms.uScale.value = px;
}
/* ป้ายชื่อเปลือก: วางที่ผิวเปลือกในทิศขวา/ซ้ายของจอจากดวงอาทิตย์ — มองจากไกลจะตกที่ขอบเปลือกพอดี
   TS ขวา · HP ซ้าย (ทิศเดียวกันสองป้ายห่างกันแค่ช่องว่างระหว่างเปลือก ชนกันทุกครั้ง) · ข้างแรกไม่ได้ค่อยลองอีกข้าง
   ป้ายจุดข้าม: วงกลมตรงตำแหน่งยาน ณ วันข้าม + ชื่อยาน · เปลือก · ปี */
const _hv = new THREE.Vector3();
function updateHelioLabels() {
  if (!helio) return;
  const on = helio.k > 0.3 && S.labels, t = L();
  for (const kind of ['ts', 'hp']) {
    const tg = helio.names[kind], n = tg.n;
    if (!on) { setNodeHidden(n, true); continue; }
    const nm = kind === 'ts' ? t.tsName : t.hpName;
    if (tg.txt !== nm) { n.firstChild.textContent = nm; tg.txt = nm; }
    const w = labelWidth(nm, 7.4);
    let ok = false;
    for (const sg of kind === 'ts' ? [1, -1] : [-1, 1]) {
      const th = Math.acos(Math.max(-1, Math.min(1, sg * _cR.dot(helio.N))));
      if (kind === 'hp' && th > 135 * DEG) continue;          // ด้านหางเปิดโล่ง ไม่มีผิวให้วาง
      const r = sg * helioR(helio.fit[kind], kind, th, sg * _cR.z) * AU;
      _sW.x = _cR.x * r; _sW.y = _cR.y * r; _sW.z = _cR.z * r;
      if (scrOf(toScene(_sW, _hv), _sc) && _sc.x > 0 && _sc.x < innerWidth && _sc.y > 0 && _sc.y < innerHeight &&
          claimLabel(_sc.x, _sc.y, w, 16)) { ok = true; break; }
    }
    if (ok) { setNodeHidden(n, false); posLabel(n, _sc.x, _sc.y); }
    else setNodeHidden(n, true);
  }
  for (const m of helio.marks) {
    if (!on) { setNodeHidden(m.n, true); continue; }
    const s = t.hxFmt.replace('{c}', REG[m.id].def.nm[S.lang]).replace('{s}', m.kind === 'ts' ? t.tsName : t.hpName)
      .replace('{y}', String(new Date(m.ms).getUTCFullYear() + (S.lang === 'th' ? 543 : 0)));
    if (s !== m.txt) { m.span.textContent = s; m.txt = s; }
    const w = labelWidth(s, 5.7) + 4;
    if (scrOf(toScene(m.w, _hv), _sc) && _sc.x > -10 && _sc.x < innerWidth && _sc.y > 0 && _sc.y < innerHeight &&
        claimLabel(_sc.x - 5 + w / 2, _sc.y, w, 14)) {
      setNodeHidden(m.n, false); posLabel(m.n, _sc.x, _sc.y, true);
    } else setNodeHidden(m.n, true);
  }
}

/* ══ ลำดับการโหลด ════════════════════════════════════════════════════ */
// tiny ใช้กับโฟบอสและไดมอสเท่านั้น — สองดวงนี้มีรูปทรงจริงแล้ว (6.20) กล้องเข้าไปได้ใกล้ จึงต้องใหญ่ตาม
const TEXSIZE = { big: [896, 448], mid: [640, 320], small: [512, 256], moon: [320, 160], tiny: [1024, 512] };
const BIG = ['earth', 'jupiter'], MID = ['mars', 'saturn', 'mercury', 'venus'];
const DISC_LON = { earth: (100 + 180) / 360 * 2 * Math.PI };   // แผ่นกลมของโลกหันเอเชียตะวันออกเฉียงใต้เข้าหาผู้ดู

/* q = ตัวหารความละเอียด (4 = ฉบับย่อสำหรับโชว์ก่อน, 1 = ฉบับเต็ม) */
function texSizeOf(id, q) {
  const s = BIG.includes(id) ? TEXSIZE.big : MID.includes(id) ? TEXSIZE.mid : TEXSIZE.small;
  return [Math.max(64, Math.round(s[0] / q)), Math.max(32, Math.round(s[1] / q))];
}

function textureJobs(q) {
  q = q || 1;
  const jobs = [];
  for (const b of BODIES) {
    jobs.push({ label: b.nm, run: () => {
      const [w, h] = texSizeOf(b.id, q);
      b._tex = PAINTERS[b.id](w, h);
      if (b.id === 'earth') b._clouds = PAINTERS.earthClouds(Math.round(384 / q), Math.round(192 / q));
    }});
  }
  const tints = {
    phobos: [128, 116, 104], deimos: [140, 128, 116], rhea: [200, 196, 188],
    titania: [162, 152, 144], oberon: [140, 130, 124], triton: [206, 198, 188], charon: [150, 142, 134]
  };
  for (const m of MOONS) {
    jobs.push({ label: m.nm, run: () => {
      const base = (m.radius < 50 ? TEXSIZE.tiny : TEXSIZE.moon);
      const [w, h] = [Math.max(48, Math.round(base[0] / q)), Math.max(24, Math.round(base[1] / q))];
      m._tex = PAINTERS[m.id]
        ? PAINTERS[m.id](w, h)
        : PAINTERS.rocky(w, h, tints[m.id] || [140, 132, 124], m.radius < 50 ? 150 : 260);
    }});
  }
  jobs.push({ label: { th:'วัตถุขนาดเล็ก', en:'Small bodies' }, run: () => {
    // พื้นผิวร่วมสี่แบบ: หินสว่าง · หินคาร์บอนคล้ำ · น้ำแข็ง · นิวเคลียสดาวหาง
    const R = (w, h, tint, n) => PAINTERS.rocky(Math.max(64, Math.round(w / q)), Math.max(32, Math.round(h / q)), tint, n);
    const shared = {
      rock: R(256, 128, [150, 142, 132], 240),
      dark: R(256, 128, [74, 70, 66], 240),
      ice:  R(256, 128, [206, 200, 192], 170),
      nuc:  R(192, 96, [66, 62, 60], 130)
    };
    for (const s of SMALL) {
      const lum = ((s.color >> 16 & 255) * 0.3 + (s.color >> 8 & 255) * 0.6 + (s.color & 255) * 0.1) / 255;
      s._tex = (s.kind === 'comet' || s.kind === 'ism') ? shared.nuc
             : (s.kind === 'tno' || s.kind === 'dwarf') ? shared.ice
             : (lum < 0.35 ? shared.dark : shared.rock);
    }
  }});
  return jobs;
}

/* วาดฉบับเต็มทับลงผ้าใบเดิม แล้วบอก GPU ให้อัปโหลดใหม่
   (ใช้ผ้าใบใบเดิมเพื่อไม่ต้องไล่เปลี่ยน material ของทุกวัตถุที่ใช้ร่วมกัน) */
function upgradeCanvas(oldCv, newCv, tex) {
  oldCv.width = newCv.width;
  oldCv.height = newCv.height;
  oldCv.getContext('2d').drawImage(newCv, 0, 0);
  if (tex) tex.needsUpdate = true;
}

async function refineTextures() {
  const step = () => yieldToPaint();
  for (const b of BODIES) {
    const [w, h] = texSizeOf(b.id, 1);
    if (b._hdLoaded) continue;
    if (b._tex.width >= w) continue;
    upgradeCanvas(b._tex, PAINTERS[b.id](w, h), b._map);
    if (b.id === 'earth' && b._clouds && REG.earth.clouds && !b._hdLoaded) {
      upgradeCanvas(b._clouds, PAINTERS.earthClouds(384, 192), REG.earth.clouds.material.map);
    }
    b._disc = discPreview(b._tex, 96, DISC_LON[b.id]);
    b._discURL = renderModelThumb(b.id) || b._disc.toDataURL('image/png');
    await step();
  }
  for (const m of MOONS) {
    if (m._hdLoaded) continue;
    const base = (m.radius < 50 ? TEXSIZE.tiny : TEXSIZE.moon);
    if (m._tex.width >= base[0]) continue;
    const tints = {
      phobos: [128, 116, 104], deimos: [140, 128, 116], dimorphos: [146, 136, 124],
      rhea: [200, 196, 188],
      titania: [162, 152, 144], oberon: [140, 130, 124], triton: [206, 198, 188], charon: [150, 142, 134]
    };
    const neo = PAINTERS[m.id] ? PAINTERS[m.id](base[0], base[1])
      : PAINTERS.rocky(base[0], base[1], tints[m.id] || [140, 132, 124], m.radius < 50 ? 150 : 260);
    upgradeCanvas(m._tex, neo, m._map);
    m._disc = discPreview(m._tex, 96);
    m._discURL = renderModelThumb(m.id) || m._disc.toDataURL('image/png');
    await step();
  }
  // วัตถุขนาดเล็กใช้ผ้าใบร่วมกันสี่ผืน อัปเกรดผ้าใบก็อัปเกรดครบทุกดวงพร้อมกัน
  // 1024×512 เพราะรอบรูปทรงจริง (6.20) กล้องเข้าไปใกล้ผิวก้อนหินได้จริง ๆ แล้ว
  // ของเดิม 256×128 พอแปะบนรูปทรงจริงจะเห็นเป็นบล็อกสี่เหลี่ยมชัดมาก
  const specs = [
    [[1024, 512, [150, 142, 132], 240], s => s.kind === 'asteroid' && lum(s) >= 0.35],
    [[1024, 512, [74, 70, 66], 240],    s => s.kind === 'asteroid' && lum(s) < 0.35],
    [[1024, 512, [206, 200, 192], 170], s => s.kind === 'tno' || s.kind === 'dwarf'],
    [[1024, 512, [66, 62, 60], 130],    s => s.kind === 'comet' || s.kind === 'ism']
  ];
  function lum(s) {
    return ((s.color >> 16 & 255) * 0.3 + (s.color >> 8 & 255) * 0.6 + (s.color & 255) * 0.1) / 255;
  }
  for (const [args, pick] of specs) {
    const one = SMALL.find(pick);
    if (!one || one._tex.width >= args[0]) continue;
    upgradeCanvas(one._tex, PAINTERS.rocky(args[0], args[1], args[2], args[3]), texCache.get(one._tex));
    for (const s of SMALL) if (pick(s) && !s._hdLoaded) {
      s._disc = discPreview(s._tex, 96);
      s._discURL = renderModelThumb(s.id) || s._disc.toDataURL('image/png');
    }
    await step();
  }
  if (!$('#pane-info').hidden) renderInfo();
}

function prepareData() {
  for (const b of BODIES) { REG[b.id] = null; ORDER.push(b.id); }
  for (const m of MOONS) ORDER.push(m.id);
  // ฐานพิกัดระนาบศูนย์สูตรของดาวแม่ สำหรับวงโคจรดวงจันทร์
  // วัตถุจิ๋วก็ต้องมีด้วย เพราะดิดีมอสมีดวงจันทร์ของตัวเอง (ไดมอร์ฟอส)
  const bases = {};
  const defById = {};
  for (const b of BODIES) { bases[b.id] = equatorBasis(b.tilt, b.axisNode); defById[b.id] = b; }
  for (const c of CRAFT) {
    ORDER.push(c.id);
    c.radius = c.span / 2000;                  // ครึ่งหนึ่งของขนาดตัวยาน หน่วยกิโลเมตร
    c.tilt = 0; c.axisNode = 0;
  }
  satPrepare();                              // ดาวเทียมรอบโลก (sats.js)
  for (const s of SMALL) {
    ORDER.push(s.id);
    s.tilt = s.tilt || 0; s.axisNode = s.axisNode || 0;     // ดิดีมอสตั้งขั้วหมุนจริงไว้ใน data.js
    bases[s.id] = equatorBasis(s.tilt, s.axisNode);
    defById[s.id] = s;
    // ระยะมองที่ควรเห็นวัตถุนี้: อ้างจากขนาดวงโคจร (ไฮเพอร์โบลาใช้ระยะใกล้สุด)
    s._ref = (s.el.e < 1 ? s.aAU : s.q) * AU;
  }
  farPrepare();
  let seed = 1;
  for (const m of MOONS) {
    m._basis = bases[m.parent];
    m._phase = (seed = (seed * 9301 + 49297) % 233280) / 233280 * 6.283;
    m.kind = 'moon';
    m.rotH = m.period * 24;                 // ดวงจันทร์เหล่านี้หันด้านเดิมเข้าหาดาวแม่
    // บริวารปกติหมุนรอบแกนที่เกือบตรงกับขั้วของดาวแม่ ไม่ใช่ขั้วของสุริยวิถี — แต่ดวงจันทร์ของโลก
    // เอียงจากสุริยวิถีแค่ 1.5° และไทรทันโคจรสวนทาง จึงใส่ธงเฉพาะดวงที่ขั้วตามดาวแม่จริง ๆ
    const par = m.poleFromParent ? defById[m.parent] : null;
    m.tilt = par ? (par.tilt || 0) : (m.tilt || 0);
    m.axisNode = par ? (par.axisNode || 0) : (m.axisNode || 0);
    m.glow = '#' + m.color.toString(16).padStart(6, '0');
  }
}

function buildAll() {
  for (const b of BODIES) {
    REG[b.id] = makeBody(b, false);
    b._disc = discPreview(b._tex, 96, DISC_LON[b.id]);
    b._discURL = b._disc.toDataURL('image/png');
    if (b.id !== 'sun') { orbitLine(REG[b.id]); trailLine(REG[b.id]); }
  }
  for (const c of CRAFT) {
    REG[c.id] = makeCraft(c);
    c._disc = craftDisc(c.color, 96);
    c._discURL = c._disc.toDataURL('image/png');
    if (c.special !== 'l2') {                  // ลำที่อยู่ L2 ไม่วาดวงโคจร เพราะมันเกาะไปกับโลก
      orbitLine(REG[c.id]);
      REG[c.id].line.material.opacity = REG[c.id]._baseOp = c.powered ? 0.2 : 0.34;
    }
    trailLine(REG[c.id]);
  }
  for (const s of SAT_LIST) {
    REG[s.id] = makeSat(s);
    s._disc = craftDisc(s.color, 96);
    s._discURL = s._disc.toDataURL('image/png');
  }
  slBuild();                                   // จุดสตาร์ลิงก์ (ว่างไว้จนกว่าจะเปิดชั้น)
  for (const s of SMALL) {
    REG[s.id] = makeBody(s, false);
    s._disc = discPreview(s._tex, 96);
    s._discURL = s._disc.toDataURL('image/png');
    orbitLine(REG[s.id]);
    REG[s.id].line.material.opacity = REG[s.id]._baseOp = 0.24;
    trailLine(REG[s.id]);
  }
  for (const m of MOONS) {
    REG[m.id] = makeBody(m, true);
    REG[m.id].parent = m.parent;
    m._disc = discPreview(m._tex, 96);
    m._discURL = m._disc.toDataURL('image/png');
    orbitLine(REG[m.id]);
    trailLine(REG[m.id]);
  }
  for (const f of FAR) {
    REG[f.id] = makeFar(f);
    farRecs.push(REG[f.id]);
    f._disc = farDisc(f, 96);
    f._discURL = f._disc.toDataURL('image/png');
  }
  for (const id of GOTO_IDS) REG[id] = makeGotoRec(id);
  updatePositions(S.time);
  setupShadows();
  for (const id in REG) if (REG[id].line) refreshOrbit(REG[id], S.time);
  // ทยอยเรนเดอร์รูปโมเดล 3 มิติเฉพาะเวลาว่างทีละ 1 ชิ้น (ไม่บล็อกหน้าจอตอนเปิดเว็บ)
  setTimeout(() => {
    for (const b of BODIES) enqueueThumb(b.id);
    for (const m of MOONS) enqueueThumb(m.id);
    for (const c of CRAFT) enqueueThumb(c.id);
    for (const s of SMALL) enqueueThumb(s.id);
    for (const s of SAT_LIST) enqueueThumb(s.id);
  }, 1500);
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.12, (now - last) / 1000);
  last = now;

  const tPrev = S.time;
  if (S.playing) {
    if (S.live && S.rateIdx === 0 && S.sign > 0) S.time = Date.now();
    else S.time += dt * 1000 * RATES[S.rateIdx].s * S.sign;
  }
  // เวลากระโดด (เลือกวันที่ · ปุ่มตอนนี้ · เปิดลิงก์ที่แชร์มา) → ร่องรอยเดิมใช้ต่อไม่ได้
  if (Math.abs(S.time - tPrev) > Math.max(3000, 5000 * dt * RATES[S.rateIdx].s)) clearTrails();
  updatePositions(S.time);
  updateOrigin(dt);
  updateViewWish();
  updateZoomAnim(dt);
  updateCamGlide(dt);
  updateCamMove(dt);
  if (hostSky) hostSky.visible = false;        // เปิดใหม่เฉพาะเฟรมที่หลุมดำนอกกาแล็กซีโผล่อยู่
  updateScene(dt);
  updateTrails();
  updateWarpFx(dt);
  applyCamera(dt);
  resetLabelBoxes();
  updateLabels();
  updateSignal(dt);                 // ต้องหลัง applyCamera (ใช้ทิศกล้องของเฟรมนี้) และหลังป้ายวัตถุ (ให้ป้ายวัตถุจองที่ก่อน)
  updateHelioLabels();
  reserveFarImages();
  updateGalaxyMarks();
  updateFarLabels();
  updateSkyLabels();
  updateDeep();
  updateExo();
  renderFrame();
  updateScaleBar();

  liveT += dt;
  if (liveT > 0.25) {
    liveT = 0;
    syncConsole();
    updateLive();
    if (!$('#pane-tools').hidden) updateTools();
    if (!$('#pane-sky').hidden) updateSky();
    if (SIG.on) sigFacts();
  }
  hashT += dt;
  if (hashT > 1.2) { hashT = 0; writeHash(); }
}

/* วาดสามชั้นเรียงจากไกลไปใกล้ — แยกออกมาเพื่อให้ปุ่มบันทึกภาพเรียกซ้ำได้ */
function renderFrame() {
  // มีหลุมดำในภาพ: วาดฉากหลังลงภาพพักก่อน → เดินรังสี (ดึงฉากหลังไปดัด) → ซ้อนลงจอทึบทั้งผืน
  const bh = !!(glowRec && glowRec.holder.visible);
  if (bh) { kerrCamPose(glowRec); bgTarget(); }
  renderer.clear();
  if (deepFade > 0.01) renderer.render(deepScene, deepCam);
  if (galFade > 0.01) renderer.render(galScene, galCam);
  if (starFade > 0.01) renderer.render(skyScene, skyCam);
  if (starFadeR > 0.01) renderer.render(starScene, starCam);
  renderer.clearDepth();
  renderer.render(scene, camera);
  if (bh && bhRender()) bhComposite();  // ซ้อนหลุมดำ + แสงฟุ้ง
}

/* คืนคิวให้เบราว์เซอร์วาดหน้าจอโดยไม่ใช้ requestAnimationFrame
   เพราะ rAF จะถูกหน่วงเหลือ 1 ครั้ง/วินาที เมื่อแท็บไม่ได้อยู่หน้าสุด */
function yieldToPaint() {
  return new Promise(r => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => r();
    ch.port2.postMessage(0);
  });
}

async function boot() {
  const bar = $('#loadBar'), txt = $('#loadTxt');
  const step = (i, n, name) => {
    bar.style.width = (i / n * 100).toFixed(1) + '%';
    txt.textContent = (S.lang === 'th' ? 'กำลังสร้างพื้นผิว · ' : 'Painting surfaces · ') + name + `  ${i}/${n}`;
    return yieldToPaint();
  };
  initScene();
  prepareData();
  readHash();                       // ลิงก์ที่แชร์มากำหนดภาษา เวลา เป้าหมาย และกล้อง
  const jobs = textureJobs(4);      // รอบแรกวาดฉบับย่อ ให้ฉากขึ้นเร็วที่สุด
  for (let i = 0; i < jobs.length; i++) {
    await step(i, jobs.length, jobs[i].label[S.lang]);
    jobs[i].run();
  }
  txt.textContent = S.lang === 'th' ? 'กำลังประกอบฉาก' : 'Assembling scene';
  bar.style.width = '100%';
  await yieldToPaint();

  buildAll();
  buildLabels();
  buildStarLabels();
  buildConsLabels();
  initControls();
  initUI();
  applyLang();
  camState.dist = defaultDist(S.focus);
  setFocus(S.focus, true);
  if (S.sats) satEnsure();          // ตัวคำนวณวงโคจรดาวเทียม (CDN) + TLE ล่าสุด — โหลดเบื้องหลัง ไม่ต้องรอ
  if (S.starlink) starlinkEnsure();
  if (pendingGo) {                  // ลิงก์ที่แชร์มาจากที่ไกลบ้าน — ไปยืนที่เดิมทันที
    const n = pendingGo.kind === "s" ? STARS.length : pendingGo.kind === "x" ? EXO.length : deepSprites.length;
    if (pendingGo.i >= 0 && pendingGo.i < n) flyTo(pendingGo.kind, pendingGo.i, { instant: true });
    pendingGo = null;
  }
  if (hashDist) camState.dist = Math.max(focusRadius(S.focus) * 1.22, Math.min(MAX_DIST, hashDist));
  syncConsole();
  // คอมไพล์เชเดอร์ของทุกฉากไว้ก่อน (รวมวัตถุที่ยังซ่อนอยู่) — ไม่งั้นจะไปค้างตอนซูมออกไปดูกาแล็กซีหรือบินไปหาหลุมดำครั้งแรก
  txt.textContent = S.lang === 'th' ? 'กำลังเตรียมกราฟิก' : 'Preparing graphics';
  refreshHudRects();
  applyCamera(0);
  for (const [sc, cam] of [[scene, camera], [skyScene, skyCam], [starScene, starCam], [galScene, galCam], [deepScene, deepCam]]) {
    await yieldToPaint();
    renderer.compile(sc, cam);
  }
  // ท่อวาดหลุมดำ (ดัดแสงทั้งจอ + แสงฟุ้ง) — คอมไพล์ตามเป้าหมายที่จะวาดจริง
  // (เป้าหมายทุกผืนเข้ารหัสสีแบบเดียวกับจอ โปรแกรมที่คอมไพล์ไว้ข้างบนจึงใช้กับเป้าหมายเหล่านั้นได้เลย)
  glowInit();
  for (const m of [bhLens, glowAdd, glowCut, glowBlur, bgDown]) {
    glowQuad.material = m;
    renderer.compile(glowScene, glowCam);
  }
  // วาดมุมมองทั้งกาแล็กซีหนึ่งเฟรมไว้ใต้หน้าโหลด พื้นผิวของฉากไกลจะขึ้นการ์ดจอไว้ก่อน แล้วค่อยคืนกล้อง
  {
    const keep = [camState.dist, camState.az, camState.el];
    camState.dist = 125000 * LY; camState.az = Math.PI; camState.el = 0.9;
    updateOrigin(0); updateScene(0); applyCamera(0); updateDeep(); renderFrame();
    [camState.dist, camState.az, camState.el] = keep;
    updateOrigin(0); updateScene(0); applyCamera(0); updateDeep();
    await yieldToPaint();
  }
  if (pendingSig) {                 // ลิงก์ที่แชร์ตอนการ์ดสัญญาณเปิดอยู่ — เปิดการ์ดเดิมให้เลย
    if (STORIES[pendingSig]) openSignal(null, pendingSig, { link: true });
    else openSignal(pendingSig, null, { link: true });
    pendingSig = null;
  }
  requestAnimationFrame(loop);
  setTimeout(() => { $('#loading').classList.add('gone'); }, 220);
  setTimeout(() => { $('#loading').remove(); }, 1200);
  // ฉากขึ้นแล้ว — ค่อยวาดพื้นผิวฉบับเต็มทับทีละผืนอยู่เบื้องหลัง + ทยอยโหลดภาพ 2K ของดาวหลัก
  setTimeout(() => { preloadMainHD(); }, 500);
  setTimeout(() => { refineTextures(); }, 900);
  setTimeout(() => { preloadAllShapes(); }, 600);
  setTimeout(() => { const h = $('#hint'); if (h) h.style.opacity = '0'; }, 9000);
}

/* ── อนิเมชันการขยับแบบว้าว (Liquid Pill · Elastic Switch · Hologram · Spotlight · Warp) ── */
let _tabPill = null;
function syncTabPill() {
  const tabs = $('.tabs');
  if (!tabs || !_tabPill) return;
  const on = tabs.querySelector('button.on');
  if (!on || on.offsetWidth === 0) return;
  _tabPill.style.width = on.offsetWidth + 'px';
  _tabPill.style.transform = `translateX(${on.offsetLeft}px)`;
}

function syncSegPill(seg) {
  if (!seg) return;
  const pill = seg.querySelector('.seg-pill'), on = seg.querySelector('button.on');
  if (!pill) return;
  if (!on || on.offsetWidth === 0) { pill.style.opacity = '0'; return; }
  pill.style.opacity = '1';
  pill.style.width = on.offsetWidth + 'px';
  pill.style.transform = `translateX(${on.offsetLeft}px)`;
}

function attachSegPill(seg) {
  if (!seg) return;
  seg.classList.add('has-pill');
  if (!seg.querySelector('.seg-pill')) {
    const p = el('span', 'seg-pill');
    p.setAttribute('aria-hidden', 'true');
    seg.prepend(p);
  }
  requestAnimationFrame(() => syncSegPill(seg));
}

function holoReveal(root) {
  if (!root || lessMotion()) return;
  const kids = Array.from(root.children).filter(n => !n.hidden);
  for (let i = 0; i < kids.length; i++) {
    kids[i].classList.remove('holo-in');
    kids[i].style.setProperty('--hi', Math.min(i, 8));
  }
  requestAnimationFrame(() => {
    for (let i = 0; i < kids.length; i++) kids[i].classList.add('holo-in');
    root.querySelectorAll('.seg.has-pill').forEach(syncSegPill);
  });
}

const WARP = {
  cv: null, ctx: null, w: 0, h: 0, val: 0, pulse: 0, fovNow: 48, active: false,
  stars: Array.from({ length: 130 }, () => ({
    a: Math.random() * Math.PI * 2,
    r: 0.16 + Math.random() * 0.78,
    sp: 0.65 + Math.random() * 1.1,
    len: 0.55 + Math.random() * 0.9,
    t: Math.random()
  }))
};

function triggerWarpPulse(strength) {
  if (lessMotion()) return;
  WARP.pulse = Math.max(WARP.pulse, strength || 0.65);
}

function resizeWarpFx() {
  if (!WARP.cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  WARP.w = innerWidth; WARP.h = innerHeight;
  WARP.cv.width = Math.max(1, Math.floor(WARP.w * dpr));
  WARP.cv.height = Math.max(1, Math.floor(WARP.h * dpr));
  if (WARP.ctx) WARP.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function updateWarpFx(dt) {
  const red = lessMotion();
  let target = 0;
  if (!red) {
    if (trans.on && trans.dur >= 0.45) {
      const bell = Math.pow(Math.sin(Math.PI * Math.max(0, Math.min(1, trans.t))), 1.3);
      const scaleK = trans.peak > 0 ? 1.0 : Math.min(0.85, 0.35 + trans.dur * 0.24);
      target = Math.max(target, bell * scaleK);
    }
    if (WARP.pulse > 0.005) {
      target = Math.max(target, WARP.pulse);
      WARP.pulse *= Math.exp(-dt * 4.2);
    } else {
      WARP.pulse = 0;
    }
  } else {
    WARP.pulse = 0;
  }
  WARP.val += (target - WARP.val) * (dt > 0 ? 1 - Math.exp(-dt * 11) : 1);
  if (WARP.val < 0.002 && target === 0) WARP.val = 0;

  // ปรับมุมมองกล้อง (FOV kick) เล็กน้อยระหว่างวาร์ป แล้วคืนค่า 48° นุ่ม ๆ
  const fovGoal = 48 + WARP.val * 10.5;
  if (Math.abs(fovGoal - WARP.fovNow) > 0.015 || (WARP.val === 0 && WARP.fovNow !== 48)) {
    WARP.fovNow = fovGoal;
    camera.fov = skyCam.fov = galCam.fov = starCam.fov = deepCam.fov = fovGoal;
    skyCam.updateProjectionMatrix();
  }

  // วาดเส้นแสงวาร์ปบนผืนผ้าใบเฉพาะตอนที่กำลังบินจริง (ตอนนิ่งกิน 0%)
  if (!WARP.ctx) return;
  if (WARP.val <= 0.008) {
    if (WARP.active) { WARP.ctx.clearRect(0, 0, WARP.w, WARP.h); WARP.active = false; }
    return;
  }
  WARP.active = true;
  const g = WARP.ctx, w = WARP.w, h = WARP.h, cx = w * 0.5, cy = h * 0.5;
  const maxR = Math.hypot(cx, cy);
  const hud = hudRgbStr || '84,224,182';
  g.clearRect(0, 0, w, h);

  // เงาแสงขอบจอบาง ๆ ระหว่างเร่งความเร็ว
  const vig = g.createRadialGradient(cx, cy, maxR * 0.42, cx, cy, maxR);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(${hud},${(WARP.val * 0.14).toFixed(3)})`);
  g.fillStyle = vig;
  g.fillRect(0, 0, w, h);

  // เส้นแสงดาวพุ่งออกจากจุดศูนย์กลาง
  g.lineCap = 'round';
  for (const s of WARP.stars) {
    s.r += dt * (0.55 + WARP.val * 2.4) * s.sp;
    if (s.r > 1.15) { s.r = 0.12 + Math.random() * 0.25; s.a = Math.random() * Math.PI * 2; }
    const ca = Math.cos(s.a), sa = Math.sin(s.a);
    const r1 = s.r * maxR;
    const r0 = Math.max(maxR * 0.1, r1 - (26 + WARP.val * 125) * s.len * s.r);
    const alpha = Math.min(0.82, WARP.val * (s.r - 0.1) * 1.15);
    if (alpha <= 0.01) continue;
    g.strokeStyle = s.t < 0.35 ? `rgba(${hud},${alpha.toFixed(3)})` : `rgba(235,245,255,${alpha.toFixed(3)})`;
    g.lineWidth = 0.8 + s.r * 1.5;
    g.beginPath();
    g.moveTo(cx + ca * r0, cy + sa * r0);
    g.lineTo(cx + ca * r1, cy + sa * r1);
    g.stroke();
  }
}

function initWowMotion() {
  // 1. Liquid Pill บนแถบแท็บด้านบน
  const tabs = $('.tabs');
  if (tabs && !tabs.querySelector('.tab-pill')) {
    tabs.classList.add('has-pill');
    _tabPill = el('span', 'tab-pill');
    _tabPill.setAttribute('aria-hidden', 'true');
    tabs.prepend(_tabPill);
    requestAnimationFrame(syncTabPill);
    addEventListener('resize', () => {
      syncTabPill();
      document.querySelectorAll('.seg.has-pill').forEach(syncSegPill);
      resizeWarpFx();
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTabPill);
  }

  // 2. คลื่นแสง (Ripple) เมื่อกดเปิดสวิตช์ .sw ทุกตัวในหน้า
  document.addEventListener('click', e => {
    if (lessMotion()) return;
    const row = e.target.closest('.row, .lp-row');
    const sw = e.target.closest('.sw') || (row && row.querySelector('.sw'));
    if (!sw) return;
    requestAnimationFrame(() => {
      if (!sw.classList.contains('on')) return;
      const ring = el('i', 'sw-ring');
      ring.setAttribute('aria-hidden', 'true');
      sw.appendChild(ring);
      setTimeout(() => ring.remove(), 500);
    });
  });

  // 3. แสงสะท้อนกระจกตามเมาส์ (แคช rect ตอนเมาส์เข้า + อัปเดตตัวแปรเฉพาะบน .glass-spot ไม่กระตุ้น recalc ทั้งแผง)
  for (const sel of ['#rail', '#layersPop']) {
    const box = $(sel);
    if (!box || box.querySelector(':scope > .glass-spot')) continue;
    const spot = el('div', 'glass-spot');
    spot.setAttribute('aria-hidden', 'true');
    box.appendChild(spot);
    let cachedRect = null;
    box.addEventListener('pointerenter', () => { cachedRect = box.getBoundingClientRect(); }, { passive: true });
    addEventListener('resize', () => { cachedRect = null; });
    box.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if (!cachedRect) cachedRect = box.getBoundingClientRect();
      spot.style.setProperty('--mx', (e.clientX - cachedRect.left).toFixed(0) + 'px');
      spot.style.setProperty('--my', (e.clientY - cachedRect.top).toFixed(0) + 'px');
    }, { passive: true });
  }

  // 4. ผืนผ้าใบเส้นแสงวาร์ปข้ามดาว (#warpFx)
  const stage = $('#stage');
  if (stage && !$('#warpFx')) {
    WARP.cv = el('canvas');
    WARP.cv.id = 'warpFx';
    WARP.cv.setAttribute('aria-hidden', 'true');
    stage.appendChild(WARP.cv);
    WARP.ctx = WARP.cv.getContext('2d');
    resizeWarpFx();
  }
}

if (typeof THREE === 'undefined') {
  $('#loadTxt').textContent = 'ไม่สามารถโหลด three.js ได้ — ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต';
} else {
  boot();
}
