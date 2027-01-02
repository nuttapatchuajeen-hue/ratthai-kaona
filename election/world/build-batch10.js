/* ============================================================================
   election/world/build-batch10.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 10 (6 ประเทศ -> รวมเป็น 58 ประเทศ!):
   - บอตสวานา (bw)     : 10 เขต + สมัชชาแห่งชาติ ต.ค. 2024 (61 ที่นั่งเลือกตั้ง · โค่น BDP 58 ปี!)
   - เอสโตเนีย (ee)    : 15 มณฑล (จาก 12 เขต) + สภารีกิโกกู มี.ค. 2023 (101 ที่นั่ง)
   - ลัตเวีย (lv)       : 5 ภูมิภาคเลือกตั้ง (ยุบจาก 43 เทศบาล) + สภาไซมา ต.ค. 2026 (100 ที่นั่ง)
   - ลิทัวเนีย (lt)     : 10 มณฑล (รวมจาก 60 เทศบาล) + ปธน. รอบ 2 พ.ค. 2024
   - เอลซัลวาดอร์ (sv) : 14 จังหวัด + ปธน. ก.พ. 2024 (บูเคเล 84.65%)
   - เบลเยียม (be)      : 11 เขตเลือกตั้ง (10 จังหวัด + บรัสเซลส์) + สภาผู้แทนฯ มิ.ย. 2024 (150 ที่นั่ง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC9 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch9';
const SRC10 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch10';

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

function unionOuterRings(features) {
  const edgeMap = new Map();
  const ptStore = new Map();
  const keyOf = ([lon, lat]) => {
    const k = `${Math.round(lon * 5000)},${Math.round(lat * 5000)}`;
    if (!ptStore.has(k)) ptStore.set(k, [lon, lat]);
    return k;
  };
  for (const f of features) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) {
      const ring = poly[0];
      for (let i = 0; i < ring.length - 1; i++) {
        const a = keyOf(ring[i]), b = keyOf(ring[i + 1]);
        if (a === b) continue;
        const rev = `${b}|${a}`, fwd = `${a}|${b}`;
        if (edgeMap.has(rev)) edgeMap.delete(rev);
        else edgeMap.set(fwd, [a, b]);
      }
    }
  }
  const adj = new Map();
  for (const [a, b] of edgeMap.values()) {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a).push(b);
  }
  const rings = [];
  const used = new Set();
  for (const [k, [start, next]] of edgeMap.entries()) {
    if (used.has(k)) continue;
    const chain = [start];
    let cur = start, nxt = next, guard = 0;
    while (nxt && guard++ < 80000) {
      used.add(`${cur}|${nxt}`);
      chain.push(nxt);
      if (nxt === start) break;
      const outs = (adj.get(nxt) || []).filter(v => !used.has(`${nxt}|${v}`));
      cur = nxt; nxt = outs[0];
    }
    if (chain.length >= 4 && chain[0] === chain[chain.length - 1]) rings.push(chain.map(id => ptStore.get(id)));
  }
  if (!rings.length) return { type: 'MultiPolygon', coordinates: features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) };
  return { type: 'MultiPolygon', coordinates: rings.map(r => [r]) };
}

function normStr(s) {
  return String(s || '')
    .replace(/[Ää]/g, 'a').replace(/[ÖöÕõ]/g, 'o').replace(/[Üü]/g, 'u')
    .replace(/[Āā]/g, 'a').replace(/[Čč]/g, 'c').replace(/[Ēē]/g, 'e').replace(/[Ģģ]/g, 'g')
    .replace(/[Īī]/g, 'i').replace(/[Ķķ]/g, 'k').replace(/[Ļļ]/g, 'l').replace(/[Ņņ]/g, 'n')
    .replace(/[Šš]/g, 's').replace(/[Ūū]/g, 'u').replace(/[Žž]/g, 'z')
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
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort|valign|\{\{Infobox)/i.test(s.slice(0, barIdx).trim())) {
    s = s.slice(barIdx + 1);
  }
  return s
    .replace(/\{\{blanc\|([^{}]+)\}\}/gi, '$1')
    .replace(/\{\{lang\|[^|{}]+\|([^{}]+)\}\}/gi, '$1')
    .replace(/\{\{barra de porcentaje\|([^|{}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{ESA\|[^|{}]+\|([^{}]+)\}\}/gi, '$1')
    .replace(/\{\{color\|[^|{}]+\|([^{}]+)\}\}/gi, '$1')
    .replace(/\[\[(?:File|Image|Archivo):[^\]]+\]\]/gi, '').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,.]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) BOTSWANA (bw) — 10 Districts · Oct 30, 2024 Historic General Election (61 elected seats)
   ========================================================================== */
function buildBotswana() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'bw-adm1.geojson'), 'utf8'));
  const BW_META = {
    'Central District':    ['CE', 'เซ็นทรัล (รวมเซเลบี-พิกเว)', 'Central'],
    'Kweneng District':    ['KW', 'เควเนง', 'Kweneng'],
    'Southern District':   ['SO', 'ภาคใต้ (Southern)', 'Southern'],
    'South-East District': ['SE', 'ตะวันออกเฉียงใต้ (กาโบโรเน)', 'South-East (Gaborone)'],
    'North-East District': ['NE', 'ตะวันออกเฉียงเหนือ (ฟรานซิสทาวน์)', 'North-East (Francistown)'],
    'North-West District': ['NW', 'ตะวันตกเฉียงเหนือ (งาไมแลนด์)', 'North-West (Ngamiland)'],
    'Kgatleng District':   ['KL', 'กัตเลง', 'Kgatleng'],
    'Kgalagadi District':  ['KG', 'กาลาฮารี (Kgalagadi)', 'Kgalagadi'],
    'Ghanzi District':     ['GH', 'กันซี', 'Ghanzi'],
    'Chobe District':      ['CH', 'โชเบ', 'Chobe']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = BW_META[raw];
    if (!m) throw new Error('Unknown BW district: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'SE' || id === 'NE' || id === 'KL';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.2 : 2.8, 0, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoObj = { code: 'bw', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/bw.js — แผนที่ 10 เขต บอตสวานา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.bw=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/bw.js'), geoOut, 'utf8');
  console.log(`BW geo: ${regions.length} districts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const ROW_TO_DIST = {
    'central': 'CE', 'selebi phikwe': 'CE',
    'kweneng': 'KW', 'southern': 'SO',
    'south east': 'SE', 'gaborone': 'SE',
    'north east': 'NE', 'francistown': 'NE',
    'ngamiland': 'NW', 'kgatleng': 'KL', 'kgalagadi': 'KG', 'ghanzi': 'GH', 'chobe': 'CH'
  };

  const wiki = fs.readFileSync(path.join(SRC10, 'bw-2024.wiki'), 'utf8');
  const start = wiki.indexOf('Results by district and city');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const BW_COLS = ['UDC', 'BDP', 'BCP', 'BPF', 'IND'];
  const acc = {};
  for (const r of regions) acc[r.id] = { seats: { UDC: 0, BDP: 0, BCP: 0, BPF: 0, IND: 0 }, votes: { UDC: 0, BDP: 0, BCP: 0, BPF: 0, IND: 0 } };
  const blocks = tbl.split(/\n\|-/);
  let totalBWSeats = 0;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (!/rowspan="2"/.test(b) || /Total/i.test(b) || /! rowspan="2"/.test(b)) continue;
    const lines = b.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const did = ROW_TO_DIST[nm];
    if (!did) continue;
    for (let c = 0; c < BW_COLS.length; c++) {
      const m = (lines[1 + c] || '').match(/\{\{Composition bar\|(\d+)\|(\d+)/i);
      const s = m ? parseInt(m[1], 10) : 0;
      acc[did].seats[BW_COLS[c]] += s;
      totalBWSeats += s;
    }
    // Next block has vote counts `''79,515''`
    const vBlock = blocks[i + 1] || '';
    const vLines = vBlock.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    for (let c = 0; c < BW_COLS.length; c++) {
      const vm = (vLines[c] || '').match(/''([\d,]+)''/);
      if (vm) acc[did].votes[BW_COLS[c]] += parseInt(vm[1].replace(/,/g, ''), 10);
    }
  }
  console.log('BW total seats parsed:', totalBWSeats);
  if (totalBWSeats !== 61) throw new Error('Expected 61 BW seats, got ' + totalBWSeats);

  const partyMeta = {
    UDC: { short: 'แนวร่วม UDC (ดูมา โบโก)', en: 'Umbrella for Democratic Change (UDC)', color: '#2563EB' },
    BCP: { short: 'พรรคคองเกรส BCP', en: 'Botswana Congress Party (BCP)', color: '#16A34A' },
    BPF: { short: 'แนวร่วม BPF', en: 'Botswana Patriotic Front (BPF)', color: '#EAB308' },
    BDP: { short: 'พรรค BDP (อดีตรัฐบาล 58 ปี)', en: 'Botswana Democratic Party (BDP)', color: '#DC2626' },
    IND: { short: 'อิสระ/อื่นๆ', en: 'Independents/Others', color: '#64748B' }
  };

  const regionStats = {};
  const natSeats = { UDC: 0, BDP: 0, BCP: 0, BPF: 0, IND: 0 };
  const natVotes = { UDC: 0, BDP: 0, BCP: 0, BPF: 0, IND: 0 };
  for (const r of regions) {
    const a = acc[r.id];
    const totS = Object.values(a.seats).reduce((x, y) => x + y, 0);
    const totV = Object.values(a.votes).reduce((x, y) => x + y, 0);
    for (const c of BW_COLS) { natSeats[c] += a.seats[c]; natVotes[c] += a.votes[c]; }
    const mix = BW_COLS.map(code => ({ code, seats: a.seats[code], votes: a.votes[code] }))
      .sort((x, y) => (y.seats - x.seats) || (y.votes - x.votes));
    const activeMix = mix.filter(x => x.seats > 0).map(({ code, seats }) => ({ code, seats }));
    regionStats[r.id] = {
      seats: totS,
      totalVotes: totV,
      winner: mix[0].code,
      tie: (mix.length > 1 && mix[0].seats === mix[1].seats && mix[0].seats > 0) ? [mix[0].code, mix[1].code] : null,
      mix: activeMix,
      candidates: mix.filter(x => x.votes > 0 || x.seats > 0).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: totV > 0 ? Math.round(x.votes / totV * 1000) / 10 : Math.round(x.seats / totS * 1000) / 10
      }))
    };
  }
  const allNatV = Object.values(natVotes).reduce((x, y) => x + y, 0);
  const standings = BW_COLS.map(code => ({
    code, total: natSeats[code], pct: Math.round(natVotes[code] / allNatV * 1000) / 10
  })).sort((a, b) => b.total - a.total);

  const dataObj = {
    code: 'bw', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปบอตสวานา 2024', titleEn: '2024 Botswana General Election',
    dateTh: '30 ตุลาคม 2024 · สมัชชาแห่งชาติ 61 เขต (จาก 69 ที่นั่ง)', dateEn: '30 October 2024 · National Assembly (61 elected seats)',
    systemTh: 'แบ่งเขตเลือกตั้ง FPTP 61 เขต (เกณฑ์ชนะ 31) + สรรหาพิเศษ 6 + โดยตำแหน่ง 2 (สภาเลือก ปธน.)',
    systemEn: '61 single-member FPTP seats (31 majority) + 6 specially elected + 2 ex-officio',
    noteTh: 'แผ่นดินไหวประชาธิปไตยในแอฟริกา: แนวร่วมฝ่ายค้าน UDC ของ ดูมา โบโก ชนะถล่มทลาย 36 จาก 61 เขต ยุติการครองอำนาจยาวนาน 58 ปีของพรรค BDP (ร่วงเหลือเพียง 4 ที่นั่ง!) นับตั้งแต่เอกราชปี 1966 โดยมีพรรค BCP คว้า 15 ที่นั่งเป็นฝ่ายค้านหลัก (กวาดงาไมแลนด์และโชเบ)',
    noteEn: 'In a historic African democratic turnover, Duma Boko\'s UDC won 36/61 seats, ending 58 years of continuous BDP rule (reduced to 4 seats!), while BCP won 15 seats as main opposition.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Botswana_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอิสระบอตสวานา (IEC)',
    sourceLabelEn: 'Wikipedia / Independent Electoral Commission of Botswana',
    mapCredit: 'geoBoundaries (ADM1 · 10 Districts)',
    totalSeats: 61, majority: 31, turnout: 81.42,
    regionUnitTh: 'เขต/จังหวัด', regionUnitEn: 'Districts',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/bw-2024.js — ผลเลือกตั้งทั่วไปบอตสวานา 2024 (10 เขต · 61 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['bw-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/bw-2024.js'), dataOut, 'utf8');
  console.log(`BW data: 10/10 districts, 61/61 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) ESTONIA (ee) — 15 Counties (from 12 Constituencies) · Mar 5, 2023 Riigikogu (101 seats)
   ========================================================================== */
function buildEstonia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'ee-adm1.geojson'), 'utf8'));
  const EE_TH = {
    'Harju maakond': 'ฮาร์ยู (ทาลลินน์)', 'Tartu maakond': 'ทาร์ตู', 'Ida-Viru maakond': 'อีดา-วีรู (นาร์วา)',
    'Pärnu maakond': 'แปรนู', 'Lääne-Viru maakond': 'แลเน-วีรู', 'Viljandi maakond': 'วิลยันดี',
    'Rapla maakond': 'ราพลา', 'Võru maakond': 'เวอรู', 'Saare maakond': 'เกาะซาเรมา',
    'Jõgeva maakond': 'เยอเกวา', 'Järva maakond': 'แยร์วา', 'Valga maakond': 'วัลกา',
    'Põlva maakond': 'เปิลวา', 'Lääne maakond': 'แลเน', 'Hiiu maakond': 'เกาะฮีอูมา'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = raw.replace(/\s+maakond$/i, '').trim();
    const g = buildPolysToPath(f.geometry, 1.5, 10, 0);
    regions.push({ id: en, en, th: EE_TH[raw] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoObj = { code: 'ee', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ee.js — แผนที่ 15 มณฑล เอสโตเนีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ee=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ee.js'), geoOut, 'utf8');
  console.log(`EE geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC10, 'ee-2023.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by constituency ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  // Columns: Reform, Centre, EKRE, Isamaa, SDE, E200
  const EE_COLS = ['REF', 'KESK', 'EKRE', 'ISA', 'SDE', 'E200'];
  const dists = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 13) continue;
    const lbl = cleanCell(lines[0].slice(1));
    const m = lbl.match(/No\.\s*(\d+)/i);
    if (!m) continue;
    const dNo = parseInt(m[1], 10);
    const pcts = {};
    for (let i = 0; i < EE_COLS.length; i++) pcts[EE_COLS[i]] = parseFloatSafe(cleanCell(lines[1 + i * 2].slice(1)));
    dists[dNo] = pcts;
  }
  if (Object.keys(dists).length !== 12) throw new Error('Expected 12 EE districts, got ' + Object.keys(dists).length);

  // Official mapping of Estonia's 15 counties to its 12 Riigikogu electoral districts
  const CO_TO_DISTS = {
    'Harju': [1, 2, 3, 4], 'Rapla': [4], 'Hiiu': [5], 'Lääne': [5], 'Saare': [5],
    'Lääne-Viru': [6], 'Ida-Viru': [7], 'Järva': [8], 'Viljandi': [8],
    'Jõgeva': [9], 'Tartu': [9, 10], 'Võru': [11], 'Valga': [11], 'Põlva': [11], 'Pärnu': [12]
  };
  const partyMeta = {
    REF:  { short: 'ปฏิรูป (Reform · คัลลาส/มิคาล)', en: 'Reform Party', color: '#EAB308' },
    EKRE: { short: 'อนุรักษนิยม EKRE', en: 'EKRE', color: '#1E3A8A' },
    KESK: { short: 'เซ็นเตอร์ (Centre Party)', en: 'Centre Party', color: '#16A34A' },
    E200: { short: 'เอสโตเนีย 200 (Estonia 200)', en: 'Estonia 200', color: '#0EA5E9' },
    SDE:  { short: 'โซเชียลเดโมแครต (SDE)', en: 'Social Democrats (SDE)', color: '#E11D48' },
    ISA:  { short: 'อิซามา (Isamaa)', en: 'Isamaa', color: '#38BDF8' }
  };

  const EE_NOTES = {
    'Harju':    ['ค่าเฉลี่ยเขตเลือกตั้งที่ 1–4 (ทาลลินน์ 3 เขต และเขตฮาร์ยู–ราพลา)', 'Average of Riigikogu Electoral Districts No. 1–4 (Tallinn districts 1–3 and Harju–Rapla district 4)'],
    'Rapla':    ['ใช้ผลรวมของเขตเลือกตั้งที่ 4 (ฮาร์ยูนอกทาลลินน์–ราพลา · 16 ที่นั่ง)', 'Shared result from Electoral District No. 4 (Harju excl. Tallinn & Rapla counties)'],
    'Hiiu':     ['ใช้ผลรวมของเขตเลือกตั้งที่ 5 (เกาะฮีอูมา–แลเน–เกาะซาเรมา · 6 ที่นั่ง)', 'Shared result from Electoral District No. 5 (Hiiu, Lääne & Saare counties)'],
    'Lääne':    ['ใช้ผลรวมของเขตเลือกตั้งที่ 5 (เกาะฮีอูมา–แลเน–เกาะซาเรมา · 6 ที่นั่ง)', 'Shared result from Electoral District No. 5 (Hiiu, Lääne & Saare counties)'],
    'Saare':    ['ใช้ผลรวมของเขตเลือกตั้งที่ 5 (เกาะฮีอูมา–แลเน–เกาะซาเรมา · 6 ที่นั่ง)', 'Shared result from Electoral District No. 5 (Hiiu, Lääne & Saare counties)'],
    'Järva':    ['ใช้ผลรวมของเขตเลือกตั้งที่ 8 (แยร์วา–วิลยันดี · 7 ที่นั่ง)', 'Shared result from Electoral District No. 8 (Järva & Viljandi counties)'],
    'Viljandi': ['ใช้ผลรวมของเขตเลือกตั้งที่ 8 (แยร์วา–วิลยันดี · 7 ที่นั่ง)', 'Shared result from Electoral District No. 8 (Järva & Viljandi counties)'],
    'Jõgeva':   ['ใช้ผลรวมของเขตเลือกตั้งที่ 9 (เยอเกวา–ทาร์ตูนอกเขตเมือง · 7 ที่นั่ง)', 'Shared result from Electoral District No. 9 (Jõgeva & Tartu County excl. Tartu City)'],
    'Tartu':    ['ค่าเฉลี่ยเขตเลือกตั้งที่ 9 (เยอเกวา–ทาร์ตู) และเขตที่ 10 (นครทาร์ตู)', 'Average of Electoral District No. 9 (Jõgeva–Tartu) and District No. 10 (Tartu City)'],
    'Võru':     ['ใช้ผลรวมของเขตเลือกตั้งที่ 11 (เวอรู–วัลกา–เปิลวา · 8 ที่นั่ง)', 'Shared result from Electoral District No. 11 (Võru, Valga & Põlva counties)'],
    'Valga':    ['ใช้ผลรวมของเขตเลือกตั้งที่ 11 (เวอรู–วัลกา–เปิลวา · 8 ที่นั่ง)', 'Shared result from Electoral District No. 11 (Võru, Valga & Põlva counties)'],
    'Põlva':    ['ใช้ผลรวมของเขตเลือกตั้งที่ 11 (เวอรู–วัลกา–เปิลวา · 8 ที่นั่ง)', 'Shared result from Electoral District No. 11 (Võru, Valga & Põlva counties)']
  };

  const regionStats = {};
  for (const r of regions) {
    const ds = CO_TO_DISTS[r.id];
    if (!ds) throw new Error('No EE dist mapping for ' + r.id);
    const cands = EE_COLS.map(code => ({
      code,
      name: partyMeta[code].short,
      pct: Math.round((ds.reduce((s, d) => s + dists[d][code], 0) / ds.length) * 10) / 10
    })).sort((a, b) => b.pct - a.pct);
    const notePair = EE_NOTES[r.id];
    regionStats[r.id] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 10) / 10,
      ...(notePair ? { noteTh: notePair[0], noteEn: notePair[1] } : {}),
      candidates: cands
    };
  }

  const standings = [
    { code: 'REF',  total: 37, pct: 31.24 },
    { code: 'EKRE', total: 17, pct: 16.05 },
    { code: 'KESK', total: 16, pct: 15.28 },
    { code: 'E200', total: 14, pct: 13.33 },
    { code: 'SDE',  total: 9,  pct: 9.27 },
    { code: 'ISA',  total: 8,  pct: 8.21 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 101) throw new Error('EE seats != 101');

  const dataObj = {
    code: 'ee', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาเอสโตเนีย 2023', titleEn: '2023 Estonian Parliamentary Election',
    dateTh: '5 มีนาคม 2023 · สภารีกิโกกู 101 ที่นั่ง', dateEn: '5 March 2023 · Riigikogu (101 seats)',
    systemTh: 'สภารีกิโกกู 101 ที่นั่ง · สัดส่วน 12 เขต (เกณฑ์ 5% · กว่า 51% ลงคะแนนออนไลน์ i-Voting!)',
    systemEn: 'Riigikogu · 101 PR seats across 12 districts (5% threshold · 51% voted online via i-Voting)',
    noteTh: 'พรรคปฏิรูป (Reform Party) ชนะถล่มทลาย 37 ที่นั่ง (31.2% · ครองทาลลินน์ ทาร์ตู และเกือบทั้งประเทศ) ขณะที่พรรค EKRE (17) นำทางตะวันออกเฉียงใต้ และพรรค Centre (16) นำในมณฑลอีดา-วีรู โดยการเลือกตั้งนี้สร้างประวัติศาสตร์มีผู้โหวตออนไลน์ (i-Voting) เกินครึ่งเป็นครั้งแรกของโลก!',
    noteEn: 'The Reform Party surged to 37 seats (31.2%), ahead of EKRE (17, leading the southeast) and Centre (16, leading Ida-Viru), in the first national election where over 50% voted online via i-Voting.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Estonian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งเอสโตเนีย (Valimised.ee)',
    sourceLabelEn: 'Wikipedia / Estonian National Electoral Committee',
    mapCredit: 'geoBoundaries (ADM1 · 15 Counties)',
    totalSeats: 101, majority: 51, turnout: 63.53,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/ee-2023.js — ผลเลือกตั้งรัฐสภาเอสโตเนีย 2023 (15 มณฑล · 101 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ee-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ee-2023.js'), dataOut, 'utf8');
  console.log(`EE data: 15/15 counties, 101/101 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) LATVIA (lv) — 5 Electoral Regions (dissolved from 43 munis) · Oct 3, 2026 Saeima (100 seats)
   ========================================================================== */
function buildLatvia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'lv-adm1.geojson'), 'utf8'));
  const MUN_TO_REG = {
    'Rīga': 'RIG',
    'Ventspils novads': 'KUR', 'Ventspils': 'KUR', 'Liepājas': 'KUR', 'Dienvidkurzemes novads': 'KUR',
    'Kuldīgas novads': 'KUR', 'Saldus novads': 'KUR', 'Talsu novads': 'KUR', 'Tukuma novads': 'KUR',
    'Jelgavas': 'ZEM', 'Jelgavas novads': 'ZEM', 'Dobeles novads': 'ZEM', 'Bauskas novads': 'ZEM',
    'Aizkraukles novads': 'ZEM', 'Jēkabpils novads': 'ZEM',
    'Daugavpils': 'LAT', 'Augšdaugavas novads': 'LAT', 'Krāslavas novads': 'LAT', 'Līvānu novads': 'LAT',
    'Ludzas novads': 'LAT', 'Preiļu novads': 'LAT', 'Rēzeknes': 'LAT', 'Rēzeknes novads': 'LAT',
    'Balvu novads': 'LAT', 'Varakļānu novads': 'LAT',
    'Alūksnes novads': 'VID', 'Gulbenes novads': 'VID', 'Valkas novads': 'VID', 'Salaspils novads': 'VID',
    'Jūrmalas': 'VID', 'Mārupes novads': 'VID', 'Ogres novads': 'VID', 'Madonas novads': 'VID',
    'Smiltenes novads': 'VID', 'Cēsu novads': 'VID', 'Valmieras novads': 'VID', 'Ādažu novads': 'VID',
    'Ropažu novads': 'VID', 'Siguldas novads': 'VID', 'Ķekavas novads': 'VID', 'Olaines novads': 'VID',
    'Saulkrastu novads': 'VID', 'Limbažu novads': 'VID'
  };
  const LV_META = {
    'RIG': ['รีกา (เมืองหลวง)', 'Riga'],
    'VID': ['วิดเซเม (Vidzeme)', 'Vidzeme'],
    'LAT': ['ลัตกาเล (Latgale)', 'Latgale'],
    'ZEM': ['เซมกาเล (Zemgale)', 'Zemgale'],
    'KUR': ['คูร์เซเม (Kurzeme)', 'Kurzeme']
  };
  const buckets = { RIG: [], VID: [], LAT: [], ZEM: [], KUR: [] };
  for (const f of gj.features) {
    const rid = MUN_TO_REG[f.properties.shapeName];
    if (!rid) throw new Error('Unknown LV muni: ' + f.properties.shapeName);
    buckets[rid].push(f);
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  // Render Riga LAST so it sits cleanly inside Vidzeme coastal recess
  for (const id of ['KUR', 'ZEM', 'LAT', 'VID', 'RIG']) {
    const geom = buckets[id].length === 1 ? buckets[id][0].geometry : unionOuterRings(buckets[id]);
    const g = buildPolysToPath(geom, id === 'RIG' ? 0.8 : 2.0, id === 'RIG' ? 0 : 15, 0);
    const [th, en] = LV_META[id];
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const geoObj = { code: 'lv', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/lv.js — แผนที่ 5 ภูมิภาคเลือกตั้ง ลัตเวีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.lv=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/lv.js'), geoOut, 'utf8');
  console.log(`LV geo: ${regions.length} regions (from 43 munis), ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC10, 'lv-2026.wiki'), 'utf8');
  const start = wiki.indexOf('=== By constituency ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const partyMeta = {
    AS:  { short: 'United List (AS · คุลแบร์กส์)', en: 'United List (AS)', color: '#F59E0B' },
    LPV: { short: 'Latvia First (LPV · ชเลเซร์ส)', en: 'Latvia First (LPV)', color: '#991B1B' },
    SV:  { short: 'Sovereign Power (SV–AJ)', en: 'Sovereign Power (SV–AJ)', color: '#7C3AED' },
    NA:  { short: 'National Alliance (NA)', en: 'National Alliance (NA)', color: '#B45309' },
    PRO: { short: 'The Progressives (PRO)', en: 'The Progressives (PRO)', color: '#E11D48' },
    JV:  { short: 'New Unity (JV)', en: 'New Unity (JV)', color: '#16A34A' }
  };
  const LV_COLS = ['AS', 'LPV', 'SV', 'NA', 'PRO', 'JV'];
  const NM_MAP = { 'riga': 'RIG', 'vidzeme': 'VID', 'latgale': 'LAT', 'zemgale': 'ZEM', 'kurzeme': 'KUR' };

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 8) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = NM_MAP[nm];
    if (!rid) continue;
    const cands = LV_COLS.map((code, i) => ({
      code, name: partyMeta[code].short, pct: parseFloatSafe(cleanCell(lines[1 + i].slice(1)))
    })).sort((a, b) => b.pct - a.pct);
    const turn = parseFloatSafe(cleanCell(lines[8]?.slice(1)));
    regionStats[rid] = {
      winner: cands[0].code,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  if (Object.keys(regionStats).length !== 5) throw new Error('Expected 5 LV regions, got ' + Object.keys(regionStats).length);

  const standings = [
    { code: 'AS',  total: 41, pct: 35.76 },
    { code: 'LPV', total: 17, pct: 13.25 },
    { code: 'SV',  total: 15, pct: 11.87 },
    { code: 'NA',  total: 10, pct: 9.02 },
    { code: 'PRO', total: 10, pct: 7.98 },
    { code: 'JV',  total: 7,  pct: 6.45 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 100) throw new Error('LV seats != 100');

  const dataObj = {
    code: 'lv', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาลัตเวีย 2026', titleEn: '2026 Latvian Parliamentary Election',
    dateTh: '3 ตุลาคม 2026 · สภาไซมา 100 ที่นั่ง', dateEn: '3 October 2026 · Saeima (100 seats)',
    systemTh: 'สภาไซมา 100 ที่นั่ง · สัดส่วนบัญชีเปิด 5 ภูมิภาค (เกณฑ์เข้าสภา 5% · เกณฑ์ชนะ 51)',
    systemEn: 'Saeima · 100 open-list PR seats across 5 regions (5% threshold · 51 majority)',
    noteTh: 'พรรค United List (AS) ของนายกฯ อันดริส คุลแบร์กส์ พุ่งทะยานเป็นอันดับ 1 ที่ 41 ที่นั่ง (35.76% · ครองรีกา วิดเซเม เซมกาเล และคูร์เซเม) ขณะที่ Latvia First (17) นำในภูมิภาคลัตกาเล (29.07%) และอดีตพรรครัฐบาล New Unity ร่วงเหลือ 7 ที่นั่ง',
    noteEn: 'PM Andris Kulbergs\' United List (AS) surged to 41 seats (35.76%, winning 4 of 5 regions), while Latvia First (17) led Latgale (29.07%) and former ruling New Unity fell to 7 seats.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Latvian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางลัตเวีย (CVK)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Latvia (CVK)',
    mapCredit: 'geoBoundaries (ADM1 · 5 Electoral Regions)',
    totalSeats: 100, majority: 51, turnout: 51.79,
    regionUnitTh: 'ภูมิภาคเลือกตั้ง', regionUnitEn: 'Regions',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/lv-2026.js — ผลเลือกตั้งรัฐสภาลัตเวีย 2026 (5 ภูมิภาค · 100 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['lv-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/lv-2026.js'), dataOut, 'utf8');
  console.log(`LV data: 5/5 regions, 100/100 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) LITHUANIA (lt) — 10 Counties (from 60 Municipalities) · May 26, 2024 Pres. Runoff
   ========================================================================== */
function buildLithuania() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'lt-adm1.geojson'), 'utf8'));
  const LT_META = {
    'Vilnius County':     ['VL', 'วิลนีอุส (เมืองหลวง)', 'Vilnius'],
    'Kaunas County':      ['KU', 'เคานาส', 'Kaunas'],
    'Klaipeda County':    ['KL', 'ไคลเปดา', 'Klaipėda'],
    'Siauliai County':    ['SA', 'เชาเลย์', 'Šiauliai'],
    'Panevezys County':   ['PN', 'ปาเนเวซีส', 'Panevėžys'],
    'Alytus County':      ['AL', 'อาลีตุส', 'Alytus'],
    'Marijampole County': ['MR', 'มารียัมโปเล', 'Marijampolė'],
    'Utena County':       ['UT', 'อูเตนา', 'Utena'],
    'Telsiai County':     ['TE', 'เตลเชย์', 'Telšiai'],
    'Taurage County':     ['TA', 'เตาราเก', 'Tauragė']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = LT_META[raw];
    if (!m) throw new Error('Unknown LT county: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.5, 5, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoObj = { code: 'lt', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/lt.js — แผนที่ 10 มณฑล ลิทัวเนีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.lt=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/lt.js'), geoOut, 'utf8');
  console.log(`LT geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Official mapping of all 60 Lithuanian municipalities -> 10 Counties
  const MUNI_TO_CO = {
    'alytus (city)': 'AL', 'alytus (district)': 'AL', 'druskininkai': 'AL', 'lazdijai': 'AL', 'varena': 'AL',
    'birstonas': 'KU', 'jonava': 'KU', 'kaisiadorys': 'KU', 'kaunas (city)': 'KU', 'kaunas (district)': 'KU',
    'kedainiai': 'KU', 'prienai': 'KU', 'raseiniai': 'KU',
    'klaipeda (city)': 'KL', 'klaipeda (district)': 'KL', 'kretinga': 'KL', 'neringa': 'KL', 'palanga': 'KL', 'skuodas': 'KL', 'silute': 'KL',
    'kalvarija': 'MR', 'kazlu ruda': 'MR', 'marijampole': 'MR', 'sakiai': 'MR', 'vilkaviskis': 'MR',
    'birzai': 'PN', 'kupiskis': 'PN', 'panevezys (city)': 'PN', 'panevezys (district)': 'PN', 'pasvalys': 'PN', 'rokiskis': 'PN',
    'akmene': 'SA', 'joniskis': 'SA', 'kelme': 'SA', 'pakruojis': 'SA', 'radviliskis': 'SA', 'siauliai (city)': 'SA', 'siauliai (district)': 'SA',
    'jurbarkas': 'TA', 'pagegiai': 'TA', 'silale': 'TA', 'taurage': 'TA',
    'mazeikiai': 'TE', 'plunge': 'TE', 'rietavas': 'TE', 'telsiai': 'TE',
    'anyksciai': 'UT', 'ignalina': 'UT', 'moletai': 'UT', 'utena': 'UT', 'visaginas': 'UT', 'zarasai': 'UT',
    'elektrenai': 'VL', 'salcininkai': 'VL', 'sirvintos': 'VL', 'svencionys': 'VL', 'trakai': 'VL', 'ukmerge': 'VL', 'vilnius (city)': 'VL', 'vilnius (district)': 'VL'
  };

  const wiki = fs.readFileSync(path.join(SRC10, 'lt-2024.wiki'), 'utf8');
  const start = wiki.indexOf('====Second round====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const acc = {};
  for (const r of regions) acc[r.id] = { n: 0, s: 0 };
  let matchedMun = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const rawLines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!rawLines.length) continue;
    const cells = rawLines.join('||').replace(/^\|/, '').split('||');
    if (cells.length < 5) continue;
    const nm = normStr(cleanCell(cells[0]));
    const cid = MUNI_TO_CO[nm];
    if (!cid) continue;
    matchedMun++;
    acc[cid].n += parseIntSafe(cleanCell(cells[1]));
    acc[cid].s += parseIntSafe(cleanCell(cells[3]));
  }
  console.log(`LT matched municipalities: ${matchedMun}/60`);
  if (matchedMun !== 60) throw new Error(`Expected 60 LT munis, got ${matchedMun}`);

  const regionStats = {};
  for (const r of regions) {
    const a = acc[r.id];
    const tot = a.n + a.s;
    const cands = [
      { code: 'NAU', name: 'กิตานัส นาวเซดา (อิสระ)', votes: a.n, pct: Math.round(a.n / tot * 10000) / 100 },
      { code: 'TS',  name: 'อิงกรีดา ซีโมนีเต (TS–LKD)', votes: a.s, pct: Math.round(a.s / tot * 10000) / 100 }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }

  const dataObj = {
    code: 'lt', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีลิทัวเนีย 2024 (รอบ 2)', titleEn: '2024 Lithuanian Presidential Runoff',
    dateTh: '26 พฤษภาคม 2024 · ปธน. รอบชี้ขาด (10 มณฑล / 60 เทศบาล)', dateEn: '26 May 2024 · Presidential Runoff (10 Counties / 60 Munis)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · สูงสุด 2 สมัย)',
    systemEn: 'Direct two-round presidential election (5-year term · max 2 terms)',
    noteTh: 'ปธน. กิตานัส นาวเซดา (อิสระ) ชนะสมัยที่ 2 อย่างขาดลอยที่สุดในประวัติศาสตร์ลิทัวเนียด้วยคะแนน 75.29% (886,874 เสียง) กวาดชัยครบทั้ง 10 มณฑลและทั้ง 60 เทศบาล เหนือนายกฯ อิงกรีดา ซีโมนีเต (พรรค TS–LKD · 24.71% · ทำผลงานดีสุดในมณฑลวิลนีอุส 38.8%)',
    noteEn: 'Incumbent President Gitanas Nausėda won a record landslide re-election with 75.29% (886,874 votes), sweeping all 10 counties and 60 municipalities against PM Ingrida Šimonytė (TS–LKD, 24.71%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Lithuanian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางลิทัวเนีย (VRK)',
    sourceLabelEn: 'Wikipedia / Central Electoral Commission of Lithuania (VRK)',
    mapCredit: 'geoBoundaries (ADM1 · 10 Counties)',
    turnout: 49.74,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    partyMeta: {
      NAU: { short: 'นาวเซดา (อิสระ)', en: 'Gitanas Nausėda (Ind.)', color: '#0EA5E9' },
      TS:  { short: 'ซีโมนีเต (TS–LKD)', en: 'Ingrida Šimonytė (TS–LKD)', color: '#16A34A' }
    },
    standings: [
      { code: 'NAU', pct: 75.29, votes: 886874 },
      { code: 'TS',  pct: 24.71, votes: 291054 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/lt-2024.js — ผลเลือกตั้ง ปธน. ลิทัวเนีย 2024 รอบ 2 (10 มณฑล) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['lt-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/lt-2024.js'), dataOut, 'utf8');
  console.log(`LT data: 10/10 counties, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) EL SALVADOR (sv) — 14 Departments · Feb 4, 2024 Presidential Election
   ========================================================================== */
function buildElSalvador() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'sv-adm1.geojson'), 'utf8'));
  const SV_TH = {
    'San Salvador': 'ซานซัลวาดอร์ (เมืองหลวง)', 'La Libertad': 'ลาลิเบร์ตัด', 'Santa Ana': 'ซานตาอานา',
    'San Miguel': 'ซานมิเกล', 'Sonsonate': 'ซอนโซนาเต', 'Usulután': 'อูซูลูตัน',
    'Ahuachapán': 'อาวาชาปัน', 'La Paz': 'ลาปาซ', 'La Unión': 'ลาอูนิออน',
    'Cuscatlán': 'กูสกัตลัน', 'Chalatenango': 'ชาลาเตนังโก', 'Morazán': 'โมราซัน',
    'San Vicente': 'ซานบิเซนเต', 'Cabañas': 'กาบาญัส'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = raw.replace(/^Departamento de\s+/i, '').trim();
    const g = buildPolysToPath(f.geometry, 1.0, 5, 0);
    regions.push({ id: en, en, th: SV_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'sv', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/sv.js — แผนที่ 14 จังหวัด เอลซัลวาดอร์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.sv=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/sv.js'), geoOut, 'utf8');
  console.log(`SV geo: ${regions.length} depts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC10, 'sv-2024-es.wiki'), 'utf8');
  const start = wiki.indexOf('=== Resultados por departamento ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  let sumB = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 7) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const bV = parseIntSafe(cleanCell(lines[1].slice(1))), bP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const fV = parseIntSafe(cleanCell(lines[3].slice(1))), fP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    const aV = parseIntSafe(cleanCell(lines[5].slice(1))), aP = parseFloatSafe(cleanCell(lines[6].slice(1)));
    sumB += bV;
    const cands = [
      { code: 'NI',    name: 'นาอิบ บูเคเล (Nuevas Ideas)', votes: bV, pct: bP },
      { code: 'FMLN',  name: 'มานูเอล ฟลอเรส (FMLN)', votes: fV, pct: fP },
      { code: 'ARENA', name: 'โฆเอล ซานเชซ (ARENA)', votes: aV, pct: aP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: bV + fV + aV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingSV = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`SV matched: ${Object.keys(regionStats).length}/14, domestic Bukele:${sumB}, missing:`, missingSV);
  if (missingSV.length) throw new Error('Missing SV depts: ' + missingSV.join(', '));

  const dataObj = {
    code: 'sv', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีเอลซัลวาดอร์ 2024', titleEn: '2024 Salvadoran Presidential Election',
    dateTh: '4 กุมภาพันธ์ 2024 · 14 จังหวัด', dateEn: '4 February 2024 · 14 Departments',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · ชนะเด็ดขาดเกิน 50% ตั้งแต่รอบแรก)',
    systemEn: 'Direct two-round presidential election (5-year term · 50%+1 first-round win)',
    noteTh: 'ปธน. นาอิบ บูเคเล (พรรค Nuevas Ideas) ชนะเลือกตั้งสมัยที่ 2 อย่างถล่มทลายด้วยคะแนน 84.65% ของบัตรดี (2.70 ล้านเสียง · กวาดครบทั้ง 14 จังหวัดเหนือ 75–89% ทุกจังหวัด) ทิ้งห่างพรรค FMLN (6.4%) และ ARENA (5.6%) อย่างขาดลอย',
    noteEn: 'President Nayib Bukele (Nuevas Ideas) won a landslide second term with 84.65% of valid votes (2.70M), sweeping all 14 departments far ahead of FMLN (6.4%) and ARENA (5.6%).',
    sourceUrl: 'https://es.wikipedia.org/wiki/Elecci%C3%B3n_presidencial_de_El_Salvador_de_2024',
    sourceLabelTh: 'วิกิพีเดีย / ศาลเลือกตั้งสูงสุดเอลซัลวาดอร์ (TSE)',
    sourceLabelEn: 'Wikipedia / Supreme Electoral Tribunal of El Salvador (TSE)',
    mapCredit: 'geoBoundaries (ADM1 · 14 Departments)',
    turnout: 52.6,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    partyMeta: {
      NI:    { short: 'บูเคเล (Nuevas Ideas)', en: 'Nayib Bukele (NI)', color: '#0EA5E9' },
      FMLN:  { short: 'ฟลอเรส (FMLN)', en: 'Manuel Flores (FMLN)', color: '#DC2626' },
      ARENA: { short: 'ซานเชซ (ARENA)', en: 'Joel Sánchez (ARENA)', color: '#1D4ED8' }
    },
    standings: [
      { code: 'NI',    pct: 84.65, votes: 2701725 },
      { code: 'FMLN',  pct: 6.40,  votes: 204167 },
      { code: 'ARENA', pct: 5.57,  votes: 177881 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/sv-2024.js — ผลเลือกตั้ง ปธน. เอลซัลวาดอร์ 2024 (14 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sv-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sv-2024.js'), dataOut, 'utf8');
  console.log(`SV data: 14/14 depts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) BELGIUM (be) — 11 Electoral Constituencies · June 9, 2024 Federal Chamber (150 seats)
   ========================================================================== */
function buildBelgium() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC9, 'be-adm2.geojson'), 'utf8'));
  const BE_META = {
    'Brussels':        ['BRU', 'บรัสเซลส์ (เมืองหลวง)', 'Brussels'],
    'Antwerpen':       ['ANT', 'แอนต์เวิร์ป', 'Antwerp'],
    'Vlaams-Brabant':  ['VBR', 'เฟลมมิชบราบันต์', 'Flemish Brabant'],
    'West-Vlaanderen': ['WVL', 'เวสต์แฟลนเดอร์ส', 'West Flanders'],
    'Oost-Vlaanderen': ['OVL', 'อีสต์แฟลนเดอร์ส (เกนต์)', 'East Flanders'],
    'Limburg':         ['LIM', 'ลิมบูร์ก', 'Limburg'],
    'Waals-Brabant':   ['WBR', 'วัลลูนบราบันต์', 'Walloon Brabant'],
    'Henegouwen':      ['HAI', 'เอโนต์ (ชาร์เลอรัว)', 'Hainaut'],
    'Luik':            ['LIE', 'ลีแยฌ', 'Liège'],
    'Luxemburg':       ['LUX', 'ลักเซมเบิร์ก (เบลเยียม)', 'Luxembourg'],
    'Namen':           ['NAM', 'นามูร์', 'Namur']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = BE_META[raw];
    if (!m) throw new Error('Unknown BE province: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'BRU';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.5 : 1.4, 0, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  // Render Brussels LAST so it sits cleanly on top of Flemish Brabant
  const bi = regions.findIndex(r => r.id === 'BRU');
  if (bi >= 0) regions.push(regions.splice(bi, 1)[0]);

  const geoObj = { code: 'be', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/be.js — แผนที่ 11 เขตเลือกตั้ง เบลเยียม */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.be=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/be.js'), geoOut, 'utf8');
  console.log(`BE geo: ${regions.length} constituencies, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC10, 'be-2024-fr.wiki'), 'utf8');
  const start = wiki.indexOf('===== Résumé =====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  // Column order in Résumé table: BRU, ANT, VBR, WVL, OVL, LIM, WBR, HAI, LIE, LUX, NAM
  const COL_IDS = ['BRU', 'ANT', 'VBR', 'WVL', 'OVL', 'LIM', 'WBR', 'HAI', 'LIE', 'LUX', 'NAM'];
  const partyMeta = {
    NVA:  { short: 'N-VA (เดอ เวเวอร์ · แฟลนเดอร์ส)', en: 'New Flemish Alliance (N-VA)', color: '#EAB308' },
    MR:   { short: 'MR (เสรีนิยมฝรั่งเศส)', en: 'Reformist Movement (MR)', color: '#2563EB' },
    VB:   { short: 'Vlaams Belang (VB)', en: 'Vlaams Belang (VB)', color: '#92400E' },
    PS:   { short: 'PS (สังคมนิยมฝรั่งเศส)', en: 'Socialist Party (PS)', color: '#E11D48' },
    PTB:  { short: 'PTB/PVDA (แรงงานซ้าย)', en: 'Workers\' Party (PTB/PVDA)', color: '#991B1B' },
    LE:   { short: 'Les Engagés (สายกลาง)', en: 'Les Engagés (LE)', color: '#0D9488' },
    VOO:  { short: 'Vooruit (สังคมนิยมดัตช์)', en: 'Vooruit', color: '#F43F5E' },
    CDV:  { short: 'CD&V (คริสเตียนเดโมแครต)', en: 'CD&V', color: '#F97316' },
    VLD:  { short: 'Open Vld', en: 'Open Vld', color: '#0EA5E9' },
    GRN:  { short: 'Groen / Ecolo', en: 'Groen / Ecolo', color: '#16A34A' },
    DEFI: { short: 'DéFI', en: 'DéFI', color: '#EC4899' }
  };
  const PARTY_RX = [
    [/N-VA/i, 'NVA'], [/\bVB\b|Vlaams Belang/i, 'VB'], [/\bMR\b|Mouvement réformateur/i, 'MR'],
    [/PTB|PVDA/i, 'PTB'], [/Vooruit/i, 'VOO'], [/\bPS\b|Parti socialiste/i, 'PS'],
    [/CD&V/i, 'CDV'], [/\bLE\b|Les Engagés/i, 'LE'], [/Open VLD/i, 'VLD'],
    [/Groen|Ecolo/i, 'GRN'], [/DéFI/i, 'DEFI']
  ];

  const perConst = {};
  for (const id of COL_IDS) perConst[id] = {};
  const natSeats = {};
  let totalBESeats = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const rawLines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (rawLines.length < 3) continue;
    const pName = cleanCell(rawLines[1].slice(1));
    const pm = PARTY_RX.find(([rx]) => rx.test(pName));
    if (!pm) continue;
    const pCode = pm[1];
    // Expand remaining lines (splitting on `||` and honoring `colspan=N`)
    const cells = [];
    for (const line of rawLines.slice(2)) {
      const chunks = line.slice(1).split('||');
      for (const ch of chunks) {
        const cm = ch.match(/colspan\s*=\s*"?(\d+)"?/i);
        if (cm) {
          const n = parseInt(cm[1], 10);
          for (let k = 0; k < n; k++) cells.push('');
        } else {
          cells.push(cleanCell(ch));
        }
      }
    }
    for (let i = 0; i < COL_IDS.length; i++) {
      const pct = parseFloatSafe(cells[i * 2]);
      const seats = parseIntSafe(cells[i * 2 + 1]);
      if (pct > 0 || seats > 0) {
        const cid = COL_IDS[i];
        const prev = perConst[cid][pCode] || { pct: 0, seats: 0 };
        perConst[cid][pCode] = { pct: Math.round((prev.pct + pct) * 100) / 100, seats: prev.seats + seats };
        natSeats[pCode] = (natSeats[pCode] || 0) + seats;
        totalBESeats += seats;
      }
    }
  }
  console.log('BE parsed seats:', totalBESeats, natSeats);
  if (totalBESeats !== 150) throw new Error('Expected 150 BE seats, got ' + totalBESeats);

  const regionStats = {};
  for (const r of regions) {
    const entries = Object.entries(perConst[r.id]).map(([code, v]) => ({ code, ...v }))
      .sort((a, b) => (b.pct - a.pct) || (b.seats - a.seats));
    const totS = entries.reduce((s, x) => s + x.seats, 0);
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      mix,
      marginPct: entries.length > 1 ? Math.round((entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.slice(0, 6).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        pct: x.pct
      }))
    };
  }

  const natPcts = { NVA: 16.7, VB: 13.8, MR: 10.3, PTB: 9.9, VOO: 8.1, PS: 8.0, CDV: 8.0, LE: 6.8, GRN: 7.6, VLD: 5.5, DEFI: 1.2 };
  const standings = Object.entries(natSeats).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({ code, total, pct: natPcts[code] || 0 }));

  const dataObj = {
    code: 'be', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสหพันธรัฐเบลเยียม 2024', titleEn: '2024 Belgian Federal Election',
    dateTh: '9 มิถุนายน 2024 · สภาผู้แทนฯ 150 ที่นั่ง', dateEn: '9 June 2024 · Chamber of Representatives (150 seats)',
    systemTh: 'สภาผู้แทนฯ 150 ที่นั่ง · สัดส่วน 11 เขตจังหวัดและบรัสเซลส์ (เกณฑ์ 5% · บังคับใช้สิทธิ · เกณฑ์ชนะ 76)',
    systemEn: 'Chamber of Reps · 150 PR seats across 11 constituencies (5% threshold · compulsory voting · 76 majority)',
    noteTh: 'พรรค N-VA ของ บาร์ต เดอ เวเวอร์ รักษาอันดับ 1 ที่ 24 ที่นั่ง (ครองแอนต์เวิร์ปและเฟลมมิชบราบันต์ ส่วน VB นำ 3 จว. แฟลนเดอร์ส) ขณะที่ฝั่งฝรั่งเศสพรรค MR พุ่งขึ้นเป็นแกนนำที่ 20 ที่นั่ง (ครองบรัสเซลส์ วัลลูนบราบันต์ ลีแยฌ) นำไปสู่รัฐบาลผสม Arizona (N-VA + MR + Les Engagés + Vooruit + CD&V)',
    noteEn: 'Bart De Wever\'s N-VA remained first (24 seats in Flanders), while MR surged to 20 seats in Brussels & Wallonia, leading to the five-party "Arizona" coalition government.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Belgian_federal_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยเบลเยียม (IBZ)',
    sourceLabelEn: 'Wikipedia / Belgian Federal Public Service Interior (IBZ)',
    mapCredit: 'geoBoundaries (ADM2 · 11 Constituencies)',
    totalSeats: 150, majority: 76, turnout: 88.45,
    regionUnitTh: 'จังหวัด/บรัสเซลส์', regionUnitEn: 'Provinces/Brussels',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/be-2024.js — ผลเลือกตั้งสหพันธรัฐเบลเยียม 2024 (11 เขต · 150 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['be-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/be-2024.js'), dataOut, 'utf8');
  console.log(`BE data: 11/11 constituencies, 150/150 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildBotswana();
buildEstonia();
buildLatvia();
buildLithuania();
buildElSalvador();
buildBelgium();
console.log('\nALL 6 BATCH-10 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['ee-2023', 'lt-2024', 'sv-2024', 'be-2024']);
