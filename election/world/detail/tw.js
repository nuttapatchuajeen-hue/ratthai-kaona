/* election/world/detail/tw.js — การ์ดละเอียด: ไต้หวัน */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['158'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  links: [
    { icon: 'map', t: 'ปธน. 2024', tEn: '2024 Pres.', href: 'index.html?country=tw&cy=2024' },
    { icon: 'landmark', t: 'สภา 2024 (113)', tEn: '2024 Leg. (113)', href: 'index.html?country=tw&cy=2024l' }
  ],
  seats: {
    t: 'ผลเลือกตั้งสภานิติบัญญัติ 13 ม.ค. 2024 (113 ที่นั่ง)', tEn: 'Legislative Result, 13 Jan 2024 (113 seats)',
    majority: 57, top: 4,
    parties: [
      ['ก๊กมินตั๋ง (KMT)', 'Kuomintang (KMT)', '#000095', 36, 16],
      ['ประชาธิปไตยก้าวหน้า (DPP)', 'Democratic Progressive Party (DPP)', '#1B9431', 36, 15],
      ['ประชาชนไต้หวัน (TPP)', "Taiwan People's Party (TPP)", '#14B8A6', 0, 8],
      ['อิสระ / พรรคอื่น', 'Independents / Others', '#94A3B8', 1, 1]
    ],
    note: 'ปธน. ไล่ ชิงเต๋อ (DPP) ชนะ 40.05% เหนือ KMT 33.49% และ TPP 26.46% แต่ในสภาไม่มีพรรคใดครองเสียงข้างมาก (57 ที่นั่ง)',
    noteEn: 'Lai Ching-te (DPP) won the presidency (40.05% vs KMT 33.49%, TPP 26.46%), while no party won a 57-seat legislative majority'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ ปธน. (13 ม.ค. 2024)', tEn: 'Presidential Turnout (13 Jan 2024)', pct: 71.86, votes: 13947506, note: 'ใกล้เคียงไทยมาก (+0.4 จุด · ไทย 71.42%)', noteEn: 'Almost identical to Thailand (+0.4 pts)' },
  system: {
    t: 'วิธีเลือกตั้งไต้หวัน', tEn: 'How Taiwanese elections work',
    sub: 'กาบัตร 3 ใบพร้อมกันทุก 4 ปี', subEn: 'Three ballots every 4 years',
    ballots: [
      { t: 'ใบที่ 1 ประธานาธิบดี', tEn: 'Ballot 1: President', seats: 1, how: 'เลือกตรงรอบเดียว ผู้ได้คะแนนมากสุดชนะ วาระ 4 ปี ไม่เกิน 2 สมัย', howEn: 'Direct single-round plurality; 4-year term, max two terms.' },
      { t: 'ใบที่ 2–3 สภานิติบัญญัติ', tEn: 'Ballots 2–3: Legislature', seats: 113, how: 'แบ่งเขต 73 + บัญชีรายชื่อพรรค 34 (เกณฑ์ 5%) + ชนพื้นเมือง 6 ที่นั่ง', howEn: '73 districts + 34 party-list (5% threshold) + 6 indigenous seats.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองอายุ 20 ปีขึ้นไป ต้องกลับไปลงคะแนนในเขตทะเบียนบ้าน (ไม่มีโหวตทางไปรษณีย์)', vEn: 'Citizens aged 20+; must vote in person in their registered household district' },
      { k: 'รูปแบบสภา', kEn: 'Legislature', v: 'สภาเดี่ยว (Legislative Yuan) 113 ที่นั่ง วาระ 4 ปี', vEn: 'Unicameral Legislative Yuan (113 seats, 4-year term)' },
      { k: 'นายกรัฐมนตรี', kEn: 'Premier', v: 'ประธานาธิบดีแต่งตั้งนายกรัฐมนตรี (Premier) บริหารงานสภาบริหาร', vEn: 'Appointed by the President to head the Executive Yuan' }
    ]
  },
  timeline: {
    t: 'เส้นเลือกตั้ง ปธน. ไต้หวัน 1996–2024', tEn: 'Taiwanese Presidential Elections, 1996–2024',
    legend: 'เขียว = DPP · น้ำเงิน = KMT · เลือกตั้งตรงครั้งแรกปี 1996',
    legendEn: 'Green = DPP · Blue = KMT · First direct presidential election in 1996',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1996, date: E ? '23 Mar 1996' : '23 มี.ค. 1996', pct: 76.0, color: '#0052CC', title: E ? 'Lee Teng-hui (54.0%)' : 'หลี่ เติงฮุย (เลือกตั้ง ปธน. ตรงครั้งแรก · 54.0%)', sub: E ? 'KMT · turnout 76.0%' : 'KMT · ใช้สิทธิ 76.0%' },
        { kind: 'vote', year: 2000, date: E ? '18 Mar 2000' : '18 มี.ค. 2000', pct: 82.7, color: '#1B9431', title: E ? 'Chen Shui-bian (39.3%)' : 'เฉิน สุยเปี่ยน (DPP ชนะครั้งแรก · 39.3%)', sub: E ? 'Ended 55 years of KMT rule · turnout 82.7%' : 'ยุติการผูกขาดของ KMT · ใช้สิทธิ 82.7%' },
        { kind: 'vote', year: 2008, date: E ? '22 Mar 2008' : '22 มี.ค. 2008', pct: 76.3, color: '#0052CC', title: E ? 'Ma Ying-jeou (58.4%)' : 'หม่า อิงจิ่ว (KMT ทวงคืน · 58.4%)', sub: E ? 'Turnout 76.3%' : 'ใช้สิทธิ 76.3%' },
        { kind: 'vote', year: 2012, date: E ? '14 Jan 2012' : '14 ม.ค. 2012', pct: 74.4, color: '#0052CC', title: E ? 'Ma Ying-jeou re-elected (51.6%)' : 'หม่า อิงจิ่ว ชนะสมัย 2 (51.6%)', sub: E ? 'Turnout 74.4%' : 'ใช้สิทธิ 74.4%' },
        { kind: 'vote', year: 2016, date: E ? '16 Jan 2016' : '16 ม.ค. 2016', pct: 66.3, color: '#1B9431', title: E ? 'Tsai Ing-wen (56.1%)' : 'ไช่ อิงเหวิน (ปธน. หญิงคนแรก · 56.1%)', sub: E ? 'DPP also won first legislative majority · turnout 66.3%' : 'DPP ครองเสียงข้างมากสภาครั้งแรก · ใช้สิทธิ 66.3%' },
        { kind: 'vote', year: 2020, date: E ? '11 Jan 2020' : '11 ม.ค. 2020', pct: 74.9, color: '#1B9431', title: E ? 'Tsai Ing-wen re-elected (57.1%)' : 'ไช่ อิงเหวิน ชนะสถิติ 8.17 ล้านเสียง', sub: E ? 'Turnout 74.9%' : 'ใช้สิทธิ 74.9%' },
        { kind: 'vote', year: 2024, date: E ? '13 Jan 2024' : '13 ม.ค. 2024', pct: 71.9, color: '#1B9431', title: E ? 'Lai Ching-te (40.1% · 3rd DPP term)' : 'ไล่ ชิงเต๋อ (DPP ชนะ 3 สมัยติด · 40.05%)', sub: E ? 'Hung legislature (KMT 52, DPP 51, TPP 8) · turnout 71.9%' : 'สภาไร้เสียงข้างมาก (KMT 52 · DPP 51 · TPP 8) · ใช้สิทธิ 71.9%', href: 'index.html?country=tw&cy=2024', hrefText: E ? 'See 2024 map' : 'ดูแผนที่ปี 2024' }
      ];
    }
  },
  sources: [
    { t: 'คณะกรรมการการเลือกตั้งกลางไต้หวัน (CEC)', tEn: 'Central Election Commission of Taiwan (CEC)', href: 'https://www.cec.gov.tw/' },
    { t: 'การเลือกตั้ง ปธน. ไต้หวัน 2024 (Wikipedia)', tEn: '2024 Taiwanese presidential election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2024_Taiwanese_presidential_election' }
  ]
};
