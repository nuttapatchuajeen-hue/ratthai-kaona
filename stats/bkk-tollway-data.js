/**
 * bkk-tollway-data.js
 * ชุดข้อมูลโครงข่ายทางด่วน มอเตอร์เวย์ ด่านเก็บค่าผ่านทาง ป้ายทางแยก และทางขึ้น-ลง กรุงเทพฯ และปริมณฑล
 * สำหรับหน้า stats/bkk-tollway.html — โปรเจกต์ รัฐไทยก้าวหน้า (ratthai-kaona)
 *
 * - จัดทำเพื่อการศึกษาและฝึกอ่านป้ายจราจรบนทางพิเศษ/ทางหลวงพิเศษ ไม่ใช่แผนที่ทางการของ กทพ. หรือกรมทางหลวง ห้ามใช้ขณะขับรถ
 * - พิกัดเส้นทางหลักผสานเข้ากับข้อมูล OpenStreetMap 3 มิติจริงจาก bkk-elevated-data.js และแนวเส้นทางเชื่อมต่อระหว่างเมือง
 * - อัตราค่าผ่านทางอ้างอิงประกาศ กทพ. (EXAT) · BEM · กรมทางหลวง (DOH) · บมจ.ทางยกระดับดอนเมือง (DMT) (ตรวจสอบ ธ.ค. 2569)
 */
(function (root) {
  "use strict";

  /* ── 15 สายทางพิเศษ / ทางยกระดับ / ทางหลวงพิเศษ (มอเตอร์เวย์) ── */
  var ROADS = [
    {
      id: "cm",
      th: "ทางพิเศษเฉลิมมหานคร",
      en: "Chaloem Maha Nakhon Expressway",
      shortTh: "เฉลิมมหานคร",
      shortEn: "Chaloem Maha Nakhon",
      color: "#d7263d",
      sign: "ex",
      opTh: "การทางพิเศษแห่งประเทศไทย (กทพ.)",
      opEn: "EXAT",
      stageTh: "ทางด่วนขั้นที่ 1 · 27.1 กม.",
      stageEn: "1st Stage Expressway · 27.1 km",
      km: 27.1,
      status: "open",
      tollType: "flat",
      fares: [50, 75, 110],
      tollNoteTh: "ระบบปิดแบบเหมาจ่ายที่ด่านขาเข้า (รถ 4 ล้อ ฿50 · 6–10 ล้อ ฿75 · >10 ล้อ ฿110) เชื่อมต่อโครงข่ายทางพิเศษศรีรัชได้โดยไม่ต้องจ่ายซ้ำในเขตเมือง",
      tollNoteEn: "Flat fare paid on entry (Car ฿50 · 6–10w ฿75 · >10w ฿110). Connects directly into inner-city Si Rat Expressway.",
      matchRe: "เฉลิมมหานคร|Chaloem Mahanakhon",
      labelAt: [100.560, 13.713],
      center: [100.555, 13.718],
      corridor: [
        [100.5540, 13.7662], [100.5528, 13.7580], [100.5513, 13.7510], [100.5498, 13.7425],
        [100.5504, 13.7322], [100.5515, 13.7208], [100.5542, 13.7145], [100.5625, 13.7118],
        [100.5760, 13.7110], [100.5880, 13.7042], [100.5985, 13.6940], [100.6062, 13.6795],
        [100.6078, 13.6690], [100.6122, 13.6660]
      ],
      branches: [
        [
          [100.5542, 13.7145], [100.5435, 13.7068], [100.5315, 13.6980], [100.5210, 13.6905],
          [100.5172, 13.6818], [100.5095, 13.6790], [100.4940, 13.6795], [100.4832, 13.6816],
          [100.4712, 13.6806]
        ]
      ],
      starters: [
        { fork: "cm_bn_n", labelTh: "จากบางนา → ดินแดง / ศรีรัช", labelEn: "Bang Na → Din Daeng / Si Rat" },
        { fork: "cm_dd_s", labelTh: "จากดินแดง → ท่าเรือ / บางนา / ดาวคะนอง", labelEn: "Din Daeng → Port / Bang Na / Dao Khanong" },
        { fork: "cm_dk_e", labelTh: "จากดาวคะนอง → สะพานพระราม 9 → บางโคล่", labelEn: "Dao Khanong → Rama IX Bridge → Bang Khlo" }
      ]
    },
    {
      id: "sr",
      th: "ทางพิเศษศรีรัช",
      en: "Si Rat Expressway",
      shortTh: "ศรีรัช",
      shortEn: "Si Rat",
      color: "#1f6fd6",
      sign: "ex",
      opTh: "กทพ. / BEM",
      opEn: "EXAT / BEM",
      stageTh: "ทางด่วนขั้นที่ 2 · 38.4 กม.",
      stageEn: "2nd Stage Expressway · 38.4 km",
      km: 38.4,
      status: "open",
      tollType: "flat",
      fares: [50, 75, 110],
      tollNoteTh: "ในเมือง ฿50 · ด่านประชาชื่น (ส่วน C มุ่งหน้าแจ้งวัฒนะ) เก็บเพิ่ม ฿15 (รถ 4 ล้อ) · ด่านอโศก 3/4 ส่วน D ฿25",
      tollNoteEn: "Inner city ฿50; Pracha Chuen plaza (Sector C north) adds ฿15; Asok/Rama IX Sector D ฿25.",
      matchRe: "ศรีรัช|Sirat|Si Rat",
      labelAt: [100.525, 13.758],
      center: [100.545, 13.765],
      corridor: [
        [100.5345, 13.9035], [100.5418, 13.8840], [100.5432, 13.8610], [100.5418, 13.8420],
        [100.5382, 13.8220], [100.5335, 13.8020], [100.5302, 13.7845], [100.5270, 13.7695],
        [100.5252, 13.7575], [100.5222, 13.7440], [100.5205, 13.7320], [100.5198, 13.7205],
        [100.5210, 13.7068], [100.5215, 13.6930]
      ],
      branches: [
        [
          [100.5270, 13.7695], [100.5390, 13.7650], [100.5472, 13.7578], [100.5582, 13.7545],
          [100.5735, 13.7532], [100.5910, 13.7515], [100.6085, 13.7495], [100.6305, 13.7435],
          [100.6462, 13.7392]
        ]
      ],
      starters: [
        { fork: "sr_mk_w", labelTh: "จากต่างระดับมักกะสัน → อนุสาวรีย์ฯ / แจ้งวัฒนะ", labelEn: "Makkasan → Victory Monument / Chaeng Watthana" },
        { fork: "sr_pt_s", labelTh: "จากพญาไท → สีลม / สาทร / บางโคล่", labelEn: "Phaya Thai → Si Lom / Sathon / Bang Khlo" },
        { fork: "sr_r9_e", labelTh: "จากมักกะสัน → พระราม 9 / ศรีนครินทร์ / M7", labelEn: "Makkasan → Rama IX / Srinagarindra / M7" },
        { fork: "sr_cw_s", labelTh: "จากแจ้งวัฒนะ → งามวงศ์วาน → ประชาชื่น → พญาไท", labelEn: "Chaeng Watthana → Pracha Chuen → Phaya Thai" }
      ]
    },
    {
      id: "pr",
      th: "ทางพิเศษประจิมรัถยา",
      en: "Prachim Ratthaya Expressway",
      shortTh: "ประจิมรัถยา",
      shortEn: "Prachim Ratthaya",
      color: "#00a0c4",
      sign: "ex",
      opTh: "กทพ. / BEM",
      opEn: "EXAT / BEM",
      stageTh: "สายศรีรัช–วงแหวนรอบนอกตะวันตก · 16.7 กม.",
      stageEn: "Si Rat–Western Outer Ring · 16.7 km",
      km: 16.7,
      status: "open",
      tollType: "flat",
      fares: [65, 105, 150],
      tollNoteTh: "เหมาจ่ายตลอดสาย (รถ 4 ล้อ ฿65 · 6–10 ล้อ ฿105 · >10 ล้อ ฿150) เชื่อมบางซื่อ–จตุจักร ไปถึงวงแหวนตะวันตก (ตลิ่งชัน/ฉิมพลี)",
      tollNoteEn: "Flat fare (Car ฿65 · 6–10w ฿105 · >10w ฿150) linking Chatuchak/Bang Sue straight to Western Outer Ring.",
      matchRe: "ประจิมรัถยา|Prachim Ratthaya",
      labelAt: [100.465, 13.802],
      center: [100.470, 13.798],
      corridor: [
        [100.5365, 13.8065], [100.5250, 13.8075], [100.5110, 13.8078], [100.4945, 13.8025],
        [100.4780, 13.7980], [100.4615, 13.7952], [100.4435, 13.7940], [100.4250, 13.7918],
        [100.4095, 13.7905]
      ],
      starters: [
        { fork: "pr_bs_w", labelTh: "จากบางซื่อ → ราชพฤกษ์ → ฉิมพลี (วงแหวนตะวันตก)", labelEn: "Bang Sue → Ratchaphruek → Chimphli (M9 West)" },
        { fork: "pr_ch_e", labelTh: "จากฉิมพลี → ตลิ่งชัน → จตุจักร / ศรีรัช", labelEn: "Chimphli → Taling Chan → Chatuchak / Si Rat" }
      ]
    },
    {
      id: "cr",
      th: "ทางพิเศษฉลองรัช",
      en: "Chalong Rat Expressway",
      shortTh: "ฉลองรัช",
      shortEn: "Chalong Rat",
      color: "#ef8200",
      sign: "ex",
      opTh: "การทางพิเศษแห่งประเทศไทย (กทพ.)",
      opEn: "EXAT",
      stageTh: "สายรามอินทรา–อาจณรงค์ · 28.2 กม.",
      stageEn: "Ram Inthra–At Narong · 28.2 km",
      km: 28.2,
      status: "open",
      tollType: "flat",
      fares: [45, 65, 90],
      tollNoteTh: "รถ 4 ล้อ ฿45 (ช่วงอาจณรงค์–จตุโชติ) เชื่อมอาจณรงค์–พระราม 9–ลาดพร้าว–รามอินทรา–วงแหวนตะวันออก M9",
      tollNoteEn: "Flat fare Car ฿45 · 6–10w ฿65 · >10w ฿90 along At Narong – Rama IX – Lat Phrao – Ram Inthra – Chatuchot.",
      matchRe: "ฉลองรัช|Chalong Rat",
      labelAt: [100.625, 13.812],
      center: [100.618, 13.792],
      corridor: [
        [100.5882, 13.7048], [100.5945, 13.7205], [100.5988, 13.7395], [100.6015, 13.7535],
        [100.6085, 13.7715], [100.6152, 13.7935], [100.6225, 13.8145], [100.6318, 13.8355],
        [100.6425, 13.8548], [100.6560, 13.8755], [100.6745, 13.8985], [100.6920, 13.9175]
      ],
      starters: [
        { fork: "cr_an_n", labelTh: "จากอาจณรงค์ → พระราม 9 → รามอินทรา → จตุโชติ", labelEn: "At Narong → Rama IX → Ram Inthra → Chatuchot" },
        { fork: "cr_ct_s", labelTh: "จากจตุโชติ → รามอินทรา → ลาดพร้าว → พระราม 9", labelEn: "Chatuchot → Ram Inthra → Lat Phrao → Rama IX" }
      ]
    },
    {
      id: "ud",
      th: "ทางพิเศษอุดรรัถยา",
      en: "Udon Ratthaya Expressway",
      shortTh: "อุดรรัถยา",
      shortEn: "Udon Ratthaya",
      color: "#7d42c8",
      sign: "ex",
      opTh: "กทพ. / NECL",
      opEn: "EXAT / NECL",
      stageTh: "สายบางปะอิน–ปากเกร็ด · 32.0 กม.",
      stageEn: "Bang Pa-in–Pak Kret · 32.0 km",
      km: 32.0,
      status: "open",
      tollType: "section",
      fares: [45, 100, 150],
      tollNoteTh: "ต่อเชื่อมจากศรีรัช (แจ้งวัฒนะ) มุ่งหน้าเมืองทองธานี–ศรีสมาน–บางพูน–เชียงราก–บางปะอิน · ช่วงแจ้งวัฒนะ–เชียงราก ฿45 · ถึงบางปะอิน ฿55",
      tollNoteEn: "North extension of Si Rat from Chaeng Watthana via Muang Thong Thani & Chiang Rak to Bang Pa-in (฿45–฿55 car).",
      matchRe: "อุดรรัถยา|Udon Ratthaya",
      labelAt: [100.555, 13.980],
      center: [100.554, 13.995],
      corridor: [
        [100.5345, 13.9035], [100.5422, 13.9205], [100.5502, 13.9415], [100.5542, 13.9685],
        [100.5558, 13.9965], [100.5568, 14.0320], [100.5582, 14.0690], [100.5625, 14.1120],
        [100.5765, 14.1550], [100.6055, 14.1875]
      ],
      starters: [
        { fork: "ud_cw_n", labelTh: "จากแจ้งวัฒนะ → เมืองทองธานี → บางปะอิน", labelEn: "Chaeng Watthana → Muang Thong Thani → Bang Pa-in" }
      ]
    },
    {
      id: "s1",
      th: "ทางพิเศษสายบางนา–อาจณรงค์ (S1)",
      en: "Bang Na–At Narong (S1)",
      shortTh: "S1 บางนา–อาจณรงค์",
      shortEn: "S1",
      color: "#78ab12",
      sign: "ex",
      opTh: "การทางพิเศษแห่งประเทศไทย (กทพ.)",
      opEn: "EXAT",
      stageTh: "ทางเชื่อมบูรพาวิถี–ฉลองรัช · 4.7 กม.",
      stageEn: "Burapha Withi–Chalong Rat Link · 4.7 km",
      km: 4.7,
      status: "open",
      tollType: "flat",
      fares: [45, 65, 90],
      tollNoteTh: "เชื่อมทางพิเศษบูรพาวิถี (ขาเข้า) เข้าสู่ทางพิเศษฉลองรัชตรงไปพระราม 9–รามอินทรา โดยไม่ต้องลงพื้นราบบางนา",
      tollNoteEn: "Direct elevated connector between Burapha Withi and Chalong Rat bypassing Bang Na surface junction.",
      matchRe: "บางนา-อาจณรงค์|Bang Na - At Narong",
      labelAt: [100.610, 13.686],
      center: [100.604, 13.688],
      corridor: [
        [100.6180, 13.6652], [100.6110, 13.6710], [100.6045, 13.6845],
        [100.5978, 13.6960], [100.5882, 13.7048]
      ],
      starters: [
        { fork: "s1_bn_n", labelTh: "จากบูรพาวิถี (S1) → ฉลองรัช / พระราม 9", labelEn: "Burapha Withi (S1) → Chalong Rat / Rama IX" }
      ]
    },
    {
      id: "bu",
      th: "ทางพิเศษบูรพาวิถี",
      en: "Burapha Withi Expressway",
      shortTh: "บูรพาวิถี",
      shortEn: "Burapha Withi",
      color: "#0f8f4d",
      sign: "ex",
      opTh: "การทางพิเศษแห่งประเทศไทย (กทพ.)",
      opEn: "EXAT",
      stageTh: "บางนา–ชลบุรี · 55.0 กม.",
      stageEn: "Bang Na–Chon Buri · 55.0 km",
      km: 55.0,
      status: "open",
      tollType: "distance",
      fares: [20, 40, 60],
      tollNoteTh: "คิดค่าผ่านทางตามระยะทาง (รับบัตรขาเข้า จ่ายตอนออก) รถ 4 ล้อเริ่มต้น ฿20 สูงสุดตลอดสายถึงชลบุรี ฿70",
      tollNoteEn: "Distance-based ticket system: Car starts at ฿20, max ฿70 end-to-end (Bang Na to Chon Buri).",
      matchRe: "บูรพาวิถี|Buraphawithi",
      labelAt: [100.755, 13.610],
      center: [100.775, 13.600],
      corridor: [
        [100.6122, 13.6660], [100.6350, 13.6625], [100.6640, 13.6512], [100.6880, 13.6425],
        [100.7155, 13.6335], [100.7565, 13.6185], [100.7995, 13.6005], [100.8480, 13.5825],
        [100.9020, 13.5625], [100.9585, 13.5425], [100.9850, 13.5050], [100.9965, 13.4520],
        [100.9920, 13.3980]
      ],
      starters: [
        { fork: "bu_bn_e", labelTh: "จากบางนา → สุวรรณภูมิ → บางพลี → ชลบุรี", labelEn: "Bang Na → Suvarnabhumi → Bang Phli → Chon Buri" },
        { fork: "bu_bp_w", labelTh: "จากบางพลี → บางแก้ว → บางนา / S1", labelEn: "Bang Phli → Bang Kaeo → Bang Na / S1" }
      ]
    },
    {
      id: "ks",
      th: "ทางพิเศษกาญจนาภิเษก (บางพลี–สุขสวัสดิ์)",
      en: "Kanchanaphisek Expressway",
      shortTh: "กาญจนาภิเษก (ใต้)",
      shortEn: "Kanchanaphisek",
      color: "#c4177c",
      sign: "ex",
      opTh: "การทางพิเศษแห่งประเทศไทย (กทพ.)",
      opEn: "EXAT",
      stageTh: "วงแหวนด้านใต้ · 22.5 กม.",
      stageEn: "Southern Outer Ring · 22.5 km",
      km: 22.5,
      status: "open",
      tollType: "distance",
      fares: [20, 35, 50],
      tollNoteTh: "คิดตามระยะทาง รถ 4 ล้อ ฿20–฿40 (ตลอดสายบางพลี–บางขุนเทียน ฿40) ผ่านสะพานกาญจนาภิเษกข้ามแม่น้ำเจ้าพระยา",
      tollNoteEn: "Distance-based (Car ฿20–฿40 across Bang Phli–Bang Khun Thian) crossing Kanchanaphisek Bridge.",
      matchRe: "ทางพิเศษกาญจนาภิเษก|Kanchanapisek Expressway",
      labelAt: [100.560, 13.628],
      center: [100.565, 13.635],
      corridor: [
        [100.6880, 13.6425], [100.6620, 13.6380], [100.6285, 13.6345], [100.5940, 13.6335],
        [100.5610, 13.6330], [100.5385, 13.6328], [100.5175, 13.6265], [100.4910, 13.6225],
        [100.4600, 13.6250], [100.4310, 13.6315], [100.4110, 13.6380]
      ],
      starters: [
        { fork: "ks_bk_w", labelTh: "จากบางแก้ว → ศรีนครินทร์ → สะพานกาญจนาฯ → พระราม 2", labelEn: "Bang Kaeo → Srinagarindra → Rama II" }
      ]
    },
    {
      id: "r3",
      th: "ทางพิเศษสายพระราม 3–ดาวคะนอง–วงแหวนฯ",
      en: "Rama III–Dao Khanong–Outer Ring Road",
      shortTh: "พระราม 3–ดาวคะนอง",
      shortEn: "Rama III–Dao Khanong",
      color: "#93591f",
      sign: "ex",
      opTh: "การทางพิเศษแห่งประเทศไทย (กทพ.)",
      opEn: "EXAT",
      stageTh: "สะพานทศมราชัน · 18.7 กม. (เปิดบางช่วง)",
      stageEn: "Thotsamarachan Bridge · 18.7 km (Partial)",
      km: 18.7,
      status: "partial",
      tollType: "flat",
      fares: [50, 75, 110],
      tollNoteTh: "สะพานทศมราชันคู่ขนานสะพานพระราม 9 เปิดใช้แล้ว · ช่วงพระราม 2 – วงแหวนตะวันตกกำลังก่อสร้าง (เส้นประบนแผนที่)",
      tollNoteEn: "Thotsamarachan cable-stayed bridge open; western Rama II viaduct sections completing (dashed).",
      matchRe: "พระราม\\s*3\\s*-\\s*ดาวคะนอง|Rama 3.*Dao Khanong",
      labelAt: [100.465, 13.666],
      center: [100.475, 13.668],
      corridor: [
        [100.5215, 13.6930], [100.5162, 13.6812], [100.5060, 13.6780], [100.4875, 13.6778],
        [100.4712, 13.6795], [100.4530, 13.6705], [100.4355, 13.6580], [100.4110, 13.6380]
      ],
      starters: [
        { fork: "r3_bk_w", labelTh: "จากบางโคล่ → สะพานทศมราชัน → พระราม 2", labelEn: "Bang Khlo → Thotsamarachan Bridge → Rama II" }
      ]
    },
    {
      id: "dm",
      th: "ทางยกระดับอุตราภิมุข (ดอนเมืองโทลล์เวย์)",
      en: "Don Mueang Tollway",
      shortTh: "ดอนเมืองโทลล์เวย์",
      shortEn: "Don Mueang Tollway",
      color: "#cf9f00",
      sign: "mw",
      opTh: "บมจ.ทางยกระดับดอนเมือง (DMT)",
      opEn: "Don Muang Tollway (DMT)",
      stageTh: "ดินแดง–อนุสรณ์สถาน · 21.9 กม.",
      stageEn: "Din Daeng–Anuson Sathan · 21.9 km",
      km: 21.9,
      status: "open",
      tollType: "section",
      fares: [90, 120, 120],
      tollNoteTh: "ทางยกระดับเอกชน (สัมปทานกรมทางหลวง) แยกเก็บ 2 ช่วง: ช่วงดินแดง–ดอนเมือง รถ 4 ล้อ ฿90 (เกิน 4 ล้อ ฿120) · ช่วงดอนเมือง–อนุสรณ์สถาน ฿40 (เกิน 4 ล้อ ฿50) รวมตลอดสาย ฿130",
      tollNoteEn: "Private concession tollway with 2 sections: Din Daeng–Don Mueang (Car ฿90 / >4w ฿120) + Don Mueang–Anuson Sathan (Car ฿40 / >4w ฿50).",
      matchRe: "อุตราภิมุข|Don Mueang Tollway|ทางหลวงพิเศษหมายเลข 5",
      labelAt: [100.585, 13.860],
      center: [100.585, 13.865],
      corridor: [
        [100.5540, 13.7662], [100.5568, 13.7820], [100.5588, 13.7990], [100.5608, 13.8160],
        [100.5665, 13.8340], [100.5762, 13.8540], [100.5842, 13.8735], [100.5928, 13.8935],
        [100.6012, 13.9145], [100.6095, 13.9365], [100.6182, 13.9625], [100.6185, 13.9890]
      ],
      starters: [
        { fork: "dm_dd_n", labelTh: "จากดินแดง → ลาดพร้าว → สนามบินดอนเมือง → รังสิต", labelEn: "Din Daeng → Lat Phrao → Don Mueang → Rangsit" },
        { fork: "dm_ap_s", labelTh: "จากดอนเมือง → หลักสี่ → ลาดพร้าว → ดินแดง", labelEn: "Don Mueang → Lak Si → Lat Phrao → Din Daeng" }
      ]
    },
    {
      id: "m7",
      th: "ทางหลวงพิเศษหมายเลข 7",
      en: "Motorway 7",
      shortTh: "มอเตอร์เวย์ 7",
      shortEn: "M7",
      color: "#0c647f",
      sign: "mw",
      opTh: "กรมทางหลวง (DOH)",
      opEn: "Department of Highways",
      stageTh: "กรุงเทพฯ–ชลบุรี–พัทยา–มาบตาพุด · 149 กม.",
      stageEn: "Bangkok–Chon Buri–Pattaya–Map Ta Phut · 149 km",
      km: 149.0,
      status: "open",
      tollType: "distance",
      fares: [30, 50, 70],
      tollNoteTh: "ระบบปิดคิดตามระยะทาง (M-Flow / M-Pass / Easy Pass / เงินสด) กรุงเทพฯ–ลาดกระบัง ฿30 · กรุงเทพฯ–ชลบุรี ฿60 · กรุงเทพฯ–พัทยา ฿105 · ถึงมาบตาพุด ฿130",
      tollNoteEn: "Closed distance-based motorway (M-Flow / M-Pass / Easy Pass / Cash): BKK–Lat Krabang ฿30 · Chon Buri ฿60 · Pattaya ฿105 · Map Ta Phut ฿130.",
      matchRe: "กรุงเทพฯ-ชลบุรี|Bangkok-Chonburi Motorway",
      labelAt: [100.785, 13.732],
      center: [100.820, 13.680],
      corridor: [
        [100.6462, 13.7392], [100.6750, 13.7375], [100.7015, 13.7340], [100.7350, 13.7315],
        [100.7680, 13.7290], [100.8080, 13.7250], [100.8650, 13.6980], [100.9250, 13.6350],
        [100.9850, 13.5620], [101.0280, 13.4550], [101.0320, 13.3480], [101.0200, 13.2150],
        [100.9920, 13.0750], [100.9600, 12.9420], [101.0350, 12.7850], [101.1350, 12.7250]
      ],
      starters: [
        { fork: "m7_sr_e", labelTh: "จากศรีนครินทร์ → วงแหวน M9 → สุวรรณภูมิ → ชลบุรี/พัทยา", labelEn: "Srinagarindra → M9 → Suvarnabhumi → Chon Buri / Pattaya" }
      ]
    },
    {
      id: "m9",
      th: "ทางหลวงพิเศษหมายเลข 9 (วงแหวนกาญจนาภิเษก)",
      en: "Motorway 9, Outer Ring Road",
      shortTh: "M9 วงแหวนรอบนอก",
      shortEn: "M9 Ring Road",
      color: "#4350ad",
      sign: "mw",
      opTh: "กรมทางหลวง (DOH)",
      opEn: "Department of Highways",
      stageTh: "วงแหวนตะวันออก–ตะวันตก · 108 กม.",
      stageEn: "Outer Ring Road · 108 km",
      km: 108.0,
      status: "open",
      tollType: "section",
      fares: [30, 50, 70],
      tollNoteTh: "ด้านตะวันออก (บางปะอิน–บางพลี) ใช้ระบบ M-Flow ไม่มีไม้กั้น เก็บด่านละ ฿30 (ธัญบุรี + ทับช้าง) · ด้านตะวันตก (บางปะอิน–บางบัวทอง–บางขุนเทียน) วิ่งฟรี",
      tollNoteEn: "Eastern arc uses barrier-free M-Flow at ฿30/plaza (Thanyaburi & Thap Chang). Western arc is toll-free.",
      matchRe: "ถนนกาญจนาภิเษก|Kanchanaphisek Road",
      labelAt: [100.708, 13.860],
      center: [100.695, 13.845],
      corridor: [
        [100.6055, 14.1875], [100.6550, 14.1280], [100.7020, 14.0450], [100.7130, 13.9620],
        [100.7020, 13.9120], [100.6920, 13.8720], [100.6805, 13.8250], [100.6850, 13.7820],
        [100.7015, 13.7340], [100.7030, 13.6860], [100.6880, 13.6425]
      ],
      branches: [
        [
          [100.6055, 14.1875], [100.5100, 14.1320], [100.4480, 14.0400], [100.4150, 13.9520],
          [100.4095, 13.8790], [100.4095, 13.7905], [100.4080, 13.7120], [100.4110, 13.6380]
        ]
      ],
      starters: [
        { fork: "m9_tc_n", labelTh: "จากทับช้าง (M7) → รามอินทรา → ธัญบุรี → บางปะอิน", labelEn: "Thap Chang (M7) → Ram Inthra → Thanyaburi → Bang Pa-in" },
        { fork: "m9_tc_s", labelTh: "จากทับช้าง → อ่อนนุช → บางแก้ว (บางนา/บูรพาวิถี)", labelEn: "Thap Chang → On Nut → Bang Kaeo (Bang Na)" }
      ]
    },
    {
      id: "m81",
      th: "ทางหลวงพิเศษหมายเลข 81 (บางใหญ่–กาญจนบุรี)",
      en: "Motorway 81",
      shortTh: "M81 บางใหญ่–กาญจนบุรี",
      shortEn: "M81",
      color: "#5f7d22",
      sign: "mw",
      opTh: "กรมทางหลวง (DOH)",
      opEn: "Department of Highways",
      stageTh: "บางใหญ่–นครปฐม–กาญจนบุรี · 96 กม.",
      stageEn: "Bang Yai–Kanchanaburi · 96 km",
      km: 96.0,
      status: "open",
      tollType: "distance",
      fares: [45, 75, 105],
      tollNoteTh: "เชื่อมวงแหวนตะวันตก (บางใหญ่) สู่นครปฐม–ท่ามะกา–กาญจนบุรี · คิดตามระยะทาง รถ 4 ล้อแรกเข้า ฿10 + ฿1.50/กม. (ตลอดสาย ~฿150)",
      tollNoteEn: "Connects Bang Yai (M9 West) to Nakhon Pathom & Kanchanaburi. Distance-based (Car ~฿150 full length).",
      matchRe: "บางใหญ่-กาญจนบุรี|Bang Yai - Kanchanaburi",
      labelAt: [100.180, 13.875],
      center: [100.220, 13.875],
      corridor: [
        [100.4095, 13.8790], [100.3450, 13.8680], [100.2450, 13.8520], [100.1200, 13.8350],
        [99.9800, 13.8700], [99.7800, 13.9450], [99.6050, 14.0150]
      ],
      starters: [
        { fork: "m81_by_w", labelTh: "จากบางใหญ่ (M9) → นครชัยศรี → นครปฐม → กาญจนบุรี", labelEn: "Bang Yai (M9) → Nakhon Pathom → Kanchanaburi" }
      ]
    },
    {
      id: "m82",
      th: "ทางหลวงพิเศษหมายเลข 82 (บางขุนเทียน–บ้านแพ้ว)",
      en: "Motorway 82",
      shortTh: "M82 พระราม 2–บ้านแพ้ว",
      shortEn: "M82",
      color: "#d4602f",
      sign: "mw",
      opTh: "กรมทางหลวง (DOH)",
      opEn: "Department of Highways",
      stageTh: "ทางยกระดับพระราม 2 · 24.7 กม. (ทยอยเปิด)",
      stageEn: "Rama II Elevated · 24.7 km (Phased)",
      km: 24.7,
      status: "partial",
      tollType: "distance",
      fares: [30, 50, 70],
      tollNoteTh: "ทางยกระดับเหนือถนนพระราม 2 เชื่อมวงแหวนตะวันตก/ทางพิเศษพระราม 3 มุ่งหน้ามหาชัย–บ้านแพ้ว (ช่วงทดลองเปิดให้บริการบางตอน)",
      tollNoteEn: "Elevated motorway above Rama II Road linking Bang Khun Thian to Mahachai & Ban Phaeo (phased opening).",
      matchRe: "บางขุนเทียน-บ้านแพ้ว|Motorway M82",
      labelAt: [100.335, 13.588],
      center: [100.335, 13.595],
      corridor: [
        [100.4110, 13.6380], [100.3820, 13.6120], [100.3480, 13.5850],
        [100.3010, 13.5620], [100.2420, 13.5450], [100.1850, 13.5320]
      ],
      starters: [
        { fork: "m82_bkt_w", labelTh: "จากบางขุนเทียน (M9) → เอกชัย → มหาชัย → บ้านแพ้ว", labelEn: "Bang Khun Thian (M9) → Mahachai → Ban Phaeo" }
      ]
    },
    {
      id: "m6",
      th: "ทางหลวงพิเศษหมายเลข 6 (บางปะอิน–นครราชสีมา)",
      en: "Motorway 6",
      shortTh: "M6 บางปะอิน–โคราช",
      shortEn: "M6",
      color: "#a8466f",
      sign: "mw",
      opTh: "กรมทางหลวง (DOH)",
      opEn: "Department of Highways",
      stageTh: "บางปะอิน–สระบุรี–ปากช่อง–นครราชสีมา · 196 กม.",
      stageEn: "Bang Pa-in–Saraburi–Nakhon Ratchasima · 196 km",
      km: 196.0,
      status: "partial",
      tollType: "distance",
      fares: [60, 100, 140],
      tollNoteTh: "เปิดทดลองวิ่งช่วงปากช่อง–สีคิ้ว–ขามทะเลสอ–นครราชสีมา (ฟรีช่วงทดลอง) และเชื่อมต่อบางปะอิน–สระบุรีสู่ภาคอีสาน",
      tollNoteEn: "Northeast motorway from Bang Pa-in via Saraburi & Pak Chong to Nakhon Ratchasima (trial sections open).",
      matchRe: "บางปะอิน-นครราชสีมา|Motorway 6",
      labelAt: [100.920, 14.520],
      center: [101.080, 14.580],
      corridor: [
        [100.6055, 14.1875], [100.7200, 14.2750], [100.8850, 14.4350], [101.0500, 14.5650],
        [101.2800, 14.6650], [101.4800, 14.7450], [101.7200, 14.8750], [101.9650, 14.9550]
      ],
      starters: [
        { fork: "m6_bpi_ne", labelTh: "จากบางปะอิน (M9) → วังน้อย → สระบุรี → ปากช่อง / โคราช", labelEn: "Bang Pa-in (M9) → Saraburi → Pak Chong / Korat" }
      ]
    }
  ];

  /* ── จุดทางแยก ทางลง และต่างระดับสำคัญ (Interchanges & Exits) ── */
  var STOPS = [
    // CM - Chaloem Maha Nakhon
    { id: "cm_dd", r: "cm", th: "แยกดินแดง", en: "Din Daeng", lat: 13.7662, lon: 100.5540, type: "J", exitNo: "1-01", dist: "ดินแดง", connects: ["cm", "dm", "sr"], roads: ["ถนนวิภาวดีรังสิต", "ถนนดินแดง", "ถนนอโศก-ดินแดง"], fork: "cm_dd_s" },
    { id: "cm_pb", r: "cm", th: "ทางลงเพชรบุรี", en: "Phetchaburi Rd.", lat: 13.7505, lon: 100.5512, type: "E", exitNo: "1-02", dist: "ราชเทวี", roads: ["ถนนเพชรบุรี", "ประตูน้ำ"] },
    { id: "cm_sk", r: "cm", th: "ทางลงสุขุมวิท (เพลินจิต)", en: "Sukhumvit (Phloen Chit)", lat: 13.7435, lon: 100.5502, type: "E", exitNo: "1-03", dist: "ปทุมวัน", roads: ["ถนนสุขุมวิท", "เพลินจิต", "นานา"] },
    { id: "cm_r4", r: "cm", th: "ทางลงพระราม 4 (บ่อนไก่)", en: "Rama IV (Bon Kai)", lat: 13.7275, lon: 100.5508, type: "E", exitNo: "1-04", dist: "คลองเตย", roads: ["ถนนพระราม 4", "สวนลุมพินี"] },
    { id: "cm_port", r: "cm", th: "ต่างระดับท่าเรือ", en: "Tha Ruea (Port) Junction", lat: 13.7145, lon: 100.5542, type: "J", exitNo: "1-05", dist: "คลองเตย", connects: ["cm"], roads: ["ถนนสุนทรโกษา", "ท่าเรือคลองเตย"], fork: "cm_port_n" },
    { id: "cm_an", r: "cm", th: "ต่างระดับอาจณรงค์", en: "At Narong Junction", lat: 13.7042, lon: 100.5880, type: "J", exitNo: "1-06", dist: "คลองเตย", connects: ["cm", "cr", "s1"], roads: ["ถนนอาจณรงค์", "กล้วยน้ำไท"], fork: "cm_an_n" },
    { id: "cm_s62", r: "cm", th: "ทางลงสุขุมวิท 62", en: "Sukhumvit 62", lat: 13.6940, lon: 100.5985, type: "E", exitNo: "1-07", dist: "พระโขนง", roads: ["ซอยสุขุมวิท 62", "ถนนสุขุมวิท"] },
    { id: "cm_bn", r: "cm", th: "แยกบางนา", en: "Bang Na", lat: 13.6690, lon: 100.6078, type: "J", exitNo: "1-08", dist: "บางนา", connects: ["cm", "bu", "s1"], roads: ["ถนนเทพรัตน (บางนา-ตราด)", "ถนนสุขุมวิท", "ถนนสรรพาวุธ"], fork: "cm_bn_n" },
    { id: "cm_bk", r: "cm", th: "ต่างระดับบางโคล่", en: "Bang Khlo Junction", lat: 13.6910, lon: 100.5210, type: "J", exitNo: "1-10", dist: "บางคอแหลม", connects: ["cm", "sr", "r3"], roads: ["ถนนพระราม 3", "ถนนรัชดาภิเษก"], fork: "cm_bk_w" },
    { id: "cm_r9b", r: "cm", th: "สะพานพระราม 9 / สุขสวัสดิ์", en: "Rama IX Bridge / Suk Sawat", lat: 13.6818, lon: 100.5172, type: "E", exitNo: "1-11", dist: "ราษฎร์บูรณะ", roads: ["ถนนสุขสวัสดิ์", "ถนนราษฎร์บูรณะ"] },
    { id: "cm_dk", r: "cm", th: "แยกดาวคะนอง (พระราม 2)", en: "Dao Khanong (Rama II)", lat: 13.6806, lon: 100.4712, type: "J", exitNo: "1-12", dist: "จอมทอง", connects: ["cm", "r3"], roads: ["ถนนพระราม 2", "ถนนสุขสวัสดิ์"], fork: "cm_dk_e" },

    // SR - Si Rat
    { id: "sr_cw", r: "sr", th: "ต่างระดับแจ้งวัฒนะ", en: "Chaeng Watthana", lat: 13.9035, lon: 100.5345, type: "J", exitNo: "2-12", dist: "ปากเกร็ด", connects: ["sr", "ud"], roads: ["ถนนแจ้งวัฒนะ", "ศูนย์ราชการฯ"], fork: "sr_cw_s" },
    { id: "sr_nww", r: "sr", th: "ทางลงงามวงศ์วาน", en: "Ngam Wong Wan", lat: 13.8585, lon: 100.5432, type: "E", exitNo: "2-10", dist: "เมืองนนทบุรี", roads: ["ถนนงามวงศ์วาน", "พงษ์เพชร", "แคราย"] },
    { id: "sr_pc", r: "sr", th: "ด่านและทางลงประชาชื่น", en: "Pracha Chuen", lat: 13.8290, lon: 100.5398, type: "E", exitNo: "2-09", dist: "บางซื่อ", roads: ["ถนนรัชดาภิเษก", "ถนนประชาชื่น"], fork: "sr_pc_s" },
    { id: "sr_bs", r: "sr", th: "ต่างระดับบางซื่อ (จตุจักร)", en: "Bang Sue / Chatuchak Junction", lat: 13.8065, lon: 100.5365, type: "J", exitNo: "2-08", dist: "จตุจักร", connects: ["sr", "pr"], roads: ["ถนนกำแพงเพชร 2", "หมอชิต 2"], fork: "sr_bs_s" },
    { id: "sr_r6", r: "sr", th: "ทางลงพระราม 6 (คลองประปา)", en: "Rama VI (Khlong Prapa)", lat: 13.7765, lon: 100.5292, type: "E", exitNo: "2-06", dist: "พญาไท", roads: ["ถนนพระราม 6", "ถนนประดิพัทธ์"] },
    { id: "sr_pt", r: "sr", th: "ต่างระดับพญาไท", en: "Phaya Thai Junction", lat: 13.7695, lon: 100.5270, type: "J", exitNo: "2-05", dist: "ราชเทวี", connects: ["sr"], roads: ["ถนนพหลโยธิน", "อนุสาวรีย์ชัยสมรภูมิ"], fork: "sr_pt_s" },
    { id: "sr_vm", r: "sr", th: "แยกทางด่วนอนุสาวรีย์ชัยฯ", en: "Victory Monument", lat: 13.7650, lon: 100.5390, type: "E", exitNo: "ตต.2-02", dist: "ราชเทวี", roads: ["ถนนพหลโยธิน", "ถนนราชวิถี"], fork: "sr_vm_w" },
    { id: "sr_mk", r: "sr", th: "ต่างระดับมักกะสัน", en: "Makkasan Junction", lat: 13.7574, lon: 100.5466, type: "J", exitNo: "2-03", dist: "ราชเทวี", connects: ["sr", "cm"], roads: ["ถนนอโศก-ดินแดง", "ถนนจตุรทิศ"], fork: "sr_mk_w" },
    { id: "sr_ym", r: "sr", th: "ทางลงยมราช", en: "Yommarat", lat: 13.7575, lon: 100.5252, type: "E", exitNo: "2-04", dist: "ดุสิต", roads: ["ถนนพิษณุโลก", "ถนนหลานหลวง", "ถนนเพชรบุรี"] },
    { id: "sr_hl", r: "sr", th: "ทางลงพระราม 4 (หัวลำโพง)", en: "Rama IV (Hua Lamphong)", lat: 13.7365, lon: 100.5210, type: "E", exitNo: "2-03S", dist: "ปทุมวัน", roads: ["ถนนพระราม 4", "หัวลำโพง", "สามย่าน"] },
    { id: "sr_sl", r: "sr", th: "ทางลงสีลม", en: "Si Lom", lat: 13.7245, lon: 100.5200, type: "E", exitNo: "2-02", dist: "บางรัก", roads: ["ถนนสีลม", "ถนนสุรวงศ์"], fork: "sr_sl_s" },
    { id: "sr_st", r: "sr", th: "ทางลงสาทร (ถนนจันทน์)", en: "Sathon (Chan Rd.)", lat: 13.7150, lon: 100.5202, type: "E", exitNo: "2-01", dist: "สาทร", roads: ["ถนนสาทร", "ถนนเจริญราษฎร์", "ถนนจันทน์"] },
    { id: "sr_r9", r: "sr", th: "ต่างระดับพระราม 9 (ฉลองรัช)", en: "Rama IX / Chalong Rat Junction", lat: 13.7515, lon: 100.5985, type: "J", exitNo: "ตอ.2-04", dist: "ห้วยขวาง", connects: ["sr", "cr"], roads: ["ถนนพระราม 9", "ถนนประดิษฐ์มนูธรรม"], fork: "sr_r9_e" },
    { id: "sr_sn", r: "sr", th: "ต่างระดับศรีนครินทร์", en: "Srinagarindra Junction", lat: 13.7392, lon: 100.6462, type: "J", exitNo: "ตอ.2-06", dist: "สวนหลวง", connects: ["sr", "m7"], roads: ["ถนนศรีนครินทร์", "ถนนพระราม 9"], fork: "m7_sr_e" },

    // PR - Prachim Ratthaya
    { id: "pr_kr", r: "pr", th: "ทางลงสะพานพระราม 7 / บางกรวย", en: "Rama VII Bridge / Bang Kruai", lat: 13.8075, lon: 100.5110, type: "E", exitNo: "ป.1", dist: "บางซื่อ", roads: ["ถนนจรัญสนิทวงศ์", "ถนนบางกรวย-ไทรน้อย"] },
    { id: "pr_rp", r: "pr", th: "ทางลงราชพฤกษ์", en: "Ratchaphruek", lat: 13.7952, lon: 100.4615, type: "E", exitNo: "ป.2", dist: "ตลิ่งชัน", roads: ["ถนนราชพฤกษ์", "ถนนสิรินธร"], fork: "pr_rp_w" },
    { id: "pr_tc", r: "pr", th: "ทางลงตลิ่งชัน (บรมราชชนนี)", en: "Taling Chan (Borommaratchachonnani)", lat: 13.7940, lon: 100.4435, type: "E", exitNo: "ป.3", dist: "ตลิ่งชัน", roads: ["ถนนบรมราชชนนี", "ถนนสวนผัก"] },
    { id: "pr_ch", r: "pr", th: "ต่างระดับฉิมพลี (วงแหวนตะวันตก)", en: "Chimphli (M9 West)", lat: 13.7905, lon: 100.4095, type: "J", exitNo: "ป.4", dist: "ตลิ่งชัน", connects: ["pr", "m9"], roads: ["ถนนกาญจนาภิเษก", "ถนนบรมราชชนนี"], fork: "pr_ch_e" },

    // CR - Chalong Rat
    { id: "cr_pk", r: "cr", th: "ทางลงพัฒนาการ / พระโขนง", en: "Phatthanakan / Phra Khanong", lat: 13.7355, lon: 100.5978, type: "E", exitNo: "ฉ.1", dist: "วัฒนา", roads: ["ถนนพัฒนาการ", "ถนนเพชรบุรีตัดใหม่"] },
    { id: "cr_lp", r: "cr", th: "ทางลงลาดพร้าว", en: "Lat Phrao", lat: 13.7885, lon: 100.6135, type: "E", exitNo: "ฉ.3", dist: "วังทองหลาง", roads: ["ถนนลาดพร้าว", "ถนนประดิษฐ์มนูธรรม"] },
    { id: "cr_kn", r: "cr", th: "ทางลงเกษตร–นวมินทร์", en: "Kaset–Nawamin", lat: 13.8165, lon: 100.6232, type: "E", exitNo: "ฉ.4", dist: "ลาดพร้าว", roads: ["ถนนประเสริฐมนูกิจ", "ถนนประดิษฐ์มนูธรรม"] },
    { id: "cr_ri", r: "cr", th: "ทางลงรามอินทรา", en: "Ram Inthra", lat: 13.8445, lon: 100.6370, type: "E", exitNo: "ฉ.5", dist: "บางเขน", roads: ["ถนนรามอินทรา", "วัชรพล"], fork: "cr_ri_n" },
    { id: "cr_sk5", r: "cr", th: "ทางลงสุขาภิบาล 5", en: "Sukhaphiban 5", lat: 13.8755, lon: 100.6560, type: "E", exitNo: "ฉ.6", dist: "สายไหม", roads: ["ถนนสุขาภิบาล 5", "ออเงิน"] },
    { id: "cr_ct", r: "cr", th: "ต่างระดับจตุโชติ (M9)", en: "Chatuchot Junction (M9)", lat: 13.9020, lon: 100.6805, type: "J", exitNo: "ฉ.7", dist: "สายไหม", connects: ["cr", "m9"], roads: ["ถนนจตุโชติ", "วงแหวนตะวันออก M9"], fork: "cr_ct_s" },

    // UD - Udon Ratthaya
    { id: "ud_mt", r: "ud", th: "ทางลงเมืองทองธานี", en: "Muang Thong Thani", lat: 13.9145, lon: 100.5398, type: "E", exitNo: "อ.1", dist: "ปากเกร็ด", roads: ["อิมแพ็ค เมืองทองธานี", "ถนนป๊อปปูล่า"] },
    { id: "ud_ss", r: "ud", th: "ทางลงศรีสมาน", en: "Si Saman", lat: 13.9415, lon: 100.5502, type: "E", exitNo: "อ.2", dist: "ปากเกร็ด", roads: ["ถนนศรีสมาน", "โรบินสัน ศรีสมาน"] },
    { id: "ud_bp", r: "ud", th: "ทางลงบางพูน (รังสิต–ปทุมธานี)", en: "Bang Phun (Rangsit)", lat: 13.9865, lon: 100.5555, type: "E", exitNo: "อ.3", dist: "เมืองปทุมธานี", roads: ["ถนนรังสิต-ปทุมธานี", "ฟิวเจอร์พาร์ค รังสิต"] },
    { id: "ud_cr", r: "ud", th: "ทางลงเชียงราก (ม.ธรรมศาสตร์)", en: "Chiang Rak (Thammasat)", lat: 14.0690, lon: 100.5582, type: "E", exitNo: "อ.4", dist: "คลองหลวง", roads: ["ถนนเชียงราก", "ม.ธรรมศาสตร์ รังสิต"] },
    { id: "ud_bpi", r: "ud", th: "ต่างระดับบางปะอิน", en: "Bang Pa-in Junction", lat: 14.1875, lon: 100.6055, type: "J", exitNo: "อ.5", dist: "บางปะอิน", connects: ["ud", "m9", "m6"], roads: ["ถนนพหลโยธิน", "ถนนกาญจนาภิเษก"], fork: "m6_bpi_ne" },

    // BU - Burapha Withi
    { id: "bu_k6", r: "bu", th: "บางนา กม.6 / บางแก้ว", en: "Bang Na Km.6 / Bang Kaeo", lat: 13.6512, lon: 100.6640, type: "J", exitNo: "บ.1", dist: "บางพลี", connects: ["bu", "ks", "m9"], roads: ["ถนนเทพรัตน", "เมกาบางนา"], fork: "bu_bn_e" },
    { id: "bu_svb", r: "bu", th: "ทางลงสุวรรณภูมิ (กิ่งแก้ว/บางพลี)", en: "Suvarnabhumi / King Kaeo", lat: 13.6335, lon: 100.7155, type: "E", exitNo: "บ.2", dist: "บางพลี", roads: ["ถนนกิ่งแก้ว", "ท่าอากาศยานสุวรรณภูมิ"], fork: "bu_svb_e" },
    { id: "bu_bb", r: "bu", th: "ทางลงบางบ่อ / เมืองใหม่บางพลี", en: "Bang Bo / Bang Phli", lat: 13.6005, lon: 100.7995, type: "E", exitNo: "บ.3", dist: "บางบ่อ", roads: ["ถนนเทพรัตน", "ถนนปานวิถี"] },
    { id: "bu_bpk", r: "bu", th: "ทางลงบางปะกง / บางวัว", en: "Bang Pakong / Bang Wua", lat: 13.5425, lon: 100.9585, type: "E", exitNo: "บ.4", dist: "บางปะกง", roads: ["ถนนเทพรัตน", "ถนนสิริโสธร"] },
    { id: "bu_cb", r: "bu", th: "ทางลงชลบุรี (อมตะนคร)", en: "Chon Buri (Amata)", lat: 13.3980, lon: 100.9920, type: "E", exitNo: "บ.5", dist: "เมืองชลบุรี", roads: ["ถนนสุขุมวิท", "ถนนเลี่ยงเมืองชลบุรี"] },

    // KS - Kanchanaphisek Expressway
    { id: "ks_ws", r: "ks", th: "ต่างระดับวัดสลุด (บางแก้ว)", en: "Wat Salut / Bang Kaeo", lat: 13.6425, lon: 100.6880, type: "J", exitNo: "ก.1", dist: "บางพลี", connects: ["ks", "bu", "m9"], roads: ["ถนนเทพรัตน", "เมกาบางนา"], fork: "ks_bk_w" },
    { id: "ks_sn", r: "ks", th: "ทางลงเทพารักษ์ / ศรีนครินทร์", en: "Thepharak / Srinagarindra", lat: 13.6345, lon: 100.6285, type: "E", exitNo: "ก.2", dist: "เมืองสมุทรปราการ", roads: ["ถนนศรีนครินทร์", "ถนนเทพารักษ์"] },
    { id: "ks_pn", r: "ks", th: "ต่างระดับสุขุมวิท (ปากน้ำ/สำโรง)", en: "Sukhumvit (Pak Nam)", lat: 13.6335, lon: 100.5940, type: "E", exitNo: "ก.3", dist: "เมืองสมุทรปราการ", roads: ["ถนนสุขุมวิท", "ช้างเอราวัณ"] },
    { id: "ks_bh", r: "ks", th: "ต่างระดับสะพานภูมิพล / ปู่เจ้าฯ", en: "Bhumibol Bridge / Pu Chao", lat: 13.6330, lon: 100.5610, type: "J", exitNo: "ก.4", dist: "พระประแดง", roads: ["สะพานภูมิพล", "ถนนปู่เจ้าสมิงพราย"] },
    { id: "ks_ss", r: "ks", th: "ทางลงสุขสวัสดิ์ (บางครุ)", en: "Suk Sawat (Bang Khru)", lat: 13.6265, lon: 100.5175, type: "E", exitNo: "ก.5", dist: "พระประแดง", roads: ["ถนนสุขสวัสดิ์", "พระประแดง"] },
    { id: "ks_r2", r: "ks", th: "ต่างระดับบางขุนเทียน (พระราม 2)", en: "Bang Khun Thian (Rama II)", lat: 13.6380, lon: 100.4110, type: "J", exitNo: "ก.6", dist: "บางขุนเทียน", connects: ["ks", "m9", "m82", "r3"], roads: ["ถนนพระราม 2", "ถนนกาญจนาภิเษก"], fork: "m82_bkt_w" },

    // DM - Don Mueang Tollway
    { id: "dm_sp", r: "dm", th: "ทางขึ้น-ลงสุทธิสาร / ลาดพร้าว", en: "Sutthisan / Lat Phrao", lat: 13.8160, lon: 100.5608, type: "E", exitNo: "ท.1", dist: "จตุจักร", roads: ["ถนนวิภาวดีรังสิต", "ถนนรัชดาภิเษก", "ห้าแยกลาดพร้าว"], fork: "dm_lp_n" },
    { id: "dm_bk", r: "dm", th: "ทางลงบางเขน / งามวงศ์วาน", en: "Bang Khen / Ngam Wong Wan", lat: 13.8540, lon: 100.5762, type: "E", exitNo: "ท.2", dist: "หลักสี่", roads: ["ถนนงามวงศ์วาน", "ม.เกษตรศาสตร์"] },
    { id: "dm_ls", r: "dm", th: "ทางลงหลักสี่ / แจ้งวัฒนะ", en: "Lak Si / Chaeng Watthana", lat: 13.8840, lon: 100.5880, type: "E", exitNo: "ท.3", dist: "หลักสี่", roads: ["ถนนแจ้งวัฒนะ", "ไอทีสแควร์"] },
    { id: "dm_ap", r: "dm", th: "ทางเข้าสนามบินดอนเมือง", en: "Don Mueang Airport", lat: 13.9145, lon: 100.6012, type: "E", exitNo: "ท.4", dist: "ดอนเมือง", roads: ["ท่าอากาศยานดอนเมือง", "ถนนวิภาวดีรังสิต"], fork: "dm_ap_n" },
    { id: "dm_rs", r: "dm", th: "อนุสรณ์สถาน / รังสิต", en: "Anuson Sathan / Rangsit", lat: 13.9890, lon: 100.6185, type: "E", exitNo: "ท.5", dist: "ธัญบุรี", roads: ["ถนนพหลโยธิน", "ฟิวเจอร์พาร์ค รังสิต", "ถนนรังสิต-นครนายก"] },

    // M7 - Motorway 7
    { id: "m7_tc", r: "m7", th: "ต่างระดับทับช้าง (M9)", en: "Thap Chang Junction (M9)", lat: 13.7340, lon: 100.7015, type: "J", exitNo: "7-01", dist: "สะพานสูง", connects: ["m7", "m9"], roads: ["ถนนกาญจนาภิเษก", "ถนนร่มเกล้า"], fork: "m7_tc_e" },
    { id: "m7_svb", r: "m7", th: "ทางแยกท่าอากาศยานสุวรรณภูมิ", en: "Suvarnabhumi Airport", lat: 13.7305, lon: 100.7520, type: "E", exitNo: "7-02", dist: "ลาดกระบัง", roads: ["ถนนสุวรรณภูมิ 1", "สนามบินสุวรรณภูมิ"], fork: "m7_svb_e" },
    { id: "m7_lk", r: "m7", th: "ด่านลาดกระบัง / ฉลองกรุง", en: "Lat Krabang / Chalong Krung", lat: 13.7250, lon: 100.8080, type: "E", exitNo: "7-03", dist: "ลาดกระบัง", roads: ["ถนนหลวงแพ่ง", "ถนนฉลองกรุง"] },
    { id: "m7_bw", r: "m7", th: "ต่างระดับบางวัว / บางปะกง", en: "Bang Wua / Bang Pakong", lat: 13.5620, lon: 100.9850, type: "E", exitNo: "7-04", dist: "บางปะกง", roads: ["ถนนเทพรัตน", "ถนนสิริโสธร"] },
    { id: "m7_cb", r: "m7", th: "ต่างระดับชลบุรี / พนัสนิคม", en: "Chon Buri / Phanat Nikhom", lat: 13.3480, lon: 101.0320, type: "E", exitNo: "7-05", dist: "เมืองชลบุรี", roads: ["ถนนศุขประยูร", "บางแสน"] },
    { id: "m7_pt", r: "m7", th: "พัทยา / มาบตาพุด", en: "Pattaya / Map Ta Phut", lat: 12.9420, lon: 100.9600, type: "E", exitNo: "7-08", dist: "บางละมุง", roads: ["พัทยากลาง", "ถนนสุขุมวิท", "อู่ตะเภา"] },

    // M9 - Outer Ring Road
    { id: "m9_ty", r: "m9", th: "ด่านธัญบุรี (รังสิต–นครนายก)", en: "Thanyaburi (Rangsit-Nakhon Nayok)", lat: 14.0180, lon: 100.7085, type: "E", exitNo: "9-02", dist: "ธัญบุรี", roads: ["ถนนรังสิต-นครนายก", "คลองหลวง"] },
    { id: "m9_llk", r: "m9", th: "ทางลงลำลูกกา", en: "Lam Luk Ka", lat: 13.9380, lon: 100.7050, type: "E", exitNo: "9-03", dist: "ลำลูกกา", roads: ["ถนนลำลูกกา"] },
    { id: "m9_ri", r: "m9", th: "ทางลงรามอินทรา / เสรีไทย", en: "Ram Inthra / Seri Thai", lat: 13.8250, lon: 100.6805, type: "E", exitNo: "9-05", dist: "คันนายาว", roads: ["ถนนรามอินทรา", "แฟชั่นไอส์แลนด์", "ถนนเสรีไทย"] },
    { id: "m9_on", r: "m9", th: "ทางลงอ่อนนุช / กิ่งแก้ว", en: "On Nut / King Kaeo", lat: 13.6860, lon: 100.7030, type: "E", exitNo: "9-07", dist: "ประเวศ", roads: ["ถนนอ่อนนุช", "ถนนลาดกระบัง"] },
    { id: "m9_by", r: "m9", th: "ต่างระดับบางใหญ่ (M81)", en: "Bang Yai Junction (M81)", lat: 13.8790, lon: 100.4095, type: "J", exitNo: "9-14", dist: "บางใหญ่", connects: ["m9", "m81"], roads: ["ถนนรัตนาธิเบศร์", "เซ็นทรัล เวสต์เกต"], fork: "m81_by_w" },

    // M81, M82, M6
    { id: "m81_np", r: "m81", th: "ด่านนครปฐมตะวันออก / ตะวันตก", en: "Nakhon Pathom", lat: 13.8350, lon: 100.1200, type: "E", exitNo: "81-02", dist: "เมืองนครปฐม", roads: ["ถนนเพชรเกษม", "องค์พระปฐมเจดีย์"] },
    { id: "m81_kb", r: "m81", th: "ด่านกาญจนบุรี", en: "Kanchanaburi", lat: 14.0150, lon: 99.6050, type: "E", exitNo: "81-05", dist: "เมืองกาญจนบุรี", roads: ["ทางหลวงหมายเลข 324", "สะพานข้ามแม่น้ำแคว"] },
    { id: "m82_mh", r: "m82", th: "ด่านมหาชัย / เอกชัย", en: "Mahachai / Ekkachai", lat: 13.5620, lon: 100.3010, type: "E", exitNo: "82-02", dist: "เมืองสมุทรสาคร", roads: ["ถนนพระราม 2", "ถนนเศรษฐกิจ 1"] },
    { id: "m82_bp", r: "m82", th: "ด่านบ้านแพ้ว", en: "Ban Phaeo", lat: 13.5320, lon: 100.1850, type: "E", exitNo: "82-03", dist: "บ้านแพ้ว", roads: ["ถนนพระราม 2", "ทางหลวง 375"] },
    { id: "m6_sb", r: "m6", th: "ด่านสระบุรี / แก่งคอย", en: "Saraburi / Kaeng Khoi", lat: 14.5650, lon: 101.0500, type: "E", exitNo: "6-03", dist: "เมืองสระบุรี", roads: ["ถนนมิตรภาพ", "ถนนพหลโยธิน"] },
    { id: "m6_pc", r: "m6", th: "ด่านปากช่อง (เขาใหญ่)", en: "Pak Chong (Khao Yai)", lat: 14.7450, lon: 101.4800, type: "E", exitNo: "6-05", dist: "ปากช่อง", roads: ["ถนนมิตรภาพ", "ถนนธนะรัชต์"] },
    { id: "m6_kr", r: "m6", th: "ด่านนครราชสีมา (ขามทะเลสอ)", en: "Nakhon Ratchasima", lat: 14.9550, lon: 101.9650, type: "E", exitNo: "6-08", dist: "เมืองนครราชสีมา", roads: ["ถนนเลี่ยงเมืองนครราชสีมา", "ถนนมิตรภาพ"] }
  ];

  /* ── ด่านเก็บค่าผ่านทาง (Toll Plazas) ── */
  var PLAZAS = [
    { id: "pz_dd", r: "cm", th: "ด่านดินแดง", en: "Din Daeng Plaza", lat: 13.7630, lon: 100.5534, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าทางพิเศษเฉลิมมหานคร มุ่งหน้าท่าเรือ/บางนา/ดาวคะนอง" },
    { id: "pz_bn", r: "cm", th: "ด่านบางนา", en: "Bang Na Plaza", lat: 13.6710, lon: 100.6075, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าจากบางนา-ตราด/สุขุมวิท มุ่งหน้าดินแดง/ดาวคะนอง" },
    { id: "pz_s62", r: "cm", th: "ด่านสุขุมวิท 62", en: "Sukhumvit 62 Plaza", lat: 13.6942, lon: 100.5988, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าเมืองจากซอยสุขุมวิท 62" },
    { id: "pz_dk", r: "cm", th: "ด่านดาวคะนอง", en: "Dao Khanong Plaza", lat: 13.6808, lon: 100.4740, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าจากถนนพระราม 2 ข้ามสะพานพระราม 9" },
    { id: "pz_ssw", r: "cm", th: "ด่านสุขสวัสดิ์", en: "Suk Sawat Plaza", lat: 13.6795, lon: 100.5060, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าจากถนนสุขสวัสดิ์ ข้ามสะพานพระราม 9" },
    { id: "pz_r4_1", r: "cm", th: "ด่านพระราม 4-1 / 4-2", en: "Rama IV Plaza", lat: 13.7270, lon: 100.5515, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าจากถนนพระราม 4" },
    { id: "pz_an1", r: "cm", th: "ด่านอาจณรงค์ 1 (บางนา)", en: "At Narong 1 Plaza", lat: 13.7048, lon: 100.5872, fares: [50, 75, 110], sys: "flat", noteTh: "เชื่อมทางพิเศษฉลองรัช ↔ เฉลิมมหานคร" },
    { id: "pz_as4", r: "sr", th: "ด่านอโศก 4", en: "Asok 4 Plaza", lat: 13.7555, lon: 100.5625, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าทางพิเศษศรีรัช มุ่งหน้าอนุสาวรีย์ฯ/แจ้งวัฒนะ/ดาวคะนอง" },
    { id: "pz_as3", r: "sr", th: "ด่านอโศก 3", en: "Asok 3 Plaza", lat: 13.7538, lon: 100.5675, fares: [25, 55, 90], sys: "flat", noteTh: "ขาออกส่วน D มุ่งหน้าพระราม 9/ศรีนครินทร์/มอเตอร์เวย์ 7" },
    { id: "pz_sn", r: "sr", th: "ด่านศรีนครินทร์", en: "Srinagarindra Plaza", lat: 13.7402, lon: 100.6420, fares: [25, 55, 90], sys: "flat", noteTh: "ขาเข้าจากมอเตอร์เวย์ 7 / ศรีนครินทร์ เข้าทางพิเศษศรีรัช" },
    { id: "pz_pc", r: "sr", th: "ด่านประชาชื่น (ขาเข้า/ขาออก)", en: "Pracha Chuen Plaza", lat: 13.8295, lon: 100.5396, fares: [65, 105, 150], sys: "flat", noteTh: "ขาเข้า ฿65 (รวมในเมือง+ส่วน C) · ขาออกส่วน C ฿15" },
    { id: "pz_nww", r: "sr", th: "ด่านงามวงศ์วาน 1–2", en: "Ngam Wong Wan Plaza", lat: 13.8580, lon: 100.5435, fares: [15, 25, 35], sys: "flat", noteTh: "ส่วน C ระหว่างแจ้งวัฒนะ–ประชาชื่น" },
    { id: "pz_cw", r: "sr", th: "ด่านแจ้งวัฒนะ", en: "Chaeng Watthana Plaza", lat: 13.9020, lon: 100.5350, fares: [60, 100, 145], sys: "flat", noteTh: "ขาเข้าเมืองจากถนนแจ้งวัฒนะ" },
    { id: "pz_sl", r: "sr", th: "ด่านสุรวงศ์ / สาทร", en: "Surawong / Sathon Plaza", lat: 13.7225, lon: 100.5205, fares: [50, 75, 110], sys: "flat", noteTh: "ขาเข้าทางพิเศษศรีรัช จากย่านสีลม–สาทร" },
    { id: "pz_pr1", r: "pr", th: "ด่านฉิมพลี / ตลิ่งชัน", en: "Chimphli / Taling Chan Plaza", lat: 13.7912, lon: 100.4150, fares: [65, 105, 150], sys: "flat", noteTh: "ขาเข้าทางพิเศษประจิมรัถยา มุ่งหน้าจตุจักร/บางซื่อ" },
    { id: "pz_pr2", r: "pr", th: "ด่านบางซื่อ 1–2", en: "Bang Sue Plaza", lat: 13.8068, lon: 100.5320, fares: [65, 105, 150], sys: "flat", noteTh: "ขาออกจากศรีรัชเข้าทางพิเศษประจิมรัถยา มุ่งหน้าตลิ่งชัน/กาญจนาภิเษก" },
    { id: "pz_cr1", r: "cr", th: "ด่านพระราม 9-1 (ฉลองรัช)", en: "Rama IX-1 Plaza", lat: 13.7530, lon: 100.6012, fares: [45, 65, 90], sys: "flat", noteTh: "ขาขึ้นทางพิเศษฉลองรัช มุ่งหน้ารามอินทรา/อาจณรงค์" },
    { id: "pz_cr2", r: "cr", th: "ด่านลาดพร้าว / โยธินพัฒนา", en: "Lat Phrao Plaza", lat: 13.7885, lon: 100.6138, fares: [45, 65, 90], sys: "flat", noteTh: "ขาเข้าทางพิเศษฉลองรัชจากประดิษฐ์มนูธรรม" },
    { id: "pz_cr3", r: "cr", th: "ด่านจตุโชติ / สุขาภิบาล 5", en: "Chatuchot Plaza", lat: 13.8975, lon: 100.6740, fares: [45, 65, 90], sys: "flat", noteTh: "ขาเข้าเมืองจากวงแหวนตะวันออก M9" },
    { id: "pz_ud1", r: "ud", th: "ด่านเมืองทองธานี / ศรีสมาน", en: "Muang Thong / Si Saman Plaza", lat: 13.9220, lon: 100.5435, fares: [45, 100, 150], sys: "section", noteTh: "ทางพิเศษอุดรรัถยา มุ่งหน้าบางปะอิน/แจ้งวัฒนะ" },
    { id: "pz_ud2", r: "ud", th: "ด่านบางปะอิน", en: "Bang Pa-in Plaza", lat: 14.1780, lon: 100.5980, fares: [55, 120, 180], sys: "section", noteTh: "ปลายทางอุดรรัถยา เชื่อมวงแหวน M9 และพหลโยธิน" },
    { id: "pz_bu1", r: "bu", th: "ด่านบางนา กม.6 (ขาออก/ขาเข้า)", en: "Bang Na Km.6 Plaza", lat: 13.6615, lon: 100.6380, fares: [20, 40, 60], sys: "distance", noteTh: "รับบัตรขาออก / ชำระตามระยะทางขาเข้า (฿20–฿70)" },
    { id: "pz_bu2", r: "bu", th: "ด่านบางพลี 1–2 (สุวรรณภูมิ)", en: "Bang Phli / Suvarnabhumi Plaza", lat: 13.6330, lon: 100.7160, fares: [35, 70, 100], sys: "distance", noteTh: "ทางลงกิ่งแก้ว–สนามบินสุวรรณภูมิ" },
    { id: "pz_bu3", r: "bu", th: "ด่านชลบุรี (ปลายทางบูรพาวิถี)", en: "Chon Buri Plaza", lat: 13.4100, lon: 100.9930, fares: [70, 145, 220], sys: "distance", noteTh: "ชำระค่าผ่านทางตลอดสายบางนา–ชลบุรี (รถ 4 ล้อ ฿70)" },
    { id: "pz_ks1", r: "ks", th: "ด่านบางแก้ว 1–3", en: "Bang Kaeo Plaza", lat: 13.6420, lon: 100.6840, fares: [40, 65, 90], sys: "distance", noteTh: "ด่านหลักเชื่อมบูรพาวิถี–M9–กาญจนาภิเษก (บางพลี–สุขสวัสดิ์)" },
    { id: "pz_ks2", r: "ks", th: "ด่านบางขุนเทียน", en: "Bang Khun Thian Plaza", lat: 13.6365, lon: 100.4170, fares: [40, 65, 90], sys: "distance", noteTh: "ด่านฝั่งตะวันตกเชื่อมถนนพระราม 2 และ M82" },
    { id: "pz_dm1", r: "dm", th: "ด่านดินแดง 1 (ดอนเมืองโทลล์เวย์)", en: "Din Daeng 1 (DMT)", lat: 13.7760, lon: 100.5560, fares: [90, 120, 120], sys: "section", noteTh: "ทางยกระดับอุตราภิมุข ช่วงที่ 1 ดินแดง–ดอนเมือง (4 ล้อ ฿90 · >4 ล้อ ฿120)" },
    { id: "pz_dm2", r: "dm", th: "ด่านอนุสรณ์สถาน (ดอนเมืองโทลล์เวย์)", en: "Anuson Sathan (DMT)", lat: 13.9580, lon: 100.6168, fares: [40, 50, 50], sys: "section", noteTh: "ช่วงที่ 2 ดอนเมือง–อนุสรณ์สถาน/รังสิต (4 ล้อ ฿40 · >4 ล้อ ฿50)" },
    { id: "pz_m7_1", r: "m7", th: "ด่านลาดกระบัง (M7)", en: "Lat Krabang Plaza (M7)", lat: 13.7265, lon: 100.7980, fares: [30, 50, 70], sys: "distance", noteTh: "ด่านหลักเข้าสู่ระบบปิดมอเตอร์เวย์ 7 มุ่งหน้าชลบุรี/พัทยา (รองรับ M-Flow)" },
    { id: "pz_m7_2", r: "m7", th: "ด่านพานทอง / ชลบุรี (M7)", en: "Chon Buri Plaza (M7)", lat: 13.3850, lon: 101.0300, fares: [60, 100, 140], sys: "distance", noteTh: "ค่าผ่านทางจากกรุงเทพฯ ถึงชลบุรี (รถ 4 ล้อ ฿60)" },
    { id: "pz_m9_1", r: "m9", th: "ด่านทับช้าง 1–2 (M-Flow)", en: "Thap Chang M-Flow Plaza", lat: 13.7495, lon: 100.6995, fares: [30, 50, 70], sys: "mflow", noteTh: "M-Flow วิ่งผ่านไร้ไม้กั้น (4 ล้อ ฿30 · 6 ล้อ ฿50 · >6 ล้อ ฿70)" },
    { id: "pz_m9_2", r: "m9", th: "ด่านธัญบุรี 1–2 (M-Flow)", en: "Thanyaburi M-Flow Plaza", lat: 14.0180, lon: 100.7085, fares: [30, 50, 70], sys: "mflow", noteTh: "M-Flow วิ่งผ่านไร้ไม้กั้น ช่วงลำลูกกา–บางปะอิน (4 ล้อ ฿30)" },
    { id: "pz_m81", r: "m81", th: "ด่านบางใหญ่ (M81)", en: "Bang Yai Plaza (M81)", lat: 13.8780, lon: 100.4020, fares: [45, 75, 105], sys: "distance", noteTh: "จุดเริ่มต้นมอเตอร์เวย์ 81 บางใหญ่–กาญจนบุรี (M-Flow)" },
    { id: "pz_m82", r: "m82", th: "ด่านเอกชัย / มหาชัย (M82)", en: "Mahachai Plaza (M82)", lat: 13.5750, lon: 100.3280, fares: [30, 50, 70], sys: "distance", noteTh: "ทางยกระดับมอเตอร์เวย์ 82 เหนือถนนพระราม 2" }
  ];

  /* ── ทางขึ้นจากถนนทั่วไป ("Start from an ordinary road" / Ways in) ── */
  var ENTRANCES = [
    { id: "e_bn_1", roadTh: "ถนนเทพรัตน (บางนา-ตราด)", roadEn: "Debaratna Road", nearTh: "แยกบางนา", nearEn: "Bang Na", toRoad: "cm", dirTh: "มุ่งหน้าทิศเหนือ (เข้าเมือง)", dirEn: "heading north", lat: 13.6682, lon: 100.6095, fork: "cm_bn_n", entryToll: { plazaTh: "ด่านบางนา", plazaEn: "Bang Na Plaza", fares: [50, 75, 110], whyTh: "ด่านขาเข้าทางพิเศษเฉลิมมหานคร" } },
    { id: "e_bn_2", roadTh: "ถนนเทพรัตน (บางนา-ตราด)", roadEn: "Debaratna Road", nearTh: "บางนา กม.6", nearEn: "Bang Na Km.6", toRoad: "bu", dirTh: "มุ่งหน้าทิศตะวันออก (ชลบุรี)", dirEn: "heading east", lat: 13.6625, lon: 100.6350, fork: "bu_bn_e", entryToll: null },
    { id: "e_bn_3", roadTh: "ถนนเทพรัตน (บางนา-ตราด)", roadEn: "Debaratna Road", nearTh: "บางแก้ว / เมกาบางนา", nearEn: "Bang Kaeo / Mega Bangna", toRoad: "ks", dirTh: "มุ่งหน้าทิศตะวันตก (พระราม 2)", dirEn: "heading southwest", lat: 13.6435, lon: 100.6845, fork: "ks_bk_w", entryToll: null },
    { id: "e_bn_4", roadTh: "ถนนเทพรัตน (บางนา-ตราด)", roadEn: "Debaratna Road", nearTh: "บางพลี (กิ่งแก้ว)", nearEn: "Bang Phli (King Kaeo)", toRoad: "bu", dirTh: "มุ่งหน้าทิศตะวันตก (เข้าบางนา)", dirEn: "heading northwest", lat: 13.6335, lon: 100.7155, fork: "bu_bp_w", entryToll: null },
    { id: "e_vb_1", roadTh: "ถนนวิภาวดีรังสิต", roadEn: "Vibhavadi Rangsit Road", nearTh: "แยกดินแดง", nearEn: "Din Daeng", toRoad: "dm", dirTh: "มุ่งหน้าทิศเหนือ (ดอนเมือง/รังสิต)", dirEn: "heading north", lat: 13.7685, lon: 100.5548, fork: "dm_dd_n", entryToll: { plazaTh: "ด่านดินแดง 1 (โทลล์เวย์)", plazaEn: "Din Daeng 1 (DMT)", fares: [90, 120, 120], whyTh: "ทางยกระดับดอนเมืองโทลล์เวย์ ช่วงที่ 1 (ดินแดง–ดอนเมือง)" } },
    { id: "e_vb_2", roadTh: "ถนนวิภาวดีรังสิต", roadEn: "Vibhavadi Rangsit Road", nearTh: "แยกดินแดง", nearEn: "Din Daeng", toRoad: "cm", dirTh: "มุ่งหน้าทิศใต้ (บางนา/ดาวคะนอง)", dirEn: "heading south", lat: 13.7652, lon: 100.5538, fork: "cm_dd_s", entryToll: { plazaTh: "ด่านดินแดง (กทพ.)", plazaEn: "Din Daeng Plaza (EXAT)", fares: [50, 75, 110], whyTh: "ด่านขาเข้าทางพิเศษเฉลิมมหานคร" } },
    { id: "e_vb_3", roadTh: "ถนนวิภาวดีรังสิต", roadEn: "Vibhavadi Rangsit Road", nearTh: "ห้าแยกลาดพร้าว", nearEn: "Lat Phrao", toRoad: "dm", dirTh: "มุ่งหน้าทิศเหนือ (ดอนเมือง)", dirEn: "heading north", lat: 13.8140, lon: 100.5602, fork: "dm_lp_n", entryToll: { plazaTh: "ด่านลาดพร้าว (โทลล์เวย์)", plazaEn: "Lat Phrao (DMT)", fares: [90, 120, 120], whyTh: "ด่านขาขึ้นดอนเมืองโทลล์เวย์ช่วงที่ 1" } },
    { id: "e_vb_4", roadTh: "ถนนวิภาวดีรังสิต", roadEn: "Vibhavadi Rangsit Road", nearTh: "สนามบินดอนเมือง", nearEn: "Don Mueang Airport", toRoad: "dm", dirTh: "มุ่งหน้าทิศใต้ (เข้าดินแดง)", dirEn: "heading south", lat: 13.9140, lon: 100.6008, fork: "dm_ap_s", entryToll: { plazaTh: "ด่านดอนเมือง (โทลล์เวย์)", plazaEn: "Don Mueang (DMT)", fares: [90, 120, 120], whyTh: "ขาเข้าเมือง ช่วงดอนเมือง–ดินแดง" } },
    { id: "e_r9_1", roadTh: "ถนนพระราม 9", roadEn: "Rama IX Road", nearTh: "อโศก–รัชดา", nearEn: "Asok–Ratchada", toRoad: "sr", dirTh: "มุ่งหน้าทิศตะวันตก (อนุสาวรีย์ฯ/แจ้งวัฒนะ)", dirEn: "heading west", lat: 13.7555, lon: 100.5625, fork: "sr_mk_w", entryToll: { plazaTh: "ด่านอโศก 4", plazaEn: "Asok 4 Plaza", fares: [50, 75, 110], whyTh: "ด่านขาเข้าทางพิเศษศรีรัช (ในเมือง)" } },
    { id: "e_r9_2", roadTh: "ถนนพระราม 9", roadEn: "Rama IX Road", nearTh: "แยกพระราม 9–ประดิษฐ์มนูธรรม", nearEn: "Rama IX–Pradit Manutham", toRoad: "sr", dirTh: "มุ่งหน้าทิศตะวันออก (ศรีนครินทร์/M7)", dirEn: "heading east", lat: 13.7520, lon: 100.5960, fork: "sr_r9_e", entryToll: { plazaTh: "ด่านอโศก 3 / พระราม 9", plazaEn: "Asok 3 / Rama IX", fares: [25, 55, 90], whyTh: "ส่วน D มุ่งหน้าศรีนครินทร์–มอเตอร์เวย์ 7" } },
    { id: "e_r9_3", roadTh: "ถนนพระราม 9", roadEn: "Rama IX Road", nearTh: "ต่างระดับศรีนครินทร์", nearEn: "Srinagarindra", toRoad: "m7", dirTh: "มุ่งหน้าทิศตะวันออก (สุวรรณภูมิ/ชลบุรี)", dirEn: "heading east", lat: 13.7390, lon: 100.6480, fork: "m7_sr_e", entryToll: null },
    { id: "e_sk_1", roadTh: "ถนนสุขุมวิท", roadEn: "Sukhumvit Road", nearTh: "บางนา (ไบเทค)", nearEn: "Bang Na (BITEC)", toRoad: "cm", dirTh: "มุ่งหน้าทิศเหนือ (ท่าเรือ/ดินแดง)", dirEn: "heading north", lat: 13.6695, lon: 100.6052, fork: "cm_bn_n", entryToll: { plazaTh: "ด่านบางนา", plazaEn: "Bang Na Plaza", fares: [50, 75, 110], whyTh: "ด่านขาเข้าทางพิเศษเฉลิมมหานคร" } },
    { id: "e_sk_2", roadTh: "ถนนสุขุมวิท", roadEn: "Sukhumvit Road", nearTh: "สุขุมวิท 62", nearEn: "Sukhumvit 62", toRoad: "cm", dirTh: "มุ่งหน้าทิศเหนือ (เข้าเมือง)", dirEn: "heading north", lat: 13.6945, lon: 100.6015, fork: "cm_an_n", entryToll: { plazaTh: "ด่านสุขุมวิท 62", plazaEn: "Sukhumvit 62 Plaza", fares: [50, 75, 110], whyTh: "ขาเข้าเฉลิมมหานครจากซอยสุขุมวิท 62" } },
    { id: "e_r2_1", roadTh: "ถนนพระราม 2", roadEn: "Rama II Road", nearTh: "ดาวคะนอง", nearEn: "Dao Khanong", toRoad: "cm", dirTh: "มุ่งหน้าทิศตะวันออก (สะพานพระราม 9)", dirEn: "heading east", lat: 13.6805, lon: 100.4718, fork: "cm_dk_e", entryToll: { plazaTh: "ด่านดาวคะนอง", plazaEn: "Dao Khanong Plaza", fares: [50, 75, 110], whyTh: "ด่านขาเข้าเฉลิมมหานครข้ามสะพานพระราม 9" } },
    { id: "e_r2_2", roadTh: "ถนนพระราม 2", roadEn: "Rama II Road", nearTh: "บางขุนเทียน", nearEn: "Bang Khun Thian", toRoad: "m82", dirTh: "มุ่งหน้าทิศตะวันตก (มหาชัย/บ้านแพ้ว)", dirEn: "heading west", lat: 13.6382, lon: 100.4115, fork: "m82_bkt_w", entryToll: null },
    { id: "e_rc_1", roadTh: "ถนนรัชดาภิเษก", roadEn: "Ratchadaphisek Road", nearTh: "ประชาชื่น", nearEn: "Pracha Chuen", toRoad: "sr", dirTh: "มุ่งหน้าทิศใต้ (จตุจักร/พญาไท)", dirEn: "heading south", lat: 13.8300, lon: 100.5402, fork: "sr_pc_s", entryToll: { plazaTh: "ด่านประชาชื่น", plazaEn: "Pracha Chuen Plaza", fares: [65, 105, 150], whyTh: "ด่านขาเข้าเมืองศรีรัช" } },
    { id: "e_cw_1", roadTh: "ถนนแจ้งวัฒนะ", roadEn: "Chaeng Watthana Road", nearTh: "ปากเกร็ด / ศูนย์ราชการ", nearEn: "Pak Kret / Gov Complex", toRoad: "sr", dirTh: "มุ่งหน้าทิศใต้ (งามวงศ์วาน/พญาไท)", dirEn: "heading south", lat: 13.9025, lon: 100.5345, fork: "sr_cw_s", entryToll: { plazaTh: "ด่านแจ้งวัฒนะ", plazaEn: "Chaeng Watthana Plaza", fares: [60, 100, 145], whyTh: "ด่านขาเข้าเมือง (ส่วน C + ในเมือง)" } },
    { id: "e_cw_2", roadTh: "ถนนแจ้งวัฒนะ", roadEn: "Chaeng Watthana Road", nearTh: "เมืองทองธานี", nearEn: "Muang Thong Thani", toRoad: "ud", dirTh: "มุ่งหน้าทิศเหนือ (บางปะอิน)", dirEn: "heading north", lat: 13.9045, lon: 100.5355, fork: "ud_cw_n", entryToll: { plazaTh: "ด่านแจ้งวัฒนะ (อุดรรัถยา)", plazaEn: "Chaeng Watthana North", fares: [45, 100, 150], whyTh: "ขาออกสู่ทางพิเศษอุดรรัถยา" } },
    { id: "e_pm_1", roadTh: "ถนนประดิษฐ์มนูธรรม", roadEn: "Pradit Manutham Road", nearTh: "รามอินทรา", nearEn: "Ram Inthra", toRoad: "cr", dirTh: "มุ่งหน้าทิศเหนือ (จตุโชติ/M9)", dirEn: "heading north", lat: 13.8425, lon: 100.6358, fork: "cr_ri_n", entryToll: { plazaTh: "ด่านโยธินพัฒนา / รามอินทรา", plazaEn: "Ram Inthra Plaza", fares: [45, 65, 90], whyTh: "ขาขึ้นทางพิเศษฉลองรัช" } },
    { id: "e_pm_2", roadTh: "ถนนประดิษฐ์มนูธรรม", roadEn: "Pradit Manutham Road", nearTh: "อาจณรงค์", nearEn: "At Narong", toRoad: "cr", dirTh: "มุ่งหน้าทิศเหนือ (พระราม 9/ลาดพร้าว)", dirEn: "heading north", lat: 13.7065, lon: 100.5892, fork: "cr_an_n", entryToll: { plazaTh: "ด่านอาจณรงค์ (ฉลองรัช)", plazaEn: "At Narong (Chalong Rat)", fares: [45, 65, 90], whyTh: "ขาขึ้นทางพิเศษฉลองรัชจากอาจณรงค์" } },
    { id: "e_sl_1", roadTh: "ถนนสีลม / สาทร", roadEn: "Si Lom / Sathon Road", nearTh: "สุรศักดิ์ / สุรวงศ์", nearEn: "Surasak / Surawong", toRoad: "sr", dirTh: "มุ่งหน้าทิศใต้ (บางโคล่/บางนา/ดาวคะนอง)", dirEn: "heading south", lat: 13.7225, lon: 100.5205, fork: "sr_sl_s", entryToll: { plazaTh: "ด่านสุรวงศ์", plazaEn: "Surawong Plaza", fares: [50, 75, 110], whyTh: "ขาเข้าทางพิเศษศรีรัช (สีลม–สาทร)" } },
    { id: "e_bm_1", roadTh: "ถนนบรมราชชนนี", roadEn: "Borommaratchachonnani Road", nearTh: "ฉิมพลี (วงแหวนตะวันตก)", nearEn: "Chimphli (M9 West)", toRoad: "pr", dirTh: "มุ่งหน้าทิศตะวันออก (จตุจักร/ศรีรัช)", dirEn: "heading east", lat: 13.7905, lon: 100.4112, fork: "pr_ch_e", entryToll: { plazaTh: "ด่านฉิมพลี", plazaEn: "Chimphli Plaza", fares: [65, 105, 150], whyTh: "เหมาจ่ายทางพิเศษประจิมรัถยา" } },
    { id: "e_rt_1", roadTh: "ถนนรัตนาธิเบศร์", roadEn: "Rattanathibet Road", nearTh: "บางใหญ่ (เซ็นทรัล เวสต์เกต)", nearEn: "Bang Yai (Central WestGate)", toRoad: "m81", dirTh: "มุ่งหน้าทิศตะวันตก (นครปฐม/กาญจนบุรี)", dirEn: "heading west", lat: 13.8785, lon: 100.4095, fork: "m81_by_w", entryToll: null },
    { id: "e_ph_1", roadTh: "ถนนพหลโยธิน", roadEn: "Phahon Yothin Road", nearTh: "ต่างระดับบางปะอิน", nearEn: "Bang Pa-in", toRoad: "m6", dirTh: "มุ่งหน้าทิศตะวันออกเฉียงเหนือ (สระบุรี/โคราช)", dirEn: "heading northeast", lat: 14.1875, lon: 100.6055, fork: "m6_bpi_ne", entryToll: null },
    { id: "e_sp_1", roadTh: "ถนนสรรพาวุธ", roadEn: "Sanphawut Road", nearTh: "แยกบางนา (ไบเทค)", nearEn: "Bang Na (BITEC)", toRoad: "cm", dirTh: "มุ่งหน้าทิศเหนือ (เข้าเมือง)", dirEn: "heading north", lat: 13.6690, lon: 100.6042, fork: "cm_bn_n", entryToll: { plazaTh: "ด่านบางนา", plazaEn: "Bang Na Plaza", fares: [50, 75, 110], whyTh: "ด่านขาเข้าทางพิเศษเฉลิมมหานคร" } }
  ];

  /* ── กราฟทางแยกและป้ายเหนือศีรษะ ("Follow the signs" Directed Fork Graph) ── */
  var FORKS = {
    /* 1. เฉลิมมหานคร (CM) : บางนา → อาจณรงค์ → ท่าเรือ → ดินแดง / บางโคล่ */
    cm_bn_n: {
      id: "cm_bn_n", r: "cm", lat: 13.6712, lon: 100.6075, hdg: 348,
      nearTh: "แยกบางนา", nearEn: "Bang Na", dirTh: "มุ่งหน้าทิศเหนือ (เข้าเมือง)", dirEn: "heading north",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ท่าเรือ", en: "Tha Ruea (Port)", key: "ท่าเรือ" },
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" }
        ],
        dist: 4.1, next: "cm_an_n"
      },
      R: {
        sign: "ex", ex: "ทางออก S1", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" },
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "อาจณรงค์", en: "At Narong", key: "อาจณรงค์" }
        ],
        dist: 4.5, next: "s1_bn_n",
        toll: { plazaTh: "ด่านอาจณรงค์ 3 (S1)", plazaEn: "At Narong 3 (S1)", fares: [45, 65, 90], whyTh: "เข้าสู่โครงข่ายทางพิเศษฉลองรัช (รามอินทรา–อาจณรงค์)" }
      }
    },
    cm_an_n: {
      id: "cm_an_n", r: "cm", lat: 13.7042, lon: 100.5880, hdg: 315,
      nearTh: "ต่างระดับอาจณรงค์", nearEn: "At Narong Junction", dirTh: "มุ่งหน้าทิศตะวันตกเฉียงเหนือ", dirEn: "heading northwest",
      L: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ท่าเรือ", en: "Tha Ruea (Port)", key: "ท่าเรือ" },
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" }
        ],
        dist: 3.9, next: "cm_port_n"
      },
      R: {
        sign: "ex", ex: "ทางแยกฉลองรัช", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "ลาดพร้าว", en: "Lat Phrao", key: "ลาดพร้าว" },
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" }
        ],
        dist: 5.2, next: "cr_an_n",
        toll: { plazaTh: "ด่านอาจณรงค์ (ฉลองรัช)", plazaEn: "At Narong (Chalong Rat)", fares: [45, 65, 90], whyTh: "เปลี่ยนเข้าสู่ทางพิเศษฉลองรัช (เก็บค่าผ่านทางแยกสาย)" }
      }
    },
    cm_port_n: {
      id: "cm_port_n", r: "cm", lat: 13.7145, lon: 100.5542, hdg: 295,
      nearTh: "ต่างระดับท่าเรือ", nearEn: "Tha Ruea (Port) Junction", dirTh: "มุ่งหน้าทิศตะวันตกเฉียงเหนือ", dirEn: "heading northwest",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "บางโคล่", en: "Bang Khlo", key: "บางโคล่" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" }
        ],
        dist: 4.3, next: "cm_bk_w"
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "ดอนเมือง", en: "Don Mueang", key: "ดอนเมือง", badge: "inG" }
        ],
        dist: 4.8, next: "cm_mk_n"
      }
    },
    cm_mk_n: {
      id: "cm_mk_n", r: "cm", lat: 13.7535, lon: 100.5515, hdg: 356,
      nearTh: "ทางแยกมักกะสัน / เพชรบุรี", nearEn: "Makkasan / Phetchaburi", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "ex", ex: "ทางแยกศรีรัช", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "อนุสาวรีย์ชัยสมรภูมิ", en: "Victory Monument", key: "อนุสาวรีย์ชัยสมรภูมิ" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" }
        ],
        dist: 1.1, next: "sr_mk_w"
      },
      R: {
        sign: "mw", ex: "ทางออก 1-01", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "ดอนเมือง", en: "Don Mueang", key: "ดอนเมือง" },
          { th: "ถนนวิภาวดีรังสิต", en: "Vibhavadi Rangsit Rd.", key: "วิภาวดีรังสิต" }
        ],
        dist: 1.6, next: "dm_dd_n",
        toll: { plazaTh: "ด่านดินแดง 1 (โทลล์เวย์)", plazaEn: "Din Daeng 1 (DMT)", fares: [90, 120, 120], whyTh: "หากขึ้นทางยกระดับดอนเมืองโทลล์เวย์ต่อจากดินแดง (ลงถนนวิภาวดีพื้นราบฟรี)" }
      }
    },
    cm_dd_s: {
      id: "cm_dd_s", r: "cm", lat: 13.7580, lon: 100.5525, hdg: 184,
      nearTh: "ดินแดง → เพชรบุรี", nearEn: "Din Daeng → Phetchaburi", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางออก 1-02", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ถนนเพชรบุรี", en: "Phetchaburi Rd.", key: "เพชรบุรี" },
          { th: "ประตูน้ำ / คลองตัน", en: "Pratunam / Khlong Tan", key: "ประตูน้ำ" }
        ],
        dist: 0.9,
        exit: { roadTh: "ถนนเพชรบุรี", roadEn: "Phetchaburi Road", dirTh: "แยกประตูน้ำ / ถนนวิทยุ", dirEn: "Pratunam / Wireless Rd.", tipTh: "ชิดซ้ายลงถนนเพชรบุรี (ช่วงเร่งด่วนรถสะสมหน้าทางลง)", pt: [100.5510, 13.7498] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางนา", en: "Bang Na", key: "บางนา" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "ท่าเรือ", en: "Tha Ruea (Port)", key: "ท่าเรือ" }
        ],
        dist: 4.6, next: "cm_port_s"
      }
    },
    cm_port_s: {
      id: "cm_port_s", r: "cm", lat: 13.7165, lon: 100.5535, hdg: 170,
      nearTh: "ต่างระดับท่าเรือ (ขาออก)", nearEn: "Tha Ruea (Port) Outbound", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "บางนา", en: "Bang Na", key: "บางนา" },
          { th: "ชลบุรี", en: "Chon Buri", key: "ชลบุรี" },
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" }
        ],
        dist: 4.2, next: "cm_an_s"
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "บางโคล่", en: "Bang Khlo", key: "บางโคล่" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" }
        ],
        dist: 4.4, next: "cm_bk_w"
      }
    },
    cm_an_s: {
      id: "cm_an_s", r: "cm", lat: 13.7048, lon: 100.5875, hdg: 130,
      nearTh: "ต่างระดับอาจณรงค์ (ขาออก)", nearEn: "At Narong Outbound", dirTh: "มุ่งหน้าทิศตะวันออกเฉียงใต้", dirEn: "heading southeast",
      L: {
        sign: "ex", ex: "ฉลองรัช", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" }
        ],
        dist: 5.0, next: "cr_an_n",
        toll: { plazaTh: "ด่านอาจณรงค์ (ฉลองรัช)", plazaEn: "At Narong (Chalong Rat)", fares: [45, 65, 90], whyTh: "เปลี่ยนเข้าทางพิเศษฉลองรัช" }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางนา", en: "Bang Na", key: "บางนา" },
          { th: "ชลบุรี", en: "Chon Buri", key: "ชลบุรี" },
          { th: "สุวรรณภูมิ", en: "Suvarnabhumi", key: "สุวรรณภูมิ" }
        ],
        dist: 4.4, next: "bu_bn_e"
      }
    },
    cm_bk_w: {
      id: "cm_bk_w", r: "cm", lat: 13.6922, lon: 100.5218, hdg: 235,
      nearTh: "ต่างระดับบางโคล่", nearEn: "Bang Khlo Junction", dirTh: "มุ่งหน้าทิศตะวันตกเฉียงใต้", dirEn: "heading southwest",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "ถนนพระราม 2", en: "Rama II Rd.", key: "พระราม 2" },
          { th: "สะพานทศมราชัน", en: "Thotsamarachan Bridge", key: "สะพานทศมราชัน" }
        ],
        dist: 1.6, next: "r3_bk_w"
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "สาทร / สีลม", en: "Sathon / Si Lom", key: "สาทร" },
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" }
        ],
        dist: 3.1, next: "sr_sl_n"
      }
    },
    cm_dk_e: {
      id: "cm_dk_e", r: "cm", lat: 13.6815, lon: 100.4945, hdg: 82,
      nearTh: "สะพานพระราม 9 (ขาเข้า)", nearEn: "Rama IX Bridge Inbound", dirTh: "มุ่งหน้าทิศตะวันออก", dirEn: "heading east",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "สาทร / สีลม", en: "Sathon / Si Lom", key: "สาทร" },
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" }
        ],
        dist: 3.8, next: "sr_sl_n"
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "บางนา", en: "Bang Na", key: "บางนา" },
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "ท่าเรือ", en: "Tha Ruea (Port)", key: "ท่าเรือ" }
        ],
        dist: 4.5, next: "cm_port_n"
      }
    },

    /* 2. ศรีรัช (SR) : มักกะสัน → อนุสาวรีย์ฯ → พญาไท → สีลม / บางซื่อ / แจ้งวัฒนะ / พระราม 9 */
    sr_mk_w: {
      id: "sr_mk_w", r: "sr", lat: 13.7574, lon: 100.5466, hdg: 300,
      nearTh: "ต่างระดับมักกะสัน", nearEn: "Makkasan Junction", dirTh: "มุ่งหน้าทิศตะวันตกเฉียงเหนือ", dirEn: "heading northwest",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "อนุสาวรีย์ชัยสมรภูมิ", en: "Victory Monument", key: "อนุสาวรีย์ชัยสมรภูมิ" }
        ],
        dist: 1.2, next: "sr_vm_w"
      },
      R: {
        sign: "ex", conf: "o",
        w: [
          { th: "ถนนพระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "ศรีนครินทร์", en: "Srinagarindra", key: "ศรีนครินทร์" },
          { th: "สุวรรณภูมิ / ชลบุรี", en: "Suvarnabhumi / Chon Buri", key: "ชลบุรี" }
        ],
        dist: 4.9, next: "sr_r9_e",
        toll: { plazaTh: "ด่านอโศก 3 (ส่วน D)", plazaEn: "Asok 3 (Sector D)", fares: [25, 55, 90], whyTh: "มุ่งหน้าพระราม 9–ศรีนครินทร์–มอเตอร์เวย์ 7" }
      }
    },
    sr_vm_w: {
      id: "sr_vm_w", r: "sr", lat: 13.7652, lon: 100.5388, hdg: 288,
      nearTh: "แยกทางด่วนอนุสาวรีย์ชัยสมรภูมิ", nearEn: "Victory Monument", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "mw", ex: "ทางออก ตต.2-02", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "อนุสาวรีย์ชัยสมรภูมิ", en: "Victory Monument", key: "อนุสาวรีย์ชัยสมรภูมิ" },
          { th: "ถนนพหลโยธิน", en: "Phahon Yothin Rd.", key: "พหลโยธิน" }
        ],
        dist: 0.45,
        exit: { roadTh: "ถนนพหลโยธิน", roadEn: "Phahon Yothin Road", dirTh: "วนรอบอนุสาวรีย์ชัยสมรภูมิ / สนามเป้า", dirEn: "Victory Monument / Sanam Pao", tipTh: "ทางลงนี้เข้าอนุสาวรีย์ชัยฯ และ รพ.ราชวิถี ได้โดยตรง", pt: [100.5378, 13.7658] }
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "ราชพฤกษ์", en: "Ratchaphruek", key: "ราชพฤกษ์" },
          { th: "กาญจนาภิเษก (บางแค-บางบัวทอง)", en: "Kanchanaphisek", key: "กาญจนาภิเษก" }
        ],
        dist: 1.3, next: "sr_pt_w"
      }
    },
    sr_pt_w: {
      id: "sr_pt_w", r: "sr", lat: 13.7695, lon: 100.5270, hdg: 290,
      nearTh: "ต่างระดับพญาไท", nearEn: "Phaya Thai Junction", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ยมราช", en: "Yommarat", key: "ยมราช" },
          { th: "สีลม / สาทร", en: "Si Lom / Sathon", key: "สีลม" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "บางนา", en: "Bang Na", key: "บางนา" }
        ],
        dist: 1.9, next: "sr_pt_s"
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" },
          { th: "จตุจักร (หมอชิต 2)", en: "Chatuchak (Mo Chit 2)", key: "จตุจักร" },
          { th: "ราชพฤกษ์", en: "Ratchaphruek", key: "ราชพฤกษ์" }
        ],
        dist: 4.1, next: "sr_bs_n"
      }
    },
    sr_pt_s: {
      id: "sr_pt_s", r: "sr", lat: 13.7570, lon: 100.5250, hdg: 192,
      nearTh: "ทางลงยมราช", nearEn: "Yommarat", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางออก 2-04", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ยมราช", en: "Yommarat", key: "ยมราช" },
          { th: "ถนนหลานหลวง / สะพานพระราม 8", en: "Lan Luang / Rama VIII", key: "หลานหลวง" }
        ],
        dist: 0.6,
        exit: { roadTh: "ถนนพิษณุโลก / ถนนหลานหลวง", roadEn: "Phitsanulok / Lan Luang Rd.", dirTh: "ทำเนียบรัฐบาล / ราชดำเนิน", dirEn: "Government House / Ratchadamnoen", tipTh: "ชิดซ้ายลงยมราชสำหรับเข้าโซนดุสิต–พระนคร–สะพานพระราม 8", pt: [100.5218, 13.7568] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "หัวลำโพง / สีลม", en: "Hua Lamphong / Si Lom", key: "สีลม" },
          { th: "บางโคล่", en: "Bang Khlo", key: "บางโคล่" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "บางนา", en: "Bang Na", key: "บางนา" }
        ],
        dist: 3.4, next: "sr_sl_s"
      }
    },
    sr_sl_s: {
      id: "sr_sl_s", r: "sr", lat: 13.7245, lon: 100.5200, hdg: 182,
      nearTh: "ทางลงสีลม–สาทร", nearEn: "Si Lom / Sathon", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางออก 2-02", conf: "v", date: "ส.ค. 2569",
        w: [
          { th: "ถนนสีลม", en: "Si Lom Rd.", key: "สีลม" },
          { th: "ถนนสาทร", en: "Sathon Rd.", key: "สาทร" }
        ],
        dist: 0.5,
        exit: { roadTh: "ถนนสีลม / ถนนสาทร", roadEn: "Si Lom / Sathon Road", dirTh: "สีลม–สุรศักดิ์–สะพานตากสิน", dirEn: "Si Lom – Surasak – Taksin Bridge", tipTh: "ทางลงใจกลางย่านธุรกิจสีลม–สาทร ใกล้ BTS สุรศักดิ์", pt: [100.5190, 13.7222] }
      },
      R: {
        sign: "ex", conf: "v", date: "ส.ค. 2569",
        w: [
          { th: "บางโคล่", en: "Bang Khlo", key: "บางโคล่" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "บางนา", en: "Bang Na", key: "บางนา" }
        ],
        dist: 3.6, next: "cm_bk_w"
      }
    },
    sr_sl_n: {
      id: "sr_sl_n", r: "sr", lat: 13.7320, lon: 100.5205, hdg: 8,
      nearTh: "หัวลำโพง / พระราม 4 (ขาขึ้น)", nearEn: "Hua Lamphong Northbound", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออก 2-03", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ถนนพระราม 4", en: "Rama IV Rd.", key: "พระราม 4" },
          { th: "หัวลำโพง / สามย่าน", en: "Hua Lamphong / Sam Yan", key: "หัวลำโพง" }
        ],
        dist: 0.55,
        exit: { roadTh: "ถนนพระราม 4", roadEn: "Rama IV Road", dirTh: "สามย่าน / จุฬาฯ / เยาวราช", dirEn: "Sam Yan / Chulalongkorn / Yaowarat", tipTh: "สะดวกสำหรับไปจุฬาฯ สามย่าน และสถานีหัวลำโพง", pt: [100.5188, 13.7365] }
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "ดินแดง / พระราม 9", en: "Din Daeng / Rama IX", key: "พระราม 9" },
          { th: "จตุจักร", en: "Chatuchak", key: "จตุจักร" }
        ],
        dist: 4.2, next: "sr_bs_n"
      }
    },
    sr_bs_n: {
      id: "sr_bs_n", r: "sr", lat: 13.8058, lon: 100.5358, hdg: 12,
      nearTh: "ต่างระดับบางซื่อ (จตุจักร)", nearEn: "Bang Sue / Chatuchak", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "ex", ex: "ประจิมรัถยา", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ราชพฤกษ์", en: "Ratchaphruek", key: "ราชพฤกษ์" },
          { th: "ตลิ่งชัน / กาญจนาภิเษก", en: "Taling Chan / Kanchanaphisek", key: "กาญจนาภิเษก" }
        ],
        dist: 2.6, next: "pr_bs_w",
        toll: { plazaTh: "ด่านบางซื่อ 2 (ประจิมรัถยา)", plazaEn: "Bang Sue 2 (Prachim Ratthaya)", fares: [65, 105, 150], whyTh: "เข้าสู่ทางพิเศษประจิมรัถยา (เหมาจ่ายตลอดสาย)" }
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ประชาชื่น", en: "Pracha Chuen", key: "ประชาชื่น" },
          { th: "งามวงศ์วาน", en: "Ngam Wong Wan", key: "งามวงศ์วาน" },
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" }
        ],
        dist: 2.8, next: "sr_pc_n",
        toll: { plazaTh: "ด่านประชาชื่น (ขาออก)", plazaEn: "Pracha Chuen Outbound", fares: [15, 25, 35], whyTh: "ค่าผ่านทางส่วน C (ประชาชื่น–แจ้งวัฒนะ)" }
      }
    },
    sr_pc_n: {
      id: "sr_pc_n", r: "sr", lat: 13.8585, lon: 100.5432, hdg: 356,
      nearTh: "ทางลงงามวงศ์วาน", nearEn: "Ngam Wong Wan", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออก 2-10", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "งามวงศ์วาน (แคราย)", en: "Ngam Wong Wan (Khae Rai)", key: "งามวงศ์วาน" },
          { th: "พงษ์เพชร / ม.เกษตรฯ", en: "Phong Phet / Kasetsart", key: "เกษตร" }
        ],
        dist: 0.7,
        exit: { roadTh: "ถนนงามวงศ์วาน", roadEn: "Ngam Wong Wan Road", dirTh: "แยกแคราย / เดอะมอลล์ งามวงศ์วาน", dirEn: "Khae Rai / The Mall Ngamwongwan", tipTh: "แยกออกซ้ายไปแคราย หรือชิดขวาออกพงษ์เพชร", pt: [100.5425, 13.8575] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "เมืองทองธานี", en: "Muang Thong Thani", key: "เมืองทองธานี" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" }
        ],
        dist: 5.1, next: "ud_cw_n",
        toll: { plazaTh: "ด่านเมืองทอง / อุดรรัถยา", plazaEn: "Udon Ratthaya Section", fares: [45, 100, 150], whyTh: "เข้าสู่ทางพิเศษอุดรรัถยา มุ่งหน้าบางปะอิน" }
      }
    },
    sr_cw_s: {
      id: "sr_cw_s", r: "sr", lat: 13.8585, lon: 100.5432, hdg: 178,
      nearTh: "งามวงศ์วาน (ขาเข้า)", nearEn: "Ngam Wong Wan Southbound", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางออก 2-10", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ถนนงามวงศ์วาน", en: "Ngam Wong Wan Rd.", key: "งามวงศ์วาน" }
        ],
        dist: 0.6,
        exit: { roadTh: "ถนนงามวงศ์วาน", roadEn: "Ngam Wong Wan Road", dirTh: "พงษ์เพชร / แคราย", dirEn: "Phong Phet / Khae Rai", tipTh: "ลงถนนงามวงศ์วานก่อนถึงด่านประชาชื่น", pt: [100.5442, 13.8560] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "ถนนพระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "บางนา", en: "Bang Na", key: "บางนา" }
        ],
        dist: 3.3, next: "sr_pc_s"
      }
    },
    sr_pc_s: {
      id: "sr_pc_s", r: "sr", lat: 13.8165, lon: 100.5378, hdg: 188,
      nearTh: "ประชาชื่น → จตุจักร", nearEn: "Pracha Chuen → Chatuchak", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางออก 17", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "จตุจักร (หมอชิต 2)", en: "Chatuchak (Mo Chit 2)", key: "จตุจักร" },
          { th: "สถานีกลางกรุงเทพอภิวัฒน์", en: "Krung Thep Aphiwat", key: "บางซื่อ" }
        ],
        dist: 0.85,
        exit: { roadTh: "ถนนกำแพงเพชร 2", roadEn: "Kamphaeng Phet 2 Road", dirTh: "สถานีขนส่งหมอชิต 2 / สวนจตุจักร", dirEn: "Mo Chit 2 / Chatuchak Market", tipTh: "ชิดซ้ายลงกำแพงเพชร 2 ใกล้สถานีกลางกรุงเทพอภิวัฒน์", pt: [100.5450, 13.8090] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ดินแดง / พระราม 9", en: "Din Daeng / Rama IX", key: "พระราม 9" },
          { th: "บางนา / ดาวคะนอง", en: "Bang Na / Dao Khanong", key: "บางนา" },
          { th: "ราชพฤกษ์", en: "Ratchaphruek", key: "ราชพฤกษ์" }
        ],
        dist: 1.4, next: "sr_bs_s"
      }
    },
    sr_bs_s: {
      id: "sr_bs_s", r: "sr", lat: 13.8050, lon: 100.5345, hdg: 192,
      nearTh: "ต่างระดับบางซื่อ (ขาเข้า)", nearEn: "Bang Sue Southbound", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "ถนนพระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "บางนา / ดาวคะนอง", en: "Bang Na / Dao Khanong", key: "บางนา" }
        ],
        dist: 4.1, next: "sr_pt_s"
      },
      R: {
        sign: "ex", ex: "ประจิมรัถยา", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ราชพฤกษ์", en: "Ratchaphruek", key: "ราชพฤกษ์" },
          { th: "กาญจนาภิเษก (บางแค–บางบัวทอง)", en: "Kanchanaphisek", key: "กาญจนาภิเษก" }
        ],
        dist: 2.5, next: "pr_bs_w",
        toll: { plazaTh: "ด่านบางซื่อ 1 (ประจิมรัถยา)", plazaEn: "Bang Sue 1 (Prachim Ratthaya)", fares: [65, 105, 150], whyTh: "เข้าสู่ทางพิเศษประจิมรัถยา" }
      }
    },
    sr_r9_e: {
      id: "sr_r9_e", r: "sr", lat: 13.7515, lon: 100.5985, hdg: 96,
      nearTh: "ต่างระดับพระราม 9 (ฉลองรัช)", nearEn: "Rama IX / Chalong Rat", dirTh: "มุ่งหน้าทิศตะวันออก", dirEn: "heading east",
      L: {
        sign: "ex", ex: "ตอ.2-04", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" },
          { th: "ลาดพร้าว", en: "Lat Phrao", key: "ลาดพร้าว" },
          { th: "บางนา (อาจณรงค์)", en: "Bang Na (At Narong)", key: "บางนา" }
        ],
        dist: 3.9, next: "cr_ri_n",
        toll: { plazaTh: "ด่านพระราม 9-1 (ฉลองรัช)", plazaEn: "Rama IX-1 (Chalong Rat)", fares: [45, 65, 90], whyTh: "เปลี่ยนเข้าทางพิเศษฉลองรัช" }
      },
      R: {
        sign: "mw", ex: "ตอ.2-06", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ศรีนครินทร์", en: "Srinagarindra", key: "ศรีนครินทร์" },
          { th: "สุวรรณภูมิ", en: "Suvarnabhumi", key: "สุวรรณภูมิ" },
          { th: "ชลบุรี", en: "Chon Buri", key: "ชลบุรี" },
          { th: "บางนา / บางปะอิน (M9)", en: "Bang Na / Bang Pa-in (M9)", key: "บางปะอิน" }
        ],
        dist: 5.4, next: "m7_sr_e"
      }
    },

    /* 3. ประจิมรัถยา (PR) */
    pr_bs_w: {
      id: "pr_bs_w", r: "pr", lat: 13.8025, lon: 100.4945, hdg: 256,
      nearTh: "สะพานพระราม 7 → ราชพฤกษ์", nearEn: "Rama VII → Ratchaphruek", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "mw", ex: "ทางออก ป.2", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ถนนราชพฤกษ์", en: "Ratchaphruek Rd.", key: "ราชพฤกษ์" },
          { th: "ถนนสิรินธร / ปิ่นเกล้า", en: "Sirindhorn / Pinklao", key: "ปิ่นเกล้า" }
        ],
        dist: 3.6, next: "pr_rp_w"
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ตลิ่งชัน", en: "Taling Chan", key: "ตลิ่งชัน" },
          { th: "กาญจนาภิเษก (บางแค–บางบัวทอง)", en: "Kanchanaphisek", key: "กาญจนาภิเษก" },
          { th: "บางใหญ่ (M81)", en: "Bang Yai (M81)", key: "บางใหญ่" }
        ],
        dist: 8.8, next: "pr_ch_w"
      }
    },
    pr_rp_w: {
      id: "pr_rp_w", r: "pr", lat: 13.7952, lon: 100.4615, hdg: 262,
      nearTh: "ทางลงราชพฤกษ์", nearEn: "Ratchaphruek Exit", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "mw", ex: "ทางออก ป.2", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ถนนราชพฤกษ์", en: "Ratchaphruek Rd.", key: "ราชพฤกษ์" },
          { th: "วงเวียนพระราม 5", en: "Rama V Roundabout", key: "พระราม 5" }
        ],
        dist: 0.5,
        exit: { roadTh: "ถนนราชพฤกษ์", roadEn: "Ratchaphruek Road", dirTh: "ไปปิ่นเกล้า / พระราม 5", dirEn: "Pinklao / Rama V", tipTh: "เชื่อมฝั่งธนบุรีและนนทบุรีได้รวดเร็ว", pt: [100.4535, 13.7948] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ฉิมพลี", en: "Chimphli", key: "ฉิมพลี" },
          { th: "ถนนกาญจนาภิเษก", en: "Kanchanaphisek Rd.", key: "กาญจนาภิเษก" }
        ],
        dist: 5.5, next: "pr_ch_w"
      }
    },
    pr_ch_w: {
      id: "pr_ch_w", r: "pr", lat: 13.7905, lon: 100.4110, hdg: 268,
      nearTh: "ต่างระดับฉิมพลี (วงแหวนตะวันตก)", nearEn: "Chimphli (M9 West)", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางแค / พระราม 2", en: "Bang Khae / Rama II", key: "พระราม 2" },
          { th: "ถนนบรมราชชนนี (นครปฐม)", en: "Borommaratchachonnani (Nakhon Pathom)", key: "นครปฐม" }
        ],
        dist: 0.9,
        exit: { roadTh: "ถนนกาญจนาภิเษก (ลงใต้)", roadEn: "Kanchanaphisek Rd. Southbound", dirTh: "มุ่งหน้าบางแค / เดอะมอลล์ บางแค / พระราม 2", dirEn: "Bang Khae / Rama II", tipTh: "วงแหวนตะวันตกช่วงนี้วิ่งฟรี (ไม่มีค่าผ่านทาง)", pt: [100.4085, 13.7760] }
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางบัวทอง / บางใหญ่", en: "Bang Bua Thong / Bang Yai", key: "บางใหญ่" },
          { th: "กาญจนบุรี (M81)", en: "Kanchanaburi (M81)", key: "กาญจนบุรี" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" }
        ],
        dist: 9.8, next: "m81_by_w"
      }
    },
    pr_ch_e: {
      id: "pr_ch_e", r: "pr", lat: 13.7960, lon: 100.4680, hdg: 76,
      nearTh: "ประจิมรัถยา (ขาเข้าเมือง)", nearEn: "Prachim Ratthaya Inbound", dirTh: "มุ่งหน้าทิศตะวันออก", dirEn: "heading east",
      L: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "แจ้งวัฒนะ", en: "Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" }
        ],
        dist: 7.4, next: "sr_bs_n"
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "จตุจักร / ดินแดง", en: "Chatuchak / Din Daeng", key: "ดินแดง" },
          { th: "พระราม 9 / บางนา", en: "Rama IX / Bang Na", key: "พระราม 9" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" }
        ],
        dist: 7.5, next: "sr_bs_s"
      }
    },

    /* 4. ฉลองรัช (CR) & S1 */
    s1_bn_n: {
      id: "s1_bn_n", r: "s1", lat: 13.6880, lon: 100.6020, hdg: 328,
      nearTh: "ทางพิเศษ S1 บางนา–อาจณรงค์", nearEn: "S1 Bang Na–At Narong", dirTh: "มุ่งหน้าทิศตะวันตกเฉียงเหนือ", dirEn: "heading northwest",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ท่าเรือ / ดินแดง", en: "Tha Ruea / Din Daeng", key: "ดินแดง" },
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" }
        ],
        dist: 3.4, next: "cm_port_n"
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "ลาดพร้าว", en: "Lat Phrao", key: "ลาดพร้าว" },
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" }
        ],
        dist: 2.3, next: "cr_an_n"
      }
    },
    cr_an_n: {
      id: "cr_an_n", r: "cr", lat: 13.7535, lon: 100.6015, hdg: 14,
      nearTh: "ต่างระดับพระราม 9 (ฉลองรัช)", nearEn: "Rama IX (Chalong Rat)", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ดินแดง / แจ้งวัฒนะ", en: "Din Daeng / Chaeng Watthana", key: "ดินแดง" },
          { th: "ถนนพระราม 9", en: "Rama IX Rd.", key: "พระราม 9" }
        ],
        dist: 5.5, next: "sr_mk_w",
        toll: { plazaTh: "ด่านอโศก 4 (ศรีรัช)", plazaEn: "Asok 4 (Si Rat)", fares: [50, 75, 110], whyTh: "เข้าสู่โครงข่ายศรีรัชในเมือง" }
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ลาดพร้าว", en: "Lat Phrao", key: "ลาดพร้าว" },
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" },
          { th: "ลำลูกกา / บางปะอิน (M9)", en: "Lam Luk Ka / Bang Pa-in", key: "บางปะอิน" }
        ],
        dist: 9.8, next: "cr_ri_n"
      }
    },
    cr_ri_n: {
      id: "cr_ri_n", r: "cr", lat: 13.8445, lon: 100.6370, hdg: 26,
      nearTh: "ทางลงรามอินทรา", nearEn: "Ram Inthra", dirTh: "มุ่งหน้าทิศตะวันออกเฉียงเหนือ", dirEn: "heading northeast",
      L: {
        sign: "mw", ex: "ทางออก ฉ.5", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ถนนรามอินทรา (หลักสี่/มีนบุรี)", en: "Ram Inthra Rd.", key: "รามอินทรา" },
          { th: "วัชรพล", en: "Watcharaphon", key: "วัชรพล" }
        ],
        dist: 0.6,
        exit: { roadTh: "ถนนรามอินทรา", roadEn: "Ram Inthra Road", dirTh: "หลักสี่ / แฟชั่นไอส์แลนด์ / มีนบุรี", dirEn: "Lak Si / Fashion Island / Min Buri", tipTh: "ลงเชื่อมถนนรามอินทราใกล้รถไฟฟ้าสายสีชมพู", pt: [100.6388, 13.8475] }
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "สุขาภิบาล 5 / จตุโชติ", en: "Sukhaphiban 5 / Chatuchot", key: "จตุโชติ" },
          { th: "บางปะอิน (M9)", en: "Bang Pa-in (M9)", key: "บางปะอิน", badge: "inG" },
          { th: "บางนา / สุวรรณภูมิ (M9)", en: "Bang Na / Suvarnabhumi (M9)", key: "บางนา", badge: "inG" }
        ],
        dist: 7.9, next: "cr_ct_n"
      }
    },
    cr_ct_n: {
      id: "cr_ct_n", r: "cr", lat: 13.9020, lon: 100.6805, hdg: 40,
      nearTh: "ต่างระดับจตุโชติ (เชื่อม M9)", nearEn: "Chatuchot Junction (M9)", dirTh: "มุ่งหน้าทิศตะวันออกเฉียงเหนือ", dirEn: "heading northeast",
      L: {
        sign: "mw", ex: "27A", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ลำลูกกา", en: "Lam Luk Ka", key: "ลำลูกกา" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" },
          { th: "สระบุรี / นครราชสีมา (M6)", en: "Saraburi / Korat (M6)", key: "นครราชสีมา" }
        ],
        dist: 12.6, next: "m9_ty_n",
        toll: { plazaTh: "ด่านธัญบุรี (M-Flow)", plazaEn: "Thanyaburi M-Flow", fares: [30, 50, 70], whyTh: "มอเตอร์เวย์ 9 วงแหวนตะวันออก ช่วงเหนือ" }
      },
      R: {
        sign: "mw", ex: "27B", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "บางนา", en: "Bang Na", key: "บางนา" },
          { th: "สุวรรณภูมิ / ชลบุรี (M7)", en: "Suvarnabhumi / Chon Buri", key: "ชลบุรี" }
        ],
        dist: 18.2, next: "m9_tc_s",
        toll: { plazaTh: "ด่านทับช้าง (M-Flow)", plazaEn: "Thap Chang M-Flow", fares: [30, 50, 70], whyTh: "มอเตอร์เวย์ 9 วงแหวนตะวันออก ช่วงใต้" }
      }
    },
    cr_ct_s: {
      id: "cr_ct_s", r: "cr", lat: 13.8548, lon: 100.6425, hdg: 205,
      nearTh: "จตุโชติ → รามอินทรา (ขาเข้า)", nearEn: "Chatuchot Southbound", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางออก ฉ.5", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ถนนรามอินทรา", en: "Ram Inthra Rd.", key: "รามอินทรา" },
          { th: "ถนนประเสริฐมนูกิจ", en: "Prasert-Manukitch Rd.", key: "เกษตร" }
        ],
        dist: 1.4,
        exit: { roadTh: "ถนนรามอินทรา / เลียบด่วน", roadEn: "Ram Inthra / Pradit Manutham", dirTh: "ไปหลักสี่ / เกษตร-นวมินทร์", dirEn: "Lak Si / Kaset-Nawamin", tipTh: "ลงเลียบด่วนรามอินทราได้สะดวก", pt: [100.6350, 13.8410] }
      },
      R: {
        sign: "ex", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ลาดพร้าว / พระราม 9", en: "Lat Phrao / Rama IX", key: "พระราม 9" },
          { th: "อาจณรงค์ / บางนา", en: "At Narong / Bang Na", key: "บางนา" }
        ],
        dist: 11.2, next: "sr_r9_e"
      }
    },

    /* 5. อุดรรัถยา (UD) */
    ud_cw_n: {
      id: "ud_cw_n", r: "ud", lat: 13.9145, lon: 100.5398, hdg: 12,
      nearTh: "เมืองทองธานี", nearEn: "Muang Thong Thani", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออก อ.1", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "อิมแพ็ค เมืองทองธานี", en: "IMPACT Muang Thong Thani", key: "เมืองทองธานี" },
          { th: "ถนนแจ้งวัฒนะ", en: "Chaeng Watthana Rd.", key: "แจ้งวัฒนะ" }
        ],
        dist: 0.7,
        exit: { roadTh: "ถนนป๊อปปูล่า (เมืองทองธานี)", roadEn: "Popular Road (Muang Thong Thani)", dirTh: "อิมแพ็ค อารีน่า / ชาเลนเจอร์", dirEn: "IMPACT Arena / Challenger Hall", tipTh: "ทางลงเข้าศูนย์แสดงสินค้าอิมแพ็คโดยตรง", pt: [100.5480, 13.9130] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ศรีสมาน / บางพูน (รังสิต)", en: "Si Saman / Rangsit", key: "รังสิต" },
          { th: "เชียงราก (ม.ธรรมศาสตร์)", en: "Chiang Rak (Thammasat)", key: "ธรรมศาสตร์" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" }
        ],
        dist: 30.2, next: "m6_bpi_ne",
        toll: { plazaTh: "ด่านบางปะอิน (อุดรรัถยา)", plazaEn: "Bang Pa-in Plaza", fares: [55, 120, 180], whyTh: "ปลายทางอุดรรัถยา เชื่อมต่างระดับบางปะอิน" }
      }
    },

    /* 6. บูรพาวิถี (BU) */
    bu_bn_e: {
      id: "bu_bn_e", r: "bu", lat: 13.6535, lon: 100.6590, hdg: 112,
      nearTh: "บางนา กม.6 / บางแก้ว", nearEn: "Bang Na Km.6 / Bang Kaeo", dirTh: "มุ่งหน้าทิศตะวันออกเฉียงใต้", dirEn: "heading southeast",
      L: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "สุวรรณภูมิ", en: "Suvarnabhumi Airport", key: "สุวรรณภูมิ" },
          { th: "บางพลี / บางบ่อ", en: "Bang Phli / Bang Bo", key: "บางพลี" },
          { th: "ชลบุรี", en: "Chon Buri", key: "ชลบุรี" }
        ],
        dist: 6.4, next: "bu_svb_e",
        toll: { plazaTh: "ด่านบางนา กม.6 (รับบัตร)", plazaEn: "Bang Na Km.6 (Ticket)", fares: [0, 0, 0], whyTh: "รับบัตรผ่านทางที่ด่าน กม.6 แล้วชำระตามระยะทางเมื่อลง" }
      },
      R: {
        sign: "mw", ex: "ทางลงบางแก้ว", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "กาญจนาภิเษก (พระราม 2)", en: "Kanchanaphisek (Rama II)", key: "พระราม 2" },
          { th: "บางปะอิน (M9)", en: "Bang Pa-in (M9)", key: "บางปะอิน" },
          { th: "เมกาบางนา", en: "Mega Bangna", key: "บางนา" }
        ],
        dist: 3.1, next: "ks_bk_w"
      }
    },
    bu_svb_e: {
      id: "bu_svb_e", r: "bu", lat: 13.6335, lon: 100.7155, hdg: 112,
      nearTh: "ทางลงสุวรรณภูมิ (กิ่งแก้ว/บางพลี)", nearEn: "Suvarnabhumi / Bang Phli", dirTh: "มุ่งหน้าทิศตะวันออกเฉียงใต้", dirEn: "heading southeast",
      L: {
        sign: "mw", ex: "ทางออก บ.2", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ท่าอากาศยานสุวรรณภูมิ", en: "Suvarnabhumi Airport", key: "สุวรรณภูมิ" },
          { th: "ถนนกิ่งแก้ว / บางพลี", en: "King Kaeo / Bang Phli", key: "กิ่งแก้ว" }
        ],
        dist: 1.1,
        toll: { plazaTh: "ด่านบางพลี 2", plazaEn: "Bang Phli 2 Plaza", fares: [35, 70, 100], whyTh: "ชำระค่าผ่านทางบูรพาวิถีตามระยะทาง (บางนา–บางพลี)" },
        exit: { roadTh: "ถนนเทพรัตน / กิ่งแก้ว / สุวรรณภูมิ 3", roadEn: "Debaratna / King Kaeo / Suvarnabhumi", dirTh: "เข้าท่าอากาศยานสุวรรณภูมิฝั่งใต้", dirEn: "Suvarnabhumi Airport South Access", tipTh: "ชิดซ้ายลงบางพลี 2 เพื่อเลี้ยวเข้าสุวรรณภูมิ", pt: [100.7280, 13.6345] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางบ่อ / บางปะกง", en: "Bang Bo / Bang Pakong", key: "บางปะกง" },
          { th: "ชลบุรี", en: "Chon Buri", key: "ชลบุรี" }
        ],
        dist: 38.5,
        toll: { plazaTh: "ด่านชลบุรี (ปลายทางบูรพาวิถี)", plazaEn: "Chon Buri Plaza", fares: [70, 145, 220], whyTh: "ชำระค่าผ่านทางบูรพาวิถีตลอดสายถึงชลบุรี (รถ 4 ล้อ ฿70)" },
        exit: { roadTh: "ถนนสุขุมวิท / เลี่ยงเมืองชลบุรี", roadEn: "Sukhumvit / Chon Buri Bypass", dirTh: "เมืองชลบุรี / อมตะนคร / บางแสน", dirEn: "Chon Buri / Amata / Bang Saen", tipTh: "สิ้นสุดทางยกระดับบูรพาวิถีที่ อ.เมืองชลบุรี", pt: [100.9920, 13.3980] }
      }
    },
    bu_bp_w: {
      id: "bu_bp_w", r: "bu", lat: 13.6580, lon: 100.6480, hdg: 292,
      nearTh: "บางแก้ว → บางนา (ขาเข้า)", nearEn: "Bang Kaeo → Bang Na Inbound", dirTh: "มุ่งหน้าทิศตะวันตกเฉียงเหนือ", dirEn: "heading northwest",
      L: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางนา / ท่าเรือ", en: "Bang Na / Tha Ruea", key: "บางนา" },
          { th: "ดินแดง / ดาวคะนอง", en: "Din Daeng / Dao Khanong", key: "ดินแดง" }
        ],
        dist: 4.5, next: "cm_bn_n",
        toll: { plazaTh: "ด่านบางนา กม.6 (ขาเข้า)", plazaEn: "Bang Na Km.6 Inbound", fares: [20, 40, 60], whyTh: "ชำระค่าผ่านทางบูรพาวิถีช่วงบางพลี–บางนา" }
      },
      R: {
        sign: "ex", ex: "ทางเชื่อม S1", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "รามอินทรา", en: "Ram Inthra", key: "รามอินทรา" },
          { th: "พระราม 9", en: "Rama IX Rd.", key: "พระราม 9" },
          { th: "อาจณรงค์", en: "At Narong", key: "อาจณรงค์" }
        ],
        dist: 5.2, next: "s1_bn_n",
        toll: { plazaTh: "ด่านบางนา กม.6 + S1", plazaEn: "Bang Na Km.6 + S1", fares: [65, 105, 150], whyTh: "รวมค่าบูรพาวิถี (฿20) + ฉลองรัช/S1 (฿45)" }
      }
    },

    /* 7. กาญจนาภิเษก (KS) & พระราม 3–ดาวคะนอง (R3) */
    ks_bk_w: {
      id: "ks_bk_w", r: "ks", lat: 13.6425, lon: 100.6840, hdg: 262,
      nearTh: "ต่างระดับวัดสลุด / บางแก้ว", nearEn: "Wat Salut / Bang Kaeo", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ศรีนครินทร์ / เทพารักษ์", en: "Srinagarindra / Thepharak", key: "ศรีนครินทร์" },
          { th: "สะพานภูมิพล / พระประแดง", en: "Bhumibol Bridge / Phra Pradaeng", key: "พระประแดง" },
          { th: "พระราม 2 / บางขุนเทียน", en: "Rama II / Bang Khun Thian", key: "พระราม 2" }
        ],
        dist: 13.5, next: "ks_bh_w"
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "สุวรรณภูมิ / ชลบุรี (M7)", en: "Suvarnabhumi / Chon Buri", key: "ชลบุรี" },
          { th: "บางปะอิน (M9)", en: "Bang Pa-in (M9)", key: "บางปะอิน" }
        ],
        dist: 10.2, next: "m9_tc_n"
      }
    },
    ks_bh_w: {
      id: "ks_bh_w", r: "ks", lat: 13.6330, lon: 100.5610, hdg: 268,
      nearTh: "ต่างระดับสะพานภูมิพล (ปู่เจ้าฯ)", nearEn: "Bhumibol Bridge Junction", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "สุขสวัสดิ์", en: "Suk Sawat", key: "สุขสวัสดิ์" },
          { th: "พระราม 2 / สมุทรสาคร", en: "Rama II / Samut Sakhon", key: "พระราม 2" },
          { th: "บางแค (M9)", en: "Bang Khae (M9)", key: "บางแค" }
        ],
        dist: 15.8, next: "m82_bkt_w",
        toll: { plazaTh: "ด่านบางขุนเทียน", plazaEn: "Bang Khun Thian Plaza", fares: [40, 65, 90], whyTh: "ชำระค่าผ่านทางกาญจนาภิเษกตลอดสายบางพลี–สุขสวัสดิ์" }
      },
      R: {
        sign: "mw", ex: "ทางออก ก.4", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "สะพานภูมิพล 1–2", en: "Bhumibol Bridges 1–2", key: "สะพานภูมิพล" },
          { th: "ถนนพระราม 3 / ปู่เจ้าฯ", en: "Rama III / Pu Chao", key: "พระราม 3" }
        ],
        dist: 1.4,
        toll: { plazaTh: "ด่านปู่เจ้าสมิงพราย", plazaEn: "Pu Chao Plaza", fares: [25, 45, 65], whyTh: "ค่าผ่านทางช่วงบางแก้ว–ปู่เจ้าฯ" },
        exit: { roadTh: "ถนนวงแหวนอุตสาหกรรม / สะพานภูมิพล", roadEn: "Industrial Ring / Bhumibol Bridge", dirTh: "ข้ามสู่ถนนพระราม 3 / สุขสวัสดิ์", dirEn: "Rama III / Suk Sawat", tipTh: "สะพานภูมิพล 1–2 ข้ามฟรี เข้าโซนพระราม 3 ได้เร็วมาก", pt: [100.5415, 13.6580] }
      }
    },
    r3_bk_w: {
      id: "r3_bk_w", r: "r3", lat: 13.6812, lon: 100.5162, hdg: 245,
      nearTh: "สะพานทศมราชัน / สะพานพระราม 9", nearEn: "Thotsamarachan / Rama IX Bridge", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "mw", ex: "ทางออกสุขสวัสดิ์", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ถนนสุขสวัสดิ์", en: "Suk Sawat Rd.", key: "สุขสวัสดิ์" },
          { th: "ราษฎร์บูรณะ", en: "Rat Burana", key: "ราษฎร์บูรณะ" }
        ],
        dist: 1.1,
        exit: { roadTh: "ถนนสุขสวัสดิ์", roadEn: "Suk Sawat Road", dirTh: "พระประแดง / บางปะกอก", dirEn: "Phra Pradaeng / Bang Pakok", tipTh: "ลงสุขสวัสดิ์ฝั่งธนบุรีทันทีหลังข้ามแม่น้ำเจ้าพระยา", pt: [100.5060, 13.6765] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ดาวคะนอง", en: "Dao Khanong", key: "ดาวคะนอง" },
          { th: "ถนนพระราม 2 / สมุทรสาคร", en: "Rama II / Samut Sakhon", key: "พระราม 2" },
          { th: "วงแหวนรอบนอกตะวันตก (M9)", en: "Outer Ring Road West", key: "กาญจนาภิเษก" }
        ],
        dist: 5.1,
        exit: { roadTh: "ถนนพระราม 2 (แยกดาวคะนอง)", roadEn: "Rama II Road (Dao Khanong)", dirTh: "มุ่งหน้าสมุทรสาคร / มหาชัย / M82", dirEn: "Samut Sakhon / Mahachai / M82", tipTh: "เชื่อมต่อถนนพระราม 2 มุ่งหน้าลงภาคใต้", pt: [100.4685, 13.6795] }
      }
    },

    /* 8. ดอนเมืองโทลล์เวย์ (DM) */
    dm_dd_n: {
      id: "dm_dd_n", r: "dm", lat: 13.8020, lon: 100.5592, hdg: 12,
      nearTh: "สุทธิสาร → ลาดพร้าว", nearEn: "Sutthisan → Lat Phrao", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออกลาดพร้าว", conf: "o",
        w: [
          { th: "รัชดาภิเษก", en: "Ratchadaphisek", key: "รัชดาภิเษก" },
          { th: "สะพานพระราม 7 / ลาดพร้าว", en: "Rama VII Bridge / Lat Phrao", key: "ลาดพร้าว" }
        ],
        dist: 0.55,
        exit: { roadTh: "ถนนวิภาวดีรังสิต / ห้าแยกลาดพร้าว", roadEn: "Vibhavadi Rangsit / Lat Phrao", dirTh: "เซ็นทรัล ลาดพร้าว / รัชโยธิน", dirEn: "Central Ladprao / Ratchayothin", tipTh: "ลงช่วงห้าแยกลาดพร้าว–รัชวิภา", pt: [100.5608, 13.8155] }
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ดอนเมือง", en: "Don Mueang", key: "ดอนเมือง" },
          { th: "หลักสี่ / แจ้งวัฒนะ", en: "Lak Si / Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "รังสิต", en: "Rangsit", key: "รังสิต" }
        ],
        dist: 3.4, next: "dm_lp_n"
      }
    },
    dm_lp_n: {
      id: "dm_lp_n", r: "dm", lat: 13.8540, lon: 100.5762, hdg: 22,
      nearTh: "บางเขน / งามวงศ์วาน", nearEn: "Bang Khen / Ngam Wong Wan", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออกบางเขน", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "งามวงศ์วาน", en: "Ngam Wong Wan", key: "งามวงศ์วาน" },
          { th: "ม.เกษตรศาสตร์ / บางเขน", en: "Kasetsart Univ. / Bang Khen", key: "เกษตร" }
        ],
        dist: 0.7,
        exit: { roadTh: "ถนนวิภาวดีรังสิต / งามวงศ์วาน", roadEn: "Vibhavadi / Ngam Wong Wan", dirTh: "ม.เกษตรศาสตร์ / แยกบางเขน", dirEn: "Kasetsart University / Bang Khen", tipTh: "ชิดซ้ายลงก่อนแยกหลักสี่", pt: [100.5750, 13.8525] }
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "หลักสี่ / แจ้งวัฒนะ", en: "Lak Si / Chaeng Watthana", key: "แจ้งวัฒนะ" },
          { th: "ท่าอากาศยานดอนเมือง", en: "Don Mueang Airport", key: "ดอนเมือง" },
          { th: "รังสิต", en: "Rangsit", key: "รังสิต" }
        ],
        dist: 6.8, next: "dm_ap_n"
      }
    },
    dm_ap_n: {
      id: "dm_ap_n", r: "dm", lat: 13.9145, lon: 100.6012, hdg: 22,
      nearTh: "ท่าอากาศยานดอนเมือง", nearEn: "Don Mueang Airport", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออกสนามบิน", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ท่าอากาศยานดอนเมือง (อาคาร 1–2)", en: "Don Mueang Airport (T1–T2)", key: "ดอนเมือง" }
        ],
        dist: 0.45,
        exit: { roadTh: "ทางเข้าอาคารผู้โดยสาร สนามบินดอนเมือง", roadEn: "Don Mueang Airport Terminal Ramp", dirTh: "อาคารผู้โดยสารระหว่างประเทศและในประเทศ", dirEn: "International & Domestic Terminals", tipTh: "ชิดซ้ายเข้าทางยกระดับส่งผู้โดยสารชั้น 3 โดยตรง ไม่ต้องจ่ายด่านอนุสรณ์สถาน", pt: [100.6042, 13.9165] }
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "อนุสรณ์สถาน / รังสิต", en: "Anuson Sathan / Rangsit", key: "รังสิต" },
          { th: "บางปะอิน / สระบุรี", en: "Bang Pa-in / Saraburi", key: "บางปะอิน" }
        ],
        dist: 8.4,
        toll: { plazaTh: "ด่านอนุสรณ์สถาน (โทลล์เวย์ ช่วง 2)", plazaEn: "Anuson Sathan (DMT Sec 2)", fares: [40, 50, 50], whyTh: "ค่าผ่านทางช่วงที่ 2 ดอนเมือง–อนุสรณ์สถาน/รังสิต" },
        exit: { roadTh: "ถนนพหลโยธิน (รังสิต)", roadEn: "Phahon Yothin Rd. (Rangsit)", dirTh: "ฟิวเจอร์พาร์ค รังสิต / นวนคร / วังน้อย", dirEn: "Future Park Rangsit / Bang Pa-in", tipTh: "ลงเชื่อมถนนพหลโยธินหน้าฟิวเจอร์พาร์ค รังสิต", pt: [100.6185, 13.9890] }
      }
    },
    dm_ap_s: {
      id: "dm_ap_s", r: "dm", lat: 13.8840, lon: 100.5880, hdg: 202,
      nearTh: "หลักสี่ → ลาดพร้าว (ขาเข้า)", nearEn: "Lak Si Southbound", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางออกแจ้งวัฒนะ", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "แจ้งวัฒนะ / ศูนย์ราชการฯ", en: "Chaeng Watthana / Gov Complex", key: "แจ้งวัฒนะ" },
          { th: "หลักสี่", en: "Lak Si", key: "หลักสี่" }
        ],
        dist: 0.7,
        exit: { roadTh: "ถนนแจ้งวัฒนะ / หลักสี่", roadEn: "Chaeng Watthana / Lak Si", dirTh: "ศูนย์ราชการเฉลิมพระเกียรติ / รามอินทรา", dirEn: "Government Complex / Ram Inthra", tipTh: "ลงแยกหลักสี่มุ่งหน้าศูนย์ราชการแจ้งวัฒนะ", pt: [100.5835, 13.8855] }
      },
      R: {
        sign: "ex", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ดินแดง", en: "Din Daeng", key: "ดินแดง" },
          { th: "บางนา / ดาวคะนอง", en: "Bang Na / Dao Khanong", key: "บางนา", badge: "inB" }
        ],
        dist: 13.6, next: "cm_dd_s",
        toll: { plazaTh: "ด่านดินแดง (กทพ.)", plazaEn: "Din Daeng (EXAT)", fares: [50, 75, 110], whyTh: "หากต่อเข้าทางพิเศษเฉลิมมหานครที่ดินแดง" }
      }
    },

    /* 9. มอเตอร์เวย์ 7 (M7) & วงแหวน M9 */
    m7_sr_e: {
      id: "m7_sr_e", r: "m7", lat: 13.7392, lon: 100.6462, hdg: 96,
      nearTh: "ต่างระดับศรีนครินทร์ (ต้นทาง M7)", nearEn: "Srinagarindra (M7 Start)", dirTh: "มุ่งหน้าทิศตะวันออก", dirEn: "heading east",
      L: {
        sign: "mw", ex: "ทางออกศรีนครินทร์", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "ถนนศรีนครินทร์ (บางกะปิ/พัฒนาการ)", en: "Srinagarindra Rd.", key: "ศรีนครินทร์" }
        ],
        dist: 0.6,
        exit: { roadTh: "ถนนศรีนครินทร์", roadEn: "Srinagarindra Road", dirTh: "หัวหมาก / บางกะปิ / พัฒนาการ", dirEn: "Hua Mak / Bang Kapi / Phatthanakan", tipTh: "ทางลงสู่ถนนศรีนครินทร์ก่อนเข้ามอเตอร์เวย์ 7", pt: [100.6440, 13.7415] }
      },
      R: {
        sign: "mw", conf: "v", date: "ก.ย. 2569",
        w: [
          { th: "สุวรรณภูมิ", en: "Suvarnabhumi", key: "สุวรรณภูมิ" },
          { th: "ชลบุรี / พัทยา (M7)", en: "Chon Buri / Pattaya (M7)", key: "ชลบุรี" },
          { th: "บางนา / บางปะอิน (M9)", en: "Bang Na / Bang Pa-in (M9)", key: "บางนา" }
        ],
        dist: 6.1, next: "m7_tc_e"
      }
    },
    m7_tc_e: {
      id: "m7_tc_e", r: "m7", lat: 13.7340, lon: 100.7015, hdg: 94,
      nearTh: "ต่างระดับทับช้าง (M7 × M9)", nearEn: "Thap Chang Junction", dirTh: "มุ่งหน้าทิศตะวันออก", dirEn: "heading east",
      L: {
        sign: "mw", ex: "ทางแยก M9", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางปะอิน (M9 เหนือ)", en: "Bang Pa-in (M9 North)", key: "บางปะอิน" },
          { th: "บางนา (M9 ใต้)", en: "Bang Na (M9 South)", key: "บางนา" }
        ],
        dist: 1.5, next: "m9_tc_n"
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ท่าอากาศยานสุวรรณภูมิ", en: "Suvarnabhumi Airport", key: "สุวรรณภูมิ" },
          { th: "ลาดกระบัง", en: "Lat Krabang", key: "ลาดกระบัง" },
          { th: "ชลบุรี / พัทยา", en: "Chon Buri / Pattaya", key: "ชลบุรี" }
        ],
        dist: 5.5, next: "m7_svb_e"
      }
    },
    m7_svb_e: {
      id: "m7_svb_e", r: "m7", lat: 13.7305, lon: 100.7520, hdg: 95,
      nearTh: "ทางแยกท่าอากาศยานสุวรรณภูมิ", nearEn: "Suvarnabhumi Airport Interchange", dirTh: "มุ่งหน้าทิศตะวันออก", dirEn: "heading east",
      L: {
        sign: "mw", ex: "ทางออก 7-02", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ท่าอากาศยานสุวรรณภูมิ", en: "Suvarnabhumi Airport", key: "สุวรรณภูมิ" },
          { th: "ถนนร่มเกล้า", en: "Rom Klao Rd.", key: "ร่มเกล้า" }
        ],
        dist: 2.2,
        exit: { roadTh: "ถนนสุวรรณภูมิ 1 (เข้าสนามบิน)", roadEn: "Suvarnabhumi 1 Road", dirTh: "อาคารผู้โดยสารท่าอากาศยานสุวรรณภูมิ", dirEn: "Suvarnabhumi Airport Terminal", tipTh: "ช่วงศรีนครินทร์–สุวรรณภูมิ วิ่งฟรีไม่ต้องเสียค่าผ่านทางด่านลาดกระบัง", pt: [100.7501, 13.6900] }
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ลาดกระบัง", en: "Lat Krabang", key: "ลาดกระบัง" },
          { th: "ชลบุรี", en: "Chon Buri", key: "ชลบุรี" },
          { th: "พัทยา / มาบตาพุด", en: "Pattaya / Map Ta Phut", key: "พัทยา" }
        ],
        dist: 58.0,
        toll: { plazaTh: "ด่านลาดกระบัง → ชลบุรี (M7)", plazaEn: "Lat Krabang → Chon Buri (M7)", fares: [60, 100, 140], whyTh: "ระบบปิดคิดตามระยะทาง (กรุงเทพฯ–ชลบุรี ฿60 · ถึงพัทยา ฿105)" },
        exit: { roadTh: "มอเตอร์เวย์ 7 (ชลบุรี–พัทยา–มาบตาพุด)", roadEn: "Motorway 7 Corridor", dirTh: "บางแสน / ศรีราชา / พัทยา / อู่ตะเภา", dirEn: "Bang Saen / Si Racha / Pattaya / U-Tapao", tipTh: "รองรับ M-Flow (ไร้ไม้กั้น), M-Pass, Easy Pass และเงินสด", pt: [101.0320, 13.3480] }
      }
    },
    m9_tc_n: {
      id: "m9_tc_n", r: "m9", lat: 13.7510, lon: 100.6995, hdg: 355,
      nearTh: "ด่านทับช้าง (M9 ขึ้นเหนือ)", nearEn: "Thap Chang Northbound", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออกรามอินทรา", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "รามอินทรา / เสรีไทย", en: "Ram Inthra / Seri Thai", key: "รามอินทรา" },
          { th: "ฉลองรัช (พระราม 9)", en: "Chalong Rat (Rama IX)", key: "พระราม 9", badge: "inB" }
        ],
        dist: 8.8, next: "cr_ct_s",
        toll: { plazaTh: "ด่านทับช้าง (M-Flow)", plazaEn: "Thap Chang M-Flow", fares: [30, 50, 70], whyTh: "M-Flow ไร้ไม้กั้น ชำระออนไลน์/อัตโนมัติ (รถ 4 ล้อ ฿30)" }
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "ลำลูกกา / ธัญบุรี", en: "Lam Luk Ka / Thanyaburi", key: "ลำลูกกา" },
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" },
          { th: "สระบุรี / นครราชสีมา (M6)", en: "Saraburi / Korat (M6)", key: "นครราชสีมา" }
        ],
        dist: 29.5, next: "m9_ty_n",
        toll: { plazaTh: "ด่านทับช้าง (M-Flow)", plazaEn: "Thap Chang M-Flow", fares: [30, 50, 70], whyTh: "M-Flow ช่วงทับช้าง (รถ 4 ล้อ ฿30)" }
      }
    },
    m9_ty_n: {
      id: "m9_ty_n", r: "m9", lat: 14.0180, lon: 100.7085, hdg: 342,
      nearTh: "ด่านธัญบุรี (M9 → บางปะอิน)", nearEn: "Thanyaburi → Bang Pa-in", dirTh: "มุ่งหน้าทิศเหนือ", dirEn: "heading north",
      L: {
        sign: "mw", ex: "ทางออก 9-02", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "รังสิต / นครนายก", en: "Rangsit / Nakhon Nayok", key: "รังสิต" },
          { th: "คลองหลวง", en: "Khlong Luang", key: "คลองหลวง" }
        ],
        dist: 1.0,
        exit: { roadTh: "ถนนรังสิต–นครนายก", roadEn: "Rangsit–Nakhon Nayok Road", dirTh: "ฟิวเจอร์พาร์ค รังสิต / องครักษ์", dirEn: "Future Park Rangsit / Ongkharak", tipTh: "ออกก่อนด่านธัญบุรีไปรังสิตหรือนครนายก", pt: [100.7040, 14.0160] }
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "บางปะอิน", en: "Bang Pa-in", key: "บางปะอิน" },
          { th: "อยุธยา / สระบุรี", en: "Ayutthaya / Saraburi", key: "สระบุรี" },
          { th: "นครราชสีมา (M6)", en: "Nakhon Ratchasima (M6)", key: "นครราชสีมา" }
        ],
        dist: 22.0, next: "m6_bpi_ne",
        toll: { plazaTh: "ด่านธัญบุรี (M-Flow)", plazaEn: "Thanyaburi M-Flow", fares: [30, 50, 70], whyTh: "M-Flow ด่านธัญบุรี (รถ 4 ล้อ ฿30)" }
      }
    },
    m9_tc_s: {
      id: "m9_tc_s", r: "m9", lat: 13.7320, lon: 100.7018, hdg: 185,
      nearTh: "ทับช้าง → อ่อนนุช → บางแก้ว", nearEn: "Thap Chang Southbound", dirTh: "มุ่งหน้าทิศใต้", dirEn: "heading south",
      L: {
        sign: "mw", ex: "ทางแยก M7", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "สุวรรณภูมิ", en: "Suvarnabhumi", key: "สุวรรณภูมิ" },
          { th: "ชลบุรี / พัทยา (M7)", en: "Chon Buri / Pattaya (M7)", key: "ชลบุรี" }
        ],
        dist: 5.2, next: "m7_svb_e"
      },
      R: {
        sign: "mw", conf: "v", date: "ต.ค. 2569",
        w: [
          { th: "อ่อนนุช / กิ่งแก้ว", en: "On Nut / King Kaeo", key: "อ่อนนุช" },
          { th: "บางนา", en: "Bang Na", key: "บางนา" },
          { th: "พระราม 2 / สุขสวัสดิ์", en: "Rama II / Suk Sawat", key: "พระราม 2" }
        ],
        dist: 10.1, next: "ks_bk_w"
      }
    },

    /* 10. มอเตอร์เวย์ 81, 82, 6 */
    m81_by_w: {
      id: "m81_by_w", r: "m81", lat: 13.8790, lon: 100.4095, hdg: 264,
      nearTh: "ต่างระดับบางใหญ่ (ต้นทาง M81)", nearEn: "Bang Yai (M81 Start)", dirTh: "มุ่งหน้าทิศตะวันตก", dirEn: "heading west",
      L: {
        sign: "mw", ex: "ทางออก 81-02", conf: "v", date: "พ.ย. 2569",
        w: [
          { th: "นครชัยศรี / นครปฐม", en: "Nakhon Chai Si / Nakhon Pathom", key: "นครปฐม" },
          { th: "ถนนเพชรเกษม", en: "Phet Kasem Rd.", key: "เพชรเกษม" }
        ],
        dist: 34.0,
        toll: { plazaTh: "ด่านบางใหญ่ → นครปฐม (M81)", plazaEn: "Bang Yai → Nakhon Pathom", fares: [60, 95, 135], whyTh: "มอเตอร์เวย์ 81 คิดตามระยะทาง" },
        exit: { roadTh: "ถนนเพชรเกษม (นครปฐม)", roadEn: "Phet Kasem Road (Nakhon Pathom)", dirTh: "องค์พระปฐมเจดีย์ / ราชบุรี", dirEn: "Phra Pathom Chedi / Ratchaburi", tipTh: "ประหยัดเวลากว่าถนนบรมราชชนนี–เพชรเกษมราว 30–40 นาที", pt: [100.1200, 13.8350] }
      },
      R: {
        sign: "mw", conf: "v", date: "พ.ย. 2569",
        w: [
          { th: "ท่ามะกา / ท่าม่วง", en: "Tha Maka / Tha Muang", key: "ท่ามะกา" },
          { th: "กาญจนบุรี", en: "Kanchanaburi", key: "กาญจนบุรี" }
        ],
        dist: 96.0,
        toll: { plazaTh: "ด่านบางใหญ่ → กาญจนบุรี (M81)", plazaEn: "Bang Yai → Kanchanaburi", fares: [150, 240, 350], whyTh: "มอเตอร์เวย์ 81 ตลอดสายบางใหญ่–กาญจนบุรี (96 กม.)" },
        exit: { roadTh: "ทางหลวง 324 (กาญจนบุรี)", roadEn: "Highway 324 (Kanchanaburi)", dirTh: "ตัวเมืองกาญจนบุรี / สะพานข้ามแม่น้ำแคว", dirEn: "Kanchanaburi Town / River Kwai", tipTh: "วิ่งตรงจากบางใหญ่ถึงกาญจนบุรีได้ใน ~1 ชั่วโมง", pt: [99.6050, 14.0150] }
      }
    },
    m82_bkt_w: {
      id: "m82_bkt_w", r: "m82", lat: 13.6380, lon: 100.4110, hdg: 235,
      nearTh: "ต่างระดับบางขุนเทียน (ต้นทาง M82)", nearEn: "Bang Khun Thian (M82 Start)", dirTh: "มุ่งหน้าทิศตะวันตกเฉียงใต้", dirEn: "heading southwest",
      L: {
        sign: "mw", conf: "v", date: "พ.ย. 2569",
        w: [
          { th: "เอกชัย / มหาชัย", en: "Ekkachai / Mahachai", key: "มหาชัย" },
          { th: "บ้านแพ้ว / สมุทรสงคราม", en: "Ban Phaeo / Samut Songkhram", key: "บ้านแพ้ว" }
        ],
        dist: 15.2,
        toll: { plazaTh: "ด่านเอกชัย–มหาชัย (M82)", plazaEn: "Mahachai (M82)", fares: [30, 50, 70], whyTh: "ทางยกระดับมอเตอร์เวย์ 82 เหนือถนนพระราม 2 (บางช่วงเปิดทดลองฟรี)" },
        exit: { roadTh: "ถนนพระราม 2 (มหาชัย–บ้านแพ้ว)", roadEn: "Rama II Rd. (Mahachai–Ban Phaeo)", dirTh: "สมุทรสงคราม / เพชรบุรี / หัวหิน", dirEn: "Samut Songkhram / Hua Hin", tipTh: "เลี่ยงรถติดช่วงก่อสร้างพื้นราบพระราม 2", pt: [100.1850, 13.5320] }
      },
      R: {
        sign: "mw", conf: "v", date: "พ.ย. 2569",
        w: [
          { th: "บางแค / ตลิ่งชัน (M9)", en: "Bang Khae / Taling Chan (M9)", key: "ตลิ่งชัน" },
          { th: "บางใหญ่ (M81)", en: "Bang Yai (M81)", key: "บางใหญ่" }
        ],
        dist: 17.5, next: "pr_ch_e"
      }
    },
    m6_bpi_ne: {
      id: "m6_bpi_ne", r: "m6", lat: 14.1875, lon: 100.6055, hdg: 48,
      nearTh: "ต่างระดับบางปะอิน (ต้นทาง M6)", nearEn: "Bang Pa-in (M6 Start)", dirTh: "มุ่งหน้าทิศตะวันออกเฉียงเหนือ", dirEn: "heading northeast",
      L: {
        sign: "mw", ex: "ทล.32 สายเอเชีย", conf: "v", date: "พ.ย. 2569",
        w: [
          { th: "อยุธยา / อ่างทอง", en: "Ayutthaya / Ang Thong", key: "อยุธยา" },
          { th: "นครสวรรค์ / ภาคเหนือ", en: "Nakhon Sawan / North", key: "นครสวรรค์" }
        ],
        dist: 2.0,
        exit: { roadTh: "ถนนสายเอเชีย (ทล.32)", roadEn: "Asian Highway 32", dirTh: "พระนครศรีอยุธยา / ภาคเหนือ", dirEn: "Ayutthaya / Northern Thailand", tipTh: "เส้นทางหลักขึ้นภาคเหนือผ่านอยุธยา", pt: [100.5900, 14.2150] }
      },
      R: {
        sign: "mw", conf: "v", date: "พ.ย. 2569",
        w: [
          { th: "วังน้อย / สระบุรี", en: "Wang Noi / Saraburi", key: "สระบุรี" },
          { th: "ปากช่อง (เขาใหญ่)", en: "Pak Chong (Khao Yai)", key: "ปากช่อง" },
          { th: "นครราชสีมา (M6)", en: "Nakhon Ratchasima (M6)", key: "นครราชสีมา" }
        ],
        dist: 196.0,
        toll: { plazaTh: "มอเตอร์เวย์ 6 (บางปะอิน–นครราชสีมา)", plazaEn: "Motorway 6 Corridor", fares: [0, 0, 0], whyTh: "ช่วงทดลองเปิดให้บริการบางตอน (ปากช่อง–โคราช) ฟรีค่าผ่านทาง" },
        exit: { roadTh: "ถนนเลี่ยงเมืองนครราชสีมา / มิตรภาพ", roadEn: "Nakhon Ratchasima Bypass", dirTh: "ขอนแก่น / อุดรธานี / ภาคอีสาน", dirEn: "Khon Kaen / Udon Thani / Isan", tipTh: "ช่วยย่นระยะเวลาเดินทางสู่ประตูอีสานช่วงเทศกาลได้มาก", pt: [101.9650, 14.9550] }
      }
    }
  };

  /* ── ปลายทางยอดนิยมที่พบบ่อยบนป้ายเหนือศีรษะ ── */
  var POPULAR_DESTS = [
    { key: "บางนา", th: "บางนา", en: "Bang Na" },
    { key: "ชลบุรี", th: "ชลบุรี", en: "Chon Buri" },
    { key: "ดาวคะนอง", th: "ดาวคะนอง", en: "Dao Khanong" },
    { key: "แจ้งวัฒนะ", th: "แจ้งวัฒนะ", en: "Chaeng Watthana" },
    { key: "พระราม 9", th: "พระราม 9", en: "Rama IX Rd." },
    { key: "ดินแดง", th: "ดินแดง", en: "Din Daeng" },
    { key: "บางปะอิน", th: "บางปะอิน", en: "Bang Pa-in" },
    { key: "รามอินทรา", th: "รามอินทรา", en: "Ram Inthra" },
    { key: "สุวรรณภูมิ", th: "สุวรรณภูมิ", en: "Suvarnabhumi" },
    { key: "ดอนเมือง", th: "ดอนเมือง", en: "Don Mueang" }
  ];

  /* ── 44 แลนด์มาร์กและสถานที่สำคัญในกรุงเทพฯ และปริมณฑล ── */
  var LANDMARKS = [
    { id: "lm_bitec", th: "ไบเทค บางนา", en: "BITEC Bang Na", catTh: "ศูนย์ประชุมและนิทรรศการ", catEn: "Exhibition Center", lat: 13.6692, lon: 100.6100 },
    { id: "lm_svb", th: "ท่าอากาศยานสุวรรณภูมิ", en: "Suvarnabhumi Airport (BKK)", catTh: "ท่าอากาศยานนานาชาติ", catEn: "International Airport", lat: 13.6900, lon: 100.7501 },
    { id: "lm_dmk", th: "ท่าอากาศยานดอนเมือง", en: "Don Mueang Airport (DMK)", catTh: "ท่าอากาศยานนานาชาติ", catEn: "International Airport", lat: 13.9126, lon: 100.6067 },
    { id: "lm_impact", th: "อิมแพ็ค เมืองทองธานี", en: "IMPACT Muang Thong Thani", catTh: "ศูนย์ประชุมและคอนเสิร์ต", catEn: "Exhibition & Arena", lat: 13.9119, lon: 100.5480 },
    { id: "lm_kth", th: "สถานีกลางกรุงเทพอภิวัฒน์", en: "Krung Thep Aphiwat Central Terminal", catTh: "ศูนย์กลางระบบราง", catEn: "Rail Hub", lat: 13.8037, lon: 100.5404 },
    { id: "lm_vm", th: "อนุสาวรีย์ชัยสมรภูมิ", en: "Victory Monument", catTh: "จุดต่อรถและแลนด์มาร์ก", catEn: "Landmark & Transit Hub", lat: 13.7649, lon: 100.5383 },
    { id: "lm_siam", th: "สยามพารากอน", en: "Siam Paragon", catTh: "ศูนย์การค้า", catEn: "Shopping Center", lat: 13.7466, lon: 100.5347 },
    { id: "lm_ctw", th: "เซ็นทรัลเวิลด์", en: "centralwOrld", catTh: "ศูนย์การค้า", catEn: "Shopping Center", lat: 13.7466, lon: 100.5393 },
    { id: "lm_icon", th: "ไอคอนสยาม", en: "ICONSIAM", catTh: "ศูนย์การค้าริมน้ำ", catEn: "Riverside Landmark", lat: 13.7267, lon: 100.5103 },
    { id: "lm_onebkk", th: "วัน แบงค็อก", en: "One Bangkok", catTh: "โครงการมิกซ์ยูส", catEn: "Mixed-Use District", lat: 13.7276, lon: 100.5468 },
    { id: "lm_mega", th: "เมกาบางนา", en: "Mega Bangna", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.6461, lon: 100.6805 },
    { id: "lm_future", th: "ฟิวเจอร์พาร์ค รังสิต", en: "Future Park Rangsit", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.9892, lon: 100.6177 },
    { id: "lm_jj", th: "ตลาดนัดจตุจักร", en: "Chatuchak Weekend Market", catTh: "ตลาดและสวนสาธารณะ", catEn: "Market & Park", lat: 13.7999, lon: 100.5509 },
    { id: "lm_parl", th: "สัปปายะสภาสถาน (รัฐสภา)", en: "Parliament of Thailand", catTh: "สถานที่ราชการ", catEn: "Government Building", lat: 13.7978, lon: 100.5177 },
    { id: "lm_govh", th: "ทำเนียบรัฐบาล", en: "Government House", catTh: "สถานที่ราชการ", catEn: "Government Building", lat: 13.7629, lon: 100.5121 },
    { id: "lm_govc", th: "ศูนย์ราชการเฉลิมพระเกียรติ แจ้งวัฒนะ", en: "Government Complex Chaeng Watthana", catTh: "ศูนย์ราชการ", catEn: "Government Complex", lat: 13.8825, lon: 100.5653 },
    { id: "lm_grand", th: "พระบรมมหาราชวัง / วัดพระแก้ว", en: "The Grand Palace", catTh: "สถานที่สำคัญทางประวัติศาสตร์", catEn: "Historic Landmark", lat: 13.7500, lon: 100.4913 },
    { id: "lm_arun", th: "วัดอรุณราชวราราม", en: "Wat Arun", catTh: "วัดและสถานที่ท่องเที่ยว", catEn: "Historic Temple", lat: 13.7437, lon: 100.4889 },
    { id: "lm_siriraj", th: "โรงพยาบาลศิริราช", en: "Siriraj Hospital", catTh: "โรงพยาบาล", catEn: "Hospital", lat: 13.7580, lon: 100.4858 },
    { id: "lm_chula", th: "จุฬาลงกรณ์มหาวิทยาลัย", en: "Chulalongkorn University", catTh: "มหาวิทยาลัย", catEn: "University", lat: 13.7384, lon: 100.5321 },
    { id: "lm_ku", th: "มหาวิทยาลัยเกษตรศาสตร์ (บางเขน)", en: "Kasetsart University", catTh: "มหาวิทยาลัย", catEn: "University", lat: 13.8476, lon: 100.5696 },
    { id: "lm_tu", th: "มหาวิทยาลัยธรรมศาสตร์ ศูนย์รังสิต", en: "Thammasat University Rangsit", catTh: "มหาวิทยาลัย", catEn: "University", lat: 14.0734, lon: 100.6054 },
    { id: "lm_raja", th: "ราชมังคลากีฬาสถาน", en: "Rajamangala National Stadium", catTh: "สนามกีฬาแห่งชาติ", catEn: "National Stadium", lat: 13.7555, lon: 100.6223 },
    { id: "lm_lumpini", th: "สวนลุมพินี", en: "Lumphini Park", catTh: "สวนสาธารณะ", catEn: "Public Park", lat: 13.7314, lon: 100.5414 },
    { id: "lm_qsncc", th: "ศูนย์การประชุมแห่งชาติสิริกิติ์", en: "QSNCC", catTh: "ศูนย์ประชุม", catEn: "Convention Center", lat: 13.7235, lon: 100.5594 },
    { id: "lm_hl", th: "สถานีรถไฟหัวลำโพง", en: "Hua Lamphong Station", catTh: "สถานีรถไฟประวัติศาสตร์", catEn: "Historic Station", lat: 13.7392, lon: 100.5170 },
    { id: "lm_port", th: "ท่าเรือกรุงเทพ (คลองเตย)", en: "Bangkok Port (Khlong Toei)", catTh: "ท่าเรือและโลจิสติกส์", catEn: "Port & Logistics", lat: 13.7045, lon: 100.5762 },
    { id: "lm_westgate", th: "เซ็นทรัล เวสต์เกต (บางใหญ่)", en: "Central WestGate", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.8772, lon: 100.4114 },
    { id: "lm_rama2", th: "เซ็นทรัล พระราม 2", en: "Central Rama 2", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.6634, lon: 100.4384 },
    { id: "lm_ladprao", th: "เซ็นทรัล ลาดพร้าว", en: "Central Ladprao", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.8161, lon: 100.5613 },
    { id: "lm_rama9", th: "เซ็นทรัล พระราม 9", en: "Central Rama 9", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.7580, lon: 100.5659 },
    { id: "lm_bangkapi", th: "เดอะมอลล์ไลฟ์สโตร์ บางกะปิ", en: "The Mall Lifestore Bangkapi", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.7662, lon: 100.6426 },
    { id: "lm_seacon", th: "ซีคอนสแควร์ ศรีนครินทร์", en: "Seacon Square", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.6939, lon: 100.6481 },
    { id: "lm_fashion", th: "แฟชั่นไอส์แลนด์ รามอินทรา", en: "Fashion Island", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.8253, lon: 100.6766 },
    { id: "lm_eastville", th: "เซ็นทรัล อีสต์วิลล์", en: "Central EastVille", catTh: "ศูนย์การค้า", catEn: "Shopping Mall", lat: 13.8041, lon: 100.6137 },
    { id: "lm_em", th: "เอ็มสเฟียร์ / เอ็มควอเทียร์", en: "EM District (Phrom Phong)", catTh: "ย่านการค้า", catEn: "Shopping District", lat: 13.7315, lon: 100.5695 },
    { id: "lm_asiatique", th: "เอเชียทีค เดอะ ริเวอร์ฟร้อนท์", en: "Asiatique The Riverfront", catTh: "แหล่งท่องเที่ยวริมน้ำ", catEn: "Riverside Attraction", lat: 13.7045, lon: 100.5034 },
    { id: "lm_mahanakhon", th: "คิง เพาเวอร์ มหานคร", en: "King Power Mahanakhon", catTh: "อาคารระฟ้า / จุดชมวิว", catEn: "Skyscraper & SkyWalk", lat: 13.7234, lon: 100.5284 },
    { id: "lm_rama8", th: "สะพานพระราม 8", en: "Rama VIII Bridge", catTh: "สะพานสำคัญ", catEn: "Landmark Bridge", lat: 13.7689, lon: 100.4969 },
    { id: "lm_bhumibol", th: "สะพานภูมิพล 1–2", en: "Bhumibol Bridges", catTh: "สะพานวงแหวนอุตสาหกรรม", catEn: "Industrial Ring Bridge", lat: 13.6660, lon: 100.5388 },
    { id: "lm_safari", th: "ซาฟารีเวิลด์", en: "Safari World", catTh: "สวนสัตว์และแหล่งท่องเที่ยว", catEn: "Attraction", lat: 13.8648, lon: 100.7038 },
    { id: "lm_ancient", th: "เมืองโบราณ สมุทรปราการ", en: "The Ancient City", catTh: "พิพิธภัณฑ์กลางแจ้ง", catEn: "Heritage Park", lat: 13.5393, lon: 100.6231 },
    { id: "lm_erawan", th: "พิพิธภัณฑ์ช้างเอราวัณ", en: "Erawan Museum", catTh: "พิพิธภัณฑ์", catEn: "Museum", lat: 13.6287, lon: 100.5889 },
    { id: "lm_kmitl", th: "สถาบันเทคโนโลยีพระจอมเกล้าเจ้าคุณทหารลาดกระบัง", en: "KMITL Lat Krabang", catTh: "มหาวิทยาลัย", catEn: "University", lat: 13.7299, lon: 100.7782 }
  ];

  root.BKK_TOLLWAY_DATA = {
    version: "2026.12",
    checkedDateTh: "20 ธันวาคม 2569",
    checkedDateEn: "20 December 2026",
    roads: ROADS,
    stops: STOPS,
    plazas: PLAZAS,
    entrances: ENTRANCES,
    forks: FORKS,
    popularDests: POPULAR_DESTS,
    landmarks: LANDMARKS
  };
})(window);
