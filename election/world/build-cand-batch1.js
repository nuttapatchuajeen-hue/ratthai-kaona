/* election/world/build-cand-batch1.js — สร้าง districts + *-cand.js ให้ Batch 1: จาเมกา (jm-2025 · 63 เขต), ตรินิแดดฯ (tt-2025 · 41 เขต), ภูฏาน (bt-2024 · 47 เขต), บาร์เบโดส (bb-2026 · 30 เขต)
   ใช้: node build-cand-batch1.js <โฟลเดอร์ที่มี b1-wiki.json> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch1.js <dir>'); process.exit(1); }
const b1 = JSON.parse(fs.readFileSync(path.join(dir, 'b1-wiki.json'), 'utf8'));

const cleanCell = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{Abbrev party name with color\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
  .replace(/\{\{(?:full )?party name with color\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
  .replace(/\{\{[^}]+\}\}/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/^(?:[^|]*\|)/, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const cleanPlain = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parsePct = s => +(String(s || '').replace(/[^\d.]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  const dataPath = path.join(__dirname, `data/${cc}-${yr}.js`);
  const candPath = path.join(__dirname, `data/${cc}-${yr}-cand.js`);
  fs.writeFileSync(dataPath, `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch1.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(candPath, `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

function auditCountry(label, data, candD, wantSeats) {
  const got = {};
  data.districts.forEach(x => { got[x.code] = (got[x.code] || 0) + 1; });
  const bad = [];
  new Set([...Object.keys(got), ...Object.keys(wantSeats)]).forEach(k => {
    if ((got[k] || 0) !== (wantSeats[k] || 0)) bad.push(`${label} ${k}: got ${got[k] || 0} ≠ want ${wantSeats[k] || 0}`);
  });
  Object.entries(data.regionStats).forEach(([rid, st]) => {
    const ds = data.districts.filter(x => x.region === rid);
    if (ds.length !== st.seats) bad.push(`${label} ${rid}: ${ds.length} ≠ ${st.seats}`);
  });
  const totalC = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`${label}: ${data.districts.length} districts · ${totalC} candidates · errors: ${bad.length}`);
  bad.forEach(b => console.error(' ', b));
  if (bad.length) process.exit(1);
}

/* 1) JAMAICA (jm-2025) — 14 Parishes · 63 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/jm-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['jm-2025'];
  const wiki = b1.jm.text;
  const start = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));
  const parishList = Object.keys(data.regionStats).sort((a, b) => b.length - a.length);
  const parties = {
    JLP: { s: 'JLP', color: '#16A34A' },
    PNP: { s: 'PNP', color: '#F97316' },
    UIC: { s: 'UIC', color: '#7C3AED' },
    JPP: { s: 'JPP', color: '#0284C7' },
    OTH: { s: 'Other', color: '#64748B' }
  };

  const rawDivs = [];
  let cur = null;
  const flush = () => { if (cur && cur.cands.length) rawDivs.push(cur); cur = null; };
  for (const block of tbl.split(/\n\|-/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (!lines.length || lines[0].startsWith('!')) continue;
    let cLine, pLine, vLine;
    if (/^\|.*rowspan=/.test(lines[0])) {
      flush();
      const cname = cleanCell(lines[0].slice(1));
      const region = parishList.find(p => cname.toLowerCase().startsWith(p.toLowerCase()));
      if (!region) throw new Error('Unmapped JM: ' + cname);
      const e = parseNum(cleanCell(lines[1].slice(1)));
      const t = parsePct(cleanCell(lines[3].slice(1)));
      const resLine = lines[lines.length - 1] || '';
      const statusTxt = cleanCell(resLine.slice(1));
      cur = { region, name: cname, e, t, statusTxt, cands: [] };
      cLine = lines[4]; pLine = lines[5]; vLine = lines[6];
    } else if (cur && lines.length >= 3) {
      cLine = lines[0]; pLine = lines[1]; vLine = lines[2];
    } else continue;
    const name = cleanCell((cLine || '').slice(1));
    const pTxt = cleanCell((pLine || '').slice(1));
    let votes = parseNum(cleanCell((vLine || '').slice(1)));
    if (cur.name === 'Kingston Central') {
      if (/Jamaica Labour Party|JLP/i.test(pTxt)) votes = 4832;
      else if (/People's National Party|PNP/i.test(pTxt)) votes = 4753;
    }
    const code = /Jamaica Labour Party|JLP/i.test(pTxt) ? 'JLP' : /People's National Party|PNP/i.test(pTxt) ? 'PNP' : 'OTH';
    const key = code !== 'OTH' ? code : /United Independents/i.test(pTxt) ? 'UIC' : /Progressive Party/i.test(pTxt) ? 'JPP' : /Independent/i.test(pTxt) ? 'IND' : 'OTH';
    if (name && votes >= 0) cur.cands.push({ name, code, key, votes });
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
      e: div.e, t: div.t, v: valid,
      u: 'https://en.wikipedia.org/wiki/2025_Jamaican_general_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    const stM = /^(JLP|PNP)\s+(hold|gain from (JLP|PNP))/i.exec(div.statusTxt);
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes,
      status: stM ? `${stM[1].toUpperCase()} ${stM[2].toLowerCase()}` : undefined
    };
  });
  auditCountry('JM-2025', data, candD, { JLP: 35, PNP: 28 });
  data.distUnitEn = 'constituencies';
  writeCountry('jm', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Jamaican_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต จาเมกา (ECJ / วิกิพีเดีย)', srcEn: 'constituency results (ECJ / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปจาเมกา 2025 (14 แพริช · 63 เขต)', 'ผู้สมัครทุกคนรายเขต จาเมกา 2025 (63 เขต)');
}

/* 2) TRINIDAD AND TOBAGO (tt-2025) — 14 Regions · 41 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/tt-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['tt-2025'];
  const CONST_TO_DIV = {
    'Tobago East': 'Tobago', 'Tobago West': 'Tobago',
    "Port-of-Spain North/St. Ann's West": 'Port of Spain', 'Port-of-Spain South': 'Port of Spain',
    'Diego Martin Central': 'Diego Martin', 'Diego Martin North/East': 'Diego Martin', 'Diego Martin West': 'Diego Martin',
    'Barataria/San Juan': 'San Juan-Laventille', 'Laventille East/Morvant': 'San Juan-Laventille',
    'Laventille West': 'San Juan-Laventille', "St. Ann's East": 'San Juan-Laventille',
    'Aranguez/St. Joseph': 'Tunapuna-Piarco', 'Arima': 'Tunapuna-Piarco', 'Arouca/Lopinot': 'Tunapuna-Piarco',
    'La Horquetta/Talparo': 'Tunapuna-Piarco', 'Malabar/Mausica': 'Tunapuna-Piarco',
    'St. Augustine': 'Tunapuna-Piarco', 'Trincity/Maloney': 'Tunapuna-Piarco', 'Tunapuna': 'Tunapuna-Piarco',
    'Cumuto/Manzanilla': 'Sangre Grande', 'Toco/Sangre Grande': 'Sangre Grande',
    'Chaguanas East': 'Chaguanas', 'Chaguanas West': 'Chaguanas',
    'Caroni Central': 'Couva-Tabaquite-Talparo', 'Caroni East': 'Couva-Tabaquite-Talparo',
    'Claxton Bay': 'Couva-Tabaquite-Talparo', 'Couva North': 'Couva-Tabaquite-Talparo',
    'Couva South': 'Couva-Tabaquite-Talparo', 'Tabaquite': 'Couva-Tabaquite-Talparo',
    'San Fernando East': 'San Fernando', 'San Fernando West': 'San Fernando',
    'Moruga/Tableland': 'Princes Town', 'Naparima': 'Princes Town', 'Princes Town': 'Princes Town',
    'Mayaro': 'Rio Claro-Mayaro',
    'Oropouche East': 'Penal-Debe', 'Oropouche West': 'Penal-Debe',
    'Fyzabad': 'Siparia', 'La Brea': 'Siparia', 'Siparia': 'Siparia',
    'Point Fortin': 'Point Fortin'
  };
  const wiki = b1.tt.text;
  const start = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));
  const parties = {
    UNC: { s: 'UNC', color: '#EAB308' }, PNM: { s: 'PNM', color: '#DC2626' },
    TPP: { s: 'TPP', color: '#2563EB' }, PF: { s: 'PF', color: '#7C3AED' },
    NTA: { s: 'NTA', color: '#0EA5E9' }, PDP: { s: 'PDP', color: '#16A34A' },
    OTH: { s: 'Other', color: '#64748B' }
  };

  const rawDivs = [];
  let cur = null;
  const flush = () => { if (cur && cur.cands.length) rawDivs.push(cur); cur = null; };
  for (const block of tbl.split(/\n\|-/)) {
    const line = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join(' || ');
    if (!line) continue;
    const rawCells = line.slice(1).split('||');
    let cRaw, pRaw, vRaw;
    if (/rowspan=/.test(rawCells[0])) {
      flush();
      const cname = cleanCell(rawCells[0]);
      const region = CONST_TO_DIV[cname];
      if (!region) throw new Error('Unmapped TT: ' + cname);
      cur = { region, name: cname, e: parseNum(cleanCell(rawCells[1])), cands: [] };
      cRaw = rawCells[2]; pRaw = rawCells[3]; vRaw = rawCells[4];
    } else if (cur && rawCells.length >= 3) {
      cRaw = rawCells[0]; pRaw = rawCells[1]; vRaw = rawCells[2];
    } else continue;
    const name = cleanCell(cRaw), pTxt = cleanCell(pRaw), votes = parseNum(cleanCell(vRaw));
    const code = /United National Congress/i.test(pTxt) ? 'UNC'
      : /People's National Movement/i.test(pTxt) ? 'PNM'
      : /Tobago People's Party/i.test(pTxt) ? 'TPP'
      : /Patriotic Front/i.test(pTxt) ? 'PF' : 'OTH';
    const key = code !== 'OTH' ? code : /National Transformation/i.test(pTxt) ? 'NTA' : /Progressive Democratic/i.test(pTxt) ? 'PDP' : /Independent/i.test(pTxt) ? 'IND' : 'OTH';
    if (name && votes > 0) cur.cands.push({ name, code, key, votes });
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
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2025_Trinidad_and_Tobago_general_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  auditCountry('TT-2025', data, candD, { UNC: 26, PNM: 13, TPP: 2 });
  data.distUnitEn = 'constituencies';
  writeCountry('tt', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Trinidad_and_Tobago_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต ตรินิแดดฯ (EBC / วิกิพีเดีย)', srcEn: 'constituency results (EBC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปตรินิแดดและโตเบโก 2025 (14 เขต · 41 ที่นั่ง)', 'ผู้สมัครทุกคนรายเขต ตรินิแดดและโตเบโก 2025 (41 เขต)');
}

/* 3) BHUTAN (bt-2024) — 20 Dzongkhags · 47 Constituencies (Round 2 General Election) */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/bt-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['bt-2024'];
  const CONST_TO_DZ = {
    'Chokhor-Tang': 'Bumthang', 'Chumey-Ura': 'Bumthang',
    'Bongo-Chapcha': 'Chukha', 'Phuentsholing': 'Chukha',
    'Drujegang-Tseza': 'Dagana', 'Lhamoidzingkha-Tashiding': 'Dagana',
    'Khamaed-Lunana': 'Gasa', 'Khatoe-Laya': 'Gasa',
    'Bji-Katsho-Eusu': 'Haa', 'Somgbaykha': 'Haa',
    'Gangzur-Minjey': 'Lhuntse', 'Menbi-Tsenkhar': 'Lhuntse',
    'Drametse-Ngatshang': 'Mongar', 'Kengkhar-Weringla': 'Mongar', 'Mongar': 'Mongar',
    'Dogar-Shaba': 'Paro', 'Lamgong-Wangchang': 'Paro',
    'Khar-Yurung': 'Pemagatshel', 'Nanong-Shumar': 'Pemagatshel', 'Nganglam': 'Pemagatshel',
    'Kabji-Talo': 'Punakha', 'Lingmukha-Toewang': 'Punakha',
    'Dewathang-Gomdar': 'Samdrup Jongkhar', 'Jomotshangkha-Martshala': 'Samdrup Jongkhar',
    'Dopchuchen-Tading': 'Samtse', 'Phuentshopelri-Samtse': 'Samtse', 'Tashicholing': 'Samtse', 'Ugyentse-Yoeseltse': 'Samtse',
    'Gelephu': 'Sarpang', 'Shompangkha': 'Sarpang',
    'North Thimphu': 'Thimpu', 'South Thimphu': 'Thimpu',
    'Bartsham-Shongphu': 'Trashigang', 'Kanglung-Samkhar-Udzorong': 'Trashigang', 'Radhi-Sakten': 'Trashigang', 'Thrimshing': 'Trashigang', 'Wamrong': 'Trashigang',
    'Bumdeling-Jamkhar': 'Trashiyangtse', 'Khamdang-Ramjar': 'Trashiyangtse',
    'Dragteng-Langthel': 'Trongsa', 'Nubi-Tangsibji': 'Trongsa',
    'Kilkhorthang-Mendrelgang': 'Tsirang', 'Sergithang-Tsirang Toed': 'Tsirang',
    'Athang-Thedtsho': 'Wangdue Phodrang', 'Nisho-Sephu': 'Wangdue Phodrang',
    'Bardo-Trong': 'Zhemgang', 'Panbang': 'Zhemgang'
  };
  const wiki = b1.bt.text;
  const r2Start = wiki.indexOf('===By constituency – second round===');
  const tbl = wiki.slice(wiki.indexOf('{|', r2Start), wiki.indexOf('\n|}', r2Start));
  const parties = { PDP: { s: 'PDP', color: '#2563EB' }, BTP: { s: 'BTP', color: '#DC2626' } };

  const rawDivs = [];
  let cur = null;
  const flush = () => { if (cur && cur.cands.length) rawDivs.push(cur); cur = null; };
  for (const block of tbl.split(/\n\|-/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length) continue;
    let pLine, cLine, vLine;
    if (/rowspan="2"/.test(lines[0])) {
      flush();
      const cname = cleanCell(lines[0].slice(1));
      const region = CONST_TO_DZ[cname];
      if (!region) throw new Error('Unmapped BT: ' + cname);
      cur = { region, name: cname, cands: [] };
      pLine = lines[3]; cLine = lines[4]; vLine = lines[5];
    } else if (cur && lines.length >= 4) {
      pLine = lines[1]; cLine = lines[2]; vLine = lines[3];
    } else continue;
    const pTxt = cleanCell(pLine.slice(1));
    const name = cleanCell(cLine.slice(1));
    const votes = parseNum(cleanCell(vLine.slice(1)));
    const code = /People's Democratic Party/i.test(pTxt) ? 'PDP' : 'BTP';
    if (name && votes > 0) cur.cands.push({ name, code, key: code, votes });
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
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2023%E2%80%9324_Bhutanese_National_Assembly_election#By_constituency_%E2%80%93_second_round',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  auditCountry('BT-2024', data, candD, { PDP: 30, BTP: 17 });
  data.distUnitEn = 'constituencies';
  writeCountry('bt', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2023%E2%80%9324_Bhutanese_National_Assembly_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรอบสองรายเขต ภูฏาน (ECB / วิกิพีเดีย)', srcEn: 'second-round constituency results (ECB / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาผู้แทนฯ ภูฏาน 2024 (20 มณฑล · 47 เขต)', 'ผู้สมัครทุกคนรายเขต รอบชี้ขาด ภูฏาน 2024 (47 เขต)');
}

/* 4) BARBADOS (bb-2026) — 11 Parishes · 30 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/bb-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['bb-2026'];
  const mapConstToParish = cname => {
    if (/Bridgetown|St\.?\s*Michael/i.test(cname)) return 'Saint Michael';
    if (/Christ Church/i.test(cname)) return 'Christ Church';
    if (/St\.?\s*Philip/i.test(cname)) return 'Saint Philip';
    if (/St\.?\s*James/i.test(cname)) return 'Saint James';
    if (/St\.?\s*George/i.test(cname)) return 'Saint George';
    if (/St\.?\s*Thomas/i.test(cname)) return 'Saint Thomas';
    if (/St\.?\s*Peter/i.test(cname)) return 'Saint Peter';
    if (/St\.?\s*Lucy/i.test(cname)) return 'Saint Lucy';
    if (/St\.?\s*John/i.test(cname)) return 'Saint John';
    if (/St\.?\s*Joseph/i.test(cname)) return 'Saint Joseph';
    if (/St\.?\s*Andrew/i.test(cname)) return 'Saint Andrew';
    throw new Error('Unmapped BB: ' + cname);
  };
  const parties = {
    BLP: { s: 'BLP', color: '#DC2626' }, DLP: { s: 'DLP', color: '#EAB308' },
    FOD: { s: 'FOD', color: '#0284C7' }, PCP: { s: 'PCP', color: '#16A34A' },
    OTH: { s: 'Other', color: '#64748B' }
  };
  const sec = b1.bb.text.slice(b1.bb.text.indexOf('=== Results by constituency ==='));
  const rawDivs = [];
  for (const m of sec.matchAll(/====\s*([^=]+?)\s*====[\s\S]*?\{\{Election results([\s\S]*?)\n\}\}/g)) {
    const cname = m[1].trim(), body = m[2];
    const region = mapConstToParish(cname);
    const cands = [];
    for (let i = 1; i <= 8; i++) {
      const cm = body.match(new RegExp(`\\|\\s*cand${i}\\s*=([^|\\n}]+)`));
      const pm = body.match(new RegExp(`\\|party${i}\\s*=([^|\\n}]+)`));
      const vm = body.match(new RegExp(`\\|votes${i}\\s*=\\s*(\\d[\\d,]*)`));
      if (cm && pm && vm) {
        const name = cleanPlain(cm[1]);
        const pTxt = cleanPlain(pm[1]);
        const votes = parseNum(vm[1]);
        const code = /Barbados Labour Party/i.test(pTxt) ? 'BLP'
          : /Democratic Labour Party/i.test(pTxt) ? 'DLP'
          : /Friends of Democracy/i.test(pTxt) ? 'FOD'
          : /People's Coalition for Progress/i.test(pTxt) ? 'PCP' : 'OTH';
        const key = code !== 'OTH' ? code : /Independent/i.test(pTxt) ? 'IND' : 'OTH';
        cands.push({ name, code, key, votes });
      }
    }
    if (cands.length) rawDivs.push({ region, name: cname, cands });
  }
  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    div.cands.sort((a, b) => b.votes - a.votes);
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2026_Barbadian_general_election#Results_by_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  auditCountry('BB-2026', data, candD, { BLP: 30 });
  data.distUnitEn = 'constituencies';
  writeCountry('bb', '2026', data, {
    src: 'https://en.wikipedia.org/wiki/2026_Barbadian_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต บาร์เบโดส (EBC / วิกิพีเดีย)', srcEn: 'constituency results (EBC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปบาร์เบโดส 2026 (11 แพริช · 30 เขต)', 'ผู้สมัครทุกคนรายเขต บาร์เบโดส 2026 (30 เขต)');
}

// ล้างโค้ดวิกิพีเดียที่ติดมากับชื่อผู้สมัคร ต้องเรียกท้ายไฟล์เสมอ ไม่งั้นสร้างไฟล์ใหม่แล้วจะกลับมาอีก
require('./fix-data.js').run(['bb-2026']);
