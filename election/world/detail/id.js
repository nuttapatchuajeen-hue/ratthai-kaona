/* election/world/detail/id.js — การ์ดละเอียด: อินโดนีเซีย */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['360'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้ง ปธน. 14 ก.พ. 2024 (รอบเดียวจบ)', tEn: 'Presidential Result, 14 Feb 2024 (1st Round)',
    isPct: true, top: 3,
    parties: [
      ['ปราโบโว–กีบราน (Gerindra)', 'Prabowo–Gibran (Gerindra)', '#38BDF8', 58.59, '96.21M'],
      ['อานีส–มูไฮมิน', 'Anies–Muhaimin', '#22C55E', 24.95, '40.97M'],
      ['กันจาร์–มะห์ฟุด (PDI-P)', 'Ganjar–Mahfud (PDI-P)', '#EF4444', 16.47, '27.04M']
    ],
    note: 'ปราโบโว ซูเบียนโต ชนะขาดเกิน 50% และชนะใน 36 จาก 38 จังหวัด (จบในรอบเดียว) · วันเดียวกันเลือกตั้งสภา DPR 580 ที่นั่งและสภาท้องถิ่นทั่วประเทศ (บัตร 5 ใบ)',
    noteEn: 'Prabowo Subianto crossed 50% and won 36 of 38 provinces in round 1 · Voters cast 5 ballots on the same day including the 580-seat DPR'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (14 ก.พ. 2024)', tEn: 'Turnout (14 Feb 2024)', pct: 81.78, votes: 164227475, note: 'การเลือกตั้งวันเดียวที่ใหญ่ที่สุดในโลก (>164 ล้านบัตรดี)', noteEn: 'World’s largest single-day election (>164M valid votes)' },
  system: {
    t: 'วิธีเลือกตั้งอินโดนีเซีย', tEn: 'How Indonesian elections work',
    sub: 'กาบัตร 5 ใบในวันเดียว', subEn: 'Five ballots on one day',
    ballots: [
      { t: 'ประธานาธิบดี & รอง ปธน.', tEn: 'President & Vice President', seats: 1, how: 'ชนะรอบเดียวต้องได้ >50% และเกิน 20% ในอย่างน้อยครึ่งหนึ่งของ 38 จังหวัด', howEn: 'Needs >50% nationwide plus ≥20% in at least half of all 38 provinces to avoid runoff.' },
      { t: 'สภาผู้แทนฯ (DPR)', tEn: 'House of Representatives (DPR)', seats: 580, how: 'ระบบสัดส่วนบัญชีเปิด 84 เขตเลือกตั้ง (เกณฑ์ผ่านเข้าสภา 4%) วาระ 5 ปี', howEn: 'Open-list proportional across 84 multi-member districts (4% threshold); 5-year term.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองอายุ 17 ปีขึ้นไป (หรือแต่งงานแล้ว) ยกเว้นทหารและตำรวจประจำการ', vEn: 'Citizens aged 17+ (or married), excluding active military and police' },
      { k: 'วาระ ปธน.', kEn: 'Presidential term', v: '5 ปี จำกัดไม่เกิน 2 สมัย', vEn: '5 years, limited to two terms' },
      { k: 'สภาผู้แทนภูมิภาค (DPD)', kEn: 'Regional Council (DPD)', v: '152 ที่นั่ง (จังหวัดละ 4 คน ไม่สังกัดพรรค)', vEn: '152 non-partisan seats (4 per province)' }
    ]
  },
  timeline: {
    t: 'เส้นเลือกตั้ง ปธน. อินโดนีเซีย 2004–2024', tEn: 'Indonesian Presidential Elections, 2004–2024',
    legend: 'เลือกตั้งประธานาธิบดีโดยตรงครั้งแรกปี 2004 (หลังยุคปฏิรูป 1998)',
    legendEn: 'First direct presidential election in 2004 (post-1998 Reformasi)',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 2004, date: E ? '20 Sep 2004' : '20 ก.ย. 2004', pct: 76.6, color: '#2563EB', title: E ? 'Susilo Bambang Yudhoyono (60.6%)' : 'ซูซีโล บัมบัง ยูโดโยโน (เลือกตรงครั้งแรก)', sub: E ? 'Democratic Party · runoff win · turnout 76.6%' : 'ชนะรอบ 2 ด้วย 60.6% · ใช้สิทธิ 76.6%' },
        { kind: 'vote', year: 2009, date: E ? '8 Jul 2009' : '8 ก.ค. 2009', pct: 72.55, color: '#2563EB', title: E ? 'Yudhoyono re-elected (60.8%)' : 'ยูโดโยโน ชนะสมัย 2 รอบเดียว (60.8%)', sub: E ? 'Turnout 72.55%' : 'ใช้สิทธิ 72.55%' },
        { kind: 'vote', year: 2014, date: E ? '9 Jul 2014' : '9 ก.ค. 2014', pct: 69.6, color: '#EF4444', title: E ? 'Joko Widodo (53.2%)' : 'โจโก วิโดโด (โจโควี · 53.15%)', sub: E ? 'PDI-P · defeated Prabowo · turnout 69.6%' : 'PDI-P · ชนะปราโบโว · ใช้สิทธิ 69.6%' },
        { kind: 'vote', year: 2019, date: E ? '17 Apr 2019' : '17 เม.ย. 2019', pct: 82.0, color: '#EF4444', title: E ? 'Joko Widodo re-elected (55.5%)' : 'โจโควี ชนะสมัย 2 (55.5%)', sub: E ? 'First simultaneous 5-ballot day · turnout 82.0%' : 'เริ่มเลือกตั้งบัตร 5 ใบวันเดียว · ใช้สิทธิ 82.0%' },
        { kind: 'vote', year: 2024, date: E ? '14 Feb 2024' : '14 ก.พ. 2024', pct: 81.8, color: '#38BDF8', title: E ? 'Prabowo Subianto (58.6%)' : 'ปราโบโว ซูเบียนโต ชนะขาด 58.59%', sub: E ? 'Won in 1st round with Gibran · turnout 81.8%' : 'จบในรอบเดียวคู่กีบราน · ใช้สิทธิ 81.8%', href: 'index.html?country=id&cy=2024', hrefText: E ? 'See 2024 map' : 'ดูแผนที่ปี 2024' }
      ];
    }
  },
  sources: [
    { t: 'คณะกรรมการการเลือกตั้งอินโดนีเซีย (KPU)', tEn: 'General Elections Commission of Indonesia (KPU)', href: 'https://www.kpu.go.id/' },
    { t: 'การเลือกตั้ง ปธน. อินโดนีเซีย 2024 (Wikipedia)', tEn: '2024 Indonesian presidential election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2024_Indonesian_presidential_election' }
  ]
};
