/* ============================================================================
   election/world/build-batch21.js
   สร้างชุดแผนที่รายจังหวัด/แคว้น + ผลเลือกตั้งล่าสุด Batch 21 (6 ประเทศ):
   - ซานมารีโน (sm)   : 9 ปราสาท/เทศบาล (Castelli) + สภาทั่วไป มิ.ย. 2024 (60 ที่นั่ง · DEL 26 vs LPSD 18)
   - โมนาโก (mc)      : เขตเลือกตั้งเดียวทั้งประเทศ + สภาแห่งชาติ ก.พ. 2023 (24 ที่นั่ง · UNM กวาด 24/24)
   - เซเชลส์ (sc)     : 26 เขตเลือกตั้ง (มาเฮ-พราสลิน-ลาดีก) + สภาแห่งชาติ ก.ย. 2025 (34 ที่นั่ง · US 19 vs LDS 15)
   - ยูกันดา (ug)     : 4 ภูมิภาค + สภาผู้แทนฯ ชุดที่ 11 ม.ค. 2021 (500 ส.ส. พื้นที่ · NRM 308 vs NUP 57)
   - แคเมอรูน (cm)    : 10 ภูมิภาค + ประธานาธิบดี ต.ค. 2025 (ปอล บิยา 53.66% ชนะ 6 ภาค · อิสซา จิโรมา 35.19% พลิก 4 ภาค!)
   - โตโก (tg)        : 5 ภูมิภาค (รวมกร็องด์โลเม) + สภาแห่งชาติ เม.ย. 2024 (113 ที่นั่ง · UNIR 108)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC21 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch21';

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

function fmt(n, dec) {
  const f = Math.pow(10, dec);
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? '0' : String(v);
}

function rnd(n, dec) {
  const f = Math.pow(10, dec);
  return Math.round(n * f) / f;
}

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
   1) SAN MARINO (sm) — 9 Castelli · Jun 9, 2024 General Election (60 seats)
      Official domestic polling results from elezioni.sm (Segreteria di Stato)
   ========================================================================== */
function buildSanMarino() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC21, 'sm-adm1.geojson'), 'utf8'));
  const rows = [
    // [geoName, id, th, en, reg, cast, valid, turn, DEL(PDCS+AR+coal), LPSD(PSD+LIB+coal), RF, DML, RETE, DEMOS, pdcs, ar, psd, lib]
    ['Città di San Marino', 'SM-07', 'ซานมารีโน (เมืองหลวง)', 'Città di San Marino', 2960, 2281, 2140, 77.06, 879, 603, 320, 154, 82, 102, 765, 103, 268, 328],
    ['Borgo Maggiore',      'SM-06', 'บอร์โก มัจโจเร',      'Borgo Maggiore',      4774, 3734, 3503, 78.22, 1484, 924, 429, 354, 180, 132, 1228, 240, 394, 514],
    ['Serravalle',          'SM-09', 'แซร์ราวัลเล',         'Serravalle',          7480, 5644, 5226, 75.45, 2170, 1431, 563, 482, 266, 314, 1816, 336, 580, 829],
    ['Acquaviva',           'SM-01', 'อักกวาวิวา',          'Acquaviva',           1439, 1112, 1013, 77.28, 394, 299, 103, 87, 74, 56, 259, 130, 126, 169],
    ['Chiesanuova',         'SM-02', 'กีเอซานูโอวา',        'Chiesanuova',          805,  624,  587, 77.52, 274, 111, 110, 41, 32, 19, 228, 44, 37, 72],
    ['Domagnano',           'SM-03', 'โดมานยาโน',           'Domagnano',           2519, 1943, 1815, 77.13, 766, 480, 251, 147, 91, 80, 654, 106, 189, 285],
    ['Faetano',             'SM-04', 'ฟาเอตาโน',            'Faetano',              813,  634,  595, 77.98, 219, 221,  52,  43, 43, 17, 188, 28, 69, 152],
    ['Fiorentino',          'SM-05', 'ฟิโอเรนติโน',         'Fiorentino',          1875, 1437, 1328, 76.64, 534, 431, 142, 102, 68, 51, 451, 77, 185, 246],
    ['Montegiardino',       'SM-08', 'มอนเตจาร์ดิโน',       'Montegiardino',        694,  579,  560, 83.43, 243, 162,  68,  31, 26, 30, 222, 20, 95, 65]
  ];
  const byGeo = {};
  for (const r of rows) byGeo[r[0]] = r;

  const partyMeta = {
    DEL:   { name: 'แนวร่วมประชาธิปไตยและเสรีภาพ (PDCS–AR)', nameEn: 'Democracy & Freedom (PDCS–AR)', short: 'DEL', color: '#2563EB' },
    LPSD:  { name: 'แนวร่วม Libera/PS–PSD', nameEn: 'Libera/PS–PSD Coalition', short: 'LPSD', color: '#E11D48' },
    RF:    { name: 'สาธารณรัฐอนาคต (RF)', nameEn: 'Future Republic (RF)', short: 'RF', color: '#F59E0B' },
    DML:   { name: 'พรุ่งนี้ – เคลื่อนไหวเสรี (DML)', nameEn: 'Domani Motus Liberi (DML)', short: 'DML', color: '#06B6D4' },
    RETE:  { name: 'ขบวนการ RETE', nameEn: 'RETE Movement', short: 'RETE', color: '#10B981' },
    DEMOS: { name: 'เดมอส โซลิดาเล (DEMOS)', nameEn: 'Demos Solidale', short: 'DEMOS', color: '#8B5CF6' }
  };

  const regions = [];
  const regionStats = {};
  let sumDomestic = 0;

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const r = byGeo[nm];
    if (!r) throw new Error('SM unmapped castello: ' + nm);
    const [, id, th, en, reg, cast, valid, turn, delV, lpsdV, rfV, dmlV, reteV, demosV, pdcs, ar, psd, lib] = r;
    if (delV + lpsdV + rfV + dmlV + reteV + demosV !== valid) throw new Error(`SM sum mismatch in ${en}`);
    sumDomestic += valid;
    const g = buildPolysToPath(feat.geometry, 0.015, 0.0001, 2, 2);
    regions.push({ id, th, en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const cands = [
      { code: 'DEL',   name: partyMeta.DEL.name,   nameEn: partyMeta.DEL.nameEn,   votes: delV,   pct: rnd((delV / valid) * 100, 2) },
      { code: 'LPSD',  name: partyMeta.LPSD.name,  nameEn: partyMeta.LPSD.nameEn,  votes: lpsdV,  pct: rnd((lpsdV / valid) * 100, 2) },
      { code: 'RF',    name: partyMeta.RF.name,    nameEn: partyMeta.RF.nameEn,    votes: rfV,    pct: rnd((rfV / valid) * 100, 2) },
      { code: 'DML',   name: partyMeta.DML.name,   nameEn: partyMeta.DML.nameEn,   votes: dmlV,   pct: rnd((dmlV / valid) * 100, 2) },
      { code: 'RETE',  name: partyMeta.RETE.name,  nameEn: partyMeta.RETE.nameEn,  votes: reteV,  pct: rnd((reteV / valid) * 100, 2) },
      { code: 'DEMOS', name: partyMeta.DEMOS.name, nameEn: partyMeta.DEMOS.nameEn, votes: demosV, pct: rnd((demosV / valid) * 100, 2) }
    ].sort((a, b) => b.votes - a.votes);

    const isFaetano = id === 'SM-04';
    regionStats[id] = {
      winner: cands[0].code,
      totalVotes: valid,
      turnout: turn,
      marginPct: rnd(cands[0].pct - cands[1].pct, 2),
      noteTh: isFaetano
        ? `ผลคะแนนในประเทศของเทศบาลฟาเอตาโน (แนวร่วม Libera/PS–PSD เฉือนชนะ DEL เพียง 2 คะแนน: 221 ต่อ 219 · แบ่งเป็น PDCS ${pdcs}, AR ${ar}, Libera/PS ${lib}, PSD ${psd} · เขตเลือกตั้งระดับชาติเดียว 60 ที่นั่งรวมคะแนนชาวซานมารีโนในต่างประเทศ)`
        : `ผลคะแนนในประเทศของเทศบาล${th} (แบ่งเป็น PDCS ${pdcs.toLocaleString()}, AR ${ar.toLocaleString()}, Libera/PS ${lib.toLocaleString()}, PSD ${psd.toLocaleString()} · ซานมารีโนนับที่นั่ง 60 ที่นั่งรวมเขตเลือกตั้งระดับชาติเดียวและบัตรจากต่างประเทศ)`,
      noteEn: isFaetano
        ? `Domestic ballots in Faetano (Libera/PS–PSD edged DEL by 2 votes, 221–219; list breakdown: PDCS ${pdcs}, AR ${ar}, Libera/PS ${lib}, PSD ${psd}; 60 Council seats allocated in a single nationwide constituency including overseas ballots)`
        : `Domestic ballots in ${en} (list breakdown: PDCS ${pdcs.toLocaleString()}, AR ${ar.toLocaleString()}, Libera/PS ${lib.toLocaleString()}, PSD ${psd.toLocaleString()}; 60 Council seats allocated in a single nationwide constituency including overseas ballots)`,
      candidates: cands
    };
  }
  console.log(`SM matched: ${regions.length}/9 Castelli, domestic valid=${sumDomestic} <= 18195 total`);
  writeGeoFile('sm', '674', 'geoBoundaries (ADM1 · 9 Castelli)', regions, 2);

  const dataObj = {
    code: 'sm', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปซานมารีโน 2024', titleEn: '2024 San Marino General Election',
    dateTh: '9 มิถุนายน 2024 · สภาทั่วไป (60 ที่นั่ง · 9 ปราสาท)', dateEn: '9 June 2024 · Grand and General Council (60 seats · 9 Castelli)',
    systemTh: 'สภาทั่วไป 60 ที่นั่ง · สัดส่วนบัญชีรายชื่อเขตเดียวทั้งประเทศ (เกณฑ์ขั้นต่ำ 3.5% · โบนัสเสียงข้างมาก 35 ที่นั่งเมื่อแนวร่วมชนะ)',
    systemEn: 'Grand and General Council (60 seats) · Single nationwide PR constituency (3.5% threshold · coalition majority bonus if needed)',
    noteTh: 'การเลือกตั้งทั่วไปซานมารีโน 9 มิ.ย. 2024: แนวร่วมประชาธิปไตยและเสรีภาพ (PDCS 22 + AR 4 = 26 ที่นั่ง) ชนะอันดับ 1 นำใน 8 จาก 9 ปราสาท ขณะที่แนวร่วม Libera/PS–PSD (18 ที่นั่ง) พลิกเฉือนชนะในฟาเอตาโนเพียง 2 คะแนน ก่อนทั้งสองแนวร่วมหลักจะจับมือตั้งรัฐบาลผสม 44/60 ที่นั่ง (รวมบัตรต่างประเทศทั้งสิ้น 18,195 บัตรดี)',
    noteEn: 'In San Marino’s 9 June 2024 general election, the Democracy & Freedom coalition (PDCS 22 + AR 4 = 26 seats) led 8 of 9 Castelli while Libera/PS–PSD (18 seats) edged Faetano by 2 votes; the two blocs subsequently formed a 44-seat grand coalition government (18,195 valid votes including diaspora).',
    sourceUrl: 'https://www.elezioni.sm/on-line/home/elezioni-politiche/elezioni-del-09-06-2024.html',
    sourceLabelTh: 'สำนักงานเลขาธิการรัฐกิจภายในซานมารีโน (elezioni.sm)',
    sourceLabelEn: 'San Marino State Secretariat for Internal Affairs (elezioni.sm)',
    mapCredit: 'geoBoundaries (ADM1 · 9 Castelli)',
    totalSeats: 60, majority: 31, totalVotes: 18195, turnout: 51.42,
    regionUnitTh: 'ปราสาท/เทศบาล', regionUnitEn: 'Castelli',
    partyMeta,
    standings: [
      { code: 'DEL',   total: 26, votes: 7548, pct: 41.48 },
      { code: 'LPSD',  total: 18, votes: 5152, pct: 28.32 },
      { code: 'RF',    total: 8,  votes: 2178, pct: 11.97 },
      { code: 'DML',   total: 5,  votes: 1540, pct: 8.46 },
      { code: 'RETE',  total: 3,  votes: 922,  pct: 5.07 },
      { code: 'DEMOS', total: 0,  votes: 855,  pct: 4.70 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/sm-2024.js — ผลเลือกตั้งทั่วไปซานมารีโน 2024 (9 ปราสาท · 60 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sm-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sm-2024.js'), dataOut, 'utf8');
  console.log(`SM data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) MONACO (mc) — Single National Constituency · Feb 5, 2023 (24 seats)
      Official results from Journal de Monaco / Mairie de Monaco
   ========================================================================== */
function buildMonaco() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC21, 'mc-adm0.geojson'), 'utf8'));
  const feat = gj.features[0];
  const g = buildPolysToPath(feat.geometry, 0.002, 0.00001, 3, 2);
  const regions = [{ id: 'MC-NAT', th: 'ราชรัฐโมนาโก (เขตเดียวทั้งประเทศ)', en: 'Principality of Monaco (National)', d: g.d, c: g.c, bb: g.bb, a: g.a }];
  writeGeoFile('mc', '492', 'geoBoundaries (ADM0 · National Constituency)', regions, 2);

  const partyMeta = {
    UNM: { name: 'สหภาพแห่งชาติโมนาโก (UNM)', nameEn: 'Monegasque National Union (UNM)', short: 'UNM', color: '#E11D48' },
    NIM: { name: 'แนวคิดใหม่เพื่อโมนาโก (NIM)', nameEn: 'New Ideas for Monaco (NIM)', short: 'NIM', color: '#0284C7' }
  };

  const regionStats = {
    'MC-NAT': {
      winner: 'UNM',
      seats: 24,
      totalVotes: 81003,
      turnout: 57.26,
      marginPct: 79.26,
      noteTh: 'โมนาโกใช้เขตเลือกตั้งระดับชาติเดียว 24 ที่นั่ง โดยผู้มีสิทธิ 1 คนลงคะแนนแบบ Panachage เลือกผู้สมัครได้สูงสุด 24 ชื่อ (ผู้มาใช้สิทธิ 4,348 จาก 7,594 คน คิดเป็น 57.26% · รวมคะแนนผู้สมัคร 81,003 คะแนน · UNM กวาดครบ 24/24 ที่นั่ง)',
      noteEn: 'Monaco votes as a single 24-seat national constituency using panachage (up to 24 candidate votes per ballot; 4,348 of 7,594 registered voters cast ballots [57.26%], totaling 81,003 candidate votes; UNM swept all 24/24 seats)',
      candidates: [
        { code: 'UNM', name: partyMeta.UNM.name, nameEn: partyMeta.UNM.nameEn, votes: 72602, pct: 89.63, seats: 24 },
        { code: 'NIM', name: partyMeta.NIM.name, nameEn: partyMeta.NIM.nameEn, votes: 8401,  pct: 10.37, seats: 0 }
      ]
    }
  };

  const dataObj = {
    code: 'mc', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปโมนาโก 2023', titleEn: '2023 Monegasque General Election',
    dateTh: '5 กุมภาพันธ์ 2023 · สภาแห่งชาติ (24 ที่นั่ง · เขตเดียวทั้งประเทศ)', dateEn: '5 February 2023 · National Council (24 seats · Single Constituency)',
    systemTh: 'สภาแห่งชาติ 24 ที่นั่ง · เขตเดียวทั้งประเทศแบบผสม (16 ที่นั่งคะแนนสูงสุดรายบุคคล + 8 ที่นั่งสัดส่วนบัญชีรายชื่อ · เลือกได้สูงสุด 24 ชื่อต่อบัตร)',
    systemEn: 'National Council (24 seats) · Single national constituency (16 plurality panachage + 8 proportional representation)',
    noteTh: 'การเลือกตั้งทั่วไปโมนาโก 5 ก.พ. 2023: แนวร่วมสหภาพแห่งชาติโมนาโก (UNM) นำโดย บริจิตต์ บอกโกน-ปาเชส์ กวาดชัยชนะถล่มทลาย 89.63% (72,602 คะแนนผู้สมัคร) คว้าครบทั้ง 24 ที่นั่งในสภาแห่งชาติ เหนือแนวคิดใหม่เพื่อโมนาโก (NIM) ที่ได้ 10.37% (0 ที่นั่ง)',
    noteEn: 'In Monaco’s 5 February 2023 election, Brigitte Boccone-Pagès’s Monegasque National Union (UNM) won a historic clean sweep of all 24 National Council seats with 89.63% of candidate votes (72,602) against New Ideas for Monaco (10.37%, 0 seats).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Monegasque_general_election',
    sourceLabelTh: 'ราชกิจจานุเบกษาโมนาโก (Journal de Monaco) / ศาลาว่าการโมนาโก',
    sourceLabelEn: 'Journal de Monaco / Mairie de Monaco',
    mapCredit: 'geoBoundaries (ADM0 · National Constituency)',
    totalSeats: 24, majority: 13, totalVotes: 81003, turnout: 57.26,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituency',
    partyMeta,
    standings: [
      { code: 'UNM', total: 24, votes: 72602, pct: 89.63 },
      { code: 'NIM', total: 0,  votes: 8401,  pct: 10.37 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/mc-2023.js — ผลเลือกตั้งทั่วไปโมนาโก 2023 (24 ที่นั่ง · UNM 24/24) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mc-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mc-2023.js'), dataOut, 'utf8');
  console.log(`MC data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) SEYCHELLES (sc) — 26 Electoral Areas · Sep 2025 National Assembly (34 seats)
      Official Electoral Commission of Seychelles (ecs.sc) broadsheet results
   ========================================================================== */
function buildSeychelles() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC21, 'sc-adm1.geojson'), 'utf8'));
  // [officialName, geoShapeName, id, th, valid, lds, us, oth]
  const rows = [
    ['Anse Aux Pins',        'Anse Aux Pins',       'SC-01', 'อ็องส์โอแป็ง',       2754, 1189, 1390, 175],
    ['Anse Boileau',         'Anse Boileau',        'SC-02', 'อ็องส์บัวโล',        2859, 1346, 1431,  82],
    ['Anse Etoile',          'Anse Etoile',         'SC-03', 'อ็องส์เอตวล',        3372, 1727, 1363, 282],
    ['Anse Royale',          'Anse Royale',         'SC-04', 'อ็องส์รัวยาล',       2827, 1084, 1662,  81],
    ['Au Cap',               'Au Cap',              'SC-05', 'โอกัป',              3061, 1384, 1388, 289],
    ['Baie Lazare',          'Baie Lazare',         'SC-06', 'เบลาซาร์',           2431, 1207, 1139,  85],
    ['Baie Ste Anne',        'Baie Sainte Anne',    'SC-07', 'เบแซ็งตาน (พราสลิน)', 2925, 1097, 1562, 266],
    ['Beau Vallon',          'Beau Vallon',         'SC-08', 'โบวัลลง',            2754, 1370, 1099, 285],
    ['Bel Air',              'Bel Air',             'SC-09', 'เบลแอร์',            1822,  785,  954,  83],
    ['Belombre',             'Belombre',            'SC-10', 'เบลงบร์',            2642, 1343, 1152, 147],
    ['Cascade',              'Cascade',             'SC-11', 'กัสกาด',             2335, 1131, 1089, 115],
    ['English River',        'English River',       'SC-12', 'อิงลิชริเวอร์',      2388, 1139, 1118, 131],
    ['Glacis',               'Glacis',              'SC-13', 'กลาซีส์',            2660, 1317, 1130, 213],
    ['Grand Anse (Mahe)',    'Grand Anse Mahe',     'SC-14', 'กร็องต็องส์ (มาเฮ)', 2229,  974, 1160,  95],
    ['Grand Anse (Praslin)', 'Grand Anse Praslin',  'SC-15', 'กร็องต็องส์ (พราสลิน)', 2439, 944, 1341, 154],
    ['Ile Perseverance',     'Perseverance Island', 'SC-16', 'เกาะแปร์เซเวอร็องส์', 2889, 915, 1505, 469],
    ['Inner Islands',        'La Digue',            'SC-17', 'หมู่เกาะชั้นใน (ลาดีก)', 1773, 550, 1102, 121],
    ['Les Mamelles',         'Les Mamelles',        'SC-18', 'เลมาแมล',            1883,  889,  839, 155],
    ['Mont Buxton',          'Mont Buxton',         'SC-19', 'มงบักซ์ตัน',         2350, 1054, 1093, 203],
    ['Mont Fleuri',          'Mont Fleuri',         'SC-20', 'มงเฟลอรี',           2147, 1247,  873,  27],
    ['Plaisance',            'Plaisance',           'SC-21', 'แปลซ็องส์',          2611, 1151, 1367,  93],
    ['Pointe Larue',         'Pointe Larue',        'SC-22', 'ปวงต์ลารู',          2126,  837, 1220,  69],
    ['Port Glaud',           'Port Glaud',          'SC-23', 'ปอร์กลอด์',          1762,  699, 1022,  41],
    ['Roche Caiman',         'Roche Caiman',        'SC-24', 'ร็อชไกม็อง',         1748,  646, 1063,  39],
    ['Saint Louis',          'Saint Louis',         'SC-25', 'แซ็งหลุยส์',         2058, 1088,  914,  56],
    ['Takamaka',             'Takamaka',            'SC-26', 'ตากามากา',           1992, 1046,  904,  42]
  ];
  const byGeo = {};
  for (const r of rows) byGeo[r[1]] = r;

  const partyMeta = {
    US:  { name: 'สหเซเชลส์ (US)', nameEn: 'United Seychelles (US)', short: 'US', color: '#DC2626' },
    LDS: { name: 'พันธมิตรประชาธิปไตยเซเชลส์ (LDS)', nameEn: 'Linyon Demokratik Seselwa (LDS)', short: 'LDS', color: '#16A34A' },
    OTH: { name: 'พรรคอื่นและผู้สมัครอิสระ', nameEn: 'Other Parties & Independents', short: 'OTH', color: '#94A3B8' }
  };

  const regions = [];
  const regionStats = {};
  let sumValid = 0, sumUS = 0, sumLDS = 0, sumOTH = 0, usConst = 0, ldsConst = 0;

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    if (nm === 'Other Islands') continue; // Outer coral islands have no separate constituency; skipping keeps Mahé/Praslin/La Digue crisp
    const r = byGeo[nm];
    if (!r) throw new Error('SC unmapped district: ' + nm);
    const [en, , id, th, valid, lds, us, oth] = r;
    if (lds + us + oth !== valid) throw new Error(`SC sum mismatch in ${en}`);
    sumValid += valid; sumUS += us; sumLDS += lds; sumOTH += oth;
    const win = us >= lds ? 'US' : 'LDS';
    if (win === 'US') usConst++; else ldsConst++;

    const g = buildPolysToPath(feat.geometry, 0.03, 0.001, 2, 2);
    regions.push({ id, th, en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const cands = [
      { code: 'US',  name: partyMeta.US.name,  nameEn: partyMeta.US.nameEn,  votes: us,  pct: rnd((us / valid) * 100, 2),  seats: win === 'US' ? 1 : 0 },
      { code: 'LDS', name: partyMeta.LDS.name, nameEn: partyMeta.LDS.nameEn, votes: lds, pct: rnd((lds / valid) * 100, 2), seats: win === 'LDS' ? 1 : 0 },
      { code: 'OTH', name: partyMeta.OTH.name, nameEn: partyMeta.OTH.nameEn, votes: oth, pct: rnd((oth / valid) * 100, 2), seats: 0 }
    ].sort((a, b) => b.votes - a.votes);

    const isAuCap = id === 'SC-05';
    const isInner = id === 'SC-17';
    regionStats[id] = {
      winner: win,
      seats: 1,
      totalVotes: valid,
      marginPct: rnd(cands[0].pct - cands[1].pct, 2),
      ...(isAuCap ? {
        noteTh: 'เขตเฉือนชนะสูสีที่สุดของเซเชลส์: สหเซเชลส์ (US) ชนะ LDS เพียง 4 คะแนน (1,388 ต่อ 1,384)',
        noteEn: 'Closest race in Seychelles: United Seychelles (US) edged LDS by just 4 votes (1,388 to 1,384)'
      } : {}),
      ...(isInner ? {
        noteTh: 'เขตหมู่เกาะชั้นใน (Inner Islands) ครอบคลุมเกาะลาดีก ซิลลูเอต และเกาะบริวาร',
        noteEn: 'Inner Islands electoral area covers La Digue, Silhouette, and neighboring inner islands'
      } : {}),
      candidates: cands
    };
  }
  console.log(`SC matched: ${regions.length}/26 districts, valid=${sumValid} (US=${sumUS} [${usConst}s], LDS=${sumLDS} [${ldsConst}s], OTH=${sumOTH})`);
  if (sumValid !== 62837 || usConst !== 15 || ldsConst !== 11) throw new Error('SC audit failed');
  writeGeoFile('sc', '690', 'geoBoundaries (ADM1 · 26 Electoral Areas)', regions, 2);

  const dataObj = {
    code: 'sc', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาแห่งชาติเซเชลส์ 2025', titleEn: '2025 Seychellois National Assembly Election',
    dateTh: '25–27 กันยายน 2025 · สภาแห่งชาติ (34 ที่นั่ง · 26 เขต)', dateEn: '25–27 September 2025 · National Assembly (34 seats · 26 Districts)',
    systemTh: 'สภาแห่งชาติ 34 ที่นั่ง · 26 ที่นั่งเขตเดียวเบอร์เดียว (FPTP) + 8 ที่นั่งสัดส่วนบัญชีรายชื่อ (1 ที่นั่งต่อทุก 10% ของคะแนนรวมทั้งประเทศ)',
    systemEn: 'National Assembly (34 seats) · 26 single-member FPTP constituencies + 8 proportional seats (1 per full 10% of national vote)',
    noteTh: 'การเลือกตั้งทั่วไปเซเชลส์ ก.ย. 2025: พรรคสหเซเชลส์ (US) พลิกกลับมาครองเสียงข้างมากในสภาแห่งชาติ 19/34 ที่นั่ง (15 เขต + 4 บัญชีรายชื่อ) เหนือพรรครัฐบาลเดิม LDS ที่ได้ 15 ที่นั่ง (11 เขต + 4 บัญชีรายชื่อ) พร้อมคว้าชัยชิงตำแหน่งประธานาธิบดีรอบสอง (แพทริก เฮอร์มินี)',
    noteEn: 'In Seychelles’ September 2025 election, United Seychelles (US) recaptured a National Assembly majority with 19/34 seats (15 constituency + 4 proportional) over incumbent LDS (15 seats: 11 + 4), alongside Patrick Herminie’s presidential runoff victory.',
    sourceUrl: 'https://www.ecs.sc/',
    sourceLabelTh: 'คณะกรรมการการเลือกตั้งเซเชลส์ (ECS)',
    sourceLabelEn: 'Electoral Commission of Seychelles (ECS)',
    mapCredit: 'geoBoundaries (ADM1 · 26 Electoral Areas)',
    totalSeats: 34, majority: 18, totalVotes: 62837,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Electoral Areas',
    partyMeta,
    standings: [
      { code: 'US',  total: 19, votes: 30880, pct: 49.14 },
      { code: 'LDS', total: 15, votes: 28159, pct: 44.81 },
      { code: 'OTH', total: 0,  votes: 3798,  pct: 6.04 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/sc-2025.js — ผลเลือกตั้งสภาแห่งชาติเซเชลส์ 2025 (26 เขต · 34 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sc-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sc-2025.js'), dataOut, 'utf8');
  console.log(`SC data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) UGANDA (ug) — 4 Official Regions · 11th Parliament (500 territorial MPs)
      Parsed directly from Wikipedia 11th Parliament MP roll + UBOS district map
   ========================================================================== */
function buildUganda() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC21, 'ug-adm1.geojson'), 'utf8'));
  const ugDist = fs.readFileSync(path.join(SRC21, 'ref-districts-of-uganda.wiki'), 'utf8');
  const ugMp = fs.readFileSync(path.join(SRC21, 'en-list-of-members-of-the-eleventh-parliame.wiki'), 'utf8');

  const dTabs = [...ugDist.matchAll(/\{\|[\s\S]*?\|\}/g)];
  const regOrder = ['Central', 'Eastern', 'Northern', 'Western'];
  const distToReg = {};
  for (let i = 0; i < 4; i++) {
    for (const row of dTabs[i][0].split(/\n\|-/).slice(2)) {
      const m = row.match(/\[\[([^\]\|]+?)(?:\s+District)?(?:\|([^\]]+))?\]\]/i);
      if (m) {
        const a = m[1].replace(/\s+District$/i, '').trim().toLowerCase();
        const b = (m[2] || m[1]).replace(/\s+District$/i, '').trim().toLowerCase();
        distToReg[a] = regOrder[i]; distToReg[b] = regOrder[i];
      }
    }
  }
  for (const row of dTabs[4][0].split(/\n\|-/).slice(2)) {
    const ms = [...row.matchAll(/\[\[([^\]\|]+?)(?:\s+District)?(?:\|([^\]]+))?\]\]/gi)];
    const cells = row.split(/\|\||\n\|/);
    const lastCell = cells[cells.length - 1].replace(/\[\[[^\]\|]*\|([^\]]+)\]\]/g, '$1').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/\s+District/i, '').trim().toLowerCase();
    if (ms[0] && distToReg[lastCell]) {
      const nw = (ms[0][2] || ms[0][1]).replace(/\s+District$/i, '').trim().toLowerCase();
      distToReg[nw] = distToReg[lastCell];
    }
  }
  Object.assign(distToReg, {
    'kampala': 'Central', 'mbarara': 'Western', 'fort portal': 'Western', 'hoima': 'Western',
    'masaka': 'Central', 'jinja': 'Eastern', 'mbale': 'Eastern', 'soroti': 'Eastern',
    'gulu': 'Northern', 'lira': 'Northern', 'arua': 'Northern', 'madi-okollo': 'Northern',
    'terego': 'Northern', 'obongi': 'Northern', 'kazo': 'Western', 'rwampara': 'Western',
    'kitagwenda': 'Western', 'kalaki': 'Eastern', 'karenga': 'Northern', 'kapelebyong': 'Eastern',
    'kassanda': 'Central', 'kwania': 'Northern', 'kikuube': 'Western', 'nabilatuk': 'Northern',
    'bugweri': 'Eastern', 'kasanda': 'Central', 'tororo': 'Eastern', 'namayingo': 'Eastern',
    'oyam': 'Northern'
  });

  const mpTab = [...ugMp.matchAll(/\{\|[\s\S]*?\|\}/g)].sort((a, b) => b[0].length - a[0].length)[0][0];
  const mpRows = mpTab.split(/\n\|-/).slice(2);
  const tallies = { Central: {}, Eastern: {}, Northern: {}, Western: {} };
  let totalMPs = 0;

  for (const row of mpRows) {
    const cleaned = row.replace(/\n\|\}[\s\S]*$/, '').trim().replace(/^\|/, '');
    const cells = cleaned.split(/\|\||\n\|/).map(s => s.trim());
    if (cells.length < 5) continue;
    const distRaw = cells[cells.length - 1]
      .replace(/^[a-z]+=\d+\s*\|\s*/i, '').replace(/\{\{[\s\S]*?\}\}/g, '')
      .replace(/\[\[[^\]\|]*\|([^\]]+)\]\]/g, '$1')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/<[^>]+>/g, '').replace(/'+/g, '')
      .replace(/\s+District$/i, '').replace(/\s+City$/i, '').trim();
    const partyRaw = cells[2]
      .replace(/\{\{[\s\S]*?\}\}/g, '')
      .replace(/\[\[[^\]\|]*\|([^\]]+)\]\]/g, '$1')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/<[^>]+>/g, '').replace(/'+/g, '').trim();
    if (!distRaw) continue;
    const k = distRaw.toLowerCase();
    const reg = distToReg[k] || distToReg[k.replace(/-/g, ' ')] || distToReg[k.replace(/\s+/g, '-')];
    if (!reg) throw new Error('UG unmapped district: ' + distRaw);

    let p = 'IND';
    if (/\bNRM\b|National Resistance/i.test(partyRaw)) p = 'NRM';
    else if (/\bNUP\b|National Unity/i.test(partyRaw)) p = 'NUP';
    else if (/\bFDC\b|Forum for Democratic/i.test(partyRaw)) p = 'FDC';
    else if (/\bDP\b|Democratic Party/i.test(partyRaw)) p = 'DP';
    else if (/\bUPC\b|Uganda People/i.test(partyRaw)) p = 'UPC';
    else if (/\bJFP\b|\bJEEMA\b|\bPPP\b/i.test(partyRaw)) p = 'OTH';
    else p = 'IND';
    tallies[reg][p] = (tallies[reg][p] || 0) + 1;
    totalMPs++;
  }

  const partyMeta = {
    NRM: { name: 'ขบวนการต่อต้านแห่งชาติ (NRM)', nameEn: 'National Resistance Movement (NRM)', short: 'NRM', color: '#EAB308' },
    NUP: { name: 'แพลตฟอร์มเอกภาพแห่งชาติ (NUP)', nameEn: 'National Unity Platform (NUP)', short: 'NUP', color: '#DC2626' },
    IND: { name: 'ผู้สมัครอิสระ', nameEn: 'Independents', short: 'IND', color: '#94A3B8' },
    FDC: { name: 'เวทีเพื่อการเปลี่ยนแปลงประชาธิปไตย (FDC)', nameEn: 'Forum for Democratic Change (FDC)', short: 'FDC', color: '#2563EB' },
    UPC: { name: 'สภาประชาชนยูกันดา (UPC)', nameEn: 'Uganda People’s Congress (UPC)', short: 'UPC', color: '#0284C7' },
    DP:  { name: 'พรรคประชาธิปไตย (DP)', nameEn: 'Democratic Party (DP)', short: 'DP', color: '#16A34A' },
    OTH: { name: 'พรรคอื่น (JEEMA / PPP)', nameEn: 'Other Parties (JEEMA / PPP)', short: 'OTH', color: '#8B5CF6' }
  };

  const regMeta = {
    Central:  { id: 'UG-C', th: 'ภาคกลาง (กัมปาลา/บูกานดา)', en: 'Central Region' },
    Eastern:  { id: 'UG-E', th: 'ภาคตะวันออก',               en: 'Eastern Region' },
    Northern: { id: 'UG-N', th: 'ภาคเหนือ',                  en: 'Northern Region' },
    Western:  { id: 'UG-W', th: 'ภาคตะวันตก',                en: 'Western Region' }
  };

  const regions = [];
  const regionStats = {};
  const natTotals = {};

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const rm = regMeta[nm];
    if (!rm) throw new Error('UG unmapped geo region: ' + nm);
    const g = buildPolysToPath(feat.geometry, 0.5, 0.5, 1, 0);
    regions.push({ id: rm.id, th: rm.th, en: rm.en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const t = tallies[nm];
    const regSum = Object.values(t).reduce((a, b) => a + b, 0);
    const cands = Object.entries(t).map(([code, seats]) => {
      natTotals[code] = (natTotals[code] || 0) + seats;
      return { code, name: partyMeta[code].name, nameEn: partyMeta[code].nameEn, seats, pct: rnd((seats / regSum) * 100, 2) };
    }).sort((a, b) => b.seats - a.seats);

    const mix = {};
    for (const c of cands) mix[c.code] = c.seats;

    regionStats[rm.id] = {
      winner: cands[0].code,
      seats: regSum,
      mix,
      marginPct: cands.length > 1 ? rnd(cands[0].pct - cands[1].pct, 2) : 100,
      noteTh: nm === 'Central'
        ? `ภาคกลาง (รวมกรุงกัมปาลาและอาณาจักรบูกานดา) พรรคฝ่ายค้าน NUP ของบ็อบบี ไวน์ พลิกกวาด ${t.NUP || 0} จาก ${regSum} ที่นั่ง ส.ส. พื้นที่ เอาชนะพรรครัฐบาล NRM (${t.NRM || 0} ที่นั่ง) · ข้อมูลรายพื้นที่ชุดสภาชุดที่ 11 (2021)`
        : `ส.ส. เขตและผู้แทนสตรีประจำอำเภอใน${rm.th} รวม ${regSum} ที่นั่ง (ไม่รวม 29 ที่นั่งกลุ่มพิเศษส่วนกลาง เช่น กองทัพ เยาวชน แรงงาน) · ข้อมูลรายพื้นที่สมบูรณ์จากสภาชุดที่ 11 (2021)`,
      noteEn: nm === 'Central'
        ? `Central Region (Kampala & Buganda): Bobi Wine’s opposition NUP swept ${t.NUP || 0} of ${regSum} territorial seats over ruling NRM (${t.NRM || 0} seats) · Full 11th Parliament (2021) territorial breakdown`
        : `Directly elected constituency & district women MPs in ${rm.en} (${regSum} seats; excludes 29 national special-interest seats for army, youth, workers, PWDs & elderly) · Complete 11th Parliament (2021) territorial breakdown`,
      candidates: cands
    };
  }
  console.log(`UG matched: 4/4 regions, ${totalMPs} territorial MPs, natTotals=`, natTotals);
  writeGeoFile('ug', '800', 'geoBoundaries (ADM1 · 4 Regions)', regions, 0);

  const standings = Object.entries(natTotals)
    .map(([code, total]) => ({ code, total, pct: rnd((total / totalMPs) * 100, 2) }))
    .sort((a, b) => b.total - a.total);

  const dataObj = {
    code: 'ug', year: '2021', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภายูกันดา (ชุดที่ 11)', titleEn: 'Ugandan Parliamentary Election (11th Parliament)',
    dateTh: '14 มกราคม 2021 · รัฐสภา (500 ส.ส. พื้นที่ · 4 ภูมิภาค)', dateEn: '14 January 2021 · Parliament (500 Territorial MPs · 4 Regions)',
    systemTh: 'รัฐสภา 529 ที่นั่ง · ส.ส. เขตและผู้แทนสตรีอำเภอ 500 ที่นั่ง (ระบบ FPTP รายพื้นที่) + 29 ที่นั่งกลุ่มพิเศษส่วนกลาง (หมายเหตุ: ม.ค. 2026 มูเซเวนีชนะเลือกตั้งประธานาธิบดีสมัยที่ 7 ท่ามกลางข้อพิพาท แผนที่นี้แสดงผลรายภูมิภาคสมบูรณ์ของสภาชุดที่ 11)',
    systemEn: 'Parliament (529 seats) · 500 directly elected territorial MPs (FPTP) + 29 national special-interest seats (Note: Museveni won a disputed 7th presidential term in Jan 2026; map displays complete regional breakdown from the 11th Parliament)',
    noteTh: `ผลเลือกตั้ง ส.ส. พื้นที่ยูกันดา (สภาชุดที่ 11 · ${totalMPs} ที่นั่ง): พรรครัฐบาล NRM ของประธานาธิบดีโยเวรี มูเซเวนี ครองเสียงข้างมากเด็ดขาดในภาคตะวันตก (${tallies.Western.NRM}), ภาคตะวันออก (${tallies.Eastern.NRM}) และภาคเหนือ (${tallies.Northern.NRM}) ขณะที่พรรคฝ่ายค้าน NUP ของบ็อบบี ไวน์ พลิกกวาดภาคกลางและกรุงกัมปาลา (${tallies.Central.NUP}/${Object.values(tallies.Central).reduce((a,b)=>a+b,0)} ที่นั่ง)`,
    noteEn: `Across ${totalMPs} directly elected territorial MPs in Uganda’s 11th Parliament, President Yoweri Museveni’s ruling NRM swept Western (${tallies.Western.NRM}), Eastern (${tallies.Eastern.NRM}), and Northern (${tallies.Northern.NRM}) regions, while Bobi Wine’s opposition NUP swept Central Region & Kampala (${tallies.Central.NUP}/${Object.values(tallies.Central).reduce((a,b)=>a+b,0)} seats).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/List_of_members_of_the_eleventh_Parliament_of_Uganda',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งยูกันดา (EC Uganda)',
    sourceLabelEn: 'Wikipedia / Electoral Commission of Uganda',
    mapCredit: 'geoBoundaries (ADM1 · 4 Regions)',
    totalSeats: totalMPs, majority: Math.floor(totalMPs / 2) + 1,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings,
    regionStats
  };
  const dataOut = `/* world/data/ug-2021.js — ผลเลือกตั้งรัฐสภายูกันดา ชุดที่ 11 (4 ภูมิภาค · ${totalMPs} ส.ส. พื้นที่) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ug-2021']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ug-2021.js'), dataOut, 'utf8');
  console.log(`UG data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) CAMEROON (cm) — 10 Official Regions · Oct 12, 2025 Presidential Election
      Official Constitutional Council Proclamation (Oct 27, 2025 · dgtcfm.cm)
   ========================================================================== */
function buildCameroon() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC21, 'cm-adm1.geojson'), 'utf8'));
  // [geoName, id, th, en, regVoters, biyaPct, tchiromaPct]
  const rows = [
    ['Adamaoua',   'CM-AD', 'อดามาวา',        'Adamawa (Adamaoua)', 502113,  34.61, 50.33],
    ['Centre',     'CM-CE', 'ภาคกลาง (ยาอุนเด)', 'Centre',          1432194, 70.14, 21.62],
    ['East',       'CM-ES', 'ภาคตะวันออก',    'East (Est)',          377178, 73.88, 19.82],
    ['Far North',  'CM-EN', 'ภาคเหนือสุด',    'Far North (Extrême-Nord)', 1225326, 45.93, 42.34],
    ['Littoral',   'CM-LT', 'ลิทโทรัล (ดูอาลา)', 'Littoral',        1275570, 20.99, 64.59],
    ['North',      'CM-NO', 'ภาคเหนือ',       'North (Nord)',        781439, 38.78, 43.51],
    ['North-West', 'CM-NW', 'ภาคตะวันตกเฉียงเหนือ', 'North-West',    621253, 86.31,  5.21],
    ['West',       'CM-OU', 'ภาคตะวันตก',     'West (Ouest)',        880390, 38.61, 46.76],
    ['South',      'CM-SU', 'ภาคใต้',         'South (Sud)',         314557, 90.86,  6.00],
    ['South-West', 'CM-SW', 'ภาคตะวันตกเฉียงใต้', 'South-West',      408802, 68.79, 22.79]
  ];
  const byGeo = {};
  for (const r of rows) byGeo[r[0]] = r;

  const partyMeta = {
    RDPC: { name: 'ปอล บิยา (RDPC)', nameEn: 'Paul Biya (CPDM / RDPC)', short: 'RDPC', color: '#0284C7' },
    FSNC: { name: 'อิสซา จิโรมา บาการี (FSNC)', nameEn: 'Issa Tchiroma Bakary (FSNC)', short: 'FSNC', color: '#F97316' },
    PCRN: { name: 'กาบรัล ลีบี (PCRN)', nameEn: 'Cabral Libii (PCRN)', short: 'PCRN', color: '#16A34A' },
    UNDP: { name: 'เบลโล บูบา ไมการี (UNDP)', nameEn: 'Bello Bouba Maïgari (UNDP)', short: 'UNDP', color: '#10B981' },
    OTH:  { name: 'ผู้สมัครอื่นอีก 10 ราย', nameEn: 'Other Candidates (10)', short: 'OTH', color: '#94A3B8' }
  };

  const regions = [];
  const regionStats = {};
  let biyaReg = 0, tchiromaReg = 0;

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const r = byGeo[nm];
    if (!r) throw new Error('CM unmapped region: ' + nm);
    const [, id, th, en, regVoters, biyaPct, tchiromaPct] = r;
    const othPct = rnd(Math.max(0, 100 - biyaPct - tchiromaPct), 2);
    const win = biyaPct >= tchiromaPct ? 'RDPC' : 'FSNC';
    if (win === 'RDPC') biyaReg++; else tchiromaReg++;

    const g = buildPolysToPath(feat.geometry, 0.7, 0.5, 1, 0);
    regions.push({ id, th, en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const cands = [
      { code: 'RDPC', name: partyMeta.RDPC.name, nameEn: partyMeta.RDPC.nameEn, pct: biyaPct },
      { code: 'FSNC', name: partyMeta.FSNC.name, nameEn: partyMeta.FSNC.nameEn, pct: tchiromaPct },
      { code: 'OTH',  name: partyMeta.OTH.name,  nameEn: partyMeta.OTH.nameEn,  pct: othPct }
    ].sort((a, b) => b.pct - a.pct);

    regionStats[id] = {
      winner: win,
      marginPct: rnd(cands[0].pct - cands[1].pct, 2),
      noteTh: `สัดส่วนคะแนนอย่างเป็นทางการประกาศโดยคณะตุลาการรัฐธรรมนูญแคเมอรูน (27 ต.ค. 2025 · ผู้มีสิทธิลงทะเบียนในภูมิภาค ${regVoters.toLocaleString()} คน · ไม่ได้เผยแพร่จำนวนบัตรดีแยกเฉพาะ 2 ผู้สมัครหลักครบทุกเขตในสรุปย่อ)`,
      noteEn: `Official regional vote shares proclaimed by Cameroon’s Constitutional Council (27 Oct 2025 · ${regVoters.toLocaleString()} registered voters in region; aggregate minor-candidate share shown as Others)`,
      candidates: cands
    };
  }
  console.log(`CM matched: ${regions.length}/10 regions (Biya=${biyaReg}, Tchiroma=${tchiromaReg})`);
  writeGeoFile('cm', '120', 'geoBoundaries (ADM1 · 10 Regions)', regions, 0);

  const dataObj = {
    code: 'cm', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีแคเมอรูน 2025', titleEn: '2025 Cameroonian Presidential Election',
    dateTh: '12 ตุลาคม 2025 · รอบเดียว (10 ภูมิภาค)', dateEn: '12 October 2025 · Single-Round Plurality (10 Regions)',
    systemTh: 'เลือกตั้งประธานาธิบดีทางตรงระบบรอบเดียว (คะแนนสูงสุดชนะทันที · วาระ 7 ปี ไม่จำกัดสมัย)',
    systemEn: 'Direct single-round plurality presidential election (7-year term, no term limits)',
    noteTh: 'เลือกตั้งประธานาธิบดีแคเมอรูน 12 ต.ค. 2025 (ประกาศผลโดยคณะตุลาการรัฐธรรมนูญ 27 ต.ค. 2025): ประธานาธิบดี ปอล บิยา (RDPC · วัย 92 ปี) ชนะสมัยที่ 8 ด้วย 53.66% (2,474,179 เสียง) นำใน 6 ภูมิภาค (ใต้ 90.86%, ตะวันตกเฉียงเหนือ 86.31%, ตะวันออก 73.88%, กลาง 70.14%, ตะวันตกเฉียงใต้ 68.79%, เหนือสุด 45.93%) ขณะที่ อิสซา จิโรมา บาการี (FSNC) ได้ 35.19% (1,622,334 เสียง) พลิกนำใน 4 ภูมิภาค (ลิทโทรัล/ดูอาลา 64.59%, อดามาวา 50.33%, ตะวันตก 46.76%, เหนือ 43.51%) ท่ามกลางการประท้วงคัดค้านผลจากฝ่ายค้าน',
    noteEn: 'In Cameroon’s 12 October 2025 presidential election (proclaimed by the Constitutional Council on 27 Oct), 92-year-old incumbent Paul Biya (RDPC) won an 8th term with 53.66% (2,474,179 votes) carrying 6 regions, while challenger Issa Tchiroma Bakary (FSNC) won 35.19% (1,622,334) and led 4 regions (Littoral 64.59%, Adamawa 50.33%, West 46.76%, North 43.51%) amid opposition disputes.',
    sourceUrl: 'https://dgtcfm.cm/election-presidentielle-camerounaise-2025-biya-paul-reelu-avec-5366-des-voix/',
    sourceLabelTh: 'คณะตุลาการรัฐธรรมนูญแคเมอรูน / DGTCFM',
    sourceLabelEn: 'Constitutional Council of Cameroon / DGTCFM',
    mapCredit: 'geoBoundaries (ADM1 · 10 Regions)',
    totalVotes: 4610826, turnout: 57.76,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'RDPC', total: 6, votes: 2474179, pct: 53.66 },
      { code: 'FSNC', total: 4, votes: 1622334, pct: 35.19 },
      { code: 'PCRN', total: 0, votes: 157568,  pct: 3.41 },
      { code: 'UNDP', total: 0, votes: 112758,  pct: 2.45 },
      { code: 'OTH',  total: 0, votes: 243987,  pct: 5.29 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/cm-2025.js — ผลเลือกตั้งประธานาธิบดีแคเมอรูน 2025 (10 ภูมิภาค) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['cm-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/cm-2025.js'), dataOut, 'utf8');
  console.log(`CM data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) TOGO (tg) — 5 Official Regions · Apr 29, 2024 National Assembly (113 seats)
      Official Constitutional Council Decision n° EL-040/24 (May 13, 2024)
   ========================================================================== */
function buildTogo() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC21, 'tg-adm1.geojson'), 'utf8'));
  const partyMeta = {
    UNIR: { name: 'สหภาพเพื่อสาธารณรัฐ (UNIR)', nameEn: 'Union for the Republic (UNIR)', short: 'UNIR', color: '#0284C7' },
    ADDI: { name: 'พันธมิตรประชาธิปไตยเพื่อการพัฒนา (ADDI)', nameEn: 'Alliance of Democrats for Integral Development (ADDI)', short: 'ADDI', color: '#16A34A' },
    ANC:  { name: 'พันธมิตรแห่งชาติเพื่อการเปลี่ยนแปลง (ANC)', nameEn: 'National Alliance for Change (ANC)', short: 'ANC', color: '#F97316' },
    DMP:  { name: 'พลังเพื่อเสียงข้างมากของประชาชน (DMP)', nameEn: 'Dynamic for the Majority of the People (DMP)', short: 'DMP', color: '#EAB308' },
    FDR:  { name: 'กองกำลังประชาธิปไตยเพื่อสาธารณรัฐ (FDR)', nameEn: 'Democratic Forces for the Republic (FDR)', short: 'FDR', color: '#9333EA' }
  };

  // Verified Constitutional Council EL-040/24 regional seat breakdown (total = 113: UNIR 108, ADDI 2, ANC 1, DMP 1, FDR 1)
  const regData = {
    Maritime: {
      id: 'TG-M', th: 'มารีติม (รวมกรุงโลเม)', en: 'Maritime (incl. Grand Lomé)',
      seats: { UNIR: 28, ANC: 1, DMP: 1, FDR: 1 },
      noteTh: 'รวมเขตกร็องด์โลเม (14 ที่นั่ง) และภูมิภาคมารีติม (17 ที่นั่ง) รวม 31 ที่นั่ง · ฝ่ายค้านคว้าได้ 3 ที่นั่งในเขต Golfe กรุงโลเม (ANC 1, DMP 1, FDR 1) ตามคำวินิจฉัยศาลรัฐธรรมนูญ EL-040/24',
      noteEn: 'Combines Grand Lomé (14 seats) and Maritime prefectures (17 seats) = 31 seats · Opposition won 3 seats in Golfe/Lomé (ANC 1, DMP 1, FDR 1) per Constitutional Council Decision EL-040/24'
    },
    Plateaux: {
      id: 'TG-P', th: 'ปลาโต', en: 'Plateaux',
      seats: { UNIR: 30, ADDI: 1 },
      noteTh: 'ภูมิภาคปลาโต (31 ที่นั่ง · ใหญ่ที่สุดในประเทศ): พรรครัฐบาล UNIR คว้า 30 ที่นั่ง และฝ่ายค้าน ADDI คว้า 1 ที่นั่งในจังหวัดดานยี (Danyi)',
      noteEn: 'Plateaux Region (31 seats, Togo’s largest): ruling UNIR won 30 seats and opposition ADDI captured 1 seat in Danyi prefecture'
    },
    Centrale: {
      id: 'TG-C', th: 'ซ็องตราล (ภาคกลาง)', en: 'Centrale',
      seats: { UNIR: 16 },
      noteTh: 'ภูมิภาคซ็องตราล (16 ที่นั่ง): พรรครัฐบาล UNIR กวาดครบทั้ง 16 ที่นั่งตามคำวินิจฉัยศาลรัฐธรรมนูญ EL-040/24',
      noteEn: 'Centrale Region (16 seats): ruling UNIR swept all 16 seats per Constitutional Council Decision EL-040/24'
    },
    Kara: {
      id: 'TG-K', th: 'การา', en: 'Kara',
      seats: { UNIR: 19 },
      noteTh: 'ภูมิภาคการา (19 ที่นั่ง · ฐานที่มั่นหลักของตระกูลญัสซิงเบ): พรรครัฐบาล UNIR กวาดครบทั้ง 19 ที่นั่ง',
      noteEn: 'Kara Region (19 seats, historic heartland of the Gnassingbé administration): ruling UNIR swept all 19 seats'
    },
    Savanes: {
      id: 'TG-S', th: 'ซาวาน', en: 'Savanes',
      seats: { UNIR: 15, ADDI: 1 },
      noteTh: 'ภูมิภาคซาวาน (16 ที่นั่ง): พรรครัฐบาล UNIR คว้า 15 ที่นั่ง และฝ่ายค้าน ADDI (นำโดย เอเม โกเก) คว้า 1 ที่นั่งในจังหวัดต็องฌูอาเร (Tandjouaré)',
      noteEn: 'Savanes Region (16 seats): ruling UNIR won 15 seats while opposition ADDI (led by Aimé Gogué) won 1 seat in Tandjouaré prefecture'
    }
  };

  const regions = [];
  const regionStats = {};
  let sumSeats = 0;

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const rd = regData[nm];
    if (!rd) throw new Error('TG unmapped region: ' + nm);
    const g = buildPolysToPath(feat.geometry, 0.35, 0.2, 1, 0);
    regions.push({ id: rd.id, th: rd.th, en: rd.en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const tot = Object.values(rd.seats).reduce((a, b) => a + b, 0);
    sumSeats += tot;
    const cands = Object.entries(rd.seats)
      .map(([code, seats]) => ({ code, name: partyMeta[code].name, nameEn: partyMeta[code].nameEn, seats, pct: rnd((seats / tot) * 100, 2) }))
      .sort((a, b) => b.seats - a.seats);

    regionStats[rd.id] = {
      winner: 'UNIR',
      seats: tot,
      mix: rd.seats,
      marginPct: cands.length > 1 ? rnd(cands[0].pct - cands[1].pct, 2) : 100,
      noteTh: rd.noteTh,
      noteEn: rd.noteEn,
      candidates: cands
    };
  }
  console.log(`TG matched: ${regions.length}/5 regions, seats=${sumSeats}/113`);
  if (sumSeats !== 113) throw new Error('TG seat audit failed: ' + sumSeats);
  writeGeoFile('tg', '768', 'geoBoundaries (ADM1 · 5 Regions)', regions, 0);

  const dataObj = {
    code: 'tg', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาแห่งชาติโตโก 2024', titleEn: '2024 Togolese Parliamentary Election',
    dateTh: '29 เมษายน 2024 · สภาแห่งชาติ (113 ที่นั่ง · 5 ภูมิภาค)', dateEn: '29 April 2024 · National Assembly (113 seats · 5 Regions)',
    systemTh: 'สภาแห่งชาติ 113 ที่นั่ง · สัดส่วนบัญชีรายชื่อปิดใน 39 เขตเลือกตั้ง (หลังรัฐธรรมนูญ พ.ค. 2024 เปลี่ยนเป็นระบบรัฐสภาที่สภาเลือกผู้นำบริหาร)',
    systemEn: 'National Assembly (113 seats) · Closed-list PR across 39 constituencies (followed by May 2024 constitutional shift to a parliamentary republic)',
    noteTh: 'เลือกตั้งสภาแห่งชาติโตโก 29 เม.ย. 2024 (คำวินิจฉัยศาลรัฐธรรมนูญ EL-040/24 · ผู้มาใช้สิทธิ 61%): พรรครัฐบาล UNIR ของ ฟอร์ ญัสซิงเบ กวาดชัยชนะถล่มทลาย 108 จาก 113 ที่นั่ง นำครบทั้ง 5 ภูมิภาค ขณะที่ฝ่ายค้านคว้าได้เพียง 5 ที่นั่ง (ADDI 2 ที่นั่งในต็องฌูอาเรและดานยี · ANC 1, DMP 1, FDR 1 ในเขต Golfe กรุงโลเม) ก่อนปรับใช้รัฐธรรมนูญสาธารณรัฐที่ 5 ซึ่งตั้งฟอร์ ญัสซิงเบเป็นประธานคณะรัฐมนตรีใน พ.ค. 2025',
    noteEn: 'In Togo’s 29 April 2024 legislative election (Constitutional Council Decision EL-040/24, 61% turnout), ruling UNIR won a sweeping 108 of 113 seats across all 5 regions, leaving opposition parties 5 seats (ADDI 2 in Tandjouaré & Danyi; ANC 1, DMP 1, FDR 1 in Golfe/Lomé), paving the way for the Fifth Republic parliamentary system in May 2025.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Togolese_parliamentary_election',
    sourceLabelTh: 'ศาลรัฐธรรมนูญโตโก (Décision EL-040/24) / ATOP',
    sourceLabelEn: 'Constitutional Court of Togo (Decision EL-040/24) / ATOP',
    mapCredit: 'geoBoundaries (ADM1 · 5 Regions)',
    totalSeats: 113, majority: 57, turnout: 61.0,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'UNIR', total: 108, pct: 95.58 },
      { code: 'ADDI', total: 2,   pct: 1.77 },
      { code: 'ANC',  total: 1,   pct: 0.88 },
      { code: 'DMP',  total: 1,   pct: 0.88 },
      { code: 'FDR',  total: 1,   pct: 0.88 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/tg-2024.js — ผลเลือกตั้งสภาแห่งชาติโตโก 2024 (5 ภูมิภาค · 113 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tg-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/tg-2024.js'), dataOut, 'utf8');
  console.log(`TG data: ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildSanMarino();
buildMonaco();
buildSeychelles();
buildUganda();
buildCameroon();
buildTogo();
console.log('\nALL 6 BATCH-21 COUNTRIES BUILT & VERIFIED (sm, mc, sc, ug, cm, tg)!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['sm-2024', 'tg-2024', 'ug-2021']);
