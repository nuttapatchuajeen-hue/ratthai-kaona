/* ============================================================================
   election/world/profiles-oceania.js — ข้อมูลระบบการปกครอง ผู้นำ และการเลือกตั้งล่าสุด
   ครอบคลุมครบ 100% ของโอเชียเนียทั้ง 14 ประเทศสมาชิก UN
   ========================================================================== */
window.EWORLD_PROFILES = window.EWORLD_PROFILES || {};
Object.assign(window.EWORLD_PROFILES, {
  /* ===== ออสเตรเลียและนิวซีแลนด์ (2 ประเทศ) ===== */
  '036': {
    cont: 'oceania', subTh: 'ออสเตรเลียและนิวซีแลนด์', subEn: 'Australia & New Zealand', gov: 'parl_mon', hasMap: 'au',
    detail: 'world/detail/au.js', flag: '../stats/flags/au.svg',
    govDetailTh: 'สหพันธรัฐราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภา 2 สภา (บังคับไปใช้สิทธิเลือกตั้ง)', govDetailEn: 'Federal constitutional monarchy · Bicameral parliament (compulsory voting)',
    headState: 'สมเด็จพระเจ้าชาร์ลส์ที่ 3 (ผู้สำเร็จราชการแทนพระองค์)', headStateEn: 'King Charles III (represented by the governor-general)',
    headGov: 'นายกรัฐมนตรี แอนโทนี อัลบานีซี', headGovEn: 'Prime Minister Anthony Albanese',
    ruling: 'พรรคแรงงานออสเตรเลีย (Australian Labor Party)', rulingEn: 'Australian Labor Party',
    legislature: 'สภาผู้แทนฯ 150 (จัดอันดับคะแนน) · วุฒิสภา 76 (สัดส่วน STV)', legislatureEn: 'House of Representatives 150 (preferential voting) · Senate 76 (proportional STV)',
    lastElection: '3 พ.ค. 2025 — พรรคแรงงาน (Labor) ชนะถล่มทลาย ขยายเสียงข้างมากเป็นสมัยที่ 2', lastElectionEn: '3 May 2025: Labor won a 2nd term in a landslide with a larger majority',
    summary: 'ประเทศประชาธิปไตยระบบเวสต์มินสเตอร์ที่มีกฎหมายบังคับใช้สิทธิเลือกตั้ง (Compulsory Voting) และใช้ระบบจัดอันดับผู้สมัคร (Preferential Voting)',
    summaryEn: 'A Westminster democracy with compulsory voting, where voters rank the candidates (preferential voting).'
  },
  '554': {
    cont: 'oceania', subTh: 'ออสเตรเลียและนิวซีแลนด์', subEn: 'Australia & New Zealand', gov: 'parl_mon', hasMap: 'nz', flag: '../stats/flags/nz.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภาสภาเดียว (บัตร 2 ใบ MMP)', govDetailEn: 'Constitutional monarchy · Single-chamber parliament (2 ballots, MMP)',
    headState: 'สมเด็จพระเจ้าชาร์ลส์ที่ 3 (ผู้สำเร็จราชการ ซินดี กิโร)', headStateEn: 'King Charles III (Governor-General Cindy Kiro)',
    headGov: 'นายกรัฐมนตรีรักษาการ คริสโตเฟอร์ ลักซอน (หลังเลือกตั้ง พ.ย. 2026)', headGovEn: 'Caretaker Prime Minister Christopher Luxon (after the Nov 2026 election)',
    ruling: 'แนวร่วม National + ACT + NZ First (ระหว่างจัดตั้งรัฐบาลหลังเลือกตั้ง 2026)', rulingEn: 'National + ACT + NZ First (a government is still being formed after the 2026 election)',
    legislature: 'สภาผู้แทนราษฎร 120 ที่นั่ง (ระบบจัดสรรปันส่วนผสม MMP · วาระ 3 ปี)', legislatureEn: 'House of Representatives 120 seats (mixed-member proportional, MMP · 3-year terms)',
    lastElection: '7 พ.ย. 2026 — เลือกตั้งทั่วไปแบบ MMP คะแนนสูสีระหว่างขั้ว National และ Labor', lastElectionEn: '7 Nov 2026: a close general election under MMP between the National and Labour blocs',
    summary: 'เปลี่ยนมาใช้ระบบเลือกตั้งแบบสัดส่วนผสม MMP ตั้งแต่ปี 1996 พร้อมโควตาเขตเฉพาะชาวเมารี (Māori electorates)',
    summaryEn: 'New Zealand has used the mixed-member proportional system (MMP) since 1996, with reserved Māori electorates.'
  },

  /* ===== เมลานีเซีย (4 ประเทศ) ===== */
  '598': {
    cont: 'oceania', subTh: 'เมลานีเซีย', subEn: 'Melanesia', gov: 'parl_mon', hasMap: 'pg', flag: '../stats/flags/pg.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภาสภาเดียว (เครือจักรภพ)', govDetailEn: 'Constitutional monarchy · Single-chamber parliament (Commonwealth)',
    headState: 'สมเด็จพระเจ้าชาร์ลส์ที่ 3 (ผู้สำเร็จราชการแทนพระองค์)', headStateEn: 'King Charles III (represented by the governor-general)',
    headGov: 'นายกรัฐมนตรี เจมส์ มาราเป', headGovEn: 'Prime Minister James Marape',
    ruling: 'พรรค Pangu Pati และพรรคร่วมรัฐบาล', rulingEn: 'Pangu Pati and coalition partners',
    legislature: 'รัฐสภาแห่งชาติ 118 ที่นั่ง (เลือกตั้งจัดอันดับ LPV · วาระ 5 ปี)', legislatureEn: 'National Parliament 118 seats (ranked LPV voting · 5-year terms)',
    lastElection: 'ก.ค. 2022 — พรรค Pangu ของมาราเปได้เสียงมากสุดและจัดตั้งรัฐบาลผสม', lastElectionEn: 'Jul 2022: Marape\'s Pangu Pati won the most seats and formed a coalition',
    summary: 'ประเทศที่มีความหลากหลายทางภาษาสูงที่สุดในโลก ใช้ระบบเลือกตั้งแบบจัดอันดับ 3 ลำดับ (Limited Preferential Voting)',
    summaryEn: 'The most linguistically diverse country in the world. Voters rank 3 candidates (Limited Preferential Voting).'
  },
  '242': {
    cont: 'oceania', subTh: 'เมลานีเซีย', subEn: 'Melanesia', gov: 'parl_rep', flag: '../stats/flags/fj.svg', hasMap: true,
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ระบบสัดส่วนเปิดบัญชีรายชื่อ)', govDetailEn: 'Parliamentary republic, single chamber (open-list proportional)',
    headState: 'ประธานาธิบดี ไนกามา ลาลาบาลาวู', headStateEn: 'President Naiqama Lalabalavu',
    headGov: 'นายกรัฐมนตรี ซิติเวนี ราบูคา', headGovEn: 'Prime Minister Sitiveni Rabuka',
    ruling: 'รัฐบาลผสม People\'s Alliance + NFP + SODELPA', rulingEn: 'People\'s Alliance + NFP + SODELPA coalition',
    legislature: 'รัฐสภาฟิจิ 55 ที่นั่ง (เขตเดียวทั้งประเทศ · เกณฑ์ 5%)', legislatureEn: 'Parliament of Fiji 55 seats (one nationwide district · 5% threshold)',
    lastElection: '14 ธ.ค. 2022 — แนวร่วมราบูคาตั้งรัฐบาลผสม ยุติยุคแฟรงก์ ไบนิมารามา 16 ปี', lastElectionEn: '14 Dec 2022: Rabuka\'s alliance formed a coalition, ending Frank Bainimarama\'s 16 years in power',
    summary: 'เลือกตั้ง ส.ส. แบบสัดส่วนบัญชีรายชื่อเปิดทั้งประเทศเป็นเขตเดียว ประธานาธิบดีได้รับเลือกโดยรัฐสภา',
    summaryEn: 'MPs are elected from open party lists in one nationwide district. Parliament elects the president.'
  },
  '090': {
    cont: 'oceania', subTh: 'เมลานีเซีย', subEn: 'Melanesia', gov: 'parl_mon', hasMap: 'sb', flag: '../stats/flags/sb.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภาสภาเดียว (เครือจักรภพ)', govDetailEn: 'Constitutional monarchy · Single-chamber parliament (Commonwealth)',
    headState: 'สมเด็จพระเจ้าชาร์ลส์ที่ 3 (ผู้สำเร็จราชการแทนพระองค์)', headStateEn: 'King Charles III (represented by the governor-general)',
    headGov: 'นายกรัฐมนตรี แมทธิว เวล (Matthew Wale)', headGovEn: 'Prime Minister Matthew Wale',
    ruling: 'รัฐบาลผสมหลายพรรคและ ส.ส. อิสระ', rulingEn: 'Multi-party coalition and independent MPs',
    legislature: 'รัฐสภาแห่งชาติ 50 ที่นั่ง (แบ่งเขต FPTP · วาระ 4 ปี)', legislatureEn: 'National Parliament 50 seats (FPTP districts · 4-year terms)',
    lastElection: 'เม.ย. 2024 — เลือกตั้งทั่วไป ส.ส. 50 เขต ไม่มีพรรคใดครองเสียงข้างมากเด็ดขาด', lastElectionEn: 'Apr 2024 (general election): MPs elected in 50 districts, and no party won an outright majority',
    summary: 'ระบบรัฐสภาเวสต์มินสเตอร์ที่ ส.ส. อิสระและพรรคขนาดเล็กจับขั้วเปลี่ยนรัฐบาลได้ผ่านมติไม่ไว้วางใจ',
    summaryEn: 'A Westminster parliament where independents and small parties can team up and change the government through a no-confidence vote.'
  },
  '548': {
    cont: 'oceania', subTh: 'เมลานีเซีย', subEn: 'Melanesia', gov: 'parl_rep', hasMap: 'vu', flag: '../stats/flags/vu.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (พหุพรรคและรัฐบาลผสม)', govDetailEn: 'Parliamentary republic, single chamber (multi-party, coalition governments)',
    headState: 'ประธานาธิบดี นิเคนิเก วูโรบาราวู', headStateEn: 'President Nikenike Vurobaravu',
    headGov: 'นายกรัฐมนตรี โจแธม นาพัต (Jotham Napat)', headGovEn: 'Prime Minister Jotham Napat',
    ruling: 'รัฐบาลผสมนำโดยพรรค Leaders Party of Vanuatu (LPV) และ Vanua\'aku Pati', rulingEn: 'Coalition led by the Leaders Party of Vanuatu (LPV) and Vanua\'aku Pati',
    legislature: 'รัฐสภาวานูอาตู 52 ที่นั่ง (ระบบ SNTV · วาระ 4 ปี)', legislatureEn: 'Parliament of Vanuatu 52 seats (SNTV · 4-year terms)',
    lastElection: '16 ม.ค. 2025 — เลือกตั้งก่อนกำหนด นำไปสู่รัฐบาลผสมเอกภาพภายใต้โจแธม นาพัต', lastElectionEn: '16 Jan 2025: a snap election led to a unity coalition under Jotham Napat',
    summary: 'ประธานาธิบดีได้รับเลือกจากคณะผู้เลือกตั้งที่ประกอบด้วย ส.ส. และประธานสภาจังหวัด มีระบบหลายพรรคสูง',
    summaryEn: 'The president is chosen by an electoral college of MPs and heads of the provincial councils. Vanuatu has a large number of parties.'
  },

  /* ===== ไมโครนีเซีย (5 ประเทศ) ===== */
  '583': {
    cont: 'oceania', subTh: 'ไมโครนีเซีย', subEn: 'Micronesia', gov: 'parl_rep', hasMap: 'fm', flag: '../stats/flags/fm.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐ 4 รัฐ (สภาเลือกประธานาธิบดีจากสมาชิกสภา · ไม่มีพรรคการเมือง)', govDetailEn: 'Federal republic of 4 states (congress elects the president from its members · no political parties)',
    headState: 'ประธานาธิบดี เวสลีย์ ซิมินา (Wesley Simina)', headStateEn: 'President Wesley Simina',
    headGov: 'ประธานาธิบดี เวสลีย์ ซิมินา', headGovEn: 'President Wesley Simina',
    ruling: 'ระบบปลอดพรรคการเมือง (ผู้สมัครอิสระทั้งหมด)', rulingEn: 'No political parties (all candidates are independents)',
    legislature: 'สภาคองเกรส 14 ที่นั่ง (10 เขตวาระ 2 ปี + 4 ตัวแทนรัฐวาระ 4 ปี)', legislatureEn: 'Congress 14 seats (10 district seats for 2 years + 4 state seats for 4 years)',
    lastElection: 'มี.ค. 2025 — เลือกตั้งสภาคองเกรสกลางเทอม (ผู้สมัครอิสระ)', lastElectionEn: 'Mar 2025: midterm congressional election (independent candidates)',
    summary: 'สหพันธรัฐ 4 รัฐ (แยป, ชุก, โปนเปย์, คอสไร) โดยสภาคองเกรสเลือกประธานาธิบดีจาก ส.ส. ประเภทตัวแทนรัฐวาระ 4 ปี',
    summaryEn: 'A federation of 4 states (Yap, Chuuk, Pohnpei and Kosrae). Congress elects the president from the members who hold state seats for 4 years.'
  },
  '296': {
    cont: 'oceania', subTh: 'ไมโครนีเซีย', subEn: 'Micronesia', gov: 'parl_rep', hasMap: 'ki', flag: '../stats/flags/ki.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาที่ประชาชนเลือกตั้งประธานาธิบดีโดยตรงจากรายชื่อที่สภาเสนอ', govDetailEn: 'Parliamentary republic where voters choose the president from candidates named by parliament',
    headState: 'ประธานาธิบดี ตาเนติ มาอาเมา (Taneti Maamau)', headStateEn: 'President Taneti Maamau',
    headGov: 'ประธานาธิบดี ตาเนติ มาอาเมา', headGovEn: 'President Taneti Maamau',
    ruling: 'พรรค Tobwaan Kiribati Party (TKP)', rulingEn: 'Tobwaan Kiribati Party (TKP)',
    legislature: 'สภาผู้แทนฯ (Maneaba ni Maungatabu) 46 ที่นั่ง (วาระ 4 ปี)', legislatureEn: 'House of Assembly (Maneaba ni Maungatabu) 46 seats (4-year terms)',
    lastElection: 'ส.ค.–ต.ค. 2024 — พรรค TKP ครองเสียงข้างมาก และมาอาเมาชนะเลือกตั้ง ปธน. สมัยที่ 3', lastElectionEn: 'Aug–Oct 2024: the TKP won a majority, and Maamau won a 3rd term as president',
    summary: 'ระบบลูกผสมเอกลักษณ์: ประชาชนเลือก ส.ส. ก่อน จากนั้นสภาเสนอชื่อ ส.ส. 3–4 คนให้ประชาชนทั่วประเทศลงคะแนนเลือกเป็นประธานาธิบดี',
    summaryEn: 'A distinctive hybrid: voters first elect MPs, then parliament nominates 3–4 of them, and the whole country votes for one to be president.'
  },
  '584': {
    cont: 'oceania', subTh: 'ไมโครนีเซีย', subEn: 'Micronesia', gov: 'parl_rep', hasMap: 'mh', flag: '../stats/flags/mh.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (สภาเลือกประธานาธิบดีเป็นทั้งประมุขและหัวหน้ารัฐบาล)', govDetailEn: 'Parliamentary republic (parliament elects a president who is both head of state and head of government)',
    headState: 'ประธานาธิบดี ฮิลดา ไฮเน (Hilda Heine)', headStateEn: 'President Hilda Heine',
    headGov: 'ประธานาธิบดี ฮิลดา ไฮเน', headGovEn: 'President Hilda Heine',
    ruling: 'แนวร่วมอิสระในสภา (ไม่มีพรรคการเมืองทางการ)', rulingEn: 'Independent groups in parliament (no official parties)',
    legislature: 'สภานิติบัญญัติ (Nitijeļā) 33 ที่นั่ง (วาระ 4 ปี)', legislatureEn: 'Legislature (Nitijeļā) 33 seats (4-year terms)',
    lastElection: 'พ.ย. 2023 — สภาเลือกฮิลดา ไฮเน กลับมารับตำแหน่งประธานาธิบดีสมัยที่ 2 ใน ม.ค. 2024', lastElectionEn: 'Nov 2023 (general election): parliament then chose Hilda Heine for a 2nd term from Jan 2024',
    summary: 'รัฐหมู่เกาะในมหาสมุทรแปซิฟิกที่ผูกพันสัญญา COFA กับสหรัฐฯ และมีสภาหัวหน้าเผ่า (Council of Iroij) เป็นที่ปรึกษา',
    summaryEn: 'A Pacific island state tied to the US by the COFA agreement. The Council of Iroij, a council of chiefs, acts as an adviser.'
  },
  '520': {
    cont: 'oceania', subTh: 'ไมโครนีเซีย', subEn: 'Micronesia', gov: 'parl_rep', hasMap: 'nr', flag: '../stats/flags/nr.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (สภาเลือกประธานาธิบดี · บังคับใช้สิทธิเลือกตั้ง)', govDetailEn: 'Parliamentary republic (parliament elects the president · compulsory voting)',
    headState: 'ประธานาธิบดี เดวิด อะเดียง (David Adeang)', headStateEn: 'President David Adeang',
    headGov: 'ประธานาธิบดี เดวิด อะเดียง', headGovEn: 'President David Adeang',
    ruling: 'ระบบปลอดพรรคการเมือง (กลุ่ม ส.ส. อิสระ)', rulingEn: 'No political parties (groups of independent MPs)',
    legislature: 'รัฐสภานาอูรู 19 ที่นั่ง (ระบบจัดอันดับ Dowdall · วาระ 3 ปี)', legislatureEn: 'Parliament of Nauru 19 seats (ranked Dowdall system · 3-year terms)',
    lastElection: 'ต.ค. 2025 — เลือกตั้งทั่วไป ส.ส. 19 ที่นั่ง และสภาเลือกเดวิด อะเดียง ต่ออีกสมัย', lastElectionEn: 'Oct 2025: 19 MPs were elected, and parliament chose David Adeang for another term',
    summary: 'ประเทศสาธารณรัฐที่มีพื้นที่เล็กที่สุดในโลก ใช้สูตรนับคะแนนจัดอันดับเฉพาะตัว (Dowdall system)',
    summaryEn: 'The world\'s smallest republic by area. It has its own formula for counting ranked votes (the Dowdall system).'
  },
  '585': {
    cont: 'oceania', subTh: 'ไมโครนีเซีย', subEn: 'Micronesia', gov: 'pres', hasMap: 'pw', flag: '../stats/flags/pw.svg',
    govDetailTh: 'สาธารณรัฐระบบประธานาธิบดี 2 สภา (ไม่มีพรรคการเมือง)',
    govDetailEn: 'Bicameral non-partisan presidential republic',
    headState: 'ประธานาธิบดี ซูแรนเจล วิปส์ จูเนียร์ (Surangel Whipps Jr.)', headStateEn: 'President Surangel Whipps Jr.',
    headGov: 'ประธานาธิบดี ซูแรนเจล วิปส์ จูเนียร์', headGovEn: 'President Surangel Whipps Jr.',
    ruling: 'ระบบปลอดพรรคการเมือง (ผู้สมัครอิสระทั้งหมด)', rulingEn: 'Non-partisan system (all candidates independent)',
    legislature: 'สภาผู้แทนฯ 16 ที่นั่ง (16 รัฐ) · วุฒิสภา 13 ที่นั่ง (วาระ 4 ปี)',
    legislatureEn: 'House of Delegates: 16 seats (16 states) · Senate: 13 at-large seats (4-year term)',
    lastElection: '5 พ.ย. 2024 — วิปส์ จูเนียร์ ชนะ ปธน. สมัยที่ 2 (57.7%) พร้อมเลือกตั้ง ส.ส. อิสระครบ 16 รัฐ',
    lastElectionEn: '5 Nov 2024 — Surangel Whipps Jr. won a 2nd presidential term (57.7%) alongside independent House elections across all 16 states',
    summary: 'เลือกตั้งประธานาธิบดีและรองประธานาธิบดีแยกบัตรกันโดยตรง พร้อมมีสภาหัวหน้าเผ่า (Council of Chiefs) ให้คำปรึกษาด้านจารีต',
    summaryEn: 'Elects the president and vice president on separate direct ballots, with a traditional Council of Chiefs advising on customary law.'
  },

  /* ===== พอลินีเซีย (3 ประเทศ) ===== */
  '882': {
    cont: 'oceania', subTh: 'พอลินีเซีย', subEn: 'Polynesia', gov: 'parl_rep', hasMap: 'ws', flag: '../stats/flags/ws.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (ผสานระบบหัวหน้าตระกูล Matai · โควตา ส.ส. หญิง 10%)', govDetailEn: 'Parliamentary republic (combined with the matai system of family chiefs · 10% quota for women MPs)',
    headState: 'โอ เล อาโอ โอ เล มาโล ตูอิมาเลอาลิอิฟาโน วาอาเลโตอา ซูอาเลาวี ที่ 2', headStateEn: 'O le Ao o le Malo Tuimalealiʻifano Vaʻaletoʻa Sualauvi II',
    headGov: 'นายกรัฐมนตรี ลาอาอูลี เลอูอาเตอา ชมิดต์', headGovEn: 'Prime Minister Laʻauli Leuatea Schmidt',
    ruling: 'พรรค FAST (Faʻatuatua i le Atua Samoa ua Tasi)', rulingEn: 'FAST party (Faʻatuatua i le Atua Samoa ua Tasi)',
    legislature: 'สภานิติบัญญัติ (Fono) 51 ที่นั่ง (แบ่งเขต FPTP · วาระ 5 ปี)', legislatureEn: 'Legislative Assembly (Fono) 51 seats (FPTP districts · 5-year terms)',
    lastElection: 'ส.ค. 2025 — พรรค FAST ชนะเสียงข้างมากและจัดตั้งรัฐบาลชุดใหม่', lastElectionEn: 'Aug 2025: FAST won a majority and formed the new government',
    summary: 'ผู้สมัครรับเลือกตั้ง ส.ส. ต้องได้รับตำแหน่งหัวหน้าตระกูลตามจารีต (Matai) พร้อมกฎรับประกันสัดส่วน ส.ส. หญิงขั้นต่ำ 10%',
    summaryEn: 'Candidates must hold a traditional chiefly title (matai), and at least 10% of MPs must be women.'
  },
  '776': {
    cont: 'oceania', subTh: 'พอลินีเซีย', subEn: 'Polynesia', gov: 'parl_mon', hasMap: 'to', flag: '../stats/flags/to.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญแบบกึ่งอำนาจนำ (ราชอาณาจักรแห่งเดียวในแปซิฟิก)', govDetailEn: 'Semi-constitutional monarchy (the only kingdom in the Pacific)',
    headState: 'สมเด็จพระราชาธิบดีตูปูที่ 6 (King Tupou VI)', headStateEn: 'King Tupou VI',
    headGov: 'นายกรัฐมนตรี ฟาตาเฟฮี ฟากาฟานูอา', headGovEn: 'Prime Minister Fatafehi Fakafānua',
    ruling: 'ผู้แทนประชาชนอิสระและกลุ่มขุนนางในสภา', rulingEn: 'Independent people\'s representatives and nobles in parliament',
    legislature: 'สภานิติบัญญัติ 26 ที่นั่ง (ประชาชนเลือก 17 + ขุนนางเลือกกันเอง 9)', legislatureEn: 'Legislative Assembly 26 seats (17 elected by the people + 9 chosen by the nobles from among themselves)',
    lastElection: 'พ.ย. 2025 — เลือกตั้งทั่วไป ส.ส. ประชาชน 17 เขต และขุนนาง 9 ที่นั่ง', lastElectionEn: 'Nov 2025 (general election): 17 people\'s seats and 9 nobles\' seats',
    summary: 'ปฏิรูปประชาธิปไตยปี 2010 ให้ประชาชนเลือกเสียงข้างมากในสภา (17 จาก 26 ที่นั่ง) และสภาเป็นผู้เสนอชื่อนายกรัฐมนตรี',
    summaryEn: 'Democratic reform in 2010 let the people elect a majority of parliament (17 of 26 seats), and parliament nominates the prime minister.'
  },
  '798': {
    cont: 'oceania', subTh: 'พอลินีเซีย', subEn: 'Polynesia', gov: 'parl_mon', hasMap: 'tv', flag: '../stats/flags/tv.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภาสภาเดียว (ปลอดพรรคการเมือง)', govDetailEn: 'Constitutional monarchy · Single-chamber parliament (no political parties)',
    headState: 'สมเด็จพระเจ้าชาร์ลส์ที่ 3 (ผู้สำเร็จราชการแทนพระองค์)', headStateEn: 'King Charles III (represented by the governor-general)',
    headGov: 'นายกรัฐมนตรี เฟเลติ เตโอ (Feleti Teo)', headGovEn: 'Prime Minister Feleti Teo',
    ruling: 'ระบบปลอดพรรคการเมือง (ส.ส. อิสระทั้งหมด)', rulingEn: 'No political parties (all MPs are independents)',
    legislature: 'รัฐสภาตูวาลู (Fale i Fono) 16 ที่นั่ง (8 เกาะ · วาระ 4 ปี)', legislatureEn: 'Parliament of Tuvalu (Fale i Fono) 16 seats (8 islands · 4-year terms)',
    lastElection: 'ม.ค. 2024 — สภาเลือกเฟเลติ เตโอ เป็นนายกรัฐมนตรีโดยไร้คู่แข่ง', lastElectionEn: 'Jan 2024 (general election): parliament then chose Feleti Teo as prime minister unopposed',
    summary: 'ประเทศหมู่เกาะขนาดเล็กในเครือจักรภพที่ไม่มีพรรคการเมืองอย่างเป็นทางการ อาศัยฉันทามติของ ส.ส. จาก 8 เกาะในการเลือกนายกรัฐมนตรี',
    summaryEn: 'A small Commonwealth island nation with no formal political parties. MPs from 8 islands choose the prime minister by consensus.'
  },
  '540': {
    cont: 'oceania',
    subTh: 'เมลานีเซีย', subEn: 'Melanesia',
    gov: 'parl_rep',
    territory: true, tagTh: 'ดินแดนฝรั่งเศส', tagEn: 'French Territory',
    flag: '../stats/flags/nc.svg',
    govDetailTh: 'ดินแดนปกครองพิเศษของฝรั่งเศส (Sui Generis Collectivity) · รัฐบาลแบบคณะผู้บริหารร่วม',
    govDetailEn: 'Special collectivity of France (sui generis) · collegial government',
    headState: 'ประธานาธิบดี เอ็มมานูเอล มาครง (แห่งฝรั่งเศส)',
    headStateEn: 'President Emmanuel Macron (of France)',
    headGov: 'ประธานรัฐบาล มิลาคูโล ตูกูมูลี (รับตำแหน่ง ส.ค. 2026)',
    headGovEn: 'President of the Government Milakulo Tukumuli (took office Aug 2026)',
    ruling: 'รัฐบาลคณะร่วม นำโดยพรรค Éveil Océanien ร่วมกับฝ่ายนิยมฝรั่งเศสและสายกลาง',
    rulingEn: 'Collegial government led by Éveil Océanien with loyalist and centrist blocs',
    legislature: 'รัฐสภานิวแคลิโดเนีย (Congress) 54 ที่นั่ง (มาจาก 3 สภาจังหวัด)',
    legislatureEn: 'Congress of New Caledonia, 54 seats (drawn from 3 provincial assemblies)',
    lastElection: '28 มิ.ย. 2026 — เลือกตั้งสภาจังหวัดหลังเลื่อนจากวิกฤตจลาจลปี 2024 ก่อนตั้งรัฐบาลใหม่กลางปี 2026',
    lastElectionEn: '28 Jun 2026: provincial elections held after delays from the 2024 unrest, followed by a new collegial government',
    summary: 'ดินแดนพิเศษของฝรั่งเศสในแปซิฟิกใต้ เคยลงประชามติเอกราช 3 ครั้ง (2018–2021) และมีระบบรัฐบาลร่วมสัดส่วนที่แบ่งโควตาระหว่างฝ่ายนิยมฝรั่งเศสกับฝ่ายเอกราชคานัก',
    summaryEn: 'A special French collectivity in the South Pacific that held three independence referendums (2018–2021) and uses a proportional collegial cabinet.'
  }
});
