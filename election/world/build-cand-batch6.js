/* election/world/build-cand-batch6.js — สร้าง districts + *-cand.js ให้ Batch 6 (ยุโรปเขตหลายเบอร์):
   1) กรีซ (gr-2023 · 59 เขต ใน 13 แคว้น)
   2) เอสโตเนีย (ee-2023 · 12 เขต ใน 15 เทศมณฑล)
   3) ไอซ์แลนด์ (is-2024 · 6 เขต ใน 8 ภูมิภาค)
   4) ลักเซมเบิร์ก (lu-2023 · 4 เขต)
   ใช้: node build-cand-batch6.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch6.js <dir>'); process.exit(1); }

const b5 = JSON.parse(fs.readFileSync(path.join(dir, 'b5-eu-wiki.json'), 'utf8'));
const b6 = JSON.parse(fs.readFileSync(path.join(dir, 'b6-eu-wiki.json'), 'utf8'));

const cleanCell = s => {
  let t = String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .trim();
  const bar = t.indexOf('|');
  if (bar >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort)/i.test(t.slice(0, bar).trim())) {
    t = t.slice(bar + 1);
  }
  return t
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
};

const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parseFloatSafe = s => +(String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/) || [0])[0];
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch6.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) GREECE (gr-2023) — 13 Regions · 59 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/gr-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['gr-2023'];
  const GR_REG = {
    'Athens A': 'ATT', 'Athens B1 – North Athens': 'ATT', 'Athens B2 – West Athens': 'ATT', 'Athens B3 – South Athens': 'ATT',
    'East Attica': 'ATT', 'West Attica': 'ATT', 'Piraeus A': 'ATT', 'Piraeus B': 'ATT',
    'Boeotia': 'CGR', 'Euboea': 'CGR', 'Evrytania': 'CGR', 'Phocis': 'CGR', 'Phthiotis': 'CGR',
    'Chalkidiki': 'CMK', 'Imathia': 'CMK', 'Kilkis': 'CMK', 'Pella': 'CMK', 'Pieria': 'CMK', 'Serres': 'CMK', 'Thessaloniki A': 'CMK', 'Thessaloniki B': 'CMK',
    'Chania': 'CRE', 'Heraklion': 'CRE', 'Lasithi': 'CRE', 'Rethymno': 'CRE',
    'Drama': 'EMT', 'Evros': 'EMT', 'Kavala': 'EMT', 'Rhodope': 'EMT', 'Xanthi': 'EMT',
    'Arta': 'EPI', 'Ioannina': 'EPI', 'Preveza': 'EPI', 'Thesprotia': 'EPI',
    'Cephalonia': 'ION', 'Corfu': 'ION', 'Lefkada': 'ION', 'Zakynthos': 'ION',
    'Chios': 'NAE', 'Lesbos': 'NAE', 'Samos': 'NAE',
    'Argolis': 'PEL', 'Arcadia': 'PEL', 'Corinthia': 'PEL', 'Laconia': 'PEL', 'Messenia': 'PEL',
    'Cyclades': 'SAE', 'Dodecanese': 'SAE',
    'Karditsa': 'THE', 'Larissa': 'THE', 'Magnesia': 'THE', 'Trikala': 'THE',
    'Achaea': 'WGR', 'Aetolia-Acarnania': 'WGR', 'Elis': 'WGR',
    'Florina': 'WMK', 'Grevena': 'WMK', 'Kastoria': 'WMK', 'Kozani': 'WMK'
  };
  const GR_COLS = ['ND', 'SYRIZA', 'PASOK', 'KKE', 'SPAR', 'EL', 'NIKI', 'PE', 'MERA'];
  const parties = {
    ND: { s: 'ND', color: '#1D4ED8' }, SYRIZA: { s: 'SYRIZA', color: '#EC4899' },
    PASOK: { s: 'PASOK', color: '#16A34A' }, KKE: { s: 'KKE', color: '#DC2626' },
    SPAR: { s: 'Spartans', color: '#B45309' }, EL: { s: 'EL', color: '#0EA5E9' },
    NIKI: { s: 'Victory', color: '#78716C' }, PE: { s: 'PE', color: '#9333EA' },
    MERA: { s: 'MeRA25', color: '#E11D48' }
  };
  const GR_FULL = {
    ND: 'New Democracy (ND)', SYRIZA: 'SYRIZA', PASOK: 'PASOK–KINAL', KKE: 'Communist Party (KKE)',
    SPAR: 'Spartans', EL: 'Greek Solution (EL)', NIKI: 'Victory (Niki)', PE: 'Course of Freedom (PE)', MERA: 'MeRA25'
  };

  const wiki = b5.gr.text;
  const gi = wiki.indexOf('=== By constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', gi), wiki.indexOf('\n|}', gi));
  const rawDivs = [];
  for (const row of tbl.split(/\n\|-/)) {
    const ln = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join('||');
    const cs = ln.replace(/^\|/, '').split('||');
    if (cs.length < 17) continue;
    const cname = cleanCell(cs[0]);
    const region = GR_REG[cname];
    if (!region) continue;
    const cands = [];
    for (let i = 0; i < GR_COLS.length; i++) {
      const code = GR_COLS[i];
      const pct = parseFloatSafe(cleanCell(cs[1 + i * 2]));
      if (pct > 0) cands.push({ code, name: GR_FULL[code], pct, vScaled: Math.round(pct * 100) });
    }
    cands.sort((a, b) => b.pct - a.pct);
    rawDivs.push({ region, name: cname, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const w = div.cands[0], ru = div.cands[1];
    const basis = 10000;
    candD[div.region + '|' + n] = {
      e: 0, t: 0, v: basis,
      u: 'https://en.wikipedia.org/wiki/June_2023_Greek_parliamentary_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: ['ผลคะแนนสัดส่วน (%) รายเขตเลือกตั้ง (คอลัมน์คะแนนแสดงค่า % × 100)', 'Constituency vote shares (%) — votes column shows % × 100 basis points.']
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, pct: w.pct,
      runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct
    };
  });
  console.log(`GR-2023: ${data.districts.length}/59 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 59) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('gr', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/June_2023_Greek_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต กรีซ (กระทรวงมหาดไทยกรีซ / วิกิพีเดีย)', srcEn: 'constituency results (Greek Interior Ministry / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภากรีซ มิ.ย. 2023 (13 แคว้น · 59 เขต · 300 ที่นั่ง)', 'คะแนนพรรครายเขต กรีซ 2023 (59 เขต)');
}

/* 2) ESTONIA (ee-2023) — 15 Counties · 12 Riigikogu Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/ee-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['ee-2023'];
  const EE_DIST = {
    1: ['Harju', 'No. 1 · Tallinn (Haabersti, Põhja-Tallinn, Kristiine)'],
    2: ['Harju', 'No. 2 · Tallinn (Kesklinn, Lasnamäe, Pirita)'],
    3: ['Harju', 'No. 3 · Tallinn (Mustamäe, Nõmme)'],
    4: ['Harju', 'No. 4 · Harju & Rapla'],
    5: ['Saare', 'No. 5 · Hiiu, Lääne & Saare'],
    6: ['Lääne-Viru', 'No. 6 · Lääne-Viru'],
    7: ['Ida-Viru', 'No. 7 · Ida-Viru'],
    8: ['Viljandi', 'No. 8 · Järva & Viljandi'],
    9: ['Jõgeva', 'No. 9 · Jõgeva & Tartu County'],
    10: ['Tartu', 'No. 10 · Tartu City'],
    11: ['Võru', 'No. 11 · Võru, Valga & Põlva'],
    12: ['Pärnu', 'No. 12 · Pärnu']
  };
  const EE_COLS = ['REF', 'KESK', 'EKRE', 'ISA', 'SDE', 'E200', 'EER', 'PAR', 'EUVP', 'IND'];
  const EE_META_MAP = { REF: 'REF', KESK: 'KESK', EKRE: 'EKRE', ISA: 'ISA', SDE: 'SDE', E200: 'E200' };
  const parties = {
    REF: { s: 'Reform', color: '#EAB308' }, KESK: { s: 'Centre', color: '#16A34A' },
    EKRE: { s: 'EKRE', color: '#1E3A8A' }, ISA: { s: 'Isamaa', color: '#0284C7' },
    SDE: { s: 'SDE', color: '#DC2626' }, E200: { s: 'Estonia 200', color: '#0D9488' },
    EER: { s: 'Greens', color: '#22C55E' }, PAR: { s: 'Parempoolsed', color: '#F97316' },
    EUVP: { s: 'EÜVP', color: '#991B1B' }
  };
  const EE_FULL = {
    REF: 'Estonian Reform Party', KESK: 'Estonian Centre Party', EKRE: 'EKRE', ISA: 'Isamaa',
    SDE: 'Social Democrats (SDE)', E200: 'Estonia 200', EER: 'Estonian Greens', PAR: 'Parempoolsed', EUVP: 'United Left (EÜVP)', IND: 'Independents'
  };

  const wiki = b6.ee.text;
  const ei = wiki.indexOf('=== Results by constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', ei), wiki.indexOf('\n|}', ei));
  const rawDivs = [];
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 15) continue;
    const nm = cleanCell(lines[0].slice(1));
    const numM = /No\.?\s*(\d+)/i.exec(nm);
    if (!numM) continue;
    const dNo = +numM[1];
    const [region, label] = EE_DIST[dNo];
    const cands = [];
    let totSeats = 0;
    for (let i = 0; i < EE_COLS.length; i++) {
      if (1 + i * 2 >= lines.length) break;
      const code = EE_COLS[i];
      const pct = parseFloatSafe(cleanCell(lines[1 + i * 2].slice(1)));
      const seats = parseNum(cleanCell((lines[2 + i * 2] || '').slice(1)));
      totSeats += seats;
      if (pct > 0 || seats > 0) cands.push({ code, cardCode: EE_META_MAP[code] || Object.keys(data.partyMeta)[0], name: EE_FULL[code] + (seats ? ` (${seats} seats)` : ''), pct, seats, vScaled: Math.round(pct * 100) });
    }
    cands.sort((a, b) => b.pct - a.pct);
    rawDivs.push({ region, dNo, name: label, totSeats, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.dNo - b.dNo);
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: 0, t: 0, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2023_Estonian_parliamentary_election#Results_by_constituency',
      c: div.cands.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: [
        `เขตเลือกตั้งสัดส่วน (${div.totSeats} ที่นั่งเขต) · การจัดสรรที่นั่ง: ${div.cands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ')} (คอลัมน์คะแนนแสดงสัดส่วน % × 100)`,
        `PR electoral district (${div.totSeats} district seats) · Seats: ${div.cands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ')} (votes column shows % × 100).`
      ]
    };
    return {
      region: div.region, no: n, name: `${div.name} (${div.totSeats})`,
      winner: EE_FULL[w.code], code: w.cardCode, pct: w.pct,
      runner: EE_FULL[ru.code], runnerCode: ru.cardCode, runnerPct: ru.pct
    };
  });
  console.log(`EE-2023: ${data.districts.length}/12 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 12) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('ee', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Estonian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต เอสโตเนีย (VVK / วิกิพีเดีย)', srcEn: 'constituency results (VVK / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเอสโตเนีย 2023 (15 เทศมณฑล · 12 เขต · 101 ที่นั่ง)', 'คะแนนพรรครายเขต เอสโตเนีย 2023 (12 เขต)');
}

/* 3) ICELAND (is-2024) — 8 Regions · 6 Althing Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/is-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['is-2024'];
  const IS_REG = {
    'Reykjavík North': 'CAP', 'Reykjavík South': 'CAP', 'Southwest': 'CAP',
    'Northwest': 'Wfj', 'Northeast': 'NER', 'South': 'SOU'
  };
  const IS_COLS = ['S', 'D', 'C', 'F', 'M', 'B', 'J', 'P', 'V'];
  const IS_FULL = {
    S: 'Social Democratic Alliance (S)', D: 'Independence Party (D)', C: 'Viðreisn (C)',
    F: "People's Party (F)", M: 'Centre Party (M)', B: 'Progressive Party (B)',
    J: 'Socialist Party (J)', P: 'Pirate Party (P)', V: 'Left-Green Movement (V)'
  };
  const parties = {
    S: { s: 'S', color: '#E11D48' }, D: { s: 'D', color: '#2563EB' }, C: { s: 'C', color: '#F97316' },
    F: { s: 'F', color: '#EAB308' }, M: { s: 'M', color: '#1E3A8A' }, B: { s: 'B', color: '#16A34A' },
    J: { s: 'J', color: '#DC2626' }, P: { s: 'P', color: '#7C3AED' }, V: { s: 'V', color: '#15803D' }
  };

  const wiki = b6.is.text;
  const ii = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', ii), wiki.indexOf('\n|}', ii));
  const rawDivs = [];
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (lines.length < 10) continue;
    const cname = cleanCell(lines[0].slice(1));
    const region = IS_REG[cname];
    if (!region) continue;
    const cands = [];
    for (let i = 0; i < IS_COLS.length; i++) {
      const code = IS_COLS[i];
      const pct = parseFloatSafe(cleanCell(lines[1 + i].slice(1)));
      const cardCode = data.partyMeta[code] ? code : Object.keys(data.partyMeta)[0];
      if (pct > 0) cands.push({ code, cardCode, name: IS_FULL[code], pct, vScaled: Math.round(pct * 100) });
    }
    cands.sort((a, b) => b.pct - a.pct);
    rawDivs.push({ region, name: cname, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: 0, t: 0, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2024_Icelandic_parliamentary_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: ['ผลคะแนนสัดส่วน (%) รายเขตเลือกตั้งรัฐสภา Althing (คอลัมน์คะแนนแสดงสัดส่วน % × 100)', 'Althing constituency vote shares (%) — votes column shows % × 100 basis points.']
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.cardCode, pct: w.pct,
      runner: ru.name, runnerCode: ru.cardCode, runnerPct: ru.pct
    };
  });
  console.log(`IS-2024: ${data.districts.length}/6 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 6) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('is', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Icelandic_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต ไอซ์แลนด์ (วิกิพีเดีย)', srcEn: 'constituency results (Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาไอซ์แลนด์ 2024 (8 ภูมิภาค · 6 เขต · 63 ที่นั่ง)', 'คะแนนพรรครายเขต ไอซ์แลนด์ 2024 (6 เขต)');
}

/* 4) LUXEMBOURG (lu-2023) — 4 Constituencies (CE, EA, NO, SO) */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/lu-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['lu-2023'];
  const LU_MAP = { Centre: 'CE', East: 'EA', North: 'NO', South: 'SO' };
  const LU_COLS = ['CSV', 'LSAP', 'DP', 'ADR', 'GRENG', 'PPL', 'LENK', 'FOK', 'LIB', 'KPL', 'VOLT', 'DK'];
  const LU_FULL = {
    CSV: 'CSV (Christian Social)', LSAP: 'LSAP (Socialist Workers)', DP: 'DP (Democratic Party)',
    ADR: 'ADR (Alternative Reform)', GRENG: 'Déi Gréng (Greens)', PPL: 'Pirate Party (PPL)',
    LENK: 'Déi Lénk (The Left)', FOK: 'Fokus', LIB: 'Liberté', KPL: 'Communist Party (KPL)', VOLT: 'Volt', DK: 'Déi Konservativ'
  };
  const parties = {
    CSV: { s: 'CSV', color: '#F97316' }, LSAP: { s: 'LSAP', color: '#DC2626' }, DP: { s: 'DP', color: '#2563EB' },
    ADR: { s: 'ADR', color: '#1E3A8A' }, GRENG: { s: 'Gréng', color: '#16A34A' }, PPL: { s: 'Piraten', color: '#7C3AED' },
    LENK: { s: 'Lénk', color: '#991B1B' }, FOK: { s: 'Fokus', color: '#0EA5E9' }, LIB: { s: 'Liberté', color: '#475569' },
    KPL: { s: 'KPL', color: '#B91C1C' }, VOLT: { s: 'Volt', color: '#6366F1' }, DK: { s: 'DK', color: '#64748B' }
  };

  const wiki = b6.lu.text;
  const li = wiki.indexOf('===Votes by constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', li), wiki.indexOf('\n|}', li));
  const rawDivs = [];
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 15) continue;
    const cname = cleanCell(lines[0].slice(1));
    const region = LU_MAP[cname];
    if (!region) continue;
    const cands = [];
    for (let i = 0; i < LU_COLS.length; i++) {
      if (1 + i * 2 >= lines.length) break;
      const code = LU_COLS[i];
      const votes = parseNum(cleanCell(lines[1 + i * 2].slice(1)));
      const pct = parseFloatSafe(cleanCell((lines[2 + i * 2] || '').slice(1)));
      const cardCode = data.partyMeta[code] ? code : (code === 'GRENG' && data.partyMeta.GRN ? 'GRN' : Object.keys(data.partyMeta)[0]);
      if (votes > 0) cands.push({ code, cardCode, name: LU_FULL[code], votes, pct });
    }
    cands.sort((a, b) => b.votes - a.votes);
    rawDivs.push({ region, name: cname, cands });
  }
  const candD = {};
  data.districts = rawDivs.map(div => {
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|1'] = {
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2023_Luxembourg_general_election#Votes_by_constituency',
      c: div.cands.map(c => [c.name, '', c.code, c.votes, 0, 0]),
      n: ['ระบบ Panachage (ผู้มีสิทธิลงได้หลายเสียงตามจำนวน ส.ส. ในเขต)', 'Open-list panachage constituency (voters cast multiple votes up to seat count).']
    };
    return {
      region: div.region, no: 1, name: `${div.name} (${data.regionStats[div.region]?.seats || ''})`,
      winner: w.name, code: w.cardCode, votes: w.votes, pct: w.pct || r1(w.votes / valid),
      runner: ru.name, runnerCode: ru.cardCode, runnerPct: ru.pct || r1(ru.votes / valid),
      lead: w.votes - ru.votes
    };
  });
  console.log(`LU-2023: ${data.districts.length}/4 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 4) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('lu', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Luxembourg_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต ลักเซมเบิร์ก (วิกิพีเดีย)', srcEn: 'constituency results (Wikipedia)',
    validTh: 'คะแนนเสียงรวม (Panachage)', validEn: 'Total panachage votes',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปลักเซมเบิร์ก 2023 (4 เขต · 60 ที่นั่ง)', 'คะแนนพรรครายเขต ลักเซมเบิร์ก 2023 (4 เขต)');
}
