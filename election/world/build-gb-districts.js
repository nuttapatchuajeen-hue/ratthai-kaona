/* election/world/build-gb-districts.js — ใส่ผลรายเขต 650 เขตของสหราชอาณาจักรลงใน data/gb-2024.js และสร้าง data/gb-2024-cand.js
   ใช้: node build-gb-districts.js <ไฟล์ csv>
   ไฟล์ csv = https://electionresults.parliament.uk/general-elections/6/candidacies.csv (Open Parliament Licence)
   ⚠ build-batch2.js เขียน gb-2024.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/gb-2024.js'), CAND = path.join(__dirname, 'data/gb-2024-cand.js');

function readCsv(file) {
  const t = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const out = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const h = t[i];
    if (q) { if (h !== '"') cell += h; else if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
    else if (h === '"') q = true;
    else if (h === ',') { row.push(cell); cell = ''; }
    else if (h === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += h;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  const head = out.shift();
  return out.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((k, i) => [k, r[i]])));
}

const REGION = { 'North East': 'NE', 'North West': 'NW', 'Yorkshire and The Humber': 'YH', 'East Midlands': 'EM', 'West Midlands': 'WM',
  'East of England': 'EE', 'London': 'LDN', 'South East': 'SE', 'South West': 'SW', 'Scotland': 'SCT', 'Wales': 'WLS', 'Northern Ireland': 'NIR' };
const CODE = { Lab: 'LAB', Con: 'CON', LD: 'LD', Green: 'GRN', RUK: 'REF', SNP: 'SNP', SF: 'SF', DUP: 'DUP', PC: 'PC',
  SDLP: 'SDLP', APNI: 'APNI', UUP: 'UUP', TUV: 'TUV', Ind: 'IND', Spk: 'SPK' };
// พรรคที่เพิ่มจาก partyMeta เดิม (เดิมรวมอยู่ใน OTH)
const EXTRA = {
  IND: { short: 'อิสระ', en: 'Independent', color: '#94A3B8' },
  SPK: { short: 'ประธานสภา (Speaker)', en: 'Speaker', color: '#64748B' },
  SDLP: { short: 'SDLP (ไอร์แลนด์เหนือ)', en: 'Social Democratic and Labour Party', color: '#2AA82C' },
  APNI: { short: 'อัลไลแอนซ์ (Alliance)', en: 'Alliance Party of Northern Ireland', color: '#F6CB2F' },
  UUP: { short: 'UUP (ไอร์แลนด์เหนือ)', en: 'Ulster Unionist Party', color: '#48A5EE' },
  TUV: { short: 'TUV (ไอร์แลนด์เหนือ)', en: 'Traditional Unionist Voice', color: '#0C3A6A' }
};
const LABEL = { LAB: 'Labour', CON: 'Con', LD: 'Lib Dem', GRN: 'Green', REF: 'Reform UK', SNP: 'SNP', SF: 'Sinn Féin', DUP: 'DUP',
  PC: 'Plaid Cymru', SDLP: 'SDLP', APNI: 'Alliance', UUP: 'UUP', TUV: 'TUV' };

const rows = readCsv(process.argv[2]);
const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['gb-2024'];
Object.assign(data.partyMeta, EXTRA);

const parties = {};
const codeOf = r => {
  if (r['Candidate is standing as Commons Speaker'] === 'true') return 'SPK';
  if (r['Candidate is standing as independent'] === 'true') return 'IND';
  const ab = r['Main party abbreviation'], name = r['Main party name'];
  if (!name) throw new Error('ไม่มีชื่อพรรค: ' + r['Constituency name'] + ' ' + r['Candidate family name']);
  const code = CODE[ab];
  if (code) { parties[code] = { s: LABEL[code], color: data.partyMeta[code].color }; return code; }
  const key = 'P' + r['Main party MNIS ID'];
  parties[key] = { s: name };
  return key;
};
const r1 = x => Math.round(x * 1000) / 10;

const seats = new Map();
rows.forEach(r => { const k = r['Constituency geographic code']; if (!seats.has(k)) seats.set(k, []); seats.get(k).push(r); });
const list = [...seats.values()].map(c => {
  c.sort((a, b) => a['Candidate result position'] - b['Candidate result position']);
  return { region: REGION[c[0]['English region name'] || c[0]['Country name']], name: c[0]['Constituency name'], c };
}).sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));

const no = {}, d = {};
data.districts = list.map(({ region, name, c }) => {
  const f = c[0], n = no[region] = (no[region] || 0) + 1;
  const valid = +f['Election valid vote count'];
  // ต้นทางมีชื่อที่เข้ารหัสซ้ำ 1 ชื่อ (Ã + U+0081 = Á)
  const person = r => (r['Candidate given name'] + ' ' + r['Candidate family name']).trim().replace(/\u00c3[\u0080-\u00bf]/g, s => Buffer.from(s, 'latin1').toString('utf8'));
  const cands = c.map(r => [person(r), '', codeOf(r), +r['Candidate vote count'], 0,
    r['Candidate is sitting MP'] === 'true' ? 1 : r['Candidate is former MP'] === 'true' ? 2 : 0]);
  const m = /^(\S+) (hold|gain from (\S+))$/.exec(f['Election result summary']);
  if (!m || CODE[m[1]] !== cands[0][2] || (m[3] && !CODE[m[3]])) throw new Error(name + ': ' + f['Election result summary']);
  d[region + '|' + n] = { e: +f.Electorate, t: Math.round(valid / f.Electorate * 1e4) / 100, v: valid,
    u: +f['Election URL'].split('/').pop(), c: cands };
  return { region, no: n, name, winner: cands[0][0], code: cands[0][2], votes: cands[0][3], pct: r1(cands[0][3] / valid),
    runner: cands[1][0], runnerCode: cands[1][2], runnerPct: r1(cands[1][3] / valid), lead: cands[0][3] - cands[1][3],
    status: CODE[m[1]] + ' ' + (m[3] ? 'gain from ' + CODE[m[3]] : 'hold') };
});

/* ตรวจ: คะแนนรวมรายเขต, ส่วนต่าง, ที่นั่งรายภูมิภาคและทั้งประเทศต้องตรงกับของเดิม */
const bad = [];
list.forEach(({ name, c }) => {
  const sum = c.reduce((s, r) => s + +r['Candidate vote count'], 0);
  if (sum !== +c[0]['Election valid vote count']) bad.push(`${name}: รวมผู้สมัคร ${sum} ≠ บัตรดี ${c[0]['Election valid vote count']}`);
  if (c[0]['Candidate vote count'] - c[1]['Candidate vote count'] !== +c[0].Majority) bad.push(name + ': majority');
});
const grp = code => ['IND', 'SPK', 'SDLP', 'APNI', 'UUP', 'TUV'].includes(code) ? 'OTH' : code;
const tally = ds => ds.reduce((m, x) => (m[grp(x.code)] = (m[grp(x.code)] || 0) + 1, m), {});
const same = (label, got, want) => new Set([...Object.keys(got), ...Object.keys(want)]).forEach(k => {
  if ((got[k] || 0) !== (want[k] || 0)) bad.push(`${label} ${k}: ทางการ ${got[k] || 0} · ไฟล์เดิม ${want[k] || 0}`);
});
same('ทั้งประเทศ', tally(data.districts), Object.fromEntries(data.standings.map(s => [s.code, s.total])));
Object.entries(data.regionStats).forEach(([id, st]) => {
  const ds = data.districts.filter(x => x.region === id);
  if (ds.length !== st.seats) bad.push(`${id}: ${ds.length} เขต ≠ ${st.seats}`);
  same(id, tally(ds), Object.fromEntries(st.mix.map(x => [x.code, x.seats])));
});
console.log(`${data.districts.length} เขต · ${rows.length} ผู้สมัคร · ไม่ตรง ${bad.length}`); bad.forEach(b => console.log('  ' + b));
if (bad.length && !process.argv.includes('--force')) process.exit(1);

data.distUnitEn = 'seats';
data.districtNoteTh = 'รักษา/พลิกที่นั่ง เทียบกับผลปี 2019 ที่คำนวณใหม่ตามเส้นแบ่งเขตปี 2024';
data.districtNoteEn = 'Hold/gain is measured against 2019 results recalculated for the 2024 boundaries.';
data.sourceUrl = 'https://electionresults.parliament.uk/general-elections/6';
data.sourceLabelTh = 'ผลเลือกตั้งทางการ รัฐสภาสหราชอาณาจักร';
data.sourceLabelEn = 'UK Parliament election results';
fs.writeFileSync(DATA, '/* world/data/gb-2024.js — ผลเลือกตั้งทั่วไปสหราชอาณาจักร 2024 (12 ภูมิภาค · 650 เขต) รายเขตสร้างจาก build-gb-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['gb-2024']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/gb-2024-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งทั่วไปสหราชอาณาจักร 2024 (${list.length} เขต · ${rows.length} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: UK Parliament election results https://electionresults.parliament.uk/general-elections/6 · Open Parliament Licence
   d["ภูมิภาค|ลำดับ"] = { e: ผู้มีสิทธิ, t: บัตรดี ÷ ผู้มีสิทธิ %, v: บัตรดี, u: เลขหน้าผลของเขต, c: [ชื่อ, '', พรรค, คะแนน, 0, 1 ส.ส. เดิม / 2 อดีต ส.ส.] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['gb-2024']={src:'https://electionresults.parliament.uk/general-elections/6',
page:'https://electionresults.parliament.uk/elections/',srcTh:'ผลทางการของเขตนี้ รัฐสภาสหราชอาณาจักร',srcEn:'official result for this constituency, UK Parliament',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
