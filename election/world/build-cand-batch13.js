/* election/world/build-cand-batch13.js — ปิดจ็อบระบบรัฐสภาที่เหลือทั้งหมด 25 ประเทศ (ครบ 100% รัฐสภาทั่วโลก!):
   - เฉพาะทางรายเขต/ส.ส.: mu-2024 (21 เขต · 66 ส.ส.), kn-2022 (11 เขต · 11 ส.ส.), do-2024 (32 วุฒิสภา), et-2021 (10 แคว้นคะแนนจริง)
   - รายจังหวัด/แคว้น/ระดับชาติ (21 ประเทศ): np, cd, pg, rs, ls, ug, dj, bs, kh, sn, kg, bi, tg, gq, fj, tl, tj, td, ga, uz, tm
   ใช้: node build-cand-batch13.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch13.js <dir>'); process.exit(1); }

const b3 = JSON.parse(fs.readFileSync(path.join(dir, 'b3-wiki.json'), 'utf8'));
const OLD = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch';

const cleanCell = s => {
  let t = String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<ref[^>]*\/>/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/\{\{Abbrev party name with color\|([^|}]+)[^}]*\}\}/gi, '$1')
    .replace(/\{\{[^}]+\}\}/g, '')
    .trim();
  const bar = t.indexOf('|');
  if (bar >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort)/i.test(t.slice(0, bar).trim())) {
    t = t.slice(bar + 1);
  }
  return t.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/<[^>]+>/g, '').replace(/'''?/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
};
const normMix = mix => Array.isArray(mix) ? mix : Object.entries(mix || {}).map(([code, seats]) => ({ code, seats }));
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch13.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) MAURITIUS (mu-2024) — 21 Constituencies across 10 Districts · 66 Named MPs (62 Elected + 4 Best Losers) */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/mu-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['mu-2024'];
  const CONST_TO_DIST = {
    1:'PL',2:'PL',3:'PL',4:'PL', 5:'PA', 6:'RR',7:'RR', 8:'MO', 9:'FL',10:'FL',
    11:'GP',12:'GP', 13:'SA', 14:'BR', 15:'PW',16:'PW',17:'PW',18:'PW',19:'PW',20:'PW', 21:'RO'
  };
  const MU_PARTIES = {
    PTR: { s: 'Labour (ADC)', color: '#DC2626' }, MMM: { s: 'MMM (ADC)', color: '#9333EA' },
    ND:  { s: 'ND (ADC)', color: '#EA580C' }, REA: { s: 'ReA (ADC)', color: '#16A34A' },
    OPR: { s: 'OPR', color: '#2563EB' }, PMSD: { s: 'PMSD (AL)', color: '#0EA5E9' },
    MSM: { s: 'MSM (AL)', color: '#F97316' }, MIR: { s: 'MIR (AL)', color: '#7C3AED' },
    LEP: { s: 'Alliance Lib.', color: '#0D9488' }
  };
  const mapMUParty = raw => {
    if (/Labour Party/i.test(raw)) return { code: 'ADC', key: 'PTR' };
    if (/Mauritian Militant Movement/i.test(raw)) return { code: 'ADC', key: 'MMM' };
    if (/Nouveaux Démocrates/i.test(raw)) return { code: 'ADC', key: 'ND' };
    if (/Rezistans/i.test(raw)) return { code: 'ADC', key: 'REA' };
    if (/Rodrigues People's Organisation|OPR/i.test(raw)) return { code: 'OPR', key: 'OPR' };
    if (/Parti Mauricien Social/i.test(raw)) return { code: 'AL', key: 'PMSD' };
    if (/Militant Socialist Movement/i.test(raw)) return { code: 'AL', key: 'MSM' };
    if (/Muvman Liberater/i.test(raw)) return { code: 'AL', key: 'MIR' };
    return { code: 'LEP', key: 'LEP' };
  };

  const mu = b3.mu.text, start = mu.indexOf('===By constituency===');
  const tbl = mu.slice(mu.indexOf('{|', start), mu.indexOf('\n|}', start));
  const divs = [];
  let cur = null;
  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 3) continue;
    let off = 0;
    if (ls.length >= 5) {
      const cNum = +cleanCell(ls[0].slice(1));
      const cname = cleanCell(ls[1].slice(1));
      if (cNum >= 1 && cNum <= 21) {
        cur = { cNum, dist: CONST_TO_DIST[cNum], name: `${cNum} · ${cname}`, mps: [] };
        divs.push(cur);
        off = 2;
      }
    }
    if (!cur) continue;
    const mp = cleanCell(ls[off].slice(1));
    const pt = mapMUParty(cleanCell(ls[off + 1].slice(1)));
    const notes = cleanCell((ls[off + 2] || '').slice(1));
    if (mp) cur.mps.push({ name: mp, code: pt.code, key: pt.key, inc: /Reelected/i.test(notes) ? 1 : 0, bl: /Best Loser/i.test(notes) });
  }
  const totMPs = divs.reduce((s, d) => s + d.mps.length, 0);
  if (divs.length !== 21 || totMPs !== 66) throw new Error(`MU check failed: ${divs.length} consts, ${totMPs} MPs`);

  const no = {}, candD = {};
  data.districts = divs.map(div => {
    const n = no[div.dist] = (no[div.dist] || 0) + 1;
    const w = div.mps[0];
    const directCnt = div.mps.filter(m => !m.bl).length;
    const blCnt = div.mps.filter(m => m.bl).length;
    candD[div.dist + '|' + n] = {
      e: 0, t: 0, v: div.mps.length * 100,
      u: 'https://en.wikipedia.org/wiki/2024_Mauritian_general_election#By_constituency',
      c: div.mps.map(m => [m.name + (m.bl ? ' [Best Loser]' : ''), '', m.key, 100, 0, m.inc]),
      n: [
        `เขตเลือกตั้งหลายเบอร์ระบบ Block Vote (${directCnt} ส.ส. เขต${blCnt ? ` + ${blCnt} Best Loser` : ''}) · แสดงรายชื่อ ส.ส. ที่ได้รับเลือกทุกคนในเขต (น้ำหนักเท่ากันคนละ 1 ที่นั่ง)`,
        `${directCnt}-seat Block Vote constituency${blCnt ? ` (+${blCnt} Best Loser seat${blCnt > 1 ? 's' : ''})` : ''} · Lists all elected MPs (equal weight = 1 seat each).`
      ]
    };
    return {
      region: div.dist, no: n, name: `${div.name} (${div.mps.length})`,
      winner: `${w.name} +${div.mps.length - 1} MPs`, code: w.code
    };
  });
  console.log(`MU-2024: ${data.districts.length}/21 constituencies · ${totMPs}/66 named MPs`);
  data.distUnitEn = 'constituencies';
  writeCountry('mu', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Mauritian_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'รายชื่อ ส.ส. 21 เขต มอริเชียส 2024 (OEC / วิกิพีเดีย)', srcEn: 'elected MPs across 21 constituencies (OEC Mauritius / Wikipedia)',
    validTh: 'ฐานที่นั่ง ส.ส. (×100)', validEn: 'Elected MPs basis (×100)',
    parties: MU_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภามอริเชียส 2024 (10 เขต · 21 เขตเลือกตั้ง · 66 ส.ส.)', 'รายชื่อ ส.ส. รายเขต มอริเชียส 2024 (21 เขต · 66 ส.ส.)');
}

/* 2) SAINT KITTS & NEVIS (kn-2022) — 11 FPTP Constituencies · 11 Named MPs */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/kn-2022.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['kn-2022'];
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k, color: v.color };
  const KN_CONSTS = [
    ['SK123', 'St Christopher #1 (East Basseterre)', 'Geoffrey Hanley', 'SKNLP'],
    ['SK123', 'St Christopher #2 (Central Basseterre)', 'Marsha Henderson', 'SKNLP'],
    ['SK123', 'St Christopher #3 (West Basseterre)', 'Konris Maynard', 'SKNLP'],
    ['SK4',   'St Christopher #4 (Challengers–Old Road)', 'Samal Duggins', 'SKNLP'],
    ['SK5',   'St Christopher #5 (Sandy Point)', 'Shawn Richards', 'PAM'],
    ['SK6',   'St Christopher #6 (Capisterre)', 'Denzil Douglas', 'SKNLP'],
    ['SK7',   'St Christopher #7 (Belle Vue–Ottleys)', 'Timothy Harris', 'PLP'],
    ['SK8',   'St Christopher #8 (St Peter–Cayon)', 'Terrance Drew', 'SKNLP'],
    ['NV9',   'Nevis #9 (Charlestown–Figtree)', 'Mark Brantley', 'CCM'],
    ['NV10',  'Nevis #10 (Gingerland)', 'Eric Evelyn', 'CCM'],
    ['NV11',  'Nevis #11 (Windward–Lowland)', 'Alexis Jeffers', 'CCM']
  ];
  const no = {}, candD = {};
  data.districts = KN_CONSTS.map(([reg, name, mp, code]) => {
    const n = no[reg] = (no[reg] || 0) + 1;
    candD[reg + '|' + n] = {
      e: 0, t: 0, v: 100,
      u: 'https://en.wikipedia.org/wiki/2022_Saint_Kitts_and_Nevis_general_election#Elected_MPs',
      c: [[mp, '', code, 100, 0, 0]],
      n: [`เขตเลือกตั้งเดี่ยวระบบ FPTP · ส.ส. ผู้ได้รับเลือก: ${mp} (${code})`, `Single-member FPTP constituency · Elected MP: ${mp} (${code}).`]
    };
    return { region: reg, no: n, name, winner: mp, code };
  });
  console.log(`KN-2022: ${data.districts.length}/11 constituencies · 11 named MPs`);
  data.distUnitEn = 'constituencies';
  writeCountry('kn', '2022', data, {
    src: 'https://en.wikipedia.org/wiki/2022_Saint_Kitts_and_Nevis_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'รายชื่อ ส.ส. 11 เขต เซนต์คิตส์และเนวิส 2022 (วิกิพีเดีย)', srcEn: 'elected MPs across 11 constituencies (Wikipedia)',
    validTh: 'ที่นั่งผู้ชนะ (×100)', validEn: 'Winning seat (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเซนต์คิตส์และเนวิส 2022 (11 เขต · 11 ส.ส.)', 'รายชื่อ ส.ส. รายเขต เซนต์คิตส์ฯ 2022 (11 เขต)');
}

/* 3) DOMINICAN REPUBLIC (do-2024) — 32 Provincial Senate Races · 32 Named Senators */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/do-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['do-2024'];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/do.js'), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : k, color: v.color };
  const candD = {};
  data.districts = gWin.EWORLD_COUNTRY_GEO.do.regions.map(r => {
    const rs = data.regionStats[r.id];
    const w = rs.candidates[0], ru = rs.candidates[1];
    const wName = w.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: 10000, u: data.sourceUrl,
      c: [
        [w.name, '', w.code, Math.round(w.pct * 100), 0, 0],
        ...(ru && ru.pct > 0 ? [['Other Senate candidates', '', ru.code, Math.round(ru.pct * 100), 0, 0]] : [])
      ],
      n: [`เลือกตั้งวุฒิสมาชิกประจำจังหวัด ${r.en} (1 ที่นั่งระบบ FPTP) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `Provincial Senate seat for ${r.en} (1 seat FPTP) · Votes column shows % × 100.`]
    };
    return {
      region: r.id, no: 1, name: `${r.en} (Senate)`,
      winner: wName, code: w.code, pct: w.pct,
      ...(ru && ru.pct > 0 ? { runner: 'Other candidates', runnerCode: ru.code, runnerPct: ru.pct } : {})
    };
  });
  console.log(`DO-2024: ${data.districts.length}/32 provincial Senate seats · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} rows`);
  data.distUnitEn = 'Senate provinces';
  writeCountry('do', '2024', data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งวุฒิสภา 32 จังหวัด สาธารณรัฐโดมินิกัน 2024 (JCE / วิกิพีเดีย)', srcEn: 'Senate results across 32 provinces (JCE / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งวุฒิสภาสาธารณรัฐโดมินิกัน 2024 (32 จังหวัด · 32 ที่นั่ง)', 'คะแนนวุฒิสภารายจังหวัด โดมินิกัน 2024 (32 จังหวัด)');
}

/* 4) ETHIOPIA (et-2021) — 10 Polled Regions (Tigray postponed) · Exact NEBE Votes */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/et-2021.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['et-2021'];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/et.js'), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : k, color: v.color };
  const candD = {}, districts = [];
  for (const r of gWin.EWORLD_COUNTRY_GEO.et.regions) {
    const rs = data.regionStats[r.id];
    const rows = (rs?.candidates || []).filter(c => c.votes > 0);
    if (!rows.length) continue; // skip Tigray (no polling held)
    const seatByCode = {};
    for (const m of normMix(rs.mix)) seatByCode[m.code] = m.seats;
    const major = rows.filter(c => c.code !== 'OTH').sort((a, b) => b.votes - a.votes);
    const allC = [...major, ...rows.filter(c => c.code === 'OTH')];
    const valid = rs.totalVotes || allC.reduce((a, b) => a + b.votes, 0);
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    const seatStr = normMix(rs.mix).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map(c => [(data.partyMeta[c.code]?.en || c.code) + (seatByCode[c.code] ? ` (${seatByCode[c.code]} seat${seatByCode[c.code] > 1 ? 's' : ''})` : ''), '', c.code, c.votes, 0, 0]),
      n: [`รวมผลคะแนนระดับภูมิภาค ${r.en} (${rs.seats} ที่นั่ง · ${seatStr})`, `Regional aggregate in ${r.en} (${rs.seats} seats · ${seatStr}).`]
    };
    districts.push({
      region: r.id, no: 1, name: `${r.en} (${rs.seats})`,
      winner: data.partyMeta[w.code]?.en || w.code, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      ...(ru ? { runner: data.partyMeta[ru.code]?.en || ru.code, runnerCode: ru.code, runnerPct: r1(ru.votes / valid), lead: w.votes - ru.votes } : {})
    });
  }
  data.districts = districts;
  data.distUnitEn = 'polled regions';
  console.log(`ET-2021: ${districts.length}/10 polled regions (Tigray excluded) · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} rows`);
  writeCountry('et', '2021', data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายภูมิภาค เอธิโอเปีย 2021 (NEBE / วิกิพีเดีย)', srcEn: 'regional results (NEBE Ethiopia / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเอธิโอเปีย 2021 (10/11 ภูมิภาค · 547 ที่นั่ง)', 'คะแนนพรรครายภูมิภาค เอธิโอเปีย 2021 (10 ภูมิภาค)');
}

/* 5) NEPAL (np-2026) — 165 FPTP Constituencies across 7 Provinces · 165 Named MPs + Major Challengers */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/np-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['np-2026'];
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k, color: v.color };

  const np = b3.np.text;
  const provMap = { Koshi: 'KOS', Madhesh: 'MAD', Bagmati: 'BAG', Gandaki: 'GAN', Lumbini: 'LUM', Karnali: 'KAR', Sudurpashchim: 'SUD' };
  const c2p = {}, c2rivals = {};
  const candSec = np.slice(np.indexOf('===Candidates by province==='), np.indexOf('===2022'));
  const pParts = candSec.split(/====\s*([A-Za-z]+)\s+Province\s*====/);
  const colCodes = ['NC', 'UML', 'NCP', 'RSP', 'RPP', 'PSPN', 'SSP'];
  for (let i = 1; i < pParts.length; i += 2) {
    const pcode = provMap[pParts[i].trim()];
    const body = pParts[i + 1];
    for (const row of body.split(/\n\|-/).slice(2)) {
      const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
      if (ls.length < 2) continue;
      const raw0 = ls[0].slice(1);
      const linkT = (raw0.match(/\[\[([^\]|]+)/) || [])[1];
      const cname = cleanCell(raw0);
      if (!cname) continue;
      c2p[cname.toLowerCase()] = pcode;
      if (linkT) c2p[linkT.trim().toLowerCase()] = pcode;
      const riv = [];
      for (let j = 1; j <= Math.min(7, ls.length - 1); j++) {
        const nm = cleanCell(ls[j].slice(1));
        if (nm && nm !== '—' && nm !== '-') riv.push(`${nm} (${colCodes[j - 1]})`);
      }
      c2rivals[cname.toLowerCase()] = riv;
      if (linkT) c2rivals[linkT.trim().toLowerCase()] = riv;
    }
  }

  const mapNPParty = raw => {
    if (/Rastriya Swatantra/i.test(raw)) return 'RSP';
    if (/Nepali Congress/i.test(raw)) return 'NC';
    if (/Unified Marxist/i.test(raw)) return 'UML';
    if (/Nepali Communist/i.test(raw)) return 'NCP';
    if (/Shram Sanskriti/i.test(raw)) return 'SSP';
    if (/Rastriya Prajatantra/i.test(raw)) return 'RPP';
    return 'IND';
  };

  const resSec = np.slice(np.indexOf('===Results by constituency ==='), np.indexOf('===Results by province==='));
  const tbl = resSec.slice(resSec.indexOf('{|'), resSec.indexOf('\n|}'));
  const no = {}, candD = {}, districts = [];
  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 3) continue;
    const raw0 = ls[0].slice(1);
    const linkT = (raw0.match(/\[\[([^\]|]+)/) || [])[1];
    const cname = cleanCell(raw0);
    const mp = cleanCell(ls[1].slice(1));
    const code = mapNPParty(ls[2]);
    const lk = linkT ? linkT.trim().toLowerCase() : '';
    const reg = c2p[cname.toLowerCase()] || c2p[lk];
    if (!reg || !mp) throw new Error(`NP missing map for ${cname}`);
    const n = no[reg] = (no[reg] || 0) + 1;
    const rivals = (c2rivals[cname.toLowerCase()] || c2rivals[lk] || []).filter(r => !r.toLowerCase().includes(mp.toLowerCase())).slice(0, 5);
    const rivStr = rivals.length ? ` · คู่แข่งหลัก: ${rivals.join(', ')}` : '';
    const rivEn = rivals.length ? ` · Major rivals: ${rivals.join(', ')}.` : '.';
    candD[reg + '|' + n] = {
      e: 0, t: 0, v: 100,
      u: 'https://en.wikipedia.org/wiki/2026_Nepalese_general_election#Results_by_constituency',
      c: [[mp, '', code, 100, 0, 0]],
      n: [
        `เขตเลือกตั้งเดี่ยวระบบ FPTP · ส.ส. ผู้ได้รับเลือก: ${mp} (${code})${rivStr}`,
        `Single-member FPTP constituency · Elected MP: ${mp} (${code})${rivEn}`
      ]
    };
    districts.push({ region: reg, no: n, name: cname, winner: mp, code });
  }
  if (districts.length !== 165) throw new Error(`NP check failed: ${districts.length}/165`);
  data.districts = districts;
  data.distUnitEn = 'FPTP constituencies';
  console.log(`NP-2026: ${districts.length}/165 FPTP constituencies across 7 provinces · 165 named MPs`);
  writeCountry('np', '2026', data, {
    src: 'https://en.wikipedia.org/wiki/2026_Nepalese_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'รายชื่อ ส.ส. เขต FPTP 165 เขต เนปาล 2026 (ECN / วิกิพีเดีย)', srcEn: 'elected MPs across 165 FPTP constituencies (ECN Nepal / Wikipedia)',
    validTh: 'ที่นั่งผู้ชนะ (×100)', validEn: 'Winning seat (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเนปาล 2026 (7 จังหวัด · 165 เขต FPTP · 275 ที่นั่ง)', 'รายชื่อ ส.ส. เขต FPTP เนปาล 2026 (165 เขต)');
}

/* Generic Builders for remaining 20 parliamentary countries */
function buildFromRegionVotes(cc, yr, unitEn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : k, color: v.color };
  const candD = {}, districts = [];
  for (const r of gWin.EWORLD_COUNTRY_GEO[cc].regions) {
    const rs = data.regionStats[r.id];
    const rows = (rs?.candidates || []).filter(c => c.votes > 0);
    if (!rows.length) continue;
    const seatByCode = {};
    for (const m of normMix(rs.mix)) seatByCode[m.code] = m.seats;
    for (const c of rows) if (c.seats && !seatByCode[c.code]) seatByCode[c.code] = c.seats;
    const major = rows.filter(c => c.code !== 'OTH').sort((a, b) => b.votes - a.votes);
    const allC = [...major, ...rows.filter(c => c.code === 'OTH')];
    const sumV = allC.reduce((a, b) => a + b.votes, 0);
    const valid = Math.max(rs.totalVotes || 0, sumV);
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    const seatStr = normMix(rs.mix).filter(m => m.seats > 0).map(m => `${m.code} ${m.seats}`).join(' · ');
    const sTag = rs.seats ? ` (${rs.seats})` : '';
    const sTh = rs.seats ? ` (${rs.seats} ที่นั่ง${seatStr ? ` · ${seatStr}` : ''})` : '';
    const sEn = rs.seats ? ` (${rs.seats} seats${seatStr ? ` · ${seatStr}` : ''})` : '';
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map(c => {
        const lbl = c.nameEn || data.partyMeta[c.code]?.en || c.code;
        const st = seatByCode[c.code] ? ` (${seatByCode[c.code]} seat${seatByCode[c.code] > 1 ? 's' : ''})` : '';
        return [lbl + st, '', c.code, c.votes, 0, 0];
      }),
      n: [`ผลคะแนนรวมระดับพื้นที่ ${r.en}${sTh}`, `Aggregate vote totals in ${r.en}${sEn}.`]
    };
    districts.push({
      region: r.id, no: 1, name: `${r.en}${sTag}`,
      winner: w.nameEn || data.partyMeta[w.code]?.en || w.code, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      ...(ru ? { runner: ru.nameEn || data.partyMeta[ru.code]?.en || ru.code, runnerCode: ru.code, runnerPct: r1(ru.votes / valid), lead: w.votes - ru.votes } : {})
    });
  }
  data.districts = districts;
  data.distUnitEn = unitEn;
  const nRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`${cc.toUpperCase()}-${yr}: ${districts.length} ${unitEn} · ${nRows} exact-vote rows`);
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh, srcEn, parties, d: candD
  }, headerTh, candHeaderTh);
}

function buildFromRegionPct(cc, yr, unitEn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : k, color: v.color };
  const candD = {}, districts = [];
  for (const r of gWin.EWORLD_COUNTRY_GEO[cc].regions) {
    const rs = data.regionStats[r.id];
    const rows = (rs?.candidates || []).filter(c => c.pct > 0);
    if (!rows.length) continue;
    const seatByCode = {};
    for (const m of normMix(rs.mix)) seatByCode[m.code] = m.seats;
    for (const c of rows) if (c.seats && !seatByCode[c.code]) seatByCode[c.code] = c.seats;
    const major = rows.filter(c => c.code !== 'OTH').sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...rows.filter(c => c.code === 'OTH')];
    const scaled = allC.map(c => Math.max(1, Math.round(c.pct * 100)));
    const sumScaled = scaled.reduce((a, b) => a + b, 0);
    const valid = Math.max(10000, sumScaled);
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    const seatStr = normMix(rs.mix).filter(m => m.seats > 0).map(m => `${m.code} ${m.seats}`).join(' · ');
    const sTag = rs.seats ? ` (${rs.seats})` : '';
    const sTh = rs.seats ? ` (${rs.seats} ที่นั่ง${seatStr ? ` · ${seatStr}` : ''})` : '';
    const sEn = rs.seats ? ` (${rs.seats} seats${seatStr ? ` · ${seatStr}` : ''})` : '';
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map((c, idx) => {
        const lbl = c.nameEn || data.partyMeta[c.code]?.en || c.code;
        const st = seatByCode[c.code] ? ` (${seatByCode[c.code]} seat${seatByCode[c.code] > 1 ? 's' : ''})` : '';
        return [lbl + st, '', c.code, scaled[idx], 0, 0];
      }),
      n: [
        `สัดส่วนคะแนน/ที่นั่งระดับพื้นที่ ${r.en}${sTh} · คอลัมน์คะแนนแสดงสัดส่วน % × 100`,
        `Share/seat distribution in ${r.en}${sEn} · Votes column shows % × 100.`
      ]
    };
    districts.push({
      region: r.id, no: 1, name: `${r.en}${sTag}`,
      winner: w.nameEn || data.partyMeta[w.code]?.en || w.code, code: w.code, pct: w.pct,
      ...(ru ? { runner: ru.nameEn || data.partyMeta[ru.code]?.en || ru.code, runnerCode: ru.code, runnerPct: ru.pct } : {})
    });
  }
  data.districts = districts;
  data.distUnitEn = unitEn;
  const nRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`${cc.toUpperCase()}-${yr}: ${districts.length} ${unitEn} · ${nRows} share rows`);
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh, srcEn, validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, headerTh, candHeaderTh);
}

/* 6-11) Exact-Vote Countries (6) */
buildFromRegionVotes('kg', '2025', 'regions',
  'ผลเลือกตั้งรายแคว้น คีร์กีซสถาน 2025 (Shailoo / กกต. คีร์กีซสถาน)', 'regional results (CEC Kyrgyzstan / Shailoo)',
  'ผลเลือกตั้งสภาคีร์กีซสถาน 2025 (6 แคว้น · 90 ที่นั่ง)', 'คะแนนรายแคว้น คีร์กีซสถาน 2025 (6 แคว้น)');
buildFromRegionVotes('fj', '2022', 'national constituency',
  'ผลเลือกตั้งสภาแห่งชาติ ฟิจิ 2022 (FEO / วิกิพีเดีย)', 'national PR results (Fijian Elections Office / Wikipedia)',
  'ผลเลือกตั้งสภาฟิจิ 2022 (ระบบบัญชีรายชื่อเขตเดียวทั้งประเทศ · 55 ที่นั่ง)', 'คะแนนพรรคระดับชาติ ฟิจิ 2022 (7 พรรค)');
buildFromRegionVotes('tl', '2023', 'national constituency',
  'ผลเลือกตั้งสภาแห่งชาติ ติมอร์-เลสเต 2023 (STAE / วิกิพีเดีย)', 'national PR results (STAE Timor-Leste / Wikipedia)',
  'ผลเลือกตั้งสภาติมอร์-เลสเต 2023 (บัญชีรายชื่อเขตเดียว · 65 ที่นั่ง)', 'คะแนนพรรคระดับชาติ ติมอร์-เลสเต 2023 (6 พรรค)');
buildFromRegionVotes('tj', '2025', 'national constituency',
  'ผลเลือกตั้งสภาแห่งชาติ ทาจิกิสถาน 2025 (CCER / วิกิพีเดีย)', 'national results (CCER Tajikistan / Wikipedia)',
  'ผลเลือกตั้งสภาทาจิกิสถาน 2025 (63 ที่นั่ง)', 'คะแนนพรรคระดับชาติ ทาจิกิสถาน 2025 (7 พรรค)');
buildFromRegionVotes('td', '2024', 'national constituency',
  'ผลเลือกตั้งสภาแห่งชาติ ชาด 2024 (ANGE / วิกิพีเดีย)', 'national results (ANGE Chad / Wikipedia)',
  'ผลเลือกตั้งสภาชาด 2024 (188 ที่นั่ง)', 'คะแนนพรรคระดับชาติ ชาด 2024 (6 พรรค)');
buildFromRegionVotes('ga', '2025', 'national constituency',
  'ผลเลือกตั้งสภาแห่งชาติ กาบอง 2025 (วิกิพีเดีย)', 'national results (Wikipedia)',
  'ผลเลือกตั้งสภากาบอง 2025 (140 ที่นั่ง)', 'คะแนนพรรคระดับชาติ กาบอง 2025 (7 พรรค)');

/* 12-25) Share/Seat-Based Countries (14) */
buildFromRegionPct('cd', '2023', 'provinces',
  'ผลเลือกตั้งรายจังหวัด สาธารณรัฐประชาธิปไตยคองโก 2023 (CENI / วิกิพีเดีย)', 'provincial seat distribution (CENI DRC / Wikipedia)',
  'ผลเลือกตั้งสภาดีอาร์คองโก 2023 (26 จังหวัด · 688 ที่นั่ง)', 'สัดส่วนพรรครายจังหวัด ดีอาร์คองโก 2023 (26 จังหวัด)');
buildFromRegionPct('pg', '2022', 'provinces',
  'ผลเลือกตั้งรายจังหวัด ปาปัวนิวกินี 2022 (PNGEC / วิกิพีเดีย)', 'provincial seat distribution (PNGEC / Wikipedia)',
  'ผลเลือกตั้งสภาปาปัวนิวกินี 2022 (22 จังหวัด · 118 ที่นั่ง)', 'สัดส่วนพรรครายจังหวัด ปาปัวนิวกินี 2022 (22 จังหวัด)');
buildFromRegionPct('rs', '2026', 'regions',
  'ผลเลือกตั้งรายภูมิภาค เซอร์เบีย 2026 (RIK)', 'regional vote shares (RIK Serbia)',
  'ผลเลือกตั้งสภาเซอร์เบีย 2026 (4 ภูมิภาค · 250 ที่นั่ง)', 'สัดส่วนพรรครายภูมิภาค เซอร์เบีย 2026 (4 ภูมิภาค)');
buildFromRegionPct('ls', '2022', 'districts',
  'ผลเลือกตั้งรายเขตปกครอง เลโซโท 2022 (IEC / วิกิพีเดีย)', 'district seat distribution (IEC Lesotho / Wikipedia)',
  'ผลเลือกตั้งสภาเลโซโท 2022 (10 เขตปกครอง · 120 ที่นั่ง)', 'สัดส่วนพรรครายเขต เลโซโท 2022 (10 เขต)');
buildFromRegionPct('ug', '2021', 'regions',
  'ผลเลือกตั้งรายภูมิภาค ยูกันดา 2021 (EC / วิกิพีเดีย)', 'regional seat distribution (EC Uganda / Wikipedia)',
  'ผลเลือกตั้งสภายูกันดา 2021 (4 ภูมิภาค · 499 ที่นั่ง)', 'สัดส่วนพรรครายภูมิภาค ยูกันดา 2021 (4 ภูมิภาค)');
buildFromRegionPct('dj', '2023', 'regions',
  'ผลเลือกตั้งรายภูมิภาค จิบูตี 2023 (วิกิพีเดีย)', 'regional seat distribution (Wikipedia)',
  'ผลเลือกตั้งสภาจิบูตี 2023 (6 ภูมิภาค · 65 ที่นั่ง)', 'สัดส่วนพรรครายภูมิภาค จิบูตี 2023 (6 ภูมิภาค)');
buildFromRegionPct('bs', '2026', 'island groups',
  'ผลเลือกตั้งรายกลุ่มเกาะ บาฮามาส 2026 (PRD Bahamas)', 'island-group seat distribution (PRD Bahamas)',
  'ผลเลือกตั้งสภาบาฮามาส 2026 (10 กลุ่มเกาะ · 41 ที่นั่ง)', 'สัดส่วนพรรครายกลุ่มเกาะ บาฮามาส 2026 (10 กลุ่มเกาะ)');
buildFromRegionPct('kh', '2023', 'provinces',
  'ผลเลือกตั้งรายจังหวัด กัมพูชา 2023 (NEC / วิกิพีเดีย)', 'provincial seat distribution (NEC Cambodia / Wikipedia)',
  'ผลเลือกตั้งสภากัมพูชา 2023 (25 จังหวัด · 125 ที่นั่ง)', 'สัดส่วนพรรครายจังหวัด กัมพูชา 2023 (25 จังหวัด)');
buildFromRegionPct('sn', '2024', 'regions',
  'ผลเลือกตั้งรายภูมิภาค เซเนกัล 2024 (CENA / วิกิพีเดีย)', 'regional seat distribution (CENA Senegal / Wikipedia)',
  'ผลเลือกตั้งสภาเซเนกัล 2024 (14 ภูมิภาค · 165 ที่นั่ง)', 'สัดส่วนพรรครายภูมิภาค เซเนกัล 2024 (14 ภูมิภาค)');
buildFromRegionPct('bi', '2025', 'provinces',
  'ผลเลือกตั้งรายจังหวัด บุรุนดี 2025 (CENI / วิกิพีเดีย)', 'provincial seat distribution (CENI Burundi / Wikipedia)',
  'ผลเลือกตั้งสภาบุรุนดี 2025 (5 จังหวัด · 100 ที่นั่ง)', 'สัดส่วนพรรครายจังหวัด บุรุนดี 2025 (5 จังหวัด)');
buildFromRegionPct('tg', '2024', 'regions',
  'ผลเลือกตั้งรายภูมิภาค โตโก 2024 (CENI / วิกิพีเดีย)', 'regional seat distribution (CENI Togo / Wikipedia)',
  'ผลเลือกตั้งสภาโตโก 2024 (5 ภูมิภาค · 113 ที่นั่ง)', 'สัดส่วนพรรครายภูมิภาค โตโก 2024 (5 ภูมิภาค)');
buildFromRegionPct('gq', '2022', 'provinces',
  'ผลเลือกตั้งรายจังหวัด อิเควทอเรียลกินี 2022 (วิกิพีเดีย)', 'provincial seat distribution (Wikipedia)',
  'ผลเลือกตั้งสภาอิเควทอเรียลกินี 2022 (7 จังหวัด · 100 ที่นั่ง)', 'สัดส่วนพรรครายจังหวัด อิเควทอเรียลกินี 2022 (7 จังหวัด)');
buildFromRegionPct('uz', '2024', 'national constituency',
  'ผลเลือกตั้งสภาแห่งชาติ อุซเบกิสถาน 2024 (CEC / วิกิพีเดีย)', 'national seat distribution (CEC Uzbekistan / Wikipedia)',
  'ผลเลือกตั้งสภาอุซเบกิสถาน 2024 (150 ที่นั่ง)', 'สัดส่วนพรรคระดับชาติ อุซเบกิสถาน 2024 (5 พรรค)');
buildFromRegionPct('tm', '2023', 'national constituency',
  'ผลเลือกตั้งสภาแห่งชาติ เติร์กเมนิสถาน 2023 (CEC / วิกิพีเดีย)', 'national seat distribution (CEC Turkmenistan / Wikipedia)',
  'ผลเลือกตั้งสภาเติร์กเมนิสถาน 2023 (125 ที่นั่ง)', 'สัดส่วนพรรคระดับชาติ เติร์กเมนิสถาน 2023 (4 พรรค)');
// ล้างโค้ดวิกิพีเดียที่ติดมากับชื่อผู้สมัคร ต้องเรียกท้ายไฟล์เสมอ ไม่งั้นสร้างไฟล์ใหม่แล้วจะกลับมาอีก
require('./fix-data.js').run(['np-2026', 'do-2024']);
