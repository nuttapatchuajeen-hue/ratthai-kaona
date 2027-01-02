/* election/world/build-cand-batch3b.js — สร้าง districts + *-cand.js ให้เอเชียใต้: ปากีสถาน (pk-2024 · 266 เขต), บังกลาเทศ (bd-2026 · 298 เขต)
   ใช้: node build-cand-batch3b.js <โฟลเดอร์ที่มี b3-wiki.json> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch3b.js <dir>'); process.exit(1); }
const b3 = JSON.parse(fs.readFileSync(path.join(dir, 'b3-wiki.json'), 'utf8'));

const cleanCell = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{(?:full |abbrev )?party name with color\|([^|}]+)(?:\|[^}]*)?\}\}/gi, '$1')
  .replace(/\{\{[^}]+\}\}/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/^(?:[^|]*\|)/, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parsePct = s => +(String(s || '').replace(/[^\d.]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch3b.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) PAKISTAN (pk-2024) — 5 Provinces/ICT · 266 NA Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/pk-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['pk-2024'];
  const wiki = b3.pk.text;
  const sIdx = wiki.indexOf('=== Results by constituency ===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));

  const mapProv = p => {
    if (/Khyber/i.test(p)) return 'KP';
    if (/Islamabad/i.test(p)) return 'ICT';
    if (/Punjab/i.test(p)) return 'PB';
    if (/Sindh/i.test(p)) return 'SD';
    if (/Balochistan/i.test(p)) return 'BL';
    return null;
  };
  const mapPKParty = raw => {
    const t = cleanCell(raw);
    if (/\bPTI\b|Tehreek-e-Insaf|Sunni Ittehad|SIC/i.test(t)) return { code: 'PTI', key: 'PTI' };
    if (/\bPML\(?N\)?|Muslim League \(N\)/i.test(t)) return { code: 'PMLN', key: 'PMLN' };
    if (/\bPPP\b|Peoples Party/i.test(t)) return { code: 'PPP', key: 'PPP' };
    if (/\bMQM/i.test(t)) return { code: 'MQM', key: 'MQM' };
    if (/JUI/i.test(t)) return { code: 'OTH', key: 'JUIF' };
    if (/PML\(?Q\)?/i.test(t)) return { code: 'OTH', key: 'PMLQ' };
    if (/\bIPP\b|Istehkam/i.test(t)) return { code: 'OTH', key: 'IPP' };
    if (/\bTLP\b|Tehreek-e-Labbaik/i.test(t)) return { code: 'OTH', key: 'TLP' };
    if (/\bJI\b|Jamaat-e-Islami/i.test(t)) return { code: 'OTH', key: 'JI' };
    if (/\bGDA\b|Grand Democratic/i.test(t)) return { code: 'OTH', key: 'GDA' };
    if (/\bBAP\b|Balochistan Awami/i.test(t)) return { code: 'OTH', key: 'BAP' };
    if (/\bBNP\b|Balochistan National/i.test(t)) return { code: 'OTH', key: 'BNP' };
    if (/\bNP\b|National Party/i.test(t)) return { code: 'OTH', key: 'NP' };
    if (/\bANP\b|Awami National/i.test(t)) return { code: 'OTH', key: 'ANP' };
    if (/IND|Independent/i.test(t)) return { code: 'OTH', key: 'IND' };
    return { code: 'OTH', key: 'OTH' };
  };
  const parties = {
    PTI:  { s: 'PTI / Ind.', color: '#DC2626' }, PMLN: { s: 'PML-N', color: '#16A34A' },
    PPP:  { s: 'PPP', color: '#1E293B' }, MQM: { s: 'MQM-P', color: '#E11D48' },
    JUIF: { s: 'JUI-F', color: '#475569' }, PMLQ: { s: 'PML-Q', color: '#15803D' },
    IPP:  { s: 'IPP', color: '#0EA5E9' }, TLP: { s: 'TLP', color: '#059669' },
    JI:   { s: 'JI', color: '#2563EB' }, GDA: { s: 'GDA', color: '#F97316' },
    BAP:  { s: 'BAP', color: '#0D9488' }, BNP: { s: 'BNP', color: '#CA8A04' },
    NP:   { s: 'NP', color: '#9333EA' }, ANP: { s: 'ANP', color: '#B91C1C' },
    OTH:  { s: 'Other', color: '#64748B' }
  };

  let curProv = null;
  const rawDivs = [];
  for (const blk of tbl.split(/\n\|-/)) {
    const rawLines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!rawLines.length) continue;
    // Split any || within lines
    const cells = [];
    for (const l of rawLines) {
      const parts = l.slice(1).split('||');
      cells.push(...parts);
    }
    // Find NA-XXX cell
    const naIdx = cells.findIndex(c => /^NA-\d+$/i.test(cleanCell(c)));
    if (naIdx < 0) continue;
    // Check if province cell precedes naIdx
    for (let k = 0; k < naIdx; k++) {
      const p = mapProv(cleanCell(cells[k]));
      if (p) curProv = p;
    }
    if (!curProv) continue;
    const naNo = +cleanCell(cells[naIdx]).replace(/[^\d]/g, '');
    const cname = cleanCell(cells[naIdx + 1]);
    const wName = cleanCell(cells[naIdx + 2]);
    // cells[naIdx+3] is color swatch, cells[naIdx+4] is party, cells[naIdx+5] is votes, cells[naIdx+6] is pct
    const wParty = mapPKParty(cells[naIdx + 4]);
    const wVotes = parseNum(cleanCell(cells[naIdx + 5]));
    const wPct = parsePct(cleanCell(cells[naIdx + 6]));
    const ruName = cleanCell(cells[naIdx + 7]);
    const ruParty = mapPKParty(cells[naIdx + 9]);
    const ruVotes = parseNum(cleanCell(cells[naIdx + 10]));
    const ruPct = parsePct(cleanCell(cells[naIdx + 11]));
    const turnout = parsePct(cleanCell(cells[naIdx + 13] || ''));
    if (!wName || !wVotes) continue;
    rawDivs.push({
      region: curProv, naNo, name: `NA-${naNo} ${cname}`,
      wName, wParty, wVotes, wPct, ruName, ruParty, ruVotes, ruPct, turnout
    });
  }

  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.naNo - b.naNo);
  const candD = {}, regCount = {}, partySeats = {};
  data.districts = rawDivs.map(div => {
    regCount[div.region] = (regCount[div.region] || 0) + 1;
    partySeats[div.wParty.code] = (partySeats[div.wParty.code] || 0) + 1;
    const validEst = div.wPct > 0 ? Math.round(div.wVotes / (div.wPct / 100)) : (div.wVotes + div.ruVotes);
    const otherVotes = Math.max(0, validEst - div.wVotes - div.ruVotes);
    const cRows = [
      [div.wName, '', div.wParty.key, div.wVotes, 0, 0],
      ...(div.ruName && div.ruVotes ? [[div.ruName, '', div.ruParty.key, div.ruVotes, 0, 0]] : []),
      ...(otherVotes > 0 ? [['Other candidates', '', 'OTH', otherVotes, 0, 0]] : [])
    ];
    candD[div.region + '|' + div.naNo] = {
      e: 0, t: div.turnout, v: validEst,
      u: 'https://en.wikipedia.org/wiki/2024_Pakistani_general_election#Results_by_constituency',
      c: cRows,
      n: ['แสดงผลผู้ชนะและรองชนะเลิศรายเขตจากเอกสาร ECP Form 47 (คะแนนผู้สมัครอื่นรวมในช่อง Other)', 'Shows constituency winner & runner-up from ECP Form 47 (remaining candidates grouped under Other).']
    };
    return {
      region: div.region, no: div.naNo, name: div.name,
      winner: div.wName, code: div.wParty.code, votes: div.wVotes, pct: div.wPct || r1(div.wVotes / validEst),
      runner: div.ruName, runnerCode: div.ruParty.code, runnerPct: div.ruPct || (div.ruVotes ? r1(div.ruVotes / validEst) : null),
      lead: div.ruVotes ? div.wVotes - div.ruVotes : div.wVotes
    };
  });
  console.log(`PK-2024: ${data.districts.length}/266 districts · regions:`, regCount, '· parties:', partySeats);
  if (data.districts.length < 260) process.exit(1);
  data.distUnitEn = 'constituencies';
  data.districtNoteTh = 'แสดงผู้ชนะและรองชนะเลิศครบรายเขตจากเอกสาร ECP Form 47 (ผู้สมัครอิสระสาย PTI ระบุเป็น PTI / Ind.)';
  data.districtNoteEn = 'Constituency winner & runner-up results from ECP Form 47 (PTI-backed independents grouped as PTI / Ind.).';
  writeCountry('pk', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Pakistani_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต ปากีสถาน (ECP / วิกิพีเดีย)', srcEn: 'constituency results (ECP / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปปากีสถาน 2024 (5 แคว้น · 266 เขต)', 'ผลผู้ชนะและรองชนะเลิศรายเขต ปากีสถาน 2024');
}

/* 2) BANGLADESH (bd-2026) — 8 Divisions · 298 Constituencies */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/bd-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['bd-2026'];
  const wiki = b3.bd.text;
  const sIdx = wiki.indexOf('Results by constituency are sourced');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));

  const mapDiv = d => {
    if (/Rangpur/i.test(d)) return 'RNG';
    if (/Rajshahi/i.test(d)) return 'RAJ';
    if (/Khulna/i.test(d)) return 'KHL';
    if (/Barishal|Barisal/i.test(d)) return 'BAR';
    if (/Mymensingh/i.test(d)) return 'MYM';
    if (/Dhaka/i.test(d)) return 'DHK';
    if (/Sylhet/i.test(d)) return 'SYL';
    if (/Chattogram|Chittagong/i.test(d)) return 'CTG';
    return null;
  };
  const mapBDParty = raw => {
    const t = cleanCell(raw);
    if (/Bangladesh Nationalist Party|\bBNP\b|Ganosamhati|Ganosanhati|Gono Odhikar|Bangladesh Jatiya Party|Biplobi Workers|Nagorik Oikya/i.test(t)) return { code: 'BNP', key: /Bangladesh Nationalist Party|\bBNP\b/i.test(t) ? 'BNP' : 'BNPA' };
    if (/Jamaat-e-Islami|\bJeI\b|National Citizen Party|\bNCP\b|Khelafat|Bangladesh Khelafat|AB Party|Liberal Democratic Party/i.test(t)) {
      const k = /National Citizen Party|\bNCP\b/i.test(t) ? 'NCP' : /Khelafat/i.test(t) ? 'BKM' : 'JAM';
      return { code: 'JAM', key: k };
    }
    if (/Islami Andolan|\bIAB\b/i.test(t)) return { code: 'IAB', key: 'IAB' };
    if (/Independent/i.test(t)) return { code: 'IND', key: 'IND' };
    return { code: 'IND', key: 'OTH' };
  };
  const parties = {
    BNP:  { s: 'BNP', color: '#2563EB' }, BNPA: { s: 'BNP Alliance', color: '#3B82F6' },
    JAM:  { s: 'Jamaat (JeI)', color: '#16A34A' }, NCP: { s: 'NCP', color: '#059669' },
    BKM:  { s: 'Khelafat', color: '#15803D' }, IAB: { s: 'IAB', color: '#0D9488' },
    OTH:  { s: 'Other', color: '#64748B' }
  };

  let curDiv = null;
  const rawDivs = [];
  for (const blk of tbl.split(/\n\|-/)) {
    const rawLines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (rawLines.length < 8) continue;
    const num = parseNum(cleanCell(rawLines[0].slice(1)));
    if (!num || num > 300) continue;
    let off = 1;
    if (/rowspan=/i.test(rawLines[1])) {
      const maybeDiv = mapDiv(cleanCell(rawLines[1].slice(1)));
      if (maybeDiv) { curDiv = maybeDiv; off = 2; }
    }
    if (!curDiv) continue;
    const cname = cleanCell(rawLines[off].slice(1));
    const wName = cleanCell((rawLines[off + 1] || '').slice(1));
    const wParty = mapBDParty((rawLines[off + 2] || '').slice(1));
    const wVotes = parseNum(cleanCell((rawLines[off + 3] || '').slice(1)));
    const wPct = parsePct(cleanCell((rawLines[off + 4] || '').slice(1)));
    const ruName = cleanCell((rawLines[off + 5] || '').slice(1));
    const ruParty = mapBDParty((rawLines[off + 6] || '').slice(1));
    const ruVotes = parseNum(cleanCell((rawLines[off + 7] || '').slice(1)));
    const ruPct = parsePct(cleanCell((rawLines[off + 8] || '').slice(1)));
    if (!wName || !wVotes) continue;
    rawDivs.push({ region: curDiv, no: num, name: cname, wName, wParty, wVotes, wPct, ruName, ruParty, ruVotes, ruPct });
  }

  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.no - b.no);
  const candD = {}, regCount = {}, partySeats = {};
  data.districts = rawDivs.map(div => {
    regCount[div.region] = (regCount[div.region] || 0) + 1;
    partySeats[div.wParty.code] = (partySeats[div.wParty.code] || 0) + 1;
    const validEst = div.wPct > 0 ? Math.round(div.wVotes / (div.wPct / 100)) : (div.wVotes + div.ruVotes);
    const otherVotes = Math.max(0, validEst - div.wVotes - div.ruVotes);
    const cRows = [
      [div.wName, '', div.wParty.key, div.wVotes, 0, 0],
      ...(div.ruName && div.ruVotes ? [[div.ruName, '', div.ruParty.key, div.ruVotes, 0, 0]] : []),
      ...(otherVotes > 0 ? [['Other candidates', '', 'OTH', otherVotes, 0, 0]] : [])
    ];
    candD[div.region + '|' + div.no] = {
      e: 0, t: 0, v: validEst,
      u: 'https://en.wikipedia.org/wiki/2026_Bangladeshi_general_election#Results_by_constituency',
      c: cRows,
      n: ['แสดงผู้ชนะและรองชนะเลิศรายเขต (2 อันดับแรกจากผลเลือกตั้ง 2026)', 'Shows constituency winner & runner-up from 2026 results.']
    };
    return {
      region: div.region, no: div.no, name: div.name,
      winner: div.wName, code: div.wParty.code, votes: div.wVotes, pct: div.wPct || r1(div.wVotes / validEst),
      runner: div.ruName, runnerCode: div.ruParty.code, runnerPct: div.ruPct || (div.ruVotes ? r1(div.ruVotes / validEst) : null),
      lead: div.ruVotes ? div.wVotes - div.ruVotes : div.wVotes
    };
  });
  console.log(`BD-2026: ${data.districts.length}/298 districts · regions:`, regCount, '· parties:', partySeats);
  if (data.districts.length < 290) process.exit(1);
  data.distUnitEn = 'constituencies';
  data.districtNoteTh = 'แสดงผู้ชนะและรองชนะเลิศรายเขต (298 เขตที่ประกาศผล · อีก 2 เขตเลื่อน/ระงับ)';
  data.districtNoteEn = 'Constituency winner & runner-up results (298 declared seats; 2 seats postponed/withheld).';
  writeCountry('bd', '2026', data, {
    src: 'https://en.wikipedia.org/wiki/2026_Bangladeshi_general_election',
    page: 'https://en.wikipedia.org/', srcTh: 'ผลเลือกตั้งรายเขต บังกลาเทศ (วิกิพีเดีย / The Daily Star)', srcEn: 'constituency results (Wikipedia / The Daily Star)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปบังกลาเทศ 2026 (8 มณฑล · 298 เขต)', 'ผลผู้ชนะและรองชนะเลิศรายเขต บังกลาเทศ 2026');
}

