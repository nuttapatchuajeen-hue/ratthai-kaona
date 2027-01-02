/* election/world/build-in-districts.js — ใส่ผลรายเขต 543 เขตของอินเดีย (Lok Sabha ชุดที่ 18) ลงใน data/in-2024.js และสร้าง data/in-2024-cand.js
   ใช้: node build-in-districts.js <โฟลเดอร์ csv>   ต้องมี ge24.csv, idp.csv, bye.csv และ build-in-meta.json (อยู่ข้างไฟล์นี้)
   ที่มา
   - ผลทางการ กกต.อินเดีย (ECI) รายงาน 33 Constituency Wise Detailed Result (PDF 622 หน้า · ตรวจคะแนนทุกคนกับ CSV แล้วตรงกัน)
     https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/33-Constituency-Wise-Detailed-Result.pdf
   - idp.csv  = India Data Portal (ODC-BY) คะแนน ผู้มีสิทธิ อายุ ชื่อพรรคเต็ม ผลปี 2019
     https://ckandev.indiadataportal.com/dataset/3271d593-7053-4672-8d1f-d24b57406e84/resource/591d5833-ab06-404a-936b-daba1a4f3c6d/download/constituency-wise-detailed-results-2019-2024.csv
   - ge24.csv, bye.csv = GE_2024.csv.gz และ GE_byelections_2022_2026.csv.gz จาก github.com/in-rolls/eci_results/tree/main/data/release (ชื่อย่อพรรคอิง TCPD)
   - build-in-meta.json = วิกิพีเดีย (ชื่อเขต/ชื่อผู้ชนะที่ใช้ทั่วไป เขตสงวน พรรคในขั้ว ผู้ชนะปี 2019) + เลขหน้า PDF + รหัสเขตของ idp.csv
   ⚠ build-asia1.js เขียน in-2024.js และ my-2022.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้กับ build-my-districts.js ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/in-2024.js'), CAND = path.join(__dirname, 'data/in-2024-cand.js');
const META = JSON.parse(fs.readFileSync(path.join(__dirname, 'build-in-meta.json'), 'utf8'));
const PDF = 'https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/33-Constituency-Wise-Detailed-Result.pdf';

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
const dir = process.argv[2], csv = f => readCsv(path.join(dir, f));
const ge = csv('ge24.csv'), idp = csv('idp.csv'), byes = csv('bye.csv');
const bad = [];
const r1 = x => Math.round(x * 1000) / 10;
const regionOf = s => s.replace(/_/g, ' ').replace(/ & /g, ' and ');

/* ---------- ชื่อคนและชื่อพรรค ---------- */
// ชื่อในบัตรของ ECI เป็นตัวพิมพ์ใหญ่ทั้งหมด → ขึ้นต้นคำด้วยตัวใหญ่
const nm = s => s.replace(/\u200d/g, '').replace(/^dr ?(\|+|:) */i, 'Dr. ').replace(/[\s\u00a0\u200b]+/g, ' ').trim().toLowerCase()
  .replace(/(^|[^a-z'’])([a-z])/g, (m, a, b) => a + b.toUpperCase())
  .replace(/(['’])([a-z])(?=[a-z]{2})/g, (m, a, b) => a + b.toUpperCase())
  .replace(/\b([SWD])\/O\b/g, m => m.toLowerCase()).replace(/\b(Alias|Urf)\b/g, m => m.toLowerCase())
  .replace(/ ([,)])/g, '$1').replace(/^" (.*?) "/, '"$1"');
const full = s => s.replace(/\s+/g, ' ').replace(/([a-z])\(/g, '$1 (').replace(/\)\(/g, ') (')
  .replace(/ (Of|And|The|To|Ke) /g, m => m.toLowerCase()).replace(/(['’])S\b/g, '$1s').replace(/\bMgr\b/g, 'MGR').replace(/^Ajsu\b/, 'AJSU').trim();
const LABEL = { AITC: 'TMC', CPM: 'CPI(M)', SHSUBT: 'SS(UBT)', ADMK: 'AIADMK', SHS: 'Shiv Sena', AAAP: 'AAP', NCPSP: 'NCP(SP)', TRS: 'BRS', LJPRV: 'LJP(RV)',
  'CPI(ML)(L)': 'CPI(ML)L', JnP: 'JSP', BHRTADVSIP: 'BAP', JKN: 'JKNC', ADAL: 'AD(S)', BOPF: 'BPF', ASPKR: 'ASP(KR)', AISF: 'ISF', RaLtP: 'RLP', VOTPP: 'VPP',
  HAMS: 'HAM(S)', AJSUP: 'AJSU', JKPDP: 'PDP', NPEP: 'NPP', ASMJTYP: 'AJP', KEC: 'KC', 'KEC(M)': 'KC(M)', RSHTLKM: 'RLM', CAPS: 'CAP', 'Twenty 20 Party': 'Twenty20',
  'Shiromani Akali Dal (Amritsar)(Simranjit Singh Mann)': 'SAD(A)', 'Dhesiya Makkal Kazhagam': 'DhMK', 'Jan Sangh Party': 'JnSP', 'Right to Recall Party': 'RTRP' };
const FULL = { YSRCP: 'YSR Congress Party', TDP: 'Telugu Desam Party', SHSUBT: 'Shiv Sena (Uddhav Balasaheb Thackeray)', JnP: 'Jana Sena Party', 'CPI(ML)(L)': 'Communist Party of India (Marxist–Leninist) Liberation',
  AMMK: 'Amma Makkal Munnetra Kazhagam', BOPF: "Bodoland People's Front", NPF: "Naga People's Front", UPPL: "United People's Party Liberal", JKPDP: "Jammu & Kashmir People's Democratic Party",
  JPC: "Jammu & Kashmir People's Conference", 'Shiromani Akali Dal (Amritsar)(Simranjit Singh Mann)': 'Shiromani Akali Dal (Amritsar)', 'Twenty 20 Party': 'Twenty 20 Party', 'RPI(A)': 'Republican Party of India (Athawale)' };
const abbr = s => s.replace(/\(.*?\)/g, ' ').split(/[\s-]+/).filter(w => /^[A-Za-z]/.test(w) && !/^(of|and|the|to)$/i.test(w)).map(w => w[0].toUpperCase()).join('');
// ป้ายพรรคที่มาเป็นชื่อเต็ม → ย่อจากอักษรตัวแรก (วงเล็บย่อด้วย)
const label = p => LABEL[p] || (p.length <= 10 && !/ /.test(p) ? p : abbr(p) + [...p.matchAll(/\((.*?)\)/g)].map(m => `(${abbr(m[1])})`).join(''));

/* ---------- ข้อมูลเดิมของเว็บ ---------- */
const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['in-2024'];
const MAIN = ['NDA', 'INDIA'], GREY = '#64748B';
const EXTRA = { YSRCP: 'YSR Congress Party (YSRCP)', AIMIM: 'AIMIM', ASPKR: 'Aazad Samaj Party (Kanshi Ram)', SAD: 'Shiromani Akali Dal (SAD)',
  VOTPP: 'Voice of the People Party (VPP)', ZPM: "Zoram People's Movement (ZPM)" };
Object.entries(EXTRA).forEach(([k, en]) => { data.partyMeta[k] = { short: label(k), en, color: GREY }; });
data.partyMeta.IND = { short: 'อิสระ', en: 'Independent', color: '#94A3B8' };
const color = a => a ? data.partyMeta[a].color : GREY;

/* ---------- จัดกลุ่มตามเขต ---------- */
const votes = r => +r.votes_secured_general + +r.votes_secured_postal;
const isNota = r => /^none of the above$|^nota$/i.test(r.candidate_name.trim());
const byPc = { 2019: {}, 2024: {} };
idp.forEach(r => { const o = byPc[r.year]; (o[r.pc_code] = o[r.pc_code] || []).push(r); });
const seats = {}; ge.forEach(r => { const k = regionOf(r.State_Name) + '|' + +r.Constituency_No; (seats[k] = seats[k] || []).push(r); });
Object.keys(seats).forEach(k => { if (!META[k]) bad.push('ไม่มีใน build-in-meta.json: ' + k); });

/* ผู้ชนะปี 2019: ชื่อพรรคใน idp.csv → ป้าย + ขั้วตอนนั้น (NDA 353 · UPA 91) */
const P19 = { 'Bharatiya Janata Party': 'BJP/NDA', 'Shivsena': 'Shiv Sena/NDA', 'Janata Dal (United)': 'JD(U)/NDA', 'Lok Jan Shakti Party': 'LJP/NDA', 'Apna Dal (Soneylal)': 'AD(S)/NDA', 'Shiromani Akali Dal': 'SAD/NDA',
  'All India Anna Dravida Munnetra Kazhagam': 'AIADMK/NDA', 'Ajsu Party': 'AJSU/NDA', 'Rashtriya Loktantrik Party': 'RLP/NDA', 'Nationalist Democratic Progressive Party': 'NDPP/NDA', 'Mizo National Front': 'MNF/NDA', "National People'S Party": 'NPP/NDA',
  'Indian National Congress': 'INC/UPA', 'Dravida Munnetra Kazhagam': 'DMK/UPA', 'Nationalist Congress Party': 'NCP/UPA', 'Indian Union Muslim League': 'IUML/UPA', 'Jammu & Kashmir National Conference': 'JKNC/UPA', 'Jharkhand Mukti Morcha': 'JMM/UPA',
  'Kerala Congress (M)': 'KC(M)/UPA', 'Revolutionary Socialist Party': 'RSP/UPA', 'Viduthalai Chiruthaigal Katchi': 'VCK/UPA',
  'All India Trinamool Congress': 'TMC', 'Yuvajana Sramika Rythu Congress Party': 'YSRCP', 'Biju Janata Dal': 'BJD', 'Bahujan Samaj Party': 'BSP', 'Telangana Rashtra Samithi': 'TRS', 'Samajwadi Party': 'SP', 'Independent': 'IND', 'Telugu Desam': 'TDP',
  'Communist Party Of India (Marxist)': 'CPI(M)', 'All India Majlis-E-Ittehadul Muslimeen': 'AIMIM', 'Communist Party Of India': 'CPI', 'Aam Aadmi Party': 'AAP', 'Sikkim Krantikari Morcha': 'SKM', 'Naga Peoples Front': 'NPF',
  'All India United Democratic Front': 'AIUDF', 'Janata Dal (Secular)': 'JD(S)' };

const parties = {};
const winner19 = {}, sum19 = { NDA: 0, UPA: 0, '-': 0 };
Object.entries(byPc[2019]).forEach(([pc, l]) => {
  const c = l.filter(r => !isNota(r)).sort((a, b) => votes(b) - votes(a))[0], tag = P19[c.party_name.replace(/\s+/g, ' ').trim()];
  if (!tag) { bad.push('พรรคปี 2019: ' + c.party_name); return; }
  const [s, sub] = tag.split('/'), key = s === 'IND' ? 'IND' : s + "'19";
  sum19[sub || '-']++;
  winner19[pc] = { c, key, s, sub, pct: r1(votes(c) / l.reduce((t, r) => t + votes(r), 0)) };
});
if (sum19.NDA !== 353 || sum19.UPA !== 91 || sum19['-'] !== 99) bad.push('ขั้วปี 2019 ' + JSON.stringify(sum19));
const use19 = w => {
  if (w.key !== 'IND' && !parties[w.key]) parties[w.key] = { s: w.s, ...(w.sub && { sub: w.sub }), color: w.sub === 'NDA' ? color('NDA') : w.sub === 'UPA' ? color('INDIA') : GREY };
  return w.key;
};

/* ---------- หมายเหตุรายเขต ---------- */
const MTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (d, m) => { const [y, mo, dd] = d.split('-'); return `${+dd} ${m[mo - 1]} ${y}`; };
const ASOF = '2027-01-01';
const RES = { SC: ['เขตสงวน (SC): ผู้สมัครต้องมาจากกลุ่มวรรณะที่กฎหมายขึ้นบัญชีคุ้มครอง', 'Reserved seat (SC): candidates must belong to a Scheduled Caste'],
  ST: ['เขตสงวน (ST): ผู้สมัครต้องมาจากกลุ่มชนเผ่าที่กฎหมายขึ้นบัญชีคุ้มครอง', 'Reserved seat (ST): candidates must belong to a Scheduled Tribe'] };
const REDRAWN = { Assam: 2023, 'Jammu and Kashmir': 2022 };
const NOTE = {
  'Gujarat|24': ['ไม่มีการลงคะแนน: ใบสมัครของ INC ถูกปฏิเสธและผู้สมัครที่เหลือถอนตัว Mukesh Dalal (BJP) จึงได้รับเลือกโดยไม่มีคู่แข่งเมื่อ 22 เม.ย. 2024',
    'No vote was held: the INC nomination was rejected and the other candidates withdrew, so Mukesh Dalal (BJP) was elected unopposed on 22 Apr 2024'],
  'Madhya Pradesh|26': ['ผู้สมัคร INC ถอนตัวก่อนวันเลือกตั้ง ช่อง "ไม่เลือกใคร" (NOTA) จึงได้คะแนนมากกว่าผู้สมัครที่แพ้ทุกคน',
    'The INC candidate withdrew before polling day, and "None of the above" (NOTA) outpolled every losing candidate'],
  'Uttar Pradesh|36': ['Rahul Gandhi ชนะทั้งที่นี่และ Wayanad แล้วเลือกเก็บที่นี่', 'Rahul Gandhi won both here and in Wayanad, and kept this seat']
};
// เลือกตั้งซ่อม [ชื่อเขตใน bye.csv, วันลงคะแนน, ชื่อผู้ชนะ, สาเหตุไทย, สาเหตุอังกฤษ]
const BYE = {
  'Kerala|4': ['WAYANAD', '2024-11-13', 'Priyanka Gandhi Vadra', 'Rahul Gandhi เลือกเก็บเขต Rae Bareli', 'Rahul Gandhi kept Rae Bareli instead'],
  'Maharashtra|16': ['NANDED', '2024-11-20', 'Ravindra Vasantrao Chavan', 'Vasantrao Chavan เสียชีวิต', 'Vasantrao Chavan died'],
  'Assam|9': ['NAGAON', '2026-10-06', 'Devasish Sharma', 'Pradyut Bordoloi ลาออก', 'Pradyut Bordoloi resigned']
};
// ที่นั่งว่าง [วันที่ว่าง, ไทย, อังกฤษ] — แก้เมื่อมีเลือกตั้งซ่อม
const VACANT = {
  'West Bengal|18': ['2024-09-25', 'Haji Nurul Islam เสียชีวิต', 'Haji Nurul Islam died'],
  'Meghalaya|1': ['2026-02-19', 'Ricky A. J. Syngkon เสียชีวิต', 'Ricky A. J. Syngkon died'],
  'Jammu and Kashmir|2': ['2026-11-03', 'Aga Syed Ruhullah Mehdi ลาออก', 'Aga Syed Ruhullah Mehdi resigned'],
  'West Bengal|30': ['2026-12-01', 'Abhijit Gangopadhyay เสียชีวิต', 'Abhijit Gangopadhyay died']
};
const CHECK = { 'Kerala|4': 'Wayanad', 'Maharashtra|16': 'Nanded', 'Assam|9': 'Nagaon', 'West Bengal|18': 'Basirhat', 'Meghalaya|1': 'Shillong', 'Jammu and Kashmir|2': 'Srinagar', 'West Bengal|30': 'Tamluk',
  'Gujarat|24': 'Surat', 'Madhya Pradesh|26': 'Indore', 'Uttar Pradesh|36': 'Rae Bareli' };
Object.entries(CHECK).forEach(([k, n]) => { if (!META[k] || META[k].n !== n) bad.push(`หมายเหตุผิดเขต ${k}: ${META[k] && META[k].n} ≠ ${n}`); });
function notes(key, region) {
  const th = [], en = [], add = a => { th.push(a[0]); en.push(a[1]); };
  if (NOTE[key]) add(NOTE[key]);
  const b = BYE[key];
  if (b) {
    const l = byes.filter(r => r.Constituency_Name === b[0] && r.Year === b[1].slice(0, 4)).sort((x, y) => y.Votes - x.Votes), pct = r1(l[0].Votes / l.reduce((t, r) => t + +r.Votes, 0)).toFixed(1);
    if (regionOf(l[0].State_Name) !== region) bad.push('เลือกตั้งซ่อมผิดรัฐ ' + key);
    add([`เลือกตั้งซ่อม ${day(b[1], MTH)} (${b[3]}): ${b[2]} (${label(l[0].Party)}) ชนะ ได้ ${pct}%`, `By-election ${day(b[1], MEN)} (${b[4]}): won by ${b[2]} (${label(l[0].Party)}) with ${pct}%`]);
  }
  const v = VACANT[key];
  if (v) add([`ที่นั่งว่างตั้งแต่ ${day(v[0], MTH)} (${v[1]}) ยังไม่มีเลือกตั้งซ่อม ข้อมูล ณ ${day(ASOF, MTH)}`, `Seat vacant since ${day(v[0], MEN)} (${v[2]}); no by-election held as of ${day(ASOF, MEN)}`]);
  if (META[key].r) add(RES[META[key].r]);
  if (REDRAWN[region]) add([`แบ่งเขตใหม่ปี ${REDRAWN[region]} จึงเทียบกับผู้ชนะปี 2019 ไม่ได้`, `Boundaries were redrawn in ${REDRAWN[region]}, so the 2019 winner cannot be compared`]);
  return th.length ? [th.join(' · '), en.join(' · ')] : null;
}

/* ---------- สร้างรายเขต ---------- */
const z = s => s.toLowerCase().replace(/[^a-z]/g, '');
const d = {}, tot = { e: 0, polled: 0, all: 0, n: 0, NDA: 0, INDIA: 0, OTH: 0 }, labelUse = {};
const order = data.regionStats, regions = Object.keys(order);
data.districts = Object.entries(META).sort((a, b) => {
  const [x, i] = a[0].split('|'), [y, j] = b[0].split('|'); return regions.indexOf(x) - regions.indexOf(y) || i - j;
}).map(([key, m]) => {
  const [region, no] = key.split('|'), name = m.n + (m.r ? ` (${m.r})` : ''), n = notes(key, region), out = { region, no: +no, name };
  const blocOf = p => (m.nda || []).includes(p) ? 'NDA' : (m.ind || []).includes(p) ? 'INDIA' : '';
  const w19 = REDRAWN[region] ? null : winner19[m.pc];
  const prev = w19 && [m.same ? m.w : m.p, use19(w19), votes(w19.c), w19.pct, m.same ? 1 : 0];
  if (w19 && !prev[0]) bad.push('ไม่มีชื่อผู้ชนะปี 2019 ' + key);
  const x = {};
  if (!seats[key]) {   // Surat: ไม่มีคู่แข่ง ไม่มีการลงคะแนน
    if (key !== 'Gujarat|24') bad.push('ไม่มีคะแนน ' + key);
    Object.assign(x, { un: 1, n, p: prev, u: 'https://en.wikipedia.org/wiki/Surat_Lok_Sabha_constituency', s: ['วิกิพีเดีย: เขต Surat', 'Wikipedia: Surat constituency'] });
    d[key] = x;
    return Object.assign(out, { winner: m.w, code: 'NDA', party: 'BJP', un: 1 });
  }
  const rows = seats[key].map(r => ({ r, v: Math.round(r.Votes) })).sort((a, b) => b.v - a.v);
  const info = (byPc[2024][m.pc] || []).slice(), e = Math.round(rows[0].r.Electors);
  if (info.length !== rows.length || +info[0].total_electors !== e) bad.push(`${key}: ผู้สมัคร/ผู้มีสิทธิไม่ตรงกันระหว่าง 2 ชุด`);
  rows.forEach(o => {   // จับคู่คนเดียวกันในอีกชุดด้วยคะแนน แล้วตามด้วยชื่อ
    const same = info.filter(r => votes(r) === o.v), hit = same.find(r => z(r.candidate_name) === z(o.r.Candidate)) || same[0];
    if (!hit) { bad.push(`${key}: ไม่พบ ${o.r.Candidate} ${o.v}`); return; }
    info.splice(info.indexOf(hit), 1); o.age = Math.max(0, Math.round(+hit.age || 0)); o.full = hit.party_name;
  });
  const v = rows.reduce((t, o) => t + o.v, 0), nota = rows.find(o => o.r.Party === 'NOTA'), cs = rows.filter(o => o !== nota), ref = byPc[2024][m.pc][0];
  if (!nota) bad.push(key + ': ไม่มี NOTA');
  if (v - nota.v !== +ref.valid_votes) bad.push(`${key}: บัตรดี ${v - nota.v} ≠ ${ref.valid_votes}`);
  const keyOf = o => {
    const p = o.r.Party; if (p === 'IND') return 'IND';
    const bloc = blocOf(p), f = FULL[p] || full(o.full);
    let k = bloc ? p + '/' + bloc : p;
    const twin = parties[k] && z(parties[k].fn) !== z(f);   // ป้ายเดียวกันแต่คนละพรรค
    if (twin) k += '~' + f;
    if (!parties[k]) parties[k] = { s: twin ? abbr(f) : label(p), ...(bloc && { sub: bloc }), fn: f, color: color(bloc) };
    (labelUse[label(p)] = labelUse[label(p)] || new Set()).add(p + ' = ' + f);
    return k;
  };
  cs.forEach(o => { const b = blocOf(o.r.Party) || 'OTH'; tot[b] += o.v; });
  tot.OTH += nota.v; tot.all += v; tot.e += e; tot.polled += +ref.total_votes_polled; tot.n += cs.length;
  Object.assign(x, { e, t: Math.round(ref.total_votes_polled / e * 1e4) / 100, v, c: cs.concat(nota).map(o => o === nota ? ['', '', 'NOTA', o.v, 0, 0] : [nm(o.r.Candidate), '', keyOf(o), o.v, o.age, 0]) });
  if (n) x.n = n;
  if (prev) x.p = prev;
  x.u = '#page=' + m.pg;
  d[key] = x;
  const codeOf = o => blocOf(o.r.Party) || o.r.Party, known = c => data.partyMeta[c] ? c : 'OTH', c0 = codeOf(cs[0]);
  if (!data.partyMeta[c0]) bad.push('ผู้ชนะไม่มีสี: ' + key + ' ' + c0);
  Object.assign(out, { winner: m.w, code: c0, votes: cs[0].v, pct: r1(cs[0].v / v), runner: nm(cs[1].r.Candidate), runnerCode: known(codeOf(cs[1])), runnerPct: r1(cs[1].v / v), lead: cs[0].v - cs[1].v });
  if (MAIN.includes(c0)) out.party = label(cs[0].r.Party);
  return out;
});
parties.NOTA = { s: 'NOTA', color: '#CBD5E1', none: 1 };

/* ---------- ตรวจกับที่นั่งเดิมในเว็บ ---------- */
const fold = c => MAIN.includes(c) ? c : 'OTH';
const tally = ds => ds.reduce((o, x) => { const k = fold(x.code); o[k] = (o[k] || 0) + 1; return o; }, {});
const same = (lab, got, want) => new Set([...Object.keys(got), ...Object.keys(want)]).forEach(k => {
  if ((got[k] || 0) !== (want[k] || 0)) bad.push(`${lab} ${k}: ชุดใหม่ ${got[k] || 0} · ไฟล์เดิม ${want[k] || 0}`);
});
if (data.districts.length !== 543) bad.push('จำนวนเขต ' + data.districts.length);
same('ทั้งประเทศ', tally(data.districts), Object.fromEntries(data.standings.map(s => [s.code, s.total])));
Object.entries(order).forEach(([id, st]) => {
  const ds = data.districts.filter(x => x.region === id);
  if (ds.length !== st.seats) bad.push(`${id}: ${ds.length} เขต ≠ ${st.seats}`);
  if (ds.some((x, i) => x.no !== i + 1)) bad.push(id + ': เลขเขตไม่ต่อเนื่อง');
  same(id, tally(ds), Object.fromEntries(st.mix.map(x => [x.code, x.seats])));
});
console.log(`${data.districts.length} เขต · ${tot.n} ผู้สมัครที่ลงคะแนน + ไม่มีคู่แข่ง 1 · คะแนนรวม NOTA ${tot.all} · ผู้ชนะซ้ำปี 2019 ${Object.values(d).filter(x => x.p && x.p[4]).length} · ไม่ตรง ${bad.length}`); bad.forEach(b => console.log('  ' + b));
if (process.argv.includes('--labels')) console.log('ป้ายซ้ำคนละพรรค:\n' + Object.entries(labelUse).filter(([, s]) => s.size > 1).map(([l, s]) => l + ': ' + [...s].join(' | ')).join('\n'));
if (bad.length && !process.argv.includes('--force')) process.exit(1);

/* ---------- ยอดประเทศจากชุดเดียวกัน ---------- */
data.standings.forEach(s => { s.pct = r1(tot[s.code] / tot.all); });
data.turnout = Math.round(tot.polled / tot.e * 1000) / 10;
data.distUnitEn = 'seats';
data.districtNoteTh = '% คิดจากคะแนนทั้งหมดรวมช่อง "ไม่เลือกใคร" (NOTA) · NDA/INDIA = ขั้วตอนเลือกตั้ง บางเขตพรรคขั้วเดียวกันแข่งกันเอง · อายุ ชื่อพรรค และผลปี 2019: India Data Portal · ขั้วและชื่อผู้ชนะ: วิกิพีเดีย';
data.districtNoteEn = 'Percentages are shares of all votes, including "None of the above" (NOTA). NDA/INDIA = alliance at the election; allies ran against each other in some seats. Ages, party names and 2019 results: India Data Portal. Alliances and winners’ names: Wikipedia.';
console.log(JSON.stringify(data.standings), 'ผู้มาใช้สิทธิ', data.turnout, tot.polled, tot.e);

fs.writeFileSync(DATA, '/* world/data/in-2024.js — ผลเลือกตั้ง Lok Sabha อินเดีย 2024 (36 รัฐ/ดินแดน · 543 ที่นั่ง) รายเขตสร้างจาก build-in-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['in-2024']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/in-2024-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้ง Lok Sabha อินเดีย 2024 (543 เขต · ${tot.n + 1} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: รายงานทางการ กกต.อินเดีย (ECI) ฉบับ 33 · India Data Portal (ODC-BY) · in-rolls/eci_results (ชื่อย่อพรรคอิง TCPD) · วิกิพีเดีย (ขั้ว ผู้ชนะปี 2019)
   d["รัฐ|เลขเขต"] = { e: ผู้มีสิทธิ, t: อัตราใช้สิทธิ %, v: คะแนนรวม NOTA, c: [ชื่อ, '', พรรค/ขั้ว, คะแนน, อายุ, 0] (แถวสุดท้าย = NOTA),
   p: ผู้ชนะปี 2019 [ชื่อ, พรรค, คะแนน, %, 1 = คนเดียวกับปี 2024], n: [หมายเหตุไทย, อังกฤษ], u: หน้าใน PDF, un: 1 = ไม่มีคู่แข่ง } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['in-2024']={src:'${PDF}',
page:'${PDF}',srcTh:'รายงานผลทางการ กกต.อินเดีย (PDF 4.3 MB)',srcEn:'Official report, Election Commission of India (PDF, 4.3 MB)',
validTh:'คะแนนรวม NOTA',validEn:'Votes incl. NOTA',prevYear:'2019',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
