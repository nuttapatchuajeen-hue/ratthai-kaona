/* election/world/detail/kr.js — การ์ดละเอียด: เกาหลีใต้ */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['410'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  links: [
    { icon: 'map', t: 'ปธน. 2025', tEn: '2025 Pres.', href: 'index.html?country=kr&cy=2025' },
    { icon: 'landmark', t: 'สภา 2024 (300)', tEn: '2024 Leg. (300)', href: 'index.html?country=kr&cy=2024' }
  ],
  seats: {
    t: 'ผลเลือกตั้ง ปธน. 3 มิ.ย. 2025 (ครั้งที่ 21)', tEn: 'Presidential Result, 3 Jun 2025 (21st)',
    isPct: true, top: 4,
    parties: [
      ['DPK · อี แจ-มยอง', 'DPK · Lee Jae-myung', '#004EA2', 49.42, '17.29M'],
      ['PPP · คิม มุน-ซู', 'PPP · Kim Moon-soo', '#E61E2B', 41.15, '14.40M'],
      ['Reform · อี จุน-ซอก', 'Reform · Lee Jun-seok', '#FF7210', 8.34, '2.92M'],
      ['DLP · ควอน ยอง-กุก', 'DLP · Kwon Yeong-guk', '#FACC15', 0.98, '0.34M']
    ],
    note: 'เลือกตั้ง ปธน. ก่อนกำหนดหลังศาลรัฐธรรมนูญถอดถอน ยุน ซอก-ยอล · สภาแห่งชาติชุดที่ 22 (2024): DPK 175 · PPP 108 · RKP 12',
    noteEn: 'Snap presidential vote after Yoon Suk Yeol’s removal · 22nd National Assembly (2024): DPK 175 · PPP 108 · RKP 12'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ ปธน. (3 มิ.ย. 2025)', tEn: 'Presidential Turnout (3 Jun 2025)', pct: 79.38, note: 'สูงสุดในรอบ 28 ปี · สูงกว่าไทย +8.0 จุด', noteEn: 'Highest in 28 years · +8.0 pts above Thailand' },
  system: {
    t: 'วิธีเลือกตั้งเกาหลีใต้', tEn: 'How South Korean elections work',
    sub: 'ปธน. วาระเดียว + สภา 300 ที่นั่ง', subEn: 'Single-term President + 300-seat Assembly',
    ballots: [
      { t: 'ประธานาธิบดี (รอบเดียว)', tEn: 'President (single round)', seats: 1, how: 'เลือกตรงทั่วประเทศ ผู้ได้คะแนนมากที่สุดชนะทันที วาระ 5 ปี ห้ามลงซ้ำ', howEn: 'Direct national plurality; 5-year single non-renewable term.' },
      { t: 'สภาแห่งชาติ (บัตร 2 ใบ)', tEn: 'National Assembly (2 ballots)', seats: 300, how: 'แบ่งเขต 254 เขต + บัญชีรายชื่อสัดส่วน 46 ที่นั่ง วาระ 4 ปี', howEn: '254 single-member districts + 46 proportional seats; 4-year term.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองเกาหลีใต้อายุ 18 ปีขึ้นไป (ลดจาก 19 ปีในปี 2020)', vEn: 'South Korean citizens aged 18+ (lowered from 19 in 2020)' },
      { k: 'รูปแบบสภา', kEn: 'Legislature', v: 'สภาเดี่ยว (National Assembly) 300 ที่นั่ง ไม่มีวุฒิสภา', vEn: 'Unicameral National Assembly (300 seats)' },
      { k: 'วันเลือกตั้ง', kEn: 'Voting window', v: 'เปิดลงคะแนนล่วงหน้า 2 วันก่อนวันจริง ทำให้ผู้มาใช้สิทธิสูง', vEn: 'Two days of early voting ahead of election day boost turnout' }
    ]
  },
  timeline: {
    t: 'เส้นเลือกตั้ง ปธน. เกาหลีใต้ 1987–2025', tEn: 'South Korean Presidential Elections, 1987–2025',
    legend: 'แท่งสูง = มาใช้สิทธิมาก · น้ำเงิน = ฝ่ายเสรีนิยม/ประชาธิปไตย · แดง = ฝ่ายอนุรักษนิยม',
    legendEn: 'Taller bar = higher turnout · Blue = Liberal/Democratic · Red = Conservative',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1987, date: E ? '16 Dec 1987' : '16 ธ.ค. 1987', pct: 89.2, color: '#E61E2B', title: E ? 'Roh Tae-woo (first direct vote)' : 'โน แท-อู (เลือกตั้งตรงครั้งแรกยุคประชาธิปไตย)', sub: E ? '36.6% · turnout 89.2%' : 'ได้ 36.6% · ใช้สิทธิ 89.2%' },
        { kind: 'vote', year: 1997, date: E ? '18 Dec 1997' : '18 ธ.ค. 1997', pct: 80.7, color: '#004EA2', title: E ? 'Kim Dae-jung (first opposition win)' : 'คิม แด-จุง (ฝ่ายค้านชนะครั้งแรก)', sub: E ? '40.3% · turnout 80.7%' : 'ได้ 40.3% · ใช้สิทธิ 80.7%' },
        { kind: 'vote', year: 2002, date: E ? '19 Dec 2002' : '19 ธ.ค. 2002', pct: 70.8, color: '#004EA2', title: E ? 'Roh Moo-hyun (48.9%)' : 'โน มู-ฮยอน ชนะ 48.9%', sub: E ? 'Turnout 70.8%' : 'ใช้สิทธิ 70.8%' },
        { kind: 'vote', year: 2007, date: E ? '19 Dec 2007' : '19 ธ.ค. 2007', pct: 63.0, color: '#E61E2B', title: E ? 'Lee Myung-bak (48.7%)' : 'อี มยอง-บัก ชนะ 48.7%', sub: E ? 'Conservatives returned · turnout 63.0%' : 'ฝ่ายอนุรักษนิยมทวงคืน · ใช้สิทธิ 63.0%' },
        { kind: 'vote', year: 2012, date: E ? '19 Dec 2012' : '19 ธ.ค. 2012', pct: 75.8, color: '#E61E2B', title: E ? 'Park Geun-hye (51.6%)' : 'พัค กึน-ฮเย (ปธน. หญิงคนแรก · 51.6%)', sub: E ? 'Turnout 75.8%' : 'ใช้สิทธิ 75.8%' },
        { kind: 'vote', year: 2017, date: E ? '9 May 2017' : '9 พ.ค. 2017', pct: 77.2, color: '#004EA2', title: E ? 'Moon Jae-in (41.1%)' : 'มุน แจ-อิน ชนะ 41.1%', sub: E ? 'Snap vote after impeachment · turnout 77.2%' : 'เลือกตั้งก่อนกำหนดหลังถอดถอน · ใช้สิทธิ 77.2%' },
        { kind: 'vote', year: 2022, date: E ? '9 Mar 2022' : '9 มี.ค. 2022', pct: 77.1, color: '#E61E2B', title: E ? 'Yoon Suk Yeol (48.6%)' : 'ยุน ซอก-ยอล เฉือนชนะ 0.73%', sub: E ? 'Narrowest margin in history · turnout 77.1%' : 'ส่วนต่างแคบสุดในประวัติศาสตร์ · ใช้สิทธิ 77.1%' },
        { kind: 'vote', year: 2025, date: E ? '3 Jun 2025' : '3 มิ.ย. 2025', pct: 79.4, color: '#004EA2', title: E ? 'Lee Jae-myung (49.4%)' : 'อี แจ-มยอง ชนะ 49.42%', sub: E ? 'DPK landslide · turnout 79.4%' : 'ชนะหลังวิกฤตกฎอัยการศึก · ใช้สิทธิ 79.38%', href: 'index.html?country=kr&cy=2025', hrefText: E ? 'See 2025 map' : 'ดูแผนที่ปี 2025' }
      ];
    }
  },
  sources: [
    { t: 'คณะกรรมการการเลือกตั้งแห่งชาติเกาหลีใต้ (NEC)', tEn: 'National Election Commission of South Korea (NEC)', href: 'https://info.nec.go.kr/' },
    { t: 'การเลือกตั้ง ปธน. เกาหลีใต้ 2025 (Wikipedia)', tEn: '2025 South Korean presidential election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2025_South_Korean_presidential_election' }
  ]
};
