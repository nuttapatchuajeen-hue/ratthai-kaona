/* election/world/build-cand-batch9.js — สร้าง districts + *-cand.js ให้ Batch 9 (7 ประเทศโอเชียเนีย/แคริบเบียน/แอฟริกา):
   1) วานูอาตู (vu-2025 · 18 เขต ใน 6 จังหวัด · 216 ผู้สมัคร · 52 ส.ส.)
   2) คิริบาส (ki-2024 · 23 เขตเกาะ ใน 3 กลุ่มเกาะ · 44 ส.ส. · รวม 3 เขตไร้คู่แข่ง)
   3) หมู่เกาะมาร์แชลล์ (mh-2023 · 24 อะทอลล์ · 118 ผู้สมัคร · 33 ส.ส. · รวม Wotho ไร้คู่แข่ง)
   4) ไมโครนีเซีย (fm-2023 · 14 เขต ใน 4 รัฐ · 29 ผู้สมัคร · 14 ส.ส.)
   5) ปาเลา (pw-2024 · 16 รัฐ สภาผู้แทนฯ · 45 ผู้สมัคร · 16 ส.ส.)
   6) เซเชลส์ (sc-2025 · 26 เขต FPTP · คะแนนทางการ ECS)
   7) เบลีซ (bz-2025 · 31 เขต FPTP ใน 6 เขตปกครอง · 95 ผู้สมัคร · ผลทางการ EBC ตรวจยอดตรง 100%)
   ใช้: node build-cand-batch9.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch9.js <dir>'); process.exit(1); }

const b3 = JSON.parse(fs.readFileSync(path.join(dir, 'b3-wiki.json'), 'utf8'));
const b9 = JSON.parse(fs.readFileSync(path.join(dir, 'b9-wiki.json'), 'utf8'));
const OLD = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch';

const cleanCell = s => {
  let t = String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<ref[^>]*\/>/g, '')
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .trim();
  const bar = t.indexOf('|');
  if (bar >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort)/i.test(t.slice(0, bar).trim())) {
    t = t.slice(bar + 1);
  }
  return t.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/'''?/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
};
const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;
const r2 = x => Math.round(x * 100) / 100;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch9.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) VANUATU (vu-2025) — 18 Constituencies across 6 Provinces · 216 Candidates · 52 MPs */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/vu-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['vu-2025'];
  const CONST_TO_PROV = {
    'Banks': 'TOR', 'Torres': 'TOR',
    'Luganville': 'SAN', 'Malo–Aore': 'SAN', 'Santo': 'SAN',
    'Ambae': 'PEN', 'Maewo': 'PEN', 'Pentecost': 'PEN',
    'Ambrym': 'MAL', 'Malekula': 'MAL', 'Paama': 'MAL',
    'Efate': 'SHE', 'Epi': 'SHE', 'Port Vila': 'SHE', 'Shepherds': 'SHE', 'Tongoa': 'SHE',
    'Southern Islands': 'TAF', 'Tanna': 'TAF'
  };
  const VU_PARTIES = {
    LPV: { s: 'LPV', color: '#2563EB' }, VP: { s: 'VP', color: '#16A34A' }, UMP: { s: 'UMP', color: '#DC2626' },
    IG: { s: 'Iauko', color: '#F59E0B' }, RDP: { s: 'RDP', color: '#0284C7' }, RMC: { s: 'RMC', color: '#7C3AED' },
    GJP: { s: 'GJP', color: '#15803D' }, LAV: { s: 'Laverwo', color: '#0D9488' }, NUP: { s: 'NUP', color: '#EA580C' },
    PUDP: { s: 'PUDP', color: '#EC4899' }, PPP: { s: 'PPP', color: '#8B5CF6' }, GRN: { s: 'Greens', color: '#22C55E' },
    NAG: { s: 'Nagriamel', color: '#B45309' }, OTH: { s: 'Other', color: '#64748B' }
  };
  const mapVUParty = raw => {
    const t = cleanCell(raw);
    if (/Leaders Party/i.test(t)) return { code: 'LPV', key: 'LPV' };
    if (/Vanua'aku/i.test(t)) return { code: 'VP', key: 'VP' };
    if (/Union of Moderate/i.test(t)) return { code: 'UMP', key: 'UMP' };
    if (/Iauko Group/i.test(t)) return { code: 'IG', key: 'IG' };
    if (/Rural Development/i.test(t)) return { code: 'RDP', key: 'RDP' };
    if (/Reunification Movement/i.test(t)) return { code: 'RMC', key: 'RMC' };
    if (/Land and Justice/i.test(t)) return { code: 'GJP', key: 'GJP' };
    if (/^Independent$/i.test(t)) return { code: 'OTH', key: 'IND' };
    if (/Laverwo/i.test(t)) return { code: 'OTH', key: 'LAV' };
    if (/National United/i.test(t)) return { code: 'OTH', key: 'NUP' };
    if (/People's Unity/i.test(t)) return { code: 'OTH', key: 'PUDP' };
    if (/People's Progressive/i.test(t)) return { code: 'OTH', key: 'PPP' };
    if (/Green Confederation/i.test(t)) return { code: 'OTH', key: 'GRN' };
    if (/Nagriamel/i.test(t)) return { code: 'OTH', key: 'NAG' };
    return { code: 'OTH', key: 'OTH' };
  };
  const vuRe = /\{\{Election results\s*\n\|caption=([^\n]+)([\s\S]*?)\n\}\}/g;
  const rawDivs = [];
  let m, totEl = 0;
  while ((m = vuRe.exec(b3.vu.text)) !== null) {
    const cname = cleanCell(m[1]), body = m[2], prov = CONST_TO_PROV[cname];
    if (!prov) throw new Error('Unknown VU constituency: ' + cname);
    const inv = parseNum((body.match(/\|invalid\s*=\s*([\d,]+)/i) || [])[1]);
    const elec = parseNum((body.match(/\|electorate\s*=\s*([\d,]+)/i) || [])[1]);
    const cands = [];
    for (const ln of body.split('\n')) {
      const cm = /^\|cand(\d+)=(.+?)\|party\1=(.+?)\|votes\1=(\d+)/.exec(ln);
      if (!cm) continue;
      const el = /'''/.test(cm[2]), name = cleanCell(cm[2]), pt = mapVUParty(cm[3]), votes = +cm[4];
      if (name && votes > 0) cands.push({ name, code: pt.code, key: pt.key, votes, el });
    }
    cands.sort((a, b) => b.votes - a.votes);
    const elected = cands.filter(c => c.el);
    totEl += elected.length;
    rawDivs.push({ cname, prov, inv, elec, cands, elected });
  }
  rawDivs.sort((a, b) => a.prov.localeCompare(b.prov) || a.cname.localeCompare(b.cname, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.prov] = (no[div.prov] || 0) + 1;
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const t = div.elec > 0 ? r2((valid + div.inv) / div.elec * 100) : 0;
    const w = div.cands[0], ru = div.cands[1], seats = div.elected.length;
    const elList = div.elected.map(e => `${e.name} (${e.key})`).join(', ');
    candD[div.prov + '|' + n] = {
      e: div.elec, t, v: valid,
      u: 'https://en.wikipedia.org/wiki/2025_Vanuatuan_general_election#By_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0]),
      n: seats > 1
        ? [`เขตหลายเบอร์ระบบ SNTV (${seats} ที่นั่ง) · ผู้ได้รับเลือกเป็น ส.ส.: ${elList}`, `${seats}-seat SNTV constituency · Elected MPs: ${elList}.`]
        : [`เขตเลือกตั้งเดี่ยว (1 ที่นั่ง) · ผู้ได้รับเลือก: ${elList}`, `Single-member FPTP constituency · Elected MP: ${elList}.`]
    };
    return {
      region: div.prov, no: n, name: seats > 1 ? `${div.cname} (${seats})` : div.cname,
      winner: seats > 1 ? `${w.name} +${seats - 1} MPs` : w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });
  console.log(`VU-2025: ${data.districts.length}/18 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidates · ${totEl}/52 MPs`);
  if (data.districts.length !== 18 || totEl !== 52) process.exit(1);
  data.distUnitEn = 'constituencies';
  writeCountry('vu', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Vanuatuan_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร 18 เขต วานูอาตู 2025 (VEO / วิกิพีเดีย)', srcEn: 'candidate results across 18 constituencies (VEO / Wikipedia)',
    parties: VU_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาวานูอาตู 2025 (6 จังหวัด · 18 เขต · 52 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต วานูอาตู 2025 (18 เขต · 216 ผู้สมัคร)');
}

/* 2) KIRIBATI (ki-2024) — 23 Electoral Districts across Gilbert & Line/Phoenix · 44 MPs */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/ki-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['ki-2024'];
  const KI_LINE = new Set(['Fanning (Tabuaeran)', 'Kiritimati (includes Kanton)', 'Washington (Teraina)']);
  const parties = { EL: { s: 'Non-partisan', color: data.partyMeta.EL.color } };

  const ki = b9['2024 Kiribati parliamentary election'].text;
  const kiSec = ki.slice(ki.indexOf('===By electoral district==='));
  const kiBlocks = kiSec.split(/\n====\s*/).slice(1);
  const rawDivs = [];
  let totEl = 0;

  for (const blk of kiBlocks) {
    const head = cleanCell(blk.split('\n')[0].replace(/====.*$/, ''));
    const reg = KI_LINE.has(head) ? 'LIN' : 'GIL';
    const seatM = /\((\d+)\s+seat/i.exec(blk.slice(0, 120));
    const seats = seatM ? +seatM[1] : 1;
    const tblStart = blk.indexOf('{|'), tblEnd = blk.indexOf('\n|}', tblStart);
    const tbl = blk.slice(tblStart, tblEnd);
    const hasR2 = /Second round/i.test(tbl.slice(0, 400));
    const isUnoppTable = /!Candidate\s*\n!Notes/i.test(tbl.slice(0, 150));
    const cands = [];
    let valid = 0, inv = 0, regV = 0;

    for (const row of tbl.split(/\n\|-/).slice(hasR2 ? 2 : 1)) {
      const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|') && !l.startsWith('|-'));
      if (!line) continue;
      const cs = line.slice(1).split('||').map(c => c.replace(/^(?:align|style|colspan|rowspan)[^|]*\|/i, '').trim());
      const rawNm = cs[0] || '';
      const nm = cleanCell(rawNm);
      if (/Valid ballots/i.test(nm)) { valid = parseNum(cleanCell(cs[1])); continue; }
      if (/Invalid\/blank/i.test(nm)) { inv = parseNum(cleanCell(cs[1])); continue; }
      if (/Registered/i.test(nm)) { regV = parseNum(cleanCell(cs[1])); continue; }
      if (/Total ballots/i.test(nm) || !nm) continue;
      const inc = /\*/.test(rawNm) ? 1 : 0;
      if (isUnoppTable) {
        const notes = cleanCell(cs[1]);
        cands.push({ name: nm, v1: 0, v2: 0, inc, el: /Elected/i.test(notes), unopp: true });
      } else {
        const v1 = parseNum(cleanCell(cs[1]));
        const v2 = hasR2 && cs.length >= 6 && !/n\/a/i.test(cs[3]) ? parseNum(cleanCell(cs[3])) : 0;
        const notes = cleanCell(cs[cs.length - 1]);
        if (v1 > 0) cands.push({ name: nm, v1, v2, inc, el: /\bElected\b/i.test(notes), unopp: false });
      }
    }
    const elected = cands.filter(c => c.el);
    totEl += elected.length;
    if (elected.length !== seats) throw new Error(`KI ${head}: expected ${seats} elected, got ${elected.length}`);
    rawDivs.push({ head, reg, seats, hasR2, isUnopp: isUnoppTable, valid, inv, regV, cands, elected });
  }

  rawDivs.sort((a, b) => a.reg.localeCompare(b.reg) || a.head.localeCompare(b.head, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.reg] = (no[div.reg] || 0) + 1;
    const elNames = div.elected.map(e => e.name + (e.v2 ? ` (R2: ${e.v2.toLocaleString()})` : '')).join(', ');
    if (div.isUnopp) {
      candD[div.reg + '|' + n] = {
        e: 0, t: 0, v: 0, un: 1,
        u: 'https://en.wikipedia.org/wiki/2024_Kiribati_parliamentary_election#By_electoral_district',
        c: [],
        n: [`ผู้สมัครได้รับเลือกโดยไม่มีคู่แข่ง (${div.seats} ที่นั่ง): ${elNames}`, `Elected unopposed (${div.seats} seat${div.seats > 1 ? 's' : ''}): ${elNames}.`]
      };
      return {
        region: div.reg, no: n, name: div.seats > 1 ? `${div.head} (${div.seats})` : div.head,
        winner: div.seats > 1 ? `${div.elected[0].name} +${div.seats - 1} MPs` : div.elected[0].name,
        code: 'EL', un: 1
      };
    }
    div.cands.sort((a, b) => b.v1 - a.v1);
    const w = div.cands[0], ru = div.cands[1];
    const t = div.regV > 0 ? r2((div.valid + div.inv) / div.regV * 100) : 0;
    candD[div.reg + '|' + n] = {
      e: div.regV, t, v: div.valid,
      u: 'https://en.wikipedia.org/wiki/2024_Kiribati_parliamentary_election#By_electoral_district',
      c: div.cands.map(c => [c.name, '', 'EL', c.v1, 0, c.inc]),
      n: [
        `เขตเลือกตั้งเกาะระบบ 2 รอบ (${div.seats} ที่นั่ง) · ผู้ได้รับเลือกเป็น ส.ส.: ${elNames} · ตารางแสดงคะแนนรอบแรกเทียบจำนวนบัตรดี`,
        `${div.seats}-seat two-round island constituency · Elected MPs: ${elNames} · Table shows 1st-round votes vs valid ballots.`
      ]
    };
    return {
      region: div.reg, no: n, name: div.seats > 1 ? `${div.head} (${div.seats})` : div.head,
      winner: div.seats > 1 ? `${w.name} +${div.seats - 1} MPs` : w.name,
      code: 'EL', votes: w.v1, pct: r1(w.v1 / div.valid),
      runner: ru ? ru.name : '', runnerCode: ru ? 'EL' : '', runnerPct: ru ? r1(ru.v1 / div.valid) : null,
      lead: ru ? w.v1 - ru.v1 : w.v1
    };
  });
  console.log(`KI-2024: ${data.districts.length}/23 districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} contested candidates · ${totEl}/44 MPs`);
  if (data.districts.length !== 23 || totEl !== 44) process.exit(1);
  data.distUnitEn = 'island districts';
  writeCountry('ki', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Kiribati_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร 23 เขตเกาะ คิริบาส 2024 (วิกิพีเดีย)', srcEn: 'candidate results across 23 island districts (Wikipedia)',
    validTh: 'บัตรดีรอบแรก (1st round)', validEn: 'Valid ballots (1st round)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาคิริบาส 2024 (3 กลุ่มเกาะ · 23 เขตเกาะ · 44 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต คิริบาส 2024 (23 เขตเกาะ)');
}

/* 3) MARSHALL ISLANDS (mh-2023) — 24 Atolls · 118 Candidates · 33 Nitijeļā MPs */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/mh-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['mh-2023'];
  const MH_NORM = { 'Kili/Bikini/Ejit': 'Kili', 'Utrok': 'Utirik' };
  const parties = { IND: { s: 'Non-partisan', color: data.partyMeta.IND.color } };

  const mh = fs.readFileSync(path.join(OLD, 'batch19/en-2023-marshallese-general-election.wiki'), 'utf8');
  const mhT = mh.slice(mh.indexOf('{|', mh.indexOf('==Results==')), mh.indexOf('\n|}', mh.indexOf('==Results==')));
  const mhList = [];
  let cur = null;
  for (const row of mhT.split(/\n\|-/).slice(1)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|') && !l.startsWith('|-'));
    if (!line) continue;
    const cs = line.slice(1).split('||').map(c => c.replace(/^(?:align|style|colspan|rowspan)[^|]*\|/i, '').trim());
    let off = 0;
    if (cs.length >= 4) {
      const rawD = cleanCell(cs[0]);
      const sm = /^(.+?)\s*\((\d+)\)$/.exec(rawD);
      const rawNm = sm ? sm[1].trim() : rawD;
      cur = { name: rawNm, rid: MH_NORM[rawNm] || rawNm, seats: sm ? +sm[2] : 1, cands: [] };
      mhList.push(cur);
      off = 1;
    }
    if (!cur) continue;
    const cand = cleanCell(cs[off]), v = parseNum(cleanCell(cs[off + 1])), notes = cleanCell(cs[off + 2]);
    const el = /\b(?:Re-)?elected\b/i.test(notes), unopp = /unopposed/i.test(notes);
    const inc = /Re-elected|Unseated/i.test(notes) ? 1 : 0;
    if (cand && (v > 0 || unopp)) cur.cands.push({ name: cand, v, el, unopp, inc });
  }
  const candD = {};
  let totEl = 0;
  data.districts = mhList.map(div => {
    const elected = div.cands.filter(c => c.el);
    totEl += elected.length;
    if (elected.length !== div.seats) throw new Error(`MH ${div.name}: expected ${div.seats}, got ${elected.length}`);
    const elNames = elected.map(e => e.name).join(', ');
    if (div.cands.length === 1 && div.cands[0].unopp) {
      candD[div.rid + '|1'] = {
        e: 0, t: 0, v: 0, un: 1,
        u: 'https://en.wikipedia.org/wiki/2023_Marshallese_general_election#Results',
        c: [], n: [`ได้รับเลือกโดยไม่มีคู่แข่ง: ${elNames}`, `Re-elected unopposed: ${elNames}.`]
      };
      return { region: div.rid, no: 1, name: div.name, winner: elected[0].name, code: 'IND', un: 1 };
    }
    div.cands.sort((a, b) => b.v - a.v);
    const sumV = div.cands.reduce((s, c) => s + c.v, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.rid + '|1'] = {
      e: 0, t: 0, v: sumV,
      u: 'https://en.wikipedia.org/wiki/2023_Marshallese_general_election#Results',
      c: div.cands.map(c => [c.name, '', 'IND', c.v, 0, c.inc]),
      n: div.seats > 1
        ? [`อะทอลล์หลายที่นั่งระบบ Block Vote (${div.seats} ที่นั่ง · ไร้พรรคการเมือง) · ผู้ได้รับเลือก: ${elNames}`, `${div.seats}-seat non-partisan block-vote atoll · Elected MPs: ${elNames}.`]
        : [`เขตอะทอลล์เดี่ยว (1 ที่นั่ง · ไร้พรรคการเมือง) · ผู้ได้รับเลือก: ${elNames}`, `Single-member non-partisan atoll · Elected MP: ${elNames}.`]
    };
    return {
      region: div.rid, no: 1, name: div.seats > 1 ? `${div.name} (${div.seats})` : div.name,
      winner: div.seats > 1 ? `${w.name} +${div.seats - 1} MPs` : w.name,
      code: 'IND', votes: w.v, pct: r1(w.v / sumV),
      runner: ru ? ru.name : '', runnerCode: ru ? 'IND' : '', runnerPct: ru ? r1(ru.v / sumV) : null,
      lead: ru ? w.v - ru.v : w.v
    };
  });
  console.log(`MH-2023: ${data.districts.length}/24 atolls · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidates · ${totEl}/33 MPs`);
  if (data.districts.length !== 24 || totEl !== 33) process.exit(1);
  data.distUnitEn = 'atolls';
  writeCountry('mh', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Marshallese_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร 24 อะทอลล์ หมู่เกาะมาร์แชลล์ 2023 (RMI EA / วิกิพีเดีย)', srcEn: 'candidate results across 24 atolls (RMI EA / Wikipedia)',
    validTh: 'คะแนนรวม (Block Vote)', validEn: 'Total votes cast',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาหมู่เกาะมาร์แชลล์ 2023 (24 อะทอลล์ · 33 ที่นั่ง)', 'คะแนนผู้สมัครรายอะทอลล์ หมู่เกาะมาร์แชลล์ 2023 (24 อะทอลล์)');
}

/* 4) MICRONESIA (fm-2023) — 14 Constituencies across 4 States · 29 Candidates · 14 MPs */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/fm-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['fm-2023'];
  const parties = {
    INC: { s: 'Incumbent', color: data.partyMeta.INC.color },
    NEW: { s: 'Newcomer', color: data.partyMeta.NEW.color },
    OTH: { s: 'Challenger', color: data.partyMeta.OTH.color }
  };
  const fm = fs.readFileSync(path.join(OLD, 'batch19/en-2023-micronesian-general-election.wiki'), 'utf8');
  const fmT = fm.slice(fm.indexOf('{|', fm.indexOf('==Results==')), fm.indexOf('\n|}', fm.indexOf('==Results==')));
  let curSt = '', curFd = null;
  const fmList = [];
  for (const row of fmT.split(/\n\|-/).slice(1)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|') && !l.startsWith('|-'));
    if (!line) continue;
    const cs = line.slice(1).split('||').map(c => c.replace(/^(?:align|style|colspan|rowspan)[^|]*\|/i, '').trim());
    let off = 0;
    if (cs.length >= 6) { curSt = cleanCell(cs[0]); curFd = { state: curSt, dist: cleanCell(cs[1]), cands: [] }; fmList.push(curFd); off = 2; }
    else if (cs.length === 5) { curFd = { state: curSt, dist: cleanCell(cs[0]), cands: [] }; fmList.push(curFd); off = 1; }
    if (!curFd) continue;
    const cand = cleanCell(cs[off]), v = parseNum(cleanCell(cs[off + 1])), notes = cleanCell(cs[off + 3]);
    if (cand && v > 0) {
      const inc = /Re-elected|Unseated/i.test(notes) ? 1 : 0;
      const el = /\b(?:Re-)?elected\b/i.test(notes);
      curFd.cands.push({ name: cand, v, inc, el, unopp: /unopposed/i.test(notes) });
    }
  }
  const no = {}, candD = {};
  data.districts = fmList.map(div => {
    const n = no[div.state] = (no[div.state] || 0) + 1;
    div.cands.sort((a, b) => b.v - a.v);
    const valid = div.cands.reduce((s, c) => s + c.v, 0);
    const w = div.cands[0], ru = div.cands[1];
    const wCode = w.inc ? 'INC' : 'NEW';
    const ruCode = ru ? (ru.inc ? 'INC' : 'OTH') : '';
    const isAL = /At-Large/i.test(div.dist);
    candD[div.state + '|' + n] = {
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2023_Micronesian_general_election#Results',
      c: div.cands.map(c => [c.name, '', c.el ? (c.inc ? 'INC' : 'NEW') : (c.inc ? 'INC' : 'OTH'), c.v, 0, c.inc]),
      n: [
        `${isAL ? 'เขตบัญชีรัฐ (At-Large วาระ 4 ปี)' : 'เขตเลือกตั้งย่อย (วาระ 2 ปี)'} · ไมโครนีเซียไม่มีพรรคการเมือง${w.unopp ? ' · ชนะโดยไม่มีคู่แข่ง' : ''}`,
        `${isAL ? 'State At-Large seat (4-year term)' : 'Single-member district (2-year term)'} · Non-partisan${w.unopp ? ' · Unopposed' : ''}.`
      ]
    };
    return {
      region: div.state, no: n, name: `${div.state} · ${div.dist}`,
      winner: w.name, code: wCode, votes: w.v, pct: r1(w.v / valid),
      ...(ru ? { runner: ru.name, runnerCode: ruCode, runnerPct: r1(ru.v / valid), lead: w.v - ru.v } : {})
    };
  });
  console.log(`FM-2023: ${data.districts.length}/14 districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidates`);
  if (data.districts.length !== 14) process.exit(1);
  data.distUnitEn = 'districts';
  writeCountry('fm', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Micronesian_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร 14 เขต ไมโครนีเซีย 2023 (วิกิพีเดีย)', srcEn: 'candidate results across 14 districts (Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งคองเกรสไมโครนีเซีย 2023 (4 รัฐ · 14 เขต · 14 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต ไมโครนีเซีย 2023 (14 เขต)');
}

/* 5) PALAU (pw-2024) — 16 States (House of Delegates) · 45 Candidates */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/pw-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['pw-2024'];
  const PW_NORM = { 'Ngaremlengui': 'Ngeremlengui' };
  const parties = {
    IND: { s: 'Non-partisan', color: data.partyMeta.IND.color },
    OTH: { s: 'Write-in', color: data.partyMeta.OTH.color }
  };
  const pw = fs.readFileSync(path.join(OLD, 'batch17/en-2024-palauan-general-election.wiki'), 'utf8');
  const pwS = pw.indexOf('=== House of Delegates ===');
  const pwT = pw.slice(pw.indexOf('{|', pwS), pw.indexOf('\n|}', pwS));
  const pwList = [];
  let cur = null;
  for (const row of pwT.split(/\n\|-/).slice(1)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|') && !l.startsWith('|-'));
    if (!line) continue;
    const cs = line.slice(1).split('||').map(c => c.replace(/^(?:align|style|colspan|rowspan)[^|]*\|/i, '').trim());
    let off = 0;
    if (cs.length >= 4) { const nm = cleanCell(cs[0]); cur = { name: nm, rid: PW_NORM[nm] || nm, cands: [] }; pwList.push(cur); off = 1; }
    if (!cur) continue;
    const cand = cleanCell(cs[off]), v = parseNum(cleanCell(cs[off + 1]));
    if (cand && v > 0) cur.cands.push({ name: cand, v, isW: /^Write-in$/i.test(cand) });
  }
  const candD = {};
  data.districts = pwList.map(div => {
    div.cands.sort((a, b) => (a.isW - b.isW) || b.v - a.v);
    const valid = div.cands.reduce((s, c) => s + c.v, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.rid + '|1'] = {
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2024_Palauan_general_election#House_of_Delegates',
      c: div.cands.map(c => [c.name, '', c.isW ? 'OTH' : 'IND', c.v, 0, 0]),
      n: [`เขตเลือกรัฐละ 1 ที่นั่ง (House of Delegates · ไร้พรรคการเมือง)`, `Single-member state delegate (House of Delegates · non-partisan).`]
    };
    return {
      region: div.rid, no: 1, name: div.rid,
      winner: w.name, code: 'IND', votes: w.v, pct: r1(w.v / valid),
      ...(ru ? { runner: ru.name, runnerCode: ru.isW ? 'OTH' : 'IND', runnerPct: r1(ru.v / valid), lead: w.v - ru.v } : {})
    };
  });
  console.log(`PW-2024: ${data.districts.length}/16 states · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidates`);
  if (data.districts.length !== 16) process.exit(1);
  data.distUnitEn = 'states';
  writeCountry('pw', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Palauan_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งสภาผู้แทนฯ 16 รัฐ ปาเลา 2024 (PEC / วิกิพีเดีย)', srcEn: 'House of Delegates results across 16 states (PEC / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาผู้แทนฯ ปาเลา 2024 (16 รัฐ · 16 ที่นั่ง)', 'คะแนนผู้สมัครสภาผู้แทนฯ รายรัฐ ปาเลา 2024 (16 รัฐ)');
}

/* 6) SEYCHELLES (sc-2025) — 26 FPTP Electoral Areas · Official ECS Vote Counts */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/sc-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['sc-2025'];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/sc.js'), 'utf8'))(gWin);
  const SC_FULL = { US: 'United Seychelles (US)', LDS: 'Linyon Demokratik Seselwa (LDS)', OTH: 'Other Parties / Independents' };
  const parties = {
    US: { s: 'US', color: data.partyMeta.US.color },
    LDS: { s: 'LDS', color: data.partyMeta.LDS.color },
    OTH: { s: 'Others', color: data.partyMeta.OTH.color }
  };
  const candD = {};
  data.districts = gWin.EWORLD_COUNTRY_GEO.sc.regions.map(r => {
    const rs = data.regionStats[r.id];
    const major = rs.candidates.filter(c => c.code !== 'OTH').sort((a, b) => b.votes - a.votes);
    const oth = rs.candidates.filter(c => c.code === 'OTH' && c.votes > 0);
    const allC = [...major, ...oth];
    const w = major[0], ru = major[1];
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: rs.totalVotes,
      u: 'https://www.ecs.sc/',
      c: allC.map(c => [SC_FULL[c.code] || c.code, '', c.code, c.votes, 0, 0]),
      n: [`เขตเลือกตั้งเดี่ยวระบบ FPTP (1 ที่นั่ง · ผลทางการ Electoral Commission Seychelles)`, `Single-member FPTP electoral area (official Electoral Commission Seychelles results).`]
    };
    return {
      region: r.id, no: 1, name: r.en,
      winner: SC_FULL[w.code], code: w.code, votes: w.votes, pct: r1(w.votes / rs.totalVotes),
      runner: SC_FULL[ru.code], runnerCode: ru.code, runnerPct: r1(ru.votes / rs.totalVotes), lead: w.votes - ru.votes
    };
  });
  console.log(`SC-2025: ${data.districts.length}/26 electoral areas · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} rows`);
  if (data.districts.length !== 26) process.exit(1);
  data.distUnitEn = 'electoral areas';
  writeCountry('sc', '2025', data, {
    src: 'https://www.ecs.sc/', page: 'https://www.ecs.sc/',
    srcTh: 'ผลเลือกตั้งรายเขต เซเชลส์ 2025 (Electoral Commission Seychelles)', srcEn: 'electoral area results (Electoral Commission Seychelles)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเซเชลส์ 2025 (26 เขต FPTP · 34 ที่นั่ง)', 'คะแนนพรรครายเขต เซเชลส์ 2025 (26 เขต)');
}

/* 7) BELIZE (bz-2025) — 31 FPTP Divisions across 6 Districts · Official EBC 3-Page PDF */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/bz-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['bz-2025'];
  // Ensure IND and OTH exist in partyMeta for non-PUP/UDP runners-up (Dangriga, Corozal Bay, Toledo East)
  if (!data.partyMeta.IND) data.partyMeta.IND = { short: 'อิสระ (Independent)', en: 'Independent', color: '#64748B' };
  if (!data.partyMeta.OTH) data.partyMeta.OTH = { short: 'พรรคเล็กอื่นๆ (PNP/BJM/PDM)', en: 'Other Parties', color: '#7C3AED' };

  const BZ_PARTIES = {
    PUP:   { s: 'PUP', color: '#2563EB' },
    UDP_T: { s: 'UDP (Panton)', color: '#DC2626' },
    UDP_S: { s: 'UDP (Shyne)', color: '#B91C1C' },
    UDP_B: { s: 'UDP (Boots)', color: '#991B1B' },
    BJM:   { s: 'BJM', color: '#16A34A' },
    PDM:   { s: 'PDM', color: '#7C3AED' },
    PNP:   { s: 'PNP', color: '#D97706' },
    GODP:  { s: 'GODP', color: '#94A3B8' }
  };
  const cardCodeOf = pk => pk === 'PUP' ? 'PUP' : pk.startsWith('UDP') ? 'UDP' : pk === 'IND' ? 'IND' : 'OTH';

  // Exact official Elections & Boundaries Commission results (March 12, 2025)
  const BZ_DIVS = [
    ['BZ', 'Freetown', 4055, 2421, 41, [['Francis William Fonseca', 'PUP', 2164], ['Abraham Erlington Flowers', 'UDP_S', 216]]],
    ['BZ', 'Caribbean Shores', 4383, 2505, 51, [['Kareem David Musa', 'PUP', 2025], ['Andrew Leo Bradley', 'UDP_T', 320], ['Tyrone "Ty" Louriano', 'UDP_S', 109]]],
    ['BZ', 'Pickstock', 0, 0, 0, [['Anthony Robert Mahler', 'PUP', 0]], 1],
    ['BZ', 'Fort George', 0, 0, 0, [['Henry Charles Usher Sr.', 'PUP', 0]], 1],
    ['BZ', 'Albert', 3111, 2340, 60, [['Tracy Panton', 'UDP_T', 1243], ['Kaya Cattouse', 'PUP', 1014], ['Jose Luis "Jun" Espat', 'UDP_S', 20], ['Cornelio Day Rogelio Galvez', 'PDM', 3]]],
    ['BZ', "Queen's Square", 2824, 2026, 72, [['Godwin Dominic Haylock', 'UDP_T', 1192], ['Dr. Lorna Marie McKay', 'PUP', 687], ['Shane Devon Williams', 'UDP_S', 66], ['Garry Matus', 'PDM', 9]]],
    ['BZ', 'Mesopotamia', 2253, 1514, 92, [['Lee Mark Chang', 'UDP_T', 601], ['Lawrence Russel Ellis', 'PUP', 503], ['Moses "Shyne" Barrow', 'UDP_S', 318]]],
    ['BZ', 'Lake Independence', 6807, 5006, 89, [['Cordel Hyde', 'PUP', 4806], ['Cecil Jenkins', 'UDP_T', 92], ['Samuel Cutkelvin', 'UDP_S', 19]]],
    ['BZ', 'Collet', 3625, 2432, 53, [['Devin Daly', 'PUP', 1271], ['Patrick Jason Faber', 'UDP_T', 1108]]],
    ['BZ', 'Port Loyola', 4804, 2547, 152, [['Gilroy Dinsdale Usher', 'PUP', 1577], ['Anthony "Boots" Martinez', 'UDP_B', 352], ['Philip "Tracy Panton" Willoughby', 'UDP_T', 261], ['Nelma "Mortis" Jones', 'UDP_S', 151], ['Wilmore "Tab" Tablada', 'PDM', 54]]],
    ['BZ', 'Belize Rural North', 5246, 3315, 63, [['Marconi Devane Leal', 'PUP', 2898], ['Eustace Alden "Big C" Shaw', 'UDP_S', 298], ['Andrew "Lion Truth" Reynolds', 'PNP', 56]]],
    ['BZ', 'Belize Rural Central', 7832, 4660, 173, [['Dolores Balderamos Garcia', 'PUP', 2895], ['Beverly "Ms. Bev" Williams', 'UDP_T', 1367], ['David Almendarez', 'UDP_S', 142], ['Estevan Alejandro Perera', 'PDM', 49], ['Aaron "Bunny T" Wilson', 'BJM', 34]]],
    ['BZ', 'Belize Rural South', 10149, 5767, 182, [['Andre Perez', 'PUP', 3418], ['Manuel Jr. "Don Jun" Heredia', 'UDP_T', 1898], ['Abner "Chamber" Bacab', 'BJM', 159], ['Lagha "Dani" Mahmoud', 'UDP_S', 110]]],
    ['CZ', 'Corozal Bay', 6691, 4753, 77, [['Thea Garcia Ramirez', 'PUP', 3122], ['Elvia "Elvie" Vega Samos', 'IND', 1160], ['Hernan Andre Riverol', 'UDP_T', 394]]],
    ['CZ', 'Corozal North', 7466, 5989, 63, [['Hugo Patt', 'UDP_S', 3497], ['David "Dave" Castillo', 'PUP', 2385], ['Condace "Lowe" Espedido', 'BJM', 44]]],
    ['CZ', 'Corozal South East', 7337, 5492, 54, [['Florencio Julian Marin', 'PUP', 3683], ['Antonio "Tony" Herrera', 'UDP_S', 1755]]],
    ['CZ', 'Corozal South West', 6424, 5034, 55, [['Ramiro Ramirez', 'PUP', 2830], ['Martin Rivera', 'UDP_S', 2149]]],
    ['OW', 'Orange Walk Central', 6524, 4475, 139, [['John "Johnny" Antonio Briceno', 'PUP', 3416], ['Denni Grijalva Cruz', 'UDP_T', 837], ['Yara Mariza Cal Villeda', 'UDP_S', 83]]],
    ['OW', 'Orange Walk North', 8534, 5904, 105, [['Ramon "Monchi" Cervantes', 'PUP', 3829], ['Carlos Grabiel Zetina', 'UDP_S', 1970]]],
    ['OW', 'Orange Walk East', 7633, 4754, 134, [['Kevin Bernard', 'PUP', 3993], ['Marlo Alexis Perera', 'UDP_T', 466], ['Lance Bentley Pelayo', 'UDP_S', 161]]],
    ['OW', 'Orange Walk South', 7534, 5439, 46, [['Jose Abelardo Mai', 'PUP', 3462], ['German Evan Tillett', 'UDP_S', 1931]]],
    ['CY', 'Cayo North', 8980, 6256, 84, [['Michel "Micho" Chebat', 'PUP', 3518], ['Omar Antonio Figueroa', 'UDP_S', 2587], ['Leroy "Lee" Lisbey', 'BJM', 67]]],
    ['CY', 'Cayo Central', 8761, 5514, 118, [['Alex Balona', 'PUP', 3031], ['Mark Roland "OB" O\'Brien', 'UDP_S', 2310], ['Roody Lewinskey Wade', 'BJM', 29], ['Francisco Concepcion "Junie" Escobar', 'GODP', 26]]],
    ['CY', 'Cayo West', 7674, 5115, 151, [['Miguel "Mike" Guerra', 'UDP_S', 2612], ['Jorge "Milin" Espat', 'PUP', 2286], ['Esduit Ariel "Yey" Moralez', 'BJM', 66]]],
    ['CY', 'Cayo South', 8244, 5177, 124, [['Julius Espat', 'PUP', 4476], ['June Young', 'UDP_T', 510], ['Jose Antonio Samayoa', 'UDP_S', 67]]],
    ['CY', 'Cayo North East', 6578, 4137, 65, [['Orlando "Landy" Habet', 'PUP', 2813], ['Albert Joseph Fernandez', 'UDP_S', 1259]]],
    ['CY', 'Belmopan', 10381, 6190, 177, [['Oscar Mira', 'PUP', 4009], ['John Birchman Saldivar', 'UDP_T', 1789], ['Ralston Edward "Fraze" Frazer', 'UDP_S', 215]]],
    ['SC', 'Dangriga', 6213, 2925, 60, [['Louis "Dr. Zab" Zabaneh', 'PUP', 2237], ['Cyril Uruwei Garcia', 'IND', 628]]],
    ['SC', 'Stann Creek West', 10597, 5393, 86, [['Rodwell Stephen "Rado" Ferguson Sr.', 'PUP', 3907], ['Ivan "Junie" Williams', 'UDP_T', 1159], ['Macario Augustine Jr.', 'UDP_S', 171], ['Domingo Francis Valerio', 'BJM', 46], ['Mateo Tomas Polanco', 'IND', 24]]],
    ['TO', 'Toledo East', 8554, 5537, 84, [['Osmond Reynaldo Martinez', 'PUP', 5032], ['William Anthony "Wil" Maheia', 'PNP', 384], ['Orlando Albert "Landy" Muschamp', 'IND', 37]]],
    ['TO', 'Toledo West', 7804, 5385, 53, [['Oscar Ruben Requena', 'PUP', 3809], ['Alfonso Sanchez Jr', 'UDP_S', 1523]]]
  ];

  // Strict single-vote mathematical checksum against official EBC Summary Table (Page 3)
  const chk = { reg: 0, cast: 0, rej: 0, PUP: 0, UDP_S: 0, UDP_T: 0, UDP_B: 0, BJM: 0, GODP: 0, IND: 0, PDM: 0, PNP: 0 };
  for (const [, name, reg, cast, rej, cands, un] of BZ_DIVS) {
    chk.reg += reg; chk.cast += cast; chk.rej += rej;
    const sumV = cands.reduce((s, c) => s + c[2], 0);
    if (!un && sumV + rej !== cast) throw new Error(`BZ ${name}: sumV(${sumV}) + rej(${rej}) !== cast(${cast})`);
    for (const [, pk, v] of cands) chk[pk] = (chk[pk] || 0) + v;
  }
  const expected = { reg: 197018, cast: 128002, rej: 2703, PUP: 85096, UDP_S: 23739, UDP_T: 13237, UDP_B: 352, BJM: 445, GODP: 26, IND: 1849, PDM: 115, PNP: 440 };
  for (const [k, expV] of Object.entries(expected)) {
    if (chk[k] !== expV) throw new Error(`BZ checksum FAILED for ${k}: got ${chk[k]}, expected ${expV}`);
  }

  const no = {}, candD = {};
  let pupSeats = 0, udpSeats = 0;
  data.districts = BZ_DIVS.map(([reg, name, elec, cast, rej, cands, un]) => {
    const n = no[reg] = (no[reg] || 0) + 1;
    if (un) {
      pupSeats++;
      candD[reg + '|' + n] = {
        e: 0, t: 0, v: 0, un: 1,
        u: 'https://elections.gov.bz/wp-content/uploads/2025/03/Official-Results-Final.pdf',
        c: [], n: [`${cands[0][0]} (PUP) ได้รับเลือกโดยไม่มีคู่แข่ง`, `${cands[0][0]} (PUP) elected unopposed.`]
      };
      return { region: reg, no: n, name, winner: cands[0][0], code: 'PUP', un: 1 };
    }
    const sorted = [...cands].sort((a, b) => b[2] - a[2]);
    const valid = cast - rej;
    const w = sorted[0], ru = sorted[1];
    const wCode = cardCodeOf(w[1]), ruCode = cardCodeOf(ru[1]);
    if (wCode === 'PUP') pupSeats++; else if (wCode === 'UDP') udpSeats++;
    candD[reg + '|' + n] = {
      e: elec, t: r2(cast / elec * 100), v: valid,
      u: 'https://elections.gov.bz/wp-content/uploads/2025/03/Official-Results-Final.pdf',
      c: sorted.map(([nm, pk, v]) => [nm, '', pk, v, 0, 0]),
      n: [
        `เขตเลือกตั้งเดี่ยวระบบ FPTP (บัตรเสีย ${rej} ใบ) · พรรค UDP แยกส่ง 2 สาย: UDP (Panton) และ UDP (Shyne)`,
        `Single-member FPTP division (${rej} rejected ballots) · UDP ran rival factions: UDP (Panton) vs UDP (Shyne).`
      ]
    };
    return {
      region: reg, no: n, name,
      winner: w[0], code: wCode, votes: w[2], pct: r1(w[2] / valid),
      runner: ru[0], runnerCode: ruCode, runnerPct: r1(ru[2] / valid), lead: w[2] - ru[2]
    };
  });
  console.log(`BZ-2025: ${data.districts.length}/31 divisions · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} contested cands (+2 unopposed) · PUP ${pupSeats} vs UDP ${udpSeats} · 100% EBC CHECKSUM PASS!`);
  if (data.districts.length !== 31 || pupSeats !== 26 || udpSeats !== 5) process.exit(1);
  data.distUnitEn = 'divisions';
  writeCountry('bz', '2025', data, {
    src: 'https://elections.gov.bz/wp-content/uploads/2025/03/Official-Results-Final.pdf', page: 'https://elections.gov.bz/',
    srcTh: 'ผลเลือกตั้งอย่างเป็นทางการ เบลีซ 2025 (Elections & Boundaries Commission)', srcEn: 'official results (Elections & Boundaries Commission Belize)',
    parties: BZ_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาเบลีซ 2025 (6 เขตปกครอง · 31 เขตเลือกตั้ง · 31 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต เบลีซ 2025 (31 เขต · ผลทางการ EBC)');
}
