/* election/world/build-cand-batch5.js — สร้าง districts + *-cand.js ให้ Batch 5:
   1) สวีเดน (se-2026 · 29 เขต Valkretsar ใน 21 มณฑล)
   2) นอร์เวย์ (no-2025 · 19 เขต Valgdistrikter ใน 11 มณฑล)
   3) บอตสวานา (bw-2024 · 61 เขตเดี่ยวใน 10 เขต)
   4) แอนติกาและบาร์บูดา (ag-2023 · 17 เขตเดี่ยวใน 7 แพริช)
   ใช้: node build-cand-batch5.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch5.js <dir>'); process.exit(1); }

const eu = JSON.parse(fs.readFileSync(path.join(dir, 'b5-eu-wiki.json'), 'utf8'));
const b2 = JSON.parse(fs.readFileSync(path.join(dir, 'b2-wiki.json'), 'utf8'));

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

const normStr = s => cleanCell(s).replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parseFloatSafe = s => +(String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/) || [0])[0];
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch5.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) SWEDEN (se-2026) — 21 Counties · 29 Riksdag Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/se-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['se-2026'];
  const CONST_TO_LAN = {
    'stockholm municipality': 'AB', 'stockholm county': 'AB',
    'uppsala': 'C', 'sodermanland': 'D', 'ostergotland': 'E', 'jonkoping': 'F',
    'kronoberg': 'G', 'kalmar': 'H', 'gotland': 'I', 'blekinge': 'K',
    'malmo municipality': 'M', 'skane w': 'M', 'skane s': 'M', 'skane ne': 'M',
    'halland': 'N', 'goteborg municipality': 'O', 'vastra gotaland w': 'O',
    'vastra gotaland n': 'O', 'vastra gotaland s': 'O', 'vastra gotaland e': 'O',
    'varmland': 'S', 'orebro': 'T', 'vastmanland': 'U', 'dalarna': 'W',
    'gavleborg': 'X', 'vasternorrland': 'Y', 'jamtland': 'Z', 'vasterbotten': 'AC', 'norrbotten': 'BD'
  };
  const SE_COLS = ['S', 'M', 'SD', 'V', 'C', 'KD', 'MP', 'L'];
  const parties = Object.fromEntries(SE_COLS.map(k => [k, { s: k, color: data.partyMeta[k].color }]));
  parties.OTH = { s: 'Other', color: '#64748B' };

  const wiki = eu.se.text;
  const sIdx = wiki.indexOf('Results by constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));
  const rawDivs = [];
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const cname = cleanCell(lines[0].slice(1));
    const region = CONST_TO_LAN[normStr(cname)];
    if (!region) continue;
    const t = parseFloatSafe(cleanCell(lines[1].slice(1)));
    const valid = parseNum(cleanCell(lines[2].slice(1)));
    if (!valid) continue;
    const cands = [];
    let sumV = 0;
    for (let i = 0; i < SE_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[3 + i].slice(1)));
      const votes = Math.round(valid * pct / 100);
      sumV += votes;
      if (votes > 0) cands.push({ code: SE_COLS[i], name: data.partyMeta[SE_COLS[i]].en, votes, pct });
    }
    const oth = Math.max(0, valid - sumV);
    if (oth > 0) cands.push({ code: 'OTH', name: 'Other parties', votes: oth, pct: r1(oth / valid) });
    cands.sort((a, b) => b.votes - a.votes);
    rawDivs.push({ region, name: cname, t, valid, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const w = div.cands[0], ru = div.cands[1];
    const e = div.t > 0 ? Math.round(div.valid / (div.t / 100)) : 0;
    candD[div.region + '|' + n] = {
      e, t: div.t, v: div.valid,
      u: 'https://en.wikipedia.org/wiki/2026_Swedish_general_election#Results_by_constituency',
      c: div.cands.map(c => [c.name, '', c.code, c.votes, 0, 0]),
      n: ['เขตเลือกตั้งระบบสัดส่วนหลายเบอร์ (Valkrets) — ตารางแสดงคะแนนเสียงประมาณการของแต่ละบัญชีพรรคในเขตนี้', 'Multi-member PR constituency (Valkrets) — table shows party list vote totals in this constituency.']
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: w.pct,
      runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct, lead: w.votes - ru.votes
    };
  });
  console.log(`SE-2026: ${data.districts.length}/29 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 29) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('se', '2026', data, {
    src: 'https://en.wikipedia.org/wiki/2026_Swedish_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต สวีเดน (Valmyndigheten / วิกิพีเดีย)', srcEn: 'constituency results (Valmyndigheten / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปสวีเดน 2026 (21 มณฑล · 29 เขต · 349 ที่นั่ง)', 'คะแนนพรรครายเขต สวีเดน 2026 (29 เขต)');
}

/* 2) NORWAY (no-2025) — 11 Counties · 19 Storting Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/no-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['no-2025'];
  const CONST_TO_COUNTY = {
    'oslo': 'OSL', 'ostfold': 'VIK', 'akershus': 'VIK', 'buskerud': 'VIK',
    'hedmark': 'INN', 'oppland': 'INN', 'vestfold': 'VT', 'telemark': 'VT',
    'aust agder': 'AGD', 'vest agder': 'AGD', 'rogaland': 'ROG',
    'hordaland': 'VSL', 'sogn og fjordane': 'VSL', 'more og romsdal': 'MR',
    'sor trondelag': 'TRD', 'nord trondelag': 'TRD', 'nordland': 'NLD',
    'troms': 'TF', 'finnmark': 'TF'
  };
  const NO_COLS = ['AP', 'FRP', 'H', 'SV', 'SP', 'R', 'MDG', 'KRF', 'V'];
  const parties = Object.fromEntries(NO_COLS.map(k => [k, { s: k, color: data.partyMeta[k].color }]));

  const wiki = eu.no.text;
  const sIdx = wiki.indexOf('=== Results by constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));
  const rawDivs = [];
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 19) continue;
    const cname = cleanCell(lines[0].slice(1));
    const region = CONST_TO_COUNTY[normStr(cname)];
    if (!region) continue;
    const cands = [];
    let totSeats = 0;
    for (let i = 0; i < NO_COLS.length; i++) {
      const code = NO_COLS[i];
      const pct = parseFloatSafe(cleanCell(lines[1 + i * 2].slice(1)));
      const seats = parseNum(cleanCell(lines[2 + i * 2].slice(1)));
      totSeats += seats;
      if (pct > 0 || seats > 0) cands.push({ code, name: data.partyMeta[code].en + (seats ? ` (${seats} seats)` : ''), pct, seats, vScaled: Math.round(pct * 100) });
    }
    cands.sort((a, b) => b.pct - a.pct);
    rawDivs.push({ region, name: cname, totSeats, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const w = div.cands[0], ru = div.cands[1];
    const sumScaled = div.cands.reduce((s, c) => s + c.vScaled, 0) || 10000;
    candD[div.region + '|' + n] = {
      e: 0, t: 0, v: sumScaled,
      u: 'https://en.wikipedia.org/wiki/2025_Norwegian_parliamentary_election#Results_by_constituency',
      c: div.cands.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: [
        `เขตเลือกตั้งระบบสัดส่วน ${div.totSeats} ที่นั่ง · การจัดสรรที่นั่ง: ${div.cands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ')} (คอลัมน์คะแนนแสดงสัดส่วน % × 100)`,
        `${div.totSeats}-seat PR constituency · Seat allocation: ${div.cands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ')} (votes column shows % × 100 basis points).`
      ]
    };
    return {
      region: div.region, no: n, name: `${div.name} (${div.totSeats})`,
      winner: data.partyMeta[w.code].en, code: w.code, pct: w.pct,
      runner: data.partyMeta[ru.code].en, runnerCode: ru.code, runnerPct: ru.pct
    };
  });
  console.log(`NO-2025: ${data.districts.length}/19 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 19) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('no', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Norwegian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต นอร์เวย์ (Valgdirektoratet / วิกิพีเดีย)', srcEn: 'constituency results (Valgdirektoratet / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภานอร์เวย์ 2025 (11 มณฑล · 19 เขต · 169 ที่นั่ง)', 'คะแนนพรรครายเขต นอร์เวย์ 2025 (19 เขต)');
}

/* 3) BOTSWANA (bw-2024) — 10 Districts · 61 Single-Member Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/bw-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['bw-2024'];
  // Exact 61 constituency → 10 districts mapping (by index in official table order!)
  const BW_DIST_RANGES = [
    [0, 1, 'CH'], [1, 7, 'NW'], [7, 12, 'NE'], [12, 31, 'CE'], [31, 34, 'KL'],
    [34, 41, 'SE'], [41, 51, 'KW'], [51, 57, 'SO'], [57, 59, 'KG'], [59, 61, 'GH']
  ];
  const distOfIdx = idx => BW_DIST_RANGES.find(([a, b]) => idx >= a && idx < b)[2];
  const BW_COLS = ['BDP', 'UDC', 'BCP', 'BPF', 'IND', 'OTH'];
  const parties = {
    UDC: { s: 'UDC', color: '#2563EB' }, BCP: { s: 'BCP', color: '#16A34A' },
    BPF: { s: 'BPF', color: '#EAB308' }, BDP: { s: 'BDP', color: '#DC2626' },
    OTH: { s: 'Other', color: '#64748B' }
  };

  const wiki = b2.bw.text;
  const sIdx = wiki.indexOf('===Results by constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));
  const rawDivs = [];
  let rowIdx = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const ln = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join('||');
    const cs = ln.replace(/^\|/, '').split('||');
    if (cs.length < 16) continue;
    const cname = cleanCell(cs[0]);
    if (!cname) continue;
    const prevP = cleanCell(cs[2]).toUpperCase();
    const winP = cleanCell(cs[4]).toUpperCase();
    const turnout = parseFloatSafe(cleanCell(cs[9]));
    // cs[10..15] = BDP, UDC, BCP, BPF, Ind, Other; cs[16] = Total
    const cands = [];
    for (let i = 0; i < 6; i++) {
      const v = parseNum(cleanCell(cs[10 + i]));
      const code = BW_COLS[i];
      const mapCode = code === 'OTH' ? 'IND' : code;
      if (v > 0) cands.push({ code: mapCode, key: code, name: code === 'IND' ? 'Independent' : code === 'OTH' ? 'Other parties' : data.partyMeta[code].en, votes: v });
    }
    cands.sort((a, b) => b.votes - a.votes);
    const region = distOfIdx(rowIdx++);
    const status = (winP && prevP) ? (winP === prevP ? `${winP === 'IND' ? 'IND' : winP} hold` : `${winP} gain from ${prevP}`) : undefined;
    rawDivs.push({ region, name: cname, turnout, status, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    const e = div.turnout > 0 ? Math.round(valid / (div.turnout / 100)) : 0;
    candD[div.region + '|' + n] = {
      e, t: div.turnout, v: valid,
      u: 'https://en.wikipedia.org/wiki/2024_Botswana_general_election#Results_by_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes,
      status: div.status
    };
  });
  console.log(`BW-2024: ${data.districts.length}/61 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 61) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('bw', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Botswana_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต บอตสวานา (IEC / วิกิพีเดีย)', srcEn: 'constituency results (IEC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปบอตสวานา 2024 (10 เขต · 61 เขตเลือกตั้ง)', 'คะแนนพรรครายเขต บอตสวานา 2024 (61 เขต)');
}

/* 4) ANTIGUA & BARBUDA (ag-2023) — 7 Parishes · 17 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/ag-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['ag-2023'];
  const mapAGConst = c => {
    if (/Barbuda/i.test(c)) return 'Barbuda';
    if (/All Saints East/i.test(c) || /St\.?\s*Paul/i.test(c)) return 'Saint Paul';
    if (/All Saints West/i.test(c) || /St\.?\s*John/i.test(c)) return 'Saint John';
    if (/St\.?\s*George/i.test(c)) return 'Saint George';
    if (/St\.?\s*Mary/i.test(c)) return 'Saint Mary';
    if (/St\.?\s*Peter/i.test(c)) return 'Saint Peter';
    if (/St\.?\s*Phil/i.test(c)) return 'Saint Philip';
    throw new Error('Unmapped AG: ' + c);
  };
  const AG_COLS = ['ABLP', 'UPP', 'DNA', 'BPM', 'IND'];
  const parties = Object.fromEntries(AG_COLS.filter(k => k !== 'IND').map(k => [k, { s: k, color: data.partyMeta[k].color }]));

  const wiki = b2.ag.text;
  const sIdx = wiki.indexOf('=== By constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));
  const rawDivs = [];
  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const cname = cleanCell(lines[0].slice(1));
    if (!cname || /Total|Source/i.test(cname)) continue;
    const region = mapAGConst(cname);
    const cands = [];
    for (let i = 0; i < AG_COLS.length; i++) {
      const code = AG_COLS[i];
      const v = parseNum(cleanCell(lines[1 + i * 2].slice(1)));
      if (v > 0) cands.push({ code, name: code === 'IND' ? 'Independent' : data.partyMeta[code].en, votes: v });
    }
    cands.sort((a, b) => b.votes - a.votes);
    rawDivs.push({ region, name: cname, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2023_Antiguan_general_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.code, c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  console.log(`AG-2023: ${data.districts.length}/17 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 17) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('ag', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Antiguan_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต แอนติกาฯ (ABEC / วิกิพีเดีย)', srcEn: 'constituency results (ABEC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปแอนติกาและบาร์บูดา 2023 (7 แพริช · 17 เขต)', 'คะแนนพรรครายเขต แอนติกาและบาร์บูดา 2023 (17 เขต)');
}

