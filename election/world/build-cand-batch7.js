/* election/world/build-cand-batch7.js — สร้าง districts + *-cand.js ให้ Batch 7 (8 ประเทศ):
   1) มองโกเลีย (mn-2024 · 13 เขต · 969 ผู้สมัคร · 78 ส.ส. เขต)
   2) ลิกเตนสไตน์ (li-2025 · 2 เขต Oberland & Unterland · 69 ผู้สมัคร · 25 ส.ส.)
   3) จอร์แดน (jo-2024 · 18 เขตท้องถิ่น ใน 12 เขตผู้ว่าการ · 172 บัญชี · 97 ที่นั่งเขต)
   4) กาบูเวร์ดี (cv-2026 · 10 เขตเกาะ · 66 ที่นั่งในประเทศ)
   5) ฟินแลนด์ (fi-2023 · ปีเลือกตั้งสภาใหม่ · 13 เขต ใน 19 แคว้น · 200 ที่นั่ง)
   6) ลัตเวีย (lv-2026 · 5 เขตเลือกตั้ง · 100 ที่นั่ง)
   7) สโลวีเนีย (si-2026 · 8 เขตเลือกตั้ง · 88 ที่นั่งเขต)
   8) แอลเบเนีย (al-2025 · 12 มณฑล · 140 ที่นั่ง)
   ใช้: node build-cand-batch7.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch7.js <dir>'); process.exit(1); }

const b7 = JSON.parse(fs.readFileSync(path.join(dir, 'b7-wiki.json'), 'utf8'));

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
const r2 = x => Math.round(x * 100) / 100;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch7.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) MONGOLIA (mn-2024) — 13 Regional Constituencies · 969 Candidates · 78 MPs */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/mn-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['mn-2024'];
  const MN_CONST = {
    1:  ['AR', '1st · Arkhangai, Bayankhongor & Övörkhangai', 9],
    2:  ['KD', '2nd · Govi-Altai, Zavkhan, Uvs & Khovd', 10],
    3:  ['BO', '3rd · Bayan-Ölgii', 3],
    4:  ['OR', '4th · Bulgan, Khövsgöl & Orkhon', 8],
    5:  ['TO', '5th · Darkhan-Uul, Selenge & Töv', 10],
    6:  ['DO', '6th · Dornod, Sükhbaatar & Khentii', 7],
    7:  ['OG', '7th · Govisümber, Dornogovi, Dundgovi & Ömnögovi', 7],
    8:  ['UB', '8th · Bayanzürkh (Ulaanbaatar)', 5],
    9:  ['UB', '9th · Bayangol (Ulaanbaatar)', 3],
    10: ['UB', '10th · Sükhbaatar & Chingeltei (Ulaanbaatar)', 6],
    11: ['UB', '11th · Songinokhairkhan (Ulaanbaatar)', 5],
    12: ['UB', '12th · Khan-Uul (Ulaanbaatar)', 3],
    13: ['UB', '13th · Baganuur, Bagakhangai & Nalaikh (UB)', 2]
  };
  const MN_PARTIES = {
    MPP:   { s: 'MPP', color: '#DC2626' }, DP: { s: 'DP', color: '#2563EB' },
    HUN:   { s: 'HUN', color: '#7C3AED' }, NC: { s: 'NC', color: '#F59E0B' },
    CWGP:  { s: 'CWGP', color: '#16A34A' }, TRP: { s: 'Truth & Right', color: '#0EA5E9' },
    CMP:   { s: 'Civil Movement', color: '#14B8A6' }, NUC: { s: 'New United', color: '#0284C7' },
    CPUP:  { s: 'Citizen Part.', color: '#6366F1' }, PPP: { s: "People's Power", color: '#EC4899' },
    PMRP:  { s: 'Majority Rule', color: '#8B5CF6' }, FAP: { s: 'Freedom All.', color: '#EA580C' },
    MP:    { s: 'Motherland', color: '#B45309' }, RP: { s: 'Republican', color: '#D97706' },
    FMPP:  { s: 'For MN People', color: '#15803D' }, GDCUP: { s: 'Good Dem.', color: '#0D9488' },
    FIP:   { s: 'Freedom Impl.', color: '#78716C' }, MCP: { s: 'Conservative', color: '#1E3A8A' },
    MSDP:  { s: 'SocDem', color: '#E11D48' }, OTH: { s: 'Other', color: '#64748B' }
  };
  const mapMNParty = raw => {
    const t = cleanCell(raw);
    if (/Mongolian People's Party/i.test(t)) return { code: 'MPP', key: 'MPP' };
    if (/^Democratic Party/i.test(t)) return { code: 'DP', key: 'DP' };
    if (/HUN Party/i.test(t)) return { code: 'HUN', key: 'HUN' };
    if (/National Coalition/i.test(t)) return { code: 'NC', key: 'NC' };
    if (/Civil Will/i.test(t)) return { code: 'CWGP', key: 'CWGP' };
    if (/^Independent$/i.test(t)) return { code: 'OTH', key: 'IND' };
    if (/Truth and Right/i.test(t)) return { code: 'OTH', key: 'TRP' };
    if (/Civil Movement/i.test(t)) return { code: 'OTH', key: 'CMP' };
    if (/New United/i.test(t)) return { code: 'OTH', key: 'NUC' };
    if (/Citizen Participation/i.test(t)) return { code: 'OTH', key: 'CPUP' };
    if (/People's Power/i.test(t)) return { code: 'OTH', key: 'PPP' };
    if (/Majority Rule/i.test(t)) return { code: 'OTH', key: 'PMRP' };
    if (/Freedom Alliance/i.test(t)) return { code: 'OTH', key: 'FAP' };
    if (/Motherland/i.test(t)) return { code: 'OTH', key: 'MP' };
    if (/Republican/i.test(t)) return { code: 'OTH', key: 'RP' };
    if (/For the Mongolian People/i.test(t)) return { code: 'OTH', key: 'FMPP' };
    if (/Good Democratic/i.test(t)) return { code: 'OTH', key: 'GDCUP' };
    if (/Freedom Implementing/i.test(t)) return { code: 'OTH', key: 'FIP' };
    if (/Conservative/i.test(t)) return { code: 'OTH', key: 'MCP' };
    if (/Social Democratic/i.test(t)) return { code: 'OTH', key: 'MSDP' };
    return { code: 'OTH', key: 'OTH' };
  };
  const mnRe = /\{\{Election results\s*\n\|caption=(\d+)\w+ Constituency([\s\S]*?)\n\}\}/g;
  const rawDivs = [];
  let m;
  while ((m = mnRe.exec(b7.mn.text)) !== null) {
    const cNum = +m[1], body = m[2], [region, label, expectedSeats] = MN_CONST[cNum];
    const valid = parseNum((body.match(/\|valid\s*=\s*([\d,]+)/i) || [])[1]);
    const invalid = parseNum((body.match(/\|invalid\s*=\s*([\d,]+)/i) || [])[1]);
    const elec = parseNum((body.match(/\|electorate\s*=\s*([\d,]+)/i) || [])[1]);
    const cands = [];
    for (const ln of body.split('\n')) {
      const cm = /^\|cand(\d+)=(.+?)\|party\1=(.+?)\|votes\1=(\d+)/.exec(ln);
      if (!cm) continue;
      const el = /'''/.test(cm[2]), name = cleanCell(cm[2]), pt = mapMNParty(cm[3]), votes = +cm[4];
      if (name && votes > 0) cands.push({ name, code: pt.code, key: pt.key, votes, el });
    }
    cands.sort((a, b) => b.votes - a.votes);
    const elected = cands.filter(c => c.el);
    if (elected.length !== expectedSeats) throw new Error(`MN C${cNum}: expected ${expectedSeats} elected, got ${elected.length}`);
    rawDivs.push({ cNum, region, label, seats: expectedSeats, valid, invalid, elec, cands, elected });
  }
  rawDivs.sort((a, b) => a.cNum - b.cNum);
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    const w = div.cands[0], ru = div.cands[1];
    const turnout = div.elec > 0 ? r2((div.valid + div.invalid) / div.elec * 100) : 0;
    const seatByParty = {};
    for (const e of div.elected) seatByParty[e.code] = (seatByParty[e.code] || 0) + 1;
    const seatSummary = Object.entries(seatByParty).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
    const elList = div.elected.map(e => `${e.name} (${e.code})`).join(', ');
    candD[div.region + '|' + n] = {
      e: div.elec, t: turnout, v: div.valid,
      u: 'https://en.wikipedia.org/wiki/2024_Mongolian_parliamentary_election#Results_by_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0]),
      n: [
        `เขตหลายเบอร์ระบบ Block Vote (${div.seats} ที่นั่ง · ${seatSummary}) · อันดับ 1–${div.seats} ได้รับเลือกเป็น ส.ส.: ${elList} · % คิดเทียบจำนวนผู้มาลงคะแนนบัตรดี (1 คนเลือกได้ ${div.seats} ชื่อ)`,
        `${div.seats}-seat MNTV block-vote constituency (${seatSummary}) · Top ${div.seats} elected MPs: ${elList} · % is share of valid voters (each voter casts up to ${div.seats} votes).`
      ]
    };
    return {
      region: div.region, no: n, name: `${div.label} (${div.seats})`,
      winner: `${w.name} +${div.seats - 1} MPs`, code: w.code, votes: w.votes, pct: r1(w.votes / div.valid),
      runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.votes / div.valid), lead: w.votes - ru.votes
    };
  });
  console.log(`MN-2024: ${data.districts.length}/13 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidates · 78 elected MPs`);
  if (data.districts.length !== 13) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('mn', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Mongolian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร 13 เขต มองโกเลีย (GEC / วิกิพีเดีย)', srcEn: 'candidate results across 13 constituencies (GEC / Wikipedia)',
    validTh: 'ผู้ลงคะแนนบัตรดี (Block Vote)', validEn: 'Valid voters (block vote)',
    parties: MN_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภามองโกเลีย 2024 (22 จังหวัด/UB · 13 เขต · 126 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต มองโกเลีย 2024 (13 เขต · 969 ผู้สมัคร)');
}

/* 2) LIECHTENSTEIN (li-2025) — 2 Electoral Districts · 69 Candidates · 25 MPs */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/li-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['li-2025'];
  const LI_PARTIES = {
    VU: { s: 'VU', color: '#DC2626' }, FBP: { s: 'FBP', color: '#2563EB' },
    DPL: { s: 'DpL', color: '#0284C7' }, FL: { s: 'FL', color: '#16A34A' }
  };
  const mapLIParty = raw => {
    const t = cleanCell(raw);
    if (/Patriotic Union/i.test(t)) return 'VU';
    if (/Progressive Citizens/i.test(t)) return 'FBP';
    if (/Democrats for Liechtenstein/i.test(t)) return 'DPL';
    if (/Free List/i.test(t)) return 'FL';
    throw new Error('Unknown LI party: ' + t);
  };
  const wiki = b7.li.text;
  const cIdx = wiki.indexOf('=== Votes by candidate ===');
  const cTbl = wiki.slice(cIdx, wiki.indexOf('\n|}', cIdx));
  const byDist = { Oberland: [], Unterland: [] };
  for (const row of cTbl.split(/\n\|-/).slice(1)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 5) continue;
    const dist = /Oberland/i.test(cleanCell(ls[0].slice(1))) ? 'Oberland' : 'Unterland';
    const code = mapLIParty(ls[2].slice(1)), candRaw = ls[3].slice(1);
    const el = /'''/.test(candRaw), name = cleanCell(candRaw), votes = parseNum(cleanCell(ls[4].slice(1)));
    if (name && votes > 0) byDist[dist].push({ name, code, votes, el });
  }
  const LI_META = [
    { key: 'Oberland', region: 'Vaduz', seats: 15, validBallots: 9980, seatStr: 'VU 6 · FBP 4 · DpL 4 · FL 1',
      muniTh: 'ครอบคลุม 6 เทศบาล (วาดุซ, ชาน, บัลเซอร์ส, ทรีเซิน, ทรีเซินแบร์ก, พลังเคิน)',
      muniEn: 'Covers 6 municipalities (Vaduz, Schaan, Balzers, Triesen, Triesenberg, Planken)' },
    { key: 'Unterland', region: 'Eschen', seats: 10, validBallots: 5768, seatStr: 'VU 4 · FBP 3 · DpL 2 · FL 1',
      muniTh: 'ครอบคลุม 5 เทศบาล (เอสเชิน, เมาเริน, กัมพริน, รุกเกลล์, เชลเลนแบร์ก)',
      muniEn: 'Covers 5 municipalities (Eschen, Mauren, Gamprin, Ruggell, Schellenberg)' }
  ];
  const candD = {};
  data.districts = LI_META.map(meta => {
    const cands = byDist[meta.key].sort((a, b) => b.votes - a.votes);
    const elected = cands.filter(c => c.el);
    if (elected.length !== meta.seats) throw new Error(`LI ${meta.key}: expected ${meta.seats} elected, got ${elected.length}`);
    const w = cands[0], ru = cands[1];
    const elList = elected.map(e => `${e.name} (${e.code})`).join(', ');
    candD[meta.region + '|1'] = {
      e: 0, t: 0, v: meta.validBallots,
      u: 'https://en.wikipedia.org/wiki/2025_Liechtenstein_general_election#Votes_by_candidate',
      c: cands.map(c => [c.name, '', c.code, c.votes, 0, 0]),
      n: [
        `เขตเลือกตั้ง ${meta.key} (${meta.seats} ที่นั่ง · ${meta.seatStr}) · ${meta.muniTh} · ผู้ได้รับเลือกเป็น ส.ส. ลันด์ทาก: ${elList} · % คิดเทียบจำนวนบัตรดี (1 บัตรเลือกได้ ${meta.seats} คน)`,
        `${meta.key} open-list PR constituency (${meta.seats} seats · ${meta.seatStr}) · ${meta.muniEn} · Elected MPs: ${elList} · % is share of valid ballots (each voter casts ${meta.seats} votes).`
      ]
    };
    return {
      region: meta.region, no: 1, name: `${meta.key} (${meta.seats})`,
      winner: `${w.name} +${meta.seats - 1} MPs`, code: w.code, votes: w.votes, pct: r1(w.votes / meta.validBallots),
      runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.votes / meta.validBallots), lead: w.votes - ru.votes
    };
  });
  console.log(`LI-2025: ${data.districts.length}/2 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidates · 25 elected MPs`);
  data.distUnitEn = 'constituencies';
  writeCountry('li', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Liechtenstein_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร ลิกเตนสไตน์ (Landtagswahlen 2025 / วิกิพีเดีย)', srcEn: 'candidate results (Landtagswahlen 2025 / Wikipedia)',
    validTh: 'บัตรดี (เลือกได้ 15/10 คน)', validEn: 'Valid ballots (15/10 votes each)',
    parties: LI_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาลิกเตนสไตน์ 2025 (11 เทศบาล · 2 เขต · 25 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต ลิกเตนสไตน์ 2025 (2 เขต · 69 ผู้สมัคร)');
}

/* 3) JORDAN (jo-2024) — 18 Local Districts (15 Geo + 3 Bedouin) · 97 Local Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/jo-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['jo-2024'];
  const JO_GOV = {
    'Ajloun': 'Ajloun', 'Amman 1': 'Amman', 'Amman 2': 'Amman', 'Amman 3': 'Amman',
    'Aqaba': 'Aqaba', 'Balqa': 'Balqa', 'Irbid 1': 'Irbid', 'Irbid 2': 'Irbid',
    'Jerash': 'Jerash', 'Karak': 'Karak', "Ma'an": "Ma'an", 'Madaba': 'Madaba',
    'Mafraq': 'Mafraq', 'Tafilah': 'Tafilah', 'Zarqa': 'Zarqa',
    'Bedouins of the North': 'Mafraq', 'Bedouins of the Middle': 'Amman', 'Bedouins of the South': "Ma'an"
  };
  const JO_PARTIES = {
    IAF: { s: 'IAF', color: '#16A34A' }, WIH: { s: 'Wihda', color: '#DC2626' }, LOC: { s: 'Local List', color: '#2563EB' }
  };
  const wiki = b7.jo.text, joS = wiki.indexOf('===Local districts===');
  const tbl = wiki.slice(wiki.indexOf('{|', joS), wiki.indexOf('\n|}', joS));
  const dists = [];
  let cur = null;
  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
    if (!line) continue;
    const cs = line.slice(1).split('||').map(cleanCell);
    let off = 0;
    if (cs.length >= 8) {
      const dname = cs[0], region = JO_GOV[dname];
      if (!region) throw new Error('Unknown JO district: ' + dname);
      cur = { name: dname, region, reg: parseNum(cs[1]), inv: 0, lists: [] };
      dists.push(cur);
      off = 2;
    }
    if (!cur) continue;
    const nm = cs[off], v = parseNum(cs[off + 1]);
    if (/invalid/i.test(nm)) { cur.inv += v; continue; }
    if (!nm || v <= 0) continue;
    const g = parseNum(cs[off + 2]), cc = parseNum(cs[off + 3]), ch = parseNum(cs[off + 4]), wm = parseNum(cs[off + 5]);
    const seats = g + cc + ch + wm, isIAF = /islamic action front/i.test(nm), isWihda = /\bWihda\b/i.test(nm);
    cur.lists.push({ name: nm, v, seats, g, cc, ch, wm, code: isIAF ? 'IAF' : 'LOC', key: isIAF ? 'IAF' : (isWihda ? 'WIH' : 'LOC') });
  }
  dists.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  let sumSeats = 0;
  data.districts = dists.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    div.lists.sort((a, b) => b.v - a.v);
    const valid = div.lists.reduce((s, x) => s + x.v, 0);
    const totSeats = div.lists.reduce((s, x) => s + x.seats, 0);
    sumSeats += totSeats;
    const t = div.reg > 0 ? r2((valid + div.inv) / div.reg * 100) : 0;
    const w = div.lists[0], ru = div.lists[1];
    const winSummary = div.lists.filter(x => x.seats > 0).map(x => `${x.name} (${x.seats})`).join(' · ');
    const quotaParts = [];
    const sumG = div.lists.reduce((s, x) => s + x.g, 0), sumW = div.lists.reduce((s, x) => s + x.wm, 0);
    const sumCh = div.lists.reduce((s, x) => s + x.ch, 0), sumCc = div.lists.reduce((s, x) => s + x.cc, 0);
    if (sumG) quotaParts.push(`General ${sumG}`);
    if (sumW) quotaParts.push(`Women ${sumW}`);
    if (sumCh) quotaParts.push(`Christian ${sumCh}`);
    if (sumCc) quotaParts.push(`Circassian/Chechen ${sumCc}`);
    candD[div.region + '|' + n] = {
      e: div.reg, t, v: valid,
      u: 'https://en.wikipedia.org/wiki/2024_Jordanian_general_election#Local_districts',
      c: div.lists.map(x => [x.name + (x.seats ? ` (${x.seats} seat${x.seats > 1 ? 's' : ''})` : ''), '', x.key, x.v, 0, 0]),
      n: [
        `เขตเลือกตั้งท้องถิ่น (${totSeats} ที่นั่ง: ${quotaParts.join(', ')}) · บัญชีที่ได้เก้าอี้: ${winSummary}`,
        `Local PR district (${totSeats} seats: ${quotaParts.join(', ')}) · Seat-winning lists: ${winSummary}.`
      ]
    };
    return {
      region: div.region, no: n, name: `${div.name} (${totSeats})`,
      winner: w.name, code: w.code, votes: w.v, pct: r1(w.v / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.v / valid) : null,
      lead: ru ? w.v - ru.v : w.v
    };
  });
  console.log(`JO-2024: ${data.districts.length}/18 local districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} lists · ${sumSeats}/97 local seats`);
  if (data.districts.length !== 18 || sumSeats !== 97) process.exit(1);
  data.distUnitEn = 'local districts';
  writeCountry('jo', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Jordanian_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขตท้องถิ่น จอร์แดน (IEC / วิกิพีเดีย)', srcEn: 'local district results (IEC / Wikipedia)',
    parties: JO_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาจอร์แดน 2024 (12 เขตผู้ว่าการ · 18 เขตท้องถิ่น · 138 ที่นั่ง)', 'คะแนนบัญชีรายเขตท้องถิ่น จอร์แดน 2024 (18 เขต)');
}

/* 4) CAPE VERDE (cv-2026) — 10 Domestic Island Constituencies · 66 Domestic Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/cv-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['cv-2026'];
  const CV_META = {
    'Santo Antão': ['SA', 'Santo Antão'], 'São Vicente': ['SV', 'São Vicente'], 'São Nicolau': ['SN', 'São Nicolau'],
    'Sal': ['SL', 'Sal'], 'Boa Vista': ['BV', 'Boa Vista'], 'Maio': ['MA', 'Maio'],
    'Santiago Norte': ['STN', 'Santiago Norte'], 'Santiago Sul': ['STS', 'Santiago Sul (Praia)'],
    'Fogo': ['FG', 'Fogo'], 'Brava': ['BR', 'Brava']
  };
  const CV_PARTIES = ['PAICV', 'MPD', 'UCID', 'PTS', 'PP'];
  const CV_FULL = { PAICV: 'PAICV', MPD: 'Movement for Democracy (MpD)', UCID: 'UCID', PTS: 'People Work & Solidarity (PTS)', PP: "People's Party (PP)" };
  const parties = {
    PAICV: { s: 'PAICV', color: '#EAB308' }, MPD: { s: 'MpD', color: '#16A34A' },
    UCID: { s: 'UCID', color: '#2563EB' }, PTS: { s: 'PTS', color: '#7C3AED' }, PP: { s: 'PP', color: '#0EA5E9' }
  };
  const wiki = b7.cv.text, start = wiki.indexOf('===Results by constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));
  const candD = {}, rawDivs = [];
  let sumSeats = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 24) continue;
    const cname = cleanCell(lines[1].slice(1)), meta = CV_META[cname];
    if (!meta) continue;
    const [rid, label] = meta;
    const seats = parseNum(cleanCell(lines[2].slice(1))), valid = parseNum(cleanCell(lines[3].slice(1)));
    const cast = parseNum(cleanCell(lines[9].slice(1))), reg = parseNum(cleanCell(lines[11].slice(1)));
    const t = reg > 0 ? r2(cast / reg * 100) : 0;
    sumSeats += seats;
    const cands = [];
    for (let i = 0; i < CV_PARTIES.length; i++) {
      const base = 12 + i * 3;
      let v = parseNum(cleanCell((lines[base] || '').slice(1)));
      if (cname === 'Santo Antão' && CV_PARTIES[i] === 'PAICV' && v === 7798) v = 7978;
      const s = parseNum(cleanCell((lines[base + 2] || '').slice(1)));
      if (v > 0 || s > 0) cands.push({ code: CV_PARTIES[i], name: CV_FULL[CV_PARTIES[i]], v, s, pct: r1(v / valid) });
    }
    cands.sort((a, b) => b.v - a.v);
    rawDivs.push({ rid, label, seats, valid, reg, t, cands });
  }
  data.districts = rawDivs.map(div => {
    const w = div.cands[0], ru = div.cands[1];
    const seatSum = div.cands.filter(c => c.s > 0).map(c => `${c.code} ${c.s}`).join(' · ');
    candD[div.rid + '|1'] = {
      e: div.reg, t: div.t, v: div.valid,
      u: 'https://en.wikipedia.org/wiki/2026_Cape_Verdean_parliamentary_election#Results_by_constituency',
      c: div.cands.map(c => [c.name + (c.s ? ` (${c.s} seat${c.s > 1 ? 's' : ''})` : ''), '', c.code, c.v, 0, 0]),
      n: [`เขตเลือกตั้งเกาะระบบสัดส่วน (${div.seats} ที่นั่ง · ${seatSum})`, `Island PR constituency (${div.seats} seats · ${seatSum}).`]
    };
    return {
      region: div.rid, no: 1, name: `${div.label} (${div.seats})`,
      winner: w.name, code: w.code, votes: w.v, pct: w.pct,
      runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct, lead: w.v - ru.v
    };
  });
  console.log(`CV-2026: ${data.districts.length}/10 island constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats}/66 domestic seats`);
  if (data.districts.length !== 10 || sumSeats !== 66) process.exit(1);
  data.distUnitEn = 'island constituencies';
  writeCountry('cv', '2026', data, {
    src: 'https://en.wikipedia.org/wiki/2026_Cape_Verdean_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขตเกาะ กาบูเวร์ดี (CNE / วิกิพีเดีย)', srcEn: 'island constituency results (CNE / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภากาบูเวร์ดี 2026 (10 เขตเกาะ · 72 ที่นั่ง)', 'คะแนนพรรครายเขตเกาะ กาบูเวร์ดี 2026 (10 เขต)');
}

/* 5) FINLAND (fi-2023) — NEW Parliamentary Year · 13 Electoral Districts · 200 Seats */
{
  const wiki = b7.fi.text;
  const fiRBlock = wiki.slice(wiki.indexOf('== Results =='), wiki.indexOf('===By electoral district==='));
  let natValid = 0;
  const natByParty = {};
  for (let i = 1; i <= 30; i++) {
    const pm = new RegExp(`\\|\\s*party${i}\\s*=\\s*([^\\n|]+)`).exec(fiRBlock);
    const vm = new RegExp(`\\|\\s*votes${i}\\s*=\\s*([\\d,]+)`).exec(fiRBlock);
    const sm = new RegExp(`\\|\\s*seats${i}\\s*=\\s*(\\d+)`).exec(fiRBlock);
    if (!pm || !vm) continue;
    const pName = cleanCell(pm[1]), v = parseNum(vm[1]), s = sm ? +sm[1] : 0;
    natValid += v;
    natByParty[pName] = { v, s };
  }
  const natInvalid = parseNum((fiRBlock.match(/\|\s*invalid\s*=\s*([\d,]+)/) || [])[1]);
  const natElec = parseNum((fiRBlock.match(/\|\s*electorate\s*=\s*([\d,]+)/) || [])[1]);
  const natTurnout = r2((natValid + natInvalid) / natElec * 100);

  const partyMeta = {
    KOK:  { short: 'แนวร่วมแห่งชาติ (Kokoomus · ออร์โป)', en: 'National Coalition Party (KOK)', color: '#0284C7' },
    PS:   { short: 'พรรคฟินน์ (Perussuomalaiset)', en: 'Finns Party (PS)', color: '#EAB308' },
    SDP:  { short: 'โซเชียลเดโมแครต (SDP · มาริน)', en: 'Social Democratic Party (SDP)', color: '#DC2626' },
    KESK: { short: 'พรรคกลาง (Keskusta)', en: 'Centre Party (KESK)', color: '#16A34A' },
    VIHR: { short: 'พรรคกรีน (Vihreät)', en: 'Green League (VIHR)', color: '#22C55E' },
    VAS:  { short: 'พันธมิตรฝ่ายซ้าย (Vasemmistoliitto)', en: 'Left Alliance (VAS)', color: '#B91C1C' },
    SFP:  { short: 'พรรคประชาชนสวีเดน (SFP/RKP)', en: "Swedish People's Party (SFP)", color: '#F59E0B' },
    KD:   { short: 'คริสเตียนเดโมแครต (KD)', en: 'Christian Democrats (KD)', color: '#7C3AED' },
    LIIK: { short: 'ขบวนการนาว (Liike Nyt)', en: 'Movement Now (Liik)', color: '#EC4899' },
    AL:   { short: 'แนวร่วมโอลันด์ (For Åland)', en: 'For Åland (Åland Coalition)', color: '#0EA5E9' },
    OTH:  { short: 'พรรคอื่น', en: 'Others', color: '#64748B' }
  };
  const FI_PARTIES = {
    KOK: { s: 'KOK', color: '#0284C7' }, PS: { s: 'PS', color: '#EAB308' }, SDP: { s: 'SDP', color: '#DC2626' },
    KESK: { s: 'KESK', color: '#16A34A' }, VIHR: { s: 'VIHR', color: '#22C55E' }, VAS: { s: 'VAS', color: '#B91C1C' },
    SFP: { s: 'SFP', color: '#F59E0B' }, KD: { s: 'KD', color: '#7C3AED' }, LIIK: { s: 'Liik', color: '#EC4899' },
    AL: { s: 'Åland', color: '#0EA5E9' }, OTH: { s: 'Others', color: '#64748B' }
  };
  const FI_FULL = {
    KOK: 'National Coalition (KOK)', PS: 'Finns Party (PS)', SDP: 'Social Democrats (SDP)',
    KESK: 'Centre Party (KESK)', VIHR: 'Green League (VIHR)', VAS: 'Left Alliance (VAS)',
    SFP: "Swedish People's Party (SFP)", KD: 'Christian Democrats (KD)',
    LIIK: 'Movement Now (Liik)', AL: 'For Åland', OTH: 'Others'
  };
  const FI_COLS = ['KOK', 'PS', 'SDP', 'KESK', 'VIHR', 'VAS', 'SFP', 'KD', 'LIIK', 'AL'];
  const FI_DIST_MAP = {
    'Helsinki':          { region: 'Uusimaa', shared: ['Uusimaa'], labelTh: 'เฮลซิงกิ (23 ที่นั่ง)' },
    'Uusimaa':           { region: 'Uusimaa', shared: ['Uusimaa'], labelTh: 'อูซิมา (37 ที่นั่ง)' },
    'Varsinais-Suomi':   { region: 'Finland Proper', shared: ['Finland Proper'], labelTh: 'ฟินแลนด์พรอพเพอร์ (17 ที่นั่ง)' },
    'Satakunta':         { region: 'Satakunta', shared: ['Satakunta'], labelTh: 'ซาตาคุนตา (8 ที่นั่ง)' },
    'Åland':             { region: 'Åland Islands', shared: ['Åland Islands'], labelTh: 'หมู่เกาะโอลันด์ (1 ที่นั่ง)' },
    'Häme':              { region: 'Tavastia Proper', shared: ['Tavastia Proper', 'Päijät-Häme'], labelTh: 'เฮเม (Tavastia Proper + Päijät-Häme · 14 ที่นั่ง)' },
    'Pirkanmaa':         { region: 'Pirkanmaa', shared: ['Pirkanmaa'], labelTh: 'ปิร์กันมา (20 ที่นั่ง)' },
    'Southeast Finland': { region: 'South Karelia', shared: ['South Karelia', 'Kymenlaakso', 'Southern Savonia'], labelTh: 'ฟินแลนด์ตะวันออกเฉียงใต้ (South Karelia + Kymenlaakso + Southern Savonia · 15 ที่นั่ง)' },
    'Savo-Karelia':      { region: 'Northern Savonia', shared: ['Northern Savonia', 'North Karelia'], labelTh: 'ซาโว-คาเรเลีย (Northern Savonia + North Karelia · 15 ที่นั่ง)' },
    'Vaasa':             { region: 'Ostrobothnia', shared: ['Ostrobothnia', 'South Ostrobothnia', 'Keski-Pohjanmaa'], labelTh: 'วาซา (Ostrobothnia + South/Central Ostrobothnia · 16 ที่นั่ง)' },
    'Central Finland':   { region: 'Central Finland', shared: ['Central Finland'], labelTh: 'ฟินแลนด์กลาง (10 ที่นั่ง)' },
    'Oulu':              { region: 'Northern Ostrobothnia', shared: ['Northern Ostrobothnia', 'Kainuu'], labelTh: 'โอวลุ (Northern Ostrobothnia + Kainuu · 18 ที่นั่ง)' },
    'Lapland':           { region: 'Lapland', shared: ['Lapland'], labelTh: 'แลปแลนด์ (6 ที่นั่ง)' }
  };

  const fiIdx = wiki.indexOf('===By electoral district===');
  const fiTbl = wiki.slice(wiki.indexOf('{|', fiIdx), wiki.indexOf('\n|}', fiIdx));
  const rows = fiTbl.split(/\n\|-/).slice(4);
  const spans = {}, parsedDists = [];
  for (const rawRow of rows) {
    const cellLines = rawRow.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') && !l.startsWith('|-') && !l.startsWith('|}'));
    if (!cellLines.length) continue;
    const grid = [];
    let li = 0;
    for (let col = 0; col < 21; ) {
      if (spans[col] && spans[col].remain > 0) { grid[col] = spans[col].text; spans[col].remain--; col++; continue; }
      if (li >= cellLines.length) break;
      const raw = cellLines[li++].slice(1).trim();
      const rs = +(raw.match(/rowspan\s*=\s*"?(\d+)"?/i) || [0, 1])[1];
      const cs = +(raw.match(/colspan\s*=\s*"?(\d+)"?/i) || [0, 1])[1];
      for (let k = 0; k < cs; k++) { grid[col + k] = raw; if (rs > 1) spans[col + k] = { remain: rs - 1, text: raw }; }
      col += cs;
    }
    const nm = cleanCell(grid[0]);
    if (!nm || nm === 'Total' || !FI_DIST_MAP[nm]) continue;
    const cands = [];
    let totS = 0, sumP = 0;
    for (let i = 0; i < FI_COLS.length; i++) {
      const code = FI_COLS[i], rawP = grid[1 + i * 2] || '', rawS = grid[2 + i * 2] || '';
      const p = /\{\{n\/a\}\}/i.test(rawP) ? 0 : parseFloatSafe(cleanCell(rawP));
      const s = /\{\{n\/a\}\}/i.test(rawS) ? 0 : parseNum(cleanCell(rawS));
      totS += s; sumP += p;
      if (p > 0 || s > 0) cands.push({ code, name: FI_FULL[code], pct: p, seats: s, vScaled: Math.round(p * 100) });
    }
    const othPct = r2(Math.max(0, 100 - sumP));
    if (othPct >= 0.1) cands.push({ code: 'OTH', name: 'Others', pct: othPct, seats: 0, vScaled: Math.round(othPct * 100), isOth: true });
    const partyCands = cands.filter(c => !c.isOth).sort((a, b) => b.pct - a.pct);
    const allCands = [...partyCands, ...cands.filter(c => c.isOth)];
    parsedDists.push({ nm, meta: FI_DIST_MAP[nm], totS, partyCands, allCands });
  }
  const sumSeats = parsedDists.reduce((s, d) => s + d.totS, 0);
  if (parsedDists.length !== 13 || sumSeats !== 200) throw new Error(`FI-2023 check failed: ${parsedDists.length} dists, ${sumSeats} seats`);

  const no = {}, candD = {};
  const districts = parsedDists.map(div => {
    const region = div.meta.region, n = no[region] = (no[region] || 0) + 1;
    const w = div.partyCands[0], ru = div.partyCands[1] || div.allCands[1];
    const seatStr = div.partyCands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ');
    candD[region + '|' + n] = {
      e: 0, t: 0, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2023_Finnish_parliamentary_election#By_electoral_district',
      c: div.allCands.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [
        `เขตเลือกตั้งสัดส่วนระบบบัญชีเปิด (${div.totS} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`,
        `Open-list PR electoral district (${div.totS} seats · ${seatStr}) · Votes column shows % × 100.`
      ]
    };
    return {
      region, no: n, name: `${div.nm} (${div.totS})`,
      winner: w.name, code: w.code, pct: w.pct,
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? ru.pct : null
    };
  });

  const regionStats = {};
  const helDiv = parsedDists.find(d => d.nm === 'Helsinki'), uusDiv = parsedDists.find(d => d.nm === 'Uusimaa');
  for (const div of parsedDists) {
    if (div.nm === 'Helsinki' || div.nm === 'Uusimaa') continue;
    const w = div.partyCands[0], ru = div.partyCands[1];
    const mix = div.partyCands.filter(c => c.seats > 0).sort((a, b) => b.seats - a.seats || b.pct - a.pct).map(c => ({ code: c.code, seats: c.seats }));
    const statsObj = {
      seats: div.totS, winner: w.code, mix, marginPct: ru ? r2(w.pct - ru.pct) : w.pct,
      candidates: div.partyCands.map(c => ({ code: c.code, name: `${partyMeta[c.code].short}${c.seats ? ' · ' + c.seats + ' ที่นั่ง' : ''}`, pct: c.pct })),
      ...(div.meta.shared.length > 1 ? { noteTh: `เขตเลือกตั้งร่วม ${div.meta.labelTh}`, noteEn: `Shared electoral district: ${div.nm} (${div.totS} seats)` } : {})
    };
    for (const rid of div.meta.shared) regionStats[rid] = statsObj;
  }
  {
    const combSeats = {};
    for (const d of [helDiv, uusDiv]) for (const c of d.partyCands) combSeats[c.code] = (combSeats[c.code] || 0) + c.seats;
    const mix = Object.entries(combSeats).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    const wPct = code => {
      const pH = (helDiv.partyCands.find(c => c.code === code) || { pct: 0 }).pct;
      const pU = (uusDiv.partyCands.find(c => c.code === code) || { pct: 0 }).pct;
      return r2((pH * 23 + pU * 37) / 60);
    };
    const cands = FI_COLS.filter(c => c !== 'AL').map(code => ({
      code, name: `${partyMeta[code].short}${combSeats[code] ? ' · ' + combSeats[code] + ' ที่นั่ง' : ''}`, pct: wPct(code)
    })).sort((a, b) => b.pct - a.pct);
    regionStats['Uusimaa'] = {
      seats: 60, winner: 'KOK', mix, marginPct: r2(cands[0].pct - cands[1].pct), candidates: cands,
      noteTh: 'รวม 2 เขตเลือกตั้ง: เฮลซิงกิ (23 ที่นั่ง) + อูซิมา (37 ที่นั่ง) = 60 ที่นั่ง (กดดูแยกรายเขตได้ด้านล่าง)',
      noteEn: 'Combines Helsinki (23 seats) & Uusimaa (37 seats) = 60 seats (see individual districts below).'
    };
  }
  const standings = [
    ['KOK', 'National Coalition Party', 48], ['PS', 'Finns Party', 46], ['SDP', 'Social Democratic Party', 43],
    ['KESK', 'Centre Party', 23], ['VIHR', 'Green League', 13], ['VAS', 'Left Alliance', 11],
    ['SFP', "Swedish People's Party", 9], ['KD', 'Christian Democrats', 5], ['LIIK', 'Movement Now', 1], ['AL', 'For Åland', 1]
  ].map(([code, wpName, seats]) => {
    const v = (natByParty[wpName] || {}).v || 0;
    return { code, seats, votes: v, pct: r2(v / natValid * 100) };
  });
  const fiData = {
    code: 'fi', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาผู้แทนราษฎรฟินแลนด์ 2023', titleEn: '2023 Finnish Parliamentary Election',
    dateTh: '2 เมษายน 2023', dateEn: 'April 2, 2023',
    systemTh: 'สัดส่วนบัญชีเปิด (D’Hondt) · 13 เขตเลือกตั้ง · 200 ที่นั่ง (เกณฑ์ข้างมาก 101)',
    systemEn: 'Open-list PR (D’Hondt) · 13 electoral districts · 200 seats (101 for majority)',
    noteTh: 'พรรคแนวร่วมแห่งชาติ (KOK · เพตเตรี ออร์โป) คว้าอันดับ 1 ที่ 48 ที่นั่ง เฉือนพรรคฟินน์ (PS · 46) และพรรค SDP ของนายกฯ ซันนา มาริน (43) ก่อนจัดตั้งรัฐบาลผสมฝ่ายขวา KOK–PS–SFP–KD (108 ที่นั่ง)',
    noteEn: 'Petteri Orpo’s National Coalition Party (KOK, 48 seats) narrowly beat the Finns Party (46) and PM Sanna Marin’s SDP (43), forming a 108-seat right-wing coalition (KOK–PS–SFP–KD).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Finnish_parliamentary_election',
    sourceLabelTh: 'กระทรวงยุติธรรมฟินแลนด์ (Vaalit.fi) / วิกิพีเดีย', sourceLabelEn: 'Ministry of Justice (Vaalit.fi) / Wikipedia',
    mapCredit: 'geoBoundaries ADM1 (19 Regions)',
    totalSeats: 200, majority: 101, totalVotes: natValid, turnout: natTurnout,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions', distUnitEn: 'electoral districts',
    partyMeta, standings, regionStats, districts
  };
  console.log(`FI-2023: ${districts.length}/13 electoral districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · 200 seats · ${Object.keys(regionStats).length}/19 regions`);
  writeCountry('fi', '2023', fiData, {
    src: 'https://en.wikipedia.org/wiki/2023_Finnish_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต ฟินแลนด์ 2023 (Vaalit.fi / วิกิพีเดีย)', srcEn: 'electoral district results (Vaalit.fi / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties: FI_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาฟินแลนด์ 2023 (19 แคว้น · 13 เขต · 200 ที่นั่ง)', 'คะแนนพรรครายเขต ฟินแลนด์ 2023 (13 เขต)');
}

/* 6) LATVIA (lv-2026) — 5 Electoral Constituencies · 100 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/lv-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['lv-2026'];
  const LV_MAP = { 'Riga': 'RIG', 'Vidzeme': 'VID', 'Latgale': 'LAT', 'Zemgale': 'ZEM', 'Kurzeme': 'KUR' };
  const LV_COLS = ['AS', 'LPV', 'SV', 'NA', 'PRO', 'JV'];
  const LV_FULL = {
    AS: 'United List (AS)', LPV: 'Latvia First (LPV)', SV: 'Sovereign Power (SV–AJ)',
    NA: 'National Alliance (NA)', PRO: 'The Progressives (PRO)', JV: 'New Unity (JV)', OTH: 'Others'
  };
  const parties = {
    AS: { s: 'AS', color: '#F59E0B' }, LPV: { s: 'LPV', color: '#991B1B' }, SV: { s: 'SV–AJ', color: '#7C3AED' },
    NA: { s: 'NA', color: '#B45309' }, PRO: { s: 'PRO', color: '#DC2626' }, JV: { s: 'JV', color: '#16A34A' },
    OTH: { s: 'Others', color: '#64748B' }
  };
  const wiki = b7.lv.text;
  const pIdx = wiki.indexOf('=== By constituency ==='), pTbl = wiki.slice(wiki.indexOf('{|', pIdx), wiki.indexOf('\n|}', pIdx));
  const pctByReg = {};
  for (const row of pTbl.split(/\n\|-/)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 9) continue;
    const nm = cleanCell(ls[0].slice(1)), rid = LV_MAP[nm];
    if (!rid) continue;
    const p = { nm };
    for (let i = 0; i < LV_COLS.length; i++) p[LV_COLS[i]] = parseFloatSafe(cleanCell(ls[1 + i].slice(1)));
    p.OTH = parseFloatSafe(cleanCell(ls[7].slice(1)));
    p.turnout = parseFloatSafe(cleanCell(ls[8].slice(1)));
    pctByReg[rid] = p;
  }
  const sIdx = wiki.indexOf('=== Seat distribution ==='), sTbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));
  const seatsByReg = {};
  let sumSeats = 0;
  for (const row of sTbl.split(/\n\|-/)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 8) continue;
    const nm = cleanCell(ls[0].slice(1)), rid = LV_MAP[nm];
    if (!rid) continue;
    const s = {}; let tot = 0;
    for (let i = 0; i < LV_COLS.length; i++) { const v = parseNum(cleanCell(ls[1 + i].slice(1))); s[LV_COLS[i]] = v; tot += v; }
    s.tot = tot; sumSeats += tot; seatsByReg[rid] = s;
  }
  const candD = {};
  data.districts = ['RIG', 'VID', 'LAT', 'ZEM', 'KUR'].map(rid => {
    const pr = pctByReg[rid], sr = seatsByReg[rid];
    const partyCands = LV_COLS.map(code => ({ code, name: LV_FULL[code], pct: pr[code], seats: sr[code], vScaled: Math.round(pr[code] * 100) })).sort((a, b) => b.pct - a.pct);
    const allCands = [...partyCands, { code: 'OTH', name: 'Others', pct: pr.OTH, seats: 0, vScaled: Math.round(pr.OTH * 100) }];
    if (data.regionStats[rid]) {
      data.regionStats[rid].seats = sr.tot;
      data.regionStats[rid].mix = partyCands.filter(c => c.seats > 0).sort((a, b) => b.seats - a.seats || b.pct - a.pct).map(c => ({ code: c.code, seats: c.seats }));
    }
    const w = partyCands[0], ru = partyCands[1];
    const seatStr = partyCands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ');
    candD[rid + '|1'] = {
      e: 0, t: pr.turnout, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2026_Latvian_parliamentary_election#By_constituency',
      c: allCands.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งสัดส่วน (${sr.tot} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `PR constituency (${sr.tot} seats · ${seatStr}) · Votes column shows % × 100.`]
    };
    return { region: rid, no: 1, name: `${pr.nm} (${sr.tot})`, winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct };
  });
  console.log(`LV-2026: ${data.districts.length}/5 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats}/100 seats`);
  if (data.districts.length !== 5 || sumSeats !== 100) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('lv', '2026', data, {
    src: 'https://en.wikipedia.org/wiki/2026_Latvian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต ลัตเวีย (CVK / วิกิพีเดีย)', srcEn: 'constituency results (CVK / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาลัตเวีย 2026 (5 เขต · 100 ที่นั่ง)', 'คะแนนพรรครายเขต ลัตเวีย 2026 (5 เขต)');
}

/* 7) SLOVENIA (si-2026) — 8 Electoral Constituencies · 88 Constituency Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/si-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['si-2026'];
  const wiki = b7.si.text, tIdx = wiki.indexOf('==== Turnout by electoral districts ====');
  const tTbl = wiki.slice(wiki.indexOf('{|', tIdx), wiki.indexOf('\n|}', tIdx));
  const SI_NAME_TO_ID = {
    'Kranj': 'VE1', 'Postojna': 'VE2', 'Ljubljana – Center': 'VE3', 'Ljubljana – Bežigrad': 'VE4',
    'Celje': 'VE5', 'Novo Mesto': 'VE6', 'Maribor': 'VE7', 'Ptuj': 'VE8'
  };
  const eligById = {};
  for (const row of tTbl.split(/\n\|-/).slice(1)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 3) continue;
    const rid = SI_NAME_TO_ID[cleanCell(ls[0].slice(1))];
    if (rid) eligById[rid] = parseNum(cleanCell(ls[1].slice(1)));
  }
  const SI_FULL = {
    GS: 'Freedom Movement (GS)', SDS: 'Slovenian Democratic Party (SDS)', SA: 'Skupaj v Akcijo (NSi–SLS–FOKUS)',
    SD: 'Social Democrats (SD)', DEM: 'Democrats (Anže Logar)', LV: 'Levica–Vesna (LV)', RES: 'Resni.ca', OTH: 'Others'
  };
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : k, color: v.color };
  const labels = {
    VE1: 'VE 1 · Kranj', VE2: 'VE 2 · Postojna', VE3: 'VE 3 · Ljubljana Center', VE4: 'VE 4 · Ljubljana Bežigrad',
    VE5: 'VE 5 · Celje', VE6: 'VE 6 · Novo Mesto', VE7: 'VE 7 · Maribor', VE8: 'VE 8 · Ptuj'
  };
  const candD = {};
  data.districts = ['VE1', 'VE2', 'VE3', 'VE4', 'VE5', 'VE6', 'VE7', 'VE8'].map(rid => {
    const rs = data.regionStats[rid];
    const partyCands = rs.candidates.filter(c => c.code !== 'OTH').sort((a, b) => b.votes - a.votes);
    const othCand = rs.candidates.find(c => c.code === 'OTH');
    const allCands = [...partyCands, ...(othCand ? [othCand] : [])];
    const w = partyCands[0], ru = partyCands[1];
    candD[rid + '|1'] = {
      e: eligById[rid] || 0, t: rs.turnout || 0, v: rs.totalVotes,
      u: 'https://en.wikipedia.org/wiki/2026_Slovenian_parliamentary_election#Constituency_results',
      c: allCands.map(c => [SI_FULL[c.code] || c.name, '', c.code, c.votes, 0, 0]),
      n: [
        `เขตเลือกตั้งสัดส่วน 11 ที่นั่ง (${labels[rid]} · ผลทางการ DVK รวมบัตรทางไปรษณีย์)`,
        `11-seat PR constituency (${labels[rid]} · Final DVK vote counts including postal ballots).`
      ]
    };
    return {
      region: rid, no: 1, name: `${labels[rid]} (11)`,
      winner: SI_FULL[w.code], code: w.code, votes: w.votes, pct: r1(w.votes / rs.totalVotes),
      runner: SI_FULL[ru.code], runnerCode: ru.code, runnerPct: r1(ru.votes / rs.totalVotes), lead: w.votes - ru.votes
    };
  });
  console.log(`SI-2026: ${data.districts.length}/8 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  data.distUnitEn = 'constituencies';
  writeCountry('si', '2026', data, {
    src: 'https://en.wikipedia.org/wiki/2026_Slovenian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต สโลวีเนีย (DVK / วิกิพีเดีย)', srcEn: 'constituency results (DVK / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาสโลวีเนีย 2026 (8 เขตเลือกตั้ง · 90 ที่นั่ง)', 'คะแนนพรรครายเขต สโลวีเนีย 2026 (8 เขต)');
}

/* 8) ALBANIA (al-2025) — 12 County Constituencies · 140 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/al-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['al-2025'];
  const AL_COLS = ['PS', 'PD', 'PSD', 'NISMA', 'PM', 'LB', 'KEA', 'DZH'];
  const AL_FULL = {
    PS: 'Socialist Party (PS)', PD: 'Democratic Party–ASHM (PD)', PSD: 'Social Democratic Party (PSD)',
    NISMA: 'Nisma–Shqipëria Bëhet', PM: 'Opportunity Party (PM)', LB: 'Lëvizja Bashkë (LB)',
    KEA: 'Euroatlantic Democrats (KEA)', DZH: 'Djathtas për Zhvillim (DZh)', OTH: 'Others'
  };
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k, color: v.color };
  parties.OTH = { s: 'Others', color: '#64748B' };
  const wiki = b7.al.text, aIdx = wiki.indexOf('=== Results by county ===');
  const aTbl = wiki.slice(wiki.indexOf('{|', aIdx), wiki.indexOf('\n|}', aIdx));
  const rawDivs = [];
  let sumSeats = 0;
  for (const row of aTbl.split(/\n\|-/)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 11) continue;
    const nm = cleanCell(ls[0].slice(1).replace(/\[\[File:[^\]]+\]\]/gi, ''));
    if (!data.regionStats[nm]) continue;
    const parsePS = raw => ({ pct: +((/(\d+(?:\.\d+)?)%/.exec(raw) || [0, 0])[1]), seats: +((/text=(\d+)/.exec(raw) || [0, 0])[1]) });
    const partyCands = []; let totSeats = 0;
    for (let i = 0; i < AL_COLS.length; i++) {
      const code = AL_COLS[i], { pct, seats } = parsePS(ls[1 + i]);
      totSeats += seats;
      if (pct > 0 || seats > 0) partyCands.push({ code, name: AL_FULL[code], pct, seats, vScaled: Math.round(pct * 100) });
    }
    const othPct = parsePS(ls[9]).pct, turnout = parsePS(ls[10]).pct;
    partyCands.sort((a, b) => b.pct - a.pct);
    const allCands = [...partyCands, ...(othPct > 0 ? [{ code: 'OTH', name: 'Others', pct: othPct, seats: 0, vScaled: Math.round(othPct * 100) }] : [])];
    sumSeats += totSeats;
    if (data.regionStats[nm] && turnout > 0) data.regionStats[nm].turnout = turnout;
    rawDivs.push({ nm, totSeats, turnout, partyCands, allCands });
  }
  const candD = {};
  data.districts = rawDivs.map(div => {
    const w = div.partyCands[0], ru = div.partyCands[1];
    const seatStr = div.partyCands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ');
    candD[div.nm + '|1'] = {
      e: 0, t: div.turnout, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2025_Albanian_parliamentary_election#Results_by_county',
      c: div.allCands.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งระดับมณฑล (${div.totSeats} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `County PR constituency (${div.totSeats} seats · ${seatStr}) · Votes column shows % × 100.`]
    };
    return { region: div.nm, no: 1, name: `${div.nm} (${div.totSeats})`, winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct };
  });
  console.log(`AL-2025: ${data.districts.length}/12 counties · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats}/140 seats`);
  if (data.districts.length !== 12 || sumSeats !== 140) process.exit(1);
  data.distUnitEn = 'counties';
  writeCountry('al', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Albanian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายมณฑล แอลเบเนีย (KQZ / วิกิพีเดีย)', srcEn: 'county results (KQZ / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาแอลเบเนีย 2025 (12 มณฑล · 140 ที่นั่ง)', 'คะแนนพรรครายมณฑล แอลเบเนีย 2025 (12 มณฑล)');
}
