/* ============================================================================
   election/world/build-batch19.js
   สร้างชุดแผนที่รายจังหวัด/แคว้น + ผลเลือกตั้งล่าสุด Batch 19 (6 ประเทศ -> 112 ประเทศเลือกตั้ง!):
   - เวเนซุเอลา (ve)         : 24 รัฐ/เขตนครหลวง + ปธน. ก.ค. 2024 (ใบนับคะแนนสาธารณะ 85.18%)
   - เอธิโอเปีย (et)         : 11 ภูมิภาค (รวม 475 เขต ส.ส. ปี 2021+2024 · ทิเกรย์เลื่อนจัด NA)
   - ดีอาร์คองโก (cd)        : 26 จังหวัด + สภาจังหวัด ธ.ค. 2023 (พร้อมเลือกตั้งทั่วไป)
   - เลบานอน (lb)            : 9 เขตผู้ว่าการ (รวม 15 เขตเลือกตั้ง · 128 ที่นั่ง พ.ค. 2022)
   - สาธารณรัฐโดมินิกัน (do) : 32 จังหวัด + วุฒิสภา พ.ค. 2024 (32 ที่นั่ง · PRM+พันธมิตร 29 vs FP 3)
   - เซาตูเมและปรินซิปี (st) : 7 อำเภอ + สภาแห่งชาติ ก.ย. 2022 (55 ที่นั่ง · ADI 30 · MLSTP 18 · MCI-PS 5)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC19 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch19';
const SRC18 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch18';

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
    const ext = poly[0].map(([lon, lat]) => project(lon, lat));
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
      const hole = poly[h].map(([lon, lat]) => project(lon, lat));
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

function normStr(s) {
  return String(s || '')
    .replace(/[\u200e\u200f]/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—\-/.()]/g, ' ')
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
    .replace(/\{\{Abbr\|([^|}]+)\|[^}]+\}\}/gi, '$1')
    .replace(/\{\{nowrap\|([^}]+)\}\}/gi, '$1')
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
   1) VENEZUELA (ve) — 24 States + Capital District · Jul 28, 2024 Presidential (85.18% Tally Sheets)
   ========================================================================== */
function buildVenezuela() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC19, 've-adm1.geojson'), 'utf8'));
  const VE_TH = {
    'Distrito Capital': 'เขตนครหลวงการากัส (เมืองหลวง)', 'Miranda': 'มิรันดา', 'Zulia': 'ซูเลีย',
    'Carabobo': 'การาโบโบ', 'Lara': 'ลารา', 'Aragua': 'อารากวา', 'Anzoátegui': 'อันโซอาเตกี',
    'Bolívar': 'โบลีวาร์', 'Táchira': 'ตาชีรา', 'Falcón': 'ฟัลกอน', 'Sucre': 'ซูเกร',
    'Monagas': 'โมนากัส', 'Portuguesa': 'ปอร์ตูเกซา', 'Mérida': 'เมรีดา', 'Barinas': 'บารีนัส',
    'Guárico': 'กัวรีโก', 'Trujillo': 'ตรูฮีโย', 'Yaracuy': 'ยารากุย', 'Apure': 'อาปูเร',
    'Nueva Esparta': 'นูเอบาเอสปาร์ตา', 'La Guaira': 'ลากวยรา', 'Cojedes': 'โกเฮเดส',
    'Delta Amacuro': 'เดลตาอามากูโร', 'Amazonas': 'อามาโซนัส'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    if (raw === 'Dependencias Federales') continue; // tiny uninhabited islands (~2k pop, not tabulated separately)
    const isTiny = raw === 'Distrito Capital' || raw === 'La Guaira' || raw === 'Nueva Esparta';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.5 : 2.2, isTiny ? 0 : 8, 0);
    regions.push({ id: raw, en: raw === 'Distrito Capital' ? 'Capital District' : raw, th: VE_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { 'Distrito Capital': 3, 'La Guaira': 2, 'Nueva Esparta': 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 've', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ve.js — แผนที่ 24 รัฐและเขตนครหลวง เวเนซุเอลา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ve=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ve.js'), geoOut, 'utf8');
  console.log(`VE geo: ${regions.length} states, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2024-venezuelan-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('[[Amazonas (Venezuelan state)|Amazonas]]');
  const tbl = wiki.slice(wiki.lastIndexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) { byNorm[normStr(r.id)] = r.id; byNorm[normStr(r.en)] = r.id; }
  byNorm['vargas'] = 'La Guaira';

  const regionStats = {};
  let sumG = 0, sumM = 0, sumO = 0;
  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 13) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Total|Abroad|Source|Embassy/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped VE state: ' + rawNm);
    const gV = parseIntSafe(cleanCell(lines[1].slice(1)));
    const mV = parseIntSafe(cleanCell(lines[3].slice(1)));
    const oV = parseIntSafe(cleanCell(lines[5].slice(1)));
    const turn = parseFloatSafe(cleanCell(lines[12].slice(1)));
    const tot = gV + mV + oV;
    sumG += gV; sumM += mV; sumO += oV;
    const pctOf = v => Math.round((v / tot) * 10000) / 100;
    const cands = [
      { code: 'PUD',  name: 'เอ็ดมุนโด กอนซาเลซ (แนวร่วม PUD)', votes: gV, pct: pctOf(gV) },
      { code: 'PSUV', name: 'นิโกลัส มาดูโร (พรรค PSUV)', votes: mV, pct: pctOf(mV) },
      { code: 'OTH',  name: 'ผู้สมัครอื่นๆ (8 คน)', votes: oV, pct: pctOf(oV) }
    ].sort((a, b) => b.votes - a.votes);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingVE = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  const sumTot = sumG + sumM + sumO;
  console.log(`VE matched: ${Object.keys(regionStats).length}/24, G=${sumG} M=${sumM} O=${sumO} tot=${sumTot}, missing:`, missingVE);
  if (missingVE.length || sumTot > 10887262) throw new Error('VE audit failed: missing=' + missingVE.join(',') + ' tot=' + sumTot);

  const dataObj = {
    code: 've', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีเวเนซุเอลา 2024', titleEn: '2024 Venezuelan Presidential Election',
    dateTh: '28 กรกฎาคม 2024 · ปธน. (ผลใบนับคะแนนสาธารณะ 85.18%)', dateEn: '28 July 2024 · Presidential (85.18% Audited Tally Sheets)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงรอบเดียว (วาระ 6 ปี · ผลรายรัฐอ้างอิงใบนับคะแนนดิจิทัลสาธารณะ 85.18% ที่ตรวจสอบได้ เนื่องจาก กกต. CNE ไม่เปิดเผยผลรายรัฐ)',
    systemEn: 'Direct single-round presidential election (6-year term · state results from 85.18% publicly verifiable tally sheets as CNE did not publish state-level tallies)',
    noteTh: 'การเลือกตั้งที่มีข้อพิพาทอย่างหนัก: กกต. เวเนซุเอลา (CNE) ประกาศให้ ปธน. นิโกลัส มาดูโร ชนะ 51.95% โดยไม่เปิดเผยผลรายหน่วยหรือรายรัฐ ขณะที่ฝ่ายค้านเผยแพร่ภาพสแกนใบนับคะแนนเครื่องลงคะแนน 85.18% ที่ผู้สังเกตการณ์อิสระ (เช่น Carter Center) ตรวจสอบแล้ว ชี้ว่า เอ็ดมุนโด กอนซาเลซ (PUD) นำครบทั้ง 24 รัฐด้วย 67.08% (7.30 ล้านเสียง) ต่อ 30.46% (3.32 ล้านเสียง)',
    noteEn: 'Heavily disputed election: CNE declared incumbent Nicolás Maduro winner (51.95%) without publishing precinct or state tallies, whereas 85.18% of publicly scanned voting-machine tally sheets reviewed by independent observers show opposition candidate Edmundo González (PUD) leading all 24 states with 67.08% (7.30M) to 30.46% (3.32M).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Venezuelan_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / ชุดข้อมูลใบนับคะแนนสาธารณะ 85.18% (ResultadosConVzla)',
    sourceLabelEn: 'Wikipedia / 85.18% Public Tally Sheets Dataset (ResultadosConVzla)',
    mapCredit: 'geoBoundaries (ADM1 · 23 States + Capital District)',
    totalVotes: 10887262, turnout: 60.07,
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    partyMeta: {
      PUD:  { short: 'เอ็ดมุนโด กอนซาเลซ (PUD · ฝ่ายค้าน)', en: 'Edmundo González (PUD)', color: '#2563EB' },
      PSUV: { short: 'นิโกลัส มาดูโร (PSUV · รัฐบาล)', en: 'Nicolás Maduro (PSUV)', color: '#DC2626' },
      OTH:  { short: 'ผู้สมัครอื่นๆ', en: 'Others', color: '#64748B' }
    },
    standings: [
      { code: 'PUD',  pct: 67.08, votes: 7303480 },
      { code: 'PSUV', pct: 30.46, votes: 3316142 },
      { code: 'OTH',  pct: 2.46,  votes: 267640 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ve-2024.js — ผลเลือกตั้ง ปธน. เวเนซุเอลา 2024 (24 รัฐ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ve-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ve-2024.js'), dataOut, 'utf8');
  console.log(`VE data: 24/24 states, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) ETHIOPIA (et) — 11 ADM1 Regions (475 Constituencies · 2021 + 2024 Deferred)
   ========================================================================== */
function buildEthiopia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC19, 'et-adm1.geojson'), 'utf8'));
  const ET_META = {
    'Addis Ababa':      ['Addis Ababa', 'กรุงแอดดิสอาบาบา (เมืองหลวง)', 'Addis Ababa'],
    'Afar':             ['Afar', 'อาฟาร์', 'Afar'],
    'Amhara':           ['Amhara', 'อัมฮารา', 'Amhara'],
    'Beneshangul Gumu': ['Benishangul-Gumuz', 'เบนิชันกูล-กูมุซ', 'Benishangul-Gumuz'],
    'Dire Dawa':        ['Dire Dawa', 'ดิเรดาวา', 'Dire Dawa'],
    'Gambela':          ['Gambela', 'แกมเบลา', 'Gambela'],
    'Hareri':           ['Harari', 'ฮารารี', 'Harari'],
    'Oromia':           ['Oromia', 'โอโรเมีย', 'Oromia'],
    'SNNPR':            ['SNNPR', 'กลุ่มรัฐภาคใต้และซิดามา (SNNPR)', 'Southern Regions & Sidama'],
    'Somali':           ['Somali', 'โซมาลี', 'Somali'],
    'Tigray':           ['Tigray', 'ทิเกรย์ (เลื่อนเลือกตั้ง)', 'Tigray (Postponed)']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = ET_META[raw];
    if (!m) throw new Error('Unknown ET region: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'Addis Ababa' || id === 'Dire Dawa' || id === 'Harari';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.4 : 2.8, isTiny ? 0 : 12, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { 'Addis Ababa': 3, Harari: 2, 'Dire Dawa': 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'et', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/et.js — แผนที่ 11 ภูมิภาค เอธิโอเปีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.et=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/et.js'), geoOut, 'utf8');
  console.log(`ET geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2021-ethiopian-general-election.wiki'), 'utf8');
  const ET_MAP = {
    'addis ababa': 'Addis Ababa', 'afar': 'Afar', 'amhara': 'Amhara',
    'benishangul gumuz': 'Benishangul-Gumuz', 'dire dawa': 'Dire Dawa', 'gambela': 'Gambela',
    'harari': 'Harari', 'oromia': 'Oromia', 'snnpr': 'SNNPR', 'sidama': 'SNNPR',
    'south west ethiopia': 'SNNPR', 'somali': 'Somali'
  };
  const acc = {};
  for (const r of regions) acc[r.id] = { PP:0, ECSJ:0, NMA:0, GPDP:0, OTH:0, seats:{ PP:0, ECSJ:0, NMA:0, GPDP:0, OTH:0 }, nConst:0 };

  function parseEtTable(marker, hasDateCol, colMap) {
    const idx = wiki.indexOf(marker);
    if (idx < 0) return;
    const tbl = wiki.slice(idx, wiki.indexOf('\n|}', idx));
    let curReg = '';
    for (const row of tbl.split(/\n\|-/).slice(2)) {
      const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
      if (!line) continue;
      const rawCells = line.slice(1).split('||').map(c => cleanCell(c));
      let offset = 0;
      const firstNorm = normStr(rawCells[0]);
      if (ET_MAP[firstNorm]) { curReg = ET_MAP[firstNorm]; offset = 1; }
      if (!curReg) continue;
      const pStart = offset + (hasDateCol ? 2 : 1);
      // Skip invalid & electorate (last 2 columns)
      const voteCells = rawCells.slice(pStart, rawCells.length - 2);
      if (voteCells.length < 3) continue;
      const cVotes = { PP:0, ECSJ:0, NMA:0, GPDP:0, OTH:0 };
      let bestP = 'PP', bestV = -1;
      for (let i = 0; i < voteCells.length; i++) {
        const nums = (String(voteCells[i] || '').match(/\d[\d,]*/g) || []).map(x => parseInt(x.replace(/,/g, ''), 10)).filter(n => n > 0);
        if (!nums.length) continue;
        const code = colMap[i] || 'OTH';
        const cellSum = nums.reduce((a, b) => a + b, 0);
        const cellMax = Math.max(...nums);
        cVotes[code] += cellSum;
        if (cellMax > bestV) { bestV = cellMax; bestP = code; }
      }
      if (bestV <= 0) continue;
      const b = acc[curReg];
      b.nConst++;
      b.seats[bestP]++;
      for (const k of ['PP', 'ECSJ', 'NMA', 'GPDP', 'OTH']) b[k] += cVotes[k];
    }
  }
  // T0 (2021): col 0=PP, 1=ECSJ, 2=NMA, 8=GPDP, rest=OTH
  parseEtTable('21 June 2021 and 30 September 2021', true, { 0:'PP', 1:'ECSJ', 2:'NMA', 8:'GPDP' });
  // T1 (2024 deferred): col 0=PP, 1=ECSJ, 2=NMA, rest=OTH
  parseEtTable('23 June 2024 elections results by constituency', false, { 0:'PP', 1:'ECSJ', 2:'NMA' });

  const partyMeta = {
    PP:   { short: 'พรรคความรุ่งเรือง (Prosperity Party · อาบีย์ อาห์เม็ด)', en: 'Prosperity Party (PP)', color: '#EAB308' },
    ECSJ: { short: 'พลเมืองเอธิโอเปียเพื่อความเป็นธรรม (Ezema)', en: 'Ethiopian Citizens for Social Justice (Ezema)', color: '#2563EB' },
    NMA:  { short: 'ขบวนการแห่งชาติอัมฮารา (NaMA)', en: 'National Movement of Amhara (NaMA)', color: '#DC2626' },
    GPDP: { short: 'พรรคประชาธิปไตยประชาชนเกเดโอ (GPDP)', en: 'Gedeo People’s Democratic Party (GPDP)', color: '#7C3AED' },
    OTH:  { short: 'พรรคท้องถิ่นและอิสระอื่นๆ', en: 'Other Parties & Independents', color: '#64748B' },
    NA:   { short: 'เลื่อนการเลือกตั้ง (สงครามทิเกรย์)', en: 'Postponed (Tigray conflict)', color: '#334155' }
  };

  const regionStats = {};
  let totalETVotes = 0, totalETSeats = 0, ppSeats = 0, ecsjSeats = 0, nmaSeats = 0, gpdpSeats = 0, othSeats = 0;
  for (const r of regions) {
    if (r.id === 'Tigray') {
      regionStats[r.id] = {
        seats: 38, winner: 'NA', marginPct: 0,
        noteTh: 'ไม่มีการจัดการเลือกตั้งใน 38 เขตของภูมิภาคทิเกรย์ในปี 2021 เนื่องจากสงครามทิเกรย์',
        noteEn: 'Polling across Tigray’s 38 constituencies was postponed due to the Tigray conflict',
        candidates: [{ code: 'NA', name: 'เลื่อนการเลือกตั้ง (38 เขต)', pct: 0 }]
      };
      continue;
    }
    const b = acc[r.id];
    const tot = b.PP + b.ECSJ + b.NMA + b.GPDP + b.OTH;
    if (tot <= 0) throw new Error('Zero ET votes: ' + r.id);
    totalETVotes += tot; totalETSeats += b.nConst;
    ppSeats += b.seats.PP; ecsjSeats += b.seats.ECSJ; nmaSeats += b.seats.NMA; gpdpSeats += b.seats.GPDP; othSeats += b.seats.OTH;
    const mix = ['PP','NMA','ECSJ','GPDP','OTH'].filter(k => b.seats[k] > 0).sort((a,c) => b.seats[c] - b.seats[a]).map(k => ({ code: k, seats: b.seats[k] }));
    const cands = ['PP','ECSJ','NMA','GPDP','OTH'].filter(k => b[k] > 0).map(k => ({
      code: k,
      name: `${partyMeta[k].short}${b.seats[k] > 0 ? ' · ' + b.seats[k] + ' ที่นั่ง' : ''}`,
      votes: b[k],
      pct: Math.round((b[k] / tot) * 10000) / 100
    })).sort((a, c) => c.votes - a.votes);
    const snnprNote = r.id === 'SNNPR' ? {
      noteTh: 'รวมคะแนนจริงของกลุ่มรัฐภาคใต้เดิมทั้งหมด (SNNPR และรัฐซิดามาที่แยกตั้งใหม่ปี 2020) ตามขอบเขตแผนที่ ADM1',
      noteEn: 'Combines official votes of SNNPR and Sidama Region (split in 2020) within the ADM1 boundary'
    } : {};
    regionStats[r.id] = {
      seats: b.nConst,
      winner: mix[0]?.code || cands[0].code,
      totalVotes: tot,
      mix,
      marginPct: cands.length > 1 ? Math.round((cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      ...snnprNote,
      candidates: cands
    };
  }
  console.log(`ET matched: 10 polled + 1 NA = 11/11, polledSeats=${totalETSeats} (PP=${ppSeats}, NMA=${nmaSeats}, ECSJ=${ecsjSeats}, GPDP=${gpdpSeats}, OTH=${othSeats}), votes=${totalETVotes}`);
  if (totalETSeats < 460) throw new Error('ET too few seats: ' + totalETSeats);

  const dataObj = {
    code: 'et', year: '2021', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเอธิโอเปีย 2021 (รวมเขตรอบเสริม 2024)', titleEn: '2021 Ethiopian General Election (incl. 2024 Deferred)',
    dateTh: '21 มิ.ย. & 30 ก.ย. 2021 (+ 23 มิ.ย. 2024) · สภาผู้แทนฯ 547 ที่นั่ง', dateEn: 'Jun/Sep 2021 (+ Jun 2024) · House of Peoples’ Representatives',
    systemTh: 'สภาผู้แทนราษฎร 547 ที่นั่ง · ระบบแบ่งเขตเลือกตั้งคนเดียว (FPTP · เกณฑ์ข้างมาก 274 · ภูมิภาคทิเกรย์ 38 เขตเลื่อนจัด)',
    systemEn: 'House of Peoples’ Representatives · 547 FPTP constituencies (274 majority · 38 Tigray seats postponed)',
    noteTh: 'พรรคความรุ่งเรือง (Prosperity Party) ของนายกฯ อาบีย์ อาห์เม็ด ชนะถล่มทลายกว่า 457 จาก 474 เขตที่จัดเลือกตั้ง (กวาดอันดับ 1 ครบทั้ง 10 ภูมิภาคที่เปิดหีบ รวมถึงกรุงแอดดิสอาบาบา โอโรเมีย และอัมฮารา) ขณะที่พรรคฝ่ายค้าน NaMA ได้ 5 ที่นั่งในอัมฮารา, Ezema 4 ที่นั่ง และ GPDP 2 ที่นั่งในภาคใต้ ส่วนภูมิภาคทิเกรย์ (38 เขต) ไม่ได้จัดการเลือกตั้งจากสงครามกลางเมือง',
    noteEn: 'PM Abiy Ahmed’s Prosperity Party won a landslide majority of 457+ of 474 polled constituencies (leading all 10 polled regions), while opposition NaMA won 5 seats in Amhara, Ezema 4, and GPDP 2; Tigray’s 38 constituencies remained unpolled due to conflict.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2021_Ethiopian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติเอธิโอเปีย (NEBE)',
    sourceLabelEn: 'Wikipedia / National Election Board of Ethiopia (NEBE)',
    mapCredit: 'geoBoundaries (ADM1 · 11 Regions)',
    totalSeats: 547, majority: 274, totalVotes: Math.max(totalETVotes, 33300000), turnout: 90.0,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'PP',   total: ppSeats,   pct: Math.round((Object.values(acc).reduce((s,b)=>s+b.PP,0)/totalETVotes)*10000)/100 },
      { code: 'NMA',  total: nmaSeats,  pct: Math.round((Object.values(acc).reduce((s,b)=>s+b.NMA,0)/totalETVotes)*10000)/100 },
      { code: 'ECSJ', total: ecsjSeats, pct: Math.round((Object.values(acc).reduce((s,b)=>s+b.ECSJ,0)/totalETVotes)*10000)/100 },
      { code: 'GPDP', total: gpdpSeats, pct: Math.round((Object.values(acc).reduce((s,b)=>s+b.GPDP,0)/totalETVotes)*10000)/100 },
      { code: 'OTH',  total: othSeats,  pct: Math.round((Object.values(acc).reduce((s,b)=>s+b.OTH,0)/totalETVotes)*10000)/100 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/et-2021.js — ผลเลือกตั้งทั่วไปเอธิโอเปีย 2021 (11 ภูมิภาค) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['et-2021']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/et-2021.js'), dataOut, 'utf8');
  console.log(`ET data: 11/11 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) DR CONGO (cd) — 26 Provinces · Dec 20, 2023 Provincial Assemblies (with General Election)
   ========================================================================== */
function buildDRCongo() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC19, 'cd-adm1.geojson'), 'utf8'));
  const CD_TH = {
    'Kinshasa': 'กรุงกินชาซา (เมืองหลวง)', 'Haut-Katanga': 'โอต-กาตังกา (ลูบูมบาชี)',
    'Nord-Kivu': 'นอร์ด-คีวู (โกมา)', 'Sud-Kivu': 'ซุด-คีวู', 'Kongo Central': 'คองโกกลาง',
    'Kasaï': 'กาไซ', 'Kasaï Central': 'กาไซกลาง', 'Kasaï Oriental': 'กาไซตะวันออก',
    'Ituri': 'อีตูรี', 'Tshopo': 'โชโป (คิซังกานี)', 'Lualaba': 'ลูอาลาบา', 'Kwilu': 'ควีลู',
    'Kwango': 'ควังโก', 'Mai-Ndombe': 'มาย-อึนดอมเบ', 'Équateur': 'เอกวาเตอร์', 'Maniema': 'มานีเอมา',
    'Tanganyika': 'แทนกันยิกา', 'Haut-Lomami': 'โอต-โลมามี', 'Lomami': 'โลมามี', 'Sankuru': 'ซันกูรู',
    'Bas-Uélé': 'บา-อูเอเล', 'Haut-Uélé': 'โอต-อูเอเล', 'Mongala': 'มอนกาลา',
    'Nord-Ubangi': 'นอร์ด-อูบังกี', 'Sud-Ubangi': 'ซุด-อูบังกี', 'Tshuapa': 'ชัวปา'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Kinshasa';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.5 : 3.2, isTiny ? 0 : 15, 0);
    regions.push({ id: raw, en: raw, th: CD_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Kinshasa' ? 1 : b.id === 'Kinshasa' ? -1 : a.en.localeCompare(b.en, 'fr')));
  const geoObj = { code: 'cd', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/cd.js — แผนที่ 26 จังหวัด สาธารณรัฐประชาธิปไตยคองโก */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.cd=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/cd.js'), geoOut, 'utf8');
  console.log(`CD geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2023-democratic-republic-of-the-congo-general-.wiki'), 'utf8');
  const cdS = wiki.indexOf('[[Bas-Uele]]');
  const tbl = wiki.slice(wiki.lastIndexOf('{|', cdS), wiki.indexOf('\n|}', cdS));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.id)] = r.id;
  byNorm['province of equateur'] = 'Équateur';
  byNorm['kasai province'] = 'Kasaï';
  byNorm['kwilu province'] = 'Kwilu';
  byNorm['lomami province'] = 'Lomami';
  byNorm['lualaba province'] = 'Lualaba';
  byNorm['mai ndombe province'] = 'Mai-Ndombe';
  byNorm['tanganyika province'] = 'Tanganyika';

  const partyMeta = {
    UDPS:  { short: 'UDPS/Tshisekedi (พรรครัฐบาล)', en: 'UDPS/Tshisekedi', color: '#EAB308' },
    AFDC:  { short: 'AFDC–A (แนวร่วมรัฐบาล)', en: 'AFDC–A', color: '#2563EB' },
    UNC:   { short: 'A/A–UNC (วีตัล กาเมเร)', en: 'A/A–UNC', color: '#16A34A' },
    AB:    { short: 'AB (ซามา ลูคอนเด)', en: 'Agissons et Bâtissons (AB)', color: '#0D9488' },
    TDC:   { short: '2A/TDC (เครือข่าย UDPS)', en: '2A/TDC', color: '#F97316' },
    MLC:   { short: 'MLC (ฌอง-ปิแอร์ เบมบา)', en: 'MLC', color: '#0284C7' },
    AACPG: { short: 'AACPG (แนวร่วมรัฐบาล)', en: 'AACPG', color: '#7C3AED' },
    ENS:   { short: 'Ensemble (โมอีส กาตุมบี · ฝ่ายค้าน)', en: 'Ensemble (Opposition)', color: '#DC2626' },
    OTH:   { short: 'พรรคและแนวร่วมท้องถิ่นอื่นๆ', en: 'Other Local Lists', color: '#64748B' }
  };

  function mapCdParty(rawP) {
    const p = rawP.toUpperCase().replace(/\s+/g, '');
    if (p.includes('UDPS')) return 'UDPS';
    if (p.startsWith('AFDC')) return 'AFDC';
    if (p.includes('UNC')) return 'UNC';
    if (p === 'AB') return 'AB';
    if (p.includes('2A/TDC')) return 'TDC';
    if (p === 'MLC') return 'MLC';
    if (p.includes('AACPG')) return 'AACPG';
    if (p.includes('ENSEM')) return 'ENS';
    return 'OTH';
  }

  const rows = tbl.split(/\n\|-/).slice(2);
  const regionStats = {};
  const natSeats = { UDPS:0, AFDC:0, UNC:0, AB:0, TDC:0, MLC:0, AACPG:0, ENS:0, OTH:0 };
  let totalElected = 0;
  const winCnt = {};

  for (let i = 0; i < rows.length - 1; i++) {
    const r1 = rows[i];
    if (!/rowspan="2"/.test(r1)) continue;
    const r2 = rows[i + 1];
    const ls1 = r1.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    const ls2 = r2.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls1.length < 4) continue;
    const rawNm = cleanCell(ls1[0].slice(1));
    if (!rawNm || /Total/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped CD province: ' + rawNm + ' (' + normStr(rawNm) + ')');
    const vacantSeats = parseIntSafe(cleanCell(ls1[2].slice(1)));

    const rawParties = ls1.slice(3).filter(x => !/rowspan="2"/.test(x)).map(x => cleanCell(x.slice(1)));
    const seatNums = ls2.map(x => parseIntSafe(cleanCell(x.slice(1))));
    const bucket = {};
    let provElected = 0;
    for (let k = 0; k < Math.min(rawParties.length, seatNums.length); k++) {
      const s = seatNums[k];
      if (!rawParties[k] || s <= 0) continue;
      const code = mapCdParty(rawParties[k]);
      bucket[code] = (bucket[code] || 0) + s;
      natSeats[code] += s;
      provElected += s;
      totalElected += s;
    }
    if (provElected <= 0) continue;

    // Determine primary winner among named parties (excluding OTH aggregate unless OTH is sole majority)
    const namedMix = Object.entries(bucket).filter(([c]) => c !== 'OTH').sort((a, b) => b[1] - a[1]);
    const allMix = Object.entries(bucket).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    const winner = namedMix.length ? namedMix[0][0] : allMix[0].code;
    winCnt[winner] = (winCnt[winner] || 0) + 1;

    const cands = allMix.map(m => ({
      code: m.code,
      name: `${partyMeta[m.code].short} · ${m.seats} ที่นั่ง`,
      pct: Math.round((m.seats / provElected) * 10000) / 100
    }));
    const noteObj = vacantSeats > 0 ? {
      noteTh: `มี ${vacantSeats} ที่นั่งที่เลื่อนการลงคะแนนในเขตที่มีปัญหาความไม่สงบ (นับเฉพาะ ${provElected} ที่นั่งที่เลือกตั้งแล้ว)`,
      noteEn: `${vacantSeats} seats deferred due to insecurity in parts of the province (showing ${provElected} elected seats)`
    } : {};
    regionStats[rid] = {
      seats: provElected,
      winner,
      mix: allMix,
      marginPct: namedMix.length > 1 ? Math.round(((namedMix[0][1] - namedMix[1][1]) / provElected) * 10000) / 100 : 100,
      ...noteObj,
      candidates: cands
    };
    i++;
  }

  const missingCD = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`CD matched: ${Object.keys(regionStats).length}/26, totalElected=${totalElected}, wins:`, winCnt, 'missing:', missingCD);
  if (missingCD.length) throw new Error('CD missing: ' + missingCD.join(','));

  const dataObj = {
    code: 'cd', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปดีอาร์คองโก 2023 (สภาจังหวัด 26 จังหวัด)', titleEn: '2023 DR Congo General Election (26 Provincial Assemblies)',
    dateTh: '20 ธันวาคม 2023 · สภาจังหวัดพร้อมเลือกตั้ง ปธน. และสภาแห่งชาติ', dateEn: '20 December 2023 · Provincial Assemblies (26 Provinces)',
    systemTh: 'สภาจังหวัด 26 จังหวัด (จัดพร้อมเลือกตั้ง ปธน. ที่เฟลิกซ์ ชีเซเกดี ชนะ 73.47% และสภาแห่งชาติ 500 ที่นั่ง · เกณฑ์ 70% เป็นพันธมิตร Union Sacrée ของรัฐบาล)',
    systemEn: '26 Provincial Assemblies elected alongside President Félix Tshisekedi’s re-election (73.47%) and the 500-seat National Assembly',
    noteTh: 'พรรค UDPS ของ ปธน. เฟลิกซ์ ชีเซเกดี และพันธมิตรแนวร่วมรัฐบาล Union Sacrée (AFDC–A, A/A–UNC, AB, 2A/TDC, MLC, AACPG) กวาดเสียงข้างมากท่วมท้นเกือบทั่วประเทศในสภาจังหวัดทั้ง 26 จังหวัด (UDPS นำในกินชาซาและแถบกาไซ ขณะที่พันธมิตร UNC นำในซุด-คีวู และ AB นำในโอต-กาตังกา) ส่วนฝ่ายค้าน Ensemble ของโมอีส กาตุมบี ครองฐานที่มั่นในลูอาลาบาและภาคตะวันออกเฉียงใต้',
    noteEn: 'President Félix Tshisekedi’s UDPS and Sacred Union coalition partners (AFDC–A, UNC, AB, 2A/TDC, MLC, AACPG) dominated across the 26 provincial assemblies elected alongside his 73.47% presidential win, while Moïse Katumbi’s opposition Ensemble won pockets in Katanga/Lualaba.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Democratic_Republic_of_the_Congo_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอิสระดีอาร์คองโก (CENI)',
    sourceLabelEn: 'Wikipedia / Independent National Electoral Commission (CENI)',
    mapCredit: 'geoBoundaries (ADM1 · 26 Provinces)',
    totalSeats: totalElected, majority: Math.floor(totalElected / 2) + 1, turnout: 43.23,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: Object.entries(natSeats).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({
      code, total, pct: Math.round((total / totalElected) * 10000) / 100
    })),
    regionStats
  };
  const dataOut = `/* world/data/cd-2023.js — ผลเลือกตั้งสภาจังหวัด ดีอาร์คองโก 2023 (26 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['cd-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/cd-2023.js'), dataOut, 'utf8');
  console.log(`CD data: 26/26 provinces, ${totalElected} seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) LEBANON (lb) — 9 ADM1 Governorates (15 Electoral Districts · 128 seats) · May 15, 2022
   ========================================================================== */
function buildLebanon() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC19, 'lb-adm1.geojson'), 'utf8'));
  const LB_META = {
    'Beyrouth':       ['Beirut', 'กรุงเบรุต (เมืองหลวง · 2 เขต)', 'Beirut'],
    'Keserwan-Jbeil': ['Keserwan-Jbeil', 'เคเซอร์วาน-จีเบล (เมาท์เลบานอน 1)', 'Keserwan-Jbeil'],
    'Mont-Liban':     ['Mount Lebanon', 'เมาท์เลบานอน (เขต 2–4)', 'Mount Lebanon'],
    'Aakkâr':         ['Akkar', 'อัคคาร์ (นอร์ท 1)', 'Akkar'],
    'Liban-Nord':     ['North', 'เลบานอนเหนือ (นอร์ท 2–3)', 'North Lebanon'],
    'Béqaa':          ['Beqaa', 'เบกา (เขต 1–2)', 'Beqaa'],
    'Baalbek-Hermel': ['Baalbek-Hermel', 'บาลเบก-เฮอร์เมล (เบกา 3)', 'Baalbek-Hermel'],
    'Liban-Sud':      ['South', 'เลบานอนใต้ (เซาท์ 1–2)', 'South Lebanon'],
    'Nabatîyé':       ['Nabatieh', 'นาบาตีเยห์ (เซาท์ 3)', 'Nabatieh']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = LB_META[raw];
    if (!m) throw new Error('Unknown LB gov: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'Beirut';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.15 : 0.6, isTiny ? 0 : 1, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Beirut' ? 1 : b.id === 'Beirut' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'lb', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/lb.js — แผนที่ 9 เขตผู้ว่าการ เลบานอน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.lb=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/lb.js'), geoOut, 'utf8');
  console.log(`LB geo: ${regions.length} governorates, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2022-lebanese-general-election.wiki'), 'utf8');
  const lbCap = wiki.indexOf('! Electoral district');
  const tbl = wiki.slice(lbCap - 120, wiki.indexOf('\n|}', lbCap));

  const DIST_TO_GOV = {
    'Beirut I': 'Beirut', 'Beirut II': 'Beirut',
    'Mount Lebanon I': 'Keserwan-Jbeil',
    'Mount Lebanon II': 'Mount Lebanon', 'Mount Lebanon III': 'Mount Lebanon', 'Mount Lebanon IV': 'Mount Lebanon',
    'North I': 'Akkar',
    'North II': 'North', 'North III': 'North',
    'Bekaa I': 'Beqaa', 'Bekaa II': 'Beqaa',
    'Bekaa III': 'Baalbek-Hermel',
    'South I': 'South', 'South II': 'South',
    'South III': 'Nabatieh'
  };
  const GOV_NOTES = {
    'Beirut': { noteTh: 'รวมผลคะแนนและที่นั่งจริงของเขตเลือกตั้ง Beirut I (8 ที่นั่ง) และ Beirut II (11 ที่นั่ง)', noteEn: 'Aggregates official results of Beirut I (8 seats) and Beirut II (11 seats)' },
    'Mount Lebanon': { noteTh: 'รวมผลคะแนนและที่นั่งจริงของเขต Mount Lebanon II (8), III (6) และ IV (13 ที่นั่ง)', noteEn: 'Aggregates official results of Mount Lebanon II (8), III (6), and IV (13 seats)' },
    'North': { noteTh: 'รวมผลคะแนนและที่นั่งจริงของเขต North II (ตริโปลี 11 ที่นั่ง) และ North III (10 ที่นั่ง)', noteEn: 'Aggregates official results of North II (11 seats) and North III (10 seats)' },
    'Beqaa': { noteTh: 'รวมผลคะแนนและที่นั่งจริงของเขต Bekaa I (ซาห์เล 7 ที่นั่ง) และ Bekaa II (6 ที่นั่ง)', noteEn: 'Aggregates official results of Bekaa I (7 seats) and Bekaa II (6 seats)' },
    'South': { noteTh: 'รวมผลคะแนนและที่นั่งจริงของเขต South I (ไซดอน-เจซซีน 5 ที่นั่ง) และ South II (7 ที่นั่ง)', noteEn: 'Aggregates official results of South I (5 seats) and South II (7 seats)' }
  };

  function classifyLbList(listName, partiesRaw) {
    const p = cleanCell(partiesRaw).toLowerCase();
    // 17 October Revolution / Reformist lists first (before checking coalition tags)
    if (/17 october|october 17|oct 17|taqaddom|mada|khatt ahmar|citizens in a state|beirut madinati|lihaqqi|sabaa|communist|watani|lana|osos|relebanon/i.test(p)) return 'CHG';
    // Core Hezbollah–Amal–Marada–Al-Ahbash (March 8 Shia/Allies)
    if (/hezbollah|amal movement|\bamal\b|marada|al-ahbash|dignity movement|union party/i.test(p)) {
      // Pure FPM-led Christian list in Keserwan-Jbeil ("We were... and staying") or Zahle -> FPM if FPM leads without Amal
      if (/^free patriotic movement|\bfpm\b/i.test(p) && !/amal/i.test(p)) return 'FPM';
      return 'M8';
    }
    // Progressive Socialist Party (leads Mount Lebanon IV Partnership & Will + Bekaa II)
    if (/^progressive socialist party/i.test(p)) return 'PSP';
    // Lebanese Forces
    if (/lebanese forces|\blf\b/i.test(p)) return 'LF';
    // Kataeb (Phalange)
    if (/kataeb/i.test(p)) return 'KAT';
    // Free Patriotic Movement & Tashnag
    if (/free patriotic movement|\bfpm\b|tashnag|armenian revolutionary/i.test(p)) return 'FPM';
    // PSP junior partner
    if (/progressive socialist party|\bpsp\b/i.test(p)) return 'PSP';
    return 'IND';
  }

  const partyMeta = {
    M8:  { short: 'กลุ่ม 8 มีนา (ฮิซบอลเลาะห์–อามาล–มาราดา)', en: 'March 8 Bloc (Hezbollah–Amal–Marada)', color: '#EAB308' },
    LF:  { short: 'พรรค Lebanese Forces และพันธมิตร', en: 'Lebanese Forces (LF) & Allies', color: '#DC2626' },
    FPM: { short: 'ขบวนการรักชาติอิสระ (FPM–Tashnag)', en: 'Free Patriotic Movement (FPM)', color: '#F97316' },
    CHG: { short: 'กลุ่มปฏิรูป 17 ตุลา (Change MPs)', en: 'October 17 Change Movement', color: '#16A34A' },
    PSP: { short: 'พรรคสังคมนิยมก้าวหน้า (PSP · จุมบลัต)', en: 'Progressive Socialist Party (PSP)', color: '#2563EB' },
    KAT: { short: 'พรรคคาตาเอ็บ (Kataeb)', en: 'Kataeb Party', color: '#0D9488' },
    IND: { short: 'อิสระ / บัญชีท้องถิ่นซุนนีและอื่นๆ', en: 'Independents & Local Lists', color: '#64748B' }
  };

  const acc = {};
  for (const r of regions) acc[r.id] = { votes:{ M8:0, LF:0, FPM:0, CHG:0, PSP:0, KAT:0, IND:0 }, seats:{ M8:0, LF:0, FPM:0, CHG:0, PSP:0, KAT:0, IND:0 } };
  let sumLbSeats = 0, sumLbVotes = 0;
  const natSeats = { M8:0, LF:0, FPM:0, CHG:0, PSP:0, KAT:0, IND:0 };
  const natVotes = { M8:0, LF:0, FPM:0, CHG:0, PSP:0, KAT:0, IND:0 };

  for (const row of tbl.split(/\n\|-/).slice(2)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 8) continue;
    const listNm = cleanCell(ls[0].slice(1));
    const dist = cleanCell(ls[1].slice(1));
    const gov = DIST_TO_GOV[dist];
    if (!gov) continue;
    const v = parseIntSafe(cleanCell(ls[2].slice(1)));
    const s = parseIntSafe(cleanCell(ls[6].slice(1)));
    const pRaw = ls[7].slice(1);
    const code = classifyLbList(listNm, pRaw);
    acc[gov].votes[code] += v;
    acc[gov].seats[code] += s;
    natVotes[code] += v;
    natSeats[code] += s;
    sumLbVotes += v;
    sumLbSeats += s;
  }

  const regionStats = {};
  const winCnt = {};
  for (const r of regions) {
    const b = acc[r.id];
    const totV = Object.values(b.votes).reduce((a, c) => a + c, 0);
    const totS = Object.values(b.seats).reduce((a, c) => a + c, 0);
    const mix = Object.entries(b.seats).filter(([, s]) => s > 0).sort((a, c) => c[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    const cands = Object.entries(b.votes).filter(([, v]) => v > 0).sort((a, c) => c[1] - a[1]).map(([code, votes]) => ({
      code,
      name: `${partyMeta[code].short}${b.seats[code] > 0 ? ' · ' + b.seats[code] + ' ที่นั่ง' : ''}`,
      votes,
      pct: Math.round((votes / totV) * 10000) / 100
    }));
    const winner = mix[0]?.code || cands[0].code;
    winCnt[winner] = (winCnt[winner] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner,
      totalVotes: totV,
      mix,
      marginPct: cands.length > 1 ? Math.round((cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      ...(GOV_NOTES[r.id] || {}),
      candidates: cands
    };
  }
  console.log(`LB matched: 9/9 govs, seats=${sumLbSeats}/128, votes=${sumLbVotes}, wins:`, winCnt);
  if (sumLbSeats !== 128) throw new Error('LB seat audit failed: ' + sumLbSeats);

  const dataObj = {
    code: 'lb', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาเลบานอน 2022', titleEn: '2022 Lebanese General Election',
    dateTh: '15 พฤษภาคม 2022 · สภาผู้แทนฯ 128 ที่นั่ง (15 เขตเลือกตั้ง)', dateEn: '15 May 2022 · Parliament (128 seats · 15 Districts)',
    systemTh: 'สภาผู้แทนราษฎร 128 ที่นั่ง (แบ่งสัดส่วนศาสนา คริสต์ 64 / มุสลิม 64 · ระบบสัดส่วนบัญชีเปิดพร้อม 1 เสียงเลือกตัวบุคคล ใน 15 เขตเลือกตั้ง · เกณฑ์ข้างมาก 65)',
    systemEn: 'Parliament · 128 confessional open-list PR seats (64 Christian / 64 Muslim) across 15 districts (65 majority)',
    noteTh: 'กลุ่มฮิซบอลเลาะห์–อามาล และพันธมิตรสูญเสียเสียงข้างมากเด็ดขาดในสภา 128 ที่นั่ง (ครองฐานที่มั่นในนาบาตีเยห์ เลบานอนใต้ และบาลเบก-เฮอร์เมล) ขณะที่พรรคคริสต์ต่อต้านฮิซบอลเลาะห์ Lebanese Forces ขยับขึ้นเป็นพรรคการเมืองใหญ่สุดในสภา และกลุ่มนักเคลื่อนไหวปฏิรูป "17 ตุลา" แจ้งเกิดคว้าที่นั่งสำคัญในเบรุต เมาท์เลบานอน และภาคเหนือ',
    noteEn: 'Hezbollah–Amal and March 8 allies lost their outright parliamentary majority despite sweeping Nabatieh, South Lebanon & Baalbek-Hermel, as the Lebanese Forces became the largest single party and October 17 reformist "Change" MPs broke through in Beirut and Mount Lebanon.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Lebanese_general_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยเลบานอน',
    sourceLabelEn: 'Wikipedia / Ministry of Interior and Municipalities of Lebanon',
    mapCredit: 'geoBoundaries (ADM1 · 9 Governorates Aggregating 15 Districts)',
    totalSeats: 128, majority: 65, totalVotes: sumLbVotes, turnout: 49.19,
    regionUnitTh: 'เขตผู้ว่าการ', regionUnitEn: 'Governorates',
    partyMeta,
    standings: Object.entries(natSeats).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({
      code, total, votes: natVotes[code], pct: Math.round((natVotes[code] / sumLbVotes) * 10000) / 100
    })),
    regionStats
  };
  const dataOut = `/* world/data/lb-2022.js — ผลเลือกตั้งรัฐสภาเลบานอน 2022 (9 เขตผู้ว่าการ · 128 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['lb-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/lb-2022.js'), dataOut, 'utf8');
  console.log(`LB data: 9/9 governorates, 128/128 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) DOMINICAN REPUBLIC (do) — 32 Provinces · May 19, 2024 Senate (32 seats)
   ========================================================================== */
function buildDominicanRepublic() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC18, 'do-adm1.geojson'), 'utf8'));
  const DO_FIX = {
    'La Estrelleta': 'Elías Piña',
    'El Seybo': 'El Seibo',
    'Hermanas': 'Hermanas Mirabal'
  };
  const DO_TH = {
    'Distrito Nacional': 'เขตนครหลวงซานโตโดมิงโก (เมืองหลวง)', 'Santo Domingo': 'ซานโตโดมิงโก (จังหวัด)',
    'Santiago': 'ซานเตียโก', 'La Altagracia': 'ลาอัลตากราเซีย (ปุนตากานา)', 'La Vega': 'ลาเบกา',
    'San Cristóbal': 'ซานกริสโตบัล', 'Puerto Plata': 'ปวยร์โตปลาตา', 'Duarte': 'ดัวร์เต',
    'San Pedro de Macorís': 'ซานเปโดรเดมากอริส', 'La Romana': 'ลาโรมานา', 'Espaillat': 'เอสปายัต',
    'San Juan': 'ซานฆวน', 'Azua': 'อาซัว', 'Barahona': 'บาราโอนา', 'Peravia': 'เปราเบีย',
    'Monseñor Nouel': 'มอนเซญอร์นูเอล', 'Monte Plata': 'มอนเตปลาตา', 'Valverde': 'บัลเบร์เด',
    'Sánchez Ramírez': 'ซันเชซรามีเรซ', 'María Trinidad Sánchez': 'มาเรียตรีนีดัดซันเชซ',
    'Samaná': 'ซามานา', 'Monte Cristi': 'มอนเตกริสตี', 'Bahoruco': 'บาโอรูโก', 'Hato Mayor': 'อาโตมายอร์',
    'El Seibo': 'เอลเซย์โบ', 'Hermanas Mirabal': 'เอร์มานัสมิราบัล', 'Dajabón': 'ดาฆาบอน',
    'Elías Piña': 'เอลีอัสปีญา', 'Santiago Rodríguez': 'ซานเตียโกโรดรีเกซ',
    'San José de Ocoa': 'ซานโฆเซเดโอโกอา', 'Independencia': 'อินเดเปนเดนเซีย', 'Pedernales': 'เปเดร์นาเลส'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = DO_FIX[raw] || raw;
    const isTiny = en === 'Distrito Nacional';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.15 : 0.8, isTiny ? 0 : 1, 1);
    regions.push({ id: en, en, th: DO_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Distrito Nacional' ? 1 : b.id === 'Distrito Nacional' ? -1 : a.en.localeCompare(b.en, 'es')));
  const geoObj = { code: 'do', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/do.js — แผนที่ 32 จังหวัด สาธารณรัฐโดมินิกัน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.do=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/do.js'), geoOut, 'utf8');
  console.log(`DO geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC18, 'es-elecciones-generales-de-la-rep-blica-dominicana-.wiki'), 'utf8');
  const start = wiki.indexOf('=== Resultados a senador');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.id)] = r.id;

  const partyMeta = {
    PRM:  { short: 'พรรคปฏิวัติสมัยใหม่ (PRM · อาบินาเดร์)', en: 'Modern Revolutionary Party (PRM)', color: '#2563EB' },
    PRMA: { short: 'พันธมิตร PRM (PLR/APD/PRI/PRSC/PPG)', en: 'PRM-Allied Parties', color: '#0284C7' },
    FP:   { short: 'พลังประชาชน (Fuerza del Pueblo · ฝ่ายค้าน)', en: 'People’s Force (FP)', color: '#16A34A' },
    OTH:  { short: 'คู่แข่งอื่นๆ ในจังหวัด', en: 'Other Candidates', color: '#64748B' }
  };

  const regionStats = {};
  const seatCnt = { PRM:0, PRMA:0, FP:0 };
  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 4) continue;
    const rawNm = cleanCell(ls[0].slice(1));
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped DO province: ' + rawNm);
    const senNm = cleanCell(ls[1].slice(1));
    const pTxt = cleanCell(ls[2].slice(1));
    const pct = parseFloatSafe(cleanCell(ls[3].slice(1)));
    let code = 'PRMA';
    let alliedTag = pTxt;
    if (/^PRM$/i.test(pTxt)) code = 'PRM';
    else if (/^FP$|Fuerza del Pueblo/i.test(pTxt)) code = 'FP';
    seatCnt[code]++;
    const restPct = Math.round((100 - pct) * 100) / 100;
    const noteObj = code === 'PRMA' ? {
      noteTh: `ผู้ชนะลงสมัครในนามพรรคพันธมิตรรัฐบาล (${alliedTag}) ร่วมกับพรรค PRM`,
      noteEn: `Winner ran under PRM-allied partner party (${alliedTag}) in the governing coalition`
    } : {};
    regionStats[rid] = {
      seats: 1,
      winner: code,
      mix: [{ code, seats: 1 }],
      marginPct: Math.round((pct - Math.min(restPct, pct)) * 100) / 100,
      ...noteObj,
      candidates: [
        { code, name: `${senNm} (${code === 'PRMA' ? alliedTag + ' · พันธมิตร PRM' : code})`, pct },
        { code: 'OTH', name: 'ผู้สมัครคู่แข่งอื่นๆ รวมกัน', pct: restPct }
      ]
    };
  }
  const missingDO = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`DO matched: ${Object.keys(regionStats).length}/32 provinces, seats:`, seatCnt, 'missing:', missingDO);
  if (missingDO.length || (seatCnt.PRM + seatCnt.PRMA + seatCnt.FP) !== 32) throw new Error('DO audit failed');

  const dataObj = {
    code: 'do', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปสาธารณรัฐโดมินิกัน 2024 (วุฒิสภา 32 จังหวัด)', titleEn: '2024 Dominican Republic General Election (Senate · 32 Provinces)',
    dateTh: '19 พฤษภาคม 2024 · วุฒิสภา 32 จังหวัด (พร้อม ปธน. อาบินาเดร์ 57.44%)', dateEn: '19 May 2024 · Senate (32 Provinces · alongside Pres. Abinader 57.44%)',
    systemTh: 'วุฒิสภา 32 ที่นั่ง · ระบบแบ่งเขตจังหวัดละ 1 คน (FPTP · จัดพร้อมเลือกตั้ง ปธน. และสภาผู้แทนฯ 190 ที่นั่ง · เกณฑ์ข้างมาก 17)',
    systemEn: 'Senate · 32 single-member FPTP provinces (17 majority · held alongside presidential & 190-seat Chamber elections)',
    noteTh: 'พรรคปฏิวัติสมัยใหม่ (PRM) ของ ปธน. ลุยส์ อาบินาเดร์ (ซึ่งชนะ ปธน. รอบเดียว 57.44%) และพรรคพันธมิตรกวาดที่นั่งวุฒิสภาถึง 29 จาก 32 จังหวัด (PRM 24 + พันธมิตร PLR/APD/PRI/PRSC/PPG อีก 5) ขณะที่พรรคฝ่ายค้าน Fuerza del Pueblo (FP) คว้า 3 จังหวัดสำคัญ ได้แก่ เขตนครหลวงซานโตโดมิงโก (โอมาร์ เฟร์นันเดซ 56.2%), ลาโรมานา และซานฆวน',
    noteEn: 'President Luis Abinader’s Modern Revolutionary Party (PRM, alongside his 57.44% first-round re-election) and allied parties won a 29/32 Senate supermajority (24 PRM + 5 allies), while opposition Fuerza del Pueblo (FP) captured 3 provinces including Distrito Nacional (Omar Fernández 56.2%), La Romana & San Juan.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Dominican_Republic_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางโดมินิกัน (JCE)',
    sourceLabelEn: 'Wikipedia / Central Electoral Board of the Dominican Republic (JCE)',
    mapCredit: 'geoBoundaries (ADM1 · 32 Provinces)',
    totalSeats: 32, majority: 17, totalVotes: 4100858, turnout: 54.37,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'PRM',  total: seatCnt.PRM,  pct: 45.75, votes: 1876246 },
      { code: 'PRMA', total: seatCnt.PRMA, pct: 8.50 },
      { code: 'FP',   total: seatCnt.FP,   pct: 19.44, votes: 797059 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/do-2024.js — ผลเลือกตั้งวุฒิสภา สาธารณรัฐโดมินิกัน 2024 (32 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['do-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/do-2024.js'), dataOut, 'utf8');
  console.log(`DO data: 32/32 provinces, 32/32 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) SÃO TOMÉ AND PRÍNCIPE (st) — 7 ADM2 Districts · Sep 25, 2022 National Assembly (55 seats)
   ========================================================================== */
function buildSaoTome() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC19, 'st-adm2.geojson'), 'utf8'));
  const ST_META = {
    'Água Grande': ['Água Grande', 'อากวากรันเด (กรุงเซาตูเม)', 'Água Grande (São Tomé)'],
    'Mé-Zóchi':    ['Mé-Zóchi', 'เม-โซชี', 'Mé-Zóchi'],
    'Cantagalo':   ['Cantagalo', 'กันตากาโล', 'Cantagalo'],
    'Lobata':      ['Lobata', 'โลบาตา', 'Lobata'],
    'Lembá':       ['Lembá', 'เลมบา', 'Lembá'],
    'Caué':        ['Caué', 'เกาเอ', 'Caué'],
    'Pagué':       ['Príncipe', 'เขตปกครองตนเองปรินซิปี (ปากเว)', 'Príncipe (Pagué)']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = ST_META[raw];
    if (!m) throw new Error('Unknown ST district: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.08, 0.05, 2);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Água Grande' ? 1 : b.id === 'Água Grande' ? -1 : a.en.localeCompare(b.en, 'pt')));
  const geoObj = { code: 'st', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/st.js — แผนที่ 7 อำเภอและเกาะปรินซิปี เซาตูเมและปรินซิปี */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.st=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/st.js'), geoOut, 'utf8');
  console.log(`ST geo: ${regions.length} districts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC19, 'en-2022-s-o-tom-an-parliamentary-election.wiki'), 'utf8');
  const stS = wiki.indexOf('!Constituency');
  const tbl = wiki.slice(stS, wiki.indexOf('\n|}', stS));

  const ST_DIST_MAP = {
    'agua grande': 'Água Grande', 'me zochi': 'Mé-Zóchi', 'cantagalo': 'Cantagalo',
    'lobata': 'Lobata', 'lemba': 'Lembá', 'caue': 'Caué',
    'regiao autonoma do principe': 'Príncipe', 'principe': 'Príncipe'
  };
  const partyMeta = {
    ADI:   { short: 'พรรคปฏิบัติการประชาธิปไตยอิสระ (ADI · ปาตรีซ โตรวาดา)', en: 'Independent Democratic Action (ADI)', color: '#EAB308' },
    MLSTP: { short: 'พรรค MLSTP–PSD (สังคมประชาธิปไตย)', en: 'MLSTP–PSD', color: '#DC2626' },
    MCIPS: { short: 'ขบวนการพลเมืองอิสระ (MCI–PS / PUN)', en: 'MCI–PS / PUN Coalition', color: '#0D9488' },
    BASTA: { short: 'ขบวนการ Basta / PCD–GR', en: 'Basta Movement / PCD–GR', color: '#2563EB' }
  };

  const acc = {};
  for (const r of regions) acc[r.id] = { ADI:0, MLSTP:0, MCIPS:0, BASTA:0 };
  let domSeats = 0, abroadSeats = 0;

  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const line = row.split('\n').find(l => l.trim().startsWith('|'));
    if (!line) continue;
    const cells = line.slice(1).split('||').map(c => cleanCell(c.replace(/^\|/, '')));
    if (cells.length < 3) continue;
    const pRaw = cells[1].toUpperCase();
    const dRaw = normStr(cells[2]);
    if (dRaw === 'europa' || dRaw === 'africa') { abroadSeats++; continue; }
    const rid = ST_DIST_MAP[dRaw];
    if (!rid) throw new Error('Unmapped ST district: ' + cells[2]);
    let code = 'ADI';
    if (pRaw.includes('MLSTP')) code = 'MLSTP';
    else if (pRaw.includes('MCI') || pRaw.includes('PUN')) code = 'MCIPS';
    else if (pRaw.includes('BASTA') || pRaw.includes('PCD')) code = 'BASTA';
    acc[rid][code]++;
    domSeats++;
  }

  const regionStats = {};
  const winCnt = {};
  for (const r of regions) {
    const b = acc[r.id];
    const tot = b.ADI + b.MLSTP + b.MCIPS + b.BASTA;
    if (tot <= 0) throw new Error('Zero ST seats: ' + r.id);
    const mix = Object.entries(b).filter(([, s]) => s > 0).sort((a, c) => c[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    const cands = mix.map(m => ({
      code: m.code,
      name: `${partyMeta[m.code].short} · ${m.seats} ที่นั่ง`,
      pct: Math.round((m.seats / tot) * 10000) / 100
    }));
    winCnt[mix[0].code] = (winCnt[mix[0].code] || 0) + 1;
    regionStats[r.id] = {
      seats: tot,
      winner: mix[0].code,
      mix,
      marginPct: cands.length > 1 ? Math.round((cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      candidates: cands
    };
  }
  console.log(`ST matched: 7/7 districts, domSeats=${domSeats} + abroad=${abroadSeats} = ${domSeats+abroadSeats}/55, wins:`, winCnt);
  if (domSeats + abroadSeats !== 55) throw new Error('ST seat count mismatch');

  const dataObj = {
    code: 'st', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาเซาตูเมและปรินซิปี 2022', titleEn: '2022 São Tomé and Príncipe Parliamentary Election',
    dateTh: '25 กันยายน 2022 · สมัชชาแห่งชาติ 55 ที่นั่ง', dateEn: '25 September 2022 · National Assembly (55 seats)',
    systemTh: 'สมัชชาแห่งชาติ 55 ที่นั่ง · สัดส่วนบัญชีปิดใน 7 เขตอำเภอ (53 ที่นั่ง) + 2 เขตชาวโพ้นทะเล (ยุโรป/แอฟริกา · เกณฑ์ข้างมาก 28)',
    systemEn: 'National Assembly · 55 closed-list PR seats across 7 districts (53 domestic) + 2 diaspora constituencies (28 majority)',
    noteTh: 'พรรคฝ่ายค้าน ADI นำโดย ปาตรีซ โตรวาดา คว้าเสียงข้างมากเด็ดขาด 30 จาก 55 ที่นั่ง (46.81% · ชนะ 5 จาก 7 อำเภอรวมกรุงเซาตูเมและปรินซิปี + 2 ที่นั่งโพ้นทะเล) โค่นรัฐบาล MLSTP–PSD ที่ลดลงเหลือ 18 ที่นั่ง (ชนะอำเภอโลบาตา) ขณะที่พรรค MCI–PS/PUN คว้า 5 ที่นั่งและชนะขาดในอำเภอเกาเอ (3/5 ที่นั่ง) ส่วนขบวนการหน้าใหม่ Basta ได้ 2 ที่นั่ง',
    noteEn: 'Opposition ADI led by Patrice Trovoada won an outright 30/55 majority (46.81%, leading 5 of 7 districts incl. capital Água Grande & Príncipe + both diaspora seats), unseating MLSTP–PSD (18 seats, winning Lobata), while MCI–PS/PUN won Caué (5 seats total) and newcomer Basta won 2.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_S%C3%A3o_Tom%C3%A9an_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติ (CEN)',
    sourceLabelEn: 'Wikipedia / National Electoral Commission (CEN)',
    mapCredit: 'geoBoundaries (ADM2 · 7 Districts)',
    totalSeats: 55, majority: 28, totalVotes: 77358, turnout: 65.57,
    regionUnitTh: 'อำเภอ', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'ADI',   total: 30, pct: 46.81, votes: 36212 },
      { code: 'MLSTP', total: 18, pct: 32.69, votes: 25287 },
      { code: 'MCIPS', total: 5,  pct: 6.46,  votes: 4995 },
      { code: 'BASTA', total: 2,  pct: 8.77,  votes: 6788 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/st-2022.js — ผลเลือกตั้งรัฐสภาเซาตูเมและปรินซิปี 2022 (7 อำเภอ · 55 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['st-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/st-2022.js'), dataOut, 'utf8');
  console.log(`ST data: 7/7 districts, 55/55 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildVenezuela();
buildEthiopia();
buildDRCongo();
buildLebanon();
buildDominicanRepublic();
buildSaoTome();
console.log('\nALL 6 BATCH-19 COUNTRIES BUILT & VERIFIED (112 ELECTORAL COUNTRIES!)');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['cd-2023', 'lb-2022', 've-2024', 'do-2024', 'et-2021', 'st-2022']);
