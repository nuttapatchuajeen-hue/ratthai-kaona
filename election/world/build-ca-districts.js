/* election/world/build-ca-districts.js — ใส่ผลรายเขต 343 เขตของแคนาดา (28 เม.ย. 2025) ลงใน data/ca-2025.js และสร้าง data/ca-2025-cand.js
   ใช้: node build-ca-districts.js <โฟลเดอร์ csv>   (ต้องต่อเน็ต: อ่านสารบัญ elections.ca เพื่อจับคู่ลิงก์หน้าผลรายเขต)
     t12.csv, t11.csv = https://www.elections.ca/res/rep/off/ovrGE45/62/data_donnees/table_tableau12.csv และ table_tableau11.csv
     sum.csv = transposition_343_fed_summary.csv จาก open.canada.ca ชุด 08c4ffbc-c513-41a4-b741-d35b41b50c22 (ผลปี 2021 คำนวณใหม่ตามเส้นเขตใหม่)
   ⚠ build-batch2.js เขียน ca-2025.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/ca-2025.js'), CAND = path.join(__dirname, 'data/ca-2025-cand.js');
const BASE = 'https://www.elections.ca/res/rep/off/ovrGE45/';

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
  const head = out.shift().map(h => h.split('/')[0].trim());
  return out.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((k, i) => [k, r[i].trim()])));
}

const PROV = { 'Newfoundland and Labrador': 'NL', 'Prince Edward Island': 'PE', 'Nova Scotia': 'NS', 'New Brunswick': 'NB', 'Quebec': 'QC', 'Ontario': 'ON',
  'Manitoba': 'MB', 'Saskatchewan': 'SK', 'Alberta': 'AB', 'British Columbia': 'BC', 'Yukon': 'YT', 'Northwest Territories': 'NT', 'Nunavut': 'NU' };
// ชื่อพรรคในไฟล์ทางการ → [รหัส, ชื่อในตาราง]
const PARTY = {
  'Liberal': ['LIB', 'Liberal'], 'Conservative': ['CON', 'Con'], 'Bloc Québécois': ['BQ', 'Bloc'], 'NDP-New Democratic Party': ['NDP', 'NDP'], 'Green Party': ['GRN', 'Green'],
  'Independent': ['IND'], "People's Party - PPC": ['PPC', "People's Party"], 'Christian Heritage Party': ['CHP', 'Christian Heritage'],
  'Parti Rhinocéros Party': ['RHI', 'Rhinoceros'], 'Marxist-Leninist': ['ML', 'Marxist-Leninist'], 'Communist': ['COM', 'Communist'], 'Centrist': ['CEN', 'Centrist'],
  'Canadian Future Party': ['CFP', 'Canadian Future'], 'United Party of Canada (UP)': ['UP', 'United Party'], 'Libertarian': ['LBT', 'Libertarian'],
  'No Affiliation': ['NOA', 'No affiliation'], 'Animal Protection Party': ['APP', 'Animal Protection'], 'Marijuana Party': ['MJ', 'Marijuana Party']
};
const PREV = { 'Liberal Party of Canada': 'LIB', 'Conservative Party of Canada': 'CON', 'Bloc Québécois': 'BQ', 'New Democratic Party': 'NDP', 'Green Party of Canada': 'GRN' };
/* เลือกตั้งซ่อมหลัง 28 เม.ย. 2025 (ณ 1 ม.ค. 2027) ที่มา: https://en.wikipedia.org/wiki/By-elections_to_the_45th_Canadian_Parliament
   เขต: [วันไทย, วันอังกฤษ, ผู้ชนะ, พรรค, เหตุไทย, เหตุอังกฤษ] */
const A18 = ['18 ส.ค. 2025', '18 Aug 2025'], A13 = ['13 เม.ย. 2026', '13 Apr 2026'], A31 = ['31 ส.ค. 2026', '31 Aug 2026'], D7 = ['7 ธ.ค. 2026', '7 Dec 2026'];
const BYE = {
  'Battle River–Crowfoot': [...A18, 'Pierre Poilievre', 'Conservative'],
  'University–Rosedale': [...A13, 'Danielle Martin', 'Liberal'],
  'Scarborough Southwest': [...A13, 'Doly Begum', 'Liberal'],
  'Terrebonne': [...A13, 'Tatiana Auguste', 'Liberal', 'ศาลสูงสุดให้ผลปี 2025 เป็นโมฆะ', 'The Supreme Court voided the 2025 result'],
  'North Vancouver–Capilano': [...A31, 'Braeden Caley', 'Liberal'],
  'Beaches–East York': [...A31, 'Tanveer Shahnawaz', 'Liberal'],
  'Chicoutimi–Le Fjord': [...A31, 'Daniel Gobeil', 'Liberal'],
  'Saint-Hyacinthe–Bagot–Acton': [...D7, 'Chantal Soucy', 'Liberal'],
  'Scarborough North': [...D7, 'James Li', 'Liberal'],
  'Rosemont–La Petite-Patrie': [...D7, 'Pierre Céré', 'NDP'],
  'Laurier–Sainte-Marie': [...D7, 'Nimâ Machouf', 'NDP'],
  'Yorkton–Melville': [...D7, 'Nelson Pohl', 'Conservative'],
  'Brantford–Brant South–Six Nations': [...D7, "Joy O'Donnell", 'Liberal']
};
const NOTE = { 'Parry Sound–Muskoka': ['ที่นั่งว่างตั้งแต่ 30 พ.ย. 2026 รอเลือกตั้งซ่อม (วิกิพีเดีย)', 'Vacant since 30 Nov 2026, by-election pending (Wikipedia)'] };
Object.entries(BYE).forEach(([k, [th, en, who, party, whyTh, whyEn]]) => {
  NOTE[k] = [`${whyTh ? whyTh + ' · ' : ''}เลือกตั้งซ่อม ${th}: ${who} (${party}) ชนะ (วิกิพีเดีย)`, `${whyEn ? whyEn + ' · ' : ''}By-election ${en}: won by ${who} (${party}) (Wikipedia)`];
});
const r1 = x => Math.round(x * 1000) / 10;
const ridingName = s => s.split('/')[0].trim().replace(/--/g, '–');
const ACC = { acute: '\u0301', grave: '\u0300', circ: '\u0302', cedil: '\u0327', uml: '\u0308' };
const decode = s => s.replace(/&mdash;/g, '–').replace(/&#39;|&rsquo;/g, "'").replace(/&amp;/g, '&')
  .replace(/&([a-zA-Z])(acute|grave|circ|cedil|uml);/g, (m, l, k) => (l + ACC[k]).normalize('NFC'));

(async () => {
  const dir = process.argv[2], read = f => readCsv(path.join(dir, f));
  const t12 = read('t12.csv'), t11 = Object.fromEntries(read('t11.csv').map(r => [r['Electoral District Number'], r]));
  const before = Object.fromEntries(read('sum.csv').map(r => [r.FED_NUM, PREV[r.Estimated_First_Place_EN]]));
  const home = await (await fetch(BASE + 'home.html')).text(), page = {};
  for (const m of home.matchAll(/href="62\/(\d+)e\.html"[^>]*>([^<]*)/g)) {
    const t = decode(m[2]).trim();
    for (const p of Object.keys(PARTY)) { const i = t.indexOf(`(${p}) - `); if (i > 0) page[t.slice(i + p.length + 5).trim()] = +m[1]; }
  }

  const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
  const data = win.EWORLD_DATA['ca-2025'], bad = [];
  data.partyMeta.IND = { short: 'อิสระ', en: 'Independent', color: '#94A3B8' };

  const parties = {}, seats = {};
  t12.forEach(r => {
    const raw = r.Candidate, p = Object.keys(PARTY).find(k => raw.includes(` ${k}/`) || raw.endsWith(' ' + k));
    if (!p) throw new Error('แยกพรรคไม่ได้: ' + raw);
    const cut = raw.lastIndexOf(` ${p}/`) > 0 ? raw.lastIndexOf(` ${p}/`) : raw.length - p.length - 1;
    const left = raw.slice(0, p === 'Parti Rhinocéros Party' || p === 'Bloc Québécois' ? raw.indexOf(' ' + p) : cut);
    const [code, s] = PARTY[p];
    if (s) parties[code] = Object.assign({ s }, data.partyMeta[code] ? { color: data.partyMeta[code].color } : {});
    (seats[r['Electoral District Number']] = seats[r['Electoral District Number']] || []).push({
      name: left.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(), inc: /\*\*/.test(left) ? 1 : 0, code, votes: +r['Votes Obtained'], prov: PROV[r.Province.split('/')[0]], riding: ridingName(r['Electoral District Name']),
      maj: r.Majority });
  });

  const d = {}, no = {}, noted = new Set();
  data.districts = Object.entries(seats).map(([fed, c]) => ({ fed, c, region: c[0].prov, name: c[0].riding }))
    .sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en')).map(({ fed, c, region, name }) => {
      c.sort((a, b) => b.votes - a.votes);
      const s = t11[fed], valid = +s['Valid Ballots'], n = no[region] = (no[region] || 0) + 1, lead = c[0].votes - c[1].votes;
      const sum = c.reduce((t, x) => t + x.votes, 0);
      if (sum !== valid) bad.push(`${name}: รวมผู้สมัคร ${sum} ≠ บัตรดี ${valid}`);
      if (lead !== +c[0].maj) bad.push(`${name}: ส่วนต่าง ${lead} ≠ ${c[0].maj}`);
      const el = s['Elected Candidate'].split(',')[0].trim();
      if (!c[0].name.includes(el)) bad.push(`${name}: ผู้ชนะ ${c[0].name} ≠ ${s['Elected Candidate']}`);
      if (!page[name]) bad.push(`${name}: ไม่พบหน้าผล`);
      if (!before[fed]) bad.push(`${name}: ไม่มีผลปี 2021`);
      d[region + '|' + n] = { e: +s.Electors, t: Math.round(s['Total Ballots Cast'] / s.Electors * 1e4) / 100, v: valid, u: page[name] + 'e.html',
        c: c.map(x => [x.name, '', x.code, x.votes, 0, x.inc]) };
      if (NOTE[name]) { d[region + '|' + n].n = NOTE[name]; noted.add(name); }
      return { region, no: n, name, winner: c[0].name, code: c[0].code, votes: c[0].votes, pct: r1(c[0].votes / valid), runner: c[1].name, runnerCode: c[1].code,
        runnerPct: r1(c[1].votes / valid), lead, status: c[0].code + ' ' + (before[fed] === c[0].code ? 'hold' : 'gain from ' + before[fed]) };
    });

  Object.keys(NOTE).forEach(k => { if (!noted.has(k)) bad.push('หมายเหตุไม่เจอเขต ' + k); });
  const tally = ds => ds.reduce((m, x) => (m[x.code] = (m[x.code] || 0) + 1, m), {});
  const same = (label, got, want) => new Set([...Object.keys(got), ...Object.keys(want)]).forEach(k => {
    if ((got[k] || 0) !== (want[k] || 0)) bad.push(`${label} ${k}: ทางการ ${got[k] || 0} · ไฟล์เดิม ${want[k] || 0}`);
  });
  same('ทั้งประเทศ', tally(data.districts), Object.fromEntries(data.standings.map(s => [s.code, s.total])));
  Object.entries(data.regionStats).forEach(([id, st]) => {
    const ds = data.districts.filter(x => x.region === id);
    if (ds.length !== st.seats) bad.push(`${id}: ${ds.length} เขต ≠ ${st.seats}`);
    same(id, tally(ds), Object.fromEntries(st.mix.map(x => [x.code, x.seats])));
  });
  console.log(`${data.districts.length} เขต · ${t12.length} ผู้สมัคร · ส.ส. เดิม ${Object.values(seats).flat().filter(x => x.inc).length} · พลิก ${data.districts.filter(x => /gain/.test(x.status)).length} · ไม่ตรง ${bad.length}`);
  bad.forEach(b => console.log('  ' + b));
  if (bad.length && !process.argv.includes('--force')) process.exit(1);

  /* สัดส่วนคะแนนทั้งประเทศและรายรัฐจากผลทางการชุดเดียวกัน */
  const share = list => { const all = list.reduce((t, x) => t + x.votes, 0); return c => r1(list.filter(x => x.code === c).reduce((t, x) => t + x.votes, 0) / all); };
  const every = Object.values(seats).flat(), nat = share(every), log = [];
  data.standings.forEach(s => { const v = nat(s.code); if (v !== s.pct) log.push(`ประเทศ ${s.code} ${s.pct}→${v}`); s.pct = v; });
  Object.entries(data.regionStats).forEach(([id, st]) => { const f = share(every.filter(x => x.prov === id));
    st.candidates.forEach(c => { const v = f(c.code); if (v !== c.pct) log.push(`${id} ${c.code} ${c.pct}→${v}`); c.pct = v; }); });
  const tot = k => Object.values(t11).reduce((t, r) => t + +r[k], 0), turn = r1(tot('Total Ballots Cast') / tot('Electors'));
  if (turn !== data.turnout) log.push(`ใช้สิทธิ ${data.turnout}→${turn}`); data.turnout = turn;
  console.log('แก้ %:', log.join(' · ') || 'ไม่มี');

  data.distUnitEn = 'ridings';
  data.districtNoteTh = 'รักษา/พลิกที่นั่ง เทียบกับผลปี 2021 ที่ Elections Canada คำนวณใหม่ตามเส้นแบ่งเขตปัจจุบัน';
  data.districtNoteEn = 'Hold/gain is measured against 2021 results that Elections Canada recalculated for the current boundaries.';
  data.sourceUrl = BASE + 'home.html'; data.sourceLabelTh = 'ผลเลือกตั้งทางการ Elections Canada'; data.sourceLabelEn = 'Elections Canada official voting results';
  fs.writeFileSync(DATA, '/* world/data/ca-2025.js — ผลเลือกตั้งรัฐบาลกลางแคนาดา 2025 (13 รัฐ/ดินแดน · 343 เขต) รายเขตสร้างจาก build-ca-districts.js */\n' +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ca-2025']=" + JSON.stringify(data) + ';\n');
  fs.writeFileSync(CAND, `/* world/data/ca-2025-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งรัฐบาลกลางแคนาดา 2025 (343 เขต · ${t12.length} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: Elections Canada, Official Voting Results, 45th General Election (ตาราง 11, 12) ${BASE}home.html
   d["รัฐ|ลำดับ"] = { e: ผู้มีสิทธิ, t: อัตราใช้สิทธิ %, v: บัตรดี, u: หน้าผลของเขต, c: [ชื่อ, '', พรรค, คะแนน, 0, 1 = ส.ส. เดิม], n: [หมายเหตุไทย, อังกฤษ] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['ca-2025']={src:'${BASE}home.html',
page:'${BASE}62/',srcTh:'ผลทางการของเขตนี้ Elections Canada',srcEn:'official result for this riding, Elections Canada',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
})();
