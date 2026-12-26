/* ============================================================================
   แผนที่ AI และเครื่องมือที่ใช้สร้างเว็บ — hub/about.html (#aiMap)
   ----------------------------------------------------------------------------
   กลไกเดียวกับ structure.html: กดโหนด → แต่ละวงหมุนแยกกัน ให้สายที่เกี่ยวข้องมาเรียงเป็นเส้นตรง
   ชี้ไปทางการ์ด (คอม = 3 นาฬิกา · จอแคบ = 6 นาฬิกา) ตอนไม่ได้กดอยู่นิ่งทั้งหมด

   วงใน  = หน้าที่ (ROLES) · วงกลาง = AI + เครื่องมือ + แหล่งไอเดีย/ข้อมูล (TOOLS) · วงนอก = ส่วนของเว็บ (PARTS)
   TOOLS[].k = 'ai' | 'tool' | 'src'   ·   paid: 1 = ผู้จัดทำบอกว่าจ่ายเงินใช้ (12 ธ.ค. 2569)
   credits = หมวดของรายการนั้นในหน้า election/credits.html (#แฮช)

   ⚠ TOOLS[].parts ใส่เฉพาะที่ "ตรวจได้" เท่านั้น — จากโค้ด ประวัติ git หรือบันทึกของผู้จัดทำเอง
     memo: 1 = มีโลโก้อยู่ในโฟลเดอร์ "ทั้งหมดที่ ใช้ AI เทำเว็บ โครงสร้าง" ที่ผู้จัดทำเก็บไว้ (มิ.ย. 2569)
     Antigravity = สรุปงาน (walkthrough) ในเครื่องที่อ้างไฟล์ของเว็บนี้ 36 งาน (ส.ค.–ต.ค. 2569)
                   กับงานที่เขียนไฟล์ของเว็บนี้อีก 11 งาน (12–22 ธ.ค. 2569) · นับ 25 ธ.ค. 2569
     ตัวที่ไม่มี parts การ์ดจะบอกตรง ๆ ว่ายังไม่ได้ระบุว่าใช้กับส่วนไหน
     ถ้ารู้แล้วว่าตัวไหนใช้ทำอะไร เติม parts: ['hub', …] และ fact: 'ข้อความ' ได้เลย
   ⚠ ตัวเลข commit นับเมื่อ 25 ธ.ค. 2569 (ถึง d37bbce) — commit ที่มี Co-Authored-By: Claude หรือผู้เขียนเป็น Claude
     นับใหม่: git log HEAD --pretty='%an|%ae|%(trailers:key=Co-Authored-By,valueonly,separator=%x3B)' -- <ไฟล์ของส่วนนั้น>
     แล้วนับบรรทัดที่มีคำว่า claude ต่อบรรทัดทั้งหมด (ยอดรวมทั้งเว็บ = ไม่ใส่ชื่อไฟล์)
     ข้อความไทยทุกบรรทัดมีคำแปลใน i18n/en/hub.js (แก้ที่นี่แล้วต้องแก้ที่นั่นด้วย)
   ============================================================================ */
(function () {
  'use strict';

  var root = document.getElementById('aiMap');
  if (!root) return;
  var stage = root.querySelector('.aimap-stage');
  var svg = root.querySelector('.aimap-svg');
  var card = root.querySelector('.aimap-card');
  var L = 'images/logos/';
  var TAU = Math.PI * 2;

  // ── ข้อมูล ────────────────────────────────────────────────────────────────
  var ROLES = [
    { id: 'code',   short: 'โค้ด', name: 'เขียนโค้ดและทำงานหลายขั้นตอน', icon: 'code',
      desc: 'AI ที่ช่วยเขียน แก้ และตรวจโค้ด รวมถึงเอเจนต์ที่วางแผนแล้วทำงานต่อเนื่องหลายขั้น' },
    { id: 'chat',   short: 'ค้นคว้า', name: 'แชตและค้นคว้า', icon: 'chat',
      desc: 'AI ที่ใช้ถามตอบ ค้นข้อมูล และสรุปเอกสาร' },
    { id: 'visual', short: 'ภาพและ 3 มิติ', name: 'ภาพและโมเดล 3 มิติ', icon: 'box',
      desc: 'เครื่องมือออกแบบภาพและปั้นโมเดล' },
    { id: 'idea',   short: 'ไอเดีย', name: 'ไอเดียและต้นแบบ', icon: 'i:lightbulb',
      desc: 'วิดีโอ โพสต์ และเว็บที่เป็นต้นแบบหรือแรงบันดาลใจของหน้าต่าง ๆ' },
    { id: 'data',   short: 'ข้อมูล', name: 'แหล่งข้อมูล', icon: 'i:library',
      desc: 'แหล่งที่ใช้ค้นและดึงข้อมูลมาแสดงในเว็บ' },
    { id: 'web',    short: 'ภาษาเว็บ', name: 'ภาษาและไลบรารีของเว็บ', icon: 'i:monitor',
      desc: 'สิ่งที่เบราว์เซอร์ใช้แสดงหน้าเว็บ แผนที่ และกราฟ' },
    { id: 'ship',   short: 'เผยแพร่', name: 'เขียน เก็บ และเผยแพร่โค้ด', icon: 'i:rocket',
      desc: 'เครื่องมือเขียนโค้ด เก็บประวัติการแก้ไข และนำเว็บขึ้นออนไลน์' }
  ];

  var PARTS = [
    { id: 'hub',       short: 'หน้าแรก',     name: 'หน้าแรกและเกี่ยวกับเรา',   icon: 'i:house',        url: 'index.html',              c: [52, 100] },
    { id: 'structure', short: 'โครงสร้างรัฐ', name: 'แผนผังโครงสร้างรัฐ',       icon: 'i:network',      url: '../structure.html',       c: [49, 74] },
    { id: 'election',  short: 'เลือกตั้ง',     name: 'ผลเลือกตั้งและ ส.ส.',      icon: 'i:vote',         url: '../election/index.html',  c: [81, 119] },
    { id: 'cabinet',   short: 'ครม.',        name: 'ชุดคณะรัฐมนตรี',          icon: 'i:landmark',     url: '../cabinet/index.html',   c: [23, 40] },
    { id: 'stats',     short: 'สถิติ',        name: 'ข้อมูลสถิติ',              icon: 'i:chart-column', url: '../stats/index.html',     c: [24, 43] },
    { id: 'explore',   short: 'ข้อมูลโลก',    name: 'ศูนย์ข้อมูลโลก',           icon: 'i:globe',        url: '../stats/explore.html',   c: [78, 116] },
    { id: 'bkk',       short: 'กทม. 3 มิติ',  name: 'แผนที่กรุงเทพฯ 3 มิติ',    icon: 'i:building-2',   url: '../stats/bkk-city.html',  c: [62, 99] },
    { id: 'solar',     short: 'ระบบสุริยะ',   name: 'แผนที่ระบบสุริยะ',         icon: 'i:satellite',    url: '../solar-atlas/index.html', c: [22, 40] },
    { id: 'bio',       short: 'Bio-Atlas',   name: 'Bio-Atlas กายวิภาคและหุ่นยนต์', icon: 'i:heart',      url: '../human-atlas/index.html', c: [9, 12] },
    { id: 'more',      short: '3 มิติอื่น ๆ', name: 'งาน 3 มิติอื่น ๆ',          icon: 'i:layers',       url: '#others', where: 'B-2 ซูมไม่รู้จบ · ORBITAL · รถถังสไนเปอร์ · คอนโด 35 ชั้น · ช้างศึก 3D', c: [5, 7] },
    { id: 'ask',       short: 'ผู้ช่วย AI',   name: 'ปุ่มผู้ช่วย AI',            icon: 'i:bot',          where: 'ปุ่มลอยด้านล่างของจอ มีเกือบทุกหน้าของเว็บ', c: [23, 33] },
    { id: 'lang',      short: 'TH | EN',     name: 'ระบบสลับภาษาไทยและอังกฤษ', icon: 'lang',           where: 'ปุ่ม TH | EN บนเมนูของทุกหน้า', c: [28, 37] }
  ];
  var ALL = PARTS.map(function (p) { return p.id; });
  var PAGES = ALL.slice(0, 10);                 // ทุกหน้า (ไม่รวมปุ่มผู้ช่วย AI กับระบบสองภาษา)
  var MAIN = ALL.slice(0, 8);                   // หน้าหลัก ไม่รวม Bio-Atlas กับงาน 3 มิติอื่น ๆ

  // vb = กรอบตัดเฉพาะสัญลักษณ์จากไฟล์โลโก้ที่มีตัวหนังสือติดมาด้วย [x, y, กว้าง, สูง, กว้างไฟล์, สูงไฟล์]
  var TOOLS = [
    { id: 'claude', role: 'code', k: 'ai', name: 'Claude', by: 'Anthropic', img: 'ai-claude-symbol.png', url: 'https://claude.ai/',
      desc: 'ผู้ช่วย AI จาก Anthropic สำหรับวิเคราะห์ข้อมูลและเขียนโค้ด', share: [342, 495], paid: 1, parts: ALL },
    { id: 'codex', role: 'code', k: 'ai', name: 'OpenAI Codex', by: 'OpenAI', img: 'ai-codex.png', url: 'https://openai.com/codex/',
      desc: 'เอเจนต์ช่วยเขียนและปรับปรุงโค้ดอัตโนมัติจาก OpenAI', memo: 1, parts: ['structure'] },
    { id: 'antigravity', role: 'code', k: 'ai', paid: 1, name: 'Google Antigravity', by: 'Google', img: 'ai-antigravity.png', url: 'https://antigravity.google/',
      desc: 'ระบบ Agentic AI สำหรับออกแบบและพัฒนาเว็บอย่างครบวงจร', fact: 'มีสรุปงานที่ทำกับไฟล์ของเว็บนี้ 36 งาน (ส.ค.–ต.ค. 2569) และอีก 11 งานช่วง 12–22 ธ.ค. 2569 รวมถึง Bio-Atlas รุ่นแรก', parts: ALL },
    { id: 'manus', role: 'code', k: 'ai', name: 'Manus AI', by: 'Manus', img: 'ai-manus.svg', dark: 1, url: 'https://manus.im/',
      desc: 'Autonomous AI Agent สำหรับวางแผนและทำงานหลายขั้นตอน', memo: 1, parts: ['structure'] },
    { id: 'hermes', role: 'code', k: 'ai', name: 'Hermes', by: 'Nous Research', img: 'ai-hermes.png', url: 'https://nousresearch.com/',
      desc: 'โมเดลโอเพนซอร์สจาก Nous Research สำหรับงานเอเจนต์' },

    { id: 'gemini', role: 'chat', k: 'ai', name: 'Gemini', by: 'Google', img: 'ai-gemini.png', vb: [308, -2, 68, 68, 500, 185], clip: 'circle(33px at 342px 32px)', url: 'https://gemini.google.com/',
      desc: 'โมเดล AI มัลติโมดัลจาก Google สำหรับข้อความ ภาพ และโค้ด', fact: 'เป็นโมเดลให้เลือกในปุ่มผู้ช่วย AI ของเว็บนี้', memo: 1, parts: ['ask', 'structure'] },
    { id: 'thaillm', role: 'chat', k: 'ai', name: 'ThaiLLM', by: 'OpenThaiGPT', img: 'ai-thaillm.png', vb: [56, 4, 100, 92, 213, 236], url: 'https://openthaigpt.aieat.or.th/',
      desc: 'โมเดลภาษาไทยโอเพนซอร์สที่พัฒนาขึ้นเพื่อบริบทภาษาไทยโดยเฉพาะ', fact: 'เป็นโมเดลเริ่มต้นที่ตอบคำถามในปุ่มผู้ช่วย AI ของเว็บนี้', memo: 1, parts: ['ask', 'structure'] },
    { id: 'chatgpt', role: 'chat', k: 'ai', name: 'ChatGPT', by: 'OpenAI', img: 'ai-chatgpt.png', fill: 1, url: 'https://chatgpt.com/',
      desc: 'โมเดลภาษาอัจฉริยะจาก OpenAI สำหรับค้นคว้าและสรุปข้อมูล' },
    { id: 'deepseek', role: 'chat', k: 'ai', name: 'DeepSeek R1', by: 'DeepSeek', img: 'ai-deepseek.svg', vb: [-0.5, -8, 58, 58, 195.02, 41.36], url: 'https://www.deepseek.com/',
      desc: 'โมเดล AI แบบโอเพนเวตที่โดดเด่นด้านเหตุผลและโค้ดดิ้ง' },
    { id: 'grok', role: 'chat', k: 'ai', name: 'Grok', by: 'xAI', img: 'ai-grok.png', fill: 1, dark: 1, url: 'https://grok.com/',
      desc: 'AI จาก xAI สำหรับค้นหาข้อมูลเรียลไทม์และวิเคราะห์ประเด็นสังคม' },
    { id: 'zai', role: 'chat', k: 'ai', name: 'Z.ai', by: 'Zhipu AI', img: 'ai-zai.svg', url: 'https://z.ai/',
      desc: 'โมเดลภาษาตระกูล GLM จาก Zhipu AI สำหรับงานวิเคราะห์และโค้ด' },
    { id: 'notebooklm', role: 'chat', k: 'ai', name: 'NotebookLM', by: 'Google', img: 'ai-notebooklm.png', vb: [-6, -22, 137, 137, 898, 93], url: 'https://notebooklm.google.com/',
      desc: 'เครื่องมือสรุปและสังเคราะห์เอกสารอ้างอิงจาก Google', memo: 1, parts: ['structure'] },

    { id: 'canva', role: 'visual', k: 'ai', name: 'Canva AI', by: 'Canva', img: 'ai-canva.png', vb: [440, 567, 1120, 1120, 4000, 2250], url: 'https://www.canva.com/',
      desc: 'แพลตฟอร์มออกแบบกราฟิกและสื่อนำเสนอพลัง AI', memo: 1, parts: ['structure'] },
    { id: 'figma', role: 'visual', k: 'tool', name: 'Figma', by: 'Figma', glyph: 'figma', url: 'https://www.figma.com/',
      desc: 'เครื่องมือออกแบบหน้าจอและร่างหน้าเว็บ' },
    { id: 'blender', role: 'visual', k: 'tool', name: 'Blender', by: 'Blender Foundation', img: 'dev-blender.png', url: 'https://www.blender.org/',
      desc: 'โปรแกรมปั้นโมเดล 3 มิติ', fact: 'ใช้ปั้นแลนด์มาร์กและสถานีรถไฟฟ้าในแผนที่กรุงเทพฯ กับชั้นไขมันใน Bio-Atlas', parts: ['bkk', 'bio'] },

    { id: 'youtube', role: 'idea', k: 'src', name: 'YouTube', glyph: 'youtube', url: 'https://www.youtube.com/', credits: 'ytdev',
      desc: 'วิดีโอสอนเขียนเว็บ ความรู้ และข่าว', fact: 'หน้าเครดิตรวมช่องที่ให้ความรู้และไอเดียไว้ 67 ช่อง และเว็บนี้ฝังวิดีโอไว้ในหน้าวิดีโอกับหน้าเลือกตั้ง', parts: ['hub', 'election'] },
    { id: 'facebook', role: 'idea', k: 'src', name: 'Facebook', glyph: 'facebook', url: 'https://www.facebook.com/groups/claudethailand', credits: 'ytdev',
      desc: 'กลุ่มและโพสต์ที่แบ่งปันไอเดียทำเว็บ', fact: 'โปรเจกต์ PHATTRA ในกลุ่ม Claude Thailand Community เป็นต้นแบบแนวคิดของแผนที่กรุงเทพฯ', parts: ['bkk'] },
    { id: 'observable', role: 'idea', k: 'src', name: 'Observable', glyph: 'observable', url: 'https://observablehq.com/', credits: 'ytdev',
      desc: 'เว็บรวมโน้ตบุ๊กกราฟและแผนที่ที่เปิดโค้ดให้ดู', fact: 'ศูนย์ข้อมูลโลกพอร์ตโค้ดและดัดแปลงแนวคิดมาจากโน้ตบุ๊กที่นี่', parts: ['explore'] },
    { id: 'twentyfirst', role: 'idea', k: 'src', name: '21st.dev', src: '../election/credits_assets/dev_21st.svg', url: 'https://21st.dev/', credits: 'ytdev',
      desc: 'คลังชิ้นส่วนหน้าเว็บสำหรับนักออกแบบ', fact: 'ต้นแบบของปุ่มสลับโหมดมืดและสว่าง แถบเมนูซ้าย และกรอบไอคอน', parts: ['structure', 'election', 'cabinet', 'stats', 'explore'] },
    { id: 'mog', role: 'idea', k: 'src', name: 'machineryofgovernment.uk', glyph: 'mog', url: 'https://machineryofgovernment.uk/', credits: 'ytdev',
      desc: 'แผนผังโครงสร้างรัฐบาลของสหราชอาณาจักร', fact: 'ต้นแบบของผังวงกลมที่กดแล้วหมุน ทั้งหน้าโครงสร้างรัฐและแผนที่นี้', parts: ['structure', 'hub'] },
    { id: 'getdesign', role: 'idea', k: 'src', name: 'getdesign.md', glyph: 'getdesign', url: 'https://getdesign.md/', credits: 'ytdev',
      desc: 'คลังตัวอย่างระบบออกแบบของเว็บดัง', fact: 'ต้นแบบของตารางรายชื่อในหน้าบัญชีรายชื่อและหน้าคณะกรรมาธิการ', parts: ['election'] },

    { id: 'nasa', role: 'data', k: 'src', name: 'NASA', glyph: 'nasa', url: 'https://www.nasa.gov/', credits: 'nasa',
      desc: 'ข้อมูลเปิดด้านอวกาศและภูมิอากาศ', fact: 'ใช้โมเดลยานอวกาศ ดาวเทียม และหุ่นยนต์ Valkyrie อุณหภูมิผิวโลก และฝนจากดาวเทียม', parts: ['solar', 'explore', 'bkk', 'bio'] },
    { id: 'celestrak', role: 'data', k: 'src', name: 'CelesTrak', by: 'T.S. Kelso', glyph: 'celestrak', url: 'https://celestrak.org/', credits: 'nasa',
      desc: 'เว็บเผยแพร่ข้อมูลวงโคจรของดาวเทียมที่โคจรรอบโลก', fact: 'ใช้คำนวณตำแหน่งดาวเทียม 35 ดวงกับฝูงสตาร์ลิงก์ในแผนที่ระบบสุริยะ และหน้าดาวเทียมในศูนย์ข้อมูลโลก', parts: ['solar', 'explore'] },
    { id: 'osm', role: 'data', k: 'src', name: 'OpenStreetMap', glyph: 'osm', url: 'https://www.openstreetmap.org/', credits: 'bkkcity',
      desc: 'แผนที่โลกที่อาสาสมัครช่วยกันทำ ใช้ได้ฟรีเมื่อให้เครดิต', fact: 'เป็นฐานของแผนที่กรุงเทพฯ ทั้งอาคาร ถนน รถไฟฟ้า ทางด่วน และที่เที่ยว', parts: ['bkk'] },
    { id: 'zanatomy', role: 'data', k: 'src', name: 'Z-Anatomy', by: 'Gauthier Kervyn · Lluís Vinent', glyph: 'zanatomy', url: 'https://www.z-anatomy.com/', credits: 'bioatlas',
      desc: 'แบบจำลองกายวิภาคมนุษย์ 3 มิติแบบเปิด ต่อยอดจาก BodyParts3D ของญี่ปุ่น', fact: 'เป็นร่างกายหลักของ Bio-Atlas รวม 2,827 โครงสร้าง', parts: ['bio'] },
    { id: 'hra', role: 'data', k: 'src', name: 'Human Reference Atlas', by: 'HuBMAP', glyph: 'hra', url: 'https://humanatlas.io/', credits: 'bioatlas',
      desc: 'แบบอ้างอิงอวัยวะมนุษย์ 3 มิติจากโครงการวิจัย HuBMAP', fact: 'ใช้อวัยวะจริงของผู้หญิงในโหมดหญิงของ Bio-Atlas', parts: ['bio'] },
    { id: 'rcsb', role: 'data', k: 'src', name: 'RCSB PDB', by: 'RCSB', glyph: 'rcsb', url: 'https://www.rcsb.org/', credits: 'bioatlas',
      desc: 'คลังโครงสร้าง 3 มิติของโปรตีนและไวรัสระดับอะตอม', fact: 'หน้าไวรัสและชีวโมเลกุลโหลดโครงสร้าง 20 แบบจากที่นี่', parts: ['bio'] },
    { id: 'smithsonian', role: 'data', k: 'src', name: 'Smithsonian 3D', by: 'Smithsonian Institution', glyph: 'smithsonian', url: 'https://3d.si.edu/', credits: 'bioatlas',
      desc: 'คลังสแกน 3 มิติของสถาบันสมิธโซเนียน', fact: 'ใช้สแกน 7 ชิ้นในหน้าสิ่งมีชีวิต เช่น โครงกระดูกไทรเซราทอปส์กับแมมมอธ', parts: ['bio'] },
    { id: 'unitree', role: 'data', k: 'src', name: 'Unitree Robotics', by: 'Unitree', glyph: 'unitree', url: 'https://github.com/unitreerobotics/unitree_ros', credits: 'bioatlas',
      desc: 'ผู้ผลิตหุ่นยนต์ที่เปิดไฟล์โมเดลของหุ่นให้ใช้', fact: 'ใช้โมเดลจริงของรุ่น G1 กับ H1-2 ในหน้าหุ่นยนต์', parts: ['bio'] },
    { id: 'gdcatalog', role: 'data', k: 'src', name: 'GD Catalog', src: '../election/credits_assets/gov_gdcatalog.png', vb: [5, 5, 52, 52, 65, 60], url: 'https://gdcatalog.go.th/', credits: 'opendata',
      desc: 'ระบบบัญชีข้อมูลภาครัฐ รวมรายการชุดข้อมูลเปิดของหน่วยงาน', fact: 'ใช้ชุดข้อมูลงบประมาณรายหน่วยงานและข้อมูลขนส่งทางบก', parts: ['structure', 'explore'] },
    { id: 'dga', role: 'data', k: 'src', name: 'data.go.th', by: 'DGA', src: '../election/credits_assets/gov_dga.png', vb: [5, -16, 80, 80, 90, 55], url: 'https://data.go.th/', credits: 'opendata',
      desc: 'ศูนย์กลางข้อมูลเปิดภาครัฐ ดูแลโดยสำนักงานพัฒนารัฐบาลดิจิทัล', fact: 'หน้าข้อมูลสถิติดึงรายการชุดข้อมูลจากที่นี่ หน้าโครงสร้างรัฐใช้ข้อมูลกำลังคน และแผนที่กรุงเทพฯ ใช้ข้อมูลรอยเลื่อน', parts: ['stats', 'structure', 'bkk'] },
    { id: 'wikipedia', role: 'data', k: 'src', name: 'Wikipedia', glyph: 'wikipedia', url: 'https://th.wikipedia.org/', credits: 'opendata',
      desc: 'สารานุกรมเสรีที่ทุกคนช่วยกันเขียน', fact: 'ใช้ประวัติบุคคล รายชื่อ ส.ส. ผลเลือกตั้งในอดีต และคำอธิบายอวัยวะใน Bio-Atlas', parts: ['election', 'cabinet', 'structure', 'bio'] },
    { id: 'nacc', role: 'data', k: 'src', name: 'Zero Tolerance', by: 'NACC', src: '../election/credits_assets/gov_zero_tolerance.png', vb: [2, -18, 101, 101, 105, 65], url: 'https://www.nacc.go.th/', credits: 'opendata',
      desc: 'โครงการคนไทยไม่ทนต่อการทุจริตของสำนักงาน ป.ป.ช.', fact: 'ใช้สถิติคำกล่าวหาและคดีทุจริตในหน้าโครงสร้างรัฐ', parts: ['structure'] },
    { id: 'actai', role: 'data', k: 'src', name: 'ACT Ai', src: '../election/credits_assets/gov_act_ai.png', vb: [9.5, 12.7, 32, 32, 152, 52], url: 'https://actai.co/', credits: 'opendata',
      desc: 'ฐานข้อมูลเปิดขององค์กรต่อต้านคอร์รัปชัน ใช้ตรวจโครงการจัดซื้อจัดจ้าง', fact: 'มีลิงก์ให้เปิดใช้จากหน้าโครงสร้างรัฐ', parts: ['structure'] },
    { id: 'thaigov', role: 'data', k: 'src', name: 'thaigov.go.th', by: 'Royal Thai Government', src: '../election/credits_assets/gov_thaigov.png', vb: [9, 4.5, 37, 37, 115, 45], url: 'https://www.thaigov.go.th/', credits: 'opendata',
      desc: 'เว็บไซต์ทางการของทำเนียบรัฐบาล เผยแพร่มติคณะรัฐมนตรีและประกาศของรัฐบาล', fact: 'หน้าโครงสร้างรัฐใส่ลิงก์เว็บนี้ไว้ในข้อมูลของนายกรัฐมนตรี', parts: ['structure'] },
    { id: 'simplemaps', role: 'data', k: 'src', name: 'SimpleMaps', src: '../election/credits_assets/gov_simplemaps.png', vb: [5.6, 8, 26.4, 26, 155, 42], url: 'https://simplemaps.com/gis/country/th', credits: 'opendata',
      desc: 'ไฟล์แผนที่ขอบเขต 77 จังหวัดของไทย', fact: 'ใช้ระบายสีผลเลือกตั้งและผลประชามติรายจังหวัด', parts: ['election'] },

    { id: 'html', role: 'web', k: 'tool', name: 'HTML5', img: 'dev-html5.svg', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML',
      desc: 'ภาษาที่วางโครงของทุกหน้าเว็บ', parts: PAGES },
    { id: 'css', role: 'web', k: 'tool', name: 'CSS3', img: 'dev-css.svg', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS',
      desc: 'กำหนดการจัดวาง สี และการเคลื่อนไหวของหน้าเว็บ', parts: PAGES },
    { id: 'js', role: 'web', k: 'tool', name: 'JavaScript', img: 'dev-javascript.svg', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
      desc: 'ทำให้แผนที่ กราฟ และปุ่มต่าง ๆ ตอบสนองเมื่อกด', parts: ALL },
    { id: 'd3', role: 'web', k: 'tool', name: 'D3.js', img: 'dev-d3.svg', url: 'https://d3js.org/', credits: 'libs',
      desc: 'ไลบรารีวาดกราฟและแผนที่จากข้อมูล', fact: 'ใช้วาดลูกโลกที่หน้าแรก กับแผนที่และกราฟในศูนย์ข้อมูลโลก', parts: ['hub', 'explore'] },
    { id: 'three', role: 'web', k: 'tool', name: 'Three.js', glyph: 'three', url: 'https://threejs.org/', credits: 'libs',
      desc: 'ไลบรารีวาดภาพ 3 มิติในเบราว์เซอร์', fact: 'ใช้ในแผนที่ระบบสุริยะ Bio-Atlas ตึกและรถไฟฟ้าในแผนที่กรุงเทพฯ ลูกโลกในศูนย์ข้อมูลโลก และงาน 3 มิติอื่น ๆ', parts: ['solar', 'bio', 'bkk', 'explore', 'more'] },
    { id: 'maplibre', role: 'web', k: 'tool', name: 'MapLibre GL', by: 'MapLibre', glyph: 'maplibre', url: 'https://maplibre.org/', credits: 'libs',
      desc: 'ไลบรารีแผนที่โอเพนซอร์สที่หมุนและเอียงได้', fact: 'ใช้วาดแผนที่กรุงเทพฯ 3 มิติและแผนที่ทางด่วน', parts: ['bkk'] },
    { id: 'gsap', role: 'web', k: 'tool', name: 'GSAP', by: 'Webflow', glyph: 'gsap', dark: 1, url: 'https://gsap.com/', credits: 'libs',
      desc: 'ไลบรารีแอนิเมชันที่ขยับตามการเลื่อนหน้า', fact: 'ใช้กับฉากเลื่อนในหน้าแรก หน้าเกี่ยวกับเรา และ ORBITAL', parts: ['hub', 'more'] },
    { id: 'fonts', role: 'web', k: 'tool', name: 'Google Fonts', img: 'dev-googlefonts.svg', url: 'https://fonts.google.com/', credits: 'libs',
      desc: 'คลังฟอนต์ไทยและอังกฤษ เช่น Prompt กับ Sarabun', parts: PAGES },

    { id: 'vscode', role: 'ship', k: 'tool', name: 'VS Code', by: 'Microsoft', img: 'dev-vscode.png', url: 'https://code.visualstudio.com/',
      desc: 'เครื่องมือเขียนและจัดการโค้ดหลักของโครงงาน', memo: 1, parts: ['structure'] },
    { id: 'git', role: 'ship', k: 'tool', name: 'Git', img: 'dev-git.svg', url: 'https://git-scm.com/',
      desc: 'ระบบควบคุมเวอร์ชันและติดตามการแก้ไขโค้ด', parts: ALL },
    { id: 'github', role: 'ship', k: 'tool', name: 'GitHub', img: 'dev-github.svg', url: 'https://github.com/',
      desc: 'จัดเก็บซอร์สโค้ดของโครงงานบนคลาวด์', fact: 'เมื่ออัปโหลดโค้ดขึ้นที่นี่ Vercel จะนำไปเผยแพร่ให้อัตโนมัติ', parts: ALL },
    { id: 'neon', role: 'ship', k: 'tool', name: 'Neon', by: 'Databricks', glyph: 'neon', dark: 1, url: 'https://neon.com/',
      desc: 'ฐานข้อมูล Postgres บนคลาวด์', fact: 'เก็บคำตอบแบบประเมิน ความเห็นผู้ใช้ รายการแจ้งข้อมูลผิด ข้อมูล ครม. และความรู้ของผู้ช่วย AI', parts: MAIN.concat('ask') },
    { id: 'vercel', role: 'ship', k: 'tool', name: 'Vercel', glyph: 'vercel', url: 'https://vercel.com/',
      desc: 'บริการโฮสต์เว็บและรันฟังก์ชันบนคลาวด์', fact: 'โฮสต์เว็บสำรอง รันฟังก์ชันที่ดึงข้อมูลสด เช่น ระดับน้ำ ฝุ่น และเที่ยวบิน และส่งคำถามไปยัง Gemini', parts: PAGES.concat('ask') },
    { id: 'netlify', role: 'ship', k: 'tool', name: 'Netlify', img: 'dev-netlify.svg', url: 'https://www.netlify.com/',
      desc: 'บริการรันโค้ดและโฮสต์เว็บบนคลาวด์', fact: 'โฮสต์เว็บหลักตั้งแต่ 25 ธ.ค. 2569 และรันตัวกลางที่ส่งคำถามจากปุ่มผู้ช่วย AI ไปยัง ThaiLLM', parts: PAGES.concat('ask') }
  ];

  // ไอคอนที่ไม่มีใน js/icons.js (Lucide)
  var ICONS = {
    code: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 8.5h8M8 12.5h5"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    lang: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>'
  };
  // สัญลักษณ์ที่ไม่มีไฟล์โลโก้ในโปรเจกต์ (กรอบ 24×24)
  var GLYPH = {
    figma: '<path fill="#0ACF83" d="M8 24a4 4 0 0 0 4-4v-4H8a4 4 0 0 0 0 8z"/><path fill="#A259FF" d="M4 12a4 4 0 0 1 4-4h4v8H8a4 4 0 0 1-4-4z"/><path fill="#F24E1E" d="M4 4a4 4 0 0 1 4-4h4v8H8a4 4 0 0 1-4-4z"/><path fill="#FF7262" d="M12 0h4a4 4 0 0 1 0 8h-4z"/><circle cx="16" cy="12" r="4" fill="#1ABCFE"/>',
    youtube: '<rect x="0" y="3.6" width="24" height="16.8" rx="4.6" fill="#FF0033"/><path fill="#fff" d="m9.7 8.3 6.4 3.7-6.4 3.7z"/>',
    facebook: '<circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M13.4 23.9v-8.5h2.9l.6-3.5h-3.5V9.6c0-1 .5-1.9 2-1.9h1.6v-3s-1.4-.3-2.8-.3c-2.8 0-4.7 1.7-4.7 4.8v2.7H6.4v3.5h3.1v8.4c1.3.2 2.6.2 3.9.1z"/>',
    observable: '<ellipse cx="12" cy="12" rx="10" ry="11.4" fill="#1B1E23"/><ellipse cx="12" cy="12" rx="5.9" ry="7.3" fill="#EAF2F7"/><circle cx="12" cy="12" r="3.1" fill="#1B1E23"/>',
    mog: '<g fill="none" stroke="#1D3557" stroke-width="1.5"><circle cx="12" cy="12" r="9.6"/><path d="M12 12 12 2.4M12 12l8.3 4.8M12 12l-8.3 4.8"/></g><g fill="#1D3557"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="2.4" r="2.2"/><circle cx="20.3" cy="16.8" r="2.2"/><circle cx="3.7" cy="16.8" r="2.2"/></g>',
    getdesign: '<text x="12" y="16.5" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-weight="600" font-size="12.5" fill="#111">.md</text>',
    nasa: '<text x="12" y="15.4" text-anchor="middle" font-family="Rajdhani,Arial,sans-serif" font-weight="700" font-size="10.4" fill="#0B3D91">NASA</text>',
    wikipedia: '<text x="12" y="19" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-size="20" fill="#111">W</text>',
    vercel: '<path fill="#000" d="M12 2 24 22.5H0z"/>',
    three: '<path fill="none" stroke="#111" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" d="M6.7 2.5 2.6 6.5M1.2 1 6.8 23M1.2 1 23 7M12.1 4 4 12M6.7 2.5 10.8 19M2.6 6.5 18.9 11M17.6 5.5 5.4 17.5M12.1 4 14.9 15M4 12 14.9 15M23 7 6.8 23M17.6 5.5 18.9 11M5.4 17.5 10.8 19"/>',
    maplibre: '<path fill="none" stroke="#295DAA" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="m3 6.6 6-3 6 3 6-3v13.8l-6 3-6-3-6 3zM9 3.6v13.8M15 6.6v13.8"/>',
    gsap: '<text x="12" y="15.5" text-anchor="middle" font-family="Rajdhani,Arial,sans-serif" font-weight="700" font-size="10.6" fill="#0AE448">GSAP</text>',
    neon: '<g fill="none" stroke="#00E599" stroke-width="2"><ellipse cx="12" cy="5" rx="8.5" ry="3.2"/><path d="M3.5 5v14c0 1.8 3.8 3.2 8.5 3.2s8.5-1.4 8.5-3.2V5M3.5 12c0 1.8 3.8 3.2 8.5 3.2s8.5-1.4 8.5-3.2"/></g>',
    celestrak: '<g fill="none" stroke="#1D4E89" stroke-width="1.7"><circle cx="12" cy="12" r="4.4" fill="#1D4E89" stroke="none"/><ellipse cx="12" cy="12" rx="11" ry="4.6" transform="rotate(-32 12 12)"/></g><circle cx="20.6" cy="5.4" r="2.1" fill="#D9480F"/>',
    osm: '<text x="12" y="15.6" text-anchor="middle" font-family="Rajdhani,Arial,sans-serif" font-weight="700" font-size="11.4" fill="#3B7A1E">OSM</text>',
    zanatomy: '<text x="12" y="19.6" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-weight="700" font-size="22" fill="#A4303F">Z</text>',
    hra: '<text x="12" y="15.6" text-anchor="middle" font-family="Rajdhani,Arial,sans-serif" font-weight="700" font-size="11.4" fill="#8A2A6B">HRA</text>',
    rcsb: '<text x="12" y="15.6" text-anchor="middle" font-family="Rajdhani,Arial,sans-serif" font-weight="700" font-size="11.4" fill="#2B5C9E">PDB</text>',
    smithsonian: '<text text-anchor="middle" font-family="Rajdhani,Arial,sans-serif" font-weight="700" font-size="12" fill="#0B4F8A"><tspan x="12" y="11">SI</tspan><tspan x="12" y="21.4">3D</tspan></text>',
    unitree: '<g fill="#111"><rect x="8.8" y=".8" width="6.4" height="5.2" rx="2.2"/><path d="M7.4 7.2h9.2l-1.3 7.6H8.7z"/><rect x="3.9" y="7.6" width="2.3" height="8.6" rx="1.15"/><rect x="17.8" y="7.6" width="2.3" height="8.6" rx="1.15"/><rect x="8.5" y="15.8" width="2.7" height="7.6" rx="1.3"/><rect x="12.8" y="15.8" width="2.7" height="7.6" rx="1.3"/></g>'
  };
  function iconInner(name) {
    return name.indexOf('i:') === 0 ? '<use href="#i-' + name.slice(2) + '" width="24" height="24"/>' : ICONS[name];
  }
  function logoInner(t) {          // เนื้อในกรอบ 100×100
    if (t.glyph) return '<svg x="24" y="24" width="52" height="52" viewBox="0 0 24 24">' + GLYPH[t.glyph] + '</svg>';
    var file = t.src || L + t.img;
    if (t.vb) {
      var v = t.vb;
      return '<svg x="20" y="20" width="60" height="60" viewBox="' + v.slice(0, 4).join(' ') + '">' +
             '<image href="' + file + '" width="' + v[4] + '" height="' + v[5] + '"' + (t.clip ? ' style="clip-path:' + t.clip + '"' : '') + '/></svg>';
    }
    var p = t.fill ? 0 : 22;
    return '<image href="' + file + '" x="' + p + '" y="' + p + '" width="' + (100 - p * 2) + '" height="' + (100 - p * 2) + '"' +
           (t.fill ? ' clip-path="url(#aimapRound)"' : '') + '/>';
  }

  // ── สร้างโหนดและเส้น ───────────────────────────────────────────────────────
  var nodes = [], byId = {}, edges = [];
  function add(type, d) {
    var n = { id: d.id, type: type, d: d, links: [], ring: type };
    nodes.push(n); byId[d.id] = n;
    return n;
  }
  var center = add('center', { id: 'center', short: 'รัฐไทยก้าวหน้า', name: 'รัฐไทยก้าวหน้า' });
  ROLES.forEach(function (r) { add('role', r); });
  TOOLS.forEach(function (t) { add('tool', t); });
  PARTS.forEach(function (p) { add('part', p); });

  function link(a, b, kind, k, lane) {
    edges.push({ a: a, b: b, kind: kind, k: k || 'ai', lane: lane });
    a.links.push(b); b.links.push(a);
  }
  ROLES.forEach(function (r) { link(center, byId[r.id], 'trunk'); });
  TOOLS.forEach(function (t, i) {
    link(byId[t.role], byId[t.id], 'role', t.k, 0.5);
    (t.parts || []).forEach(function (p) { link(byId[t.id], byId[p], 'part', t.k, i / (TOOLS.length - 1)); });
  });

  // มุมฐาน: เครื่องมือเกาะกลุ่มตามหน้าที่ เว้นช่องระหว่างกลุ่ม · หน้าที่อยู่กลางกลุ่มของตัวเอง
  (function () {
    var GAP = 0.8, unit = TAU / (TOOLS.length + GAP * ROLES.length), at = 0, k = 0;
    ROLES.forEach(function (r) {
      var mine = TOOLS.filter(function (t) { return t.role === r.id; });
      mine.forEach(function (t, i) { byId[t.id].base = (at + i + 0.5) * unit; byId[t.id].stag = (k++ % 2) ? 1 : -1; });
      byId[r.id].base = (at + mine.length / 2) * unit;
      at += mine.length + GAP;
    });
    // กลุ่มเล็กที่อยู่ติดกัน: ดันไอคอนหน้าที่ให้ห่างกันอย่างน้อย 44° ป้ายชื่อจะได้ไม่ทับไอคอนข้าง ๆ
    var ring = ROLES.map(function (r) { return byId[r.id]; }), MIN = 44 * Math.PI / 180;
    for (var pass = 0; pass < 60; pass++) ring.forEach(function (n, i) {
      var m = ring[(i + 1) % ring.length], push = (MIN - (m.base - n.base + (i === ring.length - 1 ? TAU : 0))) / 2;
      if (push > 0) { n.base -= push; m.base += push; }
    });
    var shift = -Math.PI / 2 - byId.code.base;          // กลุ่มแรกอยู่ด้านบน
    nodes.forEach(function (n) { if (n.base !== undefined) n.base += shift; });
    PARTS.forEach(function (p, i) { byId[p.id].base = -Math.PI / 2 + (i / PARTS.length) * TAU; });
  })();

  // ── DOM ───────────────────────────────────────────────────────────────────
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  svg.innerHTML = '<defs><clipPath id="aimapRound"><circle cx="50" cy="50" r="49"/></clipPath></defs>';
  var gRoot = el('g', {}, svg);
  var gLane = el('g', { 'aria-hidden': 'true' }, gRoot);
  var gEdge = el('g', { 'aria-hidden': 'true' }, gRoot);
  var gNode = el('g', {}, gRoot);
  var gText = el('g', { 'aria-hidden': 'true' }, gRoot);
  var lanes = ['role', 'tool', 'part'].map(function (k) {
    return el('ellipse', { 'class': 'aimap-lane' + (k === 'part' ? ' is-outer' : '') }, gLane);
  });
  edges.forEach(function (e) {
    e.el = el('path', { 'class': 'aimap-edge k-' + e.kind + ' is-' + e.k }, gEdge);
  });
  nodes.forEach(function (n) {
    var d = n.d;
    var g = n.el = el('g', {
      'class': 'aimap-node t-' + n.type + (n.type === 'tool' ? ' is-' + d.k : '') + (d.dark ? ' is-dark' : ''),
      role: 'button', tabindex: n === center ? '0' : '-1', 'aria-label': d.name, 'aria-pressed': 'false', 'data-id': n.id
    }, gNode);
    n.halo = el('circle', { 'class': 'halo' }, g);
    n.hit = el('circle', { 'class': 'hit' }, g);
    n.body = n.type === 'part' ? el('rect', { 'class': 'body' }, g) : el('circle', { 'class': 'body' }, g);
    n.art = el('svg', { viewBox: n.type === 'tool' ? '0 0 100 100' : '0 0 24 24' }, g);
    if (n.type === 'tool') n.art.innerHTML = logoInner(d);
    else if (n.type === 'center') n.art.innerHTML = '<image href="images/logo.png" width="24" height="24"/>';
    else { n.art.setAttribute('class', 'ic'); n.art.innerHTML = iconInner(d.icon); }
    if (d.paid) {
      n.badge = el('g', { 'class': 'aimap-paid' }, g);
      el('circle', { r: 8.5 }, n.badge);                                     // รูปบัตรเครดิต (ไม่ใช้ ฿ — บนวงกลมสีทองดูเป็นเหรียญบิตคอยน์)
      el('rect', { x: -5, y: -3.7, width: 10, height: 7.4, rx: 1.5 }, n.badge);
      el('rect', { x: -5, y: -1.9, width: 10, height: 1.8, 'class': 'stripe' }, n.badge);
    }
    n.text = el('text', { 'class': 'aimap-label t-' + n.type }, gText);
    n.text.textContent = n.type === 'tool' ? d.name : d.short;
  });

  // ── จัดวาง ────────────────────────────────────────────────────────────────
  var G = null;                                  // ขนาดปัจจุบัน
  var rot = { role: 0, tool: 0, part: 0 };       // มุมที่แต่ละวงหมุนไปแล้ว
  var R = { center: 38, role: 22, tool: 16.5, part: 22 };

  function measure() {
    var W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return false;
    var compact = Math.min(W, H) < 590;
    stage.classList.toggle('is-compact', compact);
    var A = compact ? W / 2 - 30 : Math.min(W, H) / 2 - 44;
    // ขนาดโหนดตามขนาดผัง (1 = มือถือกว้าง 375 · คอมจอกว้าง)
    var k = compact ? Math.min(1.35, Math.max(0.9, Math.min(A / 157, (H / 2 - 38) / 207))) : Math.min(1, A / 286);
    var B = compact ? H / 2 - 22 - 16 * k : A;
    var base = compact ? { center: 25, role: 15, tool: 11.5, part: 16 } : { center: 38, role: 22, tool: 16.5, part: 22 };
    R = {}; Object.keys(base).forEach(function (t) { R[t] = base[t] * k; });
    stage.style.setProperty('--am-k', compact ? 1 : k.toFixed(3));
    G = { W: W, H: H, cx: W / 2, cy: H / 2, A: A, B: B, compact: compact, arc: arcTable(A, B),
          f: { center: 0, role: 0.35, tool: 0.7, part: 1 },
          stag: compact ? 0.085 : 0.08 };         // วงกลางแบ่งเป็นสองแถวสลับกัน โลโก้จะได้ไม่เบียด
    // ช่องเดินสายระหว่างวงเครื่องมือกับวงนอก
    G.m0 = G.f.tool + G.stag + (R.tool + (compact ? 3 : 6)) / A;
    G.m1 = Math.max(G.m0 + 0.004, 1 - (R.part + 4) / A);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    ['role', 'tool', 'part'].forEach(function (k, i) {
      var e = lanes[i];
      e.setAttribute('cx', G.cx); e.setAttribute('cy', G.cy);
      e.setAttribute('rx', A * G.f[k]); e.setAttribute('ry', B * G.f[k]);
    });
    nodes.forEach(function (n) {
      var r = R[n.type];
      if (n.badge) n.badge.setAttribute('transform', 'translate(' + (r * 0.8).toFixed(1) + ' ' + (-r * 0.8).toFixed(1) + ')' + ' scale(' + (compact ? 0.82 * k : k).toFixed(2) + ')');
      n.halo.setAttribute('r', r + 5);
      n.hit.setAttribute('r', r + (compact ? 4 : 5));
      if (n.type === 'part') {
        n.body.setAttribute('x', -r); n.body.setAttribute('y', -r);
        n.body.setAttribute('width', r * 2); n.body.setAttribute('height', r * 2);
        n.body.setAttribute('rx', r * 0.42);
      } else n.body.setAttribute('r', r);
      var s = n.type === 'tool' ? r * 2 : n.type === 'center' ? r * 1.36 : r * 0.96;
      n.art.setAttribute('x', -s / 2); n.art.setAttribute('y', -s / 2);
      n.art.setAttribute('width', s); n.art.setAttribute('height', s);
    });
    measureLabels();
    clampView();
    return true;
  }
  function measureLabels() {
    nodes.forEach(function (n) { try { n.half = n.text.getComputedTextLength() / 2; } catch (e) { n.half = 0; } });
  }

  // จอแคบผังเป็นวงรี: แปลงมุมให้โหนดห่างเท่ากันตามความยาวเส้นรอบวง (ไม่งั้นช่วงบนและล่างจะเบียดกัน)
  var ARC = 240;
  function arcTable(A, B) {
    if (A === B) return null;
    var t = [0], len = 0, i, q, x = A, y = 0, nx, ny;
    for (i = 1; i <= ARC; i++) {
      q = i / ARC * TAU; nx = A * Math.cos(q); ny = B * Math.sin(q);
      len += Math.hypot(nx - x, ny - y); t.push(len); x = nx; y = ny;
    }
    return t.map(function (v) { return v / len * TAU; });
  }
  function even(a) {
    var t = G.arc;
    if (!t) return a;
    var u = ((a % TAU) + TAU) % TAU, lo = 0, hi = ARC;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (t[mid] <= u) lo = mid; else hi = mid; }
    return (lo + (u - t[lo]) / (t[hi] - t[lo])) / ARC * TAU;
  }

  function pt(f, a) { return (G.cx + G.A * f * Math.cos(a)).toFixed(1) + ' ' + (G.cy + G.B * f * Math.sin(a)).toFixed(1); }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

  function edgePath(e) {
    var a = e.a, b = e.b;
    if (e.kind === 'trunk') return 'M' + pt(0, 0) + ' L' + pt(b.fr, b.a);
    var m = e.kind === 'role' ? (a.fr + b.fr) / 2 : G.m0 + (G.m1 - G.m0) * e.lane;
    var d = wrap(b.a - a.a), s = d < 0 ? -1 : 1, q = 0.2;
    if (Math.abs(d) < 0.5 || e.kind === 'role')
      return 'M' + pt(a.fr, a.a) + ' C' + pt(m, a.a) + ' ' + pt(m, b.a) + ' ' + pt(b.fr, b.a);
    // อยู่ไกลกัน: ออกจากโหนด → เลี้ยวเข้าช่องเดินสาย → วิ่งตามวง → เลี้ยวออกหาปลายทาง
    return 'M' + pt(a.fr, a.a) + ' C' + pt(m, a.a) + ' ' + pt(m, a.a + s * q * 0.35) + ' ' + pt(m, a.a + s * q) +
           ' A' + (G.A * m).toFixed(1) + ' ' + (G.B * m).toFixed(1) + ' 0 0 ' + (s > 0 ? 1 : 0) + ' ' + pt(m, b.a - s * q) +
           ' C' + pt(m, b.a - s * q * 0.35) + ' ' + pt(m, b.a) + ' ' + pt(b.fr, b.a);
  }

  function place() {
    if (!G) return;
    nodes.forEach(function (n) {
      n.fr = G.f[n.type] + (n.type === 'tool' ? n.stag * G.stag : 0);
      n.a = n.base === undefined ? 0 : even(n.base + rot[n.type]);
      n.x = G.cx + G.A * n.fr * Math.cos(n.a);
      n.y = G.cy + G.B * n.fr * Math.sin(n.a);
      n.el.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ')');
      var r = R[n.type], up = (n.type === 'part' && Math.sin(n.a) < -0.05) || n.type === 'tool';
      var half = G.compact ? n.half : 0;                              // จอแคบ: ป้ายยาวไม่ให้ล้นขอบ
      var tx = n.x + (n.type === 'role' ? Math.cos(n.a) * r * 0.28 : 0);   // ป้ายหน้าที่ขยับออกนอกนิดหนึ่ง ไม่แตะโหนดข้าง ๆ
      n.text.setAttribute('x', Math.min(G.W - half - 3, Math.max(half + 3, tx)).toFixed(1));
      n.text.setAttribute('y', (up ? n.y - r - (n.type === 'tool' ? 11 : 8) : n.y + r + (G.compact ? 13 : 16)).toFixed(1));
      if (n.type !== 'tool') return;
      var side = n === sel && !G.compact && Math.sin(n.a) > 0.7;      // แกนชี้ลง (แท็บเล็ต): ย้ายชื่อไปข้างโลโก้ ไม่ชนป้ายหน้าที่ด้านบน
      n.text.style.textAnchor = side ? 'start' : '';
      if (!side && !G.compact && Math.sin(n.a) > 0.3) n.text.setAttribute('y', (n.y + r + 21).toFixed(1));   // ครึ่งล่าง: ชื่ออยู่ใต้โลโก้ ไม่ทับป้ายวงใน
      if (side) { n.text.setAttribute('x', (n.x + r + (n.d.name.length > 22 ? 8 : 14)).toFixed(1)); n.text.setAttribute('y', (n.y + (n.d.name.length > 22 ? -5 : 5)).toFixed(1)); }   // ชื่อยาวมาก: ยกขึ้นนิดหนึ่ง ไม่ชนป้ายวงนอก
    });
    edges.forEach(function (e) { e.el.setAttribute('d', edgePath(e)); });
  }

  // ── หมุนวง ────────────────────────────────────────────────────────────────
  var raf = 0, timer = 0;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function spin(target) {
    cancelAnimationFrame(raf); clearTimeout(timer);
    var keys = Object.keys(rot), from = {}, delta = {}, moving = false;
    keys.forEach(function (k) {
      from[k] = rot[k]; delta[k] = wrap((target[k] || 0) - rot[k]);
      if (Math.abs(delta[k]) > 0.001) moving = true;
    });
    function at(e) { keys.forEach(function (k) { rot[k] = from[k] + delta[k] * e; }); place(); }
    function end() { cancelAnimationFrame(raf); clearTimeout(timer); at(1); }
    if (!moving || calm.matches || document.hidden) { end(); return; }
    var t0 = performance.now(), DUR = 620;
    raf = requestAnimationFrame(function step(now) {
      var p = Math.min(1, Math.max(0, (now - t0) / DUR));
      if (p >= 1) { end(); return; }
      at(p * p * (3 - 2 * p));
      raf = requestAnimationFrame(step);
    });
    timer = setTimeout(end, DUR + 400);          // แท็บถูกพักกลางทาง → จบที่ปลายทางเสมอ
  }

  // ทิศเฉลี่ยของโหนดที่เกี่ยวข้องในวงนั้น (กระจายรอบวงจนไม่มีทิศ = ไม่ต้องหมุน)
  function aim(list, ring, spine) {
    var s = 0, c = 0, k = 0;
    list.forEach(function (n) { if (n.type === ring) { s += Math.sin(n.base); c += Math.cos(n.base); k++; } });
    return !k || Math.hypot(s, c) / k < 0.25 ? 0 : spine - Math.atan2(s, c);
  }

  // ── เลือกโหนด ─────────────────────────────────────────────────────────────
  var sel = null, hover = null;
  function related(n) {
    var set = [n];
    n.links.forEach(function (m) { if (set.indexOf(m) < 0) set.push(m); });
    if (n.type === 'part') TOOLS.forEach(function (t) {       // ส่วนของเว็บ → เครื่องมือ → หน้าที่
      var m = byId[t.id]; if (set.indexOf(m) >= 0 && set.indexOf(byId[t.role]) < 0) set.push(byId[t.role]);
    });
    return set;
  }
  function paint() {
    var n = sel || hover, on = n && n !== center ? related(n) : null;
    stage.classList.toggle('has-focus', !!on);
    nodes.forEach(function (m) {
      var lit = !!on && on.indexOf(m) >= 0;
      m.el.classList.toggle('is-on', lit);
      m.el.classList.toggle('is-sel', m === sel);
      m.el.classList.toggle('is-hover', m === hover);
      m.el.setAttribute('aria-pressed', m === sel ? 'true' : 'false');
      m.text.classList.toggle('is-on', lit);
      m.text.classList.toggle('is-shown', m === sel || m === hover);
    });
    edges.forEach(function (e) {
      var lit = !!on && (e.a === n || e.b === n);
      if (on && n.type === 'part' && e.kind === 'role') lit = on.indexOf(e.b) >= 0;
      e.el.classList.toggle('is-on', lit);
    });
  }
  function select(n, keepCard) {
    if (n === center) n = null;
    sel = n; hover = null;
    nodes.forEach(function (m) { m.el.setAttribute('tabindex', m === (n || center) ? '0' : '-1'); });
    paint();
    if (n) {
      var on = related(n), spine = window.innerWidth > 980 ? 0 : Math.PI / 2;
      var tool = aim(on, 'tool', spine);
      // เลือกส่วนของเว็บ: วงหน้าที่หมุนไปพร้อมวงเครื่องมือ เส้นระหว่างสองวงจะได้ไม่พันกันกลางผัง
      spin({ role: n.type === 'part' ? tool : aim(on, 'role', spine), tool: tool, part: aim(on, 'part', spine) });
    } else spin({});
    if (!keepCard) renderCard(n);
  }

  // ── การ์ด ─────────────────────────────────────────────────────────────────
  function chips(list) {
    return '<div class="aimap-chips">' + list.map(function (n) {
      var cls = n.type === 'part' ? ' is-part' : n.type === 'tool' ? ' is-' + n.d.k : '';
      return '<button type="button" class="aimap-chip' + cls + '" data-go="' + n.id + '">' + (n.type === 'tool' ? n.d.name : n.d.short) + '</button>';
    }).join('') + '</div>';
  }
  function bar(c) { return '<div class="aimap-bar" aria-hidden="true"><i style="width:' + Math.round(c[0] / c[1] * 100) + '%"></i></div>'; }
  function head(logo, name, kind) {
    return '<div class="aimap-card-top">' + logo + '<div><h3>' + name + '</h3><div class="aimap-card-kind">' + kind + '</div></div></div>';
  }
  function iconLogo(name, cls) {
    return '<span class="aimap-card-logo is-icon' + (cls || '') + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + iconInner(name) + '</svg></span>';
  }
  var MEMO = 'อยู่ในรายการที่ผู้จัดทำจดไว้ว่าใช้ทำหน้าโครงสร้างรัฐ เมื่อ มิ.ย. 2569';
  var BACK = '<button type="button" class="aimap-link" data-go="center">ดูทั้งหมด</button>';

  function renderCard(n) {
    var h = '', d = n && n.d;
    if (!n) {
      h = '<h3>กดที่โลโก้หรือไอคอนในผัง</h3>' +
        '<p>วงจะหมุนให้เส้นที่เกี่ยวข้องมาเรียงกัน แล้วรายละเอียดจะขึ้นตรงนี้</p>' +
        '<h4>ดูตามกลุ่ม</h4>' + chips(ROLES.map(function (r) { return byId[r.id]; })) +
        '<h4>ลองเริ่มจาก</h4>' + chips([byId.claude, byId.antigravity, byId.three, byId.nasa, byId.bio, byId.bkk]);
    } else if (n.type === 'role') {
      h = head(iconLogo(d.icon), d.name, 'หน้าที่') + '<p>' + d.desc + '</p>' +
        '<h4>อยู่ในกลุ่มนี้</h4>' + chips(n.links.filter(function (m) { return m.type === 'tool'; })) +
        '<div class="aimap-card-foot">' + BACK + '</div>';
    } else if (n.type === 'tool') {
      var logo = '<span class="aimap-card-logo' + ' is-' + d.k + (d.dark ? ' is-dark' : '') + '" aria-hidden="true"><svg viewBox="0 0 100 100">' + logoInner(d) + '</svg></span>';
      var kind = '<span>' + (d.k === 'ai' ? 'AI' : d.k === 'tool' ? 'เครื่องมือพัฒนา' : d.role === 'data' ? 'แหล่งข้อมูล' : 'แหล่งไอเดีย') + '</span>' + (d.by ? ' · <span translate="no">' + d.by + '</span>' : '');
      h = head(logo, '<span translate="no">' + d.name + '</span>', kind) + '<p>' + d.desc + '</p>';
      if (d.paid) h += '<div class="aimap-fact is-paid"><i aria-hidden="true"></i><span>ผู้จัดทำเสียเงินซื้อมาใช้งาน</span></div>';
      if (d.share) h += '<div class="aimap-fact"><span>ร่วมเขียนโค้ดของเว็บนี้</span> <strong>' + d.share[0] + ' / ' + d.share[1] + ' commit</strong>' + bar(d.share) + '</div>';
      else if (d.fact) h += '<div class="aimap-fact">' + d.fact + '</div>';
      if (d.memo) h += '<div class="aimap-fact">' + MEMO + '</div>';
      if (d.parts) h += '<h4>ใช้กับส่วนเหล่านี้</h4>' + chips(d.parts.map(function (p) { return byId[p]; }));
      else h += '<div class="aimap-fact is-open">อยู่ในรายการที่ใช้ทำเว็บนี้ แต่ยังไม่ได้ระบุว่าใช้กับส่วนไหน</div>';
      h += '<div class="aimap-card-foot"><a class="aimap-link" href="' + d.url + '" target="_blank" rel="noopener noreferrer">เว็บไซต์ทางการ ↗</a>' +
        (d.credits ? '<a class="aimap-link" href="../election/credits.html#' + d.credits + '">ดูหน้าเครดิต →</a>' : '') + BACK + '</div>';
    } else {
      var tools = n.links.filter(function (m) { return m.type === 'tool' && m.d.k !== 'src'; });
      var srcs = n.links.filter(function (m) { return m.type === 'tool' && m.d.k === 'src'; });
      h = head(iconLogo(d.icon, ' is-part'), d.name, 'ส่วนของเว็บ') + (d.where ? '<p>' + d.where + '</p>' : '') +
        '<div class="aimap-fact"><span>Claude ร่วมเขียนโค้ดส่วนนี้</span> <strong>' + d.c[0] + ' / ' + d.c[1] + ' commit</strong>' + bar(d.c) + '</div>' +
        '<h4>สร้างด้วย</h4>' + chips(tools) + (srcs.length ? '<h4>ข้อมูลและไอเดียจาก</h4>' + chips(srcs) : '') +
        '<div class="aimap-card-foot">' + (d.url ? '<a class="aimap-link" href="' + d.url + '">' + (d.url[0] === '#' ? 'ดูรายการทั้งหมด ↓' : 'เปิดหน้านี้ →') + '</a>' : '') + BACK + '</div>';
    }
    card.innerHTML = h;
    card.scrollTop = 0;
  }
  card.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]');
    if (!b) return;
    var n = byId[b.getAttribute('data-go')];
    select(n);
    var first = card.querySelector('.aimap-chip, .aimap-link');      // ปุ่มที่กดถูกแทนที่ไปแล้ว — คงโฟกัสไว้ในการ์ด
    if (first && e.detail === 0) first.focus();
  });

  // ── ซูม / ลาก ─────────────────────────────────────────────────────────────
  var view = { z: 1, x: 0, y: 0 }, ZMAX = 2.6;
  var zIn = root.querySelector('[data-zoom="in"]'), zOut = root.querySelector('[data-zoom="out"]'), zFit = root.querySelector('[data-zoom="fit"]');
  function clampView() {
    if (!G) return;
    var v = view;
    v.z = Math.min(ZMAX, Math.max(1, v.z));
    v.x = Math.min(0, Math.max(G.W * (1 - v.z), v.x));
    v.y = Math.min(0, Math.max(G.H * (1 - v.z), v.y));
    gRoot.setAttribute('transform', 'translate(' + v.x.toFixed(1) + ' ' + v.y.toFixed(1) + ') scale(' + v.z.toFixed(3) + ')');
    var zoomed = v.z > 1.001;
    stage.classList.toggle('is-zoomed', zoomed);
    zOut.disabled = zFit.disabled = !zoomed;
    zIn.disabled = v.z >= ZMAX - 0.001;
  }
  function zoomAt(z, px, py) {
    z = Math.min(ZMAX, Math.max(1, z));
    var k = z / view.z;
    view.x = px - (px - view.x) * k; view.y = py - (py - view.y) * k; view.z = z;
    clampView();
  }
  function focusPoint() { return sel ? [view.x + sel.x * view.z, view.y + sel.y * view.z] : [G.W / 2, G.H / 2]; }
  zIn.addEventListener('click', function () { var p = focusPoint(); zoomAt(view.z * 1.4, p[0], p[1]); });
  zOut.addEventListener('click', function () { var p = focusPoint(); zoomAt(view.z / 1.4, p[0], p[1]); });
  zFit.addEventListener('click', function () { view.z = 1; view.x = view.y = 0; clampView(); });

  function local(e) { var r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function pick(p, slack) {
    var x = (p[0] - view.x) / view.z, y = (p[1] - view.y) / view.z, best = null, bd = 1e9;
    nodes.forEach(function (n) {
      var d = Math.hypot(n.x - x, n.y - y) - R[n.type];
      if (d < bd) { bd = d; best = n; }
    });
    return bd <= slack / view.z ? best : null;
  }

  var fingers = new Map(), drag = null, pinch = null, moved = false;
  svg.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var p = local(e);
    if (!fingers.size) moved = false;
    fingers.set(e.pointerId, p);
    if (fingers.size === 2) {
      var f = Array.from(fingers.values());
      pinch = { d: Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) || 1, z: view.z };
      drag = null; moved = true;
    } else drag = { p: p, x: view.x, y: view.y };
  });
  svg.addEventListener('pointermove', function (e) {
    var p = local(e);
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, p);
    if (pinch && fingers.size === 2) {
      var f = Array.from(fingers.values());
      zoomAt(pinch.z * Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) / pinch.d, (f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2);
      return;
    }
    if (drag && fingers.size) {
      var dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
      if (!moved && Math.hypot(dx, dy) > 6) {
        moved = true;
        if (view.z > 1) { try { svg.setPointerCapture(e.pointerId); } catch (err) {} stage.classList.add('is-panning'); }
      }
      if (moved && view.z > 1) { view.x = drag.x + dx; view.y = drag.y + dy; clampView(); }
      return;
    }
    if (e.pointerType === 'mouse') setHover(pick(p, 5));
  });
  function lift(e) {
    fingers.delete(e.pointerId);
    if (fingers.size < 2) pinch = null;
    if (!fingers.size) { drag = null; stage.classList.remove('is-panning'); }
  }
  window.addEventListener('pointerup', lift);
  window.addEventListener('pointercancel', lift);
  svg.addEventListener('pointerleave', function () { setHover(null); });
  function setHover(n) {
    if (n === hover) return;
    hover = n; stage.classList.toggle('can-pick', !!n); paint();
  }
  svg.addEventListener('click', function (e) {
    if (e.detail === 0 && e.target.closest('.aimap-node')) return;   // มาจากคีย์บอร์ด/โปรแกรมอ่านจอ → ตัวล่างจัดการ
    if (moved) { moved = false; return; }
    var n = pick(local(e), 10);
    if (n) select(n === sel ? null : n); else if (sel) select(null);
  });
  gNode.addEventListener('click', function (e) {
    var g = e.detail === 0 && e.target.closest('.aimap-node');
    if (g) select(byId[g.getAttribute('data-id')]);
  });
  svg.addEventListener('wheel', function (e) {                        // Ctrl + ล้อ = ซูม · ล้ออย่างเดียว = เลื่อนหน้าเว็บตามปกติ
    if (!e.ctrlKey) return;
    e.preventDefault();
    var p = local(e); zoomAt(view.z * Math.exp(-e.deltaY * 0.0022), p[0], p[1]);
  }, { passive: false });

  // ── คีย์บอร์ด: ลูกศรซ้าย/ขวา = เดินในวง · ขึ้น/ลง = ข้ามวง · Enter = เลือก · Esc = ดูทั้งหมด ──
  var ORDER = ['center', 'role', 'tool', 'part'];
  gNode.addEventListener('keydown', function (e) {
    var g = e.target.closest('.aimap-node'); if (!g) return;
    var n = byId[g.getAttribute('data-id')], to = null;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(n); return; }
    if (e.key === 'Escape') { if (sel) { e.preventDefault(); select(null); center.el.focus(); } return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      var ring = nodes.filter(function (m) { return m.type === n.type; });
      to = ring[(ring.indexOf(n) + (e.key === 'ArrowRight' ? 1 : ring.length - 1)) % ring.length];
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      var i = ORDER.indexOf(n.type) + (e.key === 'ArrowUp' ? 1 : -1);
      if (i >= 0 && i < ORDER.length) nodes.forEach(function (m) {
        if (m.type !== ORDER[i]) return;
        if (!to || Math.abs(wrap(m.a - n.a)) < Math.abs(wrap(to.a - n.a))) to = m;
      });
    } else return;
    e.preventDefault();
    if (to) {
      nodes.forEach(function (m) { m.el.setAttribute('tabindex', m === to ? '0' : '-1'); });
      to.el.focus({ preventScroll: true });
    }
  });

  // ── ตัวเลขในคำอธิบายสี: นับจากข้อมูลด้านบน เพิ่มรายการแล้วไม่ต้องแก้ใน HTML ──
  root.closest('.aimap-section').querySelectorAll('[data-count]').forEach(function (b) {
    var k = b.getAttribute('data-count');
    b.textContent = k === 'part' ? PARTS.length : TOOLS.filter(function (t) { return k === 'paid' ? t.paid : t.k === k; }).length;
  });

  // ── เริ่ม ─────────────────────────────────────────────────────────────────
  function relayout() {
    if (!measure()) return;
    place();
    if (sel) select(sel, true);
  }
  renderCard(null);
  relayout();
  function relabel() { if (G) { measureLabels(); place(); } }
  window.addEventListener('md-langchange', function () { setTimeout(relabel, 60); });   // ป้ายเปลี่ยนภาษา → ความกว้างเปลี่ยน
  window.addEventListener('load', relabel);                                             // หลังฟอนต์โหลดเสร็จ
  if (window.ResizeObserver) {
    var lw = stage.clientWidth, lh = stage.clientHeight;
    new ResizeObserver(function () {
      if (stage.clientWidth === lw && stage.clientHeight === lh) return;
      lw = stage.clientWidth; lh = stage.clientHeight; relayout();
    }).observe(stage);
  } else window.addEventListener('resize', relayout);
})();
