/* ═══════════════════════════════════════════════════════════════════════════
   data-molecules.js — ฐานข้อมูลไวรัส จุลชีพ พันธุกรรม และชีวโมเลกุล 3 มิติจริง
   โครงสร้างระดับอะตอมจาก RCSB Protein Data Bank (CC0 Public Domain)
   ทุก PDB ID ผ่านการตรวจสอบแล้วจาก data.rcsb.org
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

window.MOL_CATEGORIES = [
  { id: 'all',      th: 'ทั้งหมด (20)',           color: '#0F766E' },
  { id: 'virus',    th: 'ไวรัสและเชื้อโรค (9)',   color: '#C23535' },
  { id: 'genetics', th: 'พันธุกรรม & DNA (4)',    color: '#2563EB' },
  { id: 'human',    th: 'โปรตีน & ภูมิคุ้มกัน (5)', color: '#0D9488' },
  { id: 'pharma',   th: 'เภสัชวิทยา & ยา (2)',    color: '#B45309' }
];

window.ATLAS_MOLECULES = [
  /* ══ 1. VIRUSES & PATHOGENS (9) ══════════════════════════════════════ */
  {
    pdb: '6M0J', cat: 'virus', format: 'pdb',
    th: 'โปรตีนหนามโควิด-19 จับตัวรับ ACE2 มนุษย์',
    en: 'SARS-CoV-2 Spike RBD bound to Human ACE2',
    method: 'X-Ray Diffraction', res: '2.45 Å', atoms: 6571,
    organId: 'right_lung', organLabel: 'ปอดและถุงลมปอด',
    defaultStyle: 'hybrid', defaultColor: 'chain',
    summary: 'โครงสร้างผลึกจริงแสดงวินาทีที่ส่วนปลายหนามไวรัสโควิด-19 (Receptor-Binding Domain, สาย E) ล็อกเข้ากับตัวรับเอนไซม์ ACE2 บนผิวเซลล์ทางเดินหายใจมนุษย์ (สาย A) อย่างแม่นยำเหมือนแม่กุญแจกับลูกกุญแจ',
    chains: 'สาย A (สายใหญ่กว่า) = ตัวรับ ACE2 ของเซลล์มนุษย์ · สาย E (สายเล็กกว่าด้านบน) = โปรตีนหนามส่วน RBD ของไวรัส SARS-CoV-2 · ไอออน Zn²⁺ และสายน้ำตาลไกลแคนแสดงเป็นแบบ Stick สีเขียว',
    mechanism: 'เมื่อ RBD จับกับ ACE2 เอนไซม์ TMPRSS2 บนผิวเซลล์มนุษย์จะตัดโปรตีนหนามเพื่อเปิดกลไกหลอมเยื่อหุ้มไวรัสเข้ากับเซลล์ปอด ทำให้ไวรัสฉีดสารพันธุกรรม RNA เข้าไปสั่งให้เซลล์สร้างไวรัสใหม่นับหมื่นตัว',
    clinical: 'วัคซีนโควิด-19 เกือบทุกชนิด (mRNA, Viral Vector, Protein Subunit) ออกแบบให้ภูมิคุ้มกันสร้าง Neutralizing Antibodies มาปิดกั้นบริเวณรอยต่อ RBD–ACE2 นี้โดยตรงเพื่อไม่ให้ไวรัสเข้าเซลล์',
    quiz: {
      q: 'โปรตีนหนามส่วน RBD ของไวรัส SARS-CoV-2 จับกับตัวรับใดบนผิวเซลล์ปอดมนุษย์เพื่อเข้าสู่เซลล์?',
      choices: ['CD4 Receptor', 'ACE2 Receptor (Angiotensin-Converting Enzyme 2)', 'Sialic Acid', 'Insulin Receptor'],
      ans: 1,
      exp: 'SARS-CoV-2 ใช้ส่วน RBD จับกับตัวรับ ACE2 ซึ่งพบมากบนเซลล์ถุงลมปอด Type II, เยื่อบุหลอดเลือด และลำไส้'
    }
  },
  {
    pdb: '6VXX', cat: 'virus', format: 'cif',
    th: 'โปรตีนหนามไตรเมอร์ของโควิด-19 (ทั้งต้น)',
    en: 'SARS-CoV-2 Spike Glycoprotein Trimer (Closed)',
    method: 'Cryo-EM', res: '2.80 Å', atoms: 23694,
    organId: 'right_lung', organLabel: 'ระบบหายใจและปอด',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'โครงสร้าง Cryo-EM ของโปรตีนหนาม SARS-CoV-2 แบบสมบูรณ์ทั้ง 3 หน่วยย่อย (Homotrimer) ที่ยื่นรอบผิวอนุภาคไวรัสจนเห็นคล้ายมงกุฎ (Corona) ภายใต้กล้องจุลทรรศน์อิเล็กตรอน',
    chains: '3 สายโปรตีนเหมือนกัน (Chain A, B, C) พันเกลียวเป็นไตรเมอร์ แบ่งเป็นส่วนหัว S1 (จับตัวรับ) และก้าน S2 (หลอมเยื่อหุ้มเซลล์)',
    mechanism: 'ในสภาวะปิด (Closed state) ส่วน RBD จะพับซ่อนลงเพื่อหลบเลี่ยงแอนติบอดีของมนุษย์ และจะดีดตัวขึ้น (Up conformation) เมื่อเข้าใกล้ตัวรับ ACE2',
    clinical: 'การกลายพันธุ์สะสมบริเวณส่วนยอด S1/RBD ทำให้เกิดสายพันธุ์กลายพันธุ์ (Alpha, Delta, Omicron) ที่จับ ACE2 แน่นขึ้นและหลบภูมิคุ้มกันเดิมได้ดีขึ้น',
    quiz: {
      q: 'ส่วนใดของโปรตีนหนาม SARS-CoV-2 ทำหน้าที่เหมือน "เข็มฉีดหลอมเยื่อหุ้มเซลล์ (Membrane Fusion)"?',
      choices: ['ส่วน S1 (Receptor binding)', 'ส่วน S2 (Fusion stalk)', 'นิวคลีโอแคปซิด N', 'โปรตีนเยื่อหุ้ม M'],
      ans: 1,
      exp: 'S1 ทำหน้าที่จับตัวรับ ACE2 ส่วนก้าน S2 ทำหน้าที่ยืดตัวแทงและหลอมเยื่อหุ้มไวรัสเข้ากับเยื่อหุ้มเซลล์เจ้าบ้าน'
    }
  },
  {
    pdb: '1OAN', cat: 'virus', format: 'pdb',
    th: 'โปรตีนเปลือกไวรัสไข้เลือดออกเดงกี (Dengue-2)',
    en: 'Dengue Virus Type 2 Envelope (E) Protein',
    method: 'X-Ray Diffraction', res: '2.75 Å', atoms: 6296,
    organId: 'liver', organLabel: 'ตับและหลอดเลือดฝอย',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'โปรตีนเปลือก (Envelope glycoprotein) ของไวรัสเดงกีสายพันธุ์ที่ 2 ซึ่งมียุงลายบ้าน (Aedes aegypti) เป็นพาหะ วางตัวเรียงเป็นคู่ไดเมอร์แบนราบคลุมผิวอนุภาคไวรัส',
    chains: 'Homodimer (Chain A & B) แต่ละสายมี 3 โดเมน: Domain I (แกนกลาง), Domain II (ปลาย Fusion loop), Domain III (ส่วนจับตัวรับเซลล์)',
    mechanism: 'เมื่อไวรัสถูกเซลล์ภูมิคุ้มกันกลืนเข้าถุง Endosome สภาวะกรด (pH ต่ำ) จะกระตุ้นให้โปรตีนคู่ไดเมอร์ดีดตัวเปลี่ยนเป็นไตรเมอร์ ยื่น Fusion loop แทงผนังถุงปล่อย RNA ไวรัสเข้าเซลล์',
    clinical: 'การติดเชื้อไข้เลือดออกซ้ำต่างสายพันธุ์ (DENV 1–4) เสี่ยงเกิดภาวะ Antibody-Dependent Enhancement (ADE) ทำให้เกล็ดเลือดต่ำ พลาสมารั่ว และช็อก (Dengue Shock Syndrome)',
    quiz: {
      q: 'ปัจจัยใดภายในถุง Endosome ที่กระตุ้นให้โปรตีนเปลือกไวรัสเดงกีเปลี่ยนรูปจากไดเมอร์เป็นไตรเมอร์เพื่อหลอมเยื่อหุ้ม?',
      choices: ['อุณหภูมิสูงขึ้น', 'สภาวะกรด (pH ต่ำลง)', 'ออกซิเจนสูง', 'ความเข้มข้นกลูโคสสูง'],
      ans: 1,
      exp: 'pH ที่เป็นกรดใน Endosome ทำให้กรดอะมิโน Histidine รับโปรตอนและผลักโครงสร้างไดเมอร์ให้พับใหม่เป็นไตรเมอร์'
    }
  },
  {
    pdb: '5IRE', cat: 'virus', format: 'cif',
    th: 'เปลือกไวรัสซิกา (Zika Virus Cryo-EM)',
    en: 'Zika Virus Envelope & Membrane Assembly',
    method: 'Cryo-EM', res: '3.80 Å', atoms: 11024,
    organId: 'frontal_lobe', organLabel: 'สมองและระบบประสาท',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'โครงสร้างความละเอียดสูงระดับอะตอมจากกล้อง Cryo-EM ของกลุ่มโปรตีนเปลือก E และเมมเบรน M ที่ประกอบกันเป็นเกราะทรงยี่สิบหน้า (Icosahedral shell) ของไวรัสซิกา',
    chains: 'ประกอบด้วยโปรตีน Envelope (E) 3 คู่ และ Membrane (M) ที่ซ้อนเรียงเป็นหน่วยซ้ำ 60 หน่วยรอบอนุภาคไวรัสทั้งหมด 180 โมเลกุล',
    mechanism: 'มีความแตกต่างสำคัญจากไวรัสเดงกีบริเวณห่วงน้ำตาล Asn154 ที่ยื่นออกมา ทำให้ไวรัสซิกามีความทนทานต่ออุณหภูมิสูงกว่าและผ่านรกเข้าไปติดเซลล์ต้นกำเนิดประสาทของทารกในครรภ์ได้',
    clinical: 'การติดเชื้อในหญิงตั้งครรภ์สามารถทำให้ทารกเกิดภาวะศีรษะเล็กแต่กำเนิด (Microcephaly) และในผู้ใหญ่อาจสัมพันธ์กับกลุ่มอาการเส้นประสาทอักเสบ Guillain-Barré syndrome',
    quiz: {
      q: 'ภาวะแทรกซ้อนรุนแรงที่สุดของการติดเชื้อไวรัสซิกาในหญิงตั้งครรภ์ระยะแรกคือข้อใด?',
      choices: ['ภาวะทารกศีรษะเล็กแต่กำเนิด (Microcephaly)', 'โรคกระดูกพรุน', 'นิ่วในถุงน้ำดี', 'ตับแข็งเฉียบพลัน'],
      ans: 0,
      exp: 'ไวรัสซิกาสามารถข้ามรกเข้าไปทำลาย Neural progenitor cells ในสมองทารก ส่งผลให้เกิด Microcephaly'
    }
  },
  {
    pdb: '1RUZ', cat: 'virus', format: 'pdb',
    th: 'โปรตีนฮีแมกกลูตินิน ไข้หวัดใหญ่ H1N1 (1918)',
    en: '1918 H1N1 Influenza A Hemagglutinin',
    method: 'X-Ray Diffraction', res: '2.90 Å', atoms: 12108,
    organId: 'trachea', organLabel: 'หลอดลมและปอด',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'โปรตีนหนาม Hemagglutinin (HA) ที่ถอดรหัสจากไวรัสไข้หวัดใหญ่สเปน H1N1 ปี 1918 เป็นโปรตีนรูปร่มไตรเมอร์ที่กำหนดว่าไวรัสไข้หวัดใหญ่จะติดเชื้อในนก หมู หรือมนุษย์',
    chains: 'Trimer ของสาย HA1 (ส่วนหัวทรงกลมจับน้ำตาล Sialic acid) และสาย HA2 (ก้านยาวทำหน้าที่หลอมเยื่อหุ้ม)',
    mechanism: 'ส่วนหัว HA1 จับน้ำตาล Sialic acid ชนิด α-2,6 บนเยื่อบุหลอดลมมนุษย์ (ต่างจากไข้หวัดนกที่ชอบ α-2,3) จากนั้นถูกดูดเข้าเซลล์และก้าน HA2 ยืดตัวหลอมเยื่อหุ้มที่ pH ต่ำ',
    clinical: 'การเปลี่ยนรหัสกรดอะมิโนเพียง 1–2 ตำแหน่งที่ส่วนหัว HA1 สามารถเปลี่ยนไวรัสไข้หวัดนกให้จับเซลล์ทางเดินหายใจมนุษย์ได้ · ยา Oseltamivir (Tamiflu) ออกฤทธิ์ยับยั้งเอนไซม์คู่กันคือ Neuraminidase (NA)',
    quiz: {
      q: 'ยาต้านไวรัสไข้หวัดใหญ่ Oseltamivir (Tamiflu) ยับยั้งโปรตีนใดเพื่อไม่ให้ไวรัสลูกหลุดออกจากเซลล์?',
      choices: ['Hemagglutinin (HA)', 'Neuraminidase (NA)', 'ACE2', 'Reverse Transcriptase'],
      ans: 1,
      exp: 'HA ใช้เกาะเข้าเซลล์ ส่วน Neuraminidase (NA) ใช้ตัด Sialic acid เพื่อปล่อยไวรัสลูกหลานออกจากเซลล์ ยา Oseltamivir ยับยั้ง NA'
    }
  },
  {
    pdb: '5JQ3', cat: 'virus', format: 'pdb',
    th: 'ไกลโคโปรตีนเปลือกไวรัสอีโบลา (Ebola GP)',
    en: 'Ebola Virus Surface Glycoprotein',
    method: 'X-Ray Diffraction', res: '2.23 Å', atoms: 3330,
    organId: 'liver', organLabel: 'ตับและระบบหลอดเลือด',
    defaultStyle: 'hybrid', defaultColor: 'chain',
    summary: 'โปรตีนผิวเพียงชนิดเดียวของไวรัสอีโบลา (GP1,2) ที่ทำหน้าที่ทั้งเกาะติดและแทรกเข้าสู่เซลล์เจ้าบ้าน โครงสร้างทรงถ้วยแชมเปญที่หุ้มด้วยเกราะน้ำตาลหนาทึบเพื่อพรางตัวจากภูมิคุ้มกัน',
    chains: 'หน่วยย่อย GP1 (จับตัวรับ NPC1 ในไลโซโซม) และ GP2 (ฐานหลอมเยื่อหุ้ม) เชื่อมด้วยพันธะไดซัลไฟด์',
    mechanism: 'ไวรัสอีโบลาเข้าเซลล์แบบ Macropinocytosis แล้วเอนไซม์ Cathepsin ในไลโซโซมจะลอกหมวกน้ำตาลของ GP1 ออกเพื่อให้จับกับโปรตีนขนส่งคอเลสเตอรอล NPC1 ภายในเซลล์ได้',
    clinical: 'ก่อโรคไข้เลือดออกอีโบลาที่มีอัตราการเสียชีวิตสูง (25–90%) จากภาวะพายุไซโตไคน์และหลอดเลือดรั่วทั่วร่างกาย · วัคซีน Ervebo ใช้โปรตีน GP นี้กระตุ้นภูมิคุ้มกัน',
    quiz: {
      q: 'ไวรัสอีโบลาต้องอาศัยตัวรับภายในเซลล์ (Lysosomal receptor) ชนิดใดจึงจะหลุดออกจากถุงไลโซโซมได้สำเร็จ?',
      choices: ['NPC1 (Niemann-Pick C1)', 'ACE2', 'CCR5', 'GLUT4'],
      ans: 0,
      exp: 'หลังจากถูกตัดเปลือกน้ำตาลโดย Cathepsin โปรตีน GP1 จะจับกับโปรตีน NPC1 บนผนังไลโซโซมเพื่อกระตุ้นการหลอมเยื่อหุ้ม'
    }
  },
  {
    pdb: '1QGT', cat: 'virus', format: 'pdb',
    th: 'แคปซิดไวรัสตับอักเสบบี (HBV Capsid)',
    en: 'Human Hepatitis B Viral Capsid (HBcAg)',
    method: 'X-Ray Diffraction', res: '3.30 Å', atoms: 4560,
    organId: 'liver', organLabel: 'ตับ (Hepatocytes)',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'โครงสร้างผลึกของหน่วยย่อยโปรตีนแกนกลางไวรัสตับอักเสบบี (HBcAg) ซึ่งประกบกันเป็นปุ่มหนามเกลียวอัลฟาสี่สายแล้วประกอบตัวเป็นเปลือกทรงกลมแข็งแรงปกป้อง DNA ของไวรัส',
    chains: 'หน่วยอสมมาตร 4 สาย (Chain A–D) ที่เรียงซ้ำกัน 240 โมเลกุลก่อทรงกลม T=4 icosahedron ที่มีรูพรุนเล็ก ๆ ให้นิวคลีโอไทด์ผ่านได้',
    mechanism: 'ทำหน้าที่เป็น "ห้องปฏิบัติการจิ๋ว" ให้เอนไซม์ Reverse Transcriptase สังเคราะห์สาย DNA ของไวรัสภายในแคปซิด ก่อนส่งเข้าสู่นิวเคลียสเซลล์ตับเพื่อสร้าง cccDNA ที่ฝังตัวเรื้อรัง',
    clinical: 'ไวรัสตับอักเสบบีเรื้อรังเป็นสาเหตุหลักของโรคตับแข็งและมะเร็งตับ (HCC) ในประเทศไทย ป้องกันได้เกือบ 100% ด้วยวัคซีนป้องกันไวรัสตับอักเสบบี (HBsAg)',
    quiz: {
      q: 'เหตุใดการรักษาไวรัสตับอักเสบบีให้หายขาดจึงทำได้ยาก แม้ยาต้านไวรัสจะกดปริมาณเชื้อในเลือดจนตรวจไม่พบแล้ว?',
      choices: ['ไวรัสซ่อนตัวในเม็ดเลือดแดง', 'ไวรัสสร้างวงแหวน cccDNA คงอยู่ภายในนิวเคลียสเซลล์ตับ', 'ไวรัสไม่มีสารพันธุกรรม', 'วัคซีนใช้ไม่ได้ผล'],
      ans: 1,
      exp: 'cccDNA (covalently closed circular DNA) ทำหน้าที่เป็นแม่พิมพ์ถาวรในนิวเคลียสเซลล์ตับ ทำให้ต้องกินยาคุมต่อเนื่อง'
    }
  },
  {
    pdb: '1HVR', cat: 'virus', format: 'pdb',
    th: 'เอนไซม์ HIV-1 Protease จับยาต้านไวรัส',
    en: 'HIV-1 Protease Complexed with Inhibitor',
    method: 'X-Ray Diffraction', res: '1.80 Å', atoms: 1560,
    organId: 'lymph_nodes', organLabel: 'ต่อมน้ำเหลืองและ CD4+ T-Cell',
    defaultStyle: 'hybrid', defaultColor: 'chain',
    summary: 'ตัวอย่างคลาสสิกที่สุดของการออกแบบยาด้วยโครงสร้าง 3 มิติ (Structure-Based Drug Design)! เอนไซม์กรรไกรคู่สมมาตรของเชื้อ HIV ที่กำลังถูกโมเลกุลยาอุดแน่นอยู่ตรงปากกรรไกร',
    chains: 'Homodimer สมมาตร 2 สาย (Chain A & B) ประกบกันเป็นอุโมงค์ที่มีฝาพับ (Flaps) ปิดครอบโมเลกุลยายับยั้ง (Ligand XK2) ตรงกลาง',
    mechanism: 'เชื้อ HIV สร้างโปรตีนสายยาวติดกัน (Gag-Pol polyprotein) และต้องใช้ HIV Protease ตัดแบ่งเป็นชิ้นย่อยเพื่อให้ไวรัสสุกพร้อมแพร่เชื้อ หากมียาอุดอุโมงค์นี้ ไวรัสลูกหลานจะพิการติดเชื้อต่อไม่ได้',
    clinical: 'การค้นพบโครงสร้างผลึกนี้ปฏิวัติการรักษาผู้ติดเชื้อ HIV ด้วยยาต้านไวรัสสูตรผสม (ART) ทำให้ผู้ติดเชื้อที่กินยาสม่ำเสมอมีอายุขัยใกล้เคียงคนปกติและไม่แพร่เชื้อ (U=U)',
    quiz: {
      q: 'เมื่อยาต้านไวรัสกลุ่ม Protease Inhibitor อุดบริเวณ Active site ของ HIV-1 Protease จะเกิดผลอย่างไร?',
      choices: ['ไวรัสลูกหลานไม่สามารถตัดแต่งโปรตีนให้สมบูรณ์จึงไม่ติดเชื้อต่อ', 'เซลล์ CD4 ถูกทำลายเร็วขึ้น', 'ไวรัสเปลี่ยนเป็นแบคทีเรีย', 'ร่างกายหยุดสร้างแอนติบอดี'],
      ans: 0,
      exp: 'การยับยั้ง HIV Protease ขัดขวางขั้นตอน Maturation ทำให้ไวรัสที่หลุดออกมาเป็นอนุภาคที่ไม่สมบูรณ์ (Immature non-infectious virions)'
    }
  },
  {
    pdb: '2B4C', cat: 'virus', format: 'pdb',
    th: 'โปรตีน HIV gp120 + ตัวรับ CD4 มนุษย์ + แอนติบอดี',
    en: 'HIV-1 gp120 bound to Human CD4 & Neutralizing Antibody',
    method: 'X-Ray Diffraction', res: '3.30 Å', atoms: 7543,
    organId: 'thymus', organLabel: 'ต่อมไทมัสและภูมิคุ้มกัน T-Cell',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'ภาพ 3 ฝ่ายระดับอะตอม: โปรตีนเปลือก gp120 ของเชื้อ HIV-1 (สาย G) กำลังจับกับตัวรับ CD4 ของเม็ดเลือดขาว T-cell มนุษย์ (สาย C) ขณะที่มีแอนติบอดี X5 (สาย H/L) เข้าสกัดกั้น!',
    chains: 'Chain G = HIV-1 gp120 · Chain C = ตัวรับ CD4 มนุษย์ · Chain H & L = แขนแอนติบอดีจับสะกัด',
    mechanism: 'เมื่อ gp120 จับ CD4 โครงสร้างจะเปลี่ยนรูปเปิดห่วง V3 loop ไปจับตัวรับร่วม (Co-receptor CCR5 หรือ CXCR4) แล้วแทง gp41 หลอมเข้าเม็ดเลือดขาว CD4+ T-lymphocytes',
    clinical: 'ผู้ที่มีการกลายพันธุ์ CCR5-Δ32 ทั้งสองอัลลีลจะดื้อต่อการติดเชื้อ HIV สายพันธุ์หลัก · และเป็นพื้นฐานของยาปิดกั้นทางเข้า (Entry inhibitors เช่น Maraviroc)',
    quiz: {
      q: 'นอกจากตัวรับ CD4 แล้ว เชื้อ HIV จำเป็นต้องจับกับ Co-receptor ชนิดใดบนผิวเม็ดเลือดขาวจึงจะเข้าเซลล์ได้?',
      choices: ['CCR5 หรือ CXCR4', 'ACE2', 'GABA receptor', 'Dopamine D2'],
      ans: 0,
      exp: 'HIV ใช้ gp120 จับ CD4 ก่อน แล้วจับ Co-receptor CCR5 (ใน Macrophages/T-cells ระยะแรก) หรือ CXCR4'
    }
  },

  /* ══ 2. GENETICS, DNA & BIOTECH (4) ══════════════════════════════════ */
  {
    pdb: '1BNA', cat: 'genetics', format: 'pdb',
    th: 'เกลียวคู่ดีเอ็นเอมาตรฐาน (B-DNA Double Helix)',
    en: 'Drew–Dickerson B-DNA Dodecamer Double Helix',
    method: 'X-Ray Diffraction', res: '1.90 Å', atoms: 566,
    organId: 'frontal_lobe', organLabel: 'นิวเคลียสของทุกเซลล์',
    defaultStyle: 'stick', defaultColor: 'element',
    summary: 'โครงสร้างผลึก 3 มิติชิ้นแรกในประวัติศาสตร์ของเกลียวคู่ B-DNA ที่สมบูรณ์เต็มรอบ (12 คู่เบส: CGCGAATTCGCG) เผยร่องใหญ่ (Major groove) และร่องเล็ก (Minor groove) ให้เห็นชัดระดับอะตอม!',
    chains: 'สายนิวคลีโอไทด์ 2 สายเวียนขวาวิ่งสวนทิศทาง (Antiparallel 5\'→3\' และ 3\'→5\') ยึดด้วยพันธะไฮโดรเจนระหว่างคู่เบส A=T (2 พันธะ) และ G≡C (3 พันธะ)',
    mechanism: 'ร่องใหญ่ (Major groove) เผยรูปแบบเคมีจำเพาะของแต่ละคู่เบส ทำให้โปรตีนควบคุมยีน (Transcription factors) อ่านรหัสพันธุกรรมได้โดยไม่ต้องคลายเกลียว DNA ออก',
    clinical: 'ความเสียหายของคู่เบสจากรังสี UV (Pyrimidine dimers) หรือสารก่อมะเร็ง หากระบบซ่อมแซม DNA ล้มเหลวจะนำไปสู่การกลายพันธุ์และโรคมะเร็ง · ยาเคมีบำบัดหลายชนิดเช่น Cisplatin แทรกจับสาย DNA นี้โดยตรง',
    quiz: {
      q: 'คู่เบสใดในเกลียวคู่ DNA ที่ยึดกันด้วยพันธะไฮโดรเจน 3 พันธะ ทำให้แยกสายได้ยากกว่า?',
      choices: ['A กับ T', 'G กับ C', 'A กับ U', 'T กับ C'],
      ans: 1,
      exp: 'Guanine (G) และ Cytosine (C) ยึดกันด้วยพันธะไฮโดรเจน 3 พันธะ ส่วน A–T มี 2 พันธะ บริเวณที่มี G–C สูงจึงมีจุดหลอมเหลวสูงกว่า'
    }
  },
  {
    pdb: '4OO8', cat: 'genetics', format: 'cif',
    th: 'กรรไกรตัดต่อยีน CRISPR-Cas9 + RNA + DNA',
    en: 'CRISPR-Cas9 Bound to Guide RNA & Target DNA',
    method: 'X-Ray Diffraction', res: '2.50 Å', atoms: 24153,
    organId: 'liver', organLabel: 'เทคโนโลยีตัดต่อพันธุกรรม',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'โครงสร้างเทคโนโลยีเปลี่ยนโลกที่ได้รับรางวัลโนเบลสาขาเคมีปี 2020 (Jennifer Doudna & Emmanuelle Charpentier) แสดงโปรตีน Cas9 โอบรัด Guide RNA ที่กำลังจับคู่เบสกับสาย DNA เป้าหมายเพื่อเตรียมตัดอย่างแม่นยำ',
    chains: 'โปรตีน Cas9 (2 โหลบ: REC lobe รับรู้ + NUC lobe ตัดด้วยโดเมน HNH และ RuvC) + Guide RNA (sgRNA) + สาย Target DNA',
    mechanism: 'Cas9 สแกนหาลำดับสั้น ๆ ที่เรียกว่า PAM (5\'-NGG-3\') เมื่อพบจะคลายเกลียว DNA ให้ Guide RNA ตรวจสอบความตรงกัน 20 เบส หากตรงเป๊ะ โดเมน HNH และ RuvC จะตัด DNA ทั้งสองสายพร้อมกัน',
    clinical: 'ถูกนำมารักษาโรคทางพันธุกรรมในมนุษย์จริงแล้ว (เช่น การรักษาโรคธาลัสซีเมียเบต้าและโรคเม็ดเลือดแดงรูปเคียว Sickle Cell Disease ด้วยการบำบัดยีน Casgevy)',
    quiz: {
      q: 'โปรตีน Cas9 ต้องมองหาลำดับเบสสั้น ๆ ใดบน DNA เป้าหมายก่อน จึงจะเริ่มคลายเกลียวและตรวจสอบด้วย Guide RNA?',
      choices: ['ลำดับ PAM (เช่น 5\'-NGG-3\')', 'Poly-A tail', 'TATA box', 'Intron splice site'],
      ans: 0,
      exp: 'PAM (Protospacer Adjacent Motif) คือจุดยืนยันแรกที่ทำให้ Cas9 ไม่เผลอไปตัดยีน CRISPR ของแบคทีเรียตัวเอง'
    }
  },
  {
    pdb: '1AOI', cat: 'genetics', format: 'pdb',
    th: 'นิวคลีโอโซม: เกลียว DNA พันรอบแกนโปรตีนฮิสโตน',
    en: 'Nucleosome Core Particle (DNA + 8 Histones)',
    method: 'X-Ray Diffraction', res: '2.80 Å', atoms: 12385,
    organId: 'spleen', organLabel: 'โครโมโซมในนิวเคลียส',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'ความมหัศจรรย์ของการจัดเก็บข้อมูล: DNA ในเซลล์มนุษย์หนึ่งเซลล์ยาวถึง 2 เมตร แต่ถูกพับเก็บลงในนิวเคลียสกว้างเพียง 6 ไมครอนได้ ด้วยการพัน 1.65 รอบ (146 คู่เบส) รอบแกนโปรตีน Histone 8 หน่วย!',
    chains: 'เกลียวคู่ DNA 2 สายพันรอบนอก + แกน Histone octamer (H2A, H2B, H3, H4 อย่างละ 2 หน่วยที่มีประจุบวกดึงดูดหมู่ฟอสเฟตประจุลบของ DNA)',
    mechanism: 'การเติมหมู่ Acetyl บนหางฮิสโตน (Histone Acetylation) จะลดประจุบวกทำให้เกลียวคลายตัวเป็น Euchromatin เพื่อเปิดอ่านยีน ส่วนการเติมหมู่ Methyl มักกระชับแน่นเป็น Heterochromatin เพื่อปิดยีน',
    clinical: 'กลไก Epigenetics นี้คือเป้าหมายของยาต้านมะเร็งรุ่นใหม่ เช่น HDAC inhibitors และอธิบายว่าเหตุใดเซลล์สมองกับเซลล์ตับที่มี DNA เหมือนกันทุกตัวอักษรจึงมีรูปร่างและหน้าที่ต่างกันสิ้นเชิง',
    quiz: {
      q: 'โปรตีนฮิสโตนอุดมด้วยกรดอะมิโนที่มีประจุบวกชนิดใดจึงสามารถยึดเกาะกับแกนฟอสเฟตประจุลบของ DNA ได้แน่น?',
      choices: ['Lysine และ Arginine', 'Glutamate และ Aspartate', 'Leucine และ Valine', 'Glycine และ Proline'],
      ans: 0,
      exp: 'Lysine และ Arginine มีประจุบวกที่ pH ร่างกาย จึงจับกับประจุลบของหมู่ Phosphate บนเกลียว DNA ด้วยแรงไฟฟ้าสถิต'
    }
  },
  {
    pdb: '1EHZ', cat: 'genetics', format: 'pdb',
    th: 'ทรานสเฟอร์ อาร์เอ็นเอ (tRNA รูปตัว L)',
    en: 'Transfer RNA (tRNA-Phe) 3D L-Shaped Fold',
    method: 'X-Ray Diffraction', res: '1.93 Å', atoms: 1821,
    organId: 'liver', organLabel: 'ไรโบโซมสร้างโปรตีน',
    defaultStyle: 'cartoon', defaultColor: 'spectrum',
    summary: 'ถึงแม้ในตำรามักวาด tRNA เป็นใบโคลเวอร์ 3 แฉกแบน ๆ แต่ใน 3 มิติจริง tRNA พับตัวเป็นรูปตัว "L" กลับหัวที่แม่นยำ ปลายหนึ่งอ่านรหัสโคดอนบน mRNA อีกปลายแบกกรดอะมิโนมาต่อเป็นสายโปรตีน',
    chains: 'สาย RNA เดี่ยวความยาว 76 นิวคลีโอไทด์พับจับคู่เบสภายในตัวเอง ปลาย 3\'-CCA (ด้านบน) ติดกรดอะมิโน และห่วง Anticodon (ด้านล่าง) อ่านรหัส mRNA',
    mechanism: 'เอนไซม์ Aminoacyl-tRNA synthetase ทำหน้าที่ตรวจสอบและติดกรดอะมิโนให้ตรงกับ tRNA แต่ละชนิด จากนั้น tRNA จะเคลื่อนผ่านช่อง A → P → E ของไรโบโซมเพื่อแปลรหัสพันธุกรรมเป็นโปรตีน',
    clinical: 'ยาปฏิชีวนะหลายกลุ่ม (เช่น Tetracyclines, Aminoglycosides, Macrolides) ออกฤทธิ์ขัดขวางการเข้าจับและการเคลื่อนที่ของ tRNA บนไรโบโซมของแบคทีเรีย',
    quiz: {
      q: 'ปลายด้านใดของโมเลกุล tRNA ที่ทำหน้าที่เชื่อมต่อกับกรดอะมิโน (มีลำดับเบส CCA)?',
      choices: ['ปลาย 3\' (3\'-CCA acceptor stem)', 'ปลาย 5\'', 'ห่วง Anticodon', 'ห่วง D-loop'],
      ans: 0,
      exp: 'กรดอะมิโนจะถูกเชื่อมต่อแบบโควาเลนต์เข้ากับปลาย 3\'-OH ของลำดับ CCA บน Acceptor stem ของ tRNA'
    }
  },

  /* ══ 3. HUMAN PROTEINS, HORMONES & IMMUNITY (5) ══════════════════════ */
  {
    pdb: '1GZX', cat: 'human', format: 'pdb',
    th: 'ฮีโมโกลบินจับออกซิเจนทั้ง 4 หมู่ฮีม',
    en: 'Human Oxy-Hemoglobin (4 Subunits + Heme + O₂)',
    method: 'X-Ray Diffraction', res: '2.10 Å', atoms: 4769,
    organId: 'right_lung', organLabel: 'เม็ดเลือดแดงและปอด',
    defaultStyle: 'hybrid', defaultColor: 'chain',
    summary: 'รถขนส่งออกซิเจนในเม็ดเลือดแดงที่ซับซ้อนและงดงาม ประกอบด้วยสายโกลบิน 4 สาย (α₂β₂) แต่ละสายโอบอุ้มแผ่นสีแดงของหมู่ฮีม (Heme) ที่มีอะตอมเหล็ก (Fe²⁺) ตรงกลางจับโมเลกุลออกซิเจนไว้ทั้ง 4 ตำแหน่ง!',
    chains: 'Tetramer 4 สาย (2 Alpha + 2 Beta) + 4 หมู่ Heme (แสดงเป็นแบบ Stick สีชัด) + โมเลกุล O₂ จับที่อะตอมเหล็ก Fe²⁺',
    mechanism: 'ทำงานแบบ Cooperative binding (ช่วยกันจับ): เมื่อ O₂ ตัวแรกจับหมู่ฮีมที่ 1 จะดึงอะตอมเหล็กขยับโครงสร้างจาก T-state (ตึง) เป็น R-state (ผ่อนคลาย) ทำให้ตัวที่ 2, 3, 4 จับง่ายขึ้นถึง 300 เท่า ก่อให้เกิดกราฟรูปตัว S',
    clinical: 'การกลายพันธุ์เพียง 1 ตำแหน่งบนสาย Beta (Glu6→Val) ก่อโรคเม็ดเลือดแดงรูปเคียว (Sickle Cell) · ก๊าซคาร์บอนมอนอกไซด์ (CO) จับ Fe²⁺ แน่นกว่า O₂ ถึง 240 เท่าทำให้ขาดออกซิเจนเฉียบพลัน',
    quiz: {
      q: 'อะตอมเหล็กในหมู่ฮีมของฮีโมโกลบินต้องอยู่ในสถานะออกซิเดชันใดจึงจะสามารถจับกับออกซิเจน (O₂) ได้?',
      choices: ['Ferrous (Fe²⁺)', 'Ferric (Fe³⁺)', 'Fe⁰ โลหะบริสุทธิ์', 'Ca²⁺'],
      ans: 0,
      exp: 'ต้องเป็น Fe²⁺ เท่านั้น หากถูกออกซิไดซ์เป็น Fe³⁺ จะกลายเป็น Methemoglobin ซึ่งไม่สามารถขนส่งออกซิเจนได้ (เลือดสีน้ำตาลช็อกโกแลต)'
    }
  },
  {
    pdb: '1IGT', cat: 'human', format: 'pdb',
    th: 'แอนติบอดี IgG รูปตัว Y สมบูรณ์',
    en: 'Intact Immunoglobulin G (IgG) Antibody',
    method: 'X-Ray Diffraction', res: '2.80 Å', atoms: 10434,
    organId: 'spleen', organLabel: 'ม้ามและระบบภูมิคุ้มกัน',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'หนึ่งในโครงสร้างผลึกหายากของโมเลกุลแอนติบอดี IgG แบบเต็มตัวรูปตัว Y ที่ผลิตจาก Plasma cells แสดงแขนจับเชื้อโรค 2 ข้าง (Fab) เชื่อมด้วยบานพับยืดหยุ่นเข้ากับก้านส่งสัญญาณภูมิคุ้มกัน (Fc)',
    chains: 'สายหนัก 2 สาย (Heavy chains — B, D) + สายเบา 2 สาย (Light chains — A, C) ยึดกันด้วยพันธะไดซัลไฟด์ ก่อเป็น 2 แขน Fab และ 1 ก้าน Fc',
    mechanism: 'ปลายแปรผันของแขน Fab ทั้งสองข้างจับแอนติเจนของเชื้อโรคได้อย่างจำเพาะเจาะจงระดับ 1 ในพันล้าน ส่วนก้าน Fc ทำหน้าที่เรียกเม็ดเลือดขาว Macrophage (Opsonization) และกระตุ้นระบบ Complement มาทำลายเชื้อ',
    clinical: 'IgG เป็นแอนติบอดีชนิดเดียวที่ข้ามรกจากแม่สู่ลูกได้ (Passive immunity ปกป้องทารกแรกเกิด) และเป็นโครงสร้างต้นแบบของยาชีววัตถุ Monoclonal Antibodies (ลงท้ายด้วย -mab) รักษามะเร็งและโรคแพ้ภูมิตัวเอง',
    quiz: {
      q: 'ส่วนใดของแอนติบอดี IgG ที่ทำหน้าที่จับกับแอนติเจนของเชื้อโรคอย่างจำเพาะเจาะจง?',
      choices: ['แขน Fab (Fragment antigen-binding)', 'ก้าน Fc (Fragment crystallizable)', 'บานพับ Hinge region', 'สายน้ำตาลด้านหลัง'],
      ans: 0,
      exp: 'แขน Fab (ประกอบด้วยส่วน Variable regions ของสายหนักและสายเบา) ทำหน้าที่จับแอนติเจน ส่วนก้าน Fc ทำหน้าที่จับตัวรับบนเซลล์ภูมิคุ้มกัน'
    }
  },
  {
    pdb: '4INS', cat: 'human', format: 'pdb',
    th: 'ฮอร์โมนอินซูลินและแกนสังกะสี (Insulin Hexamer)',
    en: 'Insulin Hexamer Coordinated with Zinc (Zn²⁺)',
    method: 'X-Ray Diffraction', res: '1.50 Å', atoms: 1182,
    organId: 'pancreatic_islets', organLabel: 'ตับอ่อน (Islets of Langerhans)',
    defaultStyle: 'hybrid', defaultColor: 'chain',
    summary: 'โครงสร้างผลึกความละเอียดสูงพิเศษ (1.5 Å) ของฮอร์โมนอินซูลินโดยทีมของ Dorothy Hodgkin (รางวัลโนเบล) แสดงอินซูลิน 2 สาย (A และ B) ที่รวมตัวรอบไอออนสังกะสี (Zn²⁺) ภายในถุงเก็บของ β-cell ตับอ่อน',
    chains: 'สาย A (21 กรดอะมิโน) และสาย B (30 กรดอะมิโน) ยึดกันด้วยพันธะไดซัลไฟด์ 2 เส้น และรวมกลุ่มเป็น Hexamer รอบอะตอม Zn²⁺ เพื่อความเสถียรระหว่างเก็บ',
    mechanism: 'เมื่อน้ำตาลในเลือดสูง ถุงเก็บจะปล่อย Hexamer ออกสู่กระแสเลือดซึ่งจะแตกตัวเป็น Monomer ไปจับ Insulin Receptor (Tyrosine kinase) สั่งเปิดประตู GLUT4 บนกล้ามเนื้อและไขมันให้ดึงกลูโคสเข้าเซลล์',
    clinical: 'ความเข้าใจโครงสร้าง Hexamer นี้นำไปสู่การดัดแปลงกรดอะมิโนเพียง 1–2 ตำแหน่งสร้างยาฉีดอินซูลินออกฤทธิ์เร็ว (Lispro, Aspart ที่แตกเป็น Monomer ทันที) และออกฤทธิ์ยาว (Glargine)',
    quiz: {
      q: 'แร่ธาตุใดที่ทำหน้าที่เป็นแกนกลางช่วยให้อินซูลินรวมตัวเป็น Hexamer เก็บอย่างเสถียรในเซลล์เบต้าของตับอ่อน?',
      choices: ['สังกะสี (Zn²⁺)', 'เหล็ก (Fe²⁺)', 'ไอโอดีน (I⁻)', 'โซเดียม (Na⁺)'],
      ans: 0,
      exp: 'อะตอมสังกะสี 2 อะตอมประสานกับกรดอะมิโน Histidine B10 ทำให้อินซูลิน 6 โมเลกุลรวมตัวเป็นผลึก Hexamer เก็บในถุงหลั่ง'
    }
  },
  {
    pdb: '1E79', cat: 'human', format: 'cif',
    th: 'กังหันโมเลกุลสร้างพลังงาน (F1-ATP Synthase)',
    en: 'Mitochondrial F1-ATPase Molecular Rotary Motor',
    method: 'X-Ray Diffraction', res: '2.40 Å', atoms: 26318,
    organId: 'heart_left_ventricle', organLabel: 'ไมโทคอนเดรียในเซลล์กล้ามเนื้อหัวใจ',
    defaultStyle: 'cartoon', defaultColor: 'chain',
    summary: 'เครื่องจักรกังหันนาโนที่เล็กและมีประสิทธิภาพที่สุดในจักรวาล (รางวัลโนเบลเคมี 1997)! ตั้งอยู่บนเยื่อหุ้มชั้นในของไมโทคอนเดรีย หมุนด้วยความเร็วกว่า 6,000 รอบ/นาทีเพื่อผลิตพลังงาน ATP ราว 40–60 กิโลกรัมต่อวันในร่างกายมนุษย์',
    chains: 'วงแหวน 6 หน่วยย่อย (α₃β₃ เรียงสลับกันเหมือนกลีบส้ม) ล้อมรอบแกนเพลาหมุนอสมมาตร (γ-subunit) ตรงกลาง',
    mechanism: 'กระแสโปรตอน (H⁺) ไหลผ่านฐาน F0 หมุนแกนเพลา γ ทีละ 120° บังคับให้กลีบ β ทั้ง 3 ผลัดเปลี่ยนสถานะ Open → Loose → Tight อัด ADP + Pi เข้าด้วยกันเป็น ATP ทุก 120 องศา!',
    clinical: 'เซลล์กล้ามเนื้อหัวใจและสมองมีไมโทคอนเดรียหนาแน่นที่สุด หากขาดออกซิเจนหรือได้รับไซยาไนด์ (Cyanide ยับยั้ง Complex IV) กระแสโปรตอนจะหยุดทันทีและเซลล์ขาด ATP ตายภายในไม่กี่นาที',
    quiz: {
      q: 'การหมุนครบ 1 รอบ (360°) ของแกนเพลา γ ในเอนไซม์ ATP Synthase จะสังเคราะห์โมเลกุล ATP ได้กี่โมเลกุล?',
      choices: ['1 โมเลกุล', '3 โมเลกุล (ทุก ๆ 120°)', '10 โมเลกุล', '36 โมเลกุล'],
      ans: 1,
      exp: 'วงแหวนมีหน่วยเร่งปฏิกิริยา β จำนวน 3 หน่วย ทุกการหมุน 120° จะผลิตและปล่อย ATP 1 โมเลกุล รวม 1 รอบ = 3 ATP'
    }
  },
  {
    pdb: '1EMA', cat: 'human', format: 'pdb',
    th: 'โปรตีนเรืองแสงสีเขียว (GFP · โนเบล 2008)',
    en: 'Green Fluorescent Protein (β-Barrel)',
    method: 'X-Ray Diffraction', res: '1.90 Å', atoms: 1866,
    organId: 'eye_optic', organLabel: 'เครื่องมือวิจัยชีววิทยาเซลล์',
    defaultStyle: 'hybrid', defaultColor: 'spectrum',
    summary: 'โปรตีนทรงถังเบต้า (β-Barrel) จากแมงกะพรุนเรืองแสง Aequorea victoria ที่ปฏิวัติวงการชีววิทยาและแพทยศาสตร์สมัยใหม่ ทำให้เราสามารถติด "หลอดไฟจิ๋ว" ตามดูโปรตีน เซลล์ประสาท หรือเซลล์มะเร็งแบบสด ๆ ภายใต้กล้องจุลทรรศน์',
    chains: 'แผ่น β-sheets 11 แผ่นม้วนปิดเป็นกระบอกทรงถังอย่างสมบูรณ์ ปกป้องแกนเกลียว α-helix ตรงกลางที่มีหมู่เรืองแสง Chromophore (Ser65-Tyr66-Gly67)',
    mechanism: 'กรดอะมิโน 3 ตัวใจกลางถังทำปฏิกิริยาพับวงแหวนเองได้โดยอาศัยแค่ออกซิเจน เมื่อรับแสงสีน้ำเงิน/UV จะเปล่งแสงสีเขียวมรกต (509 nm) ออกมาโดยไม่เป็นพิษต่อเซลล์มีชีวิต',
    clinical: 'ใช้ติดตามการแพร่กระจายของเซลล์มะเร็ง การเชื่อมต่อของโครงข่ายเซลล์ประสาท (Brainbow) และการตรวจยืนยันความสำเร็จของการส่งยีนในการบำบัดด้วยยีน',
    quiz: {
      q: 'สถาปัตยกรรมโครงสร้างทุติยภูมิอันเป็นเอกลักษณ์ที่ปกป้องแกนเรืองแสงของโปรตีน GFP คือรูปทรงใด?',
      choices: ['β-Barrel (ทรงถังแผ่นเบต้า 11 สาย)', 'เกลียวคู่ Double Helix', 'กังหัน 6 แฉก', 'รูปตัว Y'],
      ans: 0,
      exp: 'β-Barrel ทั้ง 11 สายทำหน้าที่เป็นเกราะกันน้ำไม่ให้มาดับแสงของหมู่ Chromophore ตรงแกนกลาง'
    }
  },

  /* ══ 4. PHARMACOLOGY & TARGETED DRUG BINDING (2) ═════════════════════ */
  {
    pdb: '1M17', cat: 'pharma', format: 'pdb',
    th: 'ยามะเร็งปอดมุ่งเป้า Erlotinib จับเอนไซม์ EGFR',
    en: 'EGFR Tyrosine Kinase Domain + Erlotinib (Tarceva)',
    method: 'X-Ray Diffraction', res: '2.60 Å', atoms: 2560,
    organId: 'right_lung', organLabel: 'ปอดและมะเร็งวิทยา',
    defaultStyle: 'hybrid', defaultColor: 'chain',
    summary: 'ต้นแบบความสำเร็จของการแพทย์แม่นยำ (Precision Oncology): โครงสร้างผลึกแสดงโมเลกุลยามุ่งเป้า Erlotinib (แสดงแบบ Stick กลางร่องเอนไซม์) เสียบปิดช่องจับ ATP ของเอนไซม์ EGFR ในเซลล์มะเร็งปอด!',
    chains: 'Kinase domain (N-lobe บน + C-lobe ล่าง) และโมเลกุลยา Erlotinib (รหัส AQ4) ยึดแน่นในร่อง ATP-binding cleft ด้วยพันธะไฮโดรเจน',
    mechanism: 'ในมะเร็งปอดชนิด Adenocarcinoma ที่มี EGFR mutation (พบบ่อยมากในคนเอเชียที่ไม่สูบบุหรี่!) เอนไซม์นี้จะเปิดสวิตช์สั่งเซลล์แบ่งตัวไม่หยุด ยา EGFR-TKI จะแย่งที่ ATP เพื่อปิดสวิตช์มะเร็งทันที',
    clinical: 'การตรวจยีน EGFR ก่อนเริ่มรักษาช่วยให้ผู้ป่วยมะเร็งปอดระยะลุกลามได้กินยามุ่งเป้าแทนเคมีบำบัดเดิม ตอบสนองดีมากและผลข้างเคียงน้อยกว่า (รุ่นใหม่พัฒนาต่อเป็น Osimertinib ชนะกลายพันธุ์ T790M)',
    quiz: {
      q: 'ยามุ่งเป้ากลุ่ม EGFR-TKI (เช่น Erlotinib, Gefitinib, Osimertinib) ออกฤทธิ์แย่งจับที่ตำแหน่งใดของเอนไซม์ EGFR?',
      choices: ['ช่องจับ ATP (ATP-binding pocket)', 'ส่วนนอกเซลล์ที่จับออกซิเจน', 'สาย DNA ในนิวเคลียส', 'เยื่อหุ้มไมโทคอนเดรีย'],
      ans: 0,
      exp: 'ยา Tyrosine Kinase Inhibitor ออกฤทธิ์แข่งขันกับ ATP ที่ช่องจับ ATP ทำให้เอนไซม์ไม่สามารถเติมหมู่ฟอสเฟตส่งสัญญาณแบ่งตัวได้'
    }
  },
  {
    pdb: '3ERT', cat: 'pharma', format: 'pdb',
    th: 'ยาต้านมะเร็งเต้านม Tamoxifen จับตัวรับเอสโตรเจน',
    en: 'Human Estrogen Receptor α + 4-Hydroxytamoxifen',
    method: 'X-Ray Diffraction', res: '1.90 Å', atoms: 2070,
    organId: 'mammary_glands', organLabel: 'ต่อมน้ำนมและระบบต่อมไร้ท่อ',
    defaultStyle: 'hybrid', defaultColor: 'chain',
    summary: 'กลไกเภสัชวิทยาสุดชาญฉลาดของยากลุ่ม SERM: โมเลกุล 4-Hydroxytamoxifen (รูปออกฤทธิ์ของยา Tamoxifen) เสียบเข้าโพรงจับฮอร์โมนของตัวรับเอสโตรเจน แต่มีหางยาที่ยื่นดันฝาเกลียว Helix 12 ไม่ให้ปิดสนิท!',
    chains: 'Estrogen Receptor α Ligand-Binding Domain (กลุ่มเกลียว α-helices 12 สาย) + ยา 4-Hydroxytamoxifen (OHT) ในโพรงลึกด้านใน',
    mechanism: 'ปกติเมื่อฮอร์โมน Estrogen จับ เกลียว Helix 12 จะปิดฝาเหมือนฝาหีบเพื่อเรียกโปรตีนกระตุ้นการแบ่งตัว แต่หางยาวของ Tamoxifen จะไปขัดขวางฝา Helix 12 ไว้ ทำให้เซลล์มะเร็งเต้านม ER+ หยุดแบ่งตัว',
    clinical: 'Tamoxifen ลดโอกาสการกลับมาเป็นซ้ำของมะเร็งเต้านมชนิด ER-positive ได้เกือบครึ่งหนึ่ง (ต้องอาศัยเอนไซม์ตับ CYP2D6 เปลี่ยนเป็นรูปออกฤทธิ์ จึงห้ามกินร่วมกับยาที่ยับยั้ง CYP2D6 แรง ๆ เช่น Fluoxetine)',
    quiz: {
      q: 'ยา Tamoxifen ยับยั้งตัวรับเอสโตรเจนในเนื้อเยื่อเต้านมได้ด้วยกลไกเชิงโครงสร้างใด?',
      choices: ['หางของยาไปขัดขวางไม่ให้เกลียว Helix 12 ปิดฝาในตำแหน่งกระตุ้นยีน', 'ทำลายเกลียว DNA ทั้งหมด', 'ยับยั้งการสร้างอินซูลิน', 'ปิดช่องโซเดียมของหัวใจ'],
      ans: 0,
      exp: 'หาง Dimethylaminoethoxy ของ 4-Hydroxytamoxifen ดัน Helix 12 ให้อยู่ในตำแหน่ง Antagonist จึงเรียก Co-activator มาเปิดยีนแบ่งตัวไม่ได้'
    }
  }
];
