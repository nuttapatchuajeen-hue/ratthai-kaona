/* ============================================================================
   election/world/profiles-asia.js — ข้อมูลระบบการปกครอง ผู้นำ และการเลือกตั้งล่าสุด
   ครอบคลุมครบ 100% ของเอเชียทั้ง 49 ประเทศ/ดินแดน (48 รัฐสมาชิก/ผู้สังเกตการณ์ UN + ไต้หวัน)
   + สหรัฐอเมริกา และ เยอรมนี (ประเทศนอกเอเชียที่เปิดแผนที่รายรัฐแล้ว)
   ========================================================================== */
window.EWORLD_GOV_TYPES = {
  parl_mon:  { th: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ (รัฐสภา)', shortTh: 'กษัตริย์ฯ รัฐสภา', en: 'Parliamentary Constitutional Monarchy', color: '#6366F1' },
  parl_rep:  { th: 'สาธารณรัฐระบบรัฐสภา', shortTh: 'สาธารณรัฐรัฐสภา', en: 'Parliamentary Republic', color: '#0EA5E9' },
  pres:      { th: 'สาธารณรัฐระบบประธานาธิบดี', shortTh: 'ประธานาธิบดี', en: 'Presidential Republic', color: '#10B981' },
  semi_pres: { th: 'สาธารณรัฐกึ่งประธานาธิบดี', shortTh: 'กึ่งประธานาธิบดี', en: 'Semi-Presidential Republic', color: '#14B8A6' },
  one_party: { th: 'รัฐพรรคเดียว / สังคมนิยม', shortTh: 'รัฐพรรคเดียว', en: 'One-Party Socialist State', color: '#EF4444' },
  abs_mon:   { th: 'สมบูรณาญาสิทธิราชย์ / เจ้าผู้ครองนคร', shortTh: 'สมบูรณาญาสิทธิ์', en: 'Absolute / Executive Monarchy', color: '#F59E0B' },
  theocracy: { th: 'รัฐศาสนา', shortTh: 'รัฐศาสนา', en: 'Theocracy', color: '#A855F7' },
  military:  { th: 'กองทัพคุมอำนาจ / รัฐบาลทหาร', shortTh: 'กองทัพคุมอำนาจ', en: 'Military in Power', color: 'var(--rg-military, #DDD9A3)' },
  transition: { th: 'รัฐบาลเปลี่ยนผ่าน / ภาวะสงคราม', shortTh: 'เปลี่ยนผ่าน/สงคราม', en: 'Transitional / Wartime Government', color: 'var(--rg-transition, #A81982)' }
};

window.EWORLD_PROFILES = window.EWORLD_PROFILES || {};
Object.assign(window.EWORLD_PROFILES, {
  /* ===== เอเชียตะวันออกเฉียงใต้ (11 ประเทศ) ===== */
  '764': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'parl_mon', hasMap: 'th',
    detail: 'world/detail/th.js',   // การ์ดละเอียด (อธิบายไว้ที่หัวไฟล์ world/detail/card.js)
    mapTh: 'เปิดแผนที่รายเขต 77 จังหวัด', mapEn: 'Open the 77-province district map', mapYear: '2569',
    govDetailTh: 'ประชาธิปไตยอันมีพระมหากษัตริย์ทรงเป็นประมุข · รัฐสภา\u00a02\u00a0สภา',
    govDetailEn: 'Democratic regime with the King as Head of State · Bicameral parliament',
    headState: 'พระบาทสมเด็จพระวชิรเกล้าเจ้าอยู่หัว (รัชกาลที่ 10)', headStateEn: 'His Majesty King Maha Vajiralongkorn (Rama X)',
    headGov: 'นายกรัฐมนตรี อนุทิน ชาญวีรกูล', headGovEn: 'Prime Minister Anutin Charnvirakul',
    // บรรทัดหลัง \n = ตัวเล็กใต้ค่า · พรรคร่วมรัฐบาลเปลี่ยนได้เรื่อย ๆ แก้แล้วเปลี่ยนวันที่ทั้งที่นี่และ asOf ใน world/detail/th.js
    ruling: 'รัฐบาลผสม 14 พรรค นำโดยภูมิใจไทย ร่วมกับเพื่อไทย พลังประชารัฐ เศรษฐกิจ ไทยสร้างไทย เพื่อชาติไทย และพรรคที่มี ส.ส. 1 คนอีก 8 พรรค\nณ 29 ธ.ค. 2569 หลังรวมไทยสร้างชาติ (11\u00a0ธ.ค.) และประชาชาติ (15\u00a0ธ.ค.) ถอนตัว',
    rulingEn: 'Coalition of 14 parties led by Bhumjaithai, with Pheu Thai, Palang Pracharath, Economy, Thai Sang Thai, Pheu Chart Thai and 8 parties with one MP each\nAs of 29 Dec 2026, after United Thai Nation (11 Dec) and Prachachat (15 Dec) left',
    legislature: 'ส.ส. 500 (400 เขต + 100 บัญชีรายชื่อ) · ส.ว. 200', legislatureEn: 'House: 500 MPs (400 constituency + 100 party-list) · Senate: 200',
    lastElection: '8 ก.พ. 2569 (2026) — เลือกตั้ง ส.ส. ทั่วไป', lastElectionEn: '8 Feb 2026 — general election',
    summary: 'ใช้ระบบเลือกตั้งบัตร 2 ใบแบบคู่ขนาน (MMM) มีข้อมูลย้อนหลังครบ 28 ครั้งตั้งแต่ พ.ศ. 2476 ในเว็บนี้',
    summaryEn: 'Uses a two-ballot parallel system (MMM). This site covers all 28 general elections since 1933.'
  },
  '702': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'parl_rep', flag: '../stats/flags/sg.svg', hasMap: 'sg',
    detail: 'world/detail/sg.js',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (พรรคเดียวครองเสียงข้างมากต่อเนื่อง)', govDetailEn: 'Parliamentary republic (the same party has always held the majority)',
    headState: 'ประธานาธิบดี ธาร์มัน ชันมูการัตนัม', headStateEn: 'President Tharman Shanmugaratnam',
    headGov: 'นายกรัฐมนตรี ลอว์เรนซ์ หว่อง', headGovEn: 'Prime Minister Lawrence Wong',
    ruling: 'พรรคกิจประชาชน (PAP)', rulingEn: 'People\'s Action Party (PAP)',
    legislature: 'รัฐสภาสภาเดียว 97 ที่นั่งเลือกตั้ง (GRC + SMC)', legislatureEn: 'Unicameral parliament, 97 elected seats (GRC + SMC)',
    lastElection: '3 พ.ค. 2025 — PAP ชนะ 87/97 ที่นั่ง (65.57%), WP ได้ 10 ที่นั่ง', lastElectionEn: '3 May 2025: PAP won 87 of 97 seats (65.57%), WP 10 seats',
    summary: 'ระบบเวสต์มินสเตอร์ที่มีเขตเลือกตั้งแบบกลุ่ม (GRC) เพื่อรับรองสัดส่วนชนกลุ่มน้อย พรรค PAP เป็นรัฐบาลต่อเนื่องตั้งแต่ปี 1959',
    summaryEn: 'A Westminster system with group constituencies (GRCs) that guarantee minority representation. The PAP has governed since 1959.'
  },
  '458': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'parl_mon', hasMap: 'my',
    detail: 'world/detail/my.js', flag: '../stats/flags/my.svg',
    govDetailTh: 'สหพันธรัฐราชาธิปไตยภายใต้รัฐธรรมนูญ (ระบบกษัตริย์หมุนเวียน 9 สุลต่าน)', govDetailEn: 'Federal constitutional monarchy (the throne rotates among 9 state rulers)',
    headState: 'ยังดีเปอตวนอากง (สุลต่านอิบราฮิม แห่งยะโฮร์)', headStateEn: 'Yang di-Pertuan Agong (Sultan Ibrahim of Johor)',
    headGov: 'นายกรัฐมนตรี อันวาร์ อิบราฮิม', headGovEn: 'Prime Minister Anwar Ibrahim',
    ruling: 'รัฐบาลเอกภาพ (PH + BN + GPS + GRS)', rulingEn: 'Unity government (PH + BN + GPS + GRS)',
    legislature: 'สภาผู้แทนฯ (Dewan Rakyat) 222 · วุฒิสภา 70', legislatureEn: 'Dewan Rakyat 222 · Senate 70',
    lastElection: '19 พ.ย. 2022 (GE15) — สภาแขวนครั้งแรก PH 82, PN 74, BN 30, GPS 23', lastElectionEn: '19 Nov 2022 (GE15): the first hung parliament, PH 82, PN 74, BN 30, GPS 23',
    summary: 'สหพันธรัฐ 13 รัฐ + 3 เขตสหพันธรัฐ เลือกตั้งแบบแบ่งเขตเสียงมากสุดชนะ (FPTP) ประมุขหมุนเวียนวาระละ 5 ปี',
    summaryEn: 'A federation of 13 states and 3 federal territories. MPs are elected by first past the post (FPTP), and a new head of state takes over every 5 years.'
  },
  '360': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'pres', hasMap: 'id',
    detail: 'world/detail/id.js', flag: '../stats/flags/id.svg',
    govDetailTh: 'สาธารณรัฐเดี่ยวระบบประธานาธิบดี (ประชาธิปไตยใหญ่ลำดับ 3 ของโลก)', govDetailEn: 'Unitary presidential republic (the world\'s third-largest democracy)',
    headState: 'ประธานาธิบดี ปราโบโว ซูเบียนโต', headStateEn: 'President Prabowo Subianto',
    headGov: 'ประธานาธิบดี ปราโบโว ซูเบียนโต', headGovEn: 'President Prabowo Subianto',
    ruling: 'แนวร่วม KIM Plus (นำโดยพรรค Gerindra)', rulingEn: 'KIM Plus coalition (led by Gerindra)',
    legislature: 'สภาผู้แทนฯ (DPR) 580 · สภาภูมิภาค (DPD) 152', legislatureEn: 'House of Representatives (DPR) 580 · Regional council (DPD) 152',
    lastElection: '14 ก.พ. 2024 — ปราโบโวชนะรอบเดียว 58.59% (36/38 จังหวัด)', lastElectionEn: '14 Feb 2024: Prabowo won in one round with 58.59% (36 of 38 provinces)',
    summary: 'เลือกตั้ง ปธน. และสภาพร้อมกันวันเดียว (Pemilu) ผู้มีสิทธิกว่า 204 ล้านคน เกณฑ์ชนะ ปธน. รอบเดียวต้องเกิน 50% และเกิน 20% ในครึ่งหนึ่งของจังหวัด',
    summaryEn: 'The president and parliament are elected on the same day (Pemilu), with more than 204 million eligible voters. To win in one round a candidate needs over 50% nationwide and over 20% in half of the provinces.'
  },
  '608': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'pres', hasMap: 'ph',
    detail: 'world/detail/ph.js', flag: '../stats/flags/ph.svg',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (แยกเลือก ปธน. และ รอง ปธน. อิสระจากกัน)', govDetailEn: 'Presidential republic (president and vice president elected separately)',
    headState: 'ประธานาธิบดี เฟอร์ดินานด์ "บองบอง" มาร์กอส จูเนียร์', headStateEn: 'President Ferdinand "Bongbong" Marcos Jr.',
    headGov: 'ประธานาธิบดี บองบอง มาร์กอส', headGovEn: 'President Bongbong Marcos',
    ruling: 'พรรคสหพันธรัฐฟิลิปปินส์ (PFP) และแนวร่วม', rulingEn: 'Partido Federal ng Pilipinas (PFP) and allies',
    legislature: 'วุฒิสภา 24 · สภาผู้แทนฯ 316', legislatureEn: 'Senate 24 · House of Representatives 316',
    lastElection: '9 พ.ค. 2022 (ปธน.) — มาร์กอส 58.77% vs โรเบรโด 27.94% · พ.ค. 2025 (กลางเทอม)', lastElectionEn: '9 May 2022 (president): Marcos 58.77%, Robredo 27.94% · May 2025 (midterm)',
    summary: 'ปธน. ดำรงตำแหน่งได้สมัยเดียว 6 ปี เลือกตั้งโดยตรงแบบเสียงมากสุดชนะ (FPTP) พร้อมเลือกวุฒิสมาชิกครึ่งสภาทุก 3 ปี',
    summaryEn: 'The president serves a single 6-year term and is elected directly by plurality (FPTP). Half of the Senate is elected every 3 years.'
  },
  '704': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'one_party', hasMap: 'vn', flag: '../stats/flags/vn.svg',
    mapTh: 'เปิดแผนที่ 34 จังหวัด/นคร', mapEn: 'Open the map of 34 provinces and cities',
    govDetailTh: 'สาธารณรัฐสังคมนิยมรัฐพรรคเดียว', govDetailEn: 'One-party socialist republic',
    headState: 'ประธานาธิบดี โต เลิม (Tô Lâm)\nรับตำแหน่ง 7 เม.ย. 2026 และเป็นเลขาธิการใหญ่พรรคคอมมิวนิสต์ด้วย', headStateEn: 'President Tô Lâm\nIn office since 7 Apr 2026, also General Secretary of the Communist Party',
    headGov: 'นายกรัฐมนตรี เล มิญ ฮึง (Lê Minh Hưng)\nรับตำแหน่ง 7 เม.ย. 2026', headGovEn: 'Prime Minister Lê Minh Hưng\nIn office since 7 Apr 2026',
    ruling: 'พรรคคอมมิวนิสต์เวียดนาม (CPV)\nพรรคเดียวตามกฎหมาย', rulingEn: 'Communist Party of Vietnam (CPV)\nThe only legal party',
    legislature: 'สภาแห่งชาติ (Quốc hội) 500 ที่นั่ง วาระ 5 ปี\nพรรคคอมมิวนิสต์ 482 · ไม่สังกัดพรรค 18', legislatureEn: 'National Assembly (Quốc hội), 500 seats, five-year term\nCommunist Party 482 · non-party 18',
    lastElection: '15 มี.ค. 2026 (สภาแห่งชาติชุดที่ 16)\nผู้มาใช้สิทธิ 99.70% ตามตัวเลขทางการ', lastElectionEn: '15 Mar 2026 (16th National Assembly)\nOfficial turnout 99.70%',
    summary: 'ประชาชนเลือกผู้แทนสภาแห่งชาติจากรายชื่อที่แนวร่วมปิตุภูมิคัดกรองแล้ว จากนั้นสภาเป็นผู้เลือกประธานาธิบดีและนายกรัฐมนตรี',
    summaryEn: 'Voters choose National Assembly deputies from a list screened by the Fatherland Front. The assembly then elects the president and the prime minister.'
  },
  '418': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'one_party', hasMap: 'la', flag: '../stats/flags/la.svg',
    mapTh: 'เปิดแผนที่ 17 แขวง + นครหลวง', mapEn: 'Open the map of 17 provinces and the capital',
    govDetailTh: 'สาธารณรัฐประชาธิปไตยประชาชนรัฐพรรคเดียว', govDetailEn: 'One-party people\'s democratic republic',
    headState: 'ประธานประเทศ ทองลุน สีสุลิด\nได้รับเลือกอีกสมัย 23 มี.ค. 2026 และเป็นเลขาธิการใหญ่พรรคด้วย', headStateEn: 'President Thongloun Sisoulith\nRe-elected 23 Mar 2026, also General Secretary of the ruling party',
    headGov: 'นายกรัฐมนตรี สะเหลิมไซ กมมะสิด\nรับตำแหน่ง 5 ต.ค. 2026 ต่อจากสอนไซ สีพันดอน', headGovEn: 'Prime Minister Saleumxay Kommasith\nIn office since 5 Oct 2026, succeeding Sonexay Siphandone',
    ruling: 'พรรคประชาชนปฏิวัติลาว (LPRP)\nพรรคเดียวตามกฎหมาย', rulingEn: 'Lao People\'s Revolutionary Party (LPRP)\nThe only legal party',
    legislature: 'สภาแห่งชาติ 175 ที่นั่ง วาระ 5 ปี\nพรรคประชาชนปฏิวัติลาว 169 · อิสระ 6', legislatureEn: 'National Assembly, 175 seats, five-year term\nLPRP 169 · independents 6',
    lastElection: '22 ก.พ. 2026 (สภาแห่งชาติชุดที่ 10)\nผู้มาใช้สิทธิ 97.81% ตามตัวเลขทางการ', lastElectionEn: '22 Feb 2026 (10th National Assembly)\nOfficial turnout 97.81%',
    summary: 'ประชาชนเลือกสภาแห่งชาติทุก 5 ปี แต่มีพรรคเดียวตามกฎหมาย จากนั้นสภาเป็นผู้เลือกประธานประเทศและนายกรัฐมนตรี',
    summaryEn: 'Voters elect the National Assembly every five years, but only one party is legal. The assembly then elects the president and the prime minister.'
  },
  '116': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'parl_mon', hasMap: 'kh', flag: '../stats/flags/kh.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภา (พรรคเดียวครองอำนาจนำ)', govDetailEn: 'Constitutional monarchy · Parliamentary system (one dominant party)',
    headState: 'พระบาทสมเด็จพระบรมนาถ นโรดม สีหมุนี', headStateEn: 'King Norodom Sihamoni',
    headGov: 'นายกรัฐมนตรี ฮุน มาเนต', headGovEn: 'Prime Minister Hun Manet',
    ruling: 'พรรคประชาชนกัมพูชา (CPP)', rulingEn: 'Cambodian People\'s Party (CPP)',
    legislature: 'รัฐสภา 125 ที่นั่ง · วุฒิสภา 62 ที่นั่ง', legislatureEn: 'National Assembly 125 seats · Senate 62 seats',
    lastElection: '23 ก.ค. 2023 — พรรค CPP ชนะ 120/125 ที่นั่ง (พรรคฟุนซินเปกได้ 5 ที่นั่ง)', lastElectionEn: '23 Jul 2023: the CPP won 120 of 125 seats (FUNCINPEC won 5)',
    summary: 'เลือกตั้งระบบสัดส่วนบัญชีรายชื่อรายจังหวัด ฮุน มาเนต รับช่วงตำแหน่งนายกฯ ต่อจาก ฮุน เซน ในปี 2023',
    summaryEn: 'MPs are elected from proportional party lists in each province. Hun Manet took over as prime minister from Hun Sen in 2023.'
  },
  '104': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'military', hasMap: 'mm', flag: '../stats/flags/mm.svg',
    mapTh: 'เปิดแผนที่ 7 รัฐ 7 ภูมิภาค + เนปยีดอ', mapEn: 'Open the map of 7 states, 7 regions and Naypyidaw',
    govDetailTh: 'ระบบประธานาธิบดีที่กองทัพคุมอำนาจ (รัฐธรรมนูญ 2008)\nกองทัพยึดอำนาจเมื่อ 1 ก.พ. 2021', govDetailEn: 'Presidential system controlled by the military (2008 constitution)\nThe military seized power on 1 Feb 2021',
    headState: 'ประธานาธิบดี มิน อ่อง หล่าย\nผู้นำรัฐประหารปี 2021 สาบานตนเป็นประธานาธิบดี 10 เม.ย. 2026', headStateEn: 'President Min Aung Hlaing\nLeader of the 2021 coup, sworn in as president on 10 Apr 2026',
    headGov: 'ประธานาธิบดี มิน อ่อง หล่าย (เป็นหัวหน้ารัฐบาลเอง)\nผู้บัญชาการทหารสูงสุดคือ พล.อ. เย วิน อู ตั้งแต่ 30 มี.ค. 2026', headGovEn: 'President Min Aung Hlaing (also heads the government)\nGen. Ye Win Oo has been commander-in-chief since 30 Mar 2026',
    ruling: 'พรรค USDP ที่กองทัพหนุนหลัง', rulingEn: 'USDP, backed by the military',
    legislature: 'สภาผู้แทนราษฎร 440 ที่นั่ง · สภาชนชาติ 224 ที่นั่ง\nกองทัพแต่งตั้งสมาชิกเอง 1 ใน 4 ของทั้งสองสภา', legislatureEn: 'Lower house 440 seats · upper house 224 seats\nThe military appoints a quarter of both houses',
    lastElection: '28 ธ.ค. 2025, 11 ม.ค. และ 25 ม.ค. 2026\nลงคะแนนได้ 263 จาก 330 อำเภอ', lastElectionEn: '28 Dec 2025, 11 Jan and 25 Jan 2026\nVoting took place in 263 of 330 townships',
    summary: 'พรรค NLD ที่ชนะการเลือกตั้งปี 2020 ถูกยุบในปี 2023 กองทัพจึงจัดการเลือกตั้งโดยไม่มีคู่แข่งหลัก แล้วสภาชุดใหม่เลือกผู้นำรัฐประหารเป็นประธานาธิบดี',
    summaryEn: 'The NLD, which won the 2020 election, was dissolved in 2023. The military then held an election without its main rival, and the new parliament chose the coup leader as president.'
  },
  '096': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'abs_mon', hasMap: 'bn', flag: '../stats/flags/bn.svg', mapTh: 'เปิดแผนที่ 4 เขต (38 ตำบล)', mapEn: 'Open map of 4 districts (38 mukims)',
    flag: '../stats/flags/bn.svg',
    govDetailTh: 'สมบูรณาญาสิทธิราชย์ (สุลต่านทรงเป็นทั้งประมุขและนายกรัฐมนตรี)', govDetailEn: 'Absolute monarchy (the sultan is both head of state and prime minister)',
    headState: 'สมเด็จพระราชาธิบดีฮัจญี ฮัสซานัล โบลเกียห์', headStateEn: 'Sultan Haji Hassanal Bolkiah',
    headGov: 'สุลต่านฮัสซานัล โบลเกียห์', headGovEn: 'Sultan Hassanal Bolkiah',
    ruling: 'ราชวงศ์โบลเกียห์ (ไม่มีพรรคการเมืองที่แข่งขัน)', rulingEn: 'House of Bolkiah (no competing political parties)',
    legislature: 'สภานิติบัญญัติ (แต่งตั้งโดยสุลต่าน)', legislatureEn: 'Legislative Council (appointed by the sultan)',
    lastElection: 'ไม่มีการเลือกตั้งระดับชาติตั้งแต่ 20 มี.ค. 1965', lastElectionEn: 'No national election since 20 Mar 1965',
    summary: 'ประเทศเดียวในอาเซียนที่ปกครองด้วยระบอบสมบูรณาญาสิทธิราชย์เต็มรูปแบบภายใต้หลักปรัชญา MIB',
    summaryEn: 'The only ASEAN country ruled as a full absolute monarchy, under the MIB (Malay Islamic Monarchy) philosophy.'
  },
  '626': {
    subTh: 'เอเชียตะวันออกเฉียงใต้', subEn: 'Southeast Asia', gov: 'semi_pres', flag: '../stats/flags/tl.svg', hasMap: 'tl',
    govDetailTh: 'สาธารณรัฐประชาธิปไตยกึ่งประธานาธิบดี (ประชาธิปไตยเสรีที่สุดในอาเซียน)', govDetailEn: 'Semi-presidential democratic republic (the freest democracy in ASEAN)',
    headState: 'ประธานาธิบดี โจเซ รามอส-ฮอร์ตา', headStateEn: 'President José Ramos-Horta',
    headGov: 'นายกรัฐมนตรี ซานานา กุสเมา', headGovEn: 'Prime Minister Xanana Gusmão',
    ruling: 'แนวร่วม CNRT + PD', rulingEn: 'CNRT + PD coalition',
    legislature: 'รัฐสภาแห่งชาติ 65 ที่นั่ง (สัดส่วนบัญชีรายชื่อทั้งประเทศ)', legislatureEn: 'National Parliament 65 seats (nationwide proportional lists)',
    lastElection: 'พ.ค. 2023 (สภา) — CNRT ชนะ 31/65 ที่นั่ง · เม.ย. 2022 (ปธน.)', lastElectionEn: 'May 2023 (parliament): CNRT won 31 of 65 seats · Apr 2022 (president)',
    summary: 'ประเทศเอกราชใหม่สุดในเอเชีย (ปี 2002) จัดการเลือกตั้งเสรีและยุติธรรมต่อเนื่องทั้งระบบ ปธน. และสภาสัดส่วน',
    summaryEn: 'Asia\'s newest independent country (2002). It has held a steady run of free and fair elections, both for president and for its proportional parliament.'
  },

  /* ===== เอเชียตะวันออก (6 ประเทศ/ดินแดน) ===== */
  '392': {
    subTh: 'เอเชียตะวันออก', subEn: 'East Asia', gov: 'parl_mon', hasMap: 'jp',
    detail: 'world/detail/jp.js', flag: '../stats/flags/jp.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภา 2 สภา (สภาไดเอต)', govDetailEn: 'Constitutional monarchy · Bicameral parliament (the Diet)',
    headState: 'สมเด็จพระจักรพรรดินารูฮิโตะ', headStateEn: 'Emperor Naruhito',
    headGov: 'นายกรัฐมนตรี ซานาเอะ ทาคาอิจิ', headGovEn: 'Prime Minister Sanae Takaichi',
    ruling: 'พรรคเสรีประชาธิปไตย (LDP)', rulingEn: 'Liberal Democratic Party (LDP)',
    legislature: 'สภาผู้แทนฯ 465 (289 เขต + 176 สัดส่วน) · วุฒิสภา 248', legislatureEn: 'House of Representatives 465 (289 districts + 176 proportional) · House of Councillors 248',
    lastElection: '8 ก.พ. 2026 — LDP ชนะถล่มทลาย 316/465 ที่นั่ง (เกิน 2 ใน 3)', lastElectionEn: '8 Feb 2026: LDP landslide, 316 of 465 seats (more than two thirds)',
    summary: 'ระบบบัตร 2 ใบแบบคู่ขนาน 47 จังหวัด มีแผนที่รายจังหวัดและผลครบ 289 เขตทั้งปี 2024 และ 2026 ในเว็บนี้',
    summaryEn: 'A parallel two-ballot system across 47 prefectures. This site has a prefecture map and the results of all 289 districts for both 2024 and 2026.'
  },
  '410': {
    subTh: 'เอเชียตะวันออก', subEn: 'East Asia', gov: 'pres', hasMap: 'kr',
    detail: 'world/detail/kr.js', flag: '../stats/flags/kr.svg',
    govDetailTh: 'สาธารณรัฐประชาธิปไตยระบบประธานาธิบดี (วาระเดียว 5 ปี)', govDetailEn: 'Presidential democratic republic (single 5-year term)',
    headState: 'ประธานาธิบดี อี แจ-มยอง', headStateEn: 'President Lee Jae-myung',
    headGov: 'ประธานาธิบดี อี แจ-มยอง', headGovEn: 'President Lee Jae-myung',
    ruling: 'พรรคประชาธิปไตยเกาหลี (DPK)', rulingEn: 'Democratic Party of Korea (DPK)',
    legislature: 'สมัชชาแห่งชาติ 300 ที่นั่ง (254 เขต + 46 สัดส่วน)', legislatureEn: 'National Assembly 300 seats (254 districts + 46 proportional)',
    lastElection: '3 มิ.ย. 2025 (ปธน.) — อี แจ-มยอง ชนะ 49.42% เหนือ คิม มุน-ซู 41.15%', lastElectionEn: '3 Jun 2025 (president): Lee Jae-myung won 49.42%, Kim Moon-soo 41.15%',
    summary: 'เลือกตั้ง ปธน. ก่อนกำหนดหลังถอดถอน ยุน ซอก-ยอล มีแผนที่ผลครบ 17 จังหวัด/มหานครในเว็บนี้',
    summaryEn: 'A snap presidential election followed the removal of Yoon Suk Yeol from office. This site maps the results in all 17 provinces and metropolitan cities.'
  },
  '158': {
    subTh: 'เอเชียตะวันออก', subEn: 'East Asia', gov: 'semi_pres', hasMap: 'tw',
    detail: 'world/detail/tw.js', flag: '../stats/flags/tw.svg',
    govDetailTh: 'สาธารณรัฐประชาธิปไตยกึ่งประธานาธิบดี (สาธารณรัฐจีน)', govDetailEn: 'Semi-presidential democratic republic (Republic of China)',
    headState: 'ประธานาธิบดี ไล่ ชิงเต๋อ (วิลเลียม ไล่)', headStateEn: 'President Lai Ching-te (William Lai)',
    headGov: 'นายกรัฐมนตรี โจว หรงไท่', headGovEn: 'Premier Cho Jung-tai',
    ruling: 'พรรคประชาธิปไตยก้าวหน้า (DPP · รัฐบาลเสียงข้างน้อยในสภา)', rulingEn: 'Democratic Progressive Party (DPP · minority in the legislature)',
    legislature: 'สภานิติบัญญัติ (Legislative Yuan) 113 ที่นั่ง', legislatureEn: 'Legislative Yuan 113 seats',
    lastElection: '13 ม.ค. 2024 — ไล่ ชิงเต๋อ (DPP) 40.05% ชนะ KMT 33.49% และ TPP 26.46%', lastElectionEn: '13 Jan 2024: Lai Ching-te (DPP) 40.05%, KMT 33.49%, TPP 26.46%',
    summary: 'ประชาธิปไตยชั้นนำในเอเชีย เลือกตั้ง ปธน. และสภาพร้อมกันทุก 4 ปี มีแผนที่ครบ 22 เมือง/เทศมณฑลในเว็บนี้',
    summaryEn: 'One of Asia\'s leading democracies. The president and the legislature are elected together every 4 years. This site maps all 22 cities and counties.'
  },
  '156': {
    subTh: 'เอเชียตะวันออก', subEn: 'East Asia', gov: 'one_party', hasMap: 'cn', flag: '../stats/flags/cn.svg',
    mapTh: 'เปิดแผนที่ 33 มณฑล/เขต', mapEn: 'Open the map of 33 provinces and regions',
    govDetailTh: 'สาธารณรัฐประชาชนรัฐพรรคเดียว', govDetailEn: 'One-party people\'s republic',
    headState: 'ประธานาธิบดี สี จิ้นผิง\nสมัยที่ 3 ตั้งแต่ มี.ค. 2023 และเป็นเลขาธิการใหญ่พรรคคอมมิวนิสต์ด้วย', headStateEn: 'President Xi Jinping\nThird term since Mar 2023, also General Secretary of the Communist Party',
    headGov: 'นายกรัฐมนตรี หลี่ เฉียง\nรับตำแหน่ง มี.ค. 2023', headGovEn: 'Premier Li Qiang\nIn office since Mar 2023',
    ruling: 'พรรคคอมมิวนิสต์จีน (CCP)\nพรรคเล็กอีก 8 พรรคต้องยอมรับการนำของพรรคคอมมิวนิสต์', rulingEn: 'Chinese Communist Party (CCP)\nEight minor parties must accept its leadership',
    legislature: 'สภาประชาชนแห่งชาติ (NPC) วาระ 5 ปี\nมีผู้แทน 2,977 คนเมื่อเริ่มวาระ', legislatureEn: 'National People\'s Congress (NPC), five-year term\n2,977 deputies at the start of the term',
    lastElection: 'ธ.ค. 2022 – ม.ค. 2023 (NPC ชุดที่ 14) เลือกทางอ้อม\nชุดต่อไปเลือกปลายปี 2027 ถึงต้นปี 2028', lastElectionEn: 'Dec 2022 – Jan 2023 (14th NPC), indirect\nThe next one is due in late 2027 to early 2028',
    summary: 'ไม่มีการเลือกตั้งระดับชาติโดยตรง ประชาชนเลือกได้แค่สภาประชาชนระดับอำเภอและตำบล จากนั้นสภาแต่ละชั้นเลือกชั้นที่สูงกว่าจนถึง NPC',
    summaryEn: 'There is no direct national election. Voters only elect county and township congresses, and each level then picks the one above it, up to the NPC.'
  },
  '408': {
    subTh: 'เอเชียตะวันออก', subEn: 'East Asia', gov: 'one_party', hasMap: 'kp', flag: '../stats/flags/kp.svg',
    mapTh: 'เปิดแผนที่ 9 จังหวัด + 4 นครพิเศษ', mapEn: 'Open the map of 9 provinces and 4 special cities',
    govDetailTh: 'รัฐพรรคเดียวแบบอำนาจเบ็ดเสร็จ\nตระกูลคิมปกครองต่อเนื่องเป็นรุ่นที่ 3', govDetailEn: 'Totalitarian one-party state\nNow ruled by the third generation of the Kim family',
    headState: 'ประธานคณะกรรมการกิจการแห่งรัฐ คิม จ็อง-อึน\nผู้นำสูงสุดตั้งแต่ปี 2011 และเลขาธิการใหญ่พรรคแรงงานเกาหลี', headStateEn: 'President of State Affairs Kim Jong Un\nSupreme leader since 2011 and General Secretary of the Workers\' Party',
    headGov: 'นายกรัฐมนตรี พัก แท-ซ็อง\nดำรงตำแหน่งตั้งแต่ 29 ธ.ค. 2024', headGovEn: 'Premier Pak Thae-song\nIn office since 29 Dec 2024',
    ruling: 'พรรคแรงงานเกาหลี (WPK)', rulingEn: 'Workers\' Party of Korea (WPK)',
    legislature: 'สมัชชาประชาชนสูงสุด 687 ที่นั่ง\nพรรคแรงงานเกาหลีได้ 671 ที่นั่ง', legislatureEn: 'Supreme People\'s Assembly, 687 seats\nThe Workers\' Party holds 671',
    lastElection: '15 มี.ค. 2026\nบัตรมีชื่อผู้สมัครคนเดียวทุกเขต ทางการระบุว่ามีผู้มาใช้สิทธิ์ 99.99%', lastElectionEn: '15 Mar 2026\nOne name on every ballot; officially reported turnout of 99.99%',
    summary: 'ผู้นำสูงสุดคุมทั้งพรรค รัฐบาล และกองทัพ ผลเลือกตั้งปี 2026 ที่ทางการประกาศมีเสียงเห็นชอบ 99.93% ไม่เห็นชอบ 0.07% เป็นครั้งแรกนับจากปี 1957 ที่สื่อของรัฐรายงานว่ามีเสียงไม่เห็นชอบในการเลือกตั้งสภา',
    summaryEn: 'The supreme leader controls the party, the government and the army. The official 2026 result was 99.93% in favour and 0.07% against, the first opposing votes state media has reported in an assembly election since 1957.'
  },
  '496': {
    subTh: 'เอเชียตะวันออก', subEn: 'East Asia', gov: 'semi_pres', hasMap: 'mn', flag: '../stats/flags/mn.svg',
    govDetailTh: 'สาธารณรัฐประชาธิปไตยกึ่งประธานาธิบดี (ประชาธิปไตยกลางเอเชียเหนือ)', govDetailEn: 'Semi-presidential democratic republic (a democracy in the heart of northern Asia)',
    headState: 'รักษาการประธานาธิบดี ซันดากิน เบียมบาซ็อกต์ (ตั้งแต่ 19 พ.ย. 2026)', headStateEn: 'Acting President Sandagiin Byambatsogt (since 19 Nov 2026)',
    headGov: 'นายกรัฐมนตรี เนียม-โอโซริน อุชรัล (ตั้งแต่ 30 มี.ค. 2026)', headGovEn: 'Prime Minister Nyam-Osoryn Uchral (since 30 Mar 2026)',
    ruling: 'พรรคประชาชนมองโกเลีย (MPP) และรัฐบาลผสม', rulingEn: 'Mongolian People\'s Party (MPP) and coalition partners',
    legislature: 'สภาเกรตฮูรัล 126 ที่นั่ง (78 เขต + 48 สัดส่วน)', legislatureEn: 'State Great Khural 126 seats (78 districts + 48 proportional)',
    lastElection: '28 มิ.ย. 2024 — พรรค MPP ชนะ 68/126 ที่นั่ง, พรรค DP ได้ 42 ที่นั่ง', lastElectionEn: '28 Jun 2024: MPP won 68 of 126 seats, the Democratic Party (DP) 42',
    summary: 'เพิ่งปฏิรูปขยายสภาจาก 76 เป็น 126 ที่นั่งในเลือกตั้งปี 2024 เพื่อเพิ่มสัดส่วนผู้แทนแบบบัญชีรายชื่อ',
    summaryEn: 'Parliament grew from 76 to 126 seats at the 2024 election to bring in more party-list members.'
  },

  /* ===== เอเชียใต้ (8 ประเทศ) ===== */
  '356': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'parl_rep', hasMap: 'in',
    detail: 'world/detail/in.js', flag: '../stats/flags/in.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐระบบรัฐสภา (ประชาธิปไตยที่ใหญ่ที่สุดในโลก)', govDetailEn: 'Federal parliamentary republic (the world\'s largest democracy)',
    headState: 'ประธานาธิบดี เทราปที มุรมู', headStateEn: 'President Droupadi Murmu',
    headGov: 'นายกรัฐมนตรี นเรนทรา โมดี', headGovEn: 'Prime Minister Narendra Modi',
    ruling: 'พันธมิตร NDA (นำโดยพรรค BJP)', rulingEn: 'NDA alliance (led by the BJP)',
    legislature: 'โลกสภา (Lok Sabha) 543 · ราชยสภา 245', legislatureEn: 'Lok Sabha 543 · Rajya Sabha 245',
    lastElection: 'เม.ย.–มิ.ย. 2024 — NDA 293 ที่นั่ง (BJP 240) vs INDIA 234 ที่นั่ง', lastElectionEn: 'Apr–Jun 2024: NDA 293 seats (BJP 240), INDIA alliance 234',
    summary: 'สหพันธรัฐ 28 รัฐ + 8 ดินแดนสหภาพ มีแผนที่ผลเลือกตั้ง Lok Sabha 2024 ครบ 36 รัฐ/ดินแดนในเว็บนี้',
    summaryEn: 'A federation of 28 states and 8 union territories. This site maps the 2024 Lok Sabha results in all 36.'
  },
  '586': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'parl_rep', hasMap: 'pk', flag: '../stats/flags/pk.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐอิสลามระบบรัฐสภา (4 แคว้น)', govDetailEn: 'Federal Islamic republic with a parliamentary system (4 provinces)',
    headState: 'ประธานาธิบดี อาซิฟ อาลี ซาร์ดารี', headStateEn: 'President Asif Ali Zardari',
    headGov: 'นายกรัฐมนตรี เชห์บาซ ชารีฟ', headGovEn: 'Prime Minister Shehbaz Sharif',
    ruling: 'รัฐบาลผสม PML-N + PPP', rulingEn: 'PML-N + PPP coalition',
    legislature: 'สมัชชาแห่งชาติ 336 ที่นั่ง (266 เขต + 70 โควตา) · วุฒิสภา 96', legislatureEn: 'National Assembly 336 seats (266 districts + 70 reserved) · Senate 96',
    lastElection: '8 ก.พ. 2024 — ผู้สมัครอิสระสาย PTI ได้ 93, PML-N 75, PPP 54 ที่นั่ง', lastElectionEn: '8 Feb 2024: PTI-backed independents won 93 seats, PML-N 75, PPP 54',
    summary: 'สหพันธรัฐ 4 แคว้น (ปัญจาบ, สินธ์, ไคเบอร์ฯ, บาโลจิสถาน) การเมืองมีบทบาทสูงทั้งจากพรรคการเมืองและกองทัพ',
    summaryEn: 'A federation of 4 provinces (Punjab, Sindh, Khyber Pakhtunkhwa and Balochistan). Both the parties and the military play a large role in politics.'
  },
  '050': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'parl_rep', hasMap: 'bd', flag: '../stats/flags/bd.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (สภาเดียว 350 ที่นั่ง)', govDetailEn: 'Parliamentary republic (single chamber, 350 seats)',
    headState: 'ประธานาธิบดี เมียร์ซา ฟัครุล อิสลาม อาลัมกีร์', headStateEn: 'President Mirza Fakhrul Islam Alamgir',
    headGov: 'นายกรัฐมนตรี ทาริก เราะห์มาน (BNP)', headGovEn: 'Prime Minister Tarique Rahman (BNP)',
    ruling: 'พรรคชาตินิยมบังกลาเทศ (BNP)', rulingEn: 'Bangladesh Nationalist Party (BNP)',
    legislature: 'จาติยา สังสัด 350 ที่นั่ง (300 เขต + 50 โควตาหญิง)', legislatureEn: 'Jatiya Sangsad 350 seats (300 districts + 50 reserved for women)',
    lastElection: '12 ก.พ. 2026 — พรรค BNP ชนะถล่มทลายหลังการลุกฮือปี 2024 และรัฐบาลเฉพาะกาล', lastElectionEn: '12 Feb 2026: BNP landslide after the 2024 uprising and an interim government',
    summary: 'กลับมาจัดการเลือกตั้งทั่วไปครั้งประวัติศาสตร์ในปี 2026 พร้อมประชามติปฏิรูปรัฐธรรมนูญหลังสิ้นสุดยุค ชีค ฮาซินา',
    summaryEn: 'The historic 2026 general election was held together with a referendum on constitutional reform, after the end of the Sheikh Hasina era.'
  },
  '144': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'semi_pres', hasMap: 'lk', flag: '../stats/flags/lk.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดี (เลือก ปธน. ด้วยระบบจัดลำดับความชอบ)', govDetailEn: 'Semi-presidential republic (president elected by ranked preferences)',
    headState: 'ประธานาธิบดี อนุรา กุมาระ ทิสสานายาเก', headStateEn: 'President Anura Kumara Dissanayake',
    headGov: 'นายกรัฐมนตรี ฮารินี อมรสุริยา', headGovEn: 'Prime Minister Harini Amarasuriya',
    ruling: 'แนวร่วมพลังประชาชนแห่งชาติ (NPP)', rulingEn: 'National People\'s Power (NPP)',
    legislature: 'รัฐสภา 225 ที่นั่ง (สัดส่วนรายเขต 196 + บัญชีชาติ 29)', legislatureEn: 'Parliament 225 seats (196 proportional by district + 29 national list)',
    lastElection: 'ก.ย. 2024 (ปธน.) NPP ชนะ · พ.ย. 2024 (สภา) NPP กวาด 159/225 ที่นั่ง', lastElectionEn: 'Sep 2024 (president): NPP won · Nov 2024 (parliament): NPP won 159 of 225 seats',
    summary: 'พลิกโฉมการเมืองครั้งประวัติศาสตร์ในปี 2024 เมื่อแนวร่วม NPP ชนะทั้งทำเนียบ ปธน. และครองเสียงข้างมากเกิน 2 ใน 3 ในสภา',
    summaryEn: 'A historic political shift in 2024: the NPP won the presidency and then more than two thirds of parliament.'
  },
  '524': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'parl_rep', hasMap: 'np', flag: '../stats/flags/np.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐประชาธิปไตยระบบรัฐสภา (7 จังหวัด)', govDetailEn: 'Federal democratic republic with a parliamentary system (7 provinces)',
    headState: 'ประธานาธิบดี ราม จันทรา เปาเดล', headStateEn: 'President Ram Chandra Paudel',
    headGov: 'นายกรัฐมนตรี บาเลนทรา ชาห์ (Balen)', headGovEn: 'Prime Minister Balendra Shah (Balen)',
    ruling: 'พรรคราษฎริยะ สวตันตระ (RSP)', rulingEn: 'Rastriya Swatantra Party (RSP)',
    legislature: 'สภาผู้แทนฯ 275 (165 เขต + 110 สัดส่วน) · สภาแห่งชาติ 59', legislatureEn: 'House of Representatives 275 (165 districts + 110 proportional) · National Assembly 59',
    lastElection: '5 มี.ค. 2026 — พรรค RSP ของอดีตผู้ว่าฯ กาฐมาณฑุ บาเลน ชาห์ ชนะถล่มทลาย', lastElectionEn: '5 Mar 2026: landslide for the RSP of former Kathmandu mayor Balen Shah',
    summary: 'หลังการประท้วงของคนรุ่นใหม่ปี 2025 เนปาลจัดการเลือกตั้งต้นปี 2026 ส่งพรรคคนรุ่นใหม่ RSP ก้าวขึ้นเป็นรัฐบาลเสียงข้างมาก',
    summaryEn: 'After youth-led protests in 2025, Nepal held an election in early 2026 that gave the RSP, a party of the younger generation, a majority government.'
  },
  '064': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'parl_mon', hasMap: 'bt', flag: '../stats/flags/bt.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภา 2 สภา (เลือกตั้ง 2 รอบ)', govDetailEn: 'Constitutional monarchy · Bicameral parliament (two-round elections)',
    headState: 'สมเด็จพระราชาธิบดีจิกมี เคเซอร์ นัมเกล วังชุก', headStateEn: 'King Jigme Khesar Namgyel Wangchuck',
    headGov: 'นายกรัฐมนตรี เชอริง ตอบเกย์', headGovEn: 'Prime Minister Tshering Tobgay',
    ruling: 'พรรคประชาธิปไตยประชาชน (PDP)', rulingEn: 'People\'s Democratic Party (PDP)',
    legislature: 'สภาผู้แทนฯ 47 ที่นั่ง · สภาแห่งชาติ (ไม่สังกัดพรรค) 25 ที่นั่ง', legislatureEn: 'National Assembly 47 seats · National Council (non-partisan) 25 seats',
    lastElection: 'ม.ค. 2024 — พรรค PDP ชนะ 30/47 ที่นั่ง, พรรค BTP ได้ 17 ที่นั่ง', lastElectionEn: 'Jan 2024: PDP won 30 of 47 seats, BTP 17',
    summary: 'เปลี่ยนผ่านจากสมบูรณาญาสิทธิ์สู่ประชาธิปไตยอย่างสันติในปี 2008 ใช้ระบบคัดเลือก 2 พรรคเข้ารอบชิงในรอบที่สอง',
    summaryEn: 'Bhutan moved peacefully from absolute monarchy to democracy in 2008. A first round picks the 2 parties that compete in the second.'
  },
  '462': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'pres', hasMap: 'mv', flag: '../stats/flags/mv.svg',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (ประเทศหมู่เกาะในมหาสมุทรอินเดีย)', govDetailEn: 'Presidential republic (island nation in the Indian Ocean)',
    headState: 'ประธานาธิบดี โมฮาเหม็ด มุยซู', headStateEn: 'President Mohamed Muizzu',
    headGov: 'ประธานาธิบดี โมฮาเหม็ด มุยซู', headGovEn: 'President Mohamed Muizzu',
    ruling: 'พรรคสภาประชาชนแห่งชาติ (PNC)', rulingEn: 'People\'s National Congress (PNC)',
    legislature: 'สภาประชาชน (People\'s Majlis) 93 ที่นั่ง', legislatureEn: 'People\'s Majlis 93 seats',
    lastElection: 'ก.ย. 2023 (ปธน.) มุยซูชนะ 54% · เม.ย. 2024 (สภา) PNC กวาด 66/93 ที่นั่ง', lastElectionEn: 'Sep 2023 (president): Muizzu won 54% · Apr 2024 (parliament): PNC won 66 of 93 seats',
    summary: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบทุก 5 ปี และเลือกตั้งสภาผู้แทนฯ แบบแบ่งเขต 93 เขต',
    summaryEn: 'The president is elected directly in 2 rounds every 5 years, and MPs are elected in 93 districts.'
  },
  '004': {
    subTh: 'เอเชียใต้', subEn: 'South Asia', gov: 'theocracy', hasMap: 'af', flag: '../stats/flags/af.svg', mapTh: 'เปิดแผนที่ 34 จังหวัด (398 อำเภอ)', mapEn: 'Open map of 34 provinces (398 districts)',
    flag: '../stats/flags/af.svg',
    govDetailTh: 'เอมิเรตอิสลามภายใต้การปกครองของกลุ่มตาลีบัน (ไม่มีรัฐสภา/เลือกตั้ง)', govDetailEn: 'Islamic emirate under Taliban rule (no parliament or elections)',
    headState: 'ผู้นำสูงสุด ฮิบาตุลเลาะห์ อาคุนด์ซาดา', headStateEn: 'Supreme Leader Hibatullah Akhundzada',
    headGov: 'นายกรัฐมนตรี ฮัสซัน อาคุนด์', headGovEn: 'Prime Minister Hasan Akhund',
    ruling: 'กลุ่มตาลีบัน (เอมิเรตอิสลามแห่งอัฟกานิสถาน)', rulingEn: 'Taliban (Islamic Emirate of Afghanistan)',
    legislature: 'ไม่มีรัฐสภาจากการเลือกตั้ง (ยุบสภาตั้งแต่ ส.ค. 2021)', legislatureEn: 'No elected parliament (dissolved in Aug 2021)',
    lastElection: 'ไม่มีการเลือกตั้งนับตั้งแต่ตาลีบันกลับเข้ายึดอำนาจในเดือน ส.ค. 2021', lastElectionEn: 'No elections since the Taliban retook power in Aug 2021',
    summary: 'ปกครองตามกฎหมายชารีอะห์ภายใต้ผู้นำสูงสุดและสภาผู้นำตาลีบัน รัสเซียเป็นประเทศแรกที่รับรองรัฐบาลนี้อย่างเป็นทางการ (ก.ค. 2025) แต่ UN ยังไม่รับรอง',
    summaryEn: 'Sharia law applies under the supreme leader and the Taliban leadership council. Russia became the first country to formally recognise the government, in July 2025. The UN still has not.'
  },

  /* ===== เอเชียกลาง (5 ประเทศ) ===== */
  '398': {
    subTh: 'เอเชียกลาง', subEn: 'Central Asia', gov: 'pres', hasMap: 'kz', flag: '../stats/flags/kz.svg',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (วาระเดียว 7 ปี · รัฐธรรมนูญใหม่ใช้ตั้งแต่ 1 ก.ค. 2026)', govDetailEn: 'Presidential republic (single 7-year term · new constitution in force since 1 Jul 2026)',
    headState: 'ประธานาธิบดี คัสซิม-โจมาร์ต โตคาเยฟ', headStateEn: 'President Kassym-Jomart Tokayev',
    headGov: 'นายกรัฐมนตรี โอลจาส เบคเตนอฟ', headGovEn: 'Prime Minister Olzhas Bektenov',
    ruling: 'พรรคอาดิเลต (Adilet · สืบต่อจากพรรคอามานัต)', rulingEn: 'Adilet party (successor to Amanat)',
    legislature: 'สภาเดียว คูรุลไต (Kurultai) 145 ที่นั่ง (สัดส่วนทั้งหมด · เกณฑ์ 5%)', legislatureEn: 'Single chamber, the Kurultai: 145 seats (all proportional · 5% threshold)',
    lastElection: '23 ส.ค. 2026 (สภา) พรรค Adilet 110/145 ที่นั่ง (71.2%) · พ.ย. 2022 (ปธน.) โตคาเยฟ 81.3%', lastElectionEn: '23 Aug 2026 (parliament): Adilet 110 of 145 seats (71.2%) · Nov 2022 (president): Tokayev 81.3%',
    summary: 'ประเทศใหญ่สุดในเอเชียกลาง ประชามติ มี.ค. 2026 รับรัฐธรรมนูญใหม่ ยุบวุฒิสภาเหลือสภาเดียว และตั้งตำแหน่งรองประธานาธิบดีขึ้นอีกครั้ง',
    summaryEn: 'The largest country in Central Asia. A March 2026 referendum approved a new constitution that replaced the two-chamber parliament with a single one and brought back the post of vice president.'
  },
  '860': {
    subTh: 'เอเชียกลาง', subEn: 'Central Asia', gov: 'pres', flag: '../stats/flags/uz.svg', hasMap: 'uz',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (อำนาจบริหารรวมศูนย์ที่ ปธน.)', govDetailEn: 'Presidential republic (executive power concentrated in the president)',
    headState: 'ประธานาธิบดี ชัฟคัต เมียร์ซิโยเยฟ', headStateEn: 'President Shavkat Mirziyoyev',
    headGov: 'นายกรัฐมนตรี อับดุลลา อาริพอฟ', headGovEn: 'Prime Minister Abdulla Aripov',
    ruling: 'พรรคเสรีประชาธิปไตยอุซเบกิสถาน (O\'zLiDeP)', rulingEn: 'Uzbekistan Liberal Democratic Party (O\'zLiDeP)',
    legislature: 'สภานิติบัญญัติ 150 (75 เขต + 75 สัดส่วน) · วุฒิสภา 65', legislatureEn: 'Legislative Chamber 150 (75 districts + 75 proportional) · Senate 65',
    lastElection: 'ก.ค. 2023 (ปธน.) เมียร์ซิโยเยฟ 87.7% · ต.ค. 2024 (สภา) O\'zLiDeP 64/150 ที่นั่ง', lastElectionEn: 'Jul 2023 (president): Mirziyoyev 87.7% · Oct 2024 (parliament): O\'zLiDeP 64 of 150 seats',
    summary: 'เริ่มใช้ระบบเลือกตั้งสภาแบบผสม (75 เขต + 75 สัดส่วน) ครั้งแรกในปี 2024 ทุกพรรคในสภาเป็นพรรคสายสนับสนุนรัฐบาล',
    summaryEn: 'A mixed voting system (75 districts + 75 proportional) was used for the first time in 2024. Every party in parliament supports the government.'
  },
  '795': {
    subTh: 'เอเชียกลาง', subEn: 'Central Asia', gov: 'pres', flag: '../stats/flags/tm.svg', hasMap: 'tm',
    govDetailTh: 'สาธารณรัฐประธานาธิบดีอำนาจเบ็ดเสร็จ (พรรคเดียวครองอำนาจนำ)', govDetailEn: 'Authoritarian presidential republic (one dominant party)',
    headState: 'ประธานาธิบดี เซอร์ดาร์ เบอร์ดีมูคาเมดอฟ', headStateEn: 'President Serdar Berdimuhamedow',
    headGov: 'ประธานาธิบดี (ควบหัวหน้ารัฐบาล)', headGovEn: 'President Serdar Berdimuhamedow (also heads the government)',
    ruling: 'พรรคประชาธิปไตยเติร์กเมนิสถาน', rulingEn: 'Democratic Party of Turkmenistan',
    legislature: 'สภาเมจลิส 125 ที่นั่ง · สภาประชาชน (นำโดยอดีต ปธน.)', legislatureEn: 'Mejlis 125 seats · People\'s Council (led by the former president)',
    lastElection: 'มี.ค. 2022 (ปธน.) เซอร์ดาร์ชนะ 73% · มี.ค. 2023 (สภา)', lastElectionEn: 'Mar 2022 (president): Serdar won 73% · Mar 2023 (parliament)',
    summary: 'รัฐที่มีความเป็นกลางถาวร อำนาจทางการเมืองสืบทอดภายในตระกูลเบอร์ดีมูคาเมดอฟ ไม่มีฝ่ายค้านอิสระ',
    summaryEn: 'A permanently neutral state. Power passes within the Berdimuhamedow family, and there is no independent opposition.'
  },
  '417': {
    subTh: 'เอเชียกลาง', subEn: 'Central Asia', gov: 'pres', hasMap: 'kg', flag: '../stats/flags/kg.svg',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (เปลี่ยนจากรัฐสภากลับเป็น ปธน. ในปี 2021)', govDetailEn: 'Presidential republic (switched back from a parliamentary system in 2021)',
    headState: 'ประธานาธิบดี ซาดีร์ จาปารอฟ', headStateEn: 'President Sadyr Japarov',
    headGov: 'ประธานคณะรัฐมนตรี อาดิลเบค คาซีมาลีเยฟ (แต่งตั้งโดย ปธน.)', headGovEn: 'Chairman of the Cabinet of Ministers Adylbek Kasymaliev (appointed by the president)',
    ruling: 'กลุ่มพันธมิตรสนับสนุน ปธน. จาปารอฟ', rulingEn: 'Blocs that support President Japarov',
    legislature: 'สภาสูงสุด (Jogorku Kenesh) 90 ที่นั่ง', legislatureEn: 'Supreme Council (Jogorku Kenesh) 90 seats',
    lastElection: '30 พ.ย. 2025 (สภา 30 เขต SNTV) อิสระ 84 · Yntymak 3 · ว่าง 3 · ม.ค. 2021 (ปธน.) จาปารอฟ 79.8%', lastElectionEn: '30 Nov 2025 (parliament, 30 SNTV districts): 84 ind., 3 Yntymak, 3 vacant · Jan 2021 (pres.): Japarov 79.8%',
    summary: 'เคยใช้ระบบรัฐสภาในทศวรรษ 2010 ก่อนทำประชามติปี 2021 ฟื้นอำนาจบริหารเต็มรูปแบบกลับไปที่ประธานาธิบดี',
    summaryEn: 'Kyrgyzstan had a parliamentary system in the 2010s. A 2021 referendum returned full executive power to the president.'
  },
  '762': {
    subTh: 'เอเชียกลาง', subEn: 'Central Asia', gov: 'pres', flag: '../stats/flags/tj.svg', hasMap: 'tj',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (พรรคเดียวครองอำนาจนำ)', govDetailEn: 'Presidential republic (one dominant party)',
    headState: 'ประธานาธิบดี เอโมมาลี ราห์มอน', headStateEn: 'President Emomali Rahmon',
    headGov: 'นายกรัฐมนตรี โคคีร์ ราซูลโซดา', headGovEn: 'Prime Minister Qohir Rasulzoda',
    ruling: 'พรรคประชาธิปไตยประชาชนทาจิกิสถาน (PDPT)', rulingEn: 'People\'s Democratic Party of Tajikistan (PDPT)',
    legislature: 'สภาผู้แทนฯ 63 ที่นั่ง · สภาแห่งชาติ 33 ที่นั่ง', legislatureEn: 'House of Representatives 63 seats · National Assembly 33 seats',
    lastElection: '2 มี.ค. 2025 (สภา) พรรค PDPT กวาด 49/63 ที่นั่ง · ต.ค. 2020 (ปธน.)', lastElectionEn: '2 Mar 2025 (parliament): PDPT won 49 of 63 seats · Oct 2020 (president)',
    summary: 'ประธานาธิบดี เอโมมาลี ราห์มอน ครองอำนาจต่อเนื่องตั้งแต่ปี 1994 พรรค PDPT ครองเสียงข้างมากเด็ดขาดในสภา',
    summaryEn: 'President Emomali Rahmon has held power since 1994, and the PDPT has an outright majority in parliament.'
  },

  /* ===== เอเชียตะวันตก / ตะวันออกกลาง & คอเคซัส (19 ประเทศ) ===== */
  '792': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'pres', hasMap: 'tr', flag: '../stats/flags/tr.svg',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (เปลี่ยนจากรัฐสภาในปี 2018 · 81 จังหวัด)', govDetailEn: 'Presidential republic (changed from a parliamentary system in 2018 · 81 provinces)',
    headState: 'ประธานาธิบดี เรเจป ไตยิป แอร์โดอัน', headStateEn: 'President Recep Tayyip Erdoğan',
    headGov: 'ประธานาธิบดี แอร์โดอัน', headGovEn: 'President Recep Tayyip Erdoğan',
    ruling: 'พรรคยุติธรรมและการพัฒนา (AKP) + พันธมิตรประชาชน', rulingEn: 'Justice and Development Party (AKP) + People\'s Alliance',
    legislature: 'สมัชชาแห่งชาติ 600 ที่นั่ง (สัดส่วนรายจังหวัด เกณฑ์ 7%)', legislatureEn: 'Grand National Assembly 600 seats (proportional by province, 7% threshold)',
    lastElection: 'พ.ค. 2023 (ปธน. รอบ 2) — แอร์โดอันชนะ 52.18% เหนือ คิลิชดาโรกลู 47.82%', lastElectionEn: 'May 2023 (president, 2nd round): Erdoğan won 52.18%, Kılıçdaroğlu 47.82%',
    summary: 'การแข่งขันเข้มข้นสูง (ผู้ใช้สิทธิกว่า 85%) ฝ่ายค้าน CHP เพิ่งชนะเลือกตั้งท้องถิ่นใหญ่ปี 2024 ทั้งอิสตันบูลและอังการา',
    summaryEn: 'Elections are hard fought, with turnout above 85%. The opposition CHP won the 2024 local elections in both Istanbul and Ankara.'
  },
  '376': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'parl_rep', hasMap: 'il', flag: '../stats/flags/il.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (สัดส่วนบัญชีรายชื่อทั้งประเทศเขตเดียว · เกณฑ์ 3.25%)', govDetailEn: 'Parliamentary republic (one nationwide proportional district · 3.25% threshold)',
    headState: 'ประธานาธิบดี ไอแซก เฮอร์ซ็อก', headStateEn: 'President Isaac Herzog',
    headGov: 'นายกรัฐมนตรี กาดี ไอเซนคอต (ตั้งแต่ 10 ธ.ค. 2026)', headGovEn: 'Prime Minister Gadi Eisenkot (since 10 Dec 2026)',
    ruling: 'รัฐบาลผสมเสียงข้างน้อย (พรรคยาชาร์เป็นแกนนำ)', rulingEn: 'Minority coalition led by Yashar',
    legislature: 'สภาเนสเซต (Knesset) 120 ที่นั่ง (เกณฑ์ข้างมาก 61)', legislatureEn: 'Knesset 120 seats (61 for a majority)',
    lastElection: '27 ต.ค. 2026 (ครั้งที่ 26) — กลุ่มแห่งชาติ 53 (ลิคุด 27), กลุ่มเปลี่ยนแปลง 48 (ยาชาร์ 21), พรรคอาหรับ 19 ที่นั่ง', lastElectionEn: '27 Oct 2026 (26th Knesset): national camp 53 (Likud 27), change bloc 48 (Yashar 21), Arab parties 19 seats',
    summary: 'ทั้งประเทศเป็นเขตเลือกตั้งสัดส่วนเขตเดียว ทำให้มีหลายพรรคในสภาและต้องจัดตั้งรัฐบาลผสมทุกครั้ง',
    summaryEn: 'The whole country is one proportional district, so many parties win seats and every government has to be a coalition.'
  },
  '275': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'semi_pres', hasMap: 'ps', flag: '../stats/flags/ps.svg', mapTh: 'เปิดแผนที่เวสต์แบงก์ & กาซา (16 เขตผู้ว่าการ)', mapEn: 'Open map of West Bank & Gaza (16 governorates)',
    flag: '../stats/flags/ps.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดี (รัฐผู้สังเกตการณ์ UN · การปกครองแบ่งแยก)', govDetailEn: 'Semi-presidential republic (UN observer state · divided administration)',
    headState: 'ประธานาธิบดี มาห์มูด อับบาส (องค์การปาเลสไตน์)', headStateEn: 'President Mahmoud Abbas (Palestinian Authority)',
    headGov: 'นายกรัฐมนตรี โมฮัมหมัด มุสตาฟา (เวสต์แบงก์)', headGovEn: 'Prime Minister Mohammad Mustafa (West Bank)',
    ruling: 'ฟาตาห์ (เวสต์แบงก์) · ความขัดแย้งในฉนวนกาซา', rulingEn: 'Fatah (West Bank) · Conflict in the Gaza Strip',
    legislature: 'สภานิติบัญญัติปาเลสไตน์ (ยุบ/หยุดชะงักตั้งแต่ปี 2007)', legislatureEn: 'Palestinian Legislative Council (dissolved or not functioning since 2007)',
    lastElection: 'ไม่มีการเลือกตั้งระดับชาติตั้งแต่ปี 2006\nครั้งถัดไปกำหนด 11 ก.ย. 2027 (ประธานาธิบดีและสภาวันเดียวกัน)', lastElectionEn: 'No national election since 2006\nThe next is set for 11 Sep 2027 (president and legislature on the same day)',
    summary: 'เป็น 1 ใน 2 รัฐผู้สังเกตการณ์ถาวรของสหประชาชาติ (ร่วมกับนครรัฐวาติกัน) ได้รับการรับรองจากสมาชิก UN 157 จาก 193 ประเทศ (ณ ก.ย. 2025)',
    summaryEn: 'One of the 2 permanent observer states at the United Nations, with Vatican City. 157 of the 193 UN members recognise it (as of September 2025).'
  },
  '682': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'abs_mon', hasMap: 'sa', flag: '../stats/flags/sa.svg', mapTh: 'เปิดแผนที่ 13 แคว้น (149 เขตผู้ว่าการ)', mapEn: 'Open map of 13 provinces (149 governorates)', flag: '../stats/flags/sa.svg',
    govDetailTh: 'สมบูรณาญาสิทธิราชย์อิสลาม (ราชวงศ์ซะอูด · ไม่มีรัฐสภาเลือกตั้ง)', govDetailEn: 'Islamic absolute monarchy (House of Saud · no elected parliament)',
    headState: 'สมเด็จพระราชาธิบดีซัลมาน บิน อับดุลอะซีซ', headStateEn: 'King Salman bin Abdulaziz',
    headGov: 'เจ้าชายมุฮัมมัด บิน ซัลมาน (มกุฎราชกุมาร & นายกฯ)', headGovEn: 'Prince Mohammed bin Salman (crown prince and prime minister)',
    ruling: 'ราชวงศ์ซะอูด (ไม่มีพรรคการเมือง)', rulingEn: 'House of Saud (no political parties)',
    legislature: 'สภาชูรา (Majlis al-Shura) 150 คน (แต่งตั้งทั้งหมด)', legislatureEn: 'Shura Council (Majlis al-Shura) 150 members (all appointed)',
    lastElection: 'ไม่มีการเลือกตั้งระดับชาติ\nเลือกตั้งสภาเทศบาลครั้งล่าสุด 12 ธ.ค. 2015', lastElectionEn: 'No national elections\nMost recent municipal vote: 12 Dec 2015',
    summary: 'อำนาจบริหารและนิติบัญญัติอยู่ภายใต้กษัตริย์และคณะรัฐมนตรี ขับเคลื่อนประเทศด้วยแผนปฏิรูป Vision 2030',
    summaryEn: 'Executive and legislative power rest with the king and the cabinet. The Vision 2030 plan drives the country\'s reforms.'
  },
  '784': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'abs_mon', hasMap: 'ae', flag: '../stats/flags/ae.svg', mapTh: 'เปิดแผนที่ 7 รัฐเอมิเรต (371 เขตย่อย)', mapEn: 'Open map of 7 emirates (371 communities)', flag: '../stats/flags/ae.svg',
    govDetailTh: 'สหพันธรัฐสมบูรณาญาสิทธิราชย์ (7 รัฐเอมิเรต)', govDetailEn: 'Federation of absolute monarchies (7 emirates)',
    headState: 'ชีค โมฮัมเหม็ด บิน ซายิด อัล นาห์ยาน (เจ้าผู้ครองอาบูดาบี)', headStateEn: 'President Sheikh Mohamed bin Zayed Al Nahyan (ruler of Abu Dhabi)',
    headGov: 'ชีค โมฮัมเหม็ด บิน ราชิด อัล มักตูม (เจ้าผู้ครองดูไบ)', headGovEn: 'Prime Minister Sheikh Mohammed bin Rashid Al Maktoum (ruler of Dubai)',
    ruling: 'สภาสูงสุดแห่งสหพันธรัฐ (เจ้าผู้ครอง 7 เอมิเรต)', rulingEn: 'Federal Supreme Council (rulers of the 7 emirates)',
    legislature: 'สภาแห่งชาติสหพันธรัฐ (FNC) 40 คน (ผู้มีสิทธิที่รัฐคัดชื่อเลือก 20 + เจ้าผู้ครองแต่งตั้ง 20)', legislatureEn: 'Federal National Council (FNC) 40 members (20 elected by state-listed voters + 20 appointed by the rulers)',
    lastElection: 'ต.ค. 2023 (เลือกตั้งสมาชิก FNC 20 ที่นั่งจากคณะผู้มีสิทธิเลือกตั้งที่ได้รับเลือก)', lastElectionEn: 'Oct 2023 (20 FNC seats, chosen by a selected group of voters)',
    summary: 'สหพันธรัฐ 7 เอมิเรต ประธานาธิบดีเลือกโดยสภาเจ้าผู้ครองนครทั้ง 7 (ตามธรรมเนียมคือเจ้าผู้ครองอาบูดาบี)',
    summaryEn: 'A federation of 7 emirates. The 7 rulers choose the president, by custom the ruler of Abu Dhabi.'
  },
  '634': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'abs_mon', hasMap: 'qa', flag: '../stats/flags/qa.svg', mapTh: 'เปิดแผนที่ 8 เทศบาล (90 โซน)', mapEn: 'Open map of 8 municipalities (90 zones)',
    flag: '../stats/flags/qa.svg',
    govDetailTh: 'ราชาธิปไตย (เอมิเรต · ราชวงศ์อัล ธานี)', govDetailEn: 'Monarchy (emirate · House of Al Thani)',
    headState: 'ชีค ตะมีม บิน ฮะมัด อัล ธานี (เอมีร์แห่งกาตาร์)', headStateEn: 'Sheikh Tamim bin Hamad Al Thani (Emir of Qatar)',
    headGov: 'ชีค โมฮัมเหม็ด บิน อับดุลเราะห์มาน อัล ธานี', headGovEn: 'Prime Minister Sheikh Mohammed bin Abdulrahman Al Thani',
    ruling: 'ราชวงศ์อัล ธานี (ไม่มีพรรคการเมือง)', rulingEn: 'House of Al Thani (no political parties)',
    legislature: 'สภาชูรา 45 ที่นั่ง (กลับไปใช้ระบบแต่งตั้งทั้งหมดตามประชามติ พ.ย. 2024)', legislatureEn: 'Shura Council 45 seats (all appointed again after the Nov 2024 referendum)',
    lastElection: 'พ.ย. 2024 — ประชามติเห็นชอบ 90.6% ยกเลิกการเลือกตั้งสภาชูรา กลับเป็นระบบแต่งตั้ง', lastElectionEn: 'Nov 2024: a referendum with 90.6% in favour ended Shura Council elections and brought back appointments',
    summary: 'เอมีร์ทรงเป็นประมุขและกุมอำนาจบริหารสูงสุด เคยจัดเลือกตั้งสภาชูราครั้งแรกปี 2021 ก่อนทำประชามติแก้รัฐธรรมนูญปลายปี 2024',
    summaryEn: 'The emir is head of state and holds supreme executive power. Qatar held its first Shura Council election in 2021, then changed the constitution by referendum in late 2024.'
  },
  '414': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'abs_mon', hasMap: 'kw', flag: '../stats/flags/kw.svg', mapTh: 'เปิดแผนที่ 6 เขตผู้ว่าการ (138 ย่าน)', mapEn: 'Open map of 6 governorates (138 areas)', flag: '../stats/flags/kw.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ (ระงับสภาชั่วคราวตั้งแต่ พ.ค. 2024)', govDetailEn: 'Constitutional monarchy (parliament suspended since May 2024)',
    headState: 'ชีค เมชาล อัล-อะห์มัด อัล-จาเบอร์ อัล-ซาบาห์', headStateEn: 'Emir Sheikh Mishal Al-Ahmad Al-Jaber Al-Sabah',
    headGov: 'ชีค อะห์มัด อับดุลเลาะห์ อัล-ซาบาห์', headGovEn: 'Prime Minister Sheikh Ahmad Al-Abdullah Al-Sabah',
    ruling: 'ราชวงศ์อัล-ซาบาห์ (ห้ามจัดตั้งพรรคการเมืองทางการ)', rulingEn: 'House of Al-Sabah (formal political parties are banned)',
    legislature: 'สมัชชาแห่งชาติ 50 ที่นั่ง (ถูกเอมีร์สั่งยุบและระงับไม่เกิน 4 ปีใน พ.ค. 2024)', legislatureEn: 'National Assembly 50 seats (dissolved by the emir in May 2024 and suspended for up to 4 years)',
    lastElection: 'เม.ย. 2024 (ก่อนถูกสั่งยุบสภาในเดือน พ.ค. 2024 เพื่อทบทวนระบบการเมือง)', lastElectionEn: 'Apr 2024 (the assembly was dissolved in May 2024 for a review of the political system)',
    summary: 'เดิมมีรัฐสภาที่มีบทบาทตรวจสอบมากที่สุดในกลุ่มรัฐอ่าวอาหรับ แต่ปัจจุบันอยู่ในช่วงระงับสภาชั่วคราวโดยเอมีร์',
    summaryEn: 'Kuwait used to have the most assertive parliament of the Gulf Arab states. The emir has suspended it for now.'
  },
  '048': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'abs_mon', hasMap: 'bh', flag: '../stats/flags/bh.svg', mapTh: 'เปิดแผนที่ 4 เขตผู้ว่าการ', mapEn: 'Open map of 4 governorates',
    flag: '../stats/flags/bh.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญแบบกึ่งอำนาจนำ (กษัตริย์กุมอำนาจหลัก)', govDetailEn: 'Semi-constitutional monarchy (the king holds the main powers)',
    headState: 'สมเด็จพระราชาธิบดีฮะมัด บิน อีซา อัล เคาะลีฟะฮ์', headStateEn: 'King Hamad bin Isa Al Khalifa',
    headGov: 'เจ้าชายซัลมาน บิน ฮะมัด (มกุฎราชกุมาร & นายกฯ)', headGovEn: 'Prince Salman bin Hamad (crown prince and prime minister)',
    ruling: 'ราชวงศ์อัล เคาะลีฟะฮ์', rulingEn: 'House of Al Khalifa',
    legislature: 'สภาผู้แทนฯ เลือกตั้ง 40 ที่นั่ง · สภาชูราแต่งตั้ง 40 ที่นั่ง', legislatureEn: 'Council of Representatives 40 elected seats · Shura Council 40 appointed seats',
    lastElection: 'พ.ย. 2022 — เลือกตั้งสภาผู้แทนฯ 40 เขต (ผู้สมัครอิสระครองส่วนใหญ่)\nครั้งถัดไปราวปลายปี 2027 (เลื่อนจากปลายปี 2026)', lastElectionEn: 'Nov 2022: 40 districts elected the Council of Representatives (mostly independents)\nThe next is due in late 2027 (moved from late 2026)',
    summary: 'ประเทศเกาะขนาดเล็กในอ่าวเปอร์เซีย มีสภาล่างจากการเลือกตั้งทุก 4 ปีคู่กับสภาสูงที่กษัตริย์แต่งตั้ง สภาชุดปัจจุบันได้ขยายวาระถึง ธ.ค. 2027',
    summaryEn: 'A small island country in the Persian Gulf. The lower house is elected every 4 years, and the king appoints the upper house. The current term has been extended to December 2027.'
  },
  '512': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'abs_mon', hasMap: 'om', flag: '../stats/flags/om.svg', mapTh: 'เปิดแผนที่ 11 เขตผู้ว่าการ (63 อำเภอ)', mapEn: 'Open map of 11 governorates (63 wilayats)',
    flag: '../stats/flags/om.svg',
    govDetailTh: 'สมบูรณาญาสิทธิราชย์ (สุลต่านแห่งโอมาน)', govDetailEn: 'Absolute monarchy (Sultanate of Oman)',
    headState: 'สุลต่านฮัยษัม บิน ฏอริก อัล ซะอีด', headStateEn: 'Sultan Haitham bin Tariq Al Said',
    headGov: 'สุลต่านฮัยษัม บิน ฏอริก', headGovEn: 'Sultan Haitham bin Tariq',
    ruling: 'ราชวงศ์อัล ซะอีด (ไม่มีพรรคการเมือง)', rulingEn: 'House of Al Said (no political parties)',
    legislature: 'สภาชูรา (เลือกตั้ง 90 คน บทบาทที่ปรึกษา) · สภาแห่งรัฐ (แต่งตั้ง)', legislatureEn: 'Shura Council (90 elected members, advisory role) · State Council (appointed)',
    lastElection: 'ต.ค. 2023 — เลือกตั้งสมาชิกสภาที่ปรึกษาชูรา 90 ที่นั่ง (ไม่สังกัดพรรค)\nสภาเทศบาลเลือกตั้งล่าสุด 27 ธ.ค. 2026', lastElectionEn: 'Oct 2023: 90 members of the advisory Shura Council elected (non-partisan)\nMost recent municipal vote: 27 Dec 2026',
    summary: 'สุลต่านทรงมีอำนาจนิติบัญญัติและบริหารสูงสุด โดยมีสภาชูราจากการเลือกตั้งช่วยกลั่นกรองกฎหมาย',
    summaryEn: 'The sultan holds supreme legislative and executive power. The elected Shura Council helps to review laws.'
  },
  '887': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'transition', hasMap: 'ye', flag: '../stats/flags/ye.svg', mapTh: 'เปิดแผนที่ 22 เขตผู้ว่าการ (335 อำเภอ)', mapEn: 'Open map of 22 governorates (335 districts)',
    flag: '../stats/flags/ye.svg',
    govDetailTh: 'ภาวะสงครามกลางเมือง / รัฐบาลแบ่งแยก (สภาผู้นำปธน. vs กลุ่มฮูตี)', govDetailEn: 'Civil war and divided rule (Presidential Leadership Council vs the Houthis)',
    headState: 'ราชัด อัล-อาลิมี (ประธานสภาผู้นำปธน. รัฐบาลที่นานาชาติรับรอง)', headStateEn: 'Rashad al-Alimi (chairs the Presidential Leadership Council of the internationally recognised government)',
    headGov: 'นายกรัฐมนตรี ชายา อัล-ซินดานี (รัฐบาลที่เอเดน)\nกลุ่มฮูตีตั้งรัฐบาลของตัวเองในกรุงซานา', headGovEn: 'Prime Minister Shaya al-Zindani (government in Aden)\nThe Houthis run their own government in Sana\'a',
    ruling: 'แบ่งเขตอำนาจระหว่างสภาผู้นำปธน. (ตอนใต้) และกลุ่มอันซาร์อัลเลาะห์/ฮูตี (ตอนเหนือ)', rulingEn: 'Split between the Presidential Leadership Council (south) and Ansar Allah, the Houthis (north)',
    legislature: 'สภาผู้แทนฯ 301 ที่นั่ง (หยุดชะงักจากสงคราม)', legislatureEn: 'House of Representatives 301 seats (halted by the war)',
    lastElection: 'ไม่มีการเลือกตั้งสภาตั้งแต่ปี 2003 และ ปธน. ตั้งแต่ปี 2012', lastElectionEn: 'No parliamentary election since 2003 and no presidential election since 2012',
    summary: 'เผชิญสงครามกลางเมืองยืดเยื้อตั้งแต่ปี 2014 ทำให้กระบวนการเลือกตั้งและสถาบันรัฐระดับชาติหยุดชะงัก',
    summaryEn: 'A long civil war since 2014 has halted elections and national institutions.'
  },
  '400': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'parl_mon', hasMap: 'jo', flag: '../stats/flags/jo.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ (กษัตริย์มีอำนาจแต่งตั้งนายกฯ และยุบสภา)', govDetailEn: 'Constitutional monarchy (the king appoints the prime minister and can dissolve parliament)',
    headState: 'สมเด็จพระราชาธิบดีอับดุลลอฮ์ที่ 2', headStateEn: 'King Abdullah II',
    headGov: 'นายกรัฐมนตรี จาฟาร์ ฮัสซัน', headGovEn: 'Prime Minister Jafar Hassan',
    ruling: 'คณะรัฐมนตรีแต่งตั้งโดยกษัตริย์ · สภาเปิดสัดส่วนพรรคมากขึ้น', rulingEn: 'Cabinet appointed by the king · Parties now have a larger share of parliament',
    legislature: 'สภาผู้แทนฯ 138 ที่นั่ง (97 เขต + 41 บัญชีพรรค) · วุฒิสภา 69 (แต่งตั้ง)', legislatureEn: 'House of Representatives 138 seats (97 district + 41 party list) · Senate 69 (appointed)',
    lastElection: '10 ก.ย. 2024 — พรรคแนวร่วมปฏิบัติการอิสลาม (IAF) ชนะมากสุด 31/138 ที่นั่ง', lastElectionEn: '10 Sep 2024: the Islamic Action Front (IAF) won the most seats, 31 of 138',
    summary: 'ปฏิรูปกฎหมายเลือกตั้งปี 2022 กันโควตา 41 ที่นั่งให้ระบบบัญชีรายชื่อพรรคการเมืองครั้งแรกในปี 2024',
    summaryEn: 'The 2022 election law set aside 41 seats for party lists, used for the first time in 2024.'
  },
  '368': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'parl_rep', flag: '../stats/flags/iq.svg', hasMap: 'iq',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐระบบรัฐสภา (แบ่งโควตาตามธรรมเนียมกลุ่มชาติพันธุ์-ศาสนา)', govDetailEn: 'Federal parliamentary republic (top posts shared among ethnic and religious groups by custom)',
    headState: 'ประธานาธิบดี นิซาร์ อามีดี (ชาวเคิร์ด)', headStateEn: 'President Nizar Amidi (a Kurd)',
    headGov: 'นายกรัฐมนตรี อาลี อัล-ไซดี (ชาวชีอะห์)', headGovEn: 'Prime Minister Ali al-Zaidi (a Shia)',
    ruling: 'แนวร่วมกรอบประสานงาน (Coordination Framework)', rulingEn: 'Coordination Framework',
    legislature: 'สภาผู้แทนฯ 329 ที่นั่ง (ระบบสัดส่วนรายจังหวัด)', legislatureEn: 'Council of Representatives 329 seats (proportional by governorate)',
    lastElection: 'พ.ย. 2025 (สภาผู้แทนฯ อิรัก) · รัฐบาลผสมหลากกลุ่มศาสนา-ชาติพันธุ์', lastElectionEn: 'Nov 2025 (Council of Representatives) · Coalition across religious and ethnic groups',
    summary: 'ตามธรรมเนียมหลังปี 2005 ประธานาธิบดีเป็นชาวเคิร์ด นายกฯ เป็นชีอะห์ และประธานสภาเป็นซุนนี',
    summaryEn: 'By custom since 2005, the president is a Kurd, the prime minister a Shia and the speaker of parliament a Sunni.'
  },
  '364': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'theocracy', hasMap: 'ir', flag: '../stats/flags/ir.svg',
    govDetailTh: 'สาธารณรัฐอิสลาม (ผู้นำสูงสุดทางศาสนาอยู่เหนือประธานาธิบดีและรัฐสภา)', govDetailEn: 'Islamic republic (the supreme leader ranks above the president and parliament)',
    headState: 'ผู้นำสูงสุด โมจตาบา คาเมเนอี (ตั้งแต่ มี.ค. 2026) + ปธน. มาซูด เปเซชเคียน', headStateEn: 'Supreme Leader Mojtaba Khamenei (since Mar 2026) + President Masoud Pezeshkian',
    headGov: 'ประธานาธิบดี มาซูด เปเซชเคียน', headGovEn: 'President Masoud Pezeshkian',
    ruling: 'ระบบวิลายะตุลฟะกีฮ์ · สภาผู้พิทักษ์กลั่นกรองผู้สมัครเลือกตั้ง', rulingEn: 'Rule by the Islamic jurist (velayat-e faqih) · The Guardian Council vets candidates',
    legislature: 'สภาเมจลิส (Majlis) 290 ที่นั่ง · สภาผู้เชี่ยวชาญ 88 คน', legislatureEn: 'Majlis 290 seats · Assembly of Experts 88 members',
    lastElection: 'ก.ค. 2024 (ปธน. รอบ 2) — เปเซชเคียน (สายปฏิรูป) ชนะ 53.7% เหนือ ซาอีด จาลิลี', lastElectionEn: 'Jul 2024 (president, 2nd round): Pezeshkian, a reformist, won 53.7% against Saeed Jalili',
    summary: 'มีการเลือกตั้ง ปธน. และสภาทุก 4 ปี แต่ผู้สมัครทุกคนต้องผ่านการคัดกรองจากสภาผู้พิทักษ์ (Guardian Council)',
    summaryEn: 'The president and parliament are elected every 4 years, but every candidate must first be cleared by the Guardian Council.'
  },
  '760': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'transition', hasMap: 'sy', flag: '../stats/flags/sy.svg', mapTh: 'เปิดแผนที่ 14 เขตผู้ว่าการ (61 อำเภอ)', mapEn: 'Open map of 14 governorates (61 districts)',
    flag: '../stats/flags/sy.svg',
    govDetailTh: 'รัฐบาลเปลี่ยนผ่าน (หลังการล่มสลายของระบอบอัสซาด ธ.ค. 2024)', govDetailEn: 'Transitional government (after the fall of the Assad regime in Dec 2024)',
    headState: 'ประธานาธิบดีรักษาการ อาเหม็ด อัล-ชารา (Ahmed al-Sharaa)', headStateEn: 'Interim President Ahmed al-Sharaa',
    headGov: 'ประธานาธิบดี อาเหม็ด อัล-ชารา (ยกเลิกตำแหน่งนายกฯ ตั้งแต่ มี.ค. 2025)', headGovEn: 'President Ahmed al-Sharaa (the post of prime minister was abolished in Mar 2025)',
    ruling: 'รัฐบาลเปลี่ยนผ่านภายใต้ปฏิญญารัฐธรรมนูญ 5 ปี (2025–2030)', rulingEn: 'Transitional government under a 5-year constitutional declaration (2025–2030)',
    legislature: 'สภาประชาชน 210 ที่นั่ง (คณะผู้เลือกตั้งเลือก 140 + ปธน. แต่งตั้ง 70)', legislatureEn: 'People\'s Assembly 210 seats (140 chosen by electoral colleges + 70 appointed by the president)',
    lastElection: '5 ต.ค. 2025 (สภาประชาชน) เลือกทางอ้อมผ่านคณะผู้เลือกตั้ง ประชาชนไม่ได้ลงคะแนนเอง · สภาเปิดประชุมครั้งแรก 12 ก.ค. 2026', lastElectionEn: '5 Oct 2025 (People\'s Assembly): indirect vote by electoral colleges, not by the public · First session on 12 Jul 2026',
    summary: 'หลังระบอบบาชาร์ อัล-อัสซาด ล่มสลายใน ธ.ค. 2024 ซีเรียจัดตั้งรัฐบาลเปลี่ยนผ่านและประกาศแผนร่างรัฐธรรมนูญใหม่',
    summaryEn: 'After Bashar al-Assad\'s regime fell in Dec 2024, Syria formed a transitional government and announced plans to draft a new constitution.'
  },
  '422': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'parl_rep', hasMap: 'lb', flag: '../stats/flags/lb.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาแบบแบ่งสัดส่วนศาสนา (Confessionalism)', govDetailEn: 'Parliamentary republic with posts shared by religion (confessionalism)',
    headState: 'ประธานาธิบดี พล.อ. โจเซฟ อูน (ได้รับเลือก ม.ค. 2025)', headStateEn: 'President Gen. Joseph Aoun (elected Jan 2025)',
    headGov: 'นายกรัฐมนตรี นาวาฟ ซาลาม', headGovEn: 'Prime Minister Nawaf Salam',
    ruling: 'รัฐบาลผสมหลายกลุ่มศาสนา', rulingEn: 'Coalition of several religious groups',
    legislature: 'รัฐสภา 128 ที่นั่ง (แบ่งคริสต์ 64 : มุสลิม 64 เท่ากัน)', legislatureEn: 'Parliament 128 seats (64 Christian and 64 Muslim)',
    lastElection: 'ม.ค. 2025 (สภาเลือก ปธน. จบสุญญากาศ 2 ปี) · พ.ค. 2022 (เลือกตั้งสภา)', lastElectionEn: 'Jan 2025 (parliament elected a president, ending a 2-year vacancy) · May 2022 (parliament)',
    summary: 'กำหนดตำแหน่งตามกลุ่มศาสนา: ปธน. เป็นคริสต์มารอไนต์ นายกฯ เป็นซุนนี และประธานสภาเป็นชีอะห์',
    summaryEn: 'Posts are tied to religion: the president is a Maronite Christian, the prime minister a Sunni and the speaker of parliament a Shia.'
  },
  '196': {
    subTh: 'เอเชียตะวันตก', subEn: 'West Asia', gov: 'pres', hasMap: 'cy', flag: '../stats/flags/cy.svg',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (สมาชิกสหภาพยุโรป · เกาะแบ่งแยกเหนือ-ใต้)',
    govDetailEn: 'Presidential republic (EU member · island divided north–south)',
    headState: 'ประธานาธิบดี นิกอส คริสโตดูลิดิส', headStateEn: 'President Nikos Christodoulides',
    headGov: 'ประธานาธิบดี นิกอส คริสโตดูลิดิส', headGovEn: 'President Nikos Christodoulides',
    ruling: 'รัฐบาลอิสระ-พันธมิตรสายกลาง (สภา: DISY 17 · AKEL 15 · ELAM 8 · DIKO 8)',
    rulingEn: 'Independent–centrist coalition (House: DISY 17 · AKEL 15 · ELAM 8 · DIKO 8)',
    legislature: 'สภาผู้แทนฯ 56 ที่นั่ง (สัดส่วนเปิด 6 เขต · 24 ที่นั่งเติร์กว่าง)',
    legislatureEn: 'House of Representatives: 56 active seats (open-list PR across 6 districts; 24 Turkish Cypriot seats vacant)',
    lastElection: '24 พ.ค. 2026 (สภา) DISY 17 · AKEL 15 · ELAM 8 · DIKO 8 · ALMA 4 · ADK 4 · ก.พ. 2023 (ปธน.) คริสโตดูลิดิส 51.97%',
    lastElectionEn: '24 May 2026 (House): DISY 17, AKEL 15, ELAM 8, DIKO 8, ALMA 4, ADK 4; Feb 2023 (Pres.): Christodoulides 51.97%',
    summary: 'ภูมิศาสตร์อยู่ในเอเชียตะวันตกแต่เป็นสมาชิก EU เลือกตั้ง ปธน. ระบบ 2 รอบทุก 5 ปี และ ส.ส. แบบสัดส่วนเปิด 6 เขต',
    summaryEn: 'Geographically in West Asia but an EU member state; elects its president via two-round vote every 5 years and 56 active MPs via open-list PR across 6 districts.'
  },
  '268': {
    subTh: 'เอเชียตะวันตก (คอเคซัส)', subEn: 'West Asia (Caucasus)', gov: 'parl_rep', hasMap: 'ge', flag: '../stats/flags/ge.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (สัดส่วนบัญชีรายชื่อ 100% เกณฑ์ 5%)', govDetailEn: 'Parliamentary republic (100% party lists, 5% threshold)',
    headState: 'ประธานาธิบดี มิคาอิล คาเวลาชวิลี', headStateEn: 'President Mikheil Kavelashvili',
    headGov: 'นายกรัฐมนตรี อิรักลี โคบาคิดเซ', headGovEn: 'Prime Minister Irakli Kobakhidze',
    ruling: 'พรรคจอร์เจียนดรีม (Georgian Dream)', rulingEn: 'Georgian Dream',
    legislature: 'รัฐสภาจอร์เจีย 150 ที่นั่ง (สัดส่วนเต็มรูปแบบครั้งแรกปี 2024)', legislatureEn: 'Parliament of Georgia 150 seats (fully proportional for the first time in 2024)',
    lastElection: '26 ต.ค. 2024 — พรรค Georgian Dream ชนะ 53.9% (89/150 ที่นั่ง) ท่ามกลางข้อโต้แย้งจากฝ่ายค้าน', lastElectionEn: '26 Oct 2024: Georgian Dream won 53.9% (89 of 150 seats), disputed by the opposition',
    summary: 'เปลี่ยนมาใช้ระบบบัญชีรายชื่อสัดส่วน 100% และการเลือก ปธน. ทางอ้อมโดยคณะผู้เลือกตั้งในปี 2024',
    summaryEn: 'In 2024 Georgia moved to 100% proportional party lists and to choosing its president indirectly, through an electoral college.'
  },
  '051': {
    subTh: 'เอเชียตะวันตก (คอเคซัส)', subEn: 'West Asia (Caucasus)', gov: 'parl_rep', hasMap: 'am', flag: '../stats/flags/am.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (สัดส่วนบัญชีรายชื่อทั้งประเทศ)',
    govDetailEn: 'Parliamentary republic (nationwide closed-list proportional representation)',
    headState: 'ประธานาธิบดี วาฮาเกิน คาชาตูเรียน', headStateEn: 'President Vahagn Khachaturyan',
    headGov: 'นายกรัฐมนตรี นิโคล ปาชินยัน', headGovEn: 'Prime Minister Nikol Pashinyan',
    ruling: 'พรรคสัญญาประชาคม (Civil Contract)', rulingEn: 'Civil Contract',
    legislature: 'สมัชชาแห่งชาติ 105 ที่นั่ง (สัดส่วนทั่วประเทศ · วาระ 5 ปี)',
    legislatureEn: 'National Assembly: 105 seats (nationwide PR · 5-year term)',
    lastElection: '7 มิ.ย. 2026 — Civil Contract ชนะ 49.75% (64/105 ที่นั่ง) นำทุกแคว้น ตามด้วย Strong Armenia 23.27% (29) และ Armenia Alliance 9.92% (12)',
    lastElectionEn: '7 Jun 2026 — Civil Contract won 49.75% (64/105 seats) leading all 11 regions, ahead of Strong Armenia (23.27%, 29) and Armenia Alliance (9.92%, 12)',
    summary: 'เปลี่ยนจากระบบกึ่งประธานาธิบดีเป็นระบบรัฐสภาเต็มรูปแบบในปี 2018 หลังการปฏิวัติกำมะหยี่',
    summaryEn: 'Transitioned from a semi-presidential system to a full parliamentary republic in 2018 following the Velvet Revolution.'
  },
  '031': {
    subTh: 'เอเชียตะวันตก (คอเคซัส)', subEn: 'West Asia (Caucasus)', gov: 'pres', flag: '../stats/flags/az.svg', hasMap: 'az',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี (พรรคเดียวครองอำนาจนำ)', govDetailEn: 'Presidential republic (one dominant party)',
    headState: 'ประธานาธิบดี อิลฮัม อาลีเยฟ', headStateEn: 'President Ilham Aliyev',
    headGov: 'นายกรัฐมนตรี อาลี อาซาดอฟ', headGovEn: 'Prime Minister Ali Asadov',
    ruling: 'พรรคอาเซอร์ไบจานใหม่ (YAP)', rulingEn: 'New Azerbaijan Party (YAP)',
    legislature: 'สมัชชาแห่งชาติ (Milli Majlis) 125 ที่นั่ง (แบ่งเขต FPTP)', legislatureEn: 'National Assembly (Milli Majlis) 125 seats (FPTP districts)',
    lastElection: 'ก.พ. 2024 (ปธน.) อาลีเยฟชนะสมัยที่ 5 (92%) · ก.ย. 2024 (สภา) YAP 68/125 ที่นั่ง', lastElectionEn: 'Feb 2024 (president): Aliyev won a 5th term (92%) · Sep 2024 (parliament): YAP 68 of 125 seats',
    summary: 'อำนาจบริหารรวมศูนย์ที่ประธานาธิบดี อิลฮัม อาลีเยฟ ซึ่งดำรงตำแหน่งต่อเนื่องตั้งแต่ปี 2003',
    summaryEn: 'Executive power is concentrated in President Ilham Aliyev, who has been in office since 2003.'
  },

  /* ===== นอกเอเชียที่เปิดแผนที่รายรัฐแล้ว (2 ประเทศ) ===== */
  '840': {
    subTh: 'อเมริกาเหนือ', subEn: 'North America', gov: 'pres', hasMap: 'us',
    detail: 'world/detail/us.js', flag: '../stats/flags/us.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐระบบประธานาธิบดี (50 รัฐ + DC · Electoral College)', govDetailEn: 'Federal presidential republic (50 states + DC · Electoral College)',
    headState: 'ประธานาธิบดี โดนัลด์ ทรัมป์', headStateEn: 'President Donald Trump',
    headGov: 'ประธานาธิบดี โดนัลด์ ทรัมป์', headGovEn: 'President Donald Trump',
    ruling: 'พรรครีพับลิกัน (ทำเนียบขาว) · พรรคเดโมแครตคุมสภาคองเกรสทั้งสองสภาตั้งแต่ 3 ม.ค. 2027', rulingEn: 'Republican Party (White House) · Democrats control both houses of Congress from 3 Jan 2027',
    legislature: 'สภาผู้แทนฯ 435 · วุฒิสภา 100', legislatureEn: 'House of Representatives 435 · Senate 100',
    lastElection: '3 พ.ย. 2026 (กลางเทอม) — เดโมแครตได้สภาผู้แทนฯ 260/435 · วุฒิสภา 56/100 (รวมอิสระ 2) · 5 พ.ย. 2024 (ปธน.) — ทรัมป์ 312 EV vs แฮร์ริส 226 EV', lastElectionEn: '3 Nov 2026 (midterms): Democrats won 260 of 435 House seats and will hold 56 of 100 Senate seats (including 2 independents) · 5 Nov 2024 (president): Trump 312 electoral votes, Harris 226',
    summary: 'ระบบคณะผู้เลือกตั้ง 538 เสียง (เกณฑ์ชนะ 270) มีแผนที่ผลครบทั้ง 50 รัฐ + DC ในเว็บนี้',
    summaryEn: 'The Electoral College has 538 votes (270 to win). This site maps the results in all 50 states and DC.'
  },
  '276': {
    subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'parl_rep', hasMap: 'de',
    detail: 'world/detail/de.js', flag: '../stats/flags/de.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐระบบรัฐสภา (16 รัฐ · บัตร 2 ใบ MMP)', govDetailEn: 'Federal parliamentary republic (16 states · two-vote MMP)',
    headState: 'ประธานาธิบดี แฟรงก์-วัลเทอร์ ชไตน์ไมเออร์', headStateEn: 'President Frank-Walter Steinmeier',
    headGov: 'นายกรัฐมนตรี ฟรีดริช แมร์ซ (CDU)', headGovEn: 'Chancellor Friedrich Merz (CDU)',
    ruling: 'รัฐบาลผสม CDU/CSU + SPD', rulingEn: 'CDU/CSU + SPD coalition',
    legislature: 'สภาบุนเดิสทาค (Bundestag) 630 ที่นั่ง · สภาบุนเดิสราท 69', legislatureEn: 'Bundestag 630 seats · Bundesrat 69',
    lastElection: '23 ก.พ. 2025 — CDU/CSU 208 · AfD 152 · SPD 120 · Grüne 85 · Linke 64', lastElectionEn: '23 Feb 2025: CDU/CSU 208 · AfD 152 · SPD 120 · Greens 85 · Left 64',
    summary: 'ต้นแบบระบบเลือกตั้งบัตร 2 ใบสัดส่วนผสม (MMP) มีแผนที่ผลครบทั้ง 16 รัฐในเว็บนี้',
    summaryEn: 'The model for two-vote mixed-member proportional systems (MMP). This site maps the results in all 16 states.'
  },
  'cy-n': {
    cont: 'asia',
    subTh: 'เอเชียตะวันตก', subEn: 'Western Asia',
    gov: 'semi_pres',
    territory: true, tagTh: 'นอก UN', tagEn: 'Non-UN',
    nameEn: 'Northern Cyprus',
    flag: '../stats/flags/cy-n.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดีโดยพฤตินัย · ตุรกีรับรองเพียงประเทศเดียว',
    govDetailEn: 'De facto semi-presidential republic · recognized only by Turkey',
    headState: 'ประธานาธิบดี ตูฟาน แอร์ฮูร์มาน (รับตำแหน่ง ต.ค. 2025)',
    headStateEn: 'President Tufan Erhürman (elected Oct 2025)',
    headGov: 'นายกรัฐมนตรี ซือลา อูซาร์ อินจีร์ลี (หลังเลือกตั้ง ธ.ค. 2026)',
    headGovEn: 'Prime Minister Sıla Usar İncirli (after Dec 2026 election)',
    ruling: 'รัฐบาลผสมพรรคสาธารณรัฐตุรกี (CTP · 25 ที่นั่ง) และ TDP (3 ที่นั่ง)',
    rulingEn: 'Republican Turkish Party (CTP, 25 seats) and TDP (3 seats) coalition',
    legislature: 'สภาแห่งสาธารณรัฐ 50 ที่นั่ง (ระบบสัดส่วน)',
    legislatureEn: 'Assembly of the Republic, 50 seats (proportional)',
    lastElection: '6 ธ.ค. 2026 — เลือกตั้งสภาก่อนกำหนด CTP ชนะ 25/50 ที่นั่ง (ต่อจากศึก ปธน. ต.ค. 2025 ที่แอร์ฮูร์มานชนะ 62.8%)',
    lastElectionEn: '6 Dec 2026: snap parliamentary vote, CTP won 25 of 50 seats (following Erhürman’s 62.8% presidential win in Oct 2025)',
    summary: 'ปกครองพื้นที่ตอนเหนือของเกาะไซปรัสตั้งแต่ปี 1974 และประกาศตั้งสาธารณรัฐในปี 1983 มีการเลือกตั้ง ปธน. และสภาสม่ำเสมอ แต่สหประชาชาติถือว่าเป็นส่วนหนึ่งของสาธารณรัฐไซปรัส',
    summaryEn: 'Has governed northern Cyprus since 1974 and declared a republic in 1983. It holds regular elections, though the UN views the area as part of the Republic of Cyprus.'
  }
});
