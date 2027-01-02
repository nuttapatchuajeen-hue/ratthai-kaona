/* election/world/build-cand-batch4.js — สร้าง districts + *-cand.js ให้ Batch 4:
   1) เม็กซิโก สภาผู้แทนฯ 2021 (mx-2021l · 32 รัฐ · 300 เขตเดี่ยว · INE)
   2) ไอร์แลนด์ สภา Dáil 2024 (ie-2024 · 26 เคาน์ตี · 43 เขต STV · 174 ที่นั่ง)
   3) นาอูรู สภา 2025 (nr-2025 · 8 เขต · 19 ที่นั่ง)
   4) ตูวาลู สภา 2024 (tv-2024 · 8 เกาะ · 16 ที่นั่ง)
   ใช้: node build-cand-batch4.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch4.js <dir>'); process.exit(1); }

const cleanWiki = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{cref\|[^}]*\}\}/gi, '')
  .replace(/\{\{nowrap\|([^}]+)\}\}/gi, '$1')
  .replace(/\{\{[^}]+\}\}/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parseFloatSafe = s => +(String(s || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/) || [0])[0];
const titleCase = s => (s || '').toLowerCase().replace(/(^|[\s'-])([a-z\u00e0-\u00ff])/g, (m, a, b) => a + b.toUpperCase()).trim();
const r1 = x => Math.round(x * 1000) / 10;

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
  return out.filter(r => r.length >= head.length - 1).map(r => Object.fromEntries(head.map((k, i) => [k, r[i] || ''])));
}

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} สร้างจาก build-cand-batch4.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* ============================================================================
   1) MEXICO (mx-2021l) — 32 States · 300 Federal Deputy SMDs (+ 200 PR = 500)
   ========================================================================== */
{
  const MX_STATE = {
    1: 'Aguascalientes', 2: 'Baja California', 3: 'Baja California Sur', 4: 'Campeche',
    5: 'Coahuila de Zaragoza', 6: 'Colima', 7: 'Chiapas', 8: 'Chihuahua',
    9: 'Distrito Federal', 10: 'Durango', 11: 'Guanajuato', 12: 'Guerrero',
    13: 'Hidalgo', 14: 'Jalisco', 15: 'Mexico', 16: 'Michoacan de Ocampo',
    17: 'Morelos', 18: 'Nayarit', 19: 'Nuevo Leon', 20: 'Oaxaca',
    21: 'Puebla', 22: 'Queretaro de Arteaga', 23: 'Quintana Roo', 24: 'San Luis Potosi',
    25: 'Sinaloa', 26: 'Sonora', 27: 'Tabasco', 28: 'Tamaulipas',
    29: 'Tlaxcala', 30: 'Veracruz de Ignacio de la Llave', 31: 'Yucatan', 32: 'Zacatecas'
  };

  const partyMeta = {
    MORENA: { short: 'แนวร่วม JHH (Morena–PT–PVEM)', en: 'Juntos Hacemos Historia (Morena–PT–PVEM)', color: '#991B1B' },
    VXM:    { short: 'แนวร่วม Va por México (PAN–PRI–PRD)', en: 'Va por México (PAN–PRI–PRD)', color: '#2563EB' },
    MC:     { short: 'ขบวนการพลเมือง (MC)', en: 'Citizens\' Movement (MC)', color: '#F97316' },
    OTH:    { short: 'พรรคเล็ก / อิสระ', en: 'Other / Independent', color: '#64748B' }
  };
  const parties = {
    MORENA: { s: 'Morena', color: '#991B1B' }, JHH: { s: 'Morena–PT–PVEM', color: '#B91C1C' },
    PT: { s: 'PT', color: '#DC2626' }, PVEM: { s: 'PVEM', color: '#16A34A' },
    VXM: { s: 'PAN–PRI–PRD', color: '#1D4ED8' }, PAN: { s: 'PAN', color: '#2563EB' },
    PRI: { s: 'PRI', color: '#15803D' }, PRD: { s: 'PRD', color: '#EAB308' },
    MC: { s: 'MC', color: '#F97316' }, PES: { s: 'PES', color: '#7C3AED' },
    RSP: { s: 'RSP', color: '#0EA5E9' }, FXM: { s: 'FxM', color: '#EC4899' },
    OTH: { s: 'Other', color: '#64748B' }
  };

  function mapMXLabel(lab) {
    const s = (lab || '').toLowerCase().trim();
    if (/morena/.test(s) && /-/.test(s)) return { code: 'MORENA', key: 'JHH' };
    if (s === 'morena') return { code: 'MORENA', key: 'MORENA' };
    if (s === 'pt') return { code: 'MORENA', key: 'PT' };
    if (s === 'pvem') return { code: 'MORENA', key: 'PVEM' };
    if (/pan.*pri|pri.*prd|pan.*prd/.test(s)) return { code: 'VXM', key: 'VXM' };
    if (s === 'pan') return { code: 'VXM', key: 'PAN' };
    if (s === 'pri') return { code: 'VXM', key: 'PRI' };
    if (s === 'prd') return { code: 'VXM', key: 'PRD' };
    if (s === 'mc') return { code: 'MC', key: 'MC' };
    if (s === 'pes') return { code: 'OTH', key: 'PES' };
    if (s === 'rsp') return { code: 'OTH', key: 'RSP' };
    if (s === 'fxm') return { code: 'OTH', key: 'FXM' };
    if (/indep/.test(s)) return { code: 'OTH', key: 'IND' };
    return { code: 'OTH', key: 'OTH' };
  }

  const votesRows = readCsv(path.join(dir, 'mx-df-votes.csv')).filter(r => r.yr === '2021');
  const candsRows = readCsv(path.join(dir, 'mx-df-cands.csv')).filter(r => r.yr === '2021');
  // Index winner/candidates by (edo, distNo, part.elec)
  const candByKey = {};
  for (const r of candsRows) {
    const k = `${r.edo.toLowerCase()}|${+r.disn}|${r['part.elec'].toLowerCase()}`;
    if (r.propietario) candByKey[k] = titleCase(r.propietario);
  }

  const districts = [], candD = {}, regAgg = {}, natSeats = {}, natVotes = {};
  let natValid = 0, natElec = 0;

  for (const r of votesRows) {
    const edon = +r.edon, disn = +r.disn % 100;
    const region = MX_STATE[edon];
    if (!region) continue;
    const e = +r.lisnom || 0, valid = +r.efec || 0;
    const cands = [];
    for (let i = 1; i <= 11; i++) {
      const idx = String(i).padStart(2, '0');
      const v = +r['v' + idx] || 0, lab = (r['l' + idx] || '').trim();
      if (!v || !lab || lab === '0') continue;
      const pt = mapMXLabel(lab);
      const ck = `${r.edo.toLowerCase()}|${disn}|${lab.toLowerCase()}`;
      const nm = candByKey[ck] || `${parties[pt.key]?.s || lab.toUpperCase()} (${titleCase(r.cab)})`;
      cands.push({ name: nm, code: pt.code, key: pt.key, votes: v });
    }
    cands.sort((a, b) => b.votes - a.votes);
    if (!cands.length) continue;

    const sumV = cands.reduce((s, c) => s + c.votes, 0);
    const vTot = sumV || valid;
    const w = cands[0], ru = cands[1];
    const agg = regAgg[region] = regAgg[region] || { seats: {}, votes: {}, valid: 0, elec: 0 };
    agg.seats[w.code] = (agg.seats[w.code] || 0) + 1;
    agg.valid += vTot; agg.elec += e;
    natSeats[w.code] = (natSeats[w.code] || 0) + 1;
    natValid += vTot; natElec += e;
    for (const c of cands) {
      agg.votes[c.code] = (agg.votes[c.code] || 0) + c.votes;
      natVotes[c.code] = (natVotes[c.code] || 0) + c.votes;
    }

    candD[region + '|' + disn] = {
      e, t: e > 0 ? Math.round(vTot / e * 1e4) / 100 : 0, v: vTot,
      u: 'https://computos2021.ine.mx/',
      c: cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    districts.push({
      region, no: disn, name: `Dto. ${disn} · ${titleCase(r.cab)}`,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / vTot),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / vTot) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    });
  }

  districts.sort((a, b) => a.region.localeCompare(b.region) || a.no - b.no);
  const regionStats = {};
  for (const [region, agg] of Object.entries(regAgg)) {
    const mix = Object.entries(agg.seats).map(([code, seats]) => ({ code, seats })).sort((a, b) => b.seats - a.seats || (agg.votes[b.code] || 0) - (agg.votes[a.code] || 0));
    const totS = mix.reduce((s, x) => s + x.seats, 0);
    const candsArr = Object.entries(agg.votes).map(([code, votes]) => ({
      code, name: `${partyMeta[code].short}${agg.seats[code] ? ' · ' + agg.seats[code] + ' ที่นั่ง' : ''}`,
      votes, pct: Math.round(votes / agg.valid * 1e4) / 100
    })).sort((a, b) => b.votes - a.votes);
    regionStats[region] = {
      seats: totS, winner: mix[0].code, totalVotes: agg.valid,
      turnout: agg.elec > 0 ? Math.round(agg.valid / agg.elec * 1e4) / 100 : 0,
      mix, marginPct: candsArr.length > 1 ? Math.round(Math.abs(candsArr[0].pct - candsArr[1].pct) * 100) / 100 : 100,
      candidates: candsArr
    };
  }
  const standings = [
    { code: 'MORENA', total: 278, smd: natSeats.MORENA || 0, pr: 278 - (natSeats.MORENA || 0), votes: natVotes.MORENA, pct: Math.round(natVotes.MORENA / natValid * 1e4) / 100 },
    { code: 'VXM',    total: 199, smd: natSeats.VXM || 0,    pr: 199 - (natSeats.VXM || 0),    votes: natVotes.VXM,    pct: Math.round(natVotes.VXM / natValid * 1e4) / 100 },
    { code: 'MC',     total: 23,  smd: natSeats.MC || 0,     pr: 23 - (natSeats.MC || 0),      votes: natVotes.MC,     pct: Math.round(natVotes.MC / natValid * 1e4) / 100 }
  ];
  const totMXCands = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`MX-2021l: ${districts.length}/300 SMDs in ${Object.keys(regionStats).length}/32 states · ${totMXCands} cand rows · SMDs:`, natSeats);
  if (districts.length !== 300 || Object.keys(regionStats).length !== 32) process.exit(1);

  writeCountry('mx', '2021l', {
    code: 'mx', year: '2021l', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาผู้แทนฯ เม็กซิโก 2021', titleEn: '2021 Mexican Chamber of Deputies Election',
    dateTh: '6 มิถุนายน 2021 · สภาผู้แทนฯ 500 ที่นั่ง (300 เขตเดี่ยว + 200 PR)', dateEn: '6 June 2021 · Chamber of Deputies (500 seats)',
    systemTh: 'สภาผู้แทนราษฎร 500 ที่นั่ง · 300 เขตเดี่ยว FPTP + 200 บัญชีรายชื่อ (เกณฑ์ข้างมาก 251)',
    systemEn: 'Chamber of Deputies · 500 seats (300 FPTP single-member districts + 200 PR · 251 majority)',
    noteTh: 'แนวร่วมรัฐบาล Juntos Hacemos Historia (Morena–PT–PVEM) รักษาเสียงข้างมากในสภาผู้แทนฯ ด้วย 278/500 ที่นั่ง (ชนะ 186 จาก 300 เขตเดี่ยว) เหนือแนวร่วมฝ่ายค้าน Va por México (PAN–PRI–PRD) 199 ที่นั่ง และ MC 23 ที่นั่ง',
    noteEn: 'The governing Juntos Hacemos Historia alliance (Morena–PT–PVEM) retained its Chamber majority with 278/500 seats (186 SMDs), ahead of Va por México (PAN–PRI–PRD, 199) and Citizens\' Movement (23).',
    sourceUrl: 'https://github.com/emagar/elecRetrns',
    sourceLabelTh: 'ผลเลือกตั้งทางการ INE เม็กซิโก (ผ่านชุดข้อมูล emagar/elecRetrns)',
    sourceLabelEn: 'INE Mexico Official Returns (via emagar/elecRetrns)',
    mapCredit: 'geoBoundaries (ADM1 · 32 States)',
    totalSeats: 500, majority: 251, totalVotes: natValid, turnout: 52.66,
    regionUnitTh: 'รัฐ', regionUnitEn: 'States', distUnitEn: 'districts',
    districtNoteTh: 'แสดงผลคะแนนระบบเขตเดี่ยวครบทั้ง 300 เขตใน 32 รัฐ จากข้อมูลทางการ INE (อีก 200 ที่นั่งเป็นระบบบัญชีรายชื่อ)',
    districtNoteEn: 'All 300 single-member federal deputy districts across 32 states from official INE returns (+200 PR seats).',
    partyMeta, standings, regionStats, districts
  }, {
    src: 'https://computos2021.ine.mx/', page: 'https://computos2021.ine.mx/',
    srcTh: 'ผลเลือกตั้งทางการ INE เม็กซิโก', srcEn: 'official INE Mexico returns',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาผู้แทนฯ เม็กซิโก 2021 (32 รัฐ · 300 เขตเดี่ยว)', 'ผู้สมัครรายเขต เม็กซิโก 2021 (300 เขต)');
}

/* ============================================================================
   2) IRELAND (ie-2024) — 26 Counties · 43 Multi-Member STV Constituencies (174 seats)
   ========================================================================== */
{
  const ieConsts = JSON.parse(fs.readFileSync(path.join(dir, 'ie-2024-consts.json'), 'utf8'));
  const mapIECounty = cname => {
    if (/Dublin|Dún Laoghaire/i.test(cname)) return 'Dublin';
    if (/Cork/i.test(cname)) return 'Cork';
    if (/Roscommon/i.test(cname)) return 'Roscommon';
    if (/Galway/i.test(cname)) return 'Galway';
    if (/Kildare/i.test(cname)) return 'Kildare';
    if (/\bMeath\b/i.test(cname)) return 'Meath';
    if (/Tipperary/i.test(cname)) return 'Tipperary';
    if (/Wicklow/i.test(cname)) return 'Wicklow';
    if (/Wexford/i.test(cname)) return 'Wexford';
    if (/Limerick/i.test(cname)) return 'Limerick';
    if (/Carlow/i.test(cname)) return 'Carlow';
    if (/Cavan/i.test(cname)) return 'Cavan';
    if (/Clare/i.test(cname)) return 'Clare';
    if (/Donegal/i.test(cname)) return 'Donegal';
    if (/Kerry/i.test(cname)) return 'Kerry';
    if (/Laois/i.test(cname)) return 'Laois';
    if (/Longford/i.test(cname)) return 'Longford';
    if (/Louth/i.test(cname)) return 'Louth';
    if (/Mayo/i.test(cname)) return 'Mayo';
    if (/Offaly/i.test(cname)) return 'Offaly';
    if (/Roscommon/i.test(cname)) return 'Roscommon';
    if (/Sligo/i.test(cname)) return 'Sligo';
    if (/Waterford/i.test(cname)) return 'Waterford';
    throw new Error('Unmapped IE county: ' + cname);
  };
  const mapIEParty = raw => {
    const t = cleanWiki(raw);
    if (/Fianna Fáil/i.test(t)) return { code: 'FF', key: 'FF' };
    if (/Sinn Féin/i.test(t)) return { code: 'SF', key: 'SF' };
    if (/Fine Gael/i.test(t)) return { code: 'FG', key: 'FG' };
    if (/Social Democrats/i.test(t)) return { code: 'SD', key: 'SD' };
    if (/Labour Party/i.test(t)) return { code: 'LAB', key: 'LAB' };
    if (/Independent Ireland/i.test(t)) return { code: 'II', key: 'II' };
    if (/People Before Profit|Solidarity/i.test(t)) return { code: 'PBP', key: 'PBP' };
    if (/Aontú/i.test(t)) return { code: 'AON', key: 'AON' };
    if (/Green Party/i.test(t)) return { code: 'GRN', key: 'GRN' };
    if (/100% Redress/i.test(t)) return { code: 'OTH', key: 'RED' };
    if (/Independent/i.test(t)) return { code: 'IND', key: 'IND' };
    return { code: 'OTH', key: 'OTH' };
  };

  const partyMeta = {
    FF:  { short: 'ฟิอันนา ฟอล (Fianna Fáil)', en: 'Fianna Fáil (FF)', color: '#16A34A' },
    SF:  { short: 'ชินน์ เฟน (Sinn Féin)', en: 'Sinn Féin (SF)', color: '#15803D' },
    FG:  { short: 'ฟีเนอ เกล (Fine Gael)', en: 'Fine Gael (FG)', color: '#2563EB' },
    SD:  { short: 'สังคมประชาธิปไตย (SocDems)', en: 'Social Democrats', color: '#7C3AED' },
    LAB: { short: 'แรงงาน (Labour)', en: 'Labour Party', color: '#DC2626' },
    IND: { short: 'อิสระ (Independents)', en: 'Independents', color: '#64748B' },
    II:  { short: 'Independent Ireland', en: 'Independent Ireland', color: '#0F766E' },
    PBP: { short: 'PBP–Solidarity', en: 'People Before Profit–Solidarity', color: '#991B1B' },
    AON: { short: 'Aontú', en: 'Aontú', color: '#EA580C' },
    GRN: { short: 'พรรคกรีน (Green)', en: 'Green Party', color: '#22C55E' },
    OTH: { short: 'พรรคอื่น', en: 'Others', color: '#94A3B8' }
  };
  const parties = {
    FF: { s: 'FF', color: '#16A34A' }, SF: { s: 'SF', color: '#15803D' },
    FG: { s: 'FG', color: '#2563EB' }, SD: { s: 'SocDems', color: '#7C3AED' },
    LAB: { s: 'Labour', color: '#DC2626' }, II: { s: 'Ind. Ireland', color: '#0F766E' },
    PBP: { s: 'PBP–Sol', color: '#991B1B' }, AON: { s: 'Aontú', color: '#EA580C' },
    GRN: { s: 'Green', color: '#22C55E' }, RED: { s: '100% Redress', color: '#0EA5E9' },
    OTH: { s: 'Other', color: '#64748B' }
  };

  const districts = [], candD = {}, regAgg = {}, natSeats = {}, natVotes = {};
  let natValid = 0, natElec = 0, natTurn = 0, totSeatsParsed = 0;
  const no = {};

  for (const [cname, obj] of Object.entries(ieConsts).sort((a, b) => mapIECounty(a[0]).localeCompare(mapIECounty(b[0])) || a[0].localeCompare(b[0], 'en'))) {
    const txt = obj.text;
    const secIdx = txt.search(/===\s*2024 general election\s*===/i);
    if (secIdx < 0) throw new Error('No 2024 section in IE: ' + cname);
    const sec = txt.slice(secIdx, txt.indexOf('\n===', secIdx + 20) > -1 ? txt.indexOf('\n===', secIdx + 20) : txt.length);

    const candRe = /\{\{STV Election box candidate2([\s\S]*?)\n\}\}/gi;
    const cands = [];
    let cm;
    while ((cm = candRe.exec(sec)) !== null) {
      const b = cm[1];
      const rawNm = (b.match(/\|\s*candidate\s*=\s*([^\n]+)/i) || [])[1] || '';
      const rawPt = (b.match(/\|\s*party\s*=\s*([^\n]+)/i) || [])[1] || '';
      const rawV1 = (b.match(/\|\s*count1\s*=\s*([^\n]+)/i) || [])[1] || '';
      const elected = /'''/.test(rawNm);
      const inc = /\{\{cref\|\*\}\}|\*/.test(rawNm) ? 1 : 0;
      const name = cleanWiki(rawNm);
      const votes = parseNum(cleanWiki(rawV1));
      if (!name || !votes) continue;
      const pt = mapIEParty(rawPt);
      cands.push({ name, code: pt.code, key: pt.key, votes, elected, inc });
    }
    const endM = /\{\{STV Election box end2([\s\S]*?)\}\}/i.exec(sec);
    const endB = endM ? endM[1] : '';
    const e = parseNum((endB.match(/\|\s*electorate\s*=\s*([\d,]+)/i) || [])[1]);
    const valid = parseNum((endB.match(/\|\s*valid\s*=\s*([\d,]+)/i) || [])[1]) || cands.reduce((s, c) => s + c.votes, 0);
    const spoiled = parseNum((endB.match(/\|\s*spoilt\s*=\s*([\d,]+)/i) || [])[1]);
    const t = e > 0 ? Math.round((valid + spoiled) / e * 1e4) / 100 : 0;

    cands.sort((a, b) => b.votes - a.votes);
    const electedList = cands.filter(c => c.elected);
    const seatsCount = electedList.length;
    totSeatsParsed += seatsCount;

    const region = mapIECounty(cname);
    const n = no[region] = (no[region] || 0) + 1;
    const agg = regAgg[region] = regAgg[region] || { seats: {}, votes: {}, valid: 0, elec: 0, cast: 0 };
    agg.valid += valid; agg.elec += e; agg.cast += (valid + spoiled);
    natValid += valid; natElec += e; natTurn += (valid + spoiled);
    for (const c of electedList) {
      agg.seats[c.code] = (agg.seats[c.code] || 0) + 1;
      natSeats[c.code] = (natSeats[c.code] || 0) + 1;
    }
    for (const c of cands) {
      agg.votes[c.code] = (agg.votes[c.code] || 0) + c.votes;
      natVotes[c.code] = (natVotes[c.code] || 0) + c.votes;
    }

    const w = cands[0], ru = cands[1];
    const electedNames = electedList.map(c => `${c.name} (${c.code})`).join(', ');
    candD[region + '|' + n] = {
      e, t, v: valid,
      u: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(obj.title) + '#2024_general_election',
      c: cands.map(c => [c.name, '', c.key, c.votes, 0, c.inc]),
      n: [
        `เขตหลายเบอร์ระบบ STV (${seatsCount} ที่นั่ง) · ผู้ได้รับเลือกเป็น ส.ส. (TDs): ${electedNames} · ตารางแสดงคะแนนอันดับแรก (1st preference)`,
        `${seatsCount}-seat PR-STV constituency · Elected TDs: ${electedNames} · Table shows 1st-preference votes.`
      ]
    };
    districts.push({
      region, no: n, name: `${cname} (${seatsCount})`,
      winner: w.name + (seatsCount > 1 ? ` +${seatsCount - 1} TDs` : ''),
      code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    });
  }

  // Note: 5 counties are paired into multi-county constituencies (Kilkenny in Carlow–Kilkenny, Monaghan in Cavan–Monaghan, Westmeath in Longford–Westmeath, Leitrim in Sligo–Leitrim)
  const PAIRED_COUNTY = {
    Kilkenny: 'Carlow', Monaghan: 'Cavan', Westmeath: 'Longford', Leitrim: 'Sligo'
  };
  const winGeo = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/ie.js'), 'utf8'))(winGeo);
  const regionStats = {};
  for (const r of winGeo.EWORLD_COUNTRY_GEO.ie.regions) {
    const srcReg = PAIRED_COUNTY[r.id] || r.id;
    const agg = regAgg[srcReg];
    const mix = Object.entries(agg.seats).map(([code, seats]) => ({ code, seats })).sort((a, b) => b.seats - a.seats || (agg.votes[b.code] || 0) - (agg.votes[a.code] || 0));
    const totS = mix.reduce((s, x) => s + x.seats, 0);
    const candsArr = Object.entries(agg.votes).map(([code, votes]) => ({
      code, name: `${partyMeta[code].short}${agg.seats[code] ? ' · ' + agg.seats[code] + ' ที่นั่ง' : ''}`,
      votes, pct: Math.round(votes / agg.valid * 1e4) / 100
    })).sort((a, b) => b.votes - a.votes);
    regionStats[r.id] = {
      seats: PAIRED_COUNTY[r.id] ? 0 : totS,
      winner: mix[0].code, totalVotes: agg.valid,
      turnout: agg.elec > 0 ? Math.round(agg.cast / agg.elec * 1e4) / 100 : 0,
      mix, marginPct: candsArr.length > 1 ? Math.round(Math.abs(candsArr[0].pct - candsArr[1].pct) * 100) / 100 : 100,
      ...(PAIRED_COUNTY[r.id] ? {
        noteTh: `รวมอยู่ในเขตเลือกตั้งร่วมกับเคาน์ตี ${PAIRED_COUNTY[r.id]}`,
        noteEn: `Combined in a shared Dáil constituency with County ${PAIRED_COUNTY[r.id]}`
      } : {}),
      candidates: candsArr.slice(0, 6)
    };
  }
  const standings = Object.entries(natSeats).map(([code, total]) => ({
    code, total, votes: natVotes[code] || 0, pct: Math.round((natVotes[code] || 0) / natValid * 1e4) / 100
  })).sort((a, b) => b.total - a.total);
  const totIECands = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`IE-2024: ${districts.length}/43 STV constituencies · ${totSeatsParsed}/174 TDs · ${totIECands} candidates`);
  if (districts.length !== 43) process.exit(1);

  writeCountry('ie', '2024', {
    code: 'ie', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปไอร์แลนด์ 2024', titleEn: '2024 Irish General Election',
    dateTh: '29 พฤศจิกายน 2024 · สภา Dáil Éireann 174 ที่นั่ง (43 เขต STV)', dateEn: '29 November 2024 · Dáil Éireann (174 seats)',
    systemTh: 'สภา Dáil Éireann 174 ที่นั่ง · ระบบจัดอันดับหลายเบอร์ PR-STV ใน 43 เขต (เขตละ 3–5 ที่นั่ง · เกณฑ์ข้างมาก 88)',
    systemEn: 'Dáil Éireann · 174 seats via PR-STV across 43 multi-member constituencies (3–5 seats each · 88 majority)',
    noteTh: 'พรรคฟิอันนา ฟอล (FF) คว้าอันดับ 1 ด้วย 48 ที่นั่ง ตามด้วยชินน์ เฟน (SF) 39 ที่นั่ง และฟีเนอ เกล (FG) 38 ที่นั่ง โดย FF และ FG จับมือตั้งรัฐบาลผสมร่วมกับกลุ่มอิสระอีกครั้ง',
    noteEn: 'Fianna Fáil finished first with 48 of 174 seats ahead of Sinn Féin (39) and Fine Gael (38), with FF and FG returning to coalition government.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Irish_general_election',
    sourceLabelTh: 'ผลเลือกตั้งทางการไอร์แลนด์ (ผ่านวิกิพีเดีย)',
    sourceLabelEn: 'Official Irish General Election Results (via Wikipedia)',
    mapCredit: 'geoBoundaries (ADM1 · 26 Counties)',
    totalSeats: 174, majority: 88, totalVotes: natValid,
    turnout: Math.round(natTurn / natElec * 1e4) / 100,
    regionUnitTh: 'เคาน์ตี', regionUnitEn: 'Counties', distUnitEn: 'constituencies',
    districtNoteTh: 'ตัวเลขในวงเล็บคือจำนวน ส.ส. (TDs) ในเขต STV นั้นๆ · กางออกเพื่อดูรายชื่อ ส.ส. ที่ได้รับเลือกทุกคนและคะแนนอันดับแรกของผู้สมัครทุกคน',
    districtNoteEn: 'Numbers in parentheses indicate multi-member STV seat count (3–5 TDs). Expand to see all elected TDs and 1st-preference votes.',
    partyMeta, standings, regionStats, districts
  }, {
    src: 'https://en.wikipedia.org/wiki/2024_Irish_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้ง STV รายเขต (วิกิพีเดีย)', srcEn: 'PR-STV constituency result (Wikipedia)',
    validTh: 'บัตรดี (อันดับแรก)', validEn: 'Valid votes (1st pref.)',
    parties, d: candD
  }, 'ผลเลือกตั้งทั่วไปไอร์แลนด์ 2024 (26 เคาน์ตี · 43 เขต STV · 174 ที่นั่ง)', 'ผู้สมัครทุกคนรายเขต ไอร์แลนด์ 2024 (43 เขต)');
}

/* ============================================================================
   3) NAURU (nr-2025) & 4) TUVALU (tv-2024)
   ========================================================================== */
const b3 = JSON.parse(fs.readFileSync(path.join(dir, 'b3-wiki.json'), 'utf8'));

// 3) NAURU (nr-2025) — 8 Constituencies · 19 Seats (Dowdall Borda count)
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/nr-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['nr-2025'];
  const winCode = Object.keys(data.partyMeta)[0] || 'IND';
  const nrTxt = b3.nr.text;
  const candD = {}, districts = [];
  for (const reg of Object.keys(data.regionStats).sort()) {
    const secRe = new RegExp(`===\\s*${reg}\\s*===([\\s\\S]*?)(?=\\n===|\\n==|$)`, 'i');
    const sm = secRe.exec(nrTxt);
    if (!sm) throw new Error('Missing NR section: ' + reg);
    const tbl = sm[1].slice(sm[1].indexOf('{|'), sm[1].indexOf('\n|}') > -1 ? sm[1].indexOf('\n|}') : sm[1].length);
    const cands = [];
    for (const blk of tbl.split(/\n\|-/)) {
      const line = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join(' || ');
      if (!line || /colspan|Total|Invalid|Valid/i.test(line)) continue;
      const cells = line.slice(1).split('||').map(c => cleanWiki(c.replace(/^[^|]*\|/, '')));
      if (cells.length < 4) continue;
      const name = cells[0];
      const note = cells[cells.length - 1];
      const hasNote = /elected|unseated|re-elected/i.test(note);
      const scoreCell = hasNote ? cells[cells.length - 2] : cells[cells.length - 1];
      const score = parseFloatSafe(scoreCell);
      const fp1 = parseNum(cells[1]);
      if (name && score > 0) cands.push({ name, votes: Math.round(score * 1000) / 1000, fp1, inc: /re-?elected|unseated/i.test(note) ? 1 : 0, elected: /elected/i.test(note) });
    }
    cands.sort((a, b) => b.votes - a.votes);
    const sumS = cands.reduce((s, c) => s + c.votes, 0);
    const elected = cands.filter(c => c.elected);
    const w = cands[0], ru = cands[1];
    candD[reg + '|1'] = {
      e: 0, t: 0, v: Math.round(sumS),
      u: `https://en.wikipedia.org/wiki/2025_Nauruan_parliamentary_election#${encodeURIComponent(reg)}`,
      c: cands.map(c => [c.name, '', 'IND', Math.round(c.votes), 0, c.inc]),
      n: [
        `เขตหลายเบอร์ระบบ Dowdall (${elected.length || data.regionStats[reg].seats} ที่นั่ง) · ผู้ได้รับเลือก: ${elected.map(c => c.name).join(', ')} (คะแนนแสดงค่า Dowdall ปัดเต็ม)`,
        `${elected.length || data.regionStats[reg].seats}-seat Dowdall constituency · Elected: ${elected.map(c => c.name).join(', ')} (rounded Dowdall points).`
      ]
    };
    districts.push({
      region: reg, no: 1, name: `${reg} (${data.regionStats[reg].seats})`,
      winner: w.name + (elected.length > 1 ? ` +${elected.length - 1}` : ''),
      code: winCode, votes: Math.round(w.votes), pct: r1(w.votes / sumS),
      runner: ru ? ru.name : '', runnerCode: winCode, runnerPct: ru ? r1(ru.votes / sumS) : null,
      lead: ru ? Math.round(w.votes - ru.votes) : Math.round(w.votes)
    });
  }
  data.districts = districts;
  data.distUnitEn = 'constituencies';
  const totNR = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`NR-2025: ${districts.length}/8 constituencies · ${totNR} candidates`);
  writeCountry('nr', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Nauruan_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต นาอูรู (NEC / วิกิพีเดีย)', srcEn: 'constituency results (NEC / Wikipedia)',
    validTh: 'คะแนนรวม Dowdall', validEn: 'Total Dowdall points',
    parties: { IND: { s: 'Independent', color: '#0D9488' } }, d: candD
  }, 'ผลเลือกตั้งรัฐสภานาอูรู 2025 (8 เขต · 19 ที่นั่ง)', 'ผู้สมัครทุกคนรายเขต นาอูรู 2025 (8 เขต)');
}

// 4) TUVALU (tv-2024) — 8 Islands · 16 Seats (2 per island)
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/tv-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['tv-2024'];
  const winCode = Object.keys(data.partyMeta)[0] || 'IND';
  const tvTxt = b3.tv.text;
  const tbl = tvTxt.slice(tvTxt.indexOf('{|', tvTxt.indexOf('==Results==')), tvTxt.indexOf('\n|}', tvTxt.indexOf('==Results==')));
  const rawDivs = [];
  let cur = null;
  const flush = () => { if (cur && cur.cands.length) rawDivs.push(cur); cur = null; };
  for (const blk of tbl.split(/\n\|-/)) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length || /!\s*colspan/i.test(blk)) continue;
    let cLine, vLine, nLine;
    if (/rowspan=/.test(lines[0])) {
      flush();
      const island = cleanWiki(lines[0].slice(1).replace(/^[^|]*\|/, ''));
      cur = { region: island, cands: [] };
      cLine = lines[1]; vLine = lines[2]; nLine = lines[4] || '';
    } else if (cur && lines.length >= 2) {
      cLine = lines[0]; vLine = lines[1]; nLine = lines[3] || '';
    } else continue;
    const name = cleanWiki((cLine || '').slice(1).replace(/^[^|]*\|/, ''));
    const votes = parseNum(cleanWiki((vLine || '').slice(1).replace(/^[^|]*\|/, '')));
    const note = cleanWiki((nLine || '').slice(1));
    if (name && (votes > 0 || /uncontested/i.test(note))) cur.cands.push({ name, votes, inc: /re-?elected|unseated/i.test(note) ? 1 : 0, elected: /elected/i.test(note), un: /uncontested/i.test(note) });
  }
  flush();

  const candD = {}, districts = [];
  for (const div of rawDivs) {
    div.cands.sort((a, b) => b.votes - a.votes);
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const elected = div.cands.filter(c => c.elected);
    const w = div.cands[0], ru = div.cands[1];
    if (!valid) {
      candD[div.region + '|1'] = {
        e: 0, t: 0, v: 0, un: 1,
        u: 'https://en.wikipedia.org/wiki/2024_Tuvaluan_general_election#Results', c: [],
        n: [
          `เขตเกาะ 2 ที่นั่ง · ชนะโดยไม่มีคู่แข่ง (Uncontested): ${elected.map(c => c.name).join(', ')}`,
          `2-seat island constituency · Re-elected uncontested: ${elected.map(c => c.name).join(', ')}`
        ]
      };
      districts.push({
        region: div.region, no: 1, name: `${div.region} (2)`,
        winner: elected.map(c => c.name).join(' & '), code: winCode, un: 1
      });
      continue;
    }
    candD[div.region + '|1'] = {
      e: 0, t: 0, v: valid,
      u: 'https://en.wikipedia.org/wiki/2024_Tuvaluan_general_election#Results',
      c: div.cands.map(c => [c.name, '', 'IND', c.votes, 0, c.inc]),
      n: [
        `เขตเกาะ 2 ที่นั่ง · ส.ส. ที่ได้รับเลือก: ${elected.map(c => c.name).join(', ')}`,
        `2-seat island constituency · Elected MPs: ${elected.map(c => c.name).join(', ')}`
      ]
    };
    districts.push({
      region: div.region, no: 1, name: `${div.region} (2)`,
      winner: w.name + (elected.length > 1 ? ` & ${elected[1].name}` : ''),
      code: winCode, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: winCode, runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    });
  }
  data.districts = districts;
  data.distUnitEn = 'islands';
  const totTV = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`TV-2024: ${districts.length}/8 islands · ${totTV} candidates`);
  writeCountry('tv', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Tuvaluan_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเกาะ ตูวาลู (วิกิพีเดีย)', srcEn: 'island constituency results (Wikipedia)',
    parties: { IND: { s: 'Independent', color: '#0D9488' } }, d: candD
  }, 'ผลเลือกตั้งทั่วไปตูวาลู 2024 (8 เกาะ · 16 ที่นั่ง)', 'ผู้สมัครทุกคนรายเกาะ ตูวาลู 2024 (8 เกาะ)');
}





// ล้างโค้ดวิกิพีเดียที่ติดมากับชื่อผู้สมัคร ต้องเรียกท้ายไฟล์เสมอ ไม่งั้นสร้างไฟล์ใหม่แล้วจะกลับมาอีก
require('./fix-data.js').run(['tv-2024']);
