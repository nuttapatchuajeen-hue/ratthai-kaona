/* election/world/build-cand-batch3.js — สร้าง districts + *-cand.js ให้ Batch 3 (โอเชียเนีย): หมู่เกาะโซโลมอน (sb-2024 · 50 เขต), ซามัว (ws-2025 · 51 เขต), ตองกา (to-2025 · 17 เขต)
   ใช้: node build-cand-batch3.js <โฟลเดอร์ที่มี b3-wiki.json> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch3.js <dir>'); process.exit(1); }
const b3 = JSON.parse(fs.readFileSync(path.join(dir, 'b3-wiki.json'), 'utf8'));

const cleanCell = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{okina\}\}/gi, 'ʻ')
  .replace(/\{\{(?:full )?party name with color\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
  .replace(/\{\{Abbrev party name with color\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
  .replace(/\{\{[^}]+\}\}/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/^(?:[^|]*\|)/, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const normStr = s => cleanCell(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch3.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

function auditCountry(label, data, candD) {
  const bad = [];
  Object.entries(data.regionStats).forEach(([rid, st]) => {
    const ds = data.districts.filter(x => x.region === rid);
    if (ds.length !== st.seats) bad.push(`${label} ${rid}: ${ds.length} ≠ ${st.seats}`);
  });
  const totalC = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`${label}: ${data.districts.length} districts · ${totalC} candidates · errors: ${bad.length}`);
  bad.forEach(b => console.error(' ', b));
  if (bad.length) process.exit(1);
}

/* 1) SOLOMON ISLANDS (sb-2024) — 10 Provinces · 50 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/sb-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['sb-2024'];
  const CONST_TO_PROV = {
    'Central Honiara': 'HO', 'East Honiara': 'HO', 'West Honiara': 'HO',
    'East Choiseul': 'CH', 'North West Choiseul': 'CH', 'South Choiseul': 'CH',
    'Gizo/Kolombangara': 'WE', 'Marovo': 'WE', 'North New Georgia': 'WE', 'North Vella Lavella': 'WE',
    'Ranongga/Simbo': 'WE', 'Shortlands': 'WE', 'South New Georgia/Rendova/Tetepari': 'WE',
    'South Vella La Vella': 'WE', 'West New Georgia/Vona Vona': 'WE',
    'Gao/Bugotu': 'IS', 'Hograno/Kia/Havulei': 'IS', 'Maringe/Kokota': 'IS',
    'Nggela': 'CE', 'Russells/Savo': 'CE', 'Rennell/Bellona': 'RB',
    'Central Guadalcanal': 'GU', 'East Central Guadalcanal': 'GU', 'East Guadalcanal': 'GU',
    'North East Guadalcanal': 'GU', 'North Guadalcanal': 'GU', 'North West Guadalcanal': 'GU',
    'South Guadalcanal': 'GU', 'West Guadalcanal': 'GU',
    'Aoke/Langalanga': 'ML', 'Baegu/Asifola': 'ML', "Central Kwara'ae": 'ML', "East 'Are'are": 'ML',
    'East Kwaio': 'ML', 'East Malaita': 'ML', 'Fataleka': 'ML', 'Lau/Mbaelelea': 'ML',
    'Malaita Outer Islands': 'ML', 'North Malaita': 'ML', 'Small Malaita': 'ML',
    "West 'Are'are": 'ML', 'West Kwaio': 'ML', "West Kwara'Ae": 'ML',
    'Central Makira': 'MK', 'East Makira': 'MK', 'Ulawa/Ugi': 'MK', 'West Makira': 'MK',
    'Temotu Nende': 'TE', 'Temotu Pele': 'TE', 'Temotu Vatud': 'TE'
  };
  const normProv = {};
  for (const [k, v] of Object.entries(CONST_TO_PROV)) normProv[normStr(k)] = v;

  const parties = {
    OUR:  { s: 'OUR', color: '#EAB308' }, SIDP: { s: 'SIDP', color: '#2563EB' },
    SIUP: { s: 'SIUP', color: '#DC2626' }, PFP: { s: 'PFP', color: '#16A34A' },
    KAD:  { s: 'Kadere', color: '#0EA5E9' }, U4C: { s: 'U4C', color: '#7C3AED' },
    OTH:  { s: 'Other', color: '#64748B' }
  };
  const wiki = b3.sb.text;
  const sIdx = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));
  const rawDivs = [];
  let cur = null;
  const flush = () => { if (cur && cur.cands.length) rawDivs.push(cur); cur = null; };
  for (const blk of tbl.split(/\n\|-/)) {
    const line = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join(' || ');
    if (!line) continue;
    const cells = line.slice(1).split('||');
    let cRaw, pRaw, vRaw, noteRaw;
    if (/rowspan=/.test(cells[0])) {
      flush();
      const cname = cleanCell(cells[0]);
      const region = CONST_TO_PROV[cname] || normProv[normStr(cname)];
      if (!region) throw new Error('Unmapped SB: ' + cname);
      cur = { region, name: cname, e: parseNum(cleanCell(cells[1])), cands: [] };
      cRaw = cells[2]; pRaw = cells[3]; vRaw = cells[4]; noteRaw = cells[6] || '';
    } else if (cur && cells.length >= 3) {
      cRaw = cells[0]; pRaw = cells[1]; vRaw = cells[2]; noteRaw = cells[4] || '';
    } else continue;
    const name = cleanCell(cRaw), pTxt = cleanCell(pRaw), votes = parseNum(cleanCell(vRaw));
    const inc = /re-?elected|unseated|incumbent/i.test(cleanCell(noteRaw)) ? 1 : 0;
    const code = /Ownership, Unity and Responsibility/i.test(pTxt) ? 'OUR'
      : /Solomon Islands Democratic Party/i.test(pTxt) ? 'SIDP'
      : /Solomon Islands United Party/i.test(pTxt) ? 'SIUP'
      : /People First Party/i.test(pTxt) ? 'PFP'
      : /Independent/i.test(pTxt) ? 'IND' : 'OTH';
    const key = code !== 'OTH' ? code : /Kadere/i.test(pTxt) ? 'KAD' : /U4C|United for Change/i.test(pTxt) ? 'U4C' : 'OTH';
    if (name && votes > 0) cur.cands.push({ name, code, key, votes, inc });
  }
  flush();

  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    div.cands.sort((a, b) => b.votes - a.votes);
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: div.e, t: div.e > 0 ? Math.round(valid / div.e * 1e4) / 100 : 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2024_Solomon_Islands_general_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, c.inc])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  auditCountry('SB-2024', data, candD);
  data.distUnitEn = 'constituencies';
  writeCountry('sb', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Solomon_Islands_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต หมู่เกาะโซโลมอน (SIEC / วิกิพีเดีย)', srcEn: 'constituency results (SIEC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปหมู่เกาะโซโลมอน 2024 (10 จังหวัด · 50 เขต)', 'ผู้สมัครทุกคนรายเขต หมู่เกาะโซโลมอน 2024 (50 เขต)');
}

/* 2) SAMOA (ws-2025) — 11 Districts · 51 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/ws-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['ws-2025'];
  const CONST_TO_DIST = {
    "a'ana alofi 1": 'AA', "a'ana alofi 2": 'AA', "a'ana alofi 3": 'AA', "a'ana alofi 4": 'AA',
    "lefaga and falease'ela": 'AA', 'falelatai and samatau': 'AA',
    'aiga-i-le-tai': 'AL',
    'aleipata itupa-i-lalo': 'AT', 'aleiptata itupa-i-luga': 'AT', 'aleipata itupa-i-luga': 'AT', "anoama'a 1": 'AT', "anoama'a 2": 'AT',
    'falealili 1': 'AT', 'falealili 2': 'AT', 'lepa': 'AT', 'lotofaga': 'AT',
    "fa'asalele'aga 1": 'FA', "fa'asalele'aga 2": 'FA', "fa'asalele'aga 3": 'FA', "fa'asalele'aga 4": 'FA', "fa'asalele'aga 5": 'FA',
    "gaga'emauga 1": 'GE', "gaga'emauga 2": 'GE',
    "gaga'ifomauga 1": 'GI', "gaga'ifomauga 2": 'GI', "gaga'ifomauga 3": 'GI',
    'palauli 1': 'PA', 'palauli 2': 'PA', 'palauli 3': 'PA',
    'salega 1': 'SA', 'salega 2': 'SA', "satupa'itea": 'SA',
    'faleata 1': 'TU', 'faleata 2': 'TU', 'faleata 3': 'TU', 'faleata 4': 'TU',
    'safata 1': 'TU', 'safata 2': 'TU', 'sagaga 1': 'TU', 'sagaga 2': 'TU', 'sagaga 3': 'TU', 'sagaga 4': 'TU',
    "si'umu": 'TU', 'vaimauga 1': 'TU', 'vaimauga 2': 'TU', 'vaimauga 3': 'TU', 'vaimauga 4': 'TU',
    "va'a-o-fonoti": 'VF',
    'alataua sisifo': 'VS', 'falealupo': 'VS', 'vaisigano 1': 'VS', 'vaisigano 2': 'VS'
  };
  const normDist = {};
  for (const [k, v] of Object.entries(CONST_TO_DIST)) normDist[normStr(k)] = v;

  const parties = {
    FAST: { s: 'FAST', color: '#DC2626' }, HRPP: { s: 'HRPP', color: '#2563EB' },
    SUP: { s: 'SUP', color: '#16A34A' }, OTH: { s: 'Other', color: '#64748B' }
  };
  const wiki = b3.ws.text;
  const sIdx = wiki.indexOf('=== By constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));

  const rawDivs = [{ region: 'TU', name: 'Faleata 2', un: 1, cands: [{ name: "Leatinuʻu Wayne Soʻoialo", code: 'SUP', key: 'SUP', votes: 0 }] }];
  let cur = null;
  const flush = () => { if (cur && cur.cands.length) rawDivs.push(cur); cur = null; };
  for (const blk of tbl.split(/\n\|-/)) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (!lines.length || lines[0].startsWith('!')) continue;
    let pLine, cLine, vLine;
    if (/rowspan=/.test(lines[0])) {
      flush();
      const cname = cleanCell(lines[0].slice(1));
      const region = normDist[normStr(cname)];
      if (!region) throw new Error('Unmapped WS: ' + cname);
      cur = { region, name: cname, cands: [] };
      pLine = lines[3]; cLine = lines[4]; vLine = lines[5];
    } else if (cur && lines.length >= 4) {
      pLine = lines[1]; cLine = lines[2]; vLine = lines[3];
    } else continue;
    const pTxt = cleanCell((pLine || '').slice(1));
    const name = cleanCell((cLine || '').slice(1));
    const votes = parseNum(cleanCell((vLine || '').slice(1)));
    const code = /\bFAST\b|Faʻatuatua/i.test(pTxt) ? 'FAST'
      : /\bHRPP\b|Human Rights Protection/i.test(pTxt) ? 'HRPP'
      : /\bSUP\b|Samoa Uniting/i.test(pTxt) ? 'SUP'
      : /Independent/i.test(pTxt) ? 'IND' : 'OTH';
    if (name && votes > 0) cur.cands.push({ name, code, key: code, votes });
  }
  flush();

  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    if (div.un) {
      candD[div.region + '|' + n] = {
        e: 0, t: 0, v: 0, un: 1, u: 'https://en.wikipedia.org/wiki/2025_Samoan_general_election#By_constituency', c: [],
        n: ['ได้รับเลือกโดยไม่มีคู่แข่ง (Unopposed)', 'Elected unopposed']
      };
      return { region: div.region, no: n, name: div.name, winner: div.cands[0].name, code: div.cands[0].code, un: 1 };
    }
    div.cands.sort((a, b) => b.votes - a.votes);
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: 0, t: 0, v: valid, u: 'https://en.wikipedia.org/wiki/2025_Samoan_general_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  auditCountry('WS-2025', data, candD);
  data.distUnitEn = 'constituencies';
  writeCountry('ws', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Samoan_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต ซามัว (OEC / วิกิพีเดีย)', srcEn: 'constituency results (OEC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปซามัว 2025 (11 เขต · 51 ที่นั่ง)', 'ผู้สมัครทุกคนรายเขต ซามัว 2025 (51 เขต)');
}

/* 3) TONGA (to-2025) — 5 Island Divisions · 17 People's Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/to-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['to-2025'];
  const wiki = b3.to.text;
  const toS = wiki.indexOf('===By constituency===');
  const boxes = wiki.slice(toS).match(/\{\{Election results[\s\S]*?\n\}\}/g) || [];
  const winCode = Object.keys(data.partyMeta)[0] || 'IND';
  const parties = { IND: { s: 'Independent', color: '#0D9488' } };

  const rawDivs = [];
  for (const box of boxes) {
    const cap = cleanCell((box.match(/\|caption=([^\n]+)/) || [])[1] || '');
    let region = 'Tongatapu';
    if (/Eua/i.test(cap)) region = "'Eua";
    else if (/Ha.?apai/i.test(cap)) region = "Ha'apai";
    else if (/Vava.?u/i.test(cap)) region = "Vava'u";
    else if (/Niua/i.test(cap)) region = 'Niuas';
    const e = parseNum((box.match(/\|electorate\s*=\s*([\d,]+)/) || [])[1]);
    const inv = parseNum((box.match(/\|invalid\s*=\s*([\d,]+)/) || [])[1]);
    const cands = [];
    for (let i = 1; i <= 20; i++) {
      const cm = box.match(new RegExp(`\\|cand${i}\\s*=([^|\\n}]+)`));
      const vm = box.match(new RegExp(`\\|votes${i}\\s*=\\s*([\\d,]+)`));
      if (cm && vm) cands.push({ name: cleanCell(cm[1]), votes: parseNum(vm[1]) });
    }
    if (cands.length) rawDivs.push({ region, name: cap, e, inv, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en', { numeric: true }));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    div.cands.sort((a, b) => b.votes - a.votes);
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: div.e, t: div.e > 0 ? Math.round((valid + div.inv) / div.e * 1e4) / 100 : 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2025_Tongan_general_election#By_constituency',
      c: div.cands.map(c => [c.name, '', 'IND', c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: winCode, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: winCode, runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  auditCountry('TO-2025', data, candD);
  data.distUnitEn = 'constituencies';
  writeCountry('to', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Tongan_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต ตองกา (TEC / วิกิพีเดีย)', srcEn: 'constituency results (TEC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปตองกา 2025 (5 หมู่เกาะ · 17 เขตประชาชน)', 'ผู้สมัครทุกคนรายเขต ตองกา 2025 (17 เขต)');
}


// ล้างโค้ดวิกิพีเดียที่ติดมากับชื่อผู้สมัคร ต้องเรียกท้ายไฟล์เสมอ ไม่งั้นสร้างไฟล์ใหม่แล้วจะกลับมาอีก
require('./fix-data.js').run(['to-2025']);
