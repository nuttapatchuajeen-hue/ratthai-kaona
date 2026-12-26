/* ═══════════════════════════════════════════════════════════════
   HOVER PREVIEW — การ์ดพรีวิวติดตามเคอร์เซอร์ (Vanilla JS)
   รองรับ:
   1. แอตทริบิวต์ data-preview-img / data-preview-title / data-preview-sub
      / data-preview-tag / data-preview-mode="cover|logo"
      / data-preview-accent="cyan|gold|orange|emerald|violet"
   2. การจับคู่อัตโนมัติสำหรับแถบโลโก้ (.slider-item และ .lm-chip)
      เพื่อไม่ต้องเขียน data-* ซ้ำในรายการที่โคลนสำหรับ marquee
   3. แปลข้อความอัตโนมัติเมื่อสลับเป็นภาษาอังกฤษ (MDI18N)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ปิดบนอุปกรณ์สัมผัสล้วน (ไม่มีเมาส์) · โหมดลดการเคลื่อนไหวยังแสดงการ์ดได้แต่ปิดแอนิเมชันลอย */
  if (!window.matchMedia) return;
  if (!window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) return;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* หา path รากของโปรเจกต์จากสคริปต์นี้ เพื่ออ้างอิงตรากระทรวงจากทุกโฟลเดอร์ได้แม่นยำ */
  var me = document.currentScript || document.querySelector('script[src*="hover-preview.js"]');
  var ROOT = ((me && me.src) || '').replace(/js\/hover-preview\.js(?:[?#].*)?$/, '');

  /* ข้อมูลเว็บไซต์อ้างอิงภายนอก (จับคู่ตาม domain อัตโนมัติสำหรับลิงก์ <a href="https://..."> ทั่วทั้งเว็บ) */
  var WEB_META = {
    'parliament.go.th': {
      tag: 'รัฐสภาไทย', color: '#B8860B',
      icon: '<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V11M19 21V11M9 21v-7M15 21v-7M3 11h18M4 11a8 8 0 0 1 16 0M12 3v2"/></svg>',
      title: 'รัฐสภาไทย · สภาผู้แทนราษฎร',
      sub: 'ตรวจสอบรายชื่อคณะกรรมาธิการ ร่างกฎหมาย มติสภา และบันทึกการประชุมสภาผู้แทนราษฎร'
    },
    'senate.go.th': {
      tag: 'วุฒิสภา', color: '#2E4A8F',
      title: 'วุฒิสภา (The Senate of Thailand)',
      sub: 'รายชื่อสมาชิกวุฒิสภา คณะกรรมาธิการสามัญ 21 คณะ และผลการพิจารณากฎหมาย'
    },
    'ect.go.th': {
      tag: 'องค์กรอิสระ', color: '#1FA463',
      title: 'สำนักงานคณะกรรมการการเลือกตั้ง (กกต.)',
      sub: 'ข้อมูลเขตเลือกตั้ง พรรคการเมือง ประกาศทางการ และผลคะแนนการเลือกตั้ง'
    },
    'soc.go.th': {
      tag: 'ราชการ .GO.TH', color: '#C9A227',
      title: 'สำนักเลขาธิการคณะรัฐมนตรี',
      sub: 'ประกาศแต่งตั้งคณะรัฐมนตรี มติ ครม. และระบบค้นหาเอกสารราชการ'
    },
    'ratchakitcha.soc.go.th': {
      tag: 'กฎหมายไทย', color: '#C9A227',
      title: 'ราชกิจจานุเบกษา',
      sub: 'ประกาศกฎหมาย พระราชบัญญัติ และประกาศทางการของราชอาณาจักรไทย'
    },
    'thaigov.go.th': {
      tag: 'รัฐบาลไทย', color: '#C9A227',
      title: 'รัฐบาลไทย (ทำเนียบรัฐบาล)',
      sub: 'ข่าวสารคณะรัฐมนตรี นโยบายรัฐบาล และมติที่ประชุม ครม.'
    },
    'data.go.th': {
      tag: 'OPEN DATA', color: '#0089A9',
      icon: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>',
      title: 'ศูนย์กลางข้อมูลเปิดภาครัฐ (data.go.th)',
      sub: 'คลังชุดข้อมูลเปิดภาครัฐไทยโดยสำนักงานพัฒนารัฐบาลดิจิทัล (DGA)'
    },
    'data.worldbank.org': {
      tag: 'GLOBAL DATA', color: '#0071BC',
      title: 'World Bank Open Data',
      sub: 'ฐานข้อมูลเศรษฐกิจ การคลัง และตัวชี้วัดการพัฒนาระดับโลกแบบเปิด'
    },
    'th.wikipedia.org': {
      tag: 'สารานุกรม', color: '#64748B',
      title: 'วิกิพีเดีย สารานุกรมเสรี',
      sub: 'บทความอ้างอิงประวัติศาสตร์ บุคคล การเมือง และข้อมูลสาธารณะ'
    },
    'en.wikipedia.org': {
      tag: 'ENCYCLOPEDIA', color: '#64748B',
      title: 'Wikipedia, the free encyclopedia',
      sub: 'บทความอ้างอิงและข้อมูลประวัติศาสตร์สาธารณะภาษาอังกฤษ'
    },
    'commons.wikimedia.org': {
      tag: 'สื่อเสรี CC', color: '#006699',
      title: 'วิกิมีเดียคอมมอนส์ (Wikimedia Commons)',
      sub: 'คลังภาพและสื่อเสรีภายใต้สัญญาอนุญาตครีเอทีฟคอมมอนส์'
    },
    'th.wikisource.org': {
      tag: 'ตัวบทกฎหมาย', color: '#475569',
      title: 'วิกิซอร์ซ — คลังเอกสารและกฎหมายไทย',
      sub: 'ตัวบทพระราชบัญญัติ รัฐธรรมนูญ และเอกสารทางกฎหมายฉบับเต็ม'
    },
    'thaipbs.or.th': {
      tag: 'สื่อสาธารณะ', color: '#F15A24',
      title: 'Thai PBS (สื่อสาธารณะ)',
      sub: 'ข่าวสาร รายงานพิเศษ และข้อมูลเลือกตั้งจากองค์การกระจายเสียงและแพร่ภาพสาธารณะ'
    },
    'sanook.com': {
      tag: 'สำนักข่าว', color: '#E60023',
      title: 'Sanook News',
      sub: 'ข่าวการเมือง ภาครัฐ และเหตุการณ์ปัจจุบัน'
    },
    'workpointtoday.com': {
      tag: 'สำนักข่าว', color: '#00B4D8',
      title: 'workpointTODAY',
      sub: 'ข่าววิเคราะห์การเมือง เศรษฐกิจ และนโยบายสาธารณะ'
    },
    'facebook.com': {
      tag: 'SOCIAL', color: '#1877F2',
      title: 'Facebook',
      sub: 'โปรไฟล์และช่องทางติดต่อผ่าน Facebook'
    },
    'github.com': {
      tag: 'OPEN SOURCE', color: '#6E5494',
      title: 'GitHub',
      sub: 'ซอร์สโค้ดและคลังข้อมูลเปิดของโครงงาน'
    },
    'simplemaps.com': {
      tag: 'GIS MAP', color: '#00A8E8',
      icon: '<svg viewBox="0 0 24 24"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>',
      title: 'SimpleMaps · Thailand GIS Map',
      sub: 'แผนที่เวกเตอร์ SVG พิกัด 77 จังหวัดประเทศไทยสำหรับแสดงผลข้อมูล'
    },
    'ilaw.or.th': {
      tag: 'องค์กรภาคประชาสังคม', color: '#FF6A13',
      title: 'iLaw (โครงการอินเทอร์เน็ตเพื่อกฎหมายประชาชน)',
      sub: 'ติดตามข้อมูลกฎหมาย รัฐธรรมนูญ ประชามติ และสถิติการเลือกตั้ง'
    },
    'sso.go.th': {
      tag: 'ราชการ .GO.TH', color: '#0066B3',
      title: 'สำนักงานประกันสังคม (สปส.)',
      sub: 'ข้อมูลสิทธิประโยชน์และรายงานผลเลือกตั้งคณะกรรมการประกันสังคม'
    },
    'theyworkforus.elect.in.th': {
      tag: 'OPEN PARLIAMENT', color: '#00B4D8',
      title: 'They Work For Us · ELECT',
      sub: 'ฐานข้อมูลเปิดติดตามการทำงาน ประวัติ และมติโหวตของนักการเมืองไทย'
    },
    'z-anatomy.com': {
      tag: '3D ANATOMY', color: '#10B981',
      title: 'Z-Anatomy Open 3D Human Atlas',
      sub: 'แผนที่กายวิภาคมนุษย์ 3 มิติโอเพนซอร์ส ภายใต้สัญญาอนุญาต CC BY-SA 4.0'
    },
    'lifesciencedb.jp': {
      tag: 'BODYPARTS3D', color: '#14B8A6',
      title: 'BodyParts3D / Anatomography (DBCLS)',
      sub: 'ฐานข้อมูลโครงสร้างอวัยวะมนุษย์ 3 มิติแบบเปิดโดยสถาบัน DBCLS ประเทศญี่ปุ่น'
    },
    'ontobee.org': {
      tag: 'FMA ONTOLOGY', color: '#38BDF8',
      title: 'Foundational Model of Anatomy (FMA)',
      sub: 'ฐานข้อมูลรหัสและนิยามมาตรฐานโครงสร้างกายวิภาคมนุษย์สากล (Ontobee)'
    },
    'openstax.org': {
      tag: 'OPEN TEXTBOOK', color: '#0EA5E9',
      title: 'OpenStax · Anatomy & Physiology 2e',
      sub: 'ตำรากายวิภาคศาสตร์และสรีรวิทยาฉบับเปิดจาก Rice University (CC BY-NC-SA 4.0)'
    },
    'ncbi.nlm.nih.gov': {
      tag: 'NIH · MEDICAL', color: '#2563EB',
      title: 'NCBI Bookshelf & StatPearls (NIH)',
      sub: 'คลังตำราและบททบทวนทางการแพทย์ของหอสมุดแพทย์แห่งชาติสหรัฐอเมริกา'
    },
    'radiopaedia.org': {
      tag: 'RADIOLOGY', color: '#F59E0B',
      title: 'Radiopaedia · Radiology Reference',
      sub: 'สารานุกรมภาพถ่ายรังสี CT/MRI และกายวิภาคศาสตร์เชิงคลินิก'
    }
  };

  /* ไอคอน SVG ตามหมวดสำหรับกรณีที่เว็บปลายทางไม่มี favicon หรือส่งกลับเป็นลูกโลก 16px */
  var CAT_ICONS = {
    gov:     '<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V11M19 21V11M9 21v-7M15 21v-7M3 11h18M4 11a8 8 0 0 1 16 0M12 3v2"/></svg>',
    finance: '<svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/></svg>',
    health:  '<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/><path d="M9.5 11.5h5M12 9v5"/></svg>',
    data:    '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>',
    edu:     '<svg viewBox="0 0 24 24"><path d="M2 10l10-5 10 5-10 5-10-5z"/><path d="M6 12v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5"/></svg>',
    map:     '<svg viewBox="0 0 24 24"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>',
    space:   '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M2 12h2M20 12h2M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
    code:    '<svg viewBox="0 0 24 24"><path d="M8 9l-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/></svg>'
  };

  /* สีเน้นตามหมวดในการ์ดหน้า Credits (data-cat) */
  var CREDIT_CAT_STYLE = {
    opendata:      { color: '#0089A9', icon: CAT_ICONS.data },
    ytdev:         { color: '#FF2E4D', icon: CAT_ICONS.code },
    climate:       { color: '#38BDF8', icon: CAT_ICONS.space },
    bkkcity:       { color: '#A855F7', icon: CAT_ICONS.map },
    nationalstats: { color: '#10B981', icon: CAT_ICONS.finance },
    stem:          { color: '#10B981', icon: CAT_ICONS.edu },
    nasa:          { color: '#38BDF8', icon: CAT_ICONS.space },
    sso:           { color: '#FF6A13', icon: CAT_ICONS.gov },
    referendum:    { color: '#FF6A13', icon: CAT_ICONS.gov },
    election:      { color: '#FF6A13', icon: CAT_ICONS.gov },
    gov:           { color: '#C9A227', icon: CAT_ICONS.gov },
    libs:          { color: '#00B4D8', icon: CAT_ICONS.code }
  };

  /* แมปโดเมนกระทรวง → ตราสัญลักษณ์ SVG ในโปรเจกต์ */
  var GOV_DOMAIN_SVG = {
    'opm.go.th': 'opm.svg', 'mdes.go.th': 'mdes.svg', 'mof.go.th': 'mof.svg',
    'moi.go.th': 'moi.svg', 'mfa.go.th': 'mfa.svg', 'moe.go.th': 'moe.svg',
    'moph.go.th': 'moph.svg', 'moj.go.th': 'moj.svg', 'mot.go.th': 'mot.svg',
    'mhesi.go.th': 'mhesi.svg', 'mod.go.th': 'mod.svg', 'moac.go.th': 'moac.svg',
    'mots.go.th': 'mots.svg'
  };

  /* ข้อมูลคำอธิบายเสริมสำหรับแถบโลโก้กระทรวง / AI / เทคโนโลยี (คีย์ตามชื่อไฟล์ภาพ) */
  var LOGO_META = {
    /* กระทรวงและหน่วยงานภาครัฐ */
    'opm.svg':   { tag: 'MINISTRY', sub: 'ศูนย์กลางประสานนโยบายและบริหารราชการแผ่นดิน' },
    'mdes.svg':  { tag: 'MINISTRY', sub: 'ขับเคลื่อนเศรษฐกิจดิจิทัล โครงสร้างพื้นฐาน และความปลอดภัยไซเบอร์' },
    'mof.svg':   { tag: 'MINISTRY', sub: 'ดูแลการคลัง การเงิน งบประมาณแผ่นดิน และการจัดเก็บภาษี' },
    'moi.svg':   { tag: 'MINISTRY', sub: 'บำบัดทุกข์ บำรุงสุข ปกครองส่วนภูมิภาคและท้องถิ่นทั้ง 77 จังหวัด' },
    'mfa.svg':   { tag: 'MINISTRY', sub: 'ดำเนินความสัมพันธ์ระหว่างประเทศ การทูต และคุ้มครองคนไทยในต่างแดน' },
    'moe.svg':   { tag: 'MINISTRY', sub: 'จัดการศึกษาขั้นพื้นฐาน อาชีวศึกษา และพัฒนาคุณภาพผู้เรียน' },
    'moph.svg':  { tag: 'MINISTRY', sub: 'ระบบสาธารณสุข การแพทย์ และหลักประกันสุขภาพของประชาชน' },
    'moj.svg':   { tag: 'MINISTRY', sub: 'อำนวยความยุติธรรม กฎหมาย สิทธิเสรีภาพ และงานราชทัณฑ์' },
    'mot.svg':   { tag: 'MINISTRY', sub: 'โครงข่ายคมนาคมขนส่งทางบก ราง น้ำ และอากาศทั่วประเทศ' },
    'mhesi.svg': { tag: 'MINISTRY', sub: 'อุดมศึกษา วิทยาศาสตร์ วิจัย และนวัตกรรมขับเคลื่อนประเทศ' },
    'mod.svg':   { tag: 'MINISTRY', sub: 'ป้องกันประเทศและรักษาความมั่นคงแห่งราชอาณาจักร' },
    'moac.svg':  { tag: 'MINISTRY', sub: 'พัฒนาเกษตรกรรม ชลประทาน ประมง ปศุสัตว์ และระบบสหกรณ์' },

    /* AI Ecosystem */
    'ai-claude-symbol.png':      { tag: 'AI CORE', sub: 'ผู้ช่วย AI จาก Anthropic สำหรับวิเคราะห์ข้อมูลและเขียนโค้ด' },
    'ai-claude.png':             { tag: 'AI CORE', sub: 'ผู้ช่วย AI จาก Anthropic สำหรับวิเคราะห์ข้อมูลและเขียนโค้ด' },
    'ai-chatgpt.png':            { tag: 'AI CORE', sub: 'โมเดลภาษาอัจฉริยะจาก OpenAI สำหรับค้นคว้าและสรุปข้อมูล' },
    'ai-codex.png':              { tag: 'AI CORE', sub: 'เอเจนต์ช่วยเขียนและปรับปรุงโค้ดอัตโนมัติจาก OpenAI' },
    'ai-gemini.png':             { tag: 'AI CORE', sub: 'โมเดล AI มัลติโมดัลจาก Google สำหรับข้อความ ภาพ และโค้ด' },
    'ai-gemini-nano-banana.png': { tag: 'AI CORE', sub: 'โมเดล AI มัลติโมดัลและสร้างภาพความละเอียดสูงจาก Google' },
    'ai-grok.svg':               { tag: 'AI CORE', sub: 'AI จาก xAI สำหรับค้นหาข้อมูลเรียลไทม์และวิเคราะห์ประเด็นสังคม' },
    'ai-grok.png':               { tag: 'AI CORE', sub: 'AI จาก xAI สำหรับค้นหาข้อมูลเรียลไทม์และวิเคราะห์ประเด็นสังคม' },
    'ai-zai.svg':                { tag: 'AI CORE', sub: 'โมเดลภาษาตระกูล GLM จาก Zhipu AI สำหรับงานวิเคราะห์และโค้ด' },
    'ai-manus.svg':              { tag: 'AI AGENT', sub: 'Autonomous AI Agent สำหรับวางแผนและทำงานหลายขั้นตอน' },
    'ai-manus.png':              { tag: 'AI AGENT', sub: 'Autonomous AI Agent สำหรับวางแผนและทำงานหลายขั้นตอน' },
    'ai-deepseek.png':           { tag: 'AI CORE', sub: 'โมเดล AI แบบโอเพนเวตที่โดดเด่นด้านเหตุผลและโค้ดดิ้ง' },
    'ai-copilot.png':            { tag: 'AI CORE', sub: 'ผู้ช่วย AI จาก Microsoft สำหรับการทำงานและพัฒนาซอฟต์แวร์' },
    'ai-notebooklm.png':         { tag: 'AI RESEARCH', sub: 'เครื่องมือสรุปและสังเคราะห์เอกสารอ้างอิงจาก Google' },
    'ai-canva.png':              { tag: 'AI DESIGN', sub: 'แพลตฟอร์มออกแบบกราฟิกและสื่อนำเสนอพลัง AI' },
    'ai-thaillm.png':            { tag: 'THAI AI', sub: 'โมเดลภาษาไทยโอเพนซอร์สที่พัฒนาขึ้นเพื่อบริบทภาษาไทยโดยเฉพาะ' },
    'ai-antigravity.png':        { tag: 'AI AGENT', sub: 'ระบบ Agentic AI สำหรับออกแบบและพัฒนาเว็บอย่างครบวงจร' },
    'ai-hermes.png':             { tag: 'AI AGENT', sub: 'โมเดลโอเพนซอร์สจาก Nous Research สำหรับงานเอเจนต์' },

    /* Core Web & Dev Stack */
    'img1.png':            { tag: 'FRONTEND', sub: 'จัดวางเลย์เอาต์ แอนิเมชัน และธีมไซเบอร์ของทั้งเว็บไซต์' },
    'img2.png':            { tag: 'FRONTEND', sub: 'ขับเคลื่อนอินเทอร์แอ็กชัน แผนที่ และแดชบอร์ดข้อมูลสด' },
    'img3.png':            { tag: 'LANGUAGE', sub: 'ภาษาโปรแกรมเชิงวัตถุมาตรฐานสำหรับระบบขนาดใหญ่' },
    'img4.png':            { tag: 'UI LIBRARY', sub: 'แนวคิด Component-based UI ที่นำมาประยุกต์กับงานออกแบบเว็บ' },
    'img6.png':            { tag: 'FRONTEND', sub: 'โครงสร้างเว็บสมัยใหม่ที่รองรับการเข้าถึงและ SEO' },
    'csharp.png':          { tag: 'LANGUAGE', sub: 'ภาษาในระบบนิเวศ .NET สำหรับแอปพลิเคชันและเกม 3 มิติ' },
    'cpp.png':             { tag: 'LANGUAGE', sub: 'ภาษาสมรรถนะสูงสำหรับงานประมวลผลและกราฟิก' },
    'python.png':          { tag: 'DATA & AI', sub: 'เตรียมข้อมูล วิเคราะห์สถิติ และสคริปต์ดึงข้อมูลเปิดภาครัฐ' },
    'dev-blender.png':     { tag: '3D GRAPHICS', sub: 'สร้างและปรับแต่งโมเดล 3 มิติของแลนด์มาร์กและระบบสุริยะ' },
    'dev-vscode.png':      { tag: 'IDE', sub: 'เครื่องมือเขียนและจัดการโค้ดหลักของโครงงาน' },
    'dev-html5.svg':       { tag: 'FRONTEND', sub: 'โครงสร้างเอกสารเว็บมาตรฐานและ Canvas/SVG' },
    'dev-css.svg':         { tag: 'FRONTEND', sub: 'CSS Grid, Flexbox, Glassmorphism และ Keyframes' },
    'dev-javascript.svg':  { tag: 'FRONTEND', sub: 'Vanilla JS ES6+ ควบคุมแผนที่ 3 มิติและข้อมูลเรียลไทม์' },
    'dev-d3.svg':          { tag: 'DATA VIZ', sub: 'วาดแผนที่ 77 จังหวัด ผังโครงสร้างรัฐ และกราฟเชิงโต้ตอบ' },
    'dev-git.svg':         { tag: 'DEVOPS', sub: 'ระบบควบคุมเวอร์ชันและติดตามการแก้ไขโค้ด' },
    'dev-github.svg':      { tag: 'HOSTING', sub: 'จัดเก็บซอร์สโค้ดและเผยแพร่เว็บไซต์โครงงาน' },
    'dev-netlify.svg':     { tag: 'DEPLOY', sub: 'แพลตฟอร์มโฮสติ้งและ CDN ความเร็วสูง' },
    'dev-googlefonts.svg': { tag: 'TYPOGRAPHY', sub: 'ชุดฟอนต์ภาษาไทย-อังกฤษ Prompt, Sarabun, Rajdhani' }
  };

  function tr(str) {
    if (!str) return '';
    if (window.MDI18N && window.MDI18N.lang === 'en' && typeof window.MDI18N.t === 'function') {
      return window.MDI18N.t(str);
    }
    return str;
  }

  function fileKey(src) {
    if (!src) return '';
    var clean = src.split('?')[0].split('#')[0];
    var parts = clean.split('/');
    return parts[parts.length - 1] || '';
  }

  function hexToRgb(hex) {
    var m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec((hex || '').trim());
    if (!m) return '';
    var h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255);
  }

  /* สร้าง DOM การ์ดพรีวิวเพียง 1 ชิ้นใช้ร่วมกันทั้งหน้า */
  var card = document.createElement('div');
  card.className = 'hp-card';
  card.setAttribute('aria-hidden', 'true');
  card.innerHTML =
    '<div class="hp-card-inner">' +
      '<div class="hp-webbar">' +
        '<span class="hp-webdots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<span class="hp-weburl">' +
          '<img class="hp-webfav" alt="" decoding="async" />' +
          '<svg class="hp-weblock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' +
          '<span class="hp-webhost"></span>' +
        '</span>' +
        '<span class="hp-webext" aria-hidden="true">↗</span>' +
      '</div>' +
      '<div class="hp-media">' +
        '<span class="hp-tag"></span>' +
        '<img class="hp-img" alt="" decoding="async" />' +
        '<span class="hp-web-fallback" aria-hidden="true"></span>' +
        '<img class="hp-webshot" alt="" decoding="async" referrerpolicy="no-referrer" />' +
        '<span class="hp-webshot-load" aria-hidden="true"><i></i><span>กำลังโหลดพรีวิวเว็บจริง…</span></span>' +
      '</div>' +
      '<div class="hp-body">' +
        '<div class="hp-title"></div>' +
        '<div class="hp-sub"></div>' +
        '<div class="hp-webfoot"><span>คลิกเพื่อเปิดเว็บไซต์ภายนอก</span><span>↗</span></div>' +
      '</div>' +
    '</div>';

  function mountCard() {
    if (!card.parentNode && document.body) {
      document.body.appendChild(card);
    }
  }
  if (document.body) mountCard();
  else document.addEventListener('DOMContentLoaded', mountCard);

  var imgEl = card.querySelector('.hp-img');
  var webShotEl = card.querySelector('.hp-webshot');
  var webShotLoadText = card.querySelector('.hp-webshot-load span');
  var webFavEl = card.querySelector('.hp-webfav');
  var tagEl = card.querySelector('.hp-tag');
  var titleEl = card.querySelector('.hp-title');
  var subEl = card.querySelector('.hp-sub');
  var hostEl = card.querySelector('.hp-webhost');
  var fallbackEl = card.querySelector('.hp-web-fallback');
  var webFootText = card.querySelector('.hp-webfoot span');

  var activeEl = null;
  var savedTitles = [];
  var targetX = 0, targetY = 0;
  var curX = 0, curY = 0;
  var mx = 0, my = 0;
  var rafId = 0;
  var isVisible = false;
  var currentSrc = '';
  var currentFavSrc = '';
  var shotCache = Object.create(null);
  var shotFailed = Object.create(null);
  var shotToken = 0;
  var shotState = null;
  var shotRetryTimer = 0;

  var NON_HTML_RE = /\.(?:pdf|xlsx?|docx?|pptx?|zip|rar|7z|csv|json|xml|png|jpe?g|gif|webp|svg|mp3|mp4|wav|webm)(?:$|[?#])/i;

  function canPreviewPage(url) {
    if (!url || !/^https?:$/i.test(url.protocol)) return false;
    if (NON_HTML_RE.test(url.pathname || '')) return false;
    return true;
  }

  function mshotsUrl(targetUrl, retry) {
    return 'https://s.wordpress.com/mshots/v1/' + encodeURIComponent(targetUrl) + '?w=600&h=375' + (retry ? '&r=' + retry : '');
  }

  function microlinkUrl(targetUrl) {
    return 'https://api.microlink.io/?url=' + encodeURIComponent(targetUrl) + '&screenshot=true&meta=false&embed=screenshot.url';
  }

  function cancelWebShot() {
    shotToken++;
    shotState = null;
    if (shotRetryTimer) {
      clearTimeout(shotRetryTimer);
      shotRetryTimer = 0;
    }
    card.classList.remove('has-shot', 'is-shot-loading');
  }

  function startWebShot(targetUrl) {
    cancelWebShot();
    if (!targetUrl || shotFailed[targetUrl]) return;
    var token = shotToken;

    if (shotCache[targetUrl]) {
      shotState = { token: token, url: targetUrl, provider: 'cached', attempt: 0 };
      if (webShotEl.src !== shotCache[targetUrl]) {
        webShotEl.src = shotCache[targetUrl];
      }
      if (webShotEl.complete && webShotEl.naturalWidth > 0) {
        card.classList.add('has-shot');
      } else {
        card.classList.add('is-shot-loading');
      }
      return;
    }

    card.classList.add('is-shot-loading');
    shotState = { token: token, url: targetUrl, provider: 'mshots', attempt: 0 };
    webShotEl.src = mshotsUrl(targetUrl, 0);
  }

  function advanceWebShot(st, isError) {
    if (!st || st.token !== shotToken) return;
    /* ถ้า mShots ยังเรนเดอร์ไม่เสร็จ (คืนภาพ placeholder 400x300) ให้ลองดึงซ้ำสูงสุด 3 ครั้ง */
    if (!isError && st.provider === 'mshots' && st.attempt < 3) {
      st.attempt++;
      var delay = st.attempt === 1 ? 2000 : (st.attempt === 2 ? 2800 : 3500);
      shotRetryTimer = setTimeout(function () {
        if (!shotState || shotState.token !== st.token) return;
        webShotEl.src = mshotsUrl(st.url, st.attempt + '_' + Date.now());
      }, delay);
      return;
    }
    /* ถ้า mShots ล้มเหลวหรือหมดรอบรอ ลองสลับไป Microlink screenshot */
    if (st.provider === 'mshots') {
      st.provider = 'microlink';
      webShotEl.src = microlinkUrl(st.url);
      return;
    }
    shotFailed[st.url] = true;
    card.classList.remove('is-shot-loading', 'has-shot');
  }

  webShotEl.addEventListener('load', function () {
    var st = shotState;
    if (!st || st.token !== shotToken) return;
    var w = webShotEl.naturalWidth || 0;
    var h = webShotEl.naturalHeight || 0;
    /* WordPress mShots คืน GIF ชั่วคราว 400x300 "Generating Preview" เมื่อยังไม่เคยแคช → รอแล้วดึงภาพจริงซ้ำ */
    var isMshotsPlaceholder = st.provider === 'mshots' && w === 400 && h === 300;
    if (w < 120 || h < 80 || isMshotsPlaceholder) {
      advanceWebShot(st, false);
      return;
    }
    shotCache[st.url] = webShotEl.src;
    card.classList.remove('is-shot-loading');
    card.classList.add('has-shot');
    if (isVisible) {
      computeTarget(mx, my);
      scheduleTick();
    }
  });

  webShotEl.addEventListener('error', function () {
    var st = shotState;
    if (!st || st.token !== shotToken) return;
    advanceWebShot(st, true);
  });

  webFavEl.addEventListener('load', function () {
    var tiny = webFavEl.naturalWidth <= 16 && webFavEl.naturalHeight <= 16 && card.getAttribute('data-local-img') !== '1';
    card.classList.toggle('has-webfav', webFavEl.naturalWidth > 0 && !tiny);
  });
  webFavEl.addEventListener('error', function () {
    card.classList.remove('has-webfav');
  });

  function lookupWebMeta(host) {
    var clean = host.replace(/^www\./i, '').toLowerCase();
    if (WEB_META[clean]) return WEB_META[clean];
    var parts = clean.split('.');
    while (parts.length > 2) {
      parts.shift();
      var cand = parts.join('.');
      if (WEB_META[cand]) return WEB_META[cand];
    }
    return null;
  }

  function youtubeId(url) {
    var h = url.hostname.replace(/^www\./i, '').toLowerCase();
    if (h === 'youtu.be') {
      var id1 = url.pathname.replace(/^\//, '').split('/')[0];
      return /^[\w-]{11}$/.test(id1) ? id1 : '';
    }
    if (h === 'youtube.com' || h === 'm.youtube.com') {
      var id2 = url.searchParams.get('v') || '';
      return /^[\w-]{11}$/.test(id2) ? id2 : '';
    }
    return '';
  }

  function extractExternalLink(el) {
    if (!el || el.tagName !== 'A') return null;
    if (el.hasAttribute('data-no-preview') || el.closest('[data-no-preview], #mdai-panel, .news-card, .contact-card-box, .dot')) return null;
    if (el.classList.contains('dot') || el.classList.contains('skcard-btn') || el.querySelector('.dtip')) return null;

    var href = el.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href)) return null;

    var url;
    try { url = new URL(href); } catch (e) { return null; }
    if (url.hostname === window.location.hostname) return null;

    /* ข้ามปุ่มค้นหา Google ทั่วไป */
    var cleanHost = url.hostname.replace(/^www\./i, '').toLowerCase();
    if (cleanHost === 'google.com' && url.pathname.indexOf('/search') === 0) return null;

    var linkText = (el.textContent || '').replace(/[↗→]+/g, '').trim();
    var titleAttr = el.getAttribute('data-preview-title') || el.getAttribute('title') || el.getAttribute('aria-label') || '';
    if (!linkText && !titleAttr) return null;

    /* ลิงก์ YouTube → แสดงภาพปกวิดีโอจริง */
    var yt = youtubeId(url);
    if (yt) {
      return {
        img: 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg',
        title: el.getAttribute('data-preview-title') || titleAttr || linkText || 'YouTube Video',
        sub: el.getAttribute('data-preview-sub') || 'คลิกเพื่อเปิดชมวิดีโอบน YouTube ↗',
        tag: 'YOUTUBE',
        mode: 'cover',
        accent: 'orange',
        color: '#FF0033',
        side: el.getAttribute('data-preview-side') || '',
        host: '',
        localSvg: false
      };
    }

    /* ลิงก์ภายในการ์ดแหล่งที่มา (.cr-card ใน election/credits.html) — ดึงชื่อ หน่วยงาน ป้าย และโลโก้/อวาตาร์จากการ์ดโดยตรง */
    var crCard = el.closest('.cr-card');
    if (crCard) {
      var crTitleEl = crCard.querySelector('.cr-card-title');
      var crOrgEl = crCard.querySelector('.cr-card-org');
      var crLicEl = crCard.querySelector('.lic');
      var crIconEl = crCard.querySelector('.cr-card-avatar, .cr-card-icon');
      var crSec = crCard.closest('.cr-sec[data-cat]');
      var catKey = crSec ? crSec.getAttribute('data-cat') : '';
      var catStyle = CREDIT_CAT_STYLE[catKey] || {};
      var isAvatar = !!(crIconEl && crIconEl.classList.contains('cr-card-avatar'));
      var crLocalImg = crIconEl ? crIconEl.getAttribute('src') : '';
      var crGovSvg = GOV_DOMAIN_SVG[cleanHost] || '';
      var crMeta = lookupWebMeta(url.hostname);

      var crImg = crLocalImg
        ? crLocalImg
        : (crGovSvg && ROOT
            ? (ROOT + 'hub/images/ministries/' + crGovSvg)
            : ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(url.hostname) + '&sz=128'));

      var crColor = (crMeta && crMeta.color) || catStyle.color || '#00B4D8';
      if (cleanHost === '21st.dev') crColor = '#00E5FF';
      else if (/\.go\.th$/i.test(cleanHost) && !crMeta) crColor = catKey === 'nationalstats' ? '#10B981' : '#C9A227';
      else if (/\.ac\.th$/i.test(cleanHost)) crColor = '#6366F1';

      var crFallbackIcon = (crMeta && crMeta.icon) || catStyle.icon || '';
      if (/nhso|moph|who\.int|health/i.test(cleanHost)) crFallbackIcon = CAT_ICONS.health;
      else if (/pdmo|bb\.go|rd\.go|bot\.or|nesdc|worldbank|imf/i.test(cleanHost)) crFallbackIcon = CAT_ICONS.finance;
      else if (/\.ac\.th$/i.test(cleanHost)) crFallbackIcon = CAT_ICONS.edu;
      else if (/\.go\.th$/i.test(cleanHost)) crFallbackIcon = crFallbackIcon || CAT_ICONS.gov;

      var crPath = '';
      if (url.pathname && url.pathname !== '/') {
        try { crPath = decodeURIComponent(url.pathname).replace(/\/$/, ''); }
        catch (e) { crPath = url.pathname.replace(/\/$/, ''); }
        if (crPath.length > 26) crPath = crPath.slice(0, 25) + '…';
      }

      return {
        img: crImg,
        title: (crTitleEl && crTitleEl.textContent.trim()) || linkText || cleanHost,
        sub: (crOrgEl && crOrgEl.textContent.trim()) || (crMeta && crMeta.sub) || url.hostname,
        tag: (crLicEl && crLicEl.textContent.trim()) || (crMeta && crMeta.tag) || 'แหล่งข้อมูลอ้างอิง',
        mode: 'web',
        accent: 'cyan',
        color: crColor,
        side: el.getAttribute('data-preview-side') || '',
        host: cleanHost + crPath,
        shotUrl: canPreviewPage(url) ? url.href : '',
        localImg: !!(crLocalImg || (crGovSvg && ROOT)),
        localSvg: !!(crGovSvg && ROOT),
        isAvatar: isAvatar,
        fallbackIcon: crFallbackIcon
      };
    }

    var meta = lookupWebMeta(url.hostname);
    var govSvg = GOV_DOMAIN_SVG[cleanHost] || '';
    var imgSrc = govSvg && ROOT
      ? (ROOT + 'hub/images/ministries/' + govSvg)
      : ('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(url.hostname) + '&sz=128');

    var tag = el.getAttribute('data-preview-tag') || (meta && meta.tag) || '';
    var color = el.getAttribute('data-preview-color') || (meta && meta.color) || '';
    var sub = el.getAttribute('data-preview-sub') || (meta && meta.sub) || '';
    var fbIcon = (meta && meta.icon) || '';

    if (!tag) {
      if (/\.go\.th$/i.test(cleanHost)) { tag = 'ราชการ .GO.TH'; color = color || '#C9A227'; sub = sub || 'เว็บไซต์หน่วยงานภาครัฐไทยอย่างเป็นทางการ'; fbIcon = fbIcon || CAT_ICONS.gov; }
      else if (/\.or\.th$/i.test(cleanHost)) { tag = 'องค์กร .OR.TH'; color = color || '#00B4D8'; sub = sub || 'เว็บไซต์องค์กรและหน่วยงานในประเทศไทย'; fbIcon = fbIcon || CAT_ICONS.data; }
      else if (/\.ac\.th$/i.test(cleanHost)) { tag = 'สถาบันการศึกษา'; color = color || '#6366F1'; sub = sub || 'เว็บไซต์สถาบันการศึกษาในประเทศไทย'; fbIcon = fbIcon || CAT_ICONS.edu; }
      else { tag = 'เว็บไซต์ภายนอก'; color = color || '#00B4D8'; sub = sub || url.hostname; }
    }

    var displayTitle = el.getAttribute('data-preview-title') || (meta && meta.title) || linkText || titleAttr || cleanHost;
    /* ถ้าข้อความลิงก์เฉพาะเจาะจงกว่าชื่อเว็บหลัก (เช่น ชื่อ พ.ร.บ. หรือบทความ) ให้โชว์ข้อความลิงก์เป็นหัวเรื่อง */
    if (!el.getAttribute('data-preview-title') && meta && linkText && linkText.length >= 18 && linkText.indexOf('http') !== 0 && linkText.indexOf(cleanHost) < 0) {
      displayTitle = linkText;
      sub = meta.title + ' · ' + meta.sub;
    }

    var displayPath = '';
    if (url.pathname && url.pathname !== '/') {
      try { displayPath = decodeURIComponent(url.pathname).replace(/\/$/, ''); }
      catch (e) { displayPath = url.pathname.replace(/\/$/, ''); }
      if (displayPath.length > 26) displayPath = displayPath.slice(0, 25) + '…';
    }

    return {
      img: imgSrc,
      title: displayTitle,
      sub: sub,
      tag: tag,
      mode: 'web',
      accent: el.getAttribute('data-preview-accent') || 'cyan',
      color: color,
      side: el.getAttribute('data-preview-side') || '',
      host: cleanHost + displayPath,
      shotUrl: canPreviewPage(url) ? url.href : '',
      localImg: !!(govSvg && ROOT),
      localSvg: !!(govSvg && ROOT),
      isAvatar: false,
      fallbackIcon: fbIcon
    };
  }

  /* ดึงข้อมูลพรีวิวจากแอตทริบิวต์ หรือจับคู่อัตโนมัติจากแถบโลโก้ / ลิงก์เว็บภายนอก */
  function extractInfo(el) {
    if (!el) return null;
    var ac = el.getAttribute('aria-current');
    if (ac === 'page' || ac === 'true') return null;
    if ((el.classList.contains('active') || el.classList.contains('current')) &&
        (el.closest('.navpill, .nav-links, .snav-links, #sitenav-menu, #siteMenuPop'))) {
      return null;
    }

    var img = el.getAttribute('data-preview-img');
    if (img) {
      return {
        img: img,
        title: el.getAttribute('data-preview-title') || el.textContent.trim(),
        sub: el.getAttribute('data-preview-sub') || '',
        tag: el.getAttribute('data-preview-tag') || '',
        mode: el.getAttribute('data-preview-mode') || 'cover',
        accent: el.getAttribute('data-preview-accent') || 'cyan',
        color: el.getAttribute('data-preview-color') || '',
        side: el.getAttribute('data-preview-side') || '',
        host: el.getAttribute('data-preview-host') || '',
        localSvg: false
      };
    }

    /* โหมดอัตโนมัติสำหรับแถบโลโก้ .slider-item และ .lm-chip */
    if (el.classList.contains('slider-item') || el.classList.contains('lm-chip')) {
      var childImg = el.querySelector('img');
      if (!childImg) return null;
      var src = childImg.getAttribute('src');
      if (!src) return null;
      var key = fileKey(src);
      var meta = LOGO_META[key] || {};
      var nameEl = el.querySelector('.lm-name');
      var rawTitle = el.getAttribute('title') || (nameEl && nameEl.textContent.trim()) || childImg.getAttribute('alt') || '';
      if (!rawTitle) return null;
      var isMinistry = el.classList.contains('ministry-item');
      return {
        img: src,
        title: rawTitle,
        sub: meta.sub || '',
        tag: meta.tag || (isMinistry ? 'MINISTRY' : 'TECH'),
        mode: 'logo',
        accent: isMinistry ? 'gold' : 'cyan',
        color: '',
        side: '',
        host: '',
        localSvg: false
      };
    }

    /* โหมดอัตโนมัติสำหรับลิงก์เว็บไซต์ภายนอก (<a href="https://...">) */
    if (el.tagName === 'A') {
      return extractExternalLink(el);
    }

    return null;
  }

  function findTrigger(node) {
    if (!node || !node.closest) return null;
    var explicit = node.closest('[data-preview-img], .slider-item, .lm-chip');
    if (explicit) return explicit;
    var extLink = node.closest('a[href^="http://"], a[href^="https://"]');
    if (extLink && extractExternalLink(extLink)) return extLink;
    return null;
  }

  var activeSide = '';

  function computeTarget(clientX, clientY) {
    var w = card.offsetWidth || 296;
    var h = card.offsetHeight || 240;
    var pad = 16;
    var gap = 20;
    var x, y, below = false;

    if ((activeSide === 'right' || activeSide === 'left') && activeEl) {
      var rect = activeEl.getBoundingClientRect();
      if (activeSide === 'right') {
        x = rect.right + 14;
        if (x + w > window.innerWidth - pad) x = Math.max(pad, rect.left - w - 14);
      } else {
        x = rect.left - w - 14;
        if (x < pad) x = Math.min(window.innerWidth - w - pad, rect.right + 14);
      }
      y = Math.min(Math.max(clientY - h * 0.45, pad), window.innerHeight - h - pad);
    } else {
      x = clientX - w / 2;
      if (x + w > window.innerWidth - pad) x = window.innerWidth - w - pad;
      if (x < pad) x = pad;

      y = clientY - h - gap;
      if (y < pad) {
        y = clientY + gap + 6;
        below = true;
      }
      if (y + h > window.innerHeight - pad) {
        y = Math.max(pad, window.innerHeight - h - pad);
      }
    }

    card.classList.toggle('is-below', below);
    targetX = x;
    targetY = y;
  }

  function applyTransform(x, y) {
    card.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
  }

  function tick() {
    rafId = 0;
    if (!isVisible) return;
    curX += (targetX - curX) * 0.28;
    curY += (targetY - curY) * 0.28;
    applyTransform(curX, curY);
    if (Math.abs(targetX - curX) > 0.35 || Math.abs(targetY - curY) > 0.35) {
      rafId = requestAnimationFrame(tick);
    } else {
      curX = targetX;
      curY = targetY;
      applyTransform(curX, curY);
    }
  }

  function scheduleTick() {
    if (reducedMotion) {
      curX = targetX;
      curY = targetY;
      applyTransform(curX, curY);
      return;
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  imgEl.addEventListener('load', function () {
    imgEl.classList.remove('is-loading');
    /* Google faviconV2 คืนรูปลูกโลกขนาด 16x16 เมื่อหา favicon ไม่เจอ (HTTP 404) → สลับไปใช้ไอคอน/อักษรย่อของระบบแทนให้คมชัด */
    var isWeb = card.getAttribute('data-mode') === 'web';
    var isLocal = card.getAttribute('data-local-img') === '1';
    var isTinyDefault = isWeb && !isLocal && imgEl.naturalWidth <= 16 && imgEl.naturalHeight <= 16;
    if (imgEl.naturalWidth === 0 || isTinyDefault) {
      card.classList.add('is-fallback');
    } else {
      card.classList.remove('is-fallback');
    }
    if (isVisible) {
      computeTarget(mx, my);
      scheduleTick();
    }
  });

  imgEl.addEventListener('error', function () {
    imgEl.classList.remove('is-loading');
    if (card.getAttribute('data-mode') === 'web') {
      card.classList.add('is-fallback');
    }
  });

  function restoreTitle() {
    for (var i = 0; i < savedTitles.length; i++) {
      savedTitles[i][0].setAttribute('title', savedTitles[i][1]);
    }
    savedTitles = [];
  }

  function suppressTitles(el) {
    if (el.hasAttribute('title')) {
      savedTitles.push([el, el.getAttribute('title')]);
      el.removeAttribute('title');
    }
    var titled = el.querySelectorAll('[title]');
    for (var i = 0; i < titled.length; i++) {
      savedTitles.push([titled[i], titled[i].getAttribute('title')]);
      titled[i].removeAttribute('title');
    }
  }

  function show(el, clientX, clientY) {
    var info = extractInfo(el);
    if (!info) {
      hide();
      return;
    }

    mountCard();
    restoreTitle();
    activeEl = el;

    /* ซ่อน native tooltip ของเบราว์เซอร์ชั่วคราวไม่ให้ทับการ์ดพรีวิว */
    suppressTitles(el);

    card.setAttribute('data-mode', info.mode);
    card.setAttribute('data-accent', info.accent);
    card.setAttribute('data-local-img', info.localImg ? '1' : '0');
    card.classList.remove('is-fallback');
    imgEl.classList.toggle('hp-local-svg', !!info.localSvg && !info.isAvatar);
    imgEl.classList.toggle('hp-web-avatar', !!info.isAvatar);
    var rgb = hexToRgb(info.color);
    if (rgb) card.style.setProperty('--hp-accent', rgb);
    else card.style.removeProperty('--hp-accent');
    activeSide = info.side || '';
    if (hostEl) hostEl.textContent = info.host || '';
    if (fallbackEl && info.host) {
      if (info.fallbackIcon) {
        fallbackEl.innerHTML = info.fallbackIcon;
      } else {
        var cleanDom = info.host.replace(/^www\./i, '');
        fallbackEl.textContent = cleanDom.slice(0, 2).toUpperCase();
      }
    }
    if (webFootText) webFootText.textContent = tr('คลิกเพื่อเปิดเว็บไซต์ภายนอก');
    if (webShotLoadText) webShotLoadText.textContent = tr('กำลังโหลดพรีวิวเว็บจริง…');
    tagEl.textContent = tr(info.tag);
    titleEl.textContent = tr(info.title);
    subEl.textContent = tr(info.sub);

    if (info.mode === 'web') {
      if (currentFavSrc !== info.img) {
        currentFavSrc = info.img;
        card.classList.remove('has-webfav');
        webFavEl.src = info.img;
      }
      if (webFavEl.complete && webFavEl.naturalWidth > 0) {
        var tinyFav = !info.localImg && webFavEl.naturalWidth <= 16 && webFavEl.naturalHeight <= 16;
        card.classList.toggle('has-webfav', !tinyFav);
      }
      if (info.shotUrl) startWebShot(info.shotUrl);
      else cancelWebShot();
    } else {
      card.classList.remove('has-webfav');
      cancelWebShot();
    }

    if (currentSrc !== info.img) {
      currentSrc = info.img;
      imgEl.classList.add('is-loading');
      imgEl.src = info.img;
      if (imgEl.complete) {
        imgEl.classList.remove('is-loading');
        var tiny = info.mode === 'web' && !info.localImg && imgEl.naturalWidth <= 16 && imgEl.naturalHeight <= 16;
        if (imgEl.naturalWidth === 0 || tiny) card.classList.add('is-fallback');
      }
    } else if (info.mode === 'web' && !info.localImg && imgEl.complete && imgEl.naturalWidth <= 16 && imgEl.naturalHeight <= 16) {
      card.classList.add('is-fallback');
    }

    mx = clientX;
    my = clientY;
    var wasHidden = !isVisible;
    isVisible = true;
    computeTarget(mx, my);

    /* เมื่อเพิ่งเปิดครั้งแรก ให้วาร์ปไปตำแหน่งเคอร์เซอร์ทันที ไม่ลอยข้ามจอ */
    if (wasHidden) {
      curX = targetX;
      curY = targetY;
      applyTransform(curX, curY);
    } else {
      scheduleTick();
    }

    card.classList.add('is-visible');
  }

  function hide() {
    restoreTitle();
    cancelWebShot();
    activeEl = null;
    isVisible = false;
    card.classList.remove('is-visible');
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  document.addEventListener('pointerover', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    var trigger = findTrigger(e.target);
    if (!trigger) return;
    if (trigger === activeEl) return;
    show(trigger, e.clientX, e.clientY);
  }, true);

  document.addEventListener('pointermove', function (e) {
    if (!isVisible) return;
    mx = e.clientX;
    my = e.clientY;
    computeTarget(mx, my);
    scheduleTick();
  }, { passive: true });

  document.addEventListener('pointerout', function (e) {
    if (!activeEl) return;
    var next = e.relatedTarget;
    if (next && activeEl.contains(next)) return;
    var nextTrigger = findTrigger(next);
    if (nextTrigger && nextTrigger !== activeEl) return;
    hide();
  }, true);

  /* ซ่อนเมื่อเลื่อนหน้าหรือเลื่อนกล่องภายใน (capture phase) ป้องกันการ์ดค้าง */
  document.addEventListener('scroll', function () {
    if (isVisible) hide();
  }, { passive: true, capture: true });
  window.addEventListener('blur', hide);
  document.addEventListener('click', hide, true);

  /* อัปเดตภาษาทันทีถ้าสลับ TH ↔ EN ขณะเปิดอยู่ */
  window.addEventListener('md-langchange', function () {
    if (isVisible && activeEl) {
      show(activeEl, mx, my);
    }
  });

  /* พรีโหลดเฉพาะภาพพรีวิวหน้าหลัก (cover) แบบไม่รบกวนการโหลดหลัก (หลัง load + idle) */
  function warmPreviews() {
    var seen = Object.create(null);
    var count = 0;
    var nodes = document.querySelectorAll('[data-preview-img]');
    for (var i = 0; i < nodes.length && count < 10; i++) {
      var mode = nodes[i].getAttribute('data-preview-mode') || 'cover';
      if (mode !== 'cover') continue;
      var src = nodes[i].getAttribute('data-preview-img');
      if (!src || seen[src]) continue;
      seen[src] = true;
      count++;
      var pre = new Image();
      pre.decoding = 'async';
      pre.src = src;
    }
  }
  function scheduleWarm() {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(warmPreviews, { timeout: 3000 });
    } else {
      setTimeout(warmPreviews, 1800);
    }
  }
  if (document.readyState === 'complete') scheduleWarm();
  else window.addEventListener('load', scheduleWarm);

  window.MDHoverPreview = { show: show, hide: hide };
})();
