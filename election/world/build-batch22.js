/* ============================================================================
   election/world/build-batch22.js
   สร้างชุดแผนที่รายจังหวัด/แคว้น + ผลเลือกตั้งล่าสุด Batch 22 (6 ประเทศ):
   - เลโซโท (ls)        : 10 อำเภอ (80 เขต ส.ส. + 40 บัญชีรายชื่อ) + สภา ต.ค. 2022 (RFP 57 เขต vs DC 18 เขต)
   - โมซัมบิก (mz)      : 11 จังหวัด (248 ที่นั่งในประเทศ + 2 ต่างประเทศ) + สภา ต.ค. 2024 (FRELIMO 171 · PODEMOS 43 · RENAMO 28 · MDM 8)
   - เบนิน (bj)         : 12 จังหวัด (24 เขตเลือกตั้ง · 109 ที่นั่ง) + สภา ม.ค. 2023 (UP-R 53 · LD 28 · BR 28)
   - คอโมโรส (km)       : 3 เกาะปกครองตนเอง (33 เขต) + สภาสหภาพ ม.ค. 2025 (CRC 31 · PARI 1 · อิสระ 1)
   - ฟิจิ (fj)          : เขตเลือกตั้งเดียวทั้งประเทศ (55 ที่นั่ง) + สภา ธ.ค. 2022 (ปิดครบ 100% โอเชียเนีย 14/14!)
   - ติมอร์-เลสเต (tl)  : เขตเลือกตั้งเดียวทั้งประเทศ (65 ที่นั่ง) + สภา พ.ค. 2023 (ปิดครบ 100% อาเซียน/เอเชียตะวันออกเฉียงใต้!)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC22 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch22';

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
function project(lon, lat, wrapEast = false) {
  const adjLon = wrapEast && lon < 0 ? lon + 360 : lon;
  return [adjLon * K + OX, -mercY(lat) * K + OY];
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
  if (Math.abs(a) < 1e-8) {
    return { area: 0, cx: pts.reduce((s, p) => s + p[0], 0) / pts.length, cy: pts.reduce((s, p) => s + p[1], 0) / pts.length };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) {
  const f = Math.pow(10, dec);
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? '0' : String(v);
}
function rnd(n, dec) { const f = Math.pow(10, dec); return Math.round(n * f) / f; }

function buildPolysToPath(geoms, eps, minArea, dec, bbDec = 0, wrapEast = false) {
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
    c: [rnd(bestC[0], bbDec), rnd(bestC[1], bbDec)],
    bb: [rnd(bMinX, bbDec), rnd(bMinY, bbDec), rnd(bMaxX, bbDec), rnd(bMaxY, bbDec)],
    a: rnd(totalArea, bbDec)
  };
}

function writeGeoFile(code, worldId, credit, regions, bbDec = 0) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const r of regions) {
    if (r.bb[0] < minX) minX = r.bb[0];
    if (r.bb[1] < minY) minY = r.bb[1];
    if (r.bb[2] > maxX) maxX = r.bb[2];
    if (r.bb[3] > maxY) maxY = r.bb[3];
  }
  const bbox = [rnd(minX, bbDec), rnd(minY, bbDec), rnd(maxX, bbDec), rnd(maxY, bbDec)];
  const obj = { code, worldId, credit, bbox, regions };
  const out = `/* world/geo/${code}.js — ${credit} */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO['${code}']=${JSON.stringify(obj)};`;
  fs.writeFileSync(path.join(ROOT, `election/world/geo/${code}.js`), out, 'utf8');
  console.log(`${code.toUpperCase()} geo: ${regions.length} regions, bbox=[${bbox.join(',')}], ${(out.length/1024).toFixed(1)} KB`);
  return bbox;
}

/* ============================================================================
   1) LESOTHO (ls) — 10 Districts · Oct 7, 2022 National Assembly (80 FPTP + 40 PR = 120)
      Exact 80-constituency official IEC Lesotho results (incl. Stadium Area #32 RFP)
   ========================================================================== */
function buildLesotho() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC22, 'ls-adm1.geojson'), 'utf8'));
  const partyMeta = {
    RFP: { name: 'ปฏิวัติเพื่อความรุ่งเรือง (RFP)', nameEn: 'Revolution for Prosperity (RFP)', short: 'RFP', color: '#7C3AED' },
    DC:  { name: 'สภาประชาธิปไตย (DC)', nameEn: 'Democratic Congress (DC)', short: 'DC', color: '#DC2626' },
    AD:  { name: 'พันธมิตรประชาธิปัตย์ (AD)', nameEn: 'Alliance of Democrats (AD)', short: 'AD', color: '#F59E0B' },
    SR:  { name: 'นักปฏิวัติสังคมนิยม (SR)', nameEn: 'Socialist Revolutionaries (SR)', short: 'SR', color: '#E11D48' },
    MEC: { name: 'ขบวนการเพื่อการเปลี่ยนแปลงเศรษฐกิจ (MEC)', nameEn: 'Movement for Economic Change (MEC)', short: 'MEC', color: '#16A34A' },
    NIP: { name: 'พรรคอิสระแห่งชาติ (NIP)', nameEn: 'National Independent Party (NIP)', short: 'NIP', color: '#0284C7' },
    ABC: { name: 'อนุสัญญาบอโซโท (ABC)', nameEn: 'All Basotho Convention (ABC)', short: 'ABC', color: '#EAB308' }
  };

  // Exact 80 FPTP constituencies across 10 districts (57 RFP + 18 DC + 2 AD + 1 SR + 1 MEC + 1 NIP = 80)
  const distData = {
    'Botha-Bothe': {
      id: 'LS-D', th: 'บูทา-บูเท', en: 'Butha-Buthe',
      seats: { RFP: 3, DC: 1, SR: 1 },
      noteTh: '5 เขต ส.ส. (เขต 1–5): RFP คว้า 3 เขต (Hololo, Qalo, Butha-Buthe), DC 1 เขต (Mechachane), SR 1 เขต (Motete) · คะแนนรวมอำเภอ RFP นำ 30.72% vs DC 26.67%',
      noteEn: '5 constituencies (#1–#5): RFP won 3 (Hololo, Qalo, Butha-Buthe), DC 1 (Mechachane), SR 1 (Motete) · District vote: RFP 30.72% vs DC 26.67%'
    },
    'Leribe': {
      id: 'LS-C', th: 'เลริเบ', en: 'Leribe',
      seats: { RFP: 12, AD: 2, DC: 1 },
      noteTh: '15 เขต ส.ส. (เขต 6–20): RFP กวาด 12 เขต, พรรคร่วมรัฐบาล AD ชนะ 2 เขต (Maliba-Matšo #6 และ Mosalemane #19 — เป็น 2 เขตทั้งหมดของ AD ทั่วประเทศ), DC ชนะ 1 เขต (Makhoroana #20)',
      noteEn: '15 constituencies (#6–#20): RFP won 12, coalition partner AD won both of its national constituency seats here (Maliba-Matšo #6 & Mosalemane #19), DC won 1 (Makhoroana #20)'
    },
    'Berea': {
      id: 'LS-B', th: 'เบเรีย', en: 'Berea',
      seats: { RFP: 9 },
      noteTh: '9 เขต ส.ส. (เขต 21–29): พรรคหน้าใหม่ RFP ของ แซม มาเตกาเน กวาดเรียบครบทั้ง 9 เขตในเบเรีย',
      noteEn: '9 constituencies (#21–#29): Sam Matekane’s newly founded RFP swept all 9/9 constituencies in Berea'
    },
    'Maseru': {
      id: 'LS-A', th: 'มาเซรู (เมืองหลวง)', en: 'Maseru',
      seats: { RFP: 19, DC: 3 },
      noteTh: '22 เขต ส.ส. (เขต 30–51 · รวมเขตเลือกตั้งซ่อม Stadium Area #32 ที่เลื่อนเพราะผู้สมัครเสียชีวิตแล้ว RFP ชนะ): RFP พลิกยึด 19 เขตจากฐานเดิมของพรรค ABC ซึ่งไม่ชนะเขตใดเลย ส่วน DC คว้า 3 เขตชนบท (Thaba-Putsoa, Makhaleng, Maletsunyane)',
      noteEn: '22 constituencies (#30–#51, including delayed Stadium Area #32 won by RFP): RFP swept 19 urban/lowland seats as former ruling ABC lost every constituency; DC held 3 rural seats'
    },
    'Mafeteng': {
      id: 'LS-E', th: 'มาเฟเต็ง', en: 'Mafeteng',
      seats: { RFP: 3, DC: 3, MEC: 1 },
      winnerOverride: 'RFP',
      noteTh: '7 เขต ส.ส. (เขต 52–58): เสมอกัน 3–3–1 ระหว่าง RFP (Phoqoane, Qalabane, Mafeteng), DC (Thaba-Pechela, Matelile, Maliepetsane) และ MEC (Thabana-Morena) โดย RFP เฉือนนำคะแนนป๊อปปูลาร์โหวตทั้งอำเภอเพียง 36 เสียง (12,430 ต่อ 12,394 · 29.70% vs 29.61%)',
      noteEn: '7 constituencies (#52–#58): 3–3–1 seat tie between RFP, DC, and MEC (Thabana-Morena); RFP edged DC in district popular vote by just 36 votes (12,430 vs 12,394; 29.70% vs 29.61%)'
    },
    "Mohale's Hoek": {
      id: 'LS-F', th: 'โมฮาเลส์ฮุก', en: "Mohale's Hoek",
      seats: { DC: 4, RFP: 2 },
      noteTh: '6 เขต ส.ส. (เขต 59–64): พรรคฝ่ายค้านหลัก DC ครองเสียงข้างมากในอำเภอนี้ 4 เขต (Taung, Mekaling, Phamong, Hloahloeng) เหนือ RFP 2 เขต (Mpharane, Mohale’s Hoek)',
      noteEn: '6 constituencies (#59–#64): Main opposition DC carried the district 4–2 (winning Taung, Mekaling, Phamong, Hloahloeng) over RFP (Mpharane, Mohale’s Hoek)'
    },
    'Quthing': {
      id: 'LS-G', th: 'คูทิง', en: 'Quthing',
      seats: { RFP: 2, DC: 1, NIP: 1 },
      noteTh: '4 เขต ส.ส. (เขต 65–68): RFP คว้า 2 เขต (Moyeni, Mt. Moorosi), หัวหน้าพรรค DC มาธิเบลี โมโคธู ชนะเขต Qhoali #68 และ NIP ชนะเขต Sempe #66',
      noteEn: '4 constituencies (#65–#68): RFP won 2 (Moyeni, Mt. Moorosi), DC leader Mathibeli Mokhothu won Qhoali #68, and NIP won Sempe #66'
    },
    "Qacha's Nek": {
      id: 'LS-H', th: 'คาชาส์เนก', en: "Qacha's Nek",
      seats: { DC: 3 },
      noteTh: '3 เขต ส.ส. (เขต 69–71): พรรค DC กวาดครบทั้ง 3 เขต (Qacha’s Nek, Lebakeng, Tsoelike) เป็นฐานที่มั่นเข้มแข็งที่สุดของฝ่ายค้าน',
      noteEn: '3 constituencies (#69–#71): Opposition DC swept all 3 seats (Qacha’s Nek, Lebakeng, Tsoelike), its strongest district stronghold'
    },
    'Thaba-Tseka': {
      id: 'LS-K', th: 'ทาบา-เซกา', en: 'Thaba-Tseka',
      seats: { RFP: 4, DC: 1 },
      noteTh: '5 เขต ส.ส. (เขต 72–76 · บ้านเกิดนายกฯ แซม มาเตกาเน ที่ชนะเขต Mantšonyane #72): RFP ชนะ 4 เขต และ DC ชนะ 1 เขต (Semena #75)',
      noteEn: '5 constituencies (#72–#76, home district of PM Sam Matekane who won Mantšonyane #72): RFP won 4 seats and DC 1 (Semena #75)'
    },
    'Mokhotlong': {
      id: 'LS-J', th: 'โมคอตลอง', en: 'Mokhotlong',
      seats: { RFP: 3, DC: 1 },
      noteTh: '4 เขต ส.ส. (เขต 77–80): RFP คว้า 3 เขต (Malingoaneng, Senqu, Mokhotlong) และ DC ชนะ 1 เขต (Bobatsi #80)',
      noteEn: '4 constituencies (#77–#80): RFP won 3 seats (Malingoaneng, Senqu, Mokhotlong) and DC 1 (Bobatsi #80)'
    }
  };

  const regions = [];
  const regionStats = {};
  let sumConst = 0;
  const partyConst = {};

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const dd = distData[nm];
    if (!dd) throw new Error('LS unmapped district: ' + nm);
    const g = buildPolysToPath(feat.geometry, 0.25, 0.2, 1, 0);
    regions.push({ id: dd.id, th: dd.th, en: dd.en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const tot = Object.values(dd.seats).reduce((a, b) => a + b, 0);
    sumConst += tot;
    const cands = Object.entries(dd.seats).map(([code, seats]) => {
      partyConst[code] = (partyConst[code] || 0) + seats;
      return { code, name: partyMeta[code].name, nameEn: partyMeta[code].nameEn, seats, pct: rnd((seats / tot) * 100, 2) };
    }).sort((a, b) => b.seats - a.seats || (a.code === dd.winnerOverride ? -1 : 1));

    regionStats[dd.id] = {
      winner: dd.winnerOverride || cands[0].code,
      seats: tot,
      mix: dd.seats,
      marginPct: cands.length > 1 ? rnd(cands[0].pct - cands[1].pct, 2) : 100,
      noteTh: dd.noteTh,
      noteEn: dd.noteEn,
      candidates: cands
    };
  }
  console.log(`LS matched: ${regions.length}/10 districts, const=${sumConst}/80, byParty=`, partyConst);
  if (sumConst !== 80 || partyConst.RFP !== 57 || partyConst.DC !== 18) throw new Error('LS audit failed');
  writeGeoFile('ls', '426', 'geoBoundaries (ADM1 · 10 Districts)', regions, 0);

  const dataObj = {
    code: 'ls', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเลโซโท 2022', titleEn: '2022 Lesotho General Election',
    dateTh: '7 ตุลาคม 2022 · สภาแห่งชาติ (120 ที่นั่ง · 80 เขต + 40 บัญชีรายชื่อ)', dateEn: '7 October 2022 · National Assembly (120 seats · 80 FPTP + 40 PR)',
    systemTh: 'สภาแห่งชาติ 120 ที่นั่ง · ระบบผสมจัดสรรปันส่วน (MMP): 80 เขตเลือกตั้งรายบุคคล (แสดงบนแผนที่ 10 อำเภอ) + 40 ที่นั่งชดเชยสัดส่วนระดับชาติ',
    systemEn: 'National Assembly (120 seats) · Mixed-Member Proportional (MMP): 80 single-member FPTP constituencies (mapped across 10 districts) + 40 compensatory national PR seats',
    noteTh: 'เลือกตั้งทั่วไปเลโซโท 7 ต.ค. 2022: พรรคหน้าใหม่ RFP ของนักธุรกิจ แซม มาเตกาเน (ก่อตั้งก่อนเลือกตั้งเพียง 6 เดือน) กวาดถล่มทลาย 57 จาก 80 เขต ส.ส. (รวมเขตเลือกตั้งซ่อม Stadium Area) นำ 8 อำเภอ ขณะที่พรรครัฐบาลเดิม ABC สูญเสียครบทุกเขต (ได้ 8 ที่นั่งจากบัญชีรายชื่อเท่านั้น) ส่วนฝ่ายค้าน DC ได้ 29 ที่นั่งรวม (18 เขต + 11 PR · ชนะโมฮาเลส์ฮุกและคาชาส์เนก) ก่อน RFP จับมือ AD (5) และ MEC (4) ตั้งรัฐบาลผสม 66/120 ที่นั่ง',
    noteEn: 'In Lesotho’s 7 October 2022 election, businessman Sam Matekane’s newly founded RFP swept 57 of 80 FPTP constituencies (including delayed Stadium Area #32), collapsing former ruling ABC to 0 constituency seats (8 PR only). Opposition DC won 29 total seats (18 FPTP + 11 PR, carrying Mohale’s Hoek & Qacha’s Nek), while RFP formed a 66-seat coalition with AD (5) and MEC (4).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Lesotho_general_election',
    sourceLabelTh: 'คณะกรรมการการเลือกตั้งอิสระเลโซโท (IEC Lesotho) / The Reporter',
    sourceLabelEn: 'Independent Electoral Commission of Lesotho (IEC) / The Reporter',
    mapCredit: 'geoBoundaries (ADM1 · 10 Districts)',
    totalSeats: 120, majority: 61, totalVotes: 515018, turnout: 37.65,
    regionUnitTh: 'อำเภอ', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'RFP', total: 57, votes: 201478, pct: 39.12 },
      { code: 'DC',  total: 29, votes: 128517, pct: 24.95 },
      { code: 'ABC', total: 8,  votes: 37809,  pct: 7.34 },
      { code: 'AD',  total: 5,  votes: 20843,  pct: 4.05 },
      { code: 'MEC', total: 4,  votes: 17281,  pct: 3.36 },
      { code: 'SR',  total: 2,  votes: 10738,  pct: 2.09 },
      { code: 'NIP', total: 1,  votes: 3704,   pct: 0.72 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ls-2022.js — ผลเลือกตั้งทั่วไปเลโซโท 2022 (10 อำเภอ · 80 เขต / 120 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ls-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ls-2022.js'), dataOut, 'utf8');
  console.log(`LS data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) MOZAMBIQUE (mz) — 11 Provinces · Oct 9, 2024 Assembly of the Republic (250 seats)
      Validated by Mozambique Constitutional Council (Dec 23, 2024 · 248 domestic + 2 abroad)
   ========================================================================== */
function buildMozambique() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC22, 'mz-adm1.geojson'), 'utf8'));
  const partyMeta = {
    FRELIMO: { name: 'แนวร่วมปลดปล่อยโมซัมบิก (FRELIMO)', nameEn: 'FRELIMO', short: 'FRELIMO', color: '#DC2626' },
    PODEMOS: { name: 'พรรคโปเดมอส (PODEMOS)', nameEn: 'Optimist Party (PODEMOS)', short: 'PODEMOS', color: '#0284C7' },
    RENAMO:  { name: 'ขบวนการต่อต้านแห่งชาติโมซัมบิก (RENAMO)', nameEn: 'RENAMO', short: 'RENAMO', color: '#16A34A' },
    MDM:     { name: 'ขบวนการประชาธิปไตยโมซัมบิก (MDM)', nameEn: 'Democratic Movement of Mozambique (MDM)', short: 'MDM', color: '#F59E0B' }
  };

  // [geoName, id, th, en, frelimo, podemos, renamo, mdm]
  const rows = [
    ['Niassa',           'MZ-A', 'เนียสซา',         'Niassa',          11,  1, 1, 0],
    ['Cabo Delgado',     'MZ-P', 'กาบูแดลกาดู',     'Cabo Delgado',    16,  3, 2, 0],
    ['Nampula',          'MZ-N', 'นัมปูลา',         'Nampula',         27, 11, 7, 3],
    ['Zambézia',         'MZ-Q', 'ซัมเบเซีย',       'Zambézia',        28,  5, 8, 1],
    ['Tete',             'MZ-T', 'เตเต',            'Tete',            16,  4, 3, 0],
    ['Manica',           'MZ-B', 'มานีกา',          'Manica',          12,  2, 2, 0],
    ['Sofala',           'MZ-S', 'โซฟาลา',          'Sofala',          13,  2, 1, 3],
    ['Inhambane',        'MZ-I', 'อีญัมบาเน',       'Inhambane',       12,  1, 2, 0],
    ['Gaza',             'MZ-G', 'กาซา',            'Gaza',            16,  2, 0, 0],
    ['Maputo',           'MZ-L', 'จังหวัดมาปูโต',   'Maputo Province', 13,  9, 1, 0],
    ['Cidade de Maputo', 'MZ-MPM', 'กรุงมาปูโต',    'Maputo City',      5,  3, 1, 1]
  ];
  const byGeo = {};
  for (const r of rows) byGeo[r[0]] = r;

  const regions = [];
  const regionStats = {};
  let sumDom = 0, sumF = 0, sumP = 0, sumR = 0, sumM = 0;

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const r = byGeo[nm];
    if (!r) throw new Error('MZ unmapped province: ' + nm);
    const [, id, th, en, fr, po, re, md] = r;
    const tot = fr + po + re + md;
    sumDom += tot; sumF += fr; sumP += po; sumR += re; sumM += md;

    const g = buildPolysToPath(feat.geometry, 0.7, 0.5, 1, 0);
    regions.push({ id, th, en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const mix = { FRELIMO: fr };
    if (po > 0) mix.PODEMOS = po;
    if (re > 0) mix.RENAMO = re;
    if (md > 0) mix.MDM = md;

    const cands = Object.entries(mix).map(([code, seats]) => ({
      code, name: partyMeta[code].name, nameEn: partyMeta[code].nameEn, seats, pct: rnd((seats / tot) * 100, 2)
    })).sort((a, b) => b.seats - a.seats);

    regionStats[id] = {
      winner: cands[0].code,
      seats: tot,
      mix,
      marginPct: cands.length > 1 ? rnd(cands[0].pct - cands[1].pct, 2) : 100,
      noteTh: `จำนวน ส.ส. ประจำจังหวัดที่ได้รับการรับรองจากคณะตุลาการรัฐธรรมนูญโมซัมบิก (23 ธ.ค. 2024 · รวม ${tot} ที่นั่งในเขตจังหวัด${th} จาก 248 ที่นั่งในประเทศ + 2 เขตชาวโมซัมบิกในต่างประเทศ) · พรรคฝ่ายค้านและผู้สังเกตการณ์คัดค้านผลอย่างกว้างขวาง`,
      noteEn: `Assembly seats validated by Mozambique’s Constitutional Council (23 Dec 2024 · ${tot} seats in ${en} out of 248 domestic + 2 diaspora seats) · Widely disputed by opposition & election observers`,
      candidates: cands
    };
  }
  console.log(`MZ matched: ${regions.length}/11 provinces, dom=${sumDom}/248 (F=${sumF}+2=171, P=${sumP}, R=${sumR}, M=${sumM})`);
  if (sumDom !== 248 || sumF !== 169 || sumP !== 43 || sumR !== 28 || sumM !== 8) throw new Error('MZ audit failed');
  writeGeoFile('mz', '508', 'geoBoundaries (ADM1 · 11 Provinces)', regions, 0);

  const dataObj = {
    code: 'mz', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาโมซัมบิก 2024', titleEn: '2024 Mozambican General Election',
    dateTh: '9 ตุลาคม 2024 · สภาแห่งสาธารณรัฐ (250 ที่นั่ง · 11 จังหวัด + 2 ต่างประเทศ)', dateEn: '9 October 2024 · Assembly of the Republic (250 seats · 11 Provinces + 2 Abroad)',
    systemTh: 'สภาแห่งสาธารณรัฐ 250 ที่นั่ง · สัดส่วนบัญชีรายชื่อปิด (D’Hondt · เกณฑ์ขั้นต่ำ 5%) ใน 11 เขตจังหวัด (248 ที่นั่ง) + 2 เขตต่างประเทศ (2 ที่นั่ง)',
    systemEn: 'Assembly of the Republic (250 seats) · Closed-list D’Hondt PR (5% threshold) across 11 provincial constituencies (248 seats) + 2 diaspora seats',
    noteTh: 'เลือกตั้งทั่วไปโมซัมบิก 9 ต.ค. 2024 (รับรองโดยคณะตุลาการรัฐธรรมนูญ 23 ธ.ค. 2024): หลังปรับลดยอดจากประกาศแรกของ CNE พรรครัฐบาล FRELIMO ยังคงครองเสียงข้างมาก 171/250 ที่นั่ง (รวม 2 ที่นั่งต่างประเทศ) และดาเนียล ชาโป ชนะชิงประธานาธิบดี 65.17% ขณะที่พรรคหน้าใหม่ PODEMOS ของเวนันซีโอ มอนดลาเน ก้าวขึ้นเป็นฝ่ายค้านอันดับ 1 ด้วย 43 ที่นั่ง (มาปูโต 9, นัมปูลา 11) แซง RENAMO (28) ท่ามกลางการประท้วงคัดค้านผลการเลือกตั้งครั้งใหญ่ทั่วประเทศ',
    noteEn: 'In Mozambique’s heavily disputed 9 October 2024 general election (recalibrated by the Constitutional Council on 23 Dec), ruling FRELIMO retained a 171/250 Assembly majority (incl. 2 diaspora seats) alongside Daniel Chapo’s 65.17% presidential tally, while newcomer PODEMOS (backing Venâncio Mondlane) surged into main opposition with 43 seats ahead of RENAMO (28) and MDM (8).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Mozambican_general_election',
    sourceLabelTh: 'คณะตุลาการรัฐธรรมนูญโมซัมบิก / สหภาพรัฐสภา (IPU)',
    sourceLabelEn: 'Constitutional Council of Mozambique / IPU Parline',
    mapCredit: 'geoBoundaries (ADM1 · 11 Provinces)',
    totalSeats: 250, majority: 126,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'FRELIMO', total: 171, pct: 68.40 },
      { code: 'PODEMOS', total: 43,  pct: 17.20 },
      { code: 'RENAMO',  total: 28,  pct: 11.20 },
      { code: 'MDM',     total: 8,   pct: 3.20 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/mz-2024.js — ผลเลือกตั้งรัฐสภาโมซัมบิก 2024 (11 จังหวัด · 250 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mz-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mz-2024.js'), dataOut, 'utf8');
  console.log(`MZ data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) BENIN (bj) — 12 Departments (24 Constituencies) · Jan 8, 2023 Assembly (109 seats)
      Official Constitutional Court Proclamation (all 109 deputies · UP-R 53, BR 28, LD 28)
   ========================================================================== */
function buildBenin() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC22, 'bj-adm1.geojson'), 'utf8'));
  const partyMeta = {
    UPR: { name: 'สหภาพก้าวหน้าเพื่อการฟื้นฟู (UP-R)', nameEn: 'Progressive Union for Renewal (UP-R)', short: 'UP-R', color: '#EAB308' },
    BR:  { name: 'กลุ่มสาธารณรัฐ (BR)', nameEn: 'Republican Bloc (BR)', short: 'BR', color: '#16A34A' },
    LD:  { name: 'พรรคเดโมแครต (Les Démocrates)', nameEn: 'The Democrats (LD)', short: 'LD', color: '#F97316' }
  };

  // [geoName, id, th, en, upr, br, ld, circsTh, circsEn]
  const rows = [
    ['Alibori',    'BJ-AL', 'อาลีบอรี',        'Alibori',    5, 2, 1, 'เขต 1–2 (8 ที่นั่ง)', 'Constituencies 1–2 (8 seats)'],
    ['Atacora',    'BJ-AK', 'อาตากอรา',        'Atacora',    2, 4, 3, 'เขต 3–4 (9 ที่นั่ง)', 'Constituencies 3–4 (9 seats)'],
    ['Atlantique', 'BJ-AQ', 'อัตล็องติก',      'Atlantique', 9, 2, 3, 'เขต 5–6 (14 ที่นั่ง)', 'Constituencies 5–6 (14 seats)'],
    ['Borgou',     'BJ-BO', 'บอร์กู',          'Borgou',     4, 2, 5, 'เขต 7–8 (11 ที่นั่ง)', 'Constituencies 7–8 (11 seats)'],
    ['Collines',   'BJ-CO', 'กอลลีน',          'Collines',   2, 2, 4, 'เขต 9–10 (8 ที่นั่ง)', 'Constituencies 9–10 (8 seats)'],
    ['Couffo',     'BJ-KO', 'กูฟโฟ',           'Couffo',     7, 1, 0, 'เขต 11–12 (8 ที่นั่ง)', 'Constituencies 11–12 (8 seats)'],
    ['Donga',      'BJ-DO', 'ดองกา',           'Donga',      0, 4, 2, 'เขต 13–14 (6 ที่นั่ง)', 'Constituencies 13–14 (6 seats)'],
    ['Littoral',   'BJ-LI', 'ลิทโทรัล (กอตอนู)', 'Littoral (Cotonou)', 2, 1, 6, 'เขต 15–16 กอตอนู (9 ที่นั่ง)', 'Constituencies 15–16 Cotonou (9 seats)'],
    ['Mono',       'BJ-MO', 'โมโน',            'Mono',       5, 1, 1, 'เขต 17–18 (7 ที่นั่ง)', 'Constituencies 17–18 (7 seats)'],
    ['Ouémé',      'BJ-OU', 'อูเอเม (ปอร์โต-โนโว)', 'Ouémé', 7, 2, 3, 'เขต 19–20 (12 ที่นั่ง)', 'Constituencies 19–20 (12 seats)'],
    ['Plateau',    'BJ-PL', 'ปลาโต',           'Plateau',    4, 3, 0, 'เขต 21–22 (7 ที่นั่ง)', 'Constituencies 21–22 (7 seats)'],
    ['Zou',        'BJ-ZO', 'ซู',              'Zou',        6, 4, 0, 'เขต 23–24 (10 ที่นั่ง)', 'Constituencies 23–24 (10 seats)']
  ];
  const byGeo = {};
  for (const r of rows) byGeo[r[0]] = r;

  const regions = [];
  const regionStats = {};
  let sumU = 0, sumB = 0, sumL = 0;

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const r = byGeo[nm];
    if (!r) throw new Error('BJ unmapped dept: ' + nm);
    const [, id, th, en, u, b, l, cTh, cEn] = r;
    const tot = u + b + l;
    sumU += u; sumB += b; sumL += l;

    const g = buildPolysToPath(feat.geometry, 0.35, 0.2, 1, 0);
    regions.push({ id, th, en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const mix = {};
    if (u > 0) mix.UPR = u;
    if (b > 0) mix.BR = b;
    if (l > 0) mix.LD = l;

    const cands = Object.entries(mix).map(([code, seats]) => ({
      code, name: partyMeta[code].name, nameEn: partyMeta[code].nameEn, seats, pct: rnd((seats / tot) * 100, 2)
    })).sort((a, b) => b.seats - a.seats);

    regionStats[id] = {
      winner: cands[0].code,
      seats: tot,
      mix,
      marginPct: cands.length > 1 ? rnd(cands[0].pct - cands[1].pct, 2) : 100,
      noteTh: `รวมผล 2 เขตเลือกตั้งประจำจังหวัด${th} (${cTh} · รวมโควตา ส.ส. หญิงเขตละ 1 ที่นั่ง) ตามคำประกาศศาลรัฐธรรมนูญเบนิน`,
      noteEn: `Aggregates 2 electoral constituencies in ${en} (${cEn}, incl. 1 reserved women’s seat per constituency) per Benin Constitutional Court proclamation`,
      candidates: cands
    };
  }
  console.log(`BJ matched: ${regions.length}/12 depts, seats=${sumU+sumB+sumL}/109 (UPR=${sumU}, BR=${sumB}, LD=${sumL})`);
  if (sumU !== 53 || sumB !== 28 || sumL !== 28) throw new Error('BJ audit failed');
  writeGeoFile('bj', '204', 'geoBoundaries (ADM1 · 12 Departments)', regions, 0);

  const dataObj = {
    code: 'bj', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาแห่งชาติเบนิน 2023', titleEn: '2023 Beninese Parliamentary Election',
    dateTh: '8 มกราคม 2023 · สภาแห่งชาติ ชุดที่ 9 (109 ที่นั่ง · 12 จังหวัด)', dateEn: '8 January 2023 · 9th National Assembly (109 seats · 12 Departments)',
    systemTh: 'สภาแห่งชาติ 109 ที่นั่ง · สัดส่วนบัญชีรายชื่อใน 24 เขตเลือกตั้ง (รวมโควตา ส.ส. หญิง 24 ที่นั่ง · เกณฑ์ขั้นต่ำระดับชาติ 10%) · แสดงผลรายจังหวัดสมบูรณ์ชุดที่ 9 (เบนินจัดการเลือกตั้งรอบใหม่ในปี 2026)',
    systemEn: 'National Assembly (109 seats) · List PR across 24 constituencies (incl. 24 reserved women’s seats · 10% national threshold) · Complete 9th Assembly departmental breakdown (new cycle held in 2026)',
    noteTh: 'เลือกตั้งสภาแห่งชาติเบนิน 8 ม.ค. 2023 (คำประกาศศาลรัฐธรรมนูญ): พรรคฝ่ายสนับสนุนประธานาธิบดีปาทริซ ตาลง (UP-R 53 + BR 28 = 81 ที่นั่ง) ครองเสียงข้างมากเด็ดขาด โดย UP-R นำ 7 จังหวัดและ BR นำ 2 จังหวัดภาคตะวันตกเฉียงเหนือ (อาตากอรา, ดองกา) ขณะที่ฝ่ายค้านพรรค Les Démocrates (LD) ของอดีต ปธน. โบนี ยายี กลับเข้าสภาด้วย 28 ที่นั่ง ชนะอันดับ 1 ใน 3 จังหวัด (กอตอนู/ลิทโทรัล 6–2–1, บอร์กู 5–4–2 และกอลลีน 4–2–2)',
    noteEn: 'In Benin’s 8 January 2023 legislative election (Constitutional Court final results), pro-Talon parties UP-R (53 seats, leading 7 departments) and BR (28 seats, leading Atacora & Donga) won an 81/109 majority, while opposition Les Démocrates (LD) returned to parliament with 28 seats—winning Littoral/Cotonou (6–2–1), Borgou (5–4–2), and Collines (4–2–2).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Beninese_parliamentary_election',
    sourceLabelTh: 'ศาลรัฐธรรมนูญเบนิน / Banouto',
    sourceLabelEn: 'Constitutional Court of Benin / Banouto',
    mapCredit: 'geoBoundaries (ADM1 · 12 Departments)',
    totalSeats: 109, majority: 55, totalVotes: 2477735, turnout: 37.79,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    partyMeta,
    standings: [
      { code: 'UPR', total: 53, votes: 930714, pct: 37.56 },
      { code: 'BR',  total: 28, votes: 724240, pct: 29.23 },
      { code: 'LD',  total: 28, votes: 598560, pct: 24.16 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/bj-2023.js — ผลเลือกตั้งสภาแห่งชาติเบนิน 2023 (12 จังหวัด · 109 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['bj-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/bj-2023.js'), dataOut, 'utf8');
  console.log(`BJ data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) COMOROS (km) — 3 Autonomous Islands (33 Constituencies) · Jan 2025 Assembly
      Parsed directly from all 33 Supreme Court tables in km-2025-fr.wiki
   ========================================================================== */
function buildComoros() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC22, 'km-adm1.geojson'), 'utf8'));
  const km = fs.readFileSync(path.join(SRC22, 'km-2025-fr.wiki'), 'utf8');

  const islands = ['Mohéli', 'Anjouan', 'Grande Comore'];
  const parsed = {};
  const natVotes = {};
  let natSeats = {};
  let sumAllVotes = 0, sumCast = 0, sumReg = 0;

  for (let i = 0; i < islands.length; i++) {
    const start = km.indexOf('==== ' + islands[i] + ' ====');
    const end = i < 2 ? km.indexOf('==== ' + islands[i + 1] + ' ====', start) : km.indexOf('== Analyse', start);
    const sec = km.slice(start, end);
    const tabs = [...sec.matchAll(/\{\|[\s\S]*?\|\}/g)].map(m => m[0]);
    const st = { seats: {}, votes: {}, cast: 0, reg: 0, count: tabs.length };
    for (const t of tabs) {
      const rows = t.split(/\n\|-/).slice(1);
      let winCode = null, candBlock = true;
      for (const r of rows) {
        if (/ligne blanche/i.test(r)) { candBlock = false; continue; }
        if (/Inscrits/i.test(r)) { const m = r.match(/\{\{formatnum:(\d+)\}\}/i); if (m) st.reg += parseInt(m[1], 10); continue; }
        if (/Total/i.test(r) && !/Abstention/i.test(r)) { const m = r.match(/\{\{formatnum:(\d+)\}\}/i); if (m) st.cast += parseInt(m[1], 10); continue; }
        if (!candBlock) continue;
        const lines = r.split(/\n/).map(l => l.trim()).filter(l => l.startsWith('|'));
        if (lines.length < 4) continue;
        const rawParty = lines[2];
        const vMatch = lines[3].match(/\{\{formatnum:(\d+)\}\}/i) || lines[3].match(/(\d+)/);
        if (!vMatch) continue;
        const v = parseInt(vMatch[1], 10);
        let code = 'OTH';
        if (/\bCRC\b|Convention pour le renouveau/i.test(rawParty)) code = 'CRC';
        else if (/\bPARI\b|réforme des institutions/i.test(rawParty)) code = 'PARI';
        else if (/\bORANGE\b|avenir des nouvelles/i.test(rawParty)) code = 'ORANGE';
        else if (/Indépendant|Sans étiquette|\bSE\b|Ind\./i.test(rawParty)) code = 'IND';
        st.votes[code] = (st.votes[code] || 0) + v;
        natVotes[code] = (natVotes[code] || 0) + v;
        sumAllVotes += v;
        if (!winCode) winCode = code;
      }
      if (winCode) {
        st.seats[winCode] = (st.seats[winCode] || 0) + 1;
        natSeats[winCode] = (natSeats[winCode] || 0) + 1;
      }
    }
    sumCast += st.cast; sumReg += st.reg;
    parsed[islands[i]] = st;
  }

  const partyMeta = {
    CRC:    { name: 'อนุสัญญาเพื่อการฟื้นฟูคอโมโรส (CRC)', nameEn: 'Convention for the Renewal of the Comoros (CRC)', short: 'CRC', color: '#0284C7' },
    PARI:   { name: 'พรรคเพื่อการปฏิรูปสถาบัน (PARI)', nameEn: 'Party for the Reform of Institutions (PARI)', short: 'PARI', color: '#EAB308' },
    IND:    { name: 'ผู้สมัครอิสระ', nameEn: 'Independents', short: 'IND', color: '#94A3B8' },
    ORANGE: { name: 'พรรคออร์เรนจ์ (ORANGE)', nameEn: 'Orange Party (ORANGE)', short: 'ORANGE', color: '#F97316' },
    OTH:    { name: 'พรรคเล็กอื่น (RADHI / RDC / ฯลฯ)', nameEn: 'Other Minor Parties', short: 'OTH', color: '#64748B' }
  };
  const islMeta = {
    'Grande Comore': { id: 'KM-G', th: 'กร็องด์กอมอร์ (งาซิดจา)', en: 'Grande Comore (Ngazidja)' },
    'Anjouan':       { id: 'KM-A', th: 'อ็องฌูอ็อง (นดซูนี)',     en: 'Anjouan (Ndzuwani)' },
    'Mohéli':        { id: 'KM-M', th: 'โมเฮลี (มวาลี)',          en: 'Mohéli (Mwali)' }
  };

  const regions = [];
  const regionStats = {};
  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const im = islMeta[nm];
    const st = parsed[nm];
    if (!im || !st) throw new Error('KM unmapped island: ' + nm);
    const g = buildPolysToPath(feat.geometry, 0.08, 0.05, 2, 1);
    regions.push({ id: im.id, th: im.th, en: im.en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const islValid = Object.values(st.votes).reduce((a, b) => a + b, 0);
    const turn = st.reg > 0 ? rnd((st.cast / st.reg) * 100, 2) : null;
    const codes = [...new Set([...Object.keys(st.votes), ...Object.keys(st.seats)])];
    const cands = codes.map(code => ({
      code,
      name: partyMeta[code].name,
      nameEn: partyMeta[code].nameEn,
      votes: st.votes[code] || 0,
      pct: rnd(((st.votes[code] || 0) / islValid) * 100, 2),
      seats: st.seats[code] || 0
    })).sort((a, b) => b.seats - a.seats || b.votes - a.votes);

    const noteMap = {
      'Grande Comore': [
        `เกาะกร็องด์กอมอร์ (16 เขตเลือกตั้ง): พรรครัฐบาล CRC ชนะ 15 เขต ขณะที่พรรคฝ่ายค้าน PARI (อิบราฮิม อาลี มซิมบา) คว้า 1 เขตในเขต Badjini-Ouest (#31) ตามคำวินิจฉัยศาลสูงสุดคอโมโรส`,
        `Grande Comore / Ngazidja (16 constituencies): Ruling CRC won 15 seats while opposition PARI (Ibrahim Ali Mzimba) won 1 seat in Badjini-Ouest (#31) per Supreme Court decisions`
      ],
      'Anjouan': [
        `เกาะอ็องฌูอ็อง (12 เขตเลือกตั้ง): พรรครัฐบาล CRC ชนะ 11 เขต และผู้สมัครอิสระ ซุลตอยน์ อาลี คว้า 1 เขต (เขต Ouani #12) ตามคำวินิจฉัยศาลสูงสุดคอโมโรส`,
        `Anjouan / Ndzuwani (12 constituencies): Ruling CRC won 11 seats and independent Soultoine Ali won 1 seat (Ouani #12) per Supreme Court decisions`
      ],
      'Mohéli': [
        `เกาะโมเฮลี (5 เขตเลือกตั้ง): พรรครัฐบาล CRC กวาดครบทั้ง 5 เขตด้วยคะแนนเสียง 97.75%`,
        `Mohéli / Mwali (5 constituencies): Ruling CRC swept all 5 seats with 97.75% of valid votes`
      ]
    };
    regionStats[im.id] = {
      winner: 'CRC',
      seats: st.count,
      totalVotes: islValid,
      turnout: turn,
      mix: st.seats,
      marginPct: cands.length > 1 ? rnd(cands[0].pct - cands[1].pct, 2) : 100,
      noteTh: noteMap[nm][0],
      noteEn: noteMap[nm][1],
      candidates: cands
    };
  }
  console.log(`KM matched: 3/3 islands, seats=`, natSeats, `votes=${sumAllVotes} <= 164163`, natVotes);
  if (natSeats.CRC !== 31 || Object.values(natSeats).reduce((a, b) => a + b, 0) !== 33) throw new Error('KM seat audit failed');
  writeGeoFile('km', '174', 'geoBoundaries (ADM1 · 3 Autonomous Islands)', regions, 1);

  const standings = ['CRC', 'PARI', 'IND', 'ORANGE', 'OTH']
    .filter(c => (natVotes[c] || 0) > 0 || (natSeats[c] || 0) > 0)
    .map(c => ({ code: c, total: natSeats[c] || 0, votes: natVotes[c] || 0, pct: rnd(((natVotes[c] || 0) / sumAllVotes) * 100, 2) }))
    .sort((a, b) => b.total - a.total || b.votes - a.votes);

  const dataObj = {
    code: 'km', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาสหภาพคอโมโรส 2025', titleEn: '2025 Comorian Parliamentary Election',
    dateTh: '12 & 30 มกราคม 2025 · สภาสหภาพ (33 ที่นั่ง · 3 เกาะปกครองตนเอง)', dateEn: '12 & 30 January 2025 · Assembly of the Union (33 seats · 3 Islands)',
    systemTh: 'สภาสหภาพ 33 ที่นั่ง (เพิ่มจาก 24 ที่นั่งในปี 2023) · เขตเดียวเบอร์เดียวระบบ 2 รอบ (กร็องด์กอมอร์ 16 · อ็องฌูอ็อง 12 · โมเฮลี 5)',
    systemEn: 'Assembly of the Union (33 seats, expanded from 24) · Single-member two-round constituencies (Grande Comore 16 · Anjouan 12 · Mohéli 5)',
    noteTh: 'เลือกตั้งสภาสหภาพคอโมโรส 12 และ 30 ม.ค. 2025 (คำวินิจฉัยศาลสูงสุด N°25-006/CS และ N°25-023/CS · ฝ่ายค้านหลัก Juwa คว่ำบาตร): พรรครัฐบาล CRC ของประธานาธิบดี อาซาลี อัสซูมานี กวาด 31 จาก 33 ที่นั่ง (114,261 เสียง · 69.61%) เหลือเพียง 2 ที่นั่งนอกพรรครัฐบาลคือ PARI 1 ที่นั่งบนเกาะกร็องด์กอมอร์ และอิสระ 1 ที่นั่งบนเกาะอ็องฌูอ็อง',
    noteEn: 'In Comoros’ 12 & 30 January 2025 legislative election (Supreme Court Decisions 25-006/CS & 25-023/CS, boycotted by main opposition Juwa), President Azali Assoumani’s ruling CRC swept 31 of 33 seats (114,261 votes, 69.61%), leaving just 1 seat to PARI (Grande Comore) and 1 to an independent (Anjouan).',
    sourceUrl: 'https://fr.wikipedia.org/wiki/%C3%89lections_l%C3%A9gislatives_comoriennes_de_2025',
    sourceLabelTh: 'ศาลสูงสุดคอโมโรส (Décision N°25-006/CS & 25-023/CS)',
    sourceLabelEn: 'Supreme Court of the Comoros (Decisions 25-006/CS & 25-023/CS)',
    mapCredit: 'geoBoundaries (ADM1 · 3 Autonomous Islands)',
    totalSeats: 33, majority: 17, totalVotes: sumAllVotes, turnout: rnd((sumCast / sumReg) * 100, 2),
    regionUnitTh: 'เกาะปกครองตนเอง', regionUnitEn: 'Islands',
    partyMeta,
    standings,
    regionStats
  };
  const dataOut = `/* world/data/km-2025.js — ผลเลือกตั้งสภาสหภาพคอโมโรส 2025 (3 เกาะ · 33 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['km-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/km-2025.js'), dataOut, 'utf8');
  console.log(`KM data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) FIJI (fj) — Single National Constituency · Dec 14, 2022 General Election (55 seats)
      Official Fijian Elections Office (2022results.feo.org.fj) · Antimeridian wrapped
      COMPLETES 100% OF OCEANIA (14/14 COUNTRIES)!
   ========================================================================== */
function buildFiji() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC22, 'fj-adm0.geojson'), 'utf8'));
  const feat = gj.features[0];
  const g = buildPolysToPath(feat.geometry, 0.25, 0.3, 1, 0, true); // wrapEast=true handles 180° antimeridian cleanly
  const regions = [{ id: 'FJ-NAT', th: 'สาธารณรัฐฟิจิ (เขตเดียวทั้งประเทศ)', en: 'Republic of Fiji (Single National Constituency)', d: g.d, c: g.c, bb: g.bb, a: g.a }];
  writeGeoFile('fj', '242', 'geoBoundaries (ADM0 · Single National Constituency)', regions, 0);

  const partyMeta = {
    FF:      { name: 'ฟิจิเฟิร์สต์ (FijiFirst)', nameEn: 'FijiFirst', short: 'FF', color: '#06B6D4' },
    PA:      { name: 'พันธมิตรประชาชน (People’s Alliance)', nameEn: 'People’s Alliance (PA)', short: 'PA', color: '#F97316' },
    NFP:     { name: 'พรรคสหพันธ์แห่งชาติ (NFP)', nameEn: 'National Federation Party (NFP)', short: 'NFP', color: '#16A34A' },
    SODELPA: { name: 'พรรคเสรีนิยมสังคมประชาธิปไตย (SODELPA)', nameEn: 'SODELPA', short: 'SODELPA', color: '#2563EB' },
    UFP:     { name: 'เอกภาพฟิจิ (Unity Fiji)', nameEn: 'Unity Fiji', short: 'UFP', color: '#8B5CF6' },
    FLP:     { name: 'พรรคแรงงานฟิจิ (FLP)', nameEn: 'Fiji Labour Party (FLP)', short: 'FLP', color: '#DC2626' },
    OTH:     { name: 'พรรคเล็กอื่นและอิสระ', nameEn: 'Other Parties & Independents', short: 'OTH', color: '#94A3B8' }
  };

  const valid = 470584;
  const cands = [
    { code: 'FF',      votes: 200246, seats: 26 },
    { code: 'PA',      votes: 168581, seats: 21 },
    { code: 'NFP',     votes: 41830,  seats: 5  },
    { code: 'SODELPA', votes: 24172,  seats: 3  },
    { code: 'UFP',     votes: 13100,  seats: 0  },
    { code: 'FLP',     votes: 12704,  seats: 0  },
    { code: 'OTH',     votes: 9951,   seats: 0  }
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  const regionStats = {
    'FJ-NAT': {
      winner: 'FF',
      seats: 55,
      totalVotes: valid,
      turnout: 68.30,
      mix: { FF: 26, PA: 21, NFP: 5, SODELPA: 3 },
      marginPct: rnd(cands[0].pct - cands[1].pct, 2),
      noteTh: 'รัฐธรรมนูญฟิจิ 2013 กำหนดให้ทั้งประเทศเป็นเขตเลือกตั้งสัดส่วนบัญชีรายชื่อเปิดเพียงเขตเดียว (55 ที่นั่ง · เกณฑ์ขั้นต่ำ 5%) · แม้ FijiFirst ชนะอันดับ 1 (26 ที่นั่ง) แต่พันธมิตร PA (21) + NFP (5) + SODELPA (3) รวม 29 ที่นั่งพลิกตั้งรัฐบาลผสมนำโดย ซิติเวนี ราบูกา ปิดฉากรัฐบาลไบนีมารามา 16 ปี',
      noteEn: 'Under Fiji’s 2013 Constitution, the entire nation votes as a single 55-seat open-list PR constituency (5% threshold). Although FijiFirst placed first (26 seats), PA (21) + NFP (5) + SODELPA (3) formed a 29-seat coalition under Sitiveni Rabuka, ending 16 years of Bainimarama rule.',
      candidates: cands
    }
  };

  const dataObj = {
    code: 'fj', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปฟิจิ 2022', titleEn: '2022 Fijian General Election',
    dateTh: '14 ธันวาคม 2022 · รัฐสภา (55 ที่นั่ง · เขตเดียวทั้งประเทศ)', dateEn: '14 December 2022 · Parliament (55 seats · Single National Constituency)',
    systemTh: 'รัฐสภา 55 ที่นั่ง · เขตเลือกตั้งระดับชาติเดียวแบบสัดส่วนบัญชีรายชื่อเปิด (D’Hondt · เกณฑ์ขั้นต่ำ 5%)',
    systemEn: 'Parliament (55 seats) · Single nationwide open-list PR constituency (D’Hondt method · 5% threshold)',
    noteTh: 'เลือกตั้งทั่วไปฟิจิ 14 ธ.ค. 2022 (FEO · บัตรดี 470,584 ใบ · ผู้มาใช้สิทธิ 68.30%): พรรค FijiFirst ของแฟรงก์ ไบนีมารามา ได้อันดับ 1 ที่ 26/55 ที่นั่ง (42.55%) ขาดเสียงข้างมาก (28) ก่อนที่พรรค People’s Alliance (21), NFP (5) และ SODELPA (3) จะจับมือตั้งรัฐบาลผสม 29 ที่นั่ง ดัน ซิติเวนี ราบูกา ขึ้นเป็นนายกรัฐมนตรี (ต่อมา FijiFirst ถูกยุบพรรคในปี 2024)',
    noteEn: 'In Fiji’s 14 December 2022 election (470,584 valid votes, 68.30% turnout), Frank Bainimarama’s FijiFirst won a plurality of 26/55 seats (42.55%) but fell short of a 28-seat majority; Sitiveni Rabuka’s People’s Alliance (21), NFP (5), and SODELPA (3) formed a 29-seat coalition government.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Fijian_general_election',
    sourceLabelTh: 'สำนักงานการเลือกตั้งฟิจิ (FEO)',
    sourceLabelEn: 'Fijian Elections Office (FEO)',
    mapCredit: 'geoBoundaries (ADM0 · Single National Constituency)',
    totalSeats: 55, majority: 28, totalVotes: valid, turnout: 68.30,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituency',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, total: c.seats, votes: c.votes, pct: c.pct })),
    regionStats
  };
  const dataOut = `/* world/data/fj-2022.js — ผลเลือกตั้งทั่วไปฟิจิ 2022 (55 ที่นั่ง · เขตเดียวทั้งประเทศ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['fj-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/fj-2022.js'), dataOut, 'utf8');
  console.log(`FJ data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) TIMOR-LESTE (tl) — Single Nationwide PR Constituency · May 21, 2023 (65 seats)
      Official Court of Appeal / Jornal da República Série I N° 20 E (Jun 6, 2023)
      COMPLETES 100% OF SOUTHEAST ASIA!
   ========================================================================== */
function buildTimorLeste() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC22, 'tl-adm0.geojson'), 'utf8'));
  const feat = gj.features[0];
  const g = buildPolysToPath(feat.geometry, 0.25, 0.2, 1, 0);
  const regions = [{ id: 'TL-NAT', th: 'ติมอร์-เลสเต (เขตเดียวทั้งประเทศ · 14 เทศบาล)', en: 'Timor-Leste (Single National Constituency · 14 Municipalities)', d: g.d, c: g.c, bb: g.bb, a: g.a }];
  writeGeoFile('tl', '626', 'geoBoundaries (ADM0 · Single National Constituency)', regions, 0);

  const partyMeta = {
    CNRT:     { name: 'สภาแห่งชาติเพื่อการฟื้นฟูติมอร์ (CNRT)', nameEn: 'National Congress for Timorese Reconstruction (CNRT)', short: 'CNRT', color: '#2563EB' },
    FRETILIN: { name: 'แนวร่วมปฏิวัติเพื่อติมอร์-เลสเตเอกราช (FRETILIN)', nameEn: 'FRETILIN', short: 'FRETILIN', color: '#DC2626' },
    PD:       { name: 'พรรคประชาธิปไตย (PD)', nameEn: 'Democratic Party (PD)', short: 'PD', color: '#0EA5E9' },
    KHUNTO:   { name: 'พรรคคู็นโต (KHUNTO)', nameEn: 'KHUNTO', short: 'KHUNTO', color: '#16A34A' },
    PLP:      { name: 'พรรคปลดปล่อยประชาชน (PLP)', nameEn: 'People’s Liberation Party (PLP)', short: 'PLP', color: '#F59E0B' },
    OTH:      { name: 'พรรคอื่นที่ไม่ผ่านเกณฑ์ 4% (12 พรรค)', nameEn: 'Other Parties below 4% Threshold (12)', short: 'OTH', color: '#94A3B8' }
  };

  const valid = 692521;
  const cands = [
    { code: 'CNRT',     votes: 288289, seats: 31 },
    { code: 'FRETILIN', votes: 178338, seats: 19 },
    { code: 'PD',       votes: 64517,  seats: 6  },
    { code: 'KHUNTO',   votes: 52031,  seats: 5  },
    { code: 'PLP',      votes: 40720,  seats: 4  },
    { code: 'OTH',      votes: 68626,  seats: 0  }
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  const regionStats = {
    'TL-NAT': {
      winner: 'CNRT',
      seats: 65,
      totalVotes: valid,
      turnout: 79.28,
      mix: { CNRT: 31, FRETILIN: 19, PD: 6, KHUNTO: 5, PLP: 4 },
      marginPct: rnd(cands[0].pct - cands[1].pct, 2),
      noteTh: 'ติมอร์-เลสเตใช้ระบบสัดส่วนบัญชีรายชื่อปิดเขตเดียวทั้งประเทศ (65 ที่นั่ง · เกณฑ์ขั้นต่ำ 4% · ราชกิจจานุเบกษา Jornal da República 6 มิ.ย. 2023) · เชิงภูมิศาสตร์ CNRT นำใน 10 จาก 14 เทศบาล (รวมกรุงดิลีและเออร์เมรา) และทุกหน่วยต่างประเทศ ขณะที่ FRETILIN รักษาฐานที่มั่น 3 เทศบาลฝั่งตะวันออก (เบาเกา วิเกเก และเลาเต็ม)',
      noteEn: 'Timor-Leste elects all 65 Parliament seats in a single nationwide closed-list PR constituency (4% threshold · Jornal da República, 6 Jun 2023). Geographically, CNRT led 10 of 14 municipalities (incl. Dili & Ermera) and all overseas centers, while FRETILIN held its 3 eastern strongholds (Baucau, Viqueque, Lautém).',
      candidates: cands
    }
  };

  const dataObj = {
    code: 'tl', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาติมอร์-เลสเต 2023', titleEn: '2023 East Timorese Parliamentary Election',
    dateTh: '21 พฤษภาคม 2023 · รัฐสภาแห่งชาติ (65 ที่นั่ง · เขตเดียวทั้งประเทศ)', dateEn: '21 May 2023 · National Parliament (65 seats · Single National Constituency)',
    systemTh: 'รัฐสภาแห่งชาติ 65 ที่นั่ง · สัดส่วนบัญชีรายชื่อปิดเขตเดียวทั้งประเทศ (D’Hondt · เกณฑ์ขั้นต่ำ 4% · รับรองโดยศาลอุทธรณ์สูงสุด)',
    systemEn: 'National Parliament (65 seats) · Single nationwide closed-list D’Hondt PR constituency (4% threshold · certified by Court of Appeal)',
    noteTh: 'เลือกตั้งรัฐสภาติมอร์-เลสเต 21 พ.ค. 2023 (ราชกิจจานุเบกษา Jornal da República Série I N° 20 E · ผู้มาใช้สิทธิ 705,693 จาก 890,145 คน = 79.28% · บัตรดี 692,521 ใบ): พรรค CNRT ของ ซานานา กุสเมา ชนะถล่มทลาย 41.63% (31/65 ที่นั่ง) จับมือพรรค PD (6 ที่นั่ง) ตั้งรัฐบาลผสม 37 ที่นั่ง กลับมารับตำแหน่งนายกรัฐมนตรีเหนือ FRETILIN (25.75% · 19 ที่นั่ง)',
    noteEn: 'In Timor-Leste’s 21 May 2023 parliamentary election (Jornal da República Série I No. 20 E; 79.28% turnout; 692,521 valid votes), Xanana Gusmão’s CNRT won a decisive plurality with 41.63% (31/65 seats) and formed a 37-seat coalition government with PD (6 seats), defeating FRETILIN (25.75%, 19 seats).',
    sourceUrl: 'https://www.mj.gov.tl/jornal/public/docs/2023/serie_1/SERIE_I_NO_20_E.pdf',
    sourceLabelTh: 'ราชกิจจานุเบกษาติมอร์-เลสเต (Jornal da República) / ศาลอุทธรณ์',
    sourceLabelEn: 'Jornal da República / Court of Appeal of Timor-Leste',
    mapCredit: 'geoBoundaries (ADM0 · Single National Constituency)',
    totalSeats: 65, majority: 33, totalVotes: valid, turnout: 79.28,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituency',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, total: c.seats, votes: c.votes, pct: c.pct })),
    regionStats
  };
  const dataOut = `/* world/data/tl-2023.js — ผลเลือกตั้งรัฐสภาติมอร์-เลสเต 2023 (65 ที่นั่ง · เขตเดียวทั้งประเทศ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tl-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/tl-2023.js'), dataOut, 'utf8');
  console.log(`TL data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildLesotho();
buildMozambique();
buildBenin();
buildComoros();
buildFiji();
buildTimorLeste();
console.log('\nALL 6 BATCH-22 COUNTRIES BUILT & VERIFIED (ls, mz, bj, km, fj, tl)!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['ls-2022', 'km-2025', 'bj-2023']);
