'use strict';
/**
 * db/seed.js — นำเข้าข้อมูลเริ่มต้นเข้าสู่ Neon Postgres แบบ Idempotent (รันซ้ำได้ไม่ซ้ำข้อมูล)
 *   1. บัญชีแอดมินเริ่มต้น (username: admin, รหัสผ่านจาก ADMIN_BOOTSTRAP_PASSWORD อย่างน้อย 12 ตัว ไม่มีค่าเริ่มต้น)
 *   2. การ์ดเสียงผู้ใช้ 6 ใบจาก hub/data/voices-config.json
 *   3. 20 กระทรวง + 35 รัฐมนตรี พร้อมประวัติและรูปภาพจาก cabinet/index.html
 *   4. คลังข้อมูลอ้างอิงกลางของผู้ช่วย AI (ai_knowledge)
 *   5. นำเข้าคำตอบแบบประเมินออนไลน์เดิมจาก Netlify CSV (ถ้าเข้าถึงได้และยังไม่เคยนําเข้า)
 *
 * วิธีใช้:
 *   npm run db:seed
 *   node db/seed.js --reset-admin   (รีเซ็ตรหัสผ่าน admin ตาม ADMIN_BOOTSTRAP_PASSWORD)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');
const { loadEnvFiles } = require('./env-loader');

loadEnvFiles();

const MIN_PASSWORD_LENGTH = 12;

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

const MINISTRIES = [
  { id: '01', name: 'สำนักนายกรัฐมนตรี', short_name: 'สำนักนายกฯ', description: 'ศูนย์กลางการบริหารราชการแผ่นดินและการสื่อสารภาครัฐ', org_count: 28, emblem_file: 'opm.svg',
    ministers: [['อนุทิน ชาญวีรกูล', 'pm'], ['ทรงศักดิ์ ทองศรี', 'dpm'], ['ปกรณ์ นิลประพันธ์', 'dpm'], ['ศุภมาส อิศรภักดี', 'pmo'], ['นภินทร ศรีสรรพางค์', 'pmo'], ['ภราดร ปริศนานันทกุล', 'pmo'], ['สุขสมรวย วันทนียกุล', 'pmo']] },
  { id: '02', name: 'กระทรวงกลาโหม', short_name: 'กลาโหม', description: 'ความมั่นคงและการป้องกันประเทศ', org_count: 6, emblem_file: 'mod.svg',
    ministers: [['อดุลย์ บุญธรรมเจริญ', 'minister']] },
  { id: '03', name: 'กระทรวงการคลัง', short_name: 'การคลัง', description: 'การเงิน การคลัง ภาษี และงบประมาณแผ่นดิน', org_count: 24, emblem_file: 'mof.svg',
    ministers: [['เอกนิติ นิติทัณฑ์ประภาศ', 'minister']] },
  { id: '04', name: 'กระทรวงการต่างประเทศ', short_name: 'การต่างประเทศ', description: 'การทูตและความสัมพันธ์ระหว่างประเทศ', org_count: 13, emblem_file: 'mfa.svg',
    ministers: [['สีหศักดิ์ พวงเกตุแก้ว', 'minister']] },
  { id: '05', name: 'กระทรวงการท่องเที่ยวและกีฬา', short_name: 'ท่องเที่ยวฯ', description: 'ส่งเสริมการท่องเที่ยวและการกีฬา', org_count: 7, emblem_file: 'mots.svg',
    ministers: [['สุรศักดิ์ พันธ์เจริญวรกุล', 'minister']] },
  { id: '06', name: 'กระทรวงการพัฒนาสังคมและความมั่นคงของมนุษย์', short_name: 'พม.', description: 'สวัสดิการสังคมและคุณภาพชีวิตประชาชน', org_count: 9, emblem_file: '',
    ministers: [['นิกร โสมกลาง', 'minister']] },
  { id: '07', name: 'กระทรวงเกษตรและสหกรณ์', short_name: 'เกษตรฯ', description: 'เกษตรกรรม ชลประทาน และระบบสหกรณ์', org_count: 21, emblem_file: 'moac.svg',
    ministers: [['สุริยะ จึงรุ่งเรืองกิจ', 'minister'], ['วัชระพล ขาวขำ', 'deputy'], ['ปิยะรัฐชย์ ติยะไพรัช', 'deputy']] },
  { id: '08', name: 'กระทรวงคมนาคม', short_name: 'คมนาคม', description: 'โครงสร้างพื้นฐานการขนส่งและจราจร', org_count: 17, emblem_file: 'mot.svg',
    ministers: [['พิพัฒน์ รัชกิจประการ', 'minister'], ['สิริพงศ์ อังคสกุลเกียรติ', 'deputy'], ['ภัทรพงศ์ ภัทรประสิทธิ์', 'deputy'], ['สรรเพชญ บุญญามณี', 'deputy']] },
  { id: '09', name: 'กระทรวงทรัพยากรธรรมชาติและสิ่งแวดล้อม', short_name: 'ทรัพยากรฯ', description: 'อนุรักษ์ทรัพยากรธรรมชาติและสิ่งแวดล้อม', org_count: 15, emblem_file: '',
    ministers: [['สุชาติ ชมกลิ่น', 'minister']] },
  { id: '10', name: 'กระทรวงดิจิทัลเพื่อเศรษฐกิจและสังคม', short_name: 'ดิจิทัลฯ', description: 'เศรษฐกิจดิจิทัลและโครงสร้างพื้นฐานข้อมูล', org_count: 10, emblem_file: 'mdes.svg',
    ministers: [['ไชยชนก ชิดชอบ', 'minister'], ['บุณย์ธิดา สมชัย', 'deputy']] },
  { id: '11', name: 'กระทรวงพลังงาน', short_name: 'พลังงาน', description: 'บริหารจัดการพลังงานของประเทศ', org_count: 10, emblem_file: '',
    ministers: [['เอกนัฏ พร้อมพันธุ์', 'minister']] },
  { id: '12', name: 'กระทรวงพาณิชย์', short_name: 'พาณิชย์', description: 'การค้าภายในและการค้าระหว่างประเทศ', org_count: 13, emblem_file: '',
    ministers: [['ศุภจี สุธรรมพันธุ์', 'minister']] },
  { id: '13', name: 'กระทรวงมหาดไทย', short_name: 'มหาดไทย', description: 'การปกครองท้องที่และความสงบเรียบร้อย', org_count: 14, emblem_file: 'moi.svg',
    ministers: [['พลพีร์ สุวรรณฉวี', 'deputy'], ['เจเศรษฐ์ ไทยเศรษฐ์', 'deputy'], ['วรศิษฎ์ เลียงประสิทธิ์', 'deputy']] },
  { id: '14', name: 'กระทรวงยุติธรรม', short_name: 'ยุติธรรม', description: 'กระบวนการยุติธรรมและการคุ้มครองสิทธิ', org_count: 13, emblem_file: 'moj.svg',
    ministers: [['รุทธพล เนาวรัตน์', 'minister']] },
  { id: '15', name: 'กระทรวงแรงงาน', short_name: 'แรงงาน', description: 'แรงงานสัมพันธ์และการจ้างงาน', org_count: 6, emblem_file: '',
    ministers: [['จุลพันธ์ อมรวิวัฒน์', 'minister']] },
  { id: '16', name: 'กระทรวงวัฒนธรรม', short_name: 'วัฒนธรรม', description: 'ศิลปวัฒนธรรมและมรดกของชาติ', org_count: 9, emblem_file: '',
    ministers: [['ซาบีดา ไทยเศรษฐ์', 'minister']] },
  { id: '17', name: 'กระทรวงการอุดมศึกษา วิทยาศาสตร์ วิจัยและนวัตกรรม', short_name: 'อว.', description: 'อุดมศึกษา วิทยาศาสตร์ วิจัยและนวัตกรรม', org_count: 26, emblem_file: 'mhesi.svg',
    ministers: [['ยศชนัน วงศ์สวัสดิ์', 'minister']] },
  { id: '18', name: 'กระทรวงศึกษาธิการ', short_name: 'ศึกษาธิการ', description: 'การศึกษาขั้นพื้นฐานและการพัฒนาครู', org_count: 9, emblem_file: 'moe.svg',
    ministers: [['ประเสริฐ จันทรรวงทอง', 'minister'], ['อัครนันท์ กัณณ์กิตตินันท์', 'deputy']] },
  { id: '19', name: 'กระทรวงสาธารณสุข', short_name: 'สาธารณสุข', description: 'ระบบสุขภาพและบริการสาธารณสุข', org_count: 20, emblem_file: 'moph.svg',
    ministers: [['พัฒนา พร้อมพัฒน์', 'minister']] },
  { id: '20', name: 'กระทรวงอุตสาหกรรม', short_name: 'อุตสาหกรรม', description: 'พัฒนาภาคอุตสาหกรรมและผู้ประกอบการ', org_count: 8, emblem_file: '',
    ministers: [['วราวุธ ศิลปอาชา', 'minister']] },
];

const DEPUTY_PM = new Set([
  'พิพัฒน์ รัชกิจประการ', 'ทรงศักดิ์ ทองศรี', 'เอกนิติ นิติทัณฑ์ประภาศ',
  'สีหศักดิ์ พวงเกตุแก้ว', 'ศุภจี สุธรรมพันธุ์', 'ปกรณ์ นิลประพันธ์', 'ยศชนัน วงศ์สวัสดิ์',
]);

const PHOTOS = {
  'อนุทิน ชาญวีรกูล': '01-1.jpg', 'ศุภมาส อิศรภักดี': '01-2.jpg', 'นภินทร ศรีสรรพางค์': '01-3.jpg',
  'ภราดร ปริศนานันทกุล': '01-4.jpg', 'สุขสมรวย วันทนียกุล': '01-5.jpg', 'ทรงศักดิ์ ทองศรี': '01-6.jpg', 'ปกรณ์ นิลประพันธ์': '01-7.jpg',
  'อดุลย์ บุญธรรมเจริญ': '02-1.jpg', 'เอกนิติ นิติทัณฑ์ประภาศ': '03-1.jpg', 'สีหศักดิ์ พวงเกตุแก้ว': '04-1.jpg',
  'สุรศักดิ์ พันธ์เจริญวรกุล': '05-1.jpg', 'นิกร โสมกลาง': '06-1.jpg', 'สุริยะ จึงรุ่งเรืองกิจ': '07-1.jpg',
  'วัชระพล ขาวขำ': '07-2.jpg', 'ปิยะรัฐชย์ ติยะไพรัช': '07-3.jpg', 'พิพัฒน์ รัชกิจประการ': '08-1.jpg',
  'สิริพงศ์ อังคสกุลเกียรติ': '08-2.jpg', 'ภัทรพงศ์ ภัทรประสิทธิ์': '08-3.jpg', 'สรรเพชญ บุญญามณี': '08-4.jpg',
  'สุชาติ ชมกลิ่น': '09-1.jpg', 'ไชยชนก ชิดชอบ': '11-1.jpg', 'บุณย์ธิดา สมชัย': '11-2.jpg',
  'เอกนัฏ พร้อมพันธุ์': '12-1.jpg', 'ศุภจี สุธรรมพันธุ์': '13-1.jpg', 'พลพีร์ สุวรรณฉวี': '14-1.jpg',
  'เจเศรษฐ์ ไทยเศรษฐ์': '14-2.jpg', 'วรศิษฎ์ เลียงประสิทธิ์': '14-3.jpg', 'รุทธพล เนาวรัตน์': '15-1.jpg',
  'จุลพันธ์ อมรวิวัฒน์': '16-1.jpg', 'ซาบีดา ไทยเศรษฐ์': '17-1.jpg', 'ยศชนัน วงศ์สวัสดิ์': '18-1.jpg',
  'ประเสริฐ จันทรรวงทอง': '19-1.jpg', 'อัครนันท์ กัณณ์กิตตินันท์': '19-2.jpg', 'พัฒนา พร้อมพัฒน์': '21-1.jpg',
  'วราวุธ ศิลปอาชา': '22-1.png',
};

const BIO = {
  'อนุทิน ชาญวีรกูล': { party: 'ภูมิใจไทย (หัวหน้าพรรค)', birth: '13 กันยายน 2509', age: '59', province: 'กรุงเทพมหานคร', edu: 'ตรี วิศวกรรมอุตสาหการ มหาวิทยาลัยฮอฟสตรา (สหรัฐฯ); Mini MBA จุฬาฯ; ม.ปลาย ร.ร.อัสสัมชัญ', exp: 'นายกรัฐมนตรี คนที่ 32; หัวหน้าพรรคภูมิใจไทย; อดีตรองนายกรัฐมนตรีและ รมว.สาธารณสุข; อดีต รมว.มหาดไทย', src: 'https://th.wikipedia.org/wiki/อนุทิน_ชาญวีรกูล', extra: 'รัฐมนตรีว่าการกระทรวงมหาดไทย' },
  'ทรงศักดิ์ ทองศรี': { party: 'ภูมิใจไทย', birth: '20 เมษายน 2501', age: '68', province: 'บุรีรัมย์', edu: 'ตรี นิติศาสตร์ ม.รามคำแหง; โท-เอก รัฐประศาสนศาสตร์ ม.อีสเทิร์นเอเชีย', exp: 'รองนายกรัฐมนตรี; อดีต รมช.มหาดไทย (2562–2568); อดีต รมช.คมนาคม (2551); ส.ส.บุรีรัมย์ 7 สมัย', src: 'https://th.wikipedia.org/wiki/ทรงศักดิ์_ทองศรี' },
  'ปกรณ์ นิลประพันธ์': { party: 'อิสระ', birth: '1 พฤศจิกายน 2511', age: '57', province: 'ไม่ระบุ', edu: 'ตรี นิติศาสตร์ ม.ธรรมศาสตร์; โท กฎหมายการแข่งขันทางการค้า มหาวิทยาลัยซิดนีย์ (ออสเตรเลีย)', exp: 'รองนายกรัฐมนตรีฝ่ายกฎหมาย; อดีตเลขาธิการคณะกรรมการกฤษฎีกา (2563–2569)', src: 'https://th.wikipedia.org/wiki/ปกรณ์_นิลประพันธ์' },
  'ศุภมาส อิศรภักดี': { party: 'ภูมิใจไทย (เดิม ไทยรักไทย/พลังประชาชน)', birth: '3 เมษายน 2516', age: '53', province: 'กรุงเทพมหานคร', edu: 'ตรี วิศวกรรมอุตสาหการ จุฬาฯ; โท วิศวกรรม มหาวิทยาลัยวอริก (อังกฤษ)', exp: 'รมต.ประจำสำนักนายกฯ; อดีต รมว.การอุดมศึกษาฯ (อว.) (2565–2567); ส.ส.กทม.', src: 'https://th.wikipedia.org/wiki/ศุภมาส_อิศรภักดี' },
  'นภินทร ศรีสรรพางค์': { party: 'ภูมิใจไทย (เดิมเพื่อไทย)', birth: '30 พฤษภาคม 2502', age: '67', province: 'ราชบุรี', edu: 'ตรี นิติศาสตร์ ม.รามคำแหง; โท รัฐศาสตร์ ม.รามคำแหง', exp: 'รมต.ประจำสำนักนายกฯ; อดีต รมช.พาณิชย์ (2566–2568)', src: 'https://th.wikipedia.org/wiki/นภินทร_ศรีสรรพางค์' },
  'ภราดร ปริศนานันทกุล': { party: 'ภูมิใจไทย', birth: '18 กันยายน 2522', age: '46', province: 'อ่างทอง', edu: 'ตรี สถิติ คณะวิทยาศาสตร์ฯ ม.ธรรมศาสตร์; โท เศรษฐศาสตร์ มหาวิทยาลัยวอริก (อังกฤษ)', exp: 'รมต.ประจำสำนักนายกฯ; อดีตรองประธานสภาผู้แทนราษฎร คนที่ 2; อดีตโฆษกพรรคภูมิใจไทย', src: 'https://th.wikipedia.org/wiki/ภราดร_ปริศนานันทกุล' },
  'สุขสมรวย วันทนียกุล': { party: 'ภูมิใจไทย', birth: 'ไม่ระบุ', age: 'ไม่ระบุ', province: 'อำนาจเจริญ', edu: 'ไม่ระบุ', exp: 'รมต.ประจำสำนักนายกฯ; ส.ส.อำนาจเจริญ เขต 1 (2566); อดีตเลขานุการ รมว.คมนาคม (ศักดิ์สยาม ชิดชอบ)', src: 'https://www.pptvhd36.com/news/การเมือง/272157' },
  'อดุลย์ บุญธรรมเจริญ': { rank: 'พลโท', party: 'อิสระ', birth: '2 มิถุนายน 2507', age: '62', province: 'บุรีรัมย์', edu: 'เตรียมทหารรุ่น 26; นายร้อย จปร. รุ่น 37; วปอ. รุ่น 61; MPPM นิด้า รุ่น 9', exp: 'รมว.กลาโหม; อดีต รมช.กลาโหม; อดีตแม่ทัพภาคที่ 2', src: 'https://th.wikipedia.org/wiki/อดุลย์_บุญธรรมเจริญ' },
  'เอกนิติ นิติทัณฑ์ประภาศ': { party: 'ภูมิใจไทย', birth: '17 กันยายน 2514', age: '54', province: 'กรุงเทพมหานคร', edu: 'ตรี เศรษฐศาสตร์ (เกียรตินิยม) ม.ธรรมศาสตร์; โท เศรษฐศาสตร์ ม.อิลลินอยส์ เออร์แบนา-แชมเปญ; เอก เศรษฐศาสตร์ Claremont Graduate University (สหรัฐฯ)', exp: 'รองนายกรัฐมนตรีและ รมว.การคลัง; อดีตอธิบดีกรมสรรพากร/กรมสรรพสามิต/กรมธนารักษ์', src: 'https://th.wikipedia.org/wiki/เอกนิติ_นิติทัณฑ์ประภาศ' },
  'สีหศักดิ์ พวงเกตุแก้ว': { party: 'ภูมิใจไทย', birth: '21 ธันวาคม 2500', age: '68', province: 'อำนาจเจริญ', edu: 'ตรี รัฐศาสตร์ จุฬาฯ; โท ความสัมพันธ์ระหว่างประเทศ (SAIS) ม.จอนส์ฮอปกินส์ (สหรัฐฯ)', exp: 'รองนายกรัฐมนตรีและ รมว.การต่างประเทศ; อดีตปลัดกระทรวงการต่างประเทศ; อดีตเอกอัครราชทูต (ฝรั่งเศส/ญี่ปุ่น/โมนาโก)', src: 'https://th.wikipedia.org/wiki/สีหศักดิ์_พวงเกตุแก้ว' },
  'สุรศักดิ์ พันธ์เจริญวรกุล': { party: 'ภูมิใจไทย (เดิม พลังประชาชน/เพื่อไทย)', birth: '2 กันยายน 2519', age: '49', province: 'พระนครศรีอยุธยา', edu: 'ตรี บริหารธุรกิจ (การจัดการ) ม.รังสิต', exp: 'รมว.การท่องเที่ยวและกีฬา; อดีต รมว.การอุดมศึกษาฯ (อว.) (2568–2569); ส.ส.พระนครศรีอยุธยา', src: 'https://th.wikipedia.org/wiki/สุรศักดิ์_พันธ์เจริญวรกุล' },
  'นิกร โสมกลาง': { party: 'เพื่อไทย', birth: '9 กุมภาพันธ์ 2524', age: '45', province: 'นครราชสีมา', edu: 'ตรี วิศวกรรมศาสตร์ ม.เทคโนโลยีสุรนารี; โท วิทยาศาสตร์ ม.ฮันโนเวอร์ (เยอรมนี)', exp: 'รมว.การพัฒนาสังคมและความมั่นคงของมนุษย์; ส.ส.นครราชสีมา (2566)', src: 'https://th.wikipedia.org/wiki/นิกร_โสมกลาง' },
  'สุริยะ จึงรุ่งเรืองกิจ': { party: 'เพื่อไทย', birth: '10 ธันวาคม 2497', age: '71', province: 'กรุงเทพมหานคร', edu: 'วิศวกรรมอุตสาหการ ม.แคลิฟอร์เนีย เบิร์กลีย์ (สหรัฐฯ); วปอ.', exp: 'รมว.เกษตรและสหกรณ์; อดีตรักษาการนายกรัฐมนตรี (2568); อดีตรองนายกฯ และ รมว.คมนาคม; อดีต รมว.อุตสาหกรรม', src: 'https://th.wikipedia.org/wiki/สุริยะ_จึงรุ่งเรืองกิจ' },
  'วัชระพล ขาวขำ': { party: 'เพื่อไทย', birth: '20 มิถุนายน 2529', age: '39', province: 'อุดรธานี', edu: 'ตรี วิทยาการจัดการ ม.ราชภัฏอุดรธานี; โท MBA Pacific States University (สหรัฐฯ)', exp: 'รมช.เกษตรและสหกรณ์; ส.ส.อุดรธานี (2566); อดีตรองนายกเทศมนตรีนครอุดรธานี', src: 'https://th.wikipedia.org/wiki/วัชระพล_ขาวขำ' },
  'ปิยะรัฐชย์ ติยะไพรัช': { party: 'เพื่อไทย (เดิมเพื่อชาติ)', birth: '11 ตุลาคม 2530', age: '38', province: 'เชียงราย', edu: 'ตรี สังคมศาสตร์ ม.เกษตรศาสตร์; โท สังคมศาสตร์และมนุษยศาสตร์ ม.มหิดล', exp: 'รมช.เกษตรและสหกรณ์; ส.ส.เชียงราย (2566)', src: 'https://th.wikipedia.org/wiki/ปิยะรัฐชย์_ติยะไพรัช' },
  'พิพัฒน์ รัชกิจประการ': { party: 'ภูมิใจไทย', birth: '5 สิงหาคม 2498', age: '70', province: 'สงขลา', edu: 'ตรี-โท รัฐศาสตร์ ม.รามคำแหง', exp: 'รองนายกรัฐมนตรีและ รมว.คมนาคม; อดีต รมว.แรงงาน; อดีต รมว.การท่องเที่ยวและกีฬา', src: 'https://th.wikipedia.org/wiki/พิพัฒน์_รัชกิจประการ' },
  'สิริพงศ์ อังคสกุลเกียรติ': { party: 'ภูมิใจไทย', birth: '26 สิงหาคม 2519', age: '49', province: 'ศรีสะเกษ', edu: 'ตรี วิศวกรรมศาสตร์ ม.รังสิต; โท การจัดการระบบสารสนเทศ ม.โคโลราโด เดนเวอร์ (สหรัฐฯ); เอก เกษตรเขตร้อน ม.เกษตรศาสตร์', exp: 'รมช.คมนาคม; ส.ส.ศรีสะเกษ; อดีตโฆษกประจำสำนักนายกรัฐมนตรี', src: 'https://th.wikipedia.org/wiki/สิริพงศ์_อังคสกุลเกียรติ' },
  'ภัทรพงศ์ ภัทรประสิทธิ์': { party: 'ภูมิใจไทย', birth: '13 กรกฎาคม 2526', age: '42', province: 'พิจิตร', edu: 'ตรี วิศวกรรมอุตสาหการ ม.เชียงใหม่; ตรี นิติศาสตร์ จุฬาฯ; โท โลจิสติกส์ University of La Verne (สหรัฐฯ)', exp: 'รมช.คมนาคม; ส.ส.พิจิตร (2 สมัย)', src: 'https://th.wikipedia.org/wiki/ภัทรพงศ์_ภัทรประสิทธิ์' },
  'สรรเพชญ บุญญามณี': { party: 'ภูมิใจไทย', birth: '1 กุมภาพันธ์ 2533', age: '36', province: 'สงขลา', edu: 'ตรี ธุรกิจระหว่างประเทศ วิทยาลัยนานาชาติ ม.มหิดล; โท การวางแผนการเงินและบริหารความมั่งคั่ง Manchester Metropolitan University (อังกฤษ)', exp: 'รมช.คมนาคม; ส.ส.สงขลา (2566)', src: 'https://th.wikipedia.org/wiki/สรรเพชญ_บุญญามณี' },
  'สุชาติ ชมกลิ่น': { party: 'ภูมิใจไทย', birth: '15 กรกฎาคม 2517', age: '51', province: 'ชลบุรี', edu: 'ตรี ศิลปศาสตร์ (การจัดการ) ม.เกริก', exp: 'รมว.ทรัพยากรธรรมชาติฯ; อดีตรองนายกรัฐมนตรี; อดีต รมว.แรงงาน; อดีต รมช.พาณิชย์; ส.ส.ชลบุรี', src: 'https://th.wikipedia.org/wiki/สุชาติ_ชมกลิ่น' },
  'ไชยชนก ชิดชอบ': { party: 'ภูมิใจไทย (เลขาธิการพรรค)', birth: '14 กรกฎาคม 2533', age: '35', province: 'บุรีรัมย์', edu: 'ตรี รัฐศาสตร์ (การปกครองท้องถิ่น) ม.เฉลิมกาญจนา บุรีรัมย์', exp: 'รมว.ดิจิทัลฯ; เลขาธิการพรรคภูมิใจไทย; อดีต ส.ส.บุรีรัมย์', src: 'https://th.wikipedia.org/wiki/ไชยชนก_ชิดชอบ' },
  'บุณย์ธิดา สมชัย': { party: 'ภูมิใจไทย (เดิมประชาธิปัตย์)', birth: '7 กุมภาพันธ์ 2527', age: '42', province: 'อุบลราชธานี', edu: 'ตรี-โท รัฐศาสตร์ ม.รามคำแหง', exp: 'รมช.ดิจิทัลฯ; ส.ส.อุบลราชธานี; โฆษกพรรคภูมิใจไทย', src: 'https://th.wikipedia.org/wiki/บุณย์ธิดา_สมชัย' },
  'เอกนัฏ พร้อมพันธุ์': { party: 'ภูมิใจไทย (เดิมประชาธิปัตย์/รวมไทยสร้างชาติ)', birth: '12 มกราคม 2529', age: '40', province: 'กรุงเทพมหานคร', edu: 'ตรีควบโท EEM (วิศวกรรม เศรษฐศาสตร์ และการจัดการ) มหาวิทยาลัยออกซฟอร์ด (อังกฤษ)', exp: 'รมว.พลังงาน; อดีต รมว.อุตสาหกรรม; อดีตเลขาธิการพรรครวมไทยสร้างชาติ; ส.ส.', src: 'https://th.wikipedia.org/wiki/เอกนัฏ_พร้อมพันธุ์' },
  'ศุภจี สุธรรมพันธุ์': { party: 'ภูมิใจไทย', birth: '15 เมษายน 2507', age: '62', province: 'สมุทรปราการ', edu: 'ตรี สังคมวิทยาและมานุษยวิทยา ม.ธรรมศาสตร์; โท MBA (การเงินและบัญชีระหว่างประเทศ) ม.นอร์ทรอป', exp: 'รองนายกรัฐมนตรีและ รมว.พาณิชย์; อดีตประธานเจ้าหน้าที่บริหารกลุ่มบริษัท ดุสิตธานี', src: 'https://th.wikipedia.org/wiki/ศุภจี_สุธรรมพันธุ์' },
  'พลพีร์ สุวรรณฉวี': { party: 'ภูมิใจไทย', birth: '25 พฤศจิกายน 2525', age: '43', province: 'กรุงเทพมหานคร (ฐานเสียง นครราชสีมา)', edu: 'ตรี Travel Industry Management ม.มหิดล; โท Marketing Communications, London College of Communication (อังกฤษ)', exp: 'รมช.มหาดไทย; ส.ส.นครราชสีมา เขต 9 (2566)', src: 'https://th.wikipedia.org/wiki/พลพีร์_สุวรรณฉวี' },
  'เจเศรษฐ์ ไทยเศรษฐ์': { party: 'ภูมิใจไทย', birth: '17 พฤศจิกายน 2531', age: '37', province: 'อุทัยธานี', edu: 'ตรี ศิลปศาสตร์ (ผู้นำสังคม ธุรกิจ และการเมือง) วิทยาลัยนวัตกรรมสังคม ม.รังสิต', exp: 'รมช.มหาดไทย; ส.ส.อุทัยธานี; รองเลขาธิการพรรคภูมิใจไทย', src: 'https://th.wikipedia.org/wiki/เจเศรษฐ์_ไทยเศรษฐ์' },
  'วรศิษฎ์ เลียงประสิทธิ์': { party: 'ภูมิใจไทย', birth: '10 กุมภาพันธ์ 2532', age: '37', province: 'สตูล', edu: 'ตรี บัญชี ม.สงขลานครินทร์; โท International Business Management ม.บอร์นมัธ (อังกฤษ)', exp: 'รมช.มหาดไทย; ส.ส.สตูล (2562)', src: 'https://th.wikipedia.org/wiki/วรศิษฎ์_เลียงประสิทธิ์' },
  'รุทธพล เนาวรัตน์': { rank: 'พลตำรวจโท', party: 'อิสระ (รัฐมนตรีคนนอก)', birth: '5 มกราคม 2508', age: '61', province: 'ไม่ระบุ (ศึกษา ม.ปลายที่นครสวรรค์)', edu: 'เตรียมทหารรุ่น 24; ตรี รัฐประศาสนศาสตร์ (รป.บ.ตร.) ร.ร.นายร้อยตำรวจ; โท การจัดการภาครัฐและภาคเอกชน นิด้า', exp: 'รมว.ยุติธรรม; อดีตนายตำรวจระดับสูง', src: 'https://th.wikipedia.org/wiki/รุทธพล_เนาวรัตน์' },
  'จุลพันธ์ อมรวิวัฒน์': { party: 'เพื่อไทย (หัวหน้าพรรค)', birth: '8 เมษายน 2518', age: '51', province: 'เชียงใหม่', edu: 'ตรี เศรษฐศาสตร์ จุฬาฯ; โท MBA Boston College (สหรัฐฯ)', exp: 'รมว.แรงงาน; หัวหน้าพรรคเพื่อไทย; อดีต รมช.การคลัง; ส.ส.เชียงใหม่', src: 'https://th.wikipedia.org/wiki/จุลพันธ์_อมรวิวัฒน์' },
  'ซาบีดา ไทยเศรษฐ์': { party: 'ภูมิใจไทย', birth: '11 ตุลาคม 2527', age: '41', province: 'อุทัยธานี', edu: 'ตรี นิติศาสตร์ ม.อัสสัมชัญ; โท LL.M. University of Westminster (อังกฤษ)', exp: 'รมว.วัฒนธรรม; อดีต รมช.มหาดไทย; ส.ส.บัญชีรายชื่อ', src: 'https://th.wikipedia.org/wiki/ซาบีดา_ไทยเศรษฐ์' },
  'ยศชนัน วงศ์สวัสดิ์': { party: 'เพื่อไทย', birth: '8 ตุลาคม 2522', age: '46', province: 'เชียงใหม่', edu: 'ตรี วิศวกรรมไฟฟ้า SIIT ม.ธรรมศาสตร์; โท-เอก วิศวกรรมไฟฟ้า ม.เทกซัส อาร์ลิงตัน (สหรัฐฯ)', exp: 'รองนายกรัฐมนตรีและ รมว.อว.; อดีตศาสตราจารย์/รองอธิการบดีฝ่ายวิจัย ม.มหิดล', src: 'https://th.wikipedia.org/wiki/ยศชนัน_วงศ์สวัสดิ์' },
  'ประเสริฐ จันทรรวงทอง': { party: 'เพื่อไทย (เลขาธิการพรรค)', birth: '1 เมษายน 2503', age: '66', province: 'นครราชสีมา', edu: 'ตรี วิทยาศาสตร์ (เศรษฐศาสตร์และบริหารธุรกิจ) ม.เกษตรศาสตร์; โท รัฐประศาสนศาสตร์ นิด้า', exp: 'รมว.ศึกษาธิการ; เลขาธิการพรรคเพื่อไทย; อดีตรองนายกรัฐมนตรี; อดีต รมว.ดิจิทัลฯ', src: 'https://th.wikipedia.org/wiki/ประเสริฐ_จันทรรวงทอง' },
  'อัครนันท์ กัณณ์กิตตินันท์': { party: 'เพื่อไทย', birth: '29 มีนาคม 2530', age: '39', province: 'กาญจนบุรี', edu: 'ไม่ระบุ', exp: 'รมช.ศึกษาธิการ; ส.ส.กาญจนบุรี; นักธุรกิจ (บจก. เอเค เก้าหนึ่งกรุ๊ป)', src: 'https://www.thairath.co.th/news/politic/2921604' },
  'พัฒนา พร้อมพัฒน์': { party: 'ภูมิใจไทย (เดิมพลังประชารัฐ)', birth: '8 ธันวาคม 2527', age: '41', province: 'กรุงเทพมหานคร', edu: 'ตรี บริหารธุรกิจ (การเงิน) จุฬาฯ; โท Real Estate Investment, City University London (อังกฤษ)', exp: 'รมว.สาธารณสุข; นักธุรกิจ-นักการเมือง', src: 'https://th.wikipedia.org/wiki/พัฒนา_พร้อมพัฒน์' },
  'วราวุธ ศิลปอาชา': { party: 'ภูมิใจไทย (เดิมชาติไทย/ชาติไทยพัฒนา)', birth: '11 กรกฎาคม 2516', age: '52', province: 'กรุงเทพมหานคร', edu: 'ตรี วิศวกรรมเครื่องกล University College London (UCL, อังกฤษ); โท MBA (การเงินและการธนาคาร) University of Wisconsin–Madison (สหรัฐฯ)', exp: 'รมว.อุตสาหกรรม; ส.ส.บัญชีรายชื่อ; อดีต รมว.การพัฒนาสังคมฯ; อดีต รมว.ทรัพยากรธรรมชาติและสิ่งแวดล้อม', src: 'https://th.wikipedia.org/wiki/วราวุธ_ศิลปอาชา' },
};

const AI_KNOWLEDGE = [
  {
    topic_key: 'ministries_overview',
    title: 'กระทรวงและหน่วยงานภาครัฐไทย',
    sort_order: 10,
    content: 'ประเทศไทยมี 20 กระทรวง (นับรวมสำนักนายกรัฐมนตรีซึ่งมีฐานะเทียบเท่ากระทรวง) รวมหน่วยงานในกำกับ 278 หน่วยงาน ได้แก่ สำนักนายกรัฐมนตรี, กลาโหม, การคลัง, การต่างประเทศ, การท่องเที่ยวและกีฬา, การพัฒนาสังคมและความมั่นคงของมนุษย์ (พม.), เกษตรและสหกรณ์, คมนาคม, ทรัพยากรธรรมชาติและสิ่งแวดล้อม, ดิจิทัลเพื่อเศรษฐกิจและสังคม, พลังงาน, พาณิชย์, มหาดไทย, ยุติธรรม, แรงงาน, วัฒนธรรม, การอุดมศึกษา วิทยาศาสตร์ วิจัยและนวัตกรรม (อว.), ศึกษาธิการ, สาธารณสุข, อุตสาหกรรม',
  },
  {
    topic_key: 'cabinet_header',
    title: 'ข้อมูลหัวข้อคณะรัฐมนตรีชุดปัจจุบัน',
    sort_order: 20,
    content: 'คณะรัฐมนตรีคณะที่ 66 รัฐบาลอนุทิน ชาญวีรกูล (เริ่ม 30 มี.ค. 2569) — รายชื่อรัฐมนตรีล่าสุดถูกดึงอัตโนมัติจากตาราง cabinet_ministers ในฐานข้อมูล',
  },
  {
    topic_key: 'house_2569',
    title: 'สภาผู้แทนราษฎร (เลือกตั้ง 2569)',
    sort_order: 30,
    content: 'ส.ส. 500 คน = แบ่งเขต 400 + บัญชีรายชื่อ 100 จาก 22 พรรค — ภูมิใจไทย 193 (เขต 174+บัญชี 19), ประชาชน 118 (87+31), เพื่อไทย 74 (58+16), กล้าธรรม 58 (56+2), ประชาธิปัตย์ 22 (10+12), ไทรวมพลัง 6, ประชาชาติ 5, พลังประชารัฐ 5, เศรษฐกิจ 3, ไทยสร้างไทย 2, รวมไทยสร้างชาติ 2, เพื่อชาติไทย 2 และอีก 10 พรรคได้พรรคละ 1 ที่นั่ง',
  },
  {
    topic_key: 'parliament_2569',
    title: 'รัฐสภาและประธานรัฐสภา',
    sort_order: 40,
    content: 'ส.ส. 500 + สมาชิกวุฒิสภา (สว.) 200 = ประชุมร่วมกัน 700 คน · ประธานสภาผู้แทนราษฎร (= ประธานรัฐสภา): โสภณ ซารัมย์ (ภูมิใจไทย) · รองประธานสภาฯ คนที่ 1: มัลลิกา จิระพันธุ์วาณิช · คนที่ 2: เลิศศักดิ์ พัฒนชัยกุล · ประธานวุฒิสภา (= รองประธานรัฐสภา): มงคล สุระสัจจะ',
  },
  {
    topic_key: 'site_pages',
    title: 'แผนผังหน้าในเว็บไซต์รัฐไทยก้าวหน้า',
    sort_order: 50,
    content: 'หน้าหลัก + เกี่ยวกับเรา · โครงสร้างรัฐไทย (แผนผังกระทรวง-กรม) · เลือกตั้ง (รายเขต, บัญชีรายชื่อ, คะแนนพรรค + เพลงประจำพรรค, ผังที่นั่งรัฐสภา) · ทำเนียบคณะรัฐมนตรี · สถิติข้อมูลรัฐ (จาก data.go.th และ World Bank) · ศูนย์ข้อมูลโลก · แบบประเมินความพึงพอใจเว็บไซต์ (หน้า "แบบประเมิน" — เชิญผู้ใช้ร่วมตอบได้) · ผู้จัดทำเว็บ: ณัฐภัทร ช่วยจีน (Master Nook)',
  },
];

function parseCSV(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cur = '', inQ = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQ) {
      if (ch === '"' && clean[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\r') { /* skip */ }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

async function importLegacySurvey(sql, voicesCfg) {
  const legacyUrl = 'https://md-ai-proxy-nook.netlify.app/api/survey?format=csv';
  const hiddenList = Array.isArray(voicesCfg.hiddenComments) ? voicesCfg.hiddenComments : [];
  const editedMap = (voicesCfg.editedComments && typeof voicesCfg.editedComments === 'object') ? voicesCfg.editedComments : {};

  try {
    const res = await fetch(legacyUrl, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      console.log(`ℹ️  ข้ามการดึงแบบประเมินเดิมจาก Netlify (HTTP ${res.status})`);
      return 0;
    }
    const csv = await res.text();
    const rows = parseCSV(csv);
    let imported = 0;
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const ts = (r[0] || '').trim();
      const gender = (r[1] || '').trim();
      const age = (r[2] || '').trim();
      const status = (r[3] || '').trim();
      const freq = (r[4] || '').trim();
      const ratings = [];
      for (let k = 5; k < 21; k++) {
        const v = Number(r[k]);
        ratings.push(v >= 1 && v <= 5 ? v : 5);
      }
      if (!gender || ratings.length !== 16) continue;
      const comment = (r[21] || '').trim();
      const avg = Number((ratings.reduce((a, b) => a + b, 0) / 16).toFixed(2));
      const legacyKey = crypto.createHash('sha256').update(`${ts}|${gender}|${age}|${ratings.join(',')}|${comment}`).digest('hex').slice(0, 40);
      const isHidden = (ts && hiddenList.includes(ts)) || (comment && hiddenList.includes(comment)) || false;
      const editedComment = editedMap[ts] || editedMap[comment] || null;
      const createdAt = ts && !Number.isNaN(Date.parse(ts)) ? new Date(ts).toISOString() : new Date().toISOString();

      const inserted = await sql`
        INSERT INTO survey_responses (gender, age, status, freq, ratings, avg_score, comment, edited_comment, is_hidden, legacy_key, created_at)
        VALUES (${gender}, ${age}, ${status}, ${freq}, ${JSON.stringify(ratings)}::jsonb, ${avg}, ${comment}, ${editedComment}, ${isHidden}, ${legacyKey}, ${createdAt}::timestamptz)
        ON CONFLICT (legacy_key) DO NOTHING
        RETURNING id
      `;
      if (inserted.length) imported++;
    }
    return imported;
  } catch (err) {
    console.log(`ℹ️  ข้ามการดึงแบบประเมินเดิมจาก Netlify (${err.message})`);
    return 0;
  }
}

async function main() {
  const connUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connUrl) {
    console.error('❌ ไม่พบ DATABASE_URL ใน environment / .env.local');
    process.exit(1);
  }
  const sql = neon(connUrl);
  const resetAdmin = process.argv.includes('--reset-admin');

  // 1) Admin user — ไม่มีรหัสผ่านเริ่มต้นในโค้ด (repo เป็น public) ต้องตั้ง ADMIN_BOOTSTRAP_PASSWORD เอง
  const bootPass = (process.env.ADMIN_BOOTSTRAP_PASSWORD || '').trim();
  const existingAdmin = await sql`SELECT id FROM admin_users WHERE username = 'admin' LIMIT 1`;
  if (existingAdmin[0] && !resetAdmin) {
    console.log('ℹ️  มีบัญชี admin อยู่แล้ว — ไม่เปลี่ยนรหัสผ่าน');
  } else {
    if (bootPass.length < MIN_PASSWORD_LENGTH) {
      console.error(`❌ ต้องตั้ง ADMIN_BOOTSTRAP_PASSWORD ใน .env.local อย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษรก่อน`);
      process.exit(1);
    }
    const passHash = hashPassword(bootPass);
    const saved = await sql`
      INSERT INTO admin_users (username, password_hash, display_name, role)
      VALUES ('admin', ${passHash}, 'ณัฐภัทร ช่วยจีน (Admin)', 'superadmin')
      ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash
      RETURNING id
    `;
    // เปลี่ยนรหัสแล้วต้องเตะ session เดิมออกทั้งหมด
    await sql`DELETE FROM admin_sessions WHERE admin_id = ${saved[0].id}`;
    console.log(resetAdmin ? '✅ รีเซ็ตรหัสผ่าน admin แล้ว' : '✅ สร้างบัญชี admin แล้ว');
  }

  // 2) Voice cards จาก hub/data/voices-config.json
  const voicesPath = path.join(__dirname, '..', 'hub', 'data', 'voices-config.json');
  let voicesCfg = { findings: [], hiddenComments: [], editedComments: {} };
  if (fs.existsSync(voicesPath)) {
    voicesCfg = JSON.parse(fs.readFileSync(voicesPath, 'utf8'));
  }
  let voiceCount = 0;
  for (let i = 0; i < (voicesCfg.findings || []).length; i++) {
    const f = voicesCfg.findings[i];
    await sql`
      INSERT INTO voice_cards (slug, badge, name, role, text, sort_order, is_hidden)
      VALUES (${f.id || 'v_' + (i + 1)}, ${f.badge || '★'}, ${f.name || ''}, ${f.role || ''}, ${f.text || ''}, ${(i + 1) * 10}, ${!!f.hidden})
      ON CONFLICT (slug) DO NOTHING
    `;
    voiceCount++;
  }
  console.log(`✅ นำเข้าการ์ดเสียงผู้ใช้ ${voiceCount} รายการ`);

  // 3) 20 กระทรวง + 35 รัฐมนตรี
  let ministerCount = 0;
  for (let i = 0; i < MINISTRIES.length; i++) {
    const m = MINISTRIES[i];
    await sql`
      INSERT INTO cabinet_ministries (id, name, short_name, description, org_count, emblem_file, sort_order)
      VALUES (${m.id}, ${m.name}, ${m.short_name}, ${m.description}, ${m.org_count}, ${m.emblem_file}, ${(i + 1) * 10})
      ON CONFLICT (id) DO NOTHING
    `;
    for (let j = 0; j < m.ministers.length; j++) {
      const [fullName, roleCode] = m.ministers[j];
      const bio = BIO[fullName] || {};
      const isDpm = DEPUTY_PM.has(fullName);
      const photo = PHOTOS[fullName] || '';
      await sql`
        INSERT INTO cabinet_ministers (
          ministry_id, full_name, rank_title, role_code, is_deputy_pm, extra_title,
          party, birth_date_text, age_text, province, education, experience,
          photo_file, source_url, sort_order, is_active
        )
        VALUES (
          ${m.id}, ${fullName}, ${bio.rank || ''}, ${roleCode}, ${isDpm}, ${bio.extra || ''},
          ${bio.party || ''}, ${bio.birth || ''}, ${bio.age || ''}, ${bio.province || ''},
          ${bio.edu || ''}, ${bio.exp || ''}, ${photo}, ${bio.src || ''}, ${(j + 1) * 10}, TRUE
        )
        ON CONFLICT (ministry_id, full_name) DO NOTHING
      `;
      ministerCount++;
    }
  }
  console.log(`✅ นำเข้าข้อมูล ${MINISTRIES.length} กระทรวง และ ${ministerCount} รัฐมนตรี`);

  // 4) AI Knowledge Base
  for (const item of AI_KNOWLEDGE) {
    await sql`
      INSERT INTO ai_knowledge (topic_key, title, content, sort_order, is_active)
      VALUES (${item.topic_key}, ${item.title}, ${item.content}, ${item.sort_order}, TRUE)
      ON CONFLICT (topic_key) DO NOTHING
    `;
  }
  console.log(`✅ นำเข้าคลังข้อมูลอ้างอิง AI ${AI_KNOWLEDGE.length} หัวข้อ`);

  // 5) Legacy Netlify Survey CSV (optional)
  const importedSurvey = await importLegacySurvey(sql, voicesCfg);
  console.log(`✅ นำเข้าคำตอบแบบประเมินออนไลน์เดิมเพิ่ม ${importedSurvey} รายการ`);

  // สรุปจำนวนแถวทุกตาราง
  const summary = await sql`
    SELECT 'admin_users' AS tbl, COUNT(*)::int AS cnt FROM admin_users
    UNION ALL SELECT 'voice_cards', COUNT(*)::int FROM voice_cards
    UNION ALL SELECT 'cabinet_ministries', COUNT(*)::int FROM cabinet_ministries
    UNION ALL SELECT 'cabinet_ministers', COUNT(*)::int FROM cabinet_ministers
    UNION ALL SELECT 'ai_knowledge', COUNT(*)::int FROM ai_knowledge
    UNION ALL SELECT 'survey_responses', COUNT(*)::int FROM survey_responses
    UNION ALL SELECT 'data_reports', COUNT(*)::int FROM data_reports
    UNION ALL SELECT 'page_views_daily', COUNT(*)::int FROM page_views_daily
    UNION ALL SELECT 'ai_chat_logs', COUNT(*)::int FROM ai_chat_logs
  `;
  console.log('\n📊 สรุปข้อมูลใน Neon Postgres:');
  for (const r of summary) {
    console.log(`   • ${r.tbl.padEnd(20)} : ${r.cnt} แถว`);
  }
}

main().catch((err) => {
  console.error('❌ Seed error:', err.message);
  process.exit(1);
});
