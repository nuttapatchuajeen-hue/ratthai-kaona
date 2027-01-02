/* election/world/build-nz-districts.js — ใส่ผลรายเขต 71 เขตเลือกตั้ง (64 ทั่วไป + 7 เมารี) ของนิวซีแลนด์ (2026) ลงใน data/nz-2026.js และสร้าง data/nz-2026-cand.js
   ใช้: node build-nz-districts.js <โฟลเดอร์ที่มี nz-electorates.json และ nz-2026-wiki.json>
   ที่มา: Electoral Commission New Zealand (electionresults.govt.nz · 2026) ผ่านวิกิพีเดียภาษาอังกฤษ
   ⚠ build-batch7.js เขียน nz-2026.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/nz-2026.js'), CAND = path.join(__dirname, 'data/nz-2026-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-nz-districts.js <dir>'); process.exit(1); }

const nzPages = JSON.parse(fs.readFileSync(path.join(dir, 'nz-electorates.json'), 'utf8'));
const nz26Wiki = Object.values(JSON.parse(fs.readFileSync(path.join(dir, 'nz-2026-wiki.json'), 'utf8')).query.pages)[0].revisions[0].slots.main['*'];
const names26 = [...new Set([...nz26Wiki.matchAll(/\|\s*electorate\s*=\s*([^\n|}]+)/gi)].map(m => m[1].trim()))];

const cleanWiki = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{[^}]+\}\}/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const normStr = s => cleanWiki(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parsePct = s => +(String(s || '').replace(/[^\d.]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

// Exact 64 General + 7 Māori Electorates → 16 NZ Regions
const ELEC_TO_REG = {
  'northland': 'NTL', 'whangarei': 'NTL', 'te tai tokerau': 'NTL',
  'auckland central': 'AUK', 'botany': 'AUK', 'east coast bays': 'AUK', 'epsom': 'AUK',
  'glendene': 'AUK', 'henderson': 'AUK', 'kaipara ki mahurangi': 'AUK', 'mangere': 'AUK',
  'manurewa': 'AUK', 'maungakiekie': 'AUK', 'mount albert': 'AUK', 'mount roskill': 'AUK',
  'north shore': 'AUK', 'northcote': 'AUK', 'otahuhu': 'AUK', 'pakuranga': 'AUK',
  'papakura': 'AUK', 'takanini': 'AUK', 'tamaki': 'AUK', 'upper harbour': 'AUK',
  'waitakere': 'AUK', 'whangaparaoa': 'AUK', 'tamaki makaurau': 'AUK',
  'coromandel': 'WKO', 'hamilton east': 'WKO', 'hamilton west': 'WKO',
  'port waikato': 'WKO', 'taupo': 'WKO', 'waikato': 'WKO', 'hauraki waikato': 'WKO',
  'mt maunganui': 'BOP', 'mount maunganui': 'BOP', 'rotorua': 'BOP', 'tauranga': 'BOP', 'waiariki': 'BOP',
  'east cape': 'GIS', 'east coast': 'GIS',
  'napier': 'HKB', 'tukituki': 'HKB', 'ikaroa rawhiti': 'HKB',
  'new plymouth': 'TKI', 'taranaki king country': 'TKI',
  'palmerston north': 'MWT', 'rangitikei': 'MWT', 'whanganui': 'MWT', 'te tai hauauru': 'MWT',
  'hutt south': 'WGN', 'kapiti': 'WGN', 'kenepuru': 'WGN', 'remutaka': 'WGN',
  'wairarapa': 'WGN', 'wellington bays': 'WGN', 'wellington north': 'WGN', 'ohariu': 'WGN', 'mana': 'WGN',
  'nelson': 'NSN', 'kaikoura': 'MBH', 'west coast tasman': 'WTC',
  'banks peninsula': 'CAN', 'christchurch central': 'CAN', 'christchurch east': 'CAN',
  'ilam': 'CAN', 'rangitata': 'CAN', 'selwyn': 'CAN', 'waimakariri': 'CAN', 'wigram': 'CAN', 'te tai tonga': 'CAN',
  'dunedin': 'OTA', 'taieri': 'OTA', 'waitaki': 'OTA',
  'invercargill': 'STL', 'southland': 'STL'
};

const MAORI_SEATS = new Set(['te tai tokerau', 'tamaki makaurau', 'hauraki waikato', 'waiariki', 'ikaroa rawhiti', 'te tai hauauru', 'te tai tonga']);

const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['nz-2026'];
if (!data.partyMeta.OTH) data.partyMeta.OTH = { short: 'พรรคอื่น / อิสระ', en: 'Other / Independent', color: '#64748B' };

const parties = {
  NAT: { s: 'National', color: '#1D4ED8' }, LAB: { s: 'Labour', color: '#DC2626' },
  GRN: { s: 'Green', color: '#16A34A' }, ACT: { s: 'ACT', color: '#EAB308' },
  NZF: { s: 'NZ First', color: '#1E293B' }, TOP: { s: 'Opportunity', color: '#0EA5E9' },
  TPM: { s: 'Te Pāti Māori', color: '#991B1B' }, TTTP: { s: 'Te Tai Tokerau', color: '#0D9488' },
  ALCP:{ s: 'Legalise Cannabis', color: '#22C55E' }, NZL: { s: 'NZ Loyal', color: '#7C3AED' },
  VIS: { s: 'Vision NZ', color: '#F97316' }, OTH: { s: 'Other', color: '#64748B' }
};

function mapNZParty(raw) {
  const s = cleanWiki(raw).toLowerCase();
  if (/national party/.test(s)) return { code: 'NAT', key: 'NAT' };
  if (/labour party/.test(s)) return { code: 'LAB', key: 'LAB' };
  if (/green party/.test(s)) return { code: 'GRN', key: 'GRN' };
  if (/\bact\b/.test(s)) return { code: 'ACT', key: 'ACT' };
  if (/new zealand first|nz first/.test(s)) return { code: 'NZF', key: 'NZF' };
  if (/opportunity|opportunities/.test(s)) return { code: 'TOP', key: 'TOP' };
  if (/māori|maori/.test(s)) return { code: 'TPM', key: 'TPM' };
  if (/te tai tokerau/.test(s)) return { code: 'OTH', key: 'TTTP' };
  if (/cannabis/.test(s)) return { code: 'OTH', key: 'ALCP' };
  if (/loyal/.test(s)) return { code: 'OTH', key: 'NZL' };
  if (/vision/.test(s)) return { code: 'OTH', key: 'VIS' };
  if (/independent/.test(s)) return { code: 'OTH', key: 'IND' };
  return { code: 'OTH', key: 'OTH' };
}

function parseTemplates(block) {
  const out = [];
  let i = 0;
  while (i < block.length) {
    const start = block.indexOf('{{', i);
    if (start < 0) break;
    let depth = 0, j = start;
    while (j < block.length) {
      if (block[j] === '{' && block[j + 1] === '{') { depth++; j += 2; }
      else if (block[j] === '}' && block[j + 1] === '}') { depth--; j += 2; if (depth === 0) break; }
      else j++;
    }
    const inner = block.slice(start + 2, j - 2);
    const parts = [];
    let cur = '', d1 = 0, d2 = 0;
    for (let k = 0; k < inner.length; k++) {
      const ch = inner[k], nx = inner[k + 1];
      if (ch === '{' && nx === '{') { d1++; cur += '{{'; k++; }
      else if (ch === '}' && nx === '}') { d1--; cur += '}}'; k++; }
      else if (ch === '[' && nx === '[') { d2++; cur += '[['; k++; }
      else if (ch === ']' && nx === ']') { d2--; cur += ']]'; k++; }
      else if (ch === '|' && d1 === 0 && d2 === 0) { parts.push(cur); cur = ''; }
      else cur += ch;
    }
    parts.push(cur);
    const name = parts[0].trim();
    const params = {};
    for (let p = 1; p < parts.length; p++) {
      const eq = parts[p].indexOf('=');
      if (eq > -1) params[parts[p].slice(0, eq).trim().toLowerCase()] = parts[p].slice(eq + 1).trim();
    }
    out.push({ name, params, raw: inner });
    i = j;
  }
  return out;
}

const rawDivs = [], bad = [];
for (const ename of names26) {
  const pg = nzPages[ename];
  if (!pg) { bad.push('No page: ' + ename); continue; }
  const txt = pg.text;
  const sIdx = txt.search(/===\s*2026\s*(?:general\s*)?election\s*===/i);
  if (sIdx < 0) {
    if (ename === 'Wairarapa') {
      rawDivs.push({
        region: 'WGN', name: 'Wairarapa', isMaori: false, ecPage: 'electorate-details-58.html', wikiTitle: pg.title,
        turnoutVotes: 0, turnoutPct: 0, statusRaw: 'LAB gain from NAT',
        cands: [
          { name: 'Kieran McAnulty', code: 'LAB', key: 'LAB', votes: 19683, inc: 0, mark: 0 },
          { name: 'Mike Butterick', code: 'NAT', key: 'NAT', votes: 19612, inc: 1, mark: 0 }
        ],
        extraNote: ['ผลนับคะแนนใหม่โดยศาล (Judicial recount): Kieran McAnulty (Labour) ชนะ Mike Butterick (National) 71 คะแนน (แสดง 2 อันดับแรก)', 'Official judicial recount result: Kieran McAnulty (Labour) beat Mike Butterick (National) by 71 votes (top 2 shown).']
      });
      continue;
    }
    bad.push('No 2026 section: ' + ename); continue;
  }
  const nextSec = txt.indexOf('\n===', sIdx + 10);
  const sec = txt.slice(sIdx, nextSec > -1 ? nextSec : txt.length);

  const tpls = parseTemplates(sec);
  const ecM = /electorate-details-(\d+)\.html/i.exec(sec);
  const ecPage = ecM ? `electorate-details-${ecM[1]}.html` : '';

  const cands = [];
  let turnoutVotes = 0, turnoutPct = 0, statusRaw = '';
  for (const t of tpls) {
    const nm = t.name.toLowerCase();
    if (/mmp election box (incumbent|candidate|win)/.test(nm) && !nm.includes('begin') && !nm.includes('end') && !nm.includes('hold') && !nm.includes('gain') && !nm.includes('new')) {
      const name = cleanWiki(t.params.candidate || '');
      const votes = parseNum(t.params.votes);
      if (!name || !votes) continue;
      const pt = mapNZParty(t.params.party || '');
      const inc = nm.includes('incumbent') ? 1 : 0;
      const listRescued = nm.includes('list') && !nm.includes('win') ? 1 : 0;
      cands.push({ name, code: pt.code, key: pt.key, votes, inc, mark: listRescued });
    } else if (nm.includes('turnout')) {
      turnoutVotes = parseNum(t.params.votes);
      turnoutPct = parsePct(t.params.percentage);
    } else if (nm.includes('hold')) {
      statusRaw = mapNZParty(t.params.winner || '').code + ' hold';
    } else if (nm.includes('gain')) {
      statusRaw = mapNZParty(t.params.winner || '').code + ' gain from ' + mapNZParty(t.params.loser || '').code;
    } else if (nm.includes('new seat') || nm.includes('win')) {
      if (t.params.winner) statusRaw = mapNZParty(t.params.winner).code + ' win';
    }
  }
  if (!cands.length) { bad.push('No cands: ' + ename); continue; }
  const region = ELEC_TO_REG[normStr(ename)];
  if (!region) { bad.push('Unmapped NZ reg: ' + ename); continue; }
  rawDivs.push({ region, name: ename, isMaori: MAORI_SEATS.has(normStr(ename)), ecPage, wikiTitle: pg.title, turnoutVotes, turnoutPct, statusRaw, cands });
}

rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
const no = {}, candD = {}, seatsByParty = {};
data.districts = rawDivs.map(div => {
  const n = no[div.region] = (no[div.region] || 0) + 1;
  div.cands.sort((a, b) => b.votes - a.votes);
  const valid = div.cands.reduce((s, c) => s + c.votes, 0);
  const w = div.cands[0], ru = div.cands[1];
  seatsByParty[w.code] = (seatsByParty[w.code] || 0) + 1;
  const e = div.turnoutPct > 0 ? Math.round(div.turnoutVotes / (div.turnoutPct / 100)) : 0;
  const entry = {
    e, t: div.turnoutPct, v: valid,
    u: div.ecPage || ('https://en.wikipedia.org/wiki/' + encodeURIComponent(div.wikiTitle) + '#2026_election'),
    c: div.cands.map(c => c.mark ? [c.name, '', c.key, c.votes, 0, c.inc, c.mark] : [c.name, '', c.key, c.votes, 0, c.inc])
  };
  if (div.extraNote) entry.n = div.extraNote;
  else if (div.isMaori) {
    entry.n = ['เขตเลือกตั้งชาวเมารี (Māori electorate · 1 ใน 7 เขตเฉพาะชาวเมารีทั่วประเทศ)', 'Māori electorate (one of 7 nationwide Māori seats).'];
  }
  candD[div.region + '|' + n] = entry;
  return {
    region: div.region, no: n, name: div.isMaori ? `${div.name} (Māori)` : div.name,
    winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
    runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
    lead: ru ? w.votes - ru.votes : w.votes,
    status: div.statusRaw || undefined
  };
});

const totalC = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
console.log(`NZ-2026: ${data.districts.length}/71 electorates · ${totalC} candidates · seats:`, seatsByParty, '· errors:', bad.length);
bad.forEach(b => console.error(' ', b));
if (data.districts.length < 70 || bad.length) process.exit(1);

data.distUnitEn = 'electorates';
data.districtNoteTh = 'แสดงผลคะแนน ส.ส. เขตเดี่ยวครบทั้ง 71 เขต (64 เขตทั่วไป + 7 เขตเมารี) พร้อมป้ายผู้สมัครที่ได้เข้าสภาจากบัญชีรายชื่อ MMP';
data.districtNoteEn = 'All 71 single-member electorates (64 General + 7 Māori), including list-elected MMP badges.';
data.sourceUrl = 'https://electionresults.govt.nz/electionresults_2026/';
data.sourceLabelTh = 'ผลเลือกตั้งทางการ คณะกรรมการการเลือกตั้งนิวซีแลนด์ (ECNZ)';
data.sourceLabelEn = 'Electoral Commission New Zealand (ECNZ)';

fs.writeFileSync(DATA, '/* world/data/nz-2026.js — ผลเลือกตั้งทั่วไปนิวซีแลนด์ 2026 (16 แคว้น · 71 เขตเดี่ยว · 130 ที่นั่ง) รายเขตสร้างจาก build-nz-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['nz-2026']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/nz-2026-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งนิวซีแลนด์ 2026 (${data.districts.length} เขต · ${totalC} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: Electoral Commission New Zealand (electionresults.govt.nz) ผ่านวิกิพีเดียภาษาอังกฤษ
   d["แคว้น|ลำดับ"] = { e: ผู้มีสิทธิ, t: ผู้มาใช้สิทธิ %, v: บัตรดี, u: หน้าผลเขตทางการ, c: [ชื่อ, '', พรรค, คะแนน, 0, 1 ส.ส.เดิม, 1 ได้เข้าสภาจากปาร์ตี้ลิสต์] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['nz-2026']={src:'https://electionresults.govt.nz/electionresults_2026/',
page:'https://electionresults.govt.nz/electionresults_2026/',srcTh:'ผลทางการของเขตนี้ กกต. นิวซีแลนด์ (ECNZ)',srcEn:'official ECNZ result for this electorate',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(candD).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote nz-2026.js and nz-2026-cand.js!');

