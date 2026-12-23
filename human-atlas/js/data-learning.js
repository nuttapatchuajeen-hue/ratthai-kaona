/* ═══════════════════════════════════════════════════════════════════════════
   data-learning.js — เนื้อหาการเรียนรู้เชิงลึก:
     1. พื้นฐานท่ากายวิภาค ระนาบ คำบอกทิศทาง และพจนานุกรมรากศัพท์
     2. บทเรียนเชื่อมโยง 12 ชุด (50 ขั้นตอน 3 มิติ พร้อมมุมกล้องและอวัยวะเป้าหมาย)
     3. ห้องเรียนสรีรวิทยา 15 ระบบ (กลไก ป้อนกลับ ค่าปกติ สมการ เชื่อม Simulator)
     4. คลังโจทย์คลินิกและเตรียมสอบใบประกอบวิชาชีพ (36 ข้อ ครอบคลุม 15 ระบบ)
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

window.ATLAS_FOUNDATIONS = {
  position: {
    th: 'ท่ากายวิภาคมาตรฐาน (Anatomical Position)',
    en: 'Standard Anatomical Position',
    desc: 'ยืนตรง หน้าตรงตามองไปข้างหน้า แขนแนบลำตัว หงายฝ่ามือไปด้านหน้า (นิ้วโป้งชี้ออกด้านนอก) เท้าชิดปลายเท้าชี้ตรง — ทุกคำบอกทิศทาง "ซ้าย" และ "ขวา" ในกายวิภาคศาสตร์หมายถึงซ้ายและขวาของ "เจ้าของร่างกาย" เสมอ ไม่ใช่ฝั่งของผู้มอง'
  },
  planes: [
    { id: 'sagittal', th: 'ระนาบแบ่งซ้าย–ขวา (Sagittal Plane)', en: 'Sagittal Plane', desc: 'ตัดตามแนวดิ่งแบ่งร่างกายเป็นซีกซ้ายและซีกขวา (Midsagittal = ผ่ากลางพอดี · Parasagittal = เยื้องข้าง) เหมาะดูแนวกระดูกสันหลัง ก้านสมอง และหลอดเลือดใหญ่', sliceKey: 'sagittal' },
    { id: 'coronal',  th: 'ระนาบแบ่งหน้า–หลัง (Coronal / Frontal Plane)', en: 'Coronal Plane', desc: 'ตัดตามแนวดิ่งขนานหน้าผาก แบ่งเป็นส่วนหน้า (Anterior) และส่วนหลัง (Posterior) เหมาะดูปอดทั้งสองข้าง หัวใจ ตับ และไตพร้อมกัน', sliceKey: 'coronal' },
    { id: 'axial',    th: 'ระนาบตัดขวาง (Axial / Transverse Plane)', en: 'Axial / Transverse Plane', desc: 'ตัดตามแนวนอนแบ่งเป็นส่วนบน (Superior) และส่วนล่าง (Inferior) เป็นมุมมองมาตรฐานหลักของภาพสแกน CT และ MRI โดยมองจากปลายเท้าขึ้นไป (ซ้ายของภาพ = ขวาของผู้ป่วย)', sliceKey: 'axial' }
  ],
  directions: [
    { pair: 'Anterior (Ventral) ↔ Posterior (Dorsal)', th: 'ด้านหน้า ↔ ด้านหลัง', ex: 'กระดูกสันอกอยู่ Anterior ต่อหัวใจ · หลอดอาหารอยู่ Posterior ต่อหลอดลม' },
    { pair: 'Superior (Cranial) ↔ Inferior (Caudal)', th: 'ด้านบน (ใกล้ศีรษะ) ↔ ด้านล่าง (ใกล้เท้า)', ex: 'ปอดอยู่ Superior ต่อกะบังลม · ตับอยู่ Inferior ต่อกะบังลมขวา' },
    { pair: 'Medial ↔ Lateral', th: 'ชิดแนวกึ่งกลาง ↔ ห่างแนวกึ่งกลาง', ex: 'กระดูก Ulna อยู่ Medial · กระดูก Radius อยู่ Lateral (ในท่าหงายฝ่ามือ)' },
    { pair: 'Proximal ↔ Distal', th: 'ใกล้โคนแขนขา ↔ ไกลโคนแขนขา', ex: 'ข้อศอกอยู่ Proximal ต่อข้อมือ · ปลายนิ้วอยู่ Distal ต่อฝ่ามือ' },
    { pair: 'Superficial ↔ Deep', th: 'ตื้น (ใกล้ผิว) ↔ ลึก (เข้าใน)', ex: 'ผิวหนังอยู่ Superficial · กล้ามเนื้อและกระดูกอยู่ Deep' },
    { pair: 'Ipsilateral ↔ Contralateral', th: 'ข้างเดียวกัน ↔ ข้างตรงข้าม', ex: 'สมองน้อยคุมการเคลื่อนไหว Ipsilateral · สมองใหญ่คุมแขนขา Contralateral' }
  ],
  roots: [
    { root: 'Cardi- / Cor', origin: 'กรีก / ละติน', meaning: 'หัวใจ', ex: 'Cardiology, Myocardium, Coronary, Precordial' },
    { root: 'Pulm- / Pneum-', origin: 'ละติน / กรีก', meaning: 'ปอด / ลมหายใจ', ex: 'Pulmonary, Pneumonia, Pneumothorax, Dyspnea' },
    { root: 'Hepat-', origin: 'กรีก', meaning: 'ตับ', ex: 'Hepatitis, Hepatomegaly, Hepatic portal vein' },
    { root: 'Nephr- / Ren-', origin: 'กรีก / ละติน', meaning: 'ไต', ex: 'Nephron, Nephrolithiasis, Renal, Adrenal' },
    { root: 'Neur- / Encephal-', origin: 'กรีก', meaning: 'ประสาท / สมอง', ex: 'Neurology, Encephalitis, Hydrocephalus' },
    { root: 'Gastr- / Enter-', origin: 'กรีก', meaning: 'กระเพาะ / ลำไส้', ex: 'Gastritis, Gastroenterology, Mesentery' },
    { root: 'Osteo- / Chondr-', origin: 'กรีก', meaning: 'กระดูก / กระดูกอ่อน', ex: 'Osteoporosis, Costochondritis, Chondrocyte' },
    { root: 'Myo- / Sarco-', origin: 'กรีก', meaning: 'กล้ามเนื้อ', ex: 'Myocardium, Myopathy, Sarcomere' },
    { root: 'Hema- / Angi- / Vas-', origin: 'กรีก / ละติน', meaning: 'เลือด / หลอดเลือด', ex: 'Hematoma, Angiography, Vasoconstriction' },
    { root: 'Hyster- / Salping- / Oophor-', origin: 'กรีก', meaning: 'มดลูก / ท่อนำไข่ / รังไข่', ex: 'Hysterectomy, Salpingitis, Oophorectomy' },
    { root: '-ectomy / -otomy / -ostomy', origin: 'กรีก', meaning: 'ตัดออก / ผ่าเปิด / เปิดรูถาวร', ex: 'Appendectomy, Thoracotomy, Tracheostomy' },
    { root: 'Hyper- / Hypo- / Brady- / Tachy-', origin: 'กรีก', meaning: 'มาก / น้อย / ช้า / เร็ว', ex: 'Hypertension, Hypoglycemia, Bradycardia, Tachypnea' }
  ]
};

/* ═══════════════════════════════════════════════════════════════════════════
   12 CONNECTED GUIDED LESSONS (Multi-step 3D Tours)
   disciplines: 'all' | 'med' | 'nurse' | 'pt' | 'pharm'
   ═══════════════════════════════════════════════════════════════════════════ */
window.ATLAS_LESSONS = [
  {
    id: 'circulation',
    num: '01',
    th: 'หนึ่งวงจร สองปั๊ม: เส้นทางเลือดผ่านหัวใจและปอด',
    en: 'One Circuit, Two Pumps: Pulmonary & Systemic Flow',
    disciplines: ['med','nurse','pharm'],
    duration: '6 ขั้นตอน · ~6 นาที',
    summary: 'ติดตามเม็ดเลือดแดงหนึ่งหยดตั้งแต่เข้าหัวใจห้องบนขวา ไปฟอกที่ปอด กลับเข้าซีกซ้าย และพุ่งออกสู่เอออร์ตาเลี้ยงทั่วร่างกาย',
    steps: [
      {
        title: '1. ประตูรับเลือดดำ: SVC, IVC และห้องบนขวา',
        systems: ['heart','veins'], focus: 'heart_right_atrium', highlight: ['heart_right_atrium','superior_vena_cava','inferior_vena_cava'],
        cam: [-0.22, 1.33, 0.56], target: [0.02, 1.32, 0.02], explode: 0,
        body: 'เลือดที่ใช้แล้วจากครึ่งบน (ผ่าน SVC) และครึ่งล่างของร่างกาย (ผ่าน IVC) ไหลรวมเข้าสู่หัวใจห้องบนขวา (Right Atrium) ซึ่งเป็นที่ตั้งของ SA node คอยส่งสัญญาณไฟฟ้าให้หัวใจเต้นสม่ำเสมอ',
        clinical: 'ความดันในห้องบนขวา (CVP) สะท้อนขึ้นมาที่หลอดเลือดดำคอ (JVP) จึงใช้ประเมินภาวะน้ำเกินและหัวใจวายขวาได้ข้างเตียง',
        prompt: 'เหตุใดภาวะหัวใจวายซีกขวาจึงทำให้ทั้งหลอดเลือดดำคอโป่ง ตับโต และขาบวม?'
      },
      {
        title: '2. ปั๊มซีกขวาแรงดันต่ำ: ห้องล่างขวาและหลอดเลือดปอด',
        systems: ['heart','arteries','respiratory'], focus: 'heart_right_ventricle', highlight: ['heart_right_ventricle','pulmonary_artery','heart_valves'],
        cam: [0.16, 1.34, 0.56], target: [0.02, 1.33, 0.02], explode: 0.1,
        body: 'เลือดผ่านลิ้น Tricuspid ลงสู่ห้องล่างขวาซึ่งผนังบางเพียง 3–5 มม. แล้วบีบผ่านลิ้น Pulmonary เข้าสู่หลอดเลือดแดงพัลโมนารีด้วยแรงดันเพียง ~25 mmHg เพื่อไม่ให้ทำลายผนังฝอยถุงลมที่บอบบาง',
        clinical: 'ลิ่มเลือดจากขาที่หลุดมาอุดกั้นหลอดเลือดแดงพัลโมนารี (Pulmonary Embolism) ทำให้แรงต้านพุ่งกระทันหันจนห้องล่างขวาล้มเหลว',
        prompt: 'ทำไม Pulmonary artery จึงได้ชื่อว่า "หลอดเลือดแดง (Artery)" ทั้งที่ลำเลียงเลือดออกซิเจนต่ำ?'
      },
      {
        title: '3. การแลกเปลี่ยนก๊าซที่ปอดและการกลับสู่ซีกซ้าย',
        systems: ['heart','respiratory','veins'], focus: 'pulmonary_veins', highlight: ['right_lung','left_lung','pulmonary_veins','heart_left_atrium'],
        cam: [0.0, 1.35, 0.68], target: [0, 1.34, 0], explode: 0.22,
        body: 'เลือดรับออกซิเจนในถุงลมปอดจน SpO₂ เพิ่มจาก ~75% เป็น 98–100% แล้วไหลกลับผ่านหลอดเลือดดำพัลโมนารี 4 เส้นเข้าสู่หัวใจห้องบนซ้าย',
        clinical: 'โคนหลอดเลือดดำพัลโมนารีในห้องบนซ้ายเป็นจุดกำเนิดคลื่นไฟฟ้าผิดปกติพบบ่อยที่สุดของภาวะหัวใจเต้นสั่นพลิ้ว (Atrial Fibrillation)',
        prompt: 'หากลิ้น Mitral ตีบจนเลือดคั่งในห้องบนซ้าย แรงดันที่ย้อนกลับไปตามหลอดเลือดดำพัลโมนารีจะเกิดอาการใดที่ปอด?'
      },
      {
        title: '4. ปั๊มซีกซ้ายทรงพลัง: หัวใจห้องล่างซ้าย',
        systems: ['heart','arteries'], focus: 'heart_left_ventricle', highlight: ['heart_left_ventricle','heart_valves'],
        cam: [0.24, 1.31, 0.50], target: [0.04, 1.31, 0.03], explode: 0.08,
        body: 'เลือดลงผ่านลิ้น Mitral เข้าสู่ห้องล่างซ้ายที่มีกล้ามเนื้อหนา 10–15 มม. บีบตัวสร้างแรงดัน ~120 mmHg ส่งเลือดผ่านลิ้น Aortic เข้าสู่ระบบไหลเวียนทั่วร่างกาย',
        clinical: 'ยาความดันโลหิตสูงและยารักษาหัวใจวาย (ACEi/ARB, Beta-blocker) มุ่งลด Afterload และภาระงานของห้องล่างซ้าย',
        prompt: 'ลองเปิด Simulator สรีรวิทยาหัวใจแล้วเพิ่ม Afterload ดูว่า Stroke Volume เปลี่ยนอย่างไร'
      },
      {
        title: '5. โค้งเอออร์ตาและการเลี้ยงกล้ามเนื้อหัวใจเอง',
        systems: ['heart','arteries'], focus: 'coronary_arteries', highlight: ['aortic_arch','coronary_arteries'],
        cam: [0.05, 1.36, 0.52], target: [0.01, 1.34, 0.02], explode: 0.05,
        body: 'ทันทีที่พ้นลิ้นเอออร์ติก หลอดเลือดแดงโคโรนารี (LAD, LCx, RCA) จะแตกแขนงแรกไปเลี้ยงกล้ามเนื้อหัวใจเอง (เลือดไหลเข้ามากที่สุดในช่วงหัวใจคลายตัว Diastole) จากนั้นโค้งเอออร์ตาจึงแตกแขนง 3 เส้นไปเลี้ยงสมองและแขน',
        clinical: 'การอุดตันของ LAD ทำให้กล้ามเนื้อหัวใจผนังหน้าตายเฉียบพลัน (Anterior STEMI) ในคลื่นไฟฟ้าหัวใจ V1–V4',
        prompt: 'ทำไมภาวะหัวใจเต้นเร็วมาก (Tachycardia) จึงทำให้ผู้ป่วยหลอดเลือดหัวใจตีบเกิดอาการเจ็บอกง่ายขึ้น?'
      },
      {
        title: '6. เครือข่ายหลอดเลือดแดงใหญ่สู่ทั่วร่างกาย',
        systems: ['heart','arteries','veins'], focus: 'thoracic_abdominal_aorta', highlight: ['thoracic_abdominal_aorta','carotid_arteries','renal_arteries','iliac_femoral_artery'],
        cam: [0.0, 1.15, 1.35], target: [0, 1.10, 0], explode: 0,
        body: 'เอออร์ตาทอดยาวจากอกลงสู่ท้อง ส่งเลือดให้สมอง (~15%), ไต (~22%), ระบบย่อย (~25%) และแขนขา ก่อนไหลผ่านหลอดเลือดฝอยกลับสู่หลอดเลือดดำเป็นวงจรปิดสมบูรณ์',
        clinical: 'ความดันโลหิตเฉลี่ย (MAP = CO × SVR) ต้องสูงพอ (>65 mmHg) เพื่อให้สมองและไตได้รับเลือดเลี้ยงอย่างต่อเนื่อง',
        prompt: 'เมื่อเสียเลือดเฉียบพลันจนความดันตก ร่างกายจะใช้ Baroreceptor ที่ตำแหน่งใดในการเร่งชีพจรและหดหลอดเลือด?'
      }
    ]
  },

  {
    id: 'respiration',
    num: '02',
    th: 'จากหนึ่งลมหายใจสู่การแลกเปลี่ยนก๊าซ',
    en: 'From One Breath to Alveolar Gas Exchange',
    disciplines: ['med','nurse','pt','pharm'],
    duration: '4 ขั้นตอน · ~4 นาที',
    summary: 'เข้าใจกลไกแรงดันลบของกะบังลม การกรองอากาศในท่อลม และหลักสรีรวิทยาการแลกเปลี่ยนออกซิเจนที่ถุงลมปอด',
    steps: [
      {
        title: '1. เครื่องยนต์หายใจ: กะบังลมและกรงซี่โครง',
        systems: ['respiratory','muscular','skeletal'], focus: 'diaphragm', highlight: ['diaphragm','rib_cage','phrenic_nerve'],
        cam: [0.0, 1.28, 0.78], target: [0, 1.27, 0], explode: 0.12,
        body: 'เส้นประสาท Phrenic (C3–C5) สั่งกะบังลมให้หดตัวแบนลงล่างพร้อมกล้ามเนื้อซี่โครงยกกรงซี่โครงขึ้น ทำให้ปริมาตรช่องอกขยายใหญ่ขึ้นและความดันในปอดต่ำกว่าบรรยากาศ อากาศจึงไหลเข้าสู่ปอด',
        clinical: 'การฝึกหายใจด้วยกะบังลม (Diaphragmatic breathing) ในกายภาพบำบัดช่วยเพิ่มการระบายอากาศฐานปอดและลดความเหนื่อยในผู้ป่วย COPD',
        prompt: 'ทำไมการหายใจออกขณะพักจึงไม่ต้องใช้พลังงานกล้ามเนื้อมากเท่าการหายใจเข้า?'
      },
      {
        title: '2. ทางด่วนอากาศ: กล่องเสียง หลอดลม และจุดแยก Carina',
        systems: ['respiratory'], focus: 'trachea', highlight: ['larynx','trachea','bronchial_tree'],
        cam: [0.0, 1.44, 0.56], target: [0, 1.42, 0], explode: 0.05,
        body: 'อากาศผ่านกล่องเสียงลงสู่หลอดลมใหญ่ที่มีวงแหวนกระดูกอ่อนตัว C ค้ำยันไว้ไม่ให้ยุบตัว เยื่อบุขนพัดโบกฝุ่นเชื้อโรคขึ้นลำคอ แล้วแยกเป็นหลอดลมซ้าย-ขวาที่ Carina ระดับ T4/T5',
        clinical: 'หลอดลมขวาตั้งตรงและกว้างกว่าซ้าย เศษอาหารหรือท่อช่วยหายใจที่ใส่ลึกเกินไปจึงมักเข้าไปทางปอดขวา',
        prompt: 'ผู้ป่วยสำลักเม็ดถั่วลิสง มักตรวจพบเสียงหายใจลดลงที่ปอดข้างใด?'
      },
      {
        title: '3. ปอดสองข้างที่ไม่สมมาตรและเยื่อหุ้มปอด',
        systems: ['respiratory','heart'], focus: 'right_lung', highlight: ['right_lung','left_lung','pleura'],
        cam: [0.18, 1.34, 0.68], target: [0, 1.34, 0], explode: 0.18,
        body: 'ปอดขวามี 3 กลีบ ส่วนปอดซ้ายมี 2 กลีบพร้อมรอยเว้าหลบให้หัวใจ ทั้งสองข้างถูกยึดติดกับผนังอกด้วยแรงดันลบ (-5 cmH₂O) ในช่องเยื่อหุ้มปอด',
        clinical: 'หากลมรั่วเข้าช่องเยื่อหุ้มปอด (Pneumothorax) แรงดันลบจะหายไปและเนื้อปอดแฟบทันที',
        prompt: 'เหตุใดอาการเจ็บหน้าอกเวลาปอดอักเสบหรือเยื่อหุ้มปอดอักเสบจึงเจ็บแปลบเมื่อหายใจเข้าลึก?'
      },
      {
        title: '4. แขนงหลอดลม ถุงลม และยาขยายหลอดลม',
        systems: ['respiratory','arteries','veins'], focus: 'bronchial_tree', highlight: ['bronchial_tree','pulmonary_artery','pulmonary_veins'],
        cam: [-0.15, 1.35, 0.60], target: [0, 1.34, 0], explode: 0.25,
        body: 'แขนงหลอดลมแตกตัว 23 รุ่นจนถึงถุงลมปอดที่มีผนังบางเพียง 0.5 µm และเคลือบด้วยสาร Surfactant ป้องกันถุงลมแฟบ ก๊าซ O₂ แพร่เข้าหลอดเลือดฝอยจับฮีโมโกลบิน ขณะที่ CO₂ แพร่ออกมาขับทิ้ง',
        clinical: 'ในโรคหอบหืด กล้ามเนื้อเรียบหลอดลมหดเกร็ง ยาพ่นกลุ่ม β2-agonist (Salbutamol) ออกฤทธิ์คลายกล้ามเนื้อเรียบหลอดลมได้ภายในไม่กี่นาที',
        prompt: 'ลองเปิด Simulator ระบบหายใจเพื่อดูผลของอัตราหายใจและปริมาตรลมต่อค่า PaO₂ และ SpO₂'
      }
    ]
  },

  {
    id: 'knee_biomechanics',
    num: '03',
    th: 'จากแรงดึงกล้ามเนื้อสู่ความมั่นคงของข้อเข่า',
    en: 'Muscle Pull to Joint Stability: Knee Biomechanics',
    disciplines: ['pt','med','nurse'],
    duration: '4 ขั้นตอน · ~4 นาที',
    summary: 'เจาะลึกการทำงานประสานกันของกระดูกต้นขา สะบ้า หน้าแข้ง กล้ามเนื้อควอดริเซ็ปส์-แฮมสตริง และเอ็นไขว้ข้อเข่า',
    steps: [
      {
        title: '1. โครงสร้างคานกระดูก: Femur, Patella และ Tibia',
        systems: ['skeletal'], focus: 'patella', highlight: ['femur','patella','tibia_fibula'],
        cam: [0.22, 0.52, 0.62], target: [0.08, 0.50, 0], explode: 0.08,
        body: 'ข้อเข่าคือรอยต่อของกระดูกที่ยาวที่สุดสองชิ้นในร่างกาย (Femur และ Tibia) โดยมีกระดูกสะบ้า (Patella) ฝังอยู่ด้านหน้าทำหน้าที่เป็นรอกเพิ่มแขนโมเมนต์แรงเหยียดเข่าขึ้น ~30%',
        clinical: 'การสูญเสียแนวเคลื่อนที่ของสะบ้าทำให้เกิดอาการปวดหน้าเข่าขณะขึ้น-ลงบันได (Patellofemoral pain syndrome)',
        prompt: 'ทำไมข้อเข่าที่รองรับน้ำหนักทั้งตัวจึงบาดเจ็บเอ็นได้ง่ายกว่าข้อสะโพก?'
      },
      {
        title: '2. คู่กล้ามเนื้อเหยียด–งอ: Quadriceps และ Hamstrings',
        systems: ['skeletal','muscular'], focus: 'quadriceps', highlight: ['quadriceps','hamstrings'],
        cam: [0.35, 0.65, 0.72], target: [0.08, 0.64, 0], explode: 0.14,
        body: 'กล้ามเนื้อ Quadriceps ด้านหน้า (เลี้ยงด้วย Femoral n.) เหยียดข้อเข่าและชะลอตัวเวลาลงบันได ส่วน Hamstrings ด้านหลัง (Sciatic n.) งอเข่าและช่วยดึงกระดูกหน้าแข้งถอยหลังพยุงเอ็นไขว้หน้า',
        clinical: 'การฟื้นฟูผู้ป่วยหลังผ่าตัด ACL เน้นฝึกความสมดุลแรงระหว่าง Hamstrings และ Quadriceps',
        prompt: 'ผู้ป่วยบาดเจ็บ Femoral nerve จะมีปัญหาในการลุกขึ้นยืนหรือลงบันไดอย่างไร?'
      },
      {
        title: '3. แกนยึดภายใน: ACL, PCL และหมอนรองกระดูกเข่า',
        systems: ['skeletal','connective'], focus: 'knee_ligaments', highlight: ['knee_ligaments','femur','tibia_fibula'],
        cam: [0.12, 0.50, 0.45], target: [0.08, 0.50, 0], explode: 0.12,
        body: 'เอ็นไขว้หน้า (ACL) ห้ามกระดูกหน้าแข้งเลื่อนไปข้างหน้า เอ็นไขว้หลัง (PCL) ห้ามเลื่อนไปข้างหลัง และหมอนรองกระดูก Menisci ซับแรงกระแทกถึงครึ่งหนึ่งของแรงกดทั้งหมด',
        clinical: 'แรงกระแทกด้านข้างเข่าขณะเท้าปักพื้นสามารถฉีกทั้ง ACL + MCL + Medial meniscus พร้อมกัน (Unhappy triad)',
        prompt: 'การตรวจ Lachman test ใช้ดึงกระดูกหน้าแข้งไปด้านหน้าเพื่อตรวจความสมบูรณ์ของเอ็นเส้นใด?'
      },
      {
        title: '4. แรงดีดและเอ็นร้อยหวาย: เชื่อมเข่าถึงข้อเท้า',
        systems: ['skeletal','muscular','connective'], focus: 'achilles_tendon', highlight: ['gastrocnemius_soleus','achilles_tendon','foot_bones'],
        cam: [-0.28, 0.30, -0.68], target: [0.08, 0.28, 0], explode: 0.08,
        body: 'กล้ามเนื้อ Gastrocnemius พาดทั้งด้านหลังเข่าและลงไปรวมกับ Soleus เป็นเอ็นร้อยหวายเกาะส้นเท้า ช่วยถีบตัวเดินวิ่งและบีบส่งเลือดดำจากขากลับสู่หัวใจ',
        clinical: 'ยาปฏิชีวนะกลุ่ม Fluoroquinolones เพิ่มความเสี่ยงเอ็นร้อยหวายฉีกขาดในผู้สูงอายุ',
        prompt: 'เหตุใด Thompson test จึงใช้บีบกล้ามเนื้อน่องเพื่อยืนยันการขาดของเอ็นร้อยหวาย?'
      }
    ]
  },

  {
    id: 'renal_pathway',
    num: '04',
    th: 'เลือดเข้า แล้วปัสสาวะออก: วงจรการกรองของไต',
    en: 'Blood In, Urine Out: Renal Filtration & Drainage',
    disciplines: ['med','nurse','pharm'],
    duration: '4 ขั้นตอน · ~4 นาที',
    summary: 'ติดตามเส้นทางเลือด 22% ของหัวใจที่พุ่งเข้าไตเพื่อกรองของเสีย รักษาสมดุลน้ำ-ความดัน และระบายสู่กระเพาะปัสสาวะ',
    steps: [
      {
        title: '1. แรงดันเข้ากรอง: หลอดเลือดแดงไตจากเอออร์ตา',
        systems: ['urinary','arteries','veins'], focus: 'renal_arteries', highlight: ['renal_arteries','thoracic_abdominal_aorta','inferior_vena_cava'],
        cam: [0.0, 1.13, 0.56], target: [0, 1.12, 0], explode: 0.1,
        body: 'หลอดเลือดแดงไตแตกตรงจากเอออร์ตาช่องท้องระดับ L1–L2 ส่งเลือดสูงถึง 1.1–1.2 ลิตรต่อนาทีเข้าสู่ไตทั้งสองข้างเพื่อขับเคลื่อนแรงดันการกรอง',
        clinical: 'หากหลอดเลือดแดงไตตีบ ไตจะเข้าใจผิดว่าร่างกายความดันตกและหลั่ง Renin กระตุ้นระบบ RAAS จนความดันโลหิตพุ่งสูงดื้อยา',
        prompt: 'ทำไมไตขวาจึงอยู่ต่ำกว่าไตซ้ายราว 1–2 เซนติเมตร?'
      },
      {
        title: '2. หน่วยกรอง 2 ล้านหน่วยในไตทั้งสองข้าง',
        systems: ['urinary','endocrine'], focus: 'right_kidney', highlight: ['right_kidney','left_kidney','adrenal_glands'],
        cam: [0.22, 1.13, 0.58], target: [0, 1.12, 0], explode: 0.15,
        body: 'หน่วยไตกรองน้ำพลาสมาวันละ ~180 ลิตร แต่ดูดซึมน้ำ กลูโคส กรดอะมิโน และเกลือแร่กลับถึง 99% พร้อมผลิต Erythropoietin กระตุ้นไขกระดูกสร้างเม็ดเลือดแดง',
        clinical: 'ยาขับปัสสาวะแต่ละกลุ่มออกฤทธิ์คนละตำแหน่งของท่อไต เช่น Loop diuretic (Furosemide) ที่ Loop of Henle และ Thiazide ที่ DCT',
        prompt: 'ลองปรับค่า Afferent/Efferent arteriole และ ADH ใน Renal Simulator เพื่อดูการเปลี่ยนแปลงของ GFR'
      },
      {
        title: '3. สามจุดคอดของท่อไต (Ureters)',
        systems: ['urinary','skeletal'], focus: 'ureters', highlight: ['ureters','right_kidney','left_kidney'],
        cam: [0.0, 1.03, 0.64], target: [0, 1.02, 0], explode: 0.08,
        body: 'ปัสสาวะไหลผ่านท่อไตยาว 25–30 ซม. ลงสู่อุ้งเชิงกราน โดยมี 3 จุดแคบธรรมชาติ (UPJ, ข้ามหลอดเลือด Iliac, และทางเข้ากระเพาะปัสสาวะ UVJ) ซึ่งเป็นจุดที่ก้อนนิ่วมักติดค้าง',
        clinical: 'นิ่วที่เคลื่อนตามท่อไตกระตุ้นเส้นประสาท T11–L2 ทำให้ปวดบิดรุนแรงจากบั้นเอวร้าวลงขาหนีบ',
        prompt: 'ในสามจุดคอดของท่อไต จุดใดแคบที่สุดและพบนิ่วติดบ่อยที่สุด?'
      },
      {
        title: '4. การกักเก็บและขับถ่ายที่กระเพาะปัสสาวะ',
        systems: ['urinary','reproductive'], focus: 'urinary_bladder', highlight: ['urinary_bladder'],
        cam: [0.0, 0.94, 0.54], target: [0, 0.93, 0.04], explode: 0.08,
        body: 'กล้ามเนื้อ Detrusor คลายตัวเก็บปัสสาวะภายใต้ระบบ Sympathetic (β3) และบีบขับออกเมื่อพร้อมด้วยระบบ Parasympathetic (S2–S4, M3) ผ่านท่อปัสสาวะ',
        clinical: 'ในผู้ชายสูงอายุ ต่อมลูกหมากที่โอบท่อปัสสาวะอาจโตขึ้น (BPH) ทำให้ปัสสาวะลำเล็กลงและค้างในกระเพาะปัสสาวะ',
        prompt: 'เหตุใดผู้หญิงจึงมีโอกาสติดเชื้อกระเพาะปัสสาวะอักเสบ (UTI) มากกว่าผู้ชาย?'
      }
    ]
  },

  {
    id: 'gut_liver_axis',
    num: '05',
    th: 'อาหารหนึ่งมื้อเชื่อมลำไส้กับตับ (Gut–Liver Portal Axis)',
    en: 'One Meal Connects Gut & Liver via Portal Circulation',
    disciplines: ['med','nurse','pharm'],
    duration: '4 ขั้นตอน · ~5 นาที',
    summary: 'ติดตามการย่อยและดูดซึมสารอาหารจากกระเพาะสู่ลำไส้เล็ก และเส้นทางหลอดเลือดดำพอร์ทัลที่ส่งตรงเข้าสู่ตับเป็นด่านแรก',
    steps: [
      {
        title: '1. ย่อยด้วยกรดและคลุกเคล้า: หลอดอาหารและกระเพาะ',
        systems: ['digestive'], focus: 'stomach', highlight: ['esophagus','stomach'],
        cam: [0.16, 1.17, 0.56], target: [0.03, 1.15, 0.02], explode: 0.1,
        body: 'อาหารลงผ่านหลอดอาหารและหูรูด LES สู่กระเพาะอาหาร ซึ่งหลั่งกรด HCl (pH 1.5–2) Pepsin และ Intrinsic factor เพื่อสลายโปรตีนและเตรียมดูดซึมวิตามิน B12',
        clinical: 'ยาลดกรดกลุ่ม PPI (Omeprazole) ยับยั้ง H⁺/K⁺-ATPase บน Parietal cells อย่างถาวร',
        prompt: 'ทำไมการตัดกระเพาะอาหารออกทั้งหมดจึงทำให้ผู้ป่วยต้องฉีดวิตามิน B12 เสริมตลอดชีวิต?'
      },
      {
        title: '2. ศูนย์รวมเอนไซม์และน้ำดี: ดูโอดีนัม ตับอ่อน และถุงน้ำดี',
        systems: ['digestive'], focus: 'pancreas', highlight: ['duodenum','pancreas','gallbladder'],
        cam: [0.0, 1.13, 0.50], target: [0, 1.12, 0.02], explode: 0.22,
        body: 'อาหารกรดเข้าสู่ Duodenum กระตุ้น Secretin (เรียกไบคาร์บอเนตจากตับอ่อนมาสะเทินกรด) และ CCK (สั่งถุงน้ำดีบีบน้ำดีแตกไขมัน + เรียกเอนไซม์จากตับอ่อน)',
        clinical: 'นิ่วถุงน้ำดีที่หลุดมาอุดปลายท่อร่วม Ampulla of Vater สามารถกระตุ้นให้เกิดตับอ่อนอักเสบเฉียบพลันได้',
        prompt: 'สารอาหารสำคัญใดที่ดูดซึมมากที่สุดบริเวณ Duodenum?'
      },
      {
        title: '3. พื้นที่ดูดซึม 200 ตร.ม.: ลำไส้เล็กและลำไส้ใหญ่',
        systems: ['digestive','arteries'], focus: 'small_intestine', highlight: ['small_intestine','large_intestine','celiac_mesenteric_artery'],
        cam: [0.0, 1.06, 0.66], target: [0, 1.05, 0.04], explode: 0.12,
        body: 'ลำไส้เล็กยาว 6 เมตรดูดซึมน้ำตาล กรดอะมิโน วิตามิน และน้ำกว่า 90% ก่อนส่งกากลงลำไส้ใหญ่เพื่อดูดซึมน้ำส่วนท้ายและสังเคราะห์วิตามิน K โดยจุลินทรีย์ลำไส้',
        clinical: 'ไขมันสายยาวไม่เข้าหลอดเลือดดำทันที แต่ถูกดูดซึมเข้าท่อน้ำเหลือง Lacteals ขึ้นทาง Thoracic duct',
        prompt: 'ยาที่รับประทานทางปากเกือบทั้งหมดหลังดูดซึมที่ลำไส้เล็กจะถูกส่งไปที่อวัยวะใดก่อนเข้ากระแสเลือดใหญ่?'
      },
      {
        title: '4. ด่านตรวจแรกรับ: หลอดเลือดดำพอร์ทัลและตับ',
        systems: ['digestive','veins'], focus: 'hepatic_portal_vein', highlight: ['hepatic_portal_vein','liver','inferior_vena_cava'],
        cam: [-0.14, 1.17, 0.56], target: [-0.03, 1.16, 0.02], explode: 0.16,
        body: 'เลือดที่เต็มด้วยสารอาหารและยาจากลำไส้ไหลรวมเข้า Hepatic portal vein ตรงสู่ตับ (First-pass metabolism) เพื่อเก็บไกลโคเจน กำจัดแอมโมเนีย และทำลายพิษก่อนปล่อยสู่ IVC',
        clinical: 'เมื่อตับแข็งจนความดันพอร์ทัลสูง เลือดจะหาทางเลี่ยงเข้าหลอดเลือดดำหลอดอาหารจนโป่งพอง (Esophageal varices) เสี่ยงแตกอาเจียนเป็นเลือด',
        prompt: 'ทำไมยาอมใต้ลิ้นอย่าง Nitroglycerin จึงออกฤทธิ์เร็วและไม่ถูกทำลายที่ตับเหมือนยากิน?'
      }
    ]
  },

  {
    id: 'endocrine_network',
    num: '06',
    th: 'สัญญาณหนึ่งเชื่อมอวัยวะไกลกัน: เครือข่ายต่อมไร้ท่อ',
    en: 'Remote Chemical Signals: Endocrine Feedback Network',
    disciplines: ['med','nurse','pharm'],
    duration: '3 ขั้นตอน · ~4 นาที',
    summary: 'สำรวจวงจรป้อนกลับฮอร์โมนที่เชื่อมสมองส่วนลึก ต่อมไทรอยด์ ต่อมหมวกไต ตับอ่อน และตับเข้าเป็นเครือข่ายเดียว',
    steps: [
      {
        title: '1. แกนควบคุมกลาง: ไฮโปทาลามัสและต่อมใต้สมอง',
        systems: ['endocrine','nervous'], focus: 'pituitary_pineal', highlight: ['limbic_diencephalon','pituitary_pineal'],
        cam: [0.22, 1.64, 0.36], target: [0, 1.63, 0.01], explode: 0.12,
        body: 'ไฮโปทาลามัสแปลงสัญญาณประสาทเป็นฮอร์โมนสั่งการส่งผ่านระบบพอร์ทัลขนาดจิ๋วลงสู่ต่อมใต้สมอง เพื่อควบคุมต่อมลูกข่ายทั่วร่างกายด้วยวงจร Negative feedback',
        clinical: 'เนื้องอกต่อมใต้สมองที่โตขึ้นด้านบนจะกด Optic chiasm ทำให้สูญเสียลานสายตาด้านนอกทั้งสองข้าง (Bitemporal hemianopia)',
        prompt: 'เหตุใดการใช้ยาสเตียรอยด์ขนาดสูงนาน ๆ จึงกดให้ต่อมใต้สมองหยุดหลั่ง ACTH?'
      },
      {
        title: '2. เครื่องเร่งเมแทบอลิซึมและภาวะเครียด: ไทรอยด์และต่อมหมวกไต',
        systems: ['endocrine','urinary'], focus: 'thyroid_parathyroid', highlight: ['thyroid_parathyroid','adrenal_glands'],
        cam: [0.0, 1.32, 0.92], target: [0, 1.32, 0], explode: 0.1,
        body: 'ต่อมไทรอยด์กำหนดความเร็วการเผาผลาญทุกเซลล์ด้วย T3/T4 ขณะที่ต่อมหมวกไตบนยอดไตหลั่ง Cortisol, Aldosterone และ Adrenaline เพื่อพยุงน้ำตาลและความดันเลือดยามเครียด',
        clinical: 'ภาวะไทรอยด์เป็นพิษเพิ่มความไวของตัวรับ β1 ที่หัวใจ จึงใช้ยา Beta-blocker ช่วยลดอาการใจสั่นและมือสั่นได้รวดเร็ว',
        prompt: 'ต่อมพาราไทรอยด์ 4 เม็ดหลังไทรอยด์ทำหน้าที่ปรับสมดุลแร่ธาตุใดในเลือด?'
      },
      {
        title: '3. สมดุลน้ำตาล: เกาะตับอ่อน ตับ และกล้ามเนื้อ',
        systems: ['endocrine','digestive','muscular'], focus: 'pancreatic_islets', highlight: ['pancreatic_islets','liver','quadriceps'],
        cam: [0.0, 1.12, 0.72], target: [0, 1.12, 0], explode: 0.14,
        body: 'หลังมื้ออาหาร β-cells ในตับอ่อนหลั่งอินซูลินส่งเข้าตับและกระแสเลือดเพื่อเก็บกลูโคสเป็นไกลโคเจนและเปิดประตู GLUT4 ในกล้ามเนื้อ ส่วนช่วงอดอาหาร α-cells หลั่งกลูคากอนสั่งตับปล่อยน้ำตาลกลับสู่เลือด',
        clinical: 'ลองเปิด Simulator น้ำตาล-อินซูลิน เพื่อเปรียบเทียบการตอบสนองของคนปกติ vs เบาหวานชนิดที่ 1 และชนิดที่ 2',
        prompt: 'ทำไมการออกกำลังกายจึงช่วยลดน้ำตาลในเลือดผู้ป่วยเบาหวานชนิดที่ 2 ได้แม้มีภาวะดื้ออินซูลิน?'
      }
    ]
  },

  {
    id: 'vision_pathway',
    num: '07',
    th: 'จากแสงสู่การแปลผลภาพในสมอง',
    en: 'From Light to Perception: Visual Pathway',
    disciplines: ['med','nurse','pt'],
    duration: '4 ขั้นตอน · ~4 นาที',
    summary: 'เดินทางตามลำแสงจากกระจกตา จอประสาทตา การไขว้ที่ Optic chiasm สู่สมองกลีบท้ายทอยและกลีบสมองส่วนบน',
    steps: [
      {
        title: '1. กล้องถ่ายภาพชีวภาพ: ดวงตาและจอประสาทตา',
        systems: ['senses','skeletal'], focus: 'eye_optic', highlight: ['eye_optic'],
        cam: [0.16, 1.64, 0.34], target: [0, 1.64, 0.06], explode: 0.1,
        body: 'กระจกตาและเลนส์ตารวมแสงลงที่จุดรับภาพชัด (Fovea) บนจอประสาทตา เซลล์ Rods และ Cones แปลงโฟตอนเป็นสัญญาณไฟฟ้าส่งออกทางเส้นประสาทตา (CN II)',
        clinical: 'ความดันลูกตาที่พุ่งสูงเฉียบพลันในต้อหินมุมปิด (Acute angle-closure glaucoma) ทำลายเส้นประสาทตาจนตาบอดถาวรได้ภายในไม่กี่ชั่วโมง',
        prompt: 'เส้นประสาทสมอง 3 คู่ใดที่ควบคุมกล้ามเนื้อกลอกตาทั้ง 6 มัด?'
      },
      {
        title: '2. ทางแยกไขว้สัญญาณ: Optic Chiasm เหนือต่อมใต้สมอง',
        systems: ['senses','nervous','endocrine'], focus: 'pituitary_pineal', highlight: ['eye_optic','pituitary_pineal','limbic_diencephalon'],
        cam: [0.24, 1.64, 0.32], target: [0, 1.63, 0.02], explode: 0.14,
        body: 'เส้นใยจากจอตาด้านในจมูก (รับลานสายตาด้านนอก) จะข้ามฝั่งที่ Optic chiasm ทำให้สมองแต่ละซีกได้รับภาพของลานสายตาฝั่งตรงข้ามทั้งหมดก่อนผ่าน Thalamus (LGN)',
        clinical: 'การตรวจลานสายตาสามารถระบุตำแหน่งรอยโรคตามเส้นทางสายตาได้อย่างแม่นยำราวแผนที่ไฟฟ้า',
        prompt: 'หากมีรอยโรคที่ Optic tract ด้านขวา ผู้ป่วยจะมองไม่เห็นลานสายตาฝั่งใด?'
      },
      {
        title: '3. จอฉายภาพหลัก: สมองกลีบท้ายทอย (Occipital Lobe)',
        systems: ['nervous','arteries'], focus: 'occipital_lobe', highlight: ['occipital_lobe','circle_of_willis'],
        cam: [-0.20, 1.65, -0.40], target: [0, 1.65, -0.02], explode: 0.1,
        body: 'สัญญาณภาพมาถึง Primary visual cortex (V1) รอบร่อง Calcarine sulcus ในกลีบท้ายทอย เพื่อแยกแยะเส้นขอบ สี และความลึก',
        clinical: 'หลอดเลือดสมอง PCA อุดตันทำให้ตาบอดครึ่งซีกฝั่งตรงข้ามแต่จุดกลางภาพ (Macula) มักรอดเพราะได้เลือดเลี้ยงคู่จาก MCA',
        prompt: 'สัญญาณภาพจากสมองกลีบท้ายทอยแยกส่งต่อไปยังกลีบข้าง (Parietal) และกลีบขมับ (Temporal) เพื่อทำหน้าที่ต่างกันอย่างไร?'
      },
      {
        title: '4. บูรณาการการมองเห็น การเคลื่อนไหว และการทรงตัว',
        systems: ['nervous','senses'], focus: 'parietal_lobe', highlight: ['parietal_lobe','temporal_lobe','cerebellum','ear_vestibulocochlear'],
        cam: [0.32, 1.66, 0.25], target: [0, 1.65, 0], explode: 0.12,
        body: 'กลีบข้างคำนวณตำแหน่ง 3 มิติให้มือเอื้อมหยิบถูกจุด กลีบขมับจดจำใบหน้าและตัวอักษร ขณะที่หูชั้นในและสมองน้อยประสานการกลอกตาให้ภาพนิ่งขณะเดิน',
        clinical: 'ผู้ป่วยรอยโรค Parietal ซีกขวาอาจมองเห็นครบแต่ละเลยสิ่งของทางฝั่งซ้าย (Hemispatial neglect)',
        prompt: 'ทำไมอาการเวียนศีรษะจากหูชั้นในจึงมักเกิดร่วมกับอาการตากระตุก (Nystagmus)?'
      }
    ]
  },

  {
    id: 'immune_defense',
    num: '08',
    th: 'เกราะป้องกัน การฝึก T-Cell และการเฝ้าระวังภูมิคุ้มกัน',
    en: 'Barrier, T-Cell Training & Immune Surveillance',
    disciplines: ['med','nurse','pharm'],
    duration: '3 ขั้นตอน · ~3 นาที',
    summary: 'เข้าใจแนวป้องกัน 3 ชั้นของร่างกายตั้งแต่ผิวหนัง โรงเรียนฝึกเม็ดเลือดขาวในต่อมไทมัส จนถึงด่านกรองม้ามและต่อมน้ำเหลือง',
    steps: [
      {
        title: '1. ปราการด่านแรก: ผิวหนังและเยื่อเมือก',
        systems: ['integumentary','lymphatic'], focus: 'skin_envelope', highlight: ['skin_envelope','cranial_scalp_nails'],
        cam: [0.0, 1.25, 1.45], target: [0, 1.15, 0], explode: 0,
        body: 'ผิวหนังที่สมบูรณ์เป็นเกราะกายภาพและเคมี (pH กรดอ่อน + สารต้านจุลชีพ) พร้อมเซลล์ Langerhans คอยตรวจจับผู้บุกรุก',
        clinical: 'ผู้ป่วยแผลไฟไหม้รุนแรงสูญเสียเกราะผิวหนัง จึงเสี่ยงติดเชื้อในกระแสเลือดและสูญเสียน้ำอย่างรวดเร็ว',
        prompt: 'ทำไมการล้างมือก่อน-หลังสัมผัสผู้ป่วยจึงลดการติดเชื้อในโรงพยาบาลได้อย่างมีประสิทธิภาพที่สุด?'
      },
      {
        title: '2. ศูนย์ฝึกทหาร T-Cell: ต่อมไทมัส',
        systems: ['lymphatic','skeletal'], focus: 'thymus', highlight: ['thymus','sternum'],
        cam: [0.0, 1.38, 0.56], target: [0, 1.37, 0.02], explode: 0.12,
        body: 'ต่อมไทมัสหลังกระดูกสันอกคัดกรองเม็ดเลือดขาว T-cell ให้จดจำเชื้อโรคแต่ไม่โจมตีเนื้อเยื่อตนเอง ก่อนส่งออกประจำการทั่วร่างกาย',
        clinical: 'ในผู้ป่วยโรคกล้ามเนื้ออ่อนแรง Myasthenia gravis มักตรวจพบความผิดปกติของต่อมไทมัส (Thymoma)',
        prompt: 'จะเกิดอะไรขึ้นหากกลไก Negative selection ในต่อมไทมัสล้มเหลว?'
      },
      {
        title: '3. ด่านตรวจทั่วร่างกาย: ม้าม ต่อมน้ำเหลือง และท่อน้ำเหลืองอก',
        systems: ['lymphatic','veins'], focus: 'spleen', highlight: ['spleen','lymph_nodes','thoracic_duct'],
        cam: [0.16, 1.22, 0.85], target: [0, 1.22, 0], explode: 0.12,
        body: 'ต่อมน้ำเหลืองกรองน้ำเหลืองจากเนื้อเยื่อทั่วร่างกายแล้วคืนสู่เลือดทาง Thoracic duct ส่วนม้ามทำหน้าที่กรองแบคทีเรียมีแคปซูลในกระแสเลือดโดยตรง',
        clinical: 'การคลำพบต่อมน้ำเหลืองโตแข็งไม่เจ็บเหนือไหปลาร้าซ้าย (Virchow node) เป็นสัญญาณสำคัญที่ต้องตรวจค้นหามะเร็งในช่องท้อง',
        prompt: 'เหตุใดผู้ที่ตัดม้ามจึงจำเป็นต้องฉีดวัคซีนป้องกันเชื้อ Pneumococcus, Hib และ Meningococcus?'
      }
    ]
  },

  {
    id: 'reproductive_anatomy',
    num: '09',
    th: 'กายวิภาคอุ้งเชิงกรานและระบบสืบพันธุ์ (เปรียบเทียบชาย–หญิง)',
    en: 'Pelvic & Reproductive Anatomy (Male vs Female)',
    disciplines: ['med','nurse','pharm'],
    duration: '4 ขั้นตอน · ~4 นาที',
    summary: 'เปรียบเทียบโครงสร้างเชิงกรานและเส้นทางระบบสืบพันธุ์เพศชายและเพศหญิง พร้อมความสัมพันธ์กับท่อไตและกระเพาะปัสสาวะ',
    steps: [
      {
        title: '1. เชิงกรานกับความแตกต่างระหว่างเพศ',
        systems: ['skeletal','reproductive','urinary'], focus: 'pelvic_girdle', highlight: ['pelvic_girdle','sacrum_coccyx'],
        cam: [0.0, 0.95, 0.68], target: [0, 0.94, 0], explode: 0.06,
        body: 'ลองสลับปุ่ม "ชาย / หญิง" บนแถบด้านบนเพื่อเปรียบเทียบ! เชิงกรานเพศหญิงมีปีก Ilium ผายกว้างกว่า ทางเข้าเชิงกรานกลมกว่า และมุมใต้หัวหน่าวกว้าง (>80°) เพื่อรองรับการคลอด',
        clinical: 'กระดูกเชิงกรานหักชนิด Open-book เสี่ยงเลือดออกรุนแรงในช่องหลังเยื่อบุช่องท้องจนช็อกได้',
        prompt: 'กระดูกเชิงกรานเกิดจากการเชื่อมรวมของกระดูก 3 ชิ้นใดที่เบ้าสะโพก Acetabulum?'
      },
      {
        title: '2. เส้นทางอสุจิและต่อมลูกหมาก (สลับเป็นเพศชาย)',
        systems: ['reproductive','urinary'], sex: 'male', focus: 'prostate', highlight: ['testes_epididymis','prostate','urinary_bladder'],
        cam: [0.18, 0.91, 0.46], target: [0, 0.89, 0.03], explode: 0.14,
        body: 'อสุจิสร้างในอัณฑะที่อุณหภูมิต่ำกว่าลำตัว 2–3°C พักโตใน Epididymis แล้ววิ่งตาม Vas deferens อ้อมข้ามท่อไตมาผสมของเหลวจาก Seminal vesicles และต่อมลูกหมาก',
        clinical: 'ต่อมลูกหมากอยู่ชิดผนังหน้าลำไส้ตรงจึงคลำประเมินทางทวารหนัก (DRE) ได้ และมะเร็งต่อมลูกหมากสามารถกระจายเข้ากระดูกสันหลังผ่าน Batson plexus',
        prompt: 'ทำไมมะเร็งอัณฑะจึงแพร่กระจายไปต่อมน้ำเหลือง Para-aortic ในช่องท้อง แทนที่จะไปขาหนีบ?'
      },
      {
        title: '3. มดลูก รังไข่ และท่อนำไข่ (สลับเป็นเพศหญิง)',
        systems: ['reproductive','urinary','arteries'], sex: 'female', focus: 'uterus', highlight: ['uterus','ovaries_tubes','urinary_bladder','ureters'],
        cam: [0.18, 0.94, 0.46], target: [0, 0.93, 0.02], explode: 0.14,
        body: 'รังไข่ตกไข่ให้พู่ Fimbriae พัดเข้าท่อนำไข่ เกิดการปฏิสนธิที่บริเวณ Ampulla แล้วเดินทางลงมาฝังตัวที่ผนังเยื่อบุโพรงมดลูกซึ่งวางอยู่เหนือกระเพาะปัสสาวะ',
        clinical: 'การผ่าตัดมดลูกต้องระวังท่อไตที่ทอดลอดใต้หลอดเลือดแดงมดลูก ("Water under the bridge")',
        prompt: 'ตำแหน่งใดของท่อนำไข่ที่พบภาวะตั้งครรภ์นอกมดลูกบ่อยที่สุด?'
      },
      {
        title: '4. แอ่ง Pouch of Douglas และต่อมน้ำนม',
        systems: ['reproductive','muscular','lymphatic'], sex: 'female', focus: 'mammary_glands', highlight: ['mammary_glands','lymph_nodes','pectoralis_major'],
        cam: [0.0, 1.32, 0.64], target: [0, 1.32, 0.06], explode: 0.08,
        body: 'ต่อมน้ำนมวางบนกล้ามเนื้อ Pectoralis major โดยมีทางระบายน้ำเหลืองหลัก (>75%) สู่ต่อมน้ำเหลืองรักแร้ (Axillary nodes)',
        clinical: 'การตรวจเต้านมและคัดกรอง Mammogram ช่วยค้นพบมะเร็งเต้านมในระยะเริ่มต้นที่รักษาหายขาดได้สูง',
        prompt: 'หัวนมตรงกับระดับเส้นประสาทผิวหนัง (Dermatome) ระดับใด?'
      }
    ]
  },

  {
    id: 'shoulder_mobility',
    num: '10',
    th: 'เบ้าข้อต่อตื้น พิสัยกว้าง: กลไกข้อไหล่และ Rotator Cuff',
    en: 'Shallow Socket, Wide Range: Shoulder & Rotator Cuff',
    disciplines: ['pt','med'],
    duration: '4 ขั้นตอน · ~4 นาที',
    summary: 'ทำความเข้าใจเหตุผลที่ข้อไหล่หมุนได้เกือบรอบทิศทาง บทบาทของ Rotator Cuff ทั้ง 4 มัด และเหตุใดไหล่จึงหลุดง่าย',
    steps: [
      {
        title: '1. โครงยึดแขน: ไหปลาร้าและกระดูกสะบัก',
        systems: ['skeletal'], focus: 'scapula', highlight: ['clavicle','scapula','humerus'],
        cam: [0.36, 1.40, 0.56], target: [0.18, 1.38, 0], explode: 0.1,
        body: 'ไหปลาร้าทำหน้าที่เป็นคานค้ำให้สะบักลอยเคลื่อนไถลบนหลังกรงซี่โครง ทุกครั้งที่ยกแขน 180° ข้อไหล่หมุน 120° และสะบักหมุนตามอีก 60° (Scapulohumeral rhythm 2:1)',
        clinical: 'การบาดเจ็บ Long thoracic nerve ทำให้สะบักกางออก (Winged scapula) และยกแขนไม่ขึ้นเกินแนวราบ',
        prompt: 'กระดูกไหปลาร้าหักพบบ่อยที่สุดที่ช่วงใดและต้องตรวจระบบใดควบคู่เสมอ?'
      },
      {
        title: '2. เบ้าตื้นและขอบแลบรัม: Glenohumeral Capsule',
        systems: ['skeletal','connective'], focus: 'shoulder_capsule', highlight: ['shoulder_capsule','scapula','humerus'],
        cam: [0.32, 1.38, 0.44], target: [0.20, 1.38, 0], explode: 0.12,
        body: 'เบ้า Glenoid รองรับหัวกระดูกต้นแขนได้เพียง 1/3 เท่านั้น จึงต้องมีวงแหวนกระดูกอ่อน Labrum เพิ่มความลึกและแคปซูลหลวมด้านล่างเพื่อความยืดหยุ่น',
        clinical: 'ข้อไหล่หลุด >95% หลุดไปทางด้านหน้า-ล่าง เสี่ยงบาดเจ็บ Axillary nerve',
        prompt: 'เพราะเหตุใดผู้ป่วยไหล่ติด (Frozen shoulder) จึงขยับไหล่ไม่ได้แม้ให้ผู้ตรวจช่วยยก (Passive ROM ลดลง)?'
      },
      {
        title: '3. สี่ทหารเสือ: Rotator Cuff (SITS)',
        systems: ['skeletal','muscular'], focus: 'rotator_cuff', highlight: ['rotator_cuff','deltoid'],
        cam: [0.38, 1.39, 0.50], target: [0.20, 1.38, 0], explode: 0.15,
        body: 'Supraspinatus เริ่มกางแขน 0–15° แล้ว Deltoid รับช่วงต่อ 15–90° ขณะที่ทั้ง 4 มัดของ Rotator Cuff ช่วยดึงกดหัวกระดูกต้นแขนให้ติดเบ้าไม่ชนกระดูก Acromion',
        clinical: 'อาการปวดช่วงกางแขน 60–120° (Painful arc) และ Empty can test บวก เป็นลักษณะเด่นของ Supraspinatus impingement',
        prompt: 'กล้ามเนื้อใดใน 4 มัดของ Rotator Cuff ที่ทำหน้าที่หมุนข้อไหล่เข้าด้านใน (Internal rotation)?'
      },
      {
        title: '4. จุดวิกฤตของแขน: Humerus และร่างแหประสาท Brachial Plexus',
        systems: ['skeletal','nervous'], focus: 'brachial_plexus_nerves', highlight: ['humerus','brachial_plexus_nerves'],
        cam: [0.36, 1.24, 0.65], target: [0.22, 1.22, 0], explode: 0.1,
        body: 'เส้นประสาทจาก C5–T1 ทอดผ่านใต้ไหปลาร้าลงรักแร้และพาดชิด 3 จุดหักของกระดูกต้นแขน: Surgical neck (Axillary), Midshaft (Radial → Wrist drop), Medial epicondyle (Ulnar)',
        clinical: 'ก่อนและหลังดึงข้อไหล่หรือใส่เฝือกแขน ต้องตรวจประเมินประสาทและชีพจรส่วนปลายบันทึกไว้เสมอ',
        prompt: 'หากกระดูกต้นแขนหักกลางลำกระดูก ผู้ป่วยมักมีอาการผิดปกติที่ข้อมืออย่างไร?'
      }
    ]
  },

  {
    id: 'spine_cord',
    num: '11',
    th: 'ค้ำจุนอยู่ด้านนอก ส่งสัญญาณอยู่ด้านใน: แกนสันหลังและไขสันหลัง',
    en: 'Support Outside, Signals Inside: Spine & Spinal Cord',
    disciplines: ['pt','med','nurse'],
    duration: '4 ขั้นตอน · ~4 นาที',
    summary: 'เข้าใจสถาปัตยกรรม S-curve ของแนวสันหลัง 33 ปล้อง หมอนรองกระดูก และทางด่วนประสาทจากก้านสมองถึงปลายขา',
    steps: [
      {
        title: '1. แกนโค้งรูปตัว S: คอ (C) · อก (T) · เอว (L) · กระเบนเหน็บ (S)',
        systems: ['skeletal','connective'], focus: 'thoracic_spine', highlight: ['cervical_spine','thoracic_spine','lumbar_spine','sacrum_coccyx','intervertebral_discs'],
        cam: [0.95, 1.22, 0.15], target: [0, 1.22, -0.04], explode: 0.08,
        body: 'กระดูกสันหลังโค้งเว้า-นูนสลับกัน (Lordosis คอ/เอว · Kyphosis อก/กระเบนเหน็บ) เพื่อทำหน้าที่เป็นสปริงรับแรงกระแทก มีหมอนรองกระดูก 23 แผ่นคั่นกลาง',
        clinical: 'การก้มยกของหนักผิดท่าเพิ่มแรงกดในหมอนรองกระดูกเอว L4–L5 และ L5–S1 จนปลิ้นออกด้านหลัง-ข้างทับรากประสาท',
        prompt: 'เหตุใดความสูงของมนุษย์ในตอนเช้าจึงมากกว่าตอนเย็นราว 1–2 เซนติเมตร?'
      },
      {
        title: '2. ศูนย์ชีวิตและทางเชื่อมต่อ: ก้านสมองสู่ไขสันหลัง',
        systems: ['nervous','skeletal'], focus: 'brainstem', highlight: ['brainstem','cervical_spine','spinal_cord'],
        cam: [0.42, 1.56, 0.28], target: [0, 1.56, -0.02], explode: 0.12,
        body: 'ก้านสมองลอดผ่าน Foramen magnum ต่อเนื่องเป็นไขสันหลังในโพรงกระดูกสันหลังส่วนคอ ซึ่งเป็นจุดควบคุมการหายใจ (C3–C5) และแขนขาทั้งหมด',
        clinical: 'อุบัติเหตุรถชนหรือตกที่สูงต้องใส่ปลอกคอพยุง (C-spine immobilization) จนกว่าจะยืนยันว่าไม่มีกระดูกคอหัก',
        prompt: 'การบาดเจ็บไขสันหลังที่ระดับ C4 กับระดับ T10 ให้ผลต่อการหายใจต่างกันอย่างไร?'
      },
      {
        title: '3. ปลายไขสันหลัง L1–L2 และจุดเจาะน้ำไขสันหลังที่ปลอดภัย',
        systems: ['nervous','skeletal'], focus: 'lumbar_spine', highlight: ['lumbar_spine','spinal_cord','intervertebral_discs'],
        cam: [0.55, 1.05, -0.35], target: [0, 1.04, -0.03], explode: 0.12,
        body: 'เนื้อไขสันหลังสิ้นสุดที่ระดับ L1–L2 (Conus medullaris) ต่ำกว่านั้นเป็นมัดรากประสาท Cauda equina ลอยอยู่ในถุงน้ำไขสันหลัง จึงเจาะตรวจน้ำไขสันหลัง (LP) ได้ปลอดภัยที่ช่อง L3–L4 หรือ L4–L5',
        clinical: 'อาการชาบริเวณอานม้า กลั้นปัสสาวะไม่ได้ และขาอ่อนแรงสองข้าง = Cauda equina syndrome ภาวะฉุกเฉินต้องผ่าตัดด่วน!',
        prompt: 'แนวเส้นสมมติเชื่อมยอดกระดูกเชิงกรานสองข้าง (Iliac crests) ตรงกับกระดูกเอวปล้องใด?'
      },
      {
        title: '4. จากรากประสาทเอวสู่ปลายเท้า: เส้นประสาท Sciatic',
        systems: ['nervous','skeletal','muscular'], focus: 'sciatic_femoral_nerve', highlight: ['sciatic_femoral_nerve','gluteus_maximus','tibia_fibula'],
        cam: [-0.35, 0.65, -0.95], target: [0, 0.65, 0], explode: 0.08,
        body: 'รากประสาท L4–S3 รวมเป็น Sciatic nerve หนาเท่านิ้วโป้งทอดลงหลังสะโพกและขา แล้วแยกเป็น Tibial และ Common fibular nerve ควบคุมทั้งแรงถีบและกระดกปลายเท้า',
        clinical: 'การฉีดยาเข้าสะโพกต้องเลือกด้านบน-นอก (Upper outer quadrant) เสมอเพื่อเลี่ยงเส้นประสาท Sciatic',
        prompt: 'หากผู้ป่วยกระดกปลายเท้าไม่ได้ (Foot drop) มักเกิดจากการกดทับเส้นประสาทใดบริเวณคอของกระดูกน่อง?'
      }
    ]
  },

  {
    id: 'neck_neurovascular',
    num: '12',
    th: 'ทางส่งเลือดและทางระบายเลือดเคียงข้างกันในลำคอ',
    en: 'Supply & Drainage Side-by-Side: Cervical Neurovascular Bundle',
    disciplines: ['med','nurse'],
    duration: '3 ขั้นตอน · ~3 นาที',
    summary: 'เจาะปลอกหลอดเลือดคอ (Carotid sheath) ใต้กล้ามเนื้อ SCM เพื่อดูความสัมพันธ์ระหว่าง Carotid artery, Internal jugular vein และ Vagus nerve',
    steps: [
      {
        title: '1. ม่านบังลำคอ: กล้ามเนื้อ Sternocleidomastoid (SCM)',
        systems: ['muscular','arteries','veins'], focus: 'scm_neck', highlight: ['scm_neck','carotid_arteries','jugular_veins'],
        cam: [0.32, 1.52, 0.36], target: [0, 1.52, 0], explode: 0.06,
        body: 'กล้ามเนื้อ SCM พาดเฉียงแบ่งลำคอเป็นสามเหลี่ยมหน้าและหลัง และคลุมปลอกหลอดเลือดคอ (Carotid sheath) ไว้ด้านใต้ ระหว่าง 2 หัวของ SCM (Sedillot triangle) คือจุดอ้างอิงสำคัญของการใส่สายสวนคอ',
        clinical: 'การคลำชีพจร Carotid ให้คลำที่ขอบหน้าของกล้ามเนื้อ SCM ทีละข้างเท่านั้น',
        prompt: 'กล้ามเนื้อ SCM ด้านซ้ายหดตัวจะหันใบหน้าไปทางด้านใด?'
      },
      {
        title: '2. สามสหายใน Carotid Sheath: Artery · Vein · Vagus',
        systems: ['arteries','veins','nervous'], focus: 'carotid_arteries', highlight: ['carotid_arteries','jugular_veins','vagus_nerve'],
        cam: [0.24, 1.52, 0.32], target: [0.02, 1.52, 0.01], explode: 0.12,
        body: 'ภายในปลอก Carotid sheath เรียงตัวอย่างเป็นระเบียบ: Internal jugular vein อยู่ด้านนอก, Common/Internal carotid artery อยู่ด้านใน และ Vagus nerve อยู่ด้านหลังระหว่างกลาง',
        clinical: 'เมื่อแพทย์แทง Central line เข้า Right IJV จะใช้เครื่องอัลตราซาวด์แยกหลอดเลือดดำ (ยุบเมื่อกด ผนังบาง) ออกจากหลอดเลือดแดง (เต้นเป็นจังหวะ ไม่ยุบ)',
        prompt: 'Carotid sinus ที่จุดแยก C4 มีตัวรับสัญญาณชนิดใดและรายงานสมองผ่านเส้นประสาทสมองคู่ใด?'
      },
      {
        title: '3. ต่อเนื่องขึ้นสู่วงแหวนหลอดเลือดสมอง (Circle of Willis)',
        systems: ['arteries','nervous'], focus: 'circle_of_willis', highlight: ['carotid_arteries','circle_of_willis','frontal_lobe'],
        cam: [0.20, 1.63, 0.38], target: [0, 1.63, 0], explode: 0.14,
        body: 'Internal carotid arteries พุ่งเข้ากะโหลกมาบรรจบกับ Basilar artery ก่อวงแหวน Circle of Willis เลี้ยงเนื้อสมองทั้งหมดเพื่อป้องกันการขาดเลือดเฉียบพลัน',
        clinical: 'คราบไขมันตีบที่จุดแยก Carotid bifurcation สามารถหลุดลอยขึ้นไปอุด MCA เกิดภาวะอัมพฤกษ์ครึ่งซีกหรือตามืดชั่วคราว (Amaurosis fugax)',
        prompt: 'หลอดเลือดสมองเส้นใด (ACA, MCA, PCA) ที่หากอุดตันแล้วทำให้หน้าและแขนฝั่งตรงข้ามอ่อนแรงมากที่สุด?'
      }
    ]
  }
];

/* ═══════════════════════════════════════════════════════════════════════════
   15 PHYSIOLOGY CHAPTERS (Deep Mechanisms, Feedback Loops, Equations, Sim Links)
   ═══════════════════════════════════════════════════════════════════════════ */
window.ATLAS_PHYSIOLOGY = [
  {
    system: 'heart', simId: 'cardiac',
    title: 'สรีรวิทยาหัวใจและวงจรการเต้น (Cardiac Cycle & Hemodynamics)',
    concepts: [
      'ไฟฟ้าหัวใจ: SA node (60–100 bpm) → ผนังห้องบน (P wave) → ชะลอที่ AV node (PR 0.12–0.20 s) → Bundle of His → Purkinje fibers (QRS <0.12 s) → คลายตัว (T wave)',
      'Action Potential ของกล้ามเนื้อหัวใจมีระยะ Plateau (Phase 2 — Ca²⁺ ไหลเข้าสมดุล K⁺ ไหลออก) ทำให้เกิด Effective Refractory Period ยาว ป้องกันหัวใจเป็นตะคริว (Tetany)',
      'กฎ Frank–Starling: ยิ่ง Venous return (Preload) มาก กล้ามเนื้อหัวใจยิ่งยืดออกพอดีและบีบตัวแรงขึ้น เพิ่ม Stroke Volume โดยอัตโนมัติ',
      'วงจร Wiggers: ลิ้น AV ปิดเกิดเสียง S1 → Isovolumetric contraction → ลิ้น Semilunar เปิดขับเลือด (Ejection) → ปิดเกิดเสียง S2 → Isovolumetric relaxation → เติมเลือดใหม่'
    ],
    equations: ['CO = HR × SV (ปกติ ~70 × 70 ≈ 4.9 L/min)', 'MAP ≈ DBP + 1/3(SBP − DBP) = CO × SVR', 'EF = (EDV − ESV) / EDV × 100% (ปกติ 55–70%)'],
    structures: ['heart_left_ventricle','heart_right_atrium','heart_valves','coronary_arteries']
  },
  {
    system: 'respiratory', simId: 'respiratory',
    title: 'กลศาสตร์การหายใจและการแลกเปลี่ยนก๊าซ (Respiratory Mechanics)',
    concepts: [
      'กฎของบอยล์ (P₁V₁ = P₂V₂): กะบังลมหดลงขยายปริมาตรช่องอก → ความดันถุงลมลดต่ำกว่าบรรยากาศ (-1 cmH₂O) → อากาศไหลเข้า',
      'สาร Surfactant จาก Type II pneumocytes ลดแรงตึงผิวตามกฎ Laplace (P = 2T/r) ป้องกันถุงลมเล็กยุบแฟบและเพิ่ม Lung compliance',
      'เส้นโค้ง Oxygen–Hemoglobin Dissociation รูปตัว S: เลื่อนขวา (ปล่อย O₂ ให้เนื้อเยื่อมากขึ้น) เมื่อ CADET face right — CO₂↑, Acid(H⁺↑), 2,3-BPG↑, Exercise, Temp↑',
      'การควบคุมการหายใจหลักตอบสนองต่อ CO₂ ผ่าน Central chemoreceptors (Medulla รับรู้ pH ของ CSF) และเสริมด้วย Peripheral chemoreceptors (Carotid/Aortic bodies รับรู้ PaO₂ < 60 mmHg)'
    ],
    equations: ['V̇A = RR × (VT − VD) ≈ 14 × (500 − 150) = 4.9 L/min', 'PAO₂ = FiO₂(760 − 47) − PaCO₂ / 0.8', 'Henderson–Hasselbalch: pH = 6.1 + log([HCO₃⁻] / 0.03×PaCO₂)'],
    structures: ['diaphragm','trachea','bronchial_tree','right_lung','left_lung','pleura']
  },
  {
    system: 'urinary', simId: 'renal',
    title: 'การกรองของหน่วยไตและสมดุลน้ำ-เกลือแร่ (Renal Physiology)',
    concepts: [
      'แรงดันสุทธิการกรอง (Starling forces): แรงดันเลือดใน Glomerulus (PGC ~55 mmHg) ชนะแรงดันต้านจากแคปซูลและแรงดันออสโมติกโปรตีน ส่งผลให้ได้ GFR ~125 mL/min',
      'Autoregulation: กลไก Myogenic และ Tubuloglomerular feedback (Macula densa ตรวจ NaCl) คงค่า GFR ให้เสถียรในช่วง MAP 80–180 mmHg',
      'ระบบ Countercurrent multiplier ใน Loop of Henle สร้างความเข้มข้นใน Renal medulla สูงถึง 1,200 mOsm/L เพื่อให้ฮอร์โมน ADH เปิดช่องน้ำ Aquaporin-2 ดูดน้ำกลับเมื่อขาดน้ำ',
      'ระบบ RAAS: Renin → Angiotensin II (หด Efferent arteriole รักษา GFR + กระตุ้น Aldosterone ดูด Na⁺ ขับ K⁺/H⁺)'
    ],
    equations: ['GFR = Kf × [(PGC − PBS) − (πGC − πBS)]', 'Clearance: Cx = (Ux × V) / Px', 'FENa = [(UNa × PCr) / (PNa × UCr)] × 100% (<1% = Pre-renal)'],
    structures: ['right_kidney','left_kidney','renal_arteries','ureters','urinary_bladder']
  },
  {
    system: 'nervous', simId: 'neuro',
    title: 'ศักย์ไฟฟ้าประสาทและการสื่อประสาท (Neurophysiology)',
    concepts: [
      'Resting Membrane Potential (-70 mV) คงสภาพด้วย Na⁺/K⁺-ATPase (ปั๊ม 3 Na⁺ ออก · 2 K⁺ เข้า) และการรั่วของช่อง K⁺ เป็นหลัก',
      'Action Potential: เมื่อกระตุ้นถึง Threshold (-55 mV) ช่อง Voltage-gated Na⁺ เปิดพรวด (Depolarization ถึง +30 mV) ตามด้วยช่อง Na⁺ ปิดและช่อง K⁺ เปิด (Repolarization & Hyperpolarization)',
      'Saltatory Conduction: ปลอกไมอีลิน (Oligodendrocytes ใน CNS · Schwann cells ใน PNS) ทำให้สัญญาณกระโดดข้าม Nodes of Ranvier เร็วขึ้นถึง 50–100 เท่า',
      'การสื่อสารข้ามไซแนปส์: Ca²⁺ ไหลเข้าปลายแอกซอนกระตุ้นถุงสารสื่อประสาทปล่อย Glutamate (กระตุ้น), GABA/Glycine (ยับยั้ง), ACh, Dopamine หรือ Serotonin'
    ],
    equations: ['Nernst Eq: E_ion = (61.5/z) log([Out]/[In]) → EK ≈ -90 mV, ENa ≈ +60 mV', 'CPP = MAP − ICP (เป้าหมาย >60 mmHg)'],
    structures: ['frontal_lobe','cerebellum','brainstem','spinal_cord','vagus_nerve']
  },
  {
    system: 'endocrine', simId: 'endocrine',
    title: 'วงจรป้อนกลับฮอร์โมนและเมแทบอลิซึมกลูโคส',
    concepts: [
      'ฮอร์โมนแบ่ง 2 กลุ่มหลัก: Peptide/Catecholamine (ละลายน้ำ จับตัวรับผิวเซลล์ ใช้ cAMP/IP3 ออกฤทธิ์เร็ว) และ Steroid/Thyroid (ละลายไขมัน ทะลุเข้าจับตัวรับในนิวเคลียสปรับการถอดรหัสยีน)',
      'สมดุลน้ำตาล: Insulin เป็นฮอร์โมนเดียวที่ลดน้ำตาลในเลือด (Anabolic: สร้างไกลโคเจน ไขมัน โปรตีน) ขณะที่ Counter-regulatory hormones มีถึง 4 ตัว (Glucagon, Epinephrine, Cortisol, GH)',
      'แกน Hypothalamus → Pituitary → Target gland ใช้กลไก Negative feedback ยับยั้งการหลั่งส่วนเกินอย่างแม่นยำ (ยกเว้น Estrogen สูงช่วงกลางรอบเดือนที่เกิด Positive feedback กระตุ้น LH surge ตกไข่)'
    ],
    equations: ['HOMA-IR = (Fasting Glucose × Fasting Insulin) / 405', 'Corrected Ca²⁺ = Measured Ca²⁺ + 0.8 × (4.0 − Albumin)'],
    structures: ['pituitary_pineal','thyroid_parathyroid','adrenal_glands','pancreatic_islets']
  },
  {
    system: 'arteries', simId: 'cardiac',
    title: 'พลศาสตร์การไหลเวียนและความดันหลอดเลือดแดง',
    concepts: [
      'กฎของปัวเซย (Poiseuille Law): แรงต้านแปรผกผันกับรัศมีหลอดเลือดยกกำลัง 4 (R ∝ 1/r⁴) — หากหลอดเลือดฝอย Arterioles หดตัวลงครึ่งเดียว แรงต้านจะพุ่งขึ้น 16 เท่า!',
      'Windkessel effect: ความยืดหยุ่นของเอออร์ตาเก็บพลังงานช่วงหัวใจบีบแล้วดันเลือดต่อเนื่องช่วงคลายตัว (หากหลอดเลือดแข็งในผู้สูงอายุ Pulse pressure จะกว้างขึ้น)',
      'Baroreceptor reflex ที่ Carotid sinus (CN IX) และ Aortic arch (CN X) ตอบสนองต่อการเปลี่ยนแปลงความดันเลือดภายในไม่กี่วินาที'
    ],
    equations: ['Q = ΔP / R', 'R = 8ηL / (πr⁴)', 'Pulse Pressure = SBP − DBP (ปกติ 30–50 mmHg)'],
    structures: ['aortic_arch','carotid_arteries','circle_of_willis','thoracic_abdominal_aorta']
  },
  {
    system: 'veins', simId: 'cardiac',
    title: 'หลอดเลือดดำความจุสูงและระบบพอร์ทัลตับ',
    concepts: [
      'ระบบหลอดเลือดดำเก็บสำรองเลือดกว่า 60–65% ของปริมาณเลือดทั้งร่างกาย (Capacitance vessels) การหดตัวของหลอดเลือดดำโดย Sympathetic ช่วยดัน Preload กลับหัวใจทันทีเวลาเสียเลือด',
      'กลไกพยุง Venous return 3 ประการ: ปั๊มกล้ามเนื้อน่อง (Skeletal muscle pump), ลิ้นกันไหลย้อน (Venous valves) และปั๊มหายใจ (Respiratory pump)',
      'ระบบ Hepatic portal vein นำสารอาหารและยาจากทางเดินอาหารทั้งหมดเข้ากรองและแปรรูปที่ตับก่อนเข้าสู่กระแสเลือดใหญ่'
    ],
    equations: ['Venous Return = (MSFP − RAP) / Rv', 'Starling Capillary Fluid Exchange: Jv = Kf[(Pc − Pi) − σ(πc − πi)]'],
    structures: ['superior_vena_cava','inferior_vena_cava','jugular_veins','hepatic_portal_vein','lower_limb_veins']
  },
  {
    system: 'digestive', simId: 'endocrine',
    title: 'การย่อย การดูดซึม และระบบประสาทลำไส้ (Enteric Nervous System)',
    concepts: [
      'ทางเดินอาหารมี "สมองที่สอง" (Enteric nervous system — เซลล์ประสาทกว่า 100 ล้านเซลล์) ควบคุมคลื่นบีบตัวและการหลั่งน้ำย่อยได้เองอย่างอิสระ',
      'การหลั่งกรดกระเพาะแบ่ง 3 ระยะ: Cephalic (แค่คิด/ได้กลิ่นผ่าน Vagus), Gastric (อาหารยืดผนัง + โปรตีนกระตุ้น Gastrin) และ Intestinal (ยับยั้งเมื่อกรด/ไขมันลง Duodenum ผ่าน Secretin & CCK)',
      'การดูดซึมน้ำตาลกลูโคสที่ลำไส้เล็กใช้ตัวขนส่งร่วม SGLT1 (พึ่ง Na⁺ — จึงเป็นที่มาของผงเกลือแร่ ORS ที่มีทั้งเกลือและน้ำตาลช่วยดูดน้ำในโรคท้องเสีย!)'
    ],
    equations: ['น้ำเข้าทางเดินอาหาร ~9 ลิตร/วัน (กิน 2 L + น้ำย่อย 7 L) → ดูดกลับ >98% เหลืออุจจาระ ~150 mL'],
    structures: ['stomach','liver','pancreas','duodenum','small_intestine','large_intestine']
  },
  {
    system: 'muscular', simId: null,
    title: 'การหดตัวของกล้ามเนื้อและกลไก Sliding Filament',
    concepts: [
      'Excitation–Contraction Coupling: สัญญาณประสาทปล่อย ACh ที่ NMJ → Action potential วิ่งลง T-tubules → ปล่อย Ca²⁺ จาก Sarcoplasmic reticulum จับ Troponin C → เปิดทางให้หัว Myosin ดึงสาย Actin เข้าหากันโดยใช้ ATP',
      'ATP จำเป็นทั้งในการ "ง้างหัว Myosin" และ "ปล่อยหัว Myosin ออกจาก Actin" (เมื่อเสียชีวิตไม่มี ATP กล้ามเนื้อจึงแข็งเกร็ง = Rigor mortis)',
      'เส้นใยกล้ามเนื้อ Type I (แดง ช้า ทนทาน ใช้แอโรบิกมากในกล้ามเนื้อทรงตัว/วิ่งมาราธอน) vs Type IIb (ขาว เร็ว แรงมาก ใช้ไกลโคไลซิสในการวิ่งสปรินต์)'
    ],
    equations: ['Motor Unit = 1 Alpha Motor Neuron + เส้นใยกล้ามเนื้อทั้งหมดที่มันเลี้ยง'],
    structures: ['diaphragm','biceps_brachii','quadriceps','gastrocnemius_soleus','rotator_cuff']
  },
  {
    system: 'skeletal', simId: null,
    title: 'การสร้าง-สลายกระดูกและสมดุลแคลเซียม (Bone Remodeling)',
    concepts: [
      'กระดูกเป็นเนื้อเยื่อที่มีชีวิตซึ่งถูกซ่อมสร้างใหม่ตลอดชีวิต (~10% ของมวลกระดูกผู้ใหญ่ต่อปี) ผ่านสมดุลของ Osteoblasts (สร้างกระดูก) และ Osteoclasts (สลายกระดูก — ถูกกระตุ้นด้วย RANKL)',
      'กฎของวูล์ฟ (Wolff Law): กระดูกจะปรับโครงสร้างให้หนาและแข็งแรงขึ้นตามแนวแรงกดที่ได้รับจริง การออกกำลังกายลงน้ำหนักจึงช่วยต้านโรคกระดูกพรุน',
      'ไขกระดูกแดงในกระดูกสันอก เชิงกราน ซี่โครง และสันหลัง ทำหน้าที่สร้างเม็ดเลือดแดง (~2 ล้านเซลล์/วินาที!) เม็ดเลือดขาว และเกล็ดเลือด'
    ],
    equations: ['แคลเซียมในร่างกาย 99% เก็บในกระดูก (Hydroxyapatite) · 1% ในเลือดและเซลล์'],
    structures: ['skull_cranium','lumbar_spine','pelvic_girdle','femur','sternum']
  },
  {
    system: 'senses', simId: 'neuro',
    title: 'การแปลงสัญญาณประสาทสัมผัสพิเศษ (Sensory Transduction)',
    concepts: [
      'การมองเห็น: แตกต่างจากสัมผัสอื่นตรงที่แสงทำให้เซลล์รับแสงเกิด "Hyperpolarization" ลดการปล่อย Glutamate ลง และปรับความสว่างได้กว้างถึง 10 ยกกำลัง 10 เท่า',
      'การได้ยิน: หูชั้นกลางปรับความต้านทานอิมพีแดนซ์จากอากาศสู่ของเหลว (ขยายแรงดัน ~20 เท่า) และแยกความถี่เสียงตามตำแหน่งของ Basilar membrane (Tonotopy)',
      'การทรงตัว: ของเหลวใน Semicircular canals 3 ระนาบตั้งฉากตรวจจับการหมุน ส่วนหินปูน Otoliths ใน Utricle/Saccule ตรวจจับความเร่งเชิงเส้นและแรงโน้มถ่วง'
    ],
    equations: ['ระดับความดังเสียง (dB) = 20 log₁₀(P / P₀) — เสียง >85 dB นานทำลาย Hair cells'],
    structures: ['eye_optic','ear_vestibulocochlear','olfactory_nasal','tongue_gustatory']
  },
  {
    system: 'lymphatic', simId: null,
    title: 'สรีรวิทยาภูมิคุ้มกันโดยกำเนิดและแบบจำเพาะ',
    concepts: [
      'ภูมิคุ้มกันโดยกำเนิด (Innate): ตอบสนองทันที (นาที-ชม.) ไม่จำเพาะเชื้อ เช่น ผิวหนัง Neutrophils, Macrophages, NK cells และระบบ Complement',
      'ภูมิคุ้มกันแบบจำเพาะ (Adaptive): พัฒนาความจำระยะยาว (Memory cells — หลักการของวัคซีน!) แบ่งเป็น Humoral immunity (B cells → แอนติบอดี IgG/IgM/IgA) และ Cell-mediated immunity (CD4⁺ Helper & CD8⁺ Cytotoxic T cells)',
      'การหมุนเวียนน้ำเหลืองช่วยเก็บโปรตีนส่วนเกินจากช่องว่างระหว่างเซลล์ (~2–4 L/วัน) กลับสู่กระแสเลือด ป้องกันภาวะบวมน้ำเหลือง (Lymphedema)'
    ],
    equations: ['ลำดับแอนติบอดีหลังติดเชื้อ/วัคซีน: IgM ขึ้นก่อน (เฉียบพลัน) → IgG ขึ้นตามและอยู่นาน'],
    structures: ['spleen','thymus','lymph_nodes','thoracic_duct']
  },
  {
    system: 'reproductive', simId: 'endocrine',
    title: 'สรีรวิทยาแกนฮอร์โมนสืบพันธุ์ (HPG Axis)',
    concepts: [
      'การหลั่ง GnRH จาก Hypothalamus ต้องหลั่งเป็น "จังหวะ (Pulsatile)" จึงจะกระตุ้น FSH/LH ได้ (หากให้ยา GnRH analog ต่อเนื่องแบบไม่เป็นจังหวะจะกดฮอร์โมนเพศลง — ใช้รักษามะเร็งต่อมลูกหมาก/เยื่อบุมดลูกเจริญผิดที่!)',
      'ในเพศหญิง รอบรังไข่ (Follicular → Ovulation → Luteal) ประสานกับรอบมดลูก (Proliferative → Secretory → Menstruation) อย่างแม่นยำ',
      'ในเพศชาย ระดับ Testosterone ถูกควบคุมคงที่ด้วยวงจร Negative feedback และเปลี่ยนเป็น DHT ที่มีฤทธิ์แรงกว่าในต่อมลูกหมากและรูขุมขน'
    ],
    equations: ['หากเกิดการปฏิสนธิ: Syncytiotrophoblast หลั่ง β-hCG พยุง Corpus luteum สร้าง Progesterone ในช่วง 8–10 สัปดาห์แรก'],
    structures: ['uterus','ovaries_tubes','prostate','testes_epididymis','mammary_glands']
  },
  {
    system: 'integumentary', simId: null,
    title: 'การควบคุมอุณหภูมิร่างกายและการสมานแผลของผิวหนัง',
    concepts: [
      'Thermoregulation: ไฮโปทาลามัสส่วนหน้า (Anterior) สั่งระบายความร้อนเมื่อร้อนเกินไป (ขยายหลอดเลือดผิวหนัง + เหงื่อออก) ส่วนหลัง (Posterior) สั่งสงวนความร้อนและหนาวสั่นเมื่อเย็น',
      'ไข้ (Fever) เกิดจากสาร Pyrogens (IL-1, IL-6, TNF-α) กระตุ้น PGE₂ ในไฮโปทาลามัสให้ขยับ "จุดตั้งอุณหภูมิ (Set point)" สูงขึ้น (ยาลดไข้ Paracetamol/NSAIDs ออกฤทธิ์ยับยั้ง COX ลด PGE₂)',
      'การสมานแผล 4 ขั้นตอน: Hemostasis → Inflammation → Proliferation (สร้างเนื้อเยื่อ Granulation & คอลลาเจน Type III) → Remodeling (เปลี่ยนเป็น Type I แข็งแรง)'
    ],
    equations: ['อุณหภูมิแกนกลางร่างกายปกติ: 36.5–37.5 °C'],
    structures: ['skin_envelope','cranial_scalp_nails']
  },
  {
    system: 'connective', simId: null,
    title: 'ชีวกลศาสตร์เนื้อเยื่อเกี่ยวพัน คอลลาเจน และเยื่อเซรัส',
    concepts: [
      'เส้นใยคอลลาเจน Type I ให้แรงต้านการดึงมหาศาลในเอ็นและกระดูก (วิตามิน C จำเป็นต่อการเติมหมู่ Hydroxyl สร้างเกลียวสามสาย — ขาดวิตามิน C เกิดโรคลักปิดลักเปิด Scurvy!)',
      'เส้นใย Elastin ให้ความยืดหยุ่นคืนตัวในหลอดเลือดใหญ่และเนื้อปอด (ความผิดปกติของยีน Fibrillin-1 ใน Marfan syndrome ทำให้ผนังเอออร์ตาโป่งและฉีกง่าย)',
      'เยื่อเซรัส (Pericardium, Pleura, Peritoneum) หลั่งของเหลวหล่อลื่นลดแรงเสียดทานของอวัยวะที่เคลื่อนไหวตลอดเวลา'
    ],
    equations: ['ชนิดคอลลาเจนหลัก: Type I (กระดูก/เอ็น/ผิวหนัง) · Type II (กระดูกอ่อน) · Type III (หลอดเลือด/เนื้อเยื่อใหม่) · Type IV (Basement membrane)'],
    structures: ['pericardium','knee_ligaments','achilles_tendon','intervertebral_discs','shoulder_capsule']
  }
];

/* ═══════════════════════════════════════════════════════════════════════════
   CLINICAL & NL LICENSING CASE QUIZ BANK (30 High-Yield Questions)
   ═══════════════════════════════════════════════════════════════════════════ */
window.ATLAS_CASE_QUIZ = [
  {
    id: 'q1', system: 'heart', structureId: 'coronary_arteries',
    q: 'ผู้ป่วยชาย 58 ปี เจ็บแน่นกลางอกร้าวแขนซ้าย ECG พบ ST-elevation ใน leads V1–V4 หลอดเลือดหัวใจเส้นใดมีโอกาสอุดตันมากที่สุด?',
    choices: ['Left Anterior Descending (LAD)', 'Right Coronary Artery (RCA)', 'Left Circumflex Artery (LCx)', 'Posterior Descending Artery (PDA)'],
    ans: 0,
    exp: 'Leads V1–V4 สะท้อนผนังด้านหน้าและผนังกั้นห้องล่างของหัวใจ (Anterior & Septal walls) ซึ่งเลี้ยงหลักโดยหลอดเลือดแดง LAD'
  },
  {
    id: 'q2', system: 'heart', structureId: 'heart_valves',
    q: 'จุดฟังเสียงลิ้นหัวใจ Mitral (Mitral area) ที่ถูกต้องบนผนังทรวงอกคือตำแหน่งใด?',
    choices: ['ช่องซี่โครงที่ 2 ชิดขอบขวาของสันอก', 'ช่องซี่โครงที่ 2 ชิดขอบซ้ายของสันอก', 'ช่องซี่โครงที่ 5 แนวกึ่งกลางไหปลาร้าซ้าย (5th L-ICS MCL)', 'ช่องซี่โครงที่ 4 ชิดขอบซ้ายของสันอก'],
    ans: 2,
    exp: 'จำด้วย "All Physicians Take Money": Aortic (2nd R-ICS), Pulmonic (2nd L-ICS), Tricuspid (4th–5th L-LSB), Mitral (5th L-ICS MCL ที่ยอดหัวใจ Apex)'
  },
  {
    id: 'q3', system: 'skeletal', structureId: 'skull_cranium',
    q: 'นักกีฬาถูกกระแทกบริเวณขมับ (Pterion) หมดสติชั่วครู่ ตื่นรู้ตัวดีแล้วซึมลงใน 2 ชม. CT brain พบเลือดออกรูปเลนส์นูน (Biconvex) เกิดจากการฉีกขาดของหลอดเลือดใด?',
    choices: ['Bridging cortical veins', 'Middle meningeal artery', 'Anterior communicating artery', 'Internal jugular vein'],
    ans: 1,
    exp: 'บริเวณ Pterion เป็นรอยต่อกระดูกกะโหลกที่บางที่สุด มี Middle meningeal artery ทอดชิดด้านใน เมื่อฉีกขาดจะเกิด Epidural hematoma รูปเลนส์นูนและมี Lucid interval'
  },
  {
    id: 'q4', system: 'skeletal', structureId: 'humerus',
    q: 'ผู้ป่วยอุบัติเหตุกระดูกต้นแขนหักช่วงกลางลำ (Midshaft humerus fracture) และมีอาการข้อมือตก (Wrist drop) เส้นประสาทใดได้รับบาดเจ็บ?',
    choices: ['Axillary nerve', 'Median nerve', 'Radial nerve', 'Ulnar nerve'],
    ans: 2,
    exp: 'Radial nerve ทอดพันอยู่ในร่อง Spiral (Radial) groove ช่วงกลางกระดูกต้นแขน เมื่อบาดเจ็บจะทำให้กล้ามเนื้อเหยียดข้อมือและนิ้วมืออ่อนแรง เกิด Wrist drop'
  },
  {
    id: 'q5', system: 'muscular', structureId: 'diaphragm',
    q: 'โครงสร้างใดลอดผ่านช่องเปิดกะบังลมที่ระดับกระดูกสันหลัง T10 (Esophageal hiatus)?',
    choices: ['Inferior vena cava', 'Esophagus และ Vagus nerve trunks', 'Descending aorta และ Thoracic duct', 'Phrenic nerve ทั้งสองข้าง'],
    ans: 1,
    exp: 'กฎจำ "I ate(8) 10 eggs at 12": T8 = IVC · T10 = Esophagus + Vagus nerves · T12 = Aorta + Thoracic duct + Azygos vein'
  },
  {
    id: 'q6', system: 'respiratory', structureId: 'trachea',
    q: 'เด็กเล็กสำลักเม็ดถั่วลิสงขณะนั่งเล่น มีโอกาสสูงที่สุดที่เม็ดถั่วจะตกลงไปอุดกั้นตำแหน่งใด?',
    choices: ['Left main bronchus', 'Right main bronchus', 'Left superior lobar bronchus', 'Esophageal hiatus'],
    ans: 1,
    exp: 'หลอดลมหลักข้างขวา (Right main bronchus) มีลักษณะกว้างกว่า สั้นกว่า และวางตัวตั้งดิ่งเกือบต่อแนวตรงจากหลอดลมใหญ่ สิ่งแปลกปลอมจึงมักตกลงปอดขวา'
  },
  {
    id: 'q7', system: 'respiratory', structureId: 'rib_cage',
    q: 'ในการเจาะระบายน้ำหรือลมจากช่องเยื่อหุ้มปอด (Thoracentesis / ICD) ต้องแทงเข็มชิดขอบใดของกระดูกซี่โครงเพื่อป้องกันการบาดเจ็บชุดหลอดเลือด-เส้นประสาท VAN?',
    choices: ['ชิดขอบล่างของกระดูกซี่โครงบน', 'ชิดขอบบนของกระดูกซี่โครงล่าง', 'เจาะกลางช่องซี่โครงโดยไม่สนขอบกระดูก', 'เจาะผ่านกระดูกซี่โครงโดยตรง'],
    ans: 1,
    exp: 'ชุดหลอดเลือดดำ-แดงและเส้นประสาทซี่โครง (Vein, Artery, Nerve) ซ่อนอยู่ในร่อง Costal groove ใต้ขอบล่างของซี่โครงบน จึงต้องแทงชิดขอบบนของซี่โครงล่างเสมอ'
  },
  {
    id: 'q8', system: 'nervous', structureId: 'frontal_lobe',
    q: 'ผู้ป่วยโรคหลอดเลือดสมองฟังเข้าใจคำสั่งทุกอย่างได้ดี แต่พูดติดขัดเป็นคำสั้น ๆ ไม่คล่อง รอยโรคอยู่ที่บริเวณใด?',
    choices: ['Broca area (Frontal lobe ซีกเด่น)', 'Wernicke area (Temporal lobe ซีกเด่น)', 'Primary visual cortex (Occipital lobe)', 'Cerebellar hemisphere'],
    ans: 0,
    exp: 'Broca (Expressive) aphasia เกิดจากรอยโรคที่ Inferior frontal gyrus ซีกเด่น (มักเป็นซีกซ้าย เลี้ยงด้วย MCA Superior division) ผู้ป่วยเข้าใจภาษาแต่เรียบเรียงคำพูดไม่คล่อง'
  },
  {
    id: 'q9', system: 'nervous', structureId: 'cerebellum',
    q: 'ผู้ป่วยมีเนื้องอกกดเบียดสมองน้อยซีกขวา (Right cerebellar hemisphere) จะตรวจพบอาการเดินเซและชี้จมูกพลาด (Dysmetria) ที่ด้านใดของร่างกาย?',
    choices: ['ซีกซ้าย (ฝั่งตรงข้าม)', 'ซีกขวา (ฝั่งเดียวกัน)', 'เฉพาะใบหน้าซีกซ้าย', 'เฉพาะขาซีกซ้าย'],
    ans: 1,
    exp: 'สมองน้อยมีวงจรไขว้สองชั้น (Double decussation) ทำให้ควบคุมความแม่นยำของร่างกายฝั่งเดียวกัน (Ipsilateral — "Fall toward the lesion")'
  },
  {
    id: 'q10', system: 'nervous', structureId: 'lumbar_spine',
    q: 'การเจาะน้ำไขสันหลัง (Lumbar Puncture) ในผู้ใหญ่ควรเลือกแทงเข็มที่ช่องระหว่างกระดูกสันหลังระดับใดเพื่อความปลอดภัยไม่โดนเนื้อไขสันหลัง?',
    choices: ['T10–T11', 'T12–L1', 'L3–L4 หรือ L4–L5', 'S2–S3'],
    ans: 2,
    exp: 'เนื้อไขสันหลังผู้ใหญ่สิ้นสุดที่ระดับ L1–L2 (Conus medullaris) จึงเจาะที่ช่อง L3–L4 หรือ L4–L5 (แนวระดับยอดกระดูกเชิงกราน Iliac crest) ซึ่งมีเพียงรากประสาท Cauda equina ที่หลบเข็มได้'
  },
  {
    id: 'q11', system: 'digestive', structureId: 'hepatic_portal_vein',
    q: 'ภาวะตับแข็งจนเกิด Portal hypertension ไม่สัมพันธ์กับจุดเชื่อมหลอดเลือดพอร์ทัล-ซิสเต็มมิก (Portosystemic shunt) ตำแหน่งใด?',
    choices: ['Esophageal varices (หลอดอาหารส่วนล่าง)', 'Caput medusae (รอบสะดือ)', 'Anorectal varices (ไส้ตรง)', 'Pulmonary varices (ขั้วปอด)'],
    ans: 3,
    exp: '3 จุด Portosystemic anastomoses สำคัญคือ หลอดอาหารส่วนล่าง (Left gastric–Azygos), รอบสะดือ (Paraumbilical–Epigastric) และไส้ตรง (Superior–Middle/Inferior rectal)'
  },
  {
    id: 'q12', system: 'digestive', structureId: 'small_intestine',
    q: 'ผู้ป่วยโรค Crohn disease ได้รับการผ่าตัดตัดลำไส้เล็กส่วนปลาย (Terminal ileum) ออกยาว 80 ซม. มีความเสี่ยงสูงที่จะขาดสารใดมากที่สุด?',
    choices: ['ธาตุเหล็ก (Iron)', 'วิตามิน B12 และเกลือน้ำดี', 'วิตามิน C', 'คาร์โบไฮเดรตเชิงเดี่ยว'],
    ans: 1,
    exp: 'Terminal ileum เป็นตำแหน่งจำเพาะเพียงแห่งเดียวในการดูดซึมวิตามิน B12 (คู่กับ Intrinsic factor) และการดูดซึมเกลือน้ำดีกลับคืน (Enterohepatic circulation)'
  },
  {
    id: 'q13', system: 'digestive', structureId: 'rectum_anus',
    q: 'ผู้ป่วยมีก้อนยื่นที่ทวารหนัก "เหนือเส้น Pectinate (Dentate) line" เลือดออกแดงสดแต่ไม่เจ็บปวด ลักษณะการระบายน้ำเหลืองของบริเวณนี้ส่งไปที่ต่อมใด?',
    choices: ['Superficial inguinal lymph nodes', 'Internal iliac lymph nodes', 'Axillary lymph nodes', 'Popliteal lymph nodes'],
    ans: 1,
    exp: 'เหนือ Pectinate line รับประสาท Visceral (จึงไม่เจ็บ) เลือดดำเข้า Portal system และน้ำเหลืองระบายเข้า Internal iliac nodes · ส่วนใต้ Pectinate line เจ็บมากและระบายเข้า Superficial inguinal nodes'
  },
  {
    id: 'q14', system: 'urinary', structureId: 'ureters',
    q: 'ขณะผ่าตัดมดลูก ศัลยแพทย์ต้องระวังการผูกหลอดเลือดแดงมดลูก (Uterine artery) เพราะโครงสร้างใดทอดลอดอยู่ด้านใต้ทันที ("Water under the bridge")?',
    choices: ['Ovarian artery', 'Ureter (ท่อไต)', 'External iliac vein', 'Sciatic nerve'],
    ans: 1,
    exp: 'ท่อไต (Ureter) ทอดลอดใต้ Uterine artery ห่างจากปากมดลูกเพียง ~1.5–2 ซม. จึงเป็นตำแหน่งที่เสี่ยงเกิด Iatrogenic ureteral injury บ่อยที่สุดในการผ่าตัดมดลูก'
  },
  {
    id: 'q15', system: 'urinary', structureId: 'left_kidney',
    q: 'ชายอายุ 64 ปี มีเส้นเลือดขอดถุงอัณฑะข้างซ้าย (Left varicocele) เกิดขึ้นใหม่และไม่ยุบแม้เวลานอนราบ ควรนึกถึงพยาธิสภาพที่อวัยวะใดเป็นอันดับแรก?',
    choices: ['ก้อนมะเร็งไตซ้าย (Left Renal Cell Carcinoma) อุด Left renal vein', 'นิ่วในถุงน้ำดี', 'ไส้ติ่งอักเสบ', 'ต่อมไทมัสโต'],
    ans: 0,
    exp: 'Left testicular vein เทตั้งฉากเข้า Left renal vein (ต่างจากข้างขวาที่เข้า IVC โดยตรง) หากมีก้อนมะเร็งไตซ้ายลุกลามอุด Left renal vein จะทำให้เลือดดำอัณฑะซ้ายคั่งไม่ยุบในท่านอน'
  },
  {
    id: 'q16', system: 'endocrine', structureId: 'pituitary_pineal',
    q: 'ผู้ป่วยหญิง 32 ปี น้ำนมไหลโดยไม่ได้ตั้งครรภ์ ประจำเดือนขาด และตรวจลานสายตาพบ Bitemporal hemianopia ก้อนเนื้องอกน่าจะอยู่ที่ตำแหน่งใดและกดโครงสร้างใด?',
    choices: ['Pineal gland กด Superior colliculus', 'Pituitary adenoma กด Optic chiasm', 'Thyroid nodule กด Recurrent laryngeal nerve', 'Cerebellar tumor กด Fourth ventricle'],
    ans: 1,
    exp: 'Prolactinoma ที่ต่อมใต้สมองในแอ่ง Sella turcica เมื่อขยายขึ้นด้านบนจะกด Optic chiasm ทำลายเส้นใยไขว้จากจอตาด้านใน เกิด Bitemporal hemianopia'
  },
  {
    id: 'q17', system: 'endocrine', structureId: 'thyroid_parathyroid',
    q: 'หลังผ่าตัดต่อมไทรอยด์ 12 ชม. ผู้ป่วยมีอาการชาปลายนิ้ว มือจีบเกร็งเมื่อรัดผ้าวัดความดัน (Trousseau sign บวก) เกิดจากภาวะใด?',
    choices: ['บาดเจ็บต่อมพาราไทรอยด์ → แคลเซียมในเลือดต่ำ (Hypocalcemia)', 'ขาดฮอร์โมนไทรอยด์เฉียบพลัน', 'บาดเจ็บเส้นประสาท Phrenic', 'น้ำตาลในเลือดต่ำ'],
    ans: 0,
    exp: 'ต่อมพาราไทรอยด์ 4 เม็ดฝังชิดด้านหลังต่อมไทรอยด์ หากถูกตัดหรือขาดเลือดระหว่างผ่าตัดจะทำให้ PTH ตกและแคลเซียมในเลือดต่ำจนเกิดอาการเกร็ง (Tetany)'
  },
  {
    id: 'q18', system: 'endocrine', structureId: 'adrenal_glands',
    q: 'ผู้ป่วยมีเนื้องอกต่อมหมวกไตชั้นใน (Pheochromocytoma) เตรียมเข้ารับการผ่าตัด ยากลุ่มใดที่ต้องเริ่มให้ "เป็นลำดับแรก" เพื่อคุมความดันโลหิตอย่างปลอดภัย?',
    choices: ['Beta-blocker ก่อน Alpha-blocker', 'Alpha-blocker (เช่น Phenoxybenzamine) ก่อน Beta-blocker เสมอ', 'Insulin ฉีดเข้าเส้น', 'Loop diuretic ขนาดสูง'],
    ans: 1,
    exp: 'หากให้ Beta-blocker ก่อนจะไปปิดตัวรับ β2 ที่ช่วยขยายหลอดเลือด ทำให้ Adrenaline ไปกระตุ้น α1 หดหลอดเลือดอย่างรุนแรงไร้ตัวต้าน (Unopposed α1) จนความดันพุ่งวิกฤต'
  },
  {
    id: 'q19', system: 'lymphatic', structureId: 'spleen',
    q: 'หลังตัดม้ามจากอุบัติเหตุทางรถยนต์ พบจุดสีม่วงเข้มในเม็ดเลือดแดง (Howell-Jolly bodies) ผู้ป่วยจำเป็นต้องได้รับวัคซีนป้องกันเชื้อกลุ่มใด?',
    choices: ['เชื้อแบคทีเรียมีแคปซูล (Pneumococcus, Hib, Meningococcus)', 'เชื้อราที่ผิวหนัง', 'เฉพาะไวรัสตับอักเสบ A', 'ไม่จำเป็นต้องฉีดวัคซีนใดเพิ่มเติม'],
    ans: 0,
    exp: 'ม้ามเป็นอวัยวะหลักในการกำจัดแบคทีเรียที่มีแคปซูลหุ้ม (Encapsulated organisms: SHiN) ผู้ที่ไม่มีม้ามจึงเสี่ยงติดเชื้อรุนแรงถึงชีวิต (OPSI) ต้องได้รับวัคซีนครบชุด'
  },
  {
    id: 'q20', system: 'lymphatic', structureId: 'thoracic_duct',
    q: 'ชายอายุ 67 ปี น้ำหนักลด เบื่ออาหาร คลำพบต่อมน้ำเหลืองแข็งไม่เจ็บเหนือไหปลาร้าด้านซ้าย (Virchow node) สัมพันธ์กับการแพร่กระจายของมะเร็งผ่านทางเดินใด?',
    choices: ['Right lymphatic duct จากแขนขวา', 'Thoracic duct จากมะเร็งในช่องท้อง/กระเพาะอาหาร', 'External jugular vein จากสมอง', 'Carotid artery จากหัวใจ'],
    ans: 1,
    exp: 'Thoracic duct ลำเลียงน้ำเหลืองจากช่องท้องขึ้นไปเทเข้ามุมหลอดเลือดดำคอซ้าย (Left venous angle) เซลล์มะเร็งกระเพาะอาหาร/ช่องท้องจึงมักไปค้างที่ต่อมเหนือไหปลาร้าซ้าย'
  },
  {
    id: 'q21', system: 'connective', structureId: 'pericardium',
    q: 'ผู้ป่วยอุบัติเหตุกระแทกหน้าอก มีความดันตก 80/50 mmHg หลอดเลือดดำคอโป่งตึง (JVD) และเสียงหัวใจเบาลง (Beck triad) ภาวะใดกำลังคุกคามชีวิต?',
    choices: ['Cardiac tamponade (เลือดคั่งในถุงเยื่อหุ้มหัวใจบีบหัวใจ)', 'Acute appendicitis', 'Stable angina', 'Migraine headache'],
    ans: 0,
    exp: 'Beck triad (Hypotension + JVD + Muffled heart sounds) เป็นลักษณะจำเพาะของ Cardiac tamponade เพราะถุง Fibrous pericardium ไม่ยืดหยุ่น ทำให้เลือดที่คั่งบีบหัวใจจนคลายรับเลือดไม่ได้'
  },
  {
    id: 'q22', system: 'connective', structureId: 'knee_ligaments',
    q: 'นักฟุตบอลบิดเข่าขณะเท้าปักพื้น ได้ยินเสียง "ป๊อป" และเข่าบวมทันทีภายใน 1 ชม. การตรวจร่างกายใดมีความไวสูงสุดในการวินิจฉัยการฉีกขาดของเอ็นไขว้หน้า (ACL)?',
    choices: ['Lachman test (งอเข่า 20–30° ดึงหน้าแข้งมาด้านหน้า)', 'Thompson calf-squeeze test', 'Phalen wrist test', 'Spurling neck test'],
    ans: 0,
    exp: 'Lachman test เป็นการตรวจร่างกายที่ไวและแม่นยำที่สุดสำหรับ ACL tear เพราะท่างอเข่าเล็กน้อยช่วยลดแรงตึงของ Hamstrings ที่อาจขัดขวางการตรวจ'
  },
  {
    id: 'q23', system: 'muscular', structureId: 'gluteus_maximus',
    q: 'เมื่อผู้ป่วยยืนด้วยขาขวาเพียงข้างเดียว ปรากฏว่าสะโพกด้านซ้ายตกลง (Positive Trendelenburg sign) แสดงถึงความอ่อนแรงของกล้ามเนื้อใดและเส้นประสาทใด?',
    choices: ['Gluteus medius ข้างขวา (Right superior gluteal nerve)', 'Gluteus maximus ข้างซ้าย (Left inferior gluteal nerve)', 'Quadriceps ข้างซ้าย (Femoral nerve)', 'Soleus ข้างขวา (Tibial nerve)'],
    ans: 0,
    exp: 'ขณะยืนขาขวา Gluteus medius ข้างขวาต้องหดตัวดึงเชิงกรานฝั่งซ้ายไว้ไม่ให้ตก หาก Right superior gluteal nerve เสีย เชิงกรานฝั่งตรงข้าม (ซ้าย) จะตก'
  },
  {
    id: 'q24', system: 'arteries', structureId: 'aortic_arch',
    q: 'ชายอายุ 65 ปี ความดันสูงเรื้อรัง เจ็บหน้าอกฉับพลันเหมือนถูกฉีกทะลุกลางหลัง ความดันแขนขวา 185/100 แขนซ้าย 130/75 mmHg ภาวะฉุกเฉินใดต้องรีบวินิจฉัย?',
    choices: ['Aortic dissection (หลอดเลือดแดงใหญ่ฉีกเซาะ)', 'Costochondritis', 'GERD', 'BPPV'],
    ans: 0,
    exp: 'อาการเจ็บอกฉีกขาดร้าวทะลุหลังร่วมกับความดันแขนสองข้างต่างกัน >20 mmHg เป็นสัญญาณเตือนคลาสสิกของ Aortic dissection'
  },
  {
    id: 'q25', system: 'veins', structureId: 'inferior_vena_cava',
    q: 'หญิงตั้งครรภ์ 34 สัปดาห์ นอนหงายรอตรวจแล้วมีอาการหน้ามืด ความดันตก 84/50 mmHg วิธีแก้ไขเร่งด่วนอันดับแรกคือข้อใด?',
    choices: ['จัดท่านอนตะแคงซ้าย (Left lateral decubitus) เพื่อปลดแรงกดบน IVC', 'ให้ผู้ป่วยลุกวิ่งอยู่กับที่', 'กดหน้าอกทำ CPR ทันที', 'ให้ดื่มน้ำหวานแล้วนอนหงายต่อ'],
    ans: 0,
    exp: 'IVC ทอดชิดด้านขวาของกระดูกสันหลัง มดลูกขนาดใหญ่ในไตรมาส 3 จะกดทับ IVC ในท่านอนหงายทำให้ Venous return ลดลง (Supine hypotensive syndrome) การตะแคงซ้ายจะปลดแรงกดได้ทันที'
  },
  {
    id: 'q26', system: 'senses', structureId: 'tongue_gustatory',
    q: 'เมื่อให้ผู้ป่วยแลบลิ้นตรง ๆ พบว่าปลายลิ้นเฉียงชี้ไปทางด้านซ้าย แสดงถึงการบาดเจ็บของเส้นประสาทสมองคู่ใดและข้างใด?',
    choices: ['Left Hypoglossal nerve (CN XII ข้างซ้าย)', 'Right Hypoglossal nerve (CN XII ข้างขวา)', 'Left Vagus nerve (CN X)', 'Right Facial nerve (CN VII)'],
    ans: 0,
    exp: 'กล้ามเนื้อ Genioglossus ดันลิ้นยื่นไปข้างหน้าและเฉียงข้ามฝั่ง เมื่อ CN XII ข้างซ้ายเสีย ข้างขวาที่ดีจะดันปลายลิ้นเฉียงชี้ไปด้านซ้าย ("Lick your lesion")'
  },
  {
    id: 'q27', system: 'reproductive', structureId: 'ovaries_tubes',
    q: 'หญิง 27 ปี ขาดประจำเดือน 6 สัปดาห์ ปวดท้องน้อยขวาเฉียบพลัน มีเลือดออกกะปริดกะปรอย ผลตรวจปัสสาวะพบตั้งครรภ์ ตำแหน่งที่พบการตั้งครรภ์นอกมดลูกบ่อยที่สุดคือส่วนใด?',
    choices: ['Ampulla ของท่อนำไข่ (Fallopian tube)', 'ปากมดลูก (Cervix)', 'รังไข่ (Ovary)', 'กระเพาะปัสสาวะ'],
    ans: 0,
    exp: 'กว่า 75–80% ของการตั้งครรภ์นอกมดลูก (Ectopic pregnancy) เกิดขึ้นที่บริเวณ Ampulla ของท่อนำไข่ ซึ่งเป็นตำแหน่งเดียวกับจุดปฏิสนธิตามปกติ'
  },
  {
    id: 'q28', system: 'integumentary', structureId: 'skin_envelope',
    q: 'ผู้ป่วยผู้ใหญ่ถูกไฟลวกเต็มแขนขวาทั้งข้าง (หน้า-หลัง) และลำตัวด้านหน้าทั้งหมด ตามกฎ Rule of Nines คิดเป็นพื้นที่ผิวร่างกาย (%TBSA) กี่เปอร์เซ็นต์?',
    choices: ['18%', '27%', '36%', '45%'],
    ans: 1,
    exp: 'ตามกฎ Rule of Nines ในผู้ใหญ่: แขนทั้งข้าง = 9% + ลำตัวด้านหน้าทั้งหมด (อก+ท้อง) = 18% รวมเท่ากับ 27% TBSA'
  },
  {
    id: 'q29', system: 'nervous', structureId: 'vagus_nerve',
    q: 'ผู้ป่วยมีเนื้องอกปอดซ้ายหรือหลอดเลือดแดงเอออร์ตาส่วนโค้งโป่งพองจนเกิดเสียงแหบเรื้อรัง มักเกิดจากการกดทับเส้นประสาทใด?',
    choices: ['Left recurrent laryngeal nerve (แขนง Vagus CN X)', 'Right phrenic nerve', 'Left hypoglossal nerve', 'Right facial nerve'],
    ans: 0,
    exp: 'Left recurrent laryngeal nerve แยกจาก Left vagus nerve แล้วทอดลงไปคล้องใต้โค้งเอออร์ตา (Aortic arch) ก่อนวกขึ้นไปเลี้ยงกล้ามเนื้อกล่องเสียง จึงถูกกดได้ง่ายจากรอยโรคในช่องอกซ้าย'
  },
  {
    id: 'q30', system: 'muscular', structureId: 'deltoid',
    q: 'ผู้ป่วยข้อไหล่หลุดด้านหน้าหลังอุบัติเหตุรถจักรยานยนต์ ต่อมามีอาการชาผิวหนังบริเวณด้านข้างหัวไหล่ ("Regimental badge area") และกางแขนไม่ได้ บาดเจ็บเส้นประสาทใด?',
    choices: ['Axillary nerve (C5–C6)', 'Ulnar nerve', 'Long thoracic nerve', 'Musculocutaneous nerve'],
    ans: 0,
    exp: 'Axillary nerve พันรอบ Surgical neck ของกระดูกต้นแขน ควบคุมกล้ามเนื้อ Deltoid และรับความรู้สึกผิวหนังคลุมด้านข้างหัวไหล่ (Regimental badge area)'
  }
];
