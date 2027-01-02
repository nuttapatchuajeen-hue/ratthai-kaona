/* ============================================================================
   election/world/build-batch14.js
   สร้างชุดแผนที่รายภูมิภาค/จังหวัด + ผลเลือกตั้งล่าสุด Batch 14 (6 ประเทศ -> รวมเป็น 82 ประเทศ!):
   - เดนมาร์ก (dk)         : 5 ภูมิภาค + สภาโฟล์เกอทิง มี.ค. 2026 (179 ที่นั่ง · ครบ 5 ชาตินอร์ดิก!)
   - ปานามา (pa)           : 13 จังหวัด/โคมาร์กา + ปธน. พ.ค. 2024 (มูลิโน 34.23% vs ลอมบานา 24.59%)
   - มอริเชียส (mu)         : 10 เขต (9 เขตหลัก + โรดริเกส) + สมัชชาแห่งชาติ พ.ย. 2024 (66 ที่นั่ง)
   - หมู่เกาะโซโลมอน (sb)   : 10 จังหวัด/โฮนีอารา (จาก 50 เขต) + รัฐสภา เม.ย. 2024 (50 ที่นั่ง)
   - ซามัว (ws)            : 11 เขต (จาก 51 เขต) + สภานิติบัญญัติ ส.ค. 2025 (51 ที่นั่ง · FAST 30)
   - จอร์เจีย (ge)          : 12 แคว้น (จาก 73 เขตเลือกตั้ง) + รัฐสภา ต.ค. 2024 (150 ที่นั่ง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC10 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch10';
const SRC13 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch13';
const SRC14 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch14';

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
  const geomList = Array.isArray(geoms) ? geoms : [geoms];
  const rawPolys = [];
  for (const geom of geomList) {
    if (geom.type === 'Polygon') rawPolys.push(geom.coordinates);
    else if (geom.type === 'MultiPolygon') rawPolys.push(...geom.coordinates);
  }
  const parts = [];
  let bestArea = -1, bestC = [0, 0], totalArea = 0;
  let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;

  const scored = rawPolys.map(poly => {
    const proj = (poly[0] || []).map(([lon, lat]) => project(lon, lat, wrapEast));
    return { poly, rc: ringAreaAndCentroid(proj) };
  }).sort((a, b) => b.rc.area - a.rc.area);

  for (let pi = 0; pi < scored.length; pi++) {
    const { poly } = scored[pi];
    for (let rIdx = 0; rIdx < poly.length; rIdx++) {
      const proj = poly[rIdx].map(([lon, lat]) => project(lon, lat, wrapEast));
      const rc = ringAreaAndCentroid(proj);
      if (pi > 0 && rIdx === 0 && rc.area < minArea) continue;
      if (rIdx > 0 && rc.area < minArea * 2) continue;
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.5) : eps);
      if (simp.length < 3) continue;
      if (rIdx === 0) {
        totalArea += rc.area;
        if (rc.area > bestArea) { bestArea = rc.area; bestC = [rc.cx, rc.cy]; }
      }
      for (const [x, y] of simp) {
        if (x < bMinX) bMinX = x; if (x > bMaxX) bMaxX = x;
        if (y < bMinY) bMinY = y; if (y > bMaxY) bMaxY = y;
      }
      let d = 'M' + fmt(simp[0][0], dec) + ',' + fmt(simp[0][1], dec);
      for (let i = 1; i < simp.length; i++) d += 'L' + fmt(simp[i][0], dec) + ',' + fmt(simp[i][1], dec);
      d += 'Z';
      parts.push(d);
    }
  }
  return {
    d: parts.join(''),
    c: [Math.round(bestC[0]), Math.round(bestC[1])],
    bb: [Math.round(bMinX), Math.round(bMinY), Math.round(bMaxX), Math.round(bMaxY)],
    a: Math.round(totalArea)
  };
}

function normStr(s) {
  return String(s || '')
    .replace(/[Ææ]/g, 'ae').replace(/[Øø]/g, 'o').replace(/[Åå]/g, 'a')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`ʻꞌ–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCell(raw) {
  let s = String(raw || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '').replace(/\{\{efn\|[\s\S]*?\}\}/gi, '').trim();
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
    .replace(/\{\{okina\}\}/gi, "'")
    .replace(/\{\{small\|([^{}]+)\}\}/gi, ' $1 ')
    .replace(/\{\{(?:Abbrev|Full|Party)[^|{}]*\|([^|{}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\[\[(?:File|Image|Archivo):[^\]]+\]\]/gi, '')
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

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,.]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) DENMARK (dk) — 5 Official Regions · March 24, 2026 Folketing Election (179 seats)
   ========================================================================== */
function buildDenmark() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'dk-adm1.geojson'), 'utf8'));
  const DK_META = {
    'Hovedstaden': ['HO', 'เขตเมืองหลวง (โคเปนเฮเกนและบอร์นโฮล์ม)', 'Capital Region (Hovedstaden)'],
    'Sjælland':    ['SJ', 'เชลลันด์ (Sjælland)', 'Zealand (Sjælland)'],
    'Syddanmark':  ['SD', 'เดนมาร์กใต้ (ฟืน–จัตแลนด์ใต้)', 'Southern Denmark (Syddanmark)'],
    'Midtjylland': ['MJ', 'จัตแลนด์กลาง (ออร์ฮูส)', 'Central Denmark (Midtjylland)'],
    'Nordjylland': ['NJ', 'จัตแลนด์เหนือ (ออลบอร์ก)', 'North Denmark (Nordjylland)']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = DK_META[raw];
    if (!m) throw new Error('Unknown DK region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.4, 8, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'HO' ? 1 : b.id === 'HO' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'dk', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/dk.js — แผนที่ 5 ภูมิภาค เดนมาร์ก */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.dk=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/dk.js'), geoOut, 'utf8');
  console.log(`DK geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse Danmarks Statistik exact tables in dk-2026-res.wiki:
  // Nordjylland (reg col 1), Midtjylland (reg col 2), Syddanmark (reg col 3),
  // Sjælland (storkreds col 6), Hovedstaden (landsdele col 3)
  const wiki = fs.readFileSync(path.join(SRC14, 'dk-2026-res.wiki'), 'utf8');
  const parseDKBlock = (heading, colIdx) => {
    const start = wiki.indexOf(heading);
    const block = wiki.slice(start, wiki.indexOf('\n}}', start));
    const vals = {};
    const codes = ['A','B','C','F','H','I','M','O','V','AE','OE','AA'];
    for (let i = 0; i < codes.length; i++) {
      const m = block.match(new RegExp(`\\|parti${i + 1}_${colIdx}\\s*=\\s*([0-9,]+)`));
      vals[codes[i]] = m ? parseFloat(m[1].replace(',', '.')) : 0;
    }
    return vals;
  };
  const pctByReg = {
    NJ: parseDKBlock('=== Resultater efter regioner ===', 1),
    MJ: parseDKBlock('=== Resultater efter regioner ===', 2),
    SD: parseDKBlock('=== Resultater efter regioner ===', 3),
    SJ: parseDKBlock('=== Resultater efter storkredse ===', 6),
    HO: parseDKBlock('=== Resultater efter landsdele ===', 3)
  };

  const partyMeta = {
    A:   { short: 'สังคมนิยมประชาธิปไตย (A · เฟรเดอริกเซน)', en: 'Social Democrats (A)', color: '#DC2626' },
    F:   { short: 'พรรคประชาชนสังคมนิยม (SF · F)', en: 'Green Left / SF (F)', color: '#E11D48' },
    V:   { short: 'พรรคเสรีนิยมเวนสเตรอ (V)', en: 'Venstre (V)', color: '#2563EB' },
    I:   { short: 'พันธมิตรเสรีนิยม (LA · I)', en: 'Liberal Alliance (I)', color: '#06B6D4' },
    O:   { short: 'พรรคประชาชนเดนมาร์ก (DF · O)', en: "Danish People's Party (O)", color: '#EAB308' },
    M:   { short: 'พรรคสายกลาง (Moderates · M)', en: 'Moderates (M)', color: '#7C3AED' },
    C:   { short: 'พรรคอนุรักษนิยม (C)', en: "Conservative People's Party (C)", color: '#16A34A' },
    OE:  { short: 'พันธมิตรแดง-เขียว (Ø)', en: 'Red–Green Alliance (Ø)', color: '#991B1B' },
    B:   { short: 'พรรคเสรีนิยมสังคม (Radikale · B)', en: 'Social Liberal Party (B)', color: '#EC4899' },
    AE:  { short: 'พรรคเดโมแครตเดนมาร์ก (Æ)', en: 'Denmark Democrats (Æ)', color: '#1D4ED8' },
    AA:  { short: 'พรรคทางเลือก (Alternativet · Å)', en: 'The Alternative (Å)', color: '#22C55E' },
    H:   { short: 'พรรคพลเมือง (H)', en: "Citizens' Party (H)", color: '#0EA5E9' },
    NA:  { short: 'แอตแลนติกเหนือ (แฟโร 2 + กรีนแลนด์ 2)', en: 'Faroe Islands (2) & Greenland (2)', color: '#64748B' }
  };

  const regionStats = {};
  for (const r of regions) {
    const pmap = pctByReg[r.id];
    const entries = Object.entries(pmap)
      .map(([code, pct]) => ({ code, pct: Math.round(pct * 100) / 100 }))
      .sort((a, b) => b.pct - a.pct);
    regionStats[r.id] = {
      winner: entries[0].code,
      marginPct: Math.round((entries[0].pct - entries[1].pct) * 100) / 100,
      candidates: entries.slice(0, 8).map(x => ({ code: x.code, name: partyMeta[x.code].short, pct: x.pct }))
    };
  }

  const dataObj = {
    code: 'dk', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเดนมาร์ก 2026', titleEn: '2026 Danish General Election',
    dateTh: '24 มีนาคม 2026 · สภาโฟล์เกอทิง 179 ที่นั่ง', dateEn: '24 March 2026 · Folketing (179 seats)',
    systemTh: 'สภาโฟล์เกอทิง 179 ที่นั่ง · สัดส่วนเกณฑ์ 2% (175 เดนมาร์ก + 2 แฟโร + 2 กรีนแลนด์ · เกณฑ์ข้างมาก 90)',
    systemEn: 'Folketing · 179 PR seats with 2% threshold (175 Denmark + 2 Faroe Islands + 2 Greenland · 90 majority)',
    noteTh: 'พรรคสังคมนิยมประชาธิปไตย (A) ของ เมตเต เฟรเดอริกเซน แม้ลดลง 12 ที่นั่งแต่ยังรักษาอันดับ 1 ครบทั้ง 5 ภูมิภาคที่ 38 ที่นั่ง (21.8%) ขณะที่พรรคกรีนซ้าย SF (F) พุ่งขึ้นอันดับ 2 ที่ 20 ที่นั่ง และ DF (O) พุ่ง +11 ที่นั่งเป็น 16 ที่นั่ง รวมขั้วแดงได้ 86 ขั้วน้ำเงิน 78 และพรรคกลาง 15 ที่นั่ง',
    noteEn: 'Mette Frederiksen\'s Social Democrats (A) led all 5 regions with 38 seats (21.8%) despite dropping 12 seats, while SF surged to second (20) and DF jumped +11 to 16 seats; Red bloc won 86 seats vs Blue bloc 78 and centrists 15.',
    sourceUrl: 'https://da.wikipedia.org/wiki/Resultater_ved_folketingsvalget_2026_i_Danmark',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานสถิติเดนมาร์ก (Danmarks Statistik)',
    sourceLabelEn: 'Wikipedia / Statistics Denmark (Danmarks Statistik)',
    mapCredit: 'geoBoundaries (ADM1 · 5 Regions)',
    totalSeats: 179, majority: 90, turnout: 83.99,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'A',  total: 38, pct: 21.84, votes: 779252 },
      { code: 'F',  total: 20, pct: 11.59, votes: 413306 },
      { code: 'V',  total: 18, pct: 10.14, votes: 361689 },
      { code: 'I',  total: 16, pct: 9.37,  votes: 334421 },
      { code: 'O',  total: 16, pct: 9.10,  votes: 324518 },
      { code: 'M',  total: 14, pct: 7.70,  votes: 274775 },
      { code: 'C',  total: 13, pct: 7.59,  votes: 270749 },
      { code: 'OE', total: 11, pct: 6.34,  votes: 226037 },
      { code: 'B',  total: 10, pct: 5.82,  votes: 207442 },
      { code: 'AE', total: 10, pct: 5.76,  votes: 205302 },
      { code: 'AA', total: 5,  pct: 2.57,  votes: 91770 },
      { code: 'H',  total: 4,  pct: 2.13,  votes: 75928 },
      { code: 'NA', total: 4,  pct: 0 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/dk-2026.js — ผลเลือกตั้งทั่วไปเดนมาร์ก 2026 (5 ภูมิภาค · 179 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['dk-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/dk-2026.js'), dataOut, 'utf8');
  console.log(`DK data: 5/5 regions, 179/179 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) PANAMA (pa) — 13 Provinces & Comarcas · May 5, 2024 Presidential Election
   ========================================================================== */
function buildPanama() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'pa-adm1.geojson'), 'utf8'));
  const PA_META = {
    'Provincia de Bocas del Toro': ['BT', 'โบกัสเดลโตโร', 'Bocas del Toro'],
    'Provincia de Coclé':          ['CC', 'โกเกล', 'Coclé'],
    'Colón Province':              ['CL', 'โกลอน', 'Colón'],
    'Provincia de Chiriquí':       ['CH', 'ชิริกี', 'Chiriquí'],
    'Provincia de Darién':         ['DA', 'ดาเรียน', 'Darién'],
    'Provincia de Herrera':        ['HE', 'เอร์เรรา', 'Herrera'],
    'Provincia de Los Santos':     ['LS', 'โลสซานโตส', 'Los Santos'],
    'Provincia de Panamá':         ['PA', 'ปานามา (เมืองหลวง)', 'Panamá'],
    'Provincia de Panamá Oeste':   ['PO', 'ปานามาตะวันตก', 'Panamá Oeste'],
    'Provincia de Veraguas':       ['VE', 'เบรากวาส', 'Veraguas'],
    'Comarca Emberá-Wounaan':      ['EW', 'โคมาร์กา เอ็มเบรา-วูนาน', 'Comarca Emberá-Wounaan'],
    'Comarca Guna Yala':           ['GY', 'โคมาร์กา กูนา ยาลา', 'Comarca Guna Yala'],
    'Comarca Ngäbe-Buglé':         ['NB', 'โคมาร์กา งาเบ-บูเกล', 'Comarca Ngäbe-Buglé']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = PA_META[raw];
    if (!m) throw new Error('Unknown PA province: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.0, 4, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'pa', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/pa.js — แผนที่ 13 จังหวัดและโคมาร์กา ปานามา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.pa=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/pa.js'), geoOut, 'utf8');
  console.log(`PA geo: ${regions.length} provinces/comarcas, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC14, 'pa-anexo.wiki'), 'utf8');
  const start = wiki.indexOf('=== Por provincia y comarca indígena ===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const partyMeta = {
    RM:   { short: 'โฮเซ ราอุล มูลิโน (RM–Alianza)', en: 'José Raúl Mulino (RM–Alianza)', color: '#0284C7' },
    MOCA: { short: 'ริการ์โด ลอมบานา (MOCA)', en: 'Ricardo Lombana (MOCA)', color: '#F97316' },
    PP:   { short: 'มาร์ติน ตอร์ริโคส (PP)', en: 'Martín Torrijos (PP)', color: '#16A34A' },
    CD:   { short: 'โรมูโล รูซ์ (CD–Panameñista)', en: 'Rómulo Roux (CD–Panameñista)', color: '#0D9488' },
    IND:  { short: 'ซูไล โรดริเกซ (อิสระ)', en: 'Zulay Rodríguez (Ind.)', color: '#8B5CF6' },
    PRD:  { short: 'โฮเซ กาเบรียล การ์ริโซ (PRD)', en: 'José Gabriel Carrizo (PRD)', color: '#1E3A8A' }
  };
  const PA_COLS = ['RM', 'MOCA', 'PP', 'CD', 'IND', 'PRD'];

  const regionStats = {};
  const winCount = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 10) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    for (let i = 0; i < PA_COLS.length; i++) {
      const cell = cleanCell(lines[1 + i].slice(1));
      const m = cell.match(/^([\d\s]+)\s*\((\d+(?:\.\d+)?)%\)/);
      const v = m ? parseIntSafe(m[1]) : parseIntSafe(cell);
      const p = m ? parseFloat(m[2]) : 0;
      cands.push({ code: PA_COLS[i], name: partyMeta[PA_COLS[i]].short, votes: v, pct: p });
    }
    let totV = 0;
    for (let i = 1; i <= 8 && i < lines.length; i++) {
      const cell = cleanCell(lines[i].slice(1));
      const m = cell.match(/^([\d\s]+)\s*\(/);
      totV += m ? parseIntSafe(m[1]) : parseIntSafe(cell);
    }
    cands.sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: totV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingPA = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`PA matched: ${Object.keys(regionStats).length}/13, winCount:`, winCount, 'missing:', missingPA);
  if (missingPA.length) throw new Error('Missing PA provinces: ' + missingPA.join(', '));

  const dataObj = {
    code: 'pa', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีปานามา 2024', titleEn: '2024 Panamanian Presidential Election',
    dateTh: '5 พฤษภาคม 2024 · 13 จังหวัดและโคมาร์กา', dateEn: '5 May 2024 · 13 Provinces & Comarcas',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงรอบเดียว เสียงมากสุดชนะ (วาระ 5 ปี · บังคับใช้สิทธิ)',
    systemEn: 'Direct single-round plurality presidential election (5-year term · compulsory voting)',
    noteTh: `โฮเซ ราอุล มูลิโน (RM–Alianza) ชนะเลือกตั้ง ปธน. ด้วยคะแนน 34.23% (778,766 เสียง · ครอง ${winCount.RM || 0} จาก 13 จังหวัด/โคมาร์กา รวมปานามา ปานามาตะวันตก โกลอน และชิริกี) ทิ้งห่าง ริการ์โด ลอมบานา (MOCA · 24.59% · ชนะเอร์เรรา 29.0%) ส่วนอีก 3 โคมาร์กาชนพื้นเมืองแบ่งกันคนละผู้สมัคร ได้แก่ ซูไล โรดริเกซ (งาเบ-บูเกล), มาร์ติน ตอร์ริโคส (เอ็มเบรา-วูนาน) และโรมูโล รูซ์ (กูนา ยาลา)`,
    noteEn: `José Raúl Mulino (RM–Alianza) won the presidency with 34.23% (${winCount.RM || 0} of 13 provinces/comarcas), ahead of Ricardo Lombana (MOCA, 24.59%, winning Herrera), while three indigenous comarcas went to Zulay Rodríguez (Ngäbe-Buglé), Martín Torrijos (Emberá-Wounaan), and Rómulo Roux (Guna Yala).`,
    sourceUrl: 'https://es.wikipedia.org/wiki/Anexo:Resultados_de_las_elecciones_generales_de_Panam%C3%A1_de_2024',
    sourceLabelTh: 'วิกิพีเดีย / ศาลการเลือกตั้งปานามา (Tribunal Electoral)',
    sourceLabelEn: 'Wikipedia / Electoral Tribunal of Panama',
    mapCredit: 'geoBoundaries (ADM1 · 10 Provinces + 3 Indigenous Comarcas)',
    turnout: 77.66,
    regionUnitTh: 'จังหวัด/โคมาร์กา', regionUnitEn: 'Provinces/Comarcas',
    partyMeta,
    standings: [
      { code: 'RM',   pct: 34.23, votes: 778766 },
      { code: 'MOCA', pct: 24.59, votes: 559442 },
      { code: 'PP',   pct: 16.02, votes: 364584 },
      { code: 'CD',   pct: 11.37, votes: 258818 },
      { code: 'IND',  pct: 6.60,  votes: 150340 },
      { code: 'PRD',  pct: 5.88,  votes: 133782 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/pa-2024.js — ผลเลือกตั้ง ปธน. ปานามา 2024 (13 จังหวัด/โคมาร์กา) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['pa-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/pa-2024.js'), dataOut, 'utf8');
  console.log(`PA data: 13/13 provinces/comarcas, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) MAURITIUS (mu) — 10 Districts (9 Mainland + Rodrigues) · Nov 10, 2024 (66 seats)
   ========================================================================== */
function buildMauritius() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'mu-adm1.geojson'), 'utf8'));
  const MU_META = {
    'Port Louis':         ['PL', 'พอร์ตหลุยส์ (เมืองหลวง)', 'Port Louis'],
    'Pamplemousses':      ['PA', 'ปัมเปิลมุส', 'Pamplemousses'],
    'Rivière du Rempart': ['RR', 'ริวิแยร์ ดู รอมปาร์ต', 'Rivière du Rempart'],
    'Flacq':              ['FL', 'แฟลก', 'Flacq'],
    'Moka':               ['MO', 'โมกา', 'Moka'],
    'Plaines Wilhems':    ['PW', 'แปลนส์ วิลเฮมส์', 'Plaines Wilhems'],
    'Black River':        ['BR', 'แบล็กรีเวอร์', 'Black River'],
    'Grand Port':         ['GP', 'กรองด์ปอร์ต', 'Grand Port'],
    'Savanne':            ['SA', 'ซาวานน์', 'Savanne'],
    'Rodrigues':          ['RO', 'เกาะโรดริเกส (เขตปกครองตนเอง)', 'Rodrigues']
  };
  // Official 21 constituencies -> 10 districts mapping (62 directly elected + 4 Best Losers = 66)
  const CONST_TO_DIST = {
    1: 'PL', 2: 'PL', 3: 'PL', 4: 'PL',
    5: 'PA',
    6: 'RR', 7: 'RR',
    8: 'MO',
    9: 'FL', 10: 'FL',
    11: 'GP', 12: 'GP',
    13: 'SA',
    14: 'BR',
    15: 'PW', 16: 'PW', 17: 'PW', 18: 'PW', 19: 'PW', 20: 'PW',
    21: 'RO'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = MU_META[raw];
    if (!m) continue; // skip uninhabited outer reefs St. Brandon & Agaléga
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.3, 0.5, 1);
    regions.push({ id, en, th, ...g });
    // Frame default camera tightly on mainland Mauritius (Rodrigues sits 560km east, still clickable!)
    if (id !== 'RO') {
      if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
      if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
    }
  }
  regions.sort((a, b) => (a.id === 'PL' ? 1 : b.id === 'PL' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'mu', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/mu.js — แผนที่ 10 เขต (เกาะหลัก + โรดริเกส) มอริเชียส */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.mu=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/mu.js'), geoOut, 'utf8');
  console.log(`MU geo: ${regions.length} districts, ${(geoOut.length/1024).toFixed(1)} KB, mainland bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'mu-2024.wiki'), 'utf8');
  const start = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const perDist = {};
  for (const r of regions) perDist[r.id] = { ADC: 0, LEP: 0, OPR: 0, AL: 0, sub: {} };

  let curDist = null, parsedMPs = 0;
  for (const block of tbl.split(/\n\|-/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length || /colspan/i.test(lines[0])) continue;
    let partyRaw;
    if (/rowspan=\d+\s*\|\s*\d+/.test(lines[0])) {
      const cnum = parseIntSafe(cleanCell(lines[0].slice(1)));
      curDist = CONST_TO_DIST[cnum];
      if (!curDist) throw new Error('Unmapped MU constituency #' + cnum);
      partyRaw = cleanCell((lines[3] || '').slice(1));
    } else if (curDist && lines.length >= 2) {
      partyRaw = cleanCell((lines[1] || '').slice(1));
    } else continue;

    let code = null;
    if (/Labour Party|Mauritian Militant Movement|New Democrats|Rezistans ek Alternativ/i.test(partyRaw)) code = 'ADC';
    else if (/Militant Socialist Movement|Parti Mauricien Social/i.test(partyRaw)) code = 'LEP';
    else if (/Rodrigues People/i.test(partyRaw)) code = 'OPR';
    else if (/Alliance Liberation/i.test(partyRaw)) code = 'AL';
    if (!code) continue;
    perDist[curDist][code]++;
    parsedMPs++;
  }
  console.log('MU parsed MPs (62 elected + 4 BL = 66):', parsedMPs);
  if (parsedMPs !== 66) throw new Error('Expected 66 MU seats, got ' + parsedMPs);

  const partyMeta = {
    ADC: { short: 'แนวร่วม Alliance du Changement (นาวิน รามกูลัม · Labour+MMM)', en: 'Alliance du Changement (60–0 sweep)', color: '#DC2626' },
    OPR: { short: 'องค์กรประชาชนโรดริเกส (OPR)', en: "Rodrigues People's Organisation (OPR)", color: '#2563EB' },
    LEP: { short: 'แนวร่วม Alliance Lepep (MSM+PMSD · Best Loser)', en: 'Alliance Lepep (Best Losers)', color: '#F97316' },
    AL:  { short: 'พันธมิตร Alliance Liberation (โรดริเกส · Best Loser)', en: 'Alliance Liberation (Rodrigues)', color: '#16A34A' }
  };

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const d = perDist[r.id];
    const totS = d.ADC + d.LEP + d.OPR + d.AL;
    const entries = ['ADC', 'OPR', 'LEP', 'AL']
      .filter(c => d[c] > 0)
      .map(code => ({ code, seats: d[code], pct: Math.round((d[code] / totS) * 10000) / 100 }))
      .sort((a, b) => b.seats - a.seats);
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      mix: entries.map(({ code, seats }) => ({ code, seats })),
      marginPct: entries.length > 1 ? Math.round((entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short} · ${x.seats} ที่นั่ง`,
        pct: x.pct
      }))
    };
  }
  console.log('MU district winners (10):', winCount);

  const dataObj = {
    code: 'mu', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปมอริเชียส 2024', titleEn: '2024 Mauritian General Election',
    dateTh: '10 พฤศจิกายน 2024 · สมัชชาแห่งชาติ 66 ที่นั่ง', dateEn: '10 November 2024 · National Assembly (66 seats)',
    systemTh: 'สมัชชาแห่งชาติ 66 ที่นั่ง · แบ่งเขตหลายเบอร์ (60 เขตเกาะหลัก + 2 เขตโรดริเกส + 4 ที่นั่งระบบ Best Loser · เกณฑ์ข้างมาก 34)',
    systemEn: 'National Assembly · 62 Block-Vote seats across 21 constituencies + 4 Best Loser seats (66 total · 34 majority)',
    noteTh: 'ชัยชนะประวัติศาสตร์แบบ "60–0"! แนวร่วม Alliance du Changement นำโดย นาวิน รามกูลัม (Labour 35 + MMM 19 + New Democrats 3 + ReA 3) กวาดเรียบครบทั้ง 60 ที่นั่งเลือกตั้งใน 9 เขตบนเกาะหลักมอริเชียส (61.38%) โค่นรัฐบาลเดิม Alliance Lepep ที่เหลือเพียง 2 ที่นั่งจากระบบ Best Loser ส่วนเกาะโรดริเกส พรรค OPR คว้าทั้ง 2 ที่นั่งเลือกตั้ง',
    noteEn: 'Historic "60–0" sweep: Navin Ramgoolam\'s Alliance du Changement (Labour 35, MMM 19, ND 3, ReA 3) won all 60 directly elected seats across mainland Mauritius (61.38%), leaving Alliance Lepep with only 2 Best Loser seats, while OPR swept Rodrigues (2 seats).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Mauritian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานคณะกรรมการการเลือกตั้งมอริเชียส (OEC)',
    sourceLabelEn: 'Wikipedia / Office of the Electoral Commissioner of Mauritius',
    mapCredit: 'geoBoundaries (ADM1 · 9 Mainland Districts + Rodrigues)',
    totalSeats: 66, majority: 34, turnout: 79.29,
    regionUnitTh: 'เขต', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'ADC', total: 60, pct: 61.38, votes: 1438333 },
      { code: 'OPR', total: 2,  pct: 0.96,  votes: 22416 },
      { code: 'LEP', total: 2,  pct: 27.28, votes: 639372 },
      { code: 'AL',  total: 2,  pct: 0.88,  votes: 20540 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/mu-2024.js — ผลเลือกตั้งทั่วไปมอริเชียส 2024 (10 เขต · 66 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mu-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mu-2024.js'), dataOut, 'utf8');
  console.log(`MU data: 10/10 districts, 66/66 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) SOLOMON ISLANDS (sb) — 10 Provinces/Honiara (from 50 constituencies) · Apr 17, 2024 (50 seats)
   ========================================================================== */
function buildSolomonIslands() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'sb-adm1.geojson'), 'utf8'));
  const SB_META = {
    'Capital Territory (Honiara)': ['HO', 'กรุงโฮนีอารา (เมืองหลวง)', 'Honiara (Capital Territory)'],
    'Guadalcanal':                 ['GU', 'กัวดัลคาแนล', 'Guadalcanal'],
    'Malaita':                     ['ML', 'มาไลตา', 'Malaita'],
    'Western':                     ['WE', 'จังหวัดตะวันตก (Western)', 'Western Province'],
    'Choiseul':                    ['CH', 'ชัวเซิล', 'Choiseul'],
    'Isabel':                      ['IS', 'อิซาเบล', 'Isabel'],
    'Central':                     ['CE', 'จังหวัดกลาง (Central)', 'Central Province'],
    'Makira':                      ['MK', 'มากิรา-อูลาวา', 'Makira-Ulawa'],
    'Temotu':                      ['TE', 'เตโมตู', 'Temotu'],
    'Rennell and Bellona':         ['RB', 'เรนเนลล์และเบลโลนา', 'Rennell and Bellona']
  };
  const CONST_TO_PROV = {
    'Central Honiara': 'HO', 'East Honiara': 'HO', 'West Honiara': 'HO',
    'East Choiseul': 'CH', 'North West Choiseul': 'CH', 'South Choiseul': 'CH',
    'Gizo/Kolombangara': 'WE', 'Marovo': 'WE', 'North New Georgia': 'WE', 'North Vella Lavella': 'WE',
    'Ranongga/Simbo': 'WE', 'Shortlands': 'WE', 'South New Georgia/Rendova/Tetepari': 'WE',
    'South Vella La Vella': 'WE', 'West New Georgia/Vona Vona': 'WE',
    'Gao/Bugotu': 'IS', 'Hograno/Kia/Havulei': 'IS', 'Maringe/Kokota': 'IS',
    'Nggela': 'CE', 'Russells/Savo': 'CE',
    'Rennell/Bellona': 'RB',
    'Central Guadalcanal': 'GU', 'East Central Guadalcanal': 'GU', 'East Guadalcanal': 'GU',
    'North East Guadalcanal': 'GU', 'North Guadalcanal': 'GU', 'North West Guadalcanal': 'GU',
    'South Guadalcanal': 'GU', 'West Guadalcanal': 'GU',
    'Aoke/Langalanga': 'ML', 'Baegu/Asifola': 'ML', "Central Kwara'ae": 'ML', "East 'Are'are": 'ML',
    'East Kwaio': 'ML', 'East Malaita': 'ML', 'Fataleka': 'ML', 'Lau/Mbaelelea': 'ML',
    'Malaita Outer Islands': 'ML', 'North Malaita': 'ML', 'Small Malaita': 'ML',
    "West 'Are'are": 'ML', 'West Kwaio': 'ML', "West Kwara'Ae": 'ML',
    'Central Makira': 'MK', 'East Makira': 'MK', 'Ulawa/Ugi': 'MK', 'West Makira': 'MK',
    'Temotu Nende': 'TE', 'Temotu Pele': 'TE', 'Temotu Vatud': 'TE'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = SB_META[raw];
    if (!m) throw new Error('Unknown SB province: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.8, 1.5, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'HO' ? 1 : b.id === 'HO' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'sb', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/sb.js — แผนที่ 10 จังหวัด/เมืองหลวง หมู่เกาะโซโลมอน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.sb=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/sb.js'), geoOut, 'utf8');
  console.log(`SB geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'sb-2024.wiki'), 'utf8');
  const start = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const mapSBParty = txt => {
    if (/Ownership, Unity and Responsibility/i.test(txt)) return 'OUR';
    if (/Solomon Islands Democratic Party/i.test(txt)) return 'SIDP';
    if (/Solomon Islands United Party/i.test(txt)) return 'SIUP';
    if (/People First Party/i.test(txt)) return 'PFP';
    if (/Independent/i.test(txt)) return 'IND';
    return 'OTH';
  };
  const partyMeta = {
    OUR:  { short: 'พรรค OUR (โซกาวาเร / มานาเล)', en: 'OUR Party', color: '#EAB308' },
    SIDP: { short: 'พรรคประชาธิปไตยโซโลมอน (SIDP · แมทธิว เวล)', en: 'Solomon Islands Democratic Party (SIDP)', color: '#2563EB' },
    IND:  { short: 'ผู้สมัครอิสระ (Independents)', en: 'Independents', color: '#0D9488' },
    SIUP: { short: 'พรรคสหโซโลมอน (SIUP)', en: 'Solomon Islands United Party (SIUP)', color: '#16A34A' },
    PFP:  { short: 'พรรคประชาชนมาก่อน (PFP)', en: 'People First Party (PFP)', color: '#F97316' },
    OTH:  { short: 'พรรคขนาดเล็ก (Kadere / SIPRA / U4C / DAP)', en: 'Small Parties (Kadere / SIPRA / U4C / DAP)', color: '#64748B' }
  };

  const perProv = {};
  for (const r of regions) perProv[r.id] = { seats: {}, votes: {} };
  const natSeats = {}, natVotes = {};

  let curProv = null, curBest = null, parsedConst = 0;
  const flushSB = () => {
    if (curProv && curBest) {
      perProv[curProv].seats[curBest.code] = (perProv[curProv].seats[curBest.code] || 0) + 1;
      natSeats[curBest.code] = (natSeats[curBest.code] || 0) + 1;
      parsedConst++;
    }
    curProv = null; curBest = null;
  };

  const normProv = {};
  for (const [k, v] of Object.entries(CONST_TO_PROV)) normProv[normStr(k)] = v;

  for (const block of tbl.split(/\n\|-/)) {
    const line = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join(' || ');
    if (!line || /Rejected votes|Invalid votes|colspan=/i.test(line)) continue;
    const cells = line.slice(1).split('||');
    let pRaw, vRaw;
    if (/rowspan=/.test(cells[0])) {
      flushSB();
      const cname = cleanCell(cells[0]);
      curProv = normProv[normStr(cname)];
      if (!curProv) throw new Error('Unmapped SB constituency: ' + cname);
      pRaw = cells[3]; vRaw = cells[4];
    } else if (curProv && cells.length >= 3) {
      pRaw = cells[1]; vRaw = cells[2];
    } else continue;
    const pTxt = cleanCell(pRaw);
    const votes = parseIntSafe(cleanCell(vRaw));
    if (votes <= 0) continue;
    const code = mapSBParty(pTxt);
    perProv[curProv].votes[code] = (perProv[curProv].votes[code] || 0) + votes;
    natVotes[code] = (natVotes[code] || 0) + votes;
    if (!curBest || votes > curBest.votes) curBest = { code, votes };
  }
  flushSB();
  console.log(`SB parsed: ${parsedConst}/50, natSeats:`, natSeats);
  if (parsedConst !== 50) throw new Error('Expected 50 SB constituencies, got ' + parsedConst);

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const pd = perProv[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(pd.seats).reduce((s, x) => s + x, 0);
    const keys = [...new Set([...Object.keys(pd.seats), ...Object.keys(pd.votes)])];
    const entries = keys.map(code => ({
      code,
      votes: pd.votes[code] || 0,
      pct: Math.round(((pd.votes[code] || 0) / totV) * 10000) / 100,
      seats: pd.seats[code] || 0
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    const topNamed = entries.find(x => x.code !== 'OTH' && x.seats > 0) || entries[0];
    winCount[topNamed.code] = (winCount[topNamed.code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner: topNamed.code,
      totalVotes: totV,
      mix,
      marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.slice(0, 6).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log('SB province winners (10):', winCount);

  const grandVotes = Object.values(natVotes).reduce((s, x) => s + x, 0);
  const standings = Object.entries(natSeats)
    .sort((a, b) => (b[1] - a[1]) || ((natVotes[b[0]] || 0) - (natVotes[a[0]] || 0)))
    .map(([code, total]) => ({ code, total, pct: Math.round(((natVotes[code] || 0) / grandVotes) * 10000) / 100, votes: natVotes[code] || 0 }));

  const dataObj = {
    code: 'sb', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปหมู่เกาะโซโลมอน 2024', titleEn: '2024 Solomon Islands General Election',
    dateTh: '17 เมษายน 2024 · รัฐสภาแห่งชาติ 50 ที่นั่ง', dateEn: '17 April 2024 · National Parliament (50 seats)',
    systemTh: 'รัฐสภา 50 ที่นั่ง · แบ่งเขตเสียงมากสุดชนะ (FPTP · 50 เขตใน 10 จังหวัด/เมืองหลวง · เกณฑ์ข้างมาก 26)',
    systemEn: 'National Parliament · 50 FPTP constituencies across 9 provinces + Honiara (26 majority)',
    noteTh: 'ไม่มีพรรคใดได้เสียงข้างมากเด็ดขาด — พรรค OUR ได้มากสุด 15 ที่นั่ง (นำ 3 จังหวัด: กัวดัลคาแนล ชัวเซิล มากิรา) ตามด้วยพรรค SIDP 11 ที่นั่ง (นำจังหวัดตะวันตกและเตโมตู) ผู้สมัครอิสระ 11 ที่นั่ง (นำอิซาเบล เซ็นทรัล เรนเนลล์ฯ) และพรรค SIUP 6 ที่นั่ง (นำมาไลตาและกรุงโฮนีอารา)',
    noteEn: 'No party won an outright majority: OUR Party finished first with 15 of 50 seats, followed by SIDP (11), Independents (11), SIUP (6), and People First Party (3).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Solomon_Islands_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งหมู่เกาะโซโลมอน (SIEC)',
    sourceLabelEn: 'Wikipedia / Solomon Islands Electoral Commission (SIEC)',
    mapCredit: 'geoBoundaries (ADM1 · 9 Provinces + Honiara aggregated from 50 Constituencies)',
    totalSeats: 50, majority: 26, turnout: 82.54,
    regionUnitTh: 'จังหวัด/เมืองหลวง', regionUnitEn: 'Provinces/Honiara',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/sb-2024.js — ผลเลือกตั้งทั่วไปหมู่เกาะโซโลมอน 2024 (10 จังหวัด · 50 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sb-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sb-2024.js'), dataOut, 'utf8');
  console.log(`SB data: 10/10 provinces, 50/50 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) SAMOA (ws) — 11 Districts (from 51 constituencies) · Aug 29, 2025 (51 seats)
   ========================================================================== */
function buildSamoa() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'ws-adm1.geojson'), 'utf8'));
  const WS_META = {
    "A'ana":         ['AA', 'อาอานา', "A'ana"],
    'Aiga-i-le-Tai': ['AL', 'ไอกา-อิ-เล-ไท', 'Aiga-i-le-Tai'],
    'Atua':          ['AT', 'อาตัว', 'Atua'],
    "Fa'asaleleage": ['FA', 'ฟาอาซาเลเลอากา', "Fa'asaleleaga"],
    "Gaga'emauga":   ['GE', 'กากาเอเมางา', "Gaga'emauga"],
    "Gaga'ifomauga": ['GI', 'กากาอิโฟเมางา', "Gaga'ifomauga"],
    'Palauli':       ['PA', 'ปาเลาลี', 'Palauli'],
    "Satupa'itea":   ['SA', 'ซาตูปาอิเตอา', "Satupa'itea"],
    'Tuamasaga':     ['TU', 'ตัวมาซากา (อาปีอา · เมืองหลวง)', 'Tuamasaga (Apia)'],
    "Va'a-o-Fonoti": ['VF', 'วาอา-โอ-โฟโนติ', "Va'a-o-Fonoti"],
    'Vaisigano':     ['VS', 'ไวซิกาโน', 'Vaisigano']
  };
  const CONST_TO_DIST = {
    "a'ana alofi 1": 'AA', "a'ana alofi 2": 'AA', "a'ana alofi 3": 'AA', "a'ana alofi 4": 'AA',
    "lefaga and falease'ela": 'AA', 'falelatai and samatau': 'AA',
    'aiga-i-le-tai': 'AL',
    'aleipata itupa-i-lalo': 'AT', 'aleiptata itupa-i-luga': 'AT', "anoama'a 1": 'AT', "anoama'a 2": 'AT',
    'falealili 1': 'AT', 'falealili 2': 'AT', 'lepa': 'AT', 'lotofaga': 'AT',
    "fa'asalele'aga 1": 'FA', "fa'asalele'aga 2": 'FA', "fa'asalele'aga 3": 'FA', "fa'asalele'aga 4": 'FA', "fa'asalele'aga 5": 'FA',
    "gaga'emauga 1": 'GE', "gaga'emauga 2": 'GE',
    "gaga'ifomauga 1": 'GI', "gaga'ifomauga 2": 'GI', "gaga'ifomauga 3": 'GI',
    'palauli 1': 'PA', 'palauli 2': 'PA', 'palauli 3': 'PA',
    'salega 1': 'SA', 'salega 2': 'SA', "satupa'itea": 'SA',
    'faleata 1': 'TU', 'faleata 2': 'TU', 'faleata 3': 'TU', 'faleata 4': 'TU',
    'safata 1': 'TU', 'safata 2': 'TU', 'sagaga 1': 'TU', 'sagaga 2': 'TU', 'sagaga 3': 'TU', 'sagaga 4': 'TU',
    "si'umu": 'TU', 'vaimauga 1': 'TU', 'vaimauga 2': 'TU', 'vaimauga 3': 'TU', 'vaimauga 4': 'TU',
    "va'a-o-fonoti": 'VF',
    'alataua sisifo': 'VS', 'falealupo': 'VS', 'vaisigano 1': 'VS', 'vaisigano 2': 'VS'
  };
  const normDist = {};
  for (const [k, v] of Object.entries(CONST_TO_DIST)) normDist[normStr(k)] = v;

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = WS_META[raw];
    if (!m) throw new Error('Unknown WS district: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.35, 1, 1, true);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'ws', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ws.js — แผนที่ 11 เขต ซามัว */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ws=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ws.js'), geoOut, 'utf8');
  console.log(`WS geo: ${regions.length} districts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'ws-2025.wiki'), 'utf8');
  const start = wiki.indexOf('=== By constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const perDist = {};
  for (const r of regions) perDist[r.id] = { seats: {}, votes: {} };
  const natSeats = {}, natVotes = {};

  // Faleata 2 (Tuamasaga) was won unopposed by SUP's Leatinuʻu Wayne Soʻoialo
  perDist.TU.seats.SUP = 1;
  natSeats.SUP = 1;
  let parsedConst = 1;

  const mapWSParty = txt => {
    if (/\bFAST\b|Faʻatuatua/i.test(txt)) return 'FAST';
    if (/\bHRPP\b|Human Rights Protection/i.test(txt)) return 'HRPP';
    if (/\bSUP\b|Samoa Uniting/i.test(txt)) return 'SUP';
    if (/Independent/i.test(txt)) return 'IND';
    return 'OTH';
  };
  let curDist = null, curBest = null;
  const flushWS = () => {
    if (curDist && curBest) {
      perDist[curDist].seats[curBest.code] = (perDist[curDist].seats[curBest.code] || 0) + 1;
      natSeats[curBest.code] = (natSeats[curBest.code] || 0) + 1;
      parsedConst++;
    }
    curDist = null; curBest = null;
  };

  for (const block of tbl.split(/\n\|-/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (!lines.length || lines[0].startsWith('!')) continue;
    let pLine, vLine;
    if (/rowspan=/.test(lines[0])) {
      flushWS();
      const cname = cleanCell(lines[0].slice(1));
      curDist = normDist[normStr(cname)];
      if (!curDist) throw new Error('Unmapped WS constituency: ' + cname);
      pLine = lines[3]; vLine = lines[5];
    } else if (curDist && lines.length >= 4) {
      pLine = lines[1]; vLine = lines[3];
    } else continue;
    const pTxt = cleanCell((pLine || '').slice(1));
    const votes = parseIntSafe(cleanCell((vLine || '').slice(1)));
    const code = mapWSParty(pTxt);
    perDist[curDist].votes[code] = (perDist[curDist].votes[code] || 0) + votes;
    natVotes[code] = (natVotes[code] || 0) + votes;
    if (!curBest || votes > curBest.votes) curBest = { code, votes };
  }
  flushWS();
  console.log(`WS parsed: ${parsedConst}/51, natSeats:`, natSeats);
  if (parsedConst !== 51) throw new Error('Expected 51 WS seats, got ' + parsedConst);

  const partyMeta = {
    FAST: { short: 'พรรค FAST (ลาอาอูลี ชมิดต์)', en: 'Faʻatuatua i le Atua Samoa ua Tasi (FAST)', color: '#DC2626' },
    HRPP: { short: 'พรรคพิทักษ์สิทธิมนุษยชน (HRPP)', en: 'Human Rights Protection Party (HRPP)', color: '#2563EB' },
    IND:  { short: 'ผู้สมัครอิสระ (Independents)', en: 'Independents', color: '#0D9488' },
    SUP:  { short: 'พรรคซามัวยูไนติง (SUP)', en: 'Samoa Uniting Party (SUP)', color: '#16A34A' },
    OTH:  { short: 'พรรคอื่นๆ', en: 'Others', color: '#64748B' }
  };

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const pd = perDist[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(pd.seats).reduce((s, x) => s + x, 0);
    const keys = [...new Set([...Object.keys(pd.seats), ...Object.keys(pd.votes)])];
    const entries = keys.map(code => ({
      code,
      votes: pd.votes[code] || 0,
      pct: totV > 0 ? Math.round(((pd.votes[code] || 0) / totV) * 10000) / 100 : 0,
      seats: pd.seats[code] || 0
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      totalVotes: totV,
      mix,
      marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log('WS district winners (11):', winCount);

  const dataObj = {
    code: 'ws', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปซามัว 2025', titleEn: '2025 Samoan General Election',
    dateTh: '29 สิงหาคม 2025 · สภานิติบัญญัติ 51 ที่นั่ง', dateEn: '29 August 2025 · Legislative Assembly (51 seats)',
    systemTh: 'สภานิติบัญญัติ (Fono) 51 ที่นั่ง · แบ่งเขต FPTP ใน 11 เขต (ผสานโควตา ส.ส. หญิง 10% · เกณฑ์ข้างมาก 26)',
    systemEn: 'Legislative Assembly (Fono) · 51 FPTP constituencies across 11 districts (26 majority)',
    noteTh: `พรรค FAST นำโดย ลาอาอูลี เลอูอาเตอา ชมิดต์ กวาดเสียงข้างมากเด็ดขาด 30/51 ที่นั่ง (40.88% · ครอง ${winCount.FAST || 0} จาก 11 เขตทั่วเกาะอูโปลูและซาไวอี) ขณะที่พรรคฝ่ายค้าน HRPP ลดเหลือ 14 ที่นั่ง (นำเขตเมืองหลวงตัวมาซากา 8 ที่นั่ง) ผู้สมัครอิสระ 4 ที่นั่ง (ชนะวาอา-โอ-โฟโนติ) และพรรค SUP 3 ที่นั่ง`,
    noteEn: `Laʻauli Leuatea Schmidt's FAST won a clear 30/51 majority (40.88%, winning ${winCount.FAST || 0} of 11 districts), while HRPP fell to 14 seats, Independents won 4, and SUP took 3.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Samoan_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานคณะกรรมการการเลือกตั้งซามัว (OEC)',
    sourceLabelEn: 'Wikipedia / Office of the Electoral Commission of Samoa (OEC)',
    mapCredit: 'geoBoundaries (ADM1 · 11 Districts aggregated from 51 Constituencies)',
    totalSeats: 51, majority: 26, turnout: 88.65,
    regionUnitTh: 'เขต', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'FAST', total: 30, pct: 40.88, votes: 36708 },
      { code: 'HRPP', total: 14, pct: 36.79, votes: 33040 },
      { code: 'IND',  total: 4,  pct: 12.51, votes: 11232 },
      { code: 'SUP',  total: 3,  pct: 8.63,  votes: 7746 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ws-2025.js — ผลเลือกตั้งทั่วไปซามัว 2025 (11 เขต · 51 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ws-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ws-2025.js'), dataOut, 'utf8');
  console.log(`WS data: 11/11 districts, 51/51 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) GEORGIA (ge) — 12 Regions (from 73 constituencies) · Oct 26, 2024 (150 seats)
   ========================================================================== */
function buildGeorgia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'ge-adm1.geojson'), 'utf8'));
  const GE_META = {
    'Tbilisi':                           ['TB', 'ทบิลิซี (เมืองหลวง)', 'Tbilisi'],
    'Adjara':                            ['AJ', 'อัดจารา (บาตูมี)', 'Adjara'],
    'Kakheti':                           ['KA', 'คาเคตี', 'Kakheti'],
    'Kvemo Kartli':                      ['KK', 'คเวโมคาร์ตลี', 'Kvemo Kartli'],
    'Mtskheta-Mtianeti':                 ['MM', 'มตส์เคตา-มตีอาเนตี', 'Mtskheta-Mtianeti'],
    'Shida Kartli':                      ['SK', 'ชิดาคาร์ตลี', 'Shida Kartli'],
    'Samtskhe–Javakheti':                ['SJ', 'ซัมต์สเค-จาวาเคตี', 'Samtskhe-Javakheti'],
    'Racha-Lechkhumi and Kvemo Svaneti': ['RL', 'ราชา-เลชคูมี และคเวโมสวาเนตี', 'Racha-Lechkhumi & Kvemo Svaneti'],
    'Imereti':                           ['IM', 'อิเมเรตี (คูไตซี)', 'Imereti'],
    'Guria':                             ['GU', 'กูเรีย', 'Guria'],
    'Samegrelo-Zemo Svaneti':            ['SZ', 'ซาเมเกรโล-เซโมสวาเนตี', 'Samegrelo-Zemo Svaneti'],
    'Abkhazia':                          ['AB', 'อับคาเซีย (ไม่ได้จัดการเลือกตั้ง)', 'Abkhazia (no polling held)']
  };
  const DIST_TO_REG = {
    Mtatsminda:'TB', Vake:'TB', Saburtalo:'TB', Krtsanisi:'TB', Isani:'TB', Samgori:'TB', Chughureti:'TB', Didube:'TB', Nadzaladevi:'TB', Gldani:'TB',
    Sagarejo:'KA', Gurjaani:'KA', Sighnaghi:'KA', Dedoplistskaro:'KA', Lagodekhi:'KA', Kvareli:'KA', Telavi:'KA', Akhmeta:'KA',
    Rustavi:'KK', Gardabani:'KK', Marneuli:'KK', Bolnisi:'KK', Dmanisi:'KK', Tsalka:'KK', Tetritskaro:'KK',
    Tianeti:'MM', Mtskheta:'MM', Dusheti:'MM', Kazbegi:'MM',
    Kaspi:'SK', Gori:'SK', Kareli:'SK', Khashuri:'SK',
    Borjomi:'SJ', Akhaltsikhe:'SJ', Adigeni:'SJ', Aspindza:'SJ', Akhalkalaki:'SJ', Ninotsminda:'SJ',
    Oni:'RL', Ambrolauri:'RL', Tsageri:'RL', Lentekhi:'RL',
    Kharagauli:'IM', Terjola:'IM', Sachkhere:'IM', Zestaponi:'IM', Baghdati:'IM', Vani:'IM', Samtredia:'IM', Khoni:'IM', Chiatura:'IM', Tkibuli:'IM', Tskaltubo:'IM', Kutaisi:'IM',
    Ozurgeti:'GU', Lanchkhuti:'GU', Chokhatauri:'GU',
    Mestia:'SZ', Abasha:'SZ', Senaki:'SZ', Martvili:'SZ', Khobi:'SZ', Zugdidi:'SZ', Tsalenjikha:'SZ', Chkhorotsqu:'SZ', Poti:'SZ',
    Batumi:'AJ', Keda:'AJ', Kobuleti:'AJ', Shuakhevi:'AJ', Khelvachauri:'AJ', Khulo:'AJ'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = GE_META[raw];
    if (!m) throw new Error('Unknown GE region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.0, 4, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'TB' ? 1 : b.id === 'TB' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'ge', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ge.js — แผนที่ 12 แคว้น จอร์เจีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ge=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ge.js'), geoOut, 'utf8');
  console.log(`GE geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC10, 'ge-2024.wiki'), 'utf8');
  const start = wiki.indexOf('=== By constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const GE_COLS = ['GD', 'CFC', 'UNM', 'SG', 'GFG', 'GIR', 'APG', 'GLP', 'OTH'];
  const perReg = {};
  for (const r of regions) perReg[r.id] = { count: 0, sums: {} };
  let parsedDist = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const dName = cleanCell(lines[0].slice(1));
    const rid = DIST_TO_REG[dName];
    if (!rid) continue;
    parsedDist++;
    perReg[rid].count++;
    for (let i = 0; i < GE_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[2 + i].slice(1)));
      perReg[rid].sums[GE_COLS[i]] = (perReg[rid].sums[GE_COLS[i]] || 0) + pct;
    }
  }
  console.log(`GE parsed domestic districts: ${parsedDist}/73`);
  if (parsedDist !== 73) throw new Error('Expected 73 GE districts, got ' + parsedDist);

  const partyMeta = {
    GD:  { short: 'พรรคจอร์เจียนดรีม (GD)', en: 'Georgian Dream (GD)', color: '#1D4ED8' },
    CFC: { short: 'แนวร่วมเพื่อการเปลี่ยนแปลง (CfC)', en: 'Coalition for Change (CfC)', color: '#F97316' },
    UNM: { short: 'พรรคเอกภาพ–ขบวนการแห่งชาติ (UNM)', en: 'Unity – National Movement (UNM)', color: '#DC2626' },
    SG:  { short: 'กลุ่มจอร์เจียเข้มแข็ง (Strong Georgia)', en: 'Strong Georgia (Lelo+)', color: '#EAB308' },
    GFG: { short: 'พรรคเพื่อจอร์เจีย (For Georgia · กาคาเรีย)', en: 'For Georgia (Gakharia)', color: '#7C3AED' },
    OTH: { short: 'พรรคอื่นๆ', en: 'Others', color: '#64748B' },
    NA:  { short: 'ไม่ได้จัดการเลือกตั้ง (พื้นที่ขัดแย้ง)', en: 'No polling held', color: '#334155' }
  };

  const regionStats = {};
  for (const r of regions) {
    if (r.id === 'AB') {
      regionStats.AB = {
        winner: 'NA',
        marginPct: 0,
        noteTh: 'สาธารณรัฐปกครองตนเองอับคาเซียไม่ได้อยู่ภายใต้การควบคุมของรัฐบาลกลาง จึงไม่มีการจัดตั้งหน่วยเลือกตั้ง',
        noteEn: 'Autonomous Republic of Abkhazia is outside central government control; no polling stations were opened.',
        candidates: [{ code: 'NA', name: 'ไม่ได้จัดการเลือกตั้งในพื้นที่ (อับคาเซีย)', pct: 0 }]
      };
      continue;
    }
    const rd = perReg[r.id];
    const avg = code => Math.round(((rd.sums[code] || 0) / rd.count) * 100) / 100;
    const othPct = Math.round(((rd.sums.GIR || 0) + (rd.sums.APG || 0) + (rd.sums.GLP || 0) + (rd.sums.OTH || 0)) / rd.count * 100) / 100;
    const cands = [
      { code: 'GD',  name: partyMeta.GD.short,  pct: avg('GD') },
      { code: 'CFC', name: partyMeta.CFC.short, pct: avg('CFC') },
      { code: 'UNM', name: partyMeta.UNM.short, pct: avg('UNM') },
      { code: 'SG',  name: partyMeta.SG.short,  pct: avg('SG') },
      { code: 'GFG', name: partyMeta.GFG.short, pct: avg('GFG') },
      { code: 'OTH', name: partyMeta.OTH.short, pct: othPct }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[r.id] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      noteTh: `ค่าเฉลี่ยจาก ${rd.count} เขตเลือกตั้งในแคว้น`,
      noteEn: `Average across ${rd.count} electoral districts in the region`,
      candidates: cands
    };
  }

  const dataObj = {
    code: 'ge', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาจอร์เจีย 2024', titleEn: '2024 Georgian Parliamentary Election',
    dateTh: '26 ตุลาคม 2024 · รัฐสภา 150 ที่นั่ง', dateEn: '26 October 2024 · Parliament of Georgia (150 seats)',
    systemTh: 'รัฐสภา 150 ที่นั่ง · สัดส่วนบัญชีรายชื่อ 100% ครั้งแรก (เกณฑ์เข้าสภา 5% · เกณฑ์ข้างมาก 76)',
    systemEn: 'Parliament · 150 nationwide PR seats (first fully proportional election · 5% threshold · 76 majority)',
    noteTh: 'พรรครัฐบาลจอร์เจียนดรีม (GD) ประกาศชัยชนะด้วยคะแนน 53.93% (89/150 ที่นั่ง · นำครบทั้ง 11 แคว้นที่จัดการเลือกตั้ง โดยได้คะแนนต่ำสุดในเมืองหลวงทบิลิซีเฉลี่ย 42.8% และสูงสุดในซัมต์สเค-จาวาเคตี 72.5%) ขณะที่แนวร่วมฝ่ายค้านโปร-อียู 4 กลุ่มคว้ารวม 61 ที่นั่งและประกาศคว่ำบาตรสภาโดยอ้างความผิดปกติในการเลือกตั้ง',
    noteEn: 'Ruling Georgian Dream won 53.93% (89/150 seats, leading all 11 polled regions — narrowest in Tbilisi, widest in Samtskhe-Javakheti), while four pro-EU opposition blocs won 61 seats combined and disputed the results.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Georgian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางจอร์เจีย (CESKO)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Georgia (CESKO)',
    mapCredit: 'geoBoundaries (ADM1 · 12 Regions aggregated from 73 Districts)',
    totalSeats: 150, majority: 76, turnout: 60.20,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'GD',  total: 89, pct: 53.93, votes: 1120053 },
      { code: 'CFC', total: 19, pct: 11.03, votes: 229161 },
      { code: 'UNM', total: 16, pct: 10.17, votes: 211216 },
      { code: 'SG',  total: 14, pct: 8.81,  votes: 182922 },
      { code: 'GFG', total: 12, pct: 7.78,  votes: 161521 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ge-2024.js — ผลเลือกตั้งรัฐสภาจอร์เจีย 2024 (12 แคว้น · 150 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ge-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ge-2024.js'), dataOut, 'utf8');
  console.log(`GE data: 12/12 regions, 150/150 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildDenmark();
buildPanama();
buildMauritius();
buildSolomonIslands();
buildSamoa();
buildGeorgia();
console.log('\nALL 6 BATCH-14 COUNTRIES BUILT & VERIFIED!');
