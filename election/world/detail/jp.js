/* election/world/detail/jp.js — การ์ดละเอียด: ญี่ปุ่น */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['392'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  links: [
    { icon: 'map', t: 'แผนที่ปี 2026', tEn: '2026 Map', href: 'index.html?country=jp&cy=2026' },
    { icon: 'clock', t: 'เทียบปี 2024', tEn: '2024 Map', href: 'index.html?country=jp&cy=2024' }
  ],
  seats: {
    t: 'ผลเลือกตั้ง 8 ก.พ. 2026 (ครั้งที่ 51)', tEn: 'Result, 8 Feb 2026 (51st)',
    majority: 233, top: 8,
    parties: [
      ['LDP (เสรีประชาธิปไตย)', 'LDP', '#E63946', 249, 67],
      ['CRA (พันธมิตรปฏิรูปสายกลาง)', 'CRA', '#0073BD', 7, 42],
      ['Ishin (นวัตกรรมญี่ปุ่น)', 'Ishin', '#38B000', 20, 16],
      ['DPP (ประชาธิปไตยเพื่อประชาชน)', 'DPP', '#F59E0B', 8, 20],
      ['Sanseitō (ซันเซโตะ)', 'Sanseitō', '#EA580C', 0, 15],
      ['Team Mirai (ทีมมิไร)', 'Team Mirai', '#06B6D4', 0, 11],
      ['JCP (คอมมิวนิสต์ญี่ปุ่น)', 'JCP', '#991B1B', 0, 4],
      ['อิสระ', 'Independents', '#64748B', 4, 0],
      ['Reiwa (เรวะ ชินเซ็งกุมิ)', 'Reiwa', '#E83E8C', 0, 1],
      ['Genzei–Yukoku', 'Genzei–Yukoku', '#8B5CF6', 1, 0]
    ],
    note: 'ในวงเล็บ = แบ่งเขต 289 + สัดส่วน 11 บล็อก 176 · LDP ชนะเกิน 2 ใน 3 (310+ ที่นั่ง)',
    noteEn: 'In brackets: 289 single-member districts + 176 PR seats across 11 blocks · LDP won a 2/3 supermajority'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (8 ก.พ. 2026)', tEn: 'Turnout (8 Feb 2026)', eligible: 103211224, voted: 58066635 },
  system: {
    t: 'วิธีเลือกตั้ง ส.ส. ญี่ปุ่น', tEn: 'How the Lower House is elected',
    sub: 'กาบัตร 2 ใบ (คู่ขนาน)', subEn: 'Two ballots (Parallel)',
    ballots: [
      { t: 'ใบที่ 1 เลือกคน', tEn: 'Ballot 1: a candidate', seats: 289, how: 'เขตละ 1 คน ผู้ได้คะแนนมากที่สุดชนะ (FPTP)', howEn: 'One MP per district. Most votes wins (FPTP).' },
      { t: 'ใบที่ 2 เลือกพรรค', tEn: 'Ballot 2: a party', seats: 176, how: 'แบ่งตามสัดส่วนใน 11 บล็อกภูมิภาค ผู้แพ้เขตลงชื่อควบได้', howEn: 'Proportional seats across 11 regional blocks; dual-listed losers can still enter.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'สัญชาติญี่ปุ่น อายุ 18 ปีขึ้นไป (ลดจาก 20 ปีในปี 2016)', vEn: 'Japanese citizens aged 18 or over (lowered from 20 in 2016)' },
      { k: 'วาระของสภา', kEn: 'House term', v: '4 ปี แต่นายกฯ ยุบสภาได้ตลอดเวลา (เฉลี่ยราว 2–3 ปี)', vEn: '4 years, though the PM may dissolve the House earlier' },
      { k: 'เลือกนายกฯ', kEn: 'Prime minister', v: 'รัฐสภาลงมติ หากสองสภาเห็นต่าง มติสภาผู้แทนฯ ชี้ขาด', vEn: 'Voted by the Diet; the House of Representatives prevails if the two chambers disagree' },
      { k: 'วุฒิสภา', kEn: 'Upper house', v: 'สภาสูง 248 คน วาระ 6 ปี เลือกตั้งครึ่งสภาทุก 3 ปี', vEn: 'House of Councillors: 248 seats, 6-year term, half elected every 3 years' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งญี่ปุ่น 2005–2026', tEn: 'Japanese Elections, 2005–2026',
    legend: 'แท่งสูง = มาใช้สิทธิมาก · สีแท่ง = พรรคที่ได้ที่นั่งมากที่สุด',
    legendEn: 'Taller bar = higher turnout · Bar colour = party with the most seats',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 2005, date: E ? '11 Sep 2005' : '11 ก.ย. 2005', pct: 67.5, color: '#E63946', title: E ? 'LDP landslide (296 seats)' : 'LDP ชนะถล่มทลาย 296 ที่นั่ง', sub: E ? 'PM Junichiro Koizumi · turnout 67.5%' : 'นายกฯ จุนอิจิโร โคอิซูมิ · ใช้สิทธิ 67.5%' },
        { kind: 'vote', year: 2009, date: E ? '30 Aug 2009' : '30 ส.ค. 2009', pct: 69.3, color: '#0073BD', title: E ? 'DPJ historic handover (308 seats)' : 'DPJ พลิกโค่น LDP คว้า 308 ที่นั่ง', sub: E ? 'PM Yukio Hatoyama · turnout 69.3%' : 'นายกฯ ยูกิโอะ ฮาโตยามะ · ใช้สิทธิ 69.3%' },
        { kind: 'vote', year: 2012, date: E ? '16 Dec 2012' : '16 ธ.ค. 2012', pct: 59.3, color: '#E63946', title: E ? 'LDP returns (294 seats)' : 'LDP ทวงอำนาจคืน 294 ที่นั่ง', sub: E ? 'PM Shinzo Abe · turnout 59.3%' : 'นายกฯ ชินโซ อาเบะ · ใช้สิทธิ 59.3%' },
        { kind: 'vote', year: 2014, date: E ? '14 Dec 2014' : '14 ธ.ค. 2014', pct: 52.7, color: '#E63946', title: E ? 'LDP wins 291 seats' : 'LDP รักษาเสียงข้างมาก 291 ที่นั่ง', sub: E ? 'PM Shinzo Abe · turnout 52.7%' : 'นายกฯ ชินโซ อาเบะ · ใช้สิทธิ 52.7%' },
        { kind: 'vote', year: 2017, date: E ? '22 Oct 2017' : '22 ต.ค. 2017', pct: 53.7, color: '#E63946', title: E ? 'LDP wins 284 seats' : 'LDP ชนะต่อ 284 ที่นั่ง', sub: E ? 'PM Shinzo Abe · turnout 53.7%' : 'นายกฯ ชินโซ อาเบะ · ใช้สิทธิ 53.7%' },
        { kind: 'vote', year: 2021, date: E ? '31 Oct 2021' : '31 ต.ค. 2021', pct: 55.9, color: '#E63946', title: E ? 'LDP wins 261 seats' : 'LDP ชนะ 261 ที่นั่ง', sub: E ? 'PM Fumio Kishida · turnout 55.9%' : 'นายกฯ ฟูมิโอะ คิชิดะ · ใช้สิทธิ 55.9%' },
        { kind: 'vote', year: 2024, date: E ? '27 Oct 2024' : '27 ต.ค. 2024', pct: 53.85, color: '#E63946', title: E ? 'LDP drops to 191 seats' : 'LDP ร่วงเหลือ 191 ที่นั่ง (เสียงข้างน้อย)', sub: E ? 'PM Shigeru Ishiba · turnout 53.85%' : 'นายกฯ ชิเงรุ อิชิบะ · ใช้สิทธิ 53.85%', href: 'index.html?country=jp&cy=2024', hrefText: E ? 'See 2024 map' : 'ดูแผนที่ปี 2024' },
        { kind: 'vote', year: 2026, date: E ? '8 Feb 2026' : '8 ก.พ. 2026', pct: 56.3, color: '#E63946', title: E ? 'LDP historic 316-seat landslide' : 'LDP กวาดประวัติศาสตร์ 316 ที่นั่ง', sub: E ? 'PM Sanae Takaichi · over two-thirds alone · turnout 56.3%' : 'นายกฯ ซานาเอะ ทาคาอิจิ · เกิน 2 ใน 3 พรรคเดียว · ใช้สิทธิ 56.3%', href: 'index.html?country=jp&cy=2026', hrefText: E ? 'See 2026 map' : 'ดูแผนที่ปี 2026' }
      ];
    }
  },
  sources: [
    { t: 'กระทรวงมหาดไทยญี่ปุ่น (Soumu) · รายงานผลทางการ', tEn: 'Ministry of Internal Affairs and Communications (Soumu)', href: 'https://www.soumu.go.jp/senkyo/senkyo_s/data/shugiin/ichiran.html' },
    { t: 'การเลือกตั้งทั่วไปญี่ปุ่น 2026 (Wikipedia)', tEn: '2026 Japanese general election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2026_Japanese_general_election' }
  ]
};
