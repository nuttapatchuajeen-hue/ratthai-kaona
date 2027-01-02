/* election/world/build-it-districts.js — ใส่ผลรายเขตเดี่ยว 147 เขต (Collegi Uninominali) ของอิตาลี (Camera 2022) ลงใน data/it-2022.js และสร้าง data/it-2022-cand.js
   ใช้: node build-it-districts.js <โฟลเดอร์ที่มี it-camera-2022.csv และ it-vda-camera.csv>
   ที่มา: กระทรวงมหาดไทยอิตาลี (Eligendo / DAIT) ผ่าน ondata/elezioni-politiche-2022 (CC-BY-4.0)
   ⚠ build-batch3.js เขียน it-2022.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/it-2022.js'), CAND = path.join(__dirname, 'data/it-2022-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-it-districts.js <dir>'); process.exit(1); }

function parseCsvLine(line) {
  const out = []; let cell = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const h = line[i];
    if (q) { if (h !== '"') cell += h; else if (line[i + 1] === '"') { cell += '"'; i++; } else q = false; }
    else if (h === '"') q = true;
    else if (h === ',') { out.push(cell); cell = ''; }
    else cell += h;
  }
  out.push(cell);
  return out;
}

const titleCase = s => (s || '').toLowerCase().replace(/(^|[\s'-])([a-z\u00e0-\u00ff])/g, (m, a, b) => a + b.toUpperCase()).trim();
const r1 = x => Math.round(x * 1000) / 10;

// Map CIRCOSCRIZIONE prefix → 20 IT geo region IDs
const REG_MAP = {
  'ABRUZZO': 'ABR', 'BASILICATA': 'BAS', 'CALABRIA': 'CAL', 'CAMPANIA': 'CAM',
  'EMILIA-ROMAGNA': 'EMR', 'FRIULI-VENEZIA GIULIA': 'FVG', 'LAZIO': 'LAZ', 'LIGURIA': 'LIG',
  'LOMBARDIA': 'LOM', 'MARCHE': 'MAR', 'MOLISE': 'MOL', 'PIEMONTE': 'PIE',
  'PUGLIA': 'PUG', 'SARDEGNA': 'SAR', 'SICILIA': 'SIC', 'TRENTINO-ALTO ADIGE': 'TAA',
  'TOSCANA': 'TOS', 'UMBRIA': 'UMB', 'VENETO': 'VEN'
};

// Map LISTA name → coalition/party code
function mapLista(lista) {
  const L = (lista || '').toUpperCase();
  if (/FRATELLI D'ITALIA|LEGA PER SALVINI|FORZA ITALIA|NOI MODERATI|CENTRODESTRA/.test(L)) return { bloc: 'CDX', key: 'CDX', s: 'Centrodestra (CDX)', color: '#1E3A8A' };
  if (/PARTITO DEMOCRATICO|ALLEANZA VERDI|PIÙ EUROPA|PIU' EUROPA|IMPEGNO CIVICO|VALLEE D'AOSTE|VALLÉE D'AOSTE|CENTROSINISTRA/.test(L)) return { bloc: 'CSX', key: 'CSX', s: 'Centrosinistra (CSX)', color: '#E11D48' };
  if (/MOVIMENTO 5 STELLE/.test(L)) return { bloc: 'M5S', key: 'M5S', s: 'M5S', color: '#F59E0B' };
  if (/AZIONE - ITALIA VIVA|AZIONE-ITALIA VIVA/.test(L)) return { bloc: 'AIV', key: 'AIV', s: 'Azione–IV', color: '#0EA5E9' };
  if (/SVP|SÜDTIROLER|PATT/.test(L)) return { bloc: 'OTH', key: 'SVP', s: 'SVP–PATT', color: '#16A34A' };
  if (/SUD CHIAMA NORD/.test(L)) return { bloc: 'OTH', key: 'SCN', s: 'Sud chiama Nord', color: '#F97316' };
  if (/ITALEXIT/.test(L)) return { bloc: 'OTH', key: 'ITX', s: 'Italexit', color: '#475569' };
  if (/UNIONE POPOLARE/.test(L)) return { bloc: 'OTH', key: 'UP', s: 'Unione Popolare', color: '#B91C1C' };
  if (/ITALIA SOVRANA/.test(L)) return { bloc: 'OTH', key: 'ISP', s: 'Italia Sovrana', color: '#7C3AED' };
  if (/VITA/.test(L)) return { bloc: 'OTH', key: 'VITA', s: 'Vita', color: '#0D9488' };
  return { bloc: 'OTH', key: 'OTH', s: titleCase(lista).slice(0, 24), color: '#64748B' };
}

const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['it-2022'];
const parties = {
  CDX: { s: 'Centrodestra', color: '#1E3A8A' },
  CSX: { s: 'Centrosinistra', color: '#E11D48' },
  M5S: { s: 'M5S', color: '#F59E0B' },
  AIV: { s: 'Azione–IV', color: '#0EA5E9' },
  SVP: { s: 'SVP–PATT', color: '#16A34A' },
  SCN: { s: 'Sud chiama Nord', color: '#F97316' },
  ITX: { s: 'Italexit', color: '#475569' },
  UP:  { s: 'Unione Popolare', color: '#B91C1C' },
  ISP: { s: 'Italia Sovrana', color: '#7C3AED' },
  VITA:{ s: 'Vita', color: '#0D9488' },
  OTH: { s: 'Altri', color: '#64748B' }
};

// 1) Aggregate 146 mainland uninominale collegi from it-camera-2022.csv
const collegi = new Map(); // collegioName -> { region, name, communes: Map(cod->{e,v}), cands: Map(candName->{bloc, key, seen:Set(cod), votes}) }
const raw = fs.readFileSync(path.join(dir, 'it-camera-2022.csv'), 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/);
for (let i = 1; i < lines.length; i++) {
  const ln = lines[i];
  if (!ln) continue;
  const r = parseCsvLine(ln);
  if (r.length < 16) continue;
  const cod = r[0], colUni = r[5], circ = r[6], cognome = r[9], nome = r[10], lista = r[12];
  const votanti = +r[13] || 0, elettori = +r[14] || 0, votiCand = +r[15] || 0;
  if (!colUni || !cognome) continue;

  const regKey = Object.keys(REG_MAP).find(k => circ.startsWith(k));
  if (!regKey) throw new Error('Unknown IT circ: ' + circ);
  const region = REG_MAP[regKey];

  let col = collegi.get(colUni);
  if (!col) { col = { region, name: colUni, communes: new Map(), cands: new Map() }; collegi.set(colUni, col); }
  if (!col.communes.has(cod)) col.communes.set(cod, { e: elettori, v: votanti });

  const candFull = `${titleCase(nome)} ${titleCase(cognome)}`.trim();
  const ml = mapLista(lista);
  let c = col.cands.get(candFull);
  if (!c) { c = { name: candFull, bloc: ml.bloc, key: ml.key, seen: new Set(), votes: 0 }; col.cands.set(candFull, c); }
  // Prefer major coalition tag if a candidate appears on multiple allied lists
  if (c.bloc === 'OTH' && ml.bloc !== 'OTH') { c.bloc = ml.bloc; c.key = ml.key; }
  if (!c.seen.has(cod)) {
    c.seen.add(cod);
    c.votes += votiCand;
  }
}

// 2) Aggregate 147th uninominale seat: Valle d'Aosta (VDA) from it-vda-camera.csv
const vdaRaw = fs.readFileSync(path.join(dir, 'it-vda-camera.csv'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
const vdaCands = new Map();
for (let i = 1; i < vdaRaw.length; i++) {
  if (!vdaRaw[i]) continue;
  const r = parseCsvLine(vdaRaw[i]);
  if (r.length < 4) continue;
  const cand = titleCase(r[1]), lista = r[2], voti = +r[3] || 0;
  const ml = mapLista(lista);
  let c = vdaCands.get(cand);
  if (!c) { c = { name: cand, bloc: ml.bloc, key: ml.key, votes: 0 }; vdaCands.set(cand, c); }
  c.votes += voti;
}
// Official VDA 2022 Eligendo stats: 98,187 eligible voters, 59,490 turnout (60.59%)
const vdaCol = {
  region: 'VDA', name: "VALLE D'AOSTA - U01 (AOSTA)",
  communes: new Map([['VDA', { e: 98187, v: 59490 }]]),
  cands: vdaCands
};
collegi.set(vdaCol.name, vdaCol);

const colList = [...collegi.values()].sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'it'));
const no = {}, d = {}, smdByBloc = {};

data.districts = colList.map(col => {
  const n = no[col.region] = (no[col.region] || 0) + 1;
  let e = 0, voters = 0;
  for (const cm of col.communes.values()) { e += cm.e; voters += cm.v; }
  const cands = [...col.cands.values()].sort((a, b) => b.votes - a.votes);
  const valid = cands.reduce((s, c) => s + c.votes, 0);
  const t = e > 0 ? Math.round(voters / e * 1e4) / 100 : 0;

  const w = cands[0], ru = cands[1];
  smdByBloc[w.bloc] = (smdByBloc[w.bloc] || 0) + 1;

  d[col.region + '|' + n] = {
    e, t, v: valid,
    u: 'https://elezionistorico.interno.gov.it/',
    c: cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
  };
  // Clean display name: "ABRUZZO - U01 (CHIETI)" -> "U01 Chieti"
  const nmClean = col.name.replace(/^[^-]+-\s*/, '').replace(/\(([^)]+)\)/, (_, p) => titleCase(p));
  return {
    region: col.region, no: n, name: nmClean,
    winner: w.name, code: w.bloc, votes: w.votes, pct: r1(w.votes / valid),
    runner: ru ? ru.name : '', runnerCode: ru ? ru.bloc : '', runnerPct: ru ? r1(ru.votes / valid) : null,
    lead: ru ? w.votes - ru.votes : w.votes
  };
});

// Official 2022 Camera 147 Uninominale breakdown: CDX 121, CSX 12, M5S 10, SVP 2, SCN 1, VDA(CSX) 1 -> CDX 121, CSX 13, M5S 10, OTH 3 = 147!
const totalCands = Object.values(d).reduce((s, x) => s + x.c.length, 0);
console.log(`IT 2022: ${data.districts.length}/147 Uninominale seats across ${Object.keys(no).length}/20 regions · ${totalCands} candidates`);
console.log('IT Uninominale by bloc:', smdByBloc);
if (data.districts.length !== 147 || Object.keys(no).length !== 20) process.exit(1);

data.distUnitEn = 'SMDs';
data.districtNoteTh = 'แสดงผลเขตเลือกตั้งเดี่ยว (Collegi Uninominali) ครบทั้ง 147 เขตใน 20 แคว้น (ส่วนอีก 245 ที่นั่งเป็นระบบบัญชีรายชื่อ และ 8 ที่นั่งชาวอิตาลีในต่างแดน)';
data.districtNoteEn = 'All 147 single-member constituencies (Collegi Uninominali) across 20 regions (plus 245 PR and 8 overseas seats = 400 total).';
data.sourceUrl = 'https://elezionistorico.interno.gov.it/';
data.sourceLabelTh = 'ผลเลือกตั้งทางการ กระทรวงมหาดไทยอิตาลี (Eligendo / DAIT)';
data.sourceLabelEn = 'Italian Ministry of the Interior (Eligendo / DAIT)';

fs.writeFileSync(DATA, '/* world/data/it-2022.js — ผลเลือกตั้งสภาผู้แทนฯ อิตาลี 2022 (20 แคว้น · 147 เขตเดี่ยว · รวม 400 ที่นั่ง) รายเขตสร้างจาก build-it-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['it-2022']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/it-2022-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งสภาผู้แทนฯ อิตาลี 2022 (${data.districts.length} เขต · ${totalCands} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: กระทรวงมหาดไทยอิตาลี (Eligendo / DAIT) ผ่าน ondata/elezioni-politiche-2022 (CC-BY-4.0)
   d["แคว้น|ลำดับ"] = { e: ผู้มีสิทธิ, t: ผู้มาใช้สิทธิ %, v: บัตรดี, u: ลิงก์ทางการ, c: [ชื่อผู้สมัคร, '', ขั้ว/พรรค, คะแนน, 0, 0] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['it-2022']={src:'https://elezionistorico.interno.gov.it/',
page:'https://elezionistorico.interno.gov.it/',srcTh:'คลังผลเลือกตั้งทางการ กระทรวงมหาดไทยอิตาลี',srcEn:'official archive, Italian Ministry of the Interior',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote it-2022.js and it-2022-cand.js!');
