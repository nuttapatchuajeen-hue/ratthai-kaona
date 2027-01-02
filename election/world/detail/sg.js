/* election/world/detail/sg.js — การ์ดละเอียด: สิงคโปร์ */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['702'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้ง 3 พ.ค. 2025 (รัฐสภาสิงคโปร์)', tEn: 'Result, 3 May 2025 (Parliament of Singapore)',
    majority: 49, top: 4,
    parties: [
      ['พรรคกิจประชาชน (PAP)', "People's Action Party (PAP)", '#2563EB', 87],
      ['พรรคแรงงาน (WP)', "Workers' Party (WP)", '#DC2626', 10]
    ],
    note: 'PAP ได้คะแนนรวม 65.57% เพิ่มขึ้นจาก 61.24% ในปี 2020 · พรรคแรงงานรักษา 10 ที่นั่งเดิม (+ ส.ส. NCMP ฝ่ายค้าน 2 ที่นั่ง)',
    noteEn: 'PAP won 65.57% of valid votes (up from 61.24% in 2020); Workers’ Party held 10 elected seats (+ 2 NCMP seats)'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (บังคับตามกฎหมาย · 3 พ.ค. 2025)', tEn: 'Turnout (Compulsory · 3 May 2025)', eligible: 2627026, voted: 2438610 },
  system: {
    t: 'วิธีเลือกตั้งสิงคโปร์ (SMC + GRC)', tEn: 'How Singapore elections work',
    sub: 'เขตเดี่ยว + เขตกลุ่มแบบทีม', subEn: 'Single & Group Constituencies',
    ballots: [
      { t: 'เขตกลุ่ม GRC (18 เขต)', tEn: 'Group Representation (18 GRCs)', seats: 82, how: 'ลงสมัครเป็นทีม 4–5 คน (ต้องมีตัวแทนชนกลุ่มน้อยอย่างน้อย 1 คน) ทีมชนะกวาดหมดเขต', howEn: 'Teams of 4–5 (with at least one minority candidate); winning slate takes all seats.' },
      { t: 'เขตเดี่ยว SMC (15 เขต)', tEn: 'Single Member (15 SMCs)', seats: 15, how: 'เขตละ 1 คน ผู้ได้คะแนนมากที่สุดชนะทันที', howEn: 'One MP per constituency; most votes wins.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองสิงคโปร์ อายุ 21 ปีขึ้นไป (บังคับไปใช้สิทธิ)', vEn: 'Singapore citizens aged 21+; voting is compulsory' },
      { k: 'วาระของสภา', kEn: 'Parliament term', v: 'สูงสุด 5 ปี (เลือกตั้งสภาเดี่ยว)', vEn: 'Up to 5 years (unicameral parliament)' },
      { k: 'ส.ส. เสริม (NCMP / NMP)', kEn: 'NCMP & NMP seats', v: 'รับประกันฝ่ายค้านขั้นต่ำ 12 คน (NCMP) บวก ส.ส. แต่งตั้งไร้สังกัดพรรคไม่เกิน 9 คน', vEn: 'Guarantees at least 12 opposition MPs via NCMPs, plus up to 9 non-partisan NMPs' },
      { k: 'ประธานาธิบดี', kEn: 'President', v: 'เลือกตั้งโดยตรงแยกต่างหาก วาระ 6 ปี (ประมุขแห่งรัฐ คุมทุนสำรอง)', vEn: 'Directly elected separately for a 6-year term (custodial powers over reserves)' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งสิงคโปร์ 1997–2025', tEn: 'Singapore General Elections, 1997–2025',
    legend: 'บังคับใช้สิทธิ (เกิน 90% ทุกครั้ง) · น้ำเงิน = PAP ครองเสียงข้างมากต่อเนื่องตั้งแต่ปี 1959',
    legendEn: 'Compulsory voting (over 90% each time) · Blue = PAP continuous majority since 1959',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1997, date: E ? '2 Jan 1997' : '2 ม.ค. 1997', pct: 95.9, color: '#2563EB', title: E ? 'PAP wins 81 of 83 seats' : 'PAP ชนะ 81 จาก 83 ที่นั่ง', sub: E ? 'PM Goh Chok Tong · 65.0% vote · turnout 95.9%' : 'นายกฯ โก๊ะ จ๊ก ตง · คะแนน 65.0% · ใช้สิทธิ 95.9%' },
        { kind: 'vote', year: 2001, date: E ? '3 Nov 2001' : '3 พ.ย. 2001', pct: 94.6, color: '#2563EB', title: E ? 'PAP wins 82 of 84 seats (75.3%)' : 'PAP ชนะ 82 จาก 84 ที่นั่ง (75.3%)', sub: E ? 'PM Goh Chok Tong · turnout 94.6%' : 'นายกฯ โก๊ะ จ๊ก ตง · ใช้สิทธิ 94.6%' },
        { kind: 'vote', year: 2006, date: E ? '6 May 2006' : '6 พ.ค. 2006', pct: 94.0, color: '#2563EB', title: E ? 'PAP wins 82 of 84 seats' : 'PAP ชนะ 82 จาก 84 ที่นั่ง', sub: E ? 'PM Lee Hsien Loong · 66.6% vote · turnout 94.0%' : 'นายกฯ ลี เซียนลุง · คะแนน 66.6% · ใช้สิทธิ 94.0%' },
        { kind: 'vote', year: 2011, date: E ? '7 May 2011' : '7 พ.ค. 2011', pct: 93.2, color: '#2563EB', title: E ? 'PAP 81/87 · WP wins first GRC' : 'PAP 81/87 · WP เจาะเขต GRC สำเร็จครั้งแรก', sub: E ? 'PAP 60.1% · WP won Aljunied GRC' : 'PAP 60.1% · พรรคแรงงานชนะอัลจูเนียด' },
        { kind: 'vote', year: 2015, date: E ? '11 Sep 2015' : '11 ก.ย. 2015', pct: 93.6, color: '#2563EB', title: E ? 'PAP rebounds to 83/89 (69.9%)' : 'PAP ดีดกลับ 83/89 ที่นั่ง (69.9%)', sub: E ? 'SG50 jubilee year · turnout 93.6%' : 'ปีฉลอง 50 ปีชาติ · ใช้สิทธิ 93.6%' },
        { kind: 'vote', year: 2020, date: E ? '10 Jul 2020' : '10 ก.ค. 2020', pct: 95.8, color: '#2563EB', title: E ? 'PAP 83/93 · WP expands to 10 seats' : 'PAP 83/93 · WP ขึ้นเป็น 10 ที่นั่ง', sub: E ? 'PAP 61.2% · WP added Sengkang GRC' : 'PAP 61.2% · พรรคแรงงานชนะเส็งกังเพิ่ม' },
        { kind: 'vote', year: 2025, date: E ? '3 May 2025' : '3 พ.ค. 2025', pct: 92.8, color: '#2563EB', title: E ? 'PAP wins 87 of 97 seats (65.6%)' : 'PAP ชนะ 87 จาก 97 ที่นั่ง (65.6%)', sub: E ? 'PM Lawrence Wong · turnout 92.8%' : 'นายกฯ ลอว์เรนซ์ หว่อง · ใช้สิทธิ 92.8%', href: 'index.html?country=sg&cy=2025', hrefText: E ? 'See 2025 map' : 'ดูแผนที่ปี 2025' }
      ];
    }
  },
  sources: [
    { t: 'กรมการเลือกตั้งสิงคโปร์ (ELD · ผลทางการ 2025)', tEn: 'Elections Department Singapore (Official 2025 Results)', href: 'https://www.eld.gov.sg/elections_past_parliamentary.html' },
    { t: 'การเลือกตั้งทั่วไปสิงคโปร์ 2025 (Wikipedia)', tEn: '2025 Singaporean general election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2025_Singaporean_general_election' }
  ]
};
