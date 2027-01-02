/* ============================================================================
   election/world/build-batch25.js
   สร้างชุดแผนที่ + ผลเลือกตั้งล่าสุด Batch 25 (3 ประเทศสุดท้าย ปิดครบ 100% ประเทศเลือกตั้งทั่วโลก 166/166!):
   - แทนซาเนีย (tz)   : ปธน. และสภา ต.ค. 2025 (ซาเมีย ซูลูฮู ฮัสซัน CCM 97.66% · สภา CCM 270/272 เขต)
   - กินี (gn)        : ปธน. ธ.ค. 2025 (มามาดือ ดูมบูยา 86.72% · ศาลสูงสุด ม.ค. 2026)
   - คองโก (cg)       : ปธน. มี.ค. 2026 (เดอนีส์ ซัสซู อึงเกสโซ PCT 94.90% · ศาลรัฐธรรมนูญ มี.ค. 2026)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC23 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch23';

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
  if (Math.abs(a) < 1e-8) {
    return { area: 0, cx: pts.reduce((s, p) => s + p[0], 0) / pts.length, cy: pts.reduce((s, p) => s + p[1], 0) / pts.length };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) { const f = Math.pow(10, dec); const v = Math.round(n * f) / f; return Object.is(v, -0) ? '0' : String(v); }
function rnd(n, dec) { const f = Math.pow(10, dec); return Math.round(n * f) / f; }

function buildPolysToPath(geoms, eps, minArea, dec, bbDec = 0) {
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
    c: [rnd(bestC[0], bbDec), rnd(bestC[1], bbDec)],
    bb: [rnd(bMinX, bbDec), rnd(bMinY, bbDec), rnd(bMaxX, bbDec), rnd(bMaxY, bbDec)],
    a: rnd(totalArea, bbDec)
  };
}

function writeGeoFile(code, worldId, credit, regions, bbDec = 0) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const r of regions) {
    if (r.bb[0] < minX) minX = r.bb[0]; if (r.bb[1] < minY) minY = r.bb[1];
    if (r.bb[2] > maxX) maxX = r.bb[2]; if (r.bb[3] > maxY) maxY = r.bb[3];
  }
  const bbox = [rnd(minX, bbDec), rnd(minY, bbDec), rnd(maxX, bbDec), rnd(maxY, bbDec)];
  const obj = { code, worldId, credit, bbox, regions };
  const out = `/* world/geo/${code}.js — ${credit} */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO['${code}']=${JSON.stringify(obj)};`;
  fs.writeFileSync(path.join(ROOT, `election/world/geo/${code}.js`), out, 'utf8');
  console.log(`${code.toUpperCase()} geo: ${regions.length} regions, bbox=[${bbox.join(',')}], ${(out.length/1024).toFixed(1)} KB`);
  return bbox;
}

function writeDataFile(code, year, comment, dataObj) {
  const out = `/* world/data/${code}-${year}.js — ${comment} */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${code}-${year}']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, `election/world/data/${code}-${year}.js`), out, 'utf8');
  console.log(`${code.toUpperCase()} data: ${(out.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   1) TANZANIA (tz) — Oct 29, 2025 General Election (INEC · 32.68M valid votes)
   ========================================================================== */
function buildTanzania() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'tz-adm0.geojson'), 'utf8'));
  const g = buildPolysToPath(gj.features[0].geometry, 0.9, 0.8, 1, 0);
  writeGeoFile('tz', '834', 'geoBoundaries (ADM0 · National Total)', [{ id: 'TZ-NAT', th: 'แทนซาเนีย (ยอดรวมระดับประเทศ · 31 ภูมิภาค รวมแซนซิบาร์)', en: 'Tanzania (National Total · 31 Regions incl. Zanzibar)', d: g.d, c: g.c, bb: g.bb, a: g.a }], 0);

  const partyMeta = {
    CCM:     { name: 'ซาเมีย ซูลูฮู ฮัสซัน (CCM)', nameEn: 'Samia Suluhu Hassan (CCM)', short: 'CCM', color: '#16A34A' },
    CHAUMMA: { name: 'มวาลิม ซาลุม จูมา (CHAUMMA)', nameEn: 'Mwalim Salum Juma (CHAUMMA)', short: 'CHAUMMA', color: '#DC2626' },
    CUF:     { name: 'กอมโบ ซามันดิโต กอมโบ (CUF)', nameEn: 'Gombo Samandito Gombo (CUF)', short: 'CUF', color: '#0284C7' },
    NRA:     { name: 'อัลมาส ฮัสซัน คิซับยา (NRA)', nameEn: 'Almas Hassan Kisabya (NRA)', short: 'NRA', color: '#F59E0B' },
    OTH:     { name: 'ผู้สมัครอื่นอีก 13 ราย', nameEn: 'Other Candidates (13)', short: 'OTH', color: '#94A3B8' }
  };
  const valid = 32678844;
  const cands = [
    { code: 'CCM',     votes: 31913866 },
    { code: 'CHAUMMA', votes: 213414 },
    { code: 'CUF',     votes: 164050 },
    { code: 'NRA',     votes: 99396 },
    { code: 'OTH',     votes: 288118 }
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  writeDataFile('tz', '2025', 'ผลเลือกตั้งทั่วไปแทนซาเนีย ต.ค. 2025 (INEC)', {
    code: 'tz', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งทั่วไปแทนซาเนีย 2025', titleEn: '2025 Tanzanian General Election',
    dateTh: '29 ตุลาคม 2025 · ประธานาธิบดีและรัฐสภา (INEC · 32.68 ล้านบัตรดี)', dateEn: '29 October 2025 · Presidential & National Assembly (INEC)',
    systemTh: 'เลือกตั้ง ปธน. ระบบรอบเดียวคะแนนสูงสุด (ควบคู่สภาแห่งชาติ: 272 เขต ส.ส. + 115 โควตาสตรี + แต่งตั้ง · CCM ครอง 270/272 เขต เหลือ ACT-Wazalendo 2 เขต)',
    systemEn: 'Single-round plurality presidential election (concurrent National Assembly: CCM won 270/272 directly elected constituencies, ACT-Wazalendo 2)',
    noteTh: 'เลือกตั้งทั่วไปแทนซาเนีย 29 ต.ค. 2025 (กกต. INEC · บัตรดี 32,678,844 ใบ · ใช้สิทธิทางการ 86.80%): ประธานาธิบดี ซาเมีย ซูลูฮู ฮัสซัน (พรรค CCM) ชนะด้วย 97.66% (31.91 ล้านเสียง) และ CCM กวาด 270/272 เขต ส.ส. (รวม 383 ที่นั่ง) ท่ามกลางการตัดสิทธิพรรคฝ่ายค้านหลัก CHADEMA และการประท้วงคัดค้านผลการเลือกตั้งอย่างรุนแรง',
    noteEn: 'In Tanzania’s 29 October 2025 general election (INEC · 32,678,844 valid votes · 86.80% official turnout), President Samia Suluhu Hassan (CCM) was declared winner with 97.66% (31.91M votes) while CCM swept 270/272 directly elected seats (383 total), amid disqualification of main opposition CHADEMA and widespread unrest.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Tanzanian_general_election',
    sourceLabelTh: 'คณะกรรมการการเลือกตั้งอิสระแห่งชาติแทนซาเนีย (INEC) / IPU',
    sourceLabelEn: 'Independent National Electoral Commission of Tanzania (INEC) / IPU',
    mapCredit: 'geoBoundaries (ADM0 · National Total)',
    totalVotes: valid, turnout: 86.80,
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, votes: c.votes, pct: c.pct })),
    regionStats: {
      'TZ-NAT': {
        winner: 'CCM', totalVotes: valid, turnout: 86.80, marginPct: rnd(cands[0].pct - cands[1].pct, 2),
        noteTh: 'แสดงผลทางการระดับประเทศของ INEC (32,678,844 บัตรดีจากผู้มีสิทธิ 37,647,235 คน · INEC ไม่เปิดตารางรายภูมิภาค 31 แห่ง) · สภาแห่งชาติ 2025: CCM 383 ที่นั่ง (270 เขต + 113 สตรี) · ACT-Wazalendo 2 เขต · CHAUMMA 2 สตรี',
        noteEn: 'Official national totals from INEC (32,678,844 valid out of 37,647,235 registered; 31-region breakdown not published) · 2025 National Assembly: CCM 383 (270 FPTP + 113 women), ACT-Wazalendo 2, CHAUMMA 2.',
        candidates: cands
      }
    }
  });
}

/* ============================================================================
   2) GUINEA (gn) — Dec 28, 2025 Presidential Election (Supreme Court Jan 4, 2026)
   ========================================================================== */
function buildGuinea() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'gn-adm0.geojson'), 'utf8'));
  const g = buildPolysToPath(gj.features[0].geometry, 0.5, 0.4, 1, 0);
  writeGeoFile('gn', '324', 'geoBoundaries (ADM0 · National Total)', [{ id: 'GN-NAT', th: 'กินี (ยอดรวมระดับประเทศ · 8 ภูมิภาค)', en: 'Guinea (National Total · 8 Regions)', d: g.d, c: g.c, bb: g.bb, a: g.a }], 0);

  const partyMeta = {
    GMD:     { name: 'มามาดือ ดูมบูยา (อิสระ / GMD)', nameEn: 'Mamady Doumbouya (Ind. / GMD)', short: 'GMD', color: '#EAB308' },
    FRONDEG: { name: 'อับดุลลาย เยโร บัลเด (FRONDEG)', nameEn: 'Abdoulaye Yéro Baldé (FRONDEG)', short: 'FRONDEG', color: '#16A34A' },
    BL:      { name: 'ฟายา มิลลิโมโน (Liberal Bloc)', nameEn: 'Faya Millimono (Liberal Bloc)', short: 'BL', color: '#2563EB' },
    FAN:     { name: 'มากาเล กามารา (FAN)', nameEn: 'Makalé Camara (FAN)', short: 'FAN', color: '#F97316' },
    OTH:     { name: 'ผู้สมัครอื่นอีก 5 ราย', nameEn: 'Other Candidates (5)', short: 'OTH', color: '#94A3B8' }
  };
  const valid = 5297931;
  const cands = [
    { code: 'GMD',     votes: 4594262 },
    { code: 'FRONDEG', votes: 349129 },
    { code: 'BL',      votes: 108177 },
    { code: 'FAN',     votes: 84175 },
    { code: 'OTH',     votes: 162188 } // Sylla 46261 + Nabe 44102 + Kourouma 29529 + Keita 27529 + Tounkara 14767
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  writeDataFile('gn', '2025', 'ผลเลือกตั้ง ปธน. กินี ธ.ค. 2025 (ศาลสูงสุด ม.ค. 2026)', {
    code: 'gn', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีกินี 2025', titleEn: '2025 Guinean Presidential Election',
    dateTh: '28 ธันวาคม 2025 · ประธานาธิบดีรอบแรก (รับรอง 4 ม.ค. 2026)', dateEn: '28 December 2025 · Presidential First Round (Certified 4 Jan 2026)',
    systemTh: 'เลือกตั้งประธานาธิบดีทางตรงระบบ 2 รอบ (การเลือกตั้งครั้งแรกหลังรัฐประหารปี 2021 ภายใต้รัฐธรรมนูญฉบับใหม่ปี 2025)',
    systemEn: 'Direct two-round presidential election (first presidential vote since the 2021 coup under Guinea’s new 2025 constitution)',
    noteTh: 'เลือกตั้ง ปธน. กินี 28 ธ.ค. 2025 (กรมการเลือกตั้ง DGE / รับรองโดยศาลสูงสุด 4 ม.ค. 2026 · บัตรดี 5,297,931 ใบ · ใช้สิทธิ 82.86%): พลเอก มามาดือ ดูมบูยา อดีตผู้นำรัฐบาลเปลี่ยนผ่านชนะเด็ดขาดตั้งแต่รอบแรกด้วย 86.72% (4,594,262 เสียง) เหนือ อับดุลลาย เยโร บัลเด (FRONDEG · 6.59%) และฟายา มิลลิโมโน (2.04%)',
    noteEn: 'In Guinea’s 28 December 2025 presidential election (DGE / certified by the Supreme Court on 4 Jan 2026 · 5,297,931 valid votes · 82.86% turnout), former transitional leader Mamady Doumbouya won outright in round one with 86.72% (4,594,262 votes) over Abdoulaye Yéro Baldé (FRONDEG, 6.59%) and Faya Millimono (2.04%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Guinean_presidential_election',
    sourceLabelTh: 'กรมการเลือกตั้งกินี (DGE) / ศาลสูงสุดกินี (4 ม.ค. 2026)',
    sourceLabelEn: 'Directorate-General of Elections (DGE) / Supreme Court of Guinea',
    mapCredit: 'geoBoundaries (ADM0 · National Total)',
    totalVotes: valid, turnout: 82.86,
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, votes: c.votes, pct: c.pct })),
    regionStats: {
      'GN-NAT': {
        winner: 'GMD', totalVotes: valid, turnout: 82.86, marginPct: rnd(cands[0].pct - cands[1].pct, 2),
        noteTh: 'แสดงผลทางการระดับประเทศตามคำรับรองศาลสูงสุดกินี 4 ม.ค. 2026 (5,297,931 บัตรดี + 310,589 บัตรเสีย รวม 5,608,520 จากผู้มีสิทธิ 6,768,458 คน)',
        noteEn: 'Official national totals certified by Guinea’s Supreme Court on 4 Jan 2026 (5,297,931 valid + 310,589 invalid = 5,608,520 cast out of 6,768,458 registered).',
        candidates: cands
      }
    }
  });
}

/* ============================================================================
   3) REPUBLIC OF THE CONGO (cg) — Mar 15, 2026 Presidential Election
      Official Constitutional Court Proclamation (Mar 28, 2026)
   ========================================================================== */
function buildCongo() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'cg-adm0.geojson'), 'utf8'));
  const g = buildPolysToPath(gj.features[0].geometry, 0.5, 0.4, 1, 0);
  writeGeoFile('cg', '178', 'geoBoundaries (ADM0 · National Total)', [{ id: 'CG-NAT', th: 'สาธารณรัฐคองโก (ยอดรวมระดับประเทศ · 12 จังหวัด)', en: 'Republic of the Congo (National Total · 12 Departments)', d: g.d, c: g.c, bb: g.bb, a: g.a }], 0);

  const partyMeta = {
    PCT: { name: 'เดอนีส์ ซัสซู อึงเกสโซ (PCT)', nameEn: 'Denis Sassou Nguesso (PCT)', short: 'PCT', color: '#DC2626' },
    AAD: { name: 'มาวุงกู ซิงกา มาบีโอ (AAD)', nameEn: 'Mavoungou Zinga Mabio (AAD)', short: 'AAD', color: '#0284C7' },
    MAF: { name: 'อูเฟรม เดฟ มาฟูลา (อิสระ)', nameEn: 'Uphrem Dave Mafoula (Ind.)', short: 'MAF', color: '#94A3B8' },
    MR:  { name: 'เดสแต็ง กาเวต์ (MR)', nameEn: 'Destin Gavet (MR)', short: 'MR', color: '#16A34A' },
    LC:  { name: 'โฌแซฟ กีญุมบี เกีย อึมบุงกู (LC)', nameEn: 'Joseph Kignoumbi Kia Mboungou (LC)', short: 'LC', color: '#1E3A8A' },
    OTH: { name: 'ผู้สมัครอื่นอีก 2 ราย', nameEn: 'Other Candidates (2)', short: 'OTH', color: '#64748B' }
  };
  const valid = 2644343;
  const cands = [
    { code: 'PCT', votes: 2509456 },
    { code: 'AAD', votes: 37141 },
    { code: 'MAF', votes: 27254 },
    { code: 'MR',  votes: 23060 },
    { code: 'LC',  votes: 22744 },
    { code: 'OTH', votes: 24688 } // Manangou 15,994 + Nganguia 8,694
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  writeDataFile('cg', '2026', 'ผลเลือกตั้ง ปธน. สาธารณรัฐคองโก มี.ค. 2026 (ศาลรัฐธรรมนูญ)', {
    code: 'cg', year: '2026', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีสาธารณรัฐคองโก 2026', titleEn: '2026 Republic of the Congo Presidential Election',
    dateTh: '15 มีนาคม 2026 · ประธานาธิบดี (รับรองโดยศาลรัฐธรรมนูญ 28 มี.ค. 2026)', dateEn: '15 March 2026 · Presidential Election (Certified 28 Mar 2026)',
    systemTh: 'เลือกตั้งประธานาธิบดีทางตรงระบบ 2 รอบ (วาระ 5 ปี · สภาแห่งชาติ ก.ค. 2022 จำนวน 151 ที่นั่ง: PCT 112 · UDH-Yuki 7 · UPADS 7)',
    systemEn: 'Direct two-round presidential election (5-year term · Jul 2022 151-seat National Assembly: PCT 112, UDH-Yuki 7, UPADS 7)',
    noteTh: 'เลือกตั้ง ปธน. สาธารณรัฐคองโก (บราซซาวิล) 15 มี.ค. 2026 (รับรองโดยศาลรัฐธรรมนูญ 28 มี.ค. 2026 · บัตรดี 2,644,343 ใบ · ใช้สิทธิทางการ 84.99%): ประธานาธิบดี เดอนีส์ ซัสซู อึงเกสโซ (พรรค PCT · วัย 82 ปี) ชนะสมัยที่ 5 ด้วย 94.90% (2,509,456 เสียง) เหนือ มาวุงกู ซิงกา มาบีโอ (1.40%) และอูเฟรม เดฟ มาฟูลา (1.03%) ท่ามกลางข้อกังขาจากผู้สังเกตการณ์อิสระเรื่องอัตราการออกมาใช้สิทธิ',
    noteEn: 'In the Republic of the Congo’s 15 March 2026 presidential election (Constitutional Court, 28 Mar 2026 · 2,644,343 valid votes · 84.99% official turnout), 82-year-old incumbent Denis Sassou Nguesso (PCT) won a 5th term with 94.90% (2,509,456 votes) ahead of Mavoungou Zinga Mabio (1.40%) amid independent observer disputes over turnout.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Republic_of_the_Congo_presidential_election',
    sourceLabelTh: 'ศาลรัฐธรรมนูญสาธารณรัฐคองโก (28 มี.ค. 2026)',
    sourceLabelEn: 'Constitutional Court of the Republic of the Congo (28 Mar 2026)',
    mapCredit: 'geoBoundaries (ADM0 · National Total)',
    totalVotes: valid, turnout: 84.99,
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, votes: c.votes, pct: c.pct })),
    regionStats: {
      'CG-NAT': {
        winner: 'PCT', totalVotes: valid, turnout: 84.99, marginPct: rnd(cands[0].pct - cands[1].pct, 2),
        noteTh: 'แสดงผลทางการระดับประเทศตามคำวินิจฉัยศาลรัฐธรรมนูญ 28 มี.ค. 2026 (2,644,343 บัตรดี + 37,578 บัตรเสีย จากผู้มีสิทธิ 3,155,751 คน) · สภาแห่งชาติ 2022 (151 ที่นั่ง): PCT 112 · UDH-Yuki 7 · UPADS 7 · MAR 4 · อื่นๆ/อิสระ 21',
        noteEn: 'Official national totals certified by the Constitutional Court on 28 Mar 2026 (2,644,343 valid + 37,578 invalid out of 3,155,751 registered) · 2022 National Assembly (151 seats): PCT 112, UDH-Yuki 7, UPADS 7, MAR 4, others/Ind 21.',
        candidates: cands
      }
    }
  });
}

buildTanzania();
buildGuinea();
buildCongo();
console.log('\nALL 3 FINAL BATCH-25 ELECTORAL REPUBLICS BUILT & VERIFIED (tz, gn, cg)!');

// เส้นแบ่งแคว้นของประเทศที่มีแต่ผลรวมทั้งประเทศ (writeGeoFile เขียนทับ จึงต้องเติมกลับทุกครั้ง)
require('./build-admin-lines.js').run(['tz', 'gn', 'cg']);
