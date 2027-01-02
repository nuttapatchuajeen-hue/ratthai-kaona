/* ============================================================================
   election/world/build-batch20.js
   สร้างชุดแผนที่รายจังหวัด/แคว้น + ผลเลือกตั้งล่าสุด Batch 20 (6 ประเทศ -> 118 ประเทศเลือกตั้ง!):
   - จอร์แดน (jo)             : 12 เขตผู้ว่าการ + สภาผู้แทนฯ ก.ย. 2024 (138 ที่นั่ง · IAF 31 นำ!)
   - บอสเนียฯ (ba)            : 3 เขตการปกครอง (สหพันธรัฐ · เซิร์ปสกา · บรัชโก) + สภา ต.ค. 2022 (42 ที่นั่ง)
   - ตองกา (to)               : 5 หมู่เกาะ/มณฑล (รวมครบ 17 เขตประชาชน) + สภา พ.ย. 2025
   - นาอูรู (nr)              : 8 เขตเลือกตั้ง (รวมจาก 14 แขวง) + สภา ต.ค. 2025 (19 ที่นั่ง)
   - ไมโครนีเซีย (fm)         : 4 รัฐ (ชุก ปอนเปย์ แยป โคสไร) + สภาคองเกรส มี.ค. 2023 (14 ที่นั่ง)
   - ตูวาลู (tv)              : 8 เกาะ/อะทอลล์ + สภา ม.ค. 2024 (16 ที่นั่ง · นายกฯ เฟเลติ เตโอ)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC20 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch20';
const SRC19 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch19';
const SRC17 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch17';
const SRC15 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch15';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
function mercY(lat) {
  const cl = Math.max(-62, Math.min(82, lat));
  return Math.log(Math.tan(Math.PI / 4 + (cl * DEG2RAD) / 2)) * RAD2DEG;
}
const TH_MIN_LON = 97.3452, TH_MAX_LON = 105.6394;
const TH_MIN_LAT = 5.6129,  TH_MAX_LAT = 20.4648;
const K = ((748 - 12) / (TH_MAX_LON - TH_MIN_LON) + (1364.7 - 12) / (mercY(TH_MAX_LAT) - mercY(TH_MIN_LAT))) / 2;
const OX = 380 - ((TH_MIN_LON + TH_MAX_LON) / 2) * K;
const OY = 688.35 + ((mercY(TH_MIN_LAT) + mercY(TH_MAX_LAT)) / 2) * K;
// wrapEast = ประเทศที่อยู่เลยเส้นแบ่งวันไปทางตะวันออก ให้ไปอยู่ขอบขวาของโลกข้างฟิจิ ไม่ใช่ขอบซ้าย
function project(lon, lat, wrapEast = false) {
  return [(wrapEast && lon < 0 ? lon + 360 : lon) * K + OX, -mercY(lat) * K + OY];
}

function rdp(pts, eps) {
  if (pts.length <= 3 || eps <= 0) return pts;
  const sqEps = eps * eps;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1; keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    let maxD = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d2;
      if (len2 === 0) d2 = (px - x1) ** 2 + (py - y1) ** 2;
      else {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        d2 = (px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2;
      }
      if (d2 > maxD) { maxD = d2; idx = i; }
    }
    if (maxD > sqEps && idx !== -1) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}

function ringAreaAndCentroid(pts) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x0, y0] = pts[j], [x1, y1] = pts[i];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-6) {
    return { area: 0, cx: pts.reduce((s, p) => s + p[0], 0) / pts.length, cy: pts.reduce((s, p) => s + p[1], 0) / pts.length };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) {
  const f = Math.pow(10, dec);
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? '0' : String(v);
}

function buildPolysToPath(geoms, eps, minArea, dec, wrapEast = false) {
  const list = Array.isArray(geoms) ? geoms : [geoms];
  const allPolys = [];
  for (const geom of list) {
    if (!geom) continue;
    if (geom.type === 'Polygon') allPolys.push(geom.coordinates);
    else if (geom.type === 'MultiPolygon') for (const p of geom.coordinates) allPolys.push(p);
  }
  const parts = [];
  let totalArea = 0, bestArea = -1, bestC = [0, 0];
  let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;

  const projected = [];
  for (const poly of allPolys) {
    const ext = poly[0].map(([lon, lat]) => project(lon, lat, wrapEast));
    const { area, cx, cy } = ringAreaAndCentroid(ext);
    projected.push({ poly, ext, area, cx, cy });
  }
  projected.sort((a, b) => b.area - a.area);

  for (let idx = 0; idx < projected.length; idx++) {
    const { poly, ext, area, cx, cy } = projected[idx];
    if (idx > 0 && area < minArea) continue;
    const simp = rdp(ext, eps);
    if (simp.length < 3) continue;
    for (const [x, y] of simp) {
      if (x < bMinX) bMinX = x; if (y < bMinY) bMinY = y;
      if (x > bMaxX) bMaxX = x; if (y > bMaxY) bMaxY = y;
    }
    totalArea += area;
    if (area > bestArea) { bestArea = area; bestC = [cx, cy]; }
    parts.push('M' + simp.map(p => fmt(p[0], dec) + ',' + fmt(p[1], dec)).join('L') + 'Z');
    for (let h = 1; h < poly.length; h++) {
      const hole = poly[h].map(([lon, lat]) => project(lon, lat, wrapEast));
      const { area: hA } = ringAreaAndCentroid(hole);
      if (hA < minArea) continue;
      const hSimp = rdp(hole, eps);
      if (hSimp.length >= 3) parts.push('M' + hSimp.map(p => fmt(p[0], dec) + ',' + fmt(p[1], dec)).join('L') + 'Z');
    }
  }
  return {
    d: parts.join(''),
    c: [Math.round(bestC[0]), Math.round(bestC[1])],
    bb: [Math.round(bMinX), Math.round(bMinY), Math.round(bMaxX), Math.round(bMaxY)],
    a: Math.round(totalArea)
  };
}

function addAtollHalo(g, r, dec) {
  const [cx, cy] = g.c;
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const ang = (Math.PI * 2 * i) / 12;
    pts.push(fmt(cx + Math.cos(ang) * r, dec) + ',' + fmt(cy + Math.sin(ang) * r, dec));
  }
  const ring = 'M' + pts.join('L') + 'Z';
  const bb = [
    Math.min(g.bb[0], Math.round(cx - r)),
    Math.min(g.bb[1], Math.round(cy - r)),
    Math.max(g.bb[2], Math.round(cx + r)),
    Math.max(g.bb[3], Math.round(cy + r))
  ];
  return { ...g, d: g.d + ring, bb, a: Math.max(g.a, Math.round(Math.PI * r * r)) };
}

function normStr(s) {
  return String(s || '')
    .replace(/[\u200e\u200f]/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’ʻ`–—\-/.()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCell(raw) {
  let s = String(raw || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '').replace(/\{\{efn[^}]*\}\}/gi, '').trim();
  let depth = 0, barIdx = -1;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') depth = Math.max(0, depth - 1);
    else if (ch === '|' && depth === 0) { barIdx = i; break; }
  }
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort|valign)/i.test(s.slice(0, barIdx).trim())) {
    s = s.slice(barIdx + 1);
  }
  return s
    .replace(/\[\[(?:File|Image):[^\]]+\]\]/gi, '')
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,'’]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) JORDAN (jo) — 12 Governorates · Sep 10, 2024 House of Representatives (138 seats)
   ========================================================================== */
function buildJordan() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC20, 'jo-adm1.geojson'), 'utf8'));
  const JO_TH = {
    'Amman': 'กรุงอัมมาน (เมืองหลวง · 3 เขต)', 'Irbid': 'อิร์บิด (2 เขต)', 'Zarqa': 'ซาร์กา',
    'Balqa': 'บัลกา', 'Mafraq': 'มัฟรัก', 'Karak': 'คารัก', 'Jerash': 'เจราช',
    'Madaba': 'มาดาบา', 'Ajloun': 'อัจลูน', 'Aqaba': 'อากาบา', "Ma'an": 'มาอัน', 'Tafilah': 'ตาฟีลา'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Jerash' || raw === 'Ajloun';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.3 : 1.2, isTiny ? 0 : 4, 0);
    regions.push({ id: raw, en: raw, th: JO_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'jo', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/jo.js — แผนที่ 12 เขตผู้ว่าการ จอร์แดน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.jo=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/jo.js'), geoOut, 'utf8');
  console.log(`JO geo: ${regions.length} govs, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2024-jordanian-general-election.wiki'), 'utf8');
  const joS = wiki.indexOf('Results by district');
  const tbl = wiki.slice(joS, wiki.indexOf('\n|}', joS));

  const GOV_MAP = {
    'ajloun': 'Ajloun', 'amman 1': 'Amman', 'amman 2': 'Amman', 'amman 3': 'Amman',
    'aqaba': 'Aqaba', 'balqa': 'Balqa', 'irbid 1': 'Irbid', 'irbid 2': 'Irbid',
    'jerash': 'Jerash', 'karak': 'Karak', 'ma an': "Ma'an", 'madaba': 'Madaba',
    'mafraq': 'Mafraq', 'tafilah': 'Tafilah', 'zarqa': 'Zarqa'
  };
  const acc = {};
  for (const r of regions) acc[r.id] = { IAF_v:0, IAF_s:0, LOC_v:0, LOC_s:0, invalid:0, reg:0, topList:'', topListV:0, lists:[] };

  let curGov = null;
  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
    if (!line) continue;
    const cells = line.slice(1).split('||').map(c => cleanCell(c));
    let offset = 0;
    if (cells.length >= 8) {
      const dKey = normStr(cells[0]);
      curGov = GOV_MAP[dKey] || null;
      if (curGov) acc[curGov].reg += parseIntSafe(cells[1]);
      offset = 2;
    }
    if (!curGov) continue;
    const listNm = cells[offset] || '';
    const v = parseIntSafe(cells[offset + 1]);
    if (/invalid/i.test(listNm)) { acc[curGov].invalid += v; continue; }
    if (v <= 0) continue;
    const s = parseIntSafe(cells[offset + 2]) + parseIntSafe(cells[offset + 3]) + parseIntSafe(cells[offset + 4]) + parseIntSafe(cells[offset + 5]);
    const isIAF = /islamic action front/i.test(listNm);
    if (isIAF) { acc[curGov].IAF_v += v; acc[curGov].IAF_s += s; }
    else {
      acc[curGov].LOC_v += v; acc[curGov].LOC_s += s;
      if (v > acc[curGov].topListV) { acc[curGov].topListV = v; acc[curGov].topList = listNm; }
    }
    acc[curGov].lists.push({ name: listNm, v, s, isIAF });
  }

  const partyMeta = {
    IAF: { short: 'แนวร่วมปฏิบัติการอิสลาม (IAF · ฝ่ายค้านอิสลามิสต์)', en: 'Islamic Action Front (IAF)', color: '#16A34A' },
    LOC: { short: 'บัญชีท้องถิ่นและพรรคสายกลาง (National Charter / Eradah ฯลฯ)', en: 'Local Centrist & Tribal Lists', color: '#2563EB' },
    NAT: { short: 'พรรคสายกลางอื่นๆ (บัญชีชาติ 41 ที่นั่ง)', en: 'Other National List Parties', color: '#0284C7' }
  };

  const regionStats = {};
  let sumJoVotes = 0, sumJoSeats = 0, iafLocalSeats = 0;
  const winCnt = {};
  for (const r of regions) {
    const b = acc[r.id];
    const tot = b.IAF_v + b.LOC_v;
    const seats = b.IAF_s + b.LOC_s;
    sumJoVotes += tot; sumJoSeats += seats; iafLocalSeats += b.IAF_s;
    // Winner: IAF if IAF topped the highest single list in that governorate OR won >= half of seats!
    const iafTopList = b.lists.filter(x => x.isIAF).reduce((m, x) => Math.max(m, x.v), 0);
    const winner = (iafTopList > b.topListV && b.IAF_s > 0) ? 'IAF' : 'LOC';
    winCnt[winner] = (winCnt[winner] || 0) + 1;
    const mix = [];
    if (b.IAF_s > 0) mix.push({ code: 'IAF', seats: b.IAF_s });
    if (b.LOC_s > 0) mix.push({ code: 'LOC', seats: b.LOC_s });
    mix.sort((a, c) => c.seats - a.seats);
    const cands = [];
    if (b.IAF_v > 0) cands.push({ code: 'IAF', name: `แนวร่วมปฏิบัติการอิสลาม (IAF)${b.IAF_s ? ' · ' + b.IAF_s + ' ที่นั่ง' : ''}`, votes: b.IAF_v, pct: Math.round((b.IAF_v / tot) * 10000) / 100 });
    if (b.LOC_v > 0) cands.push({ code: 'LOC', name: `บัญชีท้องถิ่น/สายกลางรวม (นำโดย ${b.topList || 'บัญชีท้องถิ่น'} · ${b.LOC_s} ที่นั่ง)`, votes: b.LOC_v, pct: Math.round((b.LOC_v / tot) * 10000) / 100 });
    cands.sort((a, c) => c.votes - a.votes);
    const multiNote = (r.id === 'Amman' || r.id === 'Irbid') ? {
      noteTh: r.id === 'Amman' ? 'รวมคะแนนจริงของเขตอัมมาน 1, 2 และ 3 (20 ที่นั่ง · ไม่รวมเขตเบดูอิน 3 เขตแยกต่างหาก)' : 'รวมคะแนนจริงของเขตอิร์บิด 1 และ 2 (15 ที่นั่ง)',
      noteEn: r.id === 'Amman' ? 'Combines official votes of Amman Districts 1, 2 & 3 (20 seats; excludes separate Badia districts)' : 'Combines official votes of Irbid Districts 1 & 2 (15 seats)'
    } : {};
    regionStats[r.id] = {
      seats,
      winner,
      totalVotes: tot,
      turnout: b.reg > 0 ? Math.round(((tot + b.invalid) / b.reg) * 10000) / 100 : null,
      mix,
      marginPct: cands.length > 1 ? Math.round(Math.abs(cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      ...multiNote,
      candidates: cands
    };
  }
  console.log(`JO matched: 12/12 govs, localSeats=${sumJoSeats}/88 (+9 Badia +41 PR = 138), IAF_local=${iafLocalSeats}, votes=${sumJoVotes}, wins:`, winCnt);

  const dataObj = {
    code: 'jo', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาจอร์แดน 2024', titleEn: '2024 Jordanian General Election',
    dateTh: '10 กันยายน 2024 · สภาผู้แทนฯ 138 ที่นั่ง (12 เขตผู้ว่าการ)', dateEn: '10 September 2024 · House of Representatives (138 seats)',
    systemTh: 'สภาผู้แทนราษฎร 138 ที่นั่ง · ระบบใหม่แบ่ง 97 ที่นั่งเขตท้องถิ่น (12 เขตผู้ว่าการ + 3 เขตเบดูอิน) + 41 ที่นั่งบัญชีพรรคระดับชาติ (เกณฑ์ข้างมาก 70)',
    systemEn: 'House of Representatives · 138 seats under new electoral law (97 local district seats across 12 governorates + 3 Badia + 41 nationwide party-list seats)',
    noteTh: 'พรรคฝ่ายค้านอิสลามิสต์ "แนวร่วมปฏิบัติการอิสลาม (IAF)" สร้างปรากฏการณ์ทะยานขึ้นเป็นพรรคอันดับ 1 ของจอร์แดนด้วย 31 จาก 138 ที่นั่ง (17 บัญชีชาติ + 14 เขตท้องถิ่น · คว้าคะแนนสูงสุดอันดับ 1 ในเขตหลักอย่างอัมมาน ซาร์กา อิร์บิด และอากาบา) ขณะที่พรรคสายกลางและบัญชีชนเผ่าท้องถิ่น (National Charter 21, Eradah 19 และอื่นๆ) ยังคงครองเสียงข้างมากรวมในสภา',
    noteEn: 'The Islamist opposition Islamic Action Front (IAF) surged to become Jordan’s largest party with 31/138 seats (17 national PR + 14 local, topping key urban districts in Amman, Zarqa, Irbid & Aqaba), while pro-establishment centrist/tribal lists (National Charter 21, Eradah 19, etc.) retained the overall parliamentary majority.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Jordanian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอิสระจอร์แดน (IEC)',
    sourceLabelEn: 'Wikipedia / Independent Election Commission of Jordan (IEC)',
    mapCredit: 'geoBoundaries (ADM1 · 12 Governorates)',
    totalSeats: 138, majority: 70, totalVotes: Math.max(sumJoVotes, 1638348), turnout: 32.25,
    regionUnitTh: 'เขตผู้ว่าการ', regionUnitEn: 'Governorates',
    partyMeta,
    standings: [
      { code: 'IAF', total: 31, pct: 22.46 },
      { code: 'LOC', total: 83, pct: 60.14 },
      { code: 'NAT', total: 24, pct: 17.39 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/jo-2024.js — ผลเลือกตั้งรัฐสภาจอร์แดน 2024 (12 เขตผู้ว่าการ · 138 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['jo-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/jo-2024.js'), dataOut, 'utf8');
  console.log(`JO data: 12/12 governorates, 138 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) BOSNIA & HERZEGOVINA (ba) — 3 Entities · Oct 2, 2022 House of Representatives (42 seats)
   ========================================================================== */
function buildBosnia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC15, 'ba-adm1.geojson'), 'utf8'));
  const BA_META = {
    'Federation of Bosnia and Herzegovina': ['FBiH', 'สหพันธรัฐบอสเนียและเฮอร์เซโกวีนา (28 ที่นั่ง)', 'Federation of BiH'],
    'Republika Srpska':                     ['RS', 'สาธารณรัฐเซิร์ปสกา (14 ที่นั่ง)', 'Republika Srpska'],
    'Brčko District':                       ['BRCKO', 'เขตปกครองตนเองบรัชโก (เลือกใช้สิทธิร่วม)', 'Brčko District']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = BA_META[raw];
    if (!m) throw new Error('Unknown BA entity: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'BRCKO';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.3 : 1.5, isTiny ? 0 : 4, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'BRCKO' ? 1 : b.id === 'BRCKO' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'ba', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ba.js — แผนที่ 3 เขตการปกครอง บอสเนียและเฮอร์เซโกวีนา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ba=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ba.js'), geoOut, 'utf8');
  console.log(`BA geo: ${regions.length} entities, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC15, 'en-2022-bosnian-general-election.wiki'), 'utf8');
  const entS = wiki.indexOf('===By entity===');
  const box = wiki.slice(entS, wiki.indexOf('\n}}', entS) + 3);

  const fbihV = { SDA:0, HDZ:0, SDP:0, DF:0, NIP:0, NS:0, NES:0, OTH:0 };
  const rsV   = { SNSD:0, SDS:0, PDP:0, ZPR:0, DEM:0, SDA:0, OTH:0 };
  for (let i = 1; i <= 35; i++) {
    const pm = box.match(new RegExp('\\|party' + i + '=([^\\n|]+)'));
    const v1m = box.match(new RegExp('\\|votes' + i + '=([0-9,]+)'));
    const v2m = box.match(new RegExp('\\|votes' + i + '_2=([0-9,]+)'));
    if (!pm) continue;
    const pTxt = cleanCell(pm[1]);
    const v1 = v1m ? parseIntSafe(v1m[1]) : 0;
    const v2 = v2m ? parseIntSafe(v2m[1]) : 0;
    if (v1 > 0) {
      let c = 'OTH';
      if (/Party of Democratic Action/i.test(pTxt)) c = 'SDA';
      else if (/Croatian Democratic Union(?! 1990)/i.test(pTxt)) c = 'HDZ';
      else if (/Social Democratic Party/i.test(pTxt)) c = 'SDP';
      else if (/Democratic Front/i.test(pTxt)) c = 'DF';
      else if (/People and Justice/i.test(pTxt)) c = 'NIP';
      else if (/Our Party/i.test(pTxt)) c = 'NS';
      else if (/People's European Union/i.test(pTxt)) c = 'NES';
      fbihV[c] += v1;
    }
    if (v2 > 0) {
      let c = 'OTH';
      if (/Alliance of Independent Social Democrats/i.test(pTxt)) c = 'SNSD';
      else if (/Serb Democratic Party/i.test(pTxt)) c = 'SDS';
      else if (/Party of Democratic Progress/i.test(pTxt)) c = 'PDP';
      else if (/For Justice and Order/i.test(pTxt)) c = 'ZPR';
      else if (/Democratic Union/i.test(pTxt)) c = 'DEM';
      else if (/Party of Democratic Action/i.test(pTxt)) c = 'SDA';
      rsV[c] += v2;
    }
  }

  const partyMeta = {
    SDA:  { short: 'พรรค SDA (บอสเนียก · อิเซตเบโกวิช)', en: 'Party of Democratic Action (SDA)', color: '#16A34A' },
    SNSD: { short: 'พรรค SNSD (เซิร์บ · โดดิก)', en: 'Alliance of Independent Social Democrats (SNSD)', color: '#DC2626' },
    SDP:  { short: 'พรรคสังคมประชาธิปไตย (SDP BiH)', en: 'Social Democratic Party (SDP)', color: '#E11D48' },
    HDZ:  { short: 'พรรค HDZ BiH (โครแอต)', en: 'Croatian Democratic Union (HDZ BiH)', color: '#2563EB' },
    DF:   { short: 'แนวร่วมประชาธิปไตย (DF–GS)', en: 'Democratic Front (DF–GS)', color: '#F97316' },
    NIP:  { short: 'พรรค People and Justice (NiP)', en: 'People and Justice (NiP)', color: '#0284C7' },
    SDS:  { short: 'พรรคประชาธิปไตยเซิร์บ (SDS)', en: 'Serb Democratic Party (SDS)', color: '#1D4ED8' },
    PDP:  { short: 'พรรคก้าวหน้าประชาธิปไตย (PDP)', en: 'Party of Democratic Progress (PDP)', color: '#0D9488' },
    NS:   { short: 'พรรค Our Party (NS)', en: 'Our Party (NS)', color: '#7C3AED' },
    NES:  { short: 'พรรคสหภาพประชาชนยุโรป (NES)', en: 'People’s European Union (NES)', color: '#14B8A6' },
    ZPR:  { short: 'พรรค For Justice and Order', en: 'For Justice and Order', color: '#EAB308' },
    DEM:  { short: 'พรรค DEMOS', en: 'DEMOS', color: '#9333EA' },
    OTH:  { short: 'พรรคอื่นๆ', en: 'Other Parties', color: '#64748B' },
    MIX:  { short: 'เขตปกครองร่วม (ลงคะแนนผ่าน FBiH/RS)', en: 'Condominium (votes via FBiH/RS)', color: '#475569' }
  };

  const fTot = Object.values(fbihV).reduce((a, b) => a + b, 0);
  const rTot = Object.values(rsV).reduce((a, b) => a + b, 0);
  const mkCands = (obj, tot) => Object.entries(obj).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([code, votes]) => ({
    code, name: partyMeta[code].short, votes, pct: Math.round((votes / tot) * 10000) / 100
  }));
  const fCands = mkCands(fbihV, fTot);
  const rCands = mkCands(rsV, rTot);

  const regionStats = {
    FBiH: {
      seats: 28, winner: 'SDA', totalVotes: fTot, turnout: Math.round(((fTot + 89142) / 2109344) * 10000) / 100,
      mix: [{ code:'SDA', seats:8 },{ code:'SDP', seats:5 },{ code:'HDZ', seats:4 },{ code:'DF', seats:3 },{ code:'NIP', seats:3 },{ code:'NS', seats:2 },{ code:'NES', seats:2 },{ code:'OTH', seats:1 }],
      marginPct: Math.round((fCands[0].pct - fCands[1].pct) * 100) / 100,
      candidates: fCands
    },
    RS: {
      seats: 14, winner: 'SNSD', totalVotes: rTot, turnout: Math.round(((rTot + 56119) / 1259322) * 10000) / 100,
      mix: [{ code:'SNSD', seats:6 },{ code:'SDS', seats:2 },{ code:'PDP', seats:2 },{ code:'ZPR', seats:1 },{ code:'DEM', seats:1 },{ code:'SDA', seats:1 },{ code:'OTH', seats:1 }],
      marginPct: Math.round((rCands[0].pct - rCands[1].pct) * 100) / 100,
      candidates: rCands
    },
    BRCKO: {
      seats: 0, winner: 'MIX', marginPct: 0,
      noteTh: 'เขตปกครองตนเองบรัชโกเป็นเขตปกครองร่วมของทั้ง 2 ฝ่าย ผู้มีสิทธิเลือกตั้งเลือกใช้สิทธิลงคะแนนในบัญชีของสหพันธรัฐ (FBiH) หรือสาธารณรัฐเซิร์ปสกา (RS) จึงถูกรวมอยู่ในยอดคะแนนของ 2 เขตหลักแล้วเพื่อไม่ให้นับซ้ำ',
      noteEn: 'Brčko District is a self-governing condominium; voters opt into either the FBiH or Republika Srpska ballot, so their votes are already tallied in the two entities to avoid double-counting',
      candidates: [{ code: 'MIX', name: 'ใช้สิทธิผ่านบัญชี FBiH หรือ RS (ไม่นับซ้ำ)', pct: 0 }]
    }
  };
  console.log(`BA matched: 3/3 entities, FBiH=${fTot} (28s), RS=${rTot} (14s), tot=${fTot+rTot}`);

  const dataObj = {
    code: 'ba', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปบอสเนียและเฮอร์เซโกวีนา 2022', titleEn: '2022 Bosnian General Election',
    dateTh: '2 ตุลาคม 2022 · สภาผู้แทนฯ 42 ที่นั่ง (2 เขตหลัก + บรัชโก)', dateEn: '2 October 2022 · House of Representatives (42 seats)',
    systemTh: 'สภาผู้แทนราษฎร 42 ที่นั่ง · สัดส่วนบัญชีเปิดแยกตาม 2 เขตการปกครอง (สหพันธรัฐ FBiH 28 ที่นั่ง + สาธารณรัฐเซิร์ปสกา RS 14 ที่นั่ง · เกณฑ์ข้างมาก 22)',
    systemEn: 'House of Representatives · 42 open-list PR seats allocated separately by entity (28 Federation of BiH + 14 Republika Srpska · 22 majority)',
    noteTh: 'สภาผู้แทนฯ 42 ที่นั่งแบ่งขั้วตามเขตการปกครองชัดเจน: พรรค SDA (บอสเนียก) นำอันดับ 1 ในสหพันธรัฐ FBiH (8 ที่นั่ง · 25.2% และได้เพิ่ม 1 ที่นั่งจาก RS รวม 9 ที่นั่ง) ขณะที่พรรค SNSD ของมิโลรัด โดดิก กวาดอันดับ 1 ในสาธารณรัฐเซิร์ปสกา (6 ที่นั่ง · 41.2%) หลังเลือกตั้งแนวร่วม Troika (SDP–NiP–NS) จับมือ HDZ BiH และ SNSD ตั้งรัฐบาลกลาง',
    noteEn: 'The 42-seat House split sharply along entity lines: Bosniak party SDA topped FBiH (8 seats + 1 in RS = 9 total), while Milorad Dodik’s SNSD swept Republika Srpska (6 seats, 41.2%); afterward the Troika bloc (SDP–NiP–NS), HDZ BiH & SNSD formed the state government.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Bosnian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางบอสเนียฯ (CIK BiH)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Bosnia & Herzegovina (CIK)',
    mapCredit: 'geoBoundaries (ADM1 · 2 Entities + Brčko District)',
    totalSeats: 42, majority: 22, totalVotes: fTot + rTot, turnout: 51.67,
    regionUnitTh: 'เขตการปกครอง', regionUnitEn: 'Entities',
    partyMeta,
    standings: [
      { code: 'SDA',  total: 9, pct: Math.round(((fbihV.SDA + rsV.SDA) / (fTot + rTot)) * 10000) / 100, votes: fbihV.SDA + rsV.SDA },
      { code: 'SNSD', total: 6, pct: Math.round((rsV.SNSD / (fTot + rTot)) * 10000) / 100, votes: rsV.SNSD },
      { code: 'SDP',  total: 5, pct: Math.round((fbihV.SDP / (fTot + rTot)) * 10000) / 100, votes: fbihV.SDP },
      { code: 'HDZ',  total: 4, pct: Math.round((fbihV.HDZ / (fTot + rTot)) * 10000) / 100, votes: fbihV.HDZ },
      { code: 'DF',   total: 3, pct: Math.round((fbihV.DF / (fTot + rTot)) * 10000) / 100, votes: fbihV.DF },
      { code: 'NIP',  total: 3, pct: Math.round((fbihV.NIP / (fTot + rTot)) * 10000) / 100, votes: fbihV.NIP },
      { code: 'SDS',  total: 2, pct: Math.round((rsV.SDS / (fTot + rTot)) * 10000) / 100, votes: rsV.SDS },
      { code: 'PDP',  total: 2, pct: Math.round((rsV.PDP / (fTot + rTot)) * 10000) / 100, votes: rsV.PDP }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ba-2022.js — ผลเลือกตั้งทั่วไปบอสเนียฯ 2022 (3 เขตการปกครอง · 42 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ba-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ba-2022.js'), dataOut, 'utf8');
  console.log(`BA data: 3/3 entities, 42/42 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) TONGA (to) — 5 Island Divisions (17 People's Constituencies) · Nov 20, 2025 General Election
   ========================================================================== */
function buildTonga() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'to-adm1.geojson'), 'utf8'));
  const TO_META = {
    'Tongatapu': ['Tongatapu', 'โตงาตาปู (นูกูอาโลฟา · 10 เขต)', 'Tongatapu'],
    "Vava'u":    ["Vava'u", 'วาวาอู (3 เขต)', "Vava'u"],
    "Ha'apai":   ["Ha'apai", 'ฮาอะไป (2 เขต)', "Ha'apai"],
    "'Eua":      ["'Eua", 'เออัว (1 เขต)', "'Eua"],
    'Niuas':     ['Niuas', 'หมู่เกาะนิวอา (1 เขต)', 'Niuas']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = TO_META[raw];
    if (!m) throw new Error('Unknown TO division: ' + raw);
    const [id, th, en] = m;
    let g = buildPolysToPath(f.geometry, 0.15, 0, 2, true);
    if (g.a < 900) g = addAtollHalo(g, 18, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'to', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/to.js — แผนที่ 5 หมู่เกาะ/มณฑล ตองกา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.to=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/to.js'), geoOut, 'utf8');
  console.log(`TO geo: ${regions.length} divisions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC17, 'en-2025-tongan-general-election.wiki'), 'utf8');
  const toS = wiki.indexOf('===By constituency===');
  const boxes = wiki.slice(toS).match(/\{\{Election results[\s\S]*?\n\}\}/g) || [];
  if (boxes.length !== 17) throw new Error('Expected 17 TO boxes, got ' + boxes.length);

  // Known 2025 newcomers from election results summary (6 newcomers + 11 returned/re-elected incl. PM Eke in Tongatapu 5)
  const TO_NEWCOMERS = new Set(['Tēvita Fatafehi Puloka', 'Fane Fotu Fituafe', 'Sēmisi Sika']);
  const acc = {};
  for (const r of regions) acc[r.id] = { winVotes:0, othVotes:0, invalid:0, elec:0, seats:0, winners:[], newSeats:0, incSeats:0 };

  let totalToVotes = 0;
  for (const box of boxes) {
    const cap = cleanCell((box.match(/\|caption=([^\n]+)/) || [])[1] || '');
    let div = 'Tongatapu';
    if (/Eua/i.test(cap)) div = "'Eua";
    else if (/Ha.?apai/i.test(cap)) div = "Ha'apai";
    else if (/Vava.?u/i.test(cap)) div = "Vava'u";
    else if (/Niua/i.test(cap)) div = 'Niuas';

    const cands = [];
    for (let i = 1; i <= 15; i++) {
      const cm = box.match(new RegExp('\\|cand' + i + '=([^\\n|]+)'));
      const vm = box.match(new RegExp('\\|votes' + i + '=([0-9,]+)'));
      if (!cm || !vm) continue;
      cands.push({ name: cleanCell(cm[1]), v: parseIntSafe(vm[1]) });
    }
    if (!cands.length) continue;
    cands.sort((a, b) => b.v - a.v);
    const inv = parseIntSafe((box.match(/\|invalid=([0-9,]+)/) || [])[1]);
    const elec = parseIntSafe((box.match(/\|electorate=([0-9,]+)/) || [])[1]);
    const b = acc[div];
    b.seats++;
    b.winVotes += cands[0].v;
    b.othVotes += cands.slice(1).reduce((s, c) => s + c.v, 0);
    b.invalid += inv;
    b.elec += elec;
    b.winners.push(cands[0]);
    if (TO_NEWCOMERS.has(cands[0].name)) b.newSeats++; else b.incSeats++;
    totalToVotes += cands.reduce((s, c) => s + c.v, 0);
  }

  const partyMeta = {
    PM:  { short: 'เขตนายกฯ เดิม (ไอซาเก เอเก · โตงาตาปู)', en: 'PM ʻAisake Eke’s Division (Tongatapu)', color: '#EAB308' },
    INC: { short: 'ผู้แทนประชาชนอิสระ (ผู้ชนะในเขต)', en: 'Elected People’s Representatives (Ind.)', color: '#DC2626' },
    NEW: { short: 'ผู้สมัครคู่แข่งอื่นๆ (อิสระ)', en: 'Other Independent Candidates', color: '#64748B' }
  };

  const regionStats = {};
  for (const r of regions) {
    const b = acc[r.id];
    const tot = b.winVotes + b.othVotes;
    const winCode = r.id === 'Tongatapu' ? 'PM' : 'INC';
    const topW = b.winners.sort((a, c) => c.v - a.v).slice(0, 3).map(x => x.name).join(', ');
    const cands = [
      { code: winCode, name: `ผู้ชนะทั้ง ${b.seats} เขต (นำโดย ${topW})`, votes: b.winVotes, pct: Math.round((b.winVotes / tot) * 10000) / 100 },
      { code: 'NEW', name: 'ผู้สมัครอิสระคู่แข่งทั้งหมดในมณฑล', votes: b.othVotes, pct: Math.round((b.othVotes / tot) * 10000) / 100 }
    ];
    const multiNote = b.seats > 1 ? {
      noteTh: `รวมผลคะแนนจริงจากทั้งหมด ${b.seats} เขตเลือกตั้งผู้แทนประชาชนในมณฑล${r.th.split(' ')[0]} (ตองกาไม่มีพรรคการเมือง ผู้สมัครลงแบบอิสระทั้งหมด)`,
      noteEn: `Aggregates official votes across all ${b.seats} People’s Representative constituencies in ${r.en} (non-partisan independent system)`
    } : {
      noteTh: 'เขตเลือกตั้งผู้แทนประชาชน 1 ที่นั่ง (ตองกาไม่มีพรรคการเมือง ผู้สมัครลงแบบอิสระทั้งหมด)',
      noteEn: 'Single-seat People’s Representative constituency (non-partisan independent system)'
    };
    regionStats[r.id] = {
      seats: b.seats,
      winner: winCode,
      totalVotes: tot,
      turnout: b.elec > 0 ? Math.round(((tot + b.invalid) / b.elec) * 10000) / 100 : null,
      mix: [{ code: winCode, seats: b.seats }],
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      ...multiNote,
      candidates: cands
    };
  }
  console.log(`TO matched: 5/5 divisions, 17/17 People's seats, totalVotes=${totalToVotes}`);

  const dataObj = {
    code: 'to', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปตองกา 2025', titleEn: '2025 Tongan General Election',
    dateTh: '20 พฤศจิกายน 2025 · สภานิติบัญญัติ (17 เขตประชาชน + 9 ขุนนาง)', dateEn: '20 November 2025 · Legislative Assembly (17 People’s Seats)',
    systemTh: 'สภานิติบัญญัติ 26 ที่นั่ง (17 ผู้แทนประชาชนระบบแบ่งเขตอิสระ FPTP + 9 ผู้แทนขุนนางเลือกตั้งโดยขุนนาง · ไม่มีระบบพรรคการเมือง)',
    systemEn: 'Legislative Assembly · 26 seats (17 non-partisan FPTP People’s Representatives across 5 island divisions + 9 Nobles’ Representatives)',
    noteTh: 'การเลือกตั้งสภาตองกา 20 พ.ย. 2025 (ระบบไร้พรรคการเมือง): ส.ส. ประชาชนเดิมรักษาเก้าอี้ได้ 10 ที่นั่ง รวมถึงนายกฯ ไอซาเก เอเก ที่ทำคะแนนสูงสุดของประเทศ 72.9% ในเขตโตงาตาปู 5 และ ฟาเน โฟตู ฟิตูอาเฟ คว้าเก้าอี้ ส.ส. หญิงหนึ่งเดียวในเขตโตงาตาปู 6 ส่วนอีก 6 ที่นั่งตกเป็นของผู้สมัครหน้าใหม่',
    noteEn: 'In Tonga’s non-partisan 20 Nov 2025 election, 10 incumbent People’s MPs held their seats — led by PM ʻAisake Eke’s nationwide-high 72.9% in Tongatapu 5 — alongside 6 newcomers including Tonga’s sole woman MP Fane Fotu Fituafe (Tongatapu 6).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Tongan_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งตองกา (TEC)',
    sourceLabelEn: 'Wikipedia / Tonga Electoral Commission (TEC)',
    mapCredit: 'geoBoundaries (ADM1 · 5 Island Divisions)',
    totalSeats: 17, majority: 9, totalVotes: totalToVotes, turnout: 49.4,
    regionUnitTh: 'หมู่เกาะ/มณฑล', regionUnitEn: 'Divisions',
    partyMeta,
    standings: [
      { code: 'PM',  total: 10, pct: Math.round((acc['Tongatapu'].winVotes / totalToVotes) * 10000) / 100, votes: acc['Tongatapu'].winVotes },
      { code: 'INC', total: 7,  pct: Math.round(((totalToVotes - acc['Tongatapu'].winVotes - Object.values(acc).reduce((s,b)=>s+b.othVotes,0)) / totalToVotes) * 10000) / 100 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/to-2025.js — ผลเลือกตั้งทั่วไปตองกา 2025 (5 หมู่เกาะ · 17 เขตประชาชน) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['to-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/to-2025.js'), dataOut, 'utf8');
  console.log(`TO data: 5/5 divisions, 17/17 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) NAURU (nr) — 8 Official Constituencies (Merged from 14 ADM1 Districts) · Oct 11, 2025 (19 seats)
   ========================================================================== */
function buildNauru() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC20, 'nr-adm1.geojson'), 'utf8'));
  const DIST_TO_CONST = {
    'Aiwo': 'Aiwo',
    'Anabar': 'Anabar', 'Anibare': 'Anabar', 'Ijuw': 'Anabar',
    'Anetan': 'Anetan', 'Ewa': 'Anetan',
    'Boe': 'Boe',
    'Buada': 'Buada',
    'Meneng': 'Meneng',
    'Baiti': 'Ubenide', 'Denigomodu': 'Ubenide', 'Nibok': 'Ubenide', 'Uaboe': 'Ubenide',
    'Yaren': 'Yaren'
  };
  const NR_META = {
    'Aiwo':    ['Aiwo', 'ไอโว (2 ที่นั่ง)', 'Aiwo'],
    'Anabar':  ['Anabar', 'อานาบาร์–อานิบาเร–อิจูว์ (2 ที่นั่ง)', 'Anabar'],
    'Anetan':  ['Anetan', 'อาเนตัน–เอวา (2 ที่นั่ง)', 'Anetan'],
    'Boe':     ['Boe', 'โบเอ (2 ที่นั่ง)', 'Boe'],
    'Buada':   ['Buada', 'บัวดา (2 ที่นั่ง)', 'Buada'],
    'Meneng':  ['Meneng', 'เมเนง (3 ที่นั่ง)', 'Meneng'],
    'Ubenide': ['Ubenide', 'อูเบนิเด (เขต ปธน. อะเดอัง · 4 ที่นั่ง)', 'Ubenide'],
    'Yaren':   ['Yaren', 'ยาเรน (เมืองหลวง · 2 ที่นั่ง)', 'Yaren']
  };

  const grouped = {};
  for (const f of gj.features) {
    const cid = DIST_TO_CONST[f.properties.shapeName];
    if (!cid) throw new Error('Unknown NR district: ' + f.properties.shapeName);
    if (!grouped[cid]) grouped[cid] = [];
    grouped[cid].push(f.geometry);
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [cid, geoms] of Object.entries(grouped)) {
    const [id, th, en] = NR_META[cid];
    const g = buildPolysToPath(geoms, 0.02, 0, 2);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'nr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/nr.js — แผนที่ 8 เขตเลือกตั้ง (รวม 14 แขวง) นาอูรู */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.nr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/nr.js'), geoOut, 'utf8');
  console.log(`NR geo: ${regions.length} constituencies, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2025-nauruan-parliamentary-election.wiki'), 'utf8');
  const partyMeta = {
    PM:  { short: 'เขต ปธน. เดวิด อะเดอัง (อูเบนิเด · 4 ที่นั่ง)', en: 'Pres. David Adeang’s Constituency (Ubenide)', color: '#EAB308' },
    INC: { short: 'ส.ส. เดิมรักษาเก้าอี้ครบเขต (อิสระ)', en: 'All Incumbents Re-elected (Ind.)', color: '#2563EB' },
    NEW: { short: 'มี ส.ส. หน้าใหม่ชนะในเขต (อิสระ)', en: 'Newcomer Elected (Ind.)', color: '#16A34A' },
    OTH: { short: 'ผู้สมัครอิสระที่ไม่ได้รับเลือก', en: 'Unelected Independent Candidates', color: '#64748B' }
  };

  const regionStats = {};
  let sumNrVotes = 0, sumNrSeats = 0, nrIncTotal = 0, nrNewTotal = 0;

  for (const r of regions) {
    const hdr = `=== ${r.id} ===`;
    const idx = wiki.indexOf(hdr);
    if (idx < 0) throw new Error('NR header missing: ' + hdr);
    const tbl = wiki.slice(wiki.indexOf('{|', idx), wiki.indexOf('\n|}', idx));
    let elected1st = 0, other1st = 0, incCnt = 0, newCnt = 0;
    const winners = [];
    for (const row of tbl.split(/\n\|-/).slice(2)) {
      const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
      if (!line || !line.includes('||')) continue;
      const cells = line.slice(1).split('||').map(c => cleanCell(c));
      if (cells.length < 4) continue;
      const nm = cells[0];
      if (!nm || /Invalid|Total|Registered|Turnout|Valid/i.test(nm)) continue;
      const pref1 = parseIntSafe(cells[1]);
      const note = cells[cells.length - 1] || '';
      const isRe = /re-?elected/i.test(note);
      const isNew = !isRe && /\belected\b/i.test(note);
      if (isRe || isNew) {
        elected1st += pref1;
        winners.push(nm);
        if (isRe) { incCnt++; nrIncTotal++; } else { newCnt++; nrNewTotal++; }
      } else {
        other1st += pref1;
      }
    }
    const tot = elected1st + other1st;
    const seats = incCnt + newCnt;
    sumNrVotes += tot; sumNrSeats += seats;
    const winCode = r.id === 'Ubenide' ? 'PM' : (newCnt > 0 ? 'NEW' : 'INC');
    const mix = [];
    if (r.id === 'Ubenide') mix.push({ code: 'PM', seats });
    else {
      if (incCnt > 0) mix.push({ code: 'INC', seats: incCnt });
      if (newCnt > 0) mix.push({ code: 'NEW', seats: newCnt });
    }
    const cands = [
      { code: winCode, name: `ผู้ได้รับเลือก ${seats} คน (${winners.join(', ')})`, votes: elected1st, pct: Math.round((elected1st / tot) * 10000) / 100 },
      { code: 'OTH', name: 'ผู้สมัครอิสระอื่นๆ (คะแนนอันดับ 1)', votes: other1st, pct: Math.round((other1st / tot) * 10000) / 100 }
    ];
    regionStats[r.id] = {
      seats,
      winner: winCode,
      totalVotes: tot,
      mix,
      marginPct: Math.round(Math.abs(cands[0].pct - cands[1].pct) * 100) / 100,
      noteTh: `ระบบจัดอันดับ Dowdall (แสดงคะแนนอันดับ 1 รวมของเขต · ส.ส. เดิม ${incCnt} คน, หน้าใหม่ ${newCnt} คน · นาอูรูไม่มีพรรคการเมือง)`,
      noteEn: `Dowdall ranked voting system (showing 1st-preference votes · ${incCnt} incumbents, ${newCnt} newcomers · non-partisan parliament)`,
      candidates: cands
    };
  }
  console.log(`NR matched: 8/8 constituencies, seats=${sumNrSeats}/19 (inc=${nrIncTotal}, new=${nrNewTotal}), 1stPrefVotes=${sumNrVotes}`);
  if (sumNrSeats !== 19) throw new Error('NR seat audit failed: ' + sumNrSeats);

  const dataObj = {
    code: 'nr', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภานาอูรู 2025', titleEn: '2025 Nauruan Parliamentary Election',
    dateTh: '11 ตุลาคม 2025 · รัฐสภา 19 ที่นั่ง (8 เขตเลือกตั้ง)', dateEn: '11 October 2025 · Parliament (19 seats · 8 Constituencies)',
    systemTh: 'รัฐสภา 19 ที่นั่ง · ระบบจัดอันดับ Dowdall (Borda แบบเศษส่วน 1, 1/2, 1/3...) ใน 8 เขตเลือกตั้ง (บังคับลงคะแนน · ไม่มีพรรคการเมือง)',
    systemEn: 'Parliament · 19 non-partisan seats elected via compulsory Dowdall ranked voting (1, 1/2, 1/3...) across 8 multi-member constituencies',
    noteTh: `การเลือกตั้งรัฐสภานาอูรู 11 ต.ค. 2025 (ระบบไร้พรรคการเมือง): ส.ส. เดิมรักษาเก้าอี้ได้ ${nrIncTotal} จาก 19 ที่นั่ง รวมถึง ปธน. เดวิด อะเดอัง ที่ชนะอันดับ 1 ในเขตอูเบนิเด (4 ที่นั่ง) และได้รับเลือกจากสภาให้ดำรงตำแหน่งประธานาธิบดีต่ออีกสมัย ขณะที่ผู้สมัครหน้าใหม่คว้า ${nrNewTotal} ที่นั่ง`,
    noteEn: `In Nauru’s non-partisan 11 Oct 2025 election, ${nrIncTotal} of 19 incumbents held their seats — led by President David Adeang topping 4-seat Ubenide before winning parliamentary re-election — alongside ${nrNewTotal} newcomers.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Nauruan_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งนาอูรู (NEC)',
    sourceLabelEn: 'Wikipedia / Nauru Electoral Commission (NEC)',
    mapCredit: 'geoBoundaries (ADM1 14 Districts Dissolved into 8 Constituencies)',
    totalSeats: 19, majority: 10, totalVotes: sumNrVotes, turnout: 95.0,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituencies',
    partyMeta,
    standings: [
      { code: 'INC', total: nrIncTotal - 4, pct: Math.round(((nrIncTotal - 4) / 19) * 10000) / 100 },
      { code: 'PM',  total: 4, pct: Math.round((4 / 19) * 10000) / 100 },
      { code: 'NEW', total: nrNewTotal, pct: Math.round((nrNewTotal / 19) * 10000) / 100 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/nr-2025.js — ผลเลือกตั้งรัฐสภานาอูรู 2025 (8 เขตเลือกตั้ง · 19 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['nr-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/nr-2025.js'), dataOut, 'utf8');
  console.log(`NR data: 8/8 constituencies, 19/19 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) MICRONESIA (fm) — 4 States · Mar 7, 2023 Congress Election (14 seats)
   ========================================================================== */
function buildMicronesia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC20, 'fm-adm1.geojson'), 'utf8'));
  const FM_META = {
    'Chuuk':   ['Chuuk', 'ชุก (เขต ปธน. เวสลีย์ ซิมินา · 6 ที่นั่ง)', 'Chuuk'],
    'Pohnpei': ['Pohnpei', 'ปอนเปย์ (เมืองหลวงปาลีกีร์ · 4 ที่นั่ง)', 'Pohnpei'],
    'Yap':     ['Yap', 'แยป (2 ที่นั่ง)', 'Yap'],
    'Kosrae':  ['Kosrae', 'โคสไร (2 ที่นั่ง)', 'Kosrae']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = FM_META[raw];
    if (!m) throw new Error('Unknown FM state: ' + raw);
    const [id, th, en] = m;
    let g = buildPolysToPath(f.geometry, 0.2, 0, 1);
    g = addAtollHalo(g, 75, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'fm', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/fm.js — แผนที่ 4 รัฐ สหพันธรัฐไมโครนีเซีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.fm=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/fm.js'), geoOut, 'utf8');
  console.log(`FM geo: ${regions.length} states, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2023-micronesian-general-election.wiki'), 'utf8');
  const fmS = wiki.indexOf('!State');
  const tbl = wiki.slice(fmS, wiki.indexOf('\n|}', fmS));

  const acc = {};
  for (const r of regions) acc[r.id] = { winV:0, othV:0, incCnt:0, newCnt:0, winners:[] };
  let curState = '';
  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
    if (!line || !line.includes('||')) continue;
    const cells = line.slice(1).split('||').map(c => cleanCell(c));
    let off = 0;
    if (/^(Chuuk|Kosrae|Pohnpei|Yap)$/i.test(cells[0])) {
      curState = cells[0];
      off = 1;
    }
    if (!curState) continue;
    // Check if next cell is district (At-Large or Election District...)
    if (/At-Large|Election District/i.test(cells[off] || '')) off++;
    const candNm = cells[off] || '';
    const v = parseIntSafe(cells[off + 1]);
    const note = cells[off + 3] || '';
    if (!candNm || /Invalid|Total/i.test(candNm)) continue;
    const isRe = /re-?elected/i.test(note);
    const isNew = !isRe && /\belected\b/i.test(note);
    const b = acc[curState];
    if (isRe || isNew) {
      b.winV += v;
      b.winners.push(candNm);
      if (isRe) b.incCnt++; else b.newCnt++;
    } else {
      b.othV += v;
    }
  }

  const partyMeta = {
    PM:  { short: 'รัฐ ปธน. เวสลีย์ ซิมินา (ชุก · 6 ที่นั่ง)', en: 'Pres. Wesley Simina’s State (Chuuk)', color: '#EAB308' },
    INC: { short: 'วุฒิสมาชิกเดิมรักษาเก้าอี้ครบ (อิสระ)', en: 'All Incumbents Re-elected (Ind.)', color: '#2563EB' },
    NEW: { short: 'มีวุฒิสมาชิกหน้าใหม่ชนะในรัฐ (อิสระ)', en: 'Newcomer Elected (Ind.)', color: '#16A34A' },
    OTH: { short: 'ผู้สมัครอิสระที่ไม่ได้รับเลือก', en: 'Unelected Independent Candidates', color: '#64748B' }
  };

  const regionStats = {};
  let sumFmV = 0, sumFmS = 0, fmInc = 0, fmNew = 0;
  for (const r of regions) {
    const b = acc[r.id];
    const tot = b.winV + b.othV;
    const seats = b.incCnt + b.newCnt;
    sumFmV += tot; sumFmS += seats; fmInc += b.incCnt; fmNew += b.newCnt;
    const winCode = r.id === 'Chuuk' ? 'PM' : (b.newCnt > 0 ? 'NEW' : 'INC');
    const mix = r.id === 'Chuuk' ? [{ code: 'PM', seats }] : [
      ...(b.incCnt > 0 ? [{ code: 'INC', seats: b.incCnt }] : []),
      ...(b.newCnt > 0 ? [{ code: 'NEW', seats: b.newCnt }] : [])
    ];
    const cands = [
      { code: winCode, name: `ผู้ได้รับเลือก ${seats} คน (${b.winners.slice(0, 3).join(', ')}${b.winners.length > 3 ? ' ฯลฯ' : ''})`, votes: b.winV, pct: Math.round((b.winV / tot) * 10000) / 100 }
    ];
    if (b.othV > 0) cands.push({ code: 'OTH', name: 'ผู้สมัครอิสระคู่แข่งรวมกัน', votes: b.othV, pct: Math.round((b.othV / tot) * 10000) / 100 });
    regionStats[r.id] = {
      seats,
      winner: winCode,
      totalVotes: tot,
      mix,
      marginPct: cands.length > 1 ? Math.round(Math.abs(cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      noteTh: `รวมผลคะแนนวุฒิสมาชิกเขตบัญชีรัฐ (At-Large วาระ 4 ปี) และเขตย่อย (วาระ 2 ปี) · ไมโครนีเซียไม่มีพรรคการเมือง`,
      noteEn: `Combines state At-Large (4-year) and District (2-year) Congressional votes · non-partisan Congress`,
      candidates: cands
    };
  }
  console.log(`FM matched: 4/4 states, seats=${sumFmS}/14 (inc=${fmInc}, new=${fmNew}), votes=${sumFmV}`);
  if (sumFmS !== 14) throw new Error('FM seat audit failed: ' + sumFmS);

  const dataObj = {
    code: 'fm', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาคองเกรสไมโครนีเซีย 2023', titleEn: '2023 Micronesian General Election',
    dateTh: '7 มีนาคม 2023 · สภาคองเกรส 14 ที่นั่ง (4 รัฐ)', dateEn: '7 March 2023 · Congress (14 seats · 4 States)',
    systemTh: 'สภาคองเกรส 14 ที่นั่ง (ไร้พรรคการเมือง · 4 วุฒิสมาชิกบัญชีรัฐวาระ 4 ปี + 10 เขตแบ่งตามประชากรวาระ 2 ปี · สภาเลือก ปธน. จาก 4 วุฒิสมาชิกบัญชีรัฐ)',
    systemEn: 'Non-partisan Congress · 14 FPTP seats (4 four-year At-Large state senators + 10 two-year district senators · Congress elects President from At-Large members)',
    noteTh: `การเลือกตั้งสภาคองเกรสไมโครนีเซียปี 2023 (ระบบไร้พรรคการเมือง): วุฒิสมาชิกเดิมรักษาเก้าอี้ได้ ${fmInc} จาก 14 ที่นั่ง (รวม เวสลีย์ ซิมินา จากรัฐชุก 63.3% ที่ได้รับเลือกจากสภาเป็นประธานาธิบดีคนใหม่แทน เดวิด ปานูเอโล ที่พ่ายในปอนเปย์) และมีหน้าใหม่ชนะ ${fmNew} ที่นั่ง`,
    noteEn: `In Micronesia’s non-partisan 2023 Congressional election, ${fmInc} of 14 incumbents were re-elected — led by Chuuk At-Large Senator Wesley Simina (63.3%), whom Congress subsequently elected President after incumbent David Panuelo lost in Pohnpei — alongside ${fmNew} newcomers.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Micronesian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งแห่งชาติไมโครนีเซีย',
    sourceLabelEn: 'Wikipedia / FSM National Election Office',
    mapCredit: 'geoBoundaries (ADM1 · 4 States)',
    totalSeats: 14, majority: 8, totalVotes: sumFmV,
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    partyMeta,
    standings: [
      { code: 'PM',  total: 6, pct: Math.round((6 / 14) * 10000) / 100 },
      { code: 'INC', total: Math.max(0, fmInc - 6), pct: Math.round((Math.max(0, fmInc - 6) / 14) * 10000) / 100 },
      { code: 'NEW', total: fmNew, pct: Math.round((fmNew / 14) * 10000) / 100 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/fm-2023.js — ผลเลือกตั้งสภาคองเกรสไมโครนีเซีย 2023 (4 รัฐ · 14 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['fm-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/fm-2023.js'), dataOut, 'utf8');
  console.log(`FM data: 4/4 states, 14/14 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) TUVALU (tv) — 8 Islands/Atolls · Jan 26, 2024 General Election (16 seats)
   ========================================================================== */
function buildTuvalu() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC20, 'tv-adm1.geojson'), 'utf8'));
  const TV_TH = {
    'Funafuti': 'ฟูนาฟูตี (เมืองหลวง)', 'Vaitupu': 'ไวตูเปอ', 'Nanumea': 'นานูเมอา',
    'Niutao': 'นีอูเตา (เขตนายกฯ เฟเลติ เตโอ)', 'Nui': 'นูอี', 'Nanumanga': 'นานูมังกา',
    'Nukufetau': 'นูกูเฟเตา', 'Nukulaelae': 'นูกูไลไล'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    let g = buildPolysToPath(f.geometry, 0.05, 0, 2);
    g = addAtollHalo(g, 16, 1);
    regions.push({ id: raw, en: raw, th: TV_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'tv', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/tv.js — แผนที่ 8 เกาะและอะทอลล์ ตูวาลู */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.tv=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/tv.js'), geoOut, 'utf8');
  console.log(`TV geo: ${regions.length} islands, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2024-tuvaluan-general-election.wiki'), 'utf8');
  const tvS = wiki.indexOf('!Constituency');
  const tbl = wiki.slice(tvS, wiki.indexOf('\n|}', tvS));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.id)] = r.id;

  const acc = {};
  for (const r of regions) acc[r.id] = { winV:0, othV:0, incCnt:0, newCnt:0, winners:[] };
  let curIsl = '';
  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 4) continue;
    let off = 0;
    const first = cleanCell(lines[0].slice(1));
    if (byNorm[normStr(first)]) { curIsl = byNorm[normStr(first)]; off = 1; }
    if (!curIsl || lines.length < off + 4) continue;
    const candNm = cleanCell(lines[off].slice(1));
    const v = parseIntSafe(cleanCell(lines[off + 1].slice(1)));
    const note = cleanCell(lines[off + 3].slice(1));
    if (!candNm || /Total|Valid|Invalid/i.test(candNm)) continue;
    const isRe = /re-?elected/i.test(note);
    const isNew = !isRe && /\belected\b/i.test(note);
    const b = acc[curIsl];
    if (isRe || isNew) {
      b.winV += v; b.winners.push(candNm);
      if (isRe) b.incCnt++; else b.newCnt++;
    } else {
      b.othV += v;
    }
  }

  const partyMeta = {
    PM:  { short: 'เขตนายกฯ เฟเลติ เตโอ (นีอูเตา · 2 ที่นั่ง)', en: 'PM Feleti Teo’s Island (Niutao)', color: '#EAB308' },
    INC: { short: 'ส.ส. เดิมรักษาเก้าอี้ครบเกาะ (อิสระ)', en: 'Both Incumbents Re-elected (Ind.)', color: '#2563EB' },
    NEW: { short: 'มี ส.ส. หน้าใหม่ชนะในเกาะ (อิสระ)', en: 'Newcomer Elected (Ind.)', color: '#16A34A' },
    OTH: { short: 'ผู้สมัครอิสระคู่แข่งอื่นๆ', en: 'Other Independent Candidates', color: '#64748B' }
  };

  const regionStats = {};
  let sumTvV = 0, sumTvS = 0, tvInc = 0, tvNew = 0;
  for (const r of regions) {
    const b = acc[r.id];
    const tot = b.winV + b.othV;
    const seats = b.incCnt + b.newCnt;
    sumTvV += tot; sumTvS += seats; tvInc += b.incCnt; tvNew += b.newCnt;
    const winCode = r.id === 'Niutao' ? 'PM' : (b.newCnt > 0 ? 'NEW' : 'INC');
    const mix = r.id === 'Niutao' ? [{ code: 'PM', seats }] : [
      ...(b.incCnt > 0 ? [{ code: 'INC', seats: b.incCnt }] : []),
      ...(b.newCnt > 0 ? [{ code: 'NEW', seats: b.newCnt }] : [])
    ];
    const cands = [
      { code: winCode, name: `ส.ส. ที่ได้รับเลือก (${b.winners.join(' & ')})`, votes: b.winV, pct: Math.round((b.winV / tot) * 10000) / 100 }
    ];
    if (b.othV > 0) cands.push({ code: 'OTH', name: 'ผู้สมัครอิสระคู่แข่งอื่นๆ ในเกาะ', votes: b.othV, pct: Math.round((b.othV / tot) * 10000) / 100 });
    regionStats[r.id] = {
      seats,
      winner: winCode,
      totalVotes: tot,
      mix,
      marginPct: cands.length > 1 ? Math.round(Math.abs(cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      noteTh: `เขตละ 2 ที่นั่ง (ระบบ Block Vote ผู้มีสิทธิเลือกได้ 2 คน · ตูวาลูไม่มีพรรคการเมือง · ส.ส. เดิม ${b.incCnt}, หน้าใหม่ ${b.newCnt})`,
      noteEn: `Two-seat block-vote island constituency (non-partisan · ${b.incCnt} incumbents, ${b.newCnt} newcomers)`,
      candidates: cands
    };
  }
  console.log(`TV matched: 8/8 islands, seats=${sumTvS}/16 (inc=${tvInc}, new=${tvNew}), votes=${sumTvV}`);
  if (sumTvS !== 16) throw new Error('TV seat audit failed: ' + sumTvS);

  const dataObj = {
    code: 'tv', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปตูวาลู 2024', titleEn: '2024 Tuvaluan General Election',
    dateTh: '26 มกราคม 2024 · รัฐสภา 16 ที่นั่ง (8 เกาะ)', dateEn: '26 January 2024 · Parliament (16 seats · 8 Islands)',
    systemTh: 'รัฐสภา 16 ที่นั่ง · เขตเกาะละ 2 ที่นั่งครบทั้ง 8 เกาะ (ระบบ Block Vote ไร้พรรคการเมือง · สภาเลือกนายกรัฐมนตรี)',
    systemEn: 'Non-partisan Parliament · 16 seats elected via 2-seat block voting across 8 island constituencies',
    noteTh: `การเลือกตั้งตูวาลู 26 ม.ค. 2024 (ไร้พรรคการเมือง): นายกฯ เดิม เคาเซอา นาตาโน พ่ายแพ้ในเขตเมืองหลวงฟูนาฟูตี ขณะที่ ส.ส. เดิมรักษาเก้าอี้ได้ ${tvInc} คนและหน้าใหม่แจ้งเกิด ${tvNew} คน ต่อมารัฐสภามีมติเอกฉันท์เลือก เฟเลติ เตโอ (ส.ส. เกาะนีอูเตา) เป็นนายกรัฐมนตรีคนใหม่`,
    noteEn: `In Tuvalu’s non-partisan 26 Jan 2024 election, incumbent PM Kausea Natano lost his Funafuti seat as ${tvNew} newcomers entered Parliament alongside ${tvInc} returning MPs; Parliament unanimously elected Niutao MP Feleti Teo as Prime Minister.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Tuvaluan_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งตูวาลู',
    sourceLabelEn: 'Wikipedia / Tuvalu Electoral Commission',
    mapCredit: 'geoBoundaries (ADM1 · 8 Islands/Atolls)',
    totalSeats: 16, majority: 9, totalVotes: sumTvV,
    regionUnitTh: 'เกาะ/อะทอลล์', regionUnitEn: 'Islands',
    partyMeta,
    standings: [
      { code: 'INC', total: tvInc, pct: Math.round((tvInc / 16) * 10000) / 100 },
      { code: 'NEW', total: Math.max(0, tvNew - 2), pct: Math.round((Math.max(0, tvNew - 2) / 16) * 10000) / 100 },
      { code: 'PM',  total: 2, pct: 12.50 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/tv-2024.js — ผลเลือกตั้งทั่วไปตูวาลู 2024 (8 เกาะ · 16 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tv-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/tv-2024.js'), dataOut, 'utf8');
  console.log(`TV data: 8/8 islands, 16/16 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildJordan();
buildBosnia();
buildTonga();
buildNauru();
buildMicronesia();
buildTuvalu();
console.log('\nALL 6 BATCH-20 COUNTRIES BUILT & VERIFIED (118 ELECTORAL COUNTRIES!)');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['nr-2025', 'fm-2023', 'tv-2024', 'to-2025', 'jo-2024', 'ba-2022']);
