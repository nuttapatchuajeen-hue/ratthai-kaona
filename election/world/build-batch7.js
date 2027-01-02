/* ============================================================================
   election/world/build-batch7.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 7 (5 ประเทศ -> แตะหลักไมล์ 40 ประเทศครบ 5 ทวีป!):
   - นิวซีแลนด์ (nz) : 16 แคว้น (รวม 64 เขตทั่วไป) + สภาผู้แทนฯ MMP พ.ย. 2026 (130 ที่นั่ง)
   - โปรตุเกส (pt)   : 20 เขต/เขตปกครองตนเอง + ปธน. รอบ 2 ก.พ. 2026
   - โรมาเนีย (ro)   : 42 มณฑล (รวมบูคาเรสต์) + ปธน. รอบ 2 พ.ค. 2025
   - อุรุกวัย (uy)    : 19 จังหวัด + ปธน. รอบ 2 พ.ย. 2024
   - เนปาล (np)      : 7 รัฐ + สภาผู้แทนฯ มี.ค. 2026 (275 ที่นั่ง · 165 เขต + 110 สัดส่วน)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC6 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch6';
const SRC7 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch7';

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
    .replace(/[ȘŞ]/g, 'S').replace(/[șş]/g, 's').replace(/[ȚŢ]/g, 'T').replace(/[țţ]/g, 't')
    .replace(/[ĂÂ]/g, 'A').replace(/[ăâ]/g, 'a').replace(/[Î]/g, 'I').replace(/[î]/g, 'i')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCell(raw) {
  let s = String(raw || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '').trim();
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
    .replace(/\{\{NZ electorate link\|([^|{}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{flag\|([^|{}]+)(?:\|([^}]*))?\}\}/gi, (_, a, rest) => {
      const m = rest && rest.match(/(?:^|\|)name=([^|]+)/i);
      return m ? m[1] : a;
    })
    .replace(/\{\{color\|[^|{}]+\|([^{}]+)\}\}/gi, '$1')
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) NEW ZEALAND (nz) — 16 Regions (64 General Electorates) · Nov 7, 2026 MMP (130 seats)
   ========================================================================== */
function buildNewZealand() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC6, 'nz-adm1.geojson'), 'utf8'));
  const NZ_META = {
    'Northland Region':          ['NTL', 'นอร์ทแลนด์', 'Northland'],
    'Auckland Region':           ['AUK', 'ออกแลนด์', 'Auckland'],
    'Waikato Region':            ['WKO', 'ไวกาโต', 'Waikato'],
    'Bay of Plenty Region':      ['BOP', 'เบย์ออฟเพลนตี', 'Bay of Plenty'],
    'Gisborne Region':           ['GIS', 'กิสบอร์น', 'Gisborne'],
    "Hawke's Bay Region":        ['HKB', 'ฮอว์กส์เบย์', "Hawke's Bay"],
    'Taranaki Region':           ['TKI', 'ทารานากิ', 'Taranaki'],
    'Manawatu-Wanganui Region':  ['MWT', 'มานาวาตู-วางานูอี', 'Manawatū-Whanganui'],
    'Wellington Region':         ['WGN', 'เวลลิงตัน (เมืองหลวง)', 'Wellington'],
    'Tasman Region':             ['TAS', 'แทสมัน', 'Tasman'],
    'Nelson Region':             ['NSN', 'เนลสัน', 'Nelson'],
    'Marlborough Region':        ['MBH', 'มาร์ลโบโร', 'Marlborough'],
    'West Coast Region':         ['WTC', 'เวสต์โคสต์', 'West Coast'],
    'Canterbury Region':         ['CAN', 'แคนเทอร์เบอรี (ไครสต์เชิร์ช)', 'Canterbury'],
    'Otago Region':              ['OTA', 'โอทาโก (ดะนีดิน)', 'Otago'],
    'Southland Region':          ['STL', 'เซาท์แลนด์', 'Southland']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    if (/Chatham/i.test(raw)) continue; // Exclude remote Chatham Islands across dateline
    const m = NZ_META[raw];
    if (!m) throw new Error('Unknown NZ region: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'NSN' || id === 'AUK' || id === 'WGN';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.2 : 3.2, isTiny ? 0 : 35, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.c[1] - b.c[1]); // North -> South!
  const geoObj = { code: 'nz', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/nz.js — แผนที่ 16 แคว้น นิวซีแลนด์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.nz=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/nz.js'), geoOut, 'utf8');
  console.log(`NZ geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const ELEC_TO_REG = {
    'northland': ['NTL'], 'whangarei': ['NTL'],
    'auckland central': ['AUK'], 'botany': ['AUK'], 'east coast bays': ['AUK'], 'epsom': ['AUK'],
    'glendene': ['AUK'], 'henderson': ['AUK'], 'kaipara ki mahurangi': ['AUK'], 'mangere': ['AUK'],
    'manurewa': ['AUK'], 'maungakiekie': ['AUK'], 'mount albert': ['AUK'], 'mount roskill': ['AUK'],
    'north shore': ['AUK'], 'northcote': ['AUK'], 'otahuhu': ['AUK'], 'pakuranga': ['AUK'],
    'papakura': ['AUK'], 'takanini': ['AUK'], 'tamaki': ['AUK'], 'upper harbour': ['AUK'],
    'waitakere': ['AUK'], 'whangaparaoa': ['AUK'],
    'coromandel': ['WKO'], 'hamilton east': ['WKO'], 'hamilton west': ['WKO'],
    'port waikato': ['WKO'], 'taupo': ['WKO'], 'waikato': ['WKO'],
    'mt maunganui': ['BOP'], 'rotorua': ['BOP'], 'tauranga': ['BOP'],
    'east cape': ['GIS'],
    'napier': ['HKB'], 'tukituki': ['HKB'],
    'new plymouth': ['TKI'], 'taranaki king country': ['TKI'],
    'palmerston north': ['MWT'], 'rangitikei': ['MWT'], 'whanganui': ['MWT'],
    'hutt south': ['WGN'], 'kapiti': ['WGN'], 'kenepuru': ['WGN'], 'remutaka': ['WGN'],
    'wairarapa': ['WGN'], 'wellington bays': ['WGN'], 'wellington north': ['WGN'],
    'nelson': ['NSN'], 'kaikoura': ['MBH'], 'west coast tasman': ['TAS', 'WTC'],
    'banks peninsula': ['CAN'], 'christchurch central': ['CAN'], 'christchurch east': ['CAN'],
    'ilam': ['CAN'], 'rangitata': ['CAN'], 'selwyn': ['CAN'], 'waimakariri': ['CAN'], 'wigram': ['CAN'],
    'dunedin': ['OTA'], 'taieri': ['OTA'], 'waitaki': ['OTA'],
    'invercargill': ['STL'], 'southland': ['STL']
  };

  const wiki = fs.readFileSync(path.join(SRC6, 'nz-2026-res.wiki'), 'utf8');
  const start = wiki.indexOf('===By electorate===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  // Columns: Labour, National, Green, ACT, NZ First, Opportunity, Māori
  const NZ_COLS = ['LAB', 'NAT', 'GRN', 'ACT', 'NZF', 'TOP', 'TPM'];
  const acc = {};
  for (const r of regions) acc[r.id] = { count: 0, sums: {} };
  let matchedElec = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 8) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rids = ELEC_TO_REG[nm];
    if (!rids) continue;
    matchedElec++;
    for (const rid of rids) {
      acc[rid].count++;
      for (let i = 0; i < NZ_COLS.length; i++) {
        const p = parseFloatSafe(cleanCell(lines[1 + i].slice(1)));
        acc[rid].sums[NZ_COLS[i]] = (acc[rid].sums[NZ_COLS[i]] || 0) + p;
      }
    }
  }
  console.log(`NZ matched general electorates: ${matchedElec}/64`);
  if (matchedElec !== 64) throw new Error(`Expected 64 NZ general electorates, got ${matchedElec}`);

  const partyMeta = {
    NAT: { short: 'เนชันแนล (National · ลักซอน)', en: 'National Party', color: '#0284C7' },
    LAB: { short: 'แรงงาน (Labour · ฮิปกินส์)', en: 'Labour Party', color: '#E11D48' },
    GRN: { short: 'พรรคกรีน (Green)', en: 'Green Party', color: '#16A34A' },
    ACT: { short: 'ACT นิวซีแลนด์', en: 'ACT New Zealand', color: '#EAB308' },
    NZF: { short: 'นิวซีแลนด์เฟิร์สต์ (NZ First)', en: 'NZ First', color: '#475569' },
    TOP: { short: 'ออปพอร์ทูนิตี (TOP)', en: 'Opportunity Party (TOP)', color: '#14B8A6' },
    TPM: { short: 'เต ปาติ เมารี (Te Pāti Māori)', en: 'Te Pāti Māori', color: '#991B1B' }
  };

  const regionStats = {};
  for (const r of regions) {
    const a = acc[r.id];
    const cands = NZ_COLS.map(code => ({
      code,
      name: partyMeta[code].short,
      pct: Math.round((a.sums[code] / a.count) * 10) / 10
    })).filter(c => c.pct > 0).sort((a, b) => b.pct - a.pct);
    const sharedNote = (r.id === 'TAS' || r.id === 'WTC') ? {
      noteTh: 'ใช้ผลรวมของเขตเลือกตั้ง West Coast-Tasman ซึ่งครอบคลุมพื้นที่ทั้งแคว้นเวสต์โคสต์และแคว้นแทสมันร่วมกัน',
      noteEn: 'Reflects the shared West Coast-Tasman general electorate covering both West Coast and Tasman regions'
    } : {};
    regionStats[r.id] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 10) / 10,
      ...sharedNote,
      candidates: cands
    };
  }

  const standings = [
    { code: 'NAT', total: 40, pct: 28.35 },
    { code: 'LAB', total: 36, pct: 29.88 },
    { code: 'GRN', total: 17, pct: 14.06 },
    { code: 'ACT', total: 13, pct: 10.54 },
    { code: 'NZF', total: 12, pct: 9.60 },
    { code: 'TOP', total: 7,  pct: 6.06 },
    { code: 'TPM', total: 5,  pct: 0.63 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 130) throw new Error('NZ seat sum != 130');

  const dataObj = {
    code: 'nz', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปนิวซีแลนด์ 2026', titleEn: '2026 New Zealand General Election',
    dateTh: '7 พฤศจิกายน 2026 · สภาผู้แทนฯ MMP 130 ที่นั่ง', dateEn: '7 November 2026 · House of Reps (130 seats · 10 overhang)',
    systemTh: 'ระบบสัดส่วนผสม MMP (120 ที่นั่งปกติ + 10 ที่นั่งพึงมีเกิน/Overhang = 130 · เกณฑ์ชนะ 66)',
    systemEn: 'Mixed-Member Proportional (120 base + 10 overhang = 130 seats · 66 majority)',
    noteTh: 'การเลือกตั้ง MMP ที่สร้างปรากฏการณ์ครั้งประวัติศาสตร์: พรรคแรงงาน (Labour) นำคะแนนบัญชีรายชื่อ 29.88% (36 ที่นั่ง) แต่พรรคเนชันแนล (National) กวาด 40 เขตเลือกตั้ง (28.35% · ทำให้เกิดที่นั่ง Overhang สูงสุดเป็นประวัติการณ์ 10 ที่นั่ง รวมทั้ง Te Pāti Māori 5 ที่นั่ง) พร้อมพรรค TOP ทะลุเกณฑ์ 5% เข้าสภาครั้งแรก 7 ที่นั่ง',
    noteEn: 'A historic MMP overhang election: Labour led the party vote (29.88%, 36 seats), while National swept 40 electorates (28.35%) creating 10 overhang seats alongside Te Pāti Māori (5), and TOP crossed 5% for the first time (7 seats).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_New_Zealand_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งนิวซีแลนด์ (Electoral Commission)',
    sourceLabelEn: 'Wikipedia / Electoral Commission of New Zealand',
    mapCredit: 'geoBoundaries (ADM1 · 16 Regions)',
    totalSeats: 130, majority: 66, turnout: 77.2,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/nz-2026.js — ผลเลือกตั้งทั่วไปนิวซีแลนด์ 2026 (16 แคว้น · 130 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['nz-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/nz-2026.js'), dataOut, 'utf8');
  console.log(`NZ data: 16/16 regions, 130/130 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) PORTUGAL (pt) — 20 Districts/Autonomous Regions · Feb 8, 2026 Presidential Runoff
   ========================================================================== */
function buildPortugal() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC7, 'pt-adm1.geojson'), 'utf8'));
  const PT_TH = {
    'Lisboa': 'ลิสบอน (เมืองหลวง)', 'Porto': 'ปอร์โต', 'Setúbal': 'เซตูบัล', 'Braga': 'บรากา',
    'Aveiro': 'อาเวย์รู', 'Faro': 'ฟารู (อัลการ์ฟ)', 'Leiria': 'เลย์เรีย', 'Santarém': 'ซังตาเร็ง',
    'Coimbra': 'กูอิงบรา', 'Viseu': 'วีเซว', 'Viana do Castelo': 'เวียนาดูคัสเตลู', 'Vila Real': 'วีลาเรียล',
    'Castelo Branco': 'คัสเตลูบรังกู', 'Guarda': 'กวาร์ดา', 'Évora': 'เอวูรา', 'Beja': 'เบฌา',
    'Bragança': 'บรากังซา', 'Portalegre': 'ปอร์ตาเลเกร',
    'Azores': 'หมู่เกาะอะโซร์ส', 'Madeira': 'เกาะมาเดรา'
  };
  const titleCase = s => s.toLowerCase().replace(/(^|\s)([a-zà-ÿ])/g, (_, sp, ch) => sp + ch.toUpperCase()).replace(/\bDo\b/g, 'do').replace(/\bDa\b/g, 'da');

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const fixed = Buffer.from(f.properties.shapeName, 'latin1').toString('utf8');
    let en = /Açores/i.test(fixed) ? 'Azores' : (/Madeira/i.test(fixed) ? 'Madeira' : titleCase(fixed));
    const isIsland = en === 'Azores' || en === 'Madeira';
    const g = buildPolysToPath(f.geometry, isIsland ? 1.5 : 1.8, isIsland ? 5 : 15, 0);
    regions.push({ id: en, en, th: PT_TH[en] || en, ...g });
    // Frame camera on mainland Portugal cleanly (Azores & Madeira stay clickable out in Atlantic!)
    if (!isIsland) {
      if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
      if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
    }
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'pt'));
  const geoObj = { code: 'pt', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/pt.js — แผนที่ 20 เขตและหมู่เกาะ โปรตุเกส */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.pt=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/pt.js'), geoOut, 'utf8');
  console.log(`PT geo: ${regions.length} districts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC7, 'pt-2026.wiki'), 'utf8');
  const r2Start = wiki.indexOf('Second round====', wiki.indexOf('===Results by district==='));
  const tStart = wiki.indexOf('{|', r2Start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['lisbon'] = 'Lisboa';

  const regionStats = {};
  let sumS = 0, sumV = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 6) continue;
    const nm = normStr(cleanCell(lines[1].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const sV = parseIntSafe(cleanCell(lines[2].slice(1))), sP = parseFloatSafe(cleanCell(lines[3].slice(1)));
    const vV = parseIntSafe(cleanCell(lines[4].slice(1))), vP = parseFloatSafe(cleanCell(lines[5].slice(1)));
    const turn = lines[6] ? parseFloatSafe(cleanCell(lines[6].slice(1))) : null;
    if (sP <= 0 || sP > 100 || vP <= 0 || vP > 100) throw new Error(`Bad PT pct in ${rid}: ${sP}/${vP}`);
    sumS += sV; sumV += vV;
    const cands = [
      { code: 'PS', name: 'อังโตนีอู ฌูแซ เซกูรู (PS · สังคมนิยม)', votes: sV, pct: sP },
      { code: 'CH', name: 'อังแดร เวนตูรา (Chega)', votes: vV, pct: vP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: sV + vV,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingPT = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`PT matched: ${Object.keys(regionStats).length}/20, Seguro:${sumS} Ventura:${sumV}, missing:`, missingPT);
  if (missingPT.length) throw new Error('Missing PT districts: ' + missingPT.join(', '));

  const dataObj = {
    code: 'pt', year: '2026', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีโปรตุเกส 2026 (รอบ 2)', titleEn: '2026 Portuguese Presidential Runoff',
    dateTh: '8 กุมภาพันธ์ 2026 · ปธน. รอบชี้ขาด (20 เขต/หมู่เกาะ)', dateEn: '8 February 2026 · Presidential Runoff (20 Districts)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · สูงสุด 2 สมัยติดต่อกัน)',
    systemEn: 'Direct two-round presidential election (5-year term · max 2 consecutive terms)',
    noteTh: 'อังโตนีอู ฌูแซ เซกูรู (พรรคสังคมนิยม PS) ชนะขาดลอยในรอบชี้ขาดด้วยคะแนน 66.84% (3.50 ล้านเสียง) กวาดชัยครบทั้ง 18 เขตแผ่นดินใหญ่และหมู่เกาะอะโซร์ส-มาเดรา เหนือ อังแดร เวนตูรา (พรรคขวาจัด Chega) 33.16% (1.74 ล้านเสียง)',
    noteEn: 'António José Seguro (PS) won a commanding runoff victory with 66.84% (3.50M), sweeping all 18 mainland districts plus Azores and Madeira against André Ventura (Chega) at 33.16% (1.74M).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Portuguese_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยโปรตุเกส (SGMAI)',
    sourceLabelEn: 'Wikipedia / Portuguese Ministry of Internal Administration',
    mapCredit: 'geoBoundaries (ADM1 · 20 Districts/Regions)',
    turnout: 50.03,
    regionUnitTh: 'เขต/หมู่เกาะ', regionUnitEn: 'Districts/Regions',
    partyMeta: {
      PS: { short: 'เซกูรู (PS)', en: 'António José Seguro (PS)', color: '#E11D48' },
      CH: { short: 'เวนตูรา (Chega)', en: 'André Ventura (Chega)', color: '#1E3A8A' }
    },
    standings: [
      { code: 'PS', pct: 66.84, votes: 3502613 },
      { code: 'CH', pct: 33.16, votes: 1737950 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/pt-2026.js — ผลเลือกตั้ง ปธน. โปรตุเกส 2026 รอบ 2 (20 เขต) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['pt-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/pt-2026.js'), dataOut, 'utf8');
  console.log(`PT data: 20/20 districts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) ROMANIA (ro) — 42 Counties (incl. Bucharest) · May 18, 2025 Presidential Runoff
   ========================================================================== */
function buildRomania() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC7, 'ro-adm1.geojson'), 'utf8'));
  const RO_TH = {
    'Bucuresti': 'บูคาเรสต์ (เมืองหลวง)', 'Cluj': 'คลูช', 'Timis': 'ตีมิช (ตีมีชวารา)',
    'Iasi': 'ยาช', 'Constanta': 'กอนสตันซา', 'Brasov': 'บราชอฟ', 'Sibiu': 'ซีบิว',
    'Bihor': 'บีฮอร์ (ออรอเดีย)', 'Prahova': 'ปราโฮวา', 'Dolj': 'ดอลช์', 'Ilfov': 'อิลฟอฟ',
    'Harghita': 'ฮาร์กีตา', 'Covasna': 'โควัสนอ', 'Mures': 'มูเรช', 'Maramures': 'มารามูเรช'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Bucuresti';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.7 : 2.0, isTiny ? 0 : 10, 0);
    const en = raw === 'Bucuresti' ? 'Bucharest' : raw;
    regions.push({ id: raw, en, th: RO_TH[raw] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  // Render Bucharest last so it sits cleanly on top of surrounding Ilfov County
  const bIdx = regions.findIndex(r => r.id === 'Bucuresti');
  if (bIdx >= 0) regions.push(regions.splice(bIdx, 1)[0]);

  const geoObj = { code: 'ro', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ro.js — แผนที่ 42 มณฑล โรมาเนีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ro=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ro.js'), geoOut, 'utf8');
  console.log(`RO geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC7, 'ro-2025.wiki'), 'utf8');
  const r2Start = wiki.indexOf('===Second round===', 240000);
  const tStart = wiki.indexOf('{|', r2Start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) { byNorm[normStr(r.id)] = r.id; byNorm[normStr(r.en)] = r.id; }
  byNorm['bucharest'] = 'Bucuresti';

  const regionStats = {};
  let sumD = 0, sumS = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const dV = parseIntSafe(cleanCell(lines[1].slice(1))), dP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const sV = parseIntSafe(cleanCell(lines[3].slice(1))), sP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    if (dP <= 0 || dP > 100 || sP <= 0 || sP > 100) throw new Error(`Bad RO pct in ${rid}: ${dP}/${sP}`);
    sumD += dV; sumS += sV;
    const cands = [
      { code: 'DAN', name: 'นีกูชอร์ ดัน (อิสระ · สายโปรยุโรป)', votes: dV, pct: dP },
      { code: 'AUR', name: 'จอร์เจ ซีมีออน (AUR · ชาตินิยมขวา)', votes: sV, pct: sP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: dV + sV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingRO = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`RO matched: ${Object.keys(regionStats).length}/42, domestic Dan:${sumD} Simion:${sumS}, missing:`, missingRO);
  if (missingRO.length) throw new Error('Missing RO counties: ' + missingRO.join(', '));

  const dataObj = {
    code: 'ro', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีโรมาเนีย 2025 (รอบ 2)', titleEn: '2025 Romanian Presidential Runoff',
    dateTh: '18 พฤษภาคม 2025 · ปธน. รอบชี้ขาด (42 มณฑล)', dateEn: '18 May 2025 · Presidential Runoff (42 Counties)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (จัดเลือกตั้งใหม่หลังศาลรัฐธรรมนูญสั่งโมฆะปี 2024)',
    systemEn: 'Direct two-round presidential election (re-run following annulled 2024 race)',
    noteTh: 'หลังการยกเลิกผลเลือกตั้งปี 2024 นีกูชอร์ ดัน (นายกเทศมนตรีบูคาเรสต์ · สายโปรยุโรปอิสระ) พลิกแซงชนะ จอร์เจ ซีมีออน (พรรคขวาจัด AUR) ในรอบชี้ขาดด้วยคะแนน 53.60% (6.17 ล้านเสียง · กวาดบูคาเรสต์ ทรานซิลเวเนีย คลูช และพื้นที่ชนกลุ่มน้อยฮังการี) ต่อ 46.40% (5.34 ล้านเสียง)',
    noteEn: 'Following the annulled 2024 race, pro-EU independent Nicușor Dan rallied in the runoff to defeat AUR\'s George Simion 53.60% (6.17M, carrying Bucharest & Transylvania) to 46.40% (5.34M).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Romanian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งถาวรโรมาเนีย (AEP)',
    sourceLabelEn: 'Wikipedia / Permanent Electoral Authority of Romania (AEP)',
    mapCredit: 'geoBoundaries (ADM1 · 42 Counties)',
    turnout: 64.72,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    partyMeta: {
      DAN: { short: 'นีกูชอร์ ดัน (อิสระ)', en: 'Nicușor Dan (Ind.)', color: '#16A34A' },
      AUR: { short: 'ซีมีออน (AUR)', en: 'George Simion (AUR)', color: '#F59E0B' }
    },
    standings: [
      { code: 'DAN', pct: 53.60, votes: 6168642 },
      { code: 'AUR', pct: 46.40, votes: 5339053 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ro-2025.js — ผลเลือกตั้ง ปธน. โรมาเนีย 2025 รอบ 2 (42 มณฑล) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ro-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ro-2025.js'), dataOut, 'utf8');
  console.log(`RO data: 42/42 counties, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) URUGUAY (uy) — 19 Departments · Nov 24, 2024 Presidential Runoff
   ========================================================================== */
function buildUruguay() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC7, 'uy-adm1.geojson'), 'utf8'));
  const UY_TH = {
    'Montevideo': 'มอนเตวิเดโอ (เมืองหลวง)', 'Canelones': 'กาเนโลเนส', 'Maldonado': 'มัลโดนาโด (ปุนตาเดลเอสเต)',
    'Salto': 'ซัลโต', 'Paysandú': 'ไปซันดู', 'Colonia': 'โกโลเนีย', 'San José': 'ซานโฆเซ',
    'Rivera': 'ริเบรา', 'Tacuarembó': 'ตากัวเรมโบ', 'Cerro Largo': 'เซร์โรลาร์โก',
    'Artigas': 'อาร์ตีกัส', 'Soriano': 'โซเรียโน', 'Rocha': 'โรชา', 'Florida': 'ฟลอริดา',
    'Lavalleja': 'ลาบาเยฆา', 'Durazno': 'ดูรัซโน', 'Río Negro': 'ริโอเนโกร',
    'Treinta y Tres': 'เตรอินตาอีเตรส', 'Flores': 'ฟลอเรส'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Montevideo';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 2.0, 0, 0);
    regions.push({ id: raw, en: raw, th: UY_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'uy', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/uy.js — แผนที่ 19 จังหวัด อุรุกวัย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.uy=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/uy.js'), geoOut, 'utf8');
  console.log(`UY geo: ${regions.length} depts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC7, 'uy-2024.wiki'), 'utf8');
  const r2Idx = wiki.indexOf('Second round', wiki.indexOf('===By department==='));
  const tStart = wiki.lastIndexOf('{|', r2Idx);
  const tEnd = wiki.indexOf('\n|}', r2Idx);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  let sumFA = 0, sumPN = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const fV = parseIntSafe(cleanCell(lines[1].slice(1))), fP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const nV = parseIntSafe(cleanCell(lines[3].slice(1))), nP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    if (fP <= 0 || fP > 100 || nP <= 0 || nP > 100) throw new Error(`Bad UY pct in ${rid}: ${fP}/${nP}`);
    sumFA += fV; sumPN += nV;
    const cands = [
      { code: 'FA', name: 'ยามันดู ออร์ซี (Frente Amplio)', votes: fV, pct: fP },
      { code: 'PN', name: 'อัลบาโร เดลกาโด (Coalición Republicana)', votes: nV, pct: nP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: fV + nV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingUY = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`UY matched: ${Object.keys(regionStats).length}/19, Orsi:${sumFA} Delgado:${sumPN}, missing:`, missingUY);
  if (missingUY.length) throw new Error('Missing UY depts: ' + missingUY.join(', '));

  const dataObj = {
    code: 'uy', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีอุรุกวัย 2024 (รอบ 2)', titleEn: '2024 Uruguayan Presidential Runoff',
    dateTh: '24 พฤศจิกายน 2024 · ปธน. รอบชี้ขาด (19 จังหวัด)', dateEn: '24 November 2024 · Presidential Runoff (19 Departments)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (บังคับใช้สิทธิ · วาระ 5 ปี ห้ามลงสมัครติดต่อกัน)',
    systemEn: 'Direct two-round presidential election (Compulsory voting · non-consecutive 5-year term)',
    noteTh: 'ยามันดู ออร์ซี (แนวร่วมกว้าง Frente Amplio) พาฝ่ายซ้ายกลางกลับคืนสู่ทำเนียบประธานาธิบดีด้วยคะแนน 52.00% (1.21 ล้านเสียง · ชนะถล่มทลายในมอนเตวิเดโอและกาเนโลเนสซึ่งมีประชากรกว่าครึ่งประเทศ) เหนือ อัลบาโร เดลกาโด (แนวร่วมสาธารณรัฐ) 48.00% (1.12 ล้านเสียง) ด้วยยอดผู้ใช้สิทธิสูงถึง 89.4%',
    noteEn: 'Yamandú Orsi (Broad Front) returned the centre-left to power with 52.00% (1.21M, carried by Montevideo & Canelones) over Álvaro Delgado (Republican Coalition) at 48.00% (1.12M) on 89.4% turnout.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Uruguayan_general_election',
    sourceLabelTh: 'วิกิพีเดีย / ศาลเลือกตั้งอุรุกวัย (Corte Electoral)',
    sourceLabelEn: 'Wikipedia / Electoral Court of Uruguay',
    mapCredit: 'geoBoundaries (ADM1 · 19 Departments)',
    turnout: 89.36,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    partyMeta: {
      FA: { short: 'ออร์ซี (Frente Amplio)', en: 'Yamandú Orsi (Broad Front)', color: '#E11D48' },
      PN: { short: 'เดลกาโด (พรรคแห่งชาติ)', en: 'Álvaro Delgado (PN)', color: '#0EA5E9' }
    },
    standings: [
      { code: 'FA', pct: 52.00, votes: 1212833 },
      { code: 'PN', pct: 48.00, votes: 1119537 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/uy-2024.js — ผลเลือกตั้ง ปธน. อุรุกวัย 2024 รอบ 2 (19 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['uy-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/uy-2024.js'), dataOut, 'utf8');
  console.log(`UY data: 19/19 depts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) NEPAL (np) — 7 Provinces · Mar 5, 2026 House of Representatives (275 seats: 165 FPTP + 110 PR)
   ========================================================================== */
function buildNepal() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC7, 'np-adm1.geojson'), 'utf8'));
  const NP_META = {
    'Biratnagar':   ['KOS', 'โกศี (บิรัตนคร)', 'Koshi'],
    'Koshi':        ['KOS', 'โกศี (บิรัตนคร)', 'Koshi'],
    'Janakpur':     ['MAD', 'มเธศ (ชนกปุระ)', 'Madhesh'],
    'Madhesh':      ['MAD', 'มเธศ (ชนกปุระ)', 'Madhesh'],
    'Bagmati':      ['BAG', 'พากมตี (กาฐมาณฑุ)', 'Bagmati'],
    'Gandaki':      ['GAN', 'คัณฑกี (โปขรา)', 'Gandaki'],
    'Lumbini':      ['LUM', 'ลุมพินี', 'Lumbini'],
    'Karnali':      ['KAR', 'กรรณาลี', 'Karnali'],
    'Sudurpaschim': ['SUD', 'สุทูรปศจิม', 'Sudurpashchim'],
    'Sudurpashchim':['SUD', 'สุทูรปศจิม', 'Sudurpashchim']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = NP_META[raw];
    if (!m) throw new Error('Unknown NP province: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 2.2, 10, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.c[0] - b.c[0]); // West -> East along the Himalayas!
  const geoObj = { code: 'np', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/np.js — แผนที่ 7 รัฐ เนปาล */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.np=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/np.js'), geoOut, 'utf8');
  console.log(`NP geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC7, 'np-2026.wiki'), 'utf8');
  const pHead = wiki.indexOf('===Results by province===');
  const prStart = wiki.indexOf('{|', pHead), prEnd = wiki.indexOf('\n|}', prStart);
  const fptpStart = wiki.indexOf('{|', prEnd + 3), fptpEnd = wiki.indexOf('\n|}', fptpStart);
  const prTbl = wiki.slice(prStart, prEnd);
  const fptpTbl = wiki.slice(fptpStart, fptpEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['sudurpaschim'] = 'SUD';

  const prMap = {};
  const PR_COLS = ['RSP', 'NC', 'UML', 'NCP', 'SSP', 'RPP'];
  for (const row of prTbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 7) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    prMap[rid] = {};
    for (let i = 0; i < PR_COLS.length; i++) prMap[rid][PR_COLS[i]] = parseFloatSafe(cleanCell(lines[1 + i].slice(1)));
  }

  const partyMeta = {
    RSP: { short: 'ราษฎริยะ สวตันตระ (RSP · บาเลน ชาห์)', en: 'Rastriya Swatantra Party (RSP)', color: '#0EA5E9' },
    NC:  { short: 'เนปาลี คองเกรส (NC)', en: 'Nepali Congress (NC)', color: '#16A34A' },
    UML: { short: 'คอมมิวนิสต์ UML', en: 'CPN (UML)', color: '#DC2626' },
    NCP: { short: 'คอมมิวนิสต์เนปาล (NCP)', en: 'Nepali Communist Party (NCP)', color: '#991B1B' },
    SSP: { short: 'ศรัม สังสกฤติ (SSP)', en: 'Shram Sanskriti Party (SSP)', color: '#F59E0B' },
    RPP: { short: 'ราษฎริยะ ประชาตันตระ (RPP)', en: 'Rastriya Prajatantra Party (RPP)', color: '#8B5CF6' },
    IND: { short: 'อิสระ (Independent)', en: 'Independent', color: '#64748B' }
  };

  const FPTP_COLS = ['RSP', 'NC', 'UML', 'NCP', 'SSP', 'RPP', 'IND'];
  const regionStats = {};
  let sumFptp = 0;
  for (const row of fptpTbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 9) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const tot = parseIntSafe(cleanCell(lines[1].slice(1)));
    const mix = [];
    let rowSum = 0;
    for (let i = 0; i < FPTP_COLS.length; i++) {
      const s = parseIntSafe(cleanCell(lines[2 + i].slice(1)));
      rowSum += s;
      if (s > 0) mix.push({ code: FPTP_COLS[i], seats: s });
    }
    if (rowSum !== tot) throw new Error(`NP FPTP sum mismatch in ${rid}: ${rowSum} != ${tot}`);
    sumFptp += tot;
    mix.sort((a, b) => b.seats - a.seats);
    const pm = prMap[rid] || {};
    regionStats[rid] = {
      seats: tot,
      winner: mix[0].code,
      mix,
      candidates: mix.map(m => ({
        code: m.code,
        name: `${partyMeta[m.code].short} · ${m.seats} เขต`,
        pct: pm[m.code] != null ? pm[m.code] : Math.round(m.seats / tot * 1000) / 10
      }))
    };
  }
  const missingNP = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`NP matched: ${Object.keys(regionStats).length}/7, FPTP seats:${sumFptp}/165, missing:`, missingNP);
  if (missingNP.length || sumFptp !== 165) throw new Error(`NP check failed: missing=${missingNP}, fptp=${sumFptp}`);

  const standings = [
    { code: 'RSP', total: 182, pct: 47.84 },
    { code: 'NC',  total: 38,  pct: 16.24 },
    { code: 'UML', total: 25,  pct: 13.44 },
    { code: 'NCP', total: 17,  pct: 7.49 },
    { code: 'SSP', total: 7,   pct: 3.56 },
    { code: 'RPP', total: 5,   pct: 3.05 },
    { code: 'IND', total: 1,   pct: 1.0 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 275) throw new Error('NP total seats != 275');

  const dataObj = {
    code: 'np', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเนปาล 2026', titleEn: '2026 Nepalese General Election',
    dateTh: '5 มีนาคม 2026 · สภาผู้แทนฯ 275 ที่นั่ง', dateEn: '5 March 2026 · House of Representatives (275 seats)',
    systemTh: 'สภาผู้แทนฯ 275 ที่นั่ง (165 แบ่งเขต FPTP + 110 บัญชีรายชื่อเกณฑ์ 3% · เกณฑ์ชนะ 138)',
    systemEn: 'House of Representatives · 275 seats (165 FPTP + 110 PR with 3% threshold · 138 majority)',
    noteTh: 'แผ่นดินไหวทางการเมืองหลังกระแสคนรุ่นใหม่ปี 2025: พรรคคนรุ่นใหม่ RSP (นำโดย บาเลนทรา ชาห์) ชนะถล่มทลาย 182 จาก 275 ที่นั่ง (125 เขต + 57 สัดส่วน · เกือบแตะเสียง 2 ใน 3 ขาดเพียง 2 ที่นั่ง!) กวาด 6 จาก 7 รัฐ เหลือเพียงรัฐกรรณาลีที่พรรคเนปาลี คองเกรส (38 ที่นั่ง) ครองแชมป์',
    noteEn: 'In a political earthquake, the youth-driven Rastriya Swatantra Party (RSP) won a landslide 182/275 seats (125 FPTP + 57 PR, 2 short of a 2/3 supermajority), sweeping 6 of 7 provinces while Nepali Congress (38 seats) held Karnali.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Nepalese_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งเนปาล (ECN)',
    sourceLabelEn: 'Wikipedia / Election Commission of Nepal',
    mapCredit: 'geoBoundaries (ADM1 · 7 Provinces)',
    totalSeats: 275, majority: 138, turnout: 59.67,
    regionUnitTh: 'รัฐ', regionUnitEn: 'Provinces',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/np-2026.js — ผลเลือกตั้งทั่วไปเนปาล 2026 (7 รัฐ · 275 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['np-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/np-2026.js'), dataOut, 'utf8');
  console.log(`NP data: 7/7 provinces, 275/275 seats (165 FPTP), ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildNewZealand();
buildPortugal();
buildRomania();
buildUruguay();
buildNepal();
console.log('\nALL 5 BATCH-7 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['nz-2026', 'np-2026']);
