/* election/world/detail/fr.js — การ์ดละเอียด: ฝรั่งเศส */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['250'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  links: [
    { icon: 'map', t: 'สภา 2024 (577)', tEn: '2024 Leg. (577)', href: 'index.html?country=fr&cy=2024' },
    { icon: 'clock', t: 'ปธน. 2022', tEn: '2022 Pres.', href: 'index.html?country=fr&cy=2022' }
  ],
  seats: {
    t: 'ผลเลือกตั้งสภาผู้แทนฯ 7 ก.ค. 2024 (577 ที่นั่ง)', tEn: 'Legislative Result, 7 Jul 2024 (577 seats)',
    majority: 289, top: 6,
    parties: [
      ['แนวร่วมประชาชนใหม่ (NFP)', 'New Popular Front (NFP)', '#E11D48', 180],
      ['อองซ็องบล์ (Ensemble · มาครง)', 'Ensemble (Macron)', '#F59E0B', 165],
      ['RN & พันธมิตร (เลอ แปน)', 'National Rally & allies (RN)', '#1E3A8A', 142],
      ['รีพับลิกัน & ขวา (LR)', 'The Republicans (LR)', '#2563EB', 66],
      ['ซ้ายอิสระ (DVG)', 'Misc. Left (DVG)', '#F43F5E', 12],
      ['ท้องถิ่น / อิสระ / อื่นๆ', 'Regionalists / Others', '#64748B', 12]
    ],
    note: 'สภาแบ่ง 3 ขั้วหลัก ไม่มีขั้วใดถึงเกณฑ์ 289 ที่นั่ง · RN ได้คะแนนรวมมากสุด (33.2%) แต่ระบบ 2 รอบและแนวร่วมต้านขวาจัดทำให้ได้อันดับ 3',
    noteEn: 'Hung three-bloc parliament (majority 289) · RN led the popular vote (33.2%) but placed 3rd in seats after second-round tactical withdrawals'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (รอบ 2 · 7 ก.ค. 2024)', tEn: 'Turnout (2nd Round · 7 Jul 2024)', pct: 66.71, votes: 32057946, note: 'สูงสุดในรอบ 43 ปีสำหรับการเลือกตั้งสภาฝรั่งเศส', noteEn: 'Highest legislative turnout in 43 years' },
  system: {
    t: 'วิธีเลือกตั้งฝรั่งเศส (ระบบ 2 รอบ)', tEn: 'How French elections work (Two-round)',
    sub: 'กึ่งประธานาธิบดี · เลือก 2 รอบ', subEn: 'Semi-presidential · Two-round system',
    ballots: [
      { t: 'สภาผู้แทนฯ (577 เขต)', tEn: 'National Assembly (577)', seats: 577, how: 'รอบแรกต้องได้ >50% (และ ≥25% ของผู้มีสิทธิ) หากไม่ถึง จัดรอบ 2 ให้ผู้ผ่านเกณฑ์ 12.5% แข่งชี้ขาด', howEn: 'Runoff among candidates crossing 12.5% of registered voters if none wins >50% in round 1.' },
      { t: 'ประธานาธิบดี (2 รอบ)', tEn: 'President (2 rounds)', seats: 1, how: 'เลือกตรงทั่วประเทศ นำ 2 อันดับแรกชิงดำรอบ 2 วาระ 5 ปี ไม่เกิน 2 สมัยติด', howEn: 'Top two advance to runoff if no majority; 5-year term, max 2 consecutive terms.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองฝรั่งเศส อายุ 18 ปีขึ้นไป (ลงทะเบียนอัตโนมัติ)', vEn: 'French citizens aged 18+ (automatic registration)' },
      { k: 'วุฒิสภา (Sénat)', kEn: 'Senate (Sénat)', v: '348 ที่นั่ง เลือกทางอ้อมโดยคณะผู้เลือกตั้งท้องถิ่น (นายกเทศมนตรี/ส.จ.) วาระ 6 ปี', vEn: '348 seats indirectly elected by local officials for 6-year terms' },
      { k: 'นายกรัฐมนตรี', kEn: 'Prime minister', v: 'ประธานาธิบดีแต่งตั้ง แต่สภาผู้แทนฯ ลงมติไม่ไว้วางใจถอดถอนได้', vEn: 'Appointed by the President, answerable to the National Assembly' }
    ]
  },
  timeline: {
    t: 'เส้นเลือกตั้ง ปธน. & สภาฝรั่งเศส 1995–2024', tEn: 'French Elections, 1995–2024',
    legend: 'สีแท่ง = ขั้วผู้ชนะ (น้ำเงิน = ขวา · แดง/ชมพู = ซ้าย · เหลือง = สายกลางมาครง)',
    legendEn: 'Bar colour = winning bloc (Blue = Right · Red = Left · Amber = Macron Centrists)',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1995, date: E ? '7 May 1995' : '7 พ.ค. 1995', pct: 79.7, color: '#2563EB', title: E ? 'Jacques Chirac elected President' : 'ฌัก ชีรัก ชนะ ปธน. (52.6%)', sub: E ? 'RPR (Right) · turnout 79.7%' : 'ขวา RPR · ใช้สิทธิ 79.7%' },
        { kind: 'vote', year: 2002, date: E ? '5 May 2002' : '5 พ.ค. 2002', pct: 79.7, color: '#2563EB', title: E ? 'Chirac 82.2% vs Jean-Marie Le Pen' : 'ชีรัก ชนะ 82.2% เหนือเลอ แปน ผู้พ่อ', sub: E ? 'Turnout 79.7%' : 'ใช้สิทธิ 79.7%' },
        { kind: 'vote', year: 2007, date: E ? '6 May 2007' : '6 พ.ค. 2007', pct: 84.0, color: '#2563EB', title: E ? 'Nicolas Sarkozy (53.1%)' : 'นีกอลา ซาร์กอซี ชนะ 53.1%', sub: E ? 'UMP · turnout 84.0%' : 'UMP · ใช้สิทธิ 84.0%' },
        { kind: 'vote', year: 2012, date: E ? '6 May 2012' : '6 พ.ค. 2012', pct: 80.4, color: '#E11D48', title: E ? 'François Hollande (51.6%)' : 'ฟร็องซัว ออล็องด์ (สังคมนิยม · 51.6%)', sub: E ? 'Socialist Party · turnout 80.4%' : 'พรรคสังคมนิยม · ใช้สิทธิ 80.4%' },
        { kind: 'vote', year: 2017, date: E ? '7 May 2017' : '7 พ.ค. 2017', pct: 74.6, color: '#F59E0B', title: E ? 'Emmanuel Macron (66.1%)' : 'เอ็มมานูเอล มาครง ชนะ 66.1%', sub: E ? 'Centrist breakthrough · turnout 74.6%' : 'ขั้วสายกลางล้มสองพรรคเก่า · ใช้สิทธิ 74.6%' },
        { kind: 'vote', year: 2022, date: E ? '24 Apr 2022' : '24 เม.ย. 2022', pct: 72.0, color: '#F59E0B', title: E ? 'Macron re-elected (58.6%)' : 'มาครง ชนะสมัย 2 (58.55%)', sub: E ? 'Defeated Marine Le Pen · turnout 72.0%' : 'ชนะมารีน เลอ แปน · ใช้สิทธิ 72.0%', href: 'index.html?country=fr&cy=2022', hrefText: E ? 'See 2022 map' : 'ดูแผนที่ ปธน. 2022' },
        { kind: 'vote', year: 2024, date: E ? '7 Jul 2024' : '7 ก.ค. 2024', pct: 66.7, color: '#E11D48', title: E ? 'Snap Assembly: NFP 180 · Ensemble 165 · RN 142' : 'ยุบสภาช็อกโลก: ซ้าย 180 · กลาง 165 · ขวาจัด 142', sub: E ? 'No majority · turnout 66.7%' : 'สภาแบ่ง 3 ขั้ว · ใช้สิทธิ 66.7%', href: 'index.html?country=fr&cy=2024', hrefText: E ? 'See 2024 map' : 'ดูแผนที่สภา 2024' }
      ];
    }
  },
  sources: [
    { t: 'กระทรวงมหาดไทยฝรั่งเศส (data.gouv.fr · ผลทางการ 2024)', tEn: 'French Ministry of the Interior (data.gouv.fr)', href: 'https://www.data.gouv.fr/fr/datasets/elections-legislatives-des-30-juin-et-7-juillet-2024-resultats-definitifs-du-2nd-tour/' },
    { t: 'การเลือกตั้งสภาฝรั่งเศส 2024 (Wikipedia)', tEn: '2024 French legislative election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2024_French_legislative_election' }
  ]
};
