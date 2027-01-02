/* election/world/detail/us.js — การ์ดละเอียด: สหรัฐอเมริกา */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['840'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  links: [
    { icon: 'map', t: 'ปธน. 2024 (538 EV)', tEn: '2024 Pres (EV)', href: 'index.html?country=us&cy=2024' },
    { icon: 'landmark', t: 'สภาผู้แทนฯ 2024 (435)', tEn: '2024 House (435)', href: 'index.html?country=us&cy=2024h' }
  ],
  seats: {
    t: 'ผลเลือกตั้ง ปธน. 5 พ.ย. 2024 (คณะผู้เลือกตั้ง)', tEn: 'Presidential Result, 5 Nov 2024 (Electoral College)',
    majority: 270, top: 4,
    parties: [
      ['รีพับลิกัน · โดนัลด์ ทรัมป์', 'Republican · Donald Trump', '#E11D48', 312],
      ['เดโมแครต · คามาลา แฮร์ริส', 'Democratic · Kamala Harris', '#2563EB', 226]
    ],
    note: 'คะแนนนิยม: ทรัมป์ 77.30 ล้าน (49.80%) · แฮร์ริส 75.02 ล้าน (48.32%) · สภาผู้แทนฯ รีพับลิกัน 220 : เดโมแครต 215',
    noteEn: 'Popular vote: Trump 77.30M (49.80%) · Harris 75.02M (48.32%) · US House: Republican 220, Democratic 215'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (VEP · พ.ย. 2024)', tEn: 'Turnout (VEP · Nov 2024)', eligible: 244666890, voted: 156800000 },
  system: {
    t: 'วิธีเลือกตั้งสหรัฐอเมริกา', tEn: 'How US federal elections work',
    sub: 'ระบบคณะผู้เลือกตั้ง + สภา 2 สภา', subEn: 'Electoral College + Bicameral Congress',
    ballots: [
      { t: 'คณะผู้เลือกตั้ง ปธน.', tEn: 'Electoral College', seats: 538, how: '48 รัฐ + DC ใช้ผู้ชนะกวาดหมด (เมนกับเนแบรสกาแบ่งตามเขต) ต้องได้ 270 EV', howEn: 'Winner-take-all in 48 states + DC (district split in ME & NE); 270 EV needed.' },
      { t: 'สภาผู้แทนราษฎร', tEn: 'House of Representatives', seats: 435, how: 'แบ่งเขตคนเดียวตามประชากรของแต่ละรัฐ เลือกตั้งใหม่ทั้งสภาทุก 2 ปี', howEn: 'Single-member districts apportioned by state population; elected every 2 years.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองสหรัฐฯ อายุ 18 ปีขึ้นไป ลงทะเบียนตามกฎหมายแต่ละรัฐ', vEn: 'US citizens aged 18+; registration rules vary by state' },
      { k: 'วาระ ปธน.', kEn: 'Presidential term', v: '4 ปี จำกัดไม่เกิน 2 สมัย (แก้ไขรัฐธรรมนูญฉบับที่ 22)', vEn: '4 years, limited to two elected terms (22nd Amendment)' },
      { k: 'วุฒิสภา (Senate)', kEn: 'US Senate', v: '100 ที่นั่ง (รัฐละ 2 คนเท่ากัน) วาระ 6 ปี เลือกตั้ง 1 ใน 3 ทุก 2 ปี', vEn: '100 seats (2 per state), 6-year terms, one-third up every 2 years' },
      { k: 'วันเลือกตั้ง', kEn: 'Election Day', v: 'วันอังคารแรกหลังวันจันทร์แรกของเดือน พ.ย. (ปีคู่)', vEn: 'First Tuesday after the first Monday in November (even years)' }
    ]
  },
  timeline: {
    t: 'เส้นเลือกตั้ง ปธน. สหรัฐฯ 2000–2024', tEn: 'US Presidential Elections, 2000–2024',
    legend: 'แท่งสูง = อัตราผู้มาใช้สิทธิ VEP สูง · แดง = รีพับลิกัน · น้ำเงิน = เดโมแครต',
    legendEn: 'Taller bar = higher VEP turnout · Red = Republican · Blue = Democratic',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 2000, date: E ? '7 Nov 2000' : '7 พ.ย. 2000', pct: 54.2, color: '#E11D48', title: E ? 'George W. Bush (271 EV)' : 'จอร์จ ดับเบิลยู. บุช ชนะ 271 EV', sub: E ? 'Decided by Florida recount · turnout 54.2%' : 'เฉือนชนะอัล กอร์ ที่ฟลอริดา · ใช้สิทธิ 54.2%' },
        { kind: 'vote', year: 2004, date: E ? '2 Nov 2004' : '2 พ.ย. 2004', pct: 60.1, color: '#E11D48', title: E ? 'George W. Bush re-elected (286 EV)' : 'จอร์จ ดับเบิลยู. บุช สมัย 2 (286 EV)', sub: E ? 'Defeated John Kerry · turnout 60.1%' : 'ชนะจอห์น เคอร์รี · ใช้สิทธิ 60.1%' },
        { kind: 'vote', year: 2008, date: E ? '4 Nov 2008' : '4 พ.ย. 2008', pct: 61.6, color: '#2563EB', title: E ? 'Barack Obama (365 EV)' : 'บารัค โอบามา ชนะ 365 EV', sub: E ? 'First Black US president · turnout 61.6%' : 'ประธานาธิบดีผิวสีคนแรก · ใช้สิทธิ 61.6%' },
        { kind: 'vote', year: 2012, date: E ? '6 Nov 2012' : '6 พ.ย. 2012', pct: 58.6, color: '#2563EB', title: E ? 'Barack Obama re-elected (332 EV)' : 'บารัค โอบามา สมัย 2 (332 EV)', sub: E ? 'Defeated Mitt Romney · turnout 58.6%' : 'ชนะมิตต์ รอมนีย์ · ใช้สิทธิ 58.6%' },
        { kind: 'vote', year: 2016, date: E ? '8 Nov 2016' : '8 พ.ย. 2016', pct: 60.1, color: '#E11D48', title: E ? 'Donald Trump (304 EV)' : 'โดนัลด์ ทรัมป์ ชนะ 304 EV', sub: E ? 'Flipped Rust Belt states · turnout 60.1%' : 'พลิกชนะรัฐแถบอุตสาหกรรม · ใช้สิทธิ 60.1%' },
        { kind: 'vote', year: 2020, date: E ? '3 Nov 2020' : '3 พ.ย. 2020', pct: 66.6, color: '#2563EB', title: E ? 'Joe Biden (306 EV)' : 'โจ ไบเดน ชนะ 306 EV', sub: E ? 'Highest turnout in a century (66.6%)' : 'ผู้มาใช้สิทธิสูงสุดในรอบกว่าศตวรรษ (66.6%)' },
        { kind: 'vote', year: 2024, date: E ? '5 Nov 2024' : '5 พ.ย. 2024', pct: 64.1, color: '#E11D48', title: E ? 'Donald Trump returns (312 EV)' : 'โดนัลด์ ทรัมป์ คืนทำเนียบขาว 312 EV', sub: E ? 'Swept all 7 swing states · turnout 64.1%' : 'กวาดครบ 7 รัฐสมรภูมิและคะแนนนิยม · ใช้สิทธิ 64.1%', href: 'index.html?country=us&cy=2024', hrefText: E ? 'See 2024 map' : 'ดูแผนที่ปี 2024' }
      ];
    }
  },
  sources: [
    { t: 'คณะกรรมการการเลือกตั้งสหรัฐฯ (FEC · ผลทางการ 2024)', tEn: 'Federal Election Commission (Official 2024 Results)', href: 'https://www.fec.gov/introduction-campaign-finance/election-results-and-voting-information/' },
    { t: 'UF Election Lab (สถิติผู้มาใช้สิทธิ VEP)', tEn: 'University of Florida Election Lab (VEP Turnout)', href: 'https://election.lab.ufl.edu/2024-general-election-turnout/' }
  ]
};
