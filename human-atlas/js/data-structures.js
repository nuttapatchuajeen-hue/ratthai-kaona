/* ═══════════════════════════════════════════════════════════════════════════
   data-structures.js — ฐานข้อมูลกายวิภาคศาสตร์ 15 ระบบ (114 โครงสร้าง 3 มิติ)
   ครอบคลุมชื่อไทย · อังกฤษ · ละติน · รหัส FMA · หลอดเลือด/เส้นประสาท ·
   สรีรวิทยา · ความเชื่อมโยงคลินิก/สอบใบประกอบวิชาชีพ (NL) · รากศัพท์ · โหมดประชาชน
   เพื่อการศึกษาเท่านั้น ไม่ใช่เครื่องมือวินิจฉัยหรือรักษาโรค
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

window.ATLAS_REGIONS = [
  { id: 'head',       th: 'ศีรษะ',       en: 'Head',       cam: [0, 1.65, 0.44], target: [0, 1.65, 0] },
  { id: 'neck',       th: 'คอ',          en: 'Neck',       cam: [0, 1.51, 0.42], target: [0, 1.51, 0] },
  { id: 'thorax',     th: 'ทรวงอก',      en: 'Thorax',     cam: [0, 1.34, 0.72], target: [0, 1.33, 0] },
  { id: 'abdomen',    th: 'ช่องท้อง',     en: 'Abdomen',    cam: [0, 1.12, 0.68], target: [0, 1.12, 0] },
  { id: 'pelvis',     th: 'เชิงกราน',    en: 'Pelvis',     cam: [0, 0.94, 0.62], target: [0, 0.93, 0] },
  { id: 'upper_limb', th: 'รยางค์บน (แขน)', en: 'Upper Limb', cam: [0.38, 1.15, 0.85], target: [0.22, 1.13, 0] },
  { id: 'lower_limb', th: 'รยางค์ล่าง (ขา)', en: 'Lower Limb', cam: [0.05, 0.50, 1.05], target: [0, 0.48, 0] }
];

window.ATLAS_SYSTEMS = [
  { id: 'skeletal',      th: 'ระบบโครงกระดูก',              en: 'Skeletal System',             color: '#DFD6C3', defaultOn: true,  desc: 'กระดูก 206 ชิ้นและฟันแท้ 32 ซี่ที่เป็นโครงค้ำจุน ปกป้องอวัยวะสำคัญ เป็นจุดเกาะกล้ามเนื้อ และสร้างเม็ดเลือดในไขกระดูกแดง' },
  { id: 'muscular',      th: 'ระบบกล้ามเนื้อ',              en: 'Muscular System',             color: '#B64642', defaultOn: false, desc: 'กล้ามเนื้อโครงร่างกว่า 600 มัด ทำหน้าที่สร้างแรงดึงเคลื่อนไหวข้อต่อ รักษาท่าทาง และสร้างความร้อนให้ร่างกาย' },
  { id: 'heart',         th: 'หัวใจ',                       en: 'Heart',                       color: '#C82D3A', defaultOn: true,  desc: 'ปั๊มกล้ามเนื้อ 4 ห้องที่ทำงานประสานกันสองวงจร (ปอดและทั่วร่างกาย) สูบฉีดเลือดราว 5 ลิตรต่อนาทีในขณะพัก' },
  { id: 'arteries',      th: 'ระบบหลอดเลือดแดง',            en: 'Arterial System',             color: '#D9383A', defaultOn: true,  desc: 'เครือข่ายหลอดเลือดผนังหนาที่มีชั้นกล้ามเนื้อเรียบและเส้นใยยืดหยุ่น นำเลือดแรงดันสูงออกจากหัวใจไปเลี้ยงทุกเนื้อเยื่อ' },
  { id: 'veins',         th: 'ระบบหลอดเลือดดำ',             en: 'Venous System',               color: '#2B6CB0', defaultOn: true,  desc: 'เครือข่ายหลอดเลือดความจุสูงพร้อมลิ้นกันไหลย้อน นำเลือดกลับเข้าสู่หัวใจห้องบนขวาและลำเลียงสารอาหารผ่านระบบพอร์ทัลตับ' },
  { id: 'nervous',       th: 'ระบบประสาท',                  en: 'Nervous System',              color: '#D4A024', defaultOn: true,  desc: 'สมอง ไขสันหลัง และเส้นประสาทส่วนปลาย ประมวลผลข้อมูล ประสานงานอวัยวะ และควบคุมทั้งระบบใต้อำนาจจิตใจและอัตโนมัติ' },
  { id: 'senses',        th: 'อวัยวะรับความรู้สึกพิเศษ',     en: 'Special Senses',              color: '#3B9CA6', defaultOn: true,  desc: 'ตา หูชั้นใน โพรงจมูกรับกลิ่น และลิ้น แปลงพลังงานแสง เสียง ความเร่ง และสารเคมีเป็นสัญญาณไฟฟ้าส่งสู่สมอง' },
  { id: 'respiratory',   th: 'ระบบหายใจ',                   en: 'Respiratory System',          color: '#D98A95', defaultOn: true,  desc: 'ทางเดินหายใจและปอดทั้งสองข้าง ทำหน้าที่แลกเปลี่ยนออกซิเจนและคาร์บอนไดออกไซด์ พร้อมช่วยควบคุมสมดุลกรด-ด่างในเลือด' },
  { id: 'digestive',     th: 'ระบบทางเดินอาหาร',            en: 'Digestive System',            color: '#C98A5B', defaultOn: true,  desc: 'ทางเดินอาหารและอวัยวะช่วยย่อย (ต่อมน้ำลาย ตับ ถุงน้ำดี ตับอ่อน ไส้ติ่ง) ย่อย ดูดซึมสารอาหาร น้ำ อิเล็กโทรไลต์ และขจัดกากอาหาร' },
  { id: 'urinary',       th: 'ระบบทางเดินปัสสาวะ',           en: 'Urinary System',              color: '#A84B47', defaultOn: true,  desc: 'ไต ท่อไต กระเพาะปัสสาวะ และท่อปัสสาวะ กรองของเสียไนโตรเจน รักษาสมดุลน้ำ-เกลือแร่ ความดันเลือด และกรด-ด่าง' },
  { id: 'lymphatic',     th: 'ระบบน้ำเหลืองและภูมิคุ้มกัน',  en: 'Lymphatic & Immune System',   color: '#4B9E68', defaultOn: false, desc: 'ม้าม ต่อมไทมัส ต่อมทอนซิล ต่อมน้ำเหลือง และท่อน้ำเหลืองใหญ่ ระบายของเหลวส่วนเกิน ดูดซึมไขมัน และเฝ้าระวังเชื้อโรค' },
  { id: 'endocrine',     th: 'ระบบต่อมไร้ท่อ',              en: 'Endocrine System',            color: '#8B5CF6', defaultOn: true,  desc: 'ต่อมไร้ท่อที่หลั่งฮอร์โมนเข้าสู่กระแสเลือด (ต่อมใต้สมอง ไทรอยด์ หมวกไต ตับอ่อน) เพื่อควบคุมเมแทบอลิซึมและภาวะสมดุล' },
  { id: 'reproductive',  th: 'ระบบสืบพันธุ์',                en: 'Reproductive System',         color: '#C45C8A', defaultOn: true,  desc: 'โครงสร้างสืบพันธุ์จำเพาะตามเพศ (ชาย/หญิง) สร้างเซลล์สืบพันธุ์และฮอร์โมนเพศ' },
  { id: 'integumentary', th: 'ระบบปกคลุมร่างกาย',           en: 'Integumentary System',        color: '#D6AE91', defaultOn: true,  desc: 'ผิวหนังเต็มร่าง แขน ขา มือ เท้า เส้นผม หนังศีรษะ และเล็บ เป็นเกราะป้องกัน รับสัมผัส คุมอุณหภูมิ และสร้างวิตามินดี' },
  { id: 'connective',    th: 'เนื้อเยื่อเกี่ยวพันและเอ็น',    en: 'Connective Tissue & Fascia',  color: '#A9B7C0', defaultOn: false, desc: 'เยื่อหุ้มหัวใจ เอ็นยึดข้อ เอ็นกล้ามเนื้อ หมอนรองกระดูก และพังผืดที่ยึดโครงสร้างและส่งผ่านแรงกล' }
];

window.ATLAS_PRESETS = [
  { id: 'clinical',    th: 'ชุดครบโครงร่าง + อวัยวะ', en: 'Core Clinical',  systems: ['skeletal','heart','arteries','veins','nervous','senses','respiratory','digestive','urinary','endocrine','reproductive','integumentary'] },
  { id: 'all',         th: 'แสดงทั้ง 15 ระบบ',       en: 'All 15 Systems', systems: ['skeletal','muscular','heart','arteries','veins','nervous','senses','respiratory','digestive','urinary','lymphatic','endocrine','reproductive','integumentary','connective'] },
  { id: 'skeleton',    th: 'โครงกระดูก + เอ็น',      en: 'Skeleton & Joints', systems: ['skeletal','connective'] },
  { id: 'organs',      th: 'อวัยวะภายใน + ปอด',      en: 'Visceral Organs', systems: ['heart','respiratory','digestive','urinary','lymphatic','endocrine','reproductive'] },
  { id: 'vascular',    th: 'หัวใจและหลอดเลือด',      en: 'Cardiovascular', systems: ['heart','arteries','veins'] },
  { id: 'neuro',       th: 'ประสาทและรับสัมผัส',     en: 'Neuro & Senses', systems: ['nervous','senses'] },
  { id: 'msk',         th: 'กล้ามเนื้อ-กระดูก',       en: 'Musculoskeletal', systems: ['skeletal','muscular','connective','integumentary'] },
  { id: 'none',        th: 'ซ่อนทั้งหมด',            en: 'Clear All',      systems: [] }
];

/* Helpers for concise yet ultra-detailed entries */
function S(o) {
  return Object.assign({
    sex: 'both',
    core: true,
    citizen: false,
    actions: [],
    relations: [],
    substructures: [],
    vascular: { arterial: '-', venous: '-', lymphatic: '-', nerve: '-', links: [] },
    physiology: { summary: '', values: [], simId: null },
    clinical: { conditions: [], exam: '', nl: '' },
    etymology: { roots: [], related: [] },
    citizenInfo: null
  }, o);
}

window.ATLAS_STRUCTURES = [
  /* ═══════════════════════════════════════════════════════════════
     1. SKELETAL SYSTEM (18)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'skull_cranium', fma: 'FMA:46565', system: 'skeletal', region: 'head',
    th: 'กะโหลกศีรษะส่วนหุ้มสมอง', en: 'Cranium (Neurocranium & Viscerocranium)', la: 'Cranium',
    summary: 'โครงกระดูกแข็ง 22 ชิ้นเชื่อมประสานกันด้วยรอยประสานกระดูก (sutures) แบ่งเป็นส่วนหุ้มสมอง (neurocranium 8 ชิ้น) และกระดูกใบหน้า (viscerocranium 14 ชิ้น) ปกป้องเนื้อสมองและอวัยวะรับความรู้สึกพิเศษ',
    location: 'ส่วนบนสุดของโครงกระดูกแกนกลาง วางตัวบนกระดูกคอชิ้นที่ 1 (Atlas, C1)',
    measurements: 'ความหนาเฉลี่ย 5–8 มม. · ปริมาตรโพรงกะโหลก 1,300–1,500 มล.',
    substructures: ['Frontal bone', 'Parietal bones (2)', 'Temporal bones (2)', 'Occipital bone', 'Sphenoid bone', 'Ethmoid bone', 'Maxilla & Zygomatic bones'],
    relations: ['frontal_lobe','parietal_lobe','occipital_lobe','mandible','cervical_spine','eye_optic'],
    vascular: {
      arterial: 'Middle meningeal artery (แขนง maxillary a.), superficial temporal a., occipital a.',
      venous: 'Diploic veins และ Dural venous sinuses ระบายเข้า Internal jugular vein',
      lymphatic: 'Preauricular, retroauricular และ occipital lymph nodes',
      nerve: 'เยื่อหุ้มสมองและเยื่อหุ้มกระดูกรับความรู้สึกผ่าน Trigeminal nerve (CN V) และ C2–C3',
      links: ['carotid_arteries','jugular_veins']
    },
    physiology: {
      summary: 'ทำหน้าที่เป็นกล่องแข็งปริมาตรคงที่ (Monro–Kellie doctrine) หากเนื้อสมอง เลือด หรือน้ำหล่อสมอง (CSF) เพิ่มปริมาตรขึ้น จะทำให้ความดันในกะโหลก (ICP) สูงขึ้นอย่างรวดเร็ว',
      values: ['ความดันในกะโหลกปกติ (ICP): 5–15 mmHg', 'พื้นที่รอยต่อ Pterion บางที่สุด (~2–3 มม.)'],
      simId: 'neuro'
    },
    clinical: {
      conditions: ['Epidural hematoma (แตกที่ Pterion ฉีกขาด Middle meningeal artery)', 'Basilar skull fracture (Raccoon eyes, Battle sign, CSF rhinorrhea)', 'Craniosynostosis'],
      exam: 'ตรวจคลำรอยยุบ/กดเจ็บ ตรวจ Battle sign หลังใบหู และประเมิน Glasgow Coma Scale (GCS)',
      nl: 'NL Step 1–2: การบาดเจ็บบริเวณขมับ (Pterion) เสี่ยงฉีกขาด Middle meningeal artery ทำให้เกิดเลือดออกเหนือเยื่อหุ้มสมอง (Epidural hematoma) รูปเลนส์นูน (biconvex) พร้อมภาวะ Lucid interval'
    },
    etymology: { roots: ['กรีก kranion = กะโหลกศีรษะ / หมวกเกราะ'], related: ['Craniotomy', 'Intracranial', 'Cranial nerves'] }
  }),

  S({
    id: 'mandible', fma: 'FMA:52748', system: 'skeletal', region: 'head', core: false,
    th: 'กระดูกขากรรไกรล่าง', en: 'Mandible', la: 'Mandibula',
    summary: 'กระดูกใบหน้าเพียงชิ้นเดียวที่เคลื่อนไหวได้ เป็นกระดูกที่แข็งแรงและใหญ่ที่สุดของใบหน้า เชื่อมต่อกับกระดูกขมับผ่านข้อต่อขากรรไกร (TMJ)',
    location: 'ส่วนล่างของใบหน้า รองรับฟันล่าง 16 ซี่',
    measurements: 'มุมขากรรไกร (Gonial angle) เฉลี่ย 115–125° ในผู้ใหญ่',
    substructures: ['Body of mandible', 'Ramus', 'Condylar process (TMJ)', 'Coronoid process', 'Mental foramen'],
    relations: ['skull_cranium','masseter_temporalis','tongue_gustatory'],
    vascular: {
      arterial: 'Inferior alveolar artery (แขนงจาก Maxillary artery)',
      venous: 'Inferior alveolar vein → Pterygoid venous plexus',
      lymphatic: 'Submental และ Submandibular lymph nodes',
      nerve: 'Inferior alveolar nerve และ Mental nerve (แขนง Mandibular nerve, CN V3)',
      links: ['carotid_arteries']
    },
    physiology: { summary: 'ทำหน้าที่เป็นคานเคลื่อนไหวสำหรับการเคี้ยว (mastication) และการออกเสียงพูด โดยรับแรงกัดได้มากกว่า 500 นิวตัน', values: ['ระยะอ้าปากปกติ: 40–55 มม. (3 นิ้วมือ)'], simId: null },
    clinical: {
      conditions: ['TMJ dislocation (ขากรรไกรค้างขณะอ้าปากกว้าง)', 'Mandibular fracture (มักหัก 2 ตำแหน่งแบบวงแหวน)', 'Osteonecrosis of the jaw'],
      exam: 'คลำข้อต่อ TMJ หน้าติ่งหูขณะอ้า-หุบปาก ประเมินอาการชาคาง (Mental nerve injury)',
      nl: 'NL Step 1–3: การฉีดยาชา Inferior alveolar nerve block บริเวณ Lingula เพื่อทำหัตถการฟันล่าง และภาวะ TMJ anterior dislocation ที่ต้องดึงลงล่างและดันกลับหลัง'
    },
    etymology: { roots: ['ละติน mandere = เคี้ยว + -bula = เครื่องมือ'], related: ['Mandibular nerve', 'Submandibular gland'] }
  }),

  S({
    id: 'cervical_spine', fma: 'FMA:72063', system: 'skeletal', region: 'neck',
    th: 'กระดูกสันหลังส่วนคอ (C1–C7)', en: 'Cervical Vertebrae (C1–C7)', la: 'Vertebrae cervicales',
    summary: 'กระดูกสันหลัง 7 ชิ้นบริเวณลำคอ มีเอกลักษณ์คือรูข้างกระดูก (transverse foramina) ให้หลอดเลือดแดง Vertebral artery ลอดผ่านขึ้นไปเลี้ยงสมองส่วนหลัง',
    location: 'ลำคอด้านหลัง โค้งเว้าไปด้านหน้า (Cervical lordosis) ระหว่างฐานกะโหลกกับ T1',
    measurements: 'C1 (Atlas) รองรับการพยักหน้า · C2 (Axis) มีปุ่ม Dens รองรับการหันศีรษะ ~50%',
    substructures: ['C1 Atlas', 'C2 Axis (Odontoid process / Dens)', 'C3–C6 typical cervical vertebrae', 'C7 Vertebra prominens', 'Transverse foramina'],
    relations: ['skull_cranium','spinal_cord','thoracic_spine','phrenic_nerve','carotid_arteries','scm_neck'],
    vascular: {
      arterial: 'Vertebral artery และ Ascending cervical artery',
      venous: 'Internal & External vertebral venous plexuses',
      lymphatic: 'Deep cervical lymph nodes',
      nerve: 'Sinuvertebral nerves และเส้นประสาทคอ C1–C8 ลอดออกทาง Intervertebral foramina',
      links: ['spinal_cord','phrenic_nerve']
    },
    physiology: { summary: 'ให้ความยืดหยุ่นสูงสุดของแนวกระดูกสันหลังเพื่อหันทิศทางตาและหู พร้อมปกป้องไขสันหลังส่วนคอที่ควบคุมการหายใจและแขนขาทั้งสี่', values: ['การก้ม-เงยคอ: ~90–110°', 'การหมุนคอ: ~70–80° ต่อข้าง'], simId: null },
    clinical: {
      conditions: ['Hangman fracture (C2) และ Jefferson burst fracture (C1)', 'Cervical radiculopathy / Disc herniation (C5–C6, C6–C7)', 'Atlantoaxial subluxation ในโรคข้ออักเสบรูมาตอยด์'],
      exam: 'Spurling test ประเมินการกดทับรากประสาทคอ · หลัก C-spine immobilization ในผู้ป่วยอุบัติเหตุ',
      nl: 'NL Step 1–3: การบาดเจ็บไขสันหลังเหนือระดับ C3–C5 ("C3, 4, 5 keeps the diaphragm alive") ทำให้หยุดหายใจทันทีจาก Phrenic nerve paralysis'
    },
    etymology: { roots: ['ละติน cervix = คอ / ต้นคอ', 'vertere = หมุน'], related: ['Cervicalgia', 'Cervical plexus'] }
  }),

  S({
    id: 'thoracic_spine', fma: 'FMA:9139', system: 'skeletal', region: 'thorax',
    th: 'กระดูกสันหลังส่วนอก (T1–T12)', en: 'Thoracic Vertebrae (T1–T12)', la: 'Vertebrae thoracicae',
    summary: 'กระดูกสันหลัง 12 ชิ้นที่มีแอ่งข้อต่อสำหรับยึดกับกระดูกซี่โครง (costal facets) โค้งนูนไปด้านหลัง (Thoracic kyphosis) เพื่อเพิ่มปริมาตรช่องอก',
    location: 'หลังส่วนบนและกลาง เชื่อมต่อกับซี่โครง 12 คู่',
    measurements: 'ช่องไขสันหลังส่วนอกแคบกว่าส่วนคอและเอว มี spinous process ลาดเฉียงลงล่าง',
    substructures: ['Vertebral body (รูปหัวใจ)', 'Superior & Inferior costal facets', 'Transverse costal facets', 'Long downward spinous processes'],
    relations: ['rib_cage','cervical_spine','lumbar_spine','spinal_cord','thoracic_abdominal_aorta','intervertebral_discs'],
    vascular: {
      arterial: 'Posterior intercostal arteries (แขนงจาก Thoracic aorta)',
      venous: 'Azygos & Hemiazygos venous systems + Batson vertebral plexus',
      lymphatic: 'Posterior mediastinal lymph nodes',
      nerve: 'Thoracic spinal nerves T1–T12 (Intercostal nerves & Sympathetic chain T1–L2)',
      links: ['thoracic_abdominal_aorta','spinal_cord']
    },
    physiology: { summary: 'เป็นแกนกลางที่มั่นคงถ่ายน้ำหนักส่วนบนและยึดเกาะกรงซี่โครง ปกป้องไขสันหลังส่วนอกและศูนย์ประสาท Sympathetic outflow (T1–L2)', values: ['มุม Kyphosis ปกติ: 20–40°'], simId: null },
    clinical: {
      conditions: ['Osteoporotic wedge compression fracture', 'Thoracic kyphosis / Scoliosis', 'Pott disease (วัณโรคกระดูกสันหลังส่วนอกล่าง)'],
      exam: 'Adam forward bend test ตรวจกระดูกสันหลังคด และเคาะแนว spinous process หากรณีติดเชื้อ/กระดูกยุบ',
      nl: 'NL Step 2: ภาวะมะเร็งแพร่กระจาย (เต้านม ปอด ต่อมลูกหมาก) ผ่าน Batson valveless venous plexus กดทับไขสันหลังส่วนอก (Spinal cord compression) เป็นภาวะฉุกเฉิน'
    },
    etymology: { roots: ['กรีก thorax = เกราะอก / ทรวงอก'], related: ['Thoracotomy', 'Thoracic duct'] }
  }),

  S({
    id: 'lumbar_spine', fma: 'FMA:9921', system: 'skeletal', region: 'abdomen',
    th: 'กระดูกสันหลังส่วนเอว (L1–L5)', en: 'Lumbar Vertebrae (L1–L5)', la: 'Vertebrae lumbales',
    summary: 'กระดูกสันหลังขนาดใหญ่และหนาที่สุด 5 ชิ้น รับน้ำหนักส่วนใหญ่ของร่างกายส่วนบน โค้งเว้าไปด้านหน้า (Lumbar lordosis)',
    location: 'บั้นเอวด้านหลัง เหนือกระดูกกระเบนเหน็บ (S1)',
    measurements: 'ปลายไขสันหลัง (Conus medullaris) สิ้นสุดที่ระดับ L1–L2 ในผู้ใหญ่',
    substructures: ['Kidney-shaped vertebral body', 'Quadrilateral spinous processes', 'Facet joints (sagittal orientation)', 'Cauda equina canal'],
    relations: ['thoracic_spine','sacrum_coccyx','intervertebral_discs','spinal_cord','sciatic_femoral_nerve','left_kidney','right_kidney'],
    vascular: {
      arterial: 'Lumbar arteries (4 คู่จาก Abdominal aorta)',
      venous: 'Lumbar veins → Inferior vena cava และ Ascending lumbar veins',
      lymphatic: 'Para-aortic (Lumbar) lymph nodes',
      nerve: 'Lumbar spinal nerves L1–L5 (Lumbar plexus & Cauda equina)',
      links: ['thoracic_abdominal_aorta','inferior_vena_cava','sciatic_femoral_nerve']
    },
    physiology: { summary: 'รับแรงกดแนวแกนสูงที่สุดในร่างกาย และเอื้อต่อการก้ม-แอ่นตัว (flexion/extension) ขณะจำกัดการบิดตัวเพื่อป้องกันหมอนรองกระดูกฉีก', values: ['จุดเจาะน้ำไขสันหลัง (LP) ที่ปลอดภัย: ช่อง L3–L4 หรือ L4–L5 (ระดับ Iliac crest)'], simId: null },
    clinical: {
      conditions: ['Lumbar disc herniation (พบบ่อยสุดที่ L4–L5 และ L5–S1 กดราก L5/S1)', 'Cauda equina syndrome (ชาบริเวณอานม้า กลั้นปัสสาวะไม่ได้)', 'Lumbar spinal stenosis & Spondylolisthesis'],
      exam: 'Straight Leg Raise (SLR) test · ตรวจรีเฟล็กซ์เข่า (L4) และข้อเท้า (S1)',
      nl: 'NL Step 1–3: การทำ Lumbar puncture ที่ L3–L4 / L4–L5 ลอดผ่านชั้น Skin → Subcutaneous → Supraspinous → Interspinous → Ligamentum flavum → Epidural → Dura → Arachnoid → Subarachnoid space'
    },
    etymology: { roots: ['ละติน lumbus = บั้นเอว'], related: ['Lumbago', 'Lumbar puncture'] }
  }),

  S({
    id: 'sacrum_coccyx', fma: 'FMA:16202', system: 'skeletal', region: 'pelvis', core: false,
    th: 'กระดูกกระเบนเหน็บและก้นกบ', en: 'Sacrum & Coccyx', la: 'Os sacrum et Os coccygis',
    summary: 'กระดูกสามเหลี่ยมที่เกิดจากการเชื่อมรวมของกระดูก S1–S5 เชื่อมแกนสันหลังเข้ากับเชิงกรานผ่านข้อต่อ Sacroiliac (SI joint) พร้อมกระดูกก้นกบด้านล่างสุด',
    location: 'ผนังด้านหลังของอุ้งเชิงกรานระหว่างกระดูก Ilium ทั้งสองข้าง',
    measurements: 'มีรูประสาทหน้า-หลัง 4 คู่ (Sacral foramina) และช่องเปิด Sacral hiatus ด้านล่าง',
    substructures: ['Sacral promontory', 'Ala of sacrum', 'Sacral foramina (S1–S4)', 'Sacral hiatus', 'Coccyx (Co1–Co4)'],
    relations: ['lumbar_spine','pelvic_girdle','rectum_anus','sciatic_femoral_nerve'],
    vascular: {
      arterial: 'Median sacral artery และ Lateral sacral arteries (จาก Internal iliac a.)',
      venous: 'Sacral venous plexus',
      lymphatic: 'Internal iliac และ Sacral lymph nodes',
      nerve: 'Sacral plexus (S1–S4), Pudendal nerve (S2–S4) และ Pelvic splanchnic parasympathetic nerves',
      links: ['sciatic_femoral_nerve']
    },
    physiology: { summary: 'ถ่ายน้ำหนักจากแนวกระดูกสันหลังลงสู่เชิงกรานและขาทั้งสองข้าง และเป็นจุดยึดของกล้ามเนื้ออุ้งเชิงกราน', values: ['S2–S4 ควบคุมการขับถ่ายปัสสาวะ-อุจจาระ'], simId: null },
    clinical: {
      conditions: ['Sacroiliitis (Ankylosing spondylitis)', 'Caudal epidural anesthesia ผ่าน Sacral hiatus', 'Coccydynia จากการหกล้มก้นกระแทก'],
      exam: 'FABER test / Gaenslen test ประเมินอาการปวดข้อ SI joint',
      nl: 'NL Step 1: กลุ่มรากประสาท S2–S4 ("S2, 3, 4 keeps the pee off the floor") ควบคุมการหดตัวของกระเพาะปัสสาวะและหูรูด'
    },
    etymology: { roots: ['ละติน os sacrum = กระดูกศักดิ์สิทธิ์', 'กรีก kokkyx = นกคักคู (รูปร่างคล้ายจะงอยปาก)'], related: ['Sacroiliac', 'Sacralization'] }
  }),

  S({
    id: 'sternum', fma: 'FMA:7485', system: 'skeletal', region: 'thorax',
    th: 'กระดูกสันอก', en: 'Sternum', la: 'Sternum',
    summary: 'กระดูกแบนรูปดาบกลางหน้าอก แบ่งเป็น 3 ส่วน ได้แก่ Manubrium, Body และ Xiphoid process เป็นเกราะหน้าให้หัวใจและเป็นแหล่งไขกระดูกแดงตลอดชีวิต',
    location: 'แนวกึ่งกลางด้านหน้าของทรวงอก ระดับ T2–T10',
    measurements: 'Sternal angle (Angle of Louis) อยู่ที่รอยต่อ Manubrium–Body ตรงกับซี่โครงคู่ที่ 2 และระดับ T4/T5',
    substructures: ['Jugular (Suprasternal) notch', 'Manubrium', 'Sternal angle (Angle of Louis)', 'Body of sternum', 'Xiphoid process'],
    relations: ['rib_cage','clavicle','heart_right_ventricle','thymus','aortic_arch','pectoralis_major'],
    vascular: {
      arterial: 'Internal thoracic (mammary) arteries ทั้งซ้าย-ขวา',
      venous: 'Internal thoracic veins',
      lymphatic: 'Parasternal lymph nodes',
      nerve: 'Anterior cutaneous branches ของ Intercostal nerves T2–T6',
      links: ['aortic_arch']
    },
    physiology: { summary: 'ปิดวงแหวนกรงซี่โครงด้านหน้า ปกป้องหัวใจและหลอดเลือดใหญ่ และคงหน้าที่สร้างเม็ดเลือดในไขกระดูกแดงแม้ในผู้ใหญ่', values: ['ตำแหน่งกดหน้าอกทำ CPR: ครึ่งล่างของ Body of sternum ลึก 5–6 ซม.'], simId: null },
    clinical: {
      conditions: ['Median sternotomy ในการผ่าตัดหัวใจเปิด', 'Pectus excavatum / carinatum', 'Costochondritis (เจ็บหน้าอกกดเจ็บตามรอยต่อกระดูกอ่อนซี่โครง)'],
      exam: 'ใช้ Sternal angle เป็นจุดตั้งต้นนับช่องซี่โครงที่ 2 (2nd ICS) เพื่อฟังเสียงลิ้นหัวใจ Aortic และ Pulmonic',
      nl: 'NL Step 1–3: ระดับ Sternal angle (T4/T5) เป็นจุดสำคัญของทรวงอก: จุดสิ้นสุดของ Aortic arch, จุดแยก Trachea (Carina), และจุดแบ่ง Superior/Inferior mediastinum'
    },
    etymology: { roots: ['กรีก sternon = หน้าอก / แผ่นอก'], related: ['Sternotomy', 'Sternocleidomastoid', 'Substernal'] }
  }),

  S({
    id: 'rib_cage', fma: 'FMA:7574', system: 'skeletal', region: 'thorax',
    th: 'กรงซี่โครง (12 คู่)', en: 'Thoracic Rib Cage (12 Pairs)', la: 'Cavea thoracis / Costae',
    summary: 'กระดูกซี่โครงโค้ง 12 คู่ แบ่งเป็นซี่โครงแท้ (คู่ที่ 1–7 ยึดสันอกโดยตรง), ซี่โครงเทียม (8–10 ยึดผ่านกระดูกอ่อนซี่ที่ 7) และซี่โครงลอย (11–12)',
    location: 'ล้อมรอบช่องอก ปกป้องปอด หัวใจ และส่วนบนของตับกับม้าม',
    measurements: 'ร่องใต้ซี่โครง (Costal groove) บรรจุชุด VAN (Vein, Artery, Nerve) เรียงจากบนลงล่าง',
    substructures: ['True ribs (1–7)', 'False ribs (8–10)', 'Floating ribs (11–12)', 'Costal cartilages', 'Subcostal neurovascular groove (VAN)'],
    relations: ['sternum','thoracic_spine','right_lung','left_lung','heart_left_ventricle','diaphragm','liver','spleen'],
    vascular: {
      arterial: 'Anterior & Posterior intercostal arteries',
      venous: 'Intercostal veins → Azygos system และ Internal thoracic veins',
      lymphatic: 'Intercostal & Parasternal lymph nodes',
      nerve: 'Intercostal nerves (T1–T11) และ Subcostal nerve (T12)',
      links: ['thoracic_abdominal_aorta']
    },
    physiology: { summary: 'เคลื่อนไหวยกขึ้นแบบ "คันโยกปั๊มน้ำ (Pump-handle)" และ "หูหิ้วถัง (Bucket-handle)" เพื่อขยายปริมาตรช่องอกเวลาหายใจเข้า', values: ['ซี่โครงที่ 1–7 ขยายแนวหน้า-หลัง · ซี่โครงที่ 7–10 ขยายแนวข้าง'], simId: 'respiratory' },
    clinical: {
      conditions: ['Flail chest (ซี่โครงหัก ≥3 ซี่ต่อเนื่อง ซี่ละ ≥2 ตำแหน่ง เกิด paradoxical breathing)', 'ซี่โครงที่ 9–11 ซ้ายหัก → เสี่ยงม้ามแตก · ขวาหัก → เสี่ยงตับฉีก', 'Rib notching ใน Coarctation of the aorta'],
      exam: 'เจาะระบายช่องเยื่อหุ้มปอด (Thoracentesis / ICD) ต้องแทงชิด "ขอบบนของซี่โครงล่าง" เสมอเพื่อเลี่ยงชุดหลอดเลือด-เส้นประสาท VAN ใต้ขอบซี่โครงบน',
      nl: 'NL Step 1–3: ตำแหน่งปลอดภัยสำหรับ Needle decompression ใน Tension pneumothorax (4th–5th ICS anterior/mid-axillary line หรือ 2nd ICS midclavicular line เหนือขอบบนซี่โครง)'
    },
    etymology: { roots: ['ละติน costa = ซี่โครง / ด้านข้าง'], related: ['Intercostal', 'Costochondritis', 'Subcostal'] }
  }),

  S({
    id: 'clavicle', fma: 'FMA:13321', system: 'skeletal', region: 'upper_limb', core: false,
    th: 'กระดูกไหปลาร้า', en: 'Clavicle (Collarbone)', la: 'Clavicula',
    summary: 'กระดูกรูปตัว S แนวนอนเพียงชิ้นเดียวที่เชื่อมรยางค์บนเข้ากับโครงกระดูกแกนกลาง (sternoclavicular joint) เป็นกระดูกที่สร้างตัวเร็วที่สุดในทารกในครรภ์และหักบ่อยที่สุดในมนุษย์',
    location: 'ฐานคอด้านหน้าเหนือซี่โครงคู่ที่ 1 เชื่อมระหว่าง Manubrium กับ Acromion ของสะบัก',
    measurements: 'ยาวเฉลี่ย 14–16 ซม. · จุดอ่อนสุดคือรอยต่อ 1/3 กลางกับ 1/3 นอก',
    substructures: ['Sternal end', 'Shaft (S-curve)', 'Acromial end', 'Conoid tubercle'],
    relations: ['sternum','scapula','subclavian_brachial_artery','brachial_plexus_nerves','scm_neck','deltoid'],
    vascular: {
      arterial: 'Suprascapular และ Thoracoacromial arteries',
      venous: 'Subclavian vein ทอดชิดด้านหลัง-ล่างของไหปลาร้า',
      lymphatic: 'Supraclavicular & Infraclavicular lymph nodes',
      nerve: 'Supraclavicular nerves (C3–C4)',
      links: ['subclavian_brachial_artery','upper_limb_veins','brachial_plexus_nerves']
    },
    physiology: { summary: 'ทำหน้าที่เป็นค้ำยัน (strut) ดันข้อไหล่ออกด้านข้างให้แขนแกว่งได้อิสระ และถ่ายแรงกระแทกจากมือสู่ลำตัว', values: ['ตำแหน่งหักพบบ่อยสุด: Middle third (~80%)'], simId: null },
    clinical: {
      conditions: ['Midshaft clavicle fracture (ปลายในถูก SCM ดึงขึ้น ปลายนอกตกจากน้ำหนักแขน)', 'Subclavian central line insertion ใต้ไหปลาร้า', 'AC joint separation'],
      exam: 'ต้องตรวจชีพจร Radial และประเมิน Brachial plexus เสมอในผู้ป่วยไหปลาร้าหัก',
      nl: 'NL Step 1–2: ต่อมน้ำเหลือง Virchow node เหนือไหปลาร้าซ้าย (Left supraclavicular) โตเป็นสัญญาณบ่งชี้มะเร็งช่องท้อง/กระเพาะอาหารที่ลามผ่าน Thoracic duct'
    },
    etymology: { roots: ['ละติน clavis = กุญแจขนาดเล็ก (รูปโค้งเหมือนลูกกุญแจโบราณ)'], related: ['Subclavian', 'Supraclavicular'] }
  }),

  S({
    id: 'scapula', fma: 'FMA:13394', system: 'skeletal', region: 'upper_limb', core: false,
    th: 'กระดูกสะบัก', en: 'Scapula (Shoulder Blade)', la: 'Scapula',
    summary: 'กระดูกแบนรูปสามเหลี่ยมด้านหลังทรวงอก มีเบ้าข้อไหล่ตื้น (Glenoid cavity) และสันสะบัก (Spine of scapula) เป็นฐานเกาะของกล้ามเนื้อถึง 17 มัด',
    location: 'ด้านหลังซี่โครงคู่ที่ 2–7 เคลื่อนไถลบนผนังทรวงอก (Scapulothoracic rhythm)',
    measurements: 'อัตราส่วน Scapulohumeral rhythm = 2:1 (ไหล่กาง 180° มาจากข้อไหล่ 120° + สะบักหมุน 60°)',
    substructures: ['Glenoid cavity', 'Spine of scapula', 'Acromion', 'Coracoid process', 'Supraspinous & Infraspinous fossae'],
    relations: ['clavicle','humerus','rotator_cuff','trapezius','deltoid','shoulder_capsule'],
    vascular: {
      arterial: 'Suprascapular, Circumflex scapular และ Dorsal scapular arteries (เกิด anastomoses รอบสะบัก)',
      venous: 'Suprascapular & Subscapular veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'Suprascapular nerve, Long thoracic nerve (Serratus anterior) และ Dorsal scapular nerve',
      links: ['brachial_plexus_nerves']
    },
    physiology: { summary: 'หมุนปรับทิศทางเบ้า Glenoid ให้รองรับหัวกระดูกต้นแขนได้อย่างต่อเนื่องตลอดพิสัยการยกแขน', values: ['ฐานยึดกล้ามเนื้อ 17 มัด'], simId: null },
    clinical: {
      conditions: ['Winged scapula (สะบักกางออกจากการบาดเจ็บ Long thoracic nerve → Serratus anterior อ่อนแรง)', 'Subacromial impingement syndrome'],
      exam: 'ให้ผู้ป่วยดันกำแพงด้วยมือสองข้างเพื่อตรวจ Winged scapula',
      nl: 'NL Step 1: การบาดเจ็บ Long thoracic nerve (C5–C7) ระหว่างผ่าตัดเลาะต่อมน้ำเหลืองรักแร้หรือแทงสาย ICD ทำให้เกิด Winged scapula และกางแขนเกินแนวราบไม่ได้'
    },
    etymology: { roots: ['ละติน scapula = ไหล่ / พลั่วตัก'], related: ['Scapular', 'Subscapularis', 'Supraspinatus'] }
  }),

  S({
    id: 'humerus', fma: 'FMA:13303', system: 'skeletal', region: 'upper_limb',
    th: 'กระดูกต้นแขน', en: 'Humerus', la: 'Humerus',
    summary: 'กระดูกยาวที่สุดของรยางค์บน มีหัวกลมต่อกับสะบักที่ข้อไหล่ และปลายล่างต่อกับกระดูกเรเดียสและอัลนาที่ข้อศอก มีเส้นประสาทสำคัญ 3 เส้นพาดชิดจุดวิกฤต 3 จุด',
    location: 'ต้นแขนระหว่างข้อไหล่กับข้อศอก',
    measurements: 'ยาวเฉลี่ย 30–34 ซม.',
    substructures: ['Head & Surgical neck', 'Greater & Lesser tubercles', 'Radial (spiral) groove', 'Medial & Lateral epicondyles', 'Trochlea & Capitulum'],
    relations: ['scapula','radius_ulna','deltoid','rotator_cuff','biceps_brachii','triceps_brachii','brachial_plexus_nerves','subclavian_brachial_artery'],
    vascular: {
      arterial: 'Anterior/Posterior circumflex humeral arteries และ Profunda brachii artery',
      venous: 'Brachial veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'Axillary n. (Surgical neck) · Radial n. (Midshaft spiral groove) · Ulnar n. (Medial epicondyle)',
      links: ['subclavian_brachial_artery','brachial_plexus_nerves']
    },
    physiology: { summary: 'ทำหน้าที่เป็นแกนคานส่งผ่านแรงของข้อไหล่และข้อศอกเพื่อวางตำแหน่งมือในพื้นที่ 3 มิติ', values: ['จุดหักสำคัญ 3 ตำแหน่งสัมพันธ์กับ 3 เส้นประสาทหลัก'], simId: null },
    clinical: {
      conditions: ['Surgical neck fracture → Axillary nerve injury (ไหล่ชา กางแขนไม่ได้)', 'Midshaft fracture → Radial nerve injury (Wrist drop ข้อมือตก)', 'Supracondylar fracture ในเด็ก → เสี่ยง Brachial artery & Median nerve (Volkmann contracture)'],
      exam: 'ตรวจการกระดกข้อมือ (Radial), กางไหล่ (Axillary), กางนิ้ว (Ulnar) และชีพจร Radial เสมอ',
      nl: 'NL Step 1–3: กฎจำ 3 จุดหักของ Humerus — "ARM": Surgical neck = Axillary, Midshaft = Radial (Wrist drop), Supracondylar = Median + Brachial a., Medial epicondyle = Ulnar'
    },
    etymology: { roots: ['ละติน umerus / humerus = ต้นแขน / ไหล่'], related: ['Glenohumeral', 'Brachioradialis'] }
  }),

  S({
    id: 'radius_ulna', fma: 'FMA:23463', system: 'skeletal', region: 'upper_limb', core: false,
    th: 'กระดูกปลายแขน (เรเดียสและอัลนา)', en: 'Radius & Ulna', la: 'Radius et Ulna',
    summary: 'กระดูกคู่ขนาน 2 ชิ้นของปลายแขนเชื่อมด้วยแผ่นพังผืด Interosseous membrane โดย Ulna อยู่ด้านใน (ฝั่งนิ้วก้อย) เป็นแกนข้อศอก ส่วน Radius อยู่ด้านนอก (ฝั่งนิ้วโป้ง) เป็นแกนข้อมือและหมุนคว่ำ-หงายมือ',
    location: 'ปลายแขนระหว่างข้อศอกกับข้อมือ',
    measurements: 'พิสัยการคว่ำ-หงายมือ (Pronation–Supination) ประมาณ 160–180°',
    substructures: ['Olecranon process (Ulna)', 'Radial head & neck', 'Interosseous membrane', 'Radial & Ulnar styloid processes'],
    relations: ['humerus','hand_bones','forearm_muscles','radial_ulnar_artery','brachial_plexus_nerves'],
    vascular: {
      arterial: 'Radial, Ulnar และ Anterior/Posterior interosseous arteries',
      venous: 'Radial, Ulnar, Cephalic และ Basilic veins',
      lymphatic: 'Cubital & Axillary lymph nodes',
      nerve: 'Median, Ulnar และ Posterior interosseous (Radial) nerves',
      links: ['radial_ulnar_artery','upper_limb_veins']
    },
    physiology: { summary: 'กระดูกเรเดียสหมุนไขว้เหนืออัลนาทำให้มนุษย์สามารถคว่ำและหงายฝ่ามือได้อย่างคล่องแคล่ว', values: ['80% ของแรงกระแทกจากฝ่ามือส่งผ่านปลายกระดูก Radius'], simId: null },
    clinical: {
      conditions: ['Colles fracture (ปลาย Radius หักงอไปด้านหลังรูปส้อมจากการล้มเอามือยัน)', 'Nursemaid elbow (หัว Radius เคลื่อนในเด็กเล็กจากการดึงแขน)', 'Monteggia & Galeazzi fracture-dislocations'],
      exam: 'คลำจุดกดเจ็บใน Anatomical snuffbox เพื่อแยก Scaphoid fracture',
      nl: 'NL Step 2–3: Colles fracture ในผู้หญิงวัยหมดประจำเดือนที่มีภาวะกระดูกพรุน เกิด dinner-fork deformity'
    },
    etymology: { roots: ['ละติน radius = ซี่ล้อ/รัศมี (หมุนได้)', 'ulna = ศอก/หน่วยวัดศอก'], related: ['Radial pulse', 'Ulnar nerve'] }
  }),

  S({
    id: 'hand_bones', fma: 'FMA:24472', system: 'skeletal', region: 'upper_limb', core: false,
    th: 'กระดูกข้อมือและมือ (27 ชิ้น)', en: 'Hand Bones (Carpals, Metacarpals & Phalanges)', la: 'Ossa manus',
    summary: 'ประกอบด้วยกระดูกข้อมือ 8 ชิ้น (Carpals) ฝ่ามือ 5 ชิ้น (Metacarpals) และนิ้วมือ 14 ชิ้น (Phalanges) ออกแบบมาเพื่อการหยิบจับละเอียดและการประกบนิ้วหัวแม่มือ (Opposition)',
    location: 'ส่วนปลายสุดของรยางค์บน (ข้างละ 27 ชิ้น รวมสองข้าง 54 ชิ้น)',
    measurements: 'คิดเป็นมากกว่า 1 ใน 4 ของจำนวนกระดูกทั้งหมดในร่างกายมนุษย์',
    substructures: ['Scaphoid, Lunate, Triquetrum, Pisiform', 'Trapezium, Trapezoid, Capitate, Hamate', 'Metacarpals I–V', 'Proximal, Middle & Distal phalanges'],
    relations: ['radius_ulna','forearm_muscles','radial_ulnar_artery','brachial_plexus_nerves'],
    vascular: {
      arterial: 'Superficial & Deep palmar arches (จาก Radial & Ulnar arteries)',
      venous: 'Dorsal venous network of hand',
      lymphatic: 'Supratrochlear & Axillary lymph nodes',
      nerve: 'Median nerve (3.5 นิ้วด้านโป้ง), Ulnar nerve (1.5 นิ้วด้านก้อย), Radial nerve (หลังมือ)',
      links: ['radial_ulnar_artery','brachial_plexus_nerves']
    },
    physiology: { summary: 'ข้อต่อ Saddle joint ที่ฐานนิ้วหัวแม่มือ (1st CMC) ช่วยให้มนุษย์ใช้นิ้วโป้งประกบทุกนิ้วเพื่อใช้เครื่องมือได้แม่นยำ', values: ['กระดูกข้อมือที่หักบ่อยที่สุด: Scaphoid (~70%)'], simId: null },
    clinical: {
      conditions: ['Scaphoid fracture → เสี่ยง Avascular necrosis (เลือดเลี้ยงไหลย้อนจากปลายมาต้น)', 'Boxer fracture (คอกระดูก Metacarpal ที่ 5)', 'Carpal tunnel syndrome (กด Median nerve)'],
      exam: 'Allen test ตรวจการไหลเวียนคู่ Radial/Ulnar · Phalen & Tinel signs ตรวจ Carpal tunnel',
      nl: 'NL Step 1–2: กดเจ็บใน Anatomical snuffbox แม้ภาพเอกซเรย์วันแรกปกติ ต้องใส่เฝือก thumb spica และเอกซเรย์ซ้ำใน 10–14 วันเพื่อป้องกัน Scaphoid AVN'
    },
    etymology: { roots: ['กรีก karpos = ข้อมือ', 'phalanx = แถวทหาร'], related: ['Carpal tunnel', 'Metacarpophalangeal'] }
  }),

  S({
    id: 'pelvic_girdle', fma: 'FMA:16581', system: 'skeletal', region: 'pelvis',
    th: 'กระดูกเชิงกราน', en: 'Pelvic Girdle (Hip Bones)', la: 'Cingulum pelvicum / Os coxae',
    summary: 'วงแหวนกระดูกขนาดใหญ่ประกอบด้วยกระดูกสะโพกสองข้าง (Ilium, Ischium, Pubis เชื่อมกันที่เบ้า Acetabulum) แสดงความแตกต่างระหว่างเพศชัดเจน: เชิงกรานหญิงกว้าง ตื้น และมุมใต้หัวหน่าวกว้างกว่าเพื่อรองรับการคลอด',
    location: 'ฐานลำตัวเชื่อมระหว่างกระดูกกระเบนเหน็บกับกระดูกต้นขาทั้งสองข้าง',
    measurements: 'มุม Subpubic angle: ชาย <70° · หญิง >80–90°',
    substructures: ['Ilium & Iliac crest (ระดับ L4)', 'Ischium & Ischial tuberosity', 'Pubis & Pubic symphysis', 'Acetabulum', 'Obturator foramen'],
    relations: ['sacrum_coccyx','femur','urinary_bladder','uterus','prostate','iliac_femoral_artery','gluteus_maximus'],
    vascular: {
      arterial: 'Internal & External iliac arteries, Obturator & Gluteal arteries',
      venous: 'Rich pelvic venous plexus (เสี่ยงเลือดออกมากในกระดูกเชิงกรานหัก)',
      lymphatic: 'External & Internal iliac lymph nodes',
      nerve: 'Lumbosacral plexus, Obturator, Femoral, Sciatic & Pudendal nerves',
      links: ['iliac_femoral_artery','lower_limb_veins','sciatic_femoral_nerve']
    },
    physiology: { summary: 'ถ่ายน้ำหนักร่างกายจากแนวกระดูกสันหลังลงสู่ขาทั้งสองข้าง ปกป้องอวัยวะอุ้งเชิงกราน และเป็นช่องทางคลอดในเพศหญิง', values: ['Ilium เป็นแหล่งเจาะไขกระดูก (Bone marrow biopsy) มาตรฐานที่ PSIS'], simId: null },
    clinical: {
      conditions: ['Open-book pelvic fracture (เลือดออกรุนแรงในช่องหลังเยื่อบุช่องท้องจนช็อก)', 'Cephalopelvic disproportion (CPD) ในสูติศาสตร์', 'Pelvic ring disruption'],
      exam: 'ใช้ Iliac crest (Tuffier line) หาระดับ L4 · ตรวจการบาดเจ็บท่อปัสสาวะหากมีเลือดออกปลายท่อปัสสาวะในเชิงกรานหัก',
      nl: 'NL Step 2–3: กระดูกเชิงกรานหักแบบไม่เสถียร ต้องรัด Pelvic binder ระดับ Greater trochanter ทันทีเพื่อลดปริมาตรเลือดออก'
    },
    etymology: { roots: ['ละติน pelvis = อ่าง / กะละมัง'], related: ['Pelvimetry', 'Pelvic inflammatory disease'] }
  }),

  S({
    id: 'femur', fma: 'FMA:9611', system: 'skeletal', region: 'lower_limb',
    th: 'กระดูกต้นขา', en: 'Femur', la: 'Femur',
    summary: 'กระดูกที่ยาว หนา และแข็งแรงที่สุดในร่างกายมนุษย์ เชื่อมข้อสะโพก (ball-and-socket) ลงสู่ข้อเข่า มีมุมคอสะโพก (Neck–shaft angle ~125°) ช่วยกระจายแรง',
    location: 'ต้นขาทั้งสองข้าง จากเบ้า Acetabulum ถึงข้อเข่า',
    measurements: 'ยาวเฉลี่ย ~26% ของส่วนสูง (ราว 43–47 ซม.)',
    substructures: ['Femoral head & Fovea capitis', 'Femoral neck', 'Greater & Lesser trochanters', 'Linea aspera', 'Medial & Lateral condyles'],
    relations: ['pelvic_girdle','patella','tibia_fibula','quadriceps','hamstrings','gluteus_maximus','iliac_femoral_artery'],
    vascular: {
      arterial: 'Medial & Lateral circumflex femoral arteries (เลี้ยงหัวกระดูกต้นขา), Profunda femoris a.',
      venous: 'Femoral & Profunda femoris veins',
      lymphatic: 'Deep inguinal lymph nodes',
      nerve: 'Femoral, Obturator และ Sciatic nerves (Hilton law)',
      links: ['iliac_femoral_artery','lower_limb_veins','sciatic_femoral_nerve']
    },
    physiology: { summary: 'รับแรงกดสูงถึง 3–5 เท่าของน้ำหนักตัวขณะเดินและวิ่ง ลำกระดูกเอียงเข้าด้านในเล็กน้อย (Q-angle) ให้เข่าอยู่ใต้จุดศูนย์ถ่วง', values: ['Neck-shaft angle ปกติ: 120–135°'], simId: null },
    clinical: {
      conditions: ['Femoral neck fracture (ขาหดสั้นและหมุนออกนอก เสี่ยงหัวกระดูกตายจากขาดเลือด Medial circumflex femoral a.)', 'Femoral shaft fracture → เสียเลือดได้ถึง 1–1.5 ลิตร และเสี่ยง Fat embolism syndrome'],
      exam: 'ดูลักษณะขาหดสั้นและ External rotation ในผู้สูงอายุที่ล้มสะโพกกระแทก',
      nl: 'NL Step 1–3: หัวกระดูกต้นขาผู้ใหญ่ได้รับเลือดหลักจาก Medial circumflex femoral artery (แขนง Profunda femoris) การหักในแคปซูลข้อจึงมีโอกาสเกิด Avascular necrosis สูง'
    },
    etymology: { roots: ['ละติน femur = ต้นขา'], related: ['Femoral artery', 'Quadriceps femoris'] }
  }),

  S({
    id: 'patella', fma: 'FMA:24485', system: 'skeletal', region: 'lower_limb', core: false,
    th: 'กระดูกสะบ้า', en: 'Patella (Kneecap)', la: 'Patella',
    summary: 'กระดูกในเอ็น (Sesamoid bone) ขนาดใหญ่ที่สุดในร่างกาย ฝังอยู่ในเอ็นกล้ามเนื้อ Quadriceps เพิ่มแรงงัดในการเหยียดเข่าได้มากถึง 30%',
    location: 'ด้านหน้าข้อเข่า เลื่อนขึ้นลงบนร่อง Trochlear groove ของกระดูกต้นขา',
    measurements: 'กว้าง ~4.5 ซม. · หนา ~2 ซม. มีกระดูกอ่อนผิวข้อหนาที่สุดในร่างกาย (4–6 มม.)',
    substructures: ['Base & Apex of patella', 'Medial & Lateral articular facets', 'Patellar tendon'],
    relations: ['femur','tibia_fibula','quadriceps','knee_ligaments'],
    vascular: {
      arterial: 'Genicular arterial anastomosis รอบข้อเข่า',
      venous: 'Genicular veins → Popliteal vein',
      lymphatic: 'Popliteal & Deep inguinal lymph nodes',
      nerve: 'Femoral nerve (L2–L4)',
      links: ['iliac_femoral_artery']
    },
    physiology: { summary: 'เพิ่มแขนโมเมนต์ (lever arm) ให้กล้ามเนื้อ Quadriceps ช่วยเหยียดเข่าขึ้นบันได ลุกนั่ง และปกป้องข้อเข่าด้านหน้า', values: ['แรงกดสะบ้าขณะขึ้นบันได ≈ 3.3 เท่าของน้ำหนักตัว'], simId: null },
    clinical: {
      conditions: ['Lateral patellar dislocation (มักเคลื่อนออกด้านนอก)', 'Patellofemoral pain syndrome (Runner knee)', 'Prepatellar bursitis'],
      exam: 'Apprehension test · เคาะ Patellar tendon ตรวจรีเฟล็กซ์ L3–L4',
      nl: 'NL Step 1–2: กล้ามเนื้อ Vastus medialis obliquus (VMO) ช่วยดึงสะบ้าเข้าด้านในเพื่อป้องกันการเคลื่อนหลุดออกด้านนอก'
    },
    etymology: { roots: ['ละติน patella = จานตื้นเล็ก ๆ'], related: ['Patellar reflex', 'Patellofemoral'] }
  }),

  S({
    id: 'tibia_fibula', fma: 'FMA:24476', system: 'skeletal', region: 'lower_limb',
    th: 'กระดูกหน้าแข้งและกระดูกน่อง', en: 'Tibia & Fibula', la: 'Tibia et Fibula',
    summary: 'กระดูกหน้าแข้ง (Tibia) รับน้ำหนักร่างกายกว่า 85% เชื่อมเข่ากับข้อเท้า ส่วนกระดูกน่อง (Fibula) อยู่ด้านนอก เป็นจุดเกาะกล้ามเนื้อและสร้างตาตุ่มนอกช่วยเสถียรภาพข้อเท้า',
    location: 'ขาส่วนล่างระหว่างข้อเข่ากับข้อเท้า',
    measurements: 'Tibia อยู่ชิดผิวหนังด้านหน้า (Shin) จึงเกิดแผลเปิดกระดูกหัก (Open fracture) ได้ง่าย',
    substructures: ['Tibial plateau', 'Tibial tuberosity', 'Medial malleolus (Tibia)', 'Fibular head & neck', 'Lateral malleolus (Fibula)'],
    relations: ['femur','patella','foot_bones','gastrocnemius_soleus','knee_ligaments','achilles_tendon','sciatic_femoral_nerve'],
    vascular: {
      arterial: 'Anterior & Posterior tibial arteries และ Fibular (Peroneal) artery',
      venous: 'Tibial veins และ Great/Small saphenous veins',
      lymphatic: 'Popliteal & Inguinal lymph nodes',
      nerve: 'Common fibular (peroneal) nerve พันรอบคอ Fibula · Tibial nerve ด้านหลัง',
      links: ['iliac_femoral_artery','lower_limb_veins','sciatic_femoral_nerve']
    },
    physiology: { summary: 'รับแรงกระแทกจากการยืนเดินวิ่ง และรวมกับเอ็น Tibiofibular สร้างเบ้าข้อเท้า (Ankle mortise) โอบกระดูก Talus', values: ['ปลายล่าง Tibia มีเลือดเลี้ยงน้อยกว่าส่วนอื่นจึงติดช้าเมื่อหัก'], simId: null },
    clinical: {
      conditions: ['Common fibular nerve injury ที่คอ Fibula → Foot drop (กระดกเท้าไม่ได้ เดินยกเข่าสูง)', 'Acute compartment syndrome ที่ขาล่าง (5Ps: Pain out of proportion, Pressure, Paresthesia, Pallor, Pulselessness)', 'Osgood-Schlatter disease ที่ Tibial tuberosity'],
      exam: 'ตรวจกระดกปลายเท้า (Deep fibular n.) และการคลำชีพจร Dorsalis pedis / Posterior tibial',
      nl: 'NL Step 1–3: อาการปวดรุนแรงเกินสัดส่วนและปวดมากเมื่อยืดนิ้วเท้า (Passive stretch pain) หลังกระดูกหน้าแข้งหัก เป็นสัญญาณเตือน Acute compartment syndrome ต้องทำ Emergency fasciotomy'
    },
    etymology: { roots: ['ละติน tibia = ขลุ่ยแข้ง', 'fibula = เข็มกลัดผ้าโบราณ'], related: ['Tibialis anterior', 'Peroneal nerve'] }
  }),

  S({
    id: 'foot_bones', fma: 'FMA:24486', system: 'skeletal', region: 'lower_limb', core: false,
    th: 'กระดูกข้อเท้าและเท้า (26 ชิ้น)', en: 'Foot Bones (Tarsals, Metatarsals & Phalanges)', la: 'Ossa pedis',
    summary: 'โครงสร้างโค้งอุ้งเท้า 26 ชิ้น (Tarsals 7, Metatarsals 5, Phalanges 14) ทำหน้าที่เป็นสปริงซับแรงกระแทกและคานแข็งช่วยส่งแรงก้าวเดิน',
    location: 'ส่วนล่างสุดของร่างกาย สัมผัสพื้น',
    measurements: 'ประกอบด้วยอุ้งเท้า 3 โค้ง: Medial longitudinal, Lateral longitudinal และ Transverse arch',
    substructures: ['Talus (ไม่มีกล้ามเนื้อเกาะโดยตรง)', 'Calcaneus (กระดูกส้นเท้า)', 'Navicular, Cuboid, Cuneiforms (3)', 'Metatarsals I–V', 'Phalanges (14)'],
    relations: ['tibia_fibula','achilles_tendon','gastrocnemius_soleus'],
    vascular: {
      arterial: 'Dorsalis pedis artery (หลังเท้า) และ Medial/Lateral plantar arteries (ฝ่าเท้า)',
      venous: 'Dorsal venous arch → Great & Small saphenous veins',
      lymphatic: 'Popliteal & Superficial inguinal lymph nodes',
      nerve: 'Tibial nerve (Medial/Lateral plantar), Deep & Superficial fibular nerves, Sural nerve',
      links: ['iliac_femoral_artery','lower_limb_veins']
    },
    physiology: { summary: 'ปรับสภาพได้ทั้งแบบยืดหยุ่นเพื่อรับแรงกระแทกตอนลงส้น (heel strike) และล็อกแข็งเป็นคานดีดตัวตอนถีบปลายเท้า (toe-off)', values: ['คลำชีพจรหลังเท้า: Dorsalis pedis ระหว่างเอ็น EHL กับ EDL'], simId: null },
    clinical: {
      conditions: ['Lateral ankle sprain (ฉีกขาด Anterior talofibular ligament — ATFL)', 'Jones fracture (ฐานกระดูก Metatarsal ที่ 5)', 'Plantar fasciitis & Gout (ข้อ 1st MTP)'],
      exam: 'Ottawa Ankle Rules ใช้ตัดสินใจส่งเอกซเรย์ข้อเท้า · ตรวจ Monofilament ในผู้ป่วยเบาหวาน',
      nl: 'NL Step 2–3: โรคเกาต์ (Podagra) พบบ่อยที่สุดที่ข้อ First metatarsophalangeal (1st MTP) และเอ็นข้อเท้าที่ฉีกบ่อยที่สุดคือ ATFL จากข้อเท้าพลิกเข้าด้านใน (Inversion injury)'
    },
    etymology: { roots: ['กรีก tarsos = พื้นราบของเท้า', 'ละติน calx = ส้นเท้า'], related: ['Tarsal tunnel', 'Calcaneal spur'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     2. MUSCULAR SYSTEM (17)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'masseter_temporalis', fma: 'FMA:48996', system: 'muscular', region: 'head', core: false,
    th: 'กล้ามเนื้อบดเคี้ยว (แมสซีเตอร์และเทมพอราลิส)', en: 'Masseter & Temporalis Muscles', la: 'Musculus masseter et temporalis',
    actions: ['elevation', 'chewing', 'jaw closing', 'mastication'],
    summary: 'กล้ามเนื้อหลักในการหุบขากรรไกรและบดเคี้ยวอาหาร Masseter เป็นกล้ามเนื้อที่สร้างแรงกัดต่อพื้นที่หน้าตัดสูงที่สุดในร่างกาย',
    location: 'ด้านข้างแก้ม (Masseter) และขมับรูปพัด (Temporalis) ยึดกับกระดูกขากรรไกรล่าง',
    measurements: 'พัฒนาจาก Pharyngeal arch ที่ 1 เลี้ยงด้วย CN V3 ทั้งหมด',
    substructures: ['Superficial & Deep Masseter', 'Temporalis fan', 'Medial & Lateral Pterygoids (ชั้นลึก)'],
    relations: ['mandible','skull_cranium'],
    vascular: {
      arterial: 'Masseteric & Deep temporal arteries (แขนง Maxillary artery)',
      venous: 'Pterygoid venous plexus',
      lymphatic: 'Parotid & Submandibular lymph nodes',
      nerve: 'Mandibular division of Trigeminal nerve (CN V3)',
      links: ['carotid_arteries']
    },
    physiology: { summary: 'หดตัวดึงกระดูกขากรรไกรล่างขึ้นปิดปาก (elevation) และดึงถอยหลัง (retraction) เพื่อบดอาหารให้ละเอียด', values: ['แรงกัดกรามเฉลี่ย: 400–700 นิวตัน'], simId: null },
    clinical: {
      conditions: ['Trismus (อาการอ้าปากไม่ได้จากบาดทะยักหรือฝีรอบทอนซิล)', 'Bruxism (นอนกัดฟัน)', 'Jaw claudication ใน Giant cell (Temporal) arteritis'],
      exam: 'ให้ผู้ป่วยกัดฟันแน่นแล้วคลำความตึงตัวของ Masseter และ Temporalis ทั้งสองข้างเพื่อตรวจการทำงานของ CN V3',
      nl: 'NL Step 1: กล้ามเนื้อบดเคี้ยวทั้ง 4 คู่เลี้ยงโดย CN V3 (ไม่ใช่ CN VII ที่เลี้ยงกล้ามเนื้อแสดงสีหน้า)'
    },
    etymology: { roots: ['กรีก maseter = ผู้เคี้ยว', 'ละติน tempus = ขมับ/เวลา (ผมเริ่มหงอกตรงขมับก่อน)'], related: ['Mastication', 'Temporal bone'] }
  }),

  S({
    id: 'scm_neck', fma: 'FMA:13407', system: 'muscular', region: 'neck',
    th: 'กล้ามเนื้อคอ สเตอร์โนไคลโดมาสตอยด์', en: 'Sternocleidomastoid (SCM)', la: 'Musculus sternocleidomastoideus',
    actions: ['neck flexion', 'rotation', 'lateral flexion'],
    summary: 'กล้ามเนื้อลำคอสายหนาที่แบ่งลำคอออกเป็นสามเหลี่ยมหน้า (Anterior triangle) และสามเหลี่ยมหลัง (Posterior triangle) เป็นจุดอ้างอิงสำคัญของการหาหลอดเลือดคอ',
    location: 'พาดเฉียงจากสันอกและไหปลาร้าขึ้นไปยังปุ่มกระดูก Mastoid หลังใบหู',
    measurements: 'หดตัวข้างเดียว = เอียงคอไปข้างเดียวกัน + หันคางไปด้านตรงข้าม · หดพร้อมกันสองข้าง = ก้มคอ',
    substructures: ['Sternal head', 'Clavicular head', 'Anterior & Posterior neck triangle border'],
    relations: ['clavicle','sternum','cervical_spine','carotid_arteries','jugular_veins','thyroid_parathyroid'],
    vascular: {
      arterial: 'Occipital และ Superior thyroid arteries',
      venous: 'External & Internal jugular veins',
      lymphatic: 'Deep cervical lymph nodes (เรียงตามแนว IJV ใต้ SCM)',
      nerve: 'Spinal accessory nerve (CN XI — motor) และ C2–C3 (proprioception)',
      links: ['carotid_arteries','jugular_veins']
    },
    physiology: { summary: 'ควบคุมการหมุนและก้มศีรษะ และช่วยเป็นกล้ามเนื้อช่วยหายใจเข้า (Accessory muscle of inspiration) ในภาวะเหนื่อยหอบ', values: ['จุดคลำชีพจร Carotid: ขอบหน้าของ SCM'], simId: null },
    clinical: {
      conditions: ['Congenital muscular torticollis (คอเอียงแต่กำเนิด)', 'CN XI injury ทำให้หันหน้าไปด้านตรงข้ามได้อ่อนแรง', 'จุดอ้างอิงแทงสายสวนหลอดเลือดดำคอ Internal jugular (Sedillot triangle ระหว่าง 2 หัวของ SCM)'],
      exam: 'ให้ผู้ป่วยหันคางต้านแรงมือไปทางขวาเพื่อตรวจกล้ามเนื้อ SCM ด้านซ้าย (CN XI)',
      nl: 'NL Step 1–2: กล้ามเนื้อ SCM ข้างซ้ายหดตัวจะหันหน้าไปทางขวา และหลังขอบกลาง SCM (Erb point) เป็นจุดโผล่ของเส้นประสาทผิวหนังคอ'
    },
    etymology: { roots: ['sternum (สันอก) + kleis (ไหปลาร้า) + mastoid (ปุ่มกระดูกหลังหู)'], related: ['Torticollis'] }
  }),

  S({
    id: 'trapezius', fma: 'FMA:9626', system: 'muscular', region: 'thorax', core: false,
    th: 'กล้ามเนื้อทราพีเซียส (บ่า-หลังบน)', en: 'Trapezius', la: 'Musculus trapezius',
    actions: ['scapular elevation', 'retraction', 'depression', 'upward rotation'],
    summary: 'กล้ามเนื้อแผ่นใหญ่รูปสี่เหลี่ยมคางหมูครอบคลุมคอ บ่า และหลังส่วนบน มีเส้นใย 3 ทิศทางเพื่อยก รั้งเข้า และกดสะบัก',
    location: 'ด้านหลังตั้งแต่ฐานกะโหลกและ C1–T12 แผ่ออกไปเกาะที่ไหปลาร้าและสันสะบัก',
    measurements: 'แบ่งเป็น Upper, Middle และ Lower fibers',
    substructures: ['Descending (Upper) fibers', 'Transverse (Middle) fibers', 'Ascending (Lower) fibers'],
    relations: ['scapula','clavicle','cervical_spine','thoracic_spine','deltoid'],
    vascular: {
      arterial: 'Transverse cervical artery (จาก Thyrocervical trunk)',
      venous: 'Transverse cervical vein',
      lymphatic: 'Cervical & Axillary lymph nodes',
      nerve: 'Spinal accessory nerve (CN XI — motor) และ C3–C4 (proprioception)',
      links: ['brachial_plexus_nerves']
    },
    physiology: { summary: 'ประคองน้ำหนักแขน ยักไหล่ และร่วมกับ Serratus anterior หมุนสะบักขึ้นด้านบนเพื่อยกแขนเหนือศีรษะ', values: ['ตำแหน่งพบบ่อยของ Office syndrome / Myofascial trigger points'], simId: null },
    clinical: {
      conditions: ['CN XI palsy หลังผ่าตัดต่อมน้ำเหลืองคอ (ไหล่ตก ยักไหล่ไม่ได้)', 'Myofascial pain syndrome (ออฟฟิศซินโดรม)'],
      exam: 'ให้ผู้ป่วยยักไหล่ต้านแรงกดเพื่อทดสอบ CN XI',
      nl: 'NL Step 1: CN XI เลี้ยงทั้ง SCM และ Trapezius จึงมักทดสอบคู่กันในการตรวจระบบประสาทสมอง'
    },
    etymology: { roots: ['กรีก trapezion = รูปสี่เหลี่ยมคางหมู (โต๊ะเล็ก)'], related: ['Trapezoid bone'] }
  }),

  S({
    id: 'deltoid', fma: 'FMA:32521', system: 'muscular', region: 'upper_limb',
    th: 'กล้ามเนื้อหัวไหล่ (เดลทอยด์)', en: 'Deltoid', la: 'Musculus deltoideus',
    actions: ['abduction', 'flexion', 'extension', 'shoulder'],
    summary: 'กล้ามเนื้อรูปสามเหลี่ยมหุ้มข้อไหล่ มี 3 ส่วน (หน้า กลาง หลัง) เป็นกล้ามเนื้อหลักในการกางแขนตั้งแต่ 15° ถึง 90° และเป็นตำแหน่งมาตรฐานในการฉีดวัคซีนเข้ากล้ามเนื้อ',
    location: 'คลุมด้านหน้า ข้าง และหลังของหัวไหล่ ลงมาเกาะที่ Deltoid tuberosity ของกระดูกต้นแขน',
    measurements: 'จุดฉีดวัคซีน IM ที่ปลอดภัย: ต่ำกว่าขอบ Acromion 2–3 นิ้วมือ เพื่อเลี่ยง Axillary nerve',
    substructures: ['Anterior (Clavicular) part', 'Middle (Acromial) part — multipennate', 'Posterior (Spinal) part'],
    relations: ['humerus','scapula','clavicle','rotator_cuff','shoulder_capsule'],
    vascular: {
      arterial: 'Posterior circumflex humeral artery และ Thoracoacromial artery',
      venous: 'Cephalic vein ทอดในร่อง Deltopectoral groove',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'Axillary nerve (C5–C6)',
      links: ['subclavian_brachial_artery','brachial_plexus_nerves']
    },
    physiology: { summary: 'ส่วนกลางกางแขน (abduction 15–90° หลัง Supraspinatus เริ่ม 0–15°) ส่วนหน้าช่วยยกแขนไปหน้าและหมุนเข้า ส่วนหลังดึงแขนไปหลัง', values: ['พิสัยกางแขนของ Deltoid: 15°–90°'], simId: null },
    clinical: {
      conditions: ['Axillary nerve injury จากไหล่หลุดด้านหน้า (Anterior shoulder dislocation) หรือ Surgical neck fracture → กล้ามเนื้อหัวไหล่ลีบและชาบริเวณ Regimental badge area'],
      exam: 'ทดสอบแรงกางแขน 15–90° และความรู้สึกผิวหนังด้านข้างหัวไหล่',
      nl: 'NL Step 1–2: อาการชาบริเวณ "ป้ายยศหัวไหล่" (Regimental badge area) ร่วมกับกางแขนไม่ได้ บ่งชี้การบาดเจ็บ Axillary nerve'
    },
    etymology: { roots: ['กรีกอักษร Delta (Δ) = รูปสามเหลี่ยม'], related: ['Deltopectoral groove'] }
  }),

  S({
    id: 'rotator_cuff', fma: 'FMA:32545', system: 'muscular', region: 'upper_limb',
    th: 'กลุ่มกล้ามเนื้อหมุนข้อไหล่ (Rotator Cuff)', en: 'Rotator Cuff Muscles (SITS)', la: 'Musculi cuffae rotatoriae',
    actions: ['abduction', 'external rotation', 'internal rotation', 'shoulder stabilization'],
    summary: 'กล้ามเนื้อ 4 มัดรอบสะบัก (SITS: Supraspinatus, Infraspinatus, Teres minor, Subscapularis) ที่เอ็นประสานโอบรอบแคปซูลข้อไหล่เพื่อยึดหัวกระดูกต้นแขนไว้กับเบ้า Glenoid ตื้น ๆ',
    location: 'หุ้มด้านบน หลัง และหน้าของข้อไหล่ (เว้นด้านล่างที่ไม่มีเอ็นค้ำ จึงเป็นทิศทางที่ไหล่มักหลุด)',
    measurements: 'Supraspinatus เริ่มกางแขน 0–15° · Infraspinatus/Teres minor หมุนออก · Subscapularis หมุนเข้า',
    substructures: ['Supraspinatus (Suprascapular n.)', 'Infraspinatus (Suprascapular n.)', 'Teres minor (Axillary n.)', 'Subscapularis (Subscapular nn.)'],
    relations: ['scapula','humerus','deltoid','shoulder_capsule'],
    vascular: {
      arterial: 'Suprascapular และ Subscapular arteries (มีเขตขาดเลือดง่าย Critical zone ใกล้จุดเกาะ Supraspinatus)',
      venous: 'Suprascapular veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'Suprascapular (C5–C6), Axillary (C5–C6) และ Upper/Lower subscapular nerves',
      links: ['brachial_plexus_nerves']
    },
    physiology: { summary: 'ทำหน้าที่เป็น "ตัวยึดพลวัต (Dynamic stabilizer)" กดหัวกระดูกต้นแขนเข้าหาเบ้าตื้นของสะบักขณะที่ Deltoid ดึงแขนขึ้น', values: ['เอ็นที่ฉีกขาดบ่อยที่สุด: Supraspinatus (>80%)'], simId: null },
    clinical: {
      conditions: ['Supraspinatus tendinopathy / tear (Painful arc 60–120°)', 'Subacromial bursitis', 'Frozen shoulder (Adhesive capsulitis)'],
      exam: 'Empty can (Jobe) test ตรวจ Supraspinatus · Neer & Hawkins impingement tests',
      nl: 'NL Step 1–3: การปวดไหล่ขณะกางแขนช่วง 60°–120° และ Empty can test ให้ผลบวก ชี้ภาวะ Supraspinatus impingement/tear'
    },
    etymology: { roots: ['ละติน rotare = หมุน + cuff = ขอบแขนเสื้อที่โอบรัด'], related: ['Supraspinatus', 'Subscapularis'] }
  }),

  S({
    id: 'pectoralis_major', fma: 'FMA:9627', system: 'muscular', region: 'thorax',
    th: 'กล้ามเนื้อหน้าอกใหญ่', en: 'Pectoralis Major', la: 'Musculus pectoralis major',
    actions: ['adduction', 'internal rotation', 'flexion', 'shoulder'],
    summary: 'กล้ามเนื้อหน้าอกแผ่นหนารูปพัด ก่อรูปผนังด้านหน้าของรักแร้ ทำหน้าที่หุบแขนเข้าลำตัวและหมุนต้นแขนเข้าด้านใน',
    location: 'ผนังทรวงอกด้านหน้า เกาะจากไหปลาร้าและกระดูกสันอกไปรวมที่ร่อง Intertubercular sulcus ของต้นแขน',
    measurements: 'มี 2 ส่วนหลัก: Clavicular head และ Sternocostal head',
    substructures: ['Clavicular head', 'Sternocostal head', 'Anterior axillary fold'],
    relations: ['sternum','rib_cage','clavicle','humerus','deltoid','mammary_glands'],
    vascular: {
      arterial: 'Pectoral branch ของ Thoracoacromial artery และ Internal thoracic perforators',
      venous: 'Thoracoacromial & Cephalic veins',
      lymphatic: 'Pectoral (anterior) axillary lymph nodes',
      nerve: 'Lateral pectoral nerve (C5–C7) และ Medial pectoral nerve (C8–T1)',
      links: ['subclavian_brachial_artery']
    },
    physiology: { summary: 'สร้างแรงดึงแขนเข้าหาแนวกึ่งกลาง (adduction) ผลักดันไปด้านหน้า และช่วยปีนป่าย', values: ['เป็นกล้ามเนื้อหลักในการดันพื้น (Push-up) และว่ายน้ำ'], simId: null },
    clinical: {
      conditions: ['Poland syndrome (ไม่มี Sternocostal head แต่กำเนิด)', 'Pectoralis major tendon rupture จากการยกน้ำหนัก Bench press'],
      exam: 'สังเกตความสมมาตรของรอยพับรักแร้ด้านหน้าขณะหุบแขนต้านแรง',
      nl: 'NL Step 1: ฐานเต้านมวางอยู่บน Deep fascia ที่คลุม Pectoralis major หากมะเร็งเต้านมลุกลามติดกล้ามเนื้อนี้ ก้อนจะไม่ขยับเมื่อเกร็งหน้าอก'
    },
    etymology: { roots: ['ละติน pectus = หน้าอก + major = ใหญ่'], related: ['Angina pectoris', 'Expectorate'] }
  }),

  S({
    id: 'latissimus_dorsi', fma: 'FMA:13357', system: 'muscular', region: 'thorax', core: false,
    th: 'กล้ามเนื้อหลังกว้าง', en: 'Latissimus Dorsi', la: 'Musculus latissimus dorsi',
    actions: ['extension', 'adduction', 'internal rotation'],
    summary: 'กล้ามเนื้อที่แผ่กว้างที่สุดของลำตัว คลุมหลังส่วนกลางถึงล่างแล้วบิดตัวไปเกาะต้นแขน ก่อรูปผนังด้านหลังของรักแร้',
    location: 'หลังส่วนล่าง (T7–L5, Thoracolumbar fascia, Iliac crest) พุ่งเฉียงขึ้นสู่ต้นแขน',
    measurements: 'ช่วยดึงตัวขึ้นขณะโหนบาร์ ว่ายน้ำ และพยุงตัวบนไม้ค้ำยัน',
    substructures: ['Vertebral & Iliac origin', 'Posterior axillary fold', 'Thoracolumbar aponeurosis'],
    relations: ['thoracic_spine','lumbar_spine','humerus','trapezius','linea_alba_fascia'],
    vascular: {
      arterial: 'Thoracodorsal artery (แขนง Subscapular artery)',
      venous: 'Thoracodorsal vein',
      lymphatic: 'Subscapular (posterior) axillary lymph nodes',
      nerve: 'Thoracodorsal nerve (C6–C8)',
      links: ['brachial_plexus_nerves']
    },
    physiology: { summary: 'เหยียดแขนไปด้านหลัง หุบแขน และหมุนต้นแขนเข้าด้านใน รวมถึงช่วยไอแรง ๆ (coughing muscle)', values: ['มักใช้ทำ Myocutaneous flap ในการผ่าตัดเสริมสร้างเต้านม'], simId: null },
    clinical: {
      conditions: ['Thoracodorsal nerve injury ในการผ่าตัดเลาะรักแร้ ทำให้ดึงตัวขึ้น/ว่ายน้ำอ่อนแรง'],
      exam: 'จับขอบหลังรักแร้ขณะผู้ป่วยไอหรือกดแขนลงต้านแรง',
      nl: 'NL Step 1: คู่หลอดเลือด-ประสาท Thoracodorsal มักเสี่ยงได้รับบาดเจ็บพร้อม Long thoracic nerve ระหว่าง Axillary lymph node dissection'
    },
    etymology: { roots: ['ละติน latissimus = กว้างที่สุด + dorsum = แผ่นหลัง'], related: ['Dorsal', 'Lateral'] }
  }),

  S({
    id: 'diaphragm', fma: 'FMA:13295', system: 'muscular', region: 'thorax',
    th: 'กะบังลม', en: 'Thoracic Diaphragm', la: 'Diaphragma',
    actions: ['inspiration', 'breathing', 'respiration'],
    summary: 'แผ่นกล้ามเนื้อรูปโดมกั้นระหว่างช่องอกกับช่องท้อง เป็นกล้ามเนื้อหลักของการหายใจเข้า (รับผิดชอบ ~75% ของปริมาตรลมหายใจเข้าขณะพัก) มี 3 ช่องเปิดสำคัญที่ระดับ T8, T10, T12',
    location: 'ฐานช่องอก โดมด้านขวาสูงกว่าด้านซ้ายเล็กน้อยเพราะมีตับหนุนอยู่ข้างใต้',
    measurements: 'เคลื่อนลงล่าง 1–2 ซม. ขณะหายใจปกติ และได้ถึง 7–10 ซม. เมื่อสูดลมเต็มที่',
    substructures: ['Central tendon', 'Right & Left domes', 'Caval opening (T8: IVC)', 'Esophageal hiatus (T10: Esophagus + Vagus)', 'Aortic hiatus (T12: Aorta + Thoracic duct + Azygos)'],
    relations: ['right_lung','left_lung','heart_left_ventricle','liver','stomach','phrenic_nerve','esophagus','inferior_vena_cava','thoracic_abdominal_aorta'],
    vascular: {
      arterial: 'Pericardiacophrenic, Musculophrenic และ Inferior phrenic arteries',
      venous: 'Inferior phrenic veins → IVC',
      lymphatic: 'Diaphragmatic & Mediastinal lymph nodes',
      nerve: 'Phrenic nerve (C3–C5: motor + central sensory) · Lower intercostal nerves (peripheral sensory)',
      links: ['phrenic_nerve','inferior_vena_cava','thoracic_abdominal_aorta']
    },
    physiology: {
      summary: 'เมื่อกะบังลมหดตัว โดมจะแบนลงล่าง ทำให้ปริมาตรช่องอกเพิ่มขึ้นและเกิดแรงดันลบในช่องเยื่อหุ้มปอดดึงอากาศเข้าสู่ปอด',
      values: ['T8 = IVC ("I ate 10 eggs at 12")', 'T10 = Esophagus + Vagus', 'T12 = Aorta + Thoracic duct + Azygos'],
      simId: 'respiratory'
    },
    clinical: {
      conditions: ['Hiatal hernia (กระเพาะอาหารเลื่อนผ่าน T10)', 'Diaphragmatic paralysis (Phrenic nerve injury → ยกกะบังลมค้างสูงใน CXR)', 'Kehr sign (ระคายเคืองกะบังลมจากเลือดในท้อง ร้าวปวดไปที่หัวไหล่จากเส้นประสาท C3–C5 ร่วมกัน)'],
      exam: 'ประเมิน Diaphragmatic excursion ด้วยการเคาะหลังล่างและตรวจเอกซเรย์ทรวงอก',
      nl: 'NL Step 1–3: กฎจำช่องเปิดกะบังลม "I ate(8) 10 eggs at 12": T8=IVC, T10=Esophagus/Vagus, T12=Aorta/Thoracic duct/Azygos และอาการปวดร้าวหัวไหล่ (Referred shoulder pain) ผ่าน C3–C5'
    },
    etymology: { roots: ['กรีก dia- = ผ่าน/กั้น + phragma = รั้ว/ผนังกั้น'], related: ['Diaphragmatic hernia', 'Phrenic'] }
  }),

  S({
    id: 'rectus_abdominis', fma: 'FMA:9628', system: 'muscular', region: 'abdomen',
    th: 'กล้ามเนื้อหน้าท้องตรง', en: 'Rectus Abdominis', la: 'Musculus rectus abdominis',
    actions: ['trunk flexion', 'core stabilization', 'expiration'],
    summary: 'กล้ามเนื้อคู่แนวดิ่งด้านหน้าท้องที่ถูกแบ่งเป็นปล้องด้วยแถบเอ็น (Tendinous intersections — "six-pack") ห่อหุ้มด้วยปลอกเอ็น Rectus sheath และคั่นกลางด้วย Linea alba',
    location: 'ผนังหน้าท้องด้านหน้าตั้งแต่กระดูกซี่โครงที่ 5–7 และ Xiphoid ลงสู่ Pubic crest',
    measurements: 'มีเส้น Arcuate line ใต้สะดือ ซึ่งเป็นจุดเปลี่ยนการจัดเรียงของ Rectus sheath',
    substructures: ['Tendinous intersections (3–4 แถบ)', 'Rectus sheath', 'Arcuate line', 'Linea semilunaris'],
    relations: ['sternum','pelvic_girdle','external_oblique','linea_alba_fascia','stomach','small_intestine'],
    vascular: {
      arterial: 'Superior & Inferior epigastric arteries (เชื่อมเป็น collateral ระหว่าง Subclavian กับ External iliac!)',
      venous: 'Superior & Inferior epigastric veins',
      lymphatic: 'Axillary (เหนือสะดือ) และ Superficial inguinal (ใต้สะดือ)',
      nerve: 'Thoracoabdominal nerves (T7–T11) และ Subcostal nerve (T12)',
      links: ['thoracic_abdominal_aorta','iliac_femoral_artery']
    },
    physiology: { summary: 'ก้มลำตัวไปด้านหน้า ช่วยเพิ่มความดันช่องท้องเวลาไอ ขับถ่าย คลอดบุตร และช่วยหายใจออกแบบบังคับ', values: ['ระบบหลอดเลือด Epigastric ทอดอยู่ด้านหลังกล้ามเนื้อนี้'], simId: null },
    clinical: {
      conditions: ['Rectus sheath hematoma (ก้อนเจ็บหน้าท้องที่ไม่ข้ามแนวกึ่งกลาง Carnett sign บวก)', 'Diastasis recti หลังตั้งครรภ์', 'Spigelian hernia ที่ Linea semilunaris'],
      exam: 'Carnett sign: ให้ผู้ป่วยยกศีรษะเกร็งหน้าท้อง หากกดเจ็บมากขึ้น แสดงว่าพยาธิสภาพอยู่ที่ผนังหน้าท้องไม่ใช่อวัยวะในช่องท้อง',
      nl: 'NL Step 1–2: ต่ำกว่า Arcuate line ไม่มี Posterior rectus sheath จึงเสี่ยงเลือดออกจาก Inferior epigastric artery เซาะลงอุ้งเชิงกรานได้'
    },
    etymology: { roots: ['ละติน rectus = ตรง + abdomen = ช่องท้อง'], related: ['Rectum', 'Rectus femoris'] }
  }),

  S({
    id: 'external_oblique', fma: 'FMA:13335', system: 'muscular', region: 'abdomen', core: false,
    th: 'กล้ามเนื้อหน้าท้องด้านข้าง (ออบลีก)', en: 'External & Internal Obliques', la: 'Musculus obliquus externus abdominis',
    actions: ['trunk rotation', 'lateral flexion', 'compression'],
    summary: 'กล้ามเนื้อผนังท้องชั้นนอกสุด เส้นใยเฉียงลงด้านหน้าในทิศทาง "ล้วงกระเป๋ากางเกง" ปลายแผ่นเอ็นพับม้วนเป็นเอ็นขาหนีบ (Inguinal ligament)',
    location: 'ผนังข้างลำตัวจากซี่โครงคู่ที่ 5–12 เฉียงลงสู่ Iliac crest และ Linea alba',
    measurements: 'ทำงานประสานกับ Internal oblique และ Transversus abdominis ในชั้นลึกกว่า',
    substructures: ['Muscular belly', 'External oblique aponeurosis', 'Inguinal ligament (Poupart)', 'Superficial inguinal ring'],
    relations: ['rib_cage','pelvic_girdle','rectus_abdominis','linea_alba_fascia'],
    vascular: {
      arterial: 'Lower intercostal, Subcostal และ Deep circumflex iliac arteries',
      venous: 'Intercostal & Lumbar veins',
      lymphatic: 'Axillary & Superficial inguinal nodes',
      nerve: 'T7–T11, Subcostal (T12) และ Iliohypogastric/Ilioinguinal nerves (L1)',
      links: ['thoracic_abdominal_aorta']
    },
    physiology: { summary: 'บิดลำตัวไปฝั่งตรงข้าม เอียงตัวไปฝั่งเดียวกัน และสร้างแรงรัดกระชับปกป้องอวัยวะในช่องท้อง', values: ['แนวเส้นใย: เฉียงลง-เข้าใน ("Hands in pockets")'], simId: null },
    clinical: {
      conditions: ['Inguinal hernia (Indirect ผ่าน Deep ring ด้านนอก Inferior epigastric a. · Direct ผ่าน Hesselbach triangle ด้านใน)', 'McBurney point incision (1/3 จาก ASIS ไปสะดือ) สำหรับผ่าตัดไส้ติ่ง'],
      exam: 'คลำ Superficial inguinal ring และตรวจตำแหน่งก้อนเทียบกับ Inguinal ligament (แยก Inguinal vs Femoral hernia)',
      nl: 'NL Step 1–3: ขอบเขต Hesselbach triangle = Inferior epigastric vessels (นอก), ขอบนอก Rectus abdominis (ใน), Inguinal ligament (ล่าง)'
    },
    etymology: { roots: ['ละติน obliquus = เฉียง/เอียง'], related: ['Inguinal canal', 'Oblique fissure'] }
  }),

  S({
    id: 'biceps_brachii', fma: 'FMA:37670', system: 'muscular', region: 'upper_limb',
    th: 'กล้ามเนื้อไบเซ็ปส์ (ต้นแขนหน้า)', en: 'Biceps Brachii', la: 'Musculus biceps brachii',
    actions: ['supination', 'elbow flexion', 'shoulder flexion'],
    summary: 'กล้ามเนื้อสองหัวด้านหน้าต้นแขน เป็นกล้ามเนื้อที่ทรงพลังที่สุดในการ "หงายฝ่ามือ (Supination)" เมื่อข้อศอกงอ และช่วยงอข้อศอกร่วมกับ Brachialis',
    location: 'ด้านหน้าต้นแขน พาดผ่านทั้งข้อไหล่และข้อศอกลงเกาะที่ Radial tuberosity',
    measurements: 'หัวสั้นเกาะ Coracoid process · หัวยาวลอดผ่าน Bicipital groove เกาะ Supraglenoid tubercle',
    substructures: ['Short head', 'Long head tendon', 'Bicipital aponeurosis (Lacertus fibrosus)', 'Radial tuberosity insertion'],
    relations: ['humerus','scapula','radius_ulna','triceps_brachii','subclavian_brachial_artery','brachial_plexus_nerves'],
    vascular: {
      arterial: 'Muscular branches ของ Brachial artery',
      venous: 'Brachial & Cephalic veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'Musculocutaneous nerve (C5–C6)',
      links: ['subclavian_brachial_artery','brachial_plexus_nerves']
    },
    physiology: { summary: 'เมื่อข้อศอกงอ 90° ไบเซ็ปส์จะหมุนกระดูกเรเดียสออกด้านนอกอย่างแรง (เช่น เวลาขันสกรูว์) พร้อมงอศอกและช่วยงอไหล่', values: ['Biceps tendon reflex ทดสอบระดับไขสันหลัง C5–C6'], simId: null },
    clinical: {
      conditions: ['Long head biceps tendon rupture → "Popeye deformity" (ก้อนกล้ามเนื้อปูดกลางต้นแขน)', 'Bicipital tendinitis', 'จุดอ้างอิงคลำชีพจร Brachial artery (ด้านในของเอ็น Biceps ที่ข้อพับศอก)'],
      exam: 'เคาะ Biceps tendon ที่ข้อพับศอกตรวจรีเฟล็กซ์ C5–C6 · Speed & Yergason tests',
      nl: 'NL Step 1–2: ลำดับโครงสร้างใน Cubital fossa จากด้านในไปนอก ("MBBR" หรือ "TAN"): Tendon (Biceps) อยู่ด้านนอกต่อ Brachial Artery และ Median Nerve'
    },
    etymology: { roots: ['ละติน bi- = สอง + caput = หัว + brachium = แขน'], related: ['Biceps femoris', 'Brachial'] }
  }),

  S({
    id: 'triceps_brachii', fma: 'FMA:37688', system: 'muscular', region: 'upper_limb', core: false,
    th: 'กล้ามเนื้อไตรเซ็ปส์ (ต้นแขนหลัง)', en: 'Triceps Brachii', la: 'Musculus triceps brachii',
    actions: ['elbow extension', 'shoulder extension'],
    summary: 'กล้ามเนื้อสามหัวด้านหลังต้นแขน เป็นกล้ามเนื้อหลักเพียงมัดเดียวในการเหยียดข้อศอก (Elbow extension)',
    location: 'ด้านหลังต้นแขน รวมเอ็นลงเกาะที่ปุ่ม Olecranon ของกระดูก Ulna',
    measurements: 'ประกอบด้วย Long head, Lateral head และ Medial head (คิดเป็น ~60% ของมวลกล้ามเนื้อต้นแขน)',
    substructures: ['Long head (Infraglenoid tubercle)', 'Lateral head', 'Medial head', 'Common triceps tendon'],
    relations: ['humerus','scapula','radius_ulna','biceps_brachii','brachial_plexus_nerves'],
    vascular: {
      arterial: 'Profunda brachii artery (ทอดคู่กับ Radial nerve)',
      venous: 'Brachial veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'Radial nerve (C6–C8)',
      links: ['brachial_plexus_nerves']
    },
    physiology: { summary: 'เหยียดแขนตรง ต้านแรงโน้มถ่วงขณะดันตัวขึ้น และทำงานคู่ตรงข้าม (Antagonist) กับ Biceps brachii', values: ['Triceps reflex ทดสอบระดับไขสันหลัง C7'], simId: null },
    clinical: {
      conditions: ['Midshaft humerus fracture มักยังเหยียดศอกได้บางส่วนเพราะแขนงเลี้ยง Long/Lateral head แยกก่อนเข้า Radial groove แต่หาก Radial nerve บาดเจ็บที่รักแร้ (Crutch palsy) จะเหยียดศอกไม่ได้เลย'],
      exam: 'เคาะเอ็นเหนือ Olecranon เพื่อตรวจ C7 reflex',
      nl: 'NL Step 1: แยกตำแหน่ง Radial nerve injury — ที่รักแร้เสียทั้งเหยียดศอก + ข้อมือตก ส่วนที่กลางกระดูกต้นแขนยังเหยียดศอกได้แต่ข้อมือตก'
    },
    etymology: { roots: ['ละติน tri- = สาม + caput = หัว'], related: ['Tricuspid', 'Trigeminal'] }
  }),

  S({
    id: 'forearm_muscles', fma: 'FMA:38450', system: 'muscular', region: 'upper_limb', core: false,
    th: 'กลุ่มกล้ามเนื้อปลายแขน (งอ-เหยียดข้อมือและนิ้ว)', en: 'Forearm Flexors & Extensors', la: 'Musculi antebrachii',
    actions: ['wrist flexion', 'wrist extension', 'pronation', 'grip'],
    summary: 'แบ่งเป็นช่องด้านหน้า (Flexor–Pronator เกาะที่ Medial epicondyle) และช่องด้านหลัง (Extensor–Supinator เกาะที่ Lateral epicondyle) ควบคุมแรงบีบมือและการเคลื่อนไหวทุกนิ้ว',
    location: 'หุ้มรอบกระดูกเรเดียสและอัลนา ส่งเอ็นยาวผ่านข้อมือไปถึงปลายนิ้ว',
    measurements: 'มีกล้ามเนื้อรวม 20 มัด (หน้า 8 มัด · หลัง 12 มัด)',
    substructures: ['Flexor digitorum superficialis & profundus', 'Flexor carpi radialis/ulnaris', 'Brachioradialis', 'Extensor digitorum & carpi radialis'],
    relations: ['radius_ulna','hand_bones','radial_ulnar_artery','brachial_plexus_nerves'],
    vascular: {
      arterial: 'Radial, Ulnar & Interosseous arteries',
      venous: 'Deep venae comitantes & Superficial veins',
      lymphatic: 'Epitrochlear & Axillary lymph nodes',
      nerve: 'ด้านหน้า = Median nerve (ยกเว้น FCU และครึ่งใน FDP เลี้ยงด้วย Ulnar n.) · ด้านหลัง = Radial nerve ทั้งหมด',
      links: ['radial_ulnar_artery','brachial_plexus_nerves']
    },
    physiology: { summary: 'วางมวลกล้ามเนื้อไว้ที่ปลายแขนแล้วส่งเฉพาะเอ็นเพรียวบางลงสู่มือ ทำให้มือคล่องแคล่วแต่ยังคงแรงบีบสูง', values: ['แรงบีบมือเฉลี่ยผู้ใหญ่: 30–50 กก.'], simId: null },
    clinical: {
      conditions: ['Lateral epicondylitis ("Tennis elbow" อักเสบจุดเกาะ Extensor carpi radialis brevis)', 'Medial epicondylitis ("Golfer elbow")', 'De Quervain tenosynovitis (อักเสบเอ็นโคนนิ้วโป้ง APL/EPB)'],
      exam: 'Finkelstein test ตรวจ De Quervain · Cozen test ตรวจ Tennis elbow',
      nl: 'NL Step 1–2: กฎกล้ามเนื้อปลายแขน — ด้านหลังทุกมัดเลี้ยงด้วย Radial n. · ด้านหน้าเกือบทุกมัดเลี้ยงด้วย Median n. (จำ 1.5 มัดของ Ulnar n.)'
    },
    etymology: { roots: ['ละติน flectere = งอ', 'extendere = เหยียด'], related: ['Flexor retinaculum', 'Pronator teres'] }
  }),

  S({
    id: 'gluteus_maximus', fma: 'FMA:22314', system: 'muscular', region: 'pelvis',
    th: 'กล้ามเนื้อสะโพกใหญ่ (กลูเตียส แม็กซิมัส)', en: 'Gluteus Maximus', la: 'Musculus gluteus maximus',
    actions: ['hip extension', 'external rotation', 'climbing'],
    summary: 'กล้ามเนื้อที่มีมวลใหญ่และทรงพลังที่สุดในร่างกายมนุษย์ มีบทบาทสำคัญที่ทำให้มนุษย์ยืนตัวตรง ลุกจากเก้าอี้ วิ่ง และก้าวขึ้นบันไดได้',
    location: 'แก้มก้นด้านหลัง คลุมจากกระดูก Ilium และ Sacrum ลงเกาะที่ Iliotibial tract และกระดูกต้นขา',
    measurements: 'กล้ามเนื้อชั้นลึกกว่าคือ Gluteus medius/minimus ที่ช่วยประคองเชิงกรานไม่ให้เอียงขณะยืนขาเดียว',
    substructures: ['Gluteus maximus', 'Gluteus medius & minimus (ชั้นลึก)', 'Piriformis (จุดอ้างอิง Sciatic nerve)', 'Iliotibial (IT) tract'],
    relations: ['pelvic_girdle','sacrum_coccyx','femur','sciatic_femoral_nerve','hamstrings'],
    vascular: {
      arterial: 'Inferior & Superior gluteal arteries (แขนง Internal iliac a.)',
      venous: 'Gluteal veins → Internal iliac vein',
      lymphatic: 'Internal iliac & Superficial inguinal nodes',
      nerve: 'Inferior gluteal nerve (L5–S2) เลี้ยง Gluteus maximus · Superior gluteal nerve เลี้ยง Medius/Minimus',
      links: ['iliac_femoral_artery','sciatic_femoral_nerve']
    },
    physiology: { summary: 'เหยียดข้อสะโพกอย่างทรงพลัง (เช่น ลุกยืน ขึ้นบันได วิ่งสปรินต์) และหมุนต้นขาออกด้านนอก', values: ['ตำแหน่งฉีดยาเข้าสะโพกที่ปลอดภัย: ด้านบน-นอก (Upper outer quadrant) เลี่ยง Sciatic nerve'], simId: null },
    clinical: {
      conditions: ['Trendelenburg gait (สะโพกฝั่งตรงข้ามตกเมื่อยืนขาเดียว จาก Superior gluteal nerve injury ทำให้ Gluteus medius อ่อนแรง)', 'Sciatic nerve injury จากการฉีดยาผิดตำแหน่งในด้านล่าง-ในของสะโพก', 'Piriformis syndrome'],
      exam: 'Trendelenburg test ประเมิน Gluteus medius · ฉีดยา IM ที่ Upper outer quadrant หรือ Ventrogluteal site เสมอ',
      nl: 'NL Step 1–2: หากบาดเจ็บ Superior gluteal nerve ข้างขวา เมื่อผู้ป่วยยืนด้วยขาขวา เชิงกรานฝั่งซ้ายจะตก (Positive Trendelenburg sign on the contralateral side)'
    },
    etymology: { roots: ['กรีก gloutos = สะโพก/บั้นท้าย + ละติน maximus = ใหญ่ที่สุด'], related: ['Gluteal', 'Trendelenburg'] }
  }),

  S({
    id: 'quadriceps', fma: 'FMA:22428', system: 'muscular', region: 'lower_limb',
    th: 'กล้ามเนื้อต้นขาด้านหน้า (ควอดริเซ็ปส์)', en: 'Quadriceps Femoris', la: 'Musculus quadriceps femoris',
    actions: ['knee extension', 'hip flexion'],
    summary: 'กลุ่มกล้ามเนื้อ 4 มัดด้านหน้าต้นขา รวมเอ็นหุ้มกระดูกสะบ้าลงเกาะที่กระดูกหน้าแข้ง เป็นพลังหลักในการเหยียดเข่าและยับยั้งเข่าทรุดเวลาลงบันได',
    location: 'ด้านหน้าและด้านข้างของกระดูกต้นขาทั้งสองข้าง',
    measurements: 'Rectus femoris พาด 2 ข้อ (งอสะโพก + เหยียดเข่า) · Vastus ทั้ง 3 พาดเฉพาะข้อเข่า',
    substructures: ['Rectus femoris', 'Vastus lateralis (ตำแหน่งฉีดยา IM มาตรฐานในทารก)', 'Vastus medialis (VMO)', 'Vastus intermedius'],
    relations: ['femur','patella','tibia_fibula','hamstrings','sciatic_femoral_nerve','iliac_femoral_artery'],
    vascular: {
      arterial: 'Lateral circumflex femoral artery และ Profunda femoris artery',
      venous: 'Femoral vein',
      lymphatic: 'Deep inguinal lymph nodes',
      nerve: 'Femoral nerve (L2–L4)',
      links: ['iliac_femoral_artery','sciatic_femoral_nerve']
    },
    physiology: { summary: 'เหยียดข้อเข่า เตะลูกบอล กระโดด และหดตัวแบบต้านแรง (Eccentric contraction) เพื่อชะลอแรงกระแทกขณะเดินลงเนิน', values: ['Knee jerk reflex = เส้นประสาท Femoral (L3–L4)'], simId: null },
    clinical: {
      conditions: ['Femoral nerve palsy (เหยียดเข่าไม่ได้ เดินเข่าทรุด สูญเสีย Knee jerk reflex)', 'Quadriceps tendon rupture', 'Vastus lateralis เป็นตำแหน่งฉีดวัคซีน IM ที่ปลอดภัยในเด็กเล็ก'],
      exam: 'ตรวจกำลังเหยียดเข่าและเคาะ Patellar tendon (L3–L4)',
      nl: 'NL Step 1–2: ลำดับโครงสร้างใน Femoral triangle จากด้านนอกไปใน ("NAVEL"): Nerve (Femoral) – Artery – Vein – Empty space – Lymphatics'
    },
    etymology: { roots: ['ละติน quadri- = สี่ + caput = หัว + femur = ต้นขา'], related: ['Quadriplegia', 'Vastus lateralis'] }
  }),

  S({
    id: 'hamstrings', fma: 'FMA:45956', system: 'muscular', region: 'lower_limb', core: false,
    th: 'กล้ามเนื้อต้นขาด้านหลัง (แฮมสตริง)', en: 'Hamstrings', la: 'Musculi ischiocrurales',
    actions: ['knee flexion', 'hip extension'],
    summary: 'กลุ่มกล้ามเนื้อ 3 มัดด้านหลังต้นขา เกาะจากปุ่มกระดูกนั่ง (Ischial tuberosity) พาดผ่านทั้งข้อสะโพกและข้อเข่า ทำหน้าที่เหยียดสะโพกและงอเข่า',
    location: 'ด้านหลังต้นขา ก่อรูปขอบบนของข้อพับเข่า (Popliteal fossa)',
    measurements: 'ประกอบด้วย Biceps femoris (ด้านนอก), Semitendinosus และ Semimembranosus (ด้านใน)',
    substructures: ['Biceps femoris (Long & Short heads)', 'Semitendinosus', 'Semimembranosus'],
    relations: ['pelvic_girdle','femur','tibia_fibula','quadriceps','sciatic_femoral_nerve'],
    vascular: {
      arterial: 'Perforating branches ของ Profunda femoris artery',
      venous: 'Profunda femoris & Popliteal veins',
      lymphatic: 'Deep inguinal & Popliteal lymph nodes',
      nerve: 'Tibial division ของ Sciatic nerve (ยกเว้น Short head ของ Biceps femoris เลี้ยงด้วย Common fibular division)',
      links: ['sciatic_femoral_nerve']
    },
    physiology: { summary: 'เหยียดข้อสะโพก งอข้อเข่า และช่วยดึงกระดูกหน้าแข้งถอยหลังเพื่อแบ่งเบาภาระของเอ็นไขว้หน้า (ACL)', values: ['มักใช้เอ็น Semitendinosus มาทำกราฟต์ซ่อมแซม ACL'], simId: null },
    clinical: {
      conditions: ['Hamstring strain (กล้ามเนื้อหลังต้นขาฉีกในนักวิ่งสปรินต์)', 'Ischial tuberosity avulsion fracture ในนักกีฬาวัยรุ่น'],
      exam: 'ประเมินความตึงตัวของ Hamstring ด้วยมุม Popliteal angle',
      nl: 'NL Step 1: แขนงประสาทเลี้ยง Short head ของ Biceps femoris ต่างจากมัดอื่นใน Hamstrings คือเลี้ยงด้วย Common fibular nerve'
    },
    etymology: { roots: ['อังกฤษเก่า ham = ด้านหลังเข่า + string = เส้นเอ็นตึง'], related: ['Pes anserinus'] }
  }),

  S({
    id: 'gastrocnemius_soleus', fma: 'FMA:22541', system: 'muscular', region: 'lower_limb',
    th: 'กล้ามเนื้อน่อง (แกสโตรนีเมียสและโซเลียส)', en: 'Gastrocnemius & Soleus (Triceps Surae)', la: 'Musculus triceps surae',
    actions: ['plantarflexion', 'knee flexion', 'venous pump'],
    summary: 'กล้ามเนื้อน่องชั้นตื้นและชั้นลึกที่รวมปลายเป็นเอ็นร้อยหวาย (Achilles tendon) ทำหน้าที่เขย่งปลายเท้า ถีบตัวเดินวิ่ง และเป็น "ปั๊มหัวใจที่สอง" บีบเลือดดำจากขากลับสู่หัวใจ',
    location: 'ด้านหลังขาล่าง เหนือส้นเท้า',
    measurements: 'Gastrocnemius พาด 2 ข้อ (เข่า + ข้อเท้า) · Soleus พาดเฉพาะข้อเท้าและอุดมด้วยเส้นใยทนทาน (Type I slow-twitch)',
    substructures: ['Medial & Lateral heads of Gastrocnemius', 'Soleus', 'Plantaris', 'Calcaneal (Achilles) tendon'],
    relations: ['tibia_fibula','foot_bones','achilles_tendon','lower_limb_veins','sciatic_femoral_nerve'],
    vascular: {
      arterial: 'Sural, Posterior tibial และ Fibular arteries',
      venous: 'Soleal venous sinuses (จุดกำเนิดพบบ่อยของลิ่มเลือด DVT) → Popliteal vein',
      lymphatic: 'Popliteal lymph nodes',
      nerve: 'Tibial nerve (S1–S2)',
      links: ['lower_limb_veins','sciatic_femoral_nerve']
    },
    physiology: { summary: 'ถีบปลายเท้าลง (Plantarflexion) สร้างแรงขับเคลื่อนในการเดินวิ่ง และบีบหลอดเลือดดำลึกในน่อง (Skeletal muscle pump) ต้านแรงโน้มถ่วงส่งเลือดกลับหัวใจ', values: ['Achilles (Ankle) reflex ทดสอบระดับไขสันหลัง S1–S2'], simId: null },
    clinical: {
      conditions: ['Deep vein thrombosis (DVT — ขาบวมข้างเดียว ปวดตึงน่อง เสี่ยง Pulmonary embolism)', 'Achilles tendon rupture (Thompson squeeze test ผิดปกติ)', 'Intermittent claudication จากหลอดเลือดแดงขาตีบ'],
      exam: 'Thompson test: บีบกล้ามเนื้อน่องขณะนอนคว่ำ ปกติปลายเท้าต้องกระดกลง · วัดเส้นรอบวงน่องเทียบสองข้างเมื่อสงสัย DVT',
      nl: 'NL Step 1–3: การนั่งนิ่งเวลานานทำให้ Skeletal muscle pump ไม่ทำงาน เกิด Venous stasis (Virchow triad) นำไปสู่ DVT ในน่องและอุดกั้นหลอดเลือดปอด (PE)'
    },
    etymology: { roots: ['กรีก gaster = ท้อง + kneme = หน้าแข้ง ("ท้องของหน้าแข้ง")', 'ละติน solea = ปลาลิ้นหมาแบน'], related: ['Triceps surae', 'Sural nerve'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     3. HEART (6)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'heart_left_ventricle', fma: 'FMA:7101', system: 'heart', region: 'thorax', citizen: true,
    th: 'หัวใจห้องล่างซ้าย', en: 'Left Ventricle (Heart)', la: 'Ventriculus sinister',
    summary: 'ห้องหัวใจที่ผนังกล้ามเนื้อหนาที่สุด (10–15 มม. หนาเป็น 3 เท่าของห้องล่างขวา) ทำหน้าที่สูบฉีดเลือดที่มีออกซิเจนสูงผ่านลิ้นเอออร์ติกเข้าสู่หลอดเลือดแดงใหญ่ไปเลี้ยงทุกอวัยวะทั่วร่างกาย',
    location: 'ช่องอกกลางค่อนไปทางซ้าย ปลายยอดหัวใจ (Apex) อยู่ที่ช่องซี่โครงที่ 5 แนวกึ่งกลางไหปลาร้าซ้าย (5th ICS, MCL)',
    measurements: 'ความดันซิสโตลิกปกติ ~120/8 mmHg · Stroke Volume ~70 มล./ครั้ง · Ejection Fraction (LVEF) 55–70%',
    substructures: ['Apex of heart', 'Interventricular septum', 'Anterior & Posterior papillary muscles', 'Chordae tendineae', 'Trabeculae carneae'],
    relations: ['heart_left_atrium','heart_right_ventricle','heart_valves','aortic_arch','coronary_arteries','pericardium','left_lung'],
    vascular: {
      arterial: 'Left anterior descending (LAD) และ Left circumflex (LCx) coronary arteries (เลี้ยงมากที่สุดช่วง Diastole)',
      venous: 'Great cardiac vein → Coronary sinus → Right atrium',
      lymphatic: 'Tracheobronchial & Mediastinal lymph nodes',
      nerve: 'Cardiac plexus: Sympathetic (T1–T4, β1 เพิ่มแรงบีบ/อัตราเต้น) · Parasympathetic (Vagus CN X, M2)',
      links: ['coronary_arteries','aortic_arch','vagus_nerve']
    },
    physiology: {
      summary: 'รับเลือดจากห้องบนซ้ายผ่านลิ้น Mitral แล้วบีบตัวตามกฎ Frank–Starling (ยิ่งเลือดเข้ามาก กล้ามเนื้อยิ่งยืดและบีบแรงขึ้น) เพื่อรักษา Cardiac Output (CO = HR × SV ≈ 5 ลิตร/นาที)',
      values: ['ความดัน LV: 120 / 0–8 mmHg', 'LVEF ปกติ: 55–70%', 'Cardiac Output (ขณะพัก): 4.5–5.5 L/min'],
      simId: 'cardiac'
    },
    clinical: {
      conditions: ['ST-elevation myocardial infarction (STEMI — ผนังหน้าจาก LAD อุดตัน)', 'Left-sided heart failure (น้ำท่วมปอด หอบเหนื่อยนอนราบไม่ได้ Orthopnea)', 'Left ventricular hypertrophy (LVH) จากความดันโลหิตสูงหรือลิ้นเอออร์ติกตีบ'],
      exam: 'คลำ Point of Maximal Impulse (PMI) ที่ 5th ICS midclavicular line · ฟังเสียง S3 (volume overload) / S4 (stiff LV)',
      nl: 'NL Step 1–3: ตำแหน่งคลำยอดหัวใจ PMI เคลื่อนลงล่างและออกซ้ายในภาวะ LV dilatation · เสียงหัวใจ S1 = ปิด Mitral/Tricuspid, S2 = ปิด Aortic/Pulmonic'
    },
    etymology: { roots: ['ละติน cor / กรีก kardia = หัวใจ', 'ventriculus = ท้องน้อย/ห้องล่าง'], related: ['Cardiology', 'Myocardium', 'Electrocardiogram (ECG)'] },
    citizenInfo: {
      where: 'อยู่กลางหน้าอกค่อนไปทางซ้าย ขนาดประมาณกำปั้นของคุณเอง มีกระดูกซี่โครงคอยปกป้อง',
      role: 'ทำหน้าที่เหมือนเครื่องปั๊มน้ำที่ไม่เคยหยุดพัก ตลอดชีวิตเต้นมากกว่า 2.5 พันล้านครั้ง สูบฉีดเลือดที่มีออกซิเจนไปเลี้ยงสมองและทุกส่วนของร่างกาย',
      warnings: ['เจ็บแน่นกลางอกเหมือนมีของหนักทับ ร้าวไปกรามหรือแขนซ้าย', 'เหนื่อยง่ายผิดปกติ นอนราบแล้วหอบต้องหนุนหมอนสูง', 'ใจสั่น หน้ามืด หรือขาบวมสองข้าง'],
      care: 'ออกกำลังกายแอโรบิกสัปดาห์ละ 150 นาที ลดเค็ม ลดไขมันอิ่มตัว งดบุหรี่ และตรวจความดัน-น้ำตาล-ไขมันในเลือดสม่ำเสมอ'
    }
  }),

  S({
    id: 'heart_right_ventricle', fma: 'FMA:7098', system: 'heart', region: 'thorax',
    th: 'หัวใจห้องล่างขวา', en: 'Right Ventricle', la: 'Ventriculus dexter',
    summary: 'ห้องหัวใจรูปเสี้ยวพระจันทร์ที่อยู่ด้านหน้าสุดของหัวใจติดหลังกระดูกสันอก ผนังบางกว่าห้องล่างซ้าย (3–5 มม.) สูบฉีดเลือดดำแรงดันต่ำเข้าสู่ปอดเพื่อฟอกออกซิเจน',
    location: 'พื้นผิวด้านหน้าส่วนใหญ่ของหัวใจ หลังกระดูกสันอก',
    measurements: 'ความดันซิสโตลิกปกติ ~25/4 mmHg (ต่ำกว่าห้องซ้าย ~5 เท่าเพราะแรงต้านปอดต่ำ)',
    substructures: ['Conus arteriosus (Infundibulum)', 'Moderator band (Septomarginal trabecula)', '3 Papillary muscles'],
    relations: ['heart_right_atrium','heart_left_ventricle','pulmonary_artery','heart_valves','sternum'],
    vascular: {
      arterial: 'Right coronary artery (RCA — Marginal & PDA branches)',
      venous: 'Anterior cardiac veins → Right atrium โดยตรง',
      lymphatic: 'Mediastinal lymph nodes',
      nerve: 'Cardiac autonomic plexus (T1–T4 & CN X)',
      links: ['coronary_arteries','pulmonary_artery']
    },
    physiology: { summary: 'รับเลือดดำจากห้องบนขวาผ่านลิ้น Tricuspid แล้วบีบส่งผ่านลิ้น Pulmonary เข้าสู่ปอดทั้งสองข้าง โดยมี Moderator band นำกระแสไฟฟ้าแขนง Right bundle branch ไปยังผนังอิสระ', values: ['ความดัน RV: 25 / 0–5 mmHg', 'ความดันหลอดเลือดปอดเฉลี่ย (mPAP): 12–16 mmHg'], simId: 'cardiac' },
    clinical: {
      conditions: ['Right-sided heart failure / Cor pulmonale (หลอดเลือดดำคอโป่ง JVD ตับโต ขาบวม)', 'Right ventricular MI (RCA อุดตัน — ห้ามให้ยาขยายหลอดเลือดดำ Nitroglycerin เพราะจะช็อก!)', 'บาดแผลถูกแทงกลางหน้าอกมักโดนห้องล่างขวาก่อน'],
      exam: 'ตรวจ Jugular Venous Pressure (JVP) และ Parasternal heave',
      nl: 'NL Step 2–3: กล้ามเนื้อหัวใจตายผนังล่าง (Inferior STEMI: leads II, III, aVF) ต้องตรวจ Right-sided lead V4R เสมอเพื่อคัดกรอง RV infarction ก่อนให้ Nitrate'
    },
    etymology: { roots: ['ละติน dexter = ด้านขวา + ventriculus = ห้องล่าง'], related: ['Dextrocardia', 'Cor pulmonale'] }
  }),

  S({
    id: 'heart_right_atrium', fma: 'FMA:7096', system: 'heart', region: 'thorax',
    th: 'หัวใจห้องบนขวาและ SA Node', en: 'Right Atrium & SA Node', la: 'Atrium dextrum',
    summary: 'ห้องรับเลือดดำจากทั่วร่างกายผ่าน SVC, IVC และ Coronary sinus เป็นที่ตั้งของตัวกำหนดจังหวะหัวใจตามธรรมชาติ (SA node) และ AV node',
    location: 'ขอบขวาของหัวใจ ระดับซี่โครงที่ 3–6 ด้านขวาของสันอก',
    measurements: 'ความดันปกติ 2–6 mmHg · อัตราการยิงไฟฟ้าของ SA node 60–100 ครั้ง/นาที',
    substructures: ['Sinoatrial (SA) node', 'Atrioventricular (AV) node (Koch triangle)', 'Fossa ovalis (รอยปิดจากระยะทารก)', 'Crista terminalis & Pectinate muscles'],
    relations: ['superior_vena_cava','inferior_vena_cava','heart_right_ventricle','heart_left_atrium','heart_valves'],
    vascular: {
      arterial: 'SA nodal artery (มาจาก RCA ~60%, LCx ~40%) และ AV nodal artery (มาจาก RCA ~85%)',
      venous: 'Coronary sinus เปิดเข้าห้องบนขวาโดยตรง',
      lymphatic: 'Mediastinal lymph nodes',
      nerve: 'Right vagus nerve (ชะลอ SA node) · Sympathetic cardiac nerves',
      links: ['superior_vena_cava','inferior_vena_cava','vagus_nerve']
    },
    physiology: { summary: 'SA node สร้างกระแสไฟฟ้าเองได้ (Pacemaker automaticity) ส่งคลื่นไฟฟ้ากระจายทั่วห้องบน (P wave บน ECG) แล้วชะลอที่ AV node (PR interval) เพื่อให้ห้องล่างเติมเลือดเต็มก่อนบีบ พร้อมหลั่งฮอร์โมน ANP เมื่อผนังยืดตึง', values: ['SA node: 60–100 bpm', 'AV node: 40–60 bpm', 'CVP ปกติ: 2–6 mmHg'], simId: 'cardiac' },
    clinical: {
      conditions: ['Atrial fibrillation (AF — ไม่มี P wave, irregularly irregular)', 'Sick sinus syndrome & AV block', 'Atrial septal defect (ASD — เสียง S2 แยกกว้างคงที่ Fixed split S2)'],
      exam: 'คลำชีพจรประเมินความสม่ำเสมอและอ่านคลื่นไฟฟ้าหัวใจ ECG (P wave, PR interval 0.12–0.20 วินาที)',
      nl: 'NL Step 1–2: ภาวะหัวใจเต้นช้า/AV block ใน Inferior MI มักเกิดจาก RCA อุดตันทำให้ AV nodal artery ขาดเลือด'
    },
    etymology: { roots: ['ละติน atrium = โถงรับแขกหน้าบ้าน'], related: ['Atrial natriuretic peptide (ANP)', 'Sinoatrial'] }
  }),

  S({
    id: 'heart_left_atrium', fma: 'FMA:7097', system: 'heart', region: 'thorax', core: false,
    th: 'หัวใจห้องบนซ้าย', en: 'Left Atrium', la: 'Atrium sinistrum',
    summary: 'ห้องหัวใจที่อยู่ด้านหลังสุดของหัวใจ ชิดด้านหน้าของหลอดอาหาร รับเลือดแดงที่มีออกซิเจนเต็มเปี่ยมจากปอดผ่านหลอดเลือดดำพัลโมนารี 4 เส้น',
    location: 'ฐานด้านหลังของหัวใจ หน้าหลอดอาหารและใต้จุดแยกหลอดลม (Carina)',
    measurements: 'ความดันปกติ 6–12 mmHg (สะท้อนผ่านค่า PCWP)',
    substructures: ['4 Pulmonary vein ostia', 'Left atrial appendage (LAA — จุดเกิดลิ่มเลือดใน AF)', 'Mitral orifice'],
    relations: ['pulmonary_veins','heart_left_ventricle','esophagus','trachea','heart_valves'],
    vascular: {
      arterial: 'Left circumflex coronary artery (LCx)',
      venous: 'Oblique vein of left atrium → Coronary sinus',
      lymphatic: 'Tracheobronchial lymph nodes',
      nerve: 'Cardiac plexus (Vagus & Sympathetic)',
      links: ['pulmonary_veins','coronary_arteries']
    },
    physiology: { summary: 'รับเลือดแดงจากปอดและส่งผ่านลิ้น Mitral ลงห้องล่างซ้าย การหดตัวของห้องบน (Atrial kick) ช่วยเติมปริมาตรเลือดช่วงท้ายได้ ~20%', values: ['ความดัน LA ปกติ: 6–12 mmHg'], simId: 'cardiac' },
    clinical: {
      conditions: ['Left atrial enlargement จาก Mitral stenosis (กดหลอดอาหารทำให้กลืนลำบาก และกด Left recurrent laryngeal nerve ทำให้เสียงแหบ = Ortner syndrome)', 'ลิ่มเลือดใน Left atrial appendage ในผู้ป่วย AF → เสี่ยง Stroke'],
      exam: 'ตรวจ Transesophageal echocardiogram (TEE) สอดหัวตรวจผ่านหลอดอาหารซึ่งอยู่ชิดห้องบนซ้ายพอดีเพื่อหาลิ่มเลือด',
      nl: 'NL Step 1–3: หัวใจห้องบนซ้ายโตใน Mitral stenosis ทำให้เกิด P mitrale (notched P wave ใน lead II) และเสี่ยงลิ่มเลือดหลุดอุดหลอดเลือดสมอง'
    },
    etymology: { roots: ['ละติน sinister = ด้านซ้าย'], related: ['Atrioventricular', 'Mitral'] }
  }),

  S({
    id: 'heart_valves', fma: 'FMA:7110', system: 'heart', region: 'thorax',
    th: 'ลิ้นหัวใจทั้ง 4 ลิ้น', en: 'Cardiac Valves (M, T, A, P)', la: 'Valvae cordis',
    summary: 'ลิ้นเนื้อเยื่อเกี่ยวพัน 4 ชุดที่วางบนแกนไฟบรัส (Fibrous skeleton) บังคับให้เลือดไหลทิศทางเดียว: ลิ้นกั้นบน-ล่าง (Tricuspid & Mitral) และลิ้นพระจันทร์เสี้ยว (Pulmonary & Aortic)',
    location: 'เรียงตัวในระนาบเฉียงกลางหัวใจ · จุดฟังเสียงบนหน้าอก (APTM) ต่างจากตำแหน่งจริงตามทิศทางการไหลของเลือด',
    measurements: 'พื้นที่เปิดลิ้น Aortic ปกติ 3–4 ซม.² · Mitral ปกติ 4–6 ซม.²',
    substructures: ['Mitral (Bicuspid) valve — 2 ใบ', 'Tricuspid valve — 3 ใบ', 'Aortic semilunar valve — 3 กระเปาะ', 'Pulmonary semilunar valve — 3 กระเปาะ'],
    relations: ['heart_left_ventricle','heart_right_ventricle','heart_left_atrium','heart_right_atrium','aortic_arch','pulmonary_artery'],
    vascular: {
      arterial: 'ใบลิ้นส่วนใหญ่ไม่มีหลอดเลือด (avascular) รับสารอาหารโดยการแพร่จากเลือดในห้องหัวใจโดยตรง',
      venous: 'ฐานลิ้นระบายเข้า Cardiac veins',
      lymphatic: 'Cardiac lymphatic plexus',
      nerve: 'ฐานลิ้นมีปลายประสาทรับแรงตึง',
      links: ['aortic_arch','pulmonary_artery']
    },
    physiology: { summary: 'เปิดและปิดแบบพาสซีฟตามความต่างความดันระหว่างห้องหัวใจ การปิดของ Mitral/Tricuspid ก่อเสียง S1 และปิด Aortic/Pulmonic ก่อเสียง S2', values: ['จุดฟัง Aortic: 2nd R-ICS', 'Pulmonic: 2nd L-ICS', 'Tricuspid: 4th–5th L-LSB', 'Mitral: 5th L-ICS MCL'], simId: 'cardiac' },
    clinical: {
      conditions: ['Aortic stenosis (เสียงฟู่ Crescendo-decrescendo systolic murmur ร้าวไปคอ · อาการ SAD: Syncope, Angina, Dyspnea)', 'Mitral regurgitation (Holosystolic murmur ร้าวไปรักแร้)', 'Infective endocarditis (ลิ้น Tricuspid ในผู้ใช้ยาฉีดเข้าเส้น)'],
      exam: 'ฟังเสียงหัวใจ 4 ตำแหน่งหลัก ("All Physicians Take Money": A–P–T–M) พร้อมจับชีพจรคอเพื่อแยก Systole/Diastole',
      nl: 'NL Step 1–3: ลิ้นหัวใจที่พบรอยโรคจาก Rheumatic fever บ่อยที่สุดคือ Mitral > Aortic > Tricuspid > Pulmonary'
    },
    etymology: { roots: ['ละติน valva = บานประตูพับ', 'mitra = หมวกมุขนายกสองแฉก (ลิ้น Mitral)'], related: ['Valvuloplasty', 'Bicuspid'] }
  }),

  S({
    id: 'coronary_arteries', fma: 'FMA:50060', system: 'heart', region: 'thorax',
    th: 'หลอดเลือดแดงโคโรนารี (เลี้ยงหัวใจ)', en: 'Coronary Arteries (LAD, LCx, RCA)', la: 'Arteriae coronariae',
    summary: 'หลอดเลือดแดงคู่แรกที่แตกออกจากโคนเอออร์ตา (Aortic sinuses) โอบล้อมกล้ามเนื้อหัวใจเหมือนมงกุฎ นำออกซิเจนไปหล่อเลี้ยงเซลล์กล้ามเนื้อหัวใจที่ไม่เคยหยุดเต้น',
    location: 'พาดในร่องบนผิวนอกหัวใจ (Atrioventricular & Interventricular sulci)',
    measurements: 'เลือดไหลเข้ากล้ามเนื้อหัวใจห้องซ้ายมากถึง ~80% ในช่วงคลายตัว (Diastole)',
    substructures: ['Left main coronary artery (LMCA)', 'Left anterior descending (LAD — เลี้ยงผนังหน้าและ 2/3 หน้าของผนังกั้น)', 'Left circumflex (LCx — เลี้ยงผนังข้าง)', 'Right coronary artery (RCA — เลี้ยงผนังล่าง, RV, SA/AV nodes)'],
    relations: ['heart_left_ventricle','heart_right_ventricle','aortic_arch','heart_valves'],
    vascular: {
      arterial: 'แตกจาก Left & Right aortic sinuses เหนือลิ้นเอออร์ติก',
      venous: 'Great, Middle & Small cardiac veins → Coronary sinus',
      lymphatic: 'Subepicardial lymphatic plexus',
      nerve: 'Autonomic vasodilator/vasoconstrictor fibers (แต่การควบคุมหลักคือ Local metabolic autoregulation เช่น Adenosine)',
      links: ['aortic_arch','heart_left_ventricle']
    },
    physiology: { summary: 'กล้ามเนื้อหัวใจดึงออกซิเจนจากเลือดสูงถึง 70–75% อยู่แล้วในขณะพัก ดังนั้นเมื่อต้องการออกซิเจนเพิ่มต้องขยายหลอดเลือดโคโรนารีด้วย Adenosine และ Nitric oxide เป็นหลัก', values: ['Coronary blood flow ขณะพัก: ~250 mL/min (~5% ของ CO)', 'หลอดเลือดที่อุดตันบ่อยสุด: LAD (~45–50%)'], simId: 'cardiac' },
    clinical: {
      conditions: ['Acute Coronary Syndrome (STEMI / NSTEMI / Unstable angina)', 'Stable angina (เจ็บอกเวลาออกแรงเมื่อหลอดเลือดตีบ >70%)', 'Coronary artery bypass grafting (CABG ใช้ LIMA ต่อข้ามจุดตีบ LAD)'],
      exam: 'ตรวจ ECG 12 leads ระบุตำแหน่งหลอดเลือดตีบ (V1–V4 = LAD, II/III/aVF = RCA, I/aVL/V5–V6 = LCx) และเจาะค่า High-sensitivity Troponin',
      nl: 'NL Step 1–3: LAD อุดตัน ("Widowmaker") ทำให้เกิด Anterior STEMI ใน leads V1–V4 · RCA (Right-dominant ~85%) ให้แขนง PDA เลี้ยงผนังล่างและ AV node'
    },
    etymology: { roots: ['ละติน corona = มงกุฎ (ล้อมรอบหัวใจเหมือนมงกุฎ)'], related: ['Coronary angiography', 'Coronary sinus'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     4. ARTERIAL SYSTEM (10)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'aortic_arch', fma: 'FMA:3768', system: 'arteries', region: 'thorax',
    th: 'หลอดเลือดแดงใหญ่ส่วนโค้ง (Aortic Arch)', en: 'Ascending Aorta & Aortic Arch', la: 'Arcus aortae',
    summary: 'หลอดเลือดแดงใหญ่ที่สุดของร่างกายที่พุ่งขึ้นจากหัวใจห้องล่างซ้ายแล้วโค้งข้ามขั้วปอดซ้าย แตกแขนงใหญ่ 3 เส้นไปเลี้ยงศีรษะและแขนทั้งสองข้าง',
    location: 'ช่องอกส่วนกลางและส่วนบน (Superior mediastinum) ระดับ T4',
    measurements: 'เส้นผ่านศูนย์กลาง 2.5–3.2 ซม. · ผนังอุดมด้วยเส้นใย Elastin ทำหน้าที่เป็น Windkessel (สปริงรักษาระดับแรงดันช่วงคลายตัว)',
    substructures: ['Ascending aorta', 'Brachiocephalic trunk (ขวา)', 'Left common carotid artery', 'Left subclavian artery', 'Ligamentum arteriosum'],
    relations: ['heart_left_ventricle','heart_valves','pulmonary_artery','trachea','vagus_nerve','thoracic_abdominal_aorta','carotid_arteries'],
    vascular: {
      arterial: 'Vasa vasorum เลี้ยงผนังชั้นนอกของเอออร์ตาเอง',
      venous: 'Left brachiocephalic vein พาดผ่านด้านหน้าแขนงทั้ง 3',
      lymphatic: 'Superior mediastinal lymph nodes',
      nerve: 'Aortic arch baroreceptors (ส่งสัญญาณความดันเลือดผ่าน CN X) · Left recurrent laryngeal nerve คล้องใต้โค้งเอออร์ตา!',
      links: ['carotid_arteries','subclavian_brachial_artery','thoracic_abdominal_aorta','vagus_nerve']
    },
    physiology: { summary: 'ผนังยืดหยุ่นขยายรับคลื่นเลือดช่วง Systole แล้วหดคืนตัวช่วง Diastole ทำให้เลือดไหลต่อเนื่องทั่วร่างกายและคงความดัน Diastolic ไว้ที่ ~80 mmHg', values: ['ความเร็วเลือดสูงสุดในเอออร์ตา: ~100–130 ซม./วินาที'], simId: 'cardiac' },
    clinical: {
      conditions: ['Aortic dissection (เจ็บอกฉีกขาดร้าวทะลุหลัง ความดันแขนซ้าย-ขวาต่างกัน >20 mmHg)', 'Coarctation of the aorta (ตีบใกล้ Ligamentum arteriosum)', 'Thoracic aortic aneurysm กด Left recurrent laryngeal nerve → เสียงแหบ'],
      exam: 'วัดความดันโลหิตแขนทั้งสองข้างและเปรียบเทียบชีพจร Radial–Femoral delay',
      nl: 'NL Step 1–3: Aortic dissection ชนิด Stanford Type A (เกี่ยว Ascending aorta) ต้องผ่าตัดฉุกเฉิน · Type B (หลัง Left subclavian) คุมความดัน/HR ด้วย IV beta-blocker'
    },
    etymology: { roots: ['กรีก aeirein = ยกขึ้น/แขวนไว้ (อริสโตเติลตั้งชื่อให้หลอดใหญ่ที่แขวนหัวใจ)'], related: ['Aortitis', 'Coarctation'] }
  }),

  S({
    id: 'thoracic_abdominal_aorta', fma: 'FMA:3789', system: 'arteries', region: 'abdomen',
    th: 'หลอดเลือดแดงใหญ่ส่วนอกและช่องท้อง', en: 'Descending Thoracic & Abdominal Aorta', la: 'Aorta descendens',
    summary: 'ลำต้นหลอดเลือดแดงหลักที่ทอดยาวชิดด้านหน้า-ซ้ายของกระดูกสันหลังจาก T4 ผ่านช่องกะบังลม T12 ลงไปแตกแขนงเป็น Common iliac arteries ที่ระดับ L4',
    location: 'หลังช่องอกและหลังเยื่อบุช่องท้อง (Retroperitoneal) ชิดกระดูกสันหลัง T4–L4',
    measurements: 'เส้นผ่านศูนย์กลางช่องท้องปกติ <2.0 ซม. (ถ้า ≥3.0 ซม. เรียกว่า Aneurysm)',
    substructures: ['Thoracic aorta (T4–T12)', 'Celiac trunk (T12)', 'SMA (L1)', 'Renal arteries (L1–L2)', 'IMA (L3)', 'Aortic bifurcation (L4)'],
    relations: ['aortic_arch','diaphragm','inferior_vena_cava','celiac_mesenteric_artery','renal_arteries','iliac_femoral_artery','lumbar_spine'],
    vascular: {
      arterial: 'ให้แขนง Intercostal, Celiac, SMA, Renal, Gonadal, IMA และ Lumbar arteries',
      venous: 'ทอดขนานด้านซ้ายของ Inferior vena cava',
      lymphatic: 'Para-aortic lymph nodes ล้อมรอบ',
      nerve: 'Aortic & Celiac autonomic plexuses',
      links: ['aortic_arch','celiac_mesenteric_artery','renal_arteries','iliac_femoral_artery']
    },
    physiology: { summary: 'กระจายเลือดแดงแรงดันสูงเข้าสู่ผนังอก อวัยวะช่องท้องทั้งหมด ไต และรยางค์ล่าง', values: ['ตำแหน่งแยกเป็น Common iliac arteries: ระดับ L4 (ตรงกับสะดือ/Iliac crest)'], simId: 'cardiac' },
    clinical: {
      conditions: ['Abdominal Aortic Aneurysm (AAA — ก้อนเต้นตามชีพจรกลางท้อง แตกแล้วปวดหลัง/ช็อก กลุ่มเสี่ยง: ชายอายุ ≥65 ปีที่เคยสูบบุหรี่)', 'Aortoenteric fistula'],
      exam: 'คลำก้อนเต้นกลางท้องเหนือสะดือ และตรวจอัลตราซาวด์คัดกรอง AAA ในชาย 65–75 ปีที่เคยสูบบุหรี่',
      nl: 'NL Step 2–3: แขนงหน้า 3 เส้นของ Abdominal aorta ตามระดับกระดูกสันหลัง — Celiac (T12, Foregut), SMA (L1, Midgut), IMA (L3, Hindgut)'
    },
    etymology: { roots: ['ละติน descendere = ลงล่าง'], related: ['Aneurysm', 'Retroperitoneal'] }
  }),

  S({
    id: 'pulmonary_artery', fma: 'FMA:8615', system: 'arteries', region: 'thorax',
    th: 'หลอดเลือดแดงพัลโมนารี', en: 'Pulmonary Trunk & Arteries', la: 'Truncus pulmonalis',
    summary: 'หลอดเลือดแดงเพียงชุดเดียวในผู้ใหญ่ที่ลำเลียง "เลือดออกซิเจนต่ำ (เลือดดำ)" ออกจากหัวใจห้องล่างขวาไปแลกเปลี่ยนก๊าซที่ปอดซ้ายและขวา',
    location: 'พุ่งออกจากหัวใจห้องล่างขวาขึ้นไปแยกใต้โค้งเอออร์ตาที่ระดับ T5',
    measurements: 'ความดันปกติ 25/10 mmHg (เฉลี่ย ~15 mmHg) แรงต้านต่ำกว่าวงจรทั่วร่างกาย 5–10 เท่า',
    substructures: ['Pulmonary trunk', 'Right pulmonary artery (ยาวกว่า ทอดใต้โค้งเอออร์ตา)', 'Left pulmonary artery', 'Ligamentum arteriosum'],
    relations: ['heart_right_ventricle','aortic_arch','right_lung','left_lung','trachea','pulmonary_veins'],
    vascular: {
      arterial: 'ผนังบางกว่าเอออร์ตามากเพราะรับแรงดันต่ำ',
      venous: 'เชื่อมต่อเครือข่ายฝอยถุงลมไปยัง Pulmonary veins',
      lymphatic: 'Hilar & Tracheobronchial lymph nodes',
      nerve: 'Pulmonary autonomic plexus (หดตัวตอบสนองต่อภาวะขาดออกซิเจน = Hypoxic pulmonary vasoconstriction)',
      links: ['heart_right_ventricle','right_lung','left_lung']
    },
    physiology: { summary: 'รับเลือดออกซิเจนต่ำทั้ง 100% ของ Cardiac output ส่งไปฟอกที่ปอด และมีกลไกหดหลอดเลือดเฉพาะบริเวณที่ปอดระบายอากาศไม่ดีเพื่อเบี่ยงเลือดไปถุงลมที่ยังมีออกซิเจน', values: ['SpO₂ เลือดดำผสม (SvO₂) ใน PA: ~70–75%'], simId: 'respiratory' },
    clinical: {
      conditions: ['Pulmonary Embolism (PE — ลิ่มเลือดจากขาอุดกั้นจนหอบฉับพลัน เจ็บอก หายใจเร็ว ช็อก)', 'Pulmonary hypertension (mPAP >20 mmHg)', 'Patent ductus arteriosus (PDA)'],
      exam: 'ประเมิน Wells score, D-dimer และ CT Pulmonary Angiography (CTPA) เพื่อวินิจฉัย PE',
      nl: 'NL Step 1–3: Saddle embolus ที่จุดแยก Pulmonary trunk ทำให้หัวใจห้องขวาสูบฉีดเลือดไปปอดไม่ได้ เกิด Obstructive shock และเสียชีวิตฉับพลัน'
    },
    etymology: { roots: ['ละติน pulmo = ปอด'], related: ['Pulmonology', 'Cardiopulmonary'] }
  }),

  S({
    id: 'carotid_arteries', fma: 'FMA:3939', system: 'arteries', region: 'neck',
    th: 'หลอดเลือดแดงคาโรติด', en: 'Common, Internal & External Carotid Arteries', la: 'Arteria carotis communis',
    summary: 'หลอดเลือดแดงหลักคู่ซ้าย-ขวาที่ลำเลียงเลือดแดงขึ้นไปเลี้ยงสมองและใบหน้า แบ่งเป็น Internal carotid (เลี้ยงสมอง-ตา) และ External carotid (เลี้ยงใบหน้า-หนังศีรษะ) ที่ระดับ C4',
    location: 'ทอดขึ้นในปลอกหลอดเลือดคอ (Carotid sheath) คู่กับ Internal jugular vein และ Vagus nerve',
    measurements: 'จุดแยก Carotid bifurcation อยู่ที่ระดับขอบบนกระดูกอ่อนไทรอยด์ (C4)',
    substructures: ['Common carotid artery', 'Carotid sinus (Baroreceptor ตรวจความดันเลือด)', 'Carotid body (Chemoreceptor ตรวจ O₂/CO₂/pH)', 'Internal & External carotid arteries'],
    relations: ['aortic_arch','circle_of_willis','jugular_veins','vagus_nerve','scm_neck','thyroid_parathyroid'],
    vascular: {
      arterial: 'ขวาแตกจาก Brachiocephalic trunk · ซ้ายแตกจาก Aortic arch โดยตรง',
      venous: 'ขนานด้านในต่อ Internal jugular vein',
      lymphatic: 'Deep cervical lymph nodes',
      nerve: 'Glossopharyngeal nerve (CN IX) รับสัญญาณจาก Carotid sinus & Carotid body',
      links: ['aortic_arch','circle_of_willis','jugular_veins','vagus_nerve']
    },
    physiology: { summary: 'ส่งเลือดเลี้ยงสมองส่วนหน้าและกลาง ~80% ของเลือดสมองทั้งหมด และมีตัวรับความดัน (Carotid sinus) ควบคุมความดันเลือดอัตโนมัติแบบวินาทีต่อวินาที', values: ['เลือดเลี้ยงสมองรวม: ~750 mL/min (~15% ของ CO)'], simId: 'cardiac' },
    clinical: {
      conditions: ['Carotid artery atherosclerosis & stenosis → TIA / Ischemic stroke / Amaurosis fugax (ตามืดชั่วคราวข้างเดียว)', 'Carotid sinus hypersensitivity (กด/นวดคอแล้วหัวใจเต้นช้าจนเป็นลม)'],
      exam: 'คลำชีพจร Carotid ทีละข้างเท่านั้น (ห้ามกดพร้อมกันสองข้าง!) และฟังเสียงฟู่ Carotid bruit',
      nl: 'NL Step 1–2: องค์ประกอบใน Carotid sheath — Internal jugular vein (นอก), Common/Internal carotid artery (ใน), Vagus nerve (หลัง-กลาง)'
    },
    etymology: { roots: ['กรีก karoun = ทำให้หลับลึก/หมดสติ (เมื่อถูกบีบเลือดไปสมองหยุดไหล)'], related: ['Carotid endarterectomy'] }
  }),

  S({
    id: 'circle_of_willis', fma: 'FMA:50410', system: 'arteries', region: 'head',
    th: 'วงแหวนหลอดเลือดสมอง (Circle of Willis)', en: 'Cerebral Arterial Circle (Circle of Willis)', la: 'Circulus arteriosus cerebri',
    summary: 'วงแหวนเชื่อมหลอดเลือดแดงที่ฐานสมอง ผสานระบบเลือดส่วนหน้า (Internal carotid) กับส่วนหลัง (Vertebrobasilar) เพื่อเป็นทางเลี่ยงฉุกเฉินเมื่อหลอดเลือดเส้นหนึ่งตีบ',
    location: 'ฐานสมองในช่อง Subarachnoid space รอบก้านต่อมใต้สมองและ Optic chiasm',
    measurements: 'แตกเป็น 3 หลอดเลือดสมองหลัก: ACA, MCA และ PCA',
    substructures: ['Anterior cerebral arteries (ACA) & Anterior communicating a. (ACom)', 'Middle cerebral arteries (MCA)', 'Posterior cerebral arteries (PCA) & Posterior communicating aa. (PCom)', 'Basilar artery'],
    relations: ['carotid_arteries','frontal_lobe','temporal_lobe','occipital_lobe','brainstem','pituitary_pineal','eye_optic'],
    vascular: {
      arterial: 'เชื่อมระหว่าง Internal carotid arteries กับ Basilar artery',
      venous: 'สมองระบายผ่าน Dural venous sinuses (Superior sagittal, Transverse, Sigmoid)',
      lymphatic: 'ระบบ Glymphatic & Meningeal lymphatics',
      nerve: 'เส้นใยประสาท Sympathetic และ Trigeminal รอบผนังหลอดเลือดสมอง',
      links: ['carotid_arteries','frontal_lobe','brainstem']
    },
    physiology: { summary: 'รักษาสมดุลการไหลเวียนเลือดสมอง (Cerebral autoregulation คงที่ในช่วง MAP 60–150 mmHg) แม้ความดันเลือดจะเปลี่ยนแปลง', values: ['ACA = ขาฝั่งตรงข้าม', 'MCA = หน้า+แขน+ภาษา', 'PCA = ลานสายตา'], simId: 'neuro' },
    clinical: {
      conditions: ['Saccular (Berry) aneurysm แตก → Subarachnoid hemorrhage (ปวดหัวรุนแรงสุดในชีวิตแบบ Thunderclap; พบบ่อยสุดที่ ACom)', 'MCA stroke (แขนและหน้าอ่อนแรงฝั่งตรงข้าม + Aphasia หากเป็นซีกเด่น)', 'PCom aneurysm กด CN III (หนังตาตก ม่านตาขยาย ตาเหล่ออกล่าง)'],
      exam: 'ประเมิน FAST (Face, Arm, Speech, Time) และส่ง Non-contrast CT brain ทันทีเมื่อสงสัย Stroke',
      nl: 'NL Step 1–3: ตำแหน่ง Berry aneurysm พบบ่อยสุดคือ ACom (กด Optic chiasm → Bitemporal hemianopia) และ PCom (กด CN III → "Down and out" + blown pupil)'
    },
    etymology: { roots: ['ตั้งตาม Thomas Willis (1664) แพทย์ชาวอังกฤษผู้วาดแผนผังหลอดเลือดฐานสมองอย่างละเอียด'], related: ['Cerebrovascular accident (CVA)'] }
  }),

  S({
    id: 'subclavian_brachial_artery', fma: 'FMA:3951', system: 'arteries', region: 'upper_limb', core: false,
    th: 'หลอดเลือดแดงแขน (ซับเคลเวียน-เบรเคียล)', en: 'Subclavian, Axillary & Brachial Arteries', la: 'Arteria subclavia et brachialis',
    summary: 'เส้นทางหลอดเลือดแดงต่อเนื่องสายหลักของรยางค์บน เปลี่ยนชื่อตามเขตกายวิภาค: Subclavian (ใต้ไหปลาร้า) → Axillary (รักแร้) → Brachial (ต้นแขน)',
    location: 'จากฐานคอพาดเหนือซี่โครงที่ 1 ผ่านรักแร้ลงด้านในของต้นแขนถึงข้อพับศอก',
    measurements: 'Brachial artery เป็นตำแหน่งมาตรฐานในการพันผ้าวัดความดันโลหิต (BP cuff)',
    substructures: ['Subclavian artery (ให้แขนง Vertebral & Internal thoracic)', 'Axillary artery', 'Brachial artery', 'Profunda brachii artery'],
    relations: ['aortic_arch','clavicle','humerus','biceps_brachii','radial_ulnar_artery','brachial_plexus_nerves'],
    vascular: {
      arterial: 'ต่อเนื่องจาก Aortic arch (ซ้าย) / Brachiocephalic trunk (ขวา)',
      venous: 'ขนานกับ Brachial, Axillary และ Subclavian veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'โอบล้อมด้วย Cords ของ Brachial plexus และ Median nerve',
      links: ['aortic_arch','radial_ulnar_artery','upper_limb_veins','brachial_plexus_nerves']
    },
    physiology: { summary: 'ส่งเลือดเลี้ยงสมองส่วนหลัง (ผ่าน Vertebral a.) ผนังหน้าอก และกล้ามเนื้อแขน-มือทั้งหมด', values: ['ตำแหน่งฟังเสียง Korotkoff วัด BP: Brachial artery ที่ข้อพับศอก'], simId: 'cardiac' },
    clinical: {
      conditions: ['Subclavian steal syndrome (ตีบต้น Subclavian ทำให้ดึงเลือดย้อนจาก Vertebral a. เวลายกแขนออกแรงจนเวียนศีรษะ)', 'Thoracic outlet syndrome', 'Brachial artery injury ใน Supracondylar humerus fracture'],
      exam: 'คลำชีพจร Brachial ด้านในเอ็น Biceps ที่ข้อพับศอก',
      nl: 'NL Step 1–2: Internal thoracic (mammary) artery เป็นแขนงของ Subclavian artery และเป็นกราฟต์ที่ดีที่สุดในการผ่าตัดทำทางเบี่ยงหลอดเลือดหัวใจ CABG'
    },
    etymology: { roots: ['ละติน sub- = ใต้ + clavicula = ไหปลาร้า', 'brachium = ต้นแขน'], related: ['Brachial plexus'] }
  }),

  S({
    id: 'radial_ulnar_artery', fma: 'FMA:22730', system: 'arteries', region: 'upper_limb', core: false,
    th: 'หลอดเลือดแดงปลายแขน (เรเดียลและอัลนา)', en: 'Radial & Ulnar Arteries', la: 'Arteria radialis et ulnaris',
    summary: 'หลอดเลือดแดงคู่ปลายแขนที่แตกจาก Brachial artery ที่ข้อพับศอก ลงไปเชื่อมต่อกันเป็นวงโค้งคู่ในฝ่ามือ (Superficial & Deep palmar arches)',
    location: 'Radial อยู่ฝั่งนิ้วโป้ง (ตำแหน่งจับชีพจรข้อมือ) · Ulnar อยู่ฝั่งนิ้วก้อย',
    measurements: 'เชื่อมกันแบบ Dual supply ในฝ่ามือเพื่อป้องกันมือขาดเลือดหากเส้นหนึ่งถูกกด',
    substructures: ['Radial artery', 'Ulnar artery', 'Superficial palmar arch (หลักจาก Ulnar)', 'Deep palmar arch (หลักจาก Radial)'],
    relations: ['subclavian_brachial_artery','radius_ulna','hand_bones','forearm_muscles'],
    vascular: {
      arterial: 'แตกจาก Brachial artery ระดับคอของกระดูกเรเดียส',
      venous: 'Radial & Ulnar venae comitantes',
      lymphatic: 'Cubital & Axillary lymph nodes',
      nerve: 'Radial artery ขนาน Superficial radial nerve · Ulnar artery ขนาน Ulnar nerve (Guyon canal)',
      links: ['subclavian_brachial_artery']
    },
    physiology: { summary: 'เลี้ยงกล้ามเนื้อปลายแขนและมือ และเป็นจุดตรวจชีพจร/เจาะเลือดแดงตรวจก๊าซ (ABG) ที่เข้าถึงง่ายที่สุด', values: ['ตำแหน่งคลำ Radial pulse: ด้านนอกของเอ็น Flexor carpi radialis'], simId: 'cardiac' },
    clinical: {
      conditions: ['การเจาะ Arterial Blood Gas (ABG) และการสวนสายหัวใจผ่าน Radial artery', 'ต้องทำ Modified Allen test ก่อนเจาะหรือใส่สาย Radial เพื่อยืนยันว่า Ulnar artery เลี้ยงมือแทนได้'],
      exam: 'จับชีพจร Radial นับอัตราและจังหวะ และทำ Allen test ตรวจความสมบูรณ์ของ Palmar arch',
      nl: 'NL Step 2–3: ห้ามใส่สาย Radial arterial line หาก Modified Allen test ผิดปกติ (ฝ่ามือไม่คืนสีแดงภายใน 5–10 วินาที)'
    },
    etymology: { roots: ['ละติน radius = กระดูกเรเดียส', 'ulna = กระดูกอัลนา'], related: ['Radial pulse'] }
  }),

  S({
    id: 'celiac_mesenteric_artery', fma: 'FMA:14812', system: 'arteries', region: 'abdomen',
    th: 'หลอดเลือดแดงเลี้ยงระบบย่อยอาหาร (Celiac & SMA/IMA)', en: 'Celiac Trunk, SMA & IMA', la: 'Truncus coeliacus et Arteriae mesentericae',
    summary: 'หลอดเลือดแดงใหญ่ 3 แขนงด้านหน้าของเอออร์ตาช่องท้องที่แบ่งเขตเลี้ยงอวัยวะย่อยอาหารตามพัฒนาการเอ็มบริโอ: Celiac (Foregut), SMA (Midgut) และ IMA (Hindgut)',
    location: 'แตกจากด้านหน้าเอออร์ตาช่องท้องที่ระดับ T12, L1 และ L3',
    measurements: 'รับเลือด ~25% ของ Cardiac output และเพิ่มขึ้นมากหลังรับประทานอาหาร (Postprandial hyperemia)',
    substructures: ['Celiac trunk (Left gastric, Splenic, Common hepatic)', 'Superior mesenteric artery (SMA — เลี้ยงลำไส้เล็กถึง 2/3 ลำไส้ใหญ่ขวาง)', 'Inferior mesenteric artery (IMA — เลี้ยง 1/3 ปลายลำไส้ใหญ่ขวางถึงไส้ตรงบน)'],
    relations: ['thoracic_abdominal_aorta','liver','stomach','spleen','pancreas','small_intestine','large_intestine','hepatic_portal_vein'],
    vascular: {
      arterial: 'เชื่อมกันผ่าน Marginal artery of Drummond และ Arc of Riolan',
      venous: 'เลือดดำทั้งหมดไหลรวมเข้า Hepatic portal vein เพื่อไปกรองที่ตับก่อน',
      lymphatic: 'Celiac, Superior & Inferior mesenteric lymph nodes',
      nerve: 'Celiac & Mesenteric autonomic ganglia (Greater/Lesser splanchnic + Vagus)',
      links: ['thoracic_abdominal_aorta','hepatic_portal_vein','stomach','small_intestine','large_intestine']
    },
    physiology: { summary: 'ส่งออกซิเจนและพาสารอาหารที่ดูดซึมจากลำไส้เข้าสู่ระบบไหลเวียนพอร์ทัลตับอย่างมีประสิทธิภาพ', values: ['เขต Watershed ที่เสี่ยงขาดเลือดง่าย: Splenic flexure (จุดเชื่อม SMA–IMA) และ Rectosigmoid junction'], simId: null },
    clinical: {
      conditions: ['Acute mesenteric ischemia (ปวดท้องรุนแรงมากแต่ตรวจหน้าท้องนิ่ม = "Pain out of proportion to physical exam" ในผู้ป่วย AF)', 'Ischemic colitis ที่ Splenic flexure', 'Nutcracker syndrome (SMA หนีบ Left renal vein)'],
      exam: 'สงสัย Mesenteric ischemia เสมอในผู้สูงอายุที่เป็น AF แล้วปวดท้องเฉียบพลันรุนแรงร่วมกับ Lactate สูง',
      nl: 'NL Step 1–3: SMA ทอดพาดหน้า Duodenum ส่วนที่ 3 และ Left renal vein — แผลกระเพาะอาหารด้านหลังทะลุโดน Gastroduodenal artery (แขนง Common hepatic/Celiac) ทำให้เลือดออกรุนแรง'
    },
    etymology: { roots: ['กรีก koilia = ช่องท้อง', 'mesos = กลาง + enteron = ลำไส้'], related: ['Celiac disease', 'Mesentery'] }
  }),

  S({
    id: 'renal_arteries', fma: 'FMA:14751', system: 'arteries', region: 'abdomen',
    th: 'หลอดเลือดแดงไต', en: 'Renal Arteries', la: 'Arteriae renales',
    summary: 'หลอดเลือดแดงคู่สั้นและกว้างที่แตกด้านข้างของเอออร์ตาช่องท้องระดับ L1–L2 รับเลือดมหาศาลถึง 20–25% ของปริมาณเลือดที่หัวใจสูบฉีดทั้งหมดเพื่อนำไปกรองที่หน่วยไต',
    location: 'หลังเยื่อบุช่องท้อง ระดับ L1–L2 ใต้ SMA เล็กน้อย · ข้างขวายาวกว่าเพราะต้องทอดลอดหลัง IVC',
    measurements: 'เลือดผ่านไตสองข้างรวม ~1,100–1,200 มล./นาที (สูงสุดเมื่อเทียบต่อกรัมเนื้อเยื่อ!)',
    substructures: ['Right renal artery (ลอดหลัง IVC)', 'Left renal artery (สั้นกว่า)', 'Segmental, Interlobar, Arcuate & Afferent arterioles'],
    relations: ['thoracic_abdominal_aorta','right_kidney','left_kidney','inferior_vena_cava','adrenal_glands'],
    vascular: {
      arterial: 'แตกจาก Abdominal aorta ระดับ L1–L2 เป็น End-arteries ไม่มี collateral ระหว่างเขตย่อย',
      venous: 'Left renal vein ยาวกว่าและรับ Left gonadal vein (หากถูกหนีบทำให้เกิดอัณฑะขอดซ้าย!)',
      lymphatic: 'Para-aortic lymph nodes',
      nerve: 'Renal sympathetic plexus (กระตุ้นการหลั่ง Renin จาก Juxtaglomerular cells)',
      links: ['thoracic_abdominal_aorta','right_kidney','left_kidney','inferior_vena_cava']
    },
    physiology: { summary: 'ส่งเลือดแรงดันสูงเข้าสู่ Glomerulus เพื่อขับเคลื่อนอัตราการกรองไต (GFR ~125 mL/min) และรับรู้ภาวะความดันตกเพื่อกระตุ้นระบบ RAAS', values: ['Renal Blood Flow: 20–25% ของ Cardiac Output', 'GFR ปกติ: 90–125 mL/min/1.73m²'], simId: 'renal' },
    clinical: {
      conditions: ['Renal artery stenosis (Atherosclerosis ในผู้สูงอายุ · Fibromuscular dysplasia รูป "String of beads" ในหญิงอายุน้อย) → ความดันโลหิตสูงดื้อยา + Renal bruit', 'Renal infarction (เนื้อไตตายรูปสามเหลี่ยมลิ่ม)'],
      exam: 'ฟังเสียงฟู่ Abdominal/Flank bruit และระวังค่า Creatinine พุ่งหลังเริ่มยา ACEi/ARB ในผู้ป่วยตีบสองข้าง',
      nl: 'NL Step 1–3: การตีบของหลอดเลือดแดงไตลดแรงดันที่ JGA → หลั่ง Renin เพิ่ม → Angiotensin II สูง → ความดันสูงและโพแทสเซียมต่ำ (Secondary hyperaldosteronism)'
    },
    etymology: { roots: ['ละติน renes = ไต'], related: ['Adrenal', 'Renin', 'Renal failure'] }
  }),

  S({
    id: 'iliac_femoral_artery', fma: 'FMA:14765', system: 'arteries', region: 'lower_limb',
    th: 'หลอดเลือดแดงเชิงกรานและขา (Iliac–Femoral–Tibial)', en: 'Iliac, Femoral, Popliteal & Tibial Arteries', la: 'Arteria iliaca, femoralis et tibialis',
    summary: 'แกนหลอดเลือดแดงหลักของเชิงกรานและขา แยกจากเอออร์ตาที่ L4 เป็น Common iliac → Internal iliac (เลี้ยงอุ้งเชิงกราน) และ External iliac → ลอดใต้เอ็นขาหนีบเปลี่ยนชื่อเป็น Femoral → Popliteal → Tibial',
    location: 'จาก L4 ผ่านเชิงกราน หน้าต้นขา ด้านหลังข้อเข่า ลงสู่หน้าแข้งและหลังเท้า',
    measurements: 'คลำชีพจรขาได้ 4 จุดสำคัญ: Femoral (ขาหนีบ), Popliteal (ข้อพับเข่า), Posterior tibial (หลังตาตุ่มใน), Dorsalis pedis (หลังเท้า)',
    substructures: ['Common, Internal & External iliac aa.', 'Femoral & Profunda femoris aa.', 'Popliteal artery', 'Anterior/Posterior tibial & Dorsalis pedis aa.'],
    relations: ['thoracic_abdominal_aorta','pelvic_girdle','femur','tibia_fibula','lower_limb_veins','quadriceps'],
    vascular: {
      arterial: 'ต่อจาก Aortic bifurcation ที่ L4',
      venous: 'ทอดคู่กับ Iliac, Femoral และ Popliteal veins',
      lymphatic: 'Inguinal & Iliac lymph nodes',
      nerve: 'Femoral nerve อยู่ด้านนอก Femoral artery · Tibial nerve ขนาน Popliteal artery',
      links: ['thoracic_abdominal_aorta','lower_limb_veins','sciatic_femoral_nerve']
    },
    physiology: { summary: 'ส่งเลือดแดงเลี้ยงกล้ามเนื้อขามวลใหญ่ที่มีความต้องการออกซิเจนสูงมากขณะวิ่งและออกกำลังกาย', values: ['Ankle-Brachial Index (ABI) ปกติ: 0.9–1.3 (ถ้า <0.9 = หลอดเลือดแดงขาตีบ PAD)'], simId: 'cardiac' },
    clinical: {
      conditions: ['Peripheral Arterial Disease (PAD — ปวดน่องเมื่อเดินหายเมื่อพัก = Intermittent claudication)', 'Leriche syndrome (อุดตันจุดแยก Aortoiliac: ปวดสะโพก/ต้นขา ชีพจรขาหนีบหาย สมรรถภาพทางเพศเสื่อม)', 'Popliteal artery injury ในข้อเข่าหลุด (Knee dislocation)'],
      exam: 'คลำชีพจรทั้ง 4 ตำแหน่งและตรวจ ABI เพื่อคัดกรองหลอดเลือดแดงขาตีบ',
      nl: 'NL Step 2–3: Femoral artery ที่ขาหนีบ (Mid-inguinal point) เป็นตำแหน่งมาตรฐานในการใส่สายสวนหัวใจ/หลอดเลือด และเจาะเลือดแดงในผู้ป่วยช็อก'
    },
    etymology: { roots: ['ละติน ilium = สีข้าง/เชิงกราน', 'poples = ข้อพับเข่า'], related: ['Popliteal fossa', 'Femoral sheath'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     5. VENOUS SYSTEM (7)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'superior_vena_cava', fma: 'FMA:4720', system: 'veins', region: 'thorax',
    th: 'หลอดเลือดดำใหญ่ส่วนบน (SVC)', en: 'Superior Vena Cava & Brachiocephalic Veins', la: 'Vena cava superior',
    summary: 'หลอดเลือดดำใหญ่ไร้ลิ้นที่รวบรวมเลือดดำทั้งหมดจากศีรษะ คอ แขนทั้งสองข้าง และผนังอก (ผ่าน Azygos vein) เทเข้าสู่หัวใจห้องบนขวา',
    location: 'ด้านขวาของช่องอกส่วนบน (Superior mediastinum) ข้างขวาของ Ascending aorta',
    measurements: 'ยาว ~7 ซม. · เส้นผ่านศูนย์กลาง ~2 ซม. · ไม่มีลิ้นกันไหลย้อนจึงสะท้อนความดันห้องบนขวาไปยังหลอดเลือดดำคอโดยตรง',
    substructures: ['Superior vena cava', 'Right & Left brachiocephalic veins', 'Azygos arch (เทเข้าด้านหลัง SVC)'],
    relations: ['heart_right_atrium','aortic_arch','jugular_veins','upper_limb_veins','right_lung','trachea'],
    vascular: {
      arterial: 'ขนานด้านขวาของ Ascending aorta',
      venous: 'รับเลือดจาก Brachiocephalic veins และ Azygos vein',
      lymphatic: 'Right lymphatic duct และ Thoracic duct เทเข้าจุดบรรจบ Subclavian–IJV ด้านขวาและซ้ายตามลำดับ',
      nerve: 'Right phrenic nerve ทอดแนบผิวด้านนอกของ SVC',
      links: ['heart_right_atrium','jugular_veins','upper_limb_veins','thoracic_duct']
    },
    physiology: { summary: 'นำเลือดดำจากครึ่งบนของร่างกายราว 1/3 ของ Venous return กลับเข้าสู่หัวใจห้องบนขวาโดยอาศัยแรงโน้มถ่วงและแรงดันลบในช่องอก', values: ['ปลายสาย Central Venous Catheter (CVC) มาตรฐานวางที่รอยต่อ SVC–Right atrium'], simId: 'cardiac' },
    clinical: {
      conditions: ['SVC Syndrome (หน้า คอ แขนบวม หลอดเลือดดำหน้าอกโป่ง จากมะเร็งปอดกลีบบนขวาหรือต่อมน้ำเหลืองโตกดทับ SVC)'],
      exam: 'Pemberton sign: ให้ผู้ป่วยยกแขนทั้งสองข้างเหนือศีรษะ 1 นาที หากหน้าแดงคล้ำและหลอดเลือดดำคอโป่ง บ่งชี้การอุดกั้นทางเข้าช่องอก/SVC',
      nl: 'NL Step 2–3: มะเร็งปอดชนิด Small cell / Squamous cell และ Lymphoma เป็นสาเหตุพบบ่อยที่สุดของ SVC syndrome'
    },
    etymology: { roots: ['ละติน vena = หลอดเลือดดำ + cava = กลวง/โพรงใหญ่ + superior = บน'], related: ['Caval opening', 'Central venous pressure'] }
  }),

  S({
    id: 'inferior_vena_cava', fma: 'FMA:10951', system: 'veins', region: 'abdomen',
    th: 'หลอดเลือดดำใหญ่ส่วนล่าง (IVC)', en: 'Inferior Vena Cava', la: 'Vena cava inferior',
    summary: 'หลอดเลือดดำขนาดใหญ่ที่สุดในร่างกาย ลำเลียงเลือดดำราว 2/3 ของ Venous return ทั้งหมดจากขา เชิงกราน ไต และตับ ทอดชิดด้านขวาเอออร์ตาผ่านช่องกะบังลม T8 เข้าสู่หัวใจห้องบนขวา',
    location: 'หลังเยื่อบุช่องท้องด้านขวาของกระดูกสันหลัง (L5 ถึง T8) ฝังในร่องด้านหลังตับ',
    measurements: 'เส้นผ่านศูนย์กลาง 1.5–2.5 ซม. ยุบตัวได้ขณะหายใจเข้า (ใช้ประเมินสารน้ำด้วยอัลตราซาวด์ข้างเตียง)',
    substructures: ['Common iliac confluence (L5)', 'Renal veins (L1–L2)', 'Hepatic veins (ใต้กะบังลม)', 'Caval opening (T8)'],
    relations: ['heart_right_atrium','diaphragm','liver','thoracic_abdominal_aorta','right_kidney','left_kidney','lower_limb_veins'],
    vascular: {
      arterial: 'ทอดขนานด้านขวาของ Abdominal aorta',
      venous: 'รับเลือดจาก Common iliac, Lumbar, Right gonadal, Renal, Right adrenal และ Hepatic veins',
      lymphatic: 'Paracaval lymph nodes',
      nerve: 'Autonomic fibers จาก Aortic/Celiac plexus',
      links: ['heart_right_atrium','liver','lower_limb_veins','right_kidney']
    },
    physiology: { summary: 'ทำหน้าที่เป็นท่อความจุใหญ่ส่งเลือดกลับหัวใจ การหายใจเข้าเพิ่มแรงดันลบในช่องอกและแรงดันบวกในช่องท้องช่วย "สูบ" เลือดใน IVC ขึ้นสู่หัวใจ', values: ['IVC collapsibility index >50% ใน POCUS บ่งชี้ว่าร่างกายอาจขาดสารน้ำ'], simId: 'cardiac' },
    clinical: {
      conditions: ['Supine hypotensive syndrome ในหญิงตั้งครรภ์ไตรมาส 3 (มดลูกโตกดทับ IVC เมื่อนอนหงาย → ให้ตะแคงซ้าย!)', 'IVC filter ใส่ป้องกัน PE ในผู้ป่วย DVT ที่ห้ามให้ยาต้านการแข็งตัวของเลือด', 'Budd-Chiari syndrome (อุดตัน Hepatic veins)'],
      exam: 'ตรวจ IVC ultrasound ดูขนาดและการยุบตัวตามการหายใจเพื่อประเมิน Preload',
      nl: 'NL Step 2–3: หญิงตั้งครรภ์อายุครรภ์ >20 สัปดาห์ที่ความดันตกขณะนอนหงาย ต้องจัดท่านอนตะแคงซ้าย (Left lateral decubitus) เพื่อปลดแรงกดบน IVC'
    },
    etymology: { roots: ['ละติน inferior = ล่าง + vena cava = หลอดเลือดดำใหญ่'], related: ['Cavoatrial junction'] }
  }),

  S({
    id: 'pulmonary_veins', fma: 'FMA:66643', system: 'veins', region: 'thorax', core: false,
    th: 'หลอดเลือดดำพัลโมนารี (4 เส้น)', en: 'Pulmonary Veins (4)', la: 'Venae pulmonales',
    summary: 'หลอดเลือดดำเพียงชุดเดียวในร่างกายผู้ใหญ่ที่ลำเลียง "เลือดแดงออกซิเจนสูง" จากปอดซ้ายและขวา (ข้างละ 2 เส้น) กลับเข้าสู่หัวใจห้องบนซ้าย',
    location: 'ขั้วปอด (Hilum) ด้านหน้าและล่าง ทอดเข้าผนังหลังของหัวใจห้องบนซ้าย',
    measurements: 'ความอิ่มตัวออกซิเจน (SpO₂) 97–100% · ไม่มีลิ้น',
    substructures: ['Right superior & inferior pulmonary veins', 'Left superior & inferior pulmonary veins'],
    relations: ['right_lung','left_lung','heart_left_atrium','pulmonary_artery'],
    vascular: {
      arterial: 'รับเลือดจาก Alveolar capillaries ของปอด',
      venous: 'เปิดเข้า Left atrium โดยตรง',
      lymphatic: 'Hilar lymph nodes',
      nerve: 'ปลอกกล้ามเนื้อหัวใจที่โคน Pulmonary veins เป็นจุดกำเนิดไฟฟ้าผิดปกติพบบ่อยของ Atrial fibrillation',
      links: ['heart_left_atrium','right_lung','left_lung']
    },
    physiology: { summary: 'ปิดวงจร Pulmonary circulation ด้วยการนำเลือดที่เพิ่งรับออกซิเจนจากถุงลมปอดส่งเข้าหัวใจซีกซ้าย', values: ['PaO₂ ปกติ: 80–100 mmHg'], simId: 'respiratory' },
    clinical: {
      conditions: ['Atrial fibrillation (การจี้ไฟฟ้า Pulmonary vein isolation — PVI ช่วยตัดจุดกำเนิดคลื่นผิดปกติ)', 'Pulmonary edema เมื่อความดันห้องบนซ้ายสูงจนดันน้ำออกจากฝอยปอด'],
      exam: 'ดูภาพรังสีทรวงอกหาลักษณะ Cephalization / Kerley B lines ของภาวะเลือดคั่งในหลอดเลือดดำปอด',
      nl: 'NL Step 1–2: จุดกำเนิดไฟฟ้าผิดปกติ (Ectopic foci) ของ Paroxysmal AF >90% อยู่ที่ปากทางเข้า Pulmonary veins ในห้องบนซ้าย'
    },
    etymology: { roots: ['ละติน vena = หลอดเลือดนำเลือดกลับเข้าหัวใจ (นิยามตามทิศทางการไหล ไม่ใช่สีเลือด)'], related: ['Pulmonary venous hypertension'] }
  }),

  S({
    id: 'jugular_veins', fma: 'FMA:4724', system: 'veins', region: 'neck',
    th: 'หลอดเลือดดำคอจูกูลาร์ (Internal Jugular Vein)', en: 'Internal Jugular Veins', la: 'Vena jugularis interna',
    summary: 'หลอดเลือดดำหลักของลำคอที่ระบายเลือดทั้งหมดจากสมอง (ต่อจาก Sigmoid sinus ที่ Jugular foramen) ลงมาบรรจบกับ Subclavian vein เป็น Brachiocephalic vein',
    location: 'ทอดลงในปลอก Carotid sheath ใต้กล้ามเนื้อ SCM ด้านนอกของหลอดเลือดแดงคาโรติด',
    measurements: 'เป็น "มาตรวัดความดันหัวใจห้องขวาตามธรรมชาติ" (JVP) ที่มองเห็นได้ที่ลำคอขวา',
    substructures: ['Superior & Inferior jugular bulbs', 'Internal jugular vein', 'External jugular vein (ตื้นกว่า พาดข้ามผิว SCM)'],
    relations: ['carotid_arteries','superior_vena_cava','vagus_nerve','scm_neck','skull_cranium'],
    vascular: {
      arterial: 'ขนานด้านนอกของ Internal & Common carotid arteries',
      venous: 'รับเลือดจาก Dural venous sinuses → Brachiocephalic vein → SVC',
      lymphatic: 'Deep cervical lymph node chain ทอดตลอดแนว IJV',
      nerve: 'Vagus nerve (CN X) ทอดอยู่ด้านหลังระหว่าง IJV กับ Carotid artery',
      links: ['superior_vena_cava','carotid_arteries','vagus_nerve']
    },
    physiology: { summary: 'ระบายเลือดดำจากสมองและแสดงคลื่นชีพจรหลอดเลือดดำ (a, c, v waves; x, y descents) สะท้อนการทำงานของหัวใจห้องบนขวา', values: ['JVP ปกติ: สูงจาก Sternal angle ไม่เกิน 3–4 ซม. (เท่ากับ CVP <8–9 cmH₂O)'], simId: 'cardiac' },
    clinical: {
      conditions: ['Jugular venous distension (JVD) ในภาวะหัวใจวายขวา, Cardiac tamponade (Beck triad), Tension pneumothorax', 'Kussmaul sign (JVP สูงขึ้นขณะหายใจเข้าใน Constrictive pericarditis)', 'ตำแหน่งยอดนิยมสำหรับแทง Central line (Right IJV ตรงลงสู่ SVC)'],
      exam: 'จัดเตียงเอียง 30–45° วัดความสูงยอดคลื่น IJV เทียบกับ Sternal angle (บวก 5 ซม. = ระยะถึงห้องบนขวา)',
      nl: 'NL Step 1–3: Beck triad ของ Cardiac tamponade = ความดันตก (Hypotension) + เสียงหัวใจเบา (Muffled heart sounds) + หลอดเลือดดำคอโป่ง (JVD)'
    },
    etymology: { roots: ['ละติน jugulum = ลำคอ/ไหปลาร้า'], related: ['Jugular foramen', 'Jugular notch'] }
  }),

  S({
    id: 'hepatic_portal_vein', fma: 'FMA:14337', system: 'veins', region: 'abdomen',
    th: 'หลอดเลือดดำพอร์ทัลตับ', en: 'Hepatic Portal Vein', la: 'Vena portae hepatis',
    summary: 'หลอดเลือดดำพิเศษที่เชื่อมโครงข่ายหลอดเลือดฝอย 2 แห่งเข้าด้วยกัน รวบรวมเลือดที่อุดมด้วยสารอาหาร ยา และสารพิษจากทางเดินอาหารและม้ามส่งตรงเข้าตับ (~75% ของเลือดที่เข้าตับทั้งหมด)',
    location: 'ก่อตัวหลังคอตับอ่อนจากการบรรจบของ Superior mesenteric vein + Splenic vein แล้วทอดขึ้นใน Portal triad สู่ขั้วตับ',
    measurements: 'ความดันพอร์ทัลปกติ 5–10 mmHg (หาก >10–12 mmHg เกิด Portal hypertension)',
    substructures: ['Superior mesenteric vein (SMV)', 'Splenic vein (รับ IMV)', 'Main portal vein (ใน Portal triad)', 'Portosystemic anastomoses (หลอดอาหาร สะดือ ไส้ตรง)'],
    relations: ['liver','pancreas','spleen','stomach','small_intestine','large_intestine','inferior_vena_cava'],
    vascular: {
      arterial: 'ทอดร่วมกับ Hepatic artery proper และ Common bile duct ใน Hepatoduodenal ligament (Portal triad)',
      venous: 'ผ่าน Sinusoids ของตับแล้วระบายออกทาง Hepatic veins → IVC',
      lymphatic: 'Hepatic & Celiac lymph nodes',
      nerve: 'Hepatic autonomic plexus',
      links: ['liver','spleen','inferior_vena_cava','celiac_mesenteric_artery']
    },
    physiology: { summary: 'ช่วยให้ตับทำหน้าที่ "ด่านตรวจแรกรับ (First-pass metabolism)" สะสมกลูโคสเป็นไกลโคเจน กำจัดแอมโมเนียเป็นยูเรีย ทำลายยา/สารพิษ และกรองแบคทีเรียจากลำไส้ก่อนปล่อยเข้าสู่กระแสเลือดใหญ่', values: ['สัดส่วนเลือดเข้าตับ: Portal vein ~75% (สารอาหารมาก) + Hepatic artery ~25% (ออกซิเจนมาก)'], simId: 'endocrine' },
    clinical: {
      conditions: ['Portal hypertension จากตับแข็ง (Cirrhosis) → หลอดเลือดโป่งพอง 3 จุดสำคัญ: Esophageal varices (อาเจียนเป็นเลือด), Caput medusae (รอบสะดือ), Hemorrhoids (ไส้ตรง) + ท้องมาน (Ascites) + ม้ามโต', 'TIPS procedure (เชื่อมทางลัด Portal vein กับ Hepatic vein)'],
      exam: 'ตรวจภาวะท้องมาน (Shifting dullness), หลอดเลือดพองหน้าท้อง และระวัง Hepatic encephalopathy',
      nl: 'NL Step 1–3: 3 จุด Portosystemic shunt หลัก — Left gastric–Esophageal vv. (Varices), Paraumbilical–Epigastric vv. (Caput medusae), Superior–Middle/Inferior rectal vv. (Anorectal varices)'
    },
    etymology: { roots: ['ละติน porta = ประตูใหญ่ (ทางเข้าสู่ขั้วตับ Porta hepatis)'], related: ['Portal triad', 'First-pass effect'] }
  }),

  S({
    id: 'upper_limb_veins', fma: 'FMA:13329', system: 'veins', region: 'upper_limb', core: false,
    th: 'หลอดเลือดดำแขน (เซฟาลิก-เบซิลิก-ซับเคลเวียน)', en: 'Upper Limb Veins (Cephalic, Basilic & Subclavian)', la: 'Venae membri superioris',
    summary: 'แบ่งเป็นหลอดเลือดดำตื้น (Cephalic ด้านนอก, Basilic ด้านใน เชื่อมกันที่ข้อพับศอกด้วย Median cubital vein) และหลอดเลือดดำลึก (Brachial → Axillary → Subclavian)',
    location: 'ใต้ผิวหนังแขนและชั้นลึกคู่หลอดเลือดแดง พุ่งเข้าสู่ SVC',
    measurements: 'Median cubital vein ที่ข้อพับศอกเป็นจุดเจาะเลือด (Venipuncture) ที่ใช้บ่อยที่สุดในโลก',
    substructures: ['Dorsal venous network', 'Cephalic vein (ด้านนอก ผ่าน Deltopectoral groove)', 'Basilic vein (ด้านใน)', 'Median cubital vein', 'Axillary & Subclavian veins'],
    relations: ['superior_vena_cava','subclavian_brachial_artery','biceps_brachii','clavicle'],
    vascular: {
      arterial: 'หลอดเลือดดำลึกทอดขนาน Brachial/Radial/Ulnar arteries',
      venous: 'รวมเข้า Subclavian vein → Brachiocephalic vein → SVC',
      lymphatic: 'Cubital & Axillary lymph nodes',
      nerve: 'Bicipital aponeurosis คั่นกลางปกป้อง Brachial artery & Median nerve ใต้ Median cubital vein',
      links: ['superior_vena_cava','subclavian_brachial_artery']
    },
    physiology: { summary: 'ระบายเลือดดำจากแขนกลับสู่หัวใจและช่วยระบายความร้อนของร่างกายผ่านเครือข่ายหลอดเลือดดำใต้ผิวหนัง', values: ['หลอดเลือดดำชั้นตื้นมีลิ้นกันไหลย้อนกระจายตลอดแนว'], simId: null },
    clinical: {
      conditions: ['Venipuncture & IV cannulation ที่ Median cubital / Cephalic veins', 'AV fistula (Radiocephalic / Brachiocephalic) สำหรับฟอกไตในผู้ป่วยไตวายเรื้อรัง', 'PICC line สอดผ่าน Basilic vein'],
      exam: 'ใช้ Tourniquet รัดเหนือข้อพับเพื่อเห็น Median cubital vein ชัดเจน',
      nl: 'NL Step 1–2: Bicipital aponeurosis ทำหน้าที่เป็นแผ่นกั้นความปลอดภัยระหว่าง Median cubital vein กับ Brachial artery และ Median nerve ขณะเจาะเลือด'
    },
    etymology: { roots: ['กรีก kephale = ศีรษะ (เชื่อมขึ้นด้านบน)', 'basilikos = ราชวงศ์/สำคัญ (Basilic)'], related: ['Venipuncture', 'PICC line'] }
  }),

  S({
    id: 'lower_limb_veins', fma: 'FMA:21185', system: 'veins', region: 'lower_limb',
    th: 'หลอดเลือดดำขา (ฟีมอรัลและซาฟีนัส)', en: 'Lower Limb Veins (Femoral & Great Saphenous)', la: 'Venae membri inferioris',
    summary: 'ประกอบด้วยหลอดเลือดดำลึก (Tibial → Popliteal → Femoral → Iliac) รับเลือด ~85% และหลอดเลือดดำตื้น Great saphenous vein (หลอดเลือดดำที่ยาวที่สุดในร่างกาย) พร้อมลิ้นกันไหลย้อนและ Perforating veins',
    location: 'จากหลังเท้าผ่านหน้าตาตุ่มใน (Great saphenous) และชั้นลึกตลอดขาขึ้นสู่ IVC',
    measurements: 'Great saphenous vein ยาว ~70–80 ซม. ใช้ตัดไปทำกราฟต์บายพาสหัวใจ CABG ได้',
    substructures: ['Great saphenous vein (หน้าตาตุ่มใน)', 'Small saphenous vein (หลังตาตุ่มนอก)', 'Perforating veins (มีลิ้นไหลจากตื้นเข้าลึก)', 'Popliteal, Femoral & Iliac veins'],
    relations: ['inferior_vena_cava','iliac_femoral_artery','gastrocnemius_soleus','femur','tibia_fibula'],
    vascular: {
      arterial: 'Femoral vein ทอดด้านในต่อ Femoral artery ใน Femoral triangle',
      venous: 'เทเข้า External & Common iliac veins → IVC',
      lymphatic: 'Superficial & Deep inguinal lymph nodes',
      nerve: 'Saphenous nerve ทอดคู่กับ Great saphenous vein บริเวณหน้าแข้ง',
      links: ['inferior_vena_cava','iliac_femoral_artery']
    },
    physiology: { summary: 'อาศัยลิ้นกันไหลย้อน (Venous valves) ทำงานร่วมกับการหดตัวของกล้ามเนื้อน่องเพื่อดันเลือดต้านแรงโน้มถ่วงขึ้นสู่หัวใจ', values: ['หากยืนเฉย ๆ แรงดันหลอดเลือดดำที่ข้อเท้าสูงถึง ~90 mmHg'], simId: 'cardiac' },
    clinical: {
      conditions: ['Deep Vein Thrombosis (DVT — ลิ่มเลือดในหลอดเลือดดำลึกขา เป็นต้นเหตุหลักของ Pulmonary embolism)', 'Varicose veins (เส้นเลือดขอดจากลิ้นหลอดเลือดดำเสื่อม)', 'Venous stasis ulcer (แผลเรื้อรังเหนือตาตุ่มด้านใน)'],
      exam: 'ตรวจ Compression venous Doppler ultrasound เพื่อวินิจฉัย DVT · ประเมิน Wells score สำหรับ DVT',
      nl: 'NL Step 1–3: Virchow triad (Stasis, Hypercoagulability, Endothelial injury) อธิบายการเกิด DVT ในหลอดเลือดดำลึกขา และ Great saphenous vein อยู่หน้า Medial malleolus เสมอ'
    },
    etymology: { roots: ['กรีก saphenes = ชัดเจน/มองเห็นได้ง่าย (หรืออาหรับ al-safin = ซ่อนอยู่)'], related: ['Saphenectomy', 'Thrombophlebitis'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     6. NERVOUS SYSTEM (12)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'frontal_lobe', fma: 'FMA:61824', system: 'nervous', region: 'head', citizen: true,
    th: 'สมองใหญ่กลีบหน้า (Frontal Lobe)', en: 'Frontal Lobe (Cerebrum)', la: 'Lobus frontalis',
    summary: 'กลีบสมองใหญ่ที่สุด (คิดเป็น ~1/3 ของเปลือกสมอง) ควบคุมการคิดวางแผน การตัดสินใจ บุคลิกภาพ การยับยั้งชั่งใจ การสั่งงานกล้ามเนื้อทั่วร่างกาย (Primary motor cortex) และการพูด (Broca area)',
    location: 'ด้านหน้าของโพรงกะโหลก ใต้กระดูกหน้าผาก หน้าต่อร่อง Central sulcus',
    measurements: 'สมองมนุษย์มีน้ำหนักรวม ~1,300–1,400 กรัม (~2% ของน้ำหนักตัว แต่ใช้ออกซิเจนและกลูโคสถึง ~20%!)',
    substructures: ['Prefrontal cortex (Executive function)', 'Primary motor cortex (Precentral gyrus — Motor homunculus)', 'Premotor & Supplementary motor areas', 'Broca area (Inferior frontal gyrus ซีกเด่น)', 'Frontal eye field'],
    relations: ['skull_cranium','parietal_lobe','temporal_lobe','limbic_diencephalon','circle_of_willis','eye_optic'],
    vascular: {
      arterial: 'ACA (ผิวด้านใน — คุมขา) และ MCA Superior division (ผิวด้านข้าง — คุมหน้า แขน และ Broca area)',
      venous: 'Superior cerebral veins → Superior sagittal sinus',
      lymphatic: 'Glymphatic clearance ผ่านน้ำหล่อสมอง (CSF) ขณะนอนหลับลึก',
      nerve: 'Corticospinal tract ลงไขสันหลังไขว้ด้านที่ Medullary pyramids คุมกล้ามเนื้อฝั่งตรงข้าม',
      links: ['circle_of_willis','parietal_lobe','brainstem','spinal_cord']
    },
    physiology: {
      summary: 'ประมวลผลระดับสูงใน Prefrontal cortex และส่งสัญญาณ Upper Motor Neuron ผ่าน Internal capsule ลงสู่ไขสันหลังเพื่อสั่งการเคลื่อนไหวที่แม่นยำ',
      values: ['อัตราใช้พลังงานสมอง: ~20% ของร่างกาย', 'Cerebral perfusion pressure (CPP) = MAP − ICP (>60 mmHg)'],
      simId: 'neuro'
    },
    clinical: {
      conditions: ['Broca (Expressive) aphasia: ฟังเข้าใจดีแต่พูดติดขัดไม่คล่อง (MCA ซีกซ้าย)', 'Frontal lobe syndrome (บุคลิกภาพเปลี่ยน ขาดความยับยั้งชั่งใจ — กรณี Phineas Gage)', 'Contralateral hemiparesis (อ่อนแรงครึ่งซีกฝั่งตรงข้าม)'],
      exam: 'ประเมินกำลังกล้ามเนื้อ (Motor power 0–5), การพูดคล่อง (Fluency), Frontal release signs และระดับความรู้สึกตัว GCS',
      nl: 'NL Step 1–3: รอยโรคที่ ACA ทำให้อ่อนแรงและชาขาฝั่งตรงข้าม + กลั้นปัสสาวะไม่ได้ · รอยโรคที่ MCA ทำให้อ่อนแรงใบหน้าและแขนฝั่งตรงข้าม + Broca aphasia (ซีกเด่น)'
    },
    etymology: { roots: ['ละติน frons = หน้าผาก', 'cerebrum = สมองใหญ่'], related: ['Prefrontal', 'Frontalis'] },
    citizenInfo: {
      where: 'อยู่ในกะโหลกศีรษะทั้งใบ โดยกลีบหน้าอยู่บริเวณหลังหน้าผาก เป็นศูนย์บัญชาการสูงสุดของร่างกาย',
      role: 'ควบคุมความคิด ความจำ อารมณ์ การตัดสินใจ การพูด และการสั่งให้แขนขาทุกส่วนขยับได้ตามใจต้องการ',
      warnings: ['ปากเบี้ยว แขนขาอ่อนแรงหรือชาครึ่งซีกฉับพลัน', 'พูดไม่ชัด พูดไม่ออก หรือฟังไม่เข้าใจทันที (สัญญาณ FAST โรคหลอดเลือดสมอง)', 'ปวดศีรษะรุนแรงฉับพลันที่สุดในชีวิต หรือชัก/ซึมลง'],
      care: 'นอนหลับให้พอ 7–8 ชั่วโมงเพื่อให้สมองชะล้างของเสีย คุมความดันโลหิต ฝึกเรียนรู้สิ่งใหม่ และสวมหมวกนิรภัยทุกครั้งเมื่อขับขี่'
    }
  }),

  S({
    id: 'parietal_lobe', fma: 'FMA:61826', system: 'nervous', region: 'head',
    th: 'สมองใหญ่กลีบข้าง (Parietal Lobe)', en: 'Parietal Lobe', la: 'Lobus parietalis',
    summary: 'ศูนย์รับและบูรณาการความรู้สึกทางกาย (สัมผัส เจ็บ อุณหภูมิ การรับรู้ตำแหน่งข้อต่อ) พร้อมสร้างแผนที่มิติสัมพันธ์ 3 มิติและการคำนวณ',
    location: 'ส่วนบน-ข้างของสมองใหญ่ หลังต่อ Central sulcus เหนือ Sylvian fissure',
    measurements: 'Postcentral gyrus (Primary somatosensory cortex) มีสัดส่วนพื้นที่สำหรับมือ ริมฝีปาก และลิ้นกว้างมากเป็นพิเศษ',
    substructures: ['Primary somatosensory cortex (Postcentral gyrus)', 'Superior & Inferior parietal lobules', 'Angular & Supramarginal gyri'],
    relations: ['frontal_lobe','occipital_lobe','temporal_lobe','limbic_diencephalon','skull_cranium'],
    vascular: {
      arterial: 'MCA (ด้านข้าง) และ ACA (ด้านใน)',
      venous: 'Superior & Middle cerebral veins',
      lymphatic: 'CSF / Glymphatic system',
      nerve: 'รับข้อมูลความรู้สึกผ่าน Thalamus (VPL & VPM nuclei)',
      links: ['circle_of_willis','frontal_lobe','limbic_diencephalon']
    },
    physiology: { summary: 'แปลผลข้อมูลสัมผัสจากฝั่งตรงข้ามของร่างกาย และผสานการมองเห็นกับการสัมผัสเพื่อให้หยิบจับสิ่งของในปริภูมิ 3 มิติได้แม่นยำ', values: ['ระยะแยกจุดสัมผัสสองจุด (2-point discrimination) ที่ปลายนิ้ว: 2–4 มม.'], simId: 'neuro' },
    clinical: {
      conditions: ['Hemispatial neglect (ละเลยครึ่งซีกซ้ายของโลก — พบบ่อยจากรอยโรค Parietal lobe ข้างขวาที่ไม่ใช่ซีกเด่น)', 'Gerstmann syndrome (รอยโรค Angular gyrus ซีกเด่น: เขียนไม่ได้ คิดเลขไม่ได้ สับสนซ้าย-ขวา จำนิ้วไม่ได้)', 'Astereognosis (คลำแยกวัตถุหลับตาไม่ได้)'],
      exam: 'ให้ผู้ป่วยวาดนาฬิกา (Clock drawing test) เพื่อตรวจ Hemispatial neglect และตรวจ Stereognosis',
      nl: 'NL Step 1–2: รอยโรค Parietal lobe ซีกขวา (Non-dominant) ทำให้เกิด Left hemineglect เช่น โกนหนวดหรือกินข้าวเพียงครึ่งขวาของจาน'
    },
    etymology: { roots: ['ละติน paries = ผนัง (อยู่ใต้กระดูกผนังกะโหลกด้านข้าง)'], related: ['Parietal pleura', 'Parietal cell'] }
  }),

  S({
    id: 'temporal_lobe', fma: 'FMA:61825', system: 'nervous', region: 'head',
    th: 'สมองใหญ่กลีบขมับ (Temporal Lobe)', en: 'Temporal Lobe', la: 'Lobus temporalis',
    summary: 'ศูนย์การได้ยิน ความเข้าใจภาษา (Wernicke area) การจดจำใบหน้าและวัตถุ และเชื่อมลึกเข้าสู่ Hippocampus และ Amygdala ด้านความจำและอารมณ์',
    location: 'ด้านข้างส่วนล่างของสมองใหญ่ใต้ร่อง Sylvian fissure ตรงบริเวณขมับ',
    measurements: 'ซีกซ้ายเด่นด้านภาษาพูด (ในคนถนัดขวา >95%) · ซีกขวาเด่นด้านดนตรีและน้ำเสียงอารมณ์',
    substructures: ['Primary auditory cortex (Heschl gyri)', 'Wernicke area (Superior temporal gyrus ซีกเด่น)', 'Meyer loop (เส้นใยสายตาส่วนบน)', 'Medial temporal lobe (Hippocampus & Amygdala)'],
    relations: ['frontal_lobe','parietal_lobe','occipital_lobe','limbic_diencephalon','ear_vestibulocochlear','circle_of_willis'],
    vascular: {
      arterial: 'MCA Inferior division (ด้านข้าง) และ PCA (ด้านล่างและ Hippocampus)',
      venous: 'Superficial middle cerebral vein → Cavernous & Transverse sinuses',
      lymphatic: 'CSF / Glymphatic system',
      nerve: 'รับสัญญาณเสียงจาก Cochlea ผ่าน Medial geniculate body (MGB) ของ Thalamus',
      links: ['circle_of_willis','ear_vestibulocochlear','limbic_diencephalon']
    },
    physiology: { summary: 'ถอดรหัสคลื่นเสียงเป็นภาษาที่มีความหมาย ผูกความทรงจำระยะสั้นเป็นระยะยาว และเชื่อมต่อกับ Broca area ผ่าน Arcuate fasciculus', values: ['Meyer loop รับลานสายตาบนฝั่งตรงข้าม'], simId: 'neuro' },
    clinical: {
      conditions: ['Wernicke (Receptive) aphasia: พูดคล่องเป็นประโยคยาวแต่เนื้อหาไร้ความหมายและฟังไม่เข้าใจ (MCA Inferior ซีกเด่น)', 'Superior quadrantanopia ("Pie in the sky") จากรอยโรค Meyer loop', 'Temporal lobe epilepsy & Alzheimer disease (เสื่อมเริ่มที่ Hippocampus) · Herpes simplex encephalitis'],
      exam: 'ทดสอบการฟังเข้าใจคำสั่ง การพูดซ้ำ (Repetition) และลานสายตา',
      nl: 'NL Step 1–3: แยกชนิด Aphasia — Broca (พูดไม่คล่อง เข้าใจดี), Wernicke (พูดคล่องแต่ไม่รู้เรื่อง ฟังไม่เข้าใจ), Conduction (พูดคล่อง เข้าใจดี แต่พูดซ้ำไม่ได้จากรอยโรค Arcuate fasciculus)'
    },
    etymology: { roots: ['ละติน tempora = ขมับทั้งสองข้าง'], related: ['Temporomandibular', 'Temporal arteritis'] }
  }),

  S({
    id: 'occipital_lobe', fma: 'FMA:67325', system: 'nervous', region: 'head', core: false,
    th: 'สมองใหญ่กลีบท้ายทอย (Occipital Lobe)', en: 'Occipital Lobe', la: 'Lobus occipitalis',
    summary: 'ศูนย์ประมวลผลภาพและการมองเห็นทั้งหมดของสมอง แปลสัญญาณสี รูปทรง ความลึก และการเคลื่อนไหวจากจอประสาทตา',
    location: 'ส่วนหลังสุดของสมองใหญ่ วางเหนือเยื่อ Tentorium cerebelli และสมองน้อย',
    measurements: 'Primary visual cortex (Brodmann area 17 / Striate cortex) อยู่สองฝั่งของร่อง Calcarine sulcus',
    substructures: ['Primary visual cortex (V1)', 'Calcarine sulcus', 'Visual association cortex (V2–V5)', 'Macular representation (ปลายหลังสุดมีเลือดเลี้ยงคู่ MCA+PCA)'],
    relations: ['parietal_lobe','temporal_lobe','cerebellum','eye_optic','circle_of_willis'],
    vascular: {
      arterial: 'Posterior cerebral artery (PCA) + ปลายหลังสุด (Macula) ได้รับเลือดเสริมจาก MCA',
      venous: 'Superior sagittal & Transverse sinuses',
      lymphatic: 'CSF / Glymphatic system',
      nerve: 'Optic radiations จาก Lateral geniculate nucleus (LGN) ของ Thalamus',
      links: ['circle_of_willis','eye_optic']
    },
    physiology: { summary: 'รับข้อมูลภาพจากลานสายตาครึ่งตรงข้ามแล้วส่งต่อไปยังสองสายทาง: Dorsal stream ("อยู่ที่ไหน/เคลื่อนไหวอย่างไร") และ Ventral stream ("คืออะไร")', values: ['ตาสายตาข้างขวา-ซ้ายประมวลผลภาพตรงข้ามกันอย่างแม่นยำ'], simId: 'neuro' },
    clinical: {
      conditions: ['PCA stroke → Contralateral homonymous hemianopia with macular sparing (ตาบอดครึ่งซีกฝั่งตรงข้ามแต่ตรงกลางภาพยังชัด)', 'Cortical blindness / Anton syndrome (ตาบอดจากสมองแต่ปฏิเสธว่าตนบอด)', 'Visual aura ในไมเกรน (แสงซิกแซ็กระยิบระยับ)'],
      exam: 'ตรวจลานสายตาด้วย Confrontation visual field test',
      nl: 'NL Step 1–2: ภาวะ Macular sparing ใน PCA stroke เกิดเพราะจุดรับภาพชัด (Macular cortex) ที่ปลายท้ายทอยได้รับเลือดเลี้ยงคู่จากทั้ง PCA และแขนงปลาย MCA'
    },
    etymology: { roots: ['ละติน ob- = ด้านหลัง + caput = ศีรษะ'], related: ['Occiput', 'Occipitoparietal'] }
  }),

  S({
    id: 'cerebellum', fma: 'FMA:67944', system: 'nervous', region: 'head',
    th: 'สมองน้อย (Cerebellum)', en: 'Cerebellum', la: 'Cerebellum',
    summary: 'สมองขนาดเพียง 10% ของปริมาตรสมองทั้งหมด แต่บรรจุเซลล์ประสาทมากกว่าครึ่งหนึ่งของสมองมนุษย์! ทำหน้าที่ปรับแต่งความแม่นยำ ความนุ่มนวล จังหวะการเคลื่อนไหว และการทรงตัว',
    location: 'แอ่งกะโหลกส่วนหลัง (Posterior cranial fossa) ด้านหลังก้านสมอง ใต้ Tentorium cerebelli',
    measurements: 'ควบคุมร่างกาย "ฝั่งเดียวกัน (Ipsilateral)" — ต่างจากสมองใหญ่ที่คุมฝั่งตรงข้าม!',
    substructures: ['Cerebellar vermis (แกนกลางคุมลำตัว-การเดิน)', 'Lateral hemispheres (คุมความแม่นยำแขนขา)', 'Flocculonodular lobe (คุมการทรงตัว-ตากระตุก)', 'Purkinje cells & Deep cerebellar nuclei'],
    relations: ['brainstem','occipital_lobe','ear_vestibulocochlear','spinal_cord'],
    vascular: {
      arterial: 'SCA (Superior cerebellar), AICA และ PICA (แขนง Vertebrobasilar system)',
      venous: 'Transverse & Straight dural venous sinuses',
      lymphatic: 'CSF / 4th ventricle อยู่ด้านหน้าสมองน้อย',
      nerve: 'เชื่อมต่อก้านสมองผ่าน Cerebellar peduncles 3 คู่ (Superior, Middle, Inferior)',
      links: ['brainstem','circle_of_willis']
    },
    physiology: { summary: 'เปรียบเทียบคำสั่งเคลื่อนไหวจากสมองใหญ่กับตำแหน่งจริงของกล้ามเนื้อข้อต่อแบบเรียลไทม์ เพื่อลดความคลาดเคลื่อนและเรียนรู้ทักษะกล้ามเนื้อ (Motor learning เช่น ขี่จักรยาน เล่นดนตรี)', values: ['เซลล์ประสาทในสมองน้อย: >50% ของสมองทั้งหมด'], simId: 'neuro' },
    clinical: {
      conditions: ['Cerebellar ataxia (เดินเซฐานกว้าง ชี้จมูกพลาด Dysmetria สั่นเมื่อเข้าใกล้เป้า Intention tremor พูดช้าแยกพยางค์ Scanning speech)', 'Alcoholic cerebellar degeneration (เสื่อมที่ Anterior vermis)', 'Medulloblastoma & Pilocytic astrocytoma ในเด็ก'],
      exam: 'Finger-to-nose test, Heel-to-shin test, Rapid alternating movements (Dysdiadochokinesia) และ Tandem gait',
      nl: 'NL Step 1–2: รอยโรคสมองน้อยด้านข้างทำให้เกิดอาการฝั่งเดียวกัน (Ipsilateral ataxia — "Fall toward the side of lesion") ส่วนรอยโรค Vermis ทำให้เดินเซลำตัวแกว่ง (Truncal ataxia)'
    },
    etymology: { roots: ['ละติน cerebellum = สมองน้อย (รูปย่อของ cerebrum)'], related: ['Cerebellopontine angle'] }
  }),

  S({
    id: 'brainstem', fma: 'FMA:79876', system: 'nervous', region: 'head',
    th: 'ก้านสมอง (Midbrain · Pons · Medulla)', en: 'Brainstem (Midbrain, Pons & Medulla)', la: 'Truncus encephali',
    summary: 'ศูนย์ควบคุมชีพจรชีวิตที่ขาดไม่ได้ เชื่อมสมองเข้ากับไขสันหลัง เป็นที่ตั้งของนิวเคลียสเส้นประสาทสมองคู่ที่ 3–12 ศูนย์ควบคุมการหายใจ ความดันเลือด การเต้นหัวใจ และการตื่นรู้ (RAS)',
    location: 'ฐานสมองหน้าสมองน้อย ลอดผ่านรู Foramen magnum ต่อเนื่องเป็นไขสันหลัง',
    measurements: 'แบ่ง 3 ชั้น: Midbrain (CN III–IV), Pons (CN V–VIII), Medulla oblongata (CN IX–XII)',
    substructures: ['Midbrain (Substantia nigra, Red nucleus, Cerebral peduncles)', 'Pons (Pontine respiratory & relay nuclei)', 'Medulla oblongata (Pyramids, Respiratory & Cardiovascular centers)', 'Reticular Activating System (RAS)'],
    relations: ['cerebellum','limbic_diencephalon','spinal_cord','vagus_nerve','circle_of_willis'],
    vascular: {
      arterial: 'Vertebral arteries, Basilar artery, PICA, AICA, SCA และ Paramedian pontine branches',
      venous: 'Basal vein of Rosenthal & Petrosal sinuses',
      lymphatic: 'ล้อมรอบด้วย CSF ใน Basal cisterns และ Fourth ventricle',
      nerve: 'จุดกำเนิด Cranial nerves III–XII และทางผ่านเส้นใยขึ้น-ลงทั้งหมดของร่างกาย',
      links: ['circle_of_willis','spinal_cord','vagus_nerve']
    },
    physiology: { summary: 'ควบคุมการหายใจอัตโนมัติ (Pre-Bötzinger complex ใน Medulla), ศูนย์คุมความดันเลือด/ชีพจร, รีเฟล็กซ์ไอ-จาม-กลืน-อาเจียน และภาวะตื่นรู้ (Consciousness)', values: ['กฎ 4 ของก้านสมอง: Midbrain (3,4) · Pons (5,6,7,8) · Medulla (9,10,11,12)'], simId: 'neuro' },
    clinical: {
      conditions: ['Lateral medullary (Wallenberg) syndrome (PICA อุดตัน: เวียนหัว กลืนลำบาก เสียงแหบ Horner syndrome ชาหน้าฝั่งเดียวและชาตัวฝั่งตรงข้าม)', 'Brainstem herniation (Cushing triad: ความดันสูง ชีพจรช้า หายใจผิดปกติ)', 'Locked-in syndrome (Basilar artery อุดตันที่ Ventral pons)'],
      exam: 'ตรวจ Brainstem reflexes (Pupillary light, Corneal, Oculocephalic, Gag, Cough) ซึ่งใช้ประเมินภาวะสมองตาย (Brain death)',
      nl: 'NL Step 1–3: รอยโรคก้านสมองมักให้ลักษณะ "Crossed signs" — เส้นประสาทสมองผิดปกติฝั่งเดียวกับรอยโรค + แขนขาอ่อนแรง/ชาฝั่งตรงข้าม'
    },
    etymology: { roots: ['ละติน pons = สะพาน', 'medulla oblongata = ไขส่วนยาว'], related: ['Substantia nigra (Parkinson)', 'Cushing reflex'] }
  }),

  S({
    id: 'limbic_diencephalon', fma: 'FMA:62001', system: 'nervous', region: 'head',
    th: 'ทาลามัส ไฮโปทาลามัส และระบบลิมบิก', en: 'Thalamus, Hypothalamus, Corpus Callosum & Limbic System', la: 'Diencephalon et Systema limbicum',
    summary: 'แกนสมองชั้นลึกที่เป็นชุมทางความรู้สึกทุกชนิด (Thalamus) ศูนย์ควบคุมสมดุลร่างกายและฮอร์โมน (Hypothalamus) สะพานเชื่อมสมองซ้าย-ขวา (Corpus callosum) และศูนย์อารมณ์-ความจำ (Amygdala & Hippocampus)',
    location: 'ใจกลางเนื้อสมอง เหนือก้านสมอง รอบโพรงสมองที่ 3 (Third ventricle)',
    measurements: 'Corpus callosum มีเส้นใยประสาทเชื่อมสองซีกสมองมากกว่า 200 ล้านเส้น',
    substructures: ['Thalamus (สถานีคัดกรองความรู้สึกทุกชนิดยกเว้นกลิ่น)', 'Hypothalamus (อุณหภูมิ หิว อิ่ม นาฬิกาชีวภาพ คุมต่อมใต้สมอง)', 'Corpus callosum', 'Hippocampus (สร้างความจำระยะยาว)', 'Amygdala (ความกลัวและอารมณ์)'],
    relations: ['frontal_lobe','temporal_lobe','brainstem','pituitary_pineal','circle_of_willis'],
    vascular: {
      arterial: 'Thalamoperforating & Thalamogeniculate branches ของ PCA และ Choroidal arteries',
      venous: 'Internal cerebral veins → Great cerebral vein of Galen',
      lymphatic: 'Choroid plexus ในโพรงสมองสร้างน้ำหล่อสมอง (CSF ~500 mL/วัน)',
      nerve: 'วงจร Papez circuit (Hippocampus → Fornix → Mammillary bodies → Anterior thalamus → Cingulate)',
      links: ['pituitary_pineal','circle_of_willis','frontal_lobe']
    },
    physiology: { summary: 'ไฮโปทาลามัสเป็นสะพานเชื่อมระบบประสาทกับระบบต่อมไร้ท่อ ควบคุมอุณหภูมิร่างกาย (~37°C) ความกระหาย ความอิ่ม วงจรหลับ-ตื่น (SCN) และหลั่งฮอร์โมนควบคุมต่อมใต้สมอง', values: ['อัตราสร้างน้ำหล่อสมอง CSF: ~20 mL/ชม. (~500 mL/วัน)', 'ปริมาตร CSF ในระบบ: ~150 mL'], simId: 'neuro' },
    clinical: {
      conditions: ['Wernicke-Korsakoff syndrome (ขาดวิตามิน B1 → ทำลาย Mammillary bodies เกิดสับสน ตาเข เดินเซ และความจำเสื่อม)', 'Thalamic pain syndrome (ปวดแสบร้อนรุนแรงครึ่งซีกหลัง Lacunar stroke)', 'Klüver-Bucy syndrome (รอยโรค Amygdala สองข้าง)'],
      exam: 'ประเมินความจำ 3 คำใน 5 นาที (Short-term recall) และอาการสมองส่วนลึก',
      nl: 'NL Step 1–2: นิวเคลียสหลักของ Hypothalamus — Lateral (หิว), Ventromedial (อิ่ม), Anterior (ลดอุณหภูมิ), Posterior (เพิ่มความร้อน), Suprachiasmatic (นาฬิกาชีวภาพ)'
    },
    etymology: { roots: ['กรีก thalamos = ห้องชั้นใน', 'hippokampos = ม้าน้ำ', 'amygdale = เมล็ดอัลมอนด์'], related: ['Hypothalamic-pituitary axis'] }
  }),

  S({
    id: 'spinal_cord', fma: 'FMA:7647', system: 'nervous', region: 'thorax',
    th: 'ไขสันหลัง (Spinal Cord)', en: 'Spinal Cord', la: 'Medulla spinalis',
    summary: 'ลำประสาทส่วนกลางยาว ~42–45 ซม. ในโพรงกระดูกสันหลัง แตกเส้นประสาทไขสันหลัง 31 คู่ (8C, 12T, 5L, 5S, 1Co) เป็นทางด่วนสัญญาณประสาทขึ้น-ลงและศูนย์ปฏิกิริยารีเฟล็กซ์ฉับพลัน',
    location: 'ในโพรงกระดูกสันหลังจาก Foramen magnum ถึงระดับ L1–L2 (Conus medullaris) จากนั้นเป็นกลุ่มรากประสาท Cauda equina',
    measurements: 'สีเทารูปผีเสื้ออยู่ด้านใน (Dorsal horn = รับความรู้สึก · Ventral horn = สั่งกล้ามเนื้อ) ล้อมด้วยสีขาวด้านนอก',
    substructures: ['Dorsal columns (สัมผัสละเอียด/การสั่น/ตำแหน่งข้อ)', 'Spinothalamic tract (เจ็บ/อุณหภูมิ)', 'Lateral corticospinal tract (สั่งการกล้ามเนื้อ)', 'Conus medullaris & Cauda equina'],
    relations: ['cervical_spine','thoracic_spine','lumbar_spine','brainstem','phrenic_nerve','brachial_plexus_nerves','sciatic_femoral_nerve'],
    vascular: {
      arterial: '1 Anterior spinal artery (เลี้ยง 2/3 หน้า) + 2 Posterior spinal arteries (เลี้ยง 1/3 หลัง) เสริมด้วย Artery of Adamkiewicz (T8–L2 ซ้าย)',
      venous: 'Internal vertebral venous plexus',
      lymphatic: 'อาบอยู่ใน Subarachnoid CSF',
      nerve: '31 คู่เส้นประสาทไขสันหลัง (Dermatome & Myotome landmarks: C4 บ่า, T4 หัวนม, T10 สะดือ, L4 หัวแม่เท้า, S1 นิ้วก้อยเท้า)',
      links: ['brainstem','brachial_plexus_nerves','sciatic_femoral_nerve']
    },
    physiology: { summary: 'ส่งสัญญาณสั่งการลงล่าง ส่งสัญญาณความรู้สึกขึ้นสมอง และประมวลผลรีเฟล็กซ์ป้องกันตัว (เช่น ชักมือหนีของร้อน) ได้ภายในไม่กี่มิลลิวินาทีโดยไม่ต้องรอสมอง', values: ['ความเร็วสัญญาณประสาทมีไมอีลิน (Aα): 80–120 เมตร/วินาที'], simId: 'neuro' },
    clinical: {
      conditions: ['Brown-Séquard syndrome (ตัดครึ่งซีกไขสันหลัง: เสียแรงและสัมผัสละเอียดฝั่งเดียว + เสียความรู้สึกเจ็บ-ร้อนฝั่งตรงข้าม)', 'Anterior spinal artery occlusion (อัมพาตและเสียเจ็บ-ร้อนสองข้าง แต่ยังรับรู้การสั่นและตำแหน่งข้อได้)', 'Subacute combined degeneration (ขาดวิตามิน B12)'],
      exam: 'ตรวจระดับความรู้สึก (Sensory level) ด้วยเข็มและส้อมเสียง 128 Hz พร้อมตรวจ Deep tendon reflexes และ Babinski sign',
      nl: 'NL Step 1–3: จุดอ้างอิง Dermatome สำคัญที่ออกสอบบ่อย — C6=นิ้วโป้ง, T4=หัวนม, T10=สะดือ, L1=ขาหนีบ, L4=เข่า/ตาตุ่มใน, S1=ฝ่าเท้าด้านนอก'
    },
    etymology: { roots: ['ละติน spina = หนาม/สันหลัง + medulla = แกนกลาง'], related: ['Epidural', 'Myelopathy', 'Dermatome'] }
  }),

  S({
    id: 'vagus_nerve', fma: 'FMA:5731', system: 'nervous', region: 'neck',
    th: 'เส้นประสาทสมองคู่ที่ 10 (Vagus Nerve)', en: 'Vagus Nerve (CN X)', la: 'Nervus vagus',
    summary: 'เส้นประสาทสมองที่ทอดยาวและครอบคลุมกว้างที่สุดในร่างกาย ("เส้นประสาทพเนจร") เป็นแกนหลักของระบบประสาทพาราซิมพาเทติก (~75% ของเส้นใยทั้งหมด) ควบคุมกล่องเสียง หัวใจ ปอด และทางเดินอาหารจนถึงลำไส้ใหญ่ส่วนขวาง',
    location: 'ออกจาก Medulla → Jugular foramen → ลำคอ (Carotid sheath) → ทรวงอก → ผ่านกะบังลม (T10) สู่ช่องท้อง',
    measurements: 'เส้นใย ~80% เป็นขาเข้า (Afferent) ส่งข้อมูลสถานะอวัยวะภายในกลับไปรายงานสมอง!',
    substructures: ['Recurrent laryngeal nerves (ขวาคล้องใต้ Subclavian a., ซ้ายคล้องใต้ Aortic arch)', 'Cardiac & Pulmonary plexuses', 'Anterior & Posterior vagal trunks (หลอดอาหารและกระเพาะ)'],
    relations: ['brainstem','carotid_arteries','jugular_veins','larynx','heart_right_atrium','aortic_arch','esophagus','stomach'],
    vascular: {
      arterial: 'Vasa nervorum จากหลอดเลือดข้างเคียงตลอดเส้นทาง',
      venous: 'ระบายตามแนว Carotid sheath & Esophageal veins',
      lymphatic: 'Cervical & Mediastinal nodes',
      nerve: 'หลั่ง Acetylcholine จับตัวรับ Muscarinic (M2 ที่หัวใจชะลอชีพจร · M3 ที่หลอดลมและลำไส้)',
      links: ['brainstem','heart_right_atrium','stomach','larynx']
    },
    physiology: { summary: 'เข้าโหมด "พักและย่อย (Rest & Digest)" ลดอัตราการเต้นหัวใจ กระตุ้นการหลั่งกรด/เอนไซม์และการบีบตัวของลำไส้ ควบคุมการกลืนและเสียงพูด', values: ['Vagal tone ปกติชะลออัตราหัวใจจาก ~100 เหลือ ~70 bpm'], simId: 'cardiac' },
    clinical: {
      conditions: ['Vasovagal syncope (เป็นลมจากกระตุ้น Vagus รุนแรงจนหัวใจช้าและความดันตก)', 'Left recurrent laryngeal nerve injury จากผ่าตัดไทรอยด์หรือมะเร็งปอด/เอออร์ตาโป่ง → เสียงแหบ', 'Vagal maneuvers (Valsalva / Carotid massage) ใช้หยุดภาวะหัวใจเต้นเร็ว SVT'],
      exam: 'ให้ผู้ป่วยอ้าปากร้อง "อา" ดูลิ้นไก่ (หาก CN X ข้างหนึ่งเสีย ลิ้นไก่จะเบี่ยงหนีไปด้านที่ดี) และฟังคุณภาพเสียง',
      nl: 'NL Step 1–3: ลิ้นไก่เบี่ยงหนีด้านรอยโรค (Uvula deviates away from lesion) และ Left recurrent laryngeal nerve เสี่ยงบาดเจ็บง่ายกว่าด้านขวาเพราะทอดยาวคล้องใต้ Aortic arch'
    },
    etymology: { roots: ['ละติน vagus = พเนจร/เร่ร่อน (เพราะทอดยาวจากสมองลงไปถึงช่องท้อง)'], related: ['Vagotomy', 'Vasovagal'] }
  }),

  S({
    id: 'phrenic_nerve', fma: 'FMA:6237', system: 'nervous', region: 'thorax', core: false,
    th: 'เส้นประสาทเฟรนิก (คุมกะบังลม)', en: 'Phrenic Nerve (C3–C5)', la: 'Nervus phrenicus',
    summary: 'เส้นประสาทคู่ที่แตกจากไขสันหลังส่วนคอ C3, C4, C5 ทอดยาวลงมาหน้าขั้วปอดและข้างเยื่อหุ้มหัวใจเพื่อสั่งการหดตัวของกะบังลมเพียงหนึ่งเดียว',
    location: 'ทอดลงบนด้านหน้าของกล้ามเนื้อ Anterior scalene ในคอ แล้วลงข้างหัวใจในช่องอกไปสิ้นสุดที่กะบังลม',
    measurements: 'C4 เป็นรากหลัก (จำง่าย: "C3, 4, 5 keeps the diaphragm alive")',
    substructures: ['Cervical roots C3–C5', 'Right phrenic nerve (ข้าง SVC & RA)', 'Left phrenic nerve (ข้าง LV)', 'Pericardial & Central diaphragmatic sensory branches'],
    relations: ['cervical_spine','diaphragm','pericardium','superior_vena_cava','right_lung','left_lung'],
    vascular: {
      arterial: 'Pericardiacophrenic artery (แขนง Internal thoracic a.) ทอดคู่กันตลอดแนวช่องอก',
      venous: 'Pericardiacophrenic vein',
      lymphatic: 'Mediastinal lymph nodes',
      nerve: 'รับความรู้สึกจากเยื่อหุ้มหัวใจและกลางกะบังลม ทำให้ปวดร้าวไปหัวไหล่ (C3–C5 dermatome)',
      links: ['diaphragm','cervical_spine','pericardium']
    },
    physiology: { summary: 'ส่งกระแสประสาทเป็นจังหวะจากศูนย์หายใจในก้านสมองลงมาสั่งกะบังลมให้หดตัวราว 12–20 ครั้งต่อนาทีตลอดชีวิต', values: ['ตำแหน่งเทียบขั้วปอด: Phrenic ทอดหน้าขั้วปอด · Vagus ทอดหลังขั้วปอด'], simId: 'respiratory' },
    clinical: {
      conditions: ['Diaphragmatic paralysis (กะบังลมข้างที่เสียยกสูงในภาพเอกซเรย์และเคลื่อนย้อนทิศเวลาสูดลม = Sniff test)', 'อาการสะอึกเรื้อรัง (Hiccups จากการระคายเคือง Phrenic nerve)', 'Kehr sign (ปวดไหล่ซ้ายในภาวะม้ามแตก)'],
      exam: 'ดูความสูงของกะบังลมสองข้างใน CXR (ปกติขวาสูงกว่าซ้าย ~1–2 ซม. ไม่เกินนี้)',
      nl: 'NL Step 1–2: Phrenic nerve วางอยู่ "ด้านหน้า" ขั้วปอดและบนผิวหน้า Anterior scalene muscle (ตรงข้ามกับ Vagus ที่อยู่หลังขั้วปอด)'
    },
    etymology: { roots: ['กรีก phren = กะบังลม / จิตใจ (ชาวกรีกโบราณเชื่อว่าอารมณ์อยู่ที่กะบังลม)'], related: ['Schizophrenia', 'Diaphragm'] }
  }),

  S({
    id: 'brachial_plexus_nerves', fma: 'FMA:5906', system: 'nervous', region: 'upper_limb',
    th: 'ร่างแหประสาทแขน (Brachial Plexus)', en: 'Brachial Plexus (Median, Ulnar & Radial Nerves)', la: 'Plexus brachialis',
    summary: 'เครือข่ายเส้นประสาทจากราก C5–T1 ที่จัดเรียงตัวเป็น Roots → Trunks → Divisions → Cords → 5 Branches หลัก ควบคุมการเคลื่อนไหวและความรู้สึกทั้งหมดของไหล่ แขน และมือ',
    location: 'จากลำคอลอดระหว่างกล้ามเนื้อ Scalene ใต้ไหปลาร้า เข้าสู่รักแร้และแตกแขนงลงตลอดแขน',
    measurements: '5 แขนงปลายหลัก (MARMU): Musculocutaneous, Axillary, Radial, Median, Ulnar',
    substructures: ['Upper trunk (C5–C6)', 'Lower trunk (C8–T1)', 'Radial nerve (เหยียดแขน/ข้อมือ)', 'Median nerve (งอข้อมือ/นิ้วโป้ง)', 'Ulnar nerve (กล้ามเนื้อละเอียดในมือ)'],
    relations: ['cervical_spine','clavicle','humerus','subclavian_brachial_artery','biceps_brachii','triceps_brachii','forearm_muscles','hand_bones'],
    vascular: {
      arterial: 'โอบรอบ Subclavian และ Axillary arteries (ชื่อ Cords ตั้งตามตำแหน่งเทียบกับ Axillary artery!)',
      venous: 'ขนานกับ Axillary & Brachial veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'รากประสาท C5, C6, C7, C8, T1',
      links: ['spinal_cord','subclavian_brachial_artery','hand_bones']
    },
    physiology: { summary: 'ผสมผสานเส้นใยจากหลายระดับไขสันหลังเพื่อให้กล้ามเนื้อแต่ละกลุ่มมีรากประสาทสำรองและควบคุมการเคลื่อนไหวของมือได้อย่างประณีต', values: ['จำลำดับ: "Randy Travis Drinks Cold Beer" (Roots–Trunks–Divisions–Cords–Branches)'], simId: 'neuro' },
    clinical: {
      conditions: ['Erb-Duchenne palsy (บาดเจ็บ Upper trunk C5–C6 → ท่า "Waiter tip": แขนหุบ หมุนเข้า คว่ำมือ)', 'Klumpke palsy (บาดเจ็บ Lower trunk C8–T1 → มือหงิก Claw hand + Horner syndrome)', 'Carpal tunnel (Median), Cubital tunnel (Ulnar), Saturday night palsy (Radial → Wrist drop)'],
      exam: 'ตรวจ "เป่ายิ้งฉุบ" เร็ว ๆ ในห้องฉุกเฉิน: กางนิ้ว/แบมือต้าน (Radial), กำปั้น/จีบ OK (Median), หนีบกระดาษระหว่างนิ้ว (Ulnar)',
      nl: 'NL Step 1–3: การทำคลอดติดไหล่ (Shoulder dystocia) ดึงคอแยกจากไหล่ทำให้เกิด Erb palsy (C5–C6) ส่วนการคว้ากิ่งไม้ห้อยแขนขึ้นทำให้เกิด Klumpke palsy (C8–T1)'
    },
    etymology: { roots: ['ละติน plexus = ถักเปีย/ร่างแห + brachium = แขน'], related: ['Plexopathy', 'Brachial'] }
  }),

  S({
    id: 'sciatic_femoral_nerve', fma: 'FMA:19034', system: 'nervous', region: 'lower_limb',
    th: 'เส้นประสาทไซอาติกและฟีมอรัล', en: 'Lumbosacral Plexus, Sciatic & Femoral Nerves', la: 'Nervus ischiadicus et femoralis',
    summary: 'Sciatic nerve (L4–S3) คือเส้นประสาทที่ใหญ่และหนาที่สุดในร่างกาย (หนาเท่านิ้วหัวแม่มือ) ทอดจากสะโพกลงหลังขาแล้วแยกเป็น Tibial และ Common fibular ส่วน Femoral nerve (L2–L4) คุมต้นขาด้านหน้า',
    location: 'Sciatic ลอดใต้กล้ามเนื้อ Piriformis ด้านหลังสะโพก · Femoral ลอดใต้เอ็นขาหนีบด้านหน้า',
    measurements: 'Sciatic nerve กว้างได้ถึง 1.5–2 ซม. ทอดยาวจากเชิงกรานถึงปลายเท้า',
    substructures: ['Femoral nerve (L2–L4)', 'Obturator nerve (L2–L4 — หุบขา)', 'Sciatic nerve (L4–S3)', 'Tibial nerve (ถีบปลายเท้าลง)', 'Common fibular / Peroneal nerve (กระดกปลายเท้าขึ้น)'],
    relations: ['lumbar_spine','sacrum_coccyx','gluteus_maximus','quadriceps','hamstrings','gastrocnemius_soleus','tibia_fibula'],
    vascular: {
      arterial: 'Inferior gluteal & Popliteal vasa nervorum',
      venous: 'ขนานกับ Femoral & Popliteal veins',
      lymphatic: 'Inguinal & Popliteal nodes',
      nerve: 'Tibial = "PED" (Plantarflexion, Eversion ไม่ใช่ — Inversion!) · Common fibular = "TIP" (กระดกเท้า + พลิกออก Eversion)',
      links: ['spinal_cord','lumbar_spine','gastrocnemius_soleus']
    },
    physiology: { summary: 'ประสานการทรงตัว การก้าวเดิน การรับน้ำหนัก และส่งความรู้สึกจากฝ่าเท้าสู่สมองเพื่อให้รู้สัมผัสพื้น', values: ['จุดแยก Sciatic เป็น Tibial + Common fibular: เหนือข้อพับเข่า (Popliteal fossa)'], simId: 'neuro' },
    clinical: {
      conditions: ['Sciatica (ปวดร้าวจากสะโพกลงหลังขาถึงเท้าจากหมอนรองกระดูก L4–L5 หรือ L5–S1 ทับรากประสาท)', 'Common fibular nerve palsy ที่คอ Fibula → Foot drop (เดินยกเข่าสูง Steppage gait)', 'Meralgia paresthetica (กดทับ Lateral femoral cutaneous nerve ใต้เอ็นขาหนีบ)'],
      exam: 'Straight Leg Raise (SLR) test ตรวจ Sciatica · เดินบนส้นเท้า (L4–L5) และเดินเขย่งปลายเท้า (S1)',
      nl: 'NL Step 1–3: "Pedal" กับ "Tip-toe" — เดินส้นเท้าไม่ได้ = บาดเจ็บ L5 / Common fibular n. (Foot drop) · เขย่งปลายเท้าไม่ได้ = บาดเจ็บ S1 / Tibial n.'
    },
    etymology: { roots: ['กรีก ischion = สะโพก (Sciatic มาจาก Ischiadic)'], related: ['Sciatica', 'Ischial tuberosity'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     7. SPECIAL SENSES (4)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'eye_optic', fma: 'FMA:54448', system: 'senses', region: 'head',
    th: 'ดวงตาและเส้นประสาทตา (CN II)', en: 'Eyeball, Retina & Optic Pathway', la: 'Bulbus oculi et Nervus opticus',
    summary: 'อวัยวะรับแสงที่รวมแสงผ่านกระจกตาและเลนส์ตาลงสู่จอประสาทตา (Retina — เซลล์รูปแท่ง Rods 120 ล้านเซลล์ + เซลล์รูปกรวย Cones 6 ล้านเซลล์) ส่งภาพผ่าน Optic chiasm สู่สมองกลีบท้ายทอย',
    location: 'เบ้าตา (Orbit) ด้านหน้ากะโหลกศีรษะ มีกล้ามเนื้อกลอกตา 6 มัด (CN III, IV, VI)',
    measurements: 'เส้นผ่านศูนย์กลางลูกตา ~24 มม. · ความดันลูกตาปกติ (IOP) 10–21 mmHg',
    substructures: ['Cornea & Sclera', 'Iris, Pupil & Crystalline lens', 'Retina, Macula (Fovea) & Optic disc', 'Optic nerve (CN II) & Optic chiasm', 'Extraocular muscles (LR6 SO4)3'],
    relations: ['skull_cranium','occipital_lobe','pituitary_pineal','frontal_lobe','circle_of_willis'],
    vascular: {
      arterial: 'Ophthalmic artery (แขนงแรกของ Internal carotid artery) → Central retinal artery',
      venous: 'Superior & Inferior ophthalmic veins → Cavernous sinus',
      lymphatic: 'Preauricular & Submandibular lymph nodes (เปลือกตา)',
      nerve: 'CN II (การมองเห็น), CN III/IV/VI (กลอกตา), CN V1 (ความรู้สึกกระจกตา), Sympathetic/Parasympathetic (ม่านตา)',
      links: ['circle_of_willis','occipital_lobe','pituitary_pineal']
    },
    physiology: { summary: 'แสงกระตุ้นปฏิกิริยาเปลี่ยนรูป 11-cis-retinal เป็น all-trans-retinal (Photoisomerization) ปิดช่อง Na⁺ เกิด Hyperpolarization ของเซลล์รับแสง และปรับโฟกัสใกล้-ไกลด้วย Ciliary muscle (Accommodation)', values: ['ความดันลูกตาปกติ: 10–21 mmHg', 'กล้ามเนื้อกลอกตา: LR6 (Abducens), SO4 (Trochlear), ที่เหลือ CN III'], simId: 'neuro' },
    clinical: {
      conditions: ['Bitemporal hemianopia (เนื้องอกต่อมใต้สมองกด Optic chiasm)', 'Acute angle-closure glaucoma (ปวดตาฉับพลัน ตาแดง เห็นรุ้งรอบดวงไฟ ความดันตาพุ่งสูง)', 'Central retinal artery occlusion (ตาบอดฉับพลันไม่เจ็บ เห็น Cherry-red spot ที่ Macula)', 'Papilledema (ขั้วประสาทตาบวมจากความดันในกะโหลกสูง)'],
      exam: 'ตรวจ Visual acuity, Pupillary light reflex (RAPD / Marcus Gunn pupil), Extraocular movements (ตัว H) และ Fundoscopy',
      nl: 'NL Step 1–3: Optic nerve หุ้มด้วยเยื่อหุ้มสมองและน้ำหล่อสมองเช่นเดียวกับสมอง (Oligodendrocytes) จึงเกิด Papilledema เมื่อ ICP สูง และเกิด Optic neuritis ใน Multiple Sclerosis'
    },
    etymology: { roots: ['กรีก ophthalmos = ดวงตา', 'optikos = การมองเห็น', 'ละติน retina = แห/ตาข่าย'], related: ['Ophthalmology', 'Optic chiasm'] }
  }),

  S({
    id: 'ear_vestibulocochlear', fma: 'FMA:60909', system: 'senses', region: 'head', core: false,
    th: 'หูชั้นใน คอเคลีย และอวัยวะทรงตัว', en: 'Inner Ear (Cochlea & Vestibular Labyrinth)', la: 'Auris interna',
    summary: 'ระบบรับเสียงและการทรงตัวที่ฝังลึกในกระดูกขมับ (Petrous temporal bone) ประกอบด้วยหอยโข่งรับคลื่นเสียง (Cochlea) และท่อครึ่งวงกลม 3 แกนรับความเร่งเชิงมุม (Semicircular canals)',
    location: 'ภายในส่วน Petrous ของกระดูกขมับ ทั้งสองข้างของฐานกะโหลก',
    measurements: 'ช่วงความถี่การได้ยินมนุษย์ 20–20,000 Hz (ฐาน Cochlea รับเสียงแหลม · ยอด Cochlea รับเสียงทุ้ม)',
    substructures: ['Tympanic membrane & Ossicles (Malleus, Incus, Stapes)', 'Cochlea & Organ of Corti (Hair cells)', '3 Semicircular canals (X, Y, Z axes)', 'Utricle & Saccule (แรงโน้มถ่วง)', 'Vestibulocochlear nerve (CN VIII)'],
    relations: ['skull_cranium','temporal_lobe','cerebellum','brainstem'],
    vascular: {
      arterial: 'Labyrinthine artery (แขนงจาก AICA — ไม่มี collateral!)',
      venous: 'Labyrinthine vein → Inferior petrosal sinus',
      lymphatic: 'Preauricular & Deep cervical lymph nodes',
      nerve: 'Vestibulocochlear nerve (CN VIII) ผ่าน Internal acoustic meatus คู่กับ Facial nerve (CN VII)',
      links: ['brainstem','temporal_lobe','cerebellum']
    },
    physiology: { summary: 'กระดูกหู 3 ชิ้นขยายแรงสั่นเสียงสู่ Oval window ทำให้ของเหลว Endolymph (K⁺ สูงมาก!) พัดขนเซลล์รับเสียงเปิดช่อง K⁺ เกิดกระแสประสาท ขณะที่ระบบ Vestibular เชื่อมกับกล้ามเนื้อตาผ่าน Vestibulo-ocular reflex (VOR) ทำให้ภาพนิ่งเวลาขยับหัว', values: ['ความเข้มข้น K⁺ ใน Endolymph ≈ 150 mEq/L (สูงคล้ายในเซลล์)'], simId: 'neuro' },
    clinical: {
      conditions: ['BPPV (หินปูนในหูชั้นในหลุด → เวียนหัวบ้านหมุนสั้น ๆ เมื่อเปลี่ยนท่า รักษาด้วย Epley maneuver)', 'Ménière disease (Endolymph คั่ง: เวียนหัว + หูอื้อ + เสียงวิ้งในหู)', 'Vestibular schwannoma (Acoustic neuroma ที่ CP angle กด CN VIII, VII, V)'],
      exam: 'Weber & Rinne tuning fork tests (512 Hz) แยก Conductive vs Sensorineural hearing loss · Dix-Hallpike test สำหรับ BPPV',
      nl: 'NL Step 1–3: การบาดเจ็บจากเสียงดัง (Noise-induced hearing loss) ทำลาย Hair cells ที่ฐาน Cochlea ก่อน ทำให้เสียการได้ยินความถี่สูง (~4,000 Hz notch)'
    },
    etymology: { roots: ['กรีก kochlias = เปลือกหอยโข่ง', 'ละติน vestibulum = โถงทางเข้า'], related: ['Cochlear implant', 'Vestibulo-ocular reflex'] }
  }),

  S({
    id: 'olfactory_nasal', fma: 'FMA:54378', system: 'senses', region: 'head', core: false,
    th: 'โพรงจมูกและปุ่มรับกลิ่น (CN I)', en: 'Nasal Cavity & Olfactory Bulb', la: 'Cavitas nasi et Bulbus olfactorius',
    summary: 'ทางเข้าหลักของลมหายใจที่อุ่น ชื้น และกรองอากาศผ่านแผ่นกระดูกเทอร์บิเนต พร้อมเยื่อรับกลิ่นบนเพดานโพรงจมูกที่ส่งสัญญาณกลิ่นตรงสู่เปลือกสมองโดยไม่ผ่านทาลามัส',
    location: 'กลางใบหน้า เหนือเพดานปาก ใต้พื้นกระดูก Cribriform plate ของ Ethmoid bone',
    measurements: 'เซลล์ประสาทรับกลิ่น (Olfactory neurons) เป็นหนึ่งในเซลล์ประสาทไม่กี่ชนิดที่สร้างใหม่ได้ตลอดชีวิต',
    substructures: ['Nasal septum & Kiesselbach plexus', 'Superior, Middle & Inferior conchae (Turbinates)', 'Paranasal sinuses (Frontal, Maxillary, Ethmoid, Sphenoid)', 'Cribriform plate & Olfactory bulb (CN I)'],
    relations: ['skull_cranium','frontal_lobe','limbic_diencephalon','larynx'],
    vascular: {
      arterial: 'Kiesselbach plexus (Little area) รวมแขนง 5 เส้นจากทั้ง ECA และ ICA (จุดเลือดกำเดาไหลด้านหน้า >90%)',
      venous: 'Sphenopalatine & Facial veins (เชื่อมถึง Cavernous sinus ผ่าน Danger triangle of face)',
      lymphatic: 'Submandibular & Retropharyngeal lymph nodes',
      nerve: 'Olfactory nerve (CN I) และ Trigeminal nerve (CN V1/V2 รับสัมผัส)',
      links: ['frontal_lobe','limbic_diencephalon']
    },
    physiology: { summary: 'ทางเดินรับกลิ่นเชื่อมตรงเข้าสู่ Piriform cortex และ Amygdala/Hippocampus (ไม่ผ่าน Thalamus) จึงทำให้กลิ่นกระตุ้นความทรงจำและอารมณ์ได้รุนแรงและรวดเร็วที่สุด', values: ['ระบบเดียวที่ข้าม Thalamus ก่อนถึง Cortex'], simId: 'respiratory' },
    clinical: {
      conditions: ['Epistaxis (เลือดกำเดาออกที่ Kiesselbach plexus ด้านหน้า · หรือ Sphenopalatine a. ด้านหลังในผู้สูงอายุ)', 'Anosmia (สูญเสียการรับกลิ่นจากบาดเจ็บศีรษะฉีกเส้นประสาทผ่าน Cribriform plate, โควิด-19 หรือระยะแรกของโรคพาร์กินสัน)', 'Kallmann syndrome (Anosmia + ขาดฮอร์โมนเพศ GnRH)'],
      exam: 'ตรวจโพรงจมูกด้วย Nasal speculum และทดสอบดมกลิ่นอ่อน ๆ ทีละข้าง (ห้ามใช้แอมโมเนียเพราะกระตุ้น CN V)',
      nl: 'NL Step 1–2: กะโหลกฐานหน้าหักที่ Cribriform plate ทำให้เกิด Anosmia และน้ำหล่อสมองใสไหลออกจมูก (CSF rhinorrhea — ตรวจยืนยันด้วย Beta-2 transferrin)'
    },
    etymology: { roots: ['ละติน olfacere = ดมกลิ่น (odor + facere)'], related: ['Anosmia', 'Paranasal sinus'] }
  }),

  S({
    id: 'tongue_gustatory', fma: 'FMA:54640', system: 'senses', region: 'head', core: false,
    th: 'ลิ้นและตุ่มรับรส', en: 'Tongue & Gustatory Apparatus', la: 'Lingua',
    summary: 'อวัยวะกล้ามเนื้อไฮโดรสแตติกไร้กระดูกที่คล่องตัวสูง ทำหน้าที่รับรสทั้ง 5 รส (หวาน เค็ม เปรี้ยว ขม อูมามิ) คลุกเคล้าอาหาร กลืน และออกเสียงพูด',
    location: 'พื้นช่องปาก ยึดฐานกับกระดูก Hyoid และ Mandible',
    measurements: 'มีเส้นประสาทสมองถึง 5 คู่มาทำงานร่วมกันบนลิ้น (CN V3, VII, IX, X, XII)!',
    substructures: ['Anterior 2/3 (รับสัมผัส V3 · รับรส VII Chorda tympani)', 'Posterior 1/3 (รับสัมผัสและรส CN IX)', 'Epiglottic root (CN X)', 'Genioglossus & Intrinsic muscles (CN XII)'],
    relations: ['mandible','larynx','esophagus'],
    vascular: {
      arterial: 'Lingual artery (แขนง External carotid artery)',
      venous: 'Deep lingual veins (ใต้ลิ้น ดูดซึมยาอมใต้ลิ้นเช่น Nitroglycerin เข้ากระแสเลือดได้รวดเร็วข้ามตับ!)',
      lymphatic: 'ปลายลิ้น → Submental · ข้างลิ้น → Submandibular · โคนลิ้น → Deep cervical nodes',
      nerve: 'สั่งกล้ามเนื้อทั้งหมดด้วย Hypoglossal nerve (CN XII) ยกเว้น Palatoglossus (CN X)',
      links: ['carotid_arteries','vagus_nerve']
    },
    physiology: { summary: 'ตุ่มรับรส (Taste buds) แปลงโมเลกุลสารเคมีเป็นสัญญาณส่งสู่ Nucleus solitarius ใน Medulla ขณะที่การอมยาใต้ลิ้น (Sublingual) หลีกเลี่ยง First-pass metabolism ของตับ', values: ['กล้ามเนื้อ Genioglossus ป้องกันโคนลิ้นตกอุดกั้นทางเดินหายใจขณะหลับ'], simId: null },
    clinical: {
      conditions: ['Hypoglossal nerve (CN XII) injury: เมื่อแลบลิ้น ปลายลิ้นจะเฉียงชี้ไป "ด้านที่มีรอยโรค" ("Lick your wounds")', 'Obstructive sleep apnea (โคนลิ้นตกขณะหลับ)', 'Glossitis (ลิ้นเลี่ยนแดงจากขาดวิตามิน B12/เหล็ก/โฟเลต)'],
      exam: 'ให้ผู้ป่วยแลบลิ้นตรง ๆ ดูการเบี่ยงเบน กล้ามเนื้อลีบ หรือการสั่นพลิ้ว (Fasciculations)',
      nl: 'NL Step 1–2: แผนที่เส้นประสาทลิ้น — หน้า 2/3: สัมผัส V3, รส VII · หลัง 1/3: ทั้งสัมผัสและรส IX · ขยับลิ้น: XII (ปลายลิ้นเฉียงหาข้างเสีย)'
    },
    etymology: { roots: ['ละติน lingua = ลิ้น/ภาษา', 'กรีก glossa = ลิ้น'], related: ['Sublingual', 'Glossopharyngeal', 'Hypoglossal'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     8. RESPIRATORY SYSTEM (6)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'larynx', fma: 'FMA:55097', system: 'respiratory', region: 'neck',
    th: 'กล่องเสียง (Larynx)', en: 'Larynx & Vocal Folds', la: 'Larynx',
    summary: 'โครงสร้างกระดูกอ่อน 9 ชิ้นบริเวณลำคอหน้า (ระดับ C3–C6) ทำหน้าที่เป็น "วาล์วนิรภัย" ปิดทางเดินหายใจขณะกลืนและสร้างเสียงพูดจากการสั่นของสายเสียงแท้',
    location: 'ลำคอด้านหน้าระหว่างคอหอย (Pharynx) กับหลอดลมใหญ่ (Trachea) เหนือต่อมไทรอยด์',
    measurements: 'กระดูกอ่อน Cricoid (ระดับ C6) เป็นวงแหวนสมบูรณ์ชิ้นเดียวของทางเดินหายใจและเป็นจุดแคบสุดในเด็กเล็ก',
    substructures: ['Epiglottis (ฝาปิดกล่องเสียง)', 'Thyroid cartilage (ลูกกระเดือก)', 'Cricoid cartilage & Cricothyroid membrane', 'True vocal folds (Glottis) & Arytenoid cartilages'],
    relations: ['trachea','thyroid_parathyroid','vagus_nerve','esophagus','cervical_spine'],
    vascular: {
      arterial: 'Superior & Inferior laryngeal arteries',
      venous: 'Superior & Inferior laryngeal veins',
      lymphatic: 'Deep cervical lymph nodes (สายเสียงแท้มีท่อน้ำเหลืองน้อย มะเร็งกล็อตติสจึงลามช้า)',
      nerve: 'Recurrent laryngeal nerve เลี้ยงกล้ามเนื้อกล่องเสียงทุกมัด ยกเว้น Cricothyroid (External branch of Superior laryngeal n.)',
      links: ['vagus_nerve','trachea','thyroid_parathyroid']
    },
    physiology: { summary: 'ขณะกลืน ฝาปิดกล่องเสียงจะพับลงและสายเสียงปิดสนิทป้องกันอาหารสำลัก ขณะพูดลมหายใจออกสั่นสายเสียงที่ถูกปรับความตึงโดยกล้ามเนื้อภายในกล่องเสียง', values: ['ตำแหน่งเจาะคอฉุกเฉิน (Cricothyrotomy): แผ่นเยื่อ Cricothyroid membrane ระหว่าง Thyroid กับ Cricoid'], simId: 'respiratory' },
    clinical: {
      conditions: ['Acute epiglottitis (เด็กไข้สูง น้ำลายไหล นั่งโน้มตัว Tripod position — ห้ามกดลิ้นดูคอ!)', 'Croup (ไอเสียงก้องคล้ายสุนัขเห่า + Steeple sign)', 'Bilateral recurrent laryngeal nerve injury หลังผ่าตัดไทรอยด์ → สายเสียงค้างปิด เกิด Stridor อุดกั้นทางเดินหายใจฉุกเฉิน'],
      exam: 'ฟังเสียงหายใจดังวี๊ดช่วงหายใจเข้า (Inspiratory stridor) ซึ่งเป็นสัญญาณเตือนการอุดกั้นทางเดินหายใจส่วนบน',
      nl: 'NL Step 1–3: กล้ามเนื้อ Posterior cricoarytenoid เป็นกล้ามเนื้อเพียงมัดเดียวที่ "เปิด (Abduct)" สายเสียงเพื่อหายใจ หากเสียทั้งสองข้างจะหายใจไม่ออกทันที'
    },
    etymology: { roots: ['กรีก larynx = กล่องเสียง/ลำคอ'], related: ['Laryngoscopy', 'Laryngitis'] }
  }),

  S({
    id: 'trachea', fma: 'FMA:7394', system: 'respiratory', region: 'thorax',
    th: 'หลอดลมใหญ่ (Trachea)', en: 'Trachea (Windpipe)', la: 'Trachea',
    summary: 'ท่อทางเดินหายใจยาว ~10–12 ซม. เสริมโครงด้วยวงแหวนกระดูกอ่อนรูปตัว C จำนวน 16–20 วงป้องกันการยุบตัว (ด้านหลังเป็นกล้ามเนื้อเรียบ Trachealis ชิดหลอดอาหาร) บุด้วยเยื่อเมือกขนพัดโบกฝุ่นเชื้อโรค',
    location: 'แนวกึ่งกลางจากขอบล่างกระดูกอ่อน Cricoid (C6) ลงไปแยกเป็นหลอดลมซ้าย-ขวาที่ Carina (T4/T5)',
    measurements: 'เส้นผ่านศูนย์กลาง ~1.8–2.2 ซม. · แรงดันขูดดักจับฝุ่นด้วย Mucociliary escalator',
    substructures: ['16–20 C-shaped hyaline cartilage rings', 'Trachealis smooth muscle (ด้านหลัง)', 'Pseudostratified ciliated columnar epithelium & Goblet cells', 'Carina (จุดแยกหลอดลมไวต่อรีเฟล็กซ์ไอมากที่สุด)'],
    relations: ['larynx','bronchial_tree','esophagus','aortic_arch','thyroid_parathyroid','sternum'],
    vascular: {
      arterial: 'Inferior thyroid และ Bronchial arteries',
      venous: 'Inferior thyroid venous plexus',
      lymphatic: 'Paratracheal & Tracheobronchial lymph nodes',
      nerve: 'Vagus nerve (CN X — รีเฟล็กซ์ไอไวสุดที่ Carina) & Sympathetic fibers',
      links: ['larynx','bronchial_tree','aortic_arch','vagus_nerve']
    },
    physiology: { summary: 'เป็นทางผ่านอากาศที่มีแรงต้านต่ำ อุ่น-เพิ่มความชื้นอากาศ และพัดโบกเมือกดักจับฝุ่นละอองขึ้นสู่ลำคอ (ความเร็ว ~1 ซม./นาที) เพื่อป้องกันการติดเชื้อในปอด', values: ['ตำแหน่งปลายท่อช่วยหายใจ (ETT) ที่เหมาะสม: เหนือ Carina 3–5 ซม.'], simId: 'respiratory' },
    clinical: {
      conditions: ['Tracheal deviation (เบี่ยงหนีใน Tension pneumothorax / Pleural effusion ขนาดใหญ่ · เบี่ยงเข้าหาใน Atelectasis)', 'Foreign body aspiration (สิ่งแปลกปลอมมักตกเข้าหลอดลมขวาเพราะกว้าง สั้น และตั้งตรงกว่า!)', 'Tracheostomy (เจาะคอที่วงแหวนที่ 2–3)'],
      exam: 'คลำตำแหน่ง Trachea ที่ Suprasternal notch ว่าอยู่แนวกึ่งกลางหรือไม่',
      nl: 'NL Step 1–3: หลอดลมหลักข้างขวา (Right main bronchus) กว้าง สั้น และตั้งดิ่งกว่าข้างซ้าย เศษอาหาร/ฟัน/ท่อช่วยหายใจที่ใส่ลึกเกินไปจึงมักเข้าไปทางปอดขวา'
    },
    etymology: { roots: ['กรีก tracheia arteria = ท่อลมขรุขระ (สัมผัสได้เป็นปล้องกระดูกอ่อน)'], related: ['Tracheostomy', 'Endotracheal intubation'] }
  }),

  S({
    id: 'bronchial_tree', fma: 'FMA:7409', system: 'respiratory', region: 'thorax',
    th: 'แขนงหลอดลมและถุงลมปอด', en: 'Bronchial Tree & Alveoli', la: 'Arbor bronchialis et Alveoli',
    summary: 'เครือข่ายท่อลมที่แตกแขนงต่อเนื่องถึง 23 รุ่น จากหลอดลมหลักจนถึงถุงลมปอดราว 300–500 ล้านถุง มีพื้นที่ผิวแลกเปลี่ยนก๊าซรวมกว่า 70 ตารางเมตร (เกือบเท่าครึ่งสนามเทนนิส!)',
    location: 'กระจายทั่วเนื้อปอดซ้ายและขวา',
    measurements: 'รุ่น 0–16 = Conducting zone (Anatomic dead space ~150 mL) · รุ่น 17–23 = Respiratory zone (แลกเปลี่ยนก๊าซ)',
    substructures: ['Right & Left main bronchi', 'Lobar (Secondary) & Segmental (Tertiary) bronchi', 'Terminal & Respiratory bronchioles', 'Alveolar sacs (Type I pneumocytes 95% ผนังบาง · Type II ผลิต Surfactant)'],
    relations: ['trachea','right_lung','left_lung','pulmonary_artery','pulmonary_veins'],
    vascular: {
      arterial: 'Bronchial arteries เลี้ยงเนื้อหลอดลม · Pulmonary capillaries โอบรอบถุงลมเพื่อแลกเปลี่ยนก๊าซ',
      venous: 'Pulmonary veins และ Bronchial veins',
      lymphatic: 'Pulmonary & Bronchopulmonary (Hilar) lymph nodes',
      nerve: 'Parasympathetic (M3 หดหลอดลม) · Sympathetic (β2 ขยายหลอดลม — เป้าหมายยาพ่น Salbutamol!)',
      links: ['trachea','right_lung','left_lung','pulmonary_artery']
    },
    physiology: {
      summary: 'สารลดแรงตึงผิว (Surfactant — Dipalmitoylphosphatidylcholine) จาก Type II pneumocytes ลดแรงตึงผิวตามกฎ Laplace (P = 2T/r) ป้องกันถุงลมเล็กแฟบ และก๊าซ O₂/CO₂ แพร่ผ่านผนังบางเพียง 0.5 µm',
      values: ['พื้นที่แลกเปลี่ยนก๊าซ: ~70 ตร.ม.', 'Anatomic dead space: ~150 mL (~2 mL/kg)', 'อัตราส่วน V/Q เฉลี่ยทั้งปอด: ~0.8'],
      simId: 'respiratory'
    },
    clinical: {
      conditions: ['Asthma (หลอดลมหดเกร็งและอักเสบเรื้อรังตอบสนองต่อ β2-agonist)', 'COPD / Emphysema (ผนังถุงลมถูกทำลาย สูญเสีย Elastic recoil ลมค้างในปอด)', 'Neonatal Respiratory Distress Syndrome (ทารกคลอดก่อนกำหนดขาด Surfactant)'],
      exam: 'ฟังเสียงปอด Wheezing (หลอดลมตีบ) หรือ Fine crackles (น้ำ/สารคัดหลั่งในถุงลม) และตรวจ Spirometry (FEV1/FVC < 0.70 ในโรคอุดกั้น)',
      nl: 'NL Step 1–3: อัตราส่วน L/S (Lecithin/Sphingomyelin) ≥2 ในน้ำคร่ำบ่งชี้ว่าปอดทารกสร้าง Surfactant เพียงพอแล้ว · การฉีด Betamethasone ให้แม่ช่วยเร่งการสร้าง Surfactant'
    },
    etymology: { roots: ['กรีก bronchos = หลอดลม', 'ละติน alveolus = โพรงถุงเล็ก ๆ'], related: ['Bronchodilator', 'Bronchoscopy'] }
  }),

  S({
    id: 'right_lung', fma: 'FMA:7309', system: 'respiratory', region: 'thorax', citizen: true,
    th: 'ปอดขวา (3 กลีบ)', en: 'Right Lung (3 Lobes)', la: 'Pulmo dexter',
    summary: 'ปอดที่มีขนาดและปริมาตรใหญ่กว่าปอดซ้ายเล็กน้อย (~55% ของความจุปอดทั้งหมด) แบ่งเป็น 3 กลีบ (บน กลาง ล่าง) ด้วยร่อง Oblique และ Horizontal fissures และ 10 Bronchopulmonary segments',
    location: 'ช่องอกซีกขวา ฐานวางบนโดมกะบังลมขวาเหนือตับ',
    measurements: 'ปริมาตรปอดรวมสองข้าง (TLC) ~5.8–6.0 ลิตร · Tidal volume ขณะพัก ~500 มล.',
    substructures: ['Superior lobe', 'Middle lobe', 'Inferior lobe', 'Horizontal & Oblique fissures', 'Right hilum (หลอดลมบน-หลัง, หลอดเลือดแดงหน้า, หลอดเลือดดำล่าง)'],
    relations: ['trachea','bronchial_tree','left_lung','diaphragm','pleura','liver','superior_vena_cava'],
    vascular: {
      arterial: 'Right pulmonary artery (แลกเปลี่ยนก๊าซ) + Right bronchial artery (เลี้ยงเนื้อปอด)',
      venous: 'Right superior & inferior pulmonary veins',
      lymphatic: 'Hilar → Subcarinal → Right paratracheal nodes',
      nerve: 'Pulmonary plexus (รับความยืดของปอดผ่าน Hering-Breuer reflex)',
      links: ['pulmonary_artery','pulmonary_veins','bronchial_tree','diaphragm']
    },
    physiology: { summary: 'รับเลือดออกซิเจนต่ำมาฟอกให้มีความอิ่มตัวออกซิเจน ~98–100% ขับคาร์บอนไดออกไซด์เพื่อควบคุม pH เลือด (7.35–7.45) และมีเอนไซม์ ACE บนผนังฝอยปอดเปลี่ยน Angiotensin I → II', values: ['อัตราหายใจปกติผู้ใหญ่: 12–20 ครั้ง/นาที', 'Minute ventilation = RR × VT ≈ 6–8 L/min'], simId: 'respiratory' },
    clinical: {
      conditions: ['Aspiration pneumonia (มักพบใน Right lower lobe หากสำลักท่านั่ง/ยืน หรือ Superior segment RLL/Posterior RUL หากนอนหงาย)', 'Pneumonia (ปอดอักเสบ — เคาะทึบ ฟังได้ Crepitations และ Bronchial breath sound)', 'Lung cancer & Tuberculosis'],
      exam: 'ตรวจปอด 4 ขั้น (ดู คลำ เคาะ ฟัง) เปรียบเทียบซ้าย-ขวา และตรวจออกซิเจนปลายนิ้ว (SpO₂ ปกติ 95–100%)',
      nl: 'NL Step 1–3: กฎการจำการจัดเรียงขั้วปอด (Hilum): ขวา = "RALS" (Right Artery is Anterior to bronchus; Left Artery is Superior to bronchus)'
    },
    etymology: { roots: ['ละติน pulmo / กรีก pneumon = ปอด/ลมหายใจ'], related: ['Pneumonia', 'Pneumothorax', 'Pulmonary'] },
    citizenInfo: {
      where: 'อยู่ภายในกรงซี่โครงทั้งสองฝั่ง (ปอดขวามี 3 กลีบ ปอดซ้ายมี 2 กลีบเพราะเว้าหลบให้หัวใจ)',
      role: 'ทำหน้าที่รับออกซิเจนจากอากาศที่สูดเข้าไปส่งเข้าเลือด และขับก๊าซคาร์บอนไดออกไซด์ที่เป็นของเสียออกจากร่างกายทุกครั้งที่หายใจออก',
      warnings: ['หายใจเหนื่อยหอบ แน่นหน้าอก หรือหายใจมีเสียงวี๊ด', 'ไอเรื้อรังเกิน 2–3 สัปดาห์ ไอเป็นเลือด หรือมีไข้สูงร่วมกับหอบ', 'ปลายนิ้วหรือริมฝีปากเขียวคล้ำ'],
      care: 'หลีกเลี่ยงควันบุหรี่และฝุ่น PM2.5 (สวมหน้ากาก N95 เมื่อค่าฝุ่นสูง) ฉีดวัคซีนไข้หวัดใหญ่/ปอดอักเสบตามวัย และฝึกหายใจลึกสม่ำเสมอ'
    }
  }),

  S({
    id: 'left_lung', fma: 'FMA:7310', system: 'respiratory', region: 'thorax',
    th: 'ปอดซ้าย (2 กลีบและรอยเว้าหัวใจ)', en: 'Left Lung (2 Lobes & Cardiac Notch)', la: 'Pulmo sinister',
    summary: 'ปอดซีกซ้ายที่มี 2 กลีบ (บนและล่าง แบ่งด้วยร่อง Oblique fissure เดียว) และมีรอยเว้า Cardiac notch พร้อมลิ้นปอด Lingula เพื่อหลีกพื้นที่ให้หัวใจห้องล่างซ้าย',
    location: 'ช่องอกซีกซ้าย ฐานวางบนกะบังลมซ้ายเหนือกระเพาะอาหารและม้าม',
    measurements: 'คิดเป็น ~45% ของความจุปอดรวม มี 8–10 Bronchopulmonary segments',
    substructures: ['Superior lobe', 'Cardiac notch & Lingula (เทียบเท่ากลีบกลางของปอดขวา)', 'Inferior lobe', 'Oblique fissure', 'Left hilum (Pulmonary artery อยู่เหนือสุด)'],
    relations: ['trachea','bronchial_tree','right_lung','heart_left_ventricle','diaphragm','pleura','aortic_arch'],
    vascular: {
      arterial: 'Left pulmonary artery + 2 Left bronchial arteries',
      venous: 'Left superior & inferior pulmonary veins',
      lymphatic: 'Hilar → Tracheobronchial → Thoracic duct (เข้า Left supraclavicular node)',
      nerve: 'Pulmonary plexus & Left phrenic/vagus nerves ข้างเคียง',
      links: ['pulmonary_artery','pulmonary_veins','heart_left_ventricle','bronchial_tree']
    },
    physiology: { summary: 'ทำงานร่วมกับปอดขวาในการแลกเปลี่ยนก๊าซ โดยส่วนฐานปอด (Zone 3) มีทั้งการระบายอากาศและเลือดไหลเวียนสูงกว่ายอดปอดในท่ายืน', values: ['ยอดปอด (Apex) มีสัดส่วน V/Q สูง (>3) → ออกซิเจนสูงจึงเป็นตำแหน่งโปรดของเชื้อวัณโรค (Reactivation TB)!'], simId: 'respiratory' },
    clinical: {
      conditions: ['Pancoast tumor (เนื้องอกยอดปอดกด Sympathetic chain → Horner syndrome + กด Brachial plexus C8–T1 ปวดแขนด้านใน)', 'Spontaneous pneumothorax (ในชายสูงผอมสูบบุหรี่จากถุงลมโป่งยอดปอดแตก)'],
      exam: 'ฟังเสียงหัวใจและเสียงหายใจเปรียบเทียบสองฝั่ง หากเสียงหายใจหายข้างเดียวร่วมกับเคาะโปร่งมาก = Pneumothorax',
      nl: 'NL Step 1–3: West zones ของปอด — ยอดปอด V/Q สูงสุด (P_A > P_a > P_v) เป็นตำแหน่งที่เชื้อวัณโรค (Obligate aerobe) ชอบเติบโต'
    },
    etymology: { roots: ['ละติน lingula = ลิ้นเล็ก ๆ (ส่วนยื่นของกลีบบนซ้าย)'], related: ['Lingula', 'Pleural effusion'] }
  }),

  S({
    id: 'pleura', fma: 'FMA:9583', system: 'respiratory', region: 'thorax', core: false,
    th: 'เยื่อหุ้มปอดและช่องเยื่อหุ้มปอด', en: 'Pleural Membranes & Cavity', la: 'Pleura et Cavitas pleuralis',
    summary: 'เยื่อบุสองชั้น (Visceral pleura หุ้มติดเนื้อปอด + Parietal pleura บุผนังอก) คั่นด้วยโพรงบาง ๆ ที่มีน้ำหล่อลื่น ~10–15 มล. และความดันลบ (-5 cmH₂O) คอยยึดปอดให้กางติดผนังอกตลอดเวลา',
    location: 'หุ้มรอบปอดทั้งสองข้าง ลึกถึงร่อง Costodiaphragmatic recess ที่ระดับซี่โครงที่ 10 ด้านข้าง',
    measurements: 'ความดันในช่องเยื่อหุ้มปอดขณะพัก: -5 cmH₂O (หายใจเข้าลดลงถึง -8 cmH₂O)',
    substructures: ['Visceral pleura (ไม่รู้สึกเจ็บ!)', 'Parietal pleura (ไวต่อความเจ็บปวดมาก ผ่าน Intercostal & Phrenic nn.)', 'Costodiaphragmatic recess (จุดที่น้ำในช่องเยื่อหุ้มปอดสะสมก่อน)'],
    relations: ['right_lung','left_lung','rib_cage','diaphragm'],
    vascular: {
      arterial: 'Parietal จาก Intercostal arteries · Visceral จาก Bronchial arteries',
      venous: 'Azygos & Pulmonary veins',
      lymphatic: 'Parietal pleura stomata ระบายน้ำส่วนเกินออกตลอดเวลา',
      nerve: 'Parietal pleura รับความเจ็บเฉียบคมเวลาหายใจเข้าลึก (Pleuritic chest pain)',
      links: ['right_lung','left_lung','rib_cage']
    },
    physiology: { summary: 'แรงตึงผิวน้ำและแรงดันลบในช่องเยื่อหุ้มปอดทำหน้าที่เหมือนแผ่นกระจกเปียกสองแผ่นประกบกัน ช่วยถ่ายทอดแรงขยายของผนังอกและกะบังลมให้ดึงเนื้อปอดพองตาม', values: ['หากลมรั่วเข้าช่องนี้ ความดันลบหายไป ปอดจะแฟบทันทีตามแรงหดตัว (Elastic recoil)'], simId: 'respiratory' },
    clinical: {
      conditions: ['Pleural effusion (น้ำในช่องเยื่อหุ้มปอด — แยก Transudate vs Exudate ด้วย Light criteria)', 'Tension pneumothorax (ภาวะฉุกเฉินคุกคามชีวิต: หลอดลมเบี่ยง ความดันตก JVD เสียงหายใจหาย ต้องเจาะระบายลมทันทีก่อนเอกซเรย์!)', 'Pleurisy (เจ็บแปลบหน้าอกตามจังหวะหายใจ)'],
      exam: 'เจาะระบายน้ำ (Thoracentesis) ด้านหลังแนว Midscapular line ช่องซี่โครงที่ 7–9 เหนือขอบบนซี่โครงล่าง',
      nl: 'NL Step 2–3: Light criteria วินิจฉัย Exudate เมื่อมีข้อใดข้อหนึ่ง: Pleural/Serum protein >0.5, Pleural/Serum LDH >0.6 หรือ Pleural LDH > 2/3 ของค่าปกติสูงสุดในเลือด'
    },
    etymology: { roots: ['กรีก pleura = ด้านข้าง/ซี่โครง'], related: ['Pleuritic pain', 'Pleurodesis'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     9. DIGESTIVE SYSTEM (9)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'esophagus', fma: 'FMA:7131', system: 'digestive', region: 'thorax',
    th: 'หลอดอาหาร', en: 'Esophagus', la: 'Oesophagus',
    summary: 'ท่อกล้ามเนื้อยาว ~25 ซม. ลำเลียงอาหารและน้ำจากคอหอยผ่านหลังหลอดลมและหัวใจห้องบนซ้าย ทะลุช่องกะบังลม (T10) ลงสู่กระเพาะอาหาร ด้วยการบีบไล่แบบ Peristalsis',
    location: 'จาก C6 (ขอบล่าง Cricoid) ลงสู่ T11 (Cardia ของกระเพาะ) ด้านหลังหลอดลมและหัวใจ',
    measurements: 'กล้ามเนื้อ 1/3 บน = กล้ามเนื้อลาย · 1/3 กลาง = ผสม · 1/3 ล่าง = กล้ามเนื้อเรียบ · มีจุดคอดตามธรรมชาติ 3–4 จุด',
    substructures: ['Upper esophageal sphincter (Cricopharyngeus)', 'Thoracic esophagus (หลังหัวใจห้องบนซ้าย)', 'Lower esophageal sphincter (LES — กันกรดไหลย้อน)', 'Z-line (รอยต่อเยื่อบุ Squamous → Columnar)'],
    relations: ['trachea','heart_left_atrium','diaphragm','stomach','vagus_nerve','aortic_arch'],
    vascular: {
      arterial: 'Inferior thyroid, Esophageal branches ของ Thoracic aorta และ Left gastric artery',
      venous: '1/3 ล่างเป็นจุดเชื่อม Portosystemic (Left gastric v. ↔ Azygos v.) → เสี่ยง Esophageal varices!',
      lymphatic: 'Cervical, Posterior mediastinal & Celiac lymph nodes',
      nerve: 'Vagus nerve (Esophageal plexus) และ Enteric nervous system (Myenteric plexus)',
      links: ['stomach','hepatic_portal_vein','vagus_nerve']
    },
    physiology: { summary: 'คลื่นบีบตัว Peristalsis ส่งอาหารลงกระเพาะได้ใน 5–8 วินาทีแม้ในท่ายืนกลับหัว ขณะที่ LES คลายตัวด้วยสาร NO และ VIP แล้วปิดสนิทป้องกันกรดไหลย้อน', values: ['ความยาวหลอดอาหาร: ~25 ซม. (ระยะจากฟันหน้าถึง LES ~40 ซม.)'], simId: null },
    clinical: {
      conditions: ['GERD (กรดไหลย้อนจาก LES คลายตัวผิดปกติ → เสี่ยง Barrett esophagus ที่เป็นภาวะก่อนมะเร็ง Adenocarcinoma)', 'Esophageal varices แตกในผู้ป่วยตับแข็ง', 'Achalasia (เสื่อมของ Auerbach plexus → LES ไม่คลาย ภาพกลืนแป้งรูป "Bird-beak")', 'Mallory-Weiss tear & Boerhaave rupture'],
      exam: 'ส่องกล้องทางเดินอาหารส่วนบน (EGD) ตรวจแผลอักเสบ เส้นเลือดโป่งพอง หรือก้อนเนื้อ',
      nl: 'NL Step 1–3: มะเร็งหลอดอาหาร 2/3 บนมักเป็น Squamous cell carcinoma (เหล้า-บุหรี่) · 1/3 ล่างมักเป็น Adenocarcinoma (GERD → Barrett esophagus)'
    },
    etymology: { roots: ['กรีก oisein = นำพา + phagein = กิน ("ท่อนำอาหาร")'], related: ['Dysphagia', 'Esophagitis'] }
  }),

  S({
    id: 'stomach', fma: 'FMA:7148', system: 'digestive', region: 'abdomen', citizen: true,
    th: 'กระเพาะอาหาร', en: 'Stomach', la: 'Gaster / Ventriculus',
    summary: 'ถุงกล้ามเนื้อรูปตัว J ที่ขยายจุอาหารได้ 1.5–2 ลิตร มีชั้นกล้ามเนื้อเรียบ 3 ชั้น (เพิ่มชั้นเฉียง) คลุกเคล้าอาหารร่วมกับกรดเกลือ (HCl, pH 1.5–2) เอนไซม์ Pepsin และ Intrinsic factor เพื่อดูดซึมวิตามิน B12',
    location: 'ช่องท้องส่วนบนซ้าย (LUQ & Epigastrium) ใต้กะบังลมซ้ายและกลีบซ้ายของตับ',
    measurements: 'ผลิตน้ำย่อย ~2–3 ลิตร/วัน · ใช้เวลาส่งอาหารลงลำไส้เล็ก ~2–4 ชม.',
    substructures: ['Cardia', 'Fundus (ฟองอากาศใน CXR)', 'Body (Parietal cells ผลิต HCl & IF · Chief cells ผลิต Pepsinogen)', 'Antrum (G cells ผลิต Gastrin)', 'Pylorus & Rugae'],
    relations: ['esophagus','duodenum','liver','spleen','pancreas','diaphragm','celiac_mesenteric_artery'],
    vascular: {
      arterial: 'ทุกแขนงมาจาก Celiac trunk: Left/Right gastric (โค้งน้อย), Left/Right gastroepiploic (โค้งใหญ่), Short gastric arteries',
      venous: 'Gastric & Gastroepiploic veins → Hepatic portal vein',
      lymphatic: 'Celiac lymph nodes (มะเร็งกระเพาะลามขึ้น Virchow node เหนือไหปลาร้าซ้าย)',
      nerve: 'Vagus nerve (กระตุ้นหลั่งกรดผ่าน ACh/M3 และ Gastrin) · Celiac plexus (Sympathetic)',
      links: ['celiac_mesenteric_artery','hepatic_portal_vein','vagus_nerve','duodenum']
    },
    physiology: { summary: 'เซลล์ Parietal หลั่งกรด HCl ผ่าน H⁺/K⁺-ATPase pump (เป้าหมายยา PPI เช่น Omeprazole) ฆ่าเชื้อโรคและกระตุ้น Pepsinogen เป็น Pepsin ย่อยโปรตีน พร้อมหลั่ง Intrinsic factor ที่จำเป็นต่อการดูดซึม B12 ที่ลำไส้เล็กส่วนปลาย', values: ['pH ในกระเพาะขณะว่าง: 1.5–2.0', 'ตัวกระตุ้นหลั่งกรด 3 ทาง: ACh (Vagus), Gastrin (G cell), Histamine (ECL cell → H2 receptor)'], simId: 'endocrine' },
    clinical: {
      conditions: ['Peptic ulcer disease (H. pylori และยาแก้ปวด NSAIDs — แผลกระเพาะปวดมากขึ้นหลังกินอาหาร · แผลลำไส้เล็กส่วนต้นดีขึ้นหลังกิน)', 'Upper GI bleeding (อาเจียนเป็นเลือด/ถ่ายดำ Melena)', 'Pernicious anemia (ขาด Intrinsic factor → ขาด B12) · Gastric cancer'],
      exam: 'คลำกดเจ็บลิ้นปี่ (Epigastric tenderness) · ตรวจ Urea breath test หรือส่องกล้อง EGD หา H. pylori',
      nl: 'NL Step 1–3: แผลโค้งน้อยกระเพาะ (Lesser curvature) ทะลุโดน Left gastric artery · แผลด้านหลัง Duodenum ส่วนแรกทะลุโดน Gastroduodenal artery'
    },
    etymology: { roots: ['กรีก gaster = กระเพาะ/ท้อง', 'stomachos = ปากทาง/กระเพาะ'], related: ['Gastritis', 'Gastroenterology', 'Pyloric stenosis'] },
    citizenInfo: {
      where: 'อยู่บริเวณใต้ลิ้นปี่ค่อนไปทางซ้ายของช่องท้องส่วนบน',
      role: 'ทำหน้าที่คลุกเคล้าและย่อยอาหารเบื้องต้นด้วยกรดและเอนไซม์ พร้อมช่วยฆ่าเชื้อโรคที่ปนเปื้อนมากับอาหาร ก่อนค่อย ๆ ปล่อยลงสู่ลำไส้เล็ก',
      warnings: ['ปวดแสบจุกลิ้นปี่เรื้อรัง กลืนติด หรือน้ำหนักลดโดยไม่ทราบสาเหตุ', 'อาเจียนเป็นเลือดหรือสีกาแฟ หรือถ่ายอุจจาระดำเหนียวกลิ่นคาว', 'ปวดท้องรุนแรงฉับพลันจนหน้าท้องแข็งเกร็ง'],
      care: 'รับประทานอาหารให้ตรงเวลา ไม่ซื้อยาแก้ปวดกลุ่ม NSAIDs กินเองต่อเนื่อง ลดอาหารรสจัด/แอลกอฮอล์ และรักษาสุขอนามัยเพื่อลดเชื้อ H. pylori'
    }
  }),

  S({
    id: 'liver', fma: 'FMA:7197', system: 'digestive', region: 'abdomen', citizen: true,
    th: 'ตับ (Liver)', en: 'Liver', la: 'Hepar',
    summary: 'อวัยวะภายในและต่อมที่มีขนาดใหญ่ที่สุดในร่างกาย (~1.4–1.6 กก.) ทำหน้าที่มากกว่า 500 อย่าง: ผลิตน้ำดี สร้างโปรตีนอัลบูมินและปัจจัยแข็งตัวของเลือด เก็บสำรองไกลโคเจน ขจัดสารพิษ/ยา และสังเคราะห์ยูเรีย แบ่งตามระบบหลอดเลือดเป็น 8 Couinaud segments',
    location: 'ช่องท้องส่วนบนขวา (RUQ) ใต้กรงซี่โครงขวาและโดมกะบังลมขวา ยื่นข้ามลิ้นปี่ไปซ้ายเล็กน้อย',
    measurements: 'น้ำหนัก ~1.5 กก. · ความสูงแนว Midclavicular line (Liver span) ปกติ 8–12 ซม. · ฟื้นฟูเนื้อเยื่อตัวเองได้!',
    substructures: ['Right & Left anatomical lobes (แบ่งด้วย Falciform ligament)', 'Caudate & Quadrate lobes', '8 Functional Couinaud segments', 'Hepatic lobules & Portal triads (Bile duct + Hepatic a. + Portal v.)', 'Kupffer macrophages'],
    relations: ['gallbladder','stomach','duodenum','right_kidney','diaphragm','inferior_vena_cava','hepatic_portal_vein'],
    vascular: {
      arterial: 'Hepatic artery proper (~25% ของเลือด แต่ออกซิเจน ~50%)',
      venous: 'Hepatic portal vein (~75% ของเลือด) → Sinusoids → 3 Hepatic veins → IVC',
      lymphatic: 'Hepatic & Celiac lymph nodes (ตับสร้างน้ำเหลืองมากถึง 1/3–1/2 ของน้ำเหลืองทั้งร่างกาย!)',
      nerve: 'Glisson capsule (แคปซูลหุ้มตับ) รับความรู้สึกปวดตื้อเมื่อตับบวมโต',
      links: ['hepatic_portal_vein','inferior_vena_cava','gallbladder','celiac_mesenteric_artery']
    },
    physiology: { summary: 'รักษาสมดุลน้ำตาลในเลือด (Glycogenesis/Glycogenolysis/Gluconeogenesis), ผลิตน้ำดี 500–1,000 mL/วัน, สังเคราะห์ Albumin และ Clotting factors (II, VII, IX, X ขึ้นกับวิตามิน K), เปลี่ยนแอมโมเนียเป็นยูเรีย (Urea cycle) และเมแทบอไลซ์ยาผ่าน CYP450', values: ['AST/ALT ปกติ: <35–40 U/L', 'Total bilirubin ปกติ: <1.2 mg/dL', 'Albumin ปกติ: 3.5–5.0 g/dL'], simId: 'endocrine' },
    clinical: {
      conditions: ['Cirrhosis (ตับแข็ง → ตาเหลือง ท้องมาน ขาบวม ฝ่ามือแดง Spider angioma หลอดเลือดหลอดอาหารโป่งพอง และ Hepatic encephalopathy)', 'Viral hepatitis (A, B, C) & Fatty liver (MASLD)', 'Hepatocellular carcinoma (HCC) & Acetaminophen toxicity (ทำลาย Zone III รอบ Central vein → ยาแก้พิษ N-acetylcysteine)'],
      exam: 'เคาะวัด Liver span (ปกติ 8–12 ซม. ที่ R-MCL) คลำขอบตับและตรวจ stigmata of chronic liver disease',
      nl: 'NL Step 1–3: เขตเนื้อตับ Zone III (ใกล้ Central vein) มีออกซิเจนต่ำสุดและมี CYP450 มากที่สุด จึงเสียหายก่อนจากภาวะขาดเลือด (Shock liver) และพิษพาราเซตามอล/แอลกอฮอล์'
    },
    etymology: { roots: ['กรีก hepar / hepatos = ตับ'], related: ['Hepatitis', 'Hepatomegaly', 'Hepatic portal'] },
    citizenInfo: {
      where: 'อยู่ใต้ชายโครงด้านขวาทั้งหมด มีขนาดใหญ่ประมาณลูกฟุตบอลขนาดย่อม',
      role: 'เปรียบเสมือนโรงงานเคมีและด่านกรองพิษของร่างกาย ช่วยย่อยไขมันด้วยน้ำดี กักเก็บพลังงาน สร้างโปรตีนสำคัญ ช่วยให้เลือดหยุดไหล และทำลายสารพิษ-ยาต่าง ๆ',
      warnings: ['ตัวเหลือง ตาเหลือง ปัสสาวะสีเข้มคล้ายชาแก่', 'ท้องบวมโตตึง (ท้องมาน) หรือขาบวมสองข้าง', 'อ่อนเพลียมาก เบื่ออาหาร จ้ำเลือดออกง่าย หรือซึมสับสน'],
      care: 'งดหรือจำกัดเครื่องดื่มแอลกอฮอล์ ฉีดวัคซีนไวรัสตับอักเสบบี ควบคุมน้ำหนักลดภาวะไขมันพอกตับ และไม่กินยาสมุนไพร/ยาแก้ปวดเกินขนาด'
    }
  }),

  S({
    id: 'gallbladder', fma: 'FMA:7202', system: 'digestive', region: 'abdomen', core: false,
    th: 'ถุงน้ำดีและทางเดินน้ำดี', en: 'Gallbladder & Biliary Tree', la: 'Vesica biliaris',
    summary: 'ถุงรูปลูกแพร์ใต้ตับ ทำหน้าที่ "กักเก็บและทำให้น้ำดีเข้มข้นขึ้น 5–10 เท่า" (ไม่ได้สร้างน้ำดีเอง — ตับเป็นผู้สร้าง) และบีบส่งน้ำดีลงลำไส้เล็กส่วนต้นเมื่อกินอาหารมันผ่านฮอร์โมน CCK',
    location: 'แอ่งใต้กลีบขวาของตับ ตรงจุดตัดขอบนอกกล้ามเนื้อหน้าท้องตรงกับขอบชายโครงขวา (ตำแหน่ง Murphy sign)',
    measurements: 'ความจุ ~30–50 มล. · ท่อน้ำดีร่วม (CBD) ปกติเส้นผ่านศูนย์กลาง <6–7 มม.',
    substructures: ['Fundus, Body & Neck (Hartmann pouch)', 'Cystic duct (มี Spiral valve of Heister)', 'Common hepatic & Common bile duct (CBD)', 'Ampulla of Vater & Sphincter of Oddi'],
    relations: ['liver','duodenum','pancreas'],
    vascular: {
      arterial: 'Cystic artery (แขนง Right hepatic artery — อยู่ในสามเหลี่ยม Calot triangle!)',
      venous: 'Cystic veins → Portal vein / ตับโดยตรง',
      lymphatic: 'Cystic node (Lund node) → Hepatic lymph nodes',
      nerve: 'ฮอร์โมน Cholecystokinin (CCK) จากลำไส้เล็กกระตุ้นการบีบตัวและคลายหูรูด Oddi · ปวดร้าวสะบักขวา (Boas sign)',
      links: ['liver','duodenum','pancreas']
    },
    physiology: { summary: 'ดูดซึมน้ำและเกลือแร่ออกจากน้ำดีเพื่อให้เข้มข้น เมื่อไขมันเข้าสู่ Duodenum เซลล์ I-cells จะหลั่ง CCK สั่งถุงน้ำดีบีบตัวและคลาย Sphincter of Oddi ปล่อยเกลือน้ำดีช่วยแตกตัวไขมัน (Emulsification)', values: ['Calot triangle: Cystic duct + Common hepatic duct + ขอบล่างตับ (หา Cystic artery ตอนผ่าตัด)'], simId: null },
    clinical: {
      conditions: ['Cholelithiasis (นิ่วในถุงน้ำดี — ปวดจุกชายโครงขวาหลังมื้ออาหารมัน)', 'Acute cholecystitis (ไข้ + ปวด RUQ + Murphy sign บวก)', 'Ascending cholangitis (Charcot triad: ไข้ หนาวสั่น + ตาเหลือง + ปวด RUQ · Reynolds pentad เพิ่มช็อกและซึม)'],
      exam: 'Murphy sign: กดใต้ชายโครงขวาแล้วให้ผู้ป่วยหายใจเข้าลึก หากสะดุดหยุดหายใจเพราะเจ็บ = บวก',
      nl: 'NL Step 2–3: นิ่วอุดตันปลาย Ampulla of Vater ทำให้น้ำย่อยตับอ่อนคั่งจนเกิด Gallstone pancreatitis · การคัดกรองอันดับแรกคือกดอัลตราซาวด์ช่องท้องส่วนบน'
    },
    etymology: { roots: ['กรีก chole = น้ำดี + kystis = ถุง'], related: ['Cholecystectomy', 'Cholecystokinin (CCK)', 'Cholesterol'] }
  }),

  S({
    id: 'pancreas', fma: 'FMA:7198', system: 'digestive', region: 'abdomen', citizen: true,
    th: 'ตับอ่อน (Pancreas)', en: 'Pancreas', la: 'Pancreas',
    summary: 'อวัยวะสองหน้าที่ (Exocrine + Endocrine) ที่วางตัวขวางอยู่หลังกระเพาะอาหาร (Retroperitoneal ยกเว้นปลายหาง) ส่วนต่อมมีท่อ (98%) หลั่งเอนไซม์ย่อยคาร์โบไฮเดรต โปรตีน ไขมัน และไบคาร์บอเนต ส่วนต่อมไร้ท่อ (Islets of Langerhans) หลั่งอินซูลินและกลูคากอน',
    location: 'หลังกระเพาะอาหารระดับ L1–L2 หัวตับอ่อนโอบอยู่ในวงโค้งตัว C ของ Duodenum หางยื่นชิดขั้วม้าม',
    measurements: 'ยาว ~15 ซม. · ผลิตน้ำย่อยด่าง (pH ~8.0) ~1.5 ลิตร/วัน',
    substructures: ['Head & Uncinate process (SMA/SMV พาดหน้า!)', 'Neck (หลังคอคือจุดรวม Portal vein)', 'Body & Tail', 'Main pancreatic duct (Wirsung) & Accessory duct (Santorini)'],
    relations: ['duodenum','stomach','spleen','liver','gallbladder','pancreatic_islets','hepatic_portal_vein'],
    vascular: {
      arterial: 'Superior & Inferior pancreaticoduodenal arteries (เชื่อม Celiac กับ SMA) และ Splenic artery branches',
      venous: 'Splenic vein & SMV → Hepatic portal vein',
      lymphatic: 'Pancreaticosplenic & Celiac lymph nodes',
      nerve: 'Celiac plexus (ปวดตับอ่อนร้าวทะลุกลางหลัง) และ Vagus nerve',
      links: ['celiac_mesenteric_artery','hepatic_portal_vein','pancreatic_islets','duodenum']
    },
    physiology: { summary: 'Secretin กระตุ้นการหลั่ง HCO₃⁻ เพื่อสะเทินกรดจากกระเพาะ · CCK กระตุ้นหลั่งเอนไซม์ Amylase, Lipase และ Zymogens (Trypsinogen ถูก Enterokinase ที่ลำไส้ปลุกเป็น Trypsin ป้องกันไม่ให้ตับอ่อนย่อยตัวเอง!)', values: ['Lipase จำเพาะต่อ Acute pancreatitis มากกว่า Amylase', 'น้ำตาลอดอาหารปกติ: 70–99 mg/dL'], simId: 'endocrine' },
    clinical: {
      conditions: ['Acute pancreatitis (สาเหตุหลัก: นิ่วน้ำดีและแอลกอฮอล์ → ปวดลิ้นปี่ร้าวทะลุหลัง นั่งโน้มตัวดีขึ้น · Cullen sign รอบสะดือ / Grey Turner sign สีข้าง)', 'Pancreatic head cancer (ตาเหลืองไม่เจ็บ + คลำถุงน้ำดีโตไม่เจ็บ = Courvoisier sign)', 'Diabetes mellitus (เบาหวานชนิดที่ 1 และ 2)'],
      exam: 'ตรวจ Serum Lipase (≥3 เท่าของค่าปกติ) และ CT abdomen ในภาวะตับอ่อนอักเสบ',
      nl: 'NL Step 1–3: ก้อนมะเร็งที่หัวตับอ่อน (Head of pancreas) มักกด Common bile duct ทำให้ดีซ่านไม่เจ็บ (Painless jaundice) และ Courvoisier sign บวก'
    },
    etymology: { roots: ['กรีก pan = ทั้งหมด + kreas = เนื้อ ("เนื้อล้วนทั้งก้อน" ไม่มีกระดูกหรือเอ็นแข็ง)'], related: ['Pancreatitis', 'Pancreaticoduodenectomy (Whipple)'] },
    citizenInfo: {
      where: 'ซ่อนอยู่ลึกด้านหลังกระเพาะอาหาร วางตัวขวางจากกลางท้องไปทางซ้ายใกล้กับม้าม',
      role: 'ทำงานสำคัญ 2 อย่างพร้อมกัน: ผลิตน้ำย่อยสลายแป้ง ไขมัน โปรตีน และผลิตฮอร์โมน "อินซูลิน" ควบคุมระดับน้ำตาลในเลือดให้สมดุล',
      warnings: ['ปวดท้องลิ้นปี่รุนแรงร้าวทะลุกลางหลัง คลื่นไส้อาเจียนมาก', 'กระหายน้ำบ่อย ปัสสาวะบ่อยตอนกลางคืน น้ำหนักลดผิดปกติ (สัญญาณเบาหวาน)', 'ตัวเหลืองตาเหลืองโดยไม่ปวดท้อง หรืออุจจาระลอยมันมีกลิ่นเหม็นจัด'],
      care: 'หลีกเลี่ยงแอลกอฮอล์และบุหรี่ คุมระดับไตรกลีเซอไรด์และน้ำตาลในเลือด ลดอาหารหวานจัด/ไขมันสูง และรักษานิ่วในถุงน้ำดีหากมีอาการ'
    }
  }),

  S({
    id: 'duodenum', fma: 'FMA:7206', system: 'digestive', region: 'abdomen', core: false,
    th: 'ลำไส้เล็กส่วนต้น (ดูโอดีนัม)', en: 'Duodenum', la: 'Duodenum',
    summary: 'ลำไส้เล็กส่วนแรกความยาว 25 ซม. รูปตัว C โอบหัวตับอ่อน เป็นจุดบรรจบของอาหารจากกระเพาะ น้ำดีจากตับ และเอนไซม์จากตับอ่อน พร้อมต่อม Brunner glands หลั่งเมือกด่าง และเป็นตำแหน่งหลักของการดูดซึม "ธาตุเหล็ก"',
    location: 'ช่องท้องกลาง-บน ส่วนที่ 2–4 ยึดติดหลังเยื่อบุช่องท้อง (Secondarily retroperitoneal)',
    measurements: 'แบ่ง 4 ส่วน (D1–D4) ยึดจุดเปลี่ยนเป็น Jejunum ด้วย Ligament of Treitz (แบ่งเลือดออก GI บน vs ล่าง!)',
    substructures: ['D1 Superior (Duodenal bulb — ตำแหน่งแผลเปปติกบ่อยสุด)', 'D2 Descending (Major papilla / Ampulla of Vater)', 'D3 Horizontal (ลอดใต้ SMA!)', 'D4 Ascending & Ligament of Treitz'],
    relations: ['stomach','pancreas','gallbladder','small_intestine','celiac_mesenteric_artery'],
    vascular: {
      arterial: 'จุดเปลี่ยนเลือด Foregut (Celiac) → Midgut (SMA) ผ่าน Superior & Inferior pancreaticoduodenal arteries',
      venous: 'Pancreaticoduodenal veins → Portal vein & SMV',
      lymphatic: 'Pancreaticoduodenal & Superior mesenteric nodes',
      nerve: 'Celiac & Superior mesenteric plexuses',
      links: ['stomach','pancreas','small_intestine','celiac_mesenteric_artery']
    },
    physiology: { summary: 'สะเทินความเป็นกรดของอาหารจากกระเพาะ หลั่งฮอร์โมน Secretin & CCK และดูดซึมธาตุเหล็ก (Iron) และแคลเซียมเป็นหลัก', values: ['ตำแหน่งดูดซึมสารอาหารหลัก: Iron = Duodenum · Folate = Jejunum · B12 & Bile salts = Terminal ileum'], simId: null },
    clinical: {
      conditions: ['Duodenal ulcer (ปวดท้องตอนหิว ดีขึ้นหลังกินอาหาร พบบ่อยกว่าแผลกระเพาะและสัมพันธ์กับ H. pylori >90%)', 'SMA syndrome (ผอมลงเร็ว → มุม SMA แคบลงหนีบ D3 ทำให้อาเจียน)', 'Celiac disease (แพ้กลูเตนทำให้ Villi ใน Duodenum แบนราบและขาดเหล็ก)'],
      exam: 'จุดแบ่ง Upper vs Lower GI bleeding คือ Ligament of Treitz (Suspensory muscle of duodenum)',
      nl: 'NL Step 1–3: แผลผนังหน้า D1 มักทะลุเข้าช่องท้อง (Free air under diaphragm) · แผลผนังหลัง D1 มักทะลุโดน Gastroduodenal artery ทำให้เลือดออกรุนแรง'
    },
    etymology: { roots: ['ละติน duodeni = สิบสอง (ยาวประมาณความกว้าง 12 นิ้วมือ = ~25 ซม.)'], related: ['Gastroduodenal', 'Duodenal atresia ("Double bubble")'] }
  }),

  S({
    id: 'small_intestine', fma: 'FMA:7200', system: 'digestive', region: 'abdomen', citizen: true,
    th: 'ลำไส้เล็กส่วนกลางและปลาย (Jejunum & Ileum)', en: 'Small Intestine (Jejunum & Ileum)', la: 'Intestinum tenue',
    summary: 'โรงงานดูดซึมสารอาหารหลักของร่างกายยาว ~5–6 เมตร ขดทบอยู่ในกลางช่องท้อง ผนังมีรอยพับ Plicae circulares, Villi และ Microvilli (Brush border) ขยายพื้นที่ผิวดูดซึมได้มากกว่า 200–250 ตร.ม.',
    location: 'กลางและล่างของช่องท้อง แขวนกับผนังหลังด้วยแผ่นเยื่อ Mesentery',
    measurements: 'Jejunum (2/5 แรก ผนังหนา รอยพับถี่ ดูดซึมสารอาหารหลักและโฟเลต) · Ileum (3/5 หลัง มี Peyer patches ดูดซึมวิตามิน B12 และเกลือน้ำดี)',
    substructures: ['Jejunum (Plicae circulares หนาแน่น, Long vasa recta)', 'Ileum (Peyer patches ภูมิคุ้มกัน, Short vasa recta + หลาย arcades)', 'Ileocecal valve (กั้นไม่ให้แบคทีเรียลำไส้ใหญ่ย้อน)'],
    relations: ['duodenum','large_intestine','celiac_mesenteric_artery','hepatic_portal_vein','stomach'],
    vascular: {
      arterial: 'Jejunal & Ileal branches ของ Superior mesenteric artery (SMA)',
      venous: 'Superior mesenteric vein (SMV) → Hepatic portal vein',
      lymphatic: 'Lacteals (ดูดซึมไขมัน Chylomicrons!) → Cisterna chyli → Thoracic duct',
      nerve: 'Enteric nervous system (Auerbach คุมการบีบตัว · Meissner คุมการหลั่ง) + Vagus/Sympathetic',
      links: ['celiac_mesenteric_artery','hepatic_portal_vein','thoracic_duct']
    },
    physiology: { summary: 'ดูดซึมสารอาหารกว่า 90% และน้ำราว 7–8 ลิตร/วัน (ทั้งจากอาหารและน้ำย่อย) กลูโคส/กรดอะมิโนเข้า Portal vein ส่วนไขมันสายยาวเข้าหลอดน้ำเหลือง Lacteals', values: ['ความยาวลำไส้เล็กทั้งหมด: ~6 เมตร', 'ดูดซึมวิตามิน B12 และน้ำดี: Terminal ileum เท่านั้น'], simId: 'endocrine' },
    clinical: {
      conditions: ['Small bowel obstruction (พังผืดหลังผ่าตัด/ไส้เลื่อน → ปวดบิด อาเจียน ท้องอืด ไม่ผายลม)', 'Crohn disease (อักเสบทะลุทุกชั้นพบบ่อยสุดที่ Terminal ileum → ขาด B12 และนิ่วไตชนิด Oxalate)', 'Meckel diverticulum (กฎเลข 2: 2% ของประชากร, ห่าง Ileocecal valve 2 ฟุต, ยาว 2 นิ้ว)'],
      exam: 'ฟังเสียงลำไส้ (High-pitched tinkling bowel sounds ในลำไส้อุดตัน) และเอกซเรย์ท้องท่ายืนหา Air-fluid levels',
      nl: 'NL Step 1–3: การตัด Terminal ileum (เช่น ใน Crohn disease) ทำให้สูญเสียการดูดซึมทั้งวิตามิน B12 (Megaloblastic anemia) และเกลือน้ำดี (Fat malabsorption → นิ่วน้ำดีและนิ่วไต Oxalate)'
    },
    etymology: { roots: ['ละติน jejunus = ว่างเปล่า/อดอาหาร (มักพบว่างในศพ)', 'กรีก eilein = บิดม้วน (Ileum)'], related: ['Jejunostomy', 'Ileus'] },
    citizenInfo: {
      where: 'ขดตัวอยู่บริเวณรอบสะดือและกลางช่องท้อง ต่อลงมาจากกระเพาะอาหาร',
      role: 'เป็นจุดสำคัญที่สุดในการดูดซึมสารอาหาร วิตามิน แร่ธาตุ และน้ำเข้าสู่กระแสเลือด เพื่อนำไปเลี้ยงและซ่อมแซมเซลล์ทั่วร่างกาย',
      warnings: ['ปวดท้องบิดเป็นพัก ๆ ท้องอืดแน่น อาเจียนและไม่ผายลม', 'ท้องเสียเรื้อรัง ถ่ายเป็นมันลอย หรือน้ำหนักลดซีดโดยไม่ทราบสาเหตุ', 'ถ่ายอุจจาระมีเลือดปน'],
      care: 'กินอาหารสุกสะอาดหลากหลายครบ 5 หมู่ ดื่มน้ำเพียงพอ และไม่ใช้ยาปฏิชีวนะพร่ำเพรื่อเพื่อรักษาสมดุลจุลินทรีย์ในลำไส้'
    }
  }),

  S({
    id: 'large_intestine', fma: 'FMA:7201', system: 'digestive', region: 'abdomen',
    th: 'ลำไส้ใหญ่และไส้ติ่ง', en: 'Large Intestine (Colon, Cecum & Appendix)', la: 'Intestinum crassum',
    summary: 'กรอบลำไส้ขนาดใหญ่ยาว ~1.5 เมตรโอบล้อมลำไส้เล็ก มีเอกลักษณ์คือแถบกล้ามเนื้อ Taeniae coli, กระเปาะ Haustra และติ่งไขมัน มีหน้าที่ดูดซึมน้ำ-เกลือแร่กลับและเป็นบ้านของจุลินทรีย์ลำไส้นับล้านล้านตัวที่ช่วยสังเคราะห์วิตามิน K',
    location: 'เริ่มจากท้องน้อยขวา (Cecum & Appendix) ขึ้นขวา ขวางใต้กระเพาะ ลงซ้าย โค้งรูปตัว S (Sigmoid) ลงอุ้งเชิงกราน',
    measurements: 'ยาว ~1.5 เมตร · จุด McBurney (1/3 จาก ASIS ขวาไปสะดือ) คือตำแหน่งฐานไส้ติ่ง',
    substructures: ['Cecum & Vermiform appendix', 'Ascending colon (ขวา)', 'Transverse colon (ขวาง)', 'Descending colon (ซ้าย)', 'Sigmoid colon', 'Taeniae coli & Haustra'],
    relations: ['small_intestine','rectum_anus','liver','spleen','celiac_mesenteric_artery','hepatic_portal_vein'],
    vascular: {
      arterial: 'Cecum ถึง 2/3 แรกของ Transverse = SMA · 1/3 หลังถึง Sigmoid = IMA (เชื่อมด้วย Marginal artery of Drummond)',
      venous: 'SMV & IMV → Hepatic portal vein',
      lymphatic: 'Epicolic, Paracolic → Superior & Inferior mesenteric nodes',
      nerve: 'พาราซิมพาเทติก: 2/3 แรก = Vagus (CN X) · 1/3 หลัง = Pelvic splanchnic (S2–S4)',
      links: ['celiac_mesenteric_artery','hepatic_portal_vein','rectum_anus']
    },
    physiology: { summary: 'ดูดซึมน้ำและ Na⁺ ส่วนสุดท้ายเปลี่ยนกากอาหารเหลวเป็นอุจจาระ แบคทีเรียประจำถิ่นหมักใยอาหารสร้างกรดไขมันสายสั้น (Butyrate) บำรุงเซลล์เยื่อบุและสร้างวิตามิน K + Biotin', values: ['ปริมาณน้ำที่ลำไส้ใหญ่ดูดซึมกลับ: ~1.3–1.5 L/วัน (เหลือออกกับอุจจาระ ~150 mL)'], simId: null },
    clinical: {
      conditions: ['Acute appendicitis (เริ่มปวดตื้อรอบสะดือจาก Visceral T10 แล้วย้ายมากดเจ็บท้องน้อยขวาที่ McBurney point เมื่ออักเสบถึง Parietal peritoneum)', 'Colorectal cancer (ฝั่งขวามักซีดขาดเหล็กไม่มีอาการอุดตัน · ฝั่งซ้ายมักอุจจาระลำเล็กลง/อุดตัน)', 'Diverticulosis (พบบ่อยสุดที่ Sigmoid colon) & Ulcerative colitis'],
      exam: 'ตรวจ McBurney tenderness, Rovsing sign, Psoas sign, Obturator sign · คัดกรองมะเร็งลำไส้ใหญ่ด้วย Colonoscopy / FIT ตั้งแต่อายุ 45–50 ปี',
      nl: 'NL Step 1–3: การย้ายตำแหน่งปวดของไส้ติ่งอักเสบอธิบายด้วยระบบประสาท — ระยะแรกอักเสบชั้นในส่งผ่าน T10 visceral afferents (ปวดรอบสะดือ) ต่อมาอักเสบโดนเยื่อบุช่องท้อง Parietal peritoneum จึงเจ็บเฉพาะที่ RLQ'
    },
    etymology: { roots: ['กรีก kolon = ลำไส้ใหญ่', 'ละติน caecus = ตาบอด/ปลายตัน (Cecum)', 'appendix = ส่วนห้อยเสริม'], related: ['Colonoscopy', 'Appendectomy'] }
  }),

  S({
    id: 'rectum_anus', fma: 'FMA:14544', system: 'digestive', region: 'pelvis', core: false,
    th: 'ลำไส้ตรงและทวารหนัก', en: 'Rectum & Anal Canal', la: 'Rectum et Canalis analis',
    summary: 'ส่วนปลายสุดของทางเดินอาหารยาว ~15–16 ซม. ทำหน้าที่กักเก็บอุจจาระชั่วคราวและควบคุมการขับถ่ายด้วยหูรูด 2 ชั้น (หูรูดในอยู่นอกอำนาจจิตใจ · หูรูดนอกอยู่ใต้อำนาจจิตใจ) โดยมีเส้น Pectinate (Dentate) line เป็นจุดแบ่งสำคัญทางกายวิภาค',
    location: 'ด้านหลังอุ้งเชิงกราน หน้ากระดูกกระเบนเหน็บ หลังกระเพาะปัสสาวะ/ต่อมลูกหมาก (ชาย) หรือมดลูก/ช่องคลอด (หญิง)',
    measurements: 'Pectinate line แบ่งทั้งหลอดเลือด ประสาท น้ำเหลือง และเยื่อบุของทวารหนักบน-ล่างอย่างชัดเจน',
    substructures: ['Rectal ampulla', 'Pectinate (Dentate) line', 'Internal anal sphincter (กล้ามเนื้อเรียบ)', 'External anal sphincter (กล้ามเนื้อลาย — Pudendal n.)', 'Puborectalis sling'],
    relations: ['large_intestine','sacrum_coccyx','prostate','uterus','urinary_bladder'],
    vascular: {
      arterial: 'เหนือ Pectinate = Superior rectal a. (IMA) · ใต้ Pectinate = Middle/Inferior rectal aa. (Internal iliac)',
      venous: 'เหนือ = Portal system · ใต้ = Systemic IVC (จุดเชื่อม Portosystemic!)',
      lymphatic: 'เหนือ → Internal iliac nodes · ใต้ → Superficial inguinal nodes!',
      nerve: 'เหนือ = Visceral (ไม่เจ็บเวลาเป็นริดสีดวงใน!) · ใต้ = Somatic Pudendal nerve (เจ็บมากเวลาเป็นริดสีดวงนอกหรือแผลปริ!)',
      links: ['hepatic_portal_vein','large_intestine']
    },
    physiology: { summary: 'กล้ามเนื้อ Puborectalis ดึงไส้ตรงเป็นมุม ~90° เพื่อกลั้นอุจจาระ และคลายออกเป็นเส้นตรงเมื่อนั่งถ่าย (Rectoanal inhibitory reflex)', values: ['ความยาว Rectum ~12 ซม. + Anal canal ~4 ซม.'], simId: null },
    clinical: {
      conditions: ['Internal hemorrhoids (เหนือ Pectinate line: เลือดแดงสดแต่ไม่เจ็บ) vs External hemorrhoids (ใต้ Pectinate line: ปวดมาก!)', 'Anal fissure (แผลปริขอบทวารมักอยู่แนวกึ่งกลางด้านหลังเพราะเลือดเลี้ยงน้อย)', 'Rectal cancer & Digital Rectal Exam (DRE)'],
      exam: 'Digital Rectal Exam (DRE) ใช้คลำต่อมลูกหมาก (ชาย), ผนังไส้ตรง และประเมิน Anal sphincter tone ในผู้บาดเจ็บไขสันหลัง',
      nl: 'NL Step 1–3: กฎ Pectinate line — เหนือ: Endoderm, Columnar, Visceral (ไม่เจ็บ), Portal vein, Internal iliac nodes · ใต้: Ectoderm, Squamous, Pudendal n. (เจ็บมาก), Systemic vein, Superficial inguinal nodes'
    },
    etymology: { roots: ['ละติน intestinum rectum = ลำไส้ตรง'], related: ['Colorectal', 'Proctoscopy'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     10. URINARY SYSTEM (4)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'right_kidney', fma: 'FMA:15581', system: 'urinary', region: 'abdomen', citizen: true,
    th: 'ไตขวา (Right Kidney)', en: 'Right Kidney', la: 'Ren dexter',
    summary: 'อวัยวะรูปเมล็ดถั่วหลังเยื่อบุช่องท้อง (Retroperitoneal) บรรจุหน่วยไต (Nephrons) ~1 ล้านหน่วยต่อข้าง กรองพลาสมา ~180 ลิตร/วัน ดูดกลับ 99% เหลือเป็นปัสสาวะ ~1.5 ลิตร/วัน พร้อมสร้าง Erythropoietin (กระตุ้นเม็ดเลือดแดง), Renin (คุมความดัน) และกระตุ้นวิตามินดี',
    location: 'ช่องท้องหลังซีกขวา ระดับ T12–L3 (อยู่ต่ำกว่าไตซ้าย ~1–2 ซม. เพราะถูกตับกดลงมา)',
    measurements: 'ขนาด ~11 × 6 × 3 ซม. · น้ำหนัก ~130–150 กรัม · ขั้วไตเรียงหน้า→หลัง: Vein–Artery–Pelvis (VAP)',
    substructures: ['Renal cortex (Glomeruli & PCT/DCT)', 'Renal medulla & Pyramids (Loop of Henle & Collecting ducts)', 'Minor & Major calyces', 'Renal pelvis & Hilum (VAP)'],
    relations: ['left_kidney','renal_arteries','inferior_vena_cava','liver','adrenal_glands','ureters'],
    vascular: {
      arterial: 'Right renal artery (ลอดหลัง IVC) → Segmental → Afferent arteriole → Glomerulus → Efferent arteriole → Peritubular capillaries / Vasa recta',
      venous: 'Right renal vein (สั้น) → IVC โดยตรง',
      lymphatic: 'Para-aortic & Paracaval lymph nodes',
      nerve: 'Renal autonomic plexus (T10–L1 — ปวดนิ่วไตจึงร้าวจากเอวลงขาหนีบ!)',
      links: ['renal_arteries','inferior_vena_cava','ureters','adrenal_glands']
    },
    physiology: {
      summary: 'ทำงาน 3 ขั้น: กรองที่ Glomerulus (GFR ~125 mL/min), ดูดกลับสารมีประโยชน์ที่ PCT (กลูโคส 100%, กรดอะมิโน, Na⁺/H₂O 65%) และปรับเข้มข้นที่ Loop of Henle + Collecting duct ภายใต้การควบคุมของ Aldosterone และ ADH',
      values: ['GFR ปกติ: 90–125 mL/min/1.73m²', 'ปัสสาวะปกติ: 0.8–2.0 ลิตร/วัน (>0.5 mL/kg/hr)', 'Cr ปกติ: 0.6–1.2 mg/dL'],
      simId: 'renal'
    },
    clinical: {
      conditions: ['Chronic Kidney Disease (CKD — โลหิตจางจากขาด EPO, กระดูกพรุนจากขาด Active Vitamin D, คั่งของเสีย Uremia)', 'Acute pyelonephritis (ไข้สูง หนาวสั่น เคาะเจ็บสีข้าง CVA tenderness)', 'Nephrolithiasis (นิ่วไต) & Acute Kidney Injury (Pre-renal / Intrinsic / Post-renal)'],
      exam: 'เคาะ Costovertebral angle (CVA tenderness) ด้านหลังใต้ซี่โครงที่ 12 เพื่อตรวจกรวยไตอักเสบ',
      nl: 'NL Step 1–3: หน้าที่ 3 ฮอร์โมนของไต — Renin (JGA คุมความดัน), Erythropoietin (Peritubular interstitial cells สร้างเม็ดเลือดแดง), 1α-hydroxylase (เปลี่ยนวิตามิน D เป็นรูป Active Calcitriol)'
    },
    etymology: { roots: ['ละติน ren / กรีก nephros = ไต'], related: ['Nephrology', 'Nephron', 'Renal'] },
    citizenInfo: {
      where: 'มี 2 ข้างอยู่ด้านหลังบั้นเอวใต้ชายโครงทั้งซ้ายและขวา (ไตขวาจะอยู่ต่ำกว่าเล็กน้อยเพราะหลบให้ตับ)',
      role: 'ทำหน้าที่เป็นเครื่องกรองน้ำอัจฉริยะตลอด 24 ชั่วโมง ขับของเสียและเกลือส่วนเกินออกทางปัสสาวะ คุมความดันโลหิต สร้างฮอร์โมนกระตุ้นเม็ดเลือดแดง และช่วยให้กระดูกแข็งแรง',
      warnings: ['ปัสสาวะเป็นฟองมาก สีแดง/ล้างเนื้อ หรือปัสสาวะออกน้อยลงผิดปกติ', 'หนังตาบวมตอนเช้า ขาและข้อเท้าบวมกดบุ๋ม', 'ปวดบั้นเอวรุนแรงร้าวลงขาหนีบ หรือปวดหลังร่วมกับไข้สูงหนาวสั่น'],
      care: 'ดื่มน้ำสะอาดให้เพียงพอ ลดเค็ม (โซเดียม <2,000 มก./วัน) คุมเบาหวานและความดัน และหลีกเลี่ยงการใช้ยาแก้ปวดกลุ่ม NSAIDs หรือยาชุดติดต่อกันเป็นเวลานาน'
    }
  }),

  S({
    id: 'left_kidney', fma: 'FMA:15582', system: 'urinary', region: 'abdomen',
    th: 'ไตซ้าย (Left Kidney)', en: 'Left Kidney', la: 'Ren sinister',
    summary: 'ไตซีกซ้ายซึ่งอยู่สูงกว่าไตขวาเล็กน้อย (ระดับ T11–L2) มีหลอดเลือดดำไตยาวกว่าไตขวาและพาดหน้าเอออร์ตาใต้ SMA จึงเป็นไตที่นิยมนำมาผ่าตัดปลูกถ่าย (Transplant) มากกว่าเพราะหลอดเลือดดำยาวเย็บต่อง่าย',
    location: 'หลังเยื่อบุช่องท้องซีกซ้าย ระดับ T11–L2 ใต้ม้ามและหางตับอ่อน',
    measurements: 'Left renal vein ยาว ~7–8 ซม. (รับเลือดจาก Left adrenal และ Left gonadal vein ด้วย)',
    substructures: ['Renal cortex & Medulla', 'Left renal vein (ทอดระหว่าง SMA กับ Aorta)', 'Renal pelvis'],
    relations: ['right_kidney','renal_arteries','inferior_vena_cava','spleen','pancreas','adrenal_glands','ureters'],
    vascular: {
      arterial: 'Left renal artery (สั้นกว่าข้างขวา)',
      venous: 'Left renal vein (ลอดใต้มุม SMA — จุดเกิด Nutcracker syndrome!)',
      lymphatic: 'Para-aortic lymph nodes',
      nerve: 'Renal autonomic plexus (T10–L1)',
      links: ['renal_arteries','inferior_vena_cava','ureters']
    },
    physiology: { summary: 'กรองพลาสมาและปรับสมดุลกรด-ด่างของร่างกายด้วยการดูดกลับ HCO₃⁻ และขับ H⁺/NH₄⁺ ร่วมกับไตขวา (ไตข้างเดียวก็สามารถทำงานชดเชยให้ใช้ชีวิตได้ปกติ)', values: ['หน่วยไตสองข้างรวมกัน: ~2 ล้าน Nephrons'], simId: 'renal' },
    clinical: {
      conditions: ['Left-sided varicocele (เส้นเลือดขอดอัณฑะข้างซ้ายพบมากกว่าขวา เพราะ Left gonadal vein ตั้งฉากเข้า Left renal vein — หากพบใหม่ในชายสูงอายุ ต้องระวังมะเร็งไตซ้าย Renal cell carcinoma อุดหลอดเลือดดำ!)', 'Nutcracker syndrome (ปัสสาวะเป็นเลือดจาก SMA หนีบ Left renal vein)'],
      exam: 'คลำไต (Bimanual ballotment) และตรวจปัสสาวะหาเม็ดเลือดแดง/โปรตีน',
      nl: 'NL Step 1–2: ก้อนมะเร็งไตซ้าย (RCC) ที่ลุกลามเข้า Left renal vein สามารถอุดกั้นทางระบายของ Left testicular vein ทำให้เกิด Left varicocele ที่ไม่ยุบแม้เวลานอนราบ!'
    },
    etymology: { roots: ['ละติน ren sinister = ไตซ้าย'], related: ['Varicocele', 'Hydronephrosis'] }
  }),

  S({
    id: 'ureters', fma: 'FMA:9704', system: 'urinary', region: 'abdomen', core: false,
    th: 'ท่อไตทั้งสองข้าง (Ureters)', en: 'Ureters', la: 'Ureteres',
    summary: 'ท่อกล้ามเนื้อเรียบยาว ~25–30 ซม. บีบส่งปัสสาวะจากกรวยไตลงสู่กระเพาะปัสสาวะ มีจุดคอดตามธรรมชาติ 3 แห่งซึ่งเป็นตำแหน่งที่นิ่วไตมักไปติดค้าง',
    location: 'ทอดลงบนด้านหน้ากล้ามเนื้อ Psoas major ข้ามจุดแยก Common iliac vessels แล้วแทงเฉียงเข้าด้านหลังกระเพาะปัสสาวะ',
    measurements: '3 จุดคอดสำคัญที่นิ่วติด: (1) UPJ (กรวยไตต่อท่อไต), (2) Pelvic brim (ข้ามหลอดเลือด Iliac), (3) UVJ (ทางเข้ากระเพาะปัสสาวะ — แคบที่สุด!)',
    substructures: ['Ureteropelvic junction (UPJ)', 'Abdominal & Pelvic segments', 'Ureterovesical junction (UVJ — วาล์วกันปัสสาวะไหลย้อน)'],
    relations: ['right_kidney','left_kidney','urinary_bladder','iliac_femoral_artery','uterus'],
    vascular: {
      arterial: 'รับเลือดเป็นช่วง ๆ จาก Renal, Gonadal, Common iliac และ Vesical arteries',
      venous: 'ระบายตามแนวหลอดเลือดแดงคู่ขนาน',
      lymphatic: 'Para-aortic & Iliac lymph nodes',
      nerve: 'T11–L2 afferents ("Loin to groin" colicky pain)',
      links: ['right_kidney','left_kidney','urinary_bladder']
    },
    physiology: { summary: 'บีบตัวเป็นระลอก (Peristalsis ทุก 10–15 วินาที) ส่งปัสสาวะลงกระเพาะปัสสาวะ และจุดแทงเฉียงที่ผนังกระเพาะปัสสาวะทำหน้าที่เป็นวาล์วทางเดียวป้องกันปัสสาวะไหลย้อนขึ้นไต', values: ['ความยาวท่อไต: 25–30 ซม.', 'นิ่วขนาด <5 มม. มักหลุดออกเองได้'], simId: 'renal' },
    clinical: {
      conditions: ['Ureteric colic (ปวดบิดรุนแรงเป็นพัก ๆ จากบั้นเอวร้าวลงขาหนีบ/อัณฑะ กระสับกระส่ายนอนนิ่งไม่ได้)', 'Vesicoureteral reflux (VUR ในเด็ก → ติดเชื้อกรวยไตซ้ำ)', 'Iatrogenic ureteral injury ระหว่างผ่าตัดมดลูก ("Water under the bridge" — ท่อไตทอดใต้ Uterine artery!)'],
      exam: 'Non-contrast CT KUB เป็นมาตรฐานทองคำในการหานิ่วทางเดินปัสสาวะ',
      nl: 'NL Step 1–3: ท่องจำศัลยศาสตร์ — "Water under the bridge": ท่อไต (Water) ทอดลอด "ใต้" หลอดเลือดแดงมดลูก Uterine artery (หญิง) และ Vas deferens (ชาย)'
    },
    etymology: { roots: ['กรีก oureter = ท่อลำเลียงปัสสาวะ (ouron = ปัสสาวะ)'], related: ['Ureteroscopy', 'Hydroureter'] }
  }),

  S({
    id: 'urinary_bladder', fma: 'FMA:15900', system: 'urinary', region: 'pelvis', citizen: true,
    th: 'กระเพาะปัสสาวะและท่อปัสสาวะ', en: 'Urinary Bladder & Urethra', la: 'Vesica urinaria et Urethra',
    summary: 'ถุงกล้ามเนื้อเรียบ (Detrusor muscle) บุด้วยเยื่อบุพิเศษ Urothelium ที่ยืดขยายได้มาก ทำหน้าที่กักเก็บปัสสาวะ (300–500 มล.) และบีบขับออกเมื่อเหมาะสมผ่านท่อปัสสาวะ',
    location: 'ด้านหน้าอุ้งเชิงกรานหลังกระดูกหัวหน่าว (Pubic symphysis) เมื่อเต็มจะยืดพ้นหัวหน่าวขึ้นมาในช่องท้องล่าง',
    measurements: 'ความจุปกติ ~400–500 มล. (เริ่มรู้สึกปวดที่ ~150–250 มล.) · ท่อปัสสาวะหญิง ~4 ซม. / ชาย ~20 ซม.',
    substructures: ['Dome & Body (Detrusor muscle)', 'Trigone (สามเหลี่ยมเรียบด้านหลังรับท่อไต 2 ข้าง)', 'Internal urethral sphincter (Sympathetic)', 'External urethral sphincter (Somatic — Pudendal n.)'],
    relations: ['ureters','pelvic_girdle','prostate','uterus','rectum_anus'],
    vascular: {
      arterial: 'Superior & Inferior vesical arteries (แขนง Internal iliac artery)',
      venous: 'Vesical venous plexus → Internal iliac vein',
      lymphatic: 'External & Internal iliac lymph nodes',
      nerve: 'กักเก็บ = Sympathetic (T11–L2: β3 คลาย Detrusor, α1 ปิดหูรูดใน) · ขับถ่าย = Parasympathetic (S2–S4: M3 บีบ Detrusor) + หูรูดนอก Pudendal (S2–S4)',
      links: ['ureters','prostate','uterus']
    },
    physiology: { summary: 'ขณะกักเก็บ ระบบ Sympathetic คลายผนังและรัดหูรูด เมื่อน้ำปัสสาวะถึงจุดกระตุ้น สัญญาณจะรายงานไปยัง Pontine micturition center แล้วระบบ Parasympathetic (M3) สั่งกล้ามเนื้อ Detrusor บีบตัวพร้อมคลายหูรูดทั้งสองชั้น', values: ['ปัสสาวะค้างหลังถ่ายปกติ (PVR): <50 mL'], simId: 'renal' },
    clinical: {
      conditions: ['Urinary Tract Infection / Cystitis (พบบ่อยในเพศหญิงเพราะท่อปัสสาวะสั้นเพียง ~4 ซม. ใกล้ทวารหนัก)', 'Urinary retention จากต่อมลูกหมากโต (BPH) → คลำได้ก้อนโป่งเคาะทึบเหนือหัวหน่าว', 'Bladder cancer (Urothelial carcinoma — ปัสสาวะเป็นเลือดไม่เจ็บในผู้สูบบุหรี่)'],
      exam: 'เคาะเหนือหัวหน่าวและตรวจ Bladder scan ประเมินปริมาณปัสสาวะค้าง',
      nl: 'NL Step 1–3: การเลือกยาตามตัวรับกระเพาะปัสสาวะ — Overactive bladder ใช้ Antimuscarinic (M3 blocker) หรือ β3-agonist (Mirabegron) · BPH ใช้ α1-blocker (Tamsulosin) คลายหูรูดในและต่อมลูกหมาก'
    },
    etymology: { roots: ['ละติน vesica = ถุง/กระเพาะ', 'กรีก ourethra = ท่อปัสสาวะ'], related: ['Cystoscopy', 'Intravesical'] },
    citizenInfo: {
      where: 'อยู่ด้านหน้าสุดของท้องน้อย บริเวณหลังกระดูกหัวหน่าว',
      role: 'ทำหน้าที่คล้ายถังเก็บน้ำที่ยืดหยุ่นได้ คอยกักเก็บปัสสาวะที่ส่งลงมาจากไตและขับถ่ายออกเมื่อถึงเวลาเหมาะสม',
      warnings: ['แสบขัดเวลาปัสสาวะ ปัสสาวะกะปริดกะปรอย หรือปัสสาวะบ่อยผิดปกติ', 'ปัสสาวะเป็นเลือดหรือขุ่นมีกลิ่นแรง', 'ปวดท้องน้อยหน่วง ๆ หรือเบ่งปัสสาวะไม่ออก'],
      care: 'ไม่กลั้นปัสสาวะเป็นเวลานาน ดื่มน้ำให้เพียงพอ ทำความสะอาดหลังขับถ่ายจากด้านหน้าไปด้านหลัง และมาตรวจหากปัสสาวะเป็นเลือดแม้ไม่เจ็บ'
    }
  }),

  /* ═══════════════════════════════════════════════════════════════
     11. LYMPHATIC & IMMUNE SYSTEM (4)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'spleen', fma: 'FMA:7196', system: 'lymphatic', region: 'abdomen', citizen: true,
    th: 'ม้าม (Spleen)', en: 'Spleen', la: 'Splen / Lien',
    summary: 'อวัยวะน้ำเหลืองขนาดใหญ่ที่สุดในร่างกาย (~150 กรัม) ทำหน้าที่ทั้งเป็น "สุสานกำจัดเม็ดเลือดแดงแก่/ผิดปกติ" (Red pulp) และ "ฐานทัพภูมิคุ้มกันด่านหน้า" กรองแบคทีเรียมีแคปซูลในเลือด (White pulp)',
    location: 'ช่องท้องส่วนบนซ้าย (LUQ) ซ่อนหลังกระเพาะอาหาร ใต้ซี่โครงคู่ที่ 9–11 ด้านซ้าย (ปกติคลำไม่พบ!)',
    measurements: 'กฎเลขคี่ 1–3–5–7–9–11: หนา 1 นิ้ว × กว้าง 3 นิ้ว × ยาว 5 นิ้ว · หนัก ~7 ออนซ์ · อยู่ที่ซี่โครง 9–11',
    substructures: ['White pulp (T-cell PALS & B-cell follicles)', 'Red pulp (Splenic cords & Sinusoids กรองเม็ดเลือด)', 'Marginal zone (ดักจับแบคทีเรียมีแคปซูล)', 'Splenic hilum (ชิดหางตับอ่อน)'],
    relations: ['stomach','pancreas','left_kidney','rib_cage','hepatic_portal_vein','celiac_mesenteric_artery'],
    vascular: {
      arterial: 'Splenic artery (หลอดเลือดคดเคี้ยวจาก Celiac trunk)',
      venous: 'Splenic vein → รวมกับ SMV เป็น Hepatic portal vein',
      lymphatic: 'Splenic hilar → Celiac lymph nodes',
      nerve: 'Celiac plexus',
      links: ['celiac_mesenteric_artery','hepatic_portal_vein','stomach']
    },
    physiology: { summary: 'เซลล์ Macrophages ใน Red pulp กำจัดเม็ดเลือดแดงอายุครบ ~120 วันและดึงธาตุเหล็กกลับมาใช้ใหม่ พร้อมเก็บสำรองเกล็ดเลือดไว้ราว 1/3 ของร่างกาย ส่วน White pulp สร้างแอนติบอดี IgM และ Opsonins ต่อเชื้อแบคทีเรียในกระแสเลือด', values: ['เก็บสำรองเกล็ดเลือด: ~30% ของทั้งร่างกาย', 'ม้ามต้องโต >2–3 เท่าจึงคลำพ้นชายโครงซ้าย'], simId: null },
    clinical: {
      conditions: ['Splenic rupture (อวัยวะในท้องที่แตกบ่อยสุดจากอุบัติเหตุกระแทกท้อง/ซี่โครงซ้าย 9–11 หัก → ปวดร้าวไหล่ซ้าย Kehr sign)', 'Post-splenectomy sepsis (เสี่ยงติดเชื้อ Encapsulated bacteria: S. pneumoniae, H. influenzae, N. meningitidis → ต้องฉีดวัคซีน! · พบ Howell-Jolly bodies ในสเมียร์เลือด)', 'Splenomegaly ในโรคธาลัสซีเมีย ตับแข็ง มาลาเรีย และมะเร็งเม็ดเลือดขาว'],
      exam: 'เคาะ Traube space และคลำม้ามจากท้องน้อยขวาเฉียงขึ้นชายโครงซ้าย (ม้ามโตจะเคลื่อนลง-เข้าด้านในเวลาหายใจเข้าและมีรอยบาก Splenic notch)',
      nl: 'NL Step 1–3: ผู้ป่วยที่ถูกตัดม้ามหรือไม่มีม้าม (เช่น Sickle cell autosplenectomy) จะพบ Howell-Jolly bodies ในเม็ดเลือดแดงและต้องได้รับวัคซีนป้องกันเชื้อมีแคปซูล "SHiN" (Pneumococcus, Hib, Meningococcus)'
    },
    etymology: { roots: ['กรีก splen = ม้าม (โบราณเชื่อว่าเป็นแหล่งอารมณ์หม่นหมอง/ฉุนเฉียว)'], related: ['Splenomegaly', 'Splenectomy'] },
    citizenInfo: {
      where: 'อยู่ใต้ชายโครงด้านซ้ายข้างหลังกระเพาะอาหาร มีซี่โครงซี่ที่ 9–11 คอยคุ้มกัน',
      role: 'ทำหน้าที่กรองเลือด กำจัดเม็ดเลือดแดงที่หมดอายุแล้ว และเป็นศูนย์ฝึกทหารภูมิคุ้มกันคอยดักจับเชื้อโรคที่หลุดเข้ามาในกระแสเลือด',
      warnings: ['ปวดจุกแน่นใต้ชายโครงซ้าย หรืออิ่มเร็วผิดปกติ (อาจเกิดจากม้ามโตเบียดกระเพาะ)', 'หลังอุบัติเหตุกระแทกท้องซ้ายแล้วหน้ามืด ใจสั่น ปวดร้าวไปหัวไหล่ซ้าย (เสี่ยงม้ามแตกฉุกเฉิน)'],
      care: 'ผู้ที่เคยผ่าตัดตัดม้ามจำเป็นต้องฉีดวัคซีนป้องกันเชื้อแบคทีเรียตามแพทย์แนะนำ และรีบพบแพทย์ทันทีเมื่อมีไข้สูง'
    }
  }),

  S({
    id: 'thymus', fma: 'FMA:9607', system: 'lymphatic', region: 'thorax', core: false,
    th: 'ต่อมไทมัส (Thymus)', en: 'Thymus Gland', la: 'Thymus',
    summary: 'อวัยวะน้ำเหลืองปฐมภูมิสองกลีบด้านหน้าช่องอก เป็น "โรงเรียนฝึกคัดกรองเม็ดเลือดขาว T-lymphocytes" ให้รู้จักเชื้อโรคแต่ไม่ทำร้ายเซลล์ร่างกายตัวเอง ขนาดใหญ่สุดในวัยเด็กแล้วค่อย ๆ ฝ่อเป็นไขมันเมื่อโตเป็นผู้ใหญ่',
    location: 'ช่องอกส่วนหน้า-บน (Anterior & Superior mediastinum) หลังกระดูกสันอก หน้าหลอดเลือดใหญ่และเยื่อหุ้มหัวใจ',
    measurements: 'เจริญจาก Pharyngeal pouch ที่ 3 · หนัก ~35–40 กรัมช่วงวัยรุ่นแล้วค่อย ๆ หดตัว (Involution)',
    substructures: ['Cortex (Positive selection: คัดเซลล์ที่จับ MHC ตนเองได้)', 'Medulla & Hassall corpuscles (Negative selection: ทำลายเซลล์ที่ทำร้ายตนเอง — Autoimmune tolerance!)'],
    relations: ['sternum','aortic_arch','superior_vena_cava','pericardium'],
    vascular: {
      arterial: 'Internal thoracic และ Inferior thyroid arteries',
      venous: 'Thymic veins → Left brachiocephalic vein',
      lymphatic: 'Parasternal & Tracheobronchial lymph nodes',
      nerve: 'Vagus & Sympathetic fibers',
      links: ['superior_vena_cava','aortic_arch']
    },
    physiology: { summary: 'เซลล์ต้นกำเนิดเม็ดเลือดจากไขกระดูกเดินทางมาฝึกที่ไทมัสผ่านด่าน Positive selection (Cortex) และ Negative selection (Medulla ผ่านยีน AIRE) โดยกว่า 95% ของเซลล์ที่ไม่ผ่านเกณฑ์จะถูกทำลายเพื่อป้องกันโรคแพ้ภูมิตัวเอง', values: ['อัตราเซลล์ T ที่ผ่านการคัดกรองออกสู่กระแสเลือด: <5%'], simId: null },
    clinical: {
      conditions: ['Thymoma (ก้อนเนื้องอกใน Anterior mediastinum — 4Ts: Thymoma, Teratoma, Thyroid, Terrible lymphoma — สัมพันธ์กับโรคกล้ามเนื้ออ่อนแรง Myasthenia gravis!)', 'DiGeorge syndrome (22q11.2 deletion: ไม่มีไทมัส → ขาด T-cell + ไม่มีพาราไทรอยด์ → แคลเซียมต่ำชัก)'],
      exam: 'ในผู้ป่วย Myasthenia gravis ต้องส่ง CT chest เพื่อตรวจหา Thymoma หรือ Thymic hyperplasia เสมอ',
      nl: 'NL Step 1–2: ต่อมไทมัสและต่อมพาราไทรอยด์คู่ล่างเจริญมาจาก 3rd pharyngeal pouch ร่วมกัน ความผิดปกติใน DiGeorge syndrome จึงกระทบทั้ง T-cell immunity และแคลเซียมในเลือดพร้อมกัน'
    },
    etymology: { roots: ['กรีก thymos = ต้นไทม์ (ลักษณะเป็นกลีบเล็กคล้ายช่อดอกไทม์) / จิตวิญญาณ'], related: ['T-lymphocyte (T มาจาก Thymus)', 'Thymectomy'] }
  }),

  S({
    id: 'lymph_nodes', fma: 'FMA:5034', system: 'lymphatic', region: 'neck', core: false,
    th: 'ต่อมน้ำเหลืองกลุ่มหลัก (คอ · รักแร้ · ขาหนีบ)', en: 'Regional Lymph Nodes (Cervical, Axillary & Inguinal)', la: 'Nodi lymphoidei',
    summary: 'สถานีกรองภูมิคุ้มกันรูปเมล็ดถั่วกว่า 500–600 ต่อมทั่วร่างกาย กระจุกหนาแน่นที่ลำคอ รักแร้ ช่องอก ช่องท้อง และขาหนีบ ทำหน้าที่ดักจับแอนติเจน เชื้อโรค และเซลล์แปลกปลอมเพื่อปลุกการตอบสนองของเม็ดเลือดขาว B และ T cells',
    location: 'เรียงตามแนวหลอดเลือดหลักในลำคอ (Cervical), รักแร้ (Axillary), ขั้วปอด, ช่องท้อง และขาหนีบ (Inguinal)',
    measurements: 'ขนาดปกติ <1 ซม. (ขาหนีบ <1.5 ซม.) นุ่ม ขยับได้ ไม่กดเจ็บ',
    substructures: ['Follicles / Cortex (B cells)', 'Paracortex (T cells & High endothelial venules)', 'Medullary cords & sinuses (Plasma cells & Macrophages)'],
    relations: ['jugular_veins','thoracic_duct','spleen','mammary_glands'],
    vascular: {
      arterial: 'หลอดเลือดฝอยเข้าทางขั้วต่อม (Hilum)',
      venous: 'High endothelial venules (HEV) เป็นประตูให้เม็ดเลือดขาวจากเลือดมุดเข้าต่อมน้ำเหลือง',
      lymphatic: 'ท่อน้ำเหลืองขาเข้าหลายท่อ (Afferent) → กรองผ่านไซนัส → ท่อขาออกเดียว (Efferent)',
      nerve: 'แคปซูลยืดตึงทำให้กดเจ็บเวลาติดเชื้อเฉียบพลัน',
      links: ['thoracic_duct','jugular_veins','spleen']
    },
    physiology: { summary: 'เซลล์ Dendritic นำชิ้นส่วนเชื้อโรคจากเนื้อเยื่อมารายงานต่อ T และ B cells ในต่อมน้ำเหลือง กระตุ้นการแบ่งตัวและสร้างแอนติบอดีจำเพาะ (จึงทำให้ต่อมโตเวลาติดเชื้อ)', values: ['ต่อมน้ำเหลืองทั่วร่างกาย: ~600 ต่อม'], simId: null },
    clinical: {
      conditions: ['Reactive lymphadenopathy (โตนุ่ม กดเจ็บ ขยับได้ — จากการติดเชื้อ)', 'Malignant metastasis / Lymphoma (โตแข็ง ไม่เจ็บ ยึดติดเนื้อเยื่อรอบข้าง)', 'Virchow node (Left supraclavicular โตจากมะเร็งท้อง) · Sentinel lymph node biopsy ในมะเร็งเต้านม'],
      exam: 'คลำต่อมน้ำเหลืองตามลำดับ: คอ (Submental → Cervical → Supraclavicular), รักแร้ และขาหนีบ ประเมินขนาด ความแข็ง การเจ็บ และการเคลื่อนไหว',
      nl: 'NL Step 1–3: เขตระบายน้ำเหลืองที่ออกสอบบ่อย — อัณฑะ/รังไข่ → Para-aortic nodes (ไม่ใช่ Inguinal!) · ถุงอัณฑะ/ผิวหนังขาหนีบ/ทวารล่าง → Superficial inguinal nodes · เต้านมส่วนนอก → Axillary nodes'
    },
    etymology: { roots: ['ละติน lympha = น้ำใสบริสุทธิ์ + nodus = ปม'], related: ['Lymphadenopathy', 'Lymphoma', 'Lymphedema'] }
  }),

  S({
    id: 'thoracic_duct', fma: 'FMA:5031', system: 'lymphatic', region: 'thorax', core: false,
    th: 'ท่อน้ำเหลืองใหญ่ช่องอก (Thoracic Duct)', en: 'Thoracic Duct & Cisterna Chyli', la: 'Ductus thoracicus',
    summary: 'ท่อน้ำเหลืองที่ใหญ่ที่สุดในร่างกาย ยาว ~40 ซม. รวบรวมน้ำเหลืองและไขมันที่ดูดซึมจากลำไส้ (Chyle) จาก 3 ใน 4 ของร่างกายทั้งหมด (ขาทั้งสอง ท้อง อกซ้าย แขนซ้าย หัวซีกซ้าย) ขึ้นไปเทกลับเข้ากระแสเลือดที่มุมหลอดเลือดดำคอซ้าย',
    location: 'เริ่มจากถุง Cisterna chyli (L1–L2) ผ่านช่องเอออร์ตากะบังลม (T12) ขึ้นหน้ากระดูกสันหลังแล้วเฉียงซ้ายที่ T5 เทเข้าจุดบรรจบ Left IJV–Subclavian vein',
    measurements: 'ระบายน้ำเหลืองกลับเข้ากระแสเลือดราว 2–4 ลิตร/วัน',
    substructures: ['Cisterna chyli (L1–L2)', 'Thoracic duct (ข้ามขวา→ซ้ายที่ระดับ T5)', 'Right lymphatic duct (ระบายเฉพาะแขนขวา อกขวา หัวซีกขวา)'],
    relations: ['thoracic_abdominal_aorta','esophagus','superior_vena_cava','jugular_veins','small_intestine'],
    vascular: {
      arterial: 'ทอดขึ้นด้านหลังหลอดอาหารระหว่าง Aorta (ซ้าย) กับ Azygos vein (ขวา)',
      venous: 'เปิดเข้า Left venous angle (รอยต่อ Left internal jugular + Left subclavian vein)',
      lymphatic: 'รับ Chyle จากลำไส้และน้ำเหลือง ~75% ของร่างกาย',
      nerve: 'มีกล้ามเนื้อเรียบและลิ้นกันไหลย้อนช่วยดันน้ำเหลืองขึ้นด้านบน',
      links: ['superior_vena_cava','jugular_veins','small_intestine']
    },
    physiology: { summary: 'คืนโปรตีนและของเหลวที่รั่วจากหลอดเลือดฝอยกลับสู่กระแสเลือดเพื่อป้องกันอาการบวม และลำเลียงไขมัน Chylomicrons จากลำไส้เข้าสู่ระบบไหลเวียนโดยข้ามตับ', values: ['ปริมาณน้ำเหลืองคืนสู่เลือด: ~2–4 ลิตร/วัน'], simId: null },
    clinical: {
      conditions: ['Chylothorax (ท่อน้ำเหลืองฉีกจากการผ่าตัดทรวงอก/บาดเจ็บหรือมะเร็งต่อมน้ำเหลือง → น้ำในช่องเยื่อหุ้มปอดสีขาวขุ่นคล้ายน้ำนม มี Triglyceride >110 mg/dL)', 'Virchow node (มะเร็งช่องท้องลามตาม Thoracic duct ขึ้นมาโตเหนือไหปลาร้าซ้าย)'],
      exam: 'เจาะน้ำช่องเยื่อหุ้มปอดพบสีขุ่นนมไม่ตกตะกอนและค่า Triglycerides สูง >110 mg/dL ยืนยัน Chylothorax',
      nl: 'NL Step 1–2: การฉีกขาด Thoracic duct ต่ำกว่าระดับ T5 ทำให้เกิด Chylothorax ข้างขวา · สูงกว่า T5 ทำให้เกิดข้างซ้าย (เพราะท่อข้ามจากขวาไปซ้ายที่ระดับ T5!)'
    },
    etymology: { roots: ['กรีก chylos = น้ำคั้น/น้ำนมไขมัน + ละติน cisterna = บ่อพักน้ำ'], related: ['Chylomicron', 'Chylothorax'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     12. ENDOCRINE SYSTEM (4)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'pituitary_pineal', fma: 'FMA:13889', system: 'endocrine', region: 'head',
    th: 'ต่อมใต้สมองและต่อมไพเนียล', en: 'Pituitary (Hypophysis) & Pineal Glands', la: 'Hypophysis et Glandula pinealis',
    summary: 'ต่อมใต้สมองขนาดเท่าเมล็ดถั่วคือ "วาทยกรเอกของระบบต่อมไร้ท่อ" (Master gland) หลั่งฮอร์โมนควบคุมต่อมไทรอยด์ ต่อมหมวกไต การเจริญเติบโต การสร้างน้ำนม และระบบสืบพันธุ์ ส่วนต่อมไพเนียลหลั่งเมลาโทนินควบคุมวงจรการหลับ-ตื่น',
    location: 'ต่อมใต้สมองนั่งอยู่ในแอ่งกระดูก Sella turcica ของ Sphenoid bone ใต้ Optic chiasm พอดี · ต่อมไพเนียลอยู่ด้านหลัง Third ventricle',
    measurements: 'ขนาด ~1 ซม. หนักเพียง 0.5 กรัม แต่ควบคุมระบบฮอร์โมนแทบทั้งร่างกาย',
    substructures: ['Anterior pituitary / Adenohypophysis (FLAT PEG: FSH, LH, ACTH, TSH, Prolactin, Endorphins, GH)', 'Posterior pituitary / Neurohypophysis (หลั่ง ADH & Oxytocin ที่สร้างจาก Hypothalamus)', 'Pineal gland (Melatonin)'],
    relations: ['limbic_diencephalon','eye_optic','circle_of_willis','thyroid_parathyroid','adrenal_glands'],
    vascular: {
      arterial: 'Superior & Inferior hypophyseal arteries (จาก ICA) ก่อ Hypophyseal portal system ส่งสัญญาณจาก Hypothalamus ลง Anterior pituitary',
      venous: 'Cavernous sinus ขนาบข้างทั้งสองฝั่ง (มี CN III, IV, V1, V2, VI และ ICA ลอดผ่าน!)',
      lymphatic: 'ระบบหลอดเลือดดำฐานสมอง',
      nerve: 'Hypothalamohypophyseal tract นำ ADH & Oxytocin จาก Supraoptic/Paraventricular nuclei ลงสู่ Posterior pituitary',
      links: ['limbic_diencephalon','eye_optic','thyroid_parathyroid','adrenal_glands']
    },
    physiology: { summary: 'ทำงานด้วยกลไก Negative feedback ร่วมกับ Hypothalamus และอวัยวะเป้าหมาย เพื่อรักษาสมดุลเมแทบอลิซึม ความเครียด น้ำในร่างกาย และการสืบพันธุ์ (Dopamine ยับยั้ง Prolactin ตลอดเวลา)', values: ['Anterior hormones = "FLAT PEG"', 'Posterior hormones = ADH (Vasopressin) + Oxytocin'], simId: 'endocrine' },
    clinical: {
      conditions: ['Pituitary adenoma (Prolactinoma พบบ่อยสุด → น้ำนมไหล ประจำเดือนขาด + กด Optic chiasm เกิด Bitemporal hemianopia)', 'Acromegaly (GH เกินในผู้ใหญ่) & Cushing disease (ACTH เกิน)', 'Central Diabetes Insipidus (ขาด ADH → ปัสสาวะจืดวันละหลายลิตร) & Sheehan syndrome (ตกเลือดหลังคลอด → ต่อมใต้สมองตาย)'],
      exam: 'ตรวจลานสายตา (Visual field) และ MRI Sella turcica เมื่อสงสัยก้อนที่ต่อมใต้สมอง',
      nl: 'NL Step 1–3: Prolactin เป็นฮอร์โมนตัวเดียวของ Anterior pituitary ที่ถูก Hypothalamus "ยับยั้ง" ตลอดเวลาด้วย Dopamine ดังนั้นก้อนกดก้านต่อมหรือยาต้านโดพามีน (Antipsychotics) จะทำให้ Prolactin สูงขึ้น!'
    },
    etymology: { roots: ['กรีก hypo- = ใต้ + physis = การงอก (Hypophysis)', 'ละติน pinea = ลูกสน (Pineal)'], related: ['Hypopituitarism', 'Melatonin'] }
  }),

  S({
    id: 'thyroid_parathyroid', fma: 'FMA:9603', system: 'endocrine', region: 'neck',
    th: 'ต่อมไทรอยด์และพาราไทรอยด์', en: 'Thyroid & Parathyroid Glands', la: 'Glandula thyroidea et parathyroideae',
    summary: 'ต่อมรูปผีเสื้อด้านหน้าลำคอ หลั่งฮอร์โมน T3/T4 ควบคุมอัตราเผาผลาญพลังงาน อุณหภูมิ และการเต้นหัวใจทุกเซลล์ ด้านหลังต่อมมีต่อมพาราไทรอยด์ 4 เม็ดเล็ก ๆ ที่ควบคุมระดับแคลเซียมในเลือดอย่างแม่นยำ',
    location: 'ลำคอด้านหน้ากอดรอบวงแหวนหลอดลมที่ 2–4 ใต้กระดูกอ่อนไทรอยด์ เคลื่อนขึ้นลงตามการกลืน!',
    measurements: 'ต่อมไทรอยด์หนัก ~20–25 กรัม · ต่อมพาราไทรอยด์ 4 เม็ด ขนาดเท่าเม็ดข้าวสาร',
    substructures: ['Right & Left thyroid lobes + Isthmus', 'Thyroid follicles (สร้าง T4/T3) & Parafollicular C-cells (สร้าง Calcitonin)', '4 Parathyroid glands (สร้าง PTH เพิ่มแคลเซียม-ลดฟอสเฟต)'],
    relations: ['larynx','trachea','carotid_arteries','vagus_nerve','pituitary_pineal'],
    vascular: {
      arterial: 'Superior thyroid artery (จาก ECA) และ Inferior thyroid artery (จาก Thyrocervical trunk — ทอดใกล้ Recurrent laryngeal nerve!)',
      venous: 'Superior, Middle (เทเข้า IJV) และ Inferior thyroid veins',
      lymphatic: 'Prelaryngeal, Pretracheal & Deep cervical lymph nodes',
      nerve: 'Recurrent laryngeal nerves ทอดในร่อง Tracheoesophageal groove ด้านหลังต่อมไทรอยด์พอดี',
      links: ['carotid_arteries','larynx','trachea','vagus_nerve']
    },
    physiology: { summary: 'ดึงไอโอดีนเข้าสู่เซลล์สร้าง T4 (90%, อายุยาว) และ T3 (ออกฤทธิ์แรงกว่า 4 เท่า) เร่งการเผาผลาญพื้นฐาน (BMR) และเพิ่มตัวรับ β1 ที่หัวใจ ส่วน PTH สลายกระดูก เพิ่มดูดแคลเซียมที่ไต และกระตุ้นวิตามิน D เพื่อรักษาแคลเซียมเลือดที่ 8.5–10.5 mg/dL', values: ['TSH ปกติ: 0.4–4.0 mIU/L', 'Serum Calcium ปกติ: 8.5–10.5 mg/dL'], simId: 'endocrine' },
    clinical: {
      conditions: ['Hyperthyroidism / Graves disease (ใจสั่น ขี้ร้อน น้ำหนักลด มือสั่น ตาโปน)', 'Hypothyroidism / Hashimoto thyroiditis (อ่อนเพลีย ขี้หนาว น้ำหนักขึ้น ผิวแห้ง ชีพจรช้า)', 'ภาวะแทรกซ้อนหลังผ่าตัดไทรอยด์: เสียงแหบ (RLN injury) และชักเกร็งมือจีบ (Hypocalcemia — Chvostek & Trousseau signs จากบาดเจ็บพาราไทรอยด์)'],
      exam: 'ตรวจคลำต่อมไทรอยด์จากด้านหลังพร้อมให้ผู้ป่วยกลืนน้ำลาย (ก้อนไทรอยด์จะขยับขึ้นลงตามการกลืน)',
      nl: 'NL Step 1–3: การผูกหลอดเลือดขณะผ่าตัดไทรอยด์ต้องระวังคู่เส้นประสาท — Superior thyroid a. คู่ External branch of SLN ("เสียงสูงไม่ได้") · Inferior thyroid a. คู่ Recurrent laryngeal n. ("เสียงแหบ")'
    },
    etymology: { roots: ['กรีก thyreos = โล่ทรงยาว + eidos = รูปทรง'], related: ['Thyrotoxicosis', 'Hyperparathyroidism'] }
  }),

  S({
    id: 'adrenal_glands', fma: 'FMA:9604', system: 'endocrine', region: 'abdomen',
    th: 'ต่อมหมวกไต (Adrenal Glands)', en: 'Adrenal (Suprarenal) Glands', la: 'Glandulae suprarenales',
    summary: 'ต่อมไร้ท่อคู่ที่สวมบนยอดไตทั้งสองข้าง (ขวาสามเหลี่ยม ซ้ายเสี้ยวพระจันทร์) ชั้นนอก (Cortex) สร้างฮอร์โมนสเตียรอยด์ 3 กลุ่ม (เกลือ-น้ำตาล-เพศ) และชั้นใน (Medulla) หลั่ง Adrenaline/Noradrenaline ตอบสนองภาวะฉุกเฉิน "สู้หรือหนี"',
    location: 'หลังเยื่อบุช่องท้องเหนือขั้วบนของไตทั้งสองข้าง (ระดับ T12)',
    measurements: 'ชั้น Cortex จำง่าย "GFR — Salt, Sugar, Sex" (ยิ่งลึกยิ่งหวาน!)',
    substructures: ['Zona glomerulosa (Aldosterone — คุมเกลือ/ความดัน)', 'Zona fasciculata (Cortisol — คุมน้ำตาล/ความเครียด)', 'Zona reticularis (Androgens)', 'Adrenal medulla (Chromaffin cells หลั่ง Epinephrine 80% / Norepinephrine 20%)'],
    relations: ['right_kidney','left_kidney','inferior_vena_cava','thoracic_abdominal_aorta','pituitary_pineal'],
    vascular: {
      arterial: '3 แหล่ง (Superior, Middle, Inferior suprarenal arteries) เลือดเลี้ยงหนาแน่นมาก',
      venous: 'ขวาเข้า IVC โดยตรง · ซ้ายเข้า Left renal vein',
      lymphatic: 'Para-aortic lymph nodes',
      nerve: 'Preganglionic sympathetic fibers (T8–L1) เชื่อมตรงเข้า Medulla เสมือนปมประสาทซิมพาเทติกขนาดใหญ่!',
      links: ['right_kidney','left_kidney','inferior_vena_cava','thoracic_abdominal_aorta']
    },
    physiology: { summary: 'Cortisol เพิ่มน้ำตาลในเลือด กดการอักเสบ และคงความไวของหลอดเลือดต่อ Catecholamines · Aldosterone ดูด Na⁺/น้ำกลับและขับ K⁺/H⁺ ที่ไต · Epinephrine เพิ่มอัตราหัวใจและขยายหลอดลมฉับพลัน', values: ['Cortisol สูงสุดตอนเช้า (06:00–08:00) ตามจังหวะ Circadian'], simId: 'endocrine' },
    clinical: {
      conditions: ['Cushing syndrome (หน้ากลมเป็นพระจันทร์ โหนกคอ ไขมันพุง รอยแตกม่วง ความดัน-น้ำตาลสูง)', 'Addison disease (ขาด Cortisol/Aldosterone → ความดันตก ผิวคล้ำ โซเดียมต่ำ โพแทสเซียมสูง)', 'Pheochromocytoma (เนื้องอก Medulla → ความดันพุ่งเป็นพัก ๆ ปวดหัว ใจสั่น เหงื่อท่วม)', 'Primary hyperaldosteronism (Conn syndrome)'],
      exam: 'ห้ามหยุดยาสเตียรอยด์ที่กินมานานกะทันหันเพราะต่อมหมวกไตฝ่อ (Adrenal suppression) อาจช็อกถึงตายจาก Adrenal crisis',
      nl: 'NL Step 1–3: การเตรียมผ่าตัด Pheochromocytoma ต้องให้ "Alpha-blocker (Phenoxybenzamine) ก่อน Beta-blocker เสมอ" เพื่อป้องกันความดันพุ่งวิกฤตจาก Unopposed α1 vasoconstriction!'
    },
    etymology: { roots: ['ละติน ad- / supra- = บน/ชิด + ren = ไต'], related: ['Adrenaline', 'Corticosteroid'] }
  }),

  S({
    id: 'pancreatic_islets', fma: 'FMA:16016', system: 'endocrine', region: 'abdomen', core: false,
    th: 'กลุ่มเซลล์ตับอ่อนต่อมไร้ท่อ (Islets of Langerhans)', en: 'Endocrine Pancreas (Islets of Langerhans)', la: 'Insulae pancreaticae',
    summary: 'เกาะเซลล์ต่อมไร้ท่อราว 1–2 ล้านกลุ่มกระจายในเนื้อตับอ่อน (หนาแน่นมากที่ส่วนหาง) เป็นศูนย์บัญชาการระดับน้ำตาลในเลือดผ่านสมดุลของ Insulin (ลดน้ำตาล) และ Glucagon (เพิ่มน้ำตาล)',
    location: 'กระจายทั่วเนื้อตับอ่อน (คิดเป็น ~1–2% ของมวลตับอ่อน แต่รับเลือดถึง ~15% ของตับอ่อน)',
    measurements: 'ประกอบด้วย Beta cells (~65–70%, Insulin), Alpha cells (~20%, Glucagon), Delta cells (~10%, Somatostatin)',
    substructures: ['Beta (β) cells → Insulin & C-peptide', 'Alpha (α) cells → Glucagon', 'Delta (δ) cells → Somatostatin', 'PP cells → Pancreatic polypeptide'],
    relations: ['pancreas','liver','hepatic_portal_vein'],
    vascular: {
      arterial: 'เครือข่ายฝอยแบบ Fenestrated capillaries รับรู้ความเข้มข้นกลูโคสแบบเรียลไทม์',
      venous: 'หลั่ง Insulin และ Glucagon ตรงเข้า Hepatic portal vein สู่ตับเป็นด่านแรก!',
      lymphatic: 'Pancreaticosplenic lymph nodes',
      nerve: 'Vagus (กระตุ้นหลั่งอินซูลินช่วงเตรียมกินอาหาร) · Sympathetic (α2 ยับยั้งอินซูลิน)',
      links: ['pancreas','liver','hepatic_portal_vein']
    },
    physiology: {
      summary: 'เมื่อกลูโคสเข้า β-cell ผ่าน GLUT2 → สร้าง ATP → ปิดช่อง K⁺ (เป้าหมายยา Sulfonylurea) → เปิดช่อง Ca²⁺ → ปล่อย Insulin + C-peptide กระตุ้น GLUT4 บนกล้ามเนื้อและไขมันให้ดึงน้ำตาลเข้าเซลล์',
      values: ['Fasting Plasma Glucose ปกติ: 70–99 mg/dL', 'HbA1c ปกติ: <5.7% (เบาหวาน ≥6.5%)'],
      simId: 'endocrine'
    },
    clinical: {
      conditions: ['Type 1 Diabetes (ภูมิต้านทานทำลาย β-cell → ขาดอินซูลินสิ้นเชิง เสี่ยง DKA)', 'Type 2 Diabetes (ภาวะดื้อต่ออินซูลินร่วมกับ β-cell อ่อนล้า)', 'Insulinoma (Whipple triad: อาการน้ำตาลต่ำ + น้ำตาล <55 mg/dL + อาการดีขึ้นเมื่อกินหวาน · C-peptide สูง!)'],
      exam: 'แยกอินซูลินสร้างเอง (Insulinoma) vs ฉีดอินซูลินเองด้วยค่า C-peptide (อินซูลินฉีดไม่มี C-peptide!)',
      nl: 'NL Step 1–3: กล้ามเนื้อและเนื้อเยื่อไขมันเท่านั้นที่พึ่งอินซูลินผ่าน GLUT4 · ส่วนสมอง เม็ดเลือดแดง และตับดูดซึมกลูโคสโดยไม่พึ่งอินซูลิน (GLUT1/2/3)'
    },
    etymology: { roots: ['ละติน insula = เกาะ (เป็นที่มาของคำว่า Insulin!) + Paul Langerhans (1869)'], related: ['Insulin', 'Hyperglycemia'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     13. REPRODUCTIVE SYSTEM (5 — SEX-SPECIFIC!)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'prostate', fma: 'FMA:9600', system: 'reproductive', region: 'pelvis', sex: 'male',
    th: 'ต่อมลูกหมากและถุงน้ำอสุจิ (เพศชาย)', en: 'Prostate Gland & Seminal Vesicles', la: 'Prostata et Vesiculae seminales',
    summary: 'ต่อมขนาดเท่าลูกวอลนัทที่โอบรอบท่อปัสสาวะส่วนต้นใต้กระเพาะปัสสาวะในเพศชาย ผลิตของเหลวคล้ายน้ำนมที่มีเอนไซม์ PSA และสารบำรุงตัวอสุจิ ร่วมกับถุงน้ำอสุจิที่ให้น้ำตาลฟรักโทสเป็นพลังงาน',
    location: 'อุ้งเชิงกรานเพศชาย ใต้คอกระเพาะปัสสาวะ ด้านหน้าลำไส้ตรง (คลำตรวจได้ทางทวารหนัก DRE)',
    measurements: 'ขนาดปกติ ~20 กรัม แบ่ง 3 โซนสำคัญ: Transition zone (โตใน BPH) · Peripheral zone (มะเร็งต่อมลูกหมาก ~75%!)',
    substructures: ['Transition zone (ล้อมท่อปัสสาวะ → BPH)', 'Peripheral zone (ด้านหลังชิดไส้ตรง → มะเร็ง)', 'Central zone', 'Seminal vesicles & Ejaculatory ducts'],
    relations: ['urinary_bladder','rectum_anus','testes_epididymis','pelvic_girdle'],
    vascular: {
      arterial: 'Inferior vesical & Middle rectal arteries (จาก Internal iliac a.)',
      venous: 'Prostatic venous plexus เชื่อมกับ Batson vertebral venous plexus → ช่องทางมะเร็งแพร่กระจายไปกระดูกสันหลัง!',
      lymphatic: 'Internal iliac & Sacral lymph nodes',
      nerve: 'Cavernous nerves (จาก Pelvic splanchnic S2–S4) พาดข้างต่อมลูกหมาก (ควบคุมการแข็งตัว)',
      links: ['urinary_bladder','rectum_anus','testes_epididymis']
    },
    physiology: { summary: 'สร้างของเหลว ~30% ของน้ำอสุจิ (มี PSA ช่วยละลายลิ่มน้ำอสุจิ) ส่วน Seminal vesicles สร้าง ~60–70% (มีฟรักโทสและพรอสตาแกลนดิน) การเจริญของต่อมลูกหมากขึ้นกับฮอร์โมน DHT (เปลี่ยนจาก Testosterone ด้วย 5α-reductase)', values: ['PSA ปกติทั่วไป: <4.0 ng/mL', '5α-reductase inhibitor (Finasteride) ช่วยลดขนาดต่อมลูกหมาก'], simId: null },
    clinical: {
      conditions: ['Benign Prostatic Hyperplasia (BPH — โตที่ Transition zone: ปัสสาวะลำเล็กลง เบ่งนาน ลุกถ่ายกลางคืน คลำพบต่อมโตเรียบหยุ่น)', 'Prostate cancer (เกิดที่ Peripheral zone: คลำพบก้อนแข็งขรุขระทาง DRE แพร่กระจายไปกระดูกสันหลังแบบ Osteoblastic!)', 'Acute bacterial prostatitis'],
      exam: 'Digital Rectal Exam (DRE) ประเมินขนาด ความเรียบ ร่องกลาง (Median sulcus) และก้อนแข็ง',
      nl: 'NL Step 1–3: BPH เกิดที่ Transition zone จึงมีอาการขัดปัสสาวะเร็ว · มะเร็งต่อมลูกหมากเกิดที่ Peripheral zone จึงมักไม่มีอาการระยะแรกแต่คลำพบก้อนแข็งทาง DRE และแพร่สู่กระดูกสันหลังผ่าน Batson plexus'
    },
    etymology: { roots: ['กรีก prostates = ผู้ยืนอยู่ด้านหน้า/ผู้พิทักษ์ (ยืนอยู่หน้าทางออกกระเพาะปัสสาวะ)'], related: ['Prostatitis', 'Prostate-specific antigen (PSA)'] }
  }),

  S({
    id: 'testes_epididymis', fma: 'FMA:7210', system: 'reproductive', region: 'pelvis', sex: 'male',
    th: 'อัณฑะ ท่อพักและท่อนำอสุจิ (เพศชาย)', en: 'Testes, Epididymis & Vas Deferens', la: 'Testis, Epididymis et Ductus deferens',
    summary: 'อวัยวะสืบพันธุ์ปฐมภูมิเพศชายในถุงอัณฑะที่ควบคุมอุณหภูมิต่ำกว่าลำตัว 2–3°C เพื่อสร้างอสุจิ (Spermatogenesis ใน Sertoli cells) และฮอร์โมนเพศชาย Testosterone (Leydig cells) ก่อนลำเลียงผ่านท่อพักและสายรั้ง Spermatic cord ขึ้นสู่อุ้งเชิงกราน',
    location: 'ในถุงอัณฑะภายนอกอุ้งเชิงกราน (อพยพลงมาจากช่องท้องผ่าน Inguinal canal ตั้งแต่ระยะทารกในครรภ์)',
    measurements: 'กระบวนการสร้างอสุจิใช้เวลา ~64–74 วัน · ข้างซ้ายมักห้อยต่ำกว่าข้างขวาเล็กน้อย',
    substructures: ['Seminiferous tubules (Sertoli cells & Germ cells)', 'Leydig interstitial cells (Testosterone)', 'Epididymis (แหล่งเก็บและพัฒนาการเคลื่อนที่ของอสุจิ)', 'Vas (Ductus) deferens & Pampiniform venous plexus'],
    relations: ['prostate','urinary_bladder','pelvic_girdle','inferior_vena_cava'],
    vascular: {
      arterial: 'Testicular arteries (แตกตรงจาก Abdominal aorta ระดับ L2 เพราะจุดกำเนิดเอ็มบริโออยู่ในช่องท้อง!)',
      venous: 'Pampiniform plexus (ระบบแลกเปลี่ยนความร้อนระบายความเย็น) → ขวาเข้า IVC · ซ้ายเข้า Left renal vein',
      lymphatic: 'ระบายตรงขึ้น Para-aortic lymph nodes (ไม่ใช่ต่อมขาหนีบ!)',
      nerve: 'Genitofemoral nerve (Cremasteric reflex — L1–L2) & Testicular plexus (T10)',
      links: ['prostate','left_kidney','thoracic_abdominal_aorta']
    },
    physiology: { summary: 'FSH กระตุ้น Sertoli cells ให้บำรุงอสุจิและสร้าง Inhibin B · LH กระตุ้น Leydig cells สร้าง Testosterone · กล้ามเนื้อ Cremaster และ Dartos ปรับระยะใกล้-ไกลลำตัวเพื่อคงอุณหภูมิ ~34–35°C', values: ['อุณหภูมิเหมาะสมในการสร้างอสุจิ: ~34–35°C', 'อสุจิปกติ: >15 ล้านตัว/มล.'], simId: null },
    clinical: {
      conditions: ['Testicular torsion (บิดขั้วอัณฑะ — ภาวะฉุกเฉินทางศัลยกรรมภายใน 6 ชม.! ปวดฉับพลันรุนแรง อัณฑะยกสูงนอนขวาง สูญเสีย Cremasteric reflex)', 'Varicocele (คลำได้เหมือน "ถุงหนอน" ด้านซ้าย)', 'Cryptorchidism (ลูกอัณฑะไม่ลงถุง เพิ่มเสี่ยงมะเร็งอัณฑะและมีบุตรยาก)'],
      exam: 'ตรวจ Cremasteric reflex (ลูบต้นขาด้านใน → อัณฑะฝั่งเดียวกันยกขึ้น) และ Doppler ultrasound เมื่อสงสัย Torsion',
      nl: 'NL Step 1–3: การแยกภาวะฉุกเฉิน — Testicular torsion (Cremasteric reflex หาย, Prehn sign ลบ → ผ่าตัดด่วน!) vs Epididymitis (Cremasteric ยังอยู่, ยกอัณฑะแล้วหายปวด = Prehn sign บวก)'
    },
    etymology: { roots: ['ละติน testis = พยาน', 'กรีก epi- = บน + didymos = คู่แฝด (Epididymis)'], related: ['Testosterone', 'Vasectomy', 'Orchidopexy'] }
  }),

  S({
    id: 'uterus', fma: 'FMA:17558', system: 'reproductive', region: 'pelvis', sex: 'female',
    th: 'มดลูกและปากมดลูก (เพศหญิง)', en: 'Uterus & Cervix', la: 'Uterus et Cervix uteri',
    summary: 'อวัยวะกล้ามเนื้อเรียบหนารูปลูกแพร์คว่ำในอุ้งเชิงกรานเพศหญิง ปกติเอนมาด้านหน้าเหนือกระเพาะปัสสาวะ (Anteverted & Anteflexed) ผนังชั้นใน (Endometrium) ปรับเปลี่ยนตามรอบเดือนเพื่อรองรับการฝังตัวของตัวอ่อน และขยายตัวได้กว่า 500 เท่าขณะตั้งครรภ์',
    location: 'กลางอุ้งเชิงกรานเพศหญิง ระหว่างกระเพาะปัสสาวะ (หน้า) กับลำไส้ตรง (หลัง)',
    measurements: 'ขนาดปกติ ~7.5 × 5 × 2.5 ซม. · แอ่งหลังมดลูก (Pouch of Douglas) คือจุดต่ำสุดในช่องท้องเพศหญิงที่เลือด/น้ำมักมาขัง',
    substructures: ['Fundus, Body & Isthmus', 'Endometrium (ชั้นในตอบสนองฮอร์โมน), Myometrium (กล้ามเนื้อเรียบ), Perimetrium', 'Cervix & Transformation zone (จุดเกิดมะเร็งปากมดลูก!)', 'Broad, Round, Cardinal & Uterosacral ligaments'],
    relations: ['ovaries_tubes','urinary_bladder','rectum_anus','pelvic_girdle','ureters'],
    vascular: {
      arterial: 'Uterine arteries (แขนง Internal iliac artery — ทอดข้าม "เหนือ" ท่อไต!) เชื่อมกับ Ovarian arteries',
      venous: 'Uterine venous plexus → Internal iliac vein',
      lymphatic: 'Fundus → Para-aortic · Body/Cervix → Internal & External iliac nodes',
      nerve: 'Uterovaginal plexus (ปวดบีบมดลูกช่วงคลอดระยะที่ 1 = T10–L1 · ระยะเบ่ง = Pudendal S2–S4)',
      links: ['ovaries_tubes','urinary_bladder','ureters']
    },
    physiology: { summary: 'รอบประจำเดือนเฉลี่ย 28 วัน: ระยะ Proliferative (Estrogen สร้างผนังมดลูกหนาขึ้น) → ตกไข่ (LH surge) → ระยะ Secretory (Progesterone เตรียมพร้อมฝังตัว) → หากไม่ตั้งครรภ์ Progesterone ตกทำให้ผนังหลุดลอกเป็นประจำเดือน', values: ['รอบประจำเดือนปกติ: 21–35 วัน (เฉลี่ย 28 วัน)'], simId: 'endocrine' },
    clinical: {
      conditions: ['Uterine leiomyoma / Fibroids (เนื้องอกกล้ามเนื้อมดลูกชนิดไม่ร้ายแรง — ประจำเดือนมามาก คลำก้อนท้องน้อย)', 'Cervical cancer (สัมพันธ์กับเชื้อ HPV 16, 18 ที่ Transformation zone → ป้องกันด้วยวัคซีน HPV และคัดกรอง Pap smear/HPV DNA)', 'Endometriosis (เยื่อบุโพรงมดลูกเจริญผิดที่ → ปวดประจำเดือนมาก มีบุตรยาก)'],
      exam: 'Bimanual pelvic exam, Speculum exam และ Pap smear / HPV DNA test',
      nl: 'NL Step 1–3: การผูก Uterine artery ที่ฐาน Cardinal ligament ขณะผ่าตัดมดลูก (Hysterectomy) เสี่ยงตัดโดน Ureter ที่ลอดอยู่ด้านใต้ ("Water under the bridge")'
    },
    etymology: { roots: ['ละติน uterus / กรีก hystera = มดลูก', 'cervix = คอ'], related: ['Hysterectomy', 'Endometrium', 'Cervical screening'] }
  }),

  S({
    id: 'ovaries_tubes', fma: 'FMA:7209', system: 'reproductive', region: 'pelvis', sex: 'female',
    th: 'รังไข่และท่อนำไข่ (เพศหญิง)', en: 'Ovaries & Fallopian (Uterine) Tubes', la: 'Ovarium et Tuba uterina',
    summary: 'อวัยวะสืบพันธุ์ปฐมภูมิเพศหญิงรูปอัลมอนด์คู่ซ้าย-ขวา สร้างไข่และฮอร์โมนเพศหญิง (Estrogen & Progesterone) เชื่อมต่อกับมดลูกด้วยท่อนำไข่ที่มีพู่ Fimbriae คอยพัดโบกรับไข่และเป็นจุดเกิดการปฏิสนธิที่บริเวณ Ampulla',
    location: 'ผนังข้างอุ้งเชิงกรานในแอ่ง Ovarian fossa ยึดด้วย Suspensory ligament (มีหลอดเลือดรังไข่) และ Ovarian ligament',
    measurements: 'รังไข่ขนาด ~3 × 2 × 1 ซม. · ท่อนำไข่ยาว ~10–12 ซม.',
    substructures: ['Ovarian follicles & Corpus luteum', 'Infundibulum & Fimbriae (พู่รับไข่)', 'Ampulla (จุดปฏิสนธิและจุดตั้งครรภ์นอกมดลูกพบบ่อยสุด >75%!)', 'Isthmus & Suspensory ligament of ovary'],
    relations: ['uterus','pelvic_girdle','ureters','thoracic_abdominal_aorta'],
    vascular: {
      arterial: 'Ovarian arteries (แตกตรงจาก Abdominal aorta ระดับ L2 ผ่าน Suspensory ligament)',
      venous: 'ขวาเข้า IVC · ซ้ายเข้า Left renal vein',
      lymphatic: 'ระบายตรงขึ้น Para-aortic lymph nodes (เช่นเดียวกับอัณฑะ!)',
      nerve: 'Ovarian autonomic plexus (T10–T11)',
      links: ['uterus','thoracic_abdominal_aorta','left_kidney']
    },
    physiology: { summary: 'ภายใต้แกน HPO (GnRH → FSH/LH) ฟอลลิเคิลเจริญและหลั่ง Estrogen จนถึงจุดวิกฤตเกิด Positive feedback ทำให้ LH พุ่งสูง (LH surge) กระตุ้นการตกไข่ (Ovulation) จากนั้นเปลี่ยนเป็น Corpus luteum หลั่ง Progesterone พยุงการตั้งครรภ์ระยะแรก', values: ['ตกไข่เกิดหลัง LH surge ~24–36 ชม. · ระยะ Luteal คงที่ ~14 วัน'], simId: 'endocrine' },
    clinical: {
      conditions: ['Ectopic pregnancy (ตั้งครรภ์นอกมดลูกพบบ่อยสุดที่ Ampulla → ขาดประจำเดือน + ปวดท้องน้อยข้างเดียว + เลือดออกช่องคลอด เสี่ยงแตกช็อก!)', 'Ovarian torsion (บิดขั้วรังไข่ ปวดท้องน้อยฉับพลันรุนแรง)', 'Polycystic Ovary Syndrome (PCOS) & Ovarian cancer'],
      exam: 'ตรวจการตั้งครรภ์ (Urine/Serum β-hCG) และ Transvaginal ultrasound เสมอในหญิงวัยเจริญพันธุ์ทุกคนที่ปวดท้องน้อย!',
      nl: 'NL Step 1–3: ตำแหน่งปฏิสนธิปกติและตำแหน่งตั้งครรภ์นอกมดลูกพบบ่อยที่สุดคือ "Ampulla of Fallopian tube" และหลอดเลือดรังไข่ทอดใน Suspensory (Infundibulopelvic) ligament'
    },
    etymology: { roots: ['ละติน ovum = ไข่ + -arium = ที่เก็บ', 'Gabriele Falloppio (1561)'], related: ['Ovulation', 'Salpingectomy (กรีก salpinx = แตร)'] }
  }),

  S({
    id: 'vagina_vulva', fma: 'FMA:19949', system: 'reproductive', region: 'pelvis', sex: 'female', core: false,
    th: 'ช่องคลอดและอวัยวะเพศหญิงภายนอก', en: 'Vagina & Vulva', la: 'Vagina et Vulva',
    summary: 'ช่องคลอดเป็นท่อกล้ามเนื้อยืดหยุ่นที่ทอดจากปากมดลูกลงมาเปิดที่ Vestibule ผนังหน้าและหลังแนบกันในภาวะปกติ ส่วนอวัยวะเพศภายนอก (Vulva) ประกอบด้วยแคมใหญ่ แคมเล็ก คลิตอริส และ Vestibular bulbs — ส่วนนี้ในโมเดลเป็นแบบจำลองที่ปั้นตามตำรา ไม่ใช่ข้อมูลสแกนจริง',
    location: 'ช่องคลอดอยู่ระหว่างกระเพาะปัสสาวะ/ท่อปัสสาวะ (หน้า) กับลำไส้ตรง (หลัง) · Vulva อยู่ที่ Perineum ใต้ Pubic symphysis',
    measurements: 'ช่องคลอดยาว ~7–10 ซม. (ผนังหลังยาวกว่าผนังหน้า) · ท่อปัสสาวะหญิงยาว ~4 ซม.',
    substructures: ['Vaginal fornices (รอบปากมดลูก)', 'Labia majora & Labia minora', 'Clitoris: Glans, Body & Crura', 'Bulbs of vestibule & Greater vestibular (Bartholin) glands'],
    relations: ['uterus','urinary_bladder','rectum_anus','pelvic_girdle'],
    vascular: {
      arterial: 'Vaginal & Uterine arteries (จาก Internal iliac) · Vulva: Internal & External pudendal arteries',
      venous: 'Vaginal venous plexus → Internal iliac vein',
      lymphatic: 'ส่วนบน → Internal/External iliac nodes · ส่วนล่างและ Vulva → Superficial inguinal nodes',
      nerve: 'ส่วนล่าง ~1/5 และ Vulva: Pudendal nerve (S2–S4) · ส่วนบน: Uterovaginal plexus',
      links: ['uterus','urinary_bladder','rectum_anus']
    },
    physiology: { summary: 'เยื่อบุ Stratified squamous สะสม Glycogen ภายใต้ฤทธิ์ Estrogen ให้ Lactobacilli เปลี่ยนเป็นกรดแลกติก ทำให้ช่องคลอดเป็นกรดและป้องกันการติดเชื้อ', values: ['pH ปกติในวัยเจริญพันธุ์: ~3.8–4.5'], simId: 'endocrine' },
    clinical: {
      conditions: ['Bacterial vaginosis (pH > 4.5, Clue cells)', 'Vulvovaginal candidiasis (คัน ตกขาวเป็นก้อน pH มักปกติ)', 'Bartholin gland cyst / abscess', 'Pelvic organ prolapse (Cystocele, Rectocele)'],
      exam: 'Speculum exam, Bimanual exam และตรวจ pH / Wet mount ของตกขาว',
      nl: 'NL Step 1–3: Posterior fornix ติดกับ Pouch of Douglas จึงใช้เจาะดูของเหลวในช่องท้อง (Culdocentesis) ได้'
    },
    etymology: { roots: ['ละติน vagina = ฝักดาบ', 'ละติน vulva = สิ่งห่อหุ้ม'], related: ['Vaginitis', 'Colposcopy (กรีก kolpos = ช่องคลอด)'] }
  }),

  S({
    id: 'mammary_glands', fma: 'FMA:57991', system: 'reproductive', region: 'thorax', sex: 'female', core: false,
    th: 'ต่อมน้ำนม (Mammary Glands)', en: 'Mammary Glands', la: 'Glandulae mammariae',
    summary: 'ต่อมเหงื่อดัดแปลงพิเศษที่วางบนพังผืดหน้ากล้ามเนื้อ Pectoralis major ประกอบด้วยกลีบสร้างน้ำนม 15–20 กลีบ ยึดพยุงด้วยเอ็น Cooper ligaments มีความสำคัญทั้งในการเลี้ยงทารกและด้านมะเร็งวิทยาคลินิก',
    location: 'ผนังทรวงอกด้านหน้า ระดับซี่โครงที่ 2–6 จากขอบสันอกถึงแนวรักแร้ (หางเต้านม Axillary tail of Spence ยื่นเข้ารักแร้)',
    measurements: 'น้ำเหลือง >75% ระบายเข้า Axillary lymph nodes · ส่วนด้านในระบายเข้า Internal thoracic (Parasternal) nodes',
    substructures: ['15–20 Lobes & Lactiferous ducts', 'Cooper suspensory ligaments', 'Axillary tail of Spence (Upper outer quadrant — พบมะเร็งบ่อยสุด ~50%)', 'Nipple & Areola (Montgomery glands)'],
    relations: ['pectoralis_major','lymph_nodes','rib_cage'],
    vascular: {
      arterial: 'Internal thoracic, Lateral thoracic และ Thoracoacromial arteries',
      venous: 'Axillary & Internal thoracic veins',
      lymphatic: '>75% → Axillary nodes (Sentinel node) · ด้านใน → Parasternal nodes',
      nerve: 'Intercostal nerves T2–T6 (หัวนมตรงระดับ T4 dermatome!)',
      links: ['pectoralis_major','lymph_nodes']
    },
    physiology: { summary: 'Prolactin กระตุ้นการสร้างน้ำนม (Milk production) และ Oxytocin กระตุ้นเซลล์ Myoepithelial บีบขับน้ำนม (Let-down reflex) เมื่อทารกดูดกระตุ้นปลายประสาท T4 ที่หัวนม', values: ['Dermatome ระดับหัวนม = T4'], simId: 'endocrine' },
    clinical: {
      conditions: ['Breast cancer (ก้อนแข็งไม่เจ็บ ขอบไม่เรียบ ผิวหนังบุ๋มคล้ายผิวส้ม Peau d orange จากการอุดตันท่อน้ำเหลือง หรือดึงรั้ง Cooper ligaments)', 'Fibroadenoma (ก้อนกลมเรียบกลิ้งได้ในหญิงอายุน้อย)', 'Mastitis ในมารดาให้นมบุตร'],
      exam: 'การตรวจเต้านมด้วยตนเอง (BSE) และคัดกรอง Mammogram ในหญิงวัย 40+ ปี',
      nl: 'NL Step 2–3: ก้อนมะเร็งเต้านมที่ดึงรั้ง Cooper ligaments ทำให้เกิด Skin dimpling และถ้าอุดตันท่อน้ำเหลืองใต้ผิวหนังจะทำให้เกิดลักษณะผิวส้ม (Peau d orange)'
    },
    etymology: { roots: ['ละติน mamma = เต้านม (รากคำของ Mammal — สัตว์เลี้ยงลูกด้วยนม)'], related: ['Mammography', 'Mastectomy'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     14. INTEGUMENTARY SYSTEM (2)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'skin_envelope', fma: 'FMA:7163', system: 'integumentary', region: 'thorax',
    th: 'ผิวหนังและชั้นใต้ผิวหนัง (Skin Envelope)', en: 'Skin Envelope (Epidermis, Dermis & Hypodermis)', la: 'Cutis / Integumentum commune',
    summary: 'อวัยวะที่มีพื้นที่และน้ำหนักมากที่สุดในร่างกาย (~1.7–2.0 ตร.ม. หนัก ~15% ของน้ำหนักตัว) ประกอบด้วย 3 ชั้นหลัก ทำหน้าที่เป็นเกราะป้องกันเชื้อโรคและรังสี UV รับความรู้สึก ควบคุมอุณหภูมิ และสังเคราะห์วิตามินดี',
    location: 'ห่อหุ้มพื้นผิวภายนอกทั่วร่างกาย (บางสุดที่เปลือกตา ~0.5 มม. · หนาสุดที่ฝ่ามือ-ฝ่าเท้า ~4 มม.)',
    measurements: 'Epidermis (5 ชั้นในผิวหนา: CLGSB) · Dermis (คอลลาเจน-หลอดเลือด-ปลายประสาท) · Hypodermis (ไขมันใต้ผิว)',
    substructures: ['Epidermis (Stratum corneum → basale + Melanocytes/Langerhans cells)', 'Dermis (Papillary & Reticular layers)', 'Hypodermis / Subcutaneous tissue', 'Mechanoreceptors (Meissner, Pacinian, Merkel, Ruffini)'],
    relations: ['cranial_scalp_nails','pectoralis_major','rectus_abdominis','lymph_nodes'],
    vascular: {
      arterial: 'Cutaneous & Subdermal vascular plexuses (ขยายตัวระบายความร้อน หดตัวสงวนความร้อน)',
      venous: 'Superficial venous plexuses',
      lymphatic: 'Superficial dermal lymphatics → Regional lymph nodes',
      nerve: 'Free nerve endings (เจ็บ/ร้อน-เย็น), Meissner (สัมผัสเบา), Pacinian (การสั่น/แรงกดลึก)',
      links: ['lymph_nodes','upper_limb_veins','lower_limb_veins']
    },
    physiology: { summary: 'ควบคุมอุณหภูมิร่างกายผ่านการขยายหลอดเลือดผิวหนังและการหลั่งเหงื่อ (ระเหยความร้อนได้ >600 kcal/ชม.) รักษาความชุ่มชื้นไม่ให้น้ำระเหย และเปลี่ยน 7-dehydrocholesterol เป็นวิตามิน D3 เมื่อรับแสง UVB', values: ['พื้นที่ผิวร่างกายผู้ใหญ่ (BSA): ~1.7–2.0 ตร.ม.', 'รอบผลัดเซลล์หนังกำพร้า: ~28–40 วัน'], simId: null },
    clinical: {
      conditions: ['Burns (ระดับ 1 แดงเจ็บ, ระดับ 2 ตุ่มพองเจ็บมาก, ระดับ 3 หนังตายสีขาว/ดำไม่เจ็บ — คำนวณพื้นที่ด้วย Rule of Nines และให้สารน้ำ Parkland formula)', 'Skin cancers (BCC พบบ่อยสุด, SCC, Melanoma ตรวจด้วยกฎ ABCDE)', 'Psoriasis, Atopic dermatitis & Cellulitis'],
      exam: 'ประเมินสีผิว (ซีด เหลือง เขียวคล้ำ), ความตึงตัว (Skin turgor) และกฎ ABCDE สำหรับไฝผิดปกติ',
      nl: 'NL Step 1–3: กฎเลข 9 (Rule of Nines ในผู้ใหญ่) — ศีรษะ 9%, แขนข้างละ 9%, ลำตัวหน้า 18%, ลำตัวหลัง 18%, ขาข้างละ 18%, อวัยวะเพศ 1% · และ Parkland formula = 4 mL × kg × %TBSA (ให้ครึ่งแรกใน 8 ชม.)'
    },
    etymology: { roots: ['ละติน integumentum = สิ่งห่อหุ้ม/เกราะปกคลุม', 'กรีก derma = ผิวหนัง'], related: ['Dermatology', 'Subcutaneous', 'Hypodermic'] }
  }),

  S({
    id: 'cranial_scalp_nails', fma: 'FMA:53667', system: 'integumentary', region: 'head', core: false,
    th: 'หนังศีรษะและโครงสร้างร่วมผิวหนัง (SCALP)', en: 'Scalp, Hair Follicles & Sweat Glands', la: 'Cutis capitis',
    summary: 'หนังศีรษะมีโครงสร้าง 5 ชั้นเรียงตามอักษรย่อ S-C-A-L-P มีหลอดเลือดเลี้ยงหนาแน่นมากจนแผลแตกศีรษะเลือดออกมากแต่หายเร็ว พร้อมต่อมเหงื่อ Eccrine (Sympathetic cholinergic!) และรูขุมขนทั่วร่างกาย',
    location: 'คลุมกะโหลกศีรษะและกระจายทั่วผิวหนังร่างกาย',
    measurements: '5 ชั้น SCALP: Skin · Connective tissue (เลือดออกมาก!) · Aponeurosis · Loose areolar ("Danger space"!) · Pericranium',
    substructures: ['5 Layers of SCALP', 'Eccrine sweat glands (ระบายความร้อน)', 'Apocrine glands (รักแร้/ขาหนีบ)', 'Sebaceous glands & Hair follicles'],
    relations: ['skull_cranium','skin_envelope'],
    vascular: {
      arterial: 'Anastomoses แน่นหนาระหว่างแขนง ECA (Superficial temporal, Occipital) และ ICA (Supraorbital, Supratrochlear)',
      venous: 'Emissary veins เชื่อมจากชั้น Loose areolar ทะลุกะโหลกเข้า Dural venous sinuses!',
      lymphatic: 'Occipital, Retroauricular & Parotid lymph nodes',
      nerve: 'ต่อมเหงื่อ Eccrine เป็นข้อยกเว้นของ Sympathetic ที่หลั่ง Acetylcholine (M3) ไม่ใช่ Norepinephrine!',
      links: ['skull_cranium','carotid_arteries']
    },
    physiology: { summary: 'ปกป้องกะโหลก ลดการสูญเสียความร้อนจากศีรษะ และต่อมเหงื่อ Eccrine 2–4 ล้านต่อมช่วยระบายความร้อนทั่วร่างกาย', values: ['ชั้น Danger layer ของหนังศีรษะ = ชั้นที่ 4 (Loose areolar tissue)'], simId: null },
    clinical: {
      conditions: ['Subgaleal hematoma (เลือดออกในชั้น Loose areolar ข้ามรอยประสานกะโหลกได้ในทารกแรกเกิด → เสี่ยงช็อก! ต่างจาก Cephalohematoma ที่อยู่ใต้ Periosteum ไม่ข้ามรอยประสาน)', 'Scalp laceration เลือดออกรุนแรงเพราะผนังหลอดเลือดยึดติดชั้นพังผืดหดตัวไม่ได้'],
      exam: 'แยกก้อนโนศีรษะทารก: Caput succedaneum (บวมน้ำข้าม suture หายใน 24–48 ชม.), Cephalohematoma (ไม่ข้าม suture), Subgaleal hemorrhage (ข้าม suture และอันตรายถึงชีวิต!)',
      nl: 'NL Step 1–2: ชั้นที่ 4 ของ SCALP (Loose areolar tissue) เป็น "Danger space" เพราะการติดเชื้อสามารถลุกลามผ่าน Emissary veins เข้าสู่โพรงหลอดเลือดดำในกะโหลกได้โดยตรง'
    },
    etymology: { roots: ['อักษรย่อกายวิภาค S-C-A-L-P ช่วยจำลำดับ 5 ชั้นจากนอกเข้าใน'], related: ['Subgaleal', 'Eccrine'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     15. CONNECTIVE TISSUE & FASCIA (6)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'pericardium', fma: 'FMA:9869', system: 'connective', region: 'thorax',
    th: 'ถุงเยื่อหุ้มหัวใจ (Pericardium)', en: 'Fibrous & Serous Pericardium', la: 'Pericardium',
    summary: 'ถุงเนื้อเยื่อเกี่ยวพันสองชั้นห่อหุ้มหัวใจและโคนหลอดเลือดใหญ่ ชั้นนอกเหนียวไม่ยืดหยุ่น (Fibrous) ป้องกันหัวใจขยายเกินขีดและยึดกับกะบังลม ชั้นในมีน้ำหล่อลื่น ~15–30 มล. ลดแรงเสียดทานขณะหัวใจเต้น',
    location: 'ช่องอกส่วนกลาง (Middle mediastinum) ล้อมรอบหัวใจ วางยึดบน Central tendon ของกะบังลม',
    measurements: 'น้ำในช่องเยื่อหุ้มหัวใจปกติ: 15–50 มล. (หากสะสมเร็วเพียง 150–200 มล. จะเกิด Tamponade บีบหัวใจ!)',
    substructures: ['Fibrous pericardium (เหนียวไม่ยืด)', 'Parietal serous pericardium', 'Pericardial cavity (15–50 mL)', 'Visceral pericardium (Epicardium)', 'Transverse & Oblique pericardial sinuses'],
    relations: ['heart_left_ventricle','heart_right_ventricle','diaphragm','phrenic_nerve','sternum'],
    vascular: {
      arterial: 'Pericardiacophrenic artery (แขนง Internal thoracic a.)',
      venous: 'Pericardiacophrenic veins → Brachiocephalic/Azygos veins',
      lymphatic: 'Mediastinal & Tracheobronchial lymph nodes',
      nerve: 'Phrenic nerve (C3–C5 — เยื่อหุ้มหัวใจอักเสบจึงปวดร้าวไปสันไหล่/คอได้!)',
      links: ['heart_left_ventricle','phrenic_nerve','diaphragm']
    },
    physiology: { summary: 'ยึดตำแหน่งหัวใจให้อยู่นิ่งกลางอก ลดแรงเสียดทานระหว่างจังหวะบีบ-คลาย และจำกัดไม่ให้ห้องหัวใจขยายตัวเฉียบพลันเกินไป', values: ['Pulsus paradoxus: ความดันซิสโตลิกลดลง >10 mmHg ขณะหายใจเข้าใน Cardiac tamponade'], simId: 'cardiac' },
    clinical: {
      conditions: ['Acute pericarditis (เจ็บอกแปลบแย่ลงเวลานอนหงาย ดีขึ้นเวลานั่งโน้มตัวไปข้างหน้า + เสียงเสียดสี Pericardial friction rub + ECG ST elevation กระจายหลาย leads รูปเว้าหงาย)', 'Cardiac tamponade (Beck triad: Hypotension + Muffled heart sounds + JVD → เจาะระบายด่วน Pericardiocentesis ใต้ Xiphoid เอียงเข้าหาไหล่ซ้าย)', 'Constrictive pericarditis'],
      exam: 'ฟัง Pericardial friction rub ขณะผู้ป่วยนั่งโน้มตัวไปด้านหน้าและกลั้นหายใจออก · วัด Pulsus paradoxus',
      nl: 'NL Step 1–3: ตำแหน่งแทงเข็มเจาะถุงหุ้มหัวใจ (Pericardiocentesis) เข้าที่มุมใต้กระดูก Xiphoid เยื้องซ้าย (Left infrasternal angle) มุ่งสู่ปลายสะบัก/ไหล่ซ้ายเพื่อหลบปอดและหลอดเลือด Internal thoracic'
    },
    etymology: { roots: ['กรีก peri- = รอบ ๆ + kardia = หัวใจ'], related: ['Pericarditis', 'Epicardium'] }
  }),

  S({
    id: 'knee_ligaments', fma: 'FMA:44614', system: 'connective', region: 'lower_limb',
    th: 'เอ็นไขว้หน้า-หลังและหมอนรองกระดูกเข่า', en: 'Knee Ligaments (ACL, PCL, MCL, LCL & Menisci)', la: 'Ligamenta cruciata et Menisci genus',
    summary: 'ชุดเอ็นและกระดูกอ่อนรูปเสี้ยวพระจันทร์ที่ให้ความมั่นคงแก่ข้อเข่า ซึ่งเป็นข้อต่อบานพับรับน้ำหนักที่มีเสถียรภาพทางกระดูกต่ำมาก จึงพึ่งเอ็นทั้ง 4 เส้นและหมอนรองกระดูกในการซับแรงและกันการเลื่อนหลุด',
    location: 'ภายในและสองข้างของข้อเข่าระหว่างปลายกระดูกต้นขากับหัวกระดูกหน้าแข้ง',
    measurements: 'ACL กันหน้าแข้งเลื่อนไปหน้า · PCL กันหน้าแข้งเลื่อนไปหลัง · MCL กันเข่าแบะเข้าใน · LCL กันเข่าโก่งออกนอก',
    substructures: ['Anterior cruciate ligament (ACL)', 'Posterior cruciate ligament (PCL)', 'Medial & Lateral collateral ligaments (MCL / LCL)', 'Medial meniscus (ติด MCL จึงฉีกง่าย!) & Lateral meniscus'],
    relations: ['femur','tibia_fibula','patella','quadriceps','hamstrings'],
    vascular: {
      arterial: 'Genicular arterial plexus (ขอบนอก Meniscus = Red zone เลือดดีซ่อมได้ · ขอบใน = White zone ขาดเลือด)',
      venous: 'Genicular veins → Popliteal vein',
      lymphatic: 'Popliteal lymph nodes',
      nerve: 'Proprioceptive mechanoreceptors ใน ACL ช่วยรับรู้ตำแหน่งเข่า',
      links: ['femur','tibia_fibula']
    },
    physiology: { summary: 'กระดูกอ่อน Menisci กระจายแรงกดบนข้อเข่าลง 50% และเพิ่มความกระชับของเบ้าข้อ ขณะที่ ACL และ PCL ไขว้กันควบคุมแกนหมุนและแรงเฉือนขณะวิ่งเลี้ยวหยุดกะทันหัน', values: ['การบาดเจ็บ Unhappy triad (แรงกระแทกด้านนอกเข่าขณะเท้าปักพื้น): ACL + MCL + Medial meniscus'], simId: null },
    clinical: {
      conditions: ['ACL tear (ได้ยินเสียง "ป๊อป" เข่าบวมเลือดทันทีภายใน 1–2 ชม. จากอุบัติเหตุบิดเข่าขณะเล่นกีฬา)', 'PCL tear ("Dashboard injury" เข่ากระแทกคอนโซลหน้ารถขณะอุบัติเหตุ)', 'Meniscal tear (เข่าล็อก มีเสียงคลิก เจ็บตามแนวร่องข้อ)'],
      exam: 'Lachman test (ไวที่สุดสำหรับ ACL!), Anterior/Posterior drawer tests, Valgus/Varus stress tests (MCL/LCL) และ McMurray test (Meniscus)',
      nl: 'NL Step 1–3: Lachman test (งอเข่า 20–30° ดึงหน้าแข้งมาด้านหน้า) เป็นการตรวจร่างกายที่แม่นยำที่สุดในการวินิจฉัย ACL rupture'
    },
    etymology: { roots: ['ละติน crux = กากบาท (Cruciate = ไขว้เป็นกากบาท)', 'กรีก meniskos = เสี้ยวพระจันทร์'], related: ['Arthroscopy', 'Meniscectomy'] }
  }),

  S({
    id: 'achilles_tendon', fma: 'FMA:51063', system: 'connective', region: 'lower_limb', core: false,
    th: 'เอ็นร้อยหวาย (Achilles Tendon)', en: 'Achilles (Calcaneal) Tendon', la: 'Tendo calcaneus',
    summary: 'เส้นเอ็นที่หนา ยาว และแข็งแรงที่สุดในร่างกายมนุษย์ เชื่อมกล้ามเนื้อน่อง (Gastrocnemius และ Soleus) ลงยึดกับกระดูกส้นเท้า สามารถรับแรงดึงได้มากกว่า 10 เท่าของน้ำหนักตัวขณะวิ่งหรือกระโดด',
    location: 'ด้านหลังข้อเท้าเหนือกระดูกส้นเท้า (Calcaneus)',
    measurements: 'ยาว ~15 ซม. · จุดที่เลือดมาเลี้ยงน้อยที่สุด (Watershed zone) อยู่สูงจากจุดเกาะส้นเท้า 2–6 ซม. ซึ่งเป็นตำแหน่งที่ขาดบ่อยที่สุด!',
    substructures: ['Conjoined tendon of Gastrocnemius & Soleus', 'Watershed hypovascular zone (2–6 ซม. เหนือส้นเท้า)', 'Retrocalcaneal bursa'],
    relations: ['gastrocnemius_soleus','foot_bones','tibia_fibula'],
    vascular: {
      arterial: 'Posterior tibial & Fibular arteries (แต่ช่วง 2–6 ซม. เหนือส้นเท้ามีเลือดเลี้ยงน้อย)',
      venous: 'Small saphenous & Posterior tibial veins',
      lymphatic: 'Popliteal lymph nodes',
      nerve: 'Tibial nerve (S1–S2 — Ankle jerk reflex) และ Sural nerve พาดด้านข้าง',
      links: ['gastrocnemius_soleus','foot_bones']
    },
    physiology: { summary: 'เก็บสะสมพลังงานยืดหยุ่น (Elastic recoil) เหมือนสปริงตอนลงน้ำหนักเท้าแล้วดีดส่งแรงคืนในจังหวะก้าววิ่ง ช่วยประหยัดพลังงานได้ถึง 35%', values: ['รับแรงดึงสูงสุดขณะกระโดด: 6–12 เท่าของน้ำหนักตัว'], simId: null },
    clinical: {
      conditions: ['Achilles tendon rupture (รู้สึกเหมือนถูกเตะ/ยิงที่หลังข้อเท้าขณะออกตัววิ่งแบดมินตัน/บาสเกตบอล · คลำพบร่องบุ๋ม + Thompson test ผิดปกติ)', 'Tendinopathy ที่สัมพันธ์กับยาปฏิชีวนะกลุ่ม Fluoroquinolones (เช่น Ciprofloxacin, Levofloxacin)!'],
      exam: 'Thompson calf-squeeze test (บีบน่องแล้วปลายเท้าไม่กระดกลง = เอ็นร้อยหวายขาด) · เคาะเอ็นร้อยหวายตรวจ S1 reflex',
      nl: 'NL Step 1–3: ยาปฏิชีวนะกลุ่ม Fluoroquinolones (และสเตียรอยด์) มีคำเตือนสำคัญเรื่องการเพิ่มความเสี่ยงเอ็นร้อยหวายอักเสบและฉีกขาด โดยเฉพาะในผู้สูงอายุ'
    },
    etymology: { roots: ['ตั้งตามวีรบุรุษกรีก Achilles ผู้มีจุดอ่อนเพียงจุดเดียวที่ส้นเท้า'], related: ['Calcaneus', 'Tendinopathy'] }
  }),

  S({
    id: 'intervertebral_discs', fma: 'FMA:10446', system: 'connective', region: 'abdomen', core: false,
    th: 'หมอนรองกระดูกสันหลัง', en: 'Intervertebral Discs', la: 'Disci intervertebrales',
    summary: 'แผ่นกระดูกอ่อนไฟโบรคาร์ทิเลจ 23 ชิ้นคั่นระหว่างปล้องกระดูกสันหลังตั้งแต่ C2–C3 จนถึง L5–S1 คิดเป็น ~25% ของความสูงแนวสันหลัง ทำหน้าที่ซับแรงกระแทกและให้ความยืดหยุ่นในการก้ม-เงย-เอียงตัว',
    location: 'ระหว่างลำตัวกระดูกสันหลังทุกปล้องตั้งแต่ C2 ลงมาถึง S1 (ไม่มีระหว่างกะโหลก–C1 และ C1–C2)',
    measurements: 'แกนในเจลน้ำ (Nucleus pulposus ~80% น้ำในวัยหนุ่มสาว) หุ้มด้วยวงแหวนเส้นใยเหนียว (Annulus fibrosus)',
    substructures: ['Nucleus pulposus (ซาก Notochord ซับแรงกด)', 'Annulus fibrosus (วงแหวนคอลลาเจนสลับแนว)', 'Anterior & Posterior longitudinal ligaments (PLL แคบกว่าด้านข้างจึงปลิ้นออก Posterolateral บ่อยสุด!)'],
    relations: ['cervical_spine','thoracic_spine','lumbar_spine','spinal_cord','sciatic_femoral_nerve'],
    vascular: {
      arterial: 'ในผู้ใหญ่หมอนรองกระดูกแทบไม่มีหลอดเลือด รับสารอาหารโดยการแพร่จาก Endplates ของกระดูกสันหลัง',
      venous: 'Vertebral venous plexus',
      lymphatic: 'ไม่มีหลอดน้ำเหลืองโดยตรง',
      nerve: 'ผิวด้านนอกของ Annulus fibrosus รับความรู้สึกเจ็บผ่าน Sinuvertebral nerves',
      links: ['lumbar_spine','thoracic_spine','spinal_cord']
    },
    physiology: { summary: 'กระจายแรงกดแนวแกนออกไปรอบทิศอย่างสม่ำเสมอ เมื่อแรงกดลดลงเวลานอนหลับ หมอนรองกระดูกจะดูดน้ำกลับคืน (ทำให้ตอนเช้าคนเราสูงกว่าตอนเย็นราว 1–2 ซม.!)', values: ['จำนวนหมอนรองกระดูก: 23 แผ่น', 'ตำแหน่งปลิ้นพบบ่อยสุด: L4–L5 และ L5–S1'], simId: null },
    clinical: {
      conditions: ['Posterolateral disc herniation (หมอนรองกระดูกทับเส้นประสาท: ที่ L4–L5 มักกดราก L5 → กระดกนิ้วโป้งเท้าอ่อนแรง · ที่ L5–S1 มักกดราก S1 → Ankle reflex ลดลง)', 'Degenerative disc disease (แกนน้ำแห้งตัวตามอายุ)'],
      exam: 'Straight Leg Raise (SLR) test · ตรวจกำลัง L5 (กระดกหัวแม่เท้า) และ S1 (ถีบปลายเท้า + Ankle reflex)',
      nl: 'NL Step 1–3: ในระดับเอว การปลิ้นแบบ Posterolateral จะกดรากประสาท "ระดับล่าง (Traversing nerve root)" เช่น หมอนรอง L4–L5 กดราก L5 · L5–S1 กดราก S1'
    },
    etymology: { roots: ['ละติน inter- = ระหว่าง + vertebra = ข้อกระดูกสันหลัง', 'nucleus pulposus = แกนนุ่ม'], related: ['Discectomy', 'Radiculopathy'] }
  }),

  S({
    id: 'linea_alba_fascia', fma: 'FMA:19928', system: 'connective', region: 'abdomen', core: false,
    th: 'พังผืดแนวกึ่งกลางท้องและหลังล่าง', en: 'Linea Alba & Thoracolumbar Fascia', la: 'Linea alba et Fascia thoracolumbalis',
    summary: 'แผ่นเอ็นพังผืดความเหนียวสูงที่เชื่อมต่อกล้ามเนื้อลำตัวซ้าย-ขวาเข้าด้วยกัน Linea alba เป็นแนวสีขาวปลอดหลอดเลือดกลางหน้าท้องที่ศัลยแพทย์นิยมผ่าเปิดช่องท้อง (Midline laparotomy) ส่วน Thoracolumbar fascia ถ่ายแรงแกนกลางลำตัวและหลังล่าง',
    location: 'Linea alba กลางหน้าท้องจาก Xiphoid ถึงหัวหน่าว · Thoracolumbar fascia คลุมหลังล่าง',
    measurements: 'Linea alba เกิดจากการประสานแผ่นเอ็นของ Obliques และ Transversus abdominis ทั้งสองฝั่ง',
    substructures: ['Linea alba (แนวผ่าตัด Midline laparotomy เลือดออกน้อย ไม่ตัดเส้นประสาท)', 'Rectus sheath', 'Thoracolumbar fascia'],
    relations: ['rectus_abdominis','external_oblique','latissimus_dorsi','lumbar_spine'],
    vascular: {
      arterial: 'Linea alba มีหลอดเลือดน้อยมาก (Avascular midline plane)',
      venous: 'Paraumbilical veins บริเวณสะดือ',
      lymphatic: 'Superficial abdominal lymphatics',
      nerve: 'เส้นประสาทผนังท้องหยุดก่อนถึงแนวกึ่งกลาง การผ่าแนวนี้จึงไม่ทำให้กล้ามเนื้อหน้าท้องอัมพาต',
      links: ['rectus_abdominis','external_oblique']
    },
    physiology: { summary: 'ทำหน้าที่เป็นโครงสร้างส่งผ่านแรง (Myofascial force transmission) ระหว่างกล้ามเนื้อหน้าท้อง สะโพก และแผ่นหลังเพื่อสร้างความมั่นคงแกนกลางลำตัว', values: ['แนวผ่าตัดเปิดช่องท้องที่เร็วและปลอดภัยสุด: Midline laparotomy ผ่าน Linea alba'], simId: null },
    clinical: {
      conditions: ['Epigastric & Umbilical hernias (ไส้เลื่อนตามจุดอ่อนบน Linea alba)', 'Incisional hernia หลังผ่าตัดเปิดหน้าท้อง', 'Diastasis recti (Linea alba ยืดกว้างในหญิงตั้งครรภ์)'],
      exam: 'คลำตามแนวกึ่งกลางท้องขณะผู้ป่วยยกศีรษะจากหมอนเพื่อประเมินช่องแยก Diastasis หรือไส้เลื่อน',
      nl: 'NL Step 1–2: เหตุผลที่ Midline laparotomy ผ่าน Linea alba ได้รับความนิยมสูงสุดคือ เสียเลือดน้อย เข้าช่องท้องเร็ว และไม่ตัดเส้นประสาทที่มาเลี้ยง Rectus abdominis'
    },
    etymology: { roots: ['ละติน linea = เส้น + alba = สีขาว'], related: ['Laparotomy', 'Myofascial'] }
  }),

  S({
    id: 'shoulder_capsule', fma: 'FMA:34901', system: 'connective', region: 'upper_limb', core: false,
    th: 'แคปซูลข้อไหล่และขอบเบ้าแลบรัม', en: 'Glenohumeral Joint Capsule & Labrum', la: 'Capsula articularis humeri et Labrum glenoidale',
    summary: 'ข้อต่อที่มีพิสัยการเคลื่อนไหวกว้างที่สุดในร่างกายแลกมาด้วยเบ้า Glenoid ที่ตื้นมาก (เปรียบเหมือนลูกกอล์ฟวางบนที) จึงต้องอาศัยวงแหวนกระดูกอ่อน Labrum ช่วยเพิ่มความลึกของเบ้า ~50% และแคปซูลหลวมด้านล่าง',
    location: 'หุ้มรอบรอยต่อระหว่างเบ้ากระดูกสะบักกับหัวกระดูกต้นแขน',
    measurements: 'ด้านล่างแคปซูล (Inferior pouch) หลวมที่สุดเพื่อให้ยกแขนเหนือศีรษะได้ แต่ก็เป็นจุดอ่อนที่ไหล่หลุดไปด้านหน้า-ล่างมากที่สุด (>95%)',
    substructures: ['Glenoid labrum (กระดูกอ่อนเพิ่มความลึกเบ้า)', 'Superior, Middle & Inferior glenohumeral ligaments', 'Subacromial bursa'],
    relations: ['scapula','humerus','rotator_cuff','deltoid'],
    vascular: {
      arterial: 'Circumflex humeral & Suprascapular arteries',
      venous: 'Circumflex humeral veins',
      lymphatic: 'Axillary lymph nodes',
      nerve: 'Axillary & Suprascapular nerves (Hilton law)',
      links: ['scapula','humerus','rotator_cuff']
    },
    physiology: { summary: 'ออกแบบให้แลกความมั่นคงบางส่วนเพื่อพิสัยการเคลื่อนไหว 3 แกนเกือบ 360° โดยผสานตัวล็อกสถิต (Labrum/Capsule) เข้ากับตัวล็อกพลวัต (Rotator cuff)', values: ['95% ของข้อไหล่หลุด เป็นแบบ Anterior-inferior dislocation'], simId: null },
    clinical: {
      conditions: ['Anterior shoulder dislocation (จากแขนกางและหมุนออกถูกกระแทก → เสี่ยง Bankart lesion ฉีก Labrum หน้า-ล่าง, Hill-Sachs lesion ยุบหัว Humerus และ Axillary nerve injury!)', 'Adhesive capsulitis ("Frozen shoulder" แคปซูลหดรัดอักเสบ ยก-หมุนไหล่ไม่ได้ทั้ง Active & Passive)', 'SLAP tear (ฉีกขอบ Labrum บนตรงจุดเกาะเอ็น Biceps)'],
      exam: 'ตรวจความรู้สึก Regimental badge area (Axillary n.) ก่อนและหลังดึงข้อไหล่เข้าที่เสมอ!',
      nl: 'NL Step 1–3: Anterior shoulder dislocation พบบ่อยที่สุด (>95%) เพราะด้านบน-หน้า-หลังมี Rotator cuff ค้ำไว้ แต่ด้านหน้า-ล่างมีจุดอ่อน · เสี่ยงบาดเจ็บ Axillary nerve สูงสุด'
    },
    etymology: { roots: ['ละติน labrum = ริมฝีปาก/ขอบวงแหวน', 'capsula = กล่องเล็ก'], related: ['Bankart lesion', 'Glenohumeral'] }
  }),

  /* ═══════════════════════════════════════════════════════════════
     16. NEWLY SEPARATED HIGH-YIELD REAL-MESH STRUCTURES (4 -> 118 TOTAL!)
     ═══════════════════════════════════════════════════════════════ */
  S({
    id: 'teeth_gingiva', fma: 'FMA:75152', system: 'skeletal', region: 'head', citizen: true,
    th: 'ฟันแท้ 32 ซี่และเหงือก (Teeth & Gingiva)', en: 'Permanent Dentition (32 Teeth) & Gingiva', la: 'Dentes permanentes et Gingiva',
    summary: 'ชุดฟันแท้ 32 ซี่ฝังในเบ้ากระดูกขากรรไกรบน–ล่าง ประกอบด้วยฟันตัด (Incisors 8), ฟันเขี้ยว (Canines 4), ฟันกรามน้อย (Premolars 8) และฟันกรามใหญ่ (Molars 12) เคลือบด้วยชั้นเคลือบฟัน Enamel ที่แข็งที่สุดในร่างกายมนุษย์',
    location: 'เรียงเป็นแนวโค้งในกระดูก Maxilla และ Mandible หุ้มฐานด้วยเนื้อเยื่อเหงือก (Gingiva)',
    measurements: 'สูตรฟันผู้ใหญ่ 2-1-2-3 ต่อจตุภาค (รวม 32 ซี่) · ชั้นเคลือบฟันเป็น Hydroxyapatite ~96%',
    substructures: ['Enamel (สารเคลือบฟันแข็งสุดในร่างกาย)', 'Dentin (เนื้อฟัน)', 'Dental Pulp (โพรงประสาทและหลอดเลือด)', 'Periodontal Ligament & Gingiva'],
    relations: ['mandible','skull_cranium','tongue_gustatory','salivary_glands'],
    vascular: {
      arterial: 'Superior & Inferior alveolar arteries (แขนง Maxillary artery)',
      venous: 'Pterygoid venous plexus & Facial vein',
      lymphatic: 'Submandibular & Submental lymph nodes',
      nerve: 'Trigeminal nerve: V2 (ฟันบน) และ V3 Inferior alveolar nerve (ฟันล่าง)',
      links: ['mandible','carotid_arteries']
    },
    physiology: { summary: 'บดเคี้ยวอาหารเพิ่มพื้นที่ผิวสัมผัสเอนไซม์ในน้ำลาย ช่วยการออกเสียงพยัญชนะชัดเจน และรักษารูปทรงโครงหน้าส่วนล่าง', values: ['ฟันน้ำนม: 20 ซี่', 'ฟันแท้: 32 ซี่', 'pH วิกฤตเคลือบฟันผุ: < 5.5'], simId: null },
    clinical: {
      conditions: ['โรคฟันผุ (Dental caries จากเชื้อ S. mutans สร้างกรด)', 'โรคเหงือกอักเสบและปริทันต์อักเสบ (Periodontitis — สัมพันธ์กับโรคหัวใจและเบาหวาน!)', 'ฟันคุดกรามซี่ที่ 3 (Impacted wisdom tooth เสี่ยงโดน Inferior alveolar nerve)', 'Ludwig angina (ติดเชื้อฟันกรามล่างลุกลามบวมอุดทางเดินหายใจ!)'],
      exam: 'ตรวจดัชนีฟันผุ DMFT ตรวจร่องเหงือกและภาพรังสี Panoramic X-Ray',
      nl: 'NL Step 1–2: ฟันบนเลี้ยงด้วย CN V2, ฟันล่างเลี้ยงด้วย CN V3 (Inferior alveolar nerve) · การติดเชื้อปลายรากฟันกรามล่างอาจลุกลามลง Submandibular space ก่อ Ludwig angina'
    },
    etymology: { roots: ['ละติน dens / กรีก odous = ฟัน', 'gingiva = เหงือก'], related: ['Dentistry', 'Periodontitis', 'Orthodontics'] },
    citizenInfo: {
      where: 'เรียงอยู่ในช่องปากทั้งแถวบนและแถวล่าง มีเหงือกสีชมพูโอบรัดแน่น',
      role: 'ช่วยกัด ฉีก และบดอาหารให้ละเอียดก่อนกลืน รวมถึงช่วยในการพูดออกเสียง',
      warnings: ['เสียวฟัน ปวดฟันตุบ ๆ โดยเฉพาะกลางคืน', 'เลือดออกตามไรฟันขณะแปรงฟันหรือเหงือกบวมแดง', 'มีกลิ่นปากเรื้อรังหรือฟันโยก'],
      care: 'แปรงฟันวันละ 2 ครั้งด้วยยาสีฟันผสมฟลูออไรด์ ใช้ไหมขัดฟันทุกคืน ลดน้ำตาล–น้ำอัดลม และขูดหินปูนตรวจฟันทุก 6 เดือน'
    }
  }),

  S({
    id: 'salivary_glands', fma: 'FMA:9597', system: 'digestive', region: 'head', citizen: true,
    th: 'ต่อมน้ำลายหลัก 3 คู่ (Salivary Glands)', en: 'Major Salivary Glands (Parotid · Submandibular · Sublingual)', la: 'Glandulae salivariae majores',
    summary: 'ต่อมมีท่อ 3 คู่ที่ผลิตน้ำลายวันละ 1–1.5 ลิตร ได้แก่ ต่อมน้ำลายหน้าใบหู (Parotid — น้ำใสล้วน), ต่อมใต้ขากรรไกร (Submandibular — ผลิตน้ำลายมากสุด ~70%) และต่อมใต้ลิ้น (Sublingual — เมือกลื่น)',
    location: 'หน้าใบหู (Parotid), ใต้ขอบขากรรไกรล่าง (Submandibular) และใต้พื้นลิ้น (Sublingual)',
    measurements: 'ปริมาณน้ำลาย ~1.0–1.5 ลิตร/วัน · pH ~6.5–7.4 · มีเอนไซม์ Salivary Amylase และ IgA',
    substructures: ['Parotid gland & Stensen duct (เปิดตรงฟันกรามบนซี่ที่ 2)', 'Submandibular gland & Wharton duct', 'Sublingual gland'],
    relations: ['mandible','tongue_gustatory','teeth_gingiva','masseter_temporalis'],
    vascular: {
      arterial: 'External carotid, Facial & Lingual arteries',
      venous: 'Retromandibular & Facial veins',
      lymphatic: 'Parotid & Submandibular lymph nodes',
      nerve: 'Parasympathetic: Parotid รับจาก CN IX (Glossopharyngeal) · Submandibular/Sublingual รับจาก CN VII (Chorda tympani)',
      links: ['tongue_gustatory','carotid_arteries']
    },
    physiology: { summary: 'หลั่งเอนไซม์ Salivary Amylase (Ptyalin) เริ่มย่อยแป้งตั้งแต่ในปาก หลั่ง Lysozyme และ Secretory IgA ฆ่าเชื้อโรค และไบคาร์บอเนตช่วยปรับกรดป้องกันฟันผุ', values: ['อัตราหลั่งน้ำลาย: 1.0–1.5 L/day', 'Submandibular สร้าง ~70% ขณะพัก'], simId: null },
    clinical: {
      conditions: ['คางทูม (Mumps — ไวรัสทำต่อม Parotid บวมปวดและอาจลามอัณฑะอักเสบ)', 'นิ่วท่อน้ำลาย (Sialolithiasis — พบบ่อยสุดใน Submandibular/Wharton duct ปวดบวมเวลากินข้าว!)', 'เนื้องอก Pleomorphic adenoma ในต่อม Parotid (ระวังเส้นประสาทใบหน้า CN VII ที่วิ่งแทรกกลางต่อม!)', 'กลุ่มอาการปากแห้งตาแห้ง Sjögren syndrome'],
      exam: 'คลำต่อมหน้าหูและใต้คาง สังเกตรูเปิดท่อ Stensen duct ข้างกระพุ้งแก้มและ Wharton duct ใต้ลิ้น',
      nl: 'NL Step 1–2: เส้นประสาทใบหน้า (CN VII) วิ่งผ่านเนื้อต่อม Parotid แต่ไม่ได้สั่งหลั่งน้ำลายให้ Parotid (CN IX เป็นตัวสั่งหลั่ง!) · นิ่วน้ำลายพบบ่อยสุดที่ Submandibular duct'
    },
    etymology: { roots: ['กรีก para = ข้าง + otis = หู (Parotid)', 'ละติน saliva = น้ำลาย'], related: ['Sialolithiasis', 'Parotitis'] },
    citizenInfo: {
      where: 'อยู่บริเวณข้างแก้มหน้าใบหู ใต้ขากรรไกรล่าง และใต้ลิ้นทั้งซ้าย–ขวา',
      role: 'สร้างน้ำลายช่วยคลุกเคล้าอาหาร เริ่มย่อยแป้ง ปกป้องฟันจากกรด และฆ่าเชื้อโรคในช่องปาก',
      warnings: ['แก้มหรือใต้คางบวมปวดมากขึ้นทุกครั้งที่กินของเปรี้ยวหรือเริ่มเคี้ยวอาหาร', 'คลำพบก้อนแข็งไม่เจ็บหน้าใบหูหรือมุมกราม', 'ปากแห้งคอแห้งมากตลอดเวลา'],
      care: 'ดื่มน้ำสะอาดให้เพียงพอ รักษาความสะอาดช่องปาก และฉีดวัคซีน MMR ป้องกันโรคคางทูม'
    }
  }),

  S({
    id: 'appendix', fma: 'FMA:14542', system: 'digestive', region: 'abdomen', citizen: true,
    th: 'ไส้ติ่ง (Vermiform Appendix)', en: 'Vermiform Appendix', la: 'Appendix vermiformis',
    summary: 'ท่อปลายตันรูปตัวหนอนขนาดเล็กที่ยื่นออกจากกระเปาะลำไส้ใหญ่ส่วนต้น (Cecum) อุดมด้วยเนื้อเยื่อน้ำเหลือง (GALT) และทำหน้าที่เป็น "บ้านปลอดภัย (Safe house)" เก็บสำรองแบคทีเรียจุลินทรีย์ดีของลำไส้หลังอาการท้องเสีย',
    location: 'ท้องน้อยด้านขวา (Right Lower Quadrant) ตรงตำแหน่ง McBurney point (1/3 จาก ASIS ไปสะดือ)',
    measurements: 'ยาวเฉลี่ย 6–10 ซม. · เส้นผ่านศูนย์กลาง ~5–7 มม.',
    substructures: ['Base of appendix (จุดบรรจบ Taeniae coli 3 เส้น)', 'Meso-appendix (เยื่อแขวนพร้อม Appendicular artery)', 'Lymphoid follicles ในผนัง'],
    relations: ['large_intestine','small_intestine','celiac_mesenteric_artery','pelvic_girdle'],
    vascular: {
      arterial: 'Appendicular artery (แขนงปลายตันจาก Ileocolic artery → Superior mesenteric a.)',
      venous: 'Appendicular vein → Ileocolic vein → Superior mesenteric vein → Portal vein',
      lymphatic: 'Ileocolic lymph nodes',
      nerve: 'T10 visceral afferent (จึงปวดรอบสะดือก่อน!) → เมื่ออักเสบทะลุเยื่อบุช่องท้องจะย้ายมาเจ็บแหลมที่ท้องน้อยขวา (Somatic pain)',
      links: ['large_intestine','celiac_mesenteric_artery']
    },
    physiology: { summary: 'สร้างเม็ดเลือดขาวและแอนติบอดี IgA ช่วยฝึกภูมิคุ้มกันลำไส้ และเก็บสำรองจุลินทรีย์ประจำถิ่น (Microbiome) เพื่อฟื้นฟูสมดุลลำไส้หลังการติดเชื้อ', values: ['ตำแหน่งตรวจ: McBurney point (RLQ)', 'ระดับประสาท Visceral pain: T10 (รอบสะดือ)'], simId: null },
    clinical: {
      conditions: ['ไส้ติ่งอักเสบเฉียบพลัน (Acute appendicitis — เกิดจากเศษอุจจาระแข็ง Fecalith หรือต่อมน้ำเหลืองบวมอุดตัน → หากแตกเสี่ยงเยื่อบุช่องท้องอักเสบติดเชื้อในกระแสเลือด!)', 'เนื้องอก Carcinoid tumor ของไส้ติ่ง'],
      exam: 'กดเจ็บตรง McBurney point, Rebound tenderness (กดแล้วปล่อยเจ็บ), Rovsing sign (กดซ้ายเจ็บขวา), Psoas sign และ Obturator sign',
      nl: 'NL Step 1–3: อาการคลาสสิกไส้ติ่งอักเสบคือปวดตื้อรอบสะดือ (T10 visceral pain) + เบื่ออาหาร/คลื่นไส้ แล้วย้ายมาปวดแหลมที่ RLQ (McBurney point) เมื่ออักเสบสัมผัส Parietal peritoneum'
    },
    etymology: { roots: ['ละติน vermis = หนอน + forma = รูปร่าง', 'appendix = ส่วนห้อยต่อ'], related: ['Appendectomy', 'Appendicitis'] },
    citizenInfo: {
      where: 'อยู่บริเวณท้องน้อยด้านขวา ลึกใต้จุดกึ่งกลางระหว่างสะดือกับกระดูกสะโพกขวา',
      role: 'ช่วยเสริมภูมิคุ้มกันลำไส้และเก็บสำรองจุลินทรีย์ดีของร่างกาย (แต่หากอักเสบสามารถผ่าตัดออกได้โดยใช้ชีวิตตามปกติ)',
      warnings: ['ปวดท้องเริ่มจากรอบสะดือแล้วย้ายลงมาปวดรุนแรงที่ท้องน้อยขวา', 'มีไข้ เบื่ออาหาร คลื่นไส้ อาเจียน กดท้องน้อยขวาแล้วสะดุ้งเจ็บ'],
      care: 'ห้ามกินยาถ่ายหรือประคบร้อนหากสงสัยไส้ติ่งอักเสบ ให้รีบไปโรงพยาบาลเพื่อประเมินก่อนไส้ติ่งแตก!'
    }
  }),

  S({
    id: 'tonsils', fma: 'FMA:9610', system: 'lymphatic', region: 'head', citizen: true,
    th: 'ต่อมทอนซิลเพดานปาก (Palatine Tonsils)', en: 'Palatine Tonsils (Waldeyer Ring)', la: 'Tonsilla palatina',
    summary: 'คู่ต่อมเนื้อเยื่อน้ำเหลืองด่านหน้า 2 ข้างช่องคอ (ส่วนหนึ่งของวงแหวนภูมิคุ้มกัน Waldeyer ring) มีร่องเว้าลึก (Tonsillar crypts) คอยดักจับไวรัสและแบคทีเรียที่ผ่านเข้ามาทางปากและจมูกเพื่อสร้างภูมิคุ้มกันตั้งแต่เด็ก',
    location: 'แอ่งทอนซิล (Tonsillar fossa) ระหว่างซุ้มเพดานปากหน้า–หลัง (Palatoglossal & Palatopharyngeal arches) ทั้งซ้าย–ขวา',
    measurements: 'ขนาดปกติ ~2 × 1.5 ซม. (โตเด่นในเด็กวัย 4–10 ปี และค่อย ๆ ยุบเล็กลงเมื่อเป็นผู้ใหญ่)',
    substructures: ['Tonsillar crypts (ร่องดักจับแอนติเจน)', 'Germinal centers (ศูนย์สร้าง B-cells)', 'Peritonsillar capsule'],
    relations: ['tongue_gustatory','larynx','lymph_nodes','carotid_arteries'],
    vascular: {
      arterial: 'Tonsillar branch ของ Facial artery (และแขนง Lingual, Ascending pharyngeal arteries)',
      venous: 'External palatine vein (Paratonsillar vein — จุดเลือดออกสำคัญหลังผ่าตัดทอนซิล!)',
      lymphatic: 'Jugulodigastric (Tonsillar) lymph node ใต้ขากรรไกร',
      nerve: 'Glossopharyngeal nerve (CN IX) — จึงอาจปวดร้าวไปที่หูเวลาคอเจ็บ (Referred otalgia!)',
      links: ['lymph_nodes','carotid_arteries']
    },
    physiology: { summary: 'ดักจับเชื้อโรคที่ผ่านเข้าทางเดินอาหาร–ทางเดินหายใจส่วนต้นเพื่อนำเสนอต่อเม็ดเลือดขาว T/B lymphocytes สร้างแอนติบอดี IgA และ IgG', values: ['เกณฑ์แยกเชื้อแบคทีเรีย Strep A: Centor Score (ไข้ · ไม่มีไอ · จุดหนอง · ต่อมคอโต)'], simId: null },
    clinical: {
      conditions: ['ทอนซิลอักเสบเฉียบพลันจากเชื้อแบคทีเรีย Group A Streptococcus (ระวังภาวะแทรกซ้อนไข้รูมาติกทำลายลิ้นหัวใจและไตอักเสบ PSGN!)', 'ฝีรอบทอนซิล (Peritonsillar abscess / Quinsy — ลิ้นไก่เอียง อ้าปากไม่ออก เสียงอู้อี้คล้ายอมเผือกร้อน!)', 'ทอนซิลโตอุดกั้นทางเดินหายใจในเด็ก (Pediatric OSA นอนกรนหยุดหายใจ)', 'นิ่วทอนซิล (Tonsilloliths ก้อนขาวมีกลิ่นเหม็นในร่องทอนซิล)'],
      exam: 'ส่องไฟดูขนาดทอนซิล (Grade 1+ ถึง 4+ kissing tonsils) จุดหนองสีขาว (Exudate) ตำแหน่งลิ้นไก่ และคลำต่อมน้ำเหลืองคอหน้า',
      nl: 'NL Step 1–3: ฝีรอบทอนซิล (Peritonsillar abscess) ลิ้นไก่จะเบี่ยงหนีไปฝั่งปกติ (contralateral deviation) · CN IX เลี้ยงทอนซิลและหูชั้นกลางจึงเกิดปวดร้าวหูหลังผ่าทอนซิลได้'
    },
    etymology: { roots: ['ละติน tonsilla = เสาหลักผูกเรือ/ต่อมข้างคอ', 'palatum = เพดานปาก'], related: ['Tonsillitis', 'Tonsillectomy', 'Waldeyer ring'] },
    citizenInfo: {
      where: 'อยู่ด้านซ้ายและขวาของโคนลิ้นไก่ด้านในลำคอ มองเห็นได้เวลาอ้าปากกว้าง',
      role: 'ทำหน้าที่เป็นด่านตรวจจับเชื้อโรคด่านแรกที่เข้ามาทางปากและจมูกเพื่อกระตุ้นระบบภูมิคุ้มกัน',
      warnings: ['เจ็บคอรุนแรง กลืนลำบาก มีไข้สูงและเห็นจุดหนองขาวบนทอนซิล', 'อ้าปากไม่ขึ้น เสียงเปลี่ยนอู้อี้ หรือลิ้นไก่เบี้ยวเอียงข้างเดียว', 'เด็กนอนกรนดังสะดุ้งตื่นหรือหยุดหายใจขณะหลับ'],
      care: 'ดื่มน้ำอุ่น กลั้วคอน้ำเกลือ พักผ่อนเพียงพอ และหากแพทย์วินิจฉัยติดเชื้อแบคทีเรียต้องกินยาปฏิชีวนะให้ครบตามสั่งเพื่อป้องกันโรคหัวใจรูมาติก'
    }
  }),

  S({
    id: 'capillary_beds', fma: 'FMA:63194', system: 'arteries', region: 'thorax', core: true, citizen: true,
    microLink: { href: 'histology.html#specimen=capillary_bed', label: '🔬 ซูมเจาะลึกระดับเซลล์: โครงข่ายหลอดเลือดฝอย & เม็ดเลือดแดงไหลสด (3D) →' },
    th: 'โครงข่ายหลอดเลือดแดงฝอย (Capillary Beds)', en: 'Microvascular Capillary Beds (Arterioles → Capillaries → Venules)', la: 'Rete capillare',
    summary: 'โครงข่ายหลอดเลือดขนาดจิ๋วที่สุดในร่างกายที่เชื่อมปลายหลอดเลือดแดงเล็ก (Arteriole) เข้ากับหลอดเลือดดำเล็ก (Venule) ผนังบางเพียงเซลล์เอนโดทีเลียมชั้นเดียว เป็นจุดเดียวที่เกิดการแลกเปลี่ยนออกซิเจน (O₂), คาร์บอนไดออกไซด์ (CO₂), กลูโคส, ฮอร์โมน และของเสียเข้าสู่ทุกเซลล์ทั่วร่างกาย (แสดง 6 เขตสำคัญ: สมอง · กล้ามเนื้อหัวใจ · ปอด · ตับ · ไต · ปลายนิ้วมือและเท้า)',
    location: 'แทรกซึมทั่วเนื้อเยื่อเกือบทุกอวัยวะ (ยกเว้นกระจกตา เลนส์ตา และกระดูกอ่อน) โดยหนาแน่นสูงสุดในกล้ามเนื้อหัวใจ สมอง ปอด ตับ ไต และปลายนิ้ว',
    measurements: 'เส้นผ่านศูนย์กลาง 5–10 µm (พอดีเม็ดเลือดแดงเรียงเดี่ยว) · ความยาวรวม ~100,000 กม. · พื้นที่ผิวแลกเปลี่ยน 600–1,000 ตร.ม.',
    substructures: [
      'Continuous capillaries — ผนังทึบแน่น พบที่สมอง (Blood–Brain Barrier), ปอด และกล้ามเนื้อ',
      'Fenestrated capillaries — ผนังมีรูพรุนกรองเร็ว พบที่ไต (Glomerulus), ลำไส้เล็ก และต่อมไร้ท่อ',
      'Sinusoidal (Discontinuous) capillaries — ช่องเปิดกว้างให้เซลล์ผ่านได้ พบที่ตับ ม้าม และไขกระดูก',
      'Precapillary sphincters — หูรูดกล้ามเนื้อเรียบเปิด–ปิดปรับเลือดตามความต้องการออกซิเจนเฉพาะที่',
      'Digital capillary loops — ห่วงหลอดเลือดฝอยปลายนิ้ว (ตำแหน่งวัด Capillary Refill Time & SpO₂)'
    ],
    relations: ['heart_left_ventricle','coronary_arteries','right_lung','liver','right_kidney','frontal_lobe','radial_ulnar_artery'],
    vascular: {
      arterial: 'รับเลือดแดงแรงดันต่ำลงมาจาก Terminal arterioles (ความดัน ~30–35 mmHg ฝั่งขาเข้า)',
      venous: 'รวมเลือดดำที่ปล่อย O₂ แล้วเข้าสู่ Postcapillary venules (~12–15 mmHg ฝั่งขาออก)',
      lymphatic: 'ท่อน้ำเหลืองฝอยข้างเคียงดูดซับน้ำคั่งส่วนเกิน (~3 ลิตร/วัน) กลับเข้าสู่ระบบไหลเวียน',
      nerve: 'Autonomic sympathetic tone คุม Arterioles + Local metabolic autoregulation (Adenosine, NO, CO₂, H⁺) คุม Precapillary sphincters',
      links: ['coronary_arteries','aortic_arch','superior_vena_cava','thoracic_duct']
    },
    physiology: {
      summary: 'การแลกเปลี่ยนน้ำและสารผ่านผนังหลอดเลือดฝอยควบคุมโดยสมดุลแรงสตาร์ลิง (Starling Forces): แรงดันอุทกสถิต (Pc) ดันน้ำออกฝั่งแดง ส่วนแรงดันออนโคติกจากโปรตีนอัลบูมิน (πc) ดึงน้ำกลับฝั่งดำ ขณะที่เม็ดเลือดแดงต้องบีบตัวเรียงแถวเดี่ยวช้า ๆ (~0.5–1 มม./วินาที) เพื่อให้มีเวลาปล่อย O₂ เต็มที่',
      values: ['ความดันขาเข้า (Arterial end): ~32 mmHg · ขาออก (Venous end): ~15 mmHg', 'ความเร็วเลือดไหล: 0.3–1.0 มม./วินาที (ช้าสุดในร่างกายเพื่อแลกเปลี่ยนก๊าซ)', 'Capillary Refill Time (CRT) ปกติ: < 2 วินาที'],
      simId: 'cardiac'
    },
    clinical: {
      conditions: [
        'ภาวะช็อกและเลือดเลี้ยงส่วนปลายลดลง (Capillary Refill Time > 2 วินาที ปลายมือเท้าเย็นซีด)',
        'โรคหลอดเลือดฝอยเสื่อมจากเบาหวาน (Diabetic microangiopathy — จอประสาทตาเสื่อม ไตวาย ปลายประสาทชา)',
        'ภาวะหลอดเลือดฝอยรั่วในภาวะติดเชื้อรุนแรง (Septic shock capillary leak & ARDS น้ำท่วมปอด)',
        'โรคเรย์โนด์ (Raynaud phenomenon — หลอดเลือดฝอยปลายนิ้วหดเกร็งจนนิ้วซีดขาว→ม่วง→แดงเมื่อโดนเย็น)',
        'จุดเลือดออกใต้ผิวหนัง (Petechiae — กดไม่จางจากหลอดเลือดฝอยแตกหรือเกล็ดเลือดต่ำ เช่น ไข้เลือดออก)'
      ],
      exam: 'กดปลายเล็บ 5 วินาทีแล้วปล่อยจับเวลา Capillary Refill Time (ปกติ < 2 วิ) · ส่องจอประสาทตาดูหลอดเลือดฝอยจริงด้วย Ophthalmoscope · วัดออกซิเจนปลายนิ้ว (Pulse Oximeter)',
      nl: 'NL Step 1–3: แรงต้านทานหลอดเลือดรวม (TPR) ส่วนใหญ่อยู่ที่ Arterioles (กฎ Poiseuille R ∝ 1/r⁴) แต่พื้นที่หน้าตัดรวมมากที่สุดและความเร็วไหลช้าที่สุดอยู่ที่ Capillaries! · ภาวะอัลบูมินต่ำ (Nephrotic/ตับแข็ง) ลด πc ทำให้เกิดอาการบวม (Edema)'
    },
    etymology: { roots: ['ละติน capillus = เส้นผม (เล็กบางดุจเส้นผม)'], related: ['Capillary refill', 'Microangiopathy', 'Angiogenesis'] },
    citizenInfo: {
      where: 'กระจายทั่วร่างกายทุกอวัยวะ ตั้งแต่มันสมอง หัวใจ ปอด ตับ ไต ไปจนถึงปลายนิ้วมือและนิ้วเท้า',
      role: 'เป็นจุดส่งออกซิเจน สารอาหาร และเก็บของเสียให้ทุกเซลล์ในร่างกาย โดยเม็ดเลือดแดงต้องต่อแถวเรียงเดี่ยวไหลผ่านทีละเม็ด',
      warnings: ['ปลายนิ้วมือ–เท้าซีดคล้ำ เย็นผิดปกติ หรือกดเล็บแล้วสีชมพูกลับมาช้าเกิน 2 วินาที', 'มีจุดเลือดออกสีแดงเล็ก ๆ ใต้ผิวหนัง (กดไม่จาง) หรือฟกช้ำง่าย', 'เบาหวานคุมไม่ได้จนตามัว ชาปลายเท้า หรือปัสสาวะเป็นฟอง (หลอดเลือดฝอยเสื่อม)'],
      care: 'คุมระดับน้ำตาล ความดัน และไขมันในเลือด งดบุหรี่ (นิโคตินทำให้หลอดเลือดฝอยหดตีบ) และออกกำลังกายแอโรบิกสม่ำเสมอเพื่อกระตุ้นการสร้างหลอดเลือดฝอยใหม่'
    }
  }),
  S({
    id: 'adipose_tissue', fma: 'FMA:20110', system: 'integumentary', region: 'abdomen', core: false, citizen: true,
    microLink: { href: 'histology.html#specimen=skin', label: '🔬 ดูชั้นไขมันใต้ผิวหนังระดับจุลภาค (3D) →' },
    th: 'เนื้อเยื่อไขมัน (Adipose Tissue)', en: 'Adipose Tissue (Subcutaneous & Visceral Fat)', la: 'Textus adiposus',
    summary: 'เนื้อเยื่อเกี่ยวพันที่เซลล์ไขมัน (Adipocytes) รวมกันเป็นพูสีเหลือง คั่นด้วยผนังพังผืดบาง ๆ ทำหน้าที่เก็บพลังงาน กันความร้อน รองรับแรงกระแทก และหลั่งฮอร์โมน',
    location: 'ใต้ผิวหนังทั่วตัว (หนาที่หน้าท้อง สะโพก ก้น และต้นขา บางที่หลังมือ หลังเท้า และหนังศีรษะ) และในช่องอก–ช่องท้อง เช่น รอบไต บนผิวหัวใจ ในเยื่อแขวนลำไส้ และโอเมนตัม',
    measurements: 'สัดส่วนต่อน้ำหนักตัวในผู้ใหญ่ทั่วไปโดยประมาณ: ชาย 15–25% · หญิง 25–35% · ให้พลังงาน ~9 กิโลแคลอรีต่อไขมันบริสุทธิ์ 1 กรัม · ความหนาในโมเดลเป็นค่าประมาณ แต่ละคนต่างกันมาก',
    substructures: [
      'Subcutaneous fat — ไขมันใต้ผิวหนัง เป็นไขมันส่วนใหญ่ของร่างกาย',
      'Perirenal fat — ไขมันหุ้มไตและต่อมหมวกไต ช่วยพยุงและกันกระแทก',
      'Epicardial fat — ไขมันบนผิวหัวใจ อยู่ตามร่องที่หลอดเลือดหัวใจทอดผ่าน',
      'Mesenteric fat — ไขมันในเยื่อแขวนลำไส้ ล้อมหลอดเลือดที่เลี้ยงลำไส้',
      'White / Brown adipose — ไขมันขาวเก็บพลังงาน ไขมันน้ำตาลเผาผลาญสร้างความร้อน (เด่นในทารก)'
    ],
    relations: ['right_kidney', 'coronary_arteries', 'small_intestine', 'mammary_glands'],
    physiology: {
      summary: 'หลังอาหาร อินซูลินกระตุ้นให้เก็บไตรกลีเซอไรด์ ช่วงอดอาหารหรือออกกำลังกาย แคทีโคลามีนกระตุ้นการสลายเป็นกรดไขมันอิสระและกลีเซอรอล เซลล์ไขมันยังหลั่ง Leptin (ลดความอยากอาหาร) และ Adiponectin (เพิ่มความไวต่ออินซูลิน)',
      values: ['Leptin เพิ่มตามปริมาณไขมัน', 'Adiponectin มักลดลงเมื่อไขมันช่องท้องมาก', 'เอสโตรเจนทำให้หญิงสะสมที่สะโพกและต้นขามากกว่า ชายมักสะสมที่หน้าท้อง']
    },
    clinical: {
      conditions: [
        'โรคอ้วนลงพุงและ Metabolic syndrome (ไขมันช่องท้องสัมพันธ์กับเบาหวานชนิดที่ 2 และโรคหัวใจ)',
        'Lipoma — ก้อนไขมันชนิดไม่ร้าย นุ่ม ขยับได้ใต้ผิวหนัง',
        'Lipodystrophy — ไขมันกระจายตัวผิดปกติ หรือเป็นก้อนจากการฉีดอินซูลินซ้ำที่เดิม',
        'Panniculitis — การอักเสบของชั้นไขมันใต้ผิวหนัง เช่น Erythema nodosum'
      ],
      exam: 'วัดรอบเอวและดัชนีมวลกาย (BMI) · วัดความหนาของชั้นไขมันด้วย Skinfold caliper · CT/MRI แยกไขมันใต้ผิวหนังกับไขมันช่องท้อง',
      nl: 'NL Step 1–3: Hormone-sensitive lipase ถูกยับยั้งด้วยอินซูลินและกระตุ้นด้วยแคทีโคลามีน · บน CT ไขมันมีค่าประมาณ −100 HU · ฉีดยา Subcutaneous ที่หน้าท้องหรือต้นขา และหมุนเวียนตำแหน่ง'
    },
    etymology: { roots: ['ละติน adeps = ไขมันสัตว์'], related: ['Adipocyte', 'Adiponectin', 'Lipoma'] },
    citizenInfo: {
      where: 'ใต้ผิวหนังทั่วร่างกาย และรอบอวัยวะภายใน เช่น ไต หัวใจ และลำไส้',
      role: 'เก็บพลังงานสำรอง ช่วยให้ร่างกายอบอุ่น กันกระแทก และสร้างฮอร์โมนควบคุมความหิว',
      warnings: ['รอบเอวเกินเกณฑ์คนเอเชีย: ชายตั้งแต่ 90 ซม. หญิงตั้งแต่ 80 ซม.', 'ก้อนใต้ผิวหนังที่โตเร็ว แข็ง เจ็บ หรือขยับไม่ได้ ควรให้แพทย์ตรวจ'],
      care: 'กินอาหารพอดี ลดน้ำตาลและของทอด ออกกำลังกายแบบแอโรบิกร่วมกับฝึกกล้ามเนื้อ และนอนให้พอ'
    }
  })
];

/* Index lookup map */
window.ATLAS_STRUCT_MAP = {};
window.ATLAS_STRUCTURES.forEach(s => { window.ATLAS_STRUCT_MAP[s.id] = s; });
window.ATLAS_SYS_MAP = {};
window.ATLAS_SYSTEMS.forEach(s => { window.ATLAS_SYS_MAP[s.id] = s; });
