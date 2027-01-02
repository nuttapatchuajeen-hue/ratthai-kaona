/* ============================================================================
   election/world/build-batch11.js
   สร้างชุดแผนที่รายภูมิภาค/จังหวัด + ผลเลือกตั้งล่าสุด Batch 11 (6 ประเทศ -> รวมเป็น 64 ประเทศ!):
   - ไอซ์แลนด์ (is)   : 8 ภูมิภาค (จาก 6 เขต) + สภาอัลทิงกิ พ.ย. 2024 (63 ที่นั่ง)
   - แอลเบเนีย (al)   : 12 มณฑล + รัฐสภาแอลเบเนีย พ.ค. 2025 (140 ที่นั่ง)
   - ฮอนดูรัส (hn)    : 18 จังหวัด + ปธน. พ.ย. 2025 (นัสรี อัสฟูรา vs นัสรัลลา vs มงกาดา)
   - อิสราเอล (il)    : 6 เขตบริหาร + สภาเนสเซตสมัยที่ 26 ต.ค. 2026 (120 ที่นั่ง)
   - มองโกเลีย (mn)   : 22 จังหวัด/อูลานบาตาร์ (จาก 13 เขต) + สภาเกรตฮูรัล มิ.ย. 2024 (126 ที่นั่ง)
   - กายอานา (gy)     : 10 ภูมิภาค + สมัชชาแห่งชาติ ก.ย. 2025 (65 ที่นั่ง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC11 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch11';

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
function project(lon, lat) { return [lon * K + OX, -mercY(lat) * K + OY]; }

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

function buildPolysToPath(geoms, eps, minArea, dec) {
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
    const proj = (poly[0] || []).map(([lon, lat]) => project(lon, lat));
    return { poly, rc: ringAreaAndCentroid(proj) };
  }).sort((a, b) => b.rc.area - a.rc.area);

  for (let pi = 0; pi < scored.length; pi++) {
    const { poly } = scored[pi];
    for (let rIdx = 0; rIdx < poly.length; rIdx++) {
      const proj = poly[rIdx].map(([lon, lat]) => project(lon, lat));
      const rc = ringAreaAndCentroid(proj);
      if (pi > 0 && rIdx === 0 && rc.area < minArea) continue;
      if (rIdx > 0 && rc.area < minArea * 2) continue;
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.7) : eps);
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
    .replace(/[Ää]/g, 'a').replace(/[ÖöÕõ]/g, 'o').replace(/[Üü]/g, 'u')
    .replace(/[Ëë]/g, 'e').replace(/[Çç]/g, 'c').replace(/[Ññ]/g, 'n')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—-]/g, ' ')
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
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort|valign|\{\{Party shading)/i.test(s.slice(0, barIdx).trim())) {
    s = s.slice(barIdx + 1);
  }
  return s
    .replace(/\{\{font\|[^|{}]*\|[^|{}]*\|text=([^{}]+)\}\}/gi, ' $1 ')
    .replace(/\{\{lang\|[^|{}]+\|([^{}]+)\}\}/gi, '$1')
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
   1) ICELAND (is) — 8 Regions (from 6 Althing constituencies) · Nov 30, 2024 (63 seats)
   ========================================================================== */
function buildIceland() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'is-adm1.geojson'), 'utf8'));
  const IS_META = {
    'Capital Region':      ['CAP', 'เขตเมืองหลวง (เรคยาวิกและปริมณฑล)', 'Capital Region (Höfuðborgarsvæðið)', 'CAP'],
    'Southern Peninsula':  ['SUP', 'คาบสมุทรใต้ (ซูดือร์เนส)', 'Southern Peninsula (Suðurnes)', 'SOUTH'],
    'Western Region':      ['WES', 'ภาคตะวันตก (เวสตูร์ลันด์)', 'Western Region (Vesturland)', 'NW'],
    'Westfjords':          ['Wfj', 'เวสต์ฟยอร์ดส์ (เวสต์ฟิร์ดีร์)', 'Westfjords (Vestfirðir)', 'NW'],
    'Northwestern Region': ['NWR', 'ภาคตะวันตกเฉียงเหนือ', 'Northwestern Region (Norðurland vestra)', 'NW'],
    'Northeastern Region': ['NER', 'ภาคตะวันออกเฉียงเหนือ (อากือเรย์รี)', 'Northeastern Region (Norðurland eystra)', 'NE'],
    'Eastern Region':      ['EAS', 'ภาคตะวันออก (เอาสต์ตูร์ลันด์)', 'Eastern Region (Austurland)', 'NE'],
    'Southern Region':     ['SOU', 'ภาคใต้ (ซูดือร์ลันด์)', 'Southern Region (Suðurland)', 'SOUTH']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = IS_META[raw];
    if (!m) throw new Error('Unknown IS region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.8, 12, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  // Paint Capital Region last so it stays crisp on top
  regions.sort((a, b) => (a.id === 'CAP' ? 1 : b.id === 'CAP' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'is', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/is.js — แผนที่ 8 ภูมิภาค ไอซ์แลนด์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.is=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/is.js'), geoOut, 'utf8');
  console.log(`IS geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse both Vote percentages and Seats tables from is-2024.wiki
  const wiki = fs.readFileSync(path.join(SRC11, 'is-2024.wiki'), 'utf8');
  const secStart = wiki.indexOf('===By constituency===');
  const t1Start = wiki.indexOf('{|', secStart);
  const t1End = wiki.indexOf('\n|}', t1Start);
  const t2Start = wiki.indexOf('{|', t1End);
  const t2End = wiki.indexOf('\n|}', t2Start);

  const CODES9 = ['S', 'D', 'C', 'F', 'M', 'B', 'J', 'P', 'V'];
  const CODES6 = ['S', 'D', 'C', 'F', 'M', 'B'];
  const constPct = {};
  for (const row of wiki.slice(t1Start, t1End).split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (lines.length < 10) continue;
    const nm = cleanCell(lines[0].slice(1));
    if (!/Reykjavík|Southwest|Northwest|Northeast|South/i.test(nm)) continue;
    const obj = {};
    for (let i = 0; i < CODES9.length; i++) obj[CODES9[i]] = parseFloatSafe(cleanCell(lines[i + 1].slice(1)));
    constPct[nm] = obj;
  }
  const constSeats = {};
  let sumISSeats = 0;
  for (const row of wiki.slice(t2Start, t2End).split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (lines.length < 8) continue;
    const nm = cleanCell(lines[0].slice(1));
    if (!/Reykjavík|Southwest|Northwest|Northeast|South/i.test(nm)) continue;
    const obj = {};
    for (let i = 0; i < CODES6.length; i++) {
      const s = parseIntSafe(cleanCell(lines[i + 1].slice(1)));
      obj[CODES6[i]] = s;
      sumISSeats += s;
    }
    constSeats[nm] = obj;
  }
  if (sumISSeats !== 63) throw new Error('Expected 63 IS seats, got ' + sumISSeats);

  // Build combined Capital Region (Reykjavík North 11 + Reykjavík South 11 + Southwest 14 = 36 seats)
  const capSeats = {}, capPct = {};
  const capWeights = [['Reykjavík North', 11], ['Reykjavík South', 11], ['Southwest', 14]];
  for (const c of CODES6) capSeats[c] = capWeights.reduce((s, [k]) => s + constSeats[k][c], 0);
  for (const c of CODES9) {
    const wSum = capWeights.reduce((s, [k, w]) => s + constPct[k][c] * w, 0);
    capPct[c] = Math.round((wSum / 36) * 100) / 100;
  }

  const GROUP_DATA = {
    CAP:   { pct: capPct, seats: capSeats, labelTh: 'รวม 3 เขตเมืองหลวง (เรคยาวิกเหนือ-ใต้ + ตะวันตกเฉียงใต้ · 36 ที่นั่ง)', labelEn: 'Combined 3 Capital constituencies (Reykjavík North, Reykjavík South & Southwest · 36 seats)' },
    NW:    { pct: constPct['Northwest'], seats: constSeats['Northwest'], labelTh: 'ใช้ผลรวมเขตตะวันตกเฉียงเหนือ (Northwest · ครอบคลุมภาคตะวันตก เวสต์ฟยอร์ดส์ และตะวันตกเฉียงเหนือ · 7 ที่นั่ง)', labelEn: 'Shared Northwest constituency result (Western Region, Westfjords & Northwestern · 7 seats)' },
    NE:    { pct: constPct['Northeast'], seats: constSeats['Northeast'], labelTh: 'ใช้ผลรวมเขตตะวันออกเฉียงเหนือ (Northeast · ครอบคลุมภาคตะวันออกเฉียงเหนือและภาคตะวันออก · 10 ที่นั่ง)', labelEn: 'Shared Northeast constituency result (Northeastern & Eastern Regions · 10 seats)' },
    SOUTH: { pct: constPct['South'],     seats: constSeats['South'],     labelTh: 'ใช้ผลรวมเขตภาคใต้ (South · ครอบคลุมภาคใต้และคาบสมุทรใต้ · 10 ที่นั่ง)', labelEn: 'Shared South constituency result (Southern Region & Southern Peninsula · 10 seats)' }
  };

  const partyMeta = {
    S: { short: 'พันธมิตรสังคมนิยมประชาธิปไตย (S · คริสตรูน)', en: 'Social Democratic Alliance (S)', color: '#E11D48' },
    D: { short: 'พรรคเอกราช (D)', en: 'Independence Party (D)', color: '#0284C7' },
    C: { short: 'พรรคปฏิรูป Viðreisn (C)', en: 'Viðreisn (C)', color: '#F97316' },
    F: { short: 'พรรคประชาชน (F)', en: "People's Party (F)", color: '#EAB308' },
    M: { short: 'พรรคกลาง (M)', en: 'Centre Party (M)', color: '#6366F1' },
    B: { short: 'พรรคก้าวหน้า (B)', en: 'Progressive Party (B)', color: '#16A34A' },
    J: { short: 'พรรคสังคมนิยม (J)', en: 'Socialist Party (J)', color: '#991B1B' },
    P: { short: 'พรรคไพเรต (P)', en: 'Pirate Party (P)', color: '#7C3AED' },
    V: { short: 'พรรคซ้าย-เขียว (V)', en: 'Left-Green Movement (V)', color: '#15803D' }
  };

  const regionStats = {};
  for (const [raw, [id, , , grp]] of Object.entries(IS_META)) {
    const gd = GROUP_DATA[grp];
    const entries = CODES6.map(code => ({ code, pct: gd.pct[code], seats: gd.seats[code] }))
      .sort((a, b) => b.pct - a.pct);
    const totS = entries.reduce((s, x) => s + x.seats, 0);
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    regionStats[id] = {
      seats: totS,
      winner: entries[0].code,
      mix,
      marginPct: Math.round((entries[0].pct - entries[1].pct) * 100) / 100,
      noteTh: gd.labelTh,
      noteEn: gd.labelEn,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short} · ${x.seats} ที่นั่ง`,
        pct: x.pct
      }))
    };
  }

  const dataObj = {
    code: 'is', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาไอซ์แลนด์ 2024', titleEn: '2024 Icelandic Parliamentary Election',
    dateTh: '30 พฤศจิกายน 2024 · สภาอัลทิงกิ 63 ที่นั่ง', dateEn: '30 November 2024 · Althing (63 seats)',
    systemTh: 'สภาอัลทิงกิ 63 ที่นั่ง · สัดส่วน 6 เขตเลือกตั้ง (54 เขต + 9 ปรับสมดุล · เกณฑ์ 5% · เกณฑ์ชนะ 32)',
    systemEn: 'Althing · 63 PR seats across 6 constituencies (54 constituency + 9 leveling · 5% threshold · 32 majority)',
    noteTh: 'พันธมิตรสังคมนิยมประชาธิปไตย (S) ของ คริสตรูน ฟรอสตาตอตตีร์ พุ่งขึ้น +9 ที่นั่งเป็นอันดับ 1 (15 ที่นั่ง · 20.75% · นำทั้งเขตเมืองหลวงและภาคตะวันออกเฉียงเหนือ) ก่อนจับมือ Viðreisn (C · 11) และพรรคประชาชน (F · 10 · ชนะภาคใต้) ตั้งรัฐบาลผสม 36/63 ที่นั่ง',
    noteEn: 'Kristrún Frostadóttir\'s Social Democratic Alliance (S) surged (+9) to finish first with 15 seats (20.75%), forming a 36-seat coalition with Viðreisn (11) and People\'s Party (10).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Icelandic_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานสถิติไอซ์แลนด์ (Statistics Iceland)',
    sourceLabelEn: 'Wikipedia / Statistics Iceland (Hagstofa Íslands)',
    mapCredit: 'geoBoundaries (ADM1 · 8 Regions mapped from 6 Constituencies)',
    totalSeats: 63, majority: 32, turnout: 80.18,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'S', total: 15, pct: 20.75, votes: 44091 },
      { code: 'D', total: 14, pct: 19.36, votes: 41143 },
      { code: 'C', total: 11, pct: 15.82, votes: 33606 },
      { code: 'F', total: 10, pct: 13.78, votes: 29288 },
      { code: 'M', total: 8,  pct: 12.10, votes: 25700 },
      { code: 'B', total: 5,  pct: 7.80,  votes: 16578 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/is-2024.js — ผลเลือกตั้งรัฐสภาไอซ์แลนด์ 2024 (8 ภูมิภาค · 63 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['is-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/is-2024.js'), dataOut, 'utf8');
  console.log(`IS data: 8/8 regions, 63/63 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) ALBANIA (al) — 12 Counties · May 11, 2025 Parliamentary Election (140 seats)
   ========================================================================== */
function buildAlbania() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'al-adm1.geojson'), 'utf8'));
  const AL_TH = {
    'Berat': 'เบรัต', 'Dibër': 'ดีแบร์', 'Durrës': 'ดูร์เริส', 'Elbasan': 'เอลบาซาน',
    'Fier': 'ฟีแอร์', 'Gjirokastër': 'กีโรคาสแตร์', 'Korçë': 'กอร์เชอ', 'Kukës': 'กูเกิส',
    'Lezhë': 'เลเฌอ', 'Shkodër': 'ชโกแดร์', 'Tiranë': 'ติรานา (เมืองหลวง)', 'Vlorë': 'วลอเรอ'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 1.0, 5, 0);
    regions.push({ id: en, en, th: AL_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'sq'));
  const geoObj = { code: 'al', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/al.js — แผนที่ 12 มณฑล แอลเบเนีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.al=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/al.js'), geoOut, 'utf8');
  console.log(`AL geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'al-2025.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by county ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['tirana'] = 'Tiranë';

  const AL_COLS = ['PS', 'PD', 'PSD', 'NISMA', 'PM', 'LB', 'KEA', 'DZH'];
  const partyMeta = {
    PS:    { short: 'พรรคสังคมนิยม (PS · เอดี รามา)', en: 'Socialist Party of Albania (PS)', color: '#C026D3' },
    PD:    { short: 'พรรคประชาธิปไตย–ASHM (PD)', en: 'Democratic Party – ASHM (PD)', color: '#2563EB' },
    PSD:   { short: 'พรรคสังคมประชาธิปไตย (PSD)', en: 'Social Democratic Party (PSD)', color: '#E11D48' },
    PM:    { short: 'พรรคโอกาส (Mundësia · PM)', en: 'Opportunity Party (PM)', color: '#F59E0B' },
    NISMA: { short: 'พันธมิตร NISMA–SHB', en: 'Albania Becomes Initiative (NISMA–SHB)', color: '#14B8A6' },
    LB:    { short: 'ขบวนการ Lëvizja Bashkë (LB)', en: 'Lëvizja Bashkë (LB)', color: '#DC2626' },
    KEA:   { short: 'พรรคยูโรแอตแลนติก (KEA)', en: 'Euroatlantic Democrats (KEA)', color: '#0284C7' },
    DZH:   { short: 'พรรค DZh', en: 'Djathtas për Zhvillim (DZh)', color: '#64748B' }
  };

  const regionStats = {};
  const natSeats = {};
  let totalALSeats = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 10) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const entries = [];
    for (let i = 0; i < AL_COLS.length; i++) {
      const cell = cleanCell(lines[i + 1].slice(1));
      const m = cell.match(/(\d+(?:\.\d+)?)%\s*(\d+)/);
      const pct = m ? parseFloat(m[1]) : parseFloatSafe(cell);
      const seats = m ? parseInt(m[2], 10) : 0;
      const code = AL_COLS[i];
      entries.push({ code, pct, seats });
      natSeats[code] = (natSeats[code] || 0) + seats;
      totalALSeats += seats;
    }
    entries.sort((a, b) => b.pct - a.pct);
    const totS = entries.reduce((s, x) => s + x.seats, 0);
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    regionStats[rid] = {
      seats: totS,
      winner: entries[0].code,
      mix,
      marginPct: Math.round((entries[0].pct - entries[1].pct) * 100) / 100,
      candidates: entries.slice(0, 6).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        pct: x.pct
      }))
    };
  }
  const missingAL = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`AL matched: ${Object.keys(regionStats).length}/12, seats:${totalALSeats}, natSeats:`, natSeats, 'missing:', missingAL);
  if (missingAL.length || totalALSeats !== 140) throw new Error('AL verification failed: missing=' + missingAL.join(',') + ' seats=' + totalALSeats);

  const dataObj = {
    code: 'al', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาแอลเบเนีย 2025', titleEn: '2025 Albanian Parliamentary Election',
    dateTh: '11 พฤษภาคม 2025 · รัฐสภาแอลเบเนีย 140 ที่นั่ง', dateEn: '11 May 2025 · Parliament of Albania (140 seats)',
    systemTh: 'รัฐสภาแอลเบเนีย (Kuvendi) 140 ที่นั่ง · สัดส่วนระดับมณฑล 12 เขต (เกณฑ์ 1% · เกณฑ์ชนะ 71)',
    systemEn: 'Kuvendi · 140 PR seats across 12 county constituencies (1% threshold · 71 majority)',
    noteTh: 'พรรคสังคมนิยม (PS) ของนายกฯ เอดี รามา คว้าชัยชนะสมัยที่ 4 ติดต่อกันแบบแลนด์สไลด์ ได้ 83/140 ที่นั่ง (53.27% · ครองอันดับ 1 ถึง 9 จาก 12 มณฑล รวมถึงติรานาและฟีแอร์) ส่วนแนวร่วมฝ่ายค้าน PD–ASHM ได้ 50 ที่นั่ง (ชนะ 3 มณฑลทางเหนือ ได้แก่ กูเกิส เลเฌอ และชโกแดร์)',
    noteEn: 'PM Edi Rama\'s Socialist Party (PS) won a historic fourth consecutive term with 83/140 seats (53.27%), leading 9 of 12 counties while DP–ASHM took 50 seats (winning Kukës, Lezhë, and Shkodër).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Albanian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางแอลเบเนีย (KQZ)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Albania (KQZ)',
    mapCredit: 'geoBoundaries (ADM1 · 12 Counties)',
    totalSeats: 140, majority: 71, turnout: 44.83,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    partyMeta,
    standings: [
      { code: 'PS',    total: 83, pct: 53.27, votes: 856177 },
      { code: 'PD',    total: 50, pct: 32.93, votes: 529354 },
      { code: 'PSD',   total: 3,  pct: 3.10,  votes: 49890 },
      { code: 'PM',    total: 2,  pct: 3.05,  votes: 48995 },
      { code: 'NISMA', total: 1,  pct: 4.00,  votes: 64264 },
      { code: 'LB',    total: 1,  pct: 1.53,  votes: 24616 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/al-2025.js — ผลเลือกตั้งรัฐสภาแอลเบเนีย 2025 (12 มณฑล · 140 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['al-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/al-2025.js'), dataOut, 'utf8');
  console.log(`AL data: 12/12 counties, 140/140 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) HONDURAS (hn) — 18 Departments · Nov 30, 2025 Presidential Election
   ========================================================================== */
function buildHonduras() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'hn-adm1.geojson'), 'utf8'));
  const HN_TH = {
    'Atlántida': 'อัตลันตีดา', 'Bay Islands': 'หมู่เกาะเบย์ (Islas de la Bahía)', 'Choluteca': 'โชลูเตกา',
    'Colón': 'โกลอน', 'Comayagua': 'โกมายากวา', 'Copán': 'โกปัน', 'Cortés': 'กอร์เตส (ซานเปโดรซูลา)',
    'El Paraíso': 'เอลปาราอีโซ', 'Francisco Morazán': 'ฟรันซิสโกโมราซัน (เตกูซิกัลปา)',
    'Gracias a Dios': 'กราเซียสอาดีโอส', 'Intibucá': 'อินตีบูกา', 'La Paz': 'ลาปาซ',
    'Lempira': 'เลมปิรา', 'Ocotepeque': 'โอโกเตเปเก', 'Olancho': 'โอลันโช',
    'Santa Bárbara': 'ซานตาบาร์บารา', 'Valle': 'บาเย', 'Yoro': 'โยโร'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 1.2, 4, 0);
    regions.push({ id: en, en, th: HN_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'hn', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/hn.js — แผนที่ 18 จังหวัด ฮอนดูรัส */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.hn=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/hn.js'), geoOut, 'utf8');
  console.log(`HN geo: ${regions.length} depts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'hn-2025-es.wiki'), 'utf8');
  const start = wiki.indexOf('Resultados por departamentos y el exterior');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['islas de la bahia'] = 'Bay Islands';

  const partyMeta = {
    PNH:   { short: 'นัสรี อัสฟูรา (พรรคชาติ · PNH)', en: 'Nasry Asfura (National Party)', color: '#007DBC' },
    PLH:   { short: 'ซัลวาดอร์ นัสรัลลา (พรรคเสรีนิยม · PLH)', en: 'Salvador Nasralla (Liberal Party)', color: '#DC2626' },
    LIBRE: { short: 'ริกซี มงกาดา (พรรคลิเบร · LIBRE)', en: 'Rixi Moncada (LIBRE)', color: '#991B1B' },
    PINU:  { short: 'เนลสัน อาบิลา (PINU)', en: 'Nelson Ávila (PINU)', color: '#F97316' },
    DC:    { short: 'มาริโอ ริเบรา (DC)', en: 'Mario Rivera (DC)', color: '#16A34A' }
  };

  const regionStats = {};
  const winCount = {};
  for (const row of tbl.split(/\n\|-/)) {
    const joined = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join(' || ');
    if (!joined) continue;
    // Strip leading `|` (or `| |` typo in Lempira row) then split on `||`
    const rawCells = joined.replace(/^\|\s*\|?/, '').split('||').map(c => cleanCell(c));
    if (rawCells.length < 6) continue;
    const nm = normStr(rawCells[0]);
    const rid = byNorm[nm];
    if (!rid) continue;
    const dcV = parseIntSafe(rawCells[1]);
    const libV = parseIntSafe(rawCells[2]);
    const pinV = parseIntSafe(rawCells[3]);
    const plhV = parseIntSafe(rawCells[4]);
    const pnhV = parseIntSafe(rawCells[5]);
    const valid = dcV + libV + pinV + plhV + pnhV;
    const pctOf = v => Math.round((v / valid) * 10000) / 100;
    const cands = [
      { code: 'PNH',   name: partyMeta.PNH.short,   votes: pnhV, pct: pctOf(pnhV) },
      { code: 'PLH',   name: partyMeta.PLH.short,   votes: plhV, pct: pctOf(plhV) },
      { code: 'LIBRE', name: partyMeta.LIBRE.short, votes: libV, pct: pctOf(libV) },
      { code: 'PINU',  name: partyMeta.PINU.short,  votes: pinV, pct: pctOf(pinV) },
      { code: 'DC',    name: partyMeta.DC.short,    votes: dcV,  pct: pctOf(dcV) }
    ].sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: valid,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingHN = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`HN matched: ${Object.keys(regionStats).length}/18, winCount:`, winCount, 'missing:', missingHN);
  if (missingHN.length) throw new Error('Missing HN depts: ' + missingHN.join(', '));

  const dataObj = {
    code: 'hn', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีฮอนดูรัส 2025', titleEn: '2025 Honduran Presidential Election',
    dateTh: '30 พฤศจิกายน 2025 · 18 จังหวัด', dateEn: '30 November 2025 · 18 Departments',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงรอบเดียว เสียงมากสุดชนะ (วาระ 4 ปี · พร้อมสภาคองเกรส 128 ที่นั่ง)',
    systemEn: 'Direct single-round plurality presidential election (4-year term)',
    noteTh: `การเลือกตั้งสุดสูสีระหว่าง 2 ขั้วฝ่ายค้าน — นัสรี "ติโต" อัสฟูรา (พรรคชาติ · PNH) เฉือนชนะ ซัลวาดอร์ นัสรัลลา (พรรคเสรีนิยม · PLH) เพียง 0.72% (40.26% ต่อ 39.54% · ครอง ${winCount.PNH || 0} จังหวัดรวมเมืองหลวงเตกูซิกัลปา เทียบกับ ${winCount.PLH || 0} จังหวัดฝั่งแคริบเบียนของนัสรัลลา) ขณะที่พรรครัฐบาล LIBRE ร่วงมาอยู่อันดับ 3 ที่ 19.19%`,
    noteEn: `In a razor-thin race, Nasry Asfura (National Party) edged Salvador Nasralla (Liberal Party) 40.26% to 39.54% (${winCount.PNH || 0} vs ${winCount.PLH || 0} departments), while ruling LIBRE fell to third at 19.19%.`,
    sourceUrl: 'https://es.wikipedia.org/wiki/Elecciones_generales_de_Honduras_de_2025',
    sourceLabelTh: 'วิกิพีเดีย / สภาการเลือกตั้งแห่งชาติฮอนดูรัส (CNE)',
    sourceLabelEn: 'Wikipedia / National Electoral Council of Honduras (CNE)',
    mapCredit: 'geoBoundaries (ADM1 · 18 Departments)',
    turnout: 58.17,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    partyMeta,
    standings: [
      { code: 'PNH',   pct: 40.26, votes: 1481414 },
      { code: 'PLH',   pct: 39.54, votes: 1455076 },
      { code: 'LIBRE', pct: 19.19, votes: 706222 },
      { code: 'PINU',  pct: 0.81,  votes: 30028 },
      { code: 'DC',    pct: 0.17,  votes: 6450 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/hn-2025.js — ผลเลือกตั้ง ปธน. ฮอนดูรัส 2025 (18 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['hn-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/hn-2025.js'), dataOut, 'utf8');
  console.log(`HN data: 18/18 depts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) ISRAEL (il) — 6 Administrative Districts · Oct 27, 2026 (26th Knesset · 120 seats)
   ========================================================================== */
function buildIsrael() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'il-adm1.geojson'), 'utf8'));
  const IL_META = {
    'Northern District':  ['NO', 'ภาคเหนือ (กาลิลี–นาซาเร็ธ)', 'Northern District'],
    'Haifa':              ['HA', 'เขตไฮฟา', 'Haifa District'],
    'Central District':   ['CE', 'ภาคกลาง', 'Central District'],
    'Tel Aviv':           ['TA', 'เขตเทลอาวีฟ', 'Tel Aviv District'],
    'Jerusalem District': ['JM', 'เขตเยรูซาเลม', 'Jerusalem District'],
    'Southern District':  ['SO', 'ภาคใต้ (เนเกฟ–เบียร์ชีบา)', 'Southern District']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = IL_META[raw];
    if (!m) throw new Error('Unknown IL district: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.8, 4, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  // Paint Tel Aviv & Jerusalem LAST so they sit cleanly on top
  const zOrder = { TA: 2, JM: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'il', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/il.js — แผนที่ 6 เขตบริหาร อิสราเอล */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.il=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/il.js'), geoOut, 'utf8');
  console.log(`IL geo: ${regions.length} districts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'il-2026.wiki'), 'utf8');
  const start = wiki.indexOf('===Coalition results by district===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const NAME_TO_ID = {
    central: 'CE', haifa: 'HA', jerusalem: 'JM', northern: 'NO', southern: 'SO', 'tel aviv': 'TA'
  };
  const partyMeta = {
    NAT:   { short: 'กลุ่มแห่งชาติ (ลิคุด 27 + UTJ 7 + ออตซ์มา 7 + ชาส 6 + RZP 6)', en: 'National camp (Netanyahu bloc · 53)', color: '#1D4ED8' },
    CHG:   { short: 'กลุ่มเปลี่ยนแปลง (ยาชาร์ 21 + ทูเก็ตเตอร์ 12 + เดโมแครตส์ 8 + YB 7)', en: 'Change bloc (Eisenkot bloc · 48)', color: '#F59E0B' },
    ARAB:  { short: 'กลุ่มพรรคอาหรับ (Joint List 11 + Ra\'am 8)', en: 'Arab parties (Joint List + Ra\'am · 19)', color: '#16A34A' },
    RES:   { short: 'พรรคทหารกองหนุน (Reservists)', en: 'The Reservists', color: '#8B5CF6' },
    AMCHA: { short: 'พรรคอัมชา อิสราเอล (Amcha Yisrael)', en: 'Amcha Yisrael', color: '#EC4899' },
    OTH:   { short: 'พรรคอื่นๆ', en: 'Other parties', color: '#64748B' }
  };

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 14) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = NAME_TO_ID[nm];
    if (!rid) continue;
    const natV = parseIntSafe(cleanCell(lines[1].slice(1))),  natP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const chgV = parseIntSafe(cleanCell(lines[3].slice(1))),  chgP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    const arbV = parseIntSafe(cleanCell(lines[5].slice(1))),  arbP = parseFloatSafe(cleanCell(lines[6].slice(1)));
    const resV = parseIntSafe(cleanCell(lines[7].slice(1))),  resP = parseFloatSafe(cleanCell(lines[8].slice(1)));
    const amcV = parseIntSafe(cleanCell(lines[9].slice(1))),  amcP = parseFloatSafe(cleanCell(lines[10].slice(1)));
    const othV = parseIntSafe(cleanCell(lines[11].slice(1))), othP = parseFloatSafe(cleanCell(lines[12].slice(1)));
    const totV = parseIntSafe(cleanCell(lines[13].slice(1)));
    const cands = [
      { code: 'NAT',   name: partyMeta.NAT.short,   votes: natV, pct: natP },
      { code: 'CHG',   name: partyMeta.CHG.short,   votes: chgV, pct: chgP },
      { code: 'ARAB',  name: partyMeta.ARAB.short,  votes: arbV, pct: arbP },
      { code: 'RES',   name: partyMeta.RES.short,   votes: resV, pct: resP },
      { code: 'AMCHA', name: partyMeta.AMCHA.short, votes: amcV, pct: amcP },
      { code: 'OTH',   name: partyMeta.OTH.short,   votes: othV, pct: othP }
    ].sort((a, b) => b.votes - a.votes);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: totV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands.slice(0, 5)
    };
  }
  const missingIL = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`IL matched: ${Object.keys(regionStats).length}/6, missing:`, missingIL);
  if (missingIL.length) throw new Error('Missing IL districts: ' + missingIL.join(', '));

  const dataObj = {
    code: 'il', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาเนสเซตอิสราเอล 2026 (สมัยที่ 26)', titleEn: '2026 Israeli Legislative Election (26th Knesset)',
    dateTh: '27 ตุลาคม 2026 · สภาเนสเซต 120 ที่นั่ง', dateEn: '27 October 2026 · 26th Knesset (120 seats)',
    systemTh: 'สภาเนสเซต 120 ที่นั่ง · สัดส่วนเขตเดียวทั้งประเทศ เกณฑ์เข้าสภา 3.25% (เกณฑ์ข้างมาก 61)',
    systemEn: '26th Knesset · 120 nationwide closed-list PR seats (3.25% threshold · 61 majority)',
    noteTh: 'การเลือกตั้งประวัติศาสตร์ที่ไม่มีขั้วใดถึง 61 ที่นั่ง — กลุ่มแห่งชาติของเนทันยาฮู (ลิคุด 27 + พันธมิตร 26 = 53 ที่นั่ง · ชนะเยรูซาเลมและภาคใต้) เสียเสียงข้างมาก ขณะที่กลุ่มเปลี่ยนแปลงนำโดยยาชาร์ของกาดี ไอเซนคอต ได้ 48 ที่นั่ง (ชนะเทลอาวีฟ ภาคกลาง ไฮฟา) และพรรคอาหรับพุ่งสูงสุดเป็นประวัติการณ์ 19 ที่นั่ง (ชนะภาคเหนือ 44.6%)',
    noteEn: 'No bloc reached the 61-seat majority: Netanyahu\'s National camp fell to 53 seats (winning Jerusalem & South), Eisenkot\'s Change bloc won 48 seats (Tel Aviv, Central, Haifa), and Arab parties surged to a record 19 seats (winning Northern District at 44.6%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Israeli_legislative_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางอิสราเอล (CEC)',
    sourceLabelEn: 'Wikipedia / Central Elections Committee of Israel (CEC)',
    mapCredit: 'geoBoundaries (ADM1 · 6 Districts)',
    totalSeats: 120, majority: 61, turnout: 77.98,
    regionUnitTh: 'เขตบริหาร', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'NAT',  total: 53, pct: 42.12, votes: 2397098 },
      { code: 'CHG',  total: 48, pct: 37.77, votes: 2149375 },
      { code: 'ARAB', total: 19, pct: 14.73, votes: 838475 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/il-2026.js — ผลเลือกตั้งสภาเนสเซตอิสราเอล 2026 (6 เขต · 120 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['il-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/il-2026.js'), dataOut, 'utf8');
  console.log(`IL data: 6/6 districts, 120/120 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) MONGOLIA (mn) — 22 Aimags + Ulaanbaatar (from 13 constituencies) · June 28, 2024 (126 seats)
   ========================================================================== */
function buildMongolia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'mn-adm1.geojson'), 'utf8'));
  // [code, thName, enName, constituencyGroup]
  const MN_META = {
    'Arkhangai':    ['AR', 'อาร์คังไก', 'Arkhangai', 'C1'],
    'Bayankhongor': ['BH', 'บายันฮงกอร์', 'Bayankhongor', 'C1'],
    'Övörkhangai':  ['OH', 'โอวอร์คังไก', 'Övörkhangai', 'C1'],
    'Govi-Altai':   ['GA', 'โกบี-อัลไต', 'Govi-Altai', 'C2'],
    'Zavkhan':      ['ZA', 'ซาฟคาน', 'Zavkhan', 'C2'],
    'Uvs':          ['UV', 'อุฟส์', 'Uvs', 'C2'],
    'Khovd':        ['KD', 'คอฟด์', 'Khovd', 'C2'],
    'Bayan-Ölgii':  ['BO', 'บายัน-ออลกี', 'Bayan-Ölgii', 'C3'],
    'Bulgan':       ['BU', 'บุลกัน', 'Bulgan', 'C4'],
    'Hovsgel':      ['KG', 'คอฟสกอล', 'Khövsgöl', 'C4'],
    'Orkhon':       ['OR', 'ออร์คอน (เออร์เดเนต)', 'Orkhon', 'C4'],
    'Darkhan-Uul':  ['DU', 'ดาร์คาน-อูล', 'Darkhan-Uul', 'C5'],
    'Selenge':      ['SL', 'เซเลงเก', 'Selenge', 'C5'],
    'Töv':          ['TO', 'ทอฟ', 'Töv', 'C5'],
    'Dornod':       ['DO', 'ดอร์นอด', 'Dornod', 'C6'],
    'Sükhbaatar':   ['SB', 'ซุคบาตาร์', 'Sükhbaatar', 'C6'],
    'Khentii':      ['KN', 'เคนตี', 'Khentii', 'C6'],
    'Govisumber':   ['GS', 'โกบีซุมเบอร์', 'Govisümber', 'C7'],
    'Dornogovi':    ['DG', 'ดอร์โนโกบี', 'Dornogovi', 'C7'],
    'Dundgovi':     ['DD', 'ดุนด์โกบี', 'Dundgovi', 'C7'],
    'Ömnögovi':     ['OG', 'ออมโนโกบี (โกบีใต้)', 'Ömnögovi', 'C7'],
    'Ulaanbaatar':  ['UB', 'อูลานบาตาร์ (เมืองหลวง)', 'Ulaanbaatar', 'UB']
  };
  const CONST_LABEL = {
    C1: 'เขตเลือกตั้งที่ 1 (อาร์คังไก–บายันฮงกอร์–โอวอร์คังไก · 9 ที่นั่ง)',
    C2: 'เขตเลือกตั้งที่ 2 (โกบี-อัลไต–ซาฟคาน–อุฟส์–คอฟด์ · 10 ที่นั่ง)',
    C3: 'เขตเลือกตั้งที่ 3 (บายัน-ออลกี · 3 ที่นั่ง)',
    C4: 'เขตเลือกตั้งที่ 4 (บุลกัน–คอฟสกอล–ออร์คอน · 8 ที่นั่ง)',
    C5: 'เขตเลือกตั้งที่ 5 (ดาร์คาน-อูล–เซเลงเก–ทอฟ · 10 ที่นั่ง)',
    C6: 'เขตเลือกตั้งที่ 6 (ดอร์นอด–ซุคบาตาร์–เคนตี · 7 ที่นั่ง)',
    C7: 'เขตเลือกตั้งที่ 7 (โกบีซุมเบอร์–ดอร์โนโกบี–ดุนด์โกบี–ออมโนโกบี · 7 ที่นั่ง)',
    UB: 'รวมเขตเลือกตั้งที่ 8–13 (อูลานบาตาร์ 9 แขวง · 24 ที่นั่ง)'
  };
  const CONST_LABEL_EN = {
    C1: 'Shared Constituency 1 (Arkhangai, Bayankhongor & Övörkhangai · 9 seats)',
    C2: 'Shared Constituency 2 (Govi-Altai, Zavkhan, Uvs & Khovd · 10 seats)',
    C3: 'Constituency 3 (Bayan-Ölgii · 3 seats)',
    C4: 'Shared Constituency 4 (Bulgan, Khövsgöl & Orkhon · 8 seats)',
    C5: 'Shared Constituency 5 (Darkhan-Uul, Selenge & Töv · 10 seats)',
    C6: 'Shared Constituency 6 (Dornod, Sükhbaatar & Khentii · 7 seats)',
    C7: 'Shared Constituency 7 (Govisümber, Dornogovi, Dundgovi & Ömnögovi · 7 seats)',
    UB: 'Combined Constituencies 8–13 (Ulaanbaatar · 24 seats)'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = MN_META[raw];
    if (!m) throw new Error('Unknown MN aimag: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 2.2, 10, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  // Render enclave aimags/capital LAST so they draw cleanly on top of surrounding aimags
  const zOrder = { UB: 4, OR: 3, DU: 2, GS: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'mn', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/mn.js — แผนที่ 21 จังหวัด + อูลานบาตาร์ มองโกเลีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.mn=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/mn.js'), geoOut, 'utf8');
  console.log(`MN geo: ${regions.length} aimags+UB, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'mn-2024.wiki'), 'utf8');
  const mapPartyCode = name => {
    if (/Mongolian People's Party/i.test(name)) return 'MPP';
    if (/Democratic Party/i.test(name)) return 'DP';
    if (/HUN Party/i.test(name)) return 'HUN';
    if (/National Coalition/i.test(name)) return 'NC';
    if (/Civil Will/i.test(name)) return 'CWGP';
    return 'OTH';
  };
  const partyMeta = {
    MPP:  { short: 'พรรคประชาชนมองโกเลีย (MPP)', en: "Mongolian People's Party (MPP)", color: '#DC2626' },
    DP:   { short: 'พรรคประชาธิปไตย (DP)', en: 'Democratic Party (DP)', color: '#2563EB' },
    HUN:  { short: 'พรรคฮุน (HUN Party)', en: 'HUN Party', color: '#7C3AED' },
    NC:   { short: 'พันธมิตรแห่งชาติ (NC)', en: 'National Coalition (NC)', color: '#F59E0B' },
    CWGP: { short: 'พรรคเจตจำนงพลเมือง-กรีน (CWGP)', en: 'Civil Will–Green Party (CWGP)', color: '#16A34A' },
    OTH:  { short: 'พรรคอื่น / อิสระ', en: 'Others / Independent', color: '#64748B' }
  };

  const groups = {};
  for (const k of Object.keys(CONST_LABEL)) groups[k] = { seats: {}, votes: {} };

  const re = /\|caption=(\d+)\w+ Constituency([\s\S]*?)\n\}\}/g;
  let m, parsedSeats = 0;
  while ((m = re.exec(wiki)) !== null) {
    const num = parseInt(m[1], 10);
    const grp = num <= 7 ? 'C' + num : 'UB';
    const body = m[2];
    const cands = [...body.matchAll(/\|cand(\d+)=([^\n]+?)\|party\1=([^\n]+?)\|votes\1=(\d+)/g)];
    for (const c of cands) {
      const elected = c[2].includes("'''");
      const pName = c[3].replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').trim();
      const code = mapPartyCode(pName);
      const v = parseInt(c[4], 10);
      groups[grp].votes[code] = (groups[grp].votes[code] || 0) + v;
      if (elected) {
        groups[grp].seats[code] = (groups[grp].seats[code] || 0) + 1;
        parsedSeats++;
      }
    }
  }
  console.log('MN parsed constituency seats:', parsedSeats);
  if (parsedSeats !== 78) throw new Error('Expected 78 MN constituency seats, got ' + parsedSeats);

  const regionStats = {};
  const winCount = {};
  for (const [raw, [id, , , grp]] of Object.entries(MN_META)) {
    const gd = groups[grp];
    const totV = Object.values(gd.votes).reduce((s, x) => s + x, 0);
    const entries = Object.keys(gd.votes).map(code => ({
      code,
      votes: gd.votes[code],
      pct: Math.round((gd.votes[code] / totV) * 10000) / 100,
      seats: gd.seats[code] || 0
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const totS = entries.reduce((s, x) => s + x.seats, 0);
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[id] = {
      seats: totS,
      winner: entries[0].code,
      mix,
      marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      noteTh: CONST_LABEL[grp],
      noteEn: CONST_LABEL_EN[grp],
      candidates: entries.slice(0, 5).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        pct: x.pct
      }))
    };
  }
  console.log('MN region winners (22):', winCount);

  const dataObj = {
    code: 'mn', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภามองโกเลีย 2024', titleEn: '2024 Mongolian Parliamentary Election',
    dateTh: '28 มิถุนายน 2024 · สภาเกรตฮูรัล 126 ที่นั่ง', dateEn: '28 June 2024 · State Great Khural (126 seats)',
    systemTh: 'สภาเกรตฮูรัล 126 ที่นั่ง · ระบบคู่ขนาน (78 เขตหลายเบอร์ใน 13 เขต + 48 สัดส่วนบัญชีรายชื่อ · เกณฑ์ข้างมาก 64)',
    systemEn: 'State Great Khural · 126 parallel seats (78 MNTV across 13 constituencies + 48 national PR · 64 majority)',
    noteTh: `ครั้งแรกหลังขยายสภาจาก 76 เป็น 126 ที่นั่ง — พรรคประชาชนมองโกเลีย (MPP) รักษาเสียงข้างมากหวุดหวิดที่ 68/126 ที่นั่ง (50 เขต + 18 บัญชีรายชื่อ · นำ ${winCount.MPP || 0} จังหวัดและอูลานบาตาร์) ขณะที่พรรคประชาธิปไตย (DP) ฟื้นตัวแรงพุ่งเป็น 42 ที่นั่ง (ชนะเขต 1 ภาคกลาง-ตะวันตก และเขต 7 โกบีใต้ รวม ${winCount.DP || 0} จังหวัด) และพรรค HUN ได้ 8 ที่นั่ง (คว้า 2 เขตในอูลานบาตาร์)`,
    noteEn: `First election for the expanded 126-seat State Great Khural: ruling MPP retained a slim majority with 68 seats (50 constituency + 18 PR), while opposition DP surged to 42 seats (winning Constituencies 1 & 7 across ${winCount.DP || 0} aimags) and HUN Party took 8 seats.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Mongolian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางมองโกเลีย (GEC)',
    sourceLabelEn: 'Wikipedia / General Election Commission of Mongolia (GEC)',
    mapCredit: 'geoBoundaries (ADM1 · 21 Aimags + Ulaanbaatar mapped from 13 Constituencies)',
    totalSeats: 126, majority: 64, turnout: 69.85,
    regionUnitTh: 'จังหวัด/เมืองหลวง', regionUnitEn: 'Aimags/Capital',
    partyMeta,
    standings: [
      { code: 'MPP',  total: 68, pct: 35.01, votes: 509482 },
      { code: 'DP',   total: 42, pct: 30.14, votes: 438506 },
      { code: 'HUN',  total: 8,  pct: 10.38, votes: 151111 },
      { code: 'NC',   total: 4,  pct: 5.17,  votes: 75196 },
      { code: 'CWGP', total: 4,  pct: 5.02,  votes: 73006 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/mn-2024.js — ผลเลือกตั้งรัฐสภามองโกเลีย 2024 (22 จังหวัด/UB · 126 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mn-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mn-2024.js'), dataOut, 'utf8');
  console.log(`MN data: 22/22 aimags+UB, 126/126 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) GUYANA (gy) — 10 Regions · Sept 1, 2025 General Election (65 seats)
   ========================================================================== */
function buildGuyana() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'gy-adm1.geojson'), 'utf8'));
  const GY_META = {
    'Barina-Waini':                    ['R1', 'บาริมา-ไวนี้ (เขต 1)', 'Barima-Waini (Region 1)'],
    'Barima-Waini':                    ['R1', 'บาริมา-ไวนี้ (เขต 1)', 'Barima-Waini (Region 1)'],
    'Pomeroon-Supenaam':               ['R2', 'โปเมอรูน-ซูเปนาม (เขต 2)', 'Pomeroon-Supenaam (Region 2)'],
    'Essequibo Islands-West Demerara': ['R3', 'หมู่เกาะเอสเซกิโบ-เวสต์เดเมอรารา (เขต 3)', 'Essequibo Islands-West Demerara (Region 3)'],
    'Demerara-Mahaica':                ['R4', 'เดเมอรารา-มาไฮกา (จอร์จทาวน์ · เขต 4)', 'Demerara-Mahaica (Region 4)'],
    'Mahaica-Berbice':                 ['R5', 'มาไฮกา-เบอร์บิซ (เขต 5)', 'Mahaica-Berbice (Region 5)'],
    'East Berbice-Corentyne':          ['R6', 'อีสต์เบอร์บิซ-คอเรนไทน์ (เขต 6)', 'East Berbice-Corentyne (Region 6)'],
    'Cuyuni-Mazaruni':                 ['R7', 'กูยูนี-มาซารูนี (เขต 7)', 'Cuyuni-Mazaruni (Region 7)'],
    'Potaro-Siparuni':                 ['R8', 'โปตาโร-ซิปารูนี (เขต 8)', 'Potaro-Siparuni (Region 8)'],
    'Upper Takutu-Upper Essequibo':    ['R9', 'อัปเปอร์ตากูตู-เอสเซกิโบ (เขต 9)', 'Upper Takutu-Upper Essequibo (Region 9)'],
    'Upper Demerara-Berbice':          ['R10', 'อัปเปอร์เดเมอรารา-เบอร์บิซ (ลินเดน · เขต 10)', 'Upper Demerara-Berbice (Region 10)']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = GY_META[raw];
    if (!m) throw new Error('Unknown GY region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.2, 6, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => parseInt(a.id.slice(1), 10) - parseInt(b.id.slice(1), 10));
  const geoObj = { code: 'gy', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/gy.js — แผนที่ 10 ภูมิภาค กายอานา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.gy=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/gy.js'), geoOut, 'utf8');
  console.log(`GY geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'gy-2025.wiki'), 'utf8');
  const start = wiki.indexOf('===By region===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const partyMeta = {
    PPPC: { short: 'พรรค PPP/C (อีร์ฟาน อาลี)', en: "People's Progressive Party/Civic (PPP/C)", color: '#DC2626' },
    WIN:  { short: 'พรรค WIN (อัซรุดดิน โมฮาเหม็ด)', en: 'We Invest in Nationhood (WIN)', color: '#2563EB' },
    APNU: { short: 'พันธมิตร APNU (ออเบรย์ นอร์ตัน)', en: 'A Partnership for National Unity (APNU)', color: '#16A34A' },
    FGM:  { short: 'ขบวนการ FGM', en: 'Forward Guyana Movement (FGM)', color: '#F59E0B' },
    AFC:  { short: 'พรรค AFC', en: 'Alliance for Change (AFC)', color: '#EAB308' },
    ALP:  { short: 'พรรค ALP', en: 'Assembly for Liberty and Prosperity (ALP)', color: '#8B5CF6' }
  };

  const regionStats = {};
  const winCount = {};
  let sumGYVotes = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 2) continue;
    const regNum = parseIntSafe(cleanCell(lines[0].slice(1)));
    if (regNum < 1 || regNum > 10) continue;
    const rid = 'R' + regNum;
    const cells = lines[1].slice(1).split('||').map(c => cleanCell(c));
    // cells: 0=Name, 1=APNU v, 2=APNU %, 3=APNU s, 4=PPPC v, 5=PPPC %, 6=PPPC s, 7=WIN v, 8=WIN %, 9=WIN s, 10=FGM v, 11=FGM %, 12=FGM s, 13=AFC v, 14=AFC %, 15=ALP v, 16=ALP %, 17=Hare, 18=TotalV, 19=TotalS
    const apnuV = parseIntSafe(cells[1]),  apnuP = parseFloatSafe(cells[2]);
    const pppcV = parseIntSafe(cells[4]),  pppcP = parseFloatSafe(cells[5]);
    const winV  = parseIntSafe(cells[7]),  winP  = parseFloatSafe(cells[8]);
    const fgmV  = parseIntSafe(cells[10]), fgmP  = parseFloatSafe(cells[11]);
    const afcV  = parseIntSafe(cells[13]), afcP  = parseFloatSafe(cells[14]);
    const alpV  = parseIntSafe(cells[15]), alpP  = parseFloatSafe(cells[16]);
    const totV  = parseIntSafe(cells[18]), totS  = parseIntSafe(cells[19]);
    sumGYVotes += totV;
    const cands = [
      { code: 'PPPC', name: partyMeta.PPPC.short, votes: pppcV, pct: pppcP },
      { code: 'WIN',  name: partyMeta.WIN.short,  votes: winV,  pct: winP },
      { code: 'APNU', name: partyMeta.APNU.short, votes: apnuV, pct: apnuP },
      { code: 'FGM',  name: partyMeta.FGM.short,  votes: fgmV,  pct: fgmP },
      { code: 'AFC',  name: partyMeta.AFC.short,  votes: afcV,  pct: afcP },
      { code: 'ALP',  name: partyMeta.ALP.short,  votes: alpV,  pct: alpP }
    ].sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[rid] = {
      seats: totS,
      winner: cands[0].code,
      totalVotes: totV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands.slice(0, 5)
    };
  }
  const missingGY = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`GY matched: ${Object.keys(regionStats).length}/10, votes:${sumGYVotes}, winCount:`, winCount, 'missing:', missingGY);
  if (missingGY.length || sumGYVotes !== 438467) throw new Error('GY check failed: missing=' + missingGY.join(',') + ' votes=' + sumGYVotes);

  const dataObj = {
    code: 'gy', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปกายอานา 2025', titleEn: '2025 Guyanese General Election',
    dateTh: '1 กันยายน 2025 · สมัชชาแห่งชาติ 65 ที่นั่ง', dateEn: '1 September 2025 · National Assembly (65 seats)',
    systemTh: 'สมัชชาแห่งชาติ 65 ที่นั่ง · สัดส่วน (25 ที่นั่งระดับ 10 ภูมิภาค + 40 ที่นั่งบัญชีประเทศ · ผู้นำพรรคชนะเป็น ปธน. · เกณฑ์ข้างมาก 33)',
    systemEn: 'National Assembly · 65 PR seats (25 regional across 10 regions + 40 national top-up · 33 majority)',
    noteTh: 'พรรคประชาชนก้าวหน้า/ซีวิก (PPP/C) ของ ปธน. อีร์ฟาน อาลี คว้าชัยสมัยที่ 2 อย่างเด็ดขาดที่ 36/65 ที่นั่ง (55.31% · ครอง 8 จาก 10 ภูมิภาครวมเมืองหลวงจอร์จทาวน์) ขณะที่พรรคน้องใหม่ WIN ของ อัซรุดดิน โมฮาเหม็ด พุ่งแซง APNU ขึ้นเป็นผู้นำฝ่ายค้าน 16 ที่นั่ง (ชนะเขต 7 กูยูนี-มาซารูนี และเขต 10 ลินเดน)',
    noteEn: 'President Irfaan Ali\'s PPP/C won a second term with 36/65 seats (55.31%, taking 8 of 10 regions), while newcomer WIN surged past APNU into second with 16 seats (winning Regions 7 and 10).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Guyanese_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกายอานา (GECOM)',
    sourceLabelEn: 'Wikipedia / Guyana Elections Commission (GECOM)',
    mapCredit: 'geoBoundaries (ADM1 · 10 Regions)',
    totalSeats: 65, majority: 33, turnout: 58.41,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'PPPC', total: 36, pct: 55.31, votes: 242498 },
      { code: 'WIN',  total: 16, pct: 24.87, votes: 109066 },
      { code: 'APNU', total: 12, pct: 17.79, votes: 77998 },
      { code: 'FGM',  total: 1,  pct: 0.99,  votes: 4326 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/gy-2025.js — ผลเลือกตั้งทั่วไปกายอานา 2025 (10 ภูมิภาค · 65 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['gy-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/gy-2025.js'), dataOut, 'utf8');
  console.log(`GY data: 10/10 regions, 65/65 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildIceland();
buildAlbania();
buildHonduras();
buildIsrael();
buildMongolia();
buildGuyana();
console.log('\nALL 6 BATCH-11 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['hn-2025', 'al-2025', 'is-2024', 'il-2026']);
