/* world/fix-data.js — ค่าที่ตรวจเทียบกับผลทางการแล้วว่าต้องแก้ เก็บไว้ที่เดียว (1 ม.ค. 2570)

   ทำไมต้องมีไฟล์นี้: build-batchN.js เขียน data/<รหัสชุด>.js ใหม่ทั้งไฟล์ทุกครั้งที่รัน ถ้าแก้แค่ไฟล์ data ค่าเดิมจะกลับมา
   ทุกสคริปต์ที่มีประเทศในไฟล์นี้จึงเรียก run([...]) เป็นบรรทัดสุดท้าย · รันซ้ำกี่รอบก็ได้ผลเท่าเดิม

   แก้เพิ่ม: เขียนใน FIX['<รหัสชุด>'] แล้วรัน  node fix-data.js <รหัสชุด>   (ไม่ใส่รหัส = ทุกชุด)
   ที่มาของตัวเลขทุกค่าอยู่ในโฟลเดอร์ เอกสาร/ ไฟล์ "รายการแก้ตัวเลข-แผนที่เลือกตั้งโลก" ทั้ง 2 ชุด */
'use strict';
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data');
const FIX = {};    // data/<รหัสชุด>.js
const FIXC = {};   // data/<รหัสชุด>-cand.js (การ์ดเขต) มีเฉพาะชุดที่ต้องแก้

/* ───────── ตัวช่วย ───────── */
const rd = (x, n) => Math.round((x + 1e-9) * 10 ** n) / 10 ** n;
const fail = m => { throw new Error(m); };
const reg = (d, id) => d.regionStats[id] || fail('ไม่มีพื้นที่ ' + id);
const cand = (r, code) => r.candidates.find(c => c.code === code);
const stand = (d, code) => d.standings.find(s => s.code === code) || fail('ไม่มีพรรค ' + code + ' ในยอดประเทศ');

// เรียงการ์ดตาม % แล้วคิดส่วนต่างอันดับ 1–2 ใหม่
function rank(r, dec) {
  r.candidates.sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));
  if (r.marginPct != null && r.candidates.length > 1) r.marginPct = rd(r.candidates[0].pct - r.candidates[1].pct, dec);
}
// ตั้ง % ของพื้นที่เดียว
function pct(d, id, o, dec) {
  const r = reg(d, id);
  for (const [c, v] of Object.entries(o)) (cand(r, c) || fail(`${id} ไม่มี ${c}`)).pct = v;
  rank(r, dec);
}
// ตั้งคะแนน (และบัตรดี) แล้วคิด % ใหม่ทั้งพื้นที่
function votes(d, id, o, total, dec) {
  const r = reg(d, id);
  for (const [c, v] of Object.entries(o)) {
    let x = cand(r, c);
    if (!x) r.candidates.push(x = { code: c, name: d.partyMeta[c].short });
    x.votes = v;
  }
  if (total) r.totalVotes = total;
  r.candidates.forEach(c => { c.pct = rd(c.votes / r.totalVotes * 100, dec); });
  rank(r, dec);
}
// "อื่น ๆ" คือหลายพรรครวมกัน ไม่ใช่ผู้ชนะ: ให้พรรคเดี่ยวที่มากสุดขึ้นก่อน แล้ววาง OTH ไว้ท้าย
function othLast(d, id, win, dec) {
  const r = reg(d, id), named = r.candidates.filter(c => c.code !== 'OTH');
  r.winner = win;
  r.candidates = [...named.filter(c => c.code === win), ...named.filter(c => c.code !== win), ...r.candidates.filter(c => c.code === 'OTH')];
  if (r.marginPct != null) r.marginPct = rd(r.candidates[0].pct - r.candidates[1].pct, dec);
}
// แก้ข้อความ [[เดิม, ใหม่], …] · เจอของใหม่แล้ว = ข้าม · ไม่เจอทั้งคู่ = หยุด (ต้นทางเปลี่ยนไปแล้ว ต้องดูใหม่)
function text(o, key, ...pairs) {
  for (const [a, b] of pairs) {
    if (o[key].includes(b)) continue;
    if (!o[key].includes(a)) fail(`${key}: ไม่พบข้อความ "${a}"`);
    o[key] = o[key].split(a).join(b);
  }
}
const append = (o, key, s) => { if (!o[key].includes(s.trim())) o[key] += s; };
// ชื่อผู้สมัครที่มีโค้ดวิกิพีเดียติดมา เช่น "[[Ryan Walters (Barbadian politician)" → "Ryan Walters"
function plainNames(x) {
  const f = s => s.replace(/\{\{[^{}]*\}\}|\[\[|\]\]|\}\} ?/g, '').replace(/ \((?:[A-Z][a-z]+ )?politician\)/g, '').trim();
  for (const d of x.districts || []) for (const k of ['winner', 'runner']) if (d[k]) d[k] = f(d[k]);
  for (const e of Object.values(x.d || {})) {
    for (const r of e.c) r[0] = f(r[0]);
    if (e.n) e.n = e.n.map(f);
  }
}
const setStand = (d, o) => { for (const [c, v] of Object.entries(o)) Object.assign(stand(d, c), v); };

/* ═════════ ชุดที่ 1 ═════════ */

// นิวซีแลนด์: เดิมเฉลี่ย % ของแต่ละเขตตรง ๆ → รวมคะแนนทุกเขตก่อนแล้วค่อยหาร (ออกแลนด์ NAT 273,528 · LAB 256,712)
FIX['nz-2026'] = d => {
  const t = {
    NTL: { LAB: 22.5, TPM: 0.2 },
    AUK: { LAB: 30.8, NAT: 32.8, GRN: 11.5, ACT: 10.2, TOP: 6.1 },
    WKO: { NAT: 34.5, LAB: 23.9, ACT: 14.2, NZF: 12.5, GRN: 9.0, TOP: 4.8, TPM: 0.2 },
    BOP: { NAT: 35.3, LAB: 21.4 },
    TKI: { GRN: 9.2 },
    HKB: { NZF: 10.9 },
    MWT: { LAB: 28.8, ACT: 12.6 },
    WGN: { LAB: 34.8, NAT: 21.8, GRN: 18.2, TOP: 9.7, NZF: 7.5 },
    CAN: { NAT: 29.5, LAB: 28.7, GRN: 13.1, NZF: 9.9, TOP: 7.1 },
    OTA: { LAB: 29.0, NAT: 26.5, GRN: 15.8, ACT: 10.9, NZF: 10.1 },
    STL: { NAT: 36.4, LAB: 21.8, ACT: 15.1, TOP: 5.0 }
  };
  for (const id in t) pct(d, id, t[id], 1);
  reg(d, 'AUK').winner = 'NAT';
};

FIX['ch-2023'] = d => {
  for (const [id, v] of [['Aargau', 7.4], ['Bern', 11.6], ['Neuchâtel', 13.4], ['St. Gallen', 5], ['Vaud', 7.7]]) pct(d, id, { OTH: v }, 1);
  othLast(d, 'Genève', 'SP', 1);
  othLast(d, 'Ticino', 'FDP', 1);
};

FIX['pk-2024'] = d => othLast(d, 'BL', 'PMLN', 1);

// อิตาลี: จำนวน ส.ส. ตามรายชื่อ 400 คนที่สภาประกาศ (% ของชุดนี้คือส่วนแบ่งที่นั่ง)
FIX['it-2022'] = d => {
  const t = {
    CAM: { M5S: 14, CDX: 14, CSX: 6, AIV: 2 },     // ที่นั่งเท่ากัน สีเป็น M5S เพราะคะแนนมากกว่า (34.57% ต่อ 32.25%)
    CAL: { CDX: 8, M5S: 4, CSX: 1 },
    SIC: { CDX: 18, M5S: 7, CSX: 4, AIV: 2, OTH: 1 },
    TOS: { CDX: 13, CSX: 8, M5S: 2, AIV: 1 },
    PIE: { CDX: 18, CSX: 7, M5S: 2, AIV: 2 },
    MOL: { CDX: 2 },
    LOM: { CDX: 45, CSX: 13, AIV: 5, M5S: 3 },
    LAZ: { CDX: 23, CSX: 9, M5S: 3, AIV: 2 },
    VEN: { CDX: 23, CSX: 5, AIV: 2, M5S: 1 },
    ABR: { CDX: 6, CSX: 1, M5S: 1, AIV: 1 },
    UMB: { CDX: 4, CSX: 1, M5S: 1 },
    EMR: { CDX: 14, CSX: 11, M5S: 2, AIV: 2 }
  };
  for (const id in t) {
    const r = reg(d, id), list = Object.entries(t[id]), n = list.reduce((s, [, v]) => s + v, 0);
    Object.assign(r, { seats: n, winner: list[0][0], tie: id === 'CAM' ? ['M5S', 'CDX'] : null, mix: list.map(([code, seats]) => ({ code, seats })) });
    r.candidates = list.map(([code, s]) => ({ code, name: `${d.partyMeta[code].short} · ${s} ที่นั่ง`, pct: rd(s / n * 100, 1) }));
  }
  text(d, 'noteTh', ['ขณะที่ขบวนการห้าดาว (M5S) ครองแคว้นกัมปาเนีย (เนเปิลส์) และฝ่ายซ้ายกลาง (CSX) ชนะในทัสคานีและเอมีเลีย-โรมัญญา',
    'ขณะที่ขบวนการห้าดาว (M5S) ได้คะแนนสูงสุดในกัมปาเนีย (เนเปิลส์) แต่ที่นั่งเท่าฝ่ายขวา 14–14 ส่วนฝ่ายซ้ายกลาง (CSX) นำแค่หุบเขาอาออสตา']);
  text(d, 'noteEn', ['while M5S carried Campania and the Centre-Left led in Tuscany and Aosta Valley',
    'while M5S topped the vote in Campania (tied 14–14 in seats with the Centre-Right) and the Centre-Left led only in Aosta Valley']);
};

FIX['ng-2023'] = d => {
  votes(d, 'Gombe', { PDP: 319123 }, 512043, 2);
  votes(d, 'Imo', { LP: 360495, APC: 66406, PDP: 30234, NNPP: 1552 }, 467333, 2);
  votes(d, 'Kwara', { LP: 31166 }, 469951, 2);
  votes(d, 'Ondo', { LP: 47350 }, 553953, 2);
  votes(d, 'Yobe', { PDP: 198567 }, 378397, 2);
};

// สโลวีเนีย: บันทึกผลของ กกต. (Uradni list RS 197/2026) แทนผลก่อนนับเสร็จ
FIX['si-2026'] = d => {
  const P = ['GS', 'SDS', 'SA', 'SD', 'DEM', 'LV', 'RES', 'OTH'];
  const t = {   // [บัตรดี, แล้วตามลำดับ P]
    VE1: [151430, 39573, 41896, 16881, 8108, 10039, 9014, 10641, 15278],
    VE2: [140636, 48930, 31555, 12763, 10399, 7954, 8663, 6864, 13508],
    VE3: [161342, 46943, 38065, 14065, 10039, 11783, 15639, 7436, 17372],
    VE4: [149368, 43552, 38660, 12872, 8772, 10057, 10595, 7833, 17027],
    VE5: [150382, 39725, 46977, 15569, 11454, 10234, 6291, 7719, 12413],
    VE6: [150475, 41768, 44224, 15400, 12261, 9239, 6045, 7131, 14407],
    VE7: [139086, 39481, 42766, 9844, 9451, 9757, 6603, 8143, 13041],
    VE8: [137050, 38130, 44780, 11807, 8691, 9839, 4333, 9032, 10438]
  };
  for (const id in t) votes(d, id, Object.fromEntries(P.map((p, i) => [p, t[id][i + 1]])), t[id][0], 2);
  d.totalVotes = 1179769;
  stand(d, 'OTH').votes = 113484;
  d.standings.forEach(s => { s.pct = rd(s.votes / d.totalVotes * 100, 2); });
  for (const k of ['noteTh', 'noteEn']) text(d, k, ['28.76%', '28.66%'], ['27.98%', '27.88%']);
};

// ปารากวัย: หารด้วยบัตรทั้งหมดเหมือนจังหวัดอื่น
FIX['py-2023'] = d => {
  pct(d, 'BOQ', { ANR: 51.7, CN: 20.17, PCN: 11.54 }, 2);
  pct(d, 'CAZ', { ANR: 53.51, CN: 23.12, PCN: 18.54 }, 2);
};

FIX['cr-2026'] = d => pct(d, 'Limón', { PPSO: 65.23 }, 2);

// เนปาล: % ของผู้สมัครอิสระไม่มีที่มา (เดิมเอาส่วนแบ่งที่นั่งมาใส่) → ไม่แสดง
// ช่อง "พรรคอื่น" ของเนปาลติดโค้ดมา และถูกใส่ชื่อพรรค PSPN ซ้อนทับพรรคจริงในวงเล็บแรก: "}} Ram Bahadur Ghale (MNO) (PSPN)" → "Ram Bahadur Ghale (MNO)"
FIXC['np-2026'] = c => {
  for (const x of Object.values(c.d)) if (x.n) x.n = x.n.map(s => s.replace(/\}\} ([^,(]*\([^()]*\)) \(PSPN\)/g, '$1'));
  plainNames(c);
};
FIX['np-2026'] = d => {
  delete cand(reg(d, 'GAN'), 'IND').pct;
  delete stand(d, 'IND').pct;
};

// กานา: ยอดที่ กกต. ปรับเมื่อ 10 ม.ค. 2025 (275 เขต)
FIX['gh-2024'] = d => {
  setStand(d, { NDC: { pct: 56.42, votes: 6591790 }, NPP: { pct: 41.75, votes: 4877611 }, IND: { pct: 0.76, votes: 88944 } });
  d.turnout = 63.97;
  text(d, 'noteTh', ['56.55% (6.33 ล้านเสียง)', '56.42% (6.59 ล้านเสียง)'], ['41.61% (4.66 ล้านเสียง', '41.75% (4.88 ล้านเสียง']);
  text(d, 'noteEn', ['56.55% (6.33M)', '56.42% (6.59M)'], ['41.61% (4.66M)', '41.75% (4.88M)']);
  append(d, 'noteTh', ' · ผลรายภูมิภาคเป็นยอดประกาศรอบแรก (267 จาก 276 เขต) จึงรวมกันได้น้อยกว่ายอดประเทศที่ กกต. ปรับเมื่อ 10 ม.ค. 2025');
  append(d, 'noteEn', ' Regional figures are from the first declaration (267 of 276 constituencies), so they add up to less than the national total updated on 10 January 2025.');
};

FIX['hn-2025'] = d => {
  setStand(d, { PNH: { pct: 40.27, votes: 1479822 }, PLH: { pct: 39.54, votes: 1452796 }, LIBRE: { pct: 19.2, votes: 705428 }, PINU: { pct: 0.82, votes: 29988 }, DC: { pct: 0.18, votes: 6442 } });
  text(d, 'noteTh', ['เพียง 0.72% (40.26% ต่อ 39.54%', 'เพียง 0.74% หรือ 27,026 เสียง (40.27% ต่อ 39.54%'], ['อันดับ 3 ที่ 19.19%', 'อันดับ 3 ที่ 19.2%']);
  text(d, 'noteEn', ['40.26% to 39.54%', '40.27% to 39.54%'], ['third at 19.19%', 'third at 19.2%']);
};

FIX['al-2025'] = d => {
  setStand(d, { PS: { pct: 53.29, votes: 855831 }, PD: { pct: 32.91, votes: 528592 }, NISMA: { votes: 64212 }, PSD: { votes: 49865 }, PM: { votes: 48952 }, LB: { votes: 24547 } });
  for (const k of ['noteTh', 'noteEn']) text(d, k, ['53.27%', '53.29%']);
};

// บาร์เบโดส: ไม่มีคะแนนสุดท้ายของพรรคเล็ก จึงยังคิด % ใหม่ไม่ได้ → บอกไว้ว่า % เป็นผลเบื้องต้น
FIXC['bb-2026'] = plainNames;
FIX['bb-2026'] = d => {
  plainNames(d);
  setStand(d, { BLP: { votes: 79321 }, DLP: { votes: 32059 } });
  d.turnout = 42.2;
  text(d, 'noteTh', ['68.87% ครอง', '68.87% (ผลเบื้องต้น) ครอง']);
  text(d, 'noteEn', ['68.87% across', '68.87% (provisional) across']);
  append(d, 'noteTh', ' · % และผลรายแพริชเป็นผลเบื้องต้น ส่วนคะแนนรวมของ BLP กับ DLP เป็นตัวเลขที่รายงานต่อมา (ใช้สิทธิ 42.2%)');
  append(d, 'noteEn', ' Vote shares and parish results are provisional; the BLP and DLP vote totals are later reported figures (42.2% turnout).');
};

// ไอซ์แลนด์: เขตเมืองหลวงถ่วงตามคะแนนจริงแทนจำนวนที่นั่ง · 3 แคว้นตะวันตกลงสีตามที่นั่ง (F 2 ที่นั่ง)
FIX['is-2024'] = d => {
  pct(d, 'CAP', { S: 22.08, D: 20.26, C: 18.41, F: 11.89, M: 10.77, B: 5.01 }, 2);
  setStand(d, { M: { votes: 25699 }, B: { votes: 16579 } });
  for (const id of ['WES', 'Wfj', 'NWR']) {
    const r = reg(d, id);
    r.winner = 'F';
    r.candidates.sort((a, b) => (b.code === 'F') - (a.code === 'F') || b.pct - a.pct);
    delete r.marginPct;      // F ได้ที่นั่งมากสุดแต่คะแนนเป็นที่ 2 ส่วนต่าง % จึงไม่มีความหมาย
  }
};

// เอสโตเนีย: รวมคะแนนของเขตก่อนหาร แทนค่าเฉลี่ยตรง ๆ
FIX['ee-2023'] = d => {
  pct(d, 'Harju', { REF: 34.6, KESK: 18.7, E200: 13.5, EKRE: 11.6, SDE: 8.4, ISA: 6.7 }, 1);
  pct(d, 'Tartu', { E200: 16.6, ISA: 10.2, KESK: 8.2 }, 1);
  pct(d, 'Jõgeva', { REF: 30.3 }, 1);
  pct(d, 'Lääne-Viru', { EKRE: 20.4 }, 1);
  for (const id of ['Harju', 'Tartu']) text(reg(d, id), 'noteTh', ['ค่าเฉลี่ยเขตเลือกตั้ง', 'รวมคะแนนเขตเลือกตั้ง']);
  text(reg(d, 'Harju'), 'noteEn', ['Average of Riigikogu', 'Combined votes of Riigikogu']);
  text(reg(d, 'Tartu'), 'noteEn', ['Average of Electoral', 'Combined votes of Electoral']);
};

// คำบรรยายที่บอกเลขไม่ตรงกับแผนที่ (ตัวเลขในแผนที่ถูกแล้ว)
FIX['lt-2024'] = d => text(d, 'noteTh', ['มณฑลวิลนีอุส 38.8%', 'มณฑลวิลนีอุส 35.5%']);
FIX['tn-2024'] = d => text(d, 'noteTh', ['ตูนิส 12.6%', 'ตูนิส 11.9%']);
FIX['kz-2022'] = d => {
  text(d, 'noteTh', ['ทะลุ 10.6% ในอัสตานา', 'สูงสุด 14.4% ในอัลมาตี']);
  text(d, 'noteEn', ['exceeding 10.6% in Astana', 'peaking at 14.4% in Almaty']);
};
FIX['gt-2023'] = d => text(d, 'noteTh', ['รวมเมืองหลวงกัวเตมาลาซิตี 79.6%', 'รวมจังหวัดกัวเตมาลา 80.6%']);
FIX['sv-2024'] = d => text(d, 'noteTh', ['75–89% ทุกจังหวัด', '75–90% ทุกจังหวัด']);

// สวีเดน: คะแนนจริงจากไฟล์ของ กกต. (เดิมคิดย้อนจาก % ที่ปัดเศษ และนับบัตรเสียรวมในยอด)
FIX['se-2026'] = d => {
  const P = ['S', 'M', 'SD', 'V', 'C', 'KD', 'MP', 'L'];
  const t = {   // [บัตรดี, แล้วตามลำดับ P]
    I: [41526, 12920, 7599, 5601, 2799, 4457, 2175, 3274, 2193],
    G: [128547, 35565, 25662, 26144, 9798, 8008, 10256, 5714, 5626],
    H: [161796, 46974, 30324, 34565, 9930, 10365, 13575, 6686, 6888],
    D: [190962, 58319, 37380, 38535, 14005, 10664, 10977, 9254, 8654],
    W: [187850, 55451, 34477, 41863, 10814, 12200, 13294, 8913, 7579],
    BD: [160359, 60172, 26250, 29040, 10996, 8238, 10342, 7289, 5380],
    K: [104309, 29892, 19092, 25467, 6113, 5672, 7601, 3985, 5066],
    X: [184537, 58720, 32717, 39727, 12469, 11180, 11411, 7780, 7434],
    Z: [86814, 27343, 15148, 15272, 5227, 8745, 4736, 5762, 3072],
    F: [236678, 62904, 46733, 48704, 14106, 16567, 24225, 9032, 10874],
    U: [176628, 53813, 34854, 35997, 14087, 9360, 9894, 6600, 8893],
    O: [1141023, 309348, 222755, 198902, 107205, 75494, 75266, 72310, 62361],
    Y: [158985, 54658, 25812, 30481, 10072, 10988, 11156, 7315, 5868],
    AC: [181055, 66875, 27859, 23081, 16915, 13025, 10697, 13552, 6337],
    S: [184781, 57395, 37149, 36422, 10740, 11185, 12668, 8064, 8208],
    M: [891511, 223791, 181587, 186410, 80904, 55728, 46088, 55724, 50320],
    AB: [1539621, 401071, 335750, 186898, 156902, 133169, 76101, 123319, 105185],
    C: [265992, 72015, 48826, 41523, 25773, 20548, 17672, 22199, 13246],
    T: [203013, 61609, 35795, 36056, 15874, 11605, 12589, 9901, 9000],
    E: [311207, 88267, 63956, 57496, 21957, 21213, 20539, 17510, 15308],
    N: [230235, 58887, 53723, 45064, 12095, 17369, 16228, 10124, 13695]
  };
  for (const id in t) votes(d, id, Object.fromEntries(P.map((p, i) => [p, t[id][i + 1]])), t[id][0], 1);
};

FIX['us-2024'] = d => {
  votes(d, 'Virginia', { REP: 2074097, DEM: 2333778, GRN: 34880, LIB: 19802 }, 4503288, 2);
  reg(d, 'Maine').noteEn = 'Electoral votes split: Harris 3 · Trump 1 (ME-2)';       // เดิมมีแต่ไทย หน้าอังกฤษจึงขึ้นภาษาไทย
  reg(d, 'Nebraska').noteEn = 'Electoral votes split: Trump 4 · Harris 1 (NE-2)';
};
FIX['tw-2024'] = d => votes(d, 'Taipei City', { DPP: 587899 }, 1542011, 2);
FIX['be-2024'] = d => { pct(d, 'VBR', { VB: 16.65 }, 2); pct(d, 'NAM', { GRN: 7.05 }, 2); };
FIX['at-2024'] = d => pct(d, 'O', { GRN: 8.3, NEOS: 8.4 }, 1);
FIX['nl-2025'] = d => {
  pct(d, 'DR', { PVV: 18.9, VVD: 14.6, GLP: 11.9 }, 1);
  pct(d, 'FR', { PVV: 17.3, D66: 13.2 }, 1);
  pct(d, 'OV', { PVV: 16.6 }, 1);
};
FIX['hr-2025'] = d => {
  const t = {   // มิลานอวิช (SDP) · ที่เหลือเป็นของปรีมอรัตส์ (HDZ)
    'Sisak-Moslavina': 69.67, 'Karlovac': 69.58, 'Varaždin': 83.52, 'Koprivnica-Križevci': 79.26, 'Lika-Senj': 58.09,
    'Zadar County': 66.77, 'Osijek-Baranja': 70.11, 'Vukovar-Syrmia': 65.22, 'Split-Dalmatia': 67.03, 'City of Zagreb': 79.4
  };
  for (const id in t) pct(d, id, { SDP: t[id], HDZ: rd(100 - t[id], 2) }, 2);
};
FIX['hu-2026'] = d => setStand(d, { TISZA: { pct: 53.18 }, FIDESZ: { pct: 38.61 } });
FIX['gb-2024'] = d => setStand(d, { OTH: { pct: 4.8 } });
// ผู้มีสิทธิตามรายงานสถิติของ กกต. อินเดีย 979,751,847 คน (เดิมใช้เลขก่อนเลือกตั้ง 968.8 ล้าน) · pib.gov.in PRID=2088064
FIX['in-2024'] = d => {
  text(d, 'noteTh', ['กว่า 968 ล้านคน', 'ราว 980 ล้านคน']);
  text(d, 'noteEn', ['968M+ eligible voters', 'about 980M eligible voters']);
};
FIX['il-2026'] = d => pct(d, 'JM', { OTH: 2.73 }, 2);

// ฝรั่งเศส 2022 รอบ 2: ตารางในวิกิพีเดียผิดเอง → ใช้ไฟล์ทางการของกระทรวงมหาดไทย [มาครง, เลอ แปน]
FIX['fr-2022'] = d => {
  const t = {
    Somme: [140763, 146537], "Loire-Atlantique": [505179, 221934], Gers: [55559, 44188], "Seine-et-Marne": [328698, 248317], Rhône: [550592, 251470],
    Paris: [808107, 141405], "Bas-Rhin": [319370, 221958], "Indre-et-Loire\u00a0": [188421, 112019], "Haute-Savoie": [236764, 147032], "Haute-Saône": [53098, 70052],
    "Pas-de-Calais": [323661, 437820], Nord: [633569, 565618], Landes: [128363, 98682], "Lot-et-Garonne": [81013, 82619], "Pyrénées-Orientales": [105893, 136610],
    "Haute-Garonne": [409622, 226250], Dordogne: [111182, 104687], Ardèche: [90053, 81705], Hérault: [297066, 267908], Isère: [359596, 241584], Savoie: [125676, 92337],
    Nièvre: [50556, 50779], "Côtes d'Armor": [209721, 123689], Moselle: [249556, 244993], "Pyrénées-Atlantiques": [219719, 128742], Cantal: [45015, 35261],
    Vienne: [125138, 83024], Marne: [136025, 125046], Meuse: [41930, 52499], "Meurthe-et-Moselle": [179237, 150177], Indre: [57558, 54429],
    "Seine-Saint-Denis": [326057, 116225], "Corse-du-Sud": [26144, 36584], Ardennes: [55093, 72040], Vosges: [91542, 100853], "Seine-Maritime": [332146, 268699],
    Var: [252720, 310137], Aube: [68840, 73625], "Deux-Sèvres": [117804, 71801], Calvados: [218579, 143960], Orne: [79275, 64551], Gard: [177669, 193666],
    "Haute-Marne": [38230, 50586], "Hautes-Alpes": [42213, 34446], "Haut-Rhin": [191814, 170781], "Côte-d'Or": [144545, 107866], Jura: [68846, 60884],
    Lozère: [22067, 18647], "Maine-et-Loire": [274813, 138261], Yvelines: [464913, 189475], "Alpes-de-Haute-Provence": [41659, 44139],
    "Alpes-Maritimes": [261989, 260629], Aveyron: [89955, 59790], Charente: [95656, 78087], Creuse: [30554, 28153], "Ille-et-Vilaine": [390330, 159930],
    Manche: [159815, 108294], Vaucluse: [134476, 145707], Essonne: [338569, 178908], Allier: [87645, 79762], Ariège: [39298, 37616], Aude: [85465, 104038],
    Doubs: [141917, 106348], Drôme: [143697, 114217], Eure: [146751, 155086], "Loir-et-Cher": [91360, 78434], Loire: [194879, 149174], "Haute-Loire": [62372, 61980],
    Lot: [55130, 38032], Oise: [182791, 203866], "Saône-et-Loire": [144990, 126860], Yonne: [78038, 83170]
  };
  for (const [id, [mac, mlp]] of Object.entries(t)) votes(d, id, { MAC: mac, MLP: mlp }, mac + mlp, 2);
};

// สิงคโปร์: 3 เขตที่พรรคแรงงานชนะยังไม่รวมบัตรจากต่างประเทศ → ผลสุดท้ายของ ELD · เขตที่: [WP, PAP]
const SG_NE = { 1: [79254, 53471], 3: [16956, 10327], 6: [66599, 51657] };
FIX['sg-2025'] = d => {
  votes(d, 'NE', { PAP: 308908, WP: 227935 }, 567646, 2);
  for (const [no, [wp, pap]] of Object.entries(SG_NE)) {
    const x = (d.districts || []).find(x => x.region === 'NE' && x.no === +no);
    if (x) Object.assign(x, { votes: wp, pct: rd(wp / (wp + pap) * 100, 1), runnerPct: rd(pap / (wp + pap) * 100, 1), lead: wp - pap });
  }
  plainNames(d);
};
FIXC['sg-2025'] = c => {
  // เดิมอ้างประกาศราชกิจจาฯ ซึ่งเป็นแค่รายชื่อผู้สมัคร ไม่มีผลคะแนน
  c.src = c.page = 'https://www.eld.gov.sg/finalresults2025.html';
  c.srcTh = 'ผลเลือกตั้งรายเขตของกรมการเลือกตั้งสิงคโปร์ (ELD)';
  c.srcEn = 'Elections Department Singapore (ELD), results by constituency';
  for (const x of Object.values(c.d)) x.u = c.page;
  for (const [no, [wp, pap]] of Object.entries(SG_NE)) {
    const x = c.d['NE|' + no];
    x.v = wp + pap;
    x.t = 0;      // % ผู้มาใช้สิทธิเดิมยังไม่รวมบัตรจากต่างประเทศ และ ELD ไม่ได้บอกค่าใหม่ จึงซ่อนไว้
    for (const r of x.c) r[3] = r[2] === 'WP' ? wp : pap;
  }
  plainNames(c);
};

/* ═════════ ชุดที่ 2 ═════════ */

// ตั้งที่นั่งของพื้นที่ แล้วทำการ์ดจากส่วนแบ่งที่นั่ง · ผู้ชนะก่อน ตามด้วยพรรคที่เสมอ พรรคอื่น แล้ว OTH ไว้ท้าย
function seats(d, id, o, win, tie) {
  const r = reg(d, id), n = Object.values(o).reduce((s, v) => s + v, 0);
  if (n !== r.seats) fail(`${id}: รวมได้ ${n} จาก ${r.seats} ที่นั่ง`);
  const w = c => c === win ? 0 : tie && tie.includes(c) ? 1 : c === 'OTH' ? 3 : 2;
  const list = Object.entries(o).sort((a, b) => w(a[0]) - w(b[0]) || b[1] - a[1]);
  r.winner = win;
  r.mix = list.map(([code, s]) => ({ code, seats: s }));
  if (tie) r.tie = tie; else delete r.tie;
  r.candidates = list.map(([code, s]) => ({ code, name: `${d.partyMeta[code].short} · ${s} ที่นั่ง`, pct: rd(s / n * 100, 2) }));
  r.marginPct = rd(r.candidates[0].pct - r.candidates[1].pct, 2);
}
// แถวทั้งประเทศจากจำนวนที่นั่ง · % = ส่วนแบ่งที่นั่ง
function nation(d, o) {
  const n = Object.values(o).reduce((s, v) => s + v, 0);
  if (n !== d.totalSeats) fail(`ทั้งประเทศรวมได้ ${n} จาก ${d.totalSeats} ที่นั่ง`);
  d.standings = Object.entries(o).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({ code, total, pct: rd(total / n * 100, 2) }));
}
// ประเทศที่ไม่มีพรรค: [[รหัส, ที่นั่ง, คะแนน, ชื่อไทย, ชื่ออังกฤษ], …] ผู้ชนะก่อน
function people(d, id, list, tie) {
  const r = reg(d, id), sum = i => list.reduce((s, x) => s + x[i], 0);
  if (sum(1) !== r.seats || sum(2) !== r.totalVotes) fail(`${id}: รวมได้ ${sum(1)} ที่นั่ง ${sum(2)} คะแนน`);
  r.winner = list[0][0];
  r.mix = list.filter(x => x[1]).map(([code, s]) => ({ code, seats: s }));
  if (tie) r.tie = tie; else delete r.tie;
  r.candidates = list.map(([code, , votes, name, nameEn]) => ({ code, name, nameEn, votes, pct: rd(votes / r.totalVotes * 100, 2) }));
}
// ป้าย "ส.ส. เดิม / หน้าใหม่" ของประเทศที่ไม่มีพรรค · ส่วนต่างระหว่างกลุ่มไม่มีความหมาย จึงไม่แสดง
function incumbents(d, who, o) {
  delete d.partyMeta.PM;
  Object.assign(d.partyMeta, {
    INC: { short: who + 'เดิม (อิสระ)', en: 'Incumbents (Ind.)', color: '#2563EB' },
    NEW: { short: 'หน้าใหม่ (อิสระ)', en: 'Newcomers (Ind.)', color: '#16A34A' }
  });
  nation(d, o);
  for (const r of Object.values(d.regionStats)) delete r.marginPct;
}

// แซมเบีย: ผลสุดท้าย 226 เขต แทนยอดระหว่างนับ (ลูซากาพลิกเป็นของ UPND 746 เสียง)
FIX['zm-2026'] = d => {
  const t = {   // [UPND, NRPUP, OTH, บัตรดี]
    CE: [259432, 139470, 5948, 404850], CB: [388771, 378012, 12068, 778851], EA: [185654, 350468, 16349, 552471], LP: [99569, 235439, 11945, 346953],
    LK: [344173, 343427, 7405, 695005], MU: [63463, 143409, 7077, 213949], NO: [126536, 229744, 9811, 366091], NW: [387751, 14598, 2536, 404885],
    SO: [718569, 26260, 3862, 748691], WE: [436624, 11972, 4149, 452745]
  };
  for (const id in t) votes(d, id, { UPND: t[id][0], NRPUP: t[id][1], OTH: t[id][2] }, t[id][3], 2);
  reg(d, 'LK').winner = 'UPND';
  setStand(d, { UPND: { pct: 60.64, votes: 3010542 }, NRPUP: { pct: 37.72, votes: 1872799 }, OTH: { pct: 1.63, votes: 81150 } });
  d.totalVotes = 4964491;
  d.turnout = 57.95;
  text(d, 'noteTh', ['60.49% (2.97 ล้านเสียง)', '60.64% (3.01 ล้านเสียง)'], ['NRPUP · 37.87%', 'NRPUP · 37.72%'], ['ภาคใต้ (94.9%)', 'ภาคใต้ (96.0%)'],
    ['ตะวันตก (95.7%)', 'ตะวันตก (96.4%)'], ['ตะวันตกเฉียงเหนือ (94.8%)', 'ตะวันตกเฉียงเหนือ (95.8%)'],
    ['คอปเปอร์เบลต์ 1,639 เสียง ส่วนมุนดูบิเลชนะลูซากา ภาคตะวันออก', 'คอปเปอร์เบลต์ 10,759 เสียงกับลูซากา 746 เสียง ส่วนมุนดูบิเลชนะภาคตะวันออก']);
  text(d, 'noteEn', ['60.49% (2.97M votes)', '60.64% (3.01M votes)'], ['NRPUP, 37.87%', 'NRPUP, 37.72%'],
    ['edging Copperbelt by 1,639 votes, while Mundubile carried Lusaka and the north/east.', 'edging Copperbelt by 10,759 votes and Lusaka by 746, while Mundubile carried Eastern, Luapula, Muchinga and Northern.']);
};

// ดีอาร์คองโก: แยกกลุ่มที่เคยกองอยู่ใน OTH ออกมา ผู้ชนะจริง 6 จังหวัดจึงโผล่ขึ้นมา
FIX['cd-2023'] = d => {
  const M = (code, short, en, color) => { d.partyMeta[code] = { short, en, color }; };
  M('A/B50', 'A/B50 (พันธมิตรกลุ่ม 50)', 'Alliance bloc 50 (A/B50)', '#06B6D4');
  M('CDER', 'CDER', 'CDER', '#EC4899');
  M('A24', 'A24 (พันธมิตร 2024)', 'Alliance 2024 (A24)', '#B45309');
  M('AAAP', 'AAAP (พันธมิตรผู้ยึดโยงประชาชน)', 'Alliance of Actors Attached to the People (AAAP)', '#84CC16');
  M('AAeC', 'AAeC (พันธมิตรเพื่อคองโกรุ่งเรือง)', 'Allied Action for the Rise of the Congo (AAeC)', '#A21CAF');
  M('PALU', 'AAC/PALU', 'AAC/PALU', '#7F1D1D');
  M('FPAU', 'FPAU (พลังที่เป็นพันธมิตรกับ UDPS)', 'Political and Social Forces Allied to the UDPS (FPAU)', '#A16207');
  M('A25', 'A25 (พันธมิตร 2025)', 'Alliance 2025 (A25)', '#15803D');
  M('AACRD', 'AACRD', 'Actions of the Allies of the CRD (AACRD)', '#1E3A8A');
  const S = (id, win, o, ...tie) => seats(d, id, o, win, tie.length ? [win, ...tie] : null);
  S('Bas-Uélé', 'AAeC', { AAeC: 5, UDPS: 3, MLC: 2, TDC: 1, AB: 1, AFDC: 1, ENS: 1, OTH: 3 });
  S('Équateur', 'FPAU', { FPAU: 4, AFDC: 3, CDER: 3, AB: 2, MLC: 2, UDPS: 1, AAAP: 1, OTH: 3 });
  S('Haut-Katanga', 'ENS', { ENS: 11, UDPS: 10, TDC: 8, AB: 4, OTH: 11 });
  S('Haut-Lomami', 'AB', { AB: 4, AFDC: 3, ENS: 3, UDPS: 3, AAAP: 2, OTH: 9 });
  S('Haut-Uélé', 'UNC', { UNC: 4, UDPS: 3, A24: 3, TDC: 2, 'A/B50': 1, OTH: 5 });
  S('Ituri', 'A/B50', { 'A/B50': 7, AACPG: 6, UNC: 5, AFDC: 5, MLC: 4, UDPS: 4, AAeC: 2, OTH: 10 });
  S('Kasaï', 'UDPS', { UDPS: 6, UNC: 5, AFDC: 4, TDC: 3, AACPG: 3, OTH: 9 });
  S('Kasaï Central', 'UDPS', { UDPS: 6, TDC: 4, AFDC: 4, UNC: 3, AACPG: 3, OTH: 11 });
  S('Kasaï Oriental', 'UDPS', { UDPS: 8, AFDC: 3, A24: 3, TDC: 1, OTH: 7 });
  S('Kinshasa', 'UDPS', { UDPS: 14, AFDC: 6, MLC: 6, AACPG: 1, OTH: 17 });
  S('Kongo Central', 'UNC', { UNC: 8, UDPS: 6, AFDC: 4, CDER: 4, AB: 3, AAAP: 2, OTH: 9 });
  S('Kwango', 'AB', { AB: 3, UDPS: 3, PALU: 3, AACRD: 3, AFDC: 2, A25: 1, CDER: 1, OTH: 6 }, 'UDPS', 'PALU', 'AACRD');
  S('Kwilu', 'AACPG', { AACPG: 7, PALU: 6, AFDC: 4, TDC: 3, OTH: 15 });
  S('Lomami', 'TDC', { TDC: 4, AACPG: 4, AFDC: 3, UDPS: 3, A24: 2, OTH: 9 }, 'AACPG');
  S('Lualaba', 'ENS', { ENS: 4, A24: 4, A25: 4, UNC: 3, UDPS: 2, OTH: 5 }, 'A24', 'A25');
  S('Mai-Ndombe', 'AAAP', { AAAP: 5, AAeC: 3, TDC: 1, AFDC: 1, UDPS: 1, OTH: 4 });
  S('Maniema', 'AACPG', { AACPG: 5, UDPS: 3, A24: 3, UNC: 2, ENS: 2, AB: 1, A25: 1, AAAP: 1, AACRD: 1, OTH: 1 });
  S('Mongala', 'MLC', { MLC: 4, UDPS: 4, FPAU: 3, UNC: 2, A24: 1, A25: 1, CDER: 1, OTH: 2 }, 'UDPS');
  S('Nord-Kivu', 'A/B50', { 'A/B50': 7, AB: 3, UDPS: 3, UNC: 2, OTH: 15 });
  S('Nord-Ubangi', 'TDC', { TDC: 2, AFDC: 2, MLC: 2, CDER: 2, UNC: 1, UDPS: 1, OTH: 3 }, 'AFDC', 'MLC', 'CDER');
  S('Sankuru', 'TDC', { TDC: 4, UDPS: 4, AB: 3, UNC: 2, AAAP: 2, AFDC: 1, OTH: 7 }, 'UDPS');
  S('Sud-Kivu', 'UNC', { UNC: 8, AFDC: 8, UDPS: 7, TDC: 4, 'A/B50': 3, AAAP: 3, OTH: 11 }, 'AFDC');
  S('Sud-Ubangi', 'CDER', { CDER: 6, MLC: 4, AFDC: 2, AB: 2, UDPS: 1, AACPG: 1, OTH: 10 });
  S('Tanganyika', 'AFDC', { AFDC: 5, AB: 3, TDC: 2, ENS: 2, UDPS: 2, OTH: 9 });
  S('Tshopo', 'AFDC', { AFDC: 5, MLC: 4, UNC: 3, UDPS: 3, OTH: 12 });
  S('Tshuapa', 'AB', { AB: 5, MLC: 1, UDPS: 1, A24: 1, OTH: 9 });
  // ยอดประเทศ = รวมจากทุกจังหวัด
  const sum = {};
  for (const r of Object.values(d.regionStats)) for (const m of r.mix) sum[m.code] = (sum[m.code] || 0) + m.seats;
  nation(d, sum);
  text(d, 'noteTh', ['พันธมิตร UNC นำในซุด-คีวู และ AB นำในโอต-กาตังกา)', 'พันธมิตร UNC นำในคองโกกลางกับโอต-อูเอเล และ AB นำในโอต-โลมามีกับชัวปา)'],
    ['ครองฐานที่มั่นในลูอาลาบาและภาคตะวันออกเฉียงใต้', 'นำในโอต-กาตังกา (11 จาก 44 ที่นั่ง) และเสมออันดับ 1 ในลูอาลาบา']);
  text(d, 'noteEn', ['won pockets in Katanga/Lualaba.', 'led Haut-Katanga and tied for first in Lualaba.']);
};

// ปาปัวนิวกินี: OTH คือพรรคเล็กหลายพรรค เป็นผู้ชนะไม่ได้
FIX['pg-2022'] = d => {
  d.partyMeta.NP = { short: 'National Party', en: 'National Party', color: '#F59E0B' };
  seats(d, 'CHM', { NP: 3, PANGU: 1, IND: 1, OTH: 2 }, 'NP');
  seats(d, 'MRB', { PANGU: 3, PFP: 1, PNC: 1, IND: 1, URP: 1, OTH: 4 }, 'PANGU');
  seats(d, 'NIR', { PANGU: 1, NA: 1, OTH: 1 }, 'PANGU', ['PANGU', 'NA']);
  seats(d, 'ORO', { PANGU: 1, PNC: 1, OTH: 2 }, 'PANGU', ['PANGU', 'PNC']);
  seats(d, 'CEN', { PANGU: 2, PNC: 1, NA: 1, OTH: 2 }, 'PANGU');
  seats(d, 'WPR', { PANGU: 2, IND: 1, OTH: 2 }, 'PANGU');
  nation(d, { PANGU: 41, OTH: 20, PNC: 16, URP: 13, IND: 8, SDP: 5, PP: 4, NA: 4, PFP: 4, NP: 3 });
};

// เลบานอน: บัญชีเดียวมีหลายพรรค จึงนับจากพรรคของ ส.ส. แต่ละคน · % รายพื้นที่คือส่วนแบ่งที่นั่ง
FIX['lb-2022'] = d => {
  d.partyMeta = {
    LF: { short: 'พรรค Lebanese Forces (LF)', en: 'Lebanese Forces (LF)', color: '#DC2626' },
    FPM: { short: 'ขบวนการรักชาติอิสระ (FPM)', en: 'Free Patriotic Movement (FPM)', color: '#F97316' },
    HEZB: { short: 'ฮิซบอลเลาะห์', en: 'Hezbollah', color: '#EAB308' },
    AMAL: { short: 'ขบวนการอามาลและพันธมิตร', en: 'Amal Movement & Allies', color: '#15803D' },
    CHG: { short: 'กลุ่มปฏิรูป 17 ตุลา (Change MPs)', en: 'October 17 Change MPs', color: '#9333EA' },
    PSP: { short: 'พรรคสังคมนิยมก้าวหน้า (PSP · จุมบลัต)', en: 'Progressive Socialist Party (PSP)', color: '#2563EB' },
    FUT: { short: 'อดีตพรรค Future (อิสระสายซุนนี)', en: 'Former Future Movement (Ind.)', color: '#38BDF8' },
    KAT: { short: 'พรรคคาตาเอ็บ (Kataeb)', en: 'Kataeb Party', color: '#0D9488' },
    TASH: { short: 'พรรคทัชนัก (ชาวอาร์เมเนีย)', en: 'Tashnag (Armenian)', color: '#92400E' },
    OTH: { short: 'อิสระและพรรคเล็กอื่นๆ', en: 'Independents & Smaller Parties', color: '#64748B' }
  };
  seats(d, 'Beirut', { CHG: 5, LF: 2, FPM: 2, HEZB: 1, AMAL: 1, PSP: 1, KAT: 1, TASH: 1, OTH: 5 }, 'CHG');
  seats(d, 'Mount Lebanon', { PSP: 6, FPM: 6, LF: 5, CHG: 3, KAT: 2, HEZB: 1, AMAL: 1, TASH: 1, OTH: 2 }, 'PSP', ['PSP', 'FPM']);
  seats(d, 'Keserwan-Jbeil', { FPM: 2, LF: 2, HEZB: 1, KAT: 1, OTH: 2 }, 'FPM', ['FPM', 'LF']);
  seats(d, 'North', { LF: 4, FPM: 2, FUT: 2, CHG: 1, OTH: 12 }, 'LF');
  seats(d, 'Akkar', { FUT: 4, FPM: 2, OTH: 1 }, 'FUT');
  seats(d, 'South', { AMAL: 5, HEZB: 2, LF: 2, OTH: 3 }, 'AMAL');
  seats(d, 'Nabatieh', { AMAL: 6, HEZB: 3, CHG: 2 }, 'AMAL');
  seats(d, 'Beqaa', { LF: 2, FPM: 2, HEZB: 1, AMAL: 1, PSP: 1, CHG: 1, FUT: 1, TASH: 1, OTH: 3 }, 'LF', ['LF', 'FPM']);
  seats(d, 'Baalbek-Hermel', { HEZB: 6, AMAL: 1, LF: 1, FPM: 1, OTH: 1 }, 'HEZB');
  nation(d, { OTH: 29, LF: 18, FPM: 17, HEZB: 15, AMAL: 15, CHG: 12, PSP: 8, FUT: 7, KAT: 4, TASH: 3 });
  d.totalVotes = 1807818;
  const v = { LF: 205357, FPM: 144646, HEZB: 359577, AMAL: 190161, CHG: 237354, PSP: 75485, FUT: 96616, KAT: 33604, TASH: 12499, OTH: 452519 };
  for (const s of d.standings) Object.assign(s, { votes: v[s.code], pct: rd(v[s.code] / d.totalVotes * 100, 2) });
  append(d, 'noteTh', ' · นับที่นั่งตามพรรคของ ส.ส. แต่ละคน (LF เป็น 19 ที่นั่งถ้ารวมพรรค NLP ที่ลงบัญชีเดียวกัน · กลุ่ม 17 ตุลาได้ 13 ที่นั่งในวันเลือกตั้ง ก่อนศาลเปลี่ยนตัว ส.ส. ภาคเหนือ) · คะแนนทั้งประเทศคือคะแนนเลือกตัวบุคคล');
  append(d, 'noteEn', ' Seats are counted by each MP’s own party (LF has 19 with its list partner NLP; the Change bloc had 13 on election day, before a court replaced MPs in the North). National votes are preferential votes.');
};

// ── 4 ประเทศที่ไม่มีพรรค: เลิกใช้กลุ่ม "เขตของนายกฯ / ปธน." แล้วแยก ส.ส. เดิมกับหน้าใหม่
FIX['nr-2025'] = d => {
  incumbents(d, 'ส.ส. ', { INC: 16, NEW: 3 });
  delete d.turnout;      // 95% ไม่มีในแหล่งที่อ้าง
  const o = v => ['OTH', 0, v, 'ผู้สมัครอิสระอื่นๆ (คะแนนอันดับ 1)', 'Other independents (1st-preference votes)'];
  people(d, 'Ubenide', [['INC', 3, 1075, 'ส.ส. เดิม 3 คน (David Adeang, Reagan Aliklik, Russ Kun)', '3 incumbents (David Adeang, Reagan Aliklik, Russ Kun)'], ['NEW', 1, 130, 'หน้าใหม่ 1 คน (Ranin Akua)', '1 newcomer (Ranin Akua)'], o(502)]);
  people(d, 'Boe', [['INC', 1, 419, 'ส.ส. เดิม 1 คน (Asterio Appi)', '1 incumbent (Asterio Appi)'], ['NEW', 1, 176, 'หน้าใหม่ 1 คน (Wanganeen Emiu)', '1 newcomer (Wanganeen Emiu)'], o(315)], ['INC', 'NEW']);
  people(d, 'Meneng', [['INC', 2, 864, 'ส.ส. เดิม 2 คน (Lionel Aingimea, Jesse Jeremiah)', '2 incumbents (Lionel Aingimea, Jesse Jeremiah)'], ['NEW', 1, 236, 'หน้าใหม่ 1 คน (Tawaki Kam)', '1 newcomer (Tawaki Kam)'], o(538)]);
};
FIX['fm-2023'] = d => {
  incumbents(d, 'วุฒิสมาชิก', { INC: 12, NEW: 2 });
  const o = v => ['OTH', 0, v, 'ผู้สมัครอิสระคู่แข่งรวมกัน', 'Other independent candidates combined'];
  people(d, 'Chuuk', [['INC', 6, 27670, 'วุฒิสมาชิกเดิม 6 คน (Wesley Simina, Florencio Singkoro Harper, Victor Gouland ฯลฯ)', '6 incumbents (Wesley Simina, Florencio Singkoro Harper, Victor Gouland, etc.)'], o(12474)]);
  people(d, 'Pohnpei', [['INC', 2, 6626, 'วุฒิสมาชิกเดิม 2 คน (Peter M. Christian, Esmond Moses)', '2 incumbents (Peter M. Christian, Esmond Moses)'], ['NEW', 2, 5185, 'หน้าใหม่ 2 คน (Quincy Lawrence, Merlynn Abello-Alfonso)', '2 newcomers (Quincy Lawrence, Merlynn Abello-Alfonso)'], o(13453)], ['INC', 'NEW']);
};
FIXC['tv-2024'] = plainNames;
FIX['tv-2024'] = d => {
  plainNames(d);
  incumbents(d, 'ส.ส. ', { INC: 10, NEW: 6 });
  const o = v => ['OTH', 0, v, 'ผู้สมัครอิสระคู่แข่งอื่นๆ ในเกาะ', 'Other independent candidates on the island'];
  const I = (v, who) => ['INC', 1, v, `ส.ส. เดิม (${who})`, `Incumbent (${who})`], N = (v, who) => ['NEW', 1, v, `หน้าใหม่ (${who})`, `Newcomer (${who})`];
  people(d, 'Niutao', [N(581, 'Feleti Teo'), I(499, 'Sa\'aga Talu Teafa'), o(172)], ['NEW', 'INC']);
  people(d, 'Nanumanga', [I(292, 'Monise Laafai'), N(265, 'Hamoa Holona'), o(418)], ['INC', 'NEW']);
  people(d, 'Nui', [I(352, 'Mackenzie Kiritome'), N(311, 'Iakoba Italeli'), o(291)], ['INC', 'NEW']);
  people(d, 'Funafuti', [N(351, 'Tuafafa Latasi'), I(348, 'Simon Kofe'), o(430)], ['NEW', 'INC']);
};
FIXC['to-2025'] = plainNames;
FIX['to-2025'] = d => {
  incumbents(d, 'ส.ส. ', { INC: 10, NEW: 6, BACK: 1 });
  d.partyMeta.BACK = { short: 'อดีต ส.ส. ที่กลับมา (อิสระ)', en: 'Returning former MP (Ind.)', color: '#F59E0B' };
  d.partyMeta.OTH = { short: 'ผู้สมัครที่ไม่ได้รับเลือก (อิสระ)', en: 'Unelected Independent Candidates', color: '#64748B' };
  setStand(d, { INC: { pct: 38.05, votes: 12227 }, NEW: { pct: 12.2, votes: 3920 }, BACK: { pct: 2.96, votes: 951 } });   // ตองกานับ % จากคะแนน
  const o = v => ['OTH', 0, v, 'ผู้สมัครที่ไม่ได้รับเลือกรวมกัน', 'Unelected candidates combined'];
  people(d, 'Tongatapu', [['INC', 7, 8847, 'ส.ส. เดิม 7 คน (ʻAisake Eke, Siaosi Sovaleni, Tēvita Fatafehi Puloka ฯลฯ)', '7 incumbents (ʻAisake Eke, Siaosi Sovaleni, Tēvita Fatafehi Puloka, etc.)'],
    ['NEW', 2, 1545, 'หน้าใหม่ 2 คน (Fane Fotu Fituafe, Viliami Sisifa)', '2 newcomers (Fane Fotu Fituafe, Viliami Sisifa)'], ['BACK', 1, 951, 'อดีต ส.ส. ที่กลับมา (Sēmisi Sika)', 'Returning former MP (Sēmisi Sika)'], o(9278)]);
  people(d, 'Vava\'u', [['INC', 2, 2201, 'ส.ส. เดิม 2 คน (Viliami Latu, Moʻale ʻOtunuku)', '2 incumbents (Viliami Latu, Moʻale ʻOtunuku)'], ['NEW', 1, 848, 'หน้าใหม่ (Alani Petelo Tangitau)', 'Newcomer (Alani Petelo Tangitau)'], o(2557)]);
  people(d, 'Ha\'apai', [['NEW', 2, 987, 'หน้าใหม่ 2 คน (Esafe Hema Latu, Saimone Vuki)', '2 newcomers (Esafe Hema Latu, Saimone Vuki)'], o(2137)]);
  people(d, '\'Eua', [['INC', 1, 1179, 'ส.ส. เดิม (Taniela Fusimalohi)', 'Incumbent (Taniela Fusimalohi)'], o(766)]);
  people(d, 'Niuas', [['NEW', 1, 540, 'หน้าใหม่ (Lataifaingataʻa Tangimana)', 'Newcomer (Lataifaingataʻa Tangimana)'], o(300)]);
  text(d, 'noteTh', ['รวมถึงนายกฯ ไอซาเก เอเก ที่ทำคะแนนสูงสุด', 'รวมถึงไอซาเก เอเก (นายกฯ ในวันเลือกตั้ง) ที่ทำคะแนนสูงสุด'],
    ['ส่วนอีก 6 ที่นั่งตกเป็นของผู้สมัครหน้าใหม่', 'ที่เหลือเป็นหน้าใหม่ 6 ที่นั่ง และอดีต ส.ส. ที่กลับมา 1 ที่นั่ง (Sēmisi Sika · โตงาตาปู 2)']);
  text(d, 'noteEn', ['led by PM ʻAisake Eke’s', 'led by then-PM ʻAisake Eke’s'], ['Fane Fotu Fituafe (Tongatapu 6).', 'Fane Fotu Fituafe (Tongatapu 6), and one returning former MP, Sēmisi Sika (Tongatapu 2).']);
  append(d, 'noteTh', ' · 15 ธ.ค. 2025 สภาเลือก Lord Fakafānua เป็นนายกฯ (16 ต่อ 10) · เลือกตั้งซ่อม 8 ต.ค. 2026: Alvin Sika ชนะโตงาตาปู 2 (40%) และ ʻAminiasi Tangimana ชนะนิวอา 17 (55%)');
  append(d, 'noteEn', ' On 15 December 2025 the Assembly elected Lord Fakafānua as PM (16–10). By-elections on 8 October 2026 were won by Alvin Sika (Tongatapu 2, 40%) and ʻAminiasi Tangimana (Niua 17, 55%).');
};

// โกตดิวัวร์: 6 เขตเลือกตั้งเคยไปอยู่ผิดพื้นที่ (เป็นของซ็องซ็อง) · แผนที่นับ "เขต" ส่วนแถวทั้งประเทศนับที่นั่ง
FIX['ci-2025'] = d => {
  d.seatUnitTh = 'เขต';
  d.seatUnitEn = 'constituencies';
  const n = x => x.toLocaleString('en-US');
  const t = {   // [เขตเดิม, คะแนนเดิม, เขต, คะแนน, { พรรค: [เขตที่ชนะ, คะแนน] }]
    'CI-ZZ': [9, 99336, 15, 173554, { RHDP: [11, 94199], PDCI: [2, 15583], IND: [1, 58241], OTH: [1, 5362], FPI: [0, 169] }],
    'CI-GD': [19, 208055, 14, 147580, { RHDP: [11, 74486], IND: [2, 46363], PDCI: [1, 22428], OTH: [0, 4029], FPI: [0, 274] }],
    'CI-WR': [17, 186908, 16, 173165, { RHDP: [12, 99393], IND: [4, 72231], PDCI: [0, 1298], OTH: [0, 243] }]
  };
  for (const id in t) {
    const r = reg(d, id), [s0, v0, s, v, o] = t[id];
    r.seats = s;
    r.totalVotes = v;
    r.mix = Object.fromEntries(Object.entries(o).filter(([, x]) => x[0]).map(([c, x]) => [c, x[0]]));
    r.candidates = Object.entries(o).map(([code, x]) => ({ code, name: d.partyMeta[code].name, nameEn: d.partyMeta[code].nameEn, votes: x[1], pct: rd(x[1] / v * 100, 2), seats: x[0] }));
    r.marginPct = rd(r.candidates[0].pct - r.candidates[1].pct, 2);
    text(r, 'noteTh', [`รวมผลจาก ${s0} เขตเลือกตั้ง`, `รวมผลจาก ${s} เขตเลือกตั้ง`], [`ผู้สมัคร ${n(v0)} เสียง`, `ผู้สมัคร ${n(v)} เสียง`]);
    text(r, 'noteEn', [`Aggregates ${s0} constituencies`, `Aggregates ${s} constituencies`], [`(${n(v0)} candidate votes`, `(${n(v)} candidate votes`]);
  }
  append(reg(d, 'CI-WR'), 'noteTh', ' · จำนวนเขตรวมผลเลือกตั้งซ่อม Dualla–Massala 21 ก.พ. 2026 ที่ผู้สมัครอิสระชนะแล้ว');
  append(reg(d, 'CI-WR'), 'noteEn', ' · Wins include the Dualla–Massala by-election of 21 February 2026, taken by an independent');
  delete reg(d, 'CI-LC').marginPct;      // PDCI ชนะมากเขตกว่า แต่คะแนนรวมน้อยกว่า RHDP
  setStand(d, { PDCI: { total: 32 }, IND: { total: 24 } });
  text(d, 'noteTh', ['PDCI-RDA ได้ 31 ที่นั่ง', 'PDCI-RDA ได้ 32 ที่นั่ง'], ['อิสระ 23, FPI 1, อื่นๆ 2 (และรอเลือกตั้งซ่อม 2 ที่นั่ง)', 'อิสระ 24, FPI 1, อื่นๆ 2 (รวมผลเลือกตั้งซ่อม 2 ที่นั่งเมื่อ 21 ก.พ. 2026)']);
  text(d, 'noteEn', ['PDCI-RDA (31 seats)', 'PDCI-RDA (32 seats)'], ['alongside 23 Independents, 1 FPI, 2 others, and 2 pending.', 'alongside 24 Independents, 1 FPI and 2 others (including two by-elections held on 21 February 2026).']);
};

// เวเนซุเอลา: ใบนับคะแนนชุด 85.18% (V3) ตรงตามที่หัวข้อเขียน
FIX['ve-2024'] = d => {
  const t = {   // [PUD, PSUV, OTH, รวม]
    'Anzoátegui': [421537, 195115, 16999, 633651], 'Aragua': [493514, 214589, 23708, 731811], 'Barinas': [282766, 90431, 6564, 379761],
    'Bolívar': [350254, 129877, 12645, 492776], 'Carabobo': [477575, 179220, 19684, 676479], 'Cojedes': [109639, 60565, 4309, 174513],
    'Delta Amacuro': [31416, 27828, 1454, 60698], 'Distrito Capital': [522524, 263824, 28442, 814790], 'Falcón': [304683, 115830, 9984, 430497],
    'Guárico': [221386, 116718, 7560, 345664], 'La Guaira': [101245, 60049, 5126, 166420], 'Lara': [500608, 217897, 18603, 737108],
    'Mérida': [308891, 85583, 6876, 401350], 'Miranda': [686562, 328637, 32246, 1047445], 'Nueva Esparta': [152796, 71246, 6071, 230113],
    'Portuguesa': [282251, 148425, 10327, 441003], 'Sucre': [220750, 210228, 10411, 441389], 'Trujillo': [222229, 119727, 5645, 347601],
    'Yaracuy': [183648, 111866, 7792, 303306], 'Zulia': [806777, 340241, 17303, 1164321]
  };
  for (const id in t) votes(d, id, { PUD: t[id][0], PSUV: t[id][1], OTH: t[id][2] }, t[id][3], 2);
  setStand(d, { PUD: { pct: 67.05, votes: 7443584 }, PSUV: { pct: 30.49, votes: 3385155 }, OTH: { pct: 2.46, votes: 273063 } });
  d.totalVotes = 11101802;
  d.turnout = 60;
  text(d, 'noteTh', ['67.08% (7.30 ล้านเสียง)', '67.05% (7.44 ล้านเสียง)'], ['30.46% (3.32 ล้านเสียง)', '30.49% (3.39 ล้านเสียง)']);
  text(d, 'noteEn', ['67.08% (7.30M)', '67.05% (7.44M)'], ['30.46% (3.32M)', '30.49% (3.39M)']);
};

FIX['sm-2024'] = d => {
  setStand(d, { DEL: { votes: 7543 }, LPSD: { votes: 5142 }, DEMOS: { votes: 852 } });
  d.totalVotes = 18177;
  d.standings.forEach(s => { s.pct = rd(s.votes / d.totalVotes * 100, 2); });
  d.turnout = 50.73;
  for (const k of ['noteTh', 'noteEn']) text(d, k, ['18,195', '18,177']);
};

// เลโซโท: แถวทั้งประเทศขาดไป 7 พรรค (14 ที่นั่ง)
FIX['ls-2022'] = d => {
  const add = [   // [รหัส, ที่นั่ง, คะแนน, ชื่ออังกฤษ, สี]
    ['BAP', 6, 29285, 'Basotho Action Party (BAP)', '#0EA5E9'], ['LCD', 3, 12326, 'Lesotho Congress for Democracy (LCD)', '#15803D'],
    ['BNP', 1, 7367, 'Basotho National Party (BNP)', '#1E3A8A'], ['PFD', 1, 4655, 'Popular Front for Democracy (PFD)', '#65A30D'],
    ['MPS', 1, 4485, 'Mpulule Political Summit (MPS)', '#A16207'], ['BCM', 1, 4117, 'Basotho Covenant Movement (BCM)', '#DB2777'], ['HOPE', 1, 3717, 'HOPE', '#14B8A6']
  ];
  for (const [code, total, v, en, color] of add) {
    d.partyMeta[code] = { name: en, nameEn: en, short: code, en, color };
    if (!d.standings.some(s => s.code === code)) d.standings.push({ code, total, votes: v });
  }
  d.totalVotes = 518054;
  d.turnout = 37.8;
  d.standings.forEach(s => { s.pct = rd(s.votes / d.totalVotes * 100, 2); });
  d.standings.sort((a, b) => b.total - a.total || b.votes - a.votes);
};

// คีร์กีซสถาน: กกต. รับรองผู้ชนะเขต 13 แล้ว (13 ก.พ. 2026)
FIX['kg-2025'] = d => {
  delete d.partyMeta.VAC;
  d.standings = d.standings.filter(s => s.code !== 'VAC');
  setStand(d, { IND: { total: 87 } });
  const r = reg(d, 'JAL');
  r.mix = [{ code: 'IND', seats: 15 }];
  text(r.candidates[0], 'name', ['· 12 ที่นั่ง', '· 15 ที่นั่ง']);
  r.noteTh = 'คะแนนไม่รวมเขต 13 (3 ที่นั่ง) ที่ กกต. เพิ่งรับรองผลเมื่อ 13 ก.พ. 2026';
  r.noteEn = 'Votes exclude District 13 (3 seats), whose result was certified later, on 13 February 2026';
  text(d, 'noteTh', ['ผู้สมัครอิสระกวาด 84 จาก 90', 'ผู้สมัครอิสระกวาด 87 จาก 90'],
    ['ถูก กกต. สั่งยกเลิกผล (ว่าง 3 ที่นั่งรอเลือกตั้งซ่อม)', 'ที่ กกต. เคยสั่งยกเลิกผล ได้รับการรับรองผู้ชนะอิสระ 3 คนเมื่อ 13 ก.พ. 2026 (คะแนนรวมยังไม่มีเขตนี้)']);
  text(d, 'noteEn', ['independents won 84 of 90 seats, Yntymak won 3', 'independents won 87 of 90 seats and Yntymak won 3'],
    ['Issyk-Kul/Naryn), and 3 seats in Jalal-Abad District 13 were annulled pending a repeat vote.', 'Issyk-Kul/Naryn). Jalal-Abad District 13, first annulled, was certified for three independents on 13 February 2026 (its votes are not in the totals).']);
};

// รวันดา: ผลสุดท้ายรายจังหวัดอยู่ใน PDF ที่โปรแกรมเปิดไม่ได้ → บอกไว้ว่าเป็นยอดระหว่างนับ
FIX['rw-2024'] = d => {
  append(d, 'noteTh', ' · % รายจังหวัดเป็นยอดระหว่างนับของวันที่ 15–16 ก.ค. 2024 ส่วนยอดทั้งประเทศเป็นผลสุดท้าย');
  append(d, 'noteEn', ' Provincial percentages are partial counts from 15–16 July 2024; the national figures are final.');
};

FIX['jo-2024'] = d => {
  text(d, 'noteTh', ['คว้าคะแนนสูงสุดอันดับ 1 ในเขตหลักอย่างอัมมาน ซาร์กา อิร์บิด และอากาบา', 'คว้าคะแนนอันดับ 1 ในอัมมานเขต 1 และ 2 กับอากาบา']);
  text(d, 'noteEn', ['topping key urban districts in Amman, Zarqa, Irbid & Aqaba', 'topping Amman 1, Amman 2 and Aqaba']);
  for (const id of ['Amman', 'Aqaba']) {      // การ์ดใบแรกคือผู้ชนะ · LOC คือบัญชีท้องถิ่นหลายบัญชีรวมกัน จึงเทียบส่วนต่างไม่ได้
    reg(d, id).candidates.sort((a, b) => (b.code === 'IAF') - (a.code === 'IAF'));
    delete reg(d, id).marginPct;
  }
};
FIX['mh-2023'] = d => { d.turnout = 33; };
FIX['tg-2024'] = d => {
  d.turnout = 61.76;
  text(d, 'noteTh', ['ผู้มาใช้สิทธิ 61%', 'ผู้มาใช้สิทธิ 61.76%']);
  text(d, 'noteEn', [' 61% turnout', ' 61.76% turnout']);
};
// ชื่อในการ์ดเขตใช้ร่วมกันทั้งหน้าไทยและอังกฤษ: "… (Partido Liberal Reformista (PLR) · พันธมิตร PRM)" → "… (PLR)"
const allyName = s => s.replace(/ \([^()]*\((\w+)\) · พันธมิตร PRM\)$/, ' ($1)');
FIXC['do-2024'] = c => { for (const x of Object.values(c.d)) for (const r of x.c) r[0] = allyName(r[0]); };
FIX['do-2024'] = d => {
  for (const x of d.districts || []) x.winner = allyName(x.winner);
  setStand(d, { PRM: { pct: 45.54 }, PRMA: { pct: 3.06, votes: 126249 }, FP: { pct: 19.35 } });
  d.totalVotes = 4120028;
  d.turnout = 52.27;
  delete reg(d, 'Monte Plata').marginPct;      // การ์ดที่ 2 คือคู่แข่งทุกคนรวมกัน
  for (const r of Object.values(d.regionStats)) for (const c of r.candidates) if (/พันธมิตร PRM\)$/.test(c.name)) c.nameEn = c.name.replace('พันธมิตร PRM', 'PRM ally');
};
FIX['pw-2024'] = d => {
  text(d, 'noteTh', ['(42.3%)', '(42.1%)']);
  d.turnout = 58.1;
};
// คิริบาส: 3 ที่นั่งของหมู่เกาะฟีนิกซ์คือ 3 ที่นั่งเดียวกับคิริติมาติ นับอยู่ในหมู่เกาะไลน์แล้ว
FIX['ki-2024'] = d => {
  const r = reg(d, 'PHO');
  delete r.seats;
  r.mix = [];
  r.candidates = [{ code: 'EL', name: 'เลือกรวมกับเขตคิริติมาติ', nameEn: 'Votes with the Kiritimati constituency' }];
};

// อาร์เมเนีย: % ตามไฟล์ทางการ · OTH คิดจากคะแนนด้วยตัวหารเดียวกัน
FIX['am-2026'] = d => {
  const P = ['CC', 'SA', 'AA', 'WOU', 'BHK'];
  const t = {
    EVN: [41.35, 24.62, 12.72, 2.87, 2.1], AG: [58.81, 19.63, 9.04, 1.05, 4.47], AR: [55.73, 19.29, 8.77, 1.23, 6.5], AV: [55.64, 23.09, 9.04, 1.36, 3.27],
    GR: [56.52, 19.28, 9.23, 2.74, 5.95], LO: [49.31, 33.33, 4.97, 1.55, 3.16], KT: [47.54, 21.6, 11.1, 1.84, 8.75], SH: [56.15, 23.45, 7.19, 1.28, 3.82],
    SU: [50.19, 20.19, 10.18, 7, 2.84], VD: [59.68, 19.47, 7.58, 1.18, 4.39], TV: [59.73, 20.73, 7.07, 2.19, 3.42]
  };
  for (const id in t) {
    const r = reg(d, id), o = Object.fromEntries(P.map((p, i) => [p, t[id][i]]));
    o.OTH = rd(cand(r, 'OTH').votes * o.CC / cand(r, 'CC').votes, 2);
    pct(d, id, o, 2);
  }
};

FIX['bi-2025'] = d => { d.totalVotes = 5859238; d.turnout = 98.88; };
FIX['km-2025'] = d => {
  const r = reg(d, 'KM-G');
  cand(r, 'OTH').votes = 5720;
  r.totalVotes = 87293;
  r.candidates.forEach(c => { c.pct = rd(c.votes / r.totalVotes * 100, 2); });
  r.marginPct = rd(r.candidates[0].pct - r.candidates[1].pct, 2);
  stand(d, 'OTH').votes = 5720;
  d.totalVotes = 164163;
  d.standings.forEach(s => { s.pct = rd(s.votes / d.totalVotes * 100, 2); });
  for (const k of ['noteTh', 'noteEn']) text(d, k, ['69.61%', '69.60%']);
};
FIX['sl-2023'] = d => {
  d.sourceUrl = 'https://ec.gov.sl/wp-content/uploads/2023/08/2023-Presidential-election-result.pdf';
  append(d, 'noteTh', ' · % รายภูมิภาคคิดเฉพาะคะแนนของ SLPP กับ APC');
  append(d, 'noteEn', ' Regional percentages count only SLPP and APC votes.');
};
FIX['mk-2024'] = d => {
  d.partyMeta.OTH = { short: 'พรรคอื่นๆ', en: 'Other Parties', color: '#64748B' };
  if (!d.standings.some(s => s.code === 'OTH')) d.standings.push({ code: 'OTH' });
  setStand(d, { OTH: { total: 0, pct: 1.9, votes: 18630 } });
};
// อิเควทอเรียลกินี: หน้าที่อ้างไม่มีคะแนนของสภา ตัวเลขนี้คือคะแนน ปธน. (คิดจากบัตรดี 418,449 ใบ)
FIX['gq-2022'] = d => {
  setStand(d, { PDGE: { pct: 97, votes: 405910 }, CPDS: { pct: 2.31, votes: 9684 }, PCSD: { pct: 0.68, votes: 2855 } });
  text(d, 'noteTh', ['ด้วย 94.92% เหนือ CPDS (2.3%) และ PCSD (1.4%)', 'ด้วย 97.00% เหนือ CPDS (2.31%) และ PCSD (0.68%) · % ในแถวทั้งประเทศคือคะแนน ปธน. ไม่ใช่คะแนนสภา']);
  text(d, 'noteEn', ['won a 6th presidential term with 94.92%.', 'won a 6th presidential term with 97.00% (the national percentages shown are presidential votes, not Chamber votes).']);
};
FIX['ni-2021'] = d => {
  text(d, 'noteTh', ['ครอง 75/92 ที่นั่ง', 'ครอง 75/91 ที่นั่ง']);
  text(d, 'noteEn', ['75/92 Assembly seats', '75/91 Assembly seats']);
  text(d, 'systemTh', ['สภาแห่งชาติ 92 ที่นั่ง', 'สภาแห่งชาติ 91 ที่นั่ง']);
  text(d, 'systemEn', ['concurrent 92-seat', 'concurrent 91-seat']);
  text(reg(d, 'NI-NAT'), 'noteTh', ['สภาแห่งชาติ 92 ที่นั่ง:', 'สภาแห่งชาติ 91 ที่นั่ง (เลือกตั้ง 90 + ที่นั่งพิเศษ 1):']);
  text(reg(d, 'NI-NAT'), 'noteEn', ['concurrent 92-seat National Assembly:', 'concurrent 91-seat National Assembly (90 elected + 1 special):']);
};

// ── ชุดเก่าของประเทศที่มีผลปี 2026 แล้ว (เก็บเป็นปีย้อนหลัง)

// เอธิโอเปีย: เขต Meseqanna Mareqo 2 เคยอ่านเลื่อนไปหนึ่งช่อง จึงนับเป็นของ Ezema และไปอยู่ในเบนิชังกุล ที่จริง PP ชนะ และอยู่ภาคใต้
FIX['et-2021'] = d => {
  const t = {   // [{ที่นั่ง}, {คะแนน}]
    'Benishangul-Gumuz': [{ PP: 7, ECSJ: 1, OTH: 1 }, { PP: 127761, ECSJ: 30733, OTH: 42950, NMA: 1396 }],
    'SNNPR': [{ PP: 116, ECSJ: 4, GPDP: 2, OTH: 1 }, { PP: 5607331, ECSJ: 416916, OTH: 330795, GPDP: 111078, NMA: 7467 }]
  };
  for (const id in t) {
    const r = reg(d, id), [s, v] = t[id], sum = o => Object.values(o).reduce((a, b) => a + b, 0);
    Object.assign(r, { seats: sum(s), totalVotes: sum(v), mix: Object.entries(s).map(([code, x]) => ({ code, seats: x })) });
    r.candidates = Object.entries(v).sort((a, b) => b[1] - a[1]).map(([code, x]) => ({ code, name: d.partyMeta[code].short + (s[code] ? ` · ${s[code]} ที่นั่ง` : ''), votes: x, pct: rd(x / r.totalVotes * 100, 2) }));
    r.marginPct = rd(r.candidates[0].pct - r.candidates[1].pct, 2);
  }
  setStand(d, { PP: { total: 464 }, ECSJ: { total: 5 } });
  const all = {};
  for (const r of Object.values(d.regionStats)) for (const c of r.candidates) all[c.code] = (all[c.code] || 0) + (c.votes || 0);
  d.totalVotes = Object.values(all).reduce((a, b) => a + b, 0);
  d.standings.forEach(s => { s.pct = rd(all[s.code] / d.totalVotes * 100, 2); });
  text(d, 'noteTh', ['ชนะถล่มทลายกว่า 457 จาก 474 เขตที่จัดเลือกตั้ง', 'ชนะถล่มทลาย 464 จาก 482 เขตที่จัดเลือกตั้ง รวมรอบเสริมปี 2024'], ['Ezema 4 ที่นั่ง', 'Ezema 5 ที่นั่ง']);
  text(d, 'noteEn', ['a landslide majority of 457+ of 474 polled constituencies', 'a landslide 464 of the 482 polled constituencies, including the 2024 deferred round'], ['Ezema 4,', 'Ezema 5,']);
};

// ยูกันดา: ส.ส. พื้นที่มี 499 คน (353 เขต + ผู้แทนสตรี 146) ที่เหลือ 30 เป็นกลุ่มพิเศษ
// ยูกันดา 2021: เขตลีราอีสต์ (จิมมี อาเกนา · UPC) กับลีราเวสต์ (อิสระ) อยู่ภาคเหนือ แต่ตารางต้นทางในวิกิพีเดียลงเมืองผิดเป็นจินจา จึงเคยนับอยู่ภาคตะวันออก
const UG21 = { 'UG-E': { NRM: 89, IND: 39, FDC: 9, NUP: 3, OTH: 1 }, 'UG-N': { NRM: 86, IND: 14, FDC: 12, UPC: 10, DP: 1, OTH: 1 } };
FIX['ug-2021'] = d => {
  text(d, 'dateTh', ['500 ส.ส.', '499 ส.ส.']);
  text(d, 'dateEn', ['500 Territorial', '499 Territorial']);
  text(d, 'systemTh', ['อำเภอ 500 ที่นั่ง', 'อำเภอ 499 ที่นั่ง'], ['+ 29 ที่นั่งกลุ่มพิเศษ', '+ 30 ที่นั่งกลุ่มพิเศษ']);
  text(d, 'systemEn', ['500 directly elected', '499 directly elected'], ['+ 29 national', '+ 30 national']);
  for (const r of Object.values(d.regionStats)) {
    if (r.noteTh.includes('29 ที่นั่งกลุ่มพิเศษ')) r.noteTh = r.noteTh.replace('29 ที่นั่งกลุ่มพิเศษ', '30 ที่นั่งกลุ่มพิเศษ');
    if (r.noteEn.includes('29 national')) r.noteEn = r.noteEn.replace('29 national', '30 national');
  }
  for (const [id, mix] of Object.entries(UG21)) {
    const r = reg(d, id), n = Object.values(mix).reduce((a, b) => a + b), old = { 'UG-E': 143, 'UG-N': 122 }[id];
    Object.assign(r, { seats: n, mix });
    r.candidates = Object.keys(mix).map(c => Object.assign(cand(r, c) || fail(`${id} ไม่มี ${c}`), { seats: mix[c], pct: rd(mix[c] / n * 100, 2) }));
    r.marginPct = rd(r.candidates[0].pct - r.candidates[1].pct, 2);
    text(r, 'noteTh', [`รวม ${old} ที่นั่ง`, `รวม ${n} ที่นั่ง`]);
    text(r, 'noteEn', [`(${old} seats;`, `(${n} seats;`]);
    for (const x of (d.districts || []).filter(x => x.region === id)) Object.assign(x, { name: x.name.replace(`(${old})`, `(${n})`), pct: r.candidates[0].pct, runnerPct: r.candidates[1].pct });
  }
};
// การ์ดเขตของยูกันดา 2021 (คอลัมน์คะแนนในไฟล์นี้ = สัดส่วนที่นั่ง % × 100)
FIXC['ug-2021'] = c => {
  for (const [id, mix] of Object.entries(UG21)) {
    const x = c.d[id + '|1'], n = Object.values(mix).reduce((a, b) => a + b), old = { 'UG-E': 143, 'UG-N': 122 }[id];
    x.c = Object.entries(mix).map(([code, s]) => {
      const row = x.c.find(r => r[2] === code) || fail(`${id} ไม่มี ${code}`);
      return [row[0].replace(/ \(\d+ seats?\)$/, ` (${s} seat${s > 1 ? 's' : ''})`), '', code, Math.round(s / n * 10000), 0, 0];
    });
    x.v = x.c.reduce((a, r) => a + r[3], 0);
    const list = Object.entries(mix).map(([k, v]) => `${k} ${v}`).join(' · ');
    x.n = x.n.map(s => s.replace(new RegExp(`\\((${old}|${n}) (ที่นั่ง|seats) · [^)]*\\)`), (_, __, u) => `(${n} ${u} · ${list})`));
  }
};
FIX['bj-2023'] = d => { d.totalVotes = 2477908; };

// บอสเนีย: แถวทั้งประเทศมีแค่ 34 จาก 42 ที่นั่ง · คะแนน NS เคยรวมพรรคแรงงาน และ DEMOS เคยรวม HDZ ใน RS เพราะชื่ออังกฤษซ้อนกัน
FIX['ba-2022'] = d => {
  votes(d, 'FBiH', { NS: 49481, OTH: 178865 }, 967023, 2);
  votes(d, 'RS', { DEM: 30591, OTH: 86483 }, 620976, 2);
  for (const id of ['FBiH', 'RS']) reg(d, id).candidates.sort((a, b) => (a.code === 'OTH') - (b.code === 'OTH') || b.votes - a.votes);
  reg(d, 'FBiH').marginPct = rd(cand(reg(d, 'FBiH'), 'SDA').pct - cand(reg(d, 'FBiH'), 'HDZ').pct, 2);
  reg(d, 'RS').marginPct = rd(cand(reg(d, 'RS'), 'SNSD').pct - cand(reg(d, 'RS'), 'SDS').pct, 2);
  const t = { SDA: [9, 273545], SNSD: [6, 259521], SDP: [5, 129499], HDZ: [4, 139018], DF: [3, 101713], NIP: [3, 79555], SDS: [2, 112250], PDP: [2, 73489], NS: [2, 49481], NES: [2, 47157], ZPR: [1, 32982], DEM: [1, 30591], OTH: [2, 0] };
  t.OTH[1] = d.totalVotes - Object.values(t).reduce((s, x) => s + x[1], 0);
  d.standings = Object.entries(t).map(([code, [total, v]]) => ({ code, total, pct: rd(v / d.totalVotes * 100, 2), votes: v }));
  d.turnout = 51.45;
};

FIX['st-2022'] = d => {
  d.totalVotes = 77252;
  d.turnout = 65.36;
  d.standings.forEach(s => { s.pct = rd(s.votes / d.totalVotes * 100, 2); });
  for (const k of ['noteTh', 'noteEn']) text(d, k, ['46.81%', '46.88%']);
};

/* ───────── อ่าน → แก้ → เขียนกลับรูปแบบเดิม ───────── */
function apply(name, tag, fix) {
  const file = path.join(DATA, name + '.js'), raw = fs.readFileSync(file, 'utf8');
  const a = raw.indexOf(tag) + tag.length, b = raw.lastIndexOf('};') + 1;
  if (a < tag.length || b <= a) fail('อ่านไฟล์ไม่ออก: ' + file);
  const d = new Function('return ' + raw.slice(a, b))(), old = JSON.stringify(d);   // ไฟล์ -cand บางชุดเป็นอ็อบเจกต์ JS ไม่ใช่ JSON ล้วน
  try { fix(d); } catch (e) { e.message = `fix-data ${name}: ${e.message}`; throw e; }
  const now = JSON.stringify(d), same = now === old;
  if (!same) fs.writeFileSync(file, raw.slice(0, a) + (d.d && raw.slice(a, b) !== old ? perLine(d) : now) + raw.slice(b));
  console.log(`fix-data ${name}: ${same ? 'ตรงอยู่แล้ว' : 'แก้แล้ว'}`);
}
// ไฟล์ -cand ที่เดิมเขียนเขตละบรรทัด ให้คงแบบเดิมไว้
function perLine({ d, ...head }) {
  const rows = o => Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n');
  return '{' + rows(head) + ',\n"d":{\n' + rows(d) + '\n}}';
}
function run(ids) {
  for (const id of ids && ids.length ? ids : Object.keys(FIX)) {
    apply(id, `window.EWORLD_DATA['${id}']=`, FIX[id] || fail('ไม่มีค่าที่ต้องแก้: ' + id));
    if (FIXC[id] && fs.existsSync(path.join(DATA, id + '-cand.js'))) apply(id + '-cand', `window.EWORLD_CAND['${id}']=`, FIXC[id]);
  }
}
module.exports = { run };
if (require.main === module) run(process.argv.slice(2));
