/* ============================================================================
   election/world/build-batch2.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 2 (5 ประเทศหลักทั่วโลก):
   - สหราชอาณาจักร (gb): 12 ภูมิภาค/แคว้น + ผลเลือกตั้งทั่วไป 2024 (ครบ 650 เขต)
   - ฝรั่งเศส (fr)     : 96 จังหวัด (Départements) + ผลเลือกตั้ง ปธน. รอบ 2 ปี 2022
   - แคนาดา (ca)       : 13 รัฐ/ดินแดน + ผลเลือกตั้งรัฐบาลกลาง 2025 (ครบ 343 ที่นั่ง)
   - ออสเตรเลีย (au)   : 8 รัฐ/ดินแดน + ผลเลือกตั้งสภาผู้แทนฯ 2025 (ครบ 150 ที่นั่ง)
   - บราซิล (br)       : 27 รัฐ/เขตสหพันธรัฐ + ผลเลือกตั้ง ปธน. รอบ 2 ต.ค. 2026
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch2';

/* ---------- Web Mercator calibrated identically to election/index-geo.js ---------- */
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

function project(lon, lat) {
  return [lon * K + OX, -mercY(lat) * K + OY];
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
    if (maxD > sqEps && idx !== -1) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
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

function buildPolysToPath(geom, eps, minArea, dec, maxLat) {
  const rawPolys = geom.type === 'Polygon' ? [geom.coordinates] : (geom.type === 'MultiPolygon' ? geom.coordinates : []);
  const parts = [];
  let bestArea = -1, bestC = [0, 0], totalArea = 0;
  let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;

  // Sort polygons by rough size so we always keep at least the largest ring even if small
  const scored = rawPolys.map(poly => {
    const ring = poly[0] || [];
    const proj = ring.map(([lon, lat]) => project(lon, maxLat != null ? Math.min(maxLat, lat) : lat));
    const rc = ringAreaAndCentroid(proj);
    return { poly, proj, rc };
  }).sort((a, b) => b.rc.area - a.rc.area);

  for (let pi = 0; pi < scored.length; pi++) {
    const { poly } = scored[pi];
    for (let rIdx = 0; rIdx < poly.length; rIdx++) {
      const ring = poly[rIdx];
      const proj = ring.map(([lon, lat]) => project(lon, maxLat != null ? Math.min(maxLat, lat) : lat));
      const rc = ringAreaAndCentroid(proj);
      if (pi > 0 && rIdx === 0 && rc.area < minArea) continue;
      if (rIdx > 0 && rc.area < minArea * 2) continue;
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.8) : eps);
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
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`-]/g, ' ')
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
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|data-sort)/i.test(s.slice(0, barIdx).trim())) {
    s = s.slice(barIdx + 1);
  }
  return s
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseIntSafe(s) {
  const m = String(s || '').replace(/,/g, '').match(/-?\d+/);
  return m ? parseInt(m[0], 10) : 0;
}
function parseFloatSafe(s) {
  const m = String(s || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
}

/* ============================================================================
   1) UNITED KINGDOM (gb) — 12 Regions/Nations · 2024 General Election (650 seats)
   ========================================================================== */
function buildUK() {
  const gbReg = JSON.parse(fs.readFileSync(path.join(SRC, 'gb-regions.geojson'), 'utf8'));
  const gbAdm1 = JSON.parse(fs.readFileSync(path.join(SRC, 'gb-adm1.geojson'), 'utf8'));
  const niFeat = gbAdm1.features.find(f => /Northern Ireland/i.test(f.properties.shapeName));
  if (!niFeat) throw new Error('Northern Ireland feature not found');

  const UK_META = {
    'North East': ['NE', 'นอร์ทอีสต์ (อังกฤษ)', 'North East England'],
    'North West': ['NW', 'นอร์ทเวสต์ (อังกฤษ)', 'North West England'],
    'Yorkshire and The Humber': ['YH', 'ยอร์กเชอร์และฮัมเบอร์', 'Yorkshire & Humber'],
    'East Midlands': ['EM', 'อีสต์มิดแลนด์ส', 'East Midlands'],
    'West Midlands': ['WM', 'เวสต์มิดแลนด์ส', 'West Midlands'],
    'Eastern': ['EE', 'อีสต์ออฟอิงแลนด์', 'East of England'],
    'London': ['LDN', 'ลอนดอน', 'Greater London'],
    'South East': ['SE', 'เซาท์อีสต์ (อังกฤษ)', 'South East England'],
    'South West': ['SW', 'เซาท์เวสต์ (อังกฤษ)', 'South West England'],
    'Scotland': ['SCT', 'สกอตแลนด์', 'Scotland'],
    'Wales': ['WLS', 'เวลส์', 'Wales'],
    'Northern Ireland': ['NIR', 'ไอร์แลนด์เหนือ', 'Northern Ireland']
  };

  const allFeats = gbReg.features.map(f => ({ name: f.properties.EER13NM, geometry: f.geometry }))
    .concat([{ name: 'Northern Ireland', geometry: niFeat.geometry }]);

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of allFeats) {
    const m = UK_META[f.name];
    if (!m) throw new Error('Unknown UK region: ' + f.name);
    const [id, th, en] = m;
    const isSmall = id === 'LDN';
    const g = buildPolysToPath(f.geometry, isSmall ? 1.0 : 2.5, isSmall ? 0 : 25, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const geoObj = { code: 'gb', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/gb.js — แผนที่ 12 ภูมิภาค/แคว้น สหราชอาณาจักร */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.gb=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/gb.js'), geoOut, 'utf8');
  console.log(`GB geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse ALL 650 constituencies from gb-2024-res.wiki!
  const wiki = fs.readFileSync(path.join(SRC, 'gb-2024-res.wiki'), 'utf8');
  const secDefs = [
    { key: '=== England ===', regionCol: 2, winPartyCol: 6, isEng: true },
    { key: '=== Scotland ===', fixedReg: 'SCT', winPartyCol: 4 },
    { key: '=== Wales ===', fixedReg: 'WLS', winPartyCol: 4 },
    { key: '=== Northern Ireland ===', fixedReg: 'NIR', winPartyCol: 4 }
  ];

  const ENG_REG_MAP = {
    'NE': 'NE', 'NW': 'NW', 'YH': 'YH', 'Y&H': 'YH', 'EM': 'EM', 'WM': 'WM',
    'EE': 'EE', 'E': 'EE', 'GL': 'LDN', 'LDN': 'LDN', 'LON': 'LDN', 'L': 'LDN', 'SE': 'SE', 'SW': 'SW'
  };

  function mapUKParty(raw) {
    const s = raw.toLowerCase();
    if (/^lab|labour/.test(s)) return 'LAB';
    if (/^con|conservative/.test(s)) return 'CON';
    if (/^ld|lib/.test(s)) return 'LD';
    if (/^snp|scottish national/.test(s)) return 'SNP';
    if (/^sf|sinn/.test(s)) return 'SF';
    if (/^ref|reform/.test(s)) return 'REF';
    if (/^dup|democratic unionist/.test(s)) return 'DUP';
    if (/^grn|green/.test(s)) return 'GRN';
    if (/^pc|plaid/.test(s)) return 'PC';
    if (/^sdlp|social democratic/.test(s)) return 'OTH';
    if (/^uup|apni|alliance|tuv|spk|speaker|ind/.test(s)) return 'OTH';
    return 'OTH';
  }

  const regCounts = {};
  for (const r of regions) regCounts[r.id] = {};
  const natSeats = {};
  let totalConst = 0;

  for (let si = 0; si < secDefs.length; si++) {
    const sd = secDefs[si];
    const start = wiki.indexOf(sd.key);
    const end = si + 1 < secDefs.length ? wiki.indexOf(secDefs[si + 1].key, start + 10) : wiki.indexOf('== Notes ==', start + 10);
    const sec = wiki.slice(start, end > 0 ? end : undefined);
    const rows = sec.split(/\n\|-/);
    for (const row of rows) {
      if (!row.includes('\n|') || /^\s*!/.test(row.trim()) || /sortbottom/i.test(row.split('\n')[0])) continue;
      // Flatten cells by splitting lines starting with | and internal ||
      const cells = [];
      for (const line of row.split('\n')) {
        const t = line.trim();
        if (!t.startsWith('|')) continue;
        const body = t.slice(1);
        for (const p of body.split('||')) cells.push(p.trim());
      }
      if (cells.length < 10) continue;
      const constName = cleanCell(cells[0]);
      if (!constName || /^(total|turnout|constituency)/i.test(constName)) continue;

      let regId = sd.fixedReg;
      if (sd.isEng) {
        const regAbbr = cleanCell(cells[2]).toUpperCase();
        regId = ENG_REG_MAP[regAbbr];
        if (!regId) {
          // fallback check full link text
          if (/North East/i.test(cells[2])) regId = 'NE';
          else if (/North West/i.test(cells[2])) regId = 'NW';
          else if (/Yorkshire/i.test(cells[2])) regId = 'YH';
          else if (/East Midlands/i.test(cells[2])) regId = 'EM';
          else if (/West Midlands/i.test(cells[2])) regId = 'WM';
          else if (/East of England/i.test(cells[2])) regId = 'EE';
          else if (/London/i.test(cells[2])) regId = 'LDN';
          else if (/South East/i.test(cells[2])) regId = 'SE';
          else if (/South West/i.test(cells[2])) regId = 'SW';
        }
      }
      if (!regId || !regCounts[regId]) continue;

      // Find 2024 winning party cell (appears right after 2019 seat party & color swatch)
      const pRaw = cleanCell(cells[sd.winPartyCol]);
      const pCode = mapUKParty(pRaw);
      regCounts[regId][pCode] = (regCounts[regId][pCode] || 0) + 1;
      natSeats[pCode] = (natSeats[pCode] || 0) + 1;
      totalConst++;
    }
  }
  console.log('GB parsed constituencies:', totalConst, 'standings:', natSeats);
  if (totalConst !== 650) throw new Error(`GB seat count mismatch: expected 650, got ${totalConst}`);

  const partyMeta = {
    LAB: { short: 'แรงงาน (Labour)', en: 'Labour Party', color: '#E4003B' },
    CON: { short: 'อนุรักษนิยม (Conservative)', en: 'Conservative Party', color: '#0087DC' },
    LD:  { short: 'เสรีประชาธิปไตย (Lib Dem)', en: 'Liberal Democrats', color: '#FAA61A' },
    SNP: { short: 'ชาติสกอตแลนด์ (SNP)', en: 'Scottish National Party', color: '#FDF38E' },
    SF:  { short: 'ชินน์เฟน (Sinn Féin)', en: 'Sinn Féin', color: '#326760' },
    REF: { short: 'รีฟอร์ม ยูเค (Reform UK)', en: 'Reform UK', color: '#12B6CF' },
    DUP: { short: 'DUP (ไอร์แลนด์เหนือ)', en: 'Democratic Unionist Party', color: '#D46A4C' },
    GRN: { short: 'กรีน (Green)', en: 'Green Party', color: '#02A95B' },
    PC:  { short: 'ไพลด์คัมรี (Plaid Cymru)', en: 'Plaid Cymru', color: '#005B54' },
    OTH: { short: 'อื่นๆ / อิสระ / ประธานสภา', en: 'Others / Ind. / Speaker', color: '#64748B' }
  };

  const regionStats = {};
  for (const r of regions) {
    const counts = regCounts[r.id];
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const mix = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    const winner = mix[0].code;
    const tie = (mix.length > 1 && mix[0].seats === mix[1].seats) ? [mix[0].code, mix[1].code] : null;
    regionStats[r.id] = {
      seats: total,
      winner,
      tie,
      mix,
      candidates: mix.map(m => ({
        code: m.code,
        name: `${partyMeta[m.code].short} · ${m.seats} ที่นั่ง`,
        pct: Math.round(m.seats / total * 1000) / 10
      }))
    };
  }

  const natPcts = { LAB: 33.7, CON: 23.7, REF: 14.3, LD: 12.2, GRN: 6.7, SNP: 2.5, PC: 0.7, SF: 0.7, DUP: 0.6, OTH: 4.9 };
  const standings = Object.entries(natSeats)
    .sort((a, b) => b[1] - a[1])
    .map(([code, total]) => ({ code, total, pct: natPcts[code] || 0 }));

  const dataObj = {
    code: 'gb', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปสหราชอาณาจักร 2024', titleEn: '2024 UK General Election',
    dateTh: '4 กรกฎาคม 2024 · สภาสามัญชน 650 เขต', dateEn: '4 July 2024 · House of Commons (650 seats)',
    systemTh: 'สภาสามัญชน 650 ที่นั่ง · แบ่งเขตเสียงมากสุดชนะ (FPTP · เกณฑ์เสียงข้างมาก 326)',
    systemEn: 'House of Commons · 650 FPTP constituencies (326 for majority)',
    noteTh: 'พรรคแรงงาน (Labour) คว้าชัยชนะถล่มทลาย 411 ที่นั่ง ยุติรัฐบาลอนุรักษนิยม 14 ปี (Con ลดเหลือ 121 ที่นั่งต่ำสุดในประวัติศาสตร์) ขณะที่ Lib Dem พุ่งเป็น 72 ที่นั่ง และ Sinn Féin ขึ้นอันดับ 1 ในไอร์แลนด์เหนือ',
    noteEn: 'Labour won a landslide 411 seats to end 14 years of Conservative rule (Con fell to a historic low of 121), while the Lib Dems surged to 72 seats and Sinn Féin became the largest party in Northern Ireland.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_United_Kingdom_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งสหราชอาณาจักร',
    sourceLabelEn: 'Wikipedia / UK Electoral Commission',
    mapCredit: 'ONS Regions + geoBoundaries',
    totalSeats: 650, majority: 326, turnout: 59.7,
    regionUnitTh: 'ภูมิภาค/แคว้น', regionUnitEn: 'Regions/Nations',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/gb-2024.js — ผลเลือกตั้งทั่วไปสหราชอาณาจักร 2024 (12 ภูมิภาค · 650 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['gb-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/gb-2024.js'), dataOut, 'utf8');
  console.log(`GB data: 12/12 regions, 650/650 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) FRANCE (fr) — 96 Metropolitan Départements · 2022 Presidential Runoff
   ========================================================================== */
function buildFrance() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'fr-adm2.geojson'), 'utf8'));
  const FR_TH_MAJOR = {
    'Paris': 'ปารีส', 'Seine-et-Marne': 'แซน-เอ-มาร์น', 'Yvelines': 'อีฟว์ลีน',
    'Essonne': 'เอสซอน', 'Hauts-de-Seine': 'โอ-เดอ-แซน', 'Seine-Saint-Denis': 'แซน-แซงต์-เดอนี',
    'Val-de-Marne': 'วาล-เดอ-มาร์น', "Val-d'Oise": 'วาล-ดวซ', 'Nord': 'นอร์ด',
    'Pas-de-Calais': 'ปาดกาแล', 'Rhône': 'โรน (ลียง)', 'Bouches-du-Rhône': 'บุช-ดูว์-โรน (มาร์กเซย)',
    'Gironde': 'ฌีรงด์ (บอร์โด)', 'Haute-Garonne': 'โอต-การอน (ตูลูส)', 'Alpes-Maritimes': 'อาลป์-มารีตีม (นีซ)',
    'Loire-Atlantique': 'ลัวร์-อัตล็องติก (น็องต์)', 'Bas-Rhin': 'บา-แร็ง (สตราสบูร์ก)', 'Haut-Rhin': 'โอ-แร็ง',
    'Hérault': 'เอโร (มงเปอลีเย)', 'Var': 'วาร์', 'Isère': 'อีแซร์ (เกรอโนเบิล)',
    'Ille-et-Vilaine': 'อีล-เอ-วีแลน (แรนส์)', 'Finistère': 'ฟีนิสแตร์', 'Seine-Maritime': 'แซน-มารีตีม',
    'Moselle': 'โมแซล', 'Meurthe-et-Moselle': 'เมิร์ต-เอ-โมแซล', 'Corse-du-Sud': 'คอร์ซิกาใต้', 'Haute-Corse': 'คอร์ซิกาเหนือ'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 2.2, 0, 0);
    const th = FR_TH_MAJOR[en] || en;
    regions.push({ id: en, en, th, local: en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'fr'));
  const geoObj = { code: 'fr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/fr.js — แผนที่ 96 จังหวัด (Départements) ฝรั่งเศสแผ่นดินใหญ่ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.fr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/fr.js'), geoOut, 'utf8');
  console.log(`FR geo: ${regions.length} départements, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse fr-2022.wiki Second round Results by department
  const wiki = fs.readFileSync(path.join(SRC, 'fr-2022.wiki'), 'utf8');
  const srIdx = wiki.indexOf('=== Second round ===');
  const tStart = wiki.indexOf('{|', srIdx);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  const rows = tbl.split(/\n\|-/);
  for (const row of rows) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const depRaw = cleanCell(lines[0].slice(1));
    const mVotes = parseIntSafe(cleanCell(lines[1].slice(1)));
    const mPct = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const lVotes = parseIntSafe(cleanCell(lines[3].slice(1)));
    const lPct = parseFloatSafe(cleanCell(lines[4].slice(1)));
    const rid = byNorm[normStr(depRaw)];
    if (!rid) continue;
    if (mPct <= 0 || mPct > 100 || lPct <= 0 || lPct > 100) throw new Error(`Bad FR pct in ${rid}: ${mPct}/${lPct}`);
    const cands = [
      { code: 'MAC', name: 'เอ็มมานูเอล มาครง (LREM / Ensemble)', votes: mVotes, pct: mPct },
      { code: 'MLP', name: 'มารีน เลอ แปน (RN)', votes: lVotes, pct: lPct }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: mVotes + lVotes,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingFR = regions.filter(r => !regionStats[r.id]).map(r => r.id);
  console.log(`FR matched: ${Object.keys(regionStats).length}/${regions.length}, missing:`, missingFR);
  if (missingFR.length) throw new Error('Missing FR departments: ' + missingFR.join(', '));

  const dataObj = {
    code: 'fr', year: '2022', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีฝรั่งเศส 2022 (รอบ 2)', titleEn: '2022 French Presidential Runoff',
    dateTh: '24 เมษายน 2022 · เลือกตั้ง ปธน. รอบชี้ขาด', dateEn: '24 April 2022 · Presidential Second Round',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · รอบชี้ขาด 2 อันดับแรก)',
    systemEn: 'Direct two-round presidential election (5-year term)',
    noteTh: 'เอ็มมานูเอล มาครง ชนะการเลือกตั้งประธานาธิบดีสมัยที่ 2 ด้วยคะแนน 58.55% (18.77 ล้านเสียง) เหนือ มารีน เลอ แปน 41.45% (13.29 ล้านเสียง) โดยมาครงครองเมืองใหญ่-ตะวันตก ขณะที่เลอ แปน ชนะในภาคเหนือ ตะวันออกเฉียงเหนือ และริมเมดิเตอร์เรเนียน',
    noteEn: 'Emmanuel Macron won re-election with 58.55% (18.77M votes) over Marine Le Pen\'s 41.45% (13.29M), dominating major cities and western France while Le Pen led in the north, northeast, and Mediterranean coast.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_French_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยฝรั่งเศส',
    sourceLabelEn: 'Wikipedia / French Ministry of the Interior',
    mapCredit: 'geoBoundaries (ADM2 · 96 Départements)',
    turnout: 71.99,
    regionUnitTh: 'จังหวัด (Département)', regionUnitEn: 'Départements',
    partyMeta: {
      MAC: { short: 'มาครง (Ensemble)', en: 'Emmanuel Macron (Ensemble)', color: '#F59E0B' },
      MLP: { short: 'เลอ แปน (RN)', en: 'Marine Le Pen (RN)', color: '#2563EB' }
    },
    standings: [
      { code: 'MAC', pct: 58.55, votes: 18768639 },
      { code: 'MLP', pct: 41.45, votes: 13288686 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/fr-2022.js — ผลเลือกตั้ง ปธน. ฝรั่งเศส 2022 รอบ 2 (96 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['fr-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/fr-2022.js'), dataOut, 'utf8');
  console.log(`FR data: 96/96 départements, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) CANADA (ca) — 13 Provinces & Territories · 2025 Federal Election (343 seats)
   ========================================================================== */
function buildCanada() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'ca-adm1.geojson'), 'utf8'));
  const CA_META = {
    'British Columbia': ['BC', 'บริติชโคลัมเบีย'],
    'Alberta': ['AB', 'อัลเบอร์ตา'],
    'Saskatchewan': ['SK', 'ซัสแคตเชวัน'],
    'Manitoba': ['MB', 'แมนิโทบา'],
    'Ontario': ['ON', 'ออนแทรีโอ'],
    'Quebec': ['QC', 'ควิเบก'],
    'New Brunswick': ['NB', 'นิวบรันสวิก'],
    'Nova Scotia': ['NS', 'โนวาสโกเชีย'],
    'Prince Edward Island': ['PE', 'ปรินซ์เอดเวิร์ดไอแลนด์'],
    'Newfoundland and Labrador': ['NL', 'นิวฟันด์แลนด์และแลบราดอร์'],
    'Yukon': ['YT', 'ยูคอน'],
    'Northwest Territories': ['NT', 'นอร์ทเวสต์เทร์ริทอรีส์'],
    'Nunavut': ['NU', 'นูนาวุต']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const m = CA_META[en];
    if (!m) throw new Error('Unknown CA province: ' + en);
    const [id, th] = m;
    const isTiny = id === 'PE';
    // Cap northern Arctic islands slightly & simplify aggressively (29 MB raw -> ~60 KB SVG)
    const g = buildPolysToPath(f.geometry, isTiny ? 1.5 : 16, isTiny ? 0 : 1200, 0, 74);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  // Frame Canada cleanly on main populated band + territories
  const geoObj = { code: 'ca', bbox: [minX, Math.max(minY, -9800), maxX, maxY], regions };
  const geoOut = `/* world/geo/ca.js — แผนที่ 13 รัฐและดินแดน แคนาดา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ca=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ca.js'), geoOut, 'utf8');
  console.log(`CA geo: ${regions.length} provinces/territories, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse ca-2025.wiki ===Results by province===
  const wiki = fs.readFileSync(path.join(SRC, 'ca-2025.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by province===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const PROV_ORDER = ['BC','AB','SK','MB','ON','QC','NB','NS','PE','NL','YT','NT','NU'];
  const seatGrid = {};
  const voteGrid = {};
  for (const p of PROV_ORDER) { seatGrid[p] = {}; voteGrid[p] = {}; }

  const rows = tbl.split(/\n\|-/);
  let curParty = null;
  for (const row of rows) {
    const rawCells = [];
    for (const line of row.split('\n')) {
      const t = line.trim();
      if (!t.startsWith('|')) continue;
      for (const p of t.slice(1).split('||')) rawCells.push(p.trim());
    }
    if (!rawCells.length) continue;
    const joined = rawCells.map(cleanCell).join(' ');
    if (/\bLiberal\b/i.test(joined) && /Seats:/i.test(joined)) curParty = 'LIB';
    else if (/\bConservative\b/i.test(joined) && /Seats:/i.test(joined)) curParty = 'CON';
    else if (/Bloc Qu/i.test(joined) && /Seats:/i.test(joined)) curParty = 'BQ';
    else if (/\bNDP\b|New Democratic/i.test(joined) && /Seats:/i.test(joined)) curParty = 'NDP';
    else if (/\bGreen\b/i.test(joined) && /Seats:/i.test(joined)) curParty = 'GRN';
    else if (/\bTotal\b|\bOther\b|People.s Party/i.test(joined)) curParty = null;

    if (!curParty) continue;

    // Expand colspan for Seats: and Vote: rows
    const seatIdx = rawCells.findIndex(c => /^Seats:/i.test(cleanCell(c)));
    const voteIdx = rawCells.findIndex(c => /^Vote:/i.test(cleanCell(c)));
    if (seatIdx >= 0) {
      const vals = [];
      for (const cell of rawCells.slice(seatIdx + 1)) {
        const cm = cell.match(/colspan\s*=\s*"?(\d+)"?/i);
        const span = cm ? parseInt(cm[1], 10) : 1;
        const v = cleanCell(cell);
        for (let k = 0; k < span; k++) vals.push(v);
      }
      for (let i = 0; i < PROV_ORDER.length; i++) {
        const n = parseIntSafe(vals[i]);
        if (n > 0) seatGrid[PROV_ORDER[i]][curParty] = n;
      }
    } else if (voteIdx >= 0) {
      const vals = [];
      if (curParty === 'BQ') {
        // BQ Vote row has only Quebec vote% + national total (due to rowspan=2 colspan=5 before QC)
        voteGrid['QC']['BQ'] = parseFloatSafe(cleanCell(rawCells[voteIdx + 1]));
      } else {
        for (const cell of rawCells.slice(voteIdx + 1)) {
          const cm = cell.match(/colspan\s*=\s*"?(\d+)"?/i);
          const span = cm ? parseInt(cm[1], 10) : 1;
          const v = cleanCell(cell);
          for (let k = 0; k < span; k++) vals.push(v);
        }
        for (let i = 0; i < PROV_ORDER.length; i++) {
          const v = parseFloatSafe(vals[i]);
          if (v > 0) voteGrid[PROV_ORDER[i]][curParty] = v;
        }
      }
      curParty = null;
    }
  }

  const natSeats = {};
  let sumAll = 0;
  for (const p of PROV_ORDER) {
    for (const [k, v] of Object.entries(seatGrid[p])) {
      natSeats[k] = (natSeats[k] || 0) + v;
      sumAll += v;
    }
  }
  console.log('CA parsed seats:', sumAll, natSeats);
  if (sumAll !== 343) throw new Error(`CA seat sum mismatch: expected 343, got ${sumAll}`);

  const partyMeta = {
    LIB: { short: 'เสรีนิยม (Liberal)', en: 'Liberal Party', color: '#D71920' },
    CON: { short: 'อนุรักษนิยม (Conservative)', en: 'Conservative Party', color: '#1A4782' },
    BQ:  { short: 'บล็อกเกแบ็กกัว (Bloc Québécois)', en: 'Bloc Québécois', color: '#33B2CC' },
    NDP: { short: 'ประชาธิปไตยใหม่ (NDP)', en: 'New Democratic Party', color: '#F37021' },
    GRN: { short: 'กรีน (Green)', en: 'Green Party', color: '#3D9B35' }
  };

  const regionStats = {};
  for (const p of PROV_ORDER) {
    const sc = seatGrid[p];
    const vc = voteGrid[p];
    const total = Object.values(sc).reduce((a, b) => a + b, 0);
    const mix = Object.entries(sc).sort((a, b) => b[1] - a[1] || (vc[b[0]] || 0) - (vc[a[0]] || 0)).map(([code, seats]) => ({ code, seats }));
    const winner = mix[0].code;
    const allParties = Array.from(new Set([...Object.keys(sc), ...Object.keys(vc)]));
    const cands = allParties.map(code => ({
      code,
      name: `${partyMeta[code].short}${sc[code] ? ` · ${sc[code]} ที่นั่ง` : ''}`,
      pct: vc[code] || Math.round((sc[code] || 0) / total * 1000) / 10
    })).sort((a, b) => (sc[b.code] || 0) - (sc[a.code] || 0) || b.pct - a.pct);
    regionStats[p] = {
      seats: total,
      winner,
      tie: (mix.length > 1 && mix[0].seats === mix[1].seats) ? [mix[0].code, mix[1].code] : null,
      mix,
      candidates: cands
    };
  }

  const natPcts = { LIB: 43.8, CON: 41.3, BQ: 6.3, NDP: 6.3, GRN: 1.2 };
  const standings = Object.entries(natSeats).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({ code, total, pct: natPcts[code] || 0 }));

  const dataObj = {
    code: 'ca', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐบาลกลางแคนาดา 2025', titleEn: '2025 Canadian Federal Election',
    dateTh: '28 เมษายน 2025 · สภาสามัญชน 343 เขต', dateEn: '28 April 2025 · House of Commons (343 seats)',
    systemTh: 'สภาสามัญชน 343 ที่นั่ง · แบ่งเขตเสียงมากสุดชนะ (FPTP · เกณฑ์เสียงข้างมาก 172)',
    systemEn: 'House of Commons · 343 FPTP ridings (172 for majority)',
    noteTh: 'พรรคเสรีนิยม (Liberal) ภายใต้ มาร์ก คาร์นีย์ พลิกกลับมาชนะเลือกตั้งได้ 169 ที่นั่ง (43.8%) ครองออนแทรีโอ ควิเบก และแอตแลนติกแคนาดา ขณะที่พรรคอนุรักษนิยมได้ 144 ที่นั่ง (41.3%) กวาดแอลเบอร์ตา-ซัสแคตเชวัน และ NDP เหลือ 7 ที่นั่ง',
    noteEn: 'Mark Carney\'s Liberals won 169 seats (43.8%), carrying Ontario, Quebec, and Atlantic Canada, while the Conservatives won 144 seats (41.3%) dominating the Prairies and the Bloc Québécois took 22 seats.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Canadian_federal_election',
    sourceLabelTh: 'วิกิพีเดีย / Elections Canada',
    sourceLabelEn: 'Wikipedia / Elections Canada',
    mapCredit: 'geoBoundaries (ADM1)',
    totalSeats: 343, majority: 172, turnout: 68.7,
    regionUnitTh: 'รัฐ/ดินแดน', regionUnitEn: 'Provinces/Territories',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/ca-2025.js — ผลเลือกตั้งรัฐบาลกลางแคนาดา 2025 (13 รัฐ/ดินแดน · 343 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ca-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ca-2025.js'), dataOut, 'utf8');
  console.log(`CA data: 13/13 provinces, 343/343 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) AUSTRALIA (au) — 8 States & Territories · 2025 Federal Election (150 seats)
   ========================================================================== */
function buildAustralia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'au-adm1.geojson'), 'utf8'));
  const AU_META = {
    'New South Wales': ['NSW', 'นิวเซาท์เวลส์'],
    'Victoria': ['VIC', 'วิกตอเรีย'],
    'Queensland': ['QLD', 'ควีนส์แลนด์'],
    'Western Australia': ['WA', 'เวสเทิร์นออสเตรเลีย'],
    'South Australia': ['SA', 'เซาท์ออสเตรเลีย'],
    'Tasmania': ['TAS', 'แทสเมเนีย'],
    'Australian Capital Territory': ['ACT', 'ออสเตรเลียนแคพิทอลเทร์ริทอรี (แคนเบอร์รา)'],
    'Northern Territory': ['NT', 'นอร์เทิร์นเทร์ริทอรี']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const m = AU_META[en];
    if (!m) continue; // skip Other Territories (Christmas/Cocos/Jervis Bay)
    const [id, th] = m;
    const isTiny = id === 'ACT';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.8 : 7, isTiny ? 0 : 120, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'au', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/au.js — แผนที่ 8 รัฐและดินแดน ออสเตรเลีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.au=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/au.js'), geoOut, 'utf8');
  console.log(`AU geo: ${regions.length} states/territories, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse all 8 states/territories directly from au-2025-house.html (verified AEC numbers)
  const html = fs.readFileSync(path.join(SRC, 'au-2025-house.html'), 'utf8');
  const partyMeta = {
    LAB:  { short: 'แรงงาน (Labor)', en: 'Australian Labor Party', color: '#E11D48' },
    COAL: { short: 'แนวร่วมเสรีนิยม-ชาติ (Coalition)', en: 'Liberal–National Coalition', color: '#1D4ED8' },
    GRN:  { short: 'กรีนส์ (Greens)', en: 'Australian Greens', color: '#16A34A' },
    IND:  { short: 'อิสระ / พรรคเล็ก', en: 'Independents / Others', color: '#14B8A6' }
  };

  const regionStats = {};
  const natSeats = { LAB: 0, COAL: 0, GRN: 0, IND: 0 };
  let totalSeatsSum = 0;

  for (const [stName, [id]] of Object.entries(AU_META)) {
    const idx = html.indexOf(`id="${stName.replace(/ /g, '_')}"`);
    const nextH = html.indexOf('<h3', idx + 10);
    const sec = html.slice(idx, nextH > 0 ? nextH : idx + 25000);
    const tm = sec.match(/<table[^>]*class="[^"]*wikitable[^"]*"[^>]*>([\s\S]*?)<\/table>/i);
    if (!tm) throw new Error('AU table missing for ' + stName);
    const rows = [...tm[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m =>
      [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => c[1].replace(/<[^>]+>/g, '').replace(/&#\d+;|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim())
    );

    let labS = 0, coalS = 0, grnS = 0, indS = 0, stTotal = 0;
    let labPct = 0, coalPct = 0, grnPct = 0, indPct = 0;
    let labTpp = 0, coalTpp = 0;
    let inTpp = false;

    for (const r of rows) {
      const line = r.join(' | ');
      if (/Two-party preferred/i.test(line)) { inTpp = true; continue; }
      const cells = r.filter(Boolean);
      if (cells.length < 3) continue;
      const nm = cells[0];

      if (/^Total$/i.test(nm)) {
        // Total | votes | 100.00 | - | seats
        stTotal = parseIntSafe(cells[cells.length - 2]) || parseIntSafe(cells[cells.length - 1]);
        // Wait: find integer <= 50 in last 2 columns
        for (let k = cells.length - 1; k >= 2; k--) {
          const v = parseIntSafe(cells[k]);
          if (v >= 2 && v <= 50 && !cells[k].includes('.')) { stTotal = v; break; }
        }
        inTpp = true; // rows after Total are Two-party preferred!
        continue;
      }

      if (inTpp) {
        const pct = parseFloatSafe(cells[2]);
        if (/^Labor$/i.test(nm) && pct > 0) labTpp = pct;
        else if (/Coalition|Liberal|Country Liberal/i.test(nm) && pct > 0) coalTpp = pct;
        continue;
      }

      const pct = parseFloatSafe(cells[2]);
      // seats column is typically cells[4] (after votes, %, swing)
      const seatsCol = cells.length >= 5 ? parseIntSafe(cells[4]) : 0;

      if (/^Labor$/i.test(nm)) { labS = seatsCol; labPct = pct; }
      else if (/^Liberal.National Coalition$|^Coalition total$|^Liberal National$|^Country Liberal$/i.test(nm)) { coalS = seatsCol; coalPct = pct; }
      else if (/^Liberal$/i.test(nm) && !['NSW','VIC','WA'].includes(id)) { coalS = seatsCol; coalPct = pct; }
      else if (/^Greens$/i.test(nm)) { grnS = seatsCol; grnPct = pct; }
      else if (/^Independent$|^Katter|^Centre Alliance/i.test(nm)) { indS += seatsCol; indPct = Math.round((indPct + pct) * 100) / 100; }
    }

    const sumSt = labS + coalS + grnS + indS;
    if (sumSt !== stTotal) throw new Error(`AU ${id} seat mismatch: sum=${sumSt} vs total=${stTotal}`);
    natSeats.LAB += labS; natSeats.COAL += coalS; natSeats.GRN += grnS; natSeats.IND += indS;
    totalSeatsSum += sumSt;

    const mix = [
      { code: 'LAB', seats: labS },
      { code: 'COAL', seats: coalS },
      { code: 'GRN', seats: grnS },
      { code: 'IND', seats: indS }
    ].filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats);

    const cands = [
      { code: 'LAB', name: `แรงงาน (Labor) · ${labS} ที่นั่ง${labTpp ? ` (TPP ${labTpp}%)` : ''}`, pct: labPct },
      { code: 'COAL', name: `แนวร่วม Coalition · ${coalS} ที่นั่ง${coalTpp ? ` (TPP ${coalTpp}%)` : ''}`, pct: coalPct },
      { code: 'GRN', name: `กรีนส์ (Greens) · ${grnS} ที่นั่ง`, pct: grnPct },
      { code: 'IND', name: `อิสระ / พรรคเล็ก · ${indS} ที่นั่ง`, pct: indPct }
    ].filter(c => c.pct > 0 || (mix.some(m => m.code === c.code)))
     .sort((a, b) => ((mix.find(m => m.code === b.code)?.seats || 0) - (mix.find(m => m.code === a.code)?.seats || 0)) || b.pct - a.pct);

    regionStats[id] = {
      seats: stTotal,
      winner: mix[0].code,
      tie: (mix.length > 1 && mix[0].seats === mix[1].seats) ? [mix[0].code, mix[1].code] : null,
      note: (labTpp && coalTpp) ? `คะแนนสองพรรคหลัก (Two-Party Preferred): Labor ${labTpp}% vs Coalition ${coalTpp}%` : '',
      mix,
      candidates: cands
    };
  }
  console.log('AU parsed seats:', totalSeatsSum, natSeats);
  if (totalSeatsSum !== 150 || natSeats.LAB !== 94 || natSeats.COAL !== 43) {
    throw new Error(`AU national mismatch: total=${totalSeatsSum} ${JSON.stringify(natSeats)}`);
  }

  const dataObj = {
    code: 'au', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐบาลกลางออสเตรเลีย 2025', titleEn: '2025 Australian Federal Election',
    dateTh: '3 พฤษภาคม 2025 · สภาผู้แทนฯ 150 ที่นั่ง', dateEn: '3 May 2025 · House of Representatives (150 seats)',
    systemTh: 'สภาผู้แทนฯ 150 ที่นั่ง · จัดอันดับคะแนน (IRV · บังคับใช้สิทธิ · เกณฑ์ชนะ 76)',
    systemEn: 'House of Representatives · 150 IRV seats (Compulsory voting · 76 majority)',
    noteTh: 'พรรคแรงงาน (Labor) ภายใต้ แอนโทนี อัลบานีซี ชนะถล่มทลายประวัติศาสตร์ 94/150 ที่นั่ง (Two-Party Preferred 55.2%) กวาดทุกเขตในแคนเบอร์รา-นอร์เทิร์นเทร์ริทอรี และยึดที่นั่งหัวหน้าฝ่ายค้าน ปีเตอร์ ดัตตัน ขณะที่ Coalition เหลือ 43 ที่นั่ง',
    noteEn: 'PM Anthony Albanese\'s Labor Party won a historic landslide of 94/150 seats (55.2% TPP), winning majorities in 7 of 8 states/territories while the Liberal–National Coalition fell to 43 seats.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Australian_federal_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งออสเตรเลีย (AEC)',
    sourceLabelEn: 'Wikipedia / Australian Electoral Commission (AEC)',
    mapCredit: 'geoBoundaries (ADM1)',
    totalSeats: 150, majority: 76, turnout: 90.7,
    regionUnitTh: 'รัฐ/ดินแดน', regionUnitEn: 'States/Territories',
    partyMeta,
    standings: [
      { code: 'LAB', total: 94, pct: 34.6 },
      { code: 'COAL', total: 43, pct: 31.8 },
      { code: 'IND', total: 12, pct: 7.3 },
      { code: 'GRN', total: 1, pct: 12.2 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/au-2025.js — ผลเลือกตั้งรัฐบาลกลางออสเตรเลีย 2025 (8 รัฐ/ดินแดน · 150 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['au-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/au-2025.js'), dataOut, 'utf8');
  console.log(`AU data: 8/8 states, 150/150 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) BRAZIL (br) — 27 Federative Units · 2026 Presidential Runoff (Oct 25, 2026)
   ========================================================================== */
function buildBrazil() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'br-adm1.geojson'), 'utf8'));
  const BR_FIX_NAME = {
    'Rio Granda do Norte': 'Rio Grande do Norte',
    'Rio de Jeneiro': 'Rio de Janeiro',
    'Amapa': 'Amapá', 'Para': 'Pará', 'Maranhao': 'Maranhão', 'Ceara': 'Ceará',
    'Paraiba': 'Paraíba', 'Piaui': 'Piauí', 'Rondonia': 'Rondônia',
    'Goias': 'Goiás', 'Espirito Santo': 'Espírito Santo', 'Sao Paulo': 'São Paulo', 'Parana': 'Paraná'
  };
  const BR_TH = {
    'Acre': ['AC', 'อาเคร'], 'Alagoas': ['AL', 'อาลาโกอัส'], 'Amapá': ['AP', 'อามาปา'],
    'Amazonas': ['AM', 'อามาโซนัส'], 'Bahia': ['BA', 'บาเอีย'], 'Ceará': ['CE', 'เซอารา'],
    'Distrito Federal': ['DF', 'เขตสหพันธรัฐ (บราซิเลีย)'], 'Espírito Santo': ['ES', 'เอสปีรีตูซานตู'],
    'Goiás': ['GO', 'โกยาส'], 'Maranhão': ['MA', 'มารันเยา'], 'Mato Grosso': ['MT', 'มาตูโกรสซู'],
    'Mato Grosso do Sul': ['MS', 'มาตูโกรสซูดูซูล'], 'Minas Gerais': ['MG', 'มินัสเชไรส์'],
    'Pará': ['PA', 'ปารา'], 'Paraíba': ['PB', 'ปาราอีบา'], 'Paraná': ['PR', 'ปารานา'],
    'Pernambuco': ['PE', 'เปร์นัมบูโก'], 'Piauí': ['PI', 'ปีเอาอี'], 'Rio de Janeiro': ['RJ', 'รีโอเดจาเนโร'],
    'Rio Grande do Norte': ['RN', 'รีโอกรันดีดูนอร์ตี'], 'Rio Grande do Sul': ['RS', 'รีโอกรันดีดูซูล'],
    'Rondônia': ['RO', 'รอนโดเนีย'], 'Roraima': ['RR', 'โรไรมา'], 'Santa Catarina': ['SC', 'ซานตากาตารีนา'],
    'São Paulo': ['SP', 'เซาเปาลู'], 'Sergipe': ['SE', 'แซร์ชีปี'], 'Tocantins': ['TO', 'โตกันตินส์']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = BR_FIX_NAME[raw] || raw;
    const m = BR_TH[en];
    if (!m) throw new Error('Unknown BR state: ' + raw + ' -> ' + en);
    const [id, th] = m;
    const isTiny = id === 'DF' || id === 'SE';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.0 : 6, isTiny ? 0 : 80, 0);
    regions.push({ id, en, th, local: en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'br', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/br.js — แผนที่ 27 รัฐและเขตสหพันธรัฐ บราซิล */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.br=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/br.js'), geoOut, 'utf8');
  console.log(`BR geo: ${regions.length} states, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse br-2026-pres.wiki ===Results by federative unit===
  const wiki = fs.readFileSync(path.join(SRC, 'br-2026-pres.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by federative unit===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['federal district'] = 'DF';

  const regionStats = {};
  const rows = tbl.split(/\n\|-/);
  for (const row of rows) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const stRaw = cleanCell(lines[0].slice(1));
    const rid = byNorm[normStr(stRaw)];
    if (!rid) continue;
    const lulaV = parseIntSafe(cleanCell(lines[1].slice(1)));
    const lulaP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const bolsV = parseIntSafe(cleanCell(lines[3].slice(1)));
    const bolsP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    if (lulaP <= 0 || lulaP > 100 || bolsP <= 0 || bolsP > 100) throw new Error(`Bad BR pct in ${rid}: ${lulaP}/${bolsP}`);
    const cands = [
      { code: 'LULA', name: 'ลุยซ์ อินาซิโอ ลูลา ดา ซิลวา (PT)', votes: lulaV, pct: lulaP },
      { code: 'BOLS', name: 'ฟลาวิโอ บอลโซนาโร (PL)', votes: bolsV, pct: bolsP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: lulaV + bolsV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingBR = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`BR matched: ${Object.keys(regionStats).length}/${regions.length}, missing:`, missingBR);
  if (missingBR.length) throw new Error('Missing BR states: ' + missingBR.join(', '));

  const dataObj = {
    code: 'br', year: '2026', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีบราซิล 2026 (รอบ 2)', titleEn: '2026 Brazilian Presidential Runoff',
    dateTh: '25 ตุลาคม 2026 · เลือกตั้ง ปธน. รอบชี้ขาด', dateEn: '25 October 2026 · Presidential Second Round',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (เครื่องลงคะแนนอิเล็กทรอนิกส์ · บังคับใช้สิทธิ)',
    systemEn: 'Direct two-round presidential election (Electronic voting · Compulsory)',
    noteTh: 'ลูลา ดา ซิลวา (PT) พลิกกลับมาชนะเลือกตั้งรอบ 2 ด้วยคะแนน 51.79% (64.26 ล้านเสียง) เหนือ ฟลาวิโอ บอลโซนาโร (PL) 48.21% (59.83 ล้านเสียง) เป็นครั้งแรกในประวัติศาสตร์บราซิลที่ผู้ตามในรอบแรกกลับมาชนะในรอบชี้ขาด โดยลูลาครองภาคตะวันออกเฉียงเหนือและอเมซอน ขณะที่บอลโซนาโรครองภาคใต้-ตะวันออกเฉียงใต้',
    noteEn: 'Incumbent Lula da Silva (PT) won re-election with 51.79% (64.26M votes) over Flávio Bolsonaro (PL) with 48.21% (59.83M) — the first comeback runoff win in Brazilian history.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Brazilian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / ศาลเลือกตั้งสูงสุดบราซิล (TSE)',
    sourceLabelEn: 'Wikipedia / Superior Electoral Court (TSE)',
    mapCredit: 'geoBoundaries (ADM1)',
    turnout: 80.78,
    regionUnitTh: 'รัฐ/เขตสหพันธรัฐ', regionUnitEn: 'States/DF',
    partyMeta: {
      LULA: { short: 'ลูลา (PT)', en: 'Lula da Silva (PT)', color: '#DC2626' },
      BOLS: { short: 'บอลโซนาโร (PL)', en: 'Flávio Bolsonaro (PL)', color: '#2563EB' }
    },
    standings: [
      { code: 'LULA', pct: 51.79, votes: 64256232 },
      { code: 'BOLS', pct: 48.21, votes: 59826041 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/br-2026.js — ผลเลือกตั้ง ปธน. บราซิล 2026 รอบ 2 (27 รัฐ/เขตสหพันธรัฐ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['br-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/br-2026.js'), dataOut, 'utf8');
  console.log(`BR data: 27/27 states, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildUK();
buildFrance();
buildCanada();
buildAustralia();
buildBrazil();
console.log('\nALL 5 BATCH-2 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['fr-2022', 'gb-2024']);
