/* ============================================================================
   election/world/build-batch13.js
   สร้างชุดแผนที่รายภูมิภาค/จังหวัด + ผลเลือกตั้งล่าสุด Batch 13 (6 ประเทศ -> รวมเป็น 76 ประเทศ!):
   - มอลโดวา (md)   : 37 เขตบริหาร + รัฐสภา ก.ย. 2025 (101 ที่นั่ง · PAS 55)
   - กัวเตมาลา (gt)  : 22 จังหวัด + ปธน. รอบ 2 ส.ค. 2023 (อาเรบาโล 60.91% vs ตอร์เรส 39.09%)
   - ภูฏาน (bt)      : 20 มณฑล (จาก 47 เขต) + สภาผู้แทนฯ ม.ค. 2024 (47 ที่นั่ง · PDP 30 vs BTP 17)
   - มัลดีฟส์ (mv)   : 21 อะทอลล์/เมือง + ปธน. รอบ 2 ก.ย. 2023 (มุยซู 54.04% vs โซลิห์ 45.96%)
   - เซเนกัล (sn)    : 14 แคว้น (จาก 46 จังหวัด) + สมัชชาแห่งชาติ พ.ย. 2024 (165 ที่นั่ง · PASTEF 130)
   - วานูอาตู (vu)   : 6 จังหวัด (จาก 18 เขต) + รัฐสภา ม.ค. 2025 (52 ที่นั่ง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC13 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch13';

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
    .replace(/[ȘŞșş]/g, 's').replace(/[ȚŢțţ]/g, 't').replace(/[ĂăÂâ]/g, 'a').replace(/[Îî]/g, 'i')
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
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort|valign)/i.test(s.slice(0, barIdx).trim())) {
    s = s.slice(barIdx + 1);
  }
  return s
    .replace(/\{\{porcentaje\|([^|{}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{flagicon[^}]*\}\}/gi, '')
    .replace(/\{\{nowrap\|([^{}]+)\}\}/gi, '$1')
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
   1) MOLDOVA (md) — 37 Administrative-Territorial Units · Sept 28, 2025 (101 seats)
   ========================================================================== */
function buildMoldova() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'md-adm1.geojson'), 'utf8'));
  const MD_TH = {
    'Chisinau': 'คีชีเนา (เมืองหลวง)', 'Balti': 'บัลต์ซี', 'Gagauzia': 'กากาอูเซีย (เขตปกครองตนเอง)',
    'Transnistria': 'ฝั่งซ้ายแม่น้ำนีสเตอร์ (ทรานส์นีสเตรีย)', 'Bender': 'เบนเดอร์ (ฝั่งซ้ายนีสเตอร์)',
    'Anenii Noi': 'อาเนนี นอย', 'Basarabeasca': 'บาซาราเบอัสกา', 'Briceni': 'บริเชนี', 'Cahul': 'กาฮุล',
    'Calarasi': 'กาลาช', 'Cantemir': 'กันเตมีร์', 'Causeni': 'เกิวเชนี', 'Cimislia': 'ชิมิชเลีย',
    'Criuleni': 'กริอูเลนี', 'Donduseni': 'ดอนดูเชนี', 'Drochia': 'โดรเคีย', 'Dubasari': 'ดูบาซาร์',
    'Edinet': 'เอดิเนตส์', 'Falesti': 'ฟาเลชตี', 'Floresti': 'ฟลอเรชตี', 'Glodeni': 'โกลเดนี',
    'Hincesti': 'ฮินเชชตี', 'Ialoveni': 'ยาโลเวนี', 'Leova': 'เลโอวา', 'Nisporeni': 'นิสปอเรนี',
    'Ocnita': 'ออกนิตซา', 'Orhei': 'ออร์เฮย์', 'Rezina': 'เรซีนา', 'RIscani': 'ริชกานี',
    'SIngerei': 'ซินเจเรย์', 'Soldanesti': 'ชอลดาเนชตี', 'Soroca': 'โซโรกา', 'Stefan Voda': 'ชเตฟาน โวดา',
    'Straseni': 'สตราเชนี', 'Taraclia': 'ตาราเกลีย', 'Telenesti': 'เตเลเนชตี', 'Ungheni': 'อุงเกนี'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = raw === 'RIscani' ? 'Rîșcani' : raw === 'SIngerei' ? 'Sîngerei' : raw;
    const g = buildPolysToPath(f.geometry, 0.8, 3, 0);
    regions.push({ id: raw, en, th: MD_TH[raw] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { Chisinau: 3, Balti: 2, Bender: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'ro'));
  const geoObj = { code: 'md', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/md.js — แผนที่ 37 เขตบริหาร มอลโดวา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.md=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/md.js'), geoOut, 'utf8');
  console.log(`MD geo: ${regions.length} units, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'md-2025.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by administrative-territorial units===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) {
    byNorm[normStr(r.id)] = r.id;
    byNorm[normStr(r.en)] = r.id;
  }
  byNorm['chisinau municipality'] = 'Chisinau';
  byNorm['balti municipality'] = 'Balti';
  byNorm['uta gagauzia'] = 'Gagauzia';
  byNorm['hancesti'] = 'Hincesti';
  byNorm['sangerei'] = 'SIngerei';
  byNorm['rascani'] = 'RIscani';

  const partyMeta = {
    PAS:  { short: 'พรรค PAS (โปร-อียู · มายา ซานดู)', en: 'Party of Action and Solidarity (PAS)', color: '#EAB308' },
    BEP:  { short: 'กลุ่มรักชาติ BEP (โดโดน)', en: 'Patriotic Electoral Bloc (BEP)', color: '#DC2626' },
    BA:   { short: 'กลุ่มทางเลือก BA (เชบาน)', en: 'Alternative Bloc (BA)', color: '#2563EB' },
    PN:   { short: 'พรรค Our Party (PN)', en: 'Our Party (PN)', color: '#0EA5E9' },
    PPDA: { short: 'พรรค PPDA (Democracy at Home)', en: 'Democracy at Home Party (PPDA)', color: '#7C3AED' },
    OTH:  { short: 'พรรคอื่นๆ', en: 'Others', color: '#64748B' }
  };
  const MD_COLS = ['PAS', 'BEP', 'BA', 'PN', 'PPDA', 'OTH'];

  const regionStats = {};
  let leftBankStats = null;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 9) continue;
    const rawName = cleanCell(lines[0].slice(1));
    if (rawName.includes('↳') || /diaspora|total/i.test(rawName)) continue;
    const nm = normStr(rawName);
    const votes = parseIntSafe(cleanCell(lines[1].slice(1)));
    const cands = MD_COLS.map((code, i) => ({
      code,
      name: partyMeta[code].short,
      pct: parseFloatSafe(cleanCell(lines[3 + i].slice(1)))
    })).sort((a, b) => b.pct - a.pct);
    const stat = {
      winner: cands[0].code,
      totalVotes: votes,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
    if (/left bank/i.test(rawName)) { leftBankStats = stat; continue; }
    const rid = byNorm[nm];
    if (rid) regionStats[rid] = stat;
  }
  if (leftBankStats) {
    const { totalVotes: lbVotes, ...lbNoVotes } = leftBankStats;
    regionStats.Transnistria = {
      ...leftBankStats,
      noteTh: `หน่วยเลือกตั้งสำหรับพลเมืองฝั่งซ้ายแม่น้ำนีสเตอร์ (${lbVotes.toLocaleString('en-US')} เสียงดี)`,
      noteEn: `Polling stations for Left Bank of the Dniester (Transnistria) voters (${lbVotes.toLocaleString('en-US')} valid votes)`
    };
    regionStats.Bender = {
      ...lbNoVotes,
      noteTh: `ใช้ผลรวมจากหน่วยเลือกตั้งฝั่งซ้ายแม่น้ำนีสเตอร์ (รวมกับทรานส์นีสเตรีย ${lbVotes.toLocaleString('en-US')} เสียงดี)`,
      noteEn: `Shared result from Left Bank of the Dniester polling stations (${lbVotes.toLocaleString('en-US')} valid votes combined with Transnistria)`
    };
  }
  const missingMD = regions.filter(r => !regionStats[r.id]).map(r => r.id);
  const winCount = {};
  for (const r of Object.values(regionStats)) winCount[r.winner] = (winCount[r.winner] || 0) + 1;
  console.log(`MD matched: ${Object.keys(regionStats).length}/37, winCount:`, winCount, 'missing:', missingMD);
  if (missingMD.length) throw new Error('Missing MD units: ' + missingMD.join(', '));

  const dataObj = {
    code: 'md', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภามอลโดวา 2025', titleEn: '2025 Moldovan Parliamentary Election',
    dateTh: '28 กันยายน 2025 · รัฐสภา 101 ที่นั่ง', dateEn: '28 September 2025 · Parliament of Moldova (101 seats)',
    systemTh: 'รัฐสภา 101 ที่นั่ง · สัดส่วนเขตเดียวทั้งประเทศ (เกณฑ์พรรค 5% · พันธมิตร 7% · เกณฑ์ข้างมาก 51)',
    systemEn: 'Parliament · 101 nationwide PR seats (5% party / 7% bloc threshold · 51 majority)',
    noteTh: `พรรค PAS สายโปร-สหภาพยุโรปของ ปธน. มายา ซานดู รักษาเสียงข้างมากเด็ดขาดต่ออีกสมัยด้วย 55/101 ที่นั่ง (50.20% · ชนะ ${winCount.PAS || 0} เขต รวมเมืองหลวงคีชีเนา 52.7% และเสียงชาวมอลโดวาโพ้นทะเล 78.6%) ขณะที่กลุ่มรักชาติ BEP สายโปร-รัสเซียได้ 26 ที่นั่ง (ชนะ ${winCount.BEP || 0} เขตทางเหนือ กากาอูเซีย 82.4% และตาราเกลีย)`,
    noteEn: `President Maia Sandu's pro-EU PAS retained an outright majority with 55/101 seats (50.20%, winning ${winCount.PAS || 0} districts incl. Chișinău and 78.6% of diaspora votes), while pro-Russian Patriotic Bloc (BEP) took 26 seats (${winCount.BEP || 0} districts incl. Gagauzia).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Moldovan_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางมอลโดวา (CEC)',
    sourceLabelEn: 'Wikipedia / Central Electoral Commission of Moldova (CEC)',
    mapCredit: 'geoBoundaries (ADM1 · 37 Territorial Units)',
    totalSeats: 101, majority: 51, turnout: 52.21,
    regionUnitTh: 'เขตบริหาร', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'PAS',  total: 55, pct: 50.20, votes: 792557 },
      { code: 'BEP',  total: 26, pct: 24.20, votes: 381984 },
      { code: 'BA',   total: 8,  pct: 7.96,  votes: 125706 },
      { code: 'PN',   total: 6,  pct: 6.20,  votes: 97852 },
      { code: 'PPDA', total: 6,  pct: 5.62,  votes: 88679 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/md-2025.js — ผลเลือกตั้งรัฐสภามอลโดวา 2025 (37 เขต · 101 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['md-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/md-2025.js'), dataOut, 'utf8');
  console.log(`MD data: 37/37 units, 101/101 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) GUATEMALA (gt) — 22 Departments · Aug 20, 2023 Presidential Runoff
   ========================================================================== */
function buildGuatemala() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'gt-adm1.geojson'), 'utf8'));
  const GT_TH = {
    'Guatemala': 'กัวเตมาลา (รวมกรุงกัวเตมาลาซิตี)', 'Sacatepéquez': 'ซากาเตเปเกซ', 'Chimaltenango': 'ชิมาลเตนังโก',
    'El Progreso': 'เอลโปรเกรโซ', 'Escuintla': 'เอสกวินตลา', 'Santa Rosa': 'ซานตาโรซา',
    'Sololá': 'โซโลลา', 'Totonicapán': 'โตโตนิกาปัน', 'Quetzaltenango': 'เกตซัลเตนังโก',
    'Suchitepéquez': 'ซูชิเตเปเกซ', 'Retalhuleu': 'เรตาลูเลว', 'San Marcos': 'ซานมาร์โกส',
    'Huehuetenango': 'เวเวเตนังโก', 'Quiché': 'กิเช', 'Baja Verapaz': 'บาคาเบราปาซ',
    'Alta Verapaz': 'อัลตาเบราปาซ', 'Petén': 'เปเตน', 'Izabal': 'อิซาบัล',
    'Zacapa': 'ซากาปา', 'Chiquimula': 'ชิกิมูลา', 'Jalapa': 'คาลาปา', 'Jutiapa': 'คูติอาปา'
  };
  const CODE_TO_DEPT = {
    DC: 'Guatemala', GU: 'Guatemala', SA: 'Sacatepéquez', CM: 'Chimaltenango', PR: 'El Progreso',
    ES: 'Escuintla', SR: 'Santa Rosa', SO: 'Sololá', TO: 'Totonicapán', QZ: 'Quetzaltenango',
    SU: 'Suchitepéquez', RE: 'Retalhuleu', SM: 'San Marcos', HU: 'Huehuetenango', QC: 'Quiché',
    BV: 'Baja Verapaz', AV: 'Alta Verapaz', PE: 'Petén', IZ: 'Izabal', ZA: 'Zacapa',
    CQ: 'Chiquimula', JA: 'Jalapa', JU: 'Jutiapa'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 1.0, 4, 0);
    regions.push({ id: en, en, th: GT_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'gt', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/gt.js — แผนที่ 22 จังหวัด กัวเตมาลา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.gt=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/gt.js'), geoOut, 'utf8');
  console.log(`GT geo: ${regions.length} depts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'gt-2023.wiki'), 'utf8');
  const svSec = wiki.slice(wiki.indexOf('=== Segunda Vuelta ==='));
  const acc = {};
  for (const r of regions) acc[r.id] = { SEM: 0, UNE: 0 };

  // Parse every wikitable after the national summary in Segunda Vuelta
  const tables = [...svSec.matchAll(/\{\|[\s\S]*?\n\|\}/g)].map(m => m[0]);
  for (const tbl of tables) {
    const rows = tbl.split(/\n\|-/);
    const hdrRow = rows.find(r => /\{\{GTM\||Distrito Central/.test(r));
    if (!hdrRow) continue;
    const cols = [];
    for (const m of hdrRow.matchAll(/Distrito Central|\{\{GTM\|([A-Z]{2})\}\}|Extranjero/g)) {
      if (m[0] === 'Distrito Central') cols.push('Guatemala');
      else if (m[1]) cols.push(CODE_TO_DEPT[m[1]] || null);
      else cols.push(null);
    }
    const areRow = rows.find(r => /Bernardo Arévalo/i.test(r));
    const torRow = rows.find(r => /Sandra Torres/i.test(r));
    if (!areRow || !torRow) continue;
    const extractVotes = row => {
      const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
      // First 3 lines are color, logo, name; then pairs of (votes, porcentaje)
      const dataLines = lines.slice(3);
      const out = [];
      for (let i = 0; i < cols.length; i++) out.push(parseIntSafe(cleanCell((dataLines[i * 2] || '').slice(1))));
      return out;
    };
    const aVotes = extractVotes(areRow);
    const tVotes = extractVotes(torRow);
    for (let i = 0; i < cols.length; i++) {
      if (!cols[i]) continue;
      acc[cols[i]].SEM += aVotes[i];
      acc[cols[i]].UNE += tVotes[i];
    }
  }

  const partyMeta = {
    SEM: { short: 'แบร์นาร์โด อาเรบาโล (Semilla)', en: 'Bernardo Arévalo (Semilla)', color: '#EAB308' },
    UNE: { short: 'ซานดรา ตอร์เรส (UNE)', en: 'Sandra Torres (UNE)', color: '#16A34A' }
  };
  const regionStats = {};
  const winCount = {};
  let sumA = 0, sumT = 0;
  for (const r of regions) {
    const aV = acc[r.id].SEM, tV = acc[r.id].UNE;
    const tot = aV + tV;
    if (tot <= 0) throw new Error('Missing GT runoff votes for: ' + r.id);
    sumA += aV; sumT += tV;
    const aP = Math.round((aV / tot) * 10000) / 100;
    const tP = Math.round((100 - aP) * 100) / 100;
    const cands = [
      { code: 'SEM', name: partyMeta.SEM.short, votes: aV, pct: aP },
      { code: 'UNE', name: partyMeta.UNE.short, votes: tV, pct: tP }
    ].sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  console.log(`GT matched: 22/22, domestic Arévalo:${sumA} Torres:${sumT}, winCount:`, winCount);

  const dataObj = {
    code: 'gt', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีกัวเตมาลา 2023 (รอบ 2)', titleEn: '2023 Guatemalan Presidential Election (Runoff)',
    dateTh: '20 สิงหาคม 2023 · รอบชี้ขาด 22 จังหวัด', dateEn: '20 August 2023 · Presidential Runoff (22 Departments)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระเดียว 4 ปี · นับร้อยละจากบัตรดีรอบ 2)',
    systemEn: 'Direct two-round presidential election (single 4-year term · valid-vote shares)',
    noteTh: `แบร์นาร์โด อาเรบาโล จากขบวนการเซมิยา (Movimiento Semilla) สายปฏิรูปต้านคอร์รัปชัน สร้างปรากฏการณ์พลิกความคาดหมายชนะ ซานดรา ตอร์เรส (UNE) ขาดลอย 60.91% ต่อ 39.09% (2.44 ล้านเสียง · ครองถึง ${winCount.SEM || 0} จาก 22 จังหวัด รวมเมืองหลวงกัวเตมาลาซิตี 79.6% ขณะที่ตอร์เรสชนะ ${winCount.UNE || 0} จังหวัดทางเหนือ-ตะวันออก)`,
    noteEn: `Anti-corruption reformer Bernardo Arévalo (Movimiento Semilla) won a landslide runoff victory over Sandra Torres (UNE), 60.91% to 39.09% (${winCount.SEM || 0} vs ${winCount.UNE || 0} departments).`,
    sourceUrl: 'https://es.wikipedia.org/wiki/Elecciones_generales_de_Guatemala_de_2023',
    sourceLabelTh: 'วิกิพีเดีย / ศาลเลือกตั้งสูงสุดกัวเตมาลา (TSE)',
    sourceLabelEn: 'Wikipedia / Supreme Electoral Tribunal of Guatemala (TSE)',
    mapCredit: 'geoBoundaries (ADM1 · 22 Departments)',
    turnout: 44.98,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    partyMeta,
    standings: [
      { code: 'SEM', pct: 60.91, votes: 2442718 },
      { code: 'UNE', pct: 39.09, votes: 1567664 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/gt-2023.js — ผลเลือกตั้ง ปธน. กัวเตมาลา 2023 รอบ 2 (22 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['gt-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/gt-2023.js'), dataOut, 'utf8');
  console.log(`GT data: 22/22 depts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) BHUTAN (bt) — 20 Dzongkhags (from 47 constituencies) · Jan 9, 2024 (47 seats)
   ========================================================================== */
function buildBhutan() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'bt-adm1.geojson'), 'utf8'));
  const BT_TH = {
    'Bumthang': 'บุมทัง', 'Chukha': 'ชูคา', 'Dagana': 'ดากานา', 'Gasa': 'กาสา',
    'Haa': 'ฮา', 'Lhuntse': 'ลุนเซ', 'Mongar': 'มอนการ์', 'Paro': 'พาโร',
    'Pemagatshel': 'เปมากัตเชล', 'Punakha': 'ปูนาคา', 'Samdrup Jongkhar': 'ซัมดรุบจงคาร์',
    'Samtse': 'ซัมเซ', 'Sarpang': 'ซาร์ปัง', 'Thimpu': 'ทิมพู (เมืองหลวง)',
    'Trashigang': 'ทราชิกัง', 'Trashiyangtse': 'ทราชิยังเซ', 'Trongsa': 'ตรองซา',
    'Tsirang': 'ซีรัง', 'Wangdue Phodrang': 'วังดีโพดรัง', 'Zhemgang': 'เชมกัง'
  };
  const CONST_TO_DZ = {
    'Chokhor-Tang': 'Bumthang', 'Chumey-Ura': 'Bumthang',
    'Bongo-Chapcha': 'Chukha', 'Phuentsholing': 'Chukha',
    'Drujegang-Tseza': 'Dagana', 'Lhamoidzingkha-Tashiding': 'Dagana',
    'Khamaed-Lunana': 'Gasa', 'Khatoe-Laya': 'Gasa',
    'Bji-Katsho-Eusu': 'Haa', 'Somgbaykha': 'Haa',
    'Gangzur-Minjey': 'Lhuntse', 'Menbi-Tsenkhar': 'Lhuntse',
    'Drametse-Ngatshang': 'Mongar', 'Kengkhar-Weringla': 'Mongar', 'Mongar': 'Mongar',
    'Dogar-Shaba': 'Paro', 'Lamgong-Wangchang': 'Paro',
    'Khar-Yurung': 'Pemagatshel', 'Nanong-Shumar': 'Pemagatshel', 'Nganglam': 'Pemagatshel',
    'Kabji-Talo': 'Punakha', 'Lingmukha-Toewang': 'Punakha',
    'Dewathang-Gomdar': 'Samdrup Jongkhar', 'Jomotshangkha-Martshala': 'Samdrup Jongkhar',
    'Dopchuchen-Tading': 'Samtse', 'Phuentshopelri-Samtse': 'Samtse', 'Tashicholing': 'Samtse', 'Ugyentse-Yoeseltse': 'Samtse',
    'Gelephu': 'Sarpang', 'Shompangkha': 'Sarpang',
    'North Thimphu': 'Thimpu', 'South Thimphu': 'Thimpu',
    'Bartsham-Shongphu': 'Trashigang', 'Kanglung-Samkhar-Udzorong': 'Trashigang', 'Radhi-Sakten': 'Trashigang', 'Thrimshing': 'Trashigang', 'Wamrong': 'Trashigang',
    'Bumdeling-Jamkhar': 'Trashiyangtse', 'Khamdang-Ramjar': 'Trashiyangtse',
    'Dragteng-Langthel': 'Trongsa', 'Nubi-Tangsibji': 'Trongsa',
    'Kilkhorthang-Mendrelgang': 'Tsirang', 'Sergithang-Tsirang Toed': 'Tsirang',
    'Athang-Thedtsho': 'Wangdue Phodrang', 'Nisho-Sephu': 'Wangdue Phodrang',
    'Bardo-Trong': 'Zhemgang', 'Panbang': 'Zhemgang'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = raw === 'Thimpu' ? 'Thimphu' : raw;
    const g = buildPolysToPath(f.geometry, 0.9, 3, 0);
    regions.push({ id: raw, en, th: BT_TH[raw] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'bt', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/bt.js — แผนที่ 20 มณฑล (ซองคา) ภูฏาน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.bt=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/bt.js'), geoOut, 'utf8');
  console.log(`BT geo: ${regions.length} dzongkhags, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'bt-2024.wiki'), 'utf8');
  const r2Start = wiki.indexOf('===By constituency – second round===');
  const tbl = wiki.slice(wiki.indexOf('{|', r2Start), wiki.indexOf('\n|}', r2Start));

  const perDz = {};
  for (const r of regions) perDz[r.id] = { seats: { PDP: 0, BTP: 0 }, votes: { PDP: 0, BTP: 0 } };

  let curDz = null, curBest = null, parsedConst = 0;
  const flushBT = () => {
    if (curDz && curBest) { perDz[curDz].seats[curBest.code]++; parsedConst++; }
    curDz = null; curBest = null;
  };
  for (const block of tbl.split(/\n\|-/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length) continue;
    let pLine, vLine;
    if (/rowspan="2"/.test(lines[0])) {
      flushBT();
      const cname = cleanCell(lines[0].slice(1));
      curDz = CONST_TO_DZ[cname];
      if (!curDz) throw new Error('Unmapped BT constituency: ' + cname);
      pLine = lines[3]; vLine = lines[5];
    } else if (curDz && lines.length >= 4) {
      pLine = lines[1]; vLine = lines[3];
    } else continue;
    const pTxt = cleanCell(pLine.slice(1));
    const votes = parseIntSafe(cleanCell(vLine.slice(1)));
    const code = /People's Democratic Party/i.test(pTxt) ? 'PDP' : 'BTP';
    perDz[curDz].votes[code] += votes;
    if (!curBest || votes > curBest.votes) curBest = { code, votes };
  }
  flushBT();
  const sPDP = Object.values(perDz).reduce((s, x) => s + x.seats.PDP, 0);
  const sBTP = Object.values(perDz).reduce((s, x) => s + x.seats.BTP, 0);
  console.log(`BT parsed: ${parsedConst}/47 (PDP ${sPDP}, BTP ${sBTP})`);
  if (parsedConst !== 47 || sPDP !== 30 || sBTP !== 17) throw new Error(`BT mismatch: ${parsedConst} PDP=${sPDP} BTP=${sBTP}`);

  const partyMeta = {
    PDP: { short: 'พรรคประชาธิปไตยประชาชน (PDP · เชอริง ตอบเกย์)', en: "People's Democratic Party (PDP)", color: '#2563EB' },
    BTP: { short: 'พรรคภูฏานเทนเดรล (BTP · เปมา เชวัง)', en: 'Bhutan Tendrel Party (BTP)', color: '#DC2626' }
  };
  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const d = perDz[r.id];
    const totV = d.votes.PDP + d.votes.BTP;
    const totS = d.seats.PDP + d.seats.BTP;
    const entries = ['PDP', 'BTP'].map(code => ({
      code, votes: d.votes[code], pct: Math.round((d.votes[code] / totV) * 10000) / 100, seats: d.seats[code]
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    const topNamed = entries.find(x => x.code !== 'OTH') || entries[0];
    winCount[topNamed.code] = (winCount[topNamed.code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner: topNamed.code,
      totalVotes: totV,
      mix,
      marginPct: Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log('BT dzongkhag winners (20):', winCount);

  const dataObj = {
    code: 'bt', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาผู้แทนราษฎรภูฏาน 2024 (รอบชิง)', titleEn: '2023–24 Bhutanese National Assembly Election',
    dateTh: '9 มกราคม 2024 · สภาผู้แทนฯ 47 ที่นั่ง', dateEn: '9 January 2024 · National Assembly (47 seats)',
    systemTh: 'สภาผู้แทนฯ 47 ที่นั่ง · ระบบ 2 รอบ (รอบแรกคัด 2 พรรคเข้าชิง · รอบสองแบ่งเขต FPTP 47 เขตใน 20 มณฑล · เกณฑ์ข้างมาก 24)',
    systemEn: 'National Assembly · Two-round system (top 2 parties contest 47 FPTP constituencies across 20 dzongkhags · 24 majority)',
    noteTh: `พรรคประชาธิปไตยประชาชน (PDP) ของอดีตนายกฯ เชอริง ตอบเกย์ กลับมาชนะเลือกตั้งคว้าเสียงข้างมาก 30/47 ที่นั่ง (54.98% · ครอง ${winCount.PDP || 0} มณฑลทั่วภาคตะวันตก-ใต้-กลางรวมเมืองหลวงทิมพู) ขณะที่พรรคน้องใหม่ Bhutan Tendrel Party (BTP) กวาดภาคตะวันออกได้ 17 ที่นั่ง (ครอง ${winCount.BTP || 0} มณฑล)`,
    noteEn: `Former PM Tshering Tobgay's PDP returned to power with 30/47 seats (54.98%, winning ${winCount.PDP || 0} western/central/southern dzongkhags), while newcomer BTP won 17 seats (${winCount.BTP || 0} eastern dzongkhags).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2023%E2%80%9324_Bhutanese_National_Assembly_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งภูฏาน (ECB)',
    sourceLabelEn: 'Wikipedia / Election Commission of Bhutan (ECB)',
    mapCredit: 'geoBoundaries (ADM1 · 20 Dzongkhags aggregated from 47 Constituencies)',
    totalSeats: 47, majority: 24, turnout: 65.60,
    regionUnitTh: 'มณฑล (ซองคา)', regionUnitEn: 'Dzongkhags',
    partyMeta,
    standings: [
      { code: 'PDP', total: 30, pct: 54.98, votes: 179652 },
      { code: 'BTP', total: 17, pct: 45.02, votes: 147123 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/bt-2024.js — ผลเลือกตั้งสภาผู้แทนฯ ภูฏาน 2024 (20 มณฑล · 47 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['bt-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/bt-2024.js'), dataOut, 'utf8');
  console.log(`BT data: 20/20 dzongkhags, 47/47 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) MALDIVES (mv) — 21 Atolls/Cities · Sept 30, 2023 Presidential Runoff
   ========================================================================== */
function buildMaldives() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'mv-adm1.geojson'), 'utf8'));
  const MV_META = {
    'Haa Alif':     ['HA',  'ฮาอาลีฟ (HA)', 'Haa Alif Atoll'],
    'Haa Dhaalu':   ['HDh', 'ฮาดาลู (HDh)', 'Haa Dhaalu Atoll'],
    'Shaviyani':    ['Sh',  'ชาวียานี (Sh)', 'Shaviyani Atoll'],
    'Noonu':        ['N',   'นูนู (N)', 'Noonu Atoll'],
    'Raa':          ['R',   'รา (R)', 'Raa Atoll'],
    'Baa':          ['B',   'บา (B)', 'Baa Atoll'],
    'Lhaviyani':    ['Lh',  'ลาวียานี (Lh)', 'Lhaviyani Atoll'],
    'Kaafu':        ['K',   'กาฟู (K)', 'Kaafu Atoll'],
    'Malé':         ['MLE', 'กรุงมาเล (เมืองหลวง)', 'Malé City'],
    'Alif Alif':    ['AA',  'อาลีฟอาลีฟ (AA)', 'Alif Alif Atoll'],
    'Alif Dhaalu':  ['ADh', 'อาลีฟดาลู (ADh)', 'Alif Dhaalu Atoll'],
    'Vaavu':        ['V',   'วาวู (V)', 'Vaavu Atoll'],
    'Meemu':        ['M',   'มีมู (M)', 'Meemu Atoll'],
    'Faafu':        ['F',   'ฟาฟู (F)', 'Faafu Atoll'],
    'Dhaalu':       ['Dh',  'ดาลู (Dh)', 'Dhaalu Atoll'],
    'Thaa':         ['Th',  'ทา (Th)', 'Thaa Atoll'],
    'Laamu':        ['L',   'ลามู (L)', 'Laamu Atoll'],
    'Gaafu Alif':   ['GA',  'กาฟูอาลีฟ (GA)', 'Gaafu Alif Atoll'],
    'Gaafu Dhaalu': ['GDh', 'กาฟูดาลู (GDh)', 'Gaafu Dhaalu Atoll'],
    'Gnaviyani':    ['Gn',  'ฟูวาห์มูลาห์ (Gn)', 'Fuvahmulah City (Gnaviyani)'],
    'Addu':         ['S',   'อัดดูซิตี (S)', 'Addu City (Seenu)']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = MV_META[raw];
    if (!m) throw new Error('Unknown MV atoll: ' + raw);
    const [id, th, en] = m;
    // Fine tolerance so small coral islands & Malé stay crisp
    let g = buildPolysToPath(f.geometry, 0.12, 0.01, 2);
    // Tiny coral-dot atolls (< 260 sq units) get a clean lagoon hull/ring so all 21 atolls are crisp & clickable
    if (g.a < 260) {
      const pts = [];
      const walk = c => { if (typeof c[0] === 'number') pts.push(project(c[0], c[1])); else c.forEach(walk); };
      walk(f.geometry.coordinates);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [px, py] of pts) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const rx = Math.max(11, (x1 - x0) / 2 + 5), ry = Math.max(11, (y1 - y0) / 2 + 5);
      // Clean 10-point rounded atoll ring around the island cluster
      const ring = Array.from({ length: 10 }, (_, k) => {
        const a = (k * 2 * Math.PI) / 10;
        return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
      });
      const d = 'M' + ring.map(p => fmt(p[0], 1) + ',' + fmt(p[1], 1)).join('L') + 'Z';
      g = { d, c: [Math.round(cx), Math.round(cy)], bb: [Math.round(cx - rx), Math.round(cy - ry), Math.round(cx + rx), Math.round(cy + ry)], a: Math.round(Math.PI * rx * ry) };
    }
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'MLE' ? 1 : b.id === 'MLE' ? -1 : a.c[1] - b.c[1]));
  const geoObj = { code: 'mv', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/mv.js — แผนที่ 21 อะทอลล์และเมือง มัลดีฟส์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.mv=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/mv.js'), geoOut, 'utf8');
  console.log(`MV geo: ${regions.length} atolls/cities, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'mv-2023.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by Atoll===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const partyMeta = {
    PNC: { short: 'โมฮาเหม็ด มุยซู (PNC)', en: 'Mohamed Muizzu (PNC)', color: '#0D9488' },
    MDP: { short: 'อิบราฮิม โมฮาเหม็ด โซลิห์ (MDP)', en: 'Ibrahim Mohamed Solih (MDP)', color: '#EAB308' }
  };

  const VALID_IDS = new Set(regions.map(r => r.id));
  const regionStats = {};
  const winCount = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 2) continue;
    const hdr = cleanCell(lines[0].slice(1));
    let rid = VALID_IDS.has(hdr) ? hdr : null;
    if (!rid && /Fuvahmulah/i.test(hdr)) rid = 'Gn';
    else if (!rid && /Addu/i.test(hdr)) rid = 'S';
    else if (!rid && /Malé/i.test(hdr)) rid = 'MLE';
    if (!rid) continue;
    const cells = lines[1].slice(1).split('||').map(c => cleanCell(c));
    if (cells.length < 5) continue;
    const mdpV = parseIntSafe(cells[0]), mdpP = parseFloatSafe(cells[1]);
    const pncV = parseIntSafe(cells[2]), pncP = parseFloatSafe(cells[3]);
    const totV = parseIntSafe(cells[4]);
    const cands = [
      { code: 'PNC', name: partyMeta.PNC.short, votes: pncV, pct: pncP },
      { code: 'MDP', name: partyMeta.MDP.short, votes: mdpV, pct: mdpP }
    ].sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: totV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingMV = regions.filter(r => !regionStats[r.id]).map(r => r.id);
  console.log(`MV matched: ${Object.keys(regionStats).length}/21, winCount:`, winCount, 'missing:', missingMV);
  if (missingMV.length) throw new Error('Missing MV atolls: ' + missingMV.join(', '));

  const dataObj = {
    code: 'mv', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีมัลดีฟส์ 2023 (รอบ 2)', titleEn: '2023 Maldivian Presidential Election (Runoff)',
    dateTh: '30 กันยายน 2023 · รอบชี้ขาด 21 อะทอลล์และเมือง', dateEn: '30 September 2023 · Presidential Runoff (21 Atolls/Cities)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · รอบชี้ขาดระหว่าง 2 อันดับแรก)',
    systemEn: 'Direct two-round presidential election (5-year term · top-two runoff)',
    noteTh: `ดร. โมฮาเหม็ด มุยซู (พรรค PNC · อดีตนายกเทศมนตรีกรุงมาเล) เอาชนะ ปธน. อิบราฮิม โมฮาเหม็ด โซลิห์ (พรรค MDP) ในรอบชี้ขาดด้วยคะแนน 54.04% ต่อ 45.96% (129,159 ต่อ 109,868 เสียง · ชนะถึง ${winCount.PNC || 0} จาก 21 อะทอลล์/เมือง รวมกรุงมาเล 55.7%) ขณะที่โซลิห์ชนะ ${winCount.MDP || 0} พื้นที่คืออัดดูซิตีทางใต้สุดและอาลีฟอาลีฟ`,
    noteEn: `Mohamed Muizzu (PNC) defeated incumbent President Ibrahim Mohamed Solih (MDP) in the runoff 54.04% to 45.96% (winning ${winCount.PNC || 0} of 21 atolls/cities incl. Malé, while Solih won Addu City and Alif Alif).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Maldivian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งมัลดีฟส์ (ECM)',
    sourceLabelEn: 'Wikipedia / Elections Commission of Maldives (ECM)',
    mapCredit: 'geoBoundaries (ADM1 · 20 Atolls + Malé City)',
    turnout: 87.31,
    regionUnitTh: 'อะทอลล์/เมือง', regionUnitEn: 'Atolls/Cities',
    partyMeta,
    standings: [
      { code: 'PNC', pct: 54.04, votes: 129159 },
      { code: 'MDP', pct: 45.96, votes: 109868 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/mv-2023.js — ผลเลือกตั้ง ปธน. มัลดีฟส์ 2023 รอบ 2 (21 อะทอลล์/เมือง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mv-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mv-2023.js'), dataOut, 'utf8');
  console.log(`MV data: 21/21 atolls/cities, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) SENEGAL (sn) — 14 Regions (from 46 departments) · Nov 17, 2024 (165 seats)
   ========================================================================== */
function buildSenegal() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'sn-adm1.geojson'), 'utf8'));
  const SN_TH = {
    'Dakar': 'ดาการ์ (เมืองหลวง)', 'Diourbel': 'ดิอูร์แบล', 'Fatick': 'ฟาติก', 'Kaffrine': 'คัฟฟรีน',
    'Kaolack': 'เกาแลก', 'Kedougou': 'เคดูกู', 'Kolda': 'โกลดา', 'Louga': 'ลูกา',
    'Matam': 'มาตัม', 'Saint Louis': 'แซงต์-หลุยส์', 'Sedhiou': 'เซดิอู',
    'Tambacounda': 'ตัมบากูนดา', 'Thies': 'ทีแยส', 'Ziguinchor': 'ซิกินชอร์ (กาซาม็องส์)'
  };
  const DEPT_TO_REG = {
    'Dakar': 'Dakar', 'Guédiawaye': 'Dakar', 'Keur Massar': 'Dakar', 'Pikine': 'Dakar', 'Rufisque': 'Dakar',
    'Bambey': 'Diourbel', 'Diourbel': 'Diourbel', 'Mbacké': 'Diourbel',
    'Fatick': 'Fatick', 'Foundiougne': 'Fatick', 'Gossas': 'Fatick',
    'Birkelane': 'Kaffrine', 'Kaffrine': 'Kaffrine', 'Koungheul': 'Kaffrine', 'Malem Hodar': 'Kaffrine',
    'Guinguinéo': 'Kaolack', 'Kaolack': 'Kaolack', 'Nioro du Rip': 'Kaolack',
    'Kédougou': 'Kedougou', 'Salémata': 'Kedougou', 'Saraya': 'Kedougou',
    'Kolda': 'Kolda', 'Médina Yoro Foulah': 'Kolda', 'Vélingara': 'Kolda',
    'Kébémer': 'Louga', 'Linguère': 'Louga', 'Louga': 'Louga',
    'Kanel': 'Matam', 'Matam': 'Matam', 'Ranérou Ferlo': 'Matam',
    'Dagana': 'Saint Louis', 'Podor': 'Saint Louis', 'Saint-Louis': 'Saint Louis',
    'Bounkiling': 'Sedhiou', 'Goudomp': 'Sedhiou', 'Sédhiou': 'Sedhiou',
    'Bakel': 'Tambacounda', 'Goudiry': 'Tambacounda', 'Koumpentoum': 'Tambacounda', 'Tambacounda': 'Tambacounda',
    "M'bour": 'Thies', 'Thiès': 'Thies', 'Tivaouane': 'Thies',
    'Bignona': 'Ziguinchor', 'Oussouye': 'Ziguinchor', 'Ziguinchor': 'Ziguinchor'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 1.2, 5, 0);
    regions.push({ id: en, en, th: SN_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Dakar' ? 1 : b.id === 'Dakar' ? -1 : a.en.localeCompare(b.en, 'fr')));
  const geoObj = { code: 'sn', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/sn.js — แผนที่ 14 แคว้น เซเนกัล */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.sn=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/sn.js'), geoOut, 'utf8');
  console.log(`SN geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'sn-2024p.wiki'), 'utf8');
  const start = wiki.indexOf('===By department===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const perReg = {};
  for (const r of regions) perReg[r.id] = { PASTEF: 0, TW: 0, JN: 0, AN: 0 };
  let parsedDepts = 0, sumDeptSeats = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 6) continue;
    const dName = cleanCell(lines[0].slice(1));
    const reg = DEPT_TO_REG[dName];
    if (!reg) continue;
    parsedDepts++;
    const pS = parseIntSafe(cleanCell(lines[2].slice(1)));
    const twS = parseIntSafe(cleanCell(lines[3].slice(1)));
    const jnS = parseIntSafe(cleanCell(lines[4].slice(1)));
    const anS = parseIntSafe(cleanCell(lines[5].slice(1)));
    perReg[reg].PASTEF += pS; perReg[reg].TW += twS; perReg[reg].JN += jnS; perReg[reg].AN += anS;
    sumDeptSeats += pS + twS + jnS + anS;
  }
  console.log(`SN parsed: ${parsedDepts}/46 depts, domestic dept seats:${sumDeptSeats}`);
  if (parsedDepts !== 46 || sumDeptSeats !== 97) throw new Error(`SN mismatch: depts=${parsedDepts} seats=${sumDeptSeats}`);

  const partyMeta = {
    PASTEF: { short: 'พรรค PASTEF (อุสมาน ซงโก / ฟาเย)', en: 'PASTEF', color: '#DC2626' },
    TW:     { short: 'พันธมิตร Takku Wallu (มากี ซาล)', en: 'Takku Wallu Sénégal', color: '#2563EB' },
    JN:     { short: 'พันธมิตร Jàmm ak Njariñ (อมาดู บา)', en: 'Jàmm ak Njariñ', color: '#16A34A' },
    SSK:    { short: 'พันธมิตร Sàmm Sa Kàddu', en: 'Sàmm Sa Kàddu', color: '#F59E0B' },
    AN:     { short: 'กลุ่ม Andu Nawlé', en: 'Andu Nawlé', color: '#7C3AED' },
    OTH:    { short: 'พรรคอื่นๆ (7 พรรค)', en: 'Others (7 parties)', color: '#64748B' }
  };

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const d = perReg[r.id];
    const totS = d.PASTEF + d.TW + d.JN + d.AN;
    const entries = ['PASTEF', 'TW', 'JN', 'AN']
      .filter(c => d[c] > 0)
      .map(code => ({ code, seats: d[code], pct: Math.round((d[code] / totS) * 10000) / 100 }))
      .sort((a, b) => b.seats - a.seats);
    const topNamed = entries.find(x => x.code !== 'OTH') || entries[0];
    winCount[topNamed.code] = (winCount[topNamed.code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner: topNamed.code,
      mix: entries.map(({ code, seats }) => ({ code, seats })),
      marginPct: entries.length > 1 ? Math.round((entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short} · ${x.seats}/${totS} ที่นั่ง`,
        pct: x.pct
      }))
    };
  }
  console.log('SN region winners (14):', winCount);

  const dataObj = {
    code: 'sn', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาเซเนกัล 2024', titleEn: '2024 Senegalese Parliamentary Election',
    dateTh: '17 พฤศจิกายน 2024 · สมัชชาแห่งชาติ 165 ที่นั่ง', dateEn: '17 November 2024 · National Assembly (165 seats)',
    systemTh: 'สมัชชาแห่งชาติ 165 ที่นั่ง · ผสม (97 ที่นั่งแบ่งเขตใน 46 จังหวัด + 15 ที่นั่งโพ้นทะเล + 53 บัญชีรายชื่อ · เกณฑ์ข้างมาก 83)',
    systemEn: 'National Assembly · 165 mixed seats (97 departmental across 46 departments + 15 diaspora + 53 national PR · 83 majority)',
    noteTh: 'หลัง ปธน. บาสซีรู ดิโอมาเย ฟาเย ยุบสภาเพื่อปลดล็อกเสียงข้างมาก — พรรค PASTEF นำโดยนายกฯ อุสมาน ซงโก คว้าชัยแลนด์สไลด์ 130/165 ที่นั่ง (54.97% · กวาด 13 จาก 14 แคว้นรวมดาการ์และกาซาม็องส์) ส่วนพันธมิตร Takku Wallu ของอดีต ปธน. มากี ซาล รักษาฐานที่มั่นแคว้นมาตัม (5/5 ที่นั่ง) ได้รวม 16 ที่นั่ง',
    noteEn: 'Following President Bassirou Diomaye Faye\'s snap dissolution, Ousmane Sonko\'s PASTEF won a commanding 130/165 supermajority (54.97%, carrying 13 of 14 regions), while former President Macky Sall\'s Takku Wallu swept Matam (5/5) for 16 seats overall.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Senegalese_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / สภารัฐธรรมนูญเซเนกัล (Conseil Constitutionnel)',
    sourceLabelEn: 'Wikipedia / Constitutional Council of Senegal',
    mapCredit: 'geoBoundaries (ADM1 · 14 Regions aggregated from 46 Departments)',
    totalSeats: 165, majority: 83, turnout: 49.51,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'PASTEF', total: 130, pct: 54.97, votes: 1991770 },
      { code: 'TW',     total: 16,  pct: 14.67, votes: 531466 },
      { code: 'JN',     total: 7,   pct: 9.13,  votes: 330865 },
      { code: 'SSK',    total: 3,   pct: 6.13,  votes: 222060 },
      { code: 'AN',     total: 2,   pct: 1.31,  votes: 47636 },
      { code: 'OTH',    total: 7,   pct: 4.77,  votes: 172732 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/sn-2024.js — ผลเลือกตั้งรัฐสภาเซเนกัล 2024 (14 แคว้น · 165 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sn-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sn-2024.js'), dataOut, 'utf8');
  console.log(`SN data: 14/14 regions, 165/165 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) VANUATU (vu) — 6 Provinces (from 18 constituencies) · Jan 16, 2025 (52 seats)
   ========================================================================== */
function buildVanuatu() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'vu-adm1.geojson'), 'utf8'));
  const VU_META = {
    'Torba':          ['TOR', 'จังหวัดทอร์บา', 'Torba Province'],
    'Sanma':          ['SAN', 'จังหวัดซันมา (ลูแกนวิลล์–ซันโต)', 'Sanma Province'],
    'Penama':         ['PEN', 'จังหวัดเปนามา', 'Penama Province'],
    'Malampa':        ['MAL', 'จังหวัดมาลัมปา', 'Malampa Province'],
    'Shefa Province': ['SHE', 'จังหวัดเชฟา (พอร์ตวิลา · เมืองหลวง)', 'Shefa Province (Port Vila)'],
    'Tafea':          ['TAF', 'จังหวัดทาเฟีย (ทันนา)', 'Tafea Province']
  };
  const CONST_TO_PROV = {
    'Banks': 'TOR', 'Torres': 'TOR',
    'Luganville': 'SAN', 'Malo–Aore': 'SAN', 'Santo': 'SAN',
    'Ambae': 'PEN', 'Maewo': 'PEN', 'Pentecost': 'PEN',
    'Ambrym': 'MAL', 'Malekula': 'MAL', 'Paama': 'MAL',
    'Efate': 'SHE', 'Epi': 'SHE', 'Port Vila': 'SHE', 'Shepherds': 'SHE', 'Tongoa': 'SHE',
    'Southern Islands': 'TAF', 'Tanna': 'TAF'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = VU_META[raw];
    if (!m) throw new Error('Unknown VU province: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.4, 0.8, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.c[1] - b.c[1]);
  const geoObj = { code: 'vu', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/vu.js — แผนที่ 6 จังหวัด วานูอาตู */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.vu=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/vu.js'), geoOut, 'utf8');
  console.log(`VU geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC13, 'vu-2025.wiki'), 'utf8');
  const sec = wiki.slice(wiki.indexOf('=== By constituency ==='));

  const mapVUParty = name => {
    if (/Leaders Party/i.test(name)) return 'LPV';
    if (/Vanua'aku/i.test(name)) return 'VP';
    if (/Union of Moderate/i.test(name)) return 'UMP';
    if (/Iauko Group/i.test(name)) return 'IG';
    if (/Rural Development/i.test(name)) return 'RDP';
    if (/Reunification Movement/i.test(name)) return 'RMC';
    if (/Land and Justice/i.test(name)) return 'GJP';
    return 'OTH';
  };
  const partyMeta = {
    LPV: { short: 'พรรคผู้นำวานูอาตู (LPV · โจแธม นาพัต)', en: 'Leaders Party of Vanuatu (LPV)', color: '#2563EB' },
    VP:  { short: 'พรรควานูอากู ปาติ (VP)', en: "Vanua'aku Pati (VP)", color: '#16A34A' },
    UMP: { short: 'สหภาพพรรคสายกลาง (UMP)', en: 'Union of Moderate Parties (UMP)', color: '#14B8A6' },
    IG:  { short: 'กลุ่มเอียวโก (Iauko Group)', en: 'Iauko Group (IG)', color: '#DC2626' },
    RDP: { short: 'พรรคพัฒนาชนบท (RDP)', en: 'Rural Development Party (RDP)', color: '#F97316' },
    RMC: { short: 'ขบวนการ RMC', en: 'Reunification Movement for Change (RMC)', color: '#7C3AED' },
    GJP: { short: 'พรรคที่ดินและความยุติธรรม (GJP)', en: 'Land and Justice Party (GJP)', color: '#EAB308' },
    OTH: { short: 'พรรคขนาดเล็ก / อิสระ', en: 'Small Parties / Independent', color: '#64748B' }
  };

  const perProv = {};
  for (const r of regions) perProv[r.id] = { seats: {}, votes: {} };
  const natSeats = {}, natVotes = {};
  let parsedSeats = 0, parsedConsts = 0;

  const re = /\|caption=([^\n]+)([\s\S]*?)\n\}\}/g;
  let m;
  while ((m = re.exec(sec)) !== null) {
    const cname = m[1].trim();
    const pid = CONST_TO_PROV[cname];
    if (!pid) throw new Error('Unmapped VU constituency: ' + cname);
    parsedConsts++;
    const body = m[2];
    const cands = [...body.matchAll(/\|cand(\d+)=([^\n]+?)\|party\1=([^\n]+?)\|votes\1=(\d+)/g)];
    for (const c of cands) {
      const elected = c[2].includes("'''");
      const pName = c[3].replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').trim();
      const code = mapVUParty(pName);
      const v = parseInt(c[4], 10);
      perProv[pid].votes[code] = (perProv[pid].votes[code] || 0) + v;
      natVotes[code] = (natVotes[code] || 0) + v;
      if (elected) {
        perProv[pid].seats[code] = (perProv[pid].seats[code] || 0) + 1;
        natSeats[code] = (natSeats[code] || 0) + 1;
        parsedSeats++;
      }
    }
  }
  console.log(`VU parsed: ${parsedConsts}/18 consts, ${parsedSeats}/52 seats, natSeats:`, natSeats);
  if (parsedConsts !== 18 || parsedSeats !== 52) throw new Error(`VU mismatch: consts=${parsedConsts} seats=${parsedSeats}`);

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
    const topNamed = entries.find(x => x.code !== 'OTH') || entries[0];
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
  console.log('VU province winners (6):', winCount);

  const grandVotes = Object.values(natVotes).reduce((s, x) => s + x, 0);
  const standings = Object.entries(natSeats)
    .sort((a, b) => (b[1] - a[1]) || ((natVotes[b[0]] || 0) - (natVotes[a[0]] || 0)))
    .map(([code, total]) => ({ code, total, pct: Math.round(((natVotes[code] || 0) / grandVotes) * 10000) / 100, votes: natVotes[code] || 0 }));

  const dataObj = {
    code: 'vu', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปวานูอาตู 2025', titleEn: '2025 Vanuatuan General Election',
    dateTh: '16 มกราคม 2025 · รัฐสภา 52 ที่นั่ง', dateEn: '16 January 2025 · Parliament of Vanuatu (52 seats)',
    systemTh: 'รัฐสภา 52 ที่นั่ง · ระบบคะแนนเสียงเดียวไม่โอนย้าย (SNTV) ใน 18 เขต 6 จังหวัด (เกณฑ์ข้างมาก 27)',
    systemEn: 'Parliament · 52 SNTV seats across 18 constituencies in 6 provinces (27 majority)',
    noteTh: 'เลือกตั้งก่อนกำหนดท่ามกลางภาวะฟื้นฟูหลังแผ่นดินไหวพอร์ตวิลา — พรรค Leaders Party of Vanuatu (LPV) ของ โจแธม นาพัต พุ่งขึ้นเป็นอันดับ 1 ที่ 9 ที่นั่ง ตามด้วย Vanua\'aku Pati (7), UMP (6), Iauko Group (6), RDP (6), RMC (5) และ GJP (5) ก่อนรวมจัดตั้งรัฐบาลผสมเอกภาพแห่งชาติภายใต้ โจแธม นาพัต',
    noteEn: 'In snap elections held weeks after the Port Vila earthquake, Jotham Napat\'s Leaders Party of Vanuatu (LPV) emerged largest with 9 of 52 seats, followed by Vanua\'aku Pati (7), UMP (6), Iauko Group (6), and RDP (6), forming a broad unity coalition.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Vanuatuan_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งวานูอาตู (VEO)',
    sourceLabelEn: 'Wikipedia / Vanuatu Electoral Office (VEO)',
    mapCredit: 'geoBoundaries (ADM1 · 6 Provinces aggregated from 18 Constituencies)',
    totalSeats: 52, majority: 27, turnout: 56.5,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/vu-2025.js — ผลเลือกตั้งทั่วไปวานูอาตู 2025 (6 จังหวัด · 52 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['vu-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/vu-2025.js'), dataOut, 'utf8');
  console.log(`VU data: 6/6 provinces, 52/52 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildMoldova();
buildGuatemala();
buildBhutan();
buildMaldives();
buildSenegal();
buildVanuatu();
console.log('\nALL 6 BATCH-13 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['gt-2023']);
