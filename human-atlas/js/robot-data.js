/* ═══════════════════════════════════════════════════════════════════════════
   robot-data.js — Robo-Atlas 3D Authoritative Engineering & URDF Dataset
   3 Real Open-Source Humanoid Robots:
     1) Unitree G1 (29-DOF + Dexterous Hands · 43 Active DOF · 34.4 kg)
     2) Unitree H1-2 (Full-Size 179 cm + 5-Finger Inspire Hands · 51 Active DOF · 67.4 kg)
     3) NASA Valkyrie R5 (Space Humanoid · 44 DOF / 58 URDF Joints · 134.4 kg)
   ═══════════════════════════════════════════════════════════════════════════ */

window.ROBO_MODELS = {
  g1: {
    id: 'g1',
    nameTh: 'Unitree G1',
    nameEn: 'Unitree G1 (EDU + Dex3 Hands)',
    badge: 'G1 · 43 DOF',
    maker: 'Unitree Robotics',
    origin: 'Open-Source URDF (unitree_ros · g1_29dof_with_hand_rev_1_0)',
    glb: 'models/robots/unitree-g1.glb',
    heightCm: 132,
    weightKg: 34.4,
    activeDof: 43,
    bodyDof: 29,
    handDof: '7 × 2 (Dex3-1)',
    maxKneeTorqueNm: 139,
    voltageV: 54.0,
    batteryWh: 486,
    batterySpec: '13S Li-Ion 9,000 mAh (~54V · 486 Wh · ใช้งาน ~2 ชม.)',
    computeSpec: '8-Core CPU + NVIDIA Jetson Orin NX (100 TOPS · EDU)',
    sensorSpec: '3D LiDAR (Livox Mid-360) + Depth Camera (Intel RealSense D435i) + 4-Mic Array',
    actuatorSpec: 'Low-Inertia PMSM QDD + Dual Encoders (5010 / 5019 / 6010 / 7519)',
    busSpec: 'Hollow-Shaft Internal Routing · CAN-FD / Ethernet · Wi-Fi 6 & BT 5.2',
    speedMs: 2.0,
    payloadKg: 3.0,
    nominalW: 240,
    peakW: 1600,
    nominalHz: 60,
    accentHex: '#38f2c8',
    summaryTh: 'หุ่นยนต์ฮิวแมนนอยด์ขนาดกะทัดรัด (132 ซม.) น้ำหนักเบา 34.4 กก. ออกแบบเพื่อวิจัย AI & Embodied RL เดินสายไฟซ่อนในแกนข้อต่อทั้งหมด พร้อมมือกล 3 นิ้ว Dex3 และสเปก URDF เปิดเผยครบทุกข้อต่อ',
    summaryEn: 'Compact agile research humanoid (132 cm, 34.4 kg) built for Embodied AI & RL with hollow-shaft cabling, low-inertia PMSM QDD actuators, 3D LiDAR + RealSense depth camera, and open-source URDF.'
  },
  h1: {
    id: 'h1',
    nameTh: 'Unitree H1-2',
    nameEn: 'Unitree H1-2 (Full-Size + Inspire 5-Finger)',
    badge: 'H1-2 · 51 DOF',
    maker: 'Unitree Robotics',
    origin: 'Open-Source URDF (unitree_ros · h1_2_description)',
    glb: 'models/robots/unitree-h1.glb',
    heightCm: 179,
    weightKg: 67.4,
    activeDof: 51,
    bodyDof: 27,
    handDof: '12 × 2 (Inspire 5-Finger)',
    maxKneeTorqueNm: 300,
    voltageV: 67.2,
    batteryWh: 864,
    batterySpec: '15Ah High-Discharge Li-Ion (67.2V max · 864 Wh · ถอดเปลี่ยนเร็ว)',
    computeSpec: 'Dual Intel Core i7 / NVIDIA Jetson Orin AGX High-Level AI Module',
    sensorSpec: '360° 3D LiDAR (Livox Mid-360) + Depth Camera (RealSense D435i) + IMU คู่',
    actuatorSpec: 'Unitree M107 High-Torque PMSM (แรงบิดข้อเข่า 300 N·m · สะโพก 200 N·m)',
    busSpec: 'High-Speed Real-Time Joint Bus 1 kHz · EtherCAT / Ethernet · Wi-Fi 6',
    speedMs: 3.3,
    payloadKg: 10.0,
    nominalW: 460,
    peakW: 3200,
    nominalHz: 60,
    accentHex: '#00d4ff',
    summaryTh: 'หุ่นยนต์ฮิวแมนนอยด์ขนาดเท่ามนุษย์จริง (179 ซม.) แรงบิดข้อเข่าสูงถึง 300 N·m ทำสถิติวิ่งเร็วกว่า 3.3 m/s พร้อมมือกล 5 นิ้ว Inspire RH56 ครบ 51 แกนอิสระและไฟล์ CAD ข้อต่อทางการ',
    summaryEn: 'Full-size 179 cm humanoid with M107 high-torque actuators (300 N·m knee, 200 N·m hip), >3.3 m/s locomotion capability, 864 Wh quick-swap battery, and 5-finger Inspire dexterous hands (51 active DOF).'
  },
  valkyrie: {
    id: 'valkyrie',
    nameTh: 'NASA Valkyrie (R5)',
    nameEn: 'NASA JSC Valkyrie R5 (Space Humanoid)',
    badge: 'NASA R5 · 44 DOF',
    maker: 'NASA Johnson Space Center (JSC)',
    origin: 'NASA JSC Open-Source URDF (val_description · valkyrie_A)',
    glb: 'models/robots/nasa-valkyrie.glb',
    heightCm: 187,
    weightKg: 134.4,
    activeDof: 44,      // NASA R5 fact sheet
    urdfJoints: 58,     // every finger joint counted separately in the URDF
    handDof: '4-Finger Underactuated + Forearm Tendon',
    maxKneeTorqueNm: 350,
    voltageV: 48.0,
    batteryWh: 1800,
    batterySpec: '1.8 kWh Removable Backpack Li-Ion Pack (~48V · ทำงานอิสระ ~1 ชม.)',
    computeSpec: 'Dual Intel Core i7 Space-Grade Onboard Computers + FPGA Joint Controllers',
    sensorSpec: 'Carnegie Robotics MultiSense SL (Spinning LiDAR + Stereo + IR) + 6-Axis F/T Load Cells ข้อมือ-ข้อเท้า + Hazard Cams',
    actuatorSpec: 'Series Elastic Actuators (SEA) พร้อมสปริงไทเทเนียมวัดแรงบิดโดยตรง + Linear Ball-Screw',
    busSpec: 'EtherCAT 500 Hz–1 kHz Deterministic Control Ring + Dual-Redundant Telemetry',
    speedMs: 1.1,
    payloadKg: 15.0,
    nominalW: 720,
    peakW: 3800,
    nominalHz: 60,
    accentHex: '#f59e0b',
    summaryTh: 'หุ่นยนต์ฮิวแมนนอยด์ภารกิจอวกาศและกู้ภัยจาก NASA Johnson Space Center สูง 187 ซม. หนัก 134.4 กก. ใช้ตัวกระตุ้น Series Elastic Actuator (SEA) ซับแรงกระแทก หัวเซนเซอร์ MultiSense SL และโครงสร้างโมดูลาร์ถอดเปลี่ยนได้',
    summaryEn: 'NASA Johnson Space Center space-precursor humanoid (187 cm, 134.4 kg) featuring Series Elastic Actuators (SEA), Carnegie Robotics MultiSense SL head, 6-axis wrist/ankle load cells, and modular field-swappable limbs.'
  }
};

window.ROBO_SYSTEMS = [
  { id: 'neural',   th: 'AI Core / ประมวลผล',   en: 'Neural & Compute',     shortTh: 'AI Core',      shortEn: 'Neural',     color: '#a78bfa', side: 'left',  desc: 'หน่วยประมวลผล AI (Jetson Orin / Dual i7), บอร์ด IMU และเส้นใยนำแสงสั่งการทั้งร่าง เทียบเท่าสมองและระบบประสาทกลาง' },
  { id: 'actuator', th: 'มอเตอร์ข้อต่อ',         en: 'Joint Actuators',      shortTh: 'มอเตอร์ข้อต่อ', shortEn: 'Actuators',  color: '#fb7185', side: 'left',  desc: 'ตัวกระตุ้นไฟฟ้า PMSM QDD (Unitree) และ Series Elastic Actuator (NASA Valkyrie) พร้อมเกียร์ทดและเอนโค้ดเดอร์คู่ เทียบเท่ากล้ามเนื้อ' },
  { id: 'chassis',  th: 'โครงสร้างหลัก',         en: 'Structural Chassis',   shortTh: 'โครงสร้างหลัก', shortEn: 'Chassis',    color: '#2dd4bf', side: 'left',  desc: 'โครงเชิงกราน แกนลำตัว คานแขน-ขา และแผ่นฝ่าเท้าอะลูมิเนียม/ไทเทเนียมจากไฟล์ URDF จริง เทียบเท่าโครงกระดูก' },
  { id: 'armor',    th: 'เกราะและเปลือกหุ่น',     en: 'Exoshell & Fairing',   shortTh: 'เกราะผิวหุ่น',  shortEn: 'Armor',      color: '#f472b6', side: 'left',  desc: 'เปลือกป้องกันภายนอก หน้ากากเซนเซอร์ และแผ่นคอนทัวร์ลดแรงกระแทก (ปรับความโปร่งแสงได้เหมือนชั้นผิวหนัง)' },
  { id: 'power',    th: 'แกนพลังงาน & แบต',      en: 'Power Core & BMS',     shortTh: 'แกนพลังงาน',    shortEn: 'Power',      color: '#f43f5e', side: 'right', desc: 'ชุดแบตเตอรี่ลิเธียมแรงดันสูง (48V–67.2V), บอร์ด BMS และบัสบาร์จ่ายไฟพร้อมระบบคืนพลังงานเบรก (Regen) เทียบเท่าหัวใจและหลอดเลือด' },
  { id: 'cooling',  th: 'ระบายความร้อน',         en: 'Thermal & Cooling',    shortTh: 'ระบายความร้อน', shortEn: 'Cooling',    color: '#38bdf8', side: 'right', desc: 'กังหันดูดอากาศ ช่องระบายความร้อนลำตัว และท่อนำความร้อนจากมอเตอร์แรงบิดสูงและชิป AI เทียบเท่าปอดและการหายใจ' },
  { id: 'hands',    th: 'มือกล & ปลายแขน',       en: 'Dexterous Hands',      shortTh: 'มือกล 22-DOF',  shortEn: 'Hands',      color: '#fb923c', side: 'right', desc: 'ชุดข้อมือ 3 แกนและนิ้วมือกล (Dex3 / Inspire 5-Finger / Valkyrie Hand) พร้อมตัวส่งกำลังเส้นเอ็นและเซนเซอร์ปลายนิ้ว' },
  { id: 'sensors',  th: 'เซนเซอร์ & LiDAR',      en: 'LiDAR & Sensors',      shortTh: 'เซนเซอร์',      shortEn: 'Sensors',    color: '#facc15', side: 'right', desc: '3D LiDAR 360° (Livox Mid-360 / MultiSense SL), กล้อง Depth Stereo, IMU และ Load Cell 6 แกนที่ข้อมือ-ข้อเท้า เทียบเท่าตาและประสาทสัมผัส' },
  { id: 'comms',    th: 'สื่อสาร & Bus 1kHz',    en: 'EtherCAT & Comms',     shortTh: 'สื่อสาร Bus',   shortEn: 'Comms',      color: '#c084fc', side: 'right', desc: 'บัสสื่อสารเรียลไทม์ 1 kHz (EtherCAT / CAN-FD) เดินสายผ่านรูแกนกลางข้อต่อ, Wi-Fi 6 และชุดควบคุมความปลอดภัย E-Stop' }
];
window.ROBO_SYS_MAP = Object.fromEntries(window.ROBO_SYSTEMS.map(s => [s.id, s]));
window.ROBO_PARTS = [
  {
    id: 'head_sensor_pod', th: 'ศีรษะและชุดเซนเซอร์ 3D LiDAR / Stereo', en: 'Head & 3D Perception Pod', code: 'SENS-HEAD-01',
    system: 'sensors', region: 'ศีรษะ (Head)', heightCm: 162,
    bioEq: 'ศีรษะ ดวงตา และหูชั้นใน (Cranium, Eyes & Vestibular)',
    bioNote: 'สร้างแผนที่ 3 มิติและรับรู้ทิศทางคล้ายดวงตา 2 ข้างผสานระบบการทรงตัวในหูชั้นในของมนุษย์',
    overview: 'ชุดหัวเซนเซอร์หลัก — Unitree G1/H1-2 ติดตั้ง 3D LiDAR Livox Mid-360 ร่วมกับกล้องความลึก Intel RealSense D435i และไมโครโฟน 4 ตัว ส่วน NASA Valkyrie ใช้หัว Carnegie Robotics MultiSense SL หมุนสแกนเลเซอร์และภาพสเตอริโอความละเอียดสูง',
    citizen: 'เปรียบเสมือน "ดวงตาและหู" ของหุ่นยนต์ ยิงเลเซอร์ 360° เพื่อวัดระยะสิ่งกีดขวางรอบตัวและมองเห็นความลึกแบบ 3 มิติ',
    specs: { voltage: '12–24 V DC', interface: 'GigE / USB3 / Ethernet', rate: '10–30 Hz PointCloud · 90 fps Depth', fov: '360° × 59° (Mid-360) / Stereo 87°' },
    kinematics: 'Valkyrie มีคอ 3 แกน (Lower Pitch, Yaw, Upper Pitch · 26 N·m) หมุนกวาดสายตาได้เหมือนคน ส่วน Unitree G1/H1-2 ยึดหัวกับแกนลำตัวเพื่อลดมวลปลายยอด',
    maintenance: 'ระวังฝุ่น/รอยขีดข่วนที่เลนส์ LiDAR และคาลิเบรต Extrinsic ระหว่างกล้อง Depth กับ IMU หลังแรงกระแทก',
    etym: 'LiDAR = Light Detection and Ranging · MultiSense SL = Stereo + Laser'
  },
  {
    id: 'ai_compute_core', th: 'หน่วยประมวลผลหลัก AI Core & Real-Time Controller', en: 'Onboard AI Compute & Control Core', code: 'NEUR-CPU-01',
    system: 'neural', region: 'ทรวงอกบน (Upper Torso)', heightCm: 132,
    bioEq: 'สมองใหญ่และสมองน้อย (Cerebrum & Cerebellum)',
    bioNote: 'แยกประมวลผล 2 ชั้นคล้ายมนุษย์: AI ระดับสูงวางแผนและมองเห็น (ซีรีบรัม) + ลูปควบคุมความถี่สูง 1 kHz รักษาสมดุล (ซีรีเบลลัม)',
    overview: 'สมองกล 2 ชั้นในแกนอก: (1) High-Level AI Computer เช่น NVIDIA Jetson Orin NX/AGX (100–275 TOPS) รันโมเดล VLA, SLAM และ RL Policy และ (2) Low-Level Real-Time MCU/FPGA รัน Whole-Body Control ที่ความถี่ 500–1,000 Hz',
    citizen: 'คือ "สมอง" ของหุ่นยนต์ที่คิดตัดสินใจว่าจะเดินไปไหน หยิบอะไร และสั่งกล้ามเนื้อทุกข้อต่อให้ขยับประสานกันพันครั้งต่อวินาที',
    specs: { voltage: '19–24 V Regulated', interface: 'PCIe / Ethernet / EtherCAT Master', rate: '1,000 Hz Control Loop · 30 Hz AI Policy', tdp: '25–65 W (Orin / Dual i7)' },
    kinematics: 'รับข้อมูลมุมข้อต่อและแรงบิดจากทุกแกน (43–51 DOF) ร่วมกับ IMU 1,000 Hz คำนวณ Inverse Dynamics และ Zero-Moment Point (ZMP)',
    maintenance: 'ตรวจสอบอุณหภูมิ SoC (<82°C) และค่า Jitter ของ Realtime Kernel (<100 µs)',
    etym: 'VLA = Vision-Language-Action · WBC = Whole-Body Control'
  },
  {
    id: 'neural_spine_bus', th: 'แกนสัญญาณประสาทและ IMU กลางลำตัว', en: 'Spinal Data Trunk & Core IMU', code: 'NEUR-SPN-02',
    system: 'neural', region: 'แกนลำตัว (Spine)', heightCm: 112,
    bioEq: 'ไขสันหลังและเส้นประสาท (Spinal Cord)',
    bioNote: 'ลำเลียงคำสั่งจากสมองลงไปยังข้อต่อขาและส่งสัญญาณความรู้สึกกลับขึ้นบนแบบเรียลไทม์',
    overview: 'ชุดเซนเซอร์วัดความเฉื่อยความแม่นยำสูง (6/9-Axis IMU: Gyroscope + Accelerometer) ใกล้จุดศูนย์ถ่วง คู่กับสายสัญญาณความเร็วสูงที่วิ่งผ่านรูแกนกลวง (Hollow-Shaft) ลงสู่ขาทั้งสองข้าง',
    citizen: 'ทำหน้าที่เหมือน "ไขสันหลังและระบบทรงตัว" คอยบอกสมองตลอดเวลาว่าตัวหุ่นกำลังเอียงไปทางไหน',
    specs: { voltage: '5–12 V Isolated', interface: 'SPI / CAN-FD / EtherCAT', rate: '1,000 Hz IMU Sample', noise: '< 0.01°/s Gyro Drift' },
    kinematics: 'เป็นจุดอ้างอิงหลักของ State Estimator (Extended Kalman Filter) ผสานการสัมผัสพื้นของเท้าเข้ากับความเร่งเชิงมุม',
    maintenance: 'ตั้งค่า Bias Calibration ของ IMU บนพื้นราบและตรวจสอบชิลด์ป้องกันคลื่น EMI จากมอเตอร์กำลังสูง',
    etym: 'IMU = Inertial Measurement Unit'
  },
  {
    id: 'torso_chassis', th: 'โครงลำตัวและอกหลัก (Torso Structure)', en: 'Main Torso Chassis & Frame', code: 'CHAS-TOR-01',
    system: 'chassis', region: 'ลำตัว (Torso)', heightCm: 126,
    bioEq: 'กระดูกซี่โครงและกระดูกสันหลังอก (Thoracic Cage)',
    bioNote: 'ปกป้องอวัยวะสำคัญภายใน (แบตเตอรี่ ชิป AI ระบบระบายความร้อน) และเป็นจุดยึดฐานของแขนทั้งสองข้าง',
    overview: 'โครงสร้างอะลูมิเนียมอัลลอย CNC และคอมโพสิตความแข็งแรงสูง เป็นแกนกลางยึดหัวไหล่ แบตเตอรี่ บอร์ดประมวลผล และระบบระบายความร้อน รับแรงบิดปฏิกิริยาเมื่อแขนยกน้ำหนักและเมื่อขาออกแรงกระโดด',
    citizen: 'คือ "โครงกระดูกช่วงอก" ของหุ่นยนต์ที่ช่วยโอบอุ้มแบตเตอรี่และสมองกลไว้ข้างในอย่างแข็งแรง',
    specs: { material: '7075-T6 Aluminum / Ti-6Al-4V / Carbon', mass: '6.8–39.5 kg (ขึ้นกับรุ่น)', mounting: 'Shoulder Gimbal + Waist Pitch/Yaw', ip: 'IP54–IP65 Structural Core' },
    kinematics: 'ถ่ายโอนโมเมนตัมเชิงมุมระหว่างแขนและขาผ่านข้อต่อเอว 1–3 แกน ช่วยรักษาสมดุลขณะก้าวเดินหรือบิดตัวหยิบของ',
    maintenance: 'ตรวจแรงขันน็อตจุดยึดไหล่และเอวด้วยประแจปอนด์เป็นประจำ ป้องกันระยะคลอน (Backlash)',
    etym: 'Chassis (ฝรั่งเศส: châssis) = โครงรับน้ำหนักหลัก'
  },
  {
    id: 'waist_gimbal', th: 'ชุดข้อต่อเอว (Waist Yaw / Roll / Pitch)', en: 'Articulated Waist Gimbal Assembly', code: 'ACT-WST-01',
    system: 'actuator', region: 'เอว (Waist)', heightCm: 98,
    bioEq: 'กระดูกสันหลังส่วนเอวและกล้ามเนื้อแกนกลาง (Lumbar Spine & Core)',
    bioNote: 'ให้หุ่นยนต์บิดเอว ก้มโค้ง และเอียงตัวได้เหมือนแกนกลางลำตัวมนุษย์',
    overview: 'ชุดข้อต่อเอว 1–3 แกนอิสระ (G1 29-DOF มีครบ 3 แกน Yaw/Roll/Pitch แรงบิด 50–88 N·m · NASA Valkyrie มี 3 แกนสูงสุด 190 N·m · H1-2 เอว Yaw 200 N·m) ช่วยขยายระยะเอื้อมมือและปรับจุดศูนย์ถ่วง (CoM)',
    citizen: 'คือ "เอวและกล้ามเนื้อท้อง/หลัง" ที่ช่วยให้หุ่นก้มหยิบของจากพื้น บิดตัวหันซ้ายขวา และทรงตัวเวลาเดิน',
    specs: { torque: '50–200 N·m (ตามรุ่น)', dof: '1–3 DOF (Yaw · Roll · Pitch)', motor: '7519-14.3 / 6010-32 / NASA SEA', range: 'Yaw ±150° · Pitch ±30°' },
    kinematics: 'รับโหลดโมเมนต์ดัดจากมวลลำตัวส่วนบนทั้งหมด (Upper Body Inertia) จึงใช้แบริ่ง Cross-Roller รับแรงหลายทิศทาง',
    maintenance: 'ตรวจเช็กสายไฟที่ลอดผ่านรูแกนกลางเอวไม่ให้บิดตึงเกินขีดจำกัดมุมหมุน',
    etym: 'Gimbal = กลไกหมุนหลายแกนตัดกันที่จุดเดียว'
  },
  {
    id: 'pelvis_chassis', th: 'โครงเชิงกรานศูนย์ถ่วง (Pelvis Root Link)', en: 'Pelvis Structural Base (URDF Root)', code: 'CHAS-PLV-01',
    system: 'chassis', region: 'เชิงกราน (Pelvis)', heightCm: 88,
    bioEq: 'กระดูกเชิงกราน (Pelvic Girdle)',
    bioNote: 'เป็นศูนย์กลางทางคณิตศาสตร์ (Root Link) ของหุ่นยนต์ทั้งตัว เช่นเดียวกับเชิงกรานที่เป็นจุดศูนย์ถ่วงร่างกายมนุษย์',
    overview: 'จุด Root Link หลักในโมเดล URDF ของทั้ง Unitree G1, H1-2 และ NASA Valkyrie ทำหน้าที่เชื่อมข้อสะโพกทั้งสองข้างเข้ากับลำตัวส่วนบน และรับแรงกระแทกจากการลงน้ำหนักเท้าทุกก้าว',
    citizen: 'คือ "สะโพกแกนกลาง" ที่เป็นจุดตั้งต้นของร่างกายหุ่นยนต์ เชื่อมครึ่งบนเข้ากับขาทั้งสองข้าง',
    specs: { material: 'Machined Billet Aluminum / Titanium', role: 'URDF Floating Base Root Link', mass: '3.8–8.2 kg', mounts: 'Left/Right Hip + Waist' },
    kinematics: 'พิกัด 6-DOF ของ Floating Base (x, y, z, roll, pitch, yaw) วัดจากโครงเชิงกรานนี้เทียบกับพื้นโลก',
    maintenance: 'ตรวจสอบรอยร้าวระดับจุลภาคบริเวณเบ้ายึดข้อสะโพกหลังใช้งานเดินต่อเนื่องระยะไกล',
    etym: 'Pelvis (ละติน) = อ่างเชิงกราน'
  },
  {
    id: 'power_core_battery', th: 'ชุดแบตเตอรี่ลิเธียมและระบบ BMS (Power Core)', en: 'High-Voltage Battery Pack & BMS', code: 'PWR-BAT-01',
    system: 'power', region: 'แกนลำตัว (Chest / Dorsal)', heightCm: 122,
    bioEq: 'หัวใจและพลังงานเมแทบอลิซึม (Heart & ATP Energy)',
    bioNote: 'สูบฉีดพลังงานไฟฟ้าแรงดันสูงไปยังมอเตอร์ทั่วร่างและรับไฟย้อนกลับตอนชะลอตัว คล้ายหัวใจสูบฉีดเลือด',
    overview: 'แหล่งพลังงานหลักแบบถอดเปลี่ยนเร็ว: Unitree G1 แพ็ก 13S 9Ah (~54V / 486 Wh), H1-2 แพ็ก 15Ah (67.2V / 864 Wh) และ NASA Valkyrie เป้หลัง 48V 1.8 kWh พร้อมวงจร BMS ป้องกันกระแสเกินและรองรับ Regenerative Braking',
    citizen: 'คือ "หัวใจพลังงาน" ของหุ่นยนต์ เก็บไฟแรงดันสูงจ่ายให้สมองและมอเตอร์ทุกตัว พร้อมรับไฟคืนตอนเบรกหรือลดแขนลง',
    specs: { voltage: '48.0V – 67.2V DC', capacity: '486 Wh (G1) · 864 Wh (H1) · 1,800 Wh (R5)', runtime: '1 – 2.5 ชม. ต่อการชาร์จ', protection: 'Smart BMS · OCP · OVP · Thermal Cutoff' },
    kinematics: 'ติดตั้งไว้ใกล้แกนกลางลำตัวเพื่อลดโมเมนต์ความเฉื่อยขณะหมุนตัวและปรับจุดศูนย์ถ่วงให้สมดุลหน้า-หลัง',
    maintenance: 'รักษาระดับไฟเก็บรักษาที่ 40–60% เมื่อไม่ได้ใช้งาน และตรวจอุณหภูมิเซลล์ห้ามเกิน 55°C',
    etym: 'BMS = Battery Management System · Regen = Regenerative Braking'
  },
  {
    id: 'hv_power_bus', th: 'บัสบาร์และสายไฟแรงดันสูง (HV Power Harness)', en: 'Internal 48–67V HV Power Distribution', code: 'PWR-BUS-02',
    system: 'power', region: 'ทั่วร่าง (Full Body)', heightCm: 108,
    bioEq: 'หลอดเลือดแดงใหญ่เอออร์ตาและแขนง (Aorta & Arteries)',
    bioNote: 'แตกแขนงจากแหล่งพลังงานกลางอกส่งกระแสไฟสูงไปเลี้ยงมอเตอร์แขน ขา และข้อเข่าทั่วร่างกาย',
    overview: 'โครงข่ายจ่ายไฟ DC บัสหลักพร้อม DC-DC Converter แปลงแรงดันลง 24V/12V/5V สำหรับคอมพิวเตอร์และเซนเซอร์ แยกกราวด์จากสายกำลังมอเตอร์ และเดินสายร้อยผ่านแกนข้อต่อกลวงลดการขาดจากการงอซ้ำ',
    citizen: 'เปรียบเหมือน "เส้นเลือดใหญ่" ที่ลำเลียงไฟฟ้าจากแบตเตอรี่กลางอกส่งออกไปเลี้ยงมอเตอร์ทุกข้อต่อทั่วตัว',
    specs: { current: 'Peak 60–120 A Bus', cables: 'Silicone High-Flex AWG10–14 + Hollow Routing', rails: 'HV Motor Bus + 24V Logic + 12V Sensor', safety: 'Solid-State E-Stop Contactor' },
    kinematics: 'สายไฟที่ข้ามข้อต่อต้องเผื่อรัศมีโค้งงอ (Bend Radius) รองรับรอบการทำงานหลายล้านครั้งโดยไม่ล้า',
    maintenance: 'วัดค่าความต้านทานหน้าสัมผัสขั้วต่อ XT60/XT90 และเช็กฉนวนบริเวณข้อต่อที่หมุนบ่อย',
    etym: 'Busbar = แท่ง/รางจ่ายไฟฟ้ากำลังหลัก'
  },
  {
    id: 'thermal_cooling_loop', th: 'ระบบระบายความร้อนลำตัวและมอเตอร์ (Thermal Loop)', en: 'Forced-Air & Heat-Pipe Cooling System', code: 'THM-CLG-01',
    system: 'cooling', region: 'ทรวงอกและหลัง (Thorax)', heightCm: 128,
    bioEq: 'ปอดและระบบขับเหงื่อระบายความร้อน (Lungs & Thermoregulation)',
    bioNote: 'ดูดลมเย็นเข้าและถ่ายเทความร้อนออกจากแกนอกและมอเตอร์ คล้ายการหายใจและระบายความร้อนของร่างกาย',
    overview: 'ชุดพัดลมโบลเวอร์คู่และฮีตซิงก์ครีบอะลูมิเนียมภายในลำตัว ช่วยระบายความร้อนจากชิป AI (Jetson Orin / Core i7), อินเวอร์เตอร์ และขดลวดสเตเตอร์ของข้อต่อสะโพก/เข่าที่ทำงานภายใต้แรงบิดต่อเนื่อง',
    citizen: 'ทำหน้าที่เหมือน "ปอดและระบบระบายความร้อน" ดูดอากาศถ่ายเทความร้อนไม่ให้ชิปสมองและมอเตอร์ร้อนจนตัดการทำงาน',
    specs: { dissipation: '150–450 W Continuous Thermal Load', airflow: 'Dual PWM Centrifugal Blowers', limits: 'Motor Winding < 110°C · CPU < 85°C', sensors: 'NTC Thermistors ทุกมอเตอร์' },
    kinematics: 'ความเร็วรอบพัดลมและขีดจำกัดกระแส (Thermal Derating) แปรผันตามอุณหภูมิขดลวดแบบเรียลไทม์',
    maintenance: 'เป่าฝุ่นตะแกรงช่องลมเข้าออกทุก 100 ชม. และตรวจแผ่น Thermal Pad บนบอร์ดประมวลผล',
    etym: 'Thermal Derating = การลดกำลังอัตโนมัติเมื่ออุณหภูมิสูง'
  },
  {
    id: 'armor_shell', th: 'เกราะเปลือกนอกและหน้ากาก (Exoshell Armor)', en: 'Protective Composite Exoshell & Visor', code: 'ARM-SHL-01',
    system: 'armor', region: 'ภายนอกทั่วร่าง (Outer Shell)', heightCm: 138,
    bioEq: 'ผิวหนังและชั้นปกป้องภายนอก (Integumentary System)',
    bioNote: 'ห่อหุ้มชิ้นส่วนอิเล็กทรอนิกส์จากฝุ่น แรงกระแทก และช่วยให้จับสัมผัสปลอดภัยต่อมนุษย์',
    overview: 'แผ่นเปลือกนอกโพลีคาร์บอเนต/คาร์บอนไฟเบอร์และอะลูมิเนียมขึ้นรูป ออกแบบโค้งมนลดจุดหนีบนิ้ว (Pinch-Point Protection) ป้องกันฝุ่นละอองและแรงกระแทก สามารถปรับให้โปร่งแสงเพื่อศึกษาชิ้นส่วนภายในได้ทันที',
    citizen: 'คือ "ผิวหนังและเกราะนอก" ของหุ่นยนต์ ช่วยกันฝุ่น กันกระแทก และทำให้รูปลักษณ์ปลอดภัยเมื่อทำงานใกล้มนุษย์',
    specs: { material: 'PC-ABS / Carbon Composite / Coated Aluminum', finish: 'Satin Titanium & Ceramic White (NASA)', protection: 'Impact & Pinch-Point Guarding', access: 'Quick-Release Service Panels' },
    kinematics: 'ออกแบบให้บางและเบาที่สุด (ลดมวลส่วนปลายแขนขา) โดยเว้นช่องระยะหมุนเต็มพิกัดให้ทุกข้อต่อไม่ชนกัน',
    maintenance: 'ถอดเปิดแผ่นฝาบริการด้วยสกรูหัวหกเหลี่ยมเพื่อตรวจเช็กสายไฟและน็อตภายใน',
    etym: 'Exoshell = เปลือกหุ้มภายนอก'
  },
  {
    id: 'shoulder_actuator', th: 'ชุดข้อไหล่ 3 แกน (Shoulder Pitch · Roll · Yaw)', en: '3-DOF Shoulder Actuator Assembly', code: 'ACT-SHD-01',
    system: 'actuator', region: 'หัวไหล่ซ้าย–ขวา (Shoulders)', heightCm: 138,
    bioEq: 'ข้อไหล่และกล้ามเนื้อเดลทอยด์ (Glenohumeral Joint & Deltoid)',
    bioNote: 'เลียนแบบข้อต่อลูกกลมในเบ้าของไหล่มนุษย์ด้วยมอเตอร์ 3 แกนตั้งฉากกัน ทำให้เหวี่ยงแขนได้รอบทิศ',
    overview: 'ชุดขับเคลื่อน 3 แกนอิสระ (Pitch, Roll, Yaw) เชื่อมลำตัวกับต้นแขน — Unitree G1 ใช้มอเตอร์ 6010-32 และ 5019-16 (25–60 N·m), H1-2 สูงสุด 120 N·m และ NASA Valkyrie ใช้ SEA รับแรงกระแทกได้สูงถึง 190 N·m',
    citizen: 'คือ "หัวไหล่" ที่ใช้มอเตอร์ 3 ตัวเรียงต่อกัน ทำให้ยกแขน กางแขน และหมุนต้นแขนได้เกือบเหมือนไหล่คนจริง',
    specs: { dof: '3 DOF / ข้าง (Pitch, Roll, Yaw)', torque: '25–120 N·m (Unitree) · 190 N·m (Valkyrie)', speed: '20–37 rad/s', encoders: 'Dual Absolute + Incremental Encoders' },
    kinematics: 'แกนทั้ง 3 ตัดใกล้จุดศูนย์กลางร่วมคล้าย Spherical Joint เพื่อให้ง่ายต่อการคำนวณ Inverse Kinematics ของมือ',
    maintenance: 'ตรวจสอบค่า Zero-Offset ของ Magnetic Encoder และอุณหภูมิมอเตอร์ Pitch เมื่อถือของยื่นแขนนาน ๆ',
    etym: 'QDD = Quasi-Direct Drive (มอเตอร์ทดเกียร์ต่ำที่ย้อนแรงได้นุ่มนวล)'
  },
  {
    id: 'elbow_forearm', th: 'ข้อศอกและโครงปลายแขน (Elbow & Forearm)', en: 'Elbow Pitch Actuator & Forearm Link', code: 'ACT-ELB-01',
    system: 'actuator', region: 'แขนซ้าย–ขวา (Arms)', heightCm: 110,
    bioEq: 'ข้อศอก กล้ามเนื้อไบเซปส์ และกระดูกปลายแขน (Elbow, Biceps & Radius/Ulna)',
    bioNote: 'งอและเหยียดแขนพร้อมส่งกำลังไปสู่ข้อมือและนิ้วมือ',
    overview: 'ข้อต่อศอกแบบบานพับกำลังสูง (1 DOF Pitch + Forearm Yaw/Roll) ใน G1 ใช้มอเตอร์ 5019-16 (25–41 N·m), H1-2 ใช้มอเตอร์ 60 N·m และ Valkyrie มีข้อศอก SEA แรงบิด 65 N·m ภายในปลายแขนซ่อนบอร์ดขับนิ้วมือ',
    citizen: 'คือ "ข้อศอกและท่อนแขน" ช่วยพับงอแขนดึงสิ่งของเข้าหาตัว และเป็นท่อส่งกำลังไปยังข้อมือ',
    specs: { dof: '1 DOF Elbow Pitch + 1 DOF Forearm Roll', torque: '25–65 N·m', range: '−60° ถึง +120°', mass: '0.6–3.4 kg / ข้าง' },
    kinematics: 'ระยะห่างจากข้อไหล่ถึงศอกและศอกถึงข้อมือกำหนดพื้นที่ทำงาน (Workspace Envelope) ของหุ่นยนต์',
    maintenance: 'เช็กแบริ่งข้อศอกและระยะคลอนเมื่อยกโหลดปลายมือ',
    etym: 'Actuator = อุปกรณ์เปลี่ยนพลังงานไฟฟ้าเป็นแรงกล'
  },
  {
    id: 'wrist_assembly', th: 'ข้อมือ 3 แกนและเซนเซอร์แรง 6 แกน (Wrist & F/T)', en: 'Multi-Axis Wrist & 6-Axis Force/Torque Collar', code: 'HND-WRS-01',
    system: 'hands', region: 'ข้อมือซ้าย–ขวา (Wrists)', heightCm: 92,
    bioEq: 'ข้อมือและตัวรับรู้แรงตึงเอ็น (Wrist & Proprioceptors)',
    bioNote: 'ปรับมุมฝ่ามือได้อิสระ 3 แกนและรับรู้แรงกด/แรงบิดเมื่อมือสัมผัสวัตถุ',
    overview: 'ชุดข้อมือความละเอียดสูง (Roll, Pitch, Yaw) ใน Unitree G1 29-DOF และ H1-2 ให้ครบทั้ง 3 แกนด้วยมอเตอร์ 5010-16 (5–25 N·m) ส่วน NASA Valkyrie ใช้ตัวกระตุ้นเชิงเส้นคู่แบบ Parallel Linkage พร้อม Load Cell 6 แกน',
    citizen: 'คือ "ข้อมือ" ที่พลิกฝ่ามือหงายคว่ำและกระดกข้อมือได้ พร้อมตัววัดน้ำหนักว่าวัตถุที่จับอยู่หนักหรือติดขัดแค่ไหน',
    specs: { dof: '2–3 DOF / ข้าง (Roll · Pitch · Yaw)', torque: '5–25 N·m', ftSensor: '6-Axis Force/Torque (Fx, Fy, Fz, Tx, Ty, Tz)', precision: '±0.05° Repeatability' },
    kinematics: 'แยกการควบคุมท่าทางมือ (Orientation) ออกจากตำแหน่งปลายแขน (Position) ในแขนกล 7-DOF',
    maintenance: 'ห้ามกระแทกปลายมือรุนแรงเพราะอาจทำให้ Strain Gauge ในเซนเซอร์วัดแรง 6 แกนคลาดเคลื่อน',
    etym: '6-Axis F/T = วัดแรง 3 แกน + แรงบิด 3 แกน'
  },
  {
    id: 'dexterous_hand', th: 'มือกลและนิ้วข้อต่อ (Dexterous Robotic Hand)', en: 'Articulated Multi-Finger Dexterous Hand', code: 'HND-DEX-01',
    system: 'hands', region: 'มือซ้าย–ขวา (Hands)', heightCm: 84,
    bioEq: 'ฝ่ามือ นิ้วทั้ง 5 และปลายประสาทสัมผัส (Human Hand & Tactile)',
    bioNote: 'หยิบจับเครื่องมือ ไขน็อต กดปุ่ม และปรับแรงบีบได้อย่างนุ่มนวลไม่ให้วัตถุแตกหัก',
    overview: 'ชุดมือกลจาก URDF จริงทั้ง 3 รุ่น: Unitree G1 ใช้มือกล Dex3-1 (3 นิ้ว 7 DOF/ข้าง), Unitree H1-2 ใช้มือกล 5 นิ้ว Inspire RH56 (12 ข้อต่อ/ข้าง) และ NASA Valkyrie ใช้มือกล 4 นิ้วส่งกำลังด้วยสายเคเบิลเทนดอน',
    citizen: 'คือ "มือและนิ้วกล" ที่ออกแบบให้หยิบจับของชิ้นเล็ก บีบของเปราะบาง และใช้เครื่องมือของมนุษย์ได้จริง',
    specs: { dof: '7 DOF (G1 Dex3) · 12 Joints (H1-2 Inspire) · 13 Links (Valkyrie)', gripForce: '10–30 N / นิ้ว', tactile: 'Fingertip Force & Current Sensing', speed: 'เปิด-ปิดนิ้ว < 0.4 วินาที' },
    kinematics: 'ผสมผสานข้อต่อที่ขับโดยตรง (Actuated) กับข้อต่อพ่วงแบบ Underactuated เพื่อโอบรัดรูปทรงวัตถุไม่สม่ำเสมอได้เอง',
    maintenance: 'ตรวจสอบความตึงสายเคเบิล/ลิงก์นิ้วมือและยางซิลิโคนกันลื่นที่ปลายนิ้ว',
    etym: 'Dexterous = คล่องแคล่วประณีต · Underactuated = มีแกนข้อต่อมากกว่าจำนวนมอเตอร์'
  },
  {
    id: 'hip_actuator', th: 'ชุดข้อสะโพก 3 แกนแรงบิดสูง (Hip 3-DOF QDD/SEA)', en: 'High-Torque 3-DOF Hip Actuator Cluster', code: 'ACT-HIP-01',
    system: 'actuator', region: 'สะโพกซ้าย–ขวา (Hips)', heightCm: 82,
    bioEq: 'ข้อสะโพกและกล้ามเนื้อสะโพก (Hip Joint & Gluteals)',
    bioNote: 'สร้างแรงเหวี่ยงก้าวเดินและพยุงสมดุลด้านข้างเวลาถ่ายน้ำหนักยืนขาเดียว',
    overview: 'กลุ่มมอเตอร์กำลังสูง 3 แกน (Pitch, Roll, Yaw) แบกน้ำหนักร่างกายทั้งหมดขณะเดิน — G1 ใช้มอเตอร์ 7519 แรงบิด 88–139 N·m, H1-2 ใช้มอเตอร์ M107 แรงบิดสูงถึง 200 N·m และ NASA Valkyrie ใช้ SEA แรงบิด 190–350 N·m',
    citizen: 'คือ "ข้อสะโพก" มอเตอร์ที่ทรงพลังมาก ใช้ก้าวขาไปข้างหน้า-หลัง และกันไม่ให้ตัวเอียงล้มด้านข้าง',
    specs: { dof: '3 DOF / ข้าง (Pitch · Roll · Yaw)', torque: '88–139 N·m (G1) · 200 N·m (H1-2) · 350 N·m (R5)', speed: '14–32 rad/s', type: 'PMSM Planetary QDD / NASA SEA' },
    kinematics: 'Hip Roll ควบคุมเสถียรภาพด้านข้าง (Frontal Plane Balance) ขณะยกขาอีกข้างพ้นพื้น ส่วน Hip Pitch ควบคุมความยาวก้าวเดิน',
    maintenance: 'ตรวจอุณหภูมิขดลวดเมื่อหุ่นยืนย่อตัวนาน ๆ (Static Squat) เพราะกระแสค้างสร้างความร้อนสะสมเร็ว',
    etym: 'Pitch = ก้มเงย · Roll = เอียงข้าง · Yaw = หมุนซ้ายขวา'
  },
  {
    id: 'knee_actuator', th: 'มอเตอร์ข้อเข่ากำลังสูงสุด (High-Torque Knee Drive)', en: 'Peak-Torque Knee Pitch Actuator', code: 'ACT-KNE-01',
    system: 'actuator', region: 'ข้อเข่าซ้าย–ขวา (Knees)', heightCm: 44,
    bioEq: 'ข้อเข่าและกล้ามเนื้อต้นขาหน้า (Knee & Quadriceps)',
    bioNote: 'สร้างแรงบิดสูงสุดในร่างกายเพื่อย่อตัว ลุกขึ้นยืน ขึ้นบันได และซับแรงกระแทกเมื่อลงพื้น',
    overview: 'จุดที่ต้องการแรงบิดสูงที่สุดในหุ่นยนต์เดินสองขา: Unitree G1 ทำได้ 139 N·m, Unitree H1-2 สูงถึง 300 N·m และ NASA Valkyrie ใช้ตัวกระตุ้น SEA แบบก้านดันคู่แรงบิด 350 N·m เปลี่ยนพลังงานจลน์ตอนลงพื้นกลับเป็นไฟฟ้าได้',
    citizen: 'คือ "หัวเข่า" มอเตอร์ที่แรงที่สุดในตัวหุ่น ใช้รับน้ำหนักทั้งตัวตอนลุกนั่ง ขึ้นบันได และรองรับแรงกระแทกทุกก้าว',
    specs: { dof: '1 DOF Knee Pitch / ข้าง', torque: '139 N·m (G1) · 300 N·m (H1-2) · 350 N·m (Valkyrie)', range: '0° ถึง +165° (G1 พับขาได้สุด!)', regen: 'Supports Regenerative Braking' },
    kinematics: 'ทำงานร่วมกับ Hip Pitch และ Ankle Pitch ในวงจร 3-Link Inverted Pendulum สำหรับการเดินแบบ Dynamic Walking',
    maintenance: 'ตรวจสอบระดับความร้อนเฟืองทดและค่า Backlash หลังการใช้งานหนัก',
    etym: 'Inverted Pendulum = แบบจำลองลูกตุ้มกลับหัวของการเดินสองขา'
  },
  {
    id: 'ankle_foot_assembly', th: 'ข้อเท้า 2 แกนและฝ่าเท้ารับแรง (Ankle & Footplate)', en: '2-DOF Parallel Ankle & Sensorized Foot', code: 'CHAS-ANK-01',
    system: 'chassis', region: 'ข้อเท้าและเท้า (Ankles & Feet)', heightCm: 10,
    bioEq: 'ข้อเท้า เอ็นร้อยหวาย และฝ่าเท้า (Ankle, Achilles & Foot)',
    bioNote: 'ปรับระนาบฝ่าเท้าให้แนบสนิทกับพื้นเอียงและถ่ายแรงกดลงพื้นอย่างมั่นคง',
    overview: 'ข้อเท้า 2 แกนอิสระ (Pitch + Roll) ขับด้วยกลไก Pushrod คู่ขนานที่ย้ายมอเตอร์ขึ้นไปบนหน้าแข้งคล้ายกล้ามเนื้อน่องมนุษย์ ลดน้ำหนักปลายเท้า ส่วนฝ่าเท้ามียางซับแรงกระแทกและใน Valkyrie มี Load Cell 6 แกนวัด Center of Pressure (CoP)',
    citizen: 'คือ "ข้อเท้าและฝ่าเท้า" ใช้ก้านดันคู่คล้ายเอ็นร้อยหวายคน ช่วยให้หุ่นยืนทรงตัวบนพื้นเอียงหรือไม่เรียบได้โดยไม่ล้ม',
    specs: { dof: '2 DOF / ข้าง (Ankle Pitch · Roll)', torque: '35–60 N·m (Unitree) · 205 N·m (Valkyrie)', mechanism: 'Dual Parallel Pushrod Linkage', foot: 'High-Grip Rubber Sole + CoP / F/T Sensing' },
    kinematics: 'ควบคุมตำแหน่ง Center of Pressure (CoP) ให้อยู่ภายในกรอบฝ่าเท้า (Support Polygon) เพื่อเสถียรภาพทั้งขณะยืนและเดิน',
    maintenance: 'เปลี่ยนแผ่นยางพื้นรองเท้าเมื่อสึกหรอ และตรวจเช็กลูกหมาก (Rod End) ของก้านดันข้อเท้า',
    etym: 'CoP = Center of Pressure · Support Polygon = พื้นที่ฐานรองรับการทรงตัว'
  },
  {
    id: 'comms_ethercat_hub', th: 'ศูนย์สื่อสาร EtherCAT 1kHz & ไร้สาย (Comms Hub)', en: 'Deterministic 1kHz Bus & Wireless Telemetry', code: 'COM-BUS-01',
    system: 'comms', region: 'แผ่นหลังและไหล่ (Dorsal Hub)', heightCm: 136,
    bioEq: 'ระบบส่งสัญญาณแอกซอนความเร็วสูง (Myelinated Axons)',
    bioNote: 'ทำให้สัญญาณสั่งการเดินทางไปถึงข้อต่อทั้ง 50 ตัวพร้อมกันภายในเวลาต่ำกว่า 1 มิลลิวินาที',
    overview: 'ระบบเครือข่ายเรียลไทม์ภายในตัวหุ่น (EtherCAT / High-Speed CAN-FD 1 kHz) ซิงก์นาฬิกา Distributed Clocks ของทุกมอเตอร์ให้แม่นยำระดับไมโครวินาที เสริมด้วย Wi-Fi 6, Bluetooth 5.2 และปุ่มตัดไฟฉุกเฉิน E-Stop',
    citizen: 'คือ "โครงข่ายสื่อสารไร้ดีเลย์" ทั้งภายในตัวหุ่นและเชื่อมต่อไร้สายกับผู้ควบคุม ให้คำสั่งและภาพจากกล้องส่งถึงกันได้ทันที',
    specs: { bus: 'EtherCAT 100 Mbps / CAN-FD 5 Mbps', cycle: '1,000 Hz (1.0 ms Cycle · <10 µs Sync)', wireless: 'Wi-Fi 6 (802.11ax) + Bluetooth 5.2', safety: 'Hardware Emergency Stop (SIL-2)' },
    kinematics: 'ความหน่วง (Latency) ที่ต่ำและสม่ำเสมอเป็นหัวใจสำคัญที่ทำให้ลูปควบคุมสมดุล PD/MPC ไม่เกิดการแกว่งตัว',
    maintenance: 'ตรวจสอบอัตรา Packet Loss ในลูป EtherCAT (ควรเป็น 0%) และขั้วสายอากาศไร้สาย',
    etym: 'EtherCAT = Ethernet for Control Automation Technology'
  },
  {
    id: 'ft_tactile_sensors', th: 'เซนเซอร์แรงบิด 6 แกนและเอนโค้ดเดอร์คู่ (F/T & Encoders)', en: 'Dual Encoders & 6-Axis Force/Torque Array', code: 'SENS-FT-02',
    system: 'sensors', region: 'ข้อต่อข้อมือ–ข้อเท้า (Joints)', heightCm: 52,
    bioEq: 'ตัวรับรู้ตำแหน่งกล้ามเนื้อและแรงกด (Proprioception & Mechanoreceptors)',
    bioNote: 'ทำให้หุ่น "หลับตาแล้วรู้ว่าแขนขาอยู่ท่าไหน" และรู้ทันทีเมื่อเท้าแตะพื้นหรือมือชนวัตถุ',
    overview: 'ทุกข้อต่อของ Unitree G1/H1-2 ติดตั้งเอนโค้ดเดอร์คู่ (Motor-side + Output-side Absolute Encoder) อ่านมุมละเอียดระดับ 14–19 บิต ส่วน NASA Valkyrie ใช้สปริงไทเทเนียมใน SEA วัดการบิดตัวร่วมกับ 6-Axis Load Cell',
    citizen: 'คือ "ประสาทรับรู้ตำแหน่งและแรงกด" ที่ทำให้หุ่นรู้ว่าแขนขาของตัวเองงออยู่กี่องศา และเท้าเหยียบพื้นเต็มฝ่าเท้าแล้วหรือยัง',
    specs: { resolution: '14–19 Bit Absolute Magnetic/Optical', rate: '1,000–4,000 Hz', ftRange: '±500 N Force · ±80 N·m Torque', feedback: 'Position + Velocity + Torque Closed-Loop' },
    kinematics: 'ข้อมูลตำแหน่งและแรงบิดนี้ถูกป้อนเข้า Impedance Control เพื่อให้หุ่นยืดหยุ่นเมื่อมีคนมาผลัก (Compliant Control)',
    maintenance: 'ห้ามวางแม่เหล็กกำลังสูงใกล้ Magnetic Encoder ของข้อต่อ และตรวจค่า Zero-Tare ของ Load Cell',
    etym: 'Proprioception = การรับรู้ตำแหน่งและท่าทางของร่างกายตนเอง'
  }
];
window.ROBO_PART_MAP = Object.fromEntries(window.ROBO_PARTS.map(p => [p.id, p]));

window.mapUrdfLinkToPart = function (linkName) {
  const n = String(linkName || '').toLowerCase();
  if (/head|multisense|neck/.test(n)) return { partId: 'head_sensor_pod', system: 'sensors' };
  if (/logo/.test(n)) return { partId: 'comms_ethercat_hub', system: 'comms' };
  if (/contour|visor/.test(n)) return { partId: 'armor_shell', system: 'armor' };
  if (/hand|palm|thumb|index|middle|ring|pinky|finger/.test(n)) return { partId: 'dexterous_hand', system: 'hands' };
  if (/wrist/.test(n)) return { partId: 'wrist_assembly', system: 'hands' };
  if (/shoulder/.test(n)) return { partId: 'shoulder_actuator', system: 'actuator' };
  if (/elbow|forearm/.test(n)) return { partId: 'elbow_forearm', system: 'actuator' };
  if (/waist|torsoyaw|torsopitch/.test(n)) return { partId: 'waist_gimbal', system: 'actuator' };
  if (/torso/.test(n)) return { partId: 'torso_chassis', system: 'chassis' };
  if (/pelvis/.test(n)) return { partId: 'pelvis_chassis', system: 'chassis' };
  if (/hip/.test(n)) return { partId: 'hip_actuator', system: 'actuator' };
  if (/knee/.test(n)) return { partId: 'knee_actuator', system: 'actuator' };
  if (/ankle|foot/.test(n)) return { partId: 'ankle_foot_assembly', system: 'chassis' };
  return { partId: 'torso_chassis', system: 'chassis' };
};
window.ROBO_LESSONS = [
  {
    id: 'bio_vs_robot', num: '01', tag: 'เปรียบเทียบ · คน ↔ หุ่นยนต์',
    title: 'จากกายวิภาคมนุษย์สู่หุ่นยนต์ฮิวแมนนอยด์',
    summary: 'เทียบทีละระบบระหว่างร่างกายมนุษย์ใน Bio-Atlas กับโครงสร้างวิศวกรรมของ Unitree G1, H1-2 และ NASA Valkyrie',
    steps: [
      { title: '1. สมองกล (AI Core) ↔ สมองมนุษย์', part: 'ai_compute_core', systems: ['neural', 'chassis', 'armor'],
        body: 'มนุษย์ใช้ซีรีบรัมวางแผนและซีรีเบลลัมคุมสมดุล หุ่นยนต์ฮิวแมนนอยด์ยุคใหม่แยกสมอง 2 ชั้นเช่นเดียวกัน: ชิป Jetson Orin / Core i7 รัน AI 30 Hz และ MCU/FPGA รันวงจรสมดุล 1,000 Hz',
        clinical: 'เทียบ Bio-Atlas: ระบบประสาทส่วนกลาง (CNS) · ลูปควบคุม 1 ms เร็วกว่าปฏิกิริยาตอบสนองมนุษย์ (~150 ms) กว่า 100 เท่า',
        prompt: 'ลองกดปุ่ม "เทียบสัดส่วนคน 175cm" ในแผงล่างเพื่อดูกรอบสัดส่วนมนุษย์ซ้อนกับตัวหุ่น!' },
      { title: '2. แกนพลังงาน 48–67V ↔ หัวใจและหลอดเลือด', part: 'power_core_battery', systems: ['power', 'chassis', 'armor'],
        body: 'ชุดแบตเตอรี่กลางอก/แผ่นหลังจ่ายไฟแรงดันสูงผ่านบัสบาร์ไปยังมอเตอร์ทุกตัว และดึงไฟคืนขณะเบรก (Regenerative Braking) คล้ายหัวใจสูบฉีดเลือดเลี้ยงกล้ามเนื้อ',
        clinical: 'สเปกจริง: G1 486 Wh (~2 ชม.) · H1-2 864 Wh (67.2V) · NASA Valkyrie 1,800 Wh (48V)',
        prompt: 'ลากลูกแก้วโดมด้านล่างไปทางขวาเพื่อดูโหลดกำลังไฟฟ้า (W) และอนุภาคพลังงานไหลเร็วขึ้น!' },
      { title: '3. มอเตอร์ข้อต่อ ↔ กล้ามเนื้อลาย', part: 'knee_actuator', systems: ['actuator', 'chassis'],
        body: 'กล้ามเนื้อคนออกแรงดึงเท่านั้นจึงต้องมีคู่งอ-เหยียด แต่มอเตอร์ไฟฟ้า PMSM และ SEA สร้างแรงบิดหมุนได้ทั้งสองทิศทางในตัวเดียว พร้อมวัดมุมแม่นยำระดับ 0.01°',
        clinical: 'แรงบิดเข่าจริงจาก URDF: G1 = 139 N·m · H1-2 = 300 N·m · Valkyrie = 350 N·m',
        prompt: 'คลิกที่ข้อเข่าบนโมเดล 3 มิติเพื่อเปิดแฟ้มข้อมูลแรงบิดและขีดจำกัดมุมจริงจาก URDF!' },
      { title: '4. เซนเซอร์ 360° ↔ ดวงตาและประสาทสัมผัส', part: 'head_sensor_pod', systems: ['sensors', 'comms', 'chassis'],
        body: 'หุ่นยนต์ผสาน 3D LiDAR (มองรอบ 360° ในที่มืดสนิทได้) เข้ากับกล้อง Stereo RGB-D, IMU และเซนเซอร์แรง 6 แกนที่ข้อมือ-ข้อเท้า',
        clinical: 'เปิดชั้น "รัศมี LiDAR" ในแผงล่างเพื่อชมกรวยลำแสงสแกน 3 มิติจากหัวหุ่น!',
        prompt: 'ลองสลับรุ่นหุ่นยนต์บนหัวเว็บระหว่าง Unitree G1 · H1-2 · NASA Valkyrie!' }
    ]
  },
  {
    id: 'actuators_qdd_sea', num: '02', tag: 'ระบบขับเคลื่อน · QDD vs SEA',
    title: 'เจาะลึกมอเตอร์ QDD (Unitree) ปะทะ SEA (NASA)',
    summary: 'ทำไม Unitree G1/H1 ใช้มอเตอร์ทดเกียร์ต่ำ QDD แต่องค์การ NASA ใส่สปริงไทเทเนียมไว้ในข้อต่อ Valkyrie?',
    steps: [
      { title: '1. Quasi-Direct Drive (QDD) ใน Unitree G1 & H1-2', part: 'hip_actuator', model: 'g1', systems: ['actuator', 'chassis', 'power'],
        body: 'QDD ใช้มอเตอร์ PMSM เส้นผ่านศูนย์กลางกว้างคู่กับเฟืองดาวเคราะห์อัตราทดต่ำ (~6:1 ถึง 22.5:1) แรงเสียดทานต่ำมาก ย้อนแรงได้ (Backdrivable) ซับแรงกระแทกตอนวิ่งกระโดดได้ดี',
        clinical: 'จาก motor_info.md ของ G1: ข้อสะโพก/เข่าใช้รุ่น 7519-22.5 แรงบิดสูงถึง 121–139 N·m ที่ 20–22 rad/s',
        prompt: 'สังเกตขนาดดุมมอเตอร์ทรงแบนกว้างที่ข้อสะโพกและเข่าของ Unitree G1' },
      { title: '2. Series Elastic Actuator (SEA) ใน NASA Valkyrie', part: 'knee_actuator', model: 'valkyrie', systems: ['actuator', 'sensors', 'chassis'],
        body: 'NASA ใส่ "สปริงไทเทเนียม" คั่นระหว่างเกียร์กับขาหุ่นยนต์ เมื่อเกิดแรงกระแทก สปริงรับแรงแทนเฟืองไม่ให้รูด และเอนโค้ดเดอร์วัดระยะบิดตามกฎของฮุก (τ = k·Δθ) ได้ค่าแรงบิดแม่นยำสูงมาก',
        clinical: 'Valkyrie (134.4 กก.) ใช้ SEA ควบคุมแรงสัมผัสอย่างนุ่มนวล เหมาะกับภารกิจอวกาศและทำงานข้างมนุษย์',
        prompt: 'ลองดึงแถบ "แยกชิ้นส่วน (Explode)" เพื่อดูโครงสร้างข้อต่อของ Valkyrie!' }
    ]
  },
  {
    id: 'bipedal_walk', num: '03', tag: 'การเดินสองขา · ZMP & Gait',
    title: 'ฟิสิกส์การเดินสองขาและแรงบิดข้อเข่า 300 N·m',
    summary: 'เข้าใจกลไกข้อสะโพก 3 แกน ข้อเข่า และข้อเท้า Parallel Pushrod ที่ทำให้ Unitree H1-2 วิ่งได้เร็วกว่า 3.3 m/s',
    steps: [
      { title: '1. จุดศูนย์ถ่วงที่เชิงกราน (Pelvis Root)', part: 'pelvis_chassis', model: 'h1', systems: ['chassis', 'actuator', 'neural'],
        body: 'การเดินสองขาคือ "การล้มไปข้างหน้าอย่างควบคุมได้" โดยรักษาจุด Zero-Moment Point (ZMP) ให้อยู่ในกรอบฝ่าเท้า โครงเชิงกรานคือแกนกลางที่เก็บค่า IMU คำนวณสมดุลทุก 1 มิลลิวินาที',
        clinical: 'H1-2 หนัก 67.4 กก. แต่รวมมวลมอเตอร์ไว้ใกล้สะโพกและลำตัว เพื่อให้ปลายขาเบาและเหวี่ยงก้าวได้เร็ว',
        prompt: 'กดปุ่มท่าทาง "เดิน (Walk)" ในแผงล่างเพื่อชมการขยับข้อต่อจริงตามแกน URDF!' },
      { title: '2. ข้อเข่า 300 N·m และข้อเท้าก้านดันคู่', part: 'ankle_foot_assembly', model: 'h1', systems: ['chassis', 'actuator', 'power'],
        body: 'ข้อเท้าของ H1-2 และ G1 ย้ายมอเตอร์ขึ้นไปติดบนหน้าแข้งแล้วส่งแรงลงมาด้วยก้านดัน 2 เส้น (Parallel Ankle) เหมือนเอ็นร้อยหวายมนุษย์ พลิกข้อเท้าได้ทั้ง Pitch และ Roll อย่างแม่นยำ',
        clinical: 'หากพื้นเอียง 10° ข้อเท้าปรับมุมอัตโนมัติตามแรงกดฝ่าเท้าโดยไม่ทำให้ลำตัวเซ',
        prompt: 'เปิดห้องจำลอง "สมดุล ZMP" ในแถบซ้ายเพื่อทดลองปรับความชันพื้นและน้ำหนักบรรทุก!' }
    ]
  },
  {
    id: 'dexterous_hands', num: '04', tag: 'มือกล · 7–12+ DOF',
    title: 'วิศวกรรมมือกลอัจฉริยะ (Dex3 · Inspire · Valkyrie)',
    summary: 'เจาะโครงสร้างข้อมือ 3 แกนและนิ้วกลที่ทำให้หุ่นยนต์หยิบจับเครื่องมือมนุษย์ได้จริง',
    steps: [
      { title: '1. ข้อมือ 3 แกนอิสระ (Wrist 3-DOF)', part: 'wrist_assembly', model: 'h1', systems: ['hands', 'actuator', 'sensors'],
        body: 'แขนกล 7 DOF (ไหล่ 3 + ศอก 1 + ข้อมือ 3) มีความยืดหยุ่นเกินพอ สามารถหลบสิ่งกีดขวางด้วยข้อศอกโดยที่ฝ่ามือยังคงจับวัตถุนิ่งอยู่กับที่',
        clinical: 'ข้อมือของ H1-2 และ G1 ใช้มอเตอร์ขนาดเล็กแต่แม่นยำ ส่วน Valkyrie ติดตั้ง Load Cell 6 แกนตรงข้อมือ',
        prompt: 'ซูมเข้าไปดูข้อมือและมือกล 5 นิ้วของ Unitree H1-2!' },
      { title: '2. มือกล 5 นิ้ว Inspire RH56 vs มือ 3 นิ้ว Dex3', part: 'dexterous_hand', model: 'h1', systems: ['hands', 'comms'],
        body: 'H1-2 ติดตั้งมือกล 5 นิ้วที่มีข้อต่อนิ้วจริงถึง 12 ข้อต่อต่อข้าง (รวมสองมือ 24 ข้อต่อใน URDF!) สามารถจีบนิ้วหยิบวัตถุเล็ก กำค้อน หรือกดปุ่มคีย์บอร์ดได้',
        clinical: 'ใน URDF ของ H1-2 ทุกข้อปล้องนิ้วตั้งแต่ proximal ถึง intermediate/distal มีมวลและจุดหมุนแยกอิสระครบทั้งหมด',
        prompt: 'คลิกที่นิ้วมือบนโมเดล 3 มิติเพื่อดูชื่อลิงก์ URDF จริงของแต่ละนิ้ว!' }
    ]
  },
  {
    id: 'perception_lidar', num: '05', tag: 'การรับรู้ · LiDAR & Stereo',
    title: 'ระบบสายตา 360° และแผนที่ 3 มิติเรียลไทม์',
    summary: 'เปรียบเทียบ Livox Mid-360 + RealSense ของ Unitree กับหัว MultiSense SL ระดับอวกาศของ NASA',
    steps: [
      { title: '1. 3D LiDAR 360° + กล้อง Depth', part: 'head_sensor_pod', model: 'g1', systems: ['sensors', 'neural', 'comms'],
        body: '3D LiDAR ยิงพัลส์แสงอินฟราเรดวัดเวลาสะท้อน (Time-of-Flight) สร้าง Point Cloud รอบทิศ 360° แม้ในที่มืดสนิท ผสานกับกล้อง Stereo ที่ให้ภาพสี RGB ระยะใกล้',
        clinical: 'การผสาน LiDAR + IMU เรียกว่า LIO-SLAM ทำให้หุ่นสร้างแผนที่อาคารและรู้พิกัดตัวเองแม่นยำระดับเซนติเมตร',
        prompt: 'เปิดชั้น "รัศมี LiDAR" ในแผงล่างเพื่อชมการสแกน 360° รอบตัวหุ่น!' },
      { title: '2. MultiSense SL และ Load Cell ของ NASA Valkyrie', part: 'ft_tactile_sensors', model: 'valkyrie', systems: ['sensors', 'hands', 'chassis'],
        body: 'สำหรับงานอวกาศที่แสงเงารุนแรง Valkyrie ใช้หัว MultiSense SL พร้อมไฟ LED ปรับความสว่างและกล้องตรวจอันตรายบนหน้าอก คู่กับเซนเซอร์แรง 6 แกนที่ข้อมือและข้อเท้า',
        clinical: 'ข้อมูลจากเซนเซอร์ทั้งตัวส่งผ่าน EtherCAT กลับเข้าสู่ Dual Intel Core i7 ที่ลำตัว',
        prompt: 'เปิดหน้าจอ "เทียบสแกน CAD/IR" เพื่อดูภาพตัดขวางระดับศีรษะและลำตัว!' }
    ]
  },
  {
    id: 'power_thermal_bus', num: '06', tag: 'พลังงาน & ความร้อน · BMS',
    title: 'พลังงาน 48–67V การระบายความร้อน และบัส 1 kHz',
    summary: 'เบื้องหลังการบริหารพลังงานหลายกิโลวัตต์และความร้อนสะสมภายในลำตัวหุ่นยนต์',
    steps: [
      { title: '1. แบตเตอรี่และกระแสพีคหลายกิโลวัตต์', part: 'power_core_battery', model: 'h1', systems: ['power', 'cooling', 'comms'],
        body: 'ขณะยืนนิ่งหุ่นใช้ไฟ 240–500 W แต่เมื่อกระโดดหรือยกของหนัก มอเตอร์ดึงกระแสพร้อมกันพุ่งเกิน 2,500–3,500 W แบตเตอรี่จึงต้องมีอัตราจ่ายกระแสสูงและวงจร BMS ตัดไฟได้ภายในเสี้ยววินาที',
        clinical: 'P = V × I · ระบบ 67V ใช้กระแสต่ำกว่าระบบ 24V เกือบ 3 เท่า ทำให้สายไฟในแกนข้อต่อเล็กลงและสูญเสียความร้อน I²R น้อยลงมาก',
        prompt: 'เปิด "จำลองเหตุขัดข้อง 3D" บนแถบขวา เลือก "Thermal Runaway" เพื่อดูความร้อนแพร่จากแกนพลังงาน!' }
    ]
  }
];

window.ROBO_QUIZ_CASES = [
  { q: 'จากไฟล์ URDF ทางการของ Unitree H1-2 ข้อต่อใดสร้างแรงบิด (Effort) สูงที่สุดถึง 300 N·m?',
    choices: ['ข้อเข่า (Knee Pitch Joint)', 'ข้อศอก (Elbow Pitch Joint)', 'ข้อมือ (Wrist Roll Joint)', 'ข้อคอ (Neck Yaw Joint)'],
    ans: 0, partId: 'knee_actuator',
    exp: 'ข้อเข่า (left/right_knee_joint) ใน Unitree H1-2 มีแรงบิดสูงสุดถึง 300 N·m เพื่อรองรับน้ำหนักทั้งตัวขณะวิ่ง ย่อตัว และขึ้นบันได' },
  { q: 'ตัวกระตุ้นแบบ Series Elastic Actuator (SEA) ใน NASA Valkyrie แตกต่างจากมอเตอร์ทั่วไปอย่างไร?',
    choices: ['ใช้น้ำมันไฮดรอลิกแรงดันสูง 200 บาร์', 'มีสปริงไทเทเนียมคั่นระหว่างเกียร์กับข้อต่อเพื่อซับแรงและวัดแรงบิด', 'ไม่มีเฟืองทดและหมุนได้เฉพาะทางเดียว', 'ใช้พลังงานแสงอาทิตย์โดยตรงที่ข้อต่อ'],
    ans: 1, partId: 'hip_actuator',
    exp: 'SEA ใส่สปริงยืดหยุ่นแบบอนุกรมไว้หน้าจุดส่งกำลัง ทำให้ป้องกันเฟืองแตกจากแรงกระแทกและวัดแรงบิดได้แม่นยำจากระยะบิดของสปริง' },
  { q: 'เหตุใดหุ่นยนต์ฮิวแมนนอยด์ยุคใหม่ (G1, H1-2) จึงนิยมใช้ระบบไฟแรงดันสูง 54–67V แทน 12–24V?',
    choices: ['เพื่อให้มอเตอร์หมุนช้าลง', 'ลดกระแสไฟฟ้า (I) ที่กำลังวัตต์เท่าเดิม ทำให้สายไฟเล็กลงและลดความร้อนสูญเสีย I²R', 'เพื่อให้แบตเตอรี่มีน้ำหนักมากขึ้น', 'เพื่อให้กล้องมองเห็นในที่มืด'],
    ans: 1, partId: 'hv_power_bus',
    exp: 'เพราะ P = V·I และความร้อนสูญเสียคือ I²R การเพิ่มแรงดันจาก 24V เป็น 60V ลดกระแสลง 2.5 เท่า และลดความร้อนในสายลงถึง 6.25 เท่า!' },
  { q: 'ในโมเดล URDF ของ Unitree G1, H1-2 และ NASA Valkyrie ชิ้นส่วนใดทำหน้าที่เป็น "Root Link" (แกนตั้งต้นของทั้งร่าง)?',
    choices: ['ศีรษะ (head_link)', 'โครงเชิงกราน (pelvis)', 'ฝ่าเท้าซ้าย (left_foot)', 'ฝ่ามือขวา (right_palm)'],
    ans: 1, partId: 'pelvis_chassis',
    exp: 'โครงเชิงกราน (pelvis) คือ Floating-Base Root Link ของหุ่นยนต์ฮิวแมนนอยด์ทั้ง 3 รุ่น เพราะอยู่ใกล้จุดศูนย์ถ่วง (CoM)' },
  { q: 'เหตุใดข้อเท้าของ Unitree G1 และ H1-2 จึงย้ายมอเตอร์ขึ้นไปติดบนหน้าแข้งแล้วส่งแรงลงมาด้วยก้านดันคู่ (Parallel Pushrod)?',
    choices: ['ลดมวลส่วนปลายขา (Distal Inertia) ทำให้เหวี่ยงขาได้เร็วและลดแรงกระแทก', 'เพื่อให้เปลี่ยนสีไฟ LED ได้ง่ายขึ้น', 'เพราะข้อเท้าไม่ต้องหมุนซ้ายขวา', 'เพื่อเก็บน้ำหล่อเย็นไว้ที่ฝ่าเท้า'],
    ans: 0, partId: 'ankle_foot_assembly',
    exp: 'การย้ายมวลมอเตอร์ขึ้นไปใกล้เข่าช่วยลดโมเมนต์ความเฉื่อยของขาลงอย่างมาก เช่นเดียวกับกล้ามเนื้อน่องและเอ็นร้อยหวายของมนุษย์' },
  { q: 'เซนเซอร์หลักบนศีรษะของ NASA Valkyrie ที่รวม 3D LiDAR กล้องสเตอริโอ และแสงอินฟราเรดเข้าด้วยกันมีชื่อว่าอะไร?',
    choices: ['Livox Mid-360', 'Carnegie Robotics MultiSense SL', 'Tesla AI4 Vision', 'Velodyne VLP-16'],
    ans: 1, partId: 'head_sensor_pod',
    exp: 'NASA Valkyrie ติดตั้งชุดหัว Carnegie Robotics MultiSense SL ซึ่งมีเลเซอร์หมุน 3 มิติ คู่กับกล้องสเตอริโอและไฟส่องสว่างในตัว' },
  { q: 'ตาม motor_info.md ของ Unitree G1 มอเตอร์รุ่น 7519-22.5 ถูกใช้ขับเคลื่อนข้อต่อชุดใด?',
    choices: ['นิ้วมือทั้ง 3 นิ้ว', 'ข้อมือ Pitch และ Yaw', 'ข้อสะโพก (Pitch/Roll) และข้อเข่า', 'พัดลมระบายความร้อนในอก'],
    ans: 2, partId: 'knee_actuator',
    exp: 'มอเตอร์ 7519-22.5 เป็นรุ่นแรงบิดสูงที่สุดใน G1 (121–139 N·m) จึงติดตั้งที่ข้อสะโพก (Hip Pitch/Roll) และข้อเข่า (Knee)' },
  { q: 'การควบคุมสมดุลขณะเดินสองขาต้องรักษาจุดใดให้อยู่ภายในพื้นที่ฝ่าเท้า (Support Polygon)?',
    choices: ['Zero-Moment Point (ZMP)', 'Max Thermal Point (MTP)', 'Backlash Limit (BL)', 'Bus Clock Jitter (BCJ)'],
    ans: 0, partId: 'ai_compute_core',
    exp: 'Zero-Moment Point (ZMP) คือจุดบนพื้นซึ่งผลรวมโมเมนต์การล้มในแนวราบเป็นศูนย์ หาก ZMP อยู่ในกรอบฝ่าเท้า หุ่นยนต์จะทรงตัวไม่ล้ม' }
];

window.ROBO_BIO_COMPARE = [
  { bio: 'สมอง & ไขสันหลัง (Nervous)', robo: 'AI Core (Jetson Orin / i7) + IMU + ลูป 1 kHz', sys: 'neural' },
  { bio: 'กล้ามเนื้อลาย (Muscular)', robo: 'มอเตอร์ PMSM QDD (Unitree) / SEA (NASA)', sys: 'actuator' },
  { bio: 'โครงกระดูก (Skeletal)', robo: 'โครงเชิงกราน ลำตัว และคานแขนขา CNC/ไทเทเนียม', sys: 'chassis' },
  { bio: 'ผิวหนัง (Integumentary)', robo: 'เกราะเปลือกนอกโพลีคาร์บอเนต/คอมโพสิต & วิเซอร์', sys: 'armor' },
  { bio: 'หัวใจ & หลอดเลือด (Cardio)', robo: 'แบตเตอรี่ 48–67V BMS + บัสบาร์จ่ายไฟ & Regen', sys: 'power' },
  { bio: 'ปอด & ขับเหงื่อ (Respiratory)', robo: 'กังหันระบายความร้อน ฮีตซิงก์ & ช่องอากาศลำตัว', sys: 'cooling' },
  { bio: 'มือ & เอ็นนิ้ว (Hand Anatomy)', robo: 'มือกล Dex3 / Inspire 5-Finger / Valkyrie Tendon', sys: 'hands' },
  { bio: 'ดวงตา & ประสาทสัมผัส (Senses)', robo: '3D LiDAR + Stereo Depth + 6-Axis F/T + Encoders', sys: 'sensors' },
  { bio: 'เส้นประสาทส่งสัญญาณ (Axons)', robo: 'บัส EtherCAT 1 kHz / CAN-FD ร้อยผ่านแกนกลวง', sys: 'comms' }
];

window.ROBO_GLOSSARY = [
  { term: 'DOF (Degrees of Freedom)', desc: 'จำนวนแกนการเคลื่อนไหวอิสระ เช่น Unitree G1 มี 43 DOF, Unitree H1-2 มี 51 DOF และ NASA Valkyrie มี 44 DOF' },
  { term: 'URDF (Unified Robot Description Format)', desc: 'ไฟล์มาตรฐาน XML ในระบบ ROS ที่ระบุขนาด มวล จุดศูนย์ถ่วง แกนหมุน ขีดจำกัดมุม แรงบิด และไฟล์ 3D Mesh ของหุ่นยนต์จริง' },
  { term: 'QDD (Quasi-Direct Drive)', desc: 'มอเตอร์แรงบิดสูงคู่เกียร์ทดต่ำ แรงเสียดทานน้อย ย้อนแรงได้นุ่มนวล (Backdrivable) และทนแรงกระแทกสูง' },
  { term: 'SEA (Series Elastic Actuator)', desc: 'ตัวกระตุ้นที่คั่นด้วยสปริงไทเทเนียมแบบอนุกรม (ใช้ใน NASA Valkyrie) เพื่อซับแรงกระแทกและวัดแรงบิดจริงแม่นยำ' },
  { term: 'ZMP (Zero-Moment Point)', desc: 'จุดบนพื้นผิวที่โมเมนต์การล้มในแนวราบเป็นศูนย์ เป็นเกณฑ์เสถียรภาพหลักของการเดินสองขา' },
  { term: 'VLA (Vision-Language-Action)', desc: 'โมเดล AI ที่รับภาพจากกล้องและคำสั่งภาษา แล้วแปลเป็นคำสั่งขยับข้อต่อแขน-มือของหุ่นยนต์โดยตรง' },
  { term: 'EtherCAT 1 kHz', desc: 'เครือข่ายเรียลไทม์ที่ซิงก์คำสั่งไปยังมอเตอร์ทุกตัวพร้อมกัน 1,000 ครั้งต่อวินาทีด้วยความแม่นยำระดับไมโครวินาที' }
];
