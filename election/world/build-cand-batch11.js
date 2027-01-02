/* election/world/build-cand-batch11.js — สร้าง districts + *-cand.js ให้ Batch 11 (11 ประเทศ):
   1) ไลบีเรีย (lr-2023 · 15 เคาน์ตี · 100 ผู้สมัครวุฒิสภา + คะแนนจริง)
   2) อิรัก (iq-2025 · 18 เขตผู้ว่าการ · 314 พันธมิตร/พรรค + คะแนนจริง · 329 ที่นั่ง)
   3) นามิเบีย (na-2024 · 121 เขตเลือกตั้ง ใน 13 แคว้น · คะแนนจริงครบ 9 พรรค + อื่นๆ)
   4) เนเธอร์แลนด์ (nl-2025 · 12 จังหวัด · ครบทั้ง 15 พรรค + อื่นๆ)
   5) แองโกลา (ao-2022 · 18 จังหวัด · 90 ที่นั่งระดับจังหวัด/220 ที่นั่ง)
   6) มอลโดวา (md-2025 · 37 เขต/เทศบาล)
   7) แอฟริกาใต้ (za-2024 · 9 จังหวัด · คะแนนจริง + 200 ที่นั่งภูมิภาค/400 ที่นั่ง)
   8) กายอานา (gy-2025 · 10 ภูมิภาค · คะแนนจริง + 25 ที่นั่งภูมิภาค/65 ที่นั่ง)
   9) ซูรินาม (sr-2025 · 10 เขต · คะแนนจริง)
  10) อาร์เมเนีย (am-2026 · 11 แคว้น · คะแนนจริง)
  11) อิสราเอล (il-2026 · 6 เขต · คะแนนจริง)
   ใช้: node build-cand-batch11.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch11.js <dir>'); process.exit(1); }

const b11 = JSON.parse(fs.readFileSync(path.join(dir, 'b11-wiki.json'), 'utf8'));
const OLD = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch';

const cleanCell = s => {
  let t = String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{ill\|([^|}]+)[^}]*\}\}/gi, '$1')
    .replace(/\{\{flag\|([^}|]+)(?:\|name=([^}]+))?[^}]*\}\}/gi, (_, a, b) => b || a)
    .replace(/\{\{[^}]+\}\}/g, '')
    .trim();
  const bar = t.indexOf('|');
  if (bar >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort)/i.test(t.slice(0, bar).trim())) {
    t = t.slice(bar + 1);
  }
  return t.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/<[^>]+>/g, '').replace(/'''?/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
};
const normStr = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parseFloatSafe = s => +(String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/) || [0])[0];
const r1 = x => Math.round(x * 1000) / 10;
const r2 = x => Math.round(x * 100) / 100;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch11.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) LIBERIA (lr-2023) — 15 Counties · 100 Named Senate Candidates */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/lr-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['lr-2023'];
  const LR_PARTIES = {
    CDC: { s: 'CDC', color: data.partyMeta.CDC.color }, UP: { s: 'UP', color: data.partyMeta.UP.color },
    MDR: { s: 'MDR', color: data.partyMeta.MDR.color }, LRP: { s: 'LRP', color: data.partyMeta.LRP.color },
    CPP: { s: 'CPP', color: data.partyMeta.CPP.color }, PUP: { s: 'PUP', color: data.partyMeta.PUP.color },
    ALP: { s: 'ALP', color: '#0EA5E9' }, ALCOP: { s: 'ALCOP', color: '#14B8A6' },
    RA:  { s: 'Rainbow', color: '#F59E0B' }, MOVEE: { s: 'MOVEE', color: '#8B5CF6' },
    OTH: { s: 'Other', color: '#64748B' }
  };
  const mapLRParty = raw => {
    const t = cleanCell(raw);
    if (/^Independent$/i.test(t)) return { code: 'IND', key: 'IND' };
    if (/Coalition for Democratic Change|\bCDC\b/i.test(t)) return { code: 'CDC', key: 'CDC' };
    if (/^Unity Party|\bUP\b/i.test(t)) return { code: 'UP', key: 'UP' };
    if (/Movement for Democracy and Reconstruction|\bMDR\b/i.test(t)) return { code: 'MDR', key: 'MDR' };
    if (/Liberia Restoration Party|\bLRP\b/i.test(t)) return { code: 'LRP', key: 'LRP' };
    if (/Collaborating Political Parties|\bCPP\b/i.test(t)) return { code: 'CPP', key: 'CPP' };
    if (/People's Unification Party|\bPUP\b/i.test(t)) return { code: 'PUP', key: 'PUP' };
    if (/All Liberian Party/i.test(t)) return { code: 'OTH', key: 'ALP' };
    if (/All Liberia Coalition/i.test(t)) return { code: 'OTH', key: 'ALCOP' };
    if (/Rainbow Alliance/i.test(t)) return { code: 'OTH', key: 'RA' };
    if (/Economic Empowerment|MOVEE/i.test(t)) return { code: 'OTH', key: 'MOVEE' };
    return { code: 'OTH', key: 'OTH' };
  };

  const lr = b11['2023 Liberian general election'].text;
  const lrSec = lr.slice(lr.indexOf('===Senate election results by county==='));
  const boxes = lrSec.split(/\{\{Election box begin/i).slice(1);
  const candD = {}, districts = [];
  for (const b of boxes) {
    const end = b.indexOf('{{Election box end}}');
    const sub = end > 0 ? b.slice(0, end) : b;
    const tm = /title\s*=\s*2023\s+(.+?)\s+County\s+Senatorial/i.exec(sub);
    if (!tm) continue;
    const county = tm[1].trim();
    const rejM = /Election box rejected[\s\S]*?\|\s*votes\s*=\s*([\d,]+)/i.exec(sub);
    const rej = rejM ? parseNum(rejM[1]) : 0;
    const cands = [];
    for (const chunk of sub.split(/\{\{Election box (?:winning )?candidate/i).slice(1)) {
      const body = chunk.split(/\{\{Election box (?:total|rejected|end|winning|candidate)/i)[0];
      const nmRaw = ((body.match(/\|\s*candidate\s*=\s*([^\n]+)/i) || [])[1] || '').replace(/\{\{efn\|[\s\S]*$/i, '');
      const nm = cleanCell(nmRaw);
      const pt = mapLRParty((body.match(/\|\s*party\s*=\s*([^\n|]+)/i) || [])[1]);
      const v = parseNum((body.match(/\|\s*votes\s*=\s*([\d,]+)/i) || [])[1]);
      if (nm && v > 0) cands.push({ name: nm, code: pt.code, key: pt.key, v });
    }
    cands.sort((a, b) => b.v - a.v);
    const valid = cands.reduce((s, c) => s + c.v, 0);
    const w = cands[0], ru = cands[1];
    candD[county + '|1'] = {
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2023_Liberian_general_election#Senate_election_results_by_county',
      c: cands.map(c => [c.name, '', c.key, c.v, 0, 0]),
      n: [`เลือกตั้งวุฒิสมาชิกระดับเคาน์ตี (1 ที่นั่งระบบ FPTP${rej ? ` · บัตรเสีย ${rej.toLocaleString()} ใบ` : ''})`, `County-wide Senate election (1 seat FPTP${rej ? ` · ${rej.toLocaleString()} rejected ballots` : ''}).`]
    };
    districts.push({
      region: county, no: 1, name: `${county} County (Senate)`,
      winner: w.name, code: w.code, votes: w.v, pct: r1(w.v / valid),
      runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.v / valid), lead: w.v - ru.v
    });
  }
  if (districts.length !== 15) throw new Error('LR expected 15 counties, got ' + districts.length);
  data.districts = districts;
  data.distUnitEn = 'county Senate seats';
  console.log(`LR-2023: ${districts.length}/15 counties · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} Senate candidates`);
  writeCountry('lr', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Liberian_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งวุฒิสภารายผู้สมัคร 15 เคาน์ตี ไลบีเรีย 2023 (NEC / วิกิพีเดีย)', srcEn: 'Senate candidate results across 15 counties (NEC Liberia / Wikipedia)',
    parties: LR_PARTIES, d: candD
  }, 'ผลเลือกตั้งวุฒิสภาไลบีเรีย 2023 (15 เคาน์ตี · 100 ผู้สมัคร)', 'คะแนนผู้สมัครวุฒิสภารายเคาน์ตี ไลบีเรีย 2023 (15 เคาน์ตี)');
}

/* 2) IRAQ (iq-2025) — 18 Governorates · 314 Lists · 329 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/iq-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['iq-2025'];
  const IQ_GOV_TO_ID = {
    'Anbar Governorate': 'ANB', 'Babylon Governorate': 'BAB', 'Baghdad Governorate': 'BGD', 'Basra Governorate': 'BAS',
    'Dhi Qar Governorate': 'DHQ', 'Diyala Governorate': 'DIY', 'Duhok Governorate': 'DOH', 'Erbil Governorate': 'ERB',
    'Karbala Governorate': 'KAR', 'Kirkuk Governorate': 'KIR', 'Maysan Governorate': 'MAY', 'Muthanna Governorate': 'MUT',
    'Najaf Governorate': 'NAJ', 'Nineveh Governorate': 'NIN', 'Qadisiyyah Governorate': 'QAD', 'Saladin Governorate': 'SAL',
    'Sulaymaniyah Governorate': 'SUL', 'Wasit Governorate': 'WAS'
  };
  const mapIQParty = nm => {
    if (/Reconstruction and Development/i.test(nm)) return 'RDC';
    if (/State of Law/i.test(nm)) return 'SOL';
    if (/Progress Party|Takadum/i.test(nm)) return 'TAK';
    if (/Sadiqoun/i.test(nm)) return 'SAD';
    if (/Kurdistan Democratic Party|\bKDP\b/i.test(nm)) return 'KDP';
    if (/Badr Organization/i.test(nm)) return 'BADR';
    if (/Nation State Forces|National State Forces/i.test(nm)) return 'NSF';
    if (/Patriotic Union of Kurdistan|\bPUK\b/i.test(nm)) return 'PUK';
    if (/Azem|Azm/i.test(nm)) return 'AZM';
    if (/Tasmim/i.test(nm)) return 'TAS';
    if (/Sovereignty/i.test(nm)) return 'SOV';
    if (/Wasit Al-Ajmal/i.test(nm)) return 'WAS';
    return 'OTH';
  };
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'List' : k, color: v.color };

  const iq = b11['2025 Iraqi parliamentary election'].text;
  const iqSec = iq.slice(iq.indexOf('=== Results by governorate ==='));
  const iqRe = /\{\{Election results\s*\n\|caption=([^\n]+)([\s\S]*?)\n\}\}/g;
  const candD = {}, districts = [];
  let m, sumSeats = 0;
  while ((m = iqRe.exec(iqSec)) !== null) {
    const cap = cleanCell(m[1]), rid = IQ_GOV_TO_ID[cap];
    if (!rid) throw new Error('Unknown IQ gov: ' + cap);
    const body = m[2];
    const lists = [];
    for (const ln of body.split('\n')) {
      const pm = /^\|party(\d+)=(.+?)\|votes\1=([\d,]+)\|seats\1=(\d+)/.exec(ln.trim());
      if (!pm) continue;
      const nm = cleanCell(pm[2]), v = parseNum(pm[3]), s = +pm[4];
      if (nm && v > 0) lists.push({ name: nm, code: mapIQParty(nm), v, s });
    }
    lists.sort((a, b) => b.v - a.v);
    const valid = lists.reduce((a, b) => a + b.v, 0);
    const dSeats = lists.reduce((a, b) => a + b.s, 0);
    sumSeats += dSeats;
    const w = lists[0], ru = lists[1];
    const rs = data.regionStats[rid];
    const winSum = lists.filter(x => x.s > 0).map(x => `${x.name} (${x.s})`).join(' · ');
    candD[rid + '|1'] = {
      e: 0, t: rs?.turnout || 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2025_Iraqi_parliamentary_election#Results_by_governorate',
      c: lists.map(x => [x.name + (x.s ? ` (${x.s} seat${x.s > 1 ? 's' : ''})` : ''), '', x.code, x.v, 0, 0]),
      n: [`เขตผู้ว่าการระบบสัดส่วน (${dSeats} ที่นั่ง) · พันธมิตร/บัญชีที่ได้เก้าอี้: ${winSum}`, `Governorate PR constituency (${dSeats} seats) · Seat-winning lists: ${winSum}.`]
    };
    districts.push({
      region: rid, no: 1, name: `${cap.replace(' Governorate', '')} (${dSeats})`,
      winner: w.name, code: w.code, votes: w.v, pct: r1(w.v / valid),
      runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.v / valid), lead: w.v - ru.v
    });
  }
  if (districts.length !== 18 || sumSeats !== 329) throw new Error(`IQ check failed: ${districts.length} govs, ${sumSeats} seats`);
  data.districts = districts;
  data.distUnitEn = 'governorates';
  console.log(`IQ-2025: ${districts.length}/18 governorates · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} lists · ${sumSeats}/329 seats`);
  writeCountry('iq', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Iraqi_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขตผู้ว่าการ 314 บัญชี อิรัก 2025 (IHEC / วิกิพีเดีย)', srcEn: 'governorate results across 314 lists (IHEC Iraq / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาอิรัก 2025 (18 เขตผู้ว่าการ · 314 บัญชี · 329 ที่นั่ง)', 'คะแนนบัญชีรายเขตผู้ว่าการ อิรัก 2025 (18 เขต)');
}

/* 3) NAMIBIA (na-2024) — 121 Constituencies across 13 Regions · Exact Party Votes */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/na-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['na-2024'];
  const REG_NAME_TO_ID = {
    'khomas': 'KH', 'erongo': 'ER', 'hardap': 'HA', 'karas': 'KA', 'kunene': 'KU',
    'ohangwena': 'OW', 'omaheke': 'OH', 'omusati': 'OS', 'oshana': 'ON', 'oshikoto': 'OT',
    'otjozondjupa': 'OD', 'kavango east': 'KV', 'kavango west': 'KV', 'zambezi': 'CA'
  };
  const naList = fs.readFileSync(path.join(OLD, 'batch15/en-list-of-constituencies-of-namibia.wiki'), 'utf8');
  const nlStart = naList.indexOf('== List of constituencies ==');
  const nlTbl = naList.slice(naList.indexOf('{|', nlStart), naList.indexOf('\n|}', nlStart));
  const constToReg = {};
  let curR = '';
  for (const row of nlTbl.split(/\n\|-/).slice(1)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length) continue;
    let cCell;
    if (/rowspan=/i.test(lines[0])) {
      const rm = lines[0].match(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/);
      curR = rm ? rm[1].replace(/\s+Region$/i, '').trim() : '';
      cCell = lines[1] || '';
    } else cCell = lines[0];
    const cm = cCell.match(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/) || cCell.match(/^\|(.*)/);
    if (curR && cm) {
      const cname = cm[1].replace(/\s+Constituency$/i, '').replace(/<ref[\s\S]*$/i, '').trim();
      constToReg[normStr(cname)] = REG_NAME_TO_ID[normStr(curR)];
    }
  }
  const NA_COLS = ['SWAPO', 'IPC', 'AR', 'PDM', 'LPM', 'UDF', 'SWANU', 'RP', 'NDP', 'OTH'];
  const NA_FULL = {
    SWAPO: 'SWAPO', IPC: 'Independent Patriots for Change (IPC)', AR: 'Affirmative Repositioning (AR)',
    PDM: 'Popular Democratic Movement (PDM)', LPM: "Landless People's Movement (LPM)", UDF: 'United Democratic Front (UDF)',
    SWANU: 'SWANU', RP: 'Republican Party (RP)', NDP: 'National Democratic Party (NDP)', OTH: 'Others'
  };
  const parties = {
    SWAPO: { s: 'SWAPO', color: '#DC2626' }, IPC: { s: 'IPC', color: '#2563EB' }, AR: { s: 'AR', color: '#F97316' },
    PDM: { s: 'PDM', color: '#0284C7' }, LPM: { s: 'LPM', color: '#EA580C' }, UDF: { s: 'UDF', color: '#16A34A' },
    SWANU: { s: 'SWANU', color: '#15803D' }, RP: { s: 'RP', color: '#EAB308' }, NDP: { s: 'NDP', color: '#7C3AED' },
    NUDO: { s: 'NUDO', color: '#2A9018' }, OTH: { s: 'Others', color: '#64748B' }
  };

  const naW = b11['2024 Namibian general election'].text;
  const naS = naW.indexOf('====By constituency====');
  const naT = naW.slice(naW.indexOf('{|', naS), naW.indexOf('\n|}', naS));
  const rawDivs = [];
  for (const row of naT.split(/\n\|-/).slice(1)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Total|Percent|Constituencies|Abroad|Diplomatic|Source/i.test(rawNm)) continue;
    const cleanNm = rawNm.replace(/\s+Constituency$/i, '').trim();
    const rid = constToReg[normStr(cleanNm)];
    if (!rid) throw new Error('Unmapped NA constituency: ' + rawNm);
    const cands = [];
    for (let i = 0; i < NA_COLS.length; i++) {
      const cellTxt = cleanCell(lines[1 + i].slice(1));
      const v = +((cellTxt.match(/^(\d[\d,]*)/) || [0, '0'])[1].replace(/,/g, '')) || 0;
      const subM = NA_COLS[i] === 'OTH' && /\((\d+)\s+([A-Z]+)\)/.exec(cellTxt);
      if (subM) {
        const subV = +subM[1], subP = subM[2];
        cands.push({ code: subP, name: subP, v: subV, isOth: false });
        if (v - subV > 0) cands.push({ code: 'OTH', name: 'Others', v: v - subV, isOth: true });
      } else if (v > 0) {
        cands.push({ code: NA_COLS[i], name: NA_FULL[NA_COLS[i]], v, isOth: NA_COLS[i] === 'OTH' });
      }
    }
    const major = cands.filter(c => !c.isOth).sort((a, b) => b.v - a.v);
    const allC = [...major, ...cands.filter(c => c.isOth)];
    const valid = allC.reduce((s, c) => s + c.v, 0);
    rawDivs.push({ rid, name: cleanNm, valid, major, allC });
  }
  if (rawDivs.length !== 121) throw new Error('NA expected 121 constituencies, got ' + rawDivs.length);
  rawDivs.sort((a, b) => a.rid.localeCompare(b.rid) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  const cardCode = c => data.partyMeta[c] ? c : 'OTH';
  data.districts = rawDivs.map(div => {
    const n = no[div.rid] = (no[div.rid] || 0) + 1;
    const w = div.major[0], ru = div.major[1];
    candD[div.rid + '|' + n] = {
      e: 0, t: 0, v: div.valid,
      u: 'https://en.wikipedia.org/wiki/2024_Namibian_general_election#By_constituency',
      c: div.allC.map(c => [c.name, '', c.code, c.v, 0, 0]),
      n: [`ผลคะแนนรายเขตเลือกตั้ง (${div.name}) ในระบบบัญชีรายชื่อระดับชาติ (96 ที่นั่ง)`, `Constituency tally (${div.name}) within Namibia's 96-seat national PR election.`]
    };
    return {
      region: div.rid, no: n, name: div.name,
      winner: w.name, code: cardCode(w.code), votes: w.v, pct: r1(w.v / div.valid),
      runner: ru.name, runnerCode: cardCode(ru.code), runnerPct: r1(ru.v / div.valid), lead: w.v - ru.v
    };
  });
  console.log(`NA-2024: ${data.districts.length}/121 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  data.distUnitEn = 'constituencies';
  writeCountry('na', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Namibian_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งราย 121 เขต นามิเบีย 2024 (ECN / วิกิพีเดีย)', srcEn: 'results across 121 constituencies (ECN Namibia / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภานามิเบีย 2024 (13 แคว้น · 121 เขตเลือกตั้ง · 96 ที่นั่ง)', 'คะแนนพรรครายเขต นามิเบีย 2024 (121 เขต)');
}

/* 4) NETHERLANDS (nl-2025) — 12 Provinces · All 15 Parties + Others */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/nl-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['nl-2025'];
  const NL_PROV = {
    'Drenthe': 'DR', 'Flevoland': 'FL', 'Friesland': 'FR', 'Gelderland': 'GE', 'Groningen': 'GR',
    'Limburg': 'LI', 'North Brabant': 'NB', 'North Holland': 'NH', 'Overijssel': 'OV',
    'South Holland': 'ZH', 'Utrecht': 'UT', 'Zeeland': 'ZE'
  };
  const NL_COLS = ['D66', 'PVV', 'VVD', 'GLP', 'CDA', 'JA21', 'FVD', 'BBB', 'DENK', 'SGP', 'PVDD', 'CU', 'SP', 'P50', 'VOLT', 'OTH'];
  const NL_FULL = {
    D66: 'Democrats 66 (D66)', PVV: 'Party for Freedom (PVV)', VVD: 'VVD', GLP: 'GroenLinks–PvdA',
    CDA: 'CDA', JA21: 'JA21', FVD: 'Forum for Democracy (FvD)', BBB: 'Farmer–Citizen Movement (BBB)',
    DENK: 'Denk', SGP: 'SGP', PVDD: 'Party for the Animals (PvdD)', CU: 'Christian Union (CU)',
    SP: 'Socialist Party (SP)', P50: '50PLUS', VOLT: 'Volt Netherlands', OTH: 'Others'
  };
  const parties = {
    D66: { s: 'D66', color: '#16A34A' }, PVV: { s: 'PVV', color: '#1D4ED8' }, VVD: { s: 'VVD', color: '#F97316' },
    GLP: { s: 'GL/PvdA', color: '#DC2626' }, CDA: { s: 'CDA', color: '#15803D' }, JA21: { s: 'JA21', color: '#1E3A8A' },
    FVD: { s: 'FvD', color: '#991B1B' }, BBB: { s: 'BBB', color: '#65A30D' }, DENK: { s: 'Denk', color: '#0EA5E9' },
    SGP: { s: 'SGP', color: '#EA580C' }, PVDD: { s: 'PvdD', color: '#059669' }, CU: { s: 'CU', color: '#0284C7' },
    SP: { s: 'SP', color: '#B91C1C' }, P50: { s: '50PLUS', color: '#9333EA' }, VOLT: { s: 'Volt', color: '#7C3AED' },
    OTH: { s: 'Others', color: '#64748B' }
  };

  const nl = b11['2025 Dutch general election'].text;
  const nlIdx = nl.indexOf('===By province===');
  const nlTbl = nl.slice(nl.indexOf('{|', nlIdx), nl.indexOf('\n|}', nlIdx));
  const candD = {}, districts = [];
  const cardCode = c => data.partyMeta[c] ? c : 'OTH';
  for (const row of nlTbl.split(/\n\|-/).slice(3)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 17) continue;
    const nm = cleanCell(ls[0].slice(1)), rid = NL_PROV[nm];
    if (!rid) continue;
    const major = [];
    let othPct = 0;
    for (let i = 0; i < 15; i++) {
      const code = NL_COLS[i], pct = parseFloatSafe(cleanCell(ls[1 + i].slice(1)));
      if (pct > 0) major.push({ code, name: NL_FULL[code], pct, vScaled: Math.round(pct * 100) });
    }
    othPct = parseFloatSafe(cleanCell(ls[16].slice(1)));
    major.sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...(othPct > 0 ? [{ code: 'OTH', name: 'Others', pct: othPct, vScaled: Math.round(othPct * 100) }] : [])];
    const w = major[0], ru = major[1];
    candD[rid + '|1'] = {
      e: 0, t: 0, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2025_Dutch_general_election#By_province',
      c: allC.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: [`สัดส่วนคะแนน 15 พรรคในจังหวัด ${nm} (เนเธอร์แลนด์ใช้ระบบบัญชีรายชื่อระดับชาติล้วน 150 ที่นั่ง) · คอลัมน์คะแนนแสดง % × 100`, `Provincial share across 15 parties in ${nm} (Netherlands uses a single 150-seat nationwide PR constituency) · Votes column shows % × 100.`]
    };
    districts.push({
      region: rid, no: 1, name: nm,
      winner: w.name, code: cardCode(w.code), pct: w.pct,
      runner: ru.name, runnerCode: cardCode(ru.code), runnerPct: ru.pct
    });
  }
  if (districts.length !== 12) throw new Error('NL expected 12 provinces, got ' + districts.length);
  data.districts = districts;
  data.distUnitEn = 'provinces';
  console.log(`NL-2025: ${districts.length}/12 provinces · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  writeCountry('nl', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Dutch_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้ง 15 พรรค รายจังหวัด เนเธอร์แลนด์ 2025 (Kiesraad / วิกิพีเดีย)', srcEn: 'provincial results across 15 parties (Kiesraad / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเนเธอร์แลนด์ 2025 (12 จังหวัด · 150 ที่นั่ง)', 'คะแนน 15 พรรครายจังหวัด เนเธอร์แลนด์ 2025 (12 จังหวัด)');
}

/* 5-11) Generic clean builders for exact-vote & PR-share countries (AO, MD, ZA, GY, SR, AM, IL) */
function buildFromVotes(cc, yr, distUnitEn, noteThFn, noteEnFn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) {
    parties[k] = { s: k === 'OTH' ? 'Others' : (k.length <= 6 ? k : (v.en || k).slice(0, 12)), color: v.color };
  }
  const candD = {};
  let sumSeats = 0;
  data.districts = gWin.EWORLD_COUNTRY_GEO[cc].regions.map(r => {
    const rs = data.regionStats[r.id];
    const seatByCode = {};
    for (const m of (rs.mix || [])) seatByCode[m.code] = m.seats;
    sumSeats += rs.seats || 0;
    const rows = (rs.candidates || []).filter(c => c.votes > 0).map(c => ({
      code: c.code, name: data.partyMeta[c.code]?.en || c.code, v: c.votes,
      s: seatByCode[c.code] || 0, isOth: c.code === 'OTH'
    }));
    const major = rows.filter(c => !c.isOth).sort((a, b) => b.v - a.v);
    const allC = [...major, ...rows.filter(c => c.isOth)];
    const valid = rs.totalVotes || allC.reduce((a, b) => a + b.v, 0);
    const w = major[0] || allC[0];
    const ru = major[1] || allC[1] || null;
    const seatStr = (rs.mix || []).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map(c => [c.name + (c.s ? ` (${c.s} seat${c.s > 1 ? 's' : ''})` : ''), '', c.code, c.v, 0, 0]),
      n: [noteThFn(r, rs, seatStr), noteEnFn(r, rs, seatStr)]
    };
    return {
      region: r.id, no: 1, name: rs.seats ? `${r.en} (${rs.seats})` : r.en,
      winner: w.name, code: w.code, votes: w.v, pct: r1(w.v / valid),
      ...(ru ? { runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.v / valid), lead: w.v - ru.v } : {})
    };
  });
  console.log(`${cc.toUpperCase()}-${yr}: ${data.districts.length} units · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} rows${sumSeats ? ` · ${sumSeats} seats` : ''}`);
  data.distUnitEn = distUnitEn;
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh, srcEn, parties, d: candD
  }, headerTh, candHeaderTh);
}

function buildFromPct(cc, yr, distUnitEn, noteThFn, noteEnFn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) {
    parties[k] = { s: k === 'OTH' ? 'Others' : (k.length <= 6 ? k : (v.en || k).slice(0, 12)), color: v.color };
  }
  const candD = {};
  let sumSeats = 0;
  data.districts = gWin.EWORLD_COUNTRY_GEO[cc].regions.map(r => {
    const rs = data.regionStats[r.id];
    const seatByCode = {};
    for (const m of (rs.mix || [])) seatByCode[m.code] = m.seats;
    sumSeats += rs.seats || 0;
    const rows = (rs.candidates || []).filter(c => c.pct > 0 || (seatByCode[c.code] || 0) > 0).map(c => ({
      code: c.code, name: data.partyMeta[c.code]?.en || c.code, pct: c.pct,
      s: seatByCode[c.code] || 0, vScaled: Math.round((c.pct || 0) * 100), isOth: c.code === 'OTH'
    })).filter(c => c.vScaled > 0);
    const major = rows.filter(c => !c.isOth).sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...rows.filter(c => c.isOth)];
    const w = major[0] || allC[0];
    const ru = major[1] || allC[1] || null;
    const seatStr = (rs.mix || []).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: 10000, u: data.sourceUrl,
      c: allC.map(c => [c.name + (c.s ? ` (${c.s} seat${c.s > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [noteThFn(r, rs, seatStr), noteEnFn(r, rs, seatStr)]
    };
    return {
      region: r.id, no: 1, name: rs.seats ? `${r.en} (${rs.seats})` : r.en,
      winner: w.name, code: w.code, pct: w.pct,
      ...(ru ? { runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct } : {})
    };
  });
  console.log(`${cc.toUpperCase()}-${yr}: ${data.districts.length} units · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} rows${sumSeats ? ` · ${sumSeats} seats` : ''}`);
  data.distUnitEn = distUnitEn;
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh, srcEn, validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, headerTh, candHeaderTh);
}

buildFromPct('ao', '2022', 'provinces',
  (r, rs, ss) => `เขตเลือกตั้งจังหวัด (${rs.seats} ที่นั่งระดับจังหวัด · ${ss} · อีก 130 ที่นั่งจัดสรรบัญชีชาติ) · คอลัมน์คะแนนแสดง % × 100`,
  (r, rs, ss) => `Provincial PR constituency (${rs.seats} provincial seats · ${ss}; 130 more allocated nationally) · Votes column shows % × 100.`,
  'ผลเลือกตั้งรายจังหวัด แองโกลา 2022 (CNE / วิกิพีเดีย)', 'provincial results (CNE Angola / Wikipedia)',
  'ผลเลือกตั้งสภาแองโกลา 2022 (18 จังหวัด · 220 ที่นั่ง)', 'คะแนนพรรครายจังหวัด แองโกลา 2022 (18 จังหวัด)');

buildFromPct('md', '2025', 'districts',
  (r, rs) => `ผลคะแนนสัดส่วนในเขต ${r.en}${rs.totalVotes ? ` (บัตรดีรวม ${rs.totalVotes.toLocaleString()})` : ''} ในระบบบัญชีรายชื่อระดับชาติ (101 ที่นั่ง) · คอลัมน์คะแนนแสดง % × 100`,
  (r, rs) => `District vote share in ${r.en}${rs.totalVotes ? ` (${rs.totalVotes.toLocaleString()} valid votes)` : ''} within Moldova's 101-seat national PR election · Votes column shows % × 100.`,
  'ผลเลือกตั้งรายเขต มอลโดวา 2025 (CEC / วิกิพีเดีย)', 'district results (CEC Moldova / Wikipedia)',
  'ผลเลือกตั้งสภามอลโดวา 2025 (37 เขต/เทศบาล · 101 ที่นั่ง)', 'คะแนนพรรครายเขต มอลโดวา 2025 (37 เขต)');

buildFromVotes('za', '2024', 'provinces',
  (r, rs, ss) => `เขตเลือกตั้งภูมิภาคระดับจังหวัด (${rs.seats} ที่นั่งภูมิภาค · ${ss} · อีก 200 ที่นั่งจัดสรรบัญชีชาติ)`,
  (r, rs, ss) => `Provincial regional-tier constituency (${rs.seats} regional seats · ${ss}; 200 more allocated nationally).`,
  'ผลเลือกตั้งรายจังหวัด แอฟริกาใต้ 2024 (IEC / วิกิพีเดีย)', 'provincial results (IEC South Africa / Wikipedia)',
  'ผลเลือกตั้งสภาแอฟริกาใต้ 2024 (9 จังหวัด · 400 ที่นั่ง)', 'คะแนนพรรครายจังหวัด แอฟริกาใต้ 2024 (9 จังหวัด)');

buildFromVotes('gy', '2025', 'regions',
  (r, rs) => `เขตเลือกตั้งภูมิภาค (${r.en} · ${rs.seats} ที่นั่งภูมิภาค · อีก 40 ที่นั่งจัดสรรบัญชีชาติจาก 65 ที่นั่ง)`,
  (r, rs) => `Geographic constituency (${r.en} · ${rs.seats} regional seats; 40 more allocated nationally out of 65).`,
  'ผลเลือกตั้งรายภูมิภาค กายอานา 2025 (GECOM / วิกิพีเดีย)', 'regional results (GECOM Guyana / Wikipedia)',
  'ผลเลือกตั้งสภากายอานา 2025 (10 ภูมิภาค · 65 ที่นั่ง)', 'คะแนนพรรครายภูมิภาค กายอานา 2025 (10 ภูมิภาค)');

buildFromVotes('sr', '2025', 'districts',
  (r) => `คะแนนรายเขต ${r.en} ในระบบบัญชีรายชื่อระดับชาติใหม่ (51 ที่นั่ง)`,
  (r) => `District vote tally (${r.en}) under Suriname's 51-seat nationwide PR system.`,
  'ผลเลือกตั้งรายเขต ซูรินาม 2025 (OKB / วิกิพีเดีย)', 'district results (OKB Suriname / Wikipedia)',
  'ผลเลือกตั้งสภาซูรินาม 2025 (10 เขต · 51 ที่นั่ง)', 'คะแนนพรรครายเขต ซูรินาม 2025 (10 เขต)');

buildFromVotes('am', '2026', 'marzes',
  (r) => `คะแนนรายแคว้น ${r.en} ในระบบบัญชีรายชื่อระดับชาติ (105 ที่นั่ง · ผลทางการ CEC อาร์เมเนีย)`,
  (r) => `Regional tally (${r.en}) within Armenia's 105-seat nationwide PR election (CEC Armenia).`,
  'ผลเลือกตั้งรายแคว้น อาร์เมเนีย 2026 (CEC Armenia)', 'regional results (CEC Armenia)',
  'ผลเลือกตั้งสภาอาร์เมเนีย 2026 (11 แคว้น · 105 ที่นั่ง)', 'คะแนนพรรครายแคว้น อาร์เมเนีย 2026 (11 แคว้น)');

buildFromVotes('il', '2026', 'districts',
  (r) => `คะแนนรายเขต ${r.en} ในระบบบัญชีรายชื่อระดับชาติล้วน (สภาคเนสเซต 120 ที่นั่ง · เกณฑ์ 3.25%)`,
  (r) => `District vote tally (${r.en}) within Israel's single nationwide 120-seat PR Knesset election.`,
  'ผลเลือกตั้งรายเขต อิสราเอล 2026 (CEC Israel / วิกิพีเดีย)', 'district results (CEC Israel / Wikipedia)',
  'ผลเลือกตั้งสภาคเนสเซต อิสราเอล 2026 (6 เขต · 120 ที่นั่ง)', 'คะแนนกลุ่มพรรครายเขต อิสราเอล 2026 (6 เขต)');
