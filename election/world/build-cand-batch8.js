/* election/world/build-cand-batch8.js — สร้าง districts + *-cand.js ให้ Batch 8 (10 ประเทศยุโรป):
   1) โปรตุเกส (pt-2025 · ปีเลือกตั้งสภาใหม่ · 20 เขตในประเทศ · 226/230 ที่นั่ง)
   2) โปแลนด์ (pl-2023 · ปีเลือกตั้งสภาใหม่ · 41 เขต Sejm ใน 16 จังหวัด · 460 ที่นั่ง)
   3) บัลแกเรีย (bg-2026 · 31 เขต MIR ทางการ CIK ใน 28 จังหวัด · 240 ที่นั่ง)
   4) เดนมาร์ก (dk-2026 · 10 เขต Storkredse ใน 5 ภูมิภาค · 179 ที่นั่ง)
   5) มอลตา (mt-2026 · 13 เขตเลือกตั้ง · คะแนนอันดับแรกจริง · 67/79 ที่นั่ง)
   6) ออสเตรีย (at-2024 · 9 รัฐ · Turnout + 148 ที่นั่งระดับรัฐ/183 ที่นั่ง)
   7) เช็กเกีย (cz-2025 · 14 แคว้น · 7 พรรค + อื่นๆ + Turnout · 200 ที่นั่ง)
   8) เบลเยียม (be-2024 · 11 เขตเลือกตั้ง · 150 ที่นั่ง)
   9) สวิตเซอร์แลนด์ (ch-2023 · 26 แคนตอน · 200 ที่นั่ง)
  10) ไซปรัส (cy-2026 · 6 เขตเลือกตั้ง · 56 ที่นั่ง)
   ใช้: node build-cand-batch8.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch8.js <dir>'); process.exit(1); }

const b5 = JSON.parse(fs.readFileSync(path.join(dir, 'b5-eu-wiki.json'), 'utf8'));
const b6 = JSON.parse(fs.readFileSync(path.join(dir, 'b6-eu-wiki.json'), 'utf8'));
const b7 = JSON.parse(fs.readFileSync(path.join(dir, 'b7-wiki.json'), 'utf8'));
const ptWiki = fs.readFileSync(path.join(dir, 'pt_wiki.txt'), 'utf8');
const DK_WIKI = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch14/dk-2026-res.wiki';
const BG_MIRS = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch16/bg-2026-mirs.json';

const cleanCell = s => {
  let t = String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{nowrap\|([^}]+)\}\}/gi, '$1')
    .replace(/\{\{flag\|([^}|]+)[^}]*\}\}/gi, '$1')
    .replace(/\{\{[^}]+\}\}/g, '')
    .trim();
  const bar = t.indexOf('|');
  if (bar >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort)/i.test(t.slice(0, bar).trim())) {
    t = t.slice(bar + 1);
  }
  return t
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/<[^>]+>/g, '')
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
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch8.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) PORTUGAL (pt-2025) — NEW Parliamentary Year · 20 Domestic Districts · 226/230 Seats */
{
  const PT_DIST_TO_GEO = {
    'Açores': 'Azores', 'Aveiro': 'Aveiro', 'Beja': 'Beja', 'Braga': 'Braga', 'Bragança': 'Bragança',
    'Castelo Branco': 'Castelo Branco', 'Coimbra': 'Coimbra', 'Évora': 'Évora', 'Faro': 'Faro',
    'Guarda': 'Guarda', 'Leiria': 'Leiria', 'Lisboa': 'Lisboa', 'Madeira': 'Madeira', 'Portalegre': 'Portalegre',
    'Porto': 'Porto', 'Santarém': 'Santarém', 'Setúbal': 'Setúbal', 'Viana do Castelo': 'Viana do Castelo',
    'Vila Real': 'Vila Real', 'Viseu': 'Viseu'
  };
  const partyMeta = {
    AD:  { short: 'พันธมิตรประชาธิปไตย (AD · มอนเตเนโกร)', en: 'Democratic Alliance (AD)', color: '#F97316' },
    CH:  { short: 'พรรคเชกา (Chega · เวนตูรา)', en: 'Chega (CH)', color: '#1E3A8A' },
    PS:  { short: 'พรรคสังคมนิยม (PS)', en: 'Socialist Party (PS)', color: '#E11D48' },
    IL:  { short: 'พรรคเสรีนิยมริเริ่ม (IL)', en: 'Liberal Initiative (IL)', color: '#0EA5E9' },
    L:   { short: 'พรรคลีฟเร (Livre)', en: 'LIVRE (L)', color: '#16A34A' },
    CDU: { short: 'แนวร่วมคอมมิวนิสต์-กรีน (CDU)', en: 'Unitary Democratic Coalition (CDU)', color: '#B91C1C' },
    BE:  { short: 'กลุ่มฝ่ายซ้าย (Bloco de Esquerda)', en: 'Left Bloc (BE)', color: '#9333EA' },
    PAN: { short: 'พรรคคน-สัตว์-ธรรมชาติ (PAN)', en: 'PAN', color: '#14B8A6' },
    JPP: { short: 'พรรค JPP (มาเดรา)', en: 'Together for the People (JPP)', color: '#0D9488' },
    OTH: { short: 'พรรคอื่น', en: 'Others', color: '#64748B' }
  };
  const PT_PARTIES = {
    AD: { s: 'AD', color: '#F97316' }, CH: { s: 'Chega', color: '#1E3A8A' }, PS: { s: 'PS', color: '#E11D48' },
    IL: { s: 'IL', color: '#0EA5E9' }, L: { s: 'Livre', color: '#16A34A' }, CDU: { s: 'CDU', color: '#B91C1C' },
    BE: { s: 'BE', color: '#9333EA' }, PAN: { s: 'PAN', color: '#14B8A6' }, JPP: { s: 'JPP', color: '#0D9488' },
    ADN: { s: 'ADN', color: '#78716C' }, OTH: { s: 'Others', color: '#64748B' }
  };
  const mapPTParty = raw => {
    if (/AD\s*[–-]|PSD\/CDS/i.test(raw)) return { code: 'AD', key: 'AD', label: 'AD – PSD/CDS' };
    if (/Partido Socialista/i.test(raw)) return { code: 'PS', key: 'PS', label: 'Socialist Party (PS)' };
    if (/Chega/i.test(raw)) return { code: 'CH', key: 'CH', label: 'Chega (CH)' };
    if (/Iniciativa Liberal/i.test(raw)) return { code: 'IL', key: 'IL', label: 'Liberal Initiative (IL)' };
    if (/Livre/i.test(raw)) return { code: 'L', key: 'L', label: 'LIVRE (L)' };
    if (/Bloco de Esquerda/i.test(raw)) return { code: 'BE', key: 'BE', label: 'Left Bloc (BE)' };
    if (/CDU/i.test(raw)) return { code: 'CDU', key: 'CDU', label: 'CDU (PCP–PEV)' };
    if (/Pessoas|PAN/i.test(raw)) return { code: 'PAN', key: 'PAN', label: 'PAN' };
    if (/Juntos pelo Povo/i.test(raw)) return { code: 'JPP', key: 'JPP', label: 'Together for the People (JPP)' };
    if (/Alternativa Democrática Nacional/i.test(raw)) return { code: 'OTH', key: 'ADN', label: 'ADN' };
    return { code: 'OTH', key: 'OTH', label: 'Others', isOth: true };
  };

  const regionStats = {}, districts = [], candD = {};
  let sumDomSeats = 0;
  for (const [dn, geoId] of Object.entries(PT_DIST_TO_GEO)) {
    const idx = ptWiki.indexOf(`=== ${dn} ===`);
    if (idx < 0) throw new Error('Missing PT district ' + dn);
    const tbl = ptWiki.slice(ptWiki.indexOf('{|', idx), ptWiki.indexOf('\n|}', idx));
    let totV = 0, invV = 0, elec = 0, turn = 0;
    const rows = [];
    for (const row of tbl.split(/\n\|-/).slice(1)) {
      const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
      if (!ls.length) continue;
      const joined = ls.join(' || ');
      if (/Votos inválidos/i.test(joined)) { invV = parseNum(ls[1]); continue; }
      if (/colspan="2"\s*\|Total/i.test(joined)) { totV = parseNum(ls[1]); continue; }
      if (/Eleitorado/i.test(joined)) {
        elec = parseNum(ls[1]);
        const tm = /lugares\|([\d.]+)/.exec(ls[2] || '');
        turn = tm ? +tm[1] : 0;
        continue;
      }
      if (ls.length >= 6) {
        const rawP = ls[1].slice(1).replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/<[^>]+>/g, '').replace(/'''?/g, '').trim();
        const v = parseNum(ls[2]);
        const sm = /lugares\|(\d+)\|(\d+)/.exec(ls[5] || '');
        const s = sm ? +sm[1] : 0;
        if (v > 0) {
          const mp = mapPTParty(rawP);
          rows.push({ ...mp, v, s });
        }
      }
    }
    const valid = totV - invV;
    const dSeats = rows.reduce((a, b) => a + b.s, 0);
    sumDomSeats += dSeats;
    const partyRows = rows.filter(r => !r.isOth).sort((a, b) => b.v - a.v);
    const othRows = rows.filter(r => r.isOth);
    const allRows = [...partyRows, ...othRows];
    const w = partyRows[0], ru = partyRows[1];
    const mix = partyRows.filter(r => r.s > 0).sort((a, b) => b.s - a.s || b.v - a.v).map(r => ({ code: r.code, seats: r.s }));
    const seatStr = mix.map(m => `${m.code} ${m.seats}`).join(' · ');
    regionStats[geoId] = {
      seats: dSeats, winner: w.code, totalVotes: valid, turnout: turn, mix,
      marginPct: r2((w.v - ru.v) / valid * 100),
      candidates: partyRows.slice(0, 8).map(r => ({
        code: r.code, name: `${partyMeta[r.code].short}${r.s ? ' · ' + r.s + ' ที่นั่ง' : ''}`, votes: r.v, pct: r2(r.v / valid * 100)
      }))
    };
    candD[geoId + '|1'] = {
      e: elec, t: turn, v: valid,
      u: 'https://pt.wikipedia.org/wiki/Elei%C3%A7%C3%B5es_legislativas_portuguesas_de_2025#Resultados_por_distrito',
      c: allRows.map(r => [r.label + (r.s ? ` (${r.s} seat${r.s > 1 ? 's' : ''})` : ''), '', r.key, r.v, 0, 0]),
      n: [`เขตเลือกตั้งระบบสัดส่วน D'Hondt (${dSeats} ที่นั่ง · ${seatStr})`, `D'Hondt PR constituency (${dSeats} seats · ${seatStr}).`]
    };
    districts.push({
      region: geoId, no: 1, name: `${geoId} (${dSeats})`,
      winner: w.label, code: w.code, votes: w.v, pct: r1(w.v / valid),
      runner: ru.label, runnerCode: ru.code, runnerPct: r1(ru.v / valid), lead: w.v - ru.v
    });
  }
  if (districts.length !== 20 || sumDomSeats !== 226) throw new Error(`PT-2025 check failed: ${districts.length} dists, ${sumDomSeats} seats`);

  const ptNat = {
    valid: 6319969 - 87654 - 172994, cast: 6319969, elec: 10848816,
    standings: [
      { code: 'AD', seats: 91, votes: 2008488, pct: 31.78 },
      { code: 'CH', seats: 60, votes: 1438554, pct: 22.76 },
      { code: 'PS', seats: 58, votes: 1442546, pct: 22.83 },
      { code: 'IL', seats: 9, votes: 338974, pct: 5.36 },
      { code: 'L', seats: 6, votes: 257291, pct: 4.07 },
      { code: 'CDU', seats: 3, votes: 183686, pct: 2.91 },
      { code: 'BE', seats: 1, votes: 125808, pct: 1.99 },
      { code: 'PAN', seats: 1, votes: 86930, pct: 1.38 },
      { code: 'JPP', seats: 1, votes: 20900, pct: 0.33 }
    ]
  };
  const ptData = {
    code: 'pt', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาผู้แทนราษฎรโปรตุเกส 2025', titleEn: '2025 Portuguese Legislative Election',
    dateTh: '18 พฤษภาคม 2025', dateEn: 'May 18, 2025',
    systemTh: 'สัดส่วนบัญชีปิด (D’Hondt) · 20 เขตในประเทศ (226 ที่นั่ง) + 2 เขตต่างแดน (4 ที่นั่ง) = 230 ที่นั่ง',
    systemEn: 'Closed-list PR (D’Hondt) · 20 domestic districts (226) + 2 abroad (4) = 230 seats',
    noteTh: 'พันธมิตรประชาธิปไตย (AD · ลูอิส มอนเตเนโกร) ชนะเพิ่มเป็น 91 ที่นั่ง ส่วนพรรคขวาจัด Chega พุ่งแซงขึ้นเป็นฝ่ายค้านอันดับ 1 ที่ 60 ที่นั่ง (เท่า/นำ PS 58 ที่นั่งเป็นครั้งแรกในประวัติศาสตร์)',
    noteEn: 'PM Luís Montenegro’s Democratic Alliance (AD) rose to 91 seats while far-right Chega surged to 60 seats, overtaking the Socialist Party (58) as the main opposition for the first time.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Portuguese_legislative_election',
    sourceLabelTh: 'CNE โปรตุเกส / วิกิพีเดีย', sourceLabelEn: 'CNE Portugal / Wikipedia',
    mapCredit: 'geoBoundaries ADM1 (20 Districts/Autonomous Regions)',
    totalSeats: 230, majority: 116, totalVotes: ptNat.valid, turnout: r2(ptNat.cast / ptNat.elec * 100),
    regionUnitTh: 'เขต/หมู่เกาะ', regionUnitEn: 'Districts/Regions', distUnitEn: 'districts',
    partyMeta, standings: ptNat.standings, regionStats, districts
  };
  console.log(`PT-2025: ${districts.length}/20 districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumDomSeats}/226 domestic seats`);
  writeCountry('pt', '2025', ptData, {
    src: 'https://pt.wikipedia.org/wiki/Elei%C3%A7%C3%B5es_legislativas_portuguesas_de_2025', page: 'https://pt.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต โปรตุเกส 2025 (CNE / วิกิพีเดีย)', srcEn: 'district results (CNE Portugal / Wikipedia)',
    parties: PT_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาโปรตุเกส 2025 (20 เขต · 230 ที่นั่ง)', 'คะแนนพรรครายเขต โปรตุเกส 2025 (20 เขต)');
}

/* 2) POLAND (pl-2023) — NEW Parliamentary Year · 41 Sejm Constituencies · 460 Seats */
{
  const PL_VOIV = {
    1:'DS',2:'DS',3:'DS', 4:'KP',5:'KP', 6:'LU',7:'LU', 8:'LB', 9:'LD',10:'LD',11:'LD',
    12:'MA',13:'MA',14:'MA',15:'MA', 16:'MZ',17:'MZ',18:'MZ',19:'MZ',20:'MZ', 21:'OP',
    22:'PK',23:'PK', 24:'PD', 25:'PM',26:'PM', 27:'SL',28:'SL',29:'SL',30:'SL',31:'SL',32:'SL',
    33:'SK', 34:'WN',35:'WN', 36:'WP',37:'WP',38:'WP',39:'WP', 40:'ZP',41:'ZP'
  };
  const partyMeta = {
    PIS:  { short: 'กฎหมายและความยุติธรรม (PiS)', en: 'Law and Justice (PiS)', color: '#1D4ED8' },
    KO:   { short: 'แนวร่วมพลเมือง (KO · โดนัลด์ ทุสก์)', en: 'Civic Coalition (KO)', color: '#F97316' },
    TD:   { short: 'ทางที่สาม (Third Way · TD)', en: 'Third Way (TD)', color: '#EAB308' },
    NL:   { short: 'ฝ่ายซ้ายใหม่ (The Left · Lewica)', en: 'The Left (Lewica)', color: '#DC2626' },
    KONF: { short: 'สมาพันธรัฐ (Confederation)', en: 'Confederation (Konfederacja)', color: '#1E293B' }
  };
  const PL_PARTIES = {
    PIS: { s: 'PiS', color: '#1D4ED8' }, KO: { s: 'KO', color: '#F97316' }, TD: { s: 'Third Way', color: '#EAB308' },
    NL: { s: 'The Left', color: '#DC2626' }, KONF: { s: 'Confed.', color: '#1E293B' },
    BS: { s: 'BS', color: '#0EA5E9' }, PJJ: { s: 'PJJ', color: '#9333EA' }, OTH: { s: 'Others', color: '#64748B' }
  };
  const PL_COLS = ['PIS', 'KO', 'TD', 'NL', 'KONF', 'BS', 'PJJ', 'OTH'];
  const PL_FULL = {
    PIS: 'Law and Justice (PiS)', KO: 'Civic Coalition (KO)', TD: 'Third Way (TD)', NL: 'The Left (Lewica)',
    KONF: 'Confederation', BS: 'Nonpartisan Local Gov. (BS)', PJJ: 'There is One Poland (PJJ)', OTH: 'Others / German Minority'
  };

  const pl = b7.pl.text, plS = pl.indexOf('=== Sejm ==='), plC = pl.indexOf('====By constituency====', plS);
  const plTbl = pl.slice(pl.indexOf('{|', plC), pl.indexOf('\n|}', plC));
  const rawDivs = [], byVoiv = {};
  let sumSeats = 0;

  for (const row of plTbl.split(/\n\|-/).slice(4)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 17) continue;
    const nm = cleanCell(ls[0].slice(1));
    const numM = /^(\d+)\s*[–-]\s*(.+)$/.exec(nm);
    if (!numM) continue;
    const cNum = +numM[1], cname = `${cNum} · ${numM[2].trim()}`, voiv = PL_VOIV[cNum];
    if (!voiv) throw new Error('Unmapped PL constituency ' + cNum);
    const cands = [];
    let dSeats = 0;
    for (let i = 0; i < PL_COLS.length; i++) {
      const code = PL_COLS[i];
      const pct = parseFloatSafe(cleanCell(ls[1 + i * 2].slice(1)));
      const seats = parseNum(cleanCell(ls[2 + i * 2].slice(1)));
      dSeats += seats;
      if (pct > 0 || seats > 0) cands.push({ code, name: PL_FULL[code], pct, seats, vScaled: Math.round(pct * 100), isOth: code === 'OTH' });
    }
    sumSeats += dSeats;
    const major = cands.filter(c => !c.isOth).sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...cands.filter(c => c.isOth)];
    rawDivs.push({ cNum, voiv, cname, dSeats, major, allC });
    const va = byVoiv[voiv] = byVoiv[voiv] || { seats: 0, pSeats: {}, pWtPct: {} };
    va.seats += dSeats;
    for (const c of major) {
      if (partyMeta[c.code]) {
        va.pSeats[c.code] = (va.pSeats[c.code] || 0) + c.seats;
        va.pWtPct[c.code] = (va.pWtPct[c.code] || 0) + c.pct * dSeats;
      }
    }
  }
  if (rawDivs.length !== 41 || sumSeats !== 460) throw new Error(`PL-2023 check failed: ${rawDivs.length} dists, ${sumSeats} seats`);

  const no = {}, candD = {};
  const districts = rawDivs.map(div => {
    const n = no[div.voiv] = (no[div.voiv] || 0) + 1;
    const w = div.major[0], ru = div.major[1];
    const seatStr = div.major.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ');
    candD[div.voiv + '|' + n] = {
      e: 0, t: 0, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2023_Polish_parliamentary_election#By_constituency',
      c: div.allC.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้ง Sejm ระบบสัดส่วน D'Hondt (${div.dSeats} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `Sejm D'Hondt PR constituency (${div.dSeats} seats · ${seatStr}) · Votes column shows % × 100.`]
    };
    return {
      region: div.voiv, no: n, name: `${div.cname} (${div.dSeats})`,
      winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct
    };
  });

  const regionStats = {};
  for (const [voiv, va] of Object.entries(byVoiv)) {
    const cands = Object.keys(partyMeta).map(code => ({
      code, seats: va.pSeats[code] || 0, pct: r2((va.pWtPct[code] || 0) / va.seats)
    })).sort((a, b) => b.pct - a.pct);
    const mix = cands.filter(c => c.seats > 0).sort((a, b) => b.seats - a.seats || b.pct - a.pct).map(c => ({ code: c.code, seats: c.seats }));
    regionStats[voiv] = {
      seats: va.seats, winner: cands[0].code, mix, marginPct: r2(cands[0].pct - cands[1].pct),
      candidates: cands.map(c => ({ code: c.code, name: `${partyMeta[c.code].short}${c.seats ? ' · ' + c.seats + ' ที่นั่ง' : ''}`, pct: c.pct }))
    };
  }

  const plData = {
    code: 'pl', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาผู้แทนราษฎร (Sejm) โปแลนด์ 2023', titleEn: '2023 Polish Parliamentary Election (Sejm)',
    dateTh: '15 ตุลาคม 2023', dateEn: 'October 15, 2023',
    systemTh: 'สัดส่วนบัญชีเปิด (D’Hondt) · 41 เขตเลือกตั้ง (ใน 16 จังหวัด) · 460 ที่นั่ง (เกณฑ์ข้างมาก 231)',
    systemEn: 'Open-list PR (D’Hondt) · 41 constituencies (across 16 voivodeships) · 460 seats (231 for majority)',
    noteTh: 'พรรค PiS ได้ที่นั่งมากสุด 194 แต่เสียเสียงข้างมาก ขณะที่พันธมิตรฝ่ายค้านโปร-อียู 3 กลุ่ม (KO 157 + Third Way 65 + The Left 26 = 248 ที่นั่ง) รวมเสียงจัดตั้งรัฐบาล โดนัลด์ ทุสก์ ด้วยยอดผู้มาใช้สิทธิสูงสุดเป็นประวัติการณ์ 74.38%',
    noteEn: 'PiS remained largest (194 seats) but lost its majority as the pro-EU opposition (KO 157 + Third Way 65 + The Left 26 = 248 seats) formed Donald Tusk’s coalition on record 74.38% turnout.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Polish_parliamentary_election',
    sourceLabelTh: 'กกต. โปแลนด์ (PKW) / วิกิพีเดีย', sourceLabelEn: 'National Electoral Commission (PKW) / Wikipedia',
    mapCredit: 'geoBoundaries ADM1 (16 Voivodeships)',
    totalSeats: 460, majority: 231, totalVotes: 21596674, turnout: 74.38,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Voivodeships', distUnitEn: 'constituencies',
    partyMeta,
    standings: [
      { code: 'PIS', seats: 194, votes: 7640854, pct: 35.38 },
      { code: 'KO', seats: 157, votes: 6629402, pct: 30.70 },
      { code: 'TD', seats: 65, votes: 3110670, pct: 14.40 },
      { code: 'NL', seats: 26, votes: 1859018, pct: 8.61 },
      { code: 'KONF', seats: 18, votes: 1547364, pct: 7.17 }
    ],
    regionStats, districts
  };
  console.log(`PL-2023: ${districts.length}/41 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · 460 seats · ${Object.keys(regionStats).length}/16 voivodeships`);
  writeCountry('pl', '2023', plData, {
    src: 'https://en.wikipedia.org/wiki/2023_Polish_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้ง Sejm 41 เขต โปแลนด์ 2023 (PKW / วิกิพีเดีย)', srcEn: 'Sejm results across 41 constituencies (PKW / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties: PL_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภา Sejm โปแลนด์ 2023 (16 จังหวัด · 41 เขต · 460 ที่นั่ง)', 'คะแนนพรรครายเขต Sejm โปแลนด์ 2023 (41 เขต)');
}

/* 3) BULGARIA (bg-2026) — 31 Official CIK MIR Constituencies across 28 Oblasts · 240 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/bg-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['bg-2026'];
  const MIR_META = {
    '01':['Blagoevgrad','01 · Blagoevgrad'], '02':['Burgas','02 · Burgas'], '03':['Varna','03 · Varna'],
    '04':['Veliko Tarnovo','04 · Veliko Tarnovo'], '05':['Vidin','05 · Vidin'], '06':['Vratsa','06 · Vratsa'],
    '07':['Gabrovo','07 · Gabrovo'], '08':['Dobrich','08 · Dobrich'], '09':['Kardzhali','09 · Kardzhali'],
    '10':['Kyustendil','10 · Kyustendil'], '11':['Lovech','11 · Lovech'], '12':['Montana','12 · Montana'],
    '13':['Pazardzhik','13 · Pazardzhik'], '14':['Pernik','14 · Pernik'], '15':['Pleven','15 · Pleven'],
    '16':['Plovdiv','16 · Plovdiv City'], '17':['Plovdiv','17 · Plovdiv Province'], '18':['Razgrad','18 · Razgrad'],
    '19':['Ruse','19 · Ruse'], '20':['Silistra','20 · Silistra'], '21':['Sliven','21 · Sliven'],
    '22':['Smolyan','22 · Smolyan'], '23':['Sofia City','23 · Sofia City (East/South)'], '24':['Sofia City','24 · Sofia City (Center/North)'],
    '25':['Sofia City','25 · Sofia City (West)'], '26':['Sofia','26 · Sofia Province'], '27':['Stara Zagora','27 · Stara Zagora'],
    '28':['Targovishte','28 · Targovishte'], '29':['Haskovo','29 · Haskovo'], '30':['Shumen','30 · Shumen'], '31':['Yambol','31 · Yambol']
  };
  const mapBGParty = txt => {
    if (/ПРОГРЕСИВНА БЪЛГАРИЯ/i.test(txt)) return 'PB';
    if (/ГЕРБ-СДС/i.test(txt)) return 'GERB';
    if (/ПРОДЪЛЖАВАМЕ ПРОМЯНАТА/i.test(txt)) return 'PPDB';
    if (/Движение за права и свободи/i.test(txt)) return 'DPS';
    if (/ВЪЗРАЖДАНЕ/i.test(txt)) return 'REV';
    if (/ПП МЕЧ/i.test(txt)) return 'MECH';
    if (/БСП/i.test(txt)) return 'BSP';
    if (/ВЕЛИЧИЕ/i.test(txt)) return 'VEL';
    return 'OTH';
  };
  const BG_FULL = {
    PB: 'Progressive Bulgaria (PB)', GERB: 'GERB–SDS', PPDB: 'PP–DB', DPS: 'DPS',
    REV: 'Revival (Vazrazhdane)', MECH: 'MECh', BSP: 'BSP – United Left', VEL: 'Velichie', OTH: 'Others'
  };
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : k, color: v.color };

  const mirs = JSON.parse(fs.readFileSync(BG_MIRS, 'utf8'));
  const no = {}, candD = {};
  let sumSeats = 0;
  data.districts = Object.keys(MIR_META).sort().map(mid => {
    const [obl, label] = MIR_META[mid];
    const n = no[obl] = (no[obl] || 0) + 1;
    const html = mirs[mid];
    const vMap = {}, sMap = {};
    for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => c[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
      if (cells.length >= 4 && /^\d+$/.test(cells[0])) {
        const pName = cells[1].replace(/\s*разпределение на предпочитанията\s*$/i, '').trim();
        const code = mapBGParty(pName);
        const v = parseNum(cells[2]), s = cells[4] ? parseNum(cells[4]) : 0;
        vMap[code] = (vMap[code] || 0) + v;
        sMap[code] = (sMap[code] || 0) + s;
      }
    }
    const valid = Object.values(vMap).reduce((a, b) => a + b, 0);
    const dSeats = Object.values(sMap).reduce((a, b) => a + b, 0);
    sumSeats += dSeats;
    const major = Object.keys(vMap).filter(k => k !== 'OTH' && vMap[k] > 0).map(code => ({
      code, name: BG_FULL[code], v: vMap[code], s: sMap[code] || 0
    })).sort((a, b) => b.v - a.v);
    const allC = [...major, ...(vMap.OTH > 0 ? [{ code: 'OTH', name: 'Others', v: vMap.OTH, s: sMap.OTH || 0 }] : [])];
    const w = major[0], ru = major[1];
    const seatStr = major.filter(c => c.s > 0).map(c => `${c.code} ${c.s}`).join(' · ');
    candD[obl + '|' + n] = {
      e: 0, t: 0, v: valid,
      u: `https://results.cik.bg/ns2026/rezultati/${mid}.html`,
      c: allC.map(c => [c.name + (c.s ? ` (${c.s} seat${c.s > 1 ? 's' : ''})` : ''), '', c.code, c.v, 0, 0]),
      n: [`เขตเลือกตั้ง MIR ${mid} ทางการ CIK (${dSeats} ที่นั่ง · ${seatStr})`, `Official CIK constituency MIR ${mid} (${dSeats} seats · ${seatStr}).`]
    };
    return {
      region: obl, no: n, name: `${label} (${dSeats})`,
      winner: w.name, code: w.code, votes: w.v, pct: r1(w.v / valid),
      runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.v / valid), lead: w.v - ru.v
    };
  });
  console.log(`BG-2026: ${data.districts.length}/31 MIRs · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats}/240 seats`);
  if (data.districts.length !== 31 || sumSeats !== 240) process.exit(1);
  data.distUnitEn = 'constituencies (MIR)';
  writeCountry('bg', '2026', data, {
    src: 'https://results.cik.bg/ns2026/', page: 'https://results.cik.bg/',
    srcTh: 'ผลเลือกตั้ง 31 เขต MIR ทางการ CIK บัลแกเรีย 2026', srcEn: 'official CIK results across 31 MIR constituencies',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาบัลแกเรีย 2026 (28 จังหวัด · 31 เขต MIR · 240 ที่นั่ง)', 'คะแนนพรรครายเขต MIR บัลแกเรีย 2026 (31 เขต)');
}

/* 4) DENMARK (dk-2026) — 10 Storkredse across 5 Regions · 179 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/dk-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['dk-2026'];
  const dkText = fs.readFileSync(DK_WIKI, 'utf8');
  const stIdx = dkText.indexOf('=== Resultater efter storkredse ===');
  const stBlock = dkText.slice(stIdx, dkText.indexOf('\n}}', stIdx));
  const DK_CODES = ['A', 'B', 'C', 'F', 'H', 'I', 'M', 'O', 'V', 'AE', 'OE', 'AA'];
  const DK_FULL = {
    A: 'Social Democrats (A)', B: 'Social Liberals (B)', C: 'Conservatives (C)', F: 'Green Left (SF · F)',
    H: "Citizens' Party (H)", I: 'Liberal Alliance (I)', M: 'Moderates (M)', O: "Danish People's Party (O)",
    V: 'Venstre (V)', AE: 'Denmark Democrats (Æ)', OE: 'Red–Green Alliance (Ø)', AA: 'The Alternative (Å)', OTH: 'Others'
  };
  const DK_STORKREDSE = [
    [1, 'NJ', 'Nordjyllands Storkreds'],
    [2, 'MJ', 'Vestjyllands Storkreds'],
    [3, 'MJ', 'Østjyllands Storkreds'],
    [4, 'SD', 'Sydjyllands Storkreds'],
    [5, 'SD', 'Fyns Storkreds'],
    [6, 'SJ', 'Sjællands Storkreds'],
    [7, 'HO', 'Nordsjællands Storkreds'],
    [8, 'HO', 'Københavns Omegns Storkreds'],
    [9, 'HO', 'Københavns Storkreds'],
    [10, 'HO', 'Bornholms Storkreds']
  ];
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'AE' ? 'Æ' : k === 'OE' ? 'Ø' : k === 'AA' ? 'Å' : k, color: v.color };
  parties.OTH = { s: 'Others', color: '#64748B' };

  const no = {}, candD = {};
  data.districts = DK_STORKREDSE.map(([colIdx, reg, label]) => {
    const n = no[reg] = (no[reg] || 0) + 1;
    const major = [];
    for (let i = 0; i < DK_CODES.length; i++) {
      const code = DK_CODES[i];
      const m = stBlock.match(new RegExp(`\\|parti${i + 1}_${colIdx}\\s*=\\s*([0-9,]+)`));
      const pct = m ? r2(parseFloat(m[1].replace(',', '.'))) : 0;
      if (pct > 0) major.push({ code, name: DK_FULL[code], pct, vScaled: Math.round(pct * 100) });
    }
    const om = stBlock.match(new RegExp(`\\|parti13_${colIdx}\\s*=\\s*([0-9,]+)`));
    const othPct = om ? r2(parseFloat(om[1].replace(',', '.'))) : 0;
    major.sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...(othPct > 0 ? [{ code: 'OTH', name: 'Others', pct: othPct, vScaled: Math.round(othPct * 100) }] : [])];
    const w = major[0], ru = major[1];
    candD[reg + '|' + n] = {
      e: 0, t: 0, v: 10000,
      u: 'https://da.wikipedia.org/wiki/Resultater_af_folketingsvalget_2026#Resultater_efter_storkredse',
      c: allC.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งใหญ่ (${label}) ระบบสัดส่วน Folketing · คอลัมน์คะแนนแสดงสัดส่วน % × 100 (ข้อมูล Danmarks Statistik)`, `Multi-member Folketing constituency (${label}) · Votes column shows % × 100 (Danmarks Statistik).`]
    };
    return { region: reg, no: n, name: label, winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct };
  });
  console.log(`DK-2026: ${data.districts.length}/10 storkredse · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  data.distUnitEn = 'constituencies (storkredse)';
  writeCountry('dk', '2026', data, {
    src: 'https://da.wikipedia.org/wiki/Resultater_af_folketingsvalget_2026', page: 'https://da.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขตใหญ่ (Storkredse) เดนมาร์ก 2026 (Danmarks Statistik)', srcEn: 'storkreds results (Danmarks Statistik / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเดนมาร์ก 2026 (5 ภูมิภาค · 10 เขตใหญ่ · 179 ที่นั่ง)', 'คะแนนพรรครายเขตใหญ่ เดนมาร์ก 2026 (10 เขต)');
}

/* 5) MALTA (mt-2026) — 13 STV Electoral Districts · 67 District Seats (79 Total) */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/mt-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['mt-2026'];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/mt.js'), 'utf8'))(gWin);
  const MT_FULL = { PL: 'Labour Party (PL)', PN: 'Nationalist Party (PN)', OTH: 'Others / Third Parties' };
  const parties = {
    PL: { s: 'PL', color: data.partyMeta.PL.color },
    PN: { s: 'PN', color: data.partyMeta.PN.color },
    OTH: { s: 'Others', color: data.partyMeta.OTH.color }
  };
  const candD = {};
  let sumSeats = 0;
  data.districts = gWin.EWORLD_COUNTRY_GEO.mt.regions.map(r => {
    const rs = data.regionStats[r.id];
    const seatByCode = {};
    for (const m of (rs.mix || [])) seatByCode[m.code] = m.seats;
    sumSeats += rs.seats || 0;
    const major = rs.candidates.filter(c => c.code !== 'OTH').sort((a, b) => b.votes - a.votes);
    const oth = rs.candidates.filter(c => c.code === 'OTH' && c.votes > 0);
    const allC = [...major, ...oth];
    const w = major[0], ru = major[1];
    const seatStr = (rs.mix || []).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: rs.totalVotes,
      u: data.sourceUrl || 'https://en.wikipedia.org/wiki/2026_Maltese_general_election',
      c: allC.map(c => {
        const s = seatByCode[c.code] || 0;
        return [(MT_FULL[c.code] || c.code) + (s ? ` (${s} seat${s > 1 ? 's' : ''})` : ''), '', c.code, c.votes, 0, 0];
      }),
      n: [`เขตเลือกตั้งระบบ STV (${rs.seats} ที่นั่ง · ${seatStr}) · คะแนนโหวตอันดับแรก (1st preference)`, `${rs.seats}-seat PR-STV district (${seatStr}) · 1st-preference votes.`]
    };
    return {
      region: r.id, no: 1, name: `${r.en} (${rs.seats})`,
      winner: MT_FULL[w.code], code: w.code, votes: w.votes, pct: r1(w.votes / rs.totalVotes),
      runner: MT_FULL[ru.code], runnerCode: ru.code, runnerPct: r1(ru.votes / rs.totalVotes), lead: w.votes - ru.votes
    };
  });
  console.log(`MT-2026: ${data.districts.length}/13 districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats} district seats`);
  data.distUnitEn = 'electoral districts';
  writeCountry('mt', '2026', data, {
    src: data.sourceUrl || 'https://en.wikipedia.org/wiki/2026_Maltese_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต มอลตา 2026 (Electoral Commission / วิกิพีเดีย)', srcEn: 'district 1st-preference results (Electoral Commission / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภามอลตา 2026 (13 เขตเลือกตั้ง · 79 ที่นั่ง)', 'คะแนนพรรครายเขต มอลตา 2026 (13 เขต)');
}

/* 6) AUSTRIA (at-2024) — 9 State Constituencies · 148 State Seats (+35 Federal = 183) */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/at-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['at-2024'];
  const AT_STATE_ID = {
    'Burgenland': 'B', 'Carinthia': 'K', 'Lower Austria': 'N', 'Upper Austria': 'O',
    'Salzburg': 'S', 'Styria': 'ST', 'Tyrol': 'T', 'Vorarlberg': 'V', 'Vienna': 'W'
  };
  const AT_COLS = ['FPO', 'OVP', 'SPO', 'NEOS', 'GRN'];
  const AT_FULL = {
    FPO: 'Freedom Party (FPÖ)', OVP: "People's Party (ÖVP)", SPO: 'Social Democrats (SPÖ)',
    NEOS: 'NEOS', GRN: 'The Greens (Grüne)', OTH: 'Others'
  };
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'FPO' ? 'FPÖ' : k === 'OVP' ? 'ÖVP' : k === 'SPO' ? 'SPÖ' : k, color: v.color };
  parties.OTH = { s: 'Others', color: '#64748B' };

  const wiki = b6.at.text, aIdx = wiki.indexOf('=== Results by state ===');
  const aTbl = wiki.slice(wiki.indexOf('{|', aIdx), wiki.indexOf('\n|}', aIdx));
  const candD = {}, rawDivs = [];
  let sumStateSeats = 0;

  for (const row of aTbl.split(/\n\|-/)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 14) continue;
    const nm = cleanCell(ls[0].slice(1));
    const rid = AT_STATE_ID[nm];
    if (!rid) continue;
    const major = [];
    let dSeats = 0;
    for (let i = 0; i < AT_COLS.length; i++) {
      const code = AT_COLS[i];
      const pct = parseFloatSafe(cleanCell(ls[1 + i * 2].slice(1)));
      const seats = parseNum(cleanCell(ls[2 + i * 2].slice(1)));
      dSeats += seats;
      if (pct > 0 || seats > 0) major.push({ code, name: AT_FULL[code], pct, seats, vScaled: Math.round(pct * 100) });
    }
    const othPct = parseFloatSafe(cleanCell(ls[11].slice(1)));
    const turnout = parseFloatSafe(cleanCell(ls[13].slice(1)));
    major.sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...(othPct > 0 ? [{ code: 'OTH', name: 'Others', pct: othPct, seats: 0, vScaled: Math.round(othPct * 100) }] : [])];
    sumStateSeats += dSeats;
    if (data.regionStats[rid]) {
      data.regionStats[rid].seats = dSeats;
      data.regionStats[rid].mix = major.filter(c => c.seats > 0).sort((a, b) => b.seats - a.seats || b.pct - a.pct).map(c => ({ code: c.code, seats: c.seats }));
    }
    rawDivs.push({ rid, nm, dSeats, turnout, major, allC });
  }
  data.districts = rawDivs.map(div => {
    const w = div.major[0], ru = div.major[1];
    const seatStr = div.major.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ');
    candD[div.rid + '|1'] = {
      e: 0, t: div.turnout, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2024_Austrian_legislative_election#Results_by_state',
      c: div.allC.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งระดับรัฐ (${div.dSeats} ที่นั่งระดับรัฐ · ${seatStr} · อีก 35 ที่นั่งจัดสรรระดับประเทศ) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `State PR constituency (${div.dSeats} state-tier seats · ${seatStr}; 35 more allocated federally) · Votes column shows % × 100.`]
    };
    return { region: div.rid, no: 1, name: `${div.nm} (${div.dSeats})`, winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct };
  });
  console.log(`AT-2024: ${data.districts.length}/9 states · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumStateSeats}/148 state seats`);
  if (data.districts.length !== 9 || sumStateSeats !== 148) process.exit(1);
  data.distUnitEn = 'state constituencies';
  writeCountry('at', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Austrian_legislative_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายรัฐ ออสเตรีย 2024 (BMI / วิกิพีเดีย)', srcEn: 'state results (BMI Austria / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาออสเตรีย 2024 (9 รัฐ · 183 ที่นั่ง)', 'คะแนนพรรครายรัฐ ออสเตรีย 2024 (9 รัฐ)');
}

/* 7) CZECHIA (cz-2025) — 14 Regional Constituencies · 200 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/cz-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['cz-2025'];
  const CZ_REG = {
    'Prague': 'PR', 'Central Bohemia': 'ST', 'South Bohemia': 'JC', 'Plzeň': 'PL', 'Karlovy Vary': 'KA',
    'Ústí nad Labem': 'US', 'Liberec': 'LI', 'Hradec Králové': 'HK', 'Pardubice': 'PA', 'Vysočina': 'VY',
    'South Moravia': 'JM', 'Olomouc': 'OL', 'Zlín': 'ZL', 'Moravia-Silesia': 'MS'
  };
  const CZ_COLS = ['ANO', 'SPOLU', 'STAN', 'PIR', 'SPD', 'AUTO', 'STAC'];
  const CZ_FULL = {
    ANO: 'ANO 2011', SPOLU: 'SPOLU (ODS–KDU–TOP 09)', STAN: 'Mayors & Independents (STAN)',
    PIR: 'Czech Pirate Party', SPD: 'Freedom & Direct Democracy (SPD)', AUTO: 'Motorists (AUTO)',
    STAC: 'Stačilo!', OTH: 'Others'
  };
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k, color: v.color };
  parties.STAC = { s: 'Stačilo!', color: '#991B1B' };
  parties.OTH = { s: 'Others', color: '#64748B' };

  const wiki = b6.cz.text, cIdx = wiki.indexOf('=== Results by region ===');
  const cTbl = wiki.slice(wiki.indexOf('{|', cIdx), wiki.indexOf('\n|}', cIdx));
  const candD = {}, rawDivs = [];

  for (const row of cTbl.split(/\n\|-/).slice(3)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 10) continue;
    const nm = cleanCell(ls[0].slice(1)), rid = CZ_REG[nm];
    if (!rid) continue;
    const major = [];
    for (let i = 0; i < CZ_COLS.length; i++) {
      const code = CZ_COLS[i], pct = parseFloatSafe(cleanCell(ls[1 + i].slice(1)));
      if (pct > 0) major.push({ code, name: CZ_FULL[code], pct, vScaled: Math.round(pct * 100) });
    }
    const othPct = parseFloatSafe(cleanCell(ls[8].slice(1)));
    const turnout = parseFloatSafe(cleanCell(ls[9].slice(1)));
    major.sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...(othPct > 0 ? [{ code: 'OTH', name: 'Others', pct: othPct, vScaled: Math.round(othPct * 100) }] : [])];
    rawDivs.push({ rid, nm, turnout, major, allC });
  }
  data.districts = rawDivs.map(div => {
    const topMeta = div.major.filter(c => data.partyMeta[c.code]);
    const w = topMeta[0], ru = topMeta[1];
    candD[div.rid + '|1'] = {
      e: 0, t: div.turnout, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2025_Czech_parliamentary_election#Results_by_region',
      c: div.allC.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งระดับแคว้น (${div.nm}) ระบบสัดส่วนบัญชีเปิด · คอลัมน์คะแนนแสดงสัดส่วน % × 100 (รวมพรรคไม่ผ่านเกณฑ์ 5%)`, `Regional open-list PR constituency (${div.nm}) · Votes column shows % × 100 (including lists below 5% threshold).`]
    };
    return { region: div.rid, no: 1, name: div.nm, winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct };
  });
  console.log(`CZ-2025: ${data.districts.length}/14 regions · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (data.districts.length !== 14) process.exit(1);
  data.distUnitEn = 'regional constituencies';
  writeCountry('cz', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Czech_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายแคว้น เช็กเกีย 2025 (ČSÚ / วิกิพีเดีย)', srcEn: 'regional results (ČSÚ / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเช็กเกีย 2025 (14 แคว้น · 200 ที่นั่ง)', 'คะแนนพรรครายแคว้น เช็กเกีย 2025 (14 แคว้น)');
}

/* 8, 9, 10) BELGIUM (be-2024 · 11), SWITZERLAND (ch-2023 · 26), CYPRUS (cy-2026 · 6) — 1-to-1 PR Constituencies */
function buildFromRegionStatsPR(cc, yr, distUnitEn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) {
    const shortLab = (v.en || k).replace(/\s*\([^)]*\)\s*$/, '');
    parties[k] = { s: k === 'OTH' ? 'Others' : (k.length <= 5 ? k : shortLab), color: v.color };
  }
  const candD = {};
  let sumSeats = 0;
  data.districts = gWin.EWORLD_COUNTRY_GEO[cc].regions.map(r => {
    const rs = data.regionStats[r.id];
    const seatByCode = {};
    for (const m of (rs.mix || [])) seatByCode[m.code] = m.seats;
    sumSeats += rs.seats || 0;
    const rows = (rs.candidates || []).filter(c => c.pct > 0 || (seatByCode[c.code] || 0) > 0).map(c => ({
      code: c.code, name: (data.partyMeta[c.code]?.en || c.code), pct: c.pct,
      seats: seatByCode[c.code] || 0, vScaled: Math.round((c.pct || 0) * 100), isOth: c.code === 'OTH'
    }));
    const major = rows.filter(c => !c.isOth).sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...rows.filter(c => c.isOth)].filter(c => c.vScaled > 0);
    const w = major[0] || allC[0];
    const ru = major[1] || allC[1] || null;
    const seatStr = (rs.mix || []).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: 10000,
      u: data.sourceUrl,
      c: allC.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [
        `เขตเลือกตั้งสัดส่วน (${rs.seats} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`,
        `PR constituency (${rs.seats} seats · ${seatStr}) · Votes column shows % × 100.`
      ]
    };
    return {
      region: r.id, no: 1, name: `${r.en} (${rs.seats})`,
      winner: w.name, code: w.code, pct: w.pct,
      ...(ru ? { runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct } : {})
    };
  });
  console.log(`${cc.toUpperCase()}-${yr}: ${data.districts.length} districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats} seats`);
  data.distUnitEn = distUnitEn;
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh, srcEn, validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, headerTh, candHeaderTh);
}

buildFromRegionStatsPR('be', '2024', 'constituencies',
  'ผลเลือกตั้งรายเขต เบลเยียม 2024 (IBZ / วิกิพีเดีย)', 'constituency results (IBZ Belgium / Wikipedia)',
  'ผลเลือกตั้งสภาเบลเยียม 2024 (11 เขต · 150 ที่นั่ง)', 'คะแนนพรรครายเขต เบลเยียม 2024 (11 เขต)');

buildFromRegionStatsPR('ch', '2023', 'cantonal constituencies',
  'ผลเลือกตั้งรายแคนตอน สวิตเซอร์แลนด์ 2023 (FSO / วิกิพีเดีย)', 'canton results (FSO Switzerland / Wikipedia)',
  'ผลเลือกตั้งสภาสวิตเซอร์แลนด์ 2023 (26 แคนตอน · 200 ที่นั่ง)', 'คะแนนพรรครายแคนตอน สวิตเซอร์แลนด์ 2023 (26 แคนตอน)');

buildFromRegionStatsPR('cy', '2026', 'districts',
  'ผลเลือกตั้งรายเขต ไซปรัส 2026 (กระทรวงมหาดไทยไซปรัส / วิกิพีเดีย)', 'district results (Cyprus Interior Ministry / Wikipedia)',
  'ผลเลือกตั้งสภาไซปรัส 2026 (6 เขต · 56 ที่นั่ง)', 'คะแนนพรรครายเขต ไซปรัส 2026 (6 เขต)');
